import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiPublishTemplate = createAction({
  auth: resendAuth,
  name: 'resend_publish_template',
  displayName: 'Publish Template',
  description: 'Publish a draft email template.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Publishes a draft email template so it becomes available for sending, identified by template ID. Run this after Create Template / Update Template to move the template from draft to published. Requires a paid Resend plan. Not idempotent — it performs a draft->published state transition (resolve the ID via List Templates).',
    idempotent: false,
  },
  props: {
    template_id: Property.ShortText({
      displayName: 'Template ID',
      description: 'The template to publish (resolve via List Templates).',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.POST,
        url: `${BASE_URL}/templates/${propsValue.template_id}/publish`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'template');
    }
  },
});
