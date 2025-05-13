#!/usr/bin/env node
/*
Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
SPDX-License-Identifier: Apache-2.0
*/
import * as cdk from 'aws-cdk-lib';
import PrivateRabbitMqInstanceDefaultVpcStack from '../lib/private-rabbitmq-instance-default-vpc-stack';
import PrivateRabbitMqInstanceCustomVpcPublicSubnetStack from '../lib/private-rabbitmq-instance-custom-vpc-public-subnet-stack';
import PrivateRabbitMqInstanceCustomVpcIsolatedSubnetStack from '../lib/private-rabbitmq-instance-custom-vpc-isolated-subnet-stack';
import PrivateRabbitMqInstanceCustomVpcWithNatStack from '../lib/private-rabbitmq-instance-custom-vpc-with-nat-stack';
import PublicRabbitMqInstanceStack from '../lib/public-rabbitmq-instance-stack';

const app = new cdk.App();

const env = {
  region: process.env.CDK_DEFAULT_REGION,
  account: process.env.CDK_DEFAULT_ACCOUNT,
}

new PublicRabbitMqInstanceStack(app, 'PublicRabbitMqInstanceStack', { env });
new PrivateRabbitMqInstanceDefaultVpcStack(app, 'PrivateRabbitMqInstanceDefaultVpcStack', { env });
new PrivateRabbitMqInstanceCustomVpcWithNatStack(app, 'PrivateRabbitMqInstanceCustomVpcWithNatStack', { env });
new PrivateRabbitMqInstanceCustomVpcIsolatedSubnetStack(app, 'PrivateRabbitMqInstanceCustomVpcIsolatedSubnetStack', { env });
new PrivateRabbitMqInstanceCustomVpcPublicSubnetStack(app, 'PrivateRabbitMqInstanceCustomVpcPublicSubnetStack', { env });