import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiCreateContact = createAction({
  auth: resendAuth,
  name: 'resend_create_contact',
  displayName: 'Create Contact',
  description: 'Add a contact to a Resend audience.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Adds a new contact (email plus optional name and subscription status) to a specific Resend audience. Uses the audience-scoped contacts endpoint — requires the target audience ID (resolve via List Audiences). Not idempotent: each call creates a new contact, so guard against re-adding the same email.',
    idempotent: false,
  },
  props: {
    audience_id: Property.ShortText({
      displayName: 'Audience ID',
      description: 'The audience to add the contact to (resolve via List Audiences).',
      required: true,
    }),
    email: Property.ShortText({
      displayName: 'Email',
      description: 'Email address of the contact, e.g. "jane@example.com".',
      required: true,
    }),
    first_name: Property.ShortText({ displayName: 'First Name', required: false }),
    last_name: Property.ShortText({ displayName: 'Last Name', required: false }),
    unsubscribed: Property.Checkbox({
      displayName: 'Unsubscribed',
      description: 'If true, the contact starts unsubscribed from all broadcasts.',
      required: false,
      defaultValue: false,
    }),
  },
  async run({ auth, propsValue }) {
    const body: Record<string, unknown> = { email: propsValue.email };
    if (propsValue.first_name) body['first_name'] = propsValue.first_name;
    if (propsValue.last_name) body['last_name'] = propsValue.last_name;
    if (propsValue.unsubscribed !== undefined) body['unsubscribed'] = propsValue.unsubscribed;

    try {
      const response = await httpClient.sendRequest<{ object: string; id: string }>({
        method: HttpMethod.POST,
        url: `${BASE_URL}/audiences/${propsValue.audience_id}/contacts`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
        body,
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'contact');
    }
  },
});
