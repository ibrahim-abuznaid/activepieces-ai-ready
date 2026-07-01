import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiGetTemplate = createAction({
  auth: resendAuth,
  name: 'resend_get_template',
  displayName: 'Get Template',
  description: 'Retrieve a single email template by ID.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Retrieves one email template by its ID, including its name, body, and status. Pick this over List Templates when you already have a template ID. Requires a paid Resend plan. Read-only and idempotent (resolve the ID via List Templates).',
    idempotent: true,
  },
  props: {
    template_id: Property.ShortText({
      displayName: 'Template ID',
      description: 'The template to retrieve (resolve via List Templates).',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.GET,
        url: `${BASE_URL}/templates/${propsValue.template_id}`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'template');
    }
  },
});
