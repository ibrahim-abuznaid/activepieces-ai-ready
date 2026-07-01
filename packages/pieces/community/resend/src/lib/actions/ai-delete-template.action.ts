import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiDeleteTemplate = createAction({
  auth: resendAuth,
  name: 'resend_delete_template',
  displayName: 'Delete Template',
  description: 'Permanently delete an email template.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Permanently deletes an email template from the Resend account, identified by template ID. Requires a paid Resend plan. Effectively idempotent — once deleted, repeating the call has no further effect (resolve the ID via List Templates).',
    idempotent: true,
  },
  props: {
    template_id: Property.ShortText({
      displayName: 'Template ID',
      description: 'The template to delete (resolve via List Templates).',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.DELETE,
        url: `${BASE_URL}/templates/${propsValue.template_id}`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'template');
    }
  },
});
