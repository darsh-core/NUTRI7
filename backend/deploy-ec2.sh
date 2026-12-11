#!/bin/bash
# ==============================================================================
# Nutri7 EC2 Deployment Script (Ubuntu 22.04 / 24.04 LTS)
# Installs Node.js, MySQL Server (No RDS), PM2, imports Schema & Seeds Data
# ==============================================================================

set -e

echo "🚀 Starting Nutri7 Backend EC2 Setup & Deployment..."

# 1. Update system packages
sudo apt update && sudo apt upgrade -y

# 2. Install Node.js 20 LTS & npm
if ! command -v node &> /dev/null; then
  echo "📦 Installing Node.js..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt install -y nodejs
fi
echo "✅ Node version: $(node -v)"
echo "✅ npm version: $(npm -v)"

# 3. Install MySQL Server (Local on EC2, No RDS)
if ! command -v mysql &> /dev/null; then
  echo "🐬 Installing MySQL Server..."
  sudo apt install -y mysql-server
  sudo systemctl start mysql
  sudo systemctl enable mysql
fi
echo "✅ MySQL Server active."

# 4. Configure MySQL Database & User
DB_NAME="nutri7_db"
DB_USER="nutri7_user"
DB_PASS="Nutri7_SecurePass_2026!"

echo "🔐 Setting up MySQL database and permissions..."
sudo mysql -e "CREATE DATABASE IF NOT EXISTS ${DB_NAME};"
sudo mysql -e "CREATE USER IF NOT EXISTS '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASS}';"
sudo mysql -e "GRANT ALL PRIVILEGES ON ${DB_NAME}.* TO '${DB_USER}'@'localhost';"
sudo mysql -e "FLUSH PRIVILEGES;"

# 5. Install Backend Dependencies
echo "📦 Installing backend npm packages..."
npm install --production

# 6. Initialize Schema and Seed Data
echo "🌱 Running MySQL schema and initial seed data..."
export DB_HOST="localhost"
export DB_PORT="3306"
export DB_USER="${DB_USER}"
export DB_PASSWORD="${DB_PASS}"
export DB_NAME="${DB_NAME}"

npm run seed

# 7. Install PM2 process manager for 24/7 background execution
if ! command -v pm2 &> /dev/null; then
  echo "⚙️ Installing PM2..."
  sudo npm install -g pm2
fi

# 8. Start/Restart Application with PM2
echo "🚀 Launching Nutri7 Express API server under PM2..."
pm2 stop nutri7-backend 2>/dev/null || true
pm2 start src/index.js --name "nutri7-backend"
pm2 save
sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u $USER --hp /home/$USER 2>/dev/null || true

echo "=========================================================================="
echo "🎉 NUTRI7 BACKEND DEPLOYMENT COMPLETE!"
echo "📡 Server listening on port 5005"
echo "🐬 Database: Local MySQL on EC2 (${DB_NAME})"
echo "=========================================================================="
