import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiListContacts = createAction({
  auth: resendAuth,
  name: 'resend_list_contacts',
  displayName: 'List Contacts',
  description: 'Retrieve all contacts in an audience.',
  audience: 'ai',
  aiMetadata: {
    description:
      "Retrieves all contacts in a specific Resend audience, including each contact's ID, email, name, and subscription status. Use this to discover contact IDs (to feed Update Contact or Delete Contact) or to inspect a mailing list; requires the audience ID (resolve via List Audiences). Read-only and idempotent.",
    idempotent: true,
  },
  props: {
    audience_id: Property.ShortText({
      displayName: 'Audience ID',
      description: 'The audience whose contacts to list (resolve via List Audiences).',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest<{
        data: {
          id: string;
          email: string;
          first_name: string;
          last_name: string;
          created_at: string;
          unsubscribed: boolean;
        }[];
      }>({
        method: HttpMethod.GET,
        url: `${BASE_URL}/audiences/${propsValue.audience_id}/contacts`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body.data;
    } catch (error) {
      throwResendError(error, 'contact');
    }
  },
});
