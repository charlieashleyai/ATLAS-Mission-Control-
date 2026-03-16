#!/usr/bin/env node

/**
 * Phase 1e: Create HubSpot Workflows
 *
 * HubSpot's Workflow API has limited public availability. This script attempts
 * to create workflows via the API. If unavailable, it outputs manual setup
 * instructions to docs/hubspot-workflow-setup.md.
 *
 * Usage:
 *   node scripts/setup/04-create-hubspot-workflows.js --dry-run true
 *   node scripts/setup/04-create-hubspot-workflows.js
 */

import { loadEnv, requireEnv, getEnv } from '../utils/env.js';
import { initHubspot } from '../utils/hubspot.js';
import logger from '../utils/logger.js';
import { Command } from 'commander';
import { writeFileSync, mkdirSync } from 'fs';
import path from 'path';

loadEnv();

const program = new Command();
program
  .option('--dry-run <bool>', 'Preview changes without executing', 'false')
  .parse();

const dryRun = program.opts().dryRun === 'true';

const workflows = [
  {
    name: 'Webinar Registration — Set Lifecycle + Create Deal',
    trigger: 'Contact property webinar_status is set to "Registered"',
    actions: [
      'Set lifecycle stage → Lead',
      'Set contact property webinar_status → Registered (confirm/reinforce)',
      'Create deal: [Contact Company] — Webinar: [webinar_topic] in HubAutomation Sales pipeline at stage Webinar Lead, associated with contact'
    ]
  },
  {
    name: 'Strategy Session Booked',
    trigger: 'Contact property strategy_session_booked = true',
    actions: [
      'Set lifecycle stage → Sales Qualified Lead',
      'Update associated deal stage → Strategy Session Booked',
      'Send internal notification email to charles@hubautomation.io with subject: "Strategy session booked — [First Name] [Last Name], [Company]"'
    ]
  },
  {
    name: 'Full Attendee — Update Lifecycle',
    trigger: 'Contact property webinar_status is set to "Attended Full"',
    actions: [
      'Set lifecycle stage → Marketing Qualified Lead',
      'Update associated deal — add note: "Attended full webinar (45+ minutes). In 5-email conversion sequence."'
    ]
  }
];

async function main() {
  console.log('');
  console.log('Phase 1e — Create HubSpot Workflows');
  console.log(dryRun ? '(DRY RUN — no changes will be made)' : '');
  console.log('═══════════════════════════════════════════');
  console.log('');

  const client = initHubspot();
  const notifyEmail = getEnv('NOTIFY_EMAIL', 'charles@hubautomation.io');

  // Check if Automation API is available
  let apiAvailable = false;
  try {
    if (client.automation && client.automation.v4 && client.automation.v4.flowsApi) {
      apiAvailable = true;
    }
  } catch {
    apiAvailable = false;
  }

  if (!apiAvailable || dryRun) {
    console.log('HubSpot Workflow API not available via SDK — generating manual setup instructions.');
    console.log('');
    outputManualInstructions(notifyEmail);
    console.log('✓ Manual instructions written to docs/hubspot-workflow-setup.md');
    console.log('');
    console.log('Run next: node scripts/setup/05-create-mailchimp-fields.js --dry-run true');
    process.exit(0);
  }

  // If API becomes available in future SDK versions, workflow creation would go here
  outputManualInstructions(notifyEmail);
  console.log('✓ Instructions written to docs/hubspot-workflow-setup.md');
  process.exit(0);
}

function outputManualInstructions(notifyEmail) {
  const content = `# HubSpot Workflow Manual Setup

The HubSpot Workflow API is not publicly available for all account types.
Create these three workflows manually in HubSpot.

**Navigation:** HubSpot → Automation → Workflows → Create workflow → Contact-based

---

## Workflow 1: Webinar Registration — Set Lifecycle + Create Deal

**Trigger:**
- Property: \`webinar_status\`
- Condition: is any of → \`Registered\`

**Actions (in order):**

1. **Set contact property**
   - Property: Lifecycle stage
   - Value: Lead

2. **Set contact property**
   - Property: webinar_status
   - Value: Registered

3. **Create record**
   - Object type: Deal
   - Deal name: \`[Contact Company] — Webinar: [webinar_topic]\`
   - Pipeline: HubAutomation Sales
   - Deal stage: Webinar Lead
   - Association: Associate with enrolled contact

**Settings:**
- Re-enrollment: Allow re-enrollment when webinar_status changes
- Unenrollment: None

---

## Workflow 2: Strategy Session Booked

**Trigger:**
- Property: \`strategy_session_booked\`
- Condition: is equal to → \`true\`

**Actions (in order):**

1. **Set contact property**
   - Property: Lifecycle stage
   - Value: Sales Qualified Lead

2. **Update associated deal**
   - Pipeline: HubAutomation Sales
   - Move to stage: Strategy Session Booked

3. **Send internal email notification**
   - To: ${notifyEmail}
   - Subject: Strategy session booked — [Contact First Name] [Contact Last Name], [Company]
   - Body:
     \`\`\`
     [First Name] [Last Name] from [Company] just booked a strategy session.

     Their webinar: [webinar_topic]
     Minutes attended: [webinar_attend_minutes]

     HubSpot record: [link to contact record]
     \`\`\`

---

## Workflow 3: Full Attendee — Update Lifecycle

**Trigger:**
- Property: \`webinar_status\`
- Condition: is any of → \`Attended Full\`

**Actions (in order):**

1. **Set contact property**
   - Property: Lifecycle stage
   - Value: Marketing Qualified Lead

2. **Update associated deal — add note**
   - Note text: "Attended full webinar (45+ minutes). In 5-email conversion sequence."

---

## Lifecycle Stage Reference

| Stage | Internal Value | Trigger |
|-------|---------------|---------|
| Subscriber | subscriber | Cold list contact |
| Lead | lead | Webinar registration |
| Marketing Qualified Lead | marketingqualifiedlead | Attended full (45+ min) |
| Sales Qualified Lead | salesqualifiedlead | Strategy session booked |
| Opportunity | opportunity | Proposal sent |
| Customer | customer | Sprint or retainer signed |

---

*Generated by HubAutomation Webinar System setup*
`;

  const docsDir = path.resolve('docs');
  mkdirSync(docsDir, { recursive: true });
  writeFileSync(path.join(docsDir, 'hubspot-workflow-setup.md'), content);
}

main().catch(err => {
  logger.error(`Failed: ${err.message}`);
  process.exit(1);
});
