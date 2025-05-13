# Amazon MQ RabbitMQ with AWS Lambda Event Source Mapping

This repository demonstrates advanced networking configurations for Amazon MQ RabbitMQ integrated with AWS Lambda, showcasing five distinct deployment patterns that address various security and connectivity requirements.

## 🔍 Why This Matters

Event-driven architectures require careful network design. This project provides a practical exploration of:
- Secure messaging patterns
- Network isolation strategies
- Serverless event processing
- Defense-in-depth principles

## 🏗️ Deployment Architectures

### 1. 🌍 Public RabbitMQ Instance
- **Use Case:** Development and rapid prototyping
- **Key Characteristics:**
  - Publicly accessible endpoints
  - Minimal network complexity
  - Useful for connecting on-premises client apps

### 2. 🔒 Private RabbitMQ in Default VPC
- **Use Case:** Quick private deployment
- **Key Characteristics:**
  - Leverages default VPC
  - Requires additional service endpoints
  - Not recommended for production

### 3. 🌉 Private RabbitMQ with NAT Gateway
- **Use Case:** Hybrid network environments
- **Key Characteristics:**
  - Custom VPC with outbound internet access
  - Supports external service communication
  - Higher operational costs

### 4. 🏰 Isolated Subnet Configuration
- **Use Case:** High-security environments
- **Key Characteristics:**
  - Complete network isolation
  - No direct internet access
  - Relies on VPC endpoints
  - Most secure configuration

### 5. 🌐 Public Subnet Deployment
- **Use Case:** Controlled public access
- **Key Characteristics:**
  - VPC public subnets
  - Demonstrates ENI private addressing
  - Requires careful endpoint configuration

## 🛡️ Key Learning Objectives

- Understand Lambda Event Source Mapping (ESM) networking
- Implement secure RabbitMQ broker configurations
- Explore VPC networking strategies
- Apply least-privilege principles

## 📘 Companion Blog Post

This repository accompanies an in-depth AWS blog post exploring:
- RabbitMQ networking fundamentals
- Lambda event source mapping
- Network security patterns

## 🚀 Getting Started

### Prerequisites
- AWS Account
- AWS CDK
- Node.js
- TypeScript knowledge

### Quick Setup

```bash
# Clone the repository
git clone <repository-url>

# Install dependencies
npm install

# Build the project
npm run build

# Deploy your preferred configuration
cdk deploy <StackName>
```

## 🤝 Contributing

Contributions welcome! Please:

 - Follow existing architectural patterns
 - Maintain security best practices
 - Document new deployment scenarios

## 📊 Recommended Reading

 - AWS Lambda Documentation
 - Amazon MQ RabbitMQ Guide
 - VPC Networking Fundamentals
