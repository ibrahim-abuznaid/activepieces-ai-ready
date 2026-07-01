import { createAction } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiListAudiences = createAction({
  auth: resendAuth,
  name: 'resend_list_audiences',
  displayName: 'List Audiences',
  description: 'Retrieve all contact audiences in the connected Resend account.',
  audience: 'ai',
  aiMetadata: {
    description:
      "Retrieves all contact audiences (mailing lists) in the connected Resend account, including each audience's ID and name. This is the audience-ID resolver that contact and broadcast actions depend on (e.g. Create Contact, List Contacts, Update Broadcast). Requires a paid Resend plan. Read-only and idempotent.",
    idempotent: true,
  },
  props: {},
  async run({ auth }) {
    try {
      const response = await httpClient.sendRequest<{
        data: { id: string; name: string; created_at: string }[];
      }>({
        method: HttpMethod.GET,
        url: `${BASE_URL}/audiences`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body.data;
    } catch (error) {
      throwResendError(error, 'audience');
    }
  },
});
