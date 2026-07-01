import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiGetSegment = createAction({
  auth: resendAuth,
  name: 'resend_get_segment',
  displayName: 'Get Segment',
  description: 'Retrieve a single audience segment by ID.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Retrieves one audience segment by its ID, including its name and definition. Pick this over List Segments when you already have a segment ID. Requires a paid Resend plan. Read-only and idempotent (resolve the ID via List Segments).',
    idempotent: true,
  },
  props: {
    segment_id: Property.ShortText({
      displayName: 'Segment ID',
      description: 'The segment to retrieve (resolve via List Segments).',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.GET,
        url: `${BASE_URL}/segments/${propsValue.segment_id}`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'segment');
    }
  },
});
