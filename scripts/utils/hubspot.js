import { Client } from '@hubspot/api-client';
import { requireEnv } from './env.js';
import logger from './logger.js';

let client = null;

export function initHubspot() {
  if (client) return client;
  const accessToken = requireEnv('HUBSPOT_ACCESS_TOKEN');
  client = new Client({ accessToken });
  logger.info('HubSpot client initialized');
  return client;
}

async function withRetry(fn, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (err.code === 429 && attempt < maxRetries) {
        const delay = Math.pow(2, attempt) * 1000;
        logger.warn(`HubSpot rate limited. Retrying in ${delay}ms (attempt ${attempt}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        throw err;
      }
    }
  }
}

// Property Groups
export async function getPropertyGroups() {
  initHubspot();
  return withRetry(() => client.crm.properties.groupsApi.getAll('contacts'));
}

export async function createPropertyGroup(name, label) {
  initHubspot();
  logger.info(`Creating property group: ${label}`);
  return withRetry(() =>
    client.crm.properties.groupsApi.create('contacts', { name, label })
  );
}

// Properties
export async function getProperties() {
  initHubspot();
  return withRetry(() => client.crm.properties.coreApi.getAll('contacts'));
}

export async function createProperty(property) {
  initHubspot();
  logger.info(`Creating contact property: ${property.name}`);
  return withRetry(() =>
    client.crm.properties.coreApi.create('contacts', property)
  );
}

// Contacts
export async function createContact(properties) {
  initHubspot();
  logger.info(`Creating contact: ${properties.email}`);
  return withRetry(() =>
    client.crm.contacts.basicApi.create({ properties })
  );
}

export async function updateContact(contactId, properties) {
  initHubspot();
  logger.info(`Updating contact: ${contactId}`);
  return withRetry(() =>
    client.crm.contacts.basicApi.update(contactId, { properties })
  );
}

export async function getContactByEmail(email) {
  initHubspot();
  return withRetry(async () => {
    const res = await client.crm.contacts.searchApi.doSearch({
      filterGroups: [{
        filters: [{ propertyName: 'email', operator: 'EQ', value: email }]
      }],
      properties: [
        'email', 'firstname', 'lastname', 'company', 'jobtitle',
        'numemployees', 'webinar_topic', 'webinar_date', 'webinar_slug',
        'meet_link', 'replay_url', 'webinar_attend_minutes',
        'webinar_status', 'strategy_session_booked'
      ]
    });
    return res.results?.[0] || null;
  });
}

export async function deleteContact(contactId) {
  initHubspot();
  logger.info(`Deleting contact: ${contactId}`);
  return withRetry(() =>
    client.crm.contacts.basicApi.archive(contactId)
  );
}

export async function listContacts(limit = 1) {
  initHubspot();
  return withRetry(() =>
    client.crm.contacts.basicApi.getPage(limit)
  );
}

// Pipelines
export async function getPipelines() {
  initHubspot();
  return withRetry(() =>
    client.crm.pipelines.pipelinesApi.getAll('deals')
  );
}

export async function createPipeline(pipeline) {
  initHubspot();
  logger.info(`Creating pipeline: ${pipeline.label}`);
  return withRetry(() =>
    client.crm.pipelines.pipelinesApi.create('deals', pipeline)
  );
}

// Deals
export async function createDeal(properties) {
  initHubspot();
  logger.info(`Creating deal: ${properties.dealname}`);
  return withRetry(() =>
    client.crm.deals.basicApi.create({ properties })
  );
}

// Forms
export async function getForms() {
  initHubspot();
  return withRetry(() => client.marketing.forms.formsApi.getPage());
}

export async function createForm(formDefinition) {
  initHubspot();
  logger.info(`Creating form: ${formDefinition.name}`);
  return withRetry(() =>
    client.marketing.forms.formsApi.create(formDefinition)
  );
}

export { client };
