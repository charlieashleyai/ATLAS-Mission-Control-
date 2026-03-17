#!/usr/bin/env node

/**
 * Phase 2a: Create Mailchimp merge fields for webinar data.
 *
 * Usage:
 *   node scripts/setup/05-create-mailchimp-fields.js --dry-run true
 *   node scripts/setup/05-create-mailchimp-fields.js
 */

import { loadEnv, requireEnv, getEnv, offlineSafe } from '../utils/env.js';
import { initMailchimp, getMergeFields, createMergeField, updateMergeFieldDefault } from '../utils/mailchimp.js';
import logger from '../utils/logger.js';
import { Command } from 'commander';

loadEnv();

const program = new Command();
program
  .option('--dry-run <bool>', 'Preview changes without executing', 'false')
  .parse();

const dryRun = program.opts().dryRun === 'true';

const mergeFields = [
  { tag: 'WEBINAR_TOPIC', name: 'Webinar Topic', type: 'text' },
  { tag: 'WEBINAR_DATE', name: 'Webinar Date', type: 'text' },
  { tag: 'WEBINAR_SLUG', name: 'Webinar Slug', type: 'text' },
  { tag: 'MEET_LINK', name: 'Meet Join Link', type: 'text' },
  { tag: 'REPLAY_URL', name: 'Replay Recording URL', type: 'text' },
  { tag: 'ATTEND_MIN', name: 'Minutes Attended', type: 'number' },
  { tag: 'COMPANY', name: 'Company', type: 'text' },
  { tag: 'ROLE', name: 'Job Title', type: 'text' },
  { tag: 'TEAM_SIZE', name: 'Team Size', type: 'text' },
  { tag: 'WEBINAR_STATUS', name: 'Webinar Status', type: 'text' },
  { tag: 'BOOKING_URL', name: 'Strategy Session Booking URL', type: 'text' }
];

async function main() {
  console.log('');
  console.log('Phase 2a — Create Mailchimp Merge Fields');
  console.log(dryRun ? '(DRY RUN — no changes will be made)' : '');
  console.log('═══════════════════════════════════════════');
  console.log('');

  const audienceId = requireEnv('MAILCHIMP_AUDIENCE_ID');
  initMailchimp();

  // Get existing fields
  const existing = await offlineSafe(() => getMergeFields(audienceId), { merge_fields: [] }, dryRun);
  const existingTags = new Set(existing.merge_fields?.map(f => f.tag) || []);

  let created = 0;
  let skipped = 0;

  for (const field of mergeFields) {
    if (existingTags.has(field.tag)) {
      console.log(`  — ${field.tag} already exists — skipping`);
      skipped++;
      continue;
    }

    if (dryRun) {
      console.log(`  [DRY RUN] Would create: ${field.tag} (${field.name}, ${field.type})`);
    } else {
      try {
        await createMergeField(audienceId, field);
        console.log(`  ✓ Created: ${field.tag} — ${field.name}`);
        created++;
      } catch (err) {
        console.log(`  ✗ Failed to create ${field.tag}: ${err.message}`);
        process.exit(1);
      }
    }
  }

  // Set BOOKING_URL default value
  const meetingsUrl = getEnv('HUBSPOT_MEETINGS_URL');
  if (meetingsUrl && !dryRun) {
    try {
      const allFields = await getMergeFields(audienceId);
      const bookingField = allFields.merge_fields?.find(f => f.tag === 'BOOKING_URL');
      if (bookingField) {
        await updateMergeFieldDefault(audienceId, bookingField.merge_id, meetingsUrl);
        console.log(`  ✓ Set BOOKING_URL default to: ${meetingsUrl}`);
      }
    } catch (err) {
      console.log(`  ⚠ Could not set BOOKING_URL default: ${err.message}`);
    }
  } else if (meetingsUrl && dryRun) {
    console.log(`  [DRY RUN] Would set BOOKING_URL default to: ${meetingsUrl}`);
  } else if (!meetingsUrl) {
    console.log('  ⚠ HUBSPOT_MEETINGS_URL not set in vault — BOOKING_URL default not configured');
  }

  console.log('');
  console.log(`Done. Created: ${created}, Skipped (already exist): ${skipped}`);
  if (!dryRun) {
    console.log('Run next: node scripts/setup/06-create-mailchimp-tags.js --dry-run true');
  }

  process.exit(0);
}

main().catch(err => {
  logger.error(`Failed: ${err.message}`);
  process.exit(1);
});
