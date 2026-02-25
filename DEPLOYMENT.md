# AWS Deployment Guide

## Climate-Aware Smart Farming Prediction System

---

## Architecture Overview

```
Internet → ALB → ECS (Frontend nginx) → ECS (Backend FastAPI) → DocumentDB (MongoDB)
                                                               → SSM Parameter Store (secrets)
```

Or simpler (single EC2):
```
Internet → EC2 (Docker Compose) → All services
```

---

## Option A: Single EC2 with Docker Compose (Recommended for Small Teams)

### 1. Launch EC2 Instance

```bash
# Use: Ubuntu 22.04 LTS, t3.medium (2 vCPU, 4 GB RAM)
# Security Group inbound rules:
#   22  (SSH)     – your IP only
#   80  (HTTP)    – 0.0.0.0/0
#   8000 (API)    – 0.0.0.0/0 (or restrict to frontend only)
```

### 2. SSH into EC2 & Install Docker

```bash
ssh -i your-key.pem ubuntu@<EC2-PUBLIC-IP>

sudo apt-get update -y
sudo apt-get install -y docker.io docker-compose-plugin
sudo usermod -aG docker ubuntu
newgrp docker

# Verify
docker --version
docker compose version
```

### 3. Clone & Configure

```bash
git clone https://github.com/your-org/smart-farming.git
cd smart-farming

# Edit backend/.env
nano backend/.env
# Set OPENWEATHERMAP_API_KEY, MONGO_URI, etc.
```

### 4. Train Model (first time)

```bash
cd backend
pip3 install -r requirements.txt
python3 generate_dataset.py
python3 train_model.py
cd ..
```

### 5. Launch with Docker Compose

```bash
docker compose up -d --build

# Monitor
docker compose logs -f backend
docker compose ps
```

### 6. Configure Nginx (optional – custom domain + HTTPS)

```bash
sudo apt install -y certbot python3-certbot-nginx nginx
sudo certbot --nginx -d yourdomain.com

# Update nginx to proxy port 80 → container port 80 (or 8000)
```

---

## Option B: AWS ECS Fargate (Production-Grade)

### Prerequisites
- AWS CLI configured
- ECR repositories created
- VPC with public/private subnets
- ALB (Application Load Balancer)

### 1. Build & Push Images to ECR

```bash
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
AWS_REGION=us-east-1

# Backend
aws ecr create-repository --repository-name sf-backend --region $AWS_REGION
docker build -t sf-backend ./backend
docker tag sf-backend:latest $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/sf-backend:latest
aws ecr get-login-password | docker login --username AWS --password-stdin $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com
docker push $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/sf-backend:latest

# Frontend
aws ecr create-repository --repository-name sf-frontend --region $AWS_REGION
docker build -t sf-frontend --build-arg VITE_API_BASE_URL=https://api.yourdomain.com ./frontend
docker tag sf-frontend:latest $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/sf-frontend:latest
docker push $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/sf-frontend:latest
```

### 2. Create ECS Cluster

```bash
aws ecs create-cluster --cluster-name smart-farming-cluster --region $AWS_REGION
```

### 3. Store Secrets in AWS SSM Parameter Store

```bash
aws ssm put-parameter \
  --name "/smart-farming/OPENWEATHERMAP_API_KEY" \
  --value "your_key_here" \
  --type SecureString

aws ssm put-parameter \
  --name "/smart-farming/MONGO_URI" \
  --value "mongodb+srv://..." \
  --type SecureString
```

### 4. Create ECS Task Definitions

Create `ecs-task-backend.json`:
```json
{
  "family": "sf-backend",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "containerDefinitions": [{
    "name": "backend",
    "image": "<account>.dkr.ecr.us-east-1.amazonaws.com/sf-backend:latest",
    "portMappings": [{"containerPort": 8000}],
    "environment": [
      {"name": "LOG_LEVEL", "value": "INFO"}
    ],
    "secrets": [
      {"name": "OPENWEATHERMAP_API_KEY", "valueFrom": "arn:aws:ssm:..."},
      {"name": "MONGO_URI", "valueFrom": "arn:aws:ssm:..."}
    ],
    "logConfiguration": {
      "logDriver": "awslogs",
      "options": {
        "awslogs-group": "/ecs/sf-backend",
        "awslogs-region": "us-east-1",
        "awslogs-stream-prefix": "ecs"
      }
    }
  }]
}
```

```bash
aws ecs register-task-definition --cli-input-json file://ecs-task-backend.json
```

### 5. Create ECS Services + ALB

```bash
# Create ALB, target groups, listeners via AWS Console or CloudFormation
# Then create ECS services pointing to task definitions
aws ecs create-service \
  --cluster smart-farming-cluster \
  --service-name sf-backend \
  --task-definition sf-backend \
  --desired-count 2 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-xxx],securityGroups=[sg-xxx],assignPublicIp=ENABLED}" \
  --load-balancers "targetGroupArn=arn:aws:...,containerName=backend,containerPort=8000"
```

---

## Option C: AWS Elastic Beanstalk (Simplest)

```bash
# Install EB CLI
pip install awsebcli

cd smart-farming
eb init smart-farming --platform docker --region us-east-1
eb create smart-farming-prod --instance-type t3.medium
eb deploy

# EB will use docker-compose.yml automatically
```

---

## MongoDB Options

| Option            | Best For         | Command                                      |
|-------------------|------------------|----------------------------------------------|
| Docker (local)    | Development      | Included in docker-compose.yml               |
| MongoDB Atlas     | Production       | Free tier at mongodb.com/cloud/atlas         |
| AWS DocumentDB    | AWS-native       | Fully managed, MongoDB-compatible            |

### MongoDB Atlas (Recommended for Production)

1. Create free cluster at https://cloud.mongodb.com
2. Whitelist EC2/ECS IP (or 0.0.0.0/0 with auth)
3. Get connection string: `mongodb+srv://user:pass@cluster.mongodb.net`
4. Set `MONGO_URI` in backend/.env or SSM

---

## Environment Variables Checklist

| Variable                  | Where           | Description                        |
|---------------------------|-----------------|------------------------------------|
| `OPENWEATHERMAP_API_KEY`  | backend/.env    | Free key from openweathermap.org   |
| `MONGO_URI`               | backend/.env    | MongoDB connection string          |
| `DB_NAME`                 | backend/.env    | MongoDB database name              |
| `ALLOWED_ORIGINS`         | backend/.env    | Frontend URLs (CORS)               |
| `VITE_API_BASE_URL`       | frontend/.env   | Backend API base URL               |
| `LOG_LEVEL`               | backend/.env    | DEBUG / INFO / WARNING             |

---

## Health Checks & Monitoring

```bash
# Check backend health
curl http://your-ec2-ip:8000/health

# View logs
docker compose logs -f backend

# AWS CloudWatch (ECS) – logs auto-streamed when using awslogs driver
aws logs get-log-events --log-group-name /ecs/sf-backend --log-stream-name latest
```

---

## CI/CD with GitHub Actions (Optional)

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to EC2
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: SSH Deploy
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.EC2_HOST }}
          username: ubuntu
          key: ${{ secrets.EC2_KEY }}
          script: |
            cd ~/smart-farming
            git pull origin main
            docker compose pull
            docker compose up -d --build
```

---

## Cost Estimate (AWS)

| Service                     | Tier       | Monthly Cost |
|-----------------------------|------------|--------------|
| EC2 t3.medium               | On-Demand  | ~$30         |
| ECS Fargate (0.5 vCPU/1GB) | 2 tasks    | ~$15         |
| MongoDB Atlas M0            | Free       | $0           |
| ALB                         | Production | ~$16         |
| Data Transfer               | Minimal    | ~$2          |
| **Total (EC2 option)**      |            | **~$32/mo**  |
| **Total (ECS option)**      |            | **~$35/mo**  |
