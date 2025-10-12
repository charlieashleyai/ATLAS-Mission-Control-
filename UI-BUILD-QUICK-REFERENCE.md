# 🎨 ATLAS UI Build - Quick Reference

## One-Command Deployment

```bash
./deploy-atlas-ui-complete.sh
```

Choose option 1 (PM2) → Done! ✅

---

## Individual Scripts

### Build Only
```bash
./build-atlas-ui.sh
```
**Output:** `figma-dashboard/dist/` (~2-3MB)

### Fix Wiring Only
```bash
./fix-ui-wiring.sh
```
**Output:** Updated components with real APIs

---

## Access Points

| Service | URL |
|---------|-----|
| Dashboard | http://192.168.1.100:3001 |
| Marketing API | http://192.168.1.100:8765 |
| Projects API | http://192.168.1.100:8766 |
| Doctor Agent | http://192.168.1.100:8767 |
| Builder API | http://192.168.1.100:8768 |
| Open WebUI | http://192.168.1.100:3000 |

---

## PM2 Commands

```bash
pm2 status                  # Check status
pm2 logs atlas-dashboard    # View logs
pm2 restart atlas-dashboard # Restart
pm2 monit                   # Real-time monitoring
pm2 stop atlas-dashboard    # Stop
```

---

## Quick Fixes

### Dashboard Not Loading
```bash
pm2 restart atlas-dashboard
```

### Ugly Buttons (CSS Issue)
```bash
# Fix CSS import
sed -i '' "s|globals.css|index.css|g" figma-dashboard/src/main.tsx
./build-atlas-ui.sh
pm2 restart atlas-dashboard
```

### Mock Data Showing
```bash
./fix-ui-wiring.sh
./build-atlas-ui.sh
pm2 restart atlas-dashboard
```

### Port 3001 in Use
```bash
lsof -i :3001
kill -9 [PID]
pm2 restart atlas-dashboard
```

---

## Verification

```bash
# Test dashboard responds
curl -I http://192.168.1.100:3001

# Run MOON tests
./go-to-the-moon.sh

# Check build size
du -sh figma-dashboard/dist/
```

---

## File Locations

```
mission-control-claude/
├── deploy-atlas-ui-complete.sh  # Main orchestrator
├── build-atlas-ui.sh             # Build script
├── fix-ui-wiring.sh              # Wiring fixes
├── figma-dashboard/
│   ├── dist/                     # Production build
│   ├── ecosystem.config.js       # PM2 config
│   └── build-report.txt          # Build details
└── logs/
    ├── dashboard-error.log       # Error logs
    └── dashboard-out.log         # Output logs
```

---

## Build Output

```
dist/
├── index.html                 # 2KB
├── assets/
│   ├── index-[hash].js       # 800KB (main)
│   ├── vendor-[hash].js      # 200KB (React)
│   ├── ui-radix-[hash].js    # 150KB (Radix UI)
│   ├── ui-components-[hash].js # 100KB (Charts)
│   └── index-[hash].css      # 50KB (Tailwind)
└── favicon.ico

Total: ~2.5MB
```

---

## Environment Variables

Auto-configured based on system:

```bash
# Mac mini
VITE_API_URL=http://192.168.1.100:8765

# MacBook Pro
VITE_API_URL=http://localhost:8765
```

---

## Manual Steps After Wiring Fix

1. Add to `marketing-agents-api-with-memory.py`:
   - Copy code from `agent-tool-management.py`
   - Copy code from `open-webui-proxy.py`

2. Update `App.tsx`:
   ```typescript
   import { ProjectsView } from './components/views/ProjectsView';
   // Add to routes
   ```

3. Rebuild:
   ```bash
   ./build-atlas-ui.sh
   ```

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Build fails | `rm -rf node_modules dist && npm install && npm run build` |
| CSS not loading | Check `main.tsx` imports `./index.css` |
| Mock data | Run `./fix-ui-wiring.sh` |
| PM2 not starting | `pm2 delete atlas-dashboard && pm2 start ecosystem.config.js` |
| Port in use | `lsof -i :3001` then `kill -9 [PID]` |

---

## Performance Targets

✅ Load time: <3s
✅ Bundle size: <3MB
✅ First paint: <1.5s
✅ Lighthouse: >90

---

## Success Checklist

- [ ] Dashboard loads at http://192.168.1.100:3001
- [ ] Apple-inspired design renders correctly
- [ ] All 46 views accessible
- [ ] Real agent data showing
- [ ] Tool toggles working
- [ ] No console errors
- [ ] PM2 shows "online" status
- [ ] MOON tests pass

---

**Need help? Check:** `UI-BUILD-SCRIPTS-README.md`
