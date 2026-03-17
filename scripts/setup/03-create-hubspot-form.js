#!/usr/bin/env node

/**
 * Phase 1d: Create HubSpot registration form "Webinar Registration — Master Template"
 *
 * Usage:
 *   node scripts/setup/03-create-hubspot-form.js --dry-run true
 *   node scripts/setup/03-create-hubspot-form.js
 */

import { loadEnv, requireEnv, offlineSafe } from '../utils/env.js';
import { initHubspot } from '../utils/hubspot.js';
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

const FORM_NAME = 'Webinar Registration — Master Template';

const formDefinition = {
  name: FORM_NAME,
  formType: 'hubspot',
  configuration: {
    language: 'en',
    cloneable: true,
    editable: true,
    allowLinkToResetKnownValues: false,
    lifecycleStages: [
      {
        objectType: 'CONTACT',
        value: 'lead'
      }
    ]
  },
  displayOptions: {
    renderRawHtml: false,
    cssClass: 'hubautomation-webinar-form',
    submitButton: {
      type: 'DEFAULT',
      text: 'Reserve My Seat'
    },
    style: {
      fontFamily: 'arial, helvetica, sans-serif',
      labelTextColor: '#33475b',
      legalConsentTextColor: '#33475b'
    }
  },
  legalConsentOptions: {
    type: 'legitimate_interest',
    lawfulBasis: 'LEAD',
    privacyPolicyText: 'By submitting this form, you agree to receive webinar-related emails from HubAutomation. You can unsubscribe at any time.'
  },
  fieldGroups: [
    {
      groupType: 'default_group',
      richTextType: 'TEXT',
      fields: [
        {
          objectType: 'CONTACT',
          name: 'firstname',
          label: 'First name',
          required: true,
          fieldType: 'single_line_text',
          placeholder: 'First name'
        }
      ]
    },
    {
      groupType: 'default_group',
      richTextType: 'TEXT',
      fields: [
        {
          objectType: 'CONTACT',
          name: 'lastname',
          label: 'Last name',
          required: true,
          fieldType: 'single_line_text',
          placeholder: 'Last name'
        }
      ]
    },
    {
      groupType: 'default_group',
      richTextType: 'TEXT',
      fields: [
        {
          objectType: 'CONTACT',
          name: 'email',
          label: 'Work email',
          required: true,
          fieldType: 'single_line_text',
          placeholder: 'Work email'
        }
      ]
    },
    {
      groupType: 'default_group',
      richTextType: 'TEXT',
      fields: [
        {
          objectType: 'CONTACT',
          name: 'company',
          label: 'Company',
          required: true,
          fieldType: 'single_line_text',
          placeholder: 'Company name'
        }
      ]
    },
    {
      groupType: 'default_group',
      richTextType: 'TEXT',
      fields: [
        {
          objectType: 'CONTACT',
          name: 'jobtitle',
          label: 'Job title',
          required: false,
          fieldType: 'single_line_text',
          placeholder: 'Your role'
        }
      ]
    },
    {
      groupType: 'default_group',
      richTextType: 'TEXT',
      fields: [
        {
          objectType: 'CONTACT',
          name: 'numemployees',
          label: 'Team size',
          required: false,
          fieldType: 'dropdown',
          placeholder: 'How many people on your team?',
          options: [
            { label: '1–10', value: '1-10' },
            { label: '11–30', value: '11-30' },
            { label: '31–150', value: '31-150' },
            { label: '151–500', value: '151-500' },
            { label: '500+', value: '500+' }
          ]
        }
      ]
    },
    // Hidden fields
    {
      groupType: 'default_group',
      richTextType: 'TEXT',
      fields: [
        {
          objectType: 'CONTACT',
          name: 'webinar_topic',
          label: 'Webinar Topic',
          required: false,
          fieldType: 'single_line_text',
          hidden: true
        }
      ]
    },
    {
      groupType: 'default_group',
      richTextType: 'TEXT',
      fields: [
        {
          objectType: 'CONTACT',
          name: 'webinar_date',
          label: 'Webinar Date',
          required: false,
          fieldType: 'single_line_text',
          hidden: true
        }
      ]
    },
    {
      groupType: 'default_group',
      richTextType: 'TEXT',
      fields: [
        {
          objectType: 'CONTACT',
          name: 'webinar_slug',
          label: 'Webinar Slug',
          required: false,
          fieldType: 'single_line_text',
          hidden: true
        }
      ]
    },
    {
      groupType: 'default_group',
      richTextType: 'TEXT',
      fields: [
        {
          objectType: 'CONTACT',
          name: 'meet_link',
          label: 'Meet Join Link',
          required: false,
          fieldType: 'single_line_text',
          hidden: true
        }
      ]
    }
  ]
};

async function main() {
  console.log('');
  console.log('Phase 1d — Create HubSpot Registration Form');
  console.log(dryRun ? '(DRY RUN — no changes will be made)' : '');
  console.log('═══════════════════════════════════════════');
  console.log('');

  const client = initHubspot();
  const portalId = requireEnv('HUBSPOT_PORTAL_ID');

  // Check for existing form
  let existingForm = null;
  try {
    const forms = await offlineSafe(
      () => client.marketing.forms.formsApi.getPage(),
      { results: [] },
      dryRun
    );
    existingForm = forms.results?.find(f => f.name === FORM_NAME);
  } catch {
    // Forms API may have different structure — continue to create
  }

  if (existingForm) {
    console.log(`Form "${FORM_NAME}" already exists (ID: ${existingForm.id}) — skipping`);
    outputEmbedCode(portalId, existingForm.id);
    process.exit(0);
  }

  if (dryRun) {
    console.log(`[DRY RUN] Would create form: "${FORM_NAME}"`);
    console.log('Visible fields: firstname, lastname, email, company, jobtitle, numemployees');
    console.log('Hidden fields: webinar_topic, webinar_date, webinar_slug, meet_link');
    console.log('Submit button: "Reserve My Seat"');
    console.log('Redirect: hubautomation.io/webinar/thank-you');
    process.exit(0);
  }

  try {
    const result = await client.marketing.forms.formsApi.create(formDefinition);
    console.log(`✓ Created form: "${FORM_NAME}" (ID: ${result.id})`);
    outputEmbedCode(portalId, result.id);
    console.log('');
    console.log('Run next: node scripts/setup/04-create-hubspot-workflows.js --dry-run true');
  } catch (err) {
    console.log(`✗ Failed to create form: ${err.message}`);
    if (err.body) {
      console.log(`  Details: ${JSON.stringify(err.body)}`);
    }
    process.exit(1);
  }

  process.exit(0);
}

function outputEmbedCode(portalId, formId) {
  const embedCode = `<!--HubSpot Form Embed Code-->
<script charset="utf-8" type="text/javascript" src="//js.hsforms.net/forms/embed/v2.js"></script>
<script>
  hbspt.forms.create({
    region: "na1",
    portalId: "${portalId}",
    formId: "${formId}",
    onFormReady: function() {
      var params = new URLSearchParams(window.location.search);
      function setField(name, value) {
        if (!value) return;
        var field = document.querySelector('input[name="' + name + '"]');
        if (field) {
          field.value = value;
          field.dispatchEvent(new Event('input', { bubbles: true }));
          field.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
      setField('webinar_slug', params.get('slug'));
      setField('webinar_topic', params.get('topic'));
      setField('webinar_date', params.get('date'));
      setField('meet_link', params.get('meet'));
    }
  });
</script>`;

  const docsDir = path.resolve('docs');
  mkdirSync(docsDir, { recursive: true });
  writeFileSync(path.join(docsDir, 'hubspot-form-embed-code.txt'), embedCode);
  console.log('');
  console.log(`✓ Embed code written to docs/hubspot-form-embed-code.txt`);
}

main().catch(err => {
  logger.error(`Failed: ${err.message}`);
  process.exit(1);
});
