#!/bin/bash
# 🚀 Complete ATLAS UI Deployment
# Fixes wiring, builds UI, and deploys to Mac mini

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log() { echo -e "${BLUE}[$(date +'%H:%M:%S')]${NC} $1"; }
success() { echo -e "${GREEN}✅ $1${NC}"; }
error() { echo -e "${RED}❌ $1${NC}"; }

echo ""
echo "🚀 ATLAS COMPLETE UI DEPLOYMENT"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

SCRIPT_DIR="/Users/macbookpro/mission-control-claude"

# =============================================================================
# STEP 1: Fix UI Wiring
# =============================================================================

log "Step 1: Fixing UI wiring..."
bash "$SCRIPT_DIR/fix-ui-wiring.sh"
success "UI wiring fixed"
echo ""

# =============================================================================
# STEP 2: Build UI
# =============================================================================

log "Step 2: Building production UI..."
bash "$SCRIPT_DIR/build-atlas-ui.sh"
success "UI built"
echo ""

# =============================================================================
# STEP 3: Deploy Options
# =============================================================================

log "Step 3: Select deployment method..."
echo ""
echo "Choose deployment method:"
echo "  1) PM2 (recommended - auto-restart)"
echo "  2) systemd (production-grade)"
echo "  3) Nginx (fastest static serving)"
echo "  4) Preview only (no deployment)"
echo ""
read -p "Enter choice [1-4]: " DEPLOY_CHOICE

DASHBOARD_DIR="/Users/macbookpro/mission-control-claude/figma-dashboard"

case $DEPLOY_CHOICE in
    1)
        log "Deploying with PM2..."

        # Create PM2 config if not exists
        if [ ! -f "$DASHBOARD_DIR/ecosystem.config.js" ]; then
            cat > "$DASHBOARD_DIR/ecosystem.config.js" << 'EOF'
module.exports = {
  apps: [{
    name: 'atlas-dashboard',
    script: 'npx',
    args: 'vite preview --port 3001 --host 0.0.0.0',
    cwd: process.env.PWD,
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '500M',
    error_file: '../logs/dashboard-error.log',
    out_file: '../logs/dashboard-out.log',
    time: true,
  }]
};
EOF
        fi

        cd "$DASHBOARD_DIR"

        # Stop existing if running
        pm2 delete atlas-dashboard 2>/dev/null || true

        # Start with PM2
        pm2 start ecosystem.config.js
        pm2 save

        success "Dashboard deployed with PM2"
        log "View logs: pm2 logs atlas-dashboard"
        log "Status: pm2 status"
        ;;

    2)
        log "Deploying with systemd..."
        error "systemd deployment requires sudo privileges"
        log "Run these commands manually:"
        echo ""
        echo "sudo nano /etc/systemd/system/atlas-dashboard.service"
        echo ""
        echo "Paste this content:"
        cat << EOF
[Unit]
Description=ATLAS Mission Control Dashboard
After=network.target

[Service]
Type=simple
User=$USER
WorkingDirectory=$DASHBOARD_DIR
ExecStart=/usr/local/bin/npx vite preview --port 3001 --host 0.0.0.0
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF
        echo ""
        echo "Then run:"
        echo "sudo systemctl daemon-reload"
        echo "sudo systemctl enable atlas-dashboard"
        echo "sudo systemctl start atlas-dashboard"
        ;;

    3)
        log "Deploying with Nginx..."
        error "Nginx deployment requires manual configuration"
        log "Edit /usr/local/etc/nginx/nginx.conf and add:"
        echo ""
        cat << EOF
server {
    listen 3001;
    server_name localhost;
    root $DASHBOARD_DIR/dist;
    index index.html;

    location / {
        try_files \$uri \$uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:8765/api/;
    }
}
EOF
        echo ""
        echo "Then: nginx -s reload"
        ;;

    4)
        log "Starting preview server..."
        cd "$DASHBOARD_DIR"
        npx vite preview --port 3001 --host
        ;;

    *)
        error "Invalid choice"
        exit 1
        ;;
esac

echo ""

# =============================================================================
# STEP 4: Verify Deployment
# =============================================================================

log "Step 4: Verifying deployment..."
sleep 3

# Check if Mac mini or local
HOSTNAME=$(hostname)
if [[ "$HOSTNAME" == *"mac-mini"* ]]; then
    URL="http://192.168.1.100:3001"
else
    URL="http://localhost:3001"
fi

if curl -s "$URL" > /dev/null; then
    success "Dashboard is responding at $URL"
else
    error "Dashboard not responding at $URL"
fi

echo ""

# =============================================================================
# FINAL SUMMARY
# =============================================================================

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
success "🎉 DEPLOYMENT COMPLETE!"
echo ""
echo "📊 Access Points:"
echo "   Dashboard: $URL"
echo "   Marketing API: ${URL/3001/8765}/health"
echo "   Projects API: ${URL/3001/8766}/projects"
echo "   Doctor Agent: ${URL/3001/8767}/health"
echo ""
echo "🧪 Test with MOON:"
echo "   ./go-to-the-moon.sh"
echo ""
echo "📝 Logs:"
echo "   Build: /tmp/atlas-ui-build.log"
echo "   Dashboard: $DASHBOARD_DIR/../logs/"
echo ""
echo "🔄 To rebuild UI:"
echo "   ./build-atlas-ui.sh"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
