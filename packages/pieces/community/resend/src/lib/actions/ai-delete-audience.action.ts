import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiDeleteAudience = createAction({
  auth: resendAuth,
  name: 'resend_delete_audience',
  displayName: 'Delete Audience',
  description: 'Permanently delete an audience and all its contacts.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Permanently deletes an entire audience and all of its contacts, identified by audience ID. This is destructive and cannot be undone — prefer Delete Contact to remove a single subscriber. Requires a paid Resend plan. Effectively idempotent — once deleted, repeating the call has no further effect (resolve the ID via List Audiences).',
    idempotent: true,
  },
  props: {
    audience_id: Property.ShortText({
      displayName: 'Audience ID',
      description: 'The audience to delete (resolve via List Audiences).',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest<{ object: string; id: string; deleted: boolean }>({
        method: HttpMethod.DELETE,
        url: `${BASE_URL}/audiences/${propsValue.audience_id}`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'audience');
    }
  },
});
