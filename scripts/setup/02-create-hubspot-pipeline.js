#!/usr/bin/env node

/**
 * Phase 1b: Create HubSpot deal pipeline "HubAutomation Sales"
 *
 * Usage:
 *   node scripts/setup/02-create-hubspot-pipeline.js --dry-run true
 *   node scripts/setup/02-create-hubspot-pipeline.js
 */

import { loadEnv, offlineSafe } from '../utils/env.js';
import { getPipelines, createPipeline } from '../utils/hubspot.js';
import logger from '../utils/logger.js';
import { Command } from 'commander';

loadEnv();

const program = new Command();
program
  .option('--dry-run <bool>', 'Preview changes without executing', 'false')
  .parse();

const dryRun = program.opts().dryRun === 'true';

const PIPELINE_LABEL = 'HubAutomation Sales';

const stages = [
  { label: 'Webinar Lead', stageId: 'webinar_lead', metadata: { probability: '0.1' }, displayOrder: 0 },
  { label: 'Strategy Session Booked', stageId: 'strategy_session_booked', metadata: { probability: '0.3' }, displayOrder: 1 },
  { label: 'Strategy Session Complete', stageId: 'strategy_session_complete', metadata: { probability: '0.5' }, displayOrder: 2 },
  { label: 'Proposal Sent', stageId: 'proposal_sent', metadata: { probability: '0.6' }, displayOrder: 3 },
  { label: 'Sprint Client', stageId: 'sprint_client', metadata: { probability: '0.9' }, displayOrder: 4 },
  { label: 'Retainer Client', stageId: 'retainer_client', metadata: { probability: '1.0' }, displayOrder: 5 },
  { label: 'Lost', stageId: 'lost', metadata: { probability: '0.0' }, displayOrder: 6 }
];

async function main() {
  console.log('');
  console.log('Phase 1b — Create HubSpot Deal Pipeline');
  console.log(dryRun ? '(DRY RUN — no changes will be made)' : '');
  console.log('═══════════════════════════════════════════');
  console.log('');

  // Check for existing pipeline
  const pipelines = await offlineSafe(() => getPipelines(), { results: [] }, dryRun);
  const existing = pipelines.results?.find(p => p.label === PIPELINE_LABEL);

  if (existing) {
    console.log(`Pipeline "${PIPELINE_LABEL}" already exists (ID: ${existing.id}) — skipping`);
    console.log('Stages:');
    existing.stages?.forEach(s => console.log(`  • ${s.label} (${s.id})`));
    process.exit(0);
  }

  if (dryRun) {
    console.log(`[DRY RUN] Would create pipeline: "${PIPELINE_LABEL}"`);
    console.log('Stages:');
    stages.forEach(s => console.log(`  • ${s.label} (${s.stageId}) — ${parseFloat(s.metadata.probability) * 100}%`));
    process.exit(0);
  }

  try {
    const result = await createPipeline({
      label: PIPELINE_LABEL,
      stages
    });
    console.log(`✓ Created pipeline: "${PIPELINE_LABEL}" (ID: ${result.id})`);
    console.log('Stages:');
    result.stages?.forEach(s => console.log(`  ✓ ${s.label}`));
    console.log('');
    console.log('Run next: node scripts/setup/03-create-hubspot-form.js --dry-run true');
  } catch (err) {
    console.log(`✗ Failed to create pipeline: ${err.message}`);
    process.exit(1);
  }

  process.exit(0);
}

main().catch(err => {
  logger.error(`Failed: ${err.message}`);
  process.exit(1);
});
