import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiDeleteSegment = createAction({
  auth: resendAuth,
  name: 'resend_delete_segment',
  displayName: 'Delete Segment',
  description: 'Permanently delete an audience segment.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Permanently deletes an audience segment from the Resend account, identified by segment ID. Requires a paid Resend plan. Effectively idempotent — once deleted, repeating the call has no further effect (resolve the ID via List Segments).',
    idempotent: true,
  },
  props: {
    segment_id: Property.ShortText({
      displayName: 'Segment ID',
      description: 'The segment to delete (resolve via List Segments).',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.DELETE,
        url: `${BASE_URL}/segments/${propsValue.segment_id}`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'segment');
    }
  },
});
