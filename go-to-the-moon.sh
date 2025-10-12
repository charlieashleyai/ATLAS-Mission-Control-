#!/bin/bash

# 🌙 MOON - Marketing Operations Orchestration Network
# Test suite for AI agent workspace pool and dashboard

echo "🚀 Launching MOON environment..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Check services are running
echo ""
echo "📡 Checking MOON systems..."

# Check Marketing API
if curl -s http://localhost:8765/health > /dev/null 2>&1; then
    echo "✅ Marketing API (Port 8765): ONLINE"
else
    echo "❌ Marketing API (Port 8765): OFFLINE"
    exit 1
fi

# Check Playwright Pool (integrated in Marketing API)
POOL_CHECK=$(curl -s http://localhost:8765/health | python3 -c "import sys, json; data=json.load(sys.stdin); print(data['playwright_workspace_pool']['status'])" 2>/dev/null)
if [ "$POOL_CHECK" = "healthy" ]; then
    echo "✅ Playwright Workspace Pool (integrated): ONLINE"
else
    echo "❌ Playwright Workspace Pool: OFFLINE"
    exit 1
fi

# Check Dashboard
if curl -s http://localhost:3001 > /dev/null 2>&1; then
    echo "✅ Dashboard UI (Port 3001): ONLINE"
else
    echo "❌ Dashboard UI (Port 3001): OFFLINE"
    exit 1
fi

echo ""
echo "🌙 MOON environment ready"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Run test cases
echo "🧪 TEST CASE 1: Agent Task Assignment"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Get available agents
AGENTS=$(curl -s http://localhost:8765/agents/)
AGENT_ID=$(echo $AGENTS | python3 -c "import sys, json; data=json.load(sys.stdin); print(data[0]['id'])" 2>/dev/null)

if [ -n "$AGENT_ID" ]; then
    echo "✅ Agent ID retrieved: $AGENT_ID"

    # Execute a test task with the agent
    EXEC_RESPONSE=$(curl -s -X POST http://localhost:8765/agents/$AGENT_ID/execute \
        -H "Content-Type: application/json" \
        -d '{"message": "MOON Test: Create a 2-sentence marketing tagline for an AI workspace automation product"}')

    SUCCESS=$(echo "$EXEC_RESPONSE" | python3 -c "import sys, json; print(json.load(sys.stdin).get('success', False))" 2>/dev/null)
    RESPONSE_TEXT=$(echo "$EXEC_RESPONSE" | python3 -c "import sys, json; data=json.load(sys.stdin); print(data.get('response', 'N/A')[:80])" 2>/dev/null)
    TOKENS=$(echo "$EXEC_RESPONSE" | python3 -c "import sys, json; data=json.load(sys.stdin).get('tokens', {}); print(data.get('total', 0))" 2>/dev/null)

    if [ "$SUCCESS" = "True" ]; then
        echo "✅ Agent executed task successfully"
        echo "   Response: ${RESPONSE_TEXT}..."
        echo "   Tokens used: $TOKENS"
    else
        echo "⚠️  Agent execution failed"
    fi
else
    echo "❌ No agents available"
fi

echo ""
echo "🧪 TEST CASE 2: Playwright Workspace Allocation"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

POOL_STATUS=$(curl -s http://localhost:8765/health | python3 -c "import sys, json; data=json.load(sys.stdin)['playwright_workspace_pool']; print(f\"  Active Contexts: {data.get('active_contexts', 0)}\\n  Max Concurrent: {data.get('max_concurrent', 0)}\\n  Queue Depth: {data.get('queue_depth', 0)}\\n  Status: {data.get('status', 'unknown')}\")" 2>/dev/null)
echo "Pool Status:"
echo "$POOL_STATUS"

echo ""
echo "🧪 TEST CASE 3: Dashboard Stats Update"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

DASHBOARD_STATS=$(curl -s http://localhost:8765/api/dashboard/stats)
echo $DASHBOARD_STATS | python3 -c "import sys, json; data=json.load(sys.stdin); print(f\"✅ Revenue: \${data.get('revenue', 0)}\\n✅ Tasks: {data.get('tasks', 0)} total, {data.get('completed_tasks', 0)} completed\\n✅ Active Agents: {data.get('active_agents', 0)}\\n✅ API Cost: \${data.get('apiCost', 0)}\")" 2>/dev/null

echo ""
echo "🧪 TEST CASE 4: Activity Feed"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

ACTIVITY=$(curl -s http://localhost:8765/api/dashboard/activity?limit=5)
ACTIVITY_COUNT=$(echo $ACTIVITY | python3 -c "import sys, json; print(len(json.load(sys.stdin).get('activities', [])))" 2>/dev/null)
echo "✅ Recent activities retrieved: $ACTIVITY_COUNT items"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🌙 MOON test suite complete!"
echo ""
echo "📊 Quick Access:"
echo "   Dashboard: http://localhost:3001"
echo "   API Docs:  http://localhost:8765/docs"
echo "   Pool:      http://localhost:3283/health"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
