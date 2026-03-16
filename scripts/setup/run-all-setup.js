#!/usr/bin/env node

/**
 * Run all setup scripts (01-07) in order.
 *
 * Usage:
 *   node scripts/setup/run-all-setup.js --dry-run true
 *   node scripts/setup/run-all-setup.js
 */

import { execFileSync } from 'child_process';
import { Command } from 'commander';

const program = new Command();
program
  .option('--dry-run <bool>', 'Pass --dry-run to all scripts', 'false')
  .parse();

const dryRun = program.opts().dryRun;

const scripts = [
  { file: 'scripts/setup/01-create-hubspot-properties.js', name: 'HubSpot Properties' },
  { file: 'scripts/setup/02-create-hubspot-pipeline.js', name: 'HubSpot Pipeline' },
  { file: 'scripts/setup/03-create-hubspot-form.js', name: 'HubSpot Form' },
  { file: 'scripts/setup/04-create-hubspot-workflows.js', name: 'HubSpot Workflows' },
  { file: 'scripts/setup/05-create-mailchimp-fields.js', name: 'Mailchimp Fields' },
  { file: 'scripts/setup/06-create-mailchimp-tags.js', name: 'Mailchimp Tags' },
  { file: 'scripts/setup/07-create-mailchimp-journeys.js', name: 'Mailchimp Journeys' }
];

console.log('');
console.log('HubAutomation — Run All Setup');
console.log(dryRun === 'true' ? '(DRY RUN)' : '(LIVE)');
console.log('═══════════════════════════════════════════');
console.log('');

let failed = false;

for (const script of scripts) {
  console.log(`▸ Running: ${script.name} (${script.file})`);
  try {
    execFileSync('node', [script.file, '--dry-run', dryRun], {
      stdio: 'inherit',
      cwd: process.cwd()
    });
    console.log('');
  } catch (err) {
    console.log(`\n✗ ${script.name} failed with exit code ${err.status}`);
    failed = true;
    break;
  }
}

if (failed) {
  console.log('');
  console.log('Setup stopped due to error. Fix the issue and re-run.');
  process.exit(1);
} else {
  console.log('');
  console.log('All setup scripts completed successfully.');
  process.exit(0);
}
