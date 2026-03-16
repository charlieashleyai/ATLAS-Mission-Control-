#!/usr/bin/env node

/**
 * Phase 4c: Send hot lead notification emails to Charles.
 *
 * Usage:
 *   node scripts/post-event/notify-hot-leads.js --slug mailchimp-costs-apr-8
 *   node scripts/post-event/notify-hot-leads.js --slug mailchimp-costs-apr-8 --dry-run true
 */

import { loadEnv, requireEnv, getEnv } from '../utils/env.js';
import * as mc from '../utils/mailchimp.js';
import * as hs from '../utils/hubspot.js';
import { sendEmail } from '../utils/google.js';
import logger from '../utils/logger.js';
import { Command } from 'commander';

loadEnv();

const program = new Command();
program
  .requiredOption('--slug <string>', 'Webinar slug')
  .option('--dry-run <bool>', 'Preview without sending emails', 'false')
  .parse();

const opts = program.opts();
const dryRun = opts.dryRun === 'true';

async function main() {
  console.log('');
  console.log('Phase 4c — Hot Lead Notifier');
  console.log(dryRun ? '(DRY RUN — no emails will be sent)' : '');
  console.log('═══════════════════════════════════════════');
  console.log('');

  const audienceId = requireEnv('MAILCHIMP_AUDIENCE_ID');
  const portalId = requireEnv('HUBSPOT_PORTAL_ID');
  const meetingsUrl = getEnv('HUBSPOT_MEETINGS_URL', 'https://meetings.hubspot.com/charles/strategy-session');
  const notifyEmail = getEnv('NOTIFY_EMAIL', 'charles@hubautomation.io');

  mc.initMailchimp();
  const hsClient = hs.initHubspot();

  // Find all contacts with this slug
  let contacts = [];
  let after = undefined;

  while (true) {
    const res = await hsClient.crm.contacts.searchApi.doSearch({
      filterGroups: [{
        filters: [
          { propertyName: 'webinar_slug', operator: 'EQ', value: opts.slug },
          { propertyName: 'webinar_status', operator: 'EQ', value: 'Hot Lead' }
        ]
      }],
      properties: [
        'email', 'firstname', 'lastname', 'company', 'jobtitle',
        'numemployees', 'webinar_topic', 'webinar_attend_minutes',
        'hs_object_id'
      ],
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

  // Also check Mailchimp for contacts tagged "Webinar Hot Lead"
  // that might not have HubSpot status set yet
  // (Charles may have tagged them manually during the session)

  if (contacts.length === 0) {
    console.log('No hot leads found for this webinar.');
    process.exit(0);
  }

  console.log(`Found ${contacts.length} hot lead(s) for slug: ${opts.slug}`);
  console.log('');

  for (const contact of contacts) {
    const props = contact.properties || {};
    const email = props.email;
    const firstName = props.firstname || '';
    const lastName = props.lastname || '';
    const company = props.company || '';
    const role = props.jobtitle || '';
    const teamSize = props.numemployees || '';
    const topic = props.webinar_topic || opts.slug;
    const attendMin = props.webinar_attend_minutes || 'N/A';
    const hsId = props.hs_object_id || contact.id;

    const subject = `HOT LEAD — ${firstName} ${lastName} · ${company} · ${topic}`;

    const body = `${firstName} ${lastName}
${company} · ${role} · ${teamSize} employees
${email}

Minutes attended: ${attendMin}

──── Suggested personal email (customise before sending) ────

To: ${email}
Subject: Quick follow-up from today's session

Hey ${firstName} —

Wanted to follow up personally from today's webinar.

Based on [something specific they asked or shared], I think there's a
real opportunity here for ${company}.

I have 20 minutes available [day] if you want to dig into that specifically.
No prep needed on your side — just a conversation.

${meetingsUrl}

— Charles
HubAutomation

──────────────────────────────────────────────────────────────

HubSpot: https://app.hubspot.com/contacts/${portalId}/contact/${hsId}`;

    if (dryRun) {
      console.log(`[DRY RUN] Would send notification for: ${firstName} ${lastName} (${email})`);
      console.log(`  Subject: ${subject}`);
      console.log('');
    } else {
      try {
        await sendEmail({
          to: notifyEmail,
          subject,
          body
        });
        console.log(`✓ Notification sent for: ${firstName} ${lastName} (${email})`);
      } catch (err) {
        console.log(`✗ Failed to send for ${email}: ${err.message}`);
      }
    }
  }

  console.log('');
  console.log(`Done. ${contacts.length} hot lead notification(s) ${dryRun ? 'would be' : ''} sent to ${notifyEmail}`);
  process.exit(0);
}

main().catch(err => {
  logger.error(`Hot lead notification failed: ${err.message}`);
  process.exit(1);
});
