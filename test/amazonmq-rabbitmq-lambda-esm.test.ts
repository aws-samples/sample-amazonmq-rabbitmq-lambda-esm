/*
Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
SPDX-License-Identifier: Apache-2.0
*/
import * as cdk from 'aws-cdk-lib';
import { Annotations, Match } from 'aws-cdk-lib/assertions';
import { AwsSolutionsChecks, NagSuppressions } from 'cdk-nag';
import PrivateRabbitMqInstanceCustomVpcIsolatedSubnetStack from '../lib/private-rabbitmq-instance-custom-vpc-isolated-subnet-stack';
import PrivateRabbitMqInstanceCustomVpcPublicSubnetStack from '../lib/private-rabbitmq-instance-custom-vpc-public-subnet-stack';
import PrivateRabbitMqInstanceCustomVpcWithNatStack from '../lib/private-rabbitmq-instance-custom-vpc-with-nat-stack';
import PrivateRabbitMqInstanceDefaultVpcStack from '../lib/private-rabbitmq-instance-default-vpc-stack';
import PublicRabbitMqInstanceStack from '../lib/public-rabbitmq-instance-stack';
import { Vpc, SecurityGroup, Connections } from 'aws-cdk-lib/aws-ec2';

Vpc.fromLookup = jest.fn().mockImplementation((scope, id) => new Vpc(scope, id))

SecurityGroup.fromLookupByName = jest.fn().mockImplementation(
    (scope, id, _name, vpc) => new SecurityGroup(scope, id, {
        vpc
    })
);

const suppressions = [{
    id: 'AwsSolutions-IAM4',
    reason: 'Lambda here is used for test purposes'
}, {
    id: 'AwsSolutions-IAM5',
    reason: 'Lambda here is used for test purposes'
}, {
    id: 'AwsSolutions-VPC7',
    reason: 'VPC here is used for test purposes'
}, {
    id: 'AwsSolutions-SF1',
    reason: 'Step Function is added through the Provider Framework'
}, {
    id: 'AwsSolutions-SF2',
    reason: 'Step Function is added through the Provider Framework'
}, {
    id: 'AwsSolutions-SMG4',
    reason: 'The secret stores the RMQ user/pass'
}, {
    id: 'AwsSolutions-L1',
    reason: 'The Lambda in question is added through the Provider Framework'
}, {
    id: 'AwsSolutions-EC23',
    reason: 'This is generally caused by a parameter referencing an intrinsic function.'
}];


test('PrivateRabbitMqInstanceCustomVpcIsolatedSubnetStack Nag Test', () => {
    const app = new cdk.App();
    // WHEN
    const stack = new PrivateRabbitMqInstanceCustomVpcIsolatedSubnetStack(app, 'PrivateRabbitMqInstanceCustomVpcIsolatedSubnetStack');

    cdk.Aspects.of(stack).add(new AwsSolutionsChecks());

    NagSuppressions.addStackSuppressions(stack, suppressions);

    app.synth();

    // THEN
    const errors = Annotations.fromStack(stack).findError('*', Match.stringLikeRegexp('AwsSolutions-.*'));
    const warnings = Annotations.fromStack(stack).findWarning('*', Match.stringLikeRegexp('AwsSolutions-.*'));

    expect(errors).toHaveLength(0);
    expect(warnings).toHaveLength(0);

    app.synth();
});

test('PrivateRabbitMqInstanceCustomVpcPublicSubnetStack Nag Test', () => {
    const app = new cdk.App();
    // WHEN
    const stack = new PrivateRabbitMqInstanceCustomVpcPublicSubnetStack(app, 'PrivateRabbitMqInstanceCustomVpcPublicSubnetStack');

    cdk.Aspects.of(stack).add(new AwsSolutionsChecks());

    NagSuppressions.addStackSuppressions(stack, suppressions);

    app.synth();

    // THEN
    const errors = Annotations.fromStack(stack).findError('*', '*');
    const warnings = Annotations.fromStack(stack).findWarning('*', '*');

    expect(errors).toHaveLength(0);
    expect(warnings).toHaveLength(0);
});

test('PrivateRabbitMqInstanceCustomVpcWithNatStack Nag Test', () => {
    const app = new cdk.App();
    // WHEN
    const stack = new PrivateRabbitMqInstanceCustomVpcWithNatStack(app, 'PrivateRabbitMqInstanceCustomVpcWithNatStack');

    cdk.Aspects.of(stack).add(new AwsSolutionsChecks());

    NagSuppressions.addStackSuppressions(stack, suppressions);

    app.synth();

    // THEN
    const errors = Annotations.fromStack(stack).findError('*', Match.stringLikeRegexp('AwsSolutions-.*'));
    const warnings = Annotations.fromStack(stack).findWarning('*', Match.stringLikeRegexp('AwsSolutions-.*'));

    expect(errors).toHaveLength(0);
    expect(warnings).toHaveLength(0);
});

test('PrivateRabbitMqInstanceDefaultVpcStack Nag Test', () => {
    const app = new cdk.App();
    // WHEN
    const stack = new PrivateRabbitMqInstanceDefaultVpcStack(app, 'PrivateRabbitMqInstanceDefaultVpcStack');

    cdk.Aspects.of(stack).add(new AwsSolutionsChecks());

    NagSuppressions.addStackSuppressions(stack, suppressions);

    app.synth();

    // THEN
    const errors = Annotations.fromStack(stack).findError('*', Match.stringLikeRegexp('AwsSolutions-.*'));
    const warnings = Annotations.fromStack(stack).findWarning('*', Match.stringLikeRegexp('AwsSolutions-.*'));

    expect(errors).toHaveLength(0);
    expect(warnings).toHaveLength(0);
});

test('PublicRabbitMqInstanceStack Nag Test', () => {
    const app = new cdk.App();
    // WHEN
    const stack = new PublicRabbitMqInstanceStack(app, 'PublicRabbitMqInstanceStack');

    cdk.Aspects.of(stack).add(new AwsSolutionsChecks());

    NagSuppressions.addStackSuppressions(stack, suppressions);

    app.synth();

    // THEN
    const errors = Annotations.fromStack(stack).findError('*', Match.stringLikeRegexp('AwsSolutions-.*'));
    const warnings = Annotations.fromStack(stack).findWarning('*', Match.stringLikeRegexp('AwsSolutions-.*'));

    expect(errors).toHaveLength(0);
    expect(warnings).toHaveLength(0);
});