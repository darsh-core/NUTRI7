# Nutri7 EC2 Deployment Guide (MySQL Server + Node.js Express)

This guide walks you through deploying the **Nutri7 Backend API** to an AWS EC2 instance with a local **MySQL Server** (no RDS required) and **Ollama Qwen 3.2 AI**.

---

## 1. Prerequisites
- An AWS EC2 instance (Ubuntu 22.04 or 24.04 LTS, `t3.medium` recommended if running local Qwen 3.2 model).
- AWS Security Group rules configured:
  - **SSH (22)**: My IP or 0.0.0.0/0
  - **Custom TCP (5005)**: 0.0.0.0/0 (Nutri7 Backend API)

---

## 2. Step-by-step Deployment

### Step A: Connect to EC2
```bash
ssh -i your-key.pem ubuntu@<YOUR-EC2-PUBLIC-IP>
```

### Step B: Upload or Clone Nutri7 Codebase
```bash
git clone <YOUR-REPOSITORY-URL> Nutri7
cd Nutri7/backend
```

### Step C: Execute Automated Deploy Script
```bash
chmod +x deploy-ec2.sh
./deploy-ec2.sh
```

### Step D: Optional - Install Ollama Qwen 3.2 Model on EC2
To host the local Qwen 3.2 AI chatbot directly on your EC2 instance:
```bash
curl -fsSL https://ollama.com/install.sh | sh
ollama run qwen2.5:3b
```

---

## 3. Connecting Mobile App to EC2 Server
In your React Native frontend `src/api/apiClient.ts`, set the base URL to your EC2 public IP:

```typescript
const DEFAULT_BASE_URL = 'http://<YOUR-EC2-PUBLIC-IP>:5005/api';
```

---

## 4. Useful Management Commands
- **Check Server Status:** `pm2 status`
- **View Live Logs:** `pm2 logs nutri7-backend`
- **Restart Backend:** `pm2 restart nutri7-backend`
- **Connect to MySQL:** `sudo mysql -u root -p`
