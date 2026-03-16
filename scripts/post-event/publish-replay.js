#!/usr/bin/env node

/**
 * Phase 4d: Publish replay URL to all registrants for a webinar.
 *
 * Usage:
 *   node scripts/post-event/publish-replay.js \
 *     --slug mailchimp-costs-apr-8 \
 *     --replayUrl "https://www.youtube.com/watch?v=XXXXXXXXX"
 *
 *   node scripts/post-event/publish-replay.js --dry-run true [same options]
 */

import { loadEnv, requireEnv } from '../utils/env.js';
import * as mc from '../utils/mailchimp.js';
import * as hs from '../utils/hubspot.js';
import logger from '../utils/logger.js';
import { Command } from 'commander';

loadEnv();

const program = new Command();
program
  .requiredOption('--slug <string>', 'Webinar slug')
  .requiredOption('--replayUrl <string>', 'YouTube replay URL')
  .option('--dry-run <bool>', 'Preview without updating', 'false')
  .parse();

const opts = program.opts();
const dryRun = opts.dryRun === 'true';

async function main() {
  console.log('');
  console.log('Phase 4d — Publish Replay URL');
  console.log(dryRun ? '(DRY RUN — no changes will be made)' : '');
  console.log('═══════════════════════════════════════════');
  console.log('');
  console.log(`Slug:       ${opts.slug}`);
  console.log(`Replay URL: ${opts.replayUrl}`);
  console.log('');

  const audienceId = requireEnv('MAILCHIMP_AUDIENCE_ID');
  mc.initMailchimp();
  const hsClient = hs.initHubspot();

  // Find all contacts with this slug in HubSpot
  let contacts = [];
  let after = undefined;

  while (true) {
    const res = await hsClient.crm.contacts.searchApi.doSearch({
      filterGroups: [{
        filters: [{
          propertyName: 'webinar_slug',
          operator: 'EQ',
          value: opts.slug
        }]
      }],
      properties: ['email', 'firstname', 'lastname'],
      limit: 100,
      ...(after ? { after } : {})
    });
    contacts.push(...(res.results || []));
    if (res.paging?.next?.after) {
      after = res.paging.next.after;
    } else {
      break;
    }
  }

  console.log(`Found ${contacts.length} contacts for slug: ${opts.slug}`);
  console.log('');

  let updated = 0;
  let failed = 0;

  for (const contact of contacts) {
    const email = contact.properties?.email;
    if (!email) continue;

    if (dryRun) {
      console.log(`  [DRY RUN] Would update replay URL for: ${email}`);
      updated++;
      continue;
    }

    try {
      // Update HubSpot
      await hs.updateContact(contact.id, { replay_url: opts.replayUrl });

      // Update Mailchimp
      await mc.upsertContact(audienceId, email, { REPLAY_URL: opts.replayUrl });

      console.log(`  ✓ ${email}`);
      updated++;
    } catch (err) {
      console.log(`  ✗ ${email}: ${err.message}`);
      failed++;
    }
  }

  console.log('');
  console.log(`Done. Updated: ${updated}, Failed: ${failed}`);
  console.log('');
  console.log('All journey emails using *|REPLAY_URL|* now show the correct link.');

  process.exit(failed > 0 ? 1 : 0);
}

main().catch(err => {
  logger.error(`Replay publish failed: ${err.message}`);
  process.exit(1);
});
