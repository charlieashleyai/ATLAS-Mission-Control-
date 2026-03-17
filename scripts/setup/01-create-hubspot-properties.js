#!/usr/bin/env node

/**
 * Phase 1a: Create HubSpot custom contact properties for webinar data.
 *
 * Usage:
 *   node scripts/setup/01-create-hubspot-properties.js --dry-run true
 *   node scripts/setup/01-create-hubspot-properties.js
 */

import { loadEnv, offlineSafe } from '../utils/env.js';
import { createPropertyGroup, getPropertyGroups, getProperties, createProperty } from '../utils/hubspot.js';
import logger from '../utils/logger.js';
import { Command } from 'commander';

loadEnv();

const program = new Command();
program
  .option('--dry-run <bool>', 'Preview changes without executing', 'false')
  .parse();

const dryRun = program.opts().dryRun === 'true';

const GROUP_NAME = 'webinardata';
const GROUP_LABEL = 'Webinar Data';

const properties = [
  {
    name: 'webinar_topic',
    label: 'Webinar Topic',
    groupName: GROUP_NAME,
    type: 'string',
    fieldType: 'text',
    description: 'Topic of the most recent webinar this contact registered for'
  },
  {
    name: 'webinar_date',
    label: 'Webinar Date',
    groupName: GROUP_NAME,
    type: 'string',
    fieldType: 'text',
    description: 'Display date string e.g. "April 8, 2026 at 11 AM EST"'
  },
  {
    name: 'webinar_slug',
    label: 'Webinar Slug',
    groupName: GROUP_NAME,
    type: 'string',
    fieldType: 'text',
    description: 'URL slug for matching contacts post-event e.g. "mailchimp-costs-apr-8"'
  },
  {
    name: 'meet_link',
    label: 'Meet Join Link',
    groupName: GROUP_NAME,
    type: 'string',
    fieldType: 'text',
    description: 'Private Google Meet URL — only shared in confirmation email'
  },
  {
    name: 'replay_url',
    label: 'Replay URL',
    groupName: GROUP_NAME,
    type: 'string',
    fieldType: 'text',
    description: 'YouTube replay link — set post-event'
  },
  {
    name: 'webinar_attend_minutes',
    label: 'Minutes Attended',
    groupName: GROUP_NAME,
    type: 'number',
    fieldType: 'number',
    description: 'How long contact attended the webinar in minutes'
  },
  {
    name: 'webinar_status',
    label: 'Webinar Status',
    groupName: GROUP_NAME,
    type: 'enumeration',
    fieldType: 'select',
    description: 'Current webinar engagement status',
    options: [
      { label: 'Registered', value: 'Registered', displayOrder: 0 },
      { label: 'Attended Full', value: 'Attended Full', displayOrder: 1 },
      { label: 'Attended Partial', value: 'Attended Partial', displayOrder: 2 },
      { label: 'No Show', value: 'No Show', displayOrder: 3 },
      { label: 'Hot Lead', value: 'Hot Lead', displayOrder: 4 }
    ]
  },
  {
    name: 'strategy_session_booked',
    label: 'Strategy Session Booked',
    groupName: GROUP_NAME,
    type: 'bool',
    fieldType: 'booleancheckbox',
    description: 'True when contact books a $297 strategy session'
  }
];

async function main() {
  console.log('');
  console.log('Phase 1a — Create HubSpot Contact Properties');
  console.log(dryRun ? '(DRY RUN — no changes will be made)' : '');
  console.log('═══════════════════════════════════════════');
  console.log('');

  // Check if property group exists
  const groups = await offlineSafe(() => getPropertyGroups(), { results: [] }, dryRun);
  const groupExists = groups.results?.some(g => g.name === GROUP_NAME);

  if (groupExists) {
    console.log(`Property group "${GROUP_LABEL}" already exists — skipping`);
  } else if (dryRun) {
    console.log(`[DRY RUN] Would create property group: "${GROUP_LABEL}"`);
  } else {
    await createPropertyGroup(GROUP_NAME, GROUP_LABEL);
    console.log(`✓ Created property group: "${GROUP_LABEL}"`);
  }

  // Get existing properties
  const existing = await offlineSafe(() => getProperties(), { results: [] }, dryRun);
  const existingNames = new Set(existing.results?.map(p => p.name) || []);

  let created = 0;
  let skipped = 0;

  for (const prop of properties) {
    if (existingNames.has(prop.name)) {
      console.log(`  — ${prop.name} already exists — skipping`);
      skipped++;
      continue;
    }

    if (dryRun) {
      console.log(`  [DRY RUN] Would create: ${prop.name} (${prop.type}/${prop.fieldType})`);
    } else {
      try {
        await createProperty(prop);
        console.log(`  ✓ Created: ${prop.name}`);
        created++;
      } catch (err) {
        console.log(`  ✗ Failed to create ${prop.name}: ${err.message}`);
        process.exit(1);
      }
    }
  }

  console.log('');
  console.log(`Done. Created: ${created}, Skipped (already exist): ${skipped}`);
  if (!dryRun) {
    console.log('Run next: node scripts/setup/02-create-hubspot-pipeline.js --dry-run true');
  }

  process.exit(0);
}

main().catch(err => {
  logger.error(`Failed: ${err.message}`);
  process.exit(1);
});
