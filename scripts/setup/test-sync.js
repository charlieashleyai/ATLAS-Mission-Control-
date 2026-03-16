#!/usr/bin/env node

/**
 * Phase 0: Test HubSpot ↔ Mailchimp Sync
 *
 * Creates a test contact in HubSpot, waits for sync,
 * verifies field mapping and tag application in Mailchimp.
 *
 * Usage: node scripts/setup/test-sync.js
 */

import { loadEnv, requireEnv } from '../utils/env.js';
import logger from '../utils/logger.js';

loadEnv();

const FIELD_MAP = {
  firstname: 'FNAME',
  lastname: 'LNAME',
  company: 'COMPANY',
  jobtitle: 'ROLE',
  numemployees: 'TEAM_SIZE',
  webinar_topic: 'WEBINAR_TOPIC',
  webinar_date: 'WEBINAR_DATE',
  webinar_slug: 'WEBINAR_SLUG',
  meet_link: 'MEET_LINK'
};

const TEST_DATA = {
  email: `test+sync${Date.now()}@hubautomation.io`,
  firstname: 'SyncTest',
  lastname: 'Verification',
  company: 'TestCo',
  jobtitle: 'QA Engineer',
  numemployees: '11-30',
  webinar_topic: 'Test Webinar Topic',
  webinar_date: 'April 1, 2026 at 11 AM EST',
  webinar_slug: 'test-sync-verification',
  meet_link: 'https://meet.google.com/test-xxx-test',
  webinar_status: 'Registered'
};

async function main() {
  console.log('');
  console.log('Phase 0 — Sync Acceptance Test');
  console.log('══════════════════════════════');
  console.log('');

  const audienceId = requireEnv('MAILCHIMP_AUDIENCE_ID');
  const hs = await import('../utils/hubspot.js');
  const mc = await import('../utils/mailchimp.js');

  let hsContactId = null;
  let passed = true;
  const failures = [];

  try {
    // Step 1: Create contact in HubSpot
    console.log(`[1/6] Creating test contact in HubSpot: ${TEST_DATA.email}`);
    const hsContact = await hs.createContact(TEST_DATA);
    hsContactId = hsContact.id;
    console.log(`       HubSpot contact ID: ${hsContactId}`);

    // Step 2: Wait for sync
    console.log('[2/6] Waiting 15 seconds for sync to propagate...');
    await new Promise(resolve => setTimeout(resolve, 15000));

    // Step 3: Check Mailchimp
    console.log('[3/6] Checking Mailchimp for contact...');
    let mcContact;
    try {
      mcContact = await mc.getContact(audienceId, TEST_DATA.email);
    } catch (err) {
      console.log('       FAIL — Contact not found in Mailchimp');
      console.log(`       Error: ${err.message}`);
      passed = false;
      failures.push('Contact not synced to Mailchimp');
    }

    // Step 4: Verify merge fields
    if (mcContact) {
      console.log('[4/6] Verifying merge field mapping...');
      const mergeFields = mcContact.merge_fields || {};

      for (const [hsField, mcTag] of Object.entries(FIELD_MAP)) {
        const expected = TEST_DATA[hsField] || '';
        const actual = mergeFields[mcTag] || '';
        if (actual === expected) {
          console.log(`       ✓ ${hsField} → ${mcTag}: "${actual}"`);
        } else {
          console.log(`       ✗ ${hsField} → ${mcTag}: expected "${expected}", got "${actual}"`);
          passed = false;
          failures.push(`Field mismatch: ${hsField} → ${mcTag}`);
        }
      }

      // Step 5: Verify tag
      console.log('[5/6] Verifying tag "Webinar Registrant"...');
      try {
        const tagsRes = await mc.getContactTags(audienceId, TEST_DATA.email);
        const tags = tagsRes.tags?.map(t => t.name) || [];
        if (tags.includes('Webinar Registrant')) {
          console.log('       ✓ Tag "Webinar Registrant" applied');
        } else {
          console.log(`       ✗ Tag "Webinar Registrant" NOT found. Tags present: ${tags.join(', ') || 'none'}`);
          passed = false;
          failures.push('Tag "Webinar Registrant" not applied');
        }
      } catch (err) {
        console.log(`       ✗ Could not check tags: ${err.message}`);
        passed = false;
        failures.push('Could not verify tags');
      }
    } else {
      console.log('[4/6] Skipped — no Mailchimp contact to verify');
      console.log('[5/6] Skipped — no Mailchimp contact to verify');
    }

    // Step 6: Clean up
    console.log('[6/6] Cleaning up test contacts...');
    try { await hs.deleteContact(hsContactId); console.log('       ✓ HubSpot contact deleted'); } catch { console.log('       ⚠ Could not delete HubSpot contact'); }
    try { await mc.deleteContact(audienceId, TEST_DATA.email); console.log('       ✓ Mailchimp contact deleted'); } catch { console.log('       ⚠ Could not delete Mailchimp contact'); }

  } catch (err) {
    console.log(`\nERROR: ${err.message}`);
    passed = false;
    failures.push(err.message);

    // Best-effort cleanup
    if (hsContactId) {
      try { const hs2 = await import('../utils/hubspot.js'); await hs2.deleteContact(hsContactId); } catch { /* ignore */ }
    }
  }

  console.log('');
  console.log('════════════════════════════════');
  if (passed) {
    console.log('RESULT: PASS ✓');
    console.log('');
    console.log('Private app sync is working correctly.');
    console.log('Proceed to Phase 1: node scripts/setup/01-create-hubspot-properties.js --dry-run true');
  } else {
    console.log('RESULT: FAIL ✗');
    console.log('');
    console.log('Failures:');
    failures.forEach(f => console.log(`  • ${f}`));
    console.log('');
    console.log('Fix the sync before proceeding. The entire webinar system depends on this.');
  }

  process.exit(passed ? 0 : 1);
}

main().catch(err => {
  logger.error(`Sync test failed: ${err.message}`);
  process.exit(1);
});
