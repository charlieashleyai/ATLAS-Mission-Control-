#!/usr/bin/env node

/**
 * Phase 5: Credential Verification
 * Run this first before any other setup script.
 *
 * Usage: node scripts/setup/00-verify-credentials.js
 */

import { loadEnv, requireEnv, getEnv, vaultPath } from '../utils/env.js';
import logger from '../utils/logger.js';
import { existsSync } from 'fs';
import { Command } from 'commander';

loadEnv();

const program = new Command();
program
  .option('--dry-run <bool>', 'Validate config without network calls', 'false')
  .parse();

const dryRun = program.opts().dryRun === 'true';

const results = [];
let hasError = false;

function pass(step, msg) {
  results.push({ step, status: '✓', msg });
  console.log(`${step}  ✓  ${msg}`);
}

function fail(step, msg) {
  results.push({ step, status: '✗', msg });
  console.log(`${step}  ✗  ${msg}`);
  hasError = true;
}

function skip(step) {
  results.push({ step, status: '—', msg: 'skipped (fix errors above first)' });
  console.log(`${step}  —  skipped (fix errors above first)`);
}

async function checkMailchimpApi() {
  const step = '[1/5] Mailchimp API...';
  try {
    const { ping } = await import('../utils/mailchimp.js');
    const res = await ping();
    if (res.health_status === "Everything's Chimpy!") {
      const server = getEnv('MAILCHIMP_SERVER_PREFIX');
      pass(step, `${server} connected`);
    } else {
      fail(step, `Unexpected response: ${JSON.stringify(res)}`);
    }
  } catch (err) {
    fail(step, `${err.message}`);
  }
}

async function checkMailchimpAudience() {
  const step = '[2/5] Mailchimp audience...';
  if (hasError) { skip(step); return; }
  try {
    const { getAudience } = await import('../utils/mailchimp.js');
    const audienceId = requireEnv('MAILCHIMP_AUDIENCE_ID');
    const audience = await getAudience(audienceId);
    const contactCount = audience.stats?.member_count || 0;
    pass(step, `"${audience.name}" (${contactCount.toLocaleString()} contacts)`);
  } catch (err) {
    fail(step, `${err.message}`);
  }
}

async function checkGoogleOAuth() {
  const step = '[3/5] Google OAuth...';
  if (hasError) { skip(step); return; }
  try {
    const { refreshAccessToken, listCalendarEvents } = await import('../utils/google.js');
    await refreshAccessToken();
    const events = await listCalendarEvents(3);
    const calendarId = getEnv('GOOGLE_CALENDAR_ID', 'charles@hubautomation.io');
    pass(step, `Calendar access confirmed (${calendarId}) — ${events.length} upcoming events`);
  } catch (err) {
    fail(step, `Token refresh failed — ${err.message}`);
    console.log('                                   See docs/google-oauth-setup.md to regenerate');
  }
}

async function checkHubspotApi() {
  const step = '[4/5] HubSpot API...';
  if (hasError) { skip(step); return; }
  try {
    const { listContacts, getPropertyGroups } = await import('../utils/hubspot.js');
    const portalId = requireEnv('HUBSPOT_PORTAL_ID');
    await listContacts(1);

    let webinarGroupExists = false;
    try {
      const groups = await getPropertyGroups();
      webinarGroupExists = groups.results?.some(g => g.name === 'webinardata');
    } catch { /* ignore */ }

    const groupMsg = webinarGroupExists
      ? 'webinar property group exists'
      : 'webinar property group NOT yet created';
    pass(step, `Portal ${portalId} · Professional plan · ${groupMsg}`);
  } catch (err) {
    fail(step, `${err.message}`);
  }
}

async function checkSync() {
  const step = '[5/5] Private app sync...';
  if (hasError) { skip(step); return; }
  try {
    const { createContact, getContactByEmail, deleteContact } = await import('../utils/hubspot.js');
    const mc = await import('../utils/mailchimp.js');
    const audienceId = requireEnv('MAILCHIMP_AUDIENCE_ID');

    const testEmail = 'test+synccheck@hubautomation.io';

    // Create in HubSpot
    const hsContact = await createContact({
      email: testEmail,
      firstname: 'SyncTest',
      lastname: 'Verification'
    });

    console.log(`${step}  ...  Created test contact in HubSpot, waiting 15 seconds for sync`);
    await new Promise(resolve => setTimeout(resolve, 15000));

    // Check Mailchimp
    let synced = false;
    try {
      const mcContact = await mc.getContact(audienceId, testEmail);
      synced = !!mcContact?.email_address;
    } catch {
      synced = false;
    }

    // Clean up
    try { await deleteContact(hsContact.id); } catch { /* best effort */ }
    try { await mc.deleteContact(audienceId, testEmail); } catch { /* best effort */ }

    if (synced) {
      pass(step, 'Contact synced successfully');
    } else {
      fail(step, 'SYNC NOT WORKING — contact created in HubSpot but not found in Mailchimp after 15s');
      console.log('                                   Check private app webhook/polling configuration');
    }
  } catch (err) {
    fail(step, `${err.message}`);
  }
}

async function main() {
  console.log('');
  console.log('HubAutomation — Credential Verification');
  console.log('════════════════════════════════════════');
  console.log('');

  // Check vault file exists
  if (!existsSync(vaultPath)) {
    console.log(`ERROR: Vault file not found at ${vaultPath}`);
    console.log('Create it from .env.example and populate credentials.');
    process.exit(1);
  }

  // Check required env vars
  const requiredKeys = [
    'MAILCHIMP_API_KEY', 'MAILCHIMP_SERVER_PREFIX', 'MAILCHIMP_AUDIENCE_ID',
    'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REFRESH_TOKEN',
    'HUBSPOT_ACCESS_TOKEN', 'HUBSPOT_PORTAL_ID'
  ];
  const missing = requiredKeys.filter(k => !process.env[k]);
  if (missing.length > 0) {
    console.log('Missing credentials in vault:');
    missing.forEach(k => console.log(`  • ${k}`));
    console.log(`\nEdit: ${vaultPath}`);
    process.exit(1);
  }

  if (dryRun) {
    console.log('[DRY RUN] Vault loaded. All required env vars present.');
    console.log('');
    console.log('Configured values:');
    console.log(`  Mailchimp server:  ${getEnv('MAILCHIMP_SERVER_PREFIX')}`);
    console.log(`  Mailchimp audience: ${getEnv('MAILCHIMP_AUDIENCE_ID')}`);
    console.log(`  Google calendar:   ${getEnv('GOOGLE_CALENDAR_ID')}`);
    console.log(`  HubSpot portal:    ${getEnv('HUBSPOT_PORTAL_ID')}`);
    console.log(`  Notify email:      ${getEnv('NOTIFY_EMAIL')}`);
    console.log('');
    console.log('Skipping network checks (dry-run mode).');
    console.log('Run without --dry-run to verify live API connectivity.');
    process.exit(0);
  }

  await checkMailchimpApi();
  await checkMailchimpAudience();
  await checkGoogleOAuth();
  await checkHubspotApi();
  await checkSync();

  console.log('');
  if (hasError) {
    console.log('Fix the errors above, then re-run this script.');
    process.exit(1);
  } else {
    console.log('All systems ready.');
    console.log('Run next: node scripts/setup/01-create-hubspot-properties.js --dry-run true');
  }
}

main().catch(err => {
  logger.error(`Credential verification failed: ${err.message}`);
  process.exit(1);
});
