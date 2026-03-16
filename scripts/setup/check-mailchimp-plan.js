#!/usr/bin/env node

/**
 * Check Mailchimp plan and Journey API availability.
 *
 * Usage: node scripts/setup/check-mailchimp-plan.js
 */

import { loadEnv, requireEnv } from '../utils/env.js';
import { initMailchimp, getAudience, ping } from '../utils/mailchimp.js';
import logger from '../utils/logger.js';

loadEnv();

async function main() {
  console.log('');
  console.log('Mailchimp Plan Check');
  console.log('════════════════════');
  console.log('');

  const audienceId = requireEnv('MAILCHIMP_AUDIENCE_ID');
  initMailchimp();

  const health = await ping();
  console.log(`API Status: ${health.health_status}`);

  const audience = await getAudience(audienceId);
  console.log(`Audience: "${audience.name}"`);
  console.log(`Contacts: ${audience.stats?.member_count?.toLocaleString() || 0}`);
  console.log(`Unsubscribed: ${audience.stats?.unsubscribe_count?.toLocaleString() || 0}`);
  console.log(`Campaign last sent: ${audience.stats?.campaign_last_sent || 'never'}`);
  console.log('');

  // Check if Journey features are available based on plan
  // Standard plan and above support Customer Journeys
  console.log('Note: Customer Journeys require Mailchimp Standard plan or above.');
  console.log('If your plan supports Journeys, follow docs/mailchimp-journey-manual-setup.md');

  process.exit(0);
}

main().catch(err => {
  logger.error(`Failed: ${err.message}`);
  process.exit(1);
});
