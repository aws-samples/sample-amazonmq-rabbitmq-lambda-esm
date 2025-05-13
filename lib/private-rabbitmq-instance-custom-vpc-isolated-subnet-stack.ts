/*
Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
SPDX-License-Identifier: Apache-2.0
*/
import { DayOfWeek, RabbitMqBrokerEngineVersion, RabbitMqBrokerInstance, RabbitMqEventSource } from "@cdklabs/cdk-amazonmq";
import { Duration, Stack, StackProps, TimeZone } from "aws-cdk-lib";
import { InstanceClass, InstanceSize, InstanceType, InterfaceVpcEndpointAwsService, Port, SecurityGroup, SubnetType, Vpc } from "aws-cdk-lib/aws-ec2";
import { Code as LambdaCode, Function as LambdaFunction, Runtime as LambdaRuntime, Runtime } from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { RetentionDays } from "aws-cdk-lib/aws-logs";
import { Secret } from "aws-cdk-lib/aws-secretsmanager";
import { InvocationType, Trigger } from "aws-cdk-lib/triggers";
import { Construct } from "constructs";
import path from "path";

export default class PrivateRabbitMqInstanceCustomVpcIsolatedSubnetStack extends Stack {
    constructor(scope: Construct, id: string, props?: StackProps) {
        super(scope, id, props);

        const queueName = "test-queue";

        const vpc = new Vpc(this, "Network", {
            maxAzs: 1,
            subnetConfiguration: [
                {
                    cidrMask: 24,
                    name: "ingress",
                    subnetType: SubnetType.PUBLIC,
                    mapPublicIpOnLaunch: false,
                },
                {
                    cidrMask: 24,
                    name: "application",
                    subnetType: SubnetType.PRIVATE_WITH_EGRESS,
                },
                {
                    cidrMask: 28,
                    name: "broker",
                    subnetType: SubnetType.PRIVATE_ISOLATED,
                },
            ],
        });

        const vpcSubnets = { subnetType: SubnetType.PRIVATE_ISOLATED };

        const smVPCe = vpc.addInterfaceEndpoint("SecretsManagerEndpoint", {
            service: InterfaceVpcEndpointAwsService.SECRETS_MANAGER,
            subnets: vpcSubnets,
            securityGroups: [
                new SecurityGroup(this, "SecretsManagerVPCeSG", {
                    vpc,
                    allowAllOutbound: false,
                }),
            ],
        });

        const stsVPCe = vpc.addInterfaceEndpoint("STSEndpoint", {
            service: InterfaceVpcEndpointAwsService.STS,
            subnets: vpcSubnets,
            securityGroups: [
                new SecurityGroup(this, "STSVPCeSG", {
                    vpc,
                    allowAllOutbound: false,
                }),
            ],
        });

        const lambdaVPCe = vpc.addInterfaceEndpoint("LambdaEndpoint", {
            service: InterfaceVpcEndpointAwsService.LAMBDA,
            subnets: vpcSubnets,
            securityGroups: [
                new SecurityGroup(this, "LambdaVPCeSG", {
                    vpc,
                    allowAllOutbound: false,
                }),
            ],
        });

        const brokerAdminCreds = new Secret(this, "BrokerCreds", {
            generateSecretString: {
                secretStringTemplate: JSON.stringify({ username: "admin" }),
                excludePunctuation: true,
                generateStringKey: "password",
                passwordLength: 24,
            },
        });

        const broker = new RabbitMqBrokerInstance(this, "Broker", {
            publiclyAccessible: false,
            version: RabbitMqBrokerEngineVersion.V3_13,
            instanceType: InstanceType.of(InstanceClass.T3, InstanceSize.MICRO),
            admin: {
                username: brokerAdminCreds.secretValueFromJson("username").unsafeUnwrap(),
                password: brokerAdminCreds.secretValueFromJson("password"),
            },
            maintenanceWindowStartTime: {
                timeOfDay: "13:00",
                dayOfWeek: DayOfWeek.SUNDAY,
                timeZone: TimeZone.EUROPE_WARSAW,
            },
            cloudwatchLogsExports: {
                general: true,
            },
            cloudwatchLogsRetention: RetentionDays.TWO_WEEKS,
            vpc,
            vpcSubnets,
        });

        const listener = new LambdaFunction(this, "RabbitMqListener", {
            handler: 'index.handler',
            code: LambdaCode.fromInline(`exports.handler = async (event) => { console.log(JSON.stringify(event, null, 2)); };`),
            runtime: LambdaRuntime.NODEJS_LATEST,
            logRetention: RetentionDays.ONE_DAY,
        });

        listener.addEventSource(
            new RabbitMqEventSource({
                broker,
                credentials: brokerAdminCreds,
                queueName,
            }),
        );

        // INFO: the event source creates ENIs in the subnets where the broker has VPC Endpoints
        //       and the ENIs will use the VPC Endpoint's Security Group
        //       In order to allow the ENIs to access the broker and trigger the lambda
        //       we're effectively allowing the broker's SG inbound access to itself on the AMQP port.
        //       Without it - the below `RabbitMqEventSource` will not work. Additionally,
        //       each time the event source mapping is (re)enabled - new ENIs will be created,
        //       thus access on the per-ENI level could later become obsolete and ineffective.

        //       Inbound & Outbound Rule
        broker.connections?.allowDefaultPortInternally();

        // INFO: In order to access the VPC Endpoints - we need to explicity allow it in the security groups
        broker.connections?.allowTo(smVPCe, Port.HTTPS);
        broker.connections?.allowTo(stsVPCe, Port.HTTPS);
        broker.connections?.allowTo(lambdaVPCe, Port.HTTPS);

        // INFO: this part is optional. 
        //       1/ It is important to note that AMQ RMQ ESM will become disabled after few tries if the queue does not exist on the broker
        //       2/ The publisher creates a queue if it does not exist AND send a test message there.
        const publisher = new NodejsFunction(this, "Publisher", {
            allowPublicSubnet: true,
            entry: path.join(__dirname, "./amqps-publisher.lambda.ts"),
            environment: {
                AMQP_ENDPOINT: broker.endpoints.amqp.url,
                CREDENTIALS: brokerAdminCreds.secretArn,
                QUEUE_NAME: queueName,
            },
            runtime: Runtime.NODEJS_LATEST,
            timeout: Duration.seconds(30),
            vpc,
            vpcSubnets,
            securityGroups: [
                new SecurityGroup(this, "PublisherSG", {
                    vpc,
                    allowAllOutbound: false,
                }),
            ],
            logRetention: RetentionDays.ONE_DAY,
        });

        publisher.connections.allowToAnyIpv4(Port.HTTPS);
        smVPCe.connections.allowFrom(publisher, Port.HTTPS);
        broker.connections?.allowFrom(publisher, Port.tcp(broker.endpoints.amqp.port));
        brokerAdminCreds.grantRead(publisher);

        const invoke = new Trigger(this, 'InvokePublisher', {
            handler: publisher,
            timeout: Duration.minutes(10),
            invocationType: InvocationType.EVENT,
        });

        listener.node.addDependency(invoke);
    }
}