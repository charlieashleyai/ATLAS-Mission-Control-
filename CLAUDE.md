# ATLAS Mission Control - Project Memory

## Project Overview
ATLAS (Autonomous Task & Learning Automation System) is a deployment orchestration repository for an AI operations center running on Mac mini hardware (192.168.1.100). This repo contains deployment scripts, build automation, and documentation — not the application code itself.

## Architecture
- **8 AI Agents** (Strategy Director, SEO Analyst, SEO Writer, Compliance QA, Social Media, Email Campaign, Builder, Doctor/R2D2)
- **Frontend:** React 18 + TypeScript + Vite + Tailwind + shadcn/ui (Port 3001)
- **Backend:** 4 Flask (Python) services on Ports 8765-8768
- **Database:** SQLite + Qdrant vector store (Mem0)
- **LLM:** OpenAI GPT-4o + Anthropic Claude
- **Testing:** MOON framework (`go-to-the-moon.sh`)

## Client Projects

### fitech / castnets.com (Hub Automation client)
- **E-commerce stack:** WooCommerce + HubSpot CRM + Shippo (shipping/tracking)
- **Contact:** charles@hubautomation.io / sales@hubautomation.io

#### Open Issue: WooCommerce Tracking Emails (2026-03-19)
- **Problem:** Retail customers receive "order shipped" emails WITHOUT tracking numbers
- **Affected systems:** WooCommerce order processing, Shippo tracking integration, HubSpot custom tracking field, transactional email templates
- **Root cause:** Not yet determined — requires access to WooCommerce REST API, HubSpot private app, Shippo API, and SFTP to the castnets.com server
- **Required credentials (not yet provided):**
  1. WooCommerce REST API Consumer Key + Secret (castnets.com)
  2. HubSpot private app access token
  3. Shippo API token
  4. SFTP credentials for castnets.com server
  5. Email access for sales@hubautomation.io (test orders)
- **Status:** BLOCKED — awaiting credentials and access

## Key Files
- `MAC_MINI_ATLAS_DEPLOYMENT_PROMPT.md` — Full deployment guide (1,684 lines)
- `build-atlas-ui.sh` — React/Vite dashboard build
- `deploy-atlas-ui-complete.sh` — Complete deployment orchestrator
- `fix-ui-wiring.sh` — Connects UI to real backend APIs
- `go-to-the-moon.sh` — MOON testing framework

## Development Notes
- Git user: Charles - Hub Automation (charles@hubautomation.io)
- No `.env` files in repo (gitignored) — credentials via environment variables
- Deployment targets: PM2 (recommended), systemd, Nginx, or preview mode
- Mac mini at 192.168.1.100; development on MacBook Pro (localhost)
