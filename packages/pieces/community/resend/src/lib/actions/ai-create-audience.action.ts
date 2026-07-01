import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiCreateAudience = createAction({
  auth: resendAuth,
  name: 'resend_create_audience',
  displayName: 'Create Audience',
  description: 'Create a new contact audience in Resend.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Creates a new contact audience (mailing list) in Resend with the given name and returns its ID. Use this before adding contacts or sending broadcasts when no suitable audience exists yet. Requires a paid Resend plan. Not idempotent — each call creates a new audience even if the name matches an existing one.',
    idempotent: false,
  },
  props: {
    name: Property.ShortText({
      displayName: 'Audience Name',
      description: 'A label for this audience, e.g. "Newsletter Subscribers".',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest<{
        object: string;
        id: string;
        name: string;
        created_at: string;
      }>({
        method: HttpMethod.POST,
        url: `${BASE_URL}/audiences`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
        body: { name: propsValue.name },
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'audience');
    }
  },
});
