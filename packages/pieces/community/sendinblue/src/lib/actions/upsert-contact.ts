import { createAction, Property } from '@activepieces/pieces-framework';
import { sendinblueAuth } from '../..';
import { runUpsertContact } from '../common/upsert-contact';

export const upsertContact = createAction({
  auth: sendinblueAuth,
  name: 'upsert_contact',
  displayName: 'Create or Update Contact (Agent)',
  description: 'Create a Brevo contact or update it if it already exists',
  audience: 'ai',
  aiMetadata: {
    description:
      'Upserts a Brevo (formerly Sendinblue) contact keyed on its email address, setting attributes, list membership, and email/SMS blacklist flags. Use to add a new subscriber or sync changes to an existing one in a single call; to only read a contact use Get Contact, and to bulk-attach existing contacts to a list use Add Contacts To List. Idempotent: it is keyed on email with update enabled, so re-running with the same input converges without creating duplicates. Email is required; any attribute names referenced must already exist in the Brevo account, and list IDs come from List Contact Lists.',
    idempotent: true,
  },
  props: {
    email: Property.ShortText({
      displayName: 'Email',
      description:
        "Email address of the contact, e.g. 'jane@example.com'. This is the key the upsert is matched on.",
      required: true,
    }),
    ext_id: Property.ShortText({
      displayName: 'External ID',
      description: 'Your own external identifier to store on the contact.',
      required: false,
    }),
    attributes: Property.Json({
      displayName: 'Attributes',
      description:
        'Attribute name/value pairs as JSON. Attribute names are upper-case and must already exist in the Brevo account, e.g. {"FIRSTNAME":"Jane","LASTNAME":"Roe","SMS":"+14155550100"}.',
      required: false,
    }),
    email_blacklisted: Property.Checkbox({
      displayName: 'Email Blacklisted?',
      description: 'Blacklist the contact for emails (emailBlacklisted = true).',
      required: false,
      defaultValue: false,
    }),
    sms_blacklisted: Property.Checkbox({
      displayName: 'SMS Blacklisted?',
      description: 'Blacklist the contact for SMS (smsBlacklisted = true).',
      required: false,
      defaultValue: false,
    }),
    list_ids: Property.Array({
      displayName: 'List IDs',
      description:
        'Numeric IDs of the lists to add the contact to. Resolve IDs with List Contact Lists.',
      required: false,
      defaultValue: [],
    }),
    smtp_blacklist_sender: Property.Checkbox({
      displayName: 'SMTP Blacklist Sender',
      description:
        'Transactional-email forbidden senders for this contact (only applied when updating an existing contact).',
      required: false,
      defaultValue: false,
    }),
  },
  async run(context) {
    return await runUpsertContact(context.propsValue, context.auth.secret_text);
  },
});
