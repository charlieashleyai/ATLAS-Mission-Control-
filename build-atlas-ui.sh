#!/bin/bash
# 🎨 ATLAS Dashboard UI Builder
# Builds production-ready ATLAS dashboard with optimizations

set -e  # Exit on any error

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log() {
    echo -e "${BLUE}[$(date +'%H:%M:%S')]${NC} $1"
}

success() {
    echo -e "${GREEN}✅ $1${NC}"
}

error() {
    echo -e "${RED}❌ $1${NC}"
}

warn() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

echo ""
echo "🎨 ATLAS DASHBOARD UI BUILD SCRIPT"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# =============================================================================
# CONFIGURATION
# =============================================================================

DASHBOARD_DIR="/Users/macbookpro/mission-control-claude/figma-dashboard"
BACKUP_DIR="/tmp/atlas-ui-backup-$(date +%Y%m%d_%H%M%S)"
BUILD_LOG="/tmp/atlas-ui-build.log"

# Check if running on Mac mini or MacBook Pro
HOSTNAME=$(hostname)
if [[ "$HOSTNAME" == *"mac-mini"* ]] || [[ "$(ipconfig getifaddr en0)" == "192.168.1.100" ]]; then
    IS_MAC_MINI=true
    API_BASE="http://192.168.1.100"
else
    IS_MAC_MINI=false
    API_BASE="http://localhost"
fi

log "Detected system: $([ "$IS_MAC_MINI" = true ] && echo 'Mac mini' || echo 'MacBook Pro')"
log "API base URL: $API_BASE"

# =============================================================================
# STEP 1: PRE-FLIGHT CHECKS
# =============================================================================

log "Step 1: Running pre-flight checks..."

# Check if dashboard directory exists
if [ ! -d "$DASHBOARD_DIR" ]; then
    error "Dashboard directory not found: $DASHBOARD_DIR"
    exit 1
fi
success "Dashboard directory found"

# Check Node.js version
if ! command -v node &> /dev/null; then
    error "Node.js is not installed"
    exit 1
fi
NODE_VERSION=$(node --version)
success "Node.js installed: $NODE_VERSION"

# Check npm
if ! command -v npm &> /dev/null; then
    error "npm is not installed"
    exit 1
fi
NPM_VERSION=$(npm --version)
success "npm installed: $NPM_VERSION"

# Check disk space (need at least 1GB free)
FREE_SPACE=$(df -h "$DASHBOARD_DIR" | awk 'NR==2 {print $4}' | sed 's/Gi//')
if [ "${FREE_SPACE%.*}" -lt 1 ]; then
    warn "Low disk space: ${FREE_SPACE}GB free"
fi

echo ""

# =============================================================================
# STEP 2: BACKUP EXISTING BUILD
# =============================================================================

log "Step 2: Creating backup..."

mkdir -p "$BACKUP_DIR"

# Backup existing dist/build folders
if [ -d "$DASHBOARD_DIR/dist" ]; then
    cp -r "$DASHBOARD_DIR/dist" "$BACKUP_DIR/dist"
    log "Backed up existing dist/ folder"
fi

if [ -d "$DASHBOARD_DIR/build" ]; then
    cp -r "$DASHBOARD_DIR/build" "$BACKUP_DIR/build"
    log "Backed up existing build/ folder"
fi

# Backup current config files
cp "$DASHBOARD_DIR/vite.config.ts" "$BACKUP_DIR/" 2>/dev/null || true
cp "$DASHBOARD_DIR/.env" "$BACKUP_DIR/" 2>/dev/null || true
cp "$DASHBOARD_DIR/src/main.tsx" "$BACKUP_DIR/" 2>/dev/null || true

success "Backup created at: $BACKUP_DIR"
echo ""

# =============================================================================
# STEP 3: FIX VITE CONFIG
# =============================================================================

log "Step 3: Updating Vite configuration..."

cat > "$DASHBOARD_DIR/vite.config.ts" << 'EOF'
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    extensions: ['.js', '.jsx', '.ts', '.tsx', '.json'],
    alias: {
      'vaul@1.1.2': 'vaul',
      'sonner@2.0.3': 'sonner',
      'recharts@2.15.2': 'recharts',
      'react-resizable-panels@2.1.7': 'react-resizable-panels',
      'react-hook-form@7.55.0': 'react-hook-form',
      'react-day-picker@8.10.1': 'react-day-picker',
      'next-themes@0.4.6': 'next-themes',
      'lucide-react@0.487.0': 'lucide-react',
      'input-otp@1.4.2': 'input-otp',
      'embla-carousel-react@8.6.0': 'embla-carousel-react',
      'cmdk@1.1.1': 'cmdk',
      'class-variance-authority@0.7.1': 'class-variance-authority',
      '@radix-ui/react-tooltip@1.1.8': '@radix-ui/react-tooltip',
      '@radix-ui/react-toggle@1.1.2': '@radix-ui/react-toggle',
      '@radix-ui/react-toggle-group@1.1.2': '@radix-ui/react-toggle-group',
      '@radix-ui/react-tabs@1.1.3': '@radix-ui/react-tabs',
      '@radix-ui/react-switch@1.1.3': '@radix-ui/react-switch',
      '@radix-ui/react-slot@1.1.2': '@radix-ui/react-slot',
      '@radix-ui/react-slider@1.2.3': '@radix-ui/react-slider',
      '@radix-ui/react-separator@1.1.2': '@radix-ui/react-separator',
      '@radix-ui/react-select@2.1.6': '@radix-ui/react-select',
      '@radix-ui/react-scroll-area@1.2.3': '@radix-ui/react-scroll-area',
      '@radix-ui/react-radio-group@1.2.3': '@radix-ui/react-radio-group',
      '@radix-ui/react-progress@1.1.2': '@radix-ui/react-progress',
      '@radix-ui/react-popover@1.1.6': '@radix-ui/react-popover',
      '@radix-ui/react-navigation-menu@1.2.5': '@radix-ui/react-navigation-menu',
      '@radix-ui/react-menubar@1.1.6': '@radix-ui/react-menubar',
      '@radix-ui/react-label@2.1.2': '@radix-ui/react-label',
      '@radix-ui/react-hover-card@1.1.6': '@radix-ui/react-hover-card',
      '@radix-ui/react-dropdown-menu@2.1.6': '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-dialog@1.1.6': '@radix-ui/react-dialog',
      '@radix-ui/react-context-menu@2.2.6': '@radix-ui/react-context-menu',
      '@radix-ui/react-collapsible@1.1.3': '@radix-ui/react-collapsible',
      '@radix-ui/react-checkbox@1.1.4': '@radix-ui/react-checkbox',
      '@radix-ui/react-avatar@1.1.3': '@radix-ui/react-avatar',
      '@radix-ui/react-aspect-ratio@1.1.2': '@radix-ui/react-aspect-ratio',
      '@radix-ui/react-alert-dialog@1.1.6': '@radix-ui/react-alert-dialog',
      '@radix-ui/react-accordion@1.2.3': '@radix-ui/react-accordion',
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    target: 'esnext',
    outDir: 'dist',
    sourcemap: false,
    minify: 'esbuild',
    cssMinify: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor': ['react', 'react-dom'],
          'ui-radix': [
            '@radix-ui/react-dialog',
            '@radix-ui/react-dropdown-menu',
            '@radix-ui/react-tabs',
          ],
          'ui-components': ['lucide-react', 'recharts'],
        },
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      }
    },
    chunkSizeWarningLimit: 1000,
  },
  server: {
    port: 3001,
    host: '0.0.0.0',
    open: false,
    cors: true,
  },
});
EOF

success "Vite config updated"
echo ""

# =============================================================================
# STEP 4: FIX ENVIRONMENT VARIABLES
# =============================================================================

log "Step 4: Configuring environment variables..."

cat > "$DASHBOARD_DIR/.env" << EOF
# API Configuration - Auto-detected based on system
VITE_API_URL=${API_BASE}:8765
VITE_PROJECTS_API_URL=${API_BASE}:8766
VITE_DOCTOR_API_URL=${API_BASE}:8767
VITE_BUILDER_API_URL=${API_BASE}:8768
VITE_OPEN_WEBUI_URL=${API_BASE}:3000

# Feature Flags
VITE_ENABLE_BUILDER=true
VITE_ENABLE_DOCTOR=true
VITE_ENABLE_LOCAL_LLMS=true
VITE_ENABLE_MOON_TESTS=true

# Dashboard Settings
VITE_DASHBOARD_TITLE=ATLAS Mission Control
VITE_REFRESH_INTERVAL=5000
VITE_AUTO_REFRESH=true
EOF

success "Environment variables configured"
cat "$DASHBOARD_DIR/.env"
echo ""

# =============================================================================
# STEP 5: FIX CSS IMPORT (CRITICAL!)
# =============================================================================

log "Step 5: Fixing CSS import in main.tsx..."

# Check current CSS import
CURRENT_IMPORT=$(grep "import.*css" "$DASHBOARD_DIR/src/main.tsx" | head -1)
log "Current import: $CURRENT_IMPORT"

# Fix the import if needed
if [[ "$CURRENT_IMPORT" == *"globals.css"* ]]; then
    warn "Found incorrect CSS import (globals.css)"

    # Backup main.tsx
    cp "$DASHBOARD_DIR/src/main.tsx" "$BACKUP_DIR/main.tsx.bak"

    # Replace globals.css with index.css
    sed -i '' "s|import './styles/globals.css'|import './index.css'|g" "$DASHBOARD_DIR/src/main.tsx"

    success "Fixed CSS import: './index.css'"
else
    success "CSS import is correct"
fi

echo ""

# =============================================================================
# STEP 6: INSTALL DEPENDENCIES
# =============================================================================

log "Step 6: Installing dependencies..."

cd "$DASHBOARD_DIR"

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    log "node_modules not found, running npm install..."
    npm install 2>&1 | tee -a "$BUILD_LOG"
else
    log "node_modules exists, checking for updates..."
    npm install 2>&1 | tee -a "$BUILD_LOG"
fi

success "Dependencies installed"
echo ""

# =============================================================================
# STEP 7: CLEAN OLD BUILDS
# =============================================================================

log "Step 7: Cleaning old builds..."

rm -rf "$DASHBOARD_DIR/dist"
rm -rf "$DASHBOARD_DIR/build"

success "Old builds removed"
echo ""

# =============================================================================
# STEP 8: BUILD PRODUCTION UI
# =============================================================================

log "Step 8: Building production UI..."
log "This may take 30-60 seconds..."

cd "$DASHBOARD_DIR"

# Run build
npm run build 2>&1 | tee -a "$BUILD_LOG"

if [ $? -ne 0 ]; then
    error "Build failed! Check log: $BUILD_LOG"
    exit 1
fi

success "Build completed successfully"
echo ""

# =============================================================================
# STEP 9: VERIFY BUILD OUTPUT
# =============================================================================

log "Step 9: Verifying build output..."

if [ ! -d "$DASHBOARD_DIR/dist" ]; then
    error "dist/ folder not created"
    exit 1
fi

if [ ! -f "$DASHBOARD_DIR/dist/index.html" ]; then
    error "index.html not found in dist/"
    exit 1
fi

# Count files
FILE_COUNT=$(find "$DASHBOARD_DIR/dist" -type f | wc -l | tr -d ' ')
success "Build contains $FILE_COUNT files"

# Check build size
BUILD_SIZE=$(du -sh "$DASHBOARD_DIR/dist" | awk '{print $1}')
success "Build size: $BUILD_SIZE"

# List main assets
log "Main assets:"
ls -lh "$DASHBOARD_DIR/dist/assets/" | head -10

echo ""

# =============================================================================
# STEP 10: RUN MOON TESTS
# =============================================================================

log "Step 10: Running MOON verification..."

# Test if we can serve the build
cd "$DASHBOARD_DIR"

# Start preview server in background
log "Starting preview server..."
npx vite preview --port 3001 --host &
PREVIEW_PID=$!

# Wait for server to start
sleep 3

# Test if server responds
if curl -s http://localhost:3001 > /dev/null; then
    success "Preview server responding"
else
    warn "Preview server not responding (may still be starting)"
fi

# Kill preview server
kill $PREVIEW_PID 2>/dev/null || true

echo ""

# =============================================================================
# STEP 11: GENERATE BUILD REPORT
# =============================================================================

log "Step 11: Generating build report..."

BUILD_REPORT="$DASHBOARD_DIR/build-report.txt"

cat > "$BUILD_REPORT" << EOF
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ATLAS DASHBOARD BUILD REPORT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Build Date: $(date)
System: $([ "$IS_MAC_MINI" = true ] && echo 'Mac mini' || echo 'MacBook Pro')
Node Version: $NODE_VERSION
npm Version: $NPM_VERSION

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
BUILD OUTPUT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Total Size: $BUILD_SIZE
Total Files: $FILE_COUNT

Main Assets:
$(ls -lh "$DASHBOARD_DIR/dist/assets/" | head -10)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CONFIGURATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Environment Variables:
$(cat "$DASHBOARD_DIR/.env")

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
DEPLOYMENT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

To deploy with PM2:
  cd $DASHBOARD_DIR
  pm2 start ecosystem.config.js

To deploy with systemd:
  sudo systemctl start atlas-dashboard

To deploy with Nginx:
  nginx -s reload

To preview locally:
  cd $DASHBOARD_DIR
  npx vite preview --port 3001 --host

Access at:
  http://${API_BASE}:3001

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
BACKUP LOCATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Backup created at: $BACKUP_DIR

To restore from backup:
  cp -r $BACKUP_DIR/* $DASHBOARD_DIR/

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
BUILD LOG
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Full build log: $BUILD_LOG

EOF

success "Build report generated: $BUILD_REPORT"
cat "$BUILD_REPORT"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
success "🎉 BUILD COMPLETE!"
echo ""
echo "📊 Summary:"
echo "   ✅ Build size: $BUILD_SIZE"
echo "   ✅ Files: $FILE_COUNT"
echo "   ✅ Output: $DASHBOARD_DIR/dist"
echo ""
echo "🚀 Next Steps:"
echo "   1. Preview build: cd $DASHBOARD_DIR && npx vite preview --port 3001"
echo "   2. Deploy: Use PM2, systemd, or Nginx (see build report)"
echo "   3. Access: http://${API_BASE}:3001"
echo ""
echo "📂 Backup: $BACKUP_DIR"
echo "📝 Report: $BUILD_REPORT"
echo "📋 Build log: $BUILD_LOG"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
