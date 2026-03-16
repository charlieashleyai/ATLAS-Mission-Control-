#!/usr/bin/env node

/**
 * Phase 3: Create a new webinar — Google Calendar event + Meet link.
 *
 * Usage:
 *   node scripts/webinar/create-webinar.js \
 *     --topic "Why Mailchimp Is Costing You Deals" \
 *     --slug "mailchimp-costs-apr-8" \
 *     --date "2026-04-08" \
 *     --time "11:00" \
 *     --timezone "America/New_York" \
 *     --duration 60
 *
 *   node scripts/webinar/create-webinar.js --dry-run true [same options]
 */

import { loadEnv, getEnv } from '../utils/env.js';
import { createCalendarEvent } from '../utils/google.js';
import logger from '../utils/logger.js';
import { Command } from 'commander';
import { writeFileSync, mkdirSync } from 'fs';
import path from 'path';

loadEnv();

const program = new Command();
program
  .requiredOption('--topic <string>', 'Webinar topic title')
  .requiredOption('--slug <string>', 'URL slug for this webinar')
  .requiredOption('--date <string>', 'Date in YYYY-MM-DD format')
  .option('--time <string>', 'Start time in HH:MM format', '11:00')
  .option('--timezone <string>', 'IANA timezone', 'America/New_York')
  .option('--duration <number>', 'Duration in minutes', '60')
  .option('--dry-run <bool>', 'Preview without creating', 'false')
  .parse();

const opts = program.opts();
const dryRun = opts.dryRun === 'true';
const duration = parseInt(opts.duration, 10);

// Build date/time strings
const startDateTime = `${opts.date}T${opts.time}:00`;
const startDate = new Date(`${startDateTime}`);
const endDate = new Date(startDate.getTime() + duration * 60 * 1000);
const endDateTime = endDate.toISOString().replace('Z', '').split('.')[0];

// Format display date
const displayDate = new Date(`${opts.date}T${opts.time}:00`).toLocaleDateString('en-US', {
  year: 'numeric',
  month: 'long',
  day: 'numeric'
});
const displayTime = new Date(`${opts.date}T${opts.time}:00`).toLocaleTimeString('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true
});
const tzAbbr = opts.timezone === 'America/New_York' ? 'EST' : opts.timezone;
const dateDisplay = `${displayDate} at ${displayTime} ${tzAbbr}`;

async function main() {
  console.log('');
  console.log('Phase 3 — Create Webinar');
  console.log(dryRun ? '(DRY RUN — no changes will be made)' : '');
  console.log('═══════════════════════════════════════════');
  console.log('');
  console.log(`Topic:    ${opts.topic}`);
  console.log(`Slug:     ${opts.slug}`);
  console.log(`Date:     ${dateDisplay}`);
  console.log(`Duration: ${duration} minutes`);
  console.log(`Timezone: ${opts.timezone}`);
  console.log('');

  if (dryRun) {
    console.log('[DRY RUN] Would create Google Calendar event with Meet link');
    console.log(`[DRY RUN] Would write log to logs/webinars/${opts.slug}.json`);
    process.exit(0);
  }

  // Create Google Calendar event
  const summary = `[HubAutomation Webinar] ${opts.topic}`;
  const description = `HubAutomation Webinar\n\nTopic: ${opts.topic}\nWEBINAR_SLUG: ${opts.slug}\n\nThis is an automated webinar event.`;

  const result = await createCalendarEvent({
    summary,
    description,
    startDateTime,
    endDateTime,
    timeZone: opts.timezone
  });

  const meetLink = result.meetLink;

  // Build URL params for Figma Make
  const figmaMakeUrlParams = `?slug=${encodeURIComponent(opts.slug)}&topic=${encodeURIComponent(opts.topic)}&date=${encodeURIComponent(dateDisplay)}&meet=${encodeURIComponent(meetLink)}`;

  // Build webinar log entry
  const webinarLog = {
    slug: opts.slug,
    topic: opts.topic,
    dateDisplay,
    dateISO: new Date(`${opts.date}T${opts.time}:00`).toISOString(),
    meetLink,
    calendarEventId: result.eventId,
    registrationPageUrl: `https://hubautomation.io/webinar/${opts.slug}`,
    figmaMakeUrlParams,
    createdAt: new Date().toISOString()
  };

  // Write log file
  const logDir = path.resolve('logs/webinars');
  mkdirSync(logDir, { recursive: true });
  const logPath = path.join(logDir, `${opts.slug}.json`);
  writeFileSync(logPath, JSON.stringify(webinarLog, null, 2));

  // Print results
  console.log(`✓ Calendar event created (ID: ${result.eventId})`);
  console.log(`✓ Meet link generated: ${meetLink}`);
  console.log(`✓ Log written to: ${logPath}`);
  console.log('');
  console.log('NEXT STEPS — complete before T-21:');
  console.log('─────────────────────────────────────────────────────────────');
  console.log(`1. Figma Make landing page:`);
  console.log(`   URL: hubautomation.io/webinar/${opts.slug}`);
  console.log(`   Add these URL params to the page settings:`);
  console.log(`   ${figmaMakeUrlParams}`);
  console.log('');
  console.log(`2. Mailchimp cold email campaign:`);
  const sendDate = new Date(startDate.getTime() - 21 * 24 * 60 * 60 * 1000);
  console.log(`   Send date: ${sendDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })} (T-21)`);
  console.log('   Segment: your cold list');
  console.log(`   CTA link: hubautomation.io/webinar/${opts.slug}`);
  console.log('');
  console.log('3. LinkedIn Event:');
  console.log('   Create on Company Page');
  console.log(`   External link: hubautomation.io/webinar/${opts.slug}`);
  console.log('');
  console.log(`4. Day-of go-live email (manual send — cannot be automated):`);
  console.log(`   Date/time: ${dateDisplay}`);
  console.log(`   Mailchimp segment: tag = "Webinar Registrant" AND WEBINAR_SLUG = "${opts.slug}"`);
  console.log('   Subject: "We\'re LIVE right now — join us"');
  console.log('─────────────────────────────────────────────────────────────');

  process.exit(0);
}

main().catch(err => {
  logger.error(`Failed: ${err.message}`);
  process.exit(1);
});
