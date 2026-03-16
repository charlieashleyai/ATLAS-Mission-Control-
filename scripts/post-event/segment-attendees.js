#!/usr/bin/env node

/**
 * Phase 4b: Segment attendees after webinar.
 *
 * Reads attendance CSV, matches against registered contacts,
 * applies appropriate tags in Mailchimp and updates HubSpot.
 *
 * Usage:
 *   node scripts/post-event/segment-attendees.js \
 *     --csv ~/Desktop/webinar-attendance/mailchimp-costs-apr-8.csv \
 *     --slug mailchimp-costs-apr-8 \
 *     --dry-run true
 */

import { loadEnv, requireEnv } from '../utils/env.js';
import * as mc from '../utils/mailchimp.js';
import * as hs from '../utils/hubspot.js';
import logger from '../utils/logger.js';
import { Command } from 'commander';
import { createReadStream } from 'fs';
import { parse } from 'csv-parse';

loadEnv();

const program = new Command();
program
  .requiredOption('--csv <path>', 'Path to attendance CSV')
  .requiredOption('--slug <string>', 'Webinar slug')
  .option('--dry-run <bool>', 'Preview changes without executing', 'false')
  .parse();

const opts = program.opts();
const dryRun = opts.dryRun === 'true';

function loadCSV(csvPath) {
  return new Promise((resolve, reject) => {
    const records = new Map();
    createReadStream(csvPath)
      .pipe(parse({ columns: true, trim: true, skip_empty_lines: true }))
      .on('data', (row) => {
        const email = (row.email || '').toLowerCase().trim();
        const minutes = parseInt(row.duration_minutes || '0', 10);
        if (email) records.set(email, minutes);
      })
      .on('end', () => resolve(records))
      .on('error', reject);
  });
}

async function main() {
  console.log('');
  console.log('Phase 4b — Segment Attendees');
  console.log(dryRun ? '(DRY RUN — no changes will be made)' : '');
  console.log('═══════════════════════════════════════════');
  console.log('');

  const audienceId = requireEnv('MAILCHIMP_AUDIENCE_ID');
  mc.initMailchimp();
  hs.initHubspot();

  // Load attendance CSV
  console.log(`Loading CSV: ${opts.csv}`);
  const attendance = await loadCSV(opts.csv);
  console.log(`CSV loaded: ${attendance.size} entries`);
  console.log('');

  // Find all registrants for this slug via HubSpot search
  console.log(`Searching for registrants with webinar_slug = "${opts.slug}"...`);

  const hsClient = hs.initHubspot();
  let registrants = [];
  let after = undefined;

  // Paginate through all contacts with this slug
  while (true) {
    const searchBody = {
      filterGroups: [{
        filters: [{
          propertyName: 'webinar_slug',
          operator: 'EQ',
          value: opts.slug
        }]
      }],
      properties: [
        'email', 'firstname', 'lastname', 'company', 'jobtitle',
        'webinar_status', 'webinar_slug', 'webinar_topic'
      ],
      limit: 100,
      ...(after ? { after } : {})
    };

    const res = await hsClient.crm.contacts.searchApi.doSearch(searchBody);
    registrants.push(...(res.results || []));

    if (res.paging?.next?.after) {
      after = res.paging.next.after;
    } else {
      break;
    }
  }

  console.log(`Found ${registrants.length} registrants in HubSpot`);
  console.log('');

  // Process each registrant
  const stats = { hotLead: 0, full: 0, partial: 0, noShow: 0 };
  const hotLeads = [];

  for (const contact of registrants) {
    const email = (contact.properties?.email || '').toLowerCase();
    if (!email) continue;

    const name = `${contact.properties?.firstname || ''} ${contact.properties?.lastname || ''}`.trim();
    const company = contact.properties?.company || '';

    // Check if already a hot lead
    let isHotLead = false;
    try {
      const tags = await mc.getContactTags(audienceId, email);
      isHotLead = tags.tags?.some(t => t.name === 'Webinar Hot Lead') || false;
    } catch {
      // Contact might not be in Mailchimp yet
    }

    if (isHotLead) {
      console.log(`  [HOT LEAD] ${email} — ${company} — skipping journey tags`);
      hotLeads.push({ email, name, company });
      stats.hotLead++;
      continue;
    }

    const minutes = attendance.get(email) ?? -1;

    if (minutes >= 45) {
      // Full attendee
      if (dryRun) {
        console.log(`  [DRY RUN] ${email} — ${minutes} min — would tag "Webinar Attended Full"`);
      } else {
        await mc.removeTagFromContact(audienceId, 'Webinar Registrant', email);
        await mc.addTagToContact(audienceId, 'Webinar Attended Full', email);
        await mc.upsertContact(audienceId, email, { ATTEND_MIN: minutes });
        await hs.updateContact(contact.id, {
          webinar_status: 'Attended Full',
          webinar_attend_minutes: String(minutes)
        });
        console.log(`  ✓ ${email} — ${minutes} min — Attended Full`);
      }
      stats.full++;
    } else if (minutes >= 1) {
      // Partial attendee
      if (dryRun) {
        console.log(`  [DRY RUN] ${email} — ${minutes} min — would tag "Webinar Attended Partial"`);
      } else {
        await mc.removeTagFromContact(audienceId, 'Webinar Registrant', email);
        await mc.addTagToContact(audienceId, 'Webinar Attended Partial', email);
        await mc.upsertContact(audienceId, email, { ATTEND_MIN: minutes });
        await hs.updateContact(contact.id, {
          webinar_status: 'Attended Partial',
          webinar_attend_minutes: String(minutes)
        });
        console.log(`  ✓ ${email} — ${minutes} min — Attended Partial`);
      }
      stats.partial++;
    } else {
      // No show (not in CSV, or duration = 0)
      if (dryRun) {
        console.log(`  [DRY RUN] ${email} — No Show — would tag "Webinar No Show"`);
      } else {
        await mc.removeTagFromContact(audienceId, 'Webinar Registrant', email);
        await mc.addTagToContact(audienceId, 'Webinar No Show', email);
        await hs.updateContact(contact.id, { webinar_status: 'No Show' });
        console.log(`  ✓ ${email} — No Show`);
      }
      stats.noShow++;
    }
  }

  // Load webinar topic from first registrant
  const topic = registrants[0]?.properties?.webinar_topic || opts.slug;

  // Print summary
  console.log('');
  console.log('─────────────────────────────────────────');
  console.log(`Webinar: ${topic}`);
  console.log(`Processed: ${registrants.length} registrants`);
  console.log('');
  console.log(`Hot leads (manual):        ${stats.hotLead}`);
  console.log(`Full attendees (45+ min):  ${stats.full}  → Journey 2 triggered`);
  console.log(`Partial (1-44 min):        ${stats.partial}  → Journey 3 triggered`);
  console.log(`No-shows:                  ${stats.noShow}  → Journey 4 triggered`);
  console.log('─────────────────────────────────────────');

  if (hotLeads.length > 0) {
    console.log('');
    console.log('HOT LEADS REQUIRING MANUAL ACTION:');
    hotLeads.forEach(hl => console.log(`  • ${hl.email} — ${hl.company}`));
    console.log(`Run: node scripts/post-event/notify-hot-leads.js --slug ${opts.slug}`);
  }

  process.exit(0);
}

main().catch(err => {
  logger.error(`Segmentation failed: ${err.message}`);
  process.exit(1);
});
