#!/usr/bin/env node

/**
 * Phase 2b: Create Mailchimp tags for webinar segmentation.
 *
 * Usage:
 *   node scripts/setup/06-create-mailchimp-tags.js --dry-run true
 *   node scripts/setup/06-create-mailchimp-tags.js
 */

import { loadEnv, requireEnv, offlineSafe } from '../utils/env.js';
import { initMailchimp, getTagsList, createTag } from '../utils/mailchimp.js';
import logger from '../utils/logger.js';
import { Command } from 'commander';

loadEnv();

const program = new Command();
program
  .option('--dry-run <bool>', 'Preview changes without executing', 'false')
  .parse();

const dryRun = program.opts().dryRun === 'true';

const tags = [
  'Webinar Registrant',
  'Webinar Attended Full',
  'Webinar Attended Partial',
  'Webinar No Show',
  'Webinar Hot Lead',
  'Strategy Session Booked',
  'Sprint Client',
  'Retainer Client'
];

async function main() {
  console.log('');
  console.log('Phase 2b — Create Mailchimp Tags');
  console.log(dryRun ? '(DRY RUN — no changes will be made)' : '');
  console.log('═══════════════════════════════════════════');
  console.log('');

  const audienceId = requireEnv('MAILCHIMP_AUDIENCE_ID');
  initMailchimp();

  // Get existing tags
  const existing = await offlineSafe(() => getTagsList(audienceId), { segments: [] }, dryRun);
  const existingNames = new Set(existing.segments?.map(s => s.name) || []);

  let created = 0;
  let skipped = 0;

  for (const tagName of tags) {
    if (existingNames.has(tagName)) {
      console.log(`  — "${tagName}" already exists — skipping`);
      skipped++;
      continue;
    }

    if (dryRun) {
      console.log(`  [DRY RUN] Would create tag: "${tagName}"`);
    } else {
      try {
        await createTag(audienceId, tagName);
        console.log(`  ✓ Created tag: "${tagName}"`);
        created++;
      } catch (err) {
        console.log(`  ✗ Failed to create "${tagName}": ${err.message}`);
        process.exit(1);
      }
    }
  }

  console.log('');
  console.log(`Done. Created: ${created}, Skipped (already exist): ${skipped}`);
  if (!dryRun) {
    console.log('Run next: node scripts/setup/07-create-mailchimp-journeys.js --dry-run true');
  }

  process.exit(0);
}

main().catch(err => {
  logger.error(`Failed: ${err.message}`);
  process.exit(1);
});
