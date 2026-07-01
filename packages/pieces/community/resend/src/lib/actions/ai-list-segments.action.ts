import { createAction } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiListSegments = createAction({
  auth: resendAuth,
  name: 'resend_list_segments',
  displayName: 'List Segments',
  description: 'Retrieve all audience segments in the Resend account.',
  audience: 'ai',
  aiMetadata: {
    description:
      "Retrieves all audience segments in the connected Resend account, including each segment's ID and name. This is the segment-ID resolver for Get/Delete Segment and for targeting a broadcast (Update Broadcast). Requires a paid Resend plan with the audience/segments feature. Read-only and idempotent.",
    idempotent: true,
  },
  props: {},
  async run({ auth }) {
    try {
      const response = await httpClient.sendRequest<{ data: unknown[] }>({
        method: HttpMethod.GET,
        url: `${BASE_URL}/segments`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body.data ?? response.body;
    } catch (error) {
      throwResendError(error, 'segment');
    }
  },
});
