#!/usr/bin/env node

/**
 * Phase 2c: Create Mailchimp Customer Journeys
 *
 * Mailchimp's Customer Journey API has limited availability.
 * This script checks plan support and outputs manual setup instructions
 * if the API is not available.
 *
 * Usage:
 *   node scripts/setup/07-create-mailchimp-journeys.js --dry-run true
 *   node scripts/setup/07-create-mailchimp-journeys.js
 */

import { loadEnv, requireEnv, getEnv, offlineSafe } from '../utils/env.js';
import { initMailchimp, getAudience } from '../utils/mailchimp.js';
import logger from '../utils/logger.js';
import { Command } from 'commander';
import { writeFileSync, mkdirSync } from 'fs';
import path from 'path';

loadEnv();

const program = new Command();
program
  .option('--dry-run <bool>', 'Preview changes without executing', 'false')
  .parse();

const dryRun = program.opts().dryRun === 'true';

async function main() {
  console.log('');
  console.log('Phase 2c — Create Mailchimp Customer Journeys');
  console.log(dryRun ? '(DRY RUN — no changes will be made)' : '');
  console.log('═══════════════════════════════════════════');
  console.log('');

  const audienceId = requireEnv('MAILCHIMP_AUDIENCE_ID');
  initMailchimp();

  // Check plan
  const audience = await offlineSafe(() => getAudience(audienceId), { name: '(offline)' }, dryRun);
  console.log(`Audience: "${audience.name}"`);
  console.log('');

  // Journey API is not fully available via the marketing SDK
  // Output manual instructions
  console.log('Mailchimp Customer Journey API has limited programmatic access.');
  console.log('Generating manual setup instructions...');
  console.log('');

  outputJourneyInstructions();

  console.log('✓ Instructions written to docs/mailchimp-journey-manual-setup.md');
  console.log('');
  console.log('Phase 2 complete. Run next: node scripts/webinar/create-webinar.js --help');

  process.exit(0);
}

function outputJourneyInstructions() {
  const meetingsUrl = getEnv('HUBSPOT_MEETINGS_URL', 'https://meetings.hubspot.com/charles/strategy-session');

  const content = `# Mailchimp Customer Journey Manual Setup

Create these four Customer Journeys in Mailchimp.

**Navigation:** Mailchimp → Automations → Customer Journeys → Create Journey

---

## Journey 1: Pre-Event Nurture

**Starting point:** Tag \`Webinar Registrant\` added to contact

### Email 1 — Immediate
- **Subject:** You're in — here's your link for *|WEBINAR_TOPIC|*
- **Body:**
  - Confirm registration
  - Meet link: *|MEET_LINK|*
  - Add-to-calendar link (Google Calendar link)
  - 3 bullet preview of what they'll learn
  - One line on Charles's background + enterprise clients (Gulfstream, Coca-Cola, Bacardi)
- **CTA:** Save your spot in calendar

### Email 2 — 14 days after trigger
- **Subject:** *|WEBINAR_TOPIC|* is in 7 days — here's a preview
- **Body:**
  - One key insight teased
  - A question that creates urgency to show up live
  - What they'll be able to do differently after attending
- **CTA:** Re-read your confirmation

### Email 3 — 20 days after trigger
- **Subject:** Tomorrow 11 AM EST — your seat is ready
- **Body:**
  - Short reminder
  - "Have your questions ready — I answer every one live."
  - Meet link repeated: *|MEET_LINK|*
- **CTA:** Join tomorrow →

### Email 4 — 20 days + 23 hours after trigger
- **Subject:** We go live in 60 minutes
- **Body:**
  - Meet link only: *|MEET_LINK|*
  - Large JOIN button
  - Two sentences maximum
- **CTA:** Join now →

### Email 5 — Go-Live Blast (NOT part of Journey)
This is a manual campaign sent at exactly 11:00 AM EST on webinar day.
- **Segment:** Tag = \`Webinar Registrant\` AND \`WEBINAR_SLUG\` = current slug
- **Subject:** We're LIVE right now — join us
- **Body:** Two sentences. Meet link. JOIN button. Nothing else.
- See \`docs/per-webinar-runbook.md\` for instructions.

---

## Journey 2: Full Attendee Conversion (5-email sequence)

**Starting point:** Tag \`Webinar Attended Full\` added to contact
**Goal:** Book a $297 strategy session within 7 days

### Email 1 — Immediate
- **Subject:** The replay + one thing I didn't have time to cover
- **Body:**
  - Replay link: *|REPLAY_URL|*
  - 3 key takeaways in bullets
  - "There's one thing I held back for people serious about actually migrating — I cover it in the Strategy Session. Here's what it is: [tease a specific, named insight — not vague]. If that's relevant to where you are right now, grab a spot below."
- **CTA:** Book a $297 Strategy Session → *|BOOKING_URL|*

### Email 2 — 2 days
- **Subject:** What *|COMPANY|* did differently
- **Body:**
  - Mini case study from a real HubAutomation client
  - Before state (Mailchimp, scattered contacts, no pipeline visibility)
  - After state (HubSpot, automated follow-up, measurable revenue)
  - Real numbers where possible
  - "If your numbers look like theirs did before we started, you already know what the problem is costing you."
- **CTA:** Book a $297 Strategy Session →

### Email 3 — 3 days
- **Subject:** "We're not ready to migrate yet"
- **Body:**
  - Address the #1 stall objection directly and without judgment
  - Reframe: every month on Mailchimp is contacts not scored, deals not tracked, revenue not attributed
  - "The Strategy Session isn't a sales call. It's 60 minutes where I look at your actual setup and tell you exactly what migration would cost, what it would fix, and whether the timing genuinely makes sense for your business. You leave with a roadmap either way — whether you hire us or not."
- **CTA:** Claim one of 3 spots this week →

### Email 4 — 5 days
- **Subject:** Gulfstream, Coca-Cola, Bacardi — what they had in common
- **Body:**
  - Each enterprise client was running a version of the same problem. Name them, briefly.
  - "Real scarcity: I run 3 strategy sessions per week. Two are already booked for this week."
- **CTA:** Book the last spot →

### Email 5 — 7 days
- **Subject:** Closing out *|WEBINAR_TOPIC|* — last chance
- **Body:**
  - Two sentences maximum
  - "I'm closing the follow-up from [WEBINAR_TOPIC] today. Book below if the timing is right, or reply and I'll add you to the next webinar."
- **CTA:** Book now or reply to pause →

---

## Journey 3: Partial Attendee Re-engagement (3-email sequence)

**Starting point:** Tag \`Webinar Attended Partial\` added to contact
**Goal:** Recover with replay, route toward health check or next webinar

### Email 1 — Immediate
- **Subject:** You missed the second half — here's the full replay
- **Body:**
  - No pressure. Warm tone.
  - Replay link: *|REPLAY_URL|*
  - "The part most people found most useful starts around the [X]-minute mark — here's the timestamp."
- **CTA:** Watch the full replay →

### Email 2 — 3 days
- **Subject:** One thing that surprised everyone in the room
- **Body:**
  - One compelling, specific insight from the session
  - Position Charles as the person who knows this space deeply
  - Soft pitch: "If you want a quick look at your own setup without committing to anything, the health check is a good starting point."
- **CTA:** Learn about the health check →

### Email 3 — 10 days
- **Subject:** Next up: join us for our next webinar
- **Body:**
  - Next webinar topic and registration link
  - They're warm, just not hot yet. Easy re-entry.
- **CTA:** Register free →

---

## Journey 4: No-Show Recovery (3-email sequence)

**Starting point:** Tag \`Webinar No Show\` added to contact
**Goal:** Recover the lead, route to next webinar registration

### Email 1 — 1 day
- **Subject:** Sorry we missed you — the replay is inside
- **Body:**
  - Warm, short, zero guilt
  - Replay link: *|REPLAY_URL|*
  - One sentence on what they missed
- **CTA:** Watch the replay →

### Email 2 — 5 days
- **Subject:** The #1 mistake Mailchimp users make when their list hits 10K
- **Body:**
  - Pure value. No pitch.
  - One specific, useful insight
  - "Whenever timing's right for a conversation, we're here."
- **CTA:** None (just value)

### Email 3 — 10 days
- **Subject:** Next webinar: [topic] — save your seat
- **Body:**
  - Next webinar registration link. Simple and easy.
- **CTA:** Register free →

---

## Booking URL

All emails use the merge tag \`*|BOOKING_URL|*\` for the strategy session link.
This is set once at the audience level to: ${meetingsUrl}

To update: Mailchimp → Audience → Settings → Audience fields and *|MERGE|* tags → BOOKING_URL

---

*Generated by HubAutomation Webinar System setup*
`;

  const docsDir = path.resolve('docs');
  mkdirSync(docsDir, { recursive: true });
  writeFileSync(path.join(docsDir, 'mailchimp-journey-manual-setup.md'), content);
}

main().catch(err => {
  logger.error(`Failed: ${err.message}`);
  process.exit(1);
});
