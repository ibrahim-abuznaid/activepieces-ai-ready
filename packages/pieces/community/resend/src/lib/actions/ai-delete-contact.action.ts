import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiDeleteContact = createAction({
  auth: resendAuth,
  name: 'resend_delete_contact',
  displayName: 'Delete Contact',
  description: 'Remove a contact from an audience.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Removes a contact from a Resend audience using the audience-scoped endpoint, identified by audience ID and contact ID (resolve via List Audiences then List Contacts). Effectively idempotent — once removed, repeating the call has no further effect.',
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
      description: 'The contact ID (UUID) within the audience (resolve via List Contacts).',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest<{
        object: string;
        contact: string;
        deleted: boolean;
      }>({
        method: HttpMethod.DELETE,
        url: `${BASE_URL}/audiences/${propsValue.audience_id}/contacts/${propsValue.contact_id}`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'contact');
    }
  },
});
