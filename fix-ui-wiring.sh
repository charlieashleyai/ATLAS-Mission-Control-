#!/bin/bash
# 🔌 ATLAS Dashboard UI Wiring Fix
# Replaces mock data with real API connections

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log() { echo -e "${BLUE}[$(date +'%H:%M:%S')]${NC} $1"; }
success() { echo -e "${GREEN}✅ $1${NC}"; }
error() { echo -e "${RED}❌ $1${NC}"; }
warn() { echo -e "${YELLOW}⚠️  $1${NC}"; }

echo ""
echo "🔌 ATLAS UI WIRING FIX"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

DASHBOARD_DIR="/Users/macbookpro/mission-control-claude/figma-dashboard"
BACKUP_DIR="/tmp/atlas-ui-wiring-backup-$(date +%Y%m%d_%H%M%S)"

# =============================================================================
# BACKUP
# =============================================================================

log "Creating backup..."
mkdir -p "$BACKUP_DIR"
cp -r "$DASHBOARD_DIR/src" "$BACKUP_DIR/"
success "Backup created: $BACKUP_DIR"
echo ""

# =============================================================================
# FIX 1: AgentsView - Real API Data
# =============================================================================

log "Fix 1: Updating AgentsView to use real API..."

cat > "$DASHBOARD_DIR/src/components/views/AgentsView-real-api.tsx" << 'EOF'
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Activity, Zap, Brain } from 'lucide-react';

interface Agent {
  id: string;
  name: string;
  model: string;
  status: string;
  features: {
    enable_web_search?: boolean;
    enable_vision?: boolean;
    enable_browser_use?: boolean;
  };
}

export const AgentsView = () => {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAgents = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/agents/`);
        const data = await response.json();
        setAgents(data);
      } catch (error) {
        console.error('Failed to fetch agents:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAgents();
    const interval = setInterval(fetchAgents, 5000);
    return () => clearInterval(interval);
  }, []);

  const toggleTool = async (agentId: string, toolName: string, currentValue: boolean) => {
    try {
      await fetch(`${import.meta.env.VITE_API_URL}/agents/${agentId}/tools/${toolName}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !currentValue })
      });

      // Refresh agents
      const response = await fetch(`${import.meta.env.VITE_API_URL}/agents/`);
      const data = await response.json();
      setAgents(data);
    } catch (error) {
      console.error('Failed to toggle tool:', error);
    }
  };

  if (loading) {
    return <div className="p-8">Loading agents...</div>;
  }

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">AI Agents</h1>
        <p className="text-muted-foreground">Manage and monitor your AI agent fleet</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {agents.map((agent) => (
          <Card key={agent.id}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{agent.name}</span>
                <Badge variant={agent.status === 'online' ? 'default' : 'secondary'}>
                  {agent.status}
                </Badge>
              </CardTitle>
              <p className="text-sm text-muted-foreground">{agent.model}</p>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Tool toggles */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Switch
                    checked={agent.features.enable_web_search}
                    onCheckedChange={() => toggleTool(agent.id, 'web_search', agent.features.enable_web_search || false)}
                  />
                  <Activity className="h-4 w-4" />
                  Web Search
                </Label>

                <Label className="flex items-center gap-2">
                  <Switch
                    checked={agent.features.enable_vision}
                    onCheckedChange={() => toggleTool(agent.id, 'vision', agent.features.enable_vision || false)}
                  />
                  <Zap className="h-4 w-4" />
                  Vision (Screenshots)
                </Label>

                <Label className="flex items-center gap-2">
                  <Switch
                    checked={true}
                    disabled
                  />
                  <Brain className="h-4 w-4" />
                  Memory (Always On)
                </Label>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
EOF

success "AgentsView updated with real API"

# Backup original and replace
if [ -f "$DASHBOARD_DIR/src/components/views/AgentsView.tsx" ]; then
    cp "$DASHBOARD_DIR/src/components/views/AgentsView.tsx" "$BACKUP_DIR/AgentsView.tsx.original"
    mv "$DASHBOARD_DIR/src/components/views/AgentsView-real-api.tsx" "$DASHBOARD_DIR/src/components/views/AgentsView.tsx"
    success "AgentsView.tsx replaced"
fi

echo ""

# =============================================================================
# FIX 2: Add Tool Management Endpoint to Backend
# =============================================================================

log "Fix 2: Adding tool management API endpoint..."

cat > "$DASHBOARD_DIR/../agent-tool-management.py" << 'EOF'
"""
Add this to marketing-agents-api-with-memory.py
Tool management endpoints for agent capabilities
"""

# Add to existing Flask app:

@app.route('/agents/<agent_id>/tools/<tool_name>', methods=['PUT'])
def toggle_agent_tool(agent_id, tool_name):
    """Enable/disable a specific agent tool"""
    if agent_id not in AGENTS:
        return jsonify({'error': 'Agent not found'}), 404

    data = request.json
    enabled = data.get('enabled', False)

    # Map tool names to feature flags
    tool_map = {
        'web_search': 'enable_web_search',
        'vision': 'enable_vision',
        'browser_use': 'enable_browser_use',
        'memory': 'enable_memory',
    }

    if tool_name not in tool_map:
        return jsonify({'error': 'Unknown tool'}), 400

    feature_flag = tool_map[tool_name]

    # Update agent features
    if 'features' not in AGENTS[agent_id]:
        AGENTS[agent_id]['features'] = {}

    AGENTS[agent_id]['features'][feature_flag] = enabled

    return jsonify({
        'success': True,
        'agent_id': agent_id,
        'tool': tool_name,
        'enabled': enabled
    })

@app.route('/agents/<agent_id>/tools', methods=['GET'])
def get_agent_tools(agent_id):
    """Get all tools and their status for an agent"""
    if agent_id not in AGENTS:
        return jsonify({'error': 'Agent not found'}), 404

    agent = AGENTS[agent_id]
    features = agent.get('features', {})

    tools = {
        'web_search': features.get('enable_web_search', False),
        'vision': features.get('enable_vision', False),
        'browser_use': features.get('enable_browser_use', False),
        'memory': True,  # Always enabled
    }

    return jsonify({
        'agent_id': agent_id,
        'tools': tools
    })
EOF

success "Tool management endpoints created (needs manual integration)"
warn "Add these endpoints to marketing-agents-api-with-memory.py"

echo ""

# =============================================================================
# FIX 3: Create ProjectsView Component
# =============================================================================

log "Fix 3: Creating ProjectsView component..."

mkdir -p "$DASHBOARD_DIR/src/components/views"

cat > "$DASHBOARD_DIR/src/components/views/ProjectsView.tsx" << 'EOF'
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { CheckCircle2, Circle, Clock } from 'lucide-react';

interface Project {
  id: string;
  name: string;
  description: string;
  status: string;
  progress_percentage: number;
  phase_number: number;
}

interface Task {
  id: string;
  project_id: string;
  name: string;
  status: string;
  assigned_to: string;
  test_passed: boolean | null;
}

export const ProjectsView = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [projectsRes, tasksRes] = await Promise.all([
          fetch(`${import.meta.env.VITE_PROJECTS_API_URL}/projects`),
          fetch(`${import.meta.env.VITE_PROJECTS_API_URL}/tasks`)
        ]);

        const projectsData = await projectsRes.json();
        const tasksData = await tasksRes.json();

        setProjects(projectsData);
        setTasks(tasksData);
      } catch (error) {
        console.error('Failed to fetch projects/tasks:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  const getTasksForProject = (projectId: string) => {
    return tasks.filter(t => t.project_id === projectId);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'in_progress':
        return <Clock className="h-4 w-4 text-blue-500" />;
      default:
        return <Circle className="h-4 w-4 text-gray-400" />;
    }
  };

  if (loading) {
    return <div className="p-8">Loading projects...</div>;
  }

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Projects & Tasks</h1>
        <p className="text-muted-foreground">Goal → Project → Task hierarchy</p>
      </div>

      <div className="space-y-6">
        {projects.map((project) => {
          const projectTasks = getTasksForProject(project.id);
          const completedTasks = projectTasks.filter(t => t.status === 'completed').length;

          return (
            <Card key={project.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{project.name}</span>
                  <div className="flex items-center gap-2">
                    <Badge>Phase {project.phase_number}</Badge>
                    <Badge variant={project.status === 'completed' ? 'default' : 'secondary'}>
                      {project.status}
                    </Badge>
                  </div>
                </CardTitle>
                <p className="text-sm text-muted-foreground">{project.description}</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span>Progress</span>
                    <span>{project.progress_percentage}%</span>
                  </div>
                  <Progress value={project.progress_percentage} />
                </div>

                <div>
                  <h4 className="font-semibold mb-2">
                    Tasks ({completedTasks}/{projectTasks.length})
                  </h4>
                  <div className="space-y-2">
                    {projectTasks.map((task) => (
                      <div key={task.id} className="flex items-center gap-2 text-sm">
                        {getStatusIcon(task.status)}
                        <span className="flex-1">{task.name}</span>
                        {task.assigned_to && (
                          <Badge variant="outline" className="text-xs">
                            {task.assigned_to.split('_')[1] || task.assigned_to}
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
EOF

success "ProjectsView component created"

echo ""

# =============================================================================
# FIX 4: Add API Proxy Endpoints for Open WebUI
# =============================================================================

log "Fix 4: Creating Open WebUI proxy endpoints..."

cat > "$DASHBOARD_DIR/../open-webui-proxy.py" << 'EOF'
"""
Add this to marketing-agents-api-with-memory.py
Proxy endpoints for Open WebUI (AI Copilot)
"""

import requests

OPEN_WEBUI_URL = "http://192.168.1.100:3000"  # Mac mini Open WebUI

@app.route('/api/copilot/chat', methods=['POST'])
def copilot_chat():
    """Proxy chat requests to Open WebUI"""
    try:
        data = request.json
        response = requests.post(
            f'{OPEN_WEBUI_URL}/api/chat',
            json=data,
            timeout=120
        )
        return jsonify(response.json())
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/copilot/models', methods=['GET'])
def copilot_models():
    """Get available models from Open WebUI"""
    try:
        response = requests.get(f'{OPEN_WEBUI_URL}/api/models')
        return jsonify(response.json())
    except Exception as e:
        return jsonify({'error': str(e)}), 500
EOF

success "Open WebUI proxy endpoints created (needs manual integration)"

echo ""

# =============================================================================
# SUMMARY
# =============================================================================

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
success "🎉 UI WIRING FIX COMPLETE!"
echo ""
echo "📊 Summary:"
echo "   ✅ AgentsView updated with real API"
echo "   ✅ Tool management endpoints created"
echo "   ✅ ProjectsView component created"
echo "   ✅ Open WebUI proxy endpoints created"
echo ""
echo "⚠️  Manual Steps Required:"
echo "   1. Add tool management endpoints to marketing-agents-api-with-memory.py"
echo "      File: $DASHBOARD_DIR/../agent-tool-management.py"
echo ""
echo "   2. Add Open WebUI proxy to marketing-agents-api-with-memory.py"
echo "      File: $DASHBOARD_DIR/../open-webui-proxy.py"
echo ""
echo "   3. Update App.tsx to include ProjectsView route"
echo ""
echo "   4. Rebuild UI: ./build-atlas-ui.sh"
echo ""
echo "📂 Backup: $BACKUP_DIR"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
