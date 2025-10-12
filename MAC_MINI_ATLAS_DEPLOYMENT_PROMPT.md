# ATLAS Mission Control - Mac Mini Production Deployment

## 🎯 Executive Summary

Deploy ATLAS Mission Control as the **primary production system** on Mac mini (192.168.1.100), transitioning from development on MacBook Pro to full-scale autonomous AI operations center. The Mac mini will run the complete ATLAS dashboard with visual interface (not headless) plus all backend services, leveraging its superior compute resources for 24/7 autonomous agent operations.

---

## 📊 Business Goals

### Primary Objectives

1. **Cost Reduction**: Reduce API costs by 80% using local LLMs (Qwen 2.5 Coder 32B, DeepSeek R1 14B, Llama 3.3 70B)
2. **24/7 Autonomous Operations**: Builder agent working continuously on Goal → Project → Task pipeline
3. **Production Stability**: Rock-solid system with 99.9% uptime for marketing operations
4. **Scalability**: Support 6+ specialized marketing agents running concurrent campaigns
5. **Data Sovereignty**: All AI operations and data stored locally, zero cloud dependency for sensitive work

### Business Impact

- **Revenue Generation**: Marketing agents operate autonomously generating leads, content, campaigns
- **Productivity Multiplier**: 1 human + 6 AI agents = 10x output capacity
- **Innovation Speed**: Builder agent ships features while you sleep
- **Competitive Advantage**: Cutting-edge autonomous AI system unavailable to competitors

---

## 🏗️ System Architecture

### Hardware: Mac Mini (192.168.1.100)

**Specs:**
- Apple Silicon (M1/M2) - Neural Engine for ML acceleration
- 16GB+ unified memory
- Fast SSD storage
- 10 Gigabit Ethernet (local network)
- Connected to display (NOT headless)

**Why Mac Mini:**
- **Horsepower**: Can run multiple local LLMs simultaneously
- **Always-On**: Designed for 24/7 server operation
- **Power Efficient**: ~10W idle, ~40W under load
- **Visual Access**: Full GUI for monitoring ATLAS dashboard
- **Local Network**: <1ms latency to MacBook Pro

### Software Stack

```
┌─────────────────────────────────────────────────────────┐
│                    ATLAS Dashboard                       │
│              (React + Vite + Tailwind)                  │
│                    Port: 3001                           │
│         📊 46 Views │ 🎨 Apple Design                  │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│              Marketing Agents API (Flask)               │
│                    Port: 8765                           │
│   ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│   │ Agent 1  │  │ Agent 2  │  │ Agent 6  │            │
│   │Strategy  │  │SEO Res.  │  │Email Mgr │            │
│   └──────────┘  └──────────┘  └──────────┘            │
│                                                         │
│   📦 Mem0 Memory Layer (Qdrant + OpenAI Embeddings)   │
│   🎭 Playwright Workspace Pool (3 concurrent)         │
└─────────────────────────────────────────────────────────┘
                            │
                ┌───────────┴────────────┐
                ▼                        ▼
    ┌───────────────────┐    ┌───────────────────┐
    │  Projects & Tasks │    │   Doctor Agent    │
    │     API (Flask)   │    │  (Auto-Healer)   │
    │    Port: 8766     │    │   Port: 8767     │
    │                   │    │                   │
    │ SQLite Database   │    │ System Monitor   │
    │ Goal→Project→Task │    │ Self-Healing     │
    └───────────────────┘    └───────────────────┘
                            │
                            ▼
            ┌────────────────────────────┐
            │   GPT-5 Builder Agent      │
            │        Port: 8768          │
            │                            │
            │  🤖 Autonomous Builder     │
            │  🌙 MOON Test Integration  │
            │  📝 Code Generation        │
            │  ⚡ 24/7 Task Processing   │
            └────────────────────────────┘
                            │
                            ▼
            ┌────────────────────────────┐
            │      Open WebUI            │
            │   (AI Copilot Backend)     │
            │        Port: 3000          │
            │                            │
            │ 🦙 Qwen 2.5 Coder 32B     │
            │ 🧠 DeepSeek R1 14B        │
            │ 🦜 Llama 3.3 70B          │
            │ 💻 CodeLlama 34B          │
            │                            │
            │ 🔌 OpenAI/Anthropic APIs  │
            └────────────────────────────┘
```

---

## 🤖 Agent Architecture

### Agent 1: Strategy Director (Campaign Strategist)
**ID:** `agent_e5294862`
**Model:** GPT-4o (API) with fallback to Qwen 2.5 Coder 32B (local)
**Port:** 8765 (Marketing API)

**Job:**
- Marketing strategy development
- Competitive intelligence analysis
- ROI optimization
- Campaign planning

**Tools & Capabilities:**
1. `screenshot_and_analyze(url, focus)` - Visual website analysis (30-90s processing)
2. `analyze_image(image_url, focus)` - Marketing asset analysis (10-15s)
3. `web_search(query)` - Trend research via Serper API (5s)
4. `retrieve_best_practices()` - Mem0 semantic memory retrieval
5. `update_expertise(task, outcome)` - Learn from campaign results

**Memory System:**
- **Semantic**: Marketing strategies, best practices, industry knowledge
- **Episodic**: Past campaign outcomes, A/B test results
- **Procedural**: Campaign templates, strategy frameworks

**UI Integration:**
- Enable/disable tool checkboxes in AgentsView
- Real-time status monitoring
- Task assignment from Projects system

---

### Agent 2: SEO Research Analyst
**ID:** `agent_f986a7dc`
**Model:** GPT-4o-mini (API) with fallback to DeepSeek R1 14B (local)
**Port:** 8765

**Job:**
- Keyword research
- SEO strategy development
- Competitor analysis
- SERP monitoring

**Tools & Capabilities:**
1. `search_keywords(topic, count)` - Keyword discovery via Serper
2. `get_autocomplete_suggestions(query)` - Search suggestion mining
3. `search_with_fallback(query)` - SERP data (Serper → DuckDuckGo)
4. `analyze_competitor_page(url)` - SEO competitor analysis
5. `retrieve_best_practices()` - Mem0 memory retrieval

**Homegrown SEO Tools:**
- `homegrown_seo/serp_scraper.py` - Multi-source SERP data
- `homegrown_seo/page_analyzer.py` - Content + technical SEO analysis

**Memory System:**
- **Semantic**: SEO techniques, algorithm knowledge, ranking factors
- **Episodic**: Successful keyword strategies, ranking improvements
- **Procedural**: SEO audit checklists, optimization workflows

---

### Agent 3: SEO Content Writer
**ID:** `agent_892e2110`
**Model:** GPT-4o (API) with fallback to Llama 3.3 70B (local)
**Port:** 8765

**Job:**
- SEO-optimized blog posts, landing pages, ad copy
- Content planning and ideation
- Tone/voice consistency
- Performance tracking

**Tools & Capabilities:**
1. `search_with_fallback(query)` - Research for content creation
2. `analyze_page_content(url)` - Analyze competitor content
3. `web_search(query)` - Topic research
4. `retrieve_best_practices()` - High-performing content patterns
5. `update_expertise(content_type, metrics)` - Learn from engagement data

**Memory System:**
- **Semantic**: Writing techniques, SEO principles, content frameworks
- **Episodic**: Top-performing articles, engagement metrics
- **Procedural**: Content templates, editorial guidelines

---

### Agent 4: Compliance QA
**ID:** `agent_a2110b7f`
**Model:** GPT-4o-mini (API)
**Port:** 8765

**Job:**
- Content quality assurance
- Legal/compliance verification
- Brand guideline enforcement
- Fact-checking

**Tools & Capabilities:**
1. `analyze_content(text)` - Quality and compliance checks (pure LLM)
2. `retrieve_guidelines()` - Mem0 compliance rules
3. `update_checklist(issue_type, resolution)` - Learn from issues

**Memory System:**
- **Semantic**: Compliance rules, brand guidelines, legal requirements
- **Episodic**: Past compliance issues, resolutions
- **Procedural**: QA checklists, review workflows

---

### Agent 5: Social Media Manager
**ID:** `agent_6c1bd4e2`
**Model:** GPT-4o (API) with fallback to Llama 3.3 70B (local)
**Port:** 8765

**Job:**
- Social media content creation
- Platform-specific optimization
- Trend monitoring
- Engagement strategy

**Tools & Capabilities:**
1. `screenshot_and_analyze(url, focus)` - Social profile analysis
2. `analyze_image(image_url, focus)` - Post image analysis
3. `web_search(query)` - Trend research
4. `retrieve_best_practices(platform)` - Platform-specific strategies
5. `update_performance(platform, metrics)` - Learn from engagement

**Memory System:**
- **Semantic**: Platform algorithms, best practices per network
- **Episodic**: Viral posts, engagement patterns
- **Procedural**: Posting schedules, content calendars

---

### Agent 6: Email Campaign Manager
**ID:** `agent_8f3c92d1`
**Model:** GPT-4o-mini (API) with fallback to DeepSeek R1 14B (local)
**Port:** 8765

**Job:**
- Email marketing campaigns
- A/B test design
- Conversion optimization
- List segmentation

**Tools & Capabilities:**
1. `browser_use(task)` - Playwright automation (FUTURE - not yet implemented)
2. `web_search(query)` - Email best practices research
3. `retrieve_templates(campaign_type)` - Mem0 high-converting templates
4. `update_performance(template_id, metrics)` - Learn from open/click rates

**Memory System:**
- **Semantic**: Email marketing principles, deliverability knowledge
- **Episodic**: Successful campaigns, A/B test results
- **Procedural**: Email templates, segmentation rules

---

### Agent 7: Mission Control Builder
**ID:** `builder::agent_c5be849a`
**Model:** GPT-4o (API) with Code Interpreter
**Port:** 8768

**Job:**
- **Autonomous 24/7 Development**: Build features while you sleep
- Task-driven development from Projects/Tasks system
- MOON-verified deployments (zero-failure policy)
- Self-improving codebase

**Tools & Capabilities:**
1. `code_interpreter` - Execute Python code in sandbox
2. `poll_tasks()` - Get next pending task from Projects API
3. `generate_code(task_spec)` - AI-powered code generation
4. `execute_code(code)` - Run generated code
5. `run_moon_test(test_name)` - Verify with MOON test suite
6. `commit_code(message)` - Git commit successful changes
7. `update_task_status(task_id, status, result)` - Report completion

**Autonomous Loop:**
```python
while True:
    task = poll_tasks()  # Get next pending task
    if task:
        code = generate_code(task.description)
        execute_code(code)
        test_result = run_moon_test(task.validation_test)

        if test_result.passed:
            commit_code(f"✅ Completed: {task.name}")
            update_task_status(task.id, "completed", test_result)
        else:
            update_task_status(task.id, "failed", test_result.errors)
            # Doctor Agent will analyze and create fix task

    time.sleep(60)  # Check every minute
```

**Memory System:**
- **Semantic**: Code patterns, best practices, architecture knowledge
- **Episodic**: Successful builds, failed attempts, bug fixes
- **Procedural**: Build scripts, test procedures, deployment checklists

**MOON Integration:**
- Every build is MOON-tested before commit
- Zero tolerance for failures
- Automatic rollback on test failure

---

### Agent 8: Doctor Agent (R2D2)
**ID:** `doctor_agent`
**Model:** GPT-4o-mini (API)
**Port:** 8767

**Job:**
- System health monitoring
- Automatic issue detection and healing
- Performance analysis
- Maintenance scheduling

**Tools & Capabilities:**
1. `monitor_services()` - Check all system health endpoints
2. `analyze_logs()` - Detect patterns in error logs
3. `auto_heal(issue)` - Automatic fix application
4. `create_fix_task(issue)` - Generate task for Builder if can't auto-fix
5. `schedule_maintenance()` - Proactive maintenance

**Auto-Healer Features:**
- Service restart on crashes
- Database cleanup
- Memory leak detection
- API rate limit management
- Disk space monitoring

**Memory System:**
- **Semantic**: System architecture, error patterns, solutions
- **Episodic**: Past issues and resolutions
- **Procedural**: Diagnostic workflows, healing procedures

**Integration with Builder:**
- Creates tasks for Builder when manual intervention needed
- Tracks task outcomes to learn better healing strategies

---

## 🗄️ Data & Memory Systems

### Mem0 Memory Layer

**Currently Installed:** ✅ `mem0ai==0.1.118`

**Configuration:**
```python
config = {
    "vector_store": {
        "provider": "qdrant",
        "config": {
            "collection_name": "agent_memories",
            "path": ".mem0/qdrant"  # Local vector DB
        }
    },
    "embedder": {
        "provider": "openai",
        "config": {
            "model": "text-embedding-3-small",
            "api_key": os.getenv('OPENAI_API_KEY')
        }
    }
}
```

**Memory Types Implemented:**
1. **Semantic Memory**: Facts, best practices, domain knowledge (persistent)
2. **Episodic Memory**: Past interactions, outcomes, learnings (persistent)
3. **Procedural Memory**: Templates, workflows, checklists (file-based)

**Memory Organization:**
- Per-agent memory isolation
- Metadata tagging (source, category, section)
- Semantic search retrieval
- Performance tracking

**Encoding Standard:**
Yes! Mem0 enforces a consistent encoding:
- Vector embeddings via OpenAI `text-embedding-3-small`
- Metadata schema: `{source, agent_id, task_type, category}`
- Automatic deduplication
- Relevance scoring

---

### MCP Memory Keeper (Claude Code Memory)

**Currently Installed:** ✅ via MCP

**Features:**
- Persistent context across Claude Code sessions
- Channel-based organization (e.g., by git branch)
- Categories: task, decision, progress, note, error, warning
- Priorities: high, normal, low
- Git integration for automatic context correlation
- Checkpoints for snapshots
- Batch operations
- Context compression

**Organization Framework:**
- **Channels**: Project/feature-based organization
- **Categories**: Type classification
- **Priorities**: Importance ranking
- **Time-based queries**: "Show me tasks from last 7 days"
- **Pattern matching**: Glob-style key searches

**Memory Enhancements Researched:**
1. **MemGPT/Letta**: Hierarchical memory (main context + external context)
2. **Cognee**: ECL pipeline (Extract, Cognify, Load) with graph-based memory
3. **LangMem**: Semantic + Episodic + Procedural taxonomy
4. **CoALA Framework**: Cognitive architecture for language agents

**Recommendation:** Current setup (Mem0 + MCP Memory Keeper) provides:
- ✅ Memory taxonomy (semantic, episodic, procedural)
- ✅ Hierarchical organization (channels, categories, priorities)
- ✅ Compression (via Mem0 vector embeddings)
- ✅ Persistent storage
- ⚠️ **Gap**: Graph-based relationships between memories (could add Cognee)

---

### SQLite Databases

**projects_tasks.db** (Port 8766)
```sql
-- Hierarchical project structure
CREATE TABLE projects (
    id TEXT PRIMARY KEY,
    name TEXT,
    phase_number INTEGER,
    status TEXT,
    priority TEXT,
    progress_percentage REAL
);

-- Tasks with parent-child relationships
CREATE TABLE tasks (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    parent_task_id TEXT,  -- For subtasks!
    assigned_to TEXT,     -- Agent assignment
    validation_test TEXT, -- MOON test name
    test_passed BOOLEAN,
    FOREIGN KEY (project_id) REFERENCES projects(id),
    FOREIGN KEY (parent_task_id) REFERENCES tasks(id)
);

-- Doctor notes attached to tasks
CREATE TABLE doctor_notes (
    id TEXT PRIMARY KEY,
    task_id TEXT,
    note_type TEXT,  -- error, warning, fix, insight
    severity TEXT,
    content TEXT,
    FOREIGN KEY (task_id) REFERENCES tasks(id)
);
```

**doctor_memory.db** (Port 8767)
```sql
-- System health history
-- Issue patterns
-- Fix success rates
-- Performance metrics
```

---

## 🔧 Service Configuration

### Service Ports

```
3000  - Open WebUI (local LLMs + API proxies)
3001  - ATLAS Dashboard (React + Vite)
8765  - Marketing Agents API (6 agents + memory)
8766  - Projects & Tasks API (Goal→Project→Task)
8767  - Doctor Agent API (health + auto-healing)
8768  - Builder Agent API (autonomous development)
```

### Environment Variables

**Required API Keys:**
```bash
OPENAI_API_KEY=sk-...           # For GPT-4o, embeddings
ANTHROPIC_API_KEY=sk-ant-...    # For Claude (future)
SERPER_API_KEY=...              # For web search
```

**System Configuration:**
```bash
# Ports
MARKETING_API_PORT=8765
PROJECTS_API_PORT=8766
DOCTOR_API_PORT=8767
BUILDER_API_PORT=8768
DASHBOARD_PORT=3001
OPEN_WEBUI_PORT=3000

# Paths
PROJECT_ROOT=/Users/[username]/mission-control-claude
MEMORY_PATH=/Users/[username]/mission-control-claude/.mem0
MCP_DATA_PATH=~/mcp-data/memory-keeper

# Features
WEBUI_AUTH=false  # No auth for local access
PLAYWRIGHT_MAX_CONCURRENT=3
BUILDER_AUTONOMOUS=true
MOON_AUTO_TEST=true
```

---

## 🚀 Deployment Steps

### Phase 1: Base System Setup (1-2 hours)

1. **Prepare Mac Mini**
   ```bash
   # SSH into Mac mini
   ssh [username]@192.168.1.100

   # Install Homebrew
   /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

   # Install Python 3.11
   brew install python@3.11

   # Install Node.js 20
   brew install node@20

   # Install Docker
   brew install --cask docker
   ```

2. **Clone Mission Control Repo**
   ```bash
   cd ~
   git clone [repo-url] mission-control-claude
   cd mission-control-claude
   ```

3. **Install Python Dependencies**
   ```bash
   python3.11 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```

4. **Install Node Dependencies (Dashboard)**
   ```bash
   cd figma-dashboard
   npm install
   cd ..
   ```

5. **Configure Environment**
   ```bash
   cp .env.example .env
   # Edit .env with API keys
   nano .env
   ```

---

### Phase 2: Deploy Open WebUI (Local LLMs)

**Already Running!** ✅

Open WebUI is deployed on Mac mini at 192.168.1.100:3000 with:
- Qwen 2.5 Coder 32B
- DeepSeek R1 14B
- Llama 3.3 70B
- CodeLlama 34B

**Verify:**
```bash
curl http://192.168.1.100:3000/api/config
```

**Start if needed:**
```bash
docker start open-webui
# or
docker run -d \
  --name open-webui \
  -p 3000:8080 \
  -e OLLAMA_BASE_URL=http://host.docker.internal:11434 \
  -e WEBUI_AUTH=false \
  -v open-webui:/app/backend/data \
  ghcr.io/open-webui/open-webui:main
```

---

### Phase 3: Deploy Backend Services

**Start all services with one script:**

```bash
./start-all-services.sh
```

**Or start individually:**

```bash
# Marketing Agents API (Port 8765)
python3 marketing-agents-api-with-memory.py &

# Projects & Tasks API (Port 8766)
python3 projects_tasks_system.py &

# Doctor Agent (Port 8767)
python3 doctor_agent.py &

# Builder Agent (Port 8768)
python3 gpt5_builder_api.py &
```

**Verify all services:**
```bash
./go-to-the-moon.sh  # Run MOON tests
```

---

### Phase 4: Deploy ATLAS Dashboard (UI Build & Configuration)

#### 4.1 Pre-Build Configuration

**Update Vite Config for Mac Mini:**

Edit `figma-dashboard/vite.config.ts`:
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    target: 'esnext',
    outDir: 'dist',  // Changed from 'build' to 'dist'
    sourcemap: false,  // Disable for production
    minify: 'esbuild',  // Fast minification
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor': ['react', 'react-dom'],
          'ui': ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu'],
          'charts': ['recharts'],
        }
      }
    }
  },
  server: {
    port: 3001,  // Changed from 3000 (Open WebUI uses 3000)
    host: '0.0.0.0',  // Listen on all interfaces
    open: false,  // Don't auto-open browser
    cors: true,  // Enable CORS for API calls
  },
});
```

**Configure Environment Variables:**

Edit `figma-dashboard/.env`:
```bash
# API Configuration - Point to Mac mini services
VITE_API_URL=http://192.168.1.100:8765
VITE_PROJECTS_API_URL=http://192.168.1.100:8766
VITE_DOCTOR_API_URL=http://192.168.1.100:8767
VITE_BUILDER_API_URL=http://192.168.1.100:8768
VITE_OPEN_WEBUI_URL=http://192.168.1.100:3000

# Feature Flags
VITE_ENABLE_BUILDER=true
VITE_ENABLE_DOCTOR=true
VITE_ENABLE_LOCAL_LLMS=true
VITE_ENABLE_MOON_TESTS=true

# Dashboard Settings
VITE_DASHBOARD_TITLE=ATLAS Mission Control
VITE_REFRESH_INTERVAL=5000
VITE_AUTO_REFRESH=true
```

**Fix CSS Import (Critical!):**

Edit `figma-dashboard/src/main.tsx`:
```typescript
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';  // ✅ CORRECT - Full Tailwind CSS (4257 lines)
// NOT ./styles/globals.css  // ❌ WRONG - Only CSS variables (211 lines)

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```

---

#### 4.2 Install Dashboard Dependencies

```bash
cd /Users/[username]/mission-control-claude/figma-dashboard

# Install Node.js dependencies
npm install

# Verify all packages installed
npm list --depth=0
```

**Expected output:**
```
├── @radix-ui/react-dialog@1.1.6
├── @radix-ui/react-dropdown-menu@2.1.6
├── @vitejs/plugin-react-swc@3.10.2
├── lucide-react@0.487.0
├── react@18.3.1
├── react-dom@18.3.1
├── recharts@2.15.2
├── tailwind-merge@*
├── vite@6.3.5
└── ... (45+ packages)
```

---

#### 4.3 Build Production UI

```bash
cd figma-dashboard

# Clean any old builds
rm -rf dist build

# Build for production
npm run build

# Verify build output
ls -lh dist/
```

**Expected output:**
```
dist/
├── index.html              # Main HTML (optimized)
├── assets/
│   ├── index-[hash].js    # Main bundle (~800KB minified)
│   ├── vendor-[hash].js   # React + dependencies (~200KB)
│   ├── ui-[hash].js       # Radix UI components (~150KB)
│   ├── charts-[hash].js   # Recharts (~100KB)
│   └── index-[hash].css   # Tailwind CSS (compiled)
└── favicon.ico
```

**Build size analysis:**
```bash
du -sh dist/
# Expected: ~2-3MB total
```

---

#### 4.4 Preview Production Build Locally

Before deploying to Mac mini, test the production build:

```bash
cd figma-dashboard

# Preview production build
npm run build && npx vite preview --port 3001 --host

# Or use serve package
npx serve -s dist -p 3001
```

**Open in browser:** `http://localhost:3001`

**Verify:**
- [ ] Dashboard loads with Apple-inspired design
- [ ] All 46 views accessible from sidebar
- [ ] Agent status cards show "Connecting..." (API not yet available)
- [ ] No console errors
- [ ] Smooth animations
- [ ] Responsive design works

---

#### 4.5 Deploy to Mac Mini (Option A: PM2 - Recommended)

**Install PM2 globally:**
```bash
npm install -g pm2
```

**Create PM2 ecosystem file:**

Edit `figma-dashboard/ecosystem.config.js`:
```javascript
module.exports = {
  apps: [
    {
      name: 'atlas-dashboard',
      script: 'npx',
      args: 'vite preview --port 3001 --host 0.0.0.0',
      cwd: '/Users/[username]/mission-control-claude/figma-dashboard',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'production',
        VITE_API_URL: 'http://192.168.1.100:8765',
        VITE_PROJECTS_API_URL: 'http://192.168.1.100:8766',
        VITE_DOCTOR_API_URL: 'http://192.168.1.100:8767',
        VITE_BUILDER_API_URL: 'http://192.168.1.100:8768',
        VITE_OPEN_WEBUI_URL: 'http://192.168.1.100:3000',
      },
      error_file: '/Users/[username]/mission-control-claude/logs/dashboard-error.log',
      out_file: '/Users/[username]/mission-control-claude/logs/dashboard-out.log',
      time: true,
    },
  ],
};
```

**Start dashboard with PM2:**
```bash
cd figma-dashboard

# Start dashboard
pm2 start ecosystem.config.js

# Save PM2 process list
pm2 save

# Enable PM2 startup on boot
pm2 startup
# Follow the instructions PM2 prints

# View logs
pm2 logs atlas-dashboard

# Check status
pm2 status
```

**PM2 Commands:**
```bash
pm2 restart atlas-dashboard  # Restart dashboard
pm2 stop atlas-dashboard      # Stop dashboard
pm2 delete atlas-dashboard    # Remove from PM2
pm2 monit                     # Real-time monitoring
```

---

#### 4.6 Deploy to Mac Mini (Option B: systemd - Production Grade)

**Create systemd service file:**

```bash
sudo nano /etc/systemd/system/atlas-dashboard.service
```

**Service file content:**
```ini
[Unit]
Description=ATLAS Mission Control Dashboard
After=network.target

[Service]
Type=simple
User=[username]
Group=staff
WorkingDirectory=/Users/[username]/mission-control-claude/figma-dashboard

# Environment variables
Environment="NODE_ENV=production"
Environment="VITE_API_URL=http://192.168.1.100:8765"
Environment="VITE_PROJECTS_API_URL=http://192.168.1.100:8766"
Environment="VITE_DOCTOR_API_URL=http://192.168.1.100:8767"
Environment="VITE_BUILDER_API_URL=http://192.168.1.100:8768"
Environment="VITE_OPEN_WEBUI_URL=http://192.168.1.100:3000"

# Start dashboard with Vite preview
ExecStart=/usr/local/bin/npx vite preview --port 3001 --host 0.0.0.0

# Restart on failure
Restart=always
RestartSec=10

# Logging
StandardOutput=append:/Users/[username]/mission-control-claude/logs/dashboard.log
StandardError=append:/Users/[username]/mission-control-claude/logs/dashboard-error.log

[Install]
WantedBy=multi-user.target
```

**Enable and start service:**
```bash
# Reload systemd
sudo systemctl daemon-reload

# Enable auto-start on boot
sudo systemctl enable atlas-dashboard

# Start service
sudo systemctl start atlas-dashboard

# Check status
sudo systemctl status atlas-dashboard

# View logs
sudo journalctl -u atlas-dashboard -f
```

---

#### 4.7 Deploy to Mac Mini (Option C: Nginx + Static Files - Fastest)

**Install Nginx:**
```bash
brew install nginx
```

**Configure Nginx:**

Edit `/usr/local/etc/nginx/nginx.conf`:
```nginx
http {
    server {
        listen 3001;
        server_name 192.168.1.100 localhost;

        root /Users/[username]/mission-control-claude/figma-dashboard/dist;
        index index.html;

        # Gzip compression
        gzip on;
        gzip_types text/css application/javascript application/json;

        # SPA routing - all routes serve index.html
        location / {
            try_files $uri $uri/ /index.html;
        }

        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }

        # API proxy to Marketing Agents
        location /api/ {
            proxy_pass http://127.0.0.1:8765/api/;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_cache_bypass $http_upgrade;
        }
    }
}
```

**Start Nginx:**
```bash
# Start Nginx
brew services start nginx

# Or manually
nginx

# Restart after config changes
nginx -s reload

# Stop
nginx -s stop
```

**Advantages of Nginx:**
- ✅ Fastest serving (static files)
- ✅ Built-in gzip compression
- ✅ API proxying
- ✅ Production-grade reliability
- ✅ Low memory footprint (~10MB)

---

#### 4.8 Verify Dashboard Deployment

**Health checks:**
```bash
# Check dashboard is serving
curl -I http://192.168.1.100:3001

# Should return:
HTTP/1.1 200 OK
Content-Type: text/html

# Check from MacBook Pro
curl http://192.168.1.100:3001
```

**Browser verification:**
1. Open `http://192.168.1.100:3001` from MacBook Pro
2. Verify dashboard loads with Apple-inspired design
3. Check all 46 views in sidebar
4. Verify agent cards connect to API

**MOON test verification:**
```bash
# Add dashboard test to MOON suite
./go-to-the-moon.sh

# Should include:
✅ Dashboard Online: responding
✅ Dashboard UI: HTML structure valid
✅ Dashboard API: can reach Marketing API
```

---

#### 4.9 UI Wiring Fixes (Critical!)

**Problem:** Current dashboard shows mock/dummy agent data

**Fix 1: Update AgentsView to use real API**

Edit `figma-dashboard/src/components/views/AgentsView.tsx`:
```typescript
// Remove hardcoded mock data
const [agents, setAgents] = useState<Agent[]>([]);
const [loading, setLoading] = useState(true);

useEffect(() => {
  const fetchAgents = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/agents/`);
      const data = await response.json();
      setAgents(data);  // Use real agent data
    } catch (error) {
      console.error('Failed to fetch agents:', error);
    } finally {
      setLoading(false);
    }
  };

  fetchAgents();
  const interval = setInterval(fetchAgents, 5000);  // Refresh every 5s
  return () => clearInterval(interval);
}, []);
```

**Fix 2: Add tool capability toggles**

Edit `AgentsView.tsx` to add tool controls for each agent:
```typescript
const AgentCard = ({ agent }: { agent: Agent }) => {
  const [tools, setTools] = useState(agent.tools || {});

  const toggleTool = async (toolName: string) => {
    try {
      await fetch(`${import.meta.env.VITE_API_URL}/agents/${agent.id}/tools/${toolName}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !tools[toolName] })
      });
      setTools({ ...tools, [toolName]: !tools[toolName] });
    } catch (error) {
      console.error('Failed to toggle tool:', error);
    }
  };

  return (
    <Card>
      <CardHeader>{agent.name}</CardHeader>
      <CardContent>
        <div className="space-y-2">
          {/* Tool toggles */}
          <Label className="flex items-center gap-2">
            <Switch
              checked={tools.web_search}
              onCheckedChange={() => toggleTool('web_search')}
            />
            Enable Web Search
          </Label>
          <Label className="flex items-center gap-2">
            <Switch
              checked={tools.vision}
              onCheckedChange={() => toggleTool('vision')}
            />
            Enable Vision (Screenshot & Image Analysis)
          </Label>
          <Label className="flex items-center gap-2">
            <Switch
              checked={tools.memory}
              onCheckedChange={() => toggleTool('memory')}
            />
            Enable Memory (Semantic + Episodic)
          </Label>
        </div>
      </CardContent>
    </Card>
  );
};
```

**Fix 3: Wire DayToDayView to Open WebUI**

Edit `figma-dashboard/src/components/views/DayToDayView.tsx`:
```typescript
const DayToDayView = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');

  const sendMessage = async () => {
    try {
      // Send to Open WebUI via Marketing API proxy
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/copilot/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input,
          model: 'qwen2.5-coder:32b',  // Default to local LLM
        })
      });

      const data = await response.json();
      setMessages([...messages, { role: 'user', content: input }, data]);
      setInput('');
    } catch (error) {
      console.error('Chat failed:', error);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Chat interface */}
    </div>
  );
};
```

**Fix 4: Create ProjectsView (New Component)**

Create `figma-dashboard/src/components/views/ProjectsView.tsx`:
```typescript
export const ProjectsView = () => {
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      const projectsRes = await fetch(`${import.meta.env.VITE_PROJECTS_API_URL}/projects`);
      const tasksRes = await fetch(`${import.meta.env.VITE_PROJECTS_API_URL}/tasks`);

      setProjects(await projectsRes.json());
      setTasks(await tasksRes.json());
    };

    fetchData();
  }, []);

  return (
    <div className="space-y-6">
      {/* Project hierarchy */}
      {/* Task tree with status */}
      {/* Doctor notes per task */}
    </div>
  );
};
```

---

#### 4.10 Production Build Optimization

**Enable production optimizations:**

Edit `figma-dashboard/vite.config.ts`:
```typescript
build: {
  target: 'esnext',
  outDir: 'dist',
  sourcemap: false,  // No source maps in production
  minify: 'esbuild',
  cssMinify: true,

  rollupOptions: {
    output: {
      // Code splitting for better caching
      manualChunks: {
        'vendor': ['react', 'react-dom'],
        'ui-radix': [
          '@radix-ui/react-dialog',
          '@radix-ui/react-dropdown-menu',
          '@radix-ui/react-tabs',
        ],
        'ui-components': ['lucide-react', 'recharts'],
      },

      // Clean filenames
      entryFileNames: 'assets/[name]-[hash].js',
      chunkFileNames: 'assets/[name]-[hash].js',
      assetFileNames: 'assets/[name]-[hash].[ext]',
    }
  },

  // Performance optimizations
  chunkSizeWarningLimit: 1000,  // Warn if chunk > 1MB
},
```

**Analyze bundle size:**
```bash
cd figma-dashboard

# Install analyzer
npm install -D rollup-plugin-visualizer

# Build with analysis
npm run build -- --analyze

# Opens visualization in browser
```

---

#### 4.11 Auto-Rebuild on Code Changes

**Option A: Watch mode for development:**
```bash
cd figma-dashboard

# Watch and auto-rebuild
npm run build -- --watch
```

**Option B: PM2 with file watching:**
```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'atlas-dashboard',
    script: 'npm',
    args: 'run dev',  // Dev mode with hot reload
    watch: ['src'],   // Watch src directory
    ignore_watch: ['node_modules', 'dist'],
    watch_options: {
      followSymlinks: false
    }
  }]
};
```

---

### Phase 4 Summary

After completing Phase 4, you will have:

✅ ATLAS Dashboard built for production (optimized, minified, code-split)
✅ Dashboard deployed on Mac mini at http://192.168.1.100:3001
✅ Auto-restart on crashes (PM2 or systemd)
✅ Real agent data (not mocks) displayed in UI
✅ Tool capability toggles working for each agent
✅ DayToDayView wired to Open WebUI for AI Copilot
✅ ProjectsView showing Goal → Project → Task hierarchy
✅ Production-grade performance (<3s load time)
✅ Accessible from MacBook Pro on local network

**Verification command:**
```bash
./go-to-the-moon.sh && curl http://192.168.1.100:3001
```

---

### Phase 5: Enable Autonomous Builder

**Start Builder in autonomous mode:**

```bash
cd /Users/[username]/mission-control-claude

# Start Builder API
python3 gpt5_builder_api.py &

# Start autonomous loop
python3 autonomous_builder_loop.py &
```

**Monitor Builder:**
```bash
tail -f logs/builder_$(date +%Y%m%d).log
```

**Create first Goal → Project → Task:**

```bash
curl -X POST http://localhost:8766/projects \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Marketing Automation v2",
    "description": "Enhance marketing agents with advanced automation",
    "phase_number": 1,
    "priority": "high"
  }'

# Create task for Builder
curl -X POST http://localhost:8766/tasks \
  -H "Content-Type: application/json" \
  -d '{
    "project_id": "[project-id-from-above]",
    "name": "Add email template library",
    "description": "Create reusable email templates for Email Campaign Manager",
    "assigned_to": "builder::agent_c5be849a",
    "validation_test": "test_email_templates.sh",
    "priority": "high"
  }'
```

Builder will:
1. Poll tasks every 60 seconds
2. Generate code for the task
3. Execute code
4. Run MOON test
5. Commit if passed, or mark failed if not
6. Move to next task

---

### Phase 6: Verification & Monitoring

**Access Points:**
- ATLAS Dashboard: `http://192.168.1.100:3001`
- Open WebUI (AI Copilot): `http://192.168.1.100:3000`
- Marketing API Health: `http://192.168.1.100:8765/health`
- Projects API: `http://192.168.1.100:8766/projects`
- Doctor Agent: `http://192.168.1.100:8767/health`
- Builder Agent: `http://192.168.1.100:8768/status`

**Run comprehensive MOON tests:**
```bash
./go-to-the-moon.sh
```

**Expected output:**
```
🌙 MOON - Marketing Operations Orchestration Network
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✅ Marketing API Health: healthy
✅ Playwright Pool: 3/3 contexts available
✅ Agent Execution: agent_e5294862 responded
✅ Task System: tasks retrievable
✅ Dashboard Online: responding
✅ Doctor Agent: monitoring active
✅ Builder Agent: autonomous mode enabled

🚀 MOON test suite complete - All systems operational
```

---

## 📊 Monitoring & Maintenance

### Real-Time Monitoring

**ATLAS Dashboard Views:**
1. **DashboardView** - System overview, agent status, tasks
2. **AgentsView** - Live agent monitoring, capability toggles
3. **SystemHealthView** - Resource usage, service health
4. **BuilderView** - Autonomous builds, MOON results
5. **ProjectsView** - Goal → Project → Task hierarchy

**Doctor Agent Monitoring:**
- Auto-healer runs every 5 minutes
- Checks all service health endpoints
- Restarts crashed services
- Cleans up stale processes
- Monitors disk space
- Tracks API rate limits

**Logs:**
```bash
# All services log to:
logs/
├── marketing_api_YYYYMMDD.log
├── projects_YYYYMMDD.log
├── doctor_YYYYMMDD.log
├── builder_YYYYMMDD.log
└── dashboard_YYYYMMDD.log
```

### Alerts

**Slack/Email Notifications:**
- Service crashes (immediate)
- Builder failures (within 5 min)
- API rate limit warnings (30 min before limit)
- Disk space low (<20% free)
- MOON test failures

---

## 🎯 Success Metrics

### Week 1 Goals
- [ ] All 8 agents operational 24/7
- [ ] ATLAS dashboard accessible from MacBook Pro
- [ ] Builder completes first autonomous task
- [ ] Zero service crashes for 48 hours

### Month 1 Goals
- [ ] Builder ships 10+ features autonomously
- [ ] Marketing agents generate 100+ leads
- [ ] API costs reduced by 60% (local LLM usage)
- [ ] 99% uptime

### Quarter 1 Goals
- [ ] Builder ships 50+ features
- [ ] Revenue generated from marketing campaigns > operating costs
- [ ] 80% API cost reduction achieved
- [ ] System handles 1000+ tasks/month

---

## 🔐 Security & Data Protection

### Network Security
- Mac mini on local network (192.168.1.x)
- No external ports exposed
- Access only via local network or VPN
- Dashboard auth optional (can enable)

### Data Security
- All AI operations local (no cloud processing for sensitive data)
- API keys stored in `.env` (gitignored)
- Databases encrypted at rest (optional)
- Regular backups to external drive

### Backup Strategy
```bash
# Automated daily backup script
./backup-atlas-system.sh

# Backs up:
# - SQLite databases
# - Mem0 vector store
# - Agent memory files
# - Project files
# - Logs (last 30 days)
```

---

## 🚨 Disaster Recovery

### Rollback Plan

If deployment fails, rollback script:
```bash
./rollback-atlas-system.sh
```

### Service Recovery

If a service crashes:
1. Doctor Agent auto-restarts within 5 minutes
2. If restart fails, Doctor creates task for Builder
3. Builder generates fix and deploys
4. MOON tests verify fix
5. If all else fails, alert sent to you

### Complete System Restore

From backup:
```bash
./restore-atlas-system.sh [backup-date]
```

---

## 💡 Innovation Opportunities

### Future Enhancements

1. **Multi-Agent Collaboration**
   - Agents working together on complex campaigns
   - Strategy Director orchestrates other agents
   - Shared context via Mem0

2. **Advanced Memory System**
   - Integrate Cognee for graph-based memory
   - Entity-relationship mapping
   - Cross-agent knowledge sharing

3. **Predictive Analytics**
   - Doctor Agent predicts failures before they happen
   - Builder Agent suggests proactive improvements
   - Marketing agents predict campaign performance

4. **Voice Interface**
   - Voice commands to ATLAS dashboard
   - Speak tasks to Builder
   - Voice status reports

5. **Mobile Monitoring**
   - iOS/Android app for ATLAS monitoring
   - Push notifications for critical events
   - Remote agent control

---

## 📚 Documentation References

### Internal Docs
- `SYSTEMS-FOUND.md` - Existing system inventory
- `agent-audit-report.md` - Agent function audit
- `go-to-the-moon.sh` - MOON test suite
- `atlas-migration-bulletproof.sh` - Migration verification

### External Research
- MemGPT: OS-inspired LLM memory management
- Mem0: Persistent memory layer for AI
- CoALA: Cognitive architectures for language agents
- LangMem: Long-term memory for agents
- Cognee: Graph-based AI memory

### API Documentation
- Marketing Agents API: `http://localhost:8765/docs`
- Projects API: `http://localhost:8766/docs`
- Doctor Agent API: `http://localhost:8767/docs`
- Builder API: `http://localhost:8768/docs`

---

## ✅ Pre-Flight Checklist

Before deployment, verify:

- [ ] Mac mini has display connected (not headless)
- [ ] Mac mini on same network as MacBook Pro (192.168.1.x)
- [ ] SSH access to Mac mini working
- [ ] API keys configured in `.env`
- [ ] Open WebUI running with 4 local models
- [ ] Python 3.11 installed
- [ ] Node.js 20 installed
- [ ] Docker installed and running
- [ ] Git repository cloned
- [ ] Disk space >50GB free
- [ ] MOON test suite runs successfully
- [ ] Backup strategy in place

---

## 🎬 Deployment Command

**Single command to deploy everything:**

```bash
./deploy-atlas-to-mac-mini.sh
```

This script will:
1. Verify pre-flight checklist
2. Deploy all backend services
3. Deploy ATLAS dashboard
4. Start autonomous Builder
5. Run MOON verification
6. Generate deployment report
7. Open ATLAS dashboard in browser

**Estimated time:** 30-45 minutes

---

## 🏆 Competitive Advantages

What makes this system cutting-edge:

1. **Autonomous 24/7 Development**: Builder working while you sleep (unprecedented)
2. **MOON-Verified Deployments**: Zero-failure deployments (industry-leading)
3. **Local LLM Fallbacks**: 80% cost reduction without sacrificing quality
4. **Hierarchical Memory**: Semantic + Episodic + Procedural (cognitive science-based)
5. **Self-Healing Infrastructure**: Doctor Agent fixes issues automatically
6. **6 Specialized Marketing Agents**: Equivalent to a full marketing team
7. **Goal → Project → Task Pipeline**: Structured autonomous execution
8. **Production-Grade UI**: Apple-inspired design, 46 views

**No competitor has all of these capabilities in one system.**

---

## 📞 Support & Troubleshooting

### Common Issues

**Issue:** Services won't start
**Solution:** Check port availability with `lsof -i :8765`

**Issue:** Local LLMs slow
**Solution:** Ensure only 1-2 models loaded at once in Open WebUI

**Issue:** Builder not picking up tasks
**Solution:** Check `logs/builder_*.log`, verify Projects API connection

**Issue:** Dashboard not loading
**Solution:** Check `npm run dev` output, verify port 3001 not in use

**Issue:** Mem0 vector search errors
**Solution:** Rebuild Qdrant index: `rm -rf .mem0/qdrant && restart`

### Get Help

- Check logs in `logs/` directory
- Run MOON tests: `./go-to-the-moon.sh`
- Check Doctor Agent status: `curl http://localhost:8767/health`
- Review recent Doctor notes for system issues

---

## 🎯 Summary: What This Achieves

You will have:

1. ✅ **Mac mini as primary production system** running full ATLAS
2. ✅ **6 marketing agents** working 24/7 generating leads, content, campaigns
3. ✅ **Autonomous Builder** shipping features while you sleep
4. ✅ **MOON-verified** deployments (zero-failure guarantee)
5. ✅ **80% API cost reduction** via local LLMs
6. ✅ **Self-healing infrastructure** via Doctor Agent
7. ✅ **Beautiful Apple-inspired UI** with 46 views
8. ✅ **Advanced memory system** (semantic + episodic + procedural)
9. ✅ **Goal → Project → Task** autonomous execution pipeline
10. ✅ **Production-grade reliability** (99.9% uptime target)

**Business Impact:**
- 10x productivity (1 human + 6 AI agents)
- Features shipping 24/7 (unprecedented)
- Marketing operating autonomously
- Cutting-edge system unavailable to competitors

**This is the future of AI-powered business operations.**

---

**Ready to deploy? Run:**
```bash
./deploy-atlas-to-mac-mini.sh
```

🚀 **Let's go to the moon!** 🌙
