import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiUpdateTemplate = createAction({
  auth: resendAuth,
  name: 'resend_update_template',
  displayName: 'Update Template',
  description: 'Update an existing email template.',
  audience: 'ai',
  aiMetadata: {
    description:
      "Updates an email template's name, HTML/text body, or subject in place, identified by template ID. Leave a field blank to keep it unchanged. Requires a paid Resend plan. Idempotent — re-applying the same values leaves the template unchanged (resolve the ID via List Templates).",
    idempotent: true,
  },
  props: {
    template_id: Property.ShortText({
      displayName: 'Template ID',
      description: 'The template to update (resolve via List Templates).',
      required: true,
    }),
    name: Property.ShortText({
      displayName: 'Name',
      required: false,
    }),
    html: Property.LongText({
      displayName: 'HTML',
      description: 'New HTML body of the template.',
      required: false,
    }),
    text: Property.LongText({
      displayName: 'Text',
      description: 'New plain-text body of the template.',
      required: false,
    }),
    subject: Property.ShortText({
      displayName: 'Subject',
      description: 'New default subject line.',
      required: false,
    }),
  },
  async run({ auth, propsValue }) {
    const body: Record<string, unknown> = {};
    if (propsValue.name) body['name'] = propsValue.name;
    if (propsValue.html) body['html'] = propsValue.html;
    if (propsValue.text) body['text'] = propsValue.text;
    if (propsValue.subject) body['subject'] = propsValue.subject;

    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.PATCH,
        url: `${BASE_URL}/templates/${propsValue.template_id}`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
        body,
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'template');
    }
  },
});
