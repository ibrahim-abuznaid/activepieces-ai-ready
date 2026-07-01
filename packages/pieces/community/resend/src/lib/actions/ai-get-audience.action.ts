import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiGetAudience = createAction({
  auth: resendAuth,
  name: 'resend_get_audience',
  displayName: 'Get Audience',
  description: 'Retrieve a single audience by ID.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Retrieves the details of one contact audience by its ID. Pick this over List Audiences when you already have an audience ID and want just that audience. Requires a paid Resend plan. Read-only and idempotent (resolve the ID via List Audiences).',
    idempotent: true,
  },
  props: {
    audience_id: Property.ShortText({
      displayName: 'Audience ID',
      description: 'The audience to retrieve (resolve via List Audiences).',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.GET,
        url: `${BASE_URL}/audiences/${propsValue.audience_id}`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'audience');
    }
  },
});
