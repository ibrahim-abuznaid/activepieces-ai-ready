import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiDeleteBroadcast = createAction({
  auth: resendAuth,
  name: 'resend_delete_broadcast',
  displayName: 'Delete Broadcast',
  description: 'Permanently delete a broadcast.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Permanently deletes a broadcast from the Resend account, identified by broadcast ID. Only broadcasts that have not been sent can be deleted. Requires a paid Resend plan. Effectively idempotent — once deleted, repeating the call has no further effect (resolve the ID via List Broadcasts).',
    idempotent: true,
  },
  props: {
    broadcast_id: Property.ShortText({
      displayName: 'Broadcast ID',
      description: 'The broadcast to delete (resolve via List Broadcasts).',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest<{ object: string; id: string; deleted: boolean }>({
        method: HttpMethod.DELETE,
        url: `${BASE_URL}/broadcasts/${propsValue.broadcast_id}`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'broadcast');
    }
  },
});
