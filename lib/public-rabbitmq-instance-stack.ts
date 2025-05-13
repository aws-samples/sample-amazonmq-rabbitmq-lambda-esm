/*
Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
SPDX-License-Identifier: Apache-2.0
*/
import { DayOfWeek, RabbitMqBrokerEngineVersion, RabbitMqBrokerInstance, RabbitMqEventSource } from "@cdklabs/cdk-amazonmq";
import { Duration, Stack, StackProps, TimeZone } from "aws-cdk-lib";
import { InstanceClass, InstanceSize, InstanceType } from "aws-cdk-lib/aws-ec2";
import { Code as LambdaCode, Function as LambdaFunction, Runtime as LambdaRuntime, Runtime } from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { RetentionDays } from "aws-cdk-lib/aws-logs";
import { Secret } from "aws-cdk-lib/aws-secretsmanager";
import { InvocationType, Trigger } from "aws-cdk-lib/triggers";
import { Construct } from "constructs";
import path from "path";

export default class PublicRabbitMqInstanceStack extends Stack {
    constructor(scope: Construct, id: string, props?: StackProps) {
        super(scope, id, props);

        const queueName = "test-queue";

        const brokerAdminCreds = new Secret(this, "BrokerCreds", {
            generateSecretString: {
                secretStringTemplate: JSON.stringify({ username: "admin" }),
                excludePunctuation: true,
                generateStringKey: "password",
                passwordLength: 24,
            },
        });

        const broker = new RabbitMqBrokerInstance(this, "Broker", {
            publiclyAccessible: true,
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

        // INFO: this part is optional. 
        //       1/ It is important to note that AMQ RMQ ESM will become disabled after few tries if the queue does not exist on the broker
        //       2/ The publisher creates a queue if it does not exist AND send a test message there.
        const publisher = new NodejsFunction(this, "Publisher", {
            entry: path.join(__dirname, "./amqps-publisher.lambda.ts"),
            environment: {
                AMQP_ENDPOINT: broker.endpoints.amqp.url,
                CREDENTIALS: brokerAdminCreds.secretArn,
                QUEUE_NAME: queueName,
            },
            runtime: Runtime.NODEJS_LATEST,
            timeout: Duration.seconds(30),
            logRetention: RetentionDays.ONE_DAY,
        });

        brokerAdminCreds.grantRead(publisher);

        const invoke = new Trigger(this, 'InvokePublisher', {
            handler: publisher,
            timeout: Duration.minutes(10),
            invocationType: InvocationType.EVENT,
        });

        listener.node.addDependency(invoke);
    }
}