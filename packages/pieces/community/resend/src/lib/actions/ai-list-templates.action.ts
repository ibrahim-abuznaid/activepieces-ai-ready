import { createAction } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiListTemplates = createAction({
  auth: resendAuth,
  name: 'resend_list_templates',
  displayName: 'List Templates',
  description: 'Retrieve all email templates in the Resend account.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Retrieves all email templates in the connected Resend account, including each template\'s ID and name. This is the template-ID resolver for Get/Update/Delete/Publish Template. Requires a paid Resend plan. Read-only and idempotent.',
    idempotent: true,
  },
  props: {},
  async run({ auth }) {
    try {
      const response = await httpClient.sendRequest<{ data: unknown[] }>({
        method: HttpMethod.GET,
        url: `${BASE_URL}/templates`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body.data ?? response.body;
    } catch (error) {
      throwResendError(error, 'template');
    }
  },
});
