import mailchimp from '@mailchimp/mailchimp_marketing';
import { requireEnv } from './env.js';
import logger from './logger.js';

let initialized = false;
const RATE_LIMIT_MS = 100;
let lastCallTime = 0;

export function initMailchimp() {
  if (initialized) return;
  const apiKey = requireEnv('MAILCHIMP_API_KEY');
  const server = requireEnv('MAILCHIMP_SERVER_PREFIX');
  mailchimp.setConfig({ apiKey, server });
  initialized = true;
  logger.info(`Mailchimp client initialized (server: ${server})`);
}

async function rateLimit() {
  const now = Date.now();
  const elapsed = now - lastCallTime;
  if (elapsed < RATE_LIMIT_MS) {
    await new Promise(resolve => setTimeout(resolve, RATE_LIMIT_MS - elapsed));
  }
  lastCallTime = Date.now();
}

export async function ping() {
  initMailchimp();
  await rateLimit();
  return mailchimp.ping.get();
}

export async function getAudience(audienceId) {
  initMailchimp();
  await rateLimit();
  return mailchimp.lists.getList(audienceId);
}

export async function getMergeFields(audienceId) {
  initMailchimp();
  await rateLimit();
  return mailchimp.lists.getListMergeFields(audienceId, { count: 100 });
}

export async function createMergeField(audienceId, field) {
  initMailchimp();
  await rateLimit();
  logger.info(`Creating merge field: ${field.tag}`);
  return mailchimp.lists.addListMergeField(audienceId, field);
}

export async function updateMergeFieldDefault(audienceId, mergeId, defaultValue) {
  initMailchimp();
  await rateLimit();
  return mailchimp.lists.updateListMergeField(audienceId, mergeId, {
    default_value: defaultValue
  });
}

export async function getTagsList(audienceId) {
  initMailchimp();
  await rateLimit();
  return mailchimp.lists.listSegments(audienceId, { count: 100, type: 'static' });
}

export async function createTag(audienceId, tagName) {
  initMailchimp();
  await rateLimit();
  logger.info(`Creating tag: ${tagName}`);
  return mailchimp.lists.createSegment(audienceId, {
    name: tagName,
    static_segment: []
  });
}

export async function addTagToContact(audienceId, tagName, email) {
  initMailchimp();
  await rateLimit();
  const subscriberHash = (await import('crypto')).createHash('md5')
    .update(email.toLowerCase()).digest('hex');
  return mailchimp.lists.updateListMemberTags(audienceId, subscriberHash, {
    tags: [{ name: tagName, status: 'active' }]
  });
}

export async function removeTagFromContact(audienceId, tagName, email) {
  initMailchimp();
  await rateLimit();
  const subscriberHash = (await import('crypto')).createHash('md5')
    .update(email.toLowerCase()).digest('hex');
  return mailchimp.lists.updateListMemberTags(audienceId, subscriberHash, {
    tags: [{ name: tagName, status: 'inactive' }]
  });
}

export async function upsertContact(audienceId, email, mergeFields, status = 'subscribed') {
  initMailchimp();
  await rateLimit();
  const subscriberHash = (await import('crypto')).createHash('md5')
    .update(email.toLowerCase()).digest('hex');
  return mailchimp.lists.setListMember(audienceId, subscriberHash, {
    email_address: email.toLowerCase(),
    status_if_new: status,
    merge_fields: mergeFields
  });
}

export async function getContact(audienceId, email) {
  initMailchimp();
  await rateLimit();
  const subscriberHash = (await import('crypto')).createHash('md5')
    .update(email.toLowerCase()).digest('hex');
  return mailchimp.lists.getListMember(audienceId, subscriberHash);
}

export async function getContactTags(audienceId, email) {
  initMailchimp();
  await rateLimit();
  const subscriberHash = (await import('crypto')).createHash('md5')
    .update(email.toLowerCase()).digest('hex');
  return mailchimp.lists.getListMemberTags(audienceId, subscriberHash);
}

export async function deleteContact(audienceId, email) {
  initMailchimp();
  await rateLimit();
  const subscriberHash = (await import('crypto')).createHash('md5')
    .update(email.toLowerCase()).digest('hex');
  return mailchimp.lists.deleteListMemberPermanent(audienceId, subscriberHash);
}

export async function searchMembers(audienceId, query) {
  initMailchimp();
  await rateLimit();
  return mailchimp.searchMembers.search(query, { list_id: audienceId });
}

export async function batchUpdateMembers(audienceId, members) {
  initMailchimp();
  await rateLimit();
  return mailchimp.lists.batchListMembers(audienceId, {
    members,
    update_existing: true
  });
}

export { mailchimp };
