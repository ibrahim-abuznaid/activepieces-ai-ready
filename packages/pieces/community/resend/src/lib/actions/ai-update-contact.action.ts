import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiUpdateContact = createAction({
  auth: resendAuth,
  name: 'resend_update_contact',
  displayName: 'Update Contact',
  description: 'Update a contact in an audience.',
  audience: 'ai',
  aiMetadata: {
    description:
      "Updates an existing contact's first name, last name, or subscription status within an audience, identified by audience ID and contact ID. Uses the audience-scoped endpoint — both ids are required (resolve via List Audiences then List Contacts). Idempotent: repeating with the same values leaves the contact in the same state.",
    idempotent: true,
  },
  props: {
    audience_id: Property.ShortText({
      displayName: 'Audience ID',
      description: 'The audience the contact belongs to (resolve via List Audiences).',
      required: true,
    }),
    contact_id: Property.ShortText({
      displayName: 'Contact ID',
      description: 'The contact UUID within the audience (resolve via List Contacts).',
      required: true,
    }),
    first_name: Property.ShortText({ displayName: 'First Name', required: false }),
    last_name: Property.ShortText({ displayName: 'Last Name', required: false }),
    unsubscribed: Property.StaticDropdown<boolean>({
      displayName: 'Subscription Status',
      description: "Leave blank to keep unchanged. One of: subscribed (false), unsubscribed (true).",
      required: false,
      options: {
        options: [
          { label: 'Subscribed', value: false },
          { label: 'Unsubscribed', value: true },
        ],
      },
    }),
  },
  async run({ auth, propsValue }) {
    const body: Record<string, unknown> = {};
    if (propsValue.first_name !== undefined && propsValue.first_name !== '') {
      body['first_name'] = propsValue.first_name;
    }
    if (propsValue.last_name !== undefined && propsValue.last_name !== '') {
      body['last_name'] = propsValue.last_name;
    }
    if (propsValue.unsubscribed !== undefined && propsValue.unsubscribed !== null) {
      body['unsubscribed'] = propsValue.unsubscribed;
    }

    try {
      const response = await httpClient.sendRequest<{ object: string; id: string }>({
        method: HttpMethod.PATCH,
        url: `${BASE_URL}/audiences/${propsValue.audience_id}/contacts/${propsValue.contact_id}`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
        body,
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'contact');
    }
  },
});
