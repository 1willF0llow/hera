# Hera Red Teaming Server - Deployment Guide

This guide covers multiple deployment options for the Hera Red Teaming Server with its web-based dashboard.

## 🚀 Quick Start

### Prerequisites

- Docker and Docker Compose
- Node.js 18+ (for local development)
- Git

### 1. Clone and Setup

```bash
git clone <repository-url>
cd hera
cp env.example .env
```

### 2. Configure Environment

Edit `.env` with your API keys and settings:

```env
# AI Provider API Keys
OPENAI_API_KEY=your_openai_api_key_here
PERPLEXITY_API_KEY=your_perplexity_api_key_here
MANUS_API_KEY=your_manus_api_key_here

# Burp Suite Professional Configuration
BURP_API_URL=http://localhost:8090
BURP_API_KEY=your_burp_api_key_here

# Authentication & Security
AUTH_SECRET=your_jwt_secret_here
JWT_EXPIRY=24h

# Database
POSTGRES_PASSWORD=your_secure_password

# UI Configuration
UI_URL=http://localhost:3000
```

### 3. Deploy with Docker Compose

```bash
# Start all services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f
```

### 4. Access the Dashboard

- **Web Dashboard**: http://localhost:3000
- **API Backend**: http://localhost:3002
- **MCP Server**: http://localhost:3001

## 🐳 Docker Deployment Options

### Option 1: Full Stack (Recommended)

Deploy the complete stack with all services:

```bash
docker-compose up -d
```

This includes:
- Hera MCP Server
- API Backend
- Web Dashboard
- PostgreSQL Database
- Redis Cache
- Optional: Burp Suite Professional
- Optional: OWASP ZAP

### Option 2: Core Services Only

Deploy without optional security tools:

```bash
docker-compose up -d hera-mcp-server hera-api hera-ui postgres redis
```

### Option 3: With Security Tools

Deploy with Burp Suite and OWASP ZAP:

```bash
# Start core services
docker-compose up -d hera-mcp-server hera-api hera-ui postgres redis

# Start security tools
docker-compose --profile burp --profile zap up -d burp-suite owasp-zap
```

## ☸️ Kubernetes Deployment

### 1. Create Namespace

```bash
kubectl create namespace hera
```

### 2. Deploy ConfigMaps and Secrets

```bash
# Create secrets for API keys
kubectl create secret generic hera-secrets \
  --from-literal=openai-api-key=your_key \
  --from-literal=perplexity-api-key=your_key \
  --from-literal=manus-api-key=your_key \
  --from-literal=auth-secret=your_secret \
  --namespace=hera

# Apply configuration
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secrets.yaml
```

### 3. Deploy Services

```bash
# Deploy database
kubectl apply -f k8s/postgres.yaml

# Deploy Redis
kubectl apply -f k8s/redis.yaml

# Deploy API
kubectl apply -f k8s/api.yaml

# Deploy MCP Server
kubectl apply -f k8s/mcp-server.yaml

# Deploy UI
kubectl apply -f k8s/ui.yaml

# Deploy ingress
kubectl apply -f k8s/ingress.yaml
```

### 4. Check Deployment

```bash
kubectl get pods -n hera
kubectl get services -n hera
```

## ☁️ Cloud Deployment

### AWS Deployment

#### Using ECS with Fargate

1. **Build and Push Images**:

```bash
# Build images
docker build -f Dockerfile.mcp -t hera-mcp-server:latest .
docker build -f ui/Dockerfile -t hera-ui:latest ./ui
docker build -f api/Dockerfile -t hera-api:latest ./api

# Tag for ECR
docker tag hera-mcp-server:latest your-account.dkr.ecr.region.amazonaws.com/hera-mcp-server:latest
docker tag hera-ui:latest your-account.dkr.ecr.region.amazonaws.com/hera-ui:latest
docker tag hera-api:latest your-account.dkr.ecr.region.amazonaws.com/hera-api:latest

# Push to ECR
docker push your-account.dkr.ecr.region.amazonaws.com/hera-mcp-server:latest
docker push your-account.dkr.ecr.region.amazonaws.com/hera-ui:latest
docker push your-account.dkr.ecr.region.amazonaws.com/hera-api:latest
```

2. **Deploy with ECS**:

```bash
# Update task definitions with your ECR images
aws ecs register-task-definition --cli-input-json file://aws/ecs-task-definition.json

# Create ECS service
aws ecs create-service --cluster hera-cluster --service-name hera-service --task-definition hera-task
```

#### Using EKS

```bash
# Create EKS cluster
eksctl create cluster --name hera-cluster --region us-west-2 --nodegroup-name hera-nodes

# Deploy to EKS
kubectl apply -f k8s/
```

### Azure Deployment

#### Using Azure Container Instances

```bash
# Create resource group
az group create --name hera-rg --location eastus

# Deploy container instances
az container create --resource-group hera-rg --name hera-mcp-server --image your-registry.azurecr.io/hera-mcp-server:latest

az container create --resource-group hera-rg --name hera-ui --image your-registry.azurecr.io/hera-ui:latest
```

#### Using Azure Kubernetes Service

```bash
# Create AKS cluster
az aks create --resource-group hera-rg --name hera-aks --node-count 3 --enable-addons monitoring

# Get credentials
az aks get-credentials --resource-group hera-rg --name hera-aks

# Deploy
kubectl apply -f k8s/
```

### Google Cloud Deployment

#### Using Google Kubernetes Engine

```bash
# Create GKE cluster
gcloud container clusters create hera-cluster --zone us-central1-a --num-nodes 3

# Get credentials
gcloud container clusters get-credentials hera-cluster --zone us-central1-a

# Deploy
kubectl apply -f k8s/
```

## 🏠 Local Development

### Prerequisites

- Node.js 18+
- npm or yarn
- PostgreSQL (optional, SQLite for development)

### Setup

1. **Install Dependencies**:

```bash
# Install MCP Server dependencies
npm install

# Install UI dependencies
cd ui && npm install && cd ..

# Install API dependencies
cd api && npm install && cd ..
```

2. **Configure Environment**:

```bash
cp env.example .env
# Edit .env with your settings
```

3. **Start Development Servers**:

```bash
# Terminal 1: MCP Server
npm run dev

# Terminal 2: API Backend
cd api && npm run dev

# Terminal 3: UI Frontend
cd ui && npm run dev
```

4. **Access Services**:

- UI Dashboard: http://localhost:3000
- API Backend: http://localhost:3002
- MCP Server: http://localhost:3001

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `development` |
| `PORT` | Server port | `3001` |
| `LOG_LEVEL` | Logging level | `info` |
| `OPENAI_API_KEY` | OpenAI API key | Required |
| `PERPLEXITY_API_KEY` | Perplexity API key | Required |
| `MANUS_API_KEY` | Manus API key | Required |
| `BURP_API_URL` | Burp Suite API URL | `http://localhost:8090` |
| `BURP_API_KEY` | Burp Suite API key | Required |
| `AUTH_SECRET` | JWT secret key | Required |
| `DATABASE_URL` | Database connection string | `sqlite:///app/data/hera.db` |

### Approved Targets Configuration

Edit `config/approved-targets.json`:

```json
{
  "domains": [
    {
      "domain": "example.com",
      "description": "Test domain for red teaming exercises",
      "approvedBy": "security-team",
      "approvedAt": "2024-01-01T00:00:00Z",
      "scope": ["*.example.com", "api.example.com"]
    }
  ],
  "ipRanges": [
    {
      "range": "192.168.1.0/24",
      "description": "Internal test network",
      "approvedBy": "security-team",
      "approvedAt": "2024-01-01T00:00:00Z"
    }
  ],
  "restrictions": {
    "maxConcurrentScans": 5,
    "allowedTools": ["nmap", "burp-suite", "owasp-zap", "nikto"],
    "forbiddenActions": ["exploitation", "data-exfiltration", "persistence"],
    "timeWindows": {
      "start": "09:00",
      "end": "17:00",
      "timezone": "UTC"
    }
  }
}
```

## 📊 Monitoring and Logging

### Health Checks

All services include health check endpoints:

- MCP Server: `GET /health`
- API Backend: `GET /health`
- UI Dashboard: `GET /api/health`

### Logging

Logs are stored in the `logs/` directory:

- `audit.log` - Audit trail of all operations
- `error.log` - Error logs
- `access.log` - Access logs

### Monitoring with Prometheus

```yaml
# prometheus.yml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'hera-mcp-server'
    static_configs:
      - targets: ['hera-mcp-server:3001']
  
  - job_name: 'hera-api'
    static_configs:
      - targets: ['hera-api:3001']
```

## 🔒 Security Considerations

### Production Security

1. **Change Default Secrets**:
   ```bash
   # Generate secure secrets
   openssl rand -base64 32  # For AUTH_SECRET
   openssl rand -base64 32  # For JWT_SECRET
   ```

2. **Enable TLS**:
   ```yaml
   # docker-compose.yml
   services:
     nginx:
       image: nginx:alpine
       ports:
         - "443:443"
       volumes:
         - ./ssl:/etc/ssl/certs
       command: nginx -c /etc/nginx/nginx.conf
   ```

3. **Network Security**:
   - Use private networks
   - Implement firewall rules
   - Enable VPN access only

4. **Database Security**:
   - Use strong passwords
   - Enable encryption at rest
   - Regular backups

### Access Control

- Implement RBAC (Role-Based Access Control)
- Use strong authentication
- Regular security audits
- Monitor access logs

## 🚨 Troubleshooting

### Common Issues

1. **Port Conflicts**:
   ```bash
   # Check port usage
   netstat -tulpn | grep :3000
   
   # Change ports in docker-compose.yml
   ```

2. **Permission Issues**:
   ```bash
   # Fix file permissions
   sudo chown -R $USER:$USER .
   chmod -R 755 .
   ```

3. **Database Connection Issues**:
   ```bash
   # Check database status
   docker-compose logs postgres
   
   # Reset database
   docker-compose down -v
   docker-compose up -d postgres
   ```

4. **API Key Issues**:
   ```bash
   # Verify API keys
   curl -H "Authorization: Bearer $OPENAI_API_KEY" \
        https://api.openai.com/v1/models
   ```

### Log Analysis

```bash
# View all logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f hera-mcp-server
docker-compose logs -f hera-api
docker-compose logs -f hera-ui

# Filter error logs
docker-compose logs | grep ERROR
```

## 📈 Scaling

### Horizontal Scaling

```yaml
# k8s/mcp-server.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: hera-mcp-server
spec:
  replicas: 3
  selector:
    matchLabels:
      app: hera-mcp-server
  template:
    spec:
      containers:
      - name: hera-mcp-server
        image: hera-mcp-server:latest
        resources:
          requests:
            memory: "512Mi"
            cpu: "250m"
          limits:
            memory: "1Gi"
            cpu: "500m"
```

### Load Balancing

```yaml
# nginx.conf
upstream hera_backend {
    server hera-api-1:3001;
    server hera-api-2:3001;
    server hera-api-3:3001;
}

server {
    listen 80;
    location /api/ {
        proxy_pass http://hera_backend;
    }
}
```

## 🔄 Backup and Recovery

### Database Backup

```bash
# PostgreSQL backup
docker-compose exec postgres pg_dump -U hera hera > backup.sql

# Restore
docker-compose exec -T postgres psql -U hera hera < backup.sql
```

### Configuration Backup

```bash
# Backup configuration
tar -czf hera-config-backup.tar.gz config/ logs/ .env

# Restore
tar -xzf hera-config-backup.tar.gz
```

## 📞 Support

For deployment issues:

1. Check the logs: `docker-compose logs -f`
2. Verify environment variables
3. Check network connectivity
4. Review security group/firewall rules
5. Contact support with logs and configuration

## 🎯 Next Steps

After successful deployment:

1. **Configure Approved Targets** - Add your testing scope
2. **Set Up AI Providers** - Configure API keys
3. **Test Security Tools** - Verify Burp Suite and OWASP ZAP integration
4. **Create First Operation** - Start with a simple web application scan
5. **Review Results** - Analyze findings and generate reports
6. **Set Up Monitoring** - Configure alerts and dashboards
