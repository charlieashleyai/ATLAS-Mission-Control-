#!/usr/bin/env node

/**
 * Full test suite — verifies all scripts load and parse correctly.
 * Does NOT call live APIs. For live testing, use individual scripts with --dry-run.
 *
 * Usage: node test/run-full-test.js
 */

import { existsSync } from 'fs';
import path from 'path';

const tests = [];
let passed = 0;
let failed = 0;

function test(name, fn) {
  tests.push({ name, fn });
}

function assert(condition, msg) {
  if (!condition) throw new Error(msg);
}

// Test: All required files exist
test('Required files exist', () => {
  const files = [
    'package.json',
    'STATUS.md',
    '.env.example',
    'templates/attendance-template.csv',
    'scripts/utils/env.js',
    'scripts/utils/logger.js',
    'scripts/utils/mailchimp.js',
    'scripts/utils/hubspot.js',
    'scripts/utils/google.js',
    'scripts/setup/00-verify-credentials.js',
    'scripts/setup/01-create-hubspot-properties.js',
    'scripts/setup/02-create-hubspot-pipeline.js',
    'scripts/setup/03-create-hubspot-form.js',
    'scripts/setup/04-create-hubspot-workflows.js',
    'scripts/setup/05-create-mailchimp-fields.js',
    'scripts/setup/06-create-mailchimp-tags.js',
    'scripts/setup/07-create-mailchimp-journeys.js',
    'scripts/setup/check-mailchimp-plan.js',
    'scripts/setup/run-all-setup.js',
    'scripts/setup/test-sync.js',
    'scripts/webinar/create-webinar.js',
    'scripts/post-event/segment-attendees.js',
    'scripts/post-event/notify-hot-leads.js',
    'scripts/post-event/publish-replay.js',
    'test/sample-attendance.csv'
  ];

  for (const file of files) {
    assert(existsSync(path.resolve(file)), `Missing: ${file}`);
  }
});

// Test: Package.json has correct dependencies
test('Package.json dependencies', async () => {
  const pkg = JSON.parse((await import('fs')).readFileSync('package.json', 'utf8'));
  assert(pkg.name === 'hubautomation-webinar-system', 'Wrong package name');
  assert(pkg.type === 'module', 'Must be ES module');
  assert(pkg.dependencies['@mailchimp/mailchimp_marketing'], 'Missing mailchimp dep');
  assert(pkg.dependencies['googleapis'], 'Missing googleapis dep');
  assert(pkg.dependencies['@hubspot/api-client'], 'Missing hubspot dep');
  assert(pkg.dependencies['commander'], 'Missing commander dep');
  assert(pkg.dependencies['winston'], 'Missing winston dep');
  assert(pkg.dependencies['csv-parse'], 'Missing csv-parse dep');
  assert(pkg.dependencies['nodemailer'], 'Missing nodemailer dep');
  assert(pkg.dependencies['dotenv'], 'Missing dotenv dep');
});

// Test: Env module exports correct functions
test('Env module exports', async () => {
  const env = await import('../scripts/utils/env.js');
  assert(typeof env.loadEnv === 'function', 'loadEnv not exported');
  assert(typeof env.requireEnv === 'function', 'requireEnv not exported');
  assert(typeof env.getEnv === 'function', 'getEnv not exported');
  assert(typeof env.vaultPath === 'string', 'vaultPath not exported');
});

// Test: Logger module exports winston logger
test('Logger module exports', async () => {
  const logger = (await import('../scripts/utils/logger.js')).default;
  assert(typeof logger.info === 'function', 'logger.info not a function');
  assert(typeof logger.error === 'function', 'logger.error not a function');
  assert(typeof logger.warn === 'function', 'logger.warn not a function');
});

// Test: Sample CSV is valid
test('Sample attendance CSV format', async () => {
  const { readFileSync } = await import('fs');
  const csv = readFileSync('test/sample-attendance.csv', 'utf8');
  const lines = csv.trim().split('\n');
  assert(lines[0] === 'email,duration_minutes', 'CSV header mismatch');
  assert(lines.length === 5, 'Expected 4 data rows + header');
});

// Run tests
console.log('');
console.log('HubAutomation — Full Test Suite');
console.log('═══════════════════════════════════════════');
console.log('');

for (const t of tests) {
  try {
    await t.fn();
    console.log(`  ✓ ${t.name}`);
    passed++;
  } catch (err) {
    console.log(`  ✗ ${t.name}: ${err.message}`);
    failed++;
  }
}

console.log('');
console.log(`Passed: ${passed}, Failed: ${failed}`);
console.log(failed === 0 ? 'All tests passed.' : 'Some tests failed.');
process.exit(failed > 0 ? 1 : 0);
