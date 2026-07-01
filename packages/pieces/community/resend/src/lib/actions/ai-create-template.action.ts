import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiCreateTemplate = createAction({
  auth: resendAuth,
  name: 'resend_create_template',
  displayName: 'Create Template',
  description: 'Create a reusable email template.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Creates a new reusable email template with a name and HTML body, returning its ID. Use this to define a template once and reuse it across sends/broadcasts. Requires a paid Resend plan. Not idempotent — each call creates a new template.',
    idempotent: false,
  },
  props: {
    name: Property.ShortText({
      displayName: 'Name',
      description: 'A label for the template, e.g. "Welcome Email".',
      required: true,
    }),
    html: Property.LongText({
      displayName: 'HTML',
      description: 'HTML body of the template.',
      required: true,
    }),
    text: Property.LongText({
      displayName: 'Text',
      description: 'Optional plain-text version of the template body.',
      required: false,
    }),
    subject: Property.ShortText({
      displayName: 'Subject',
      description: 'Optional default subject line for the template.',
      required: false,
    }),
  },
  async run({ auth, propsValue }) {
    const body: Record<string, unknown> = {
      name: propsValue.name,
      html: propsValue.html,
    };
    if (propsValue.text) body['text'] = propsValue.text;
    if (propsValue.subject) body['subject'] = propsValue.subject;

    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.POST,
        url: `${BASE_URL}/templates`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
        body,
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'template');
    }
  },
});
