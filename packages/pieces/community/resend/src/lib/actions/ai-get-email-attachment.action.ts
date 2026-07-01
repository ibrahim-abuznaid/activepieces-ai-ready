import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiGetEmailAttachment = createAction({
  auth: resendAuth,
  name: 'resend_get_email_attachment',
  displayName: 'Get Email Attachment',
  description: 'Retrieve a single attachment on an email.',
  audience: 'ai',
  aiMetadata: {
    description:
      "Retrieves one attachment's metadata/content from an email, identified by the email ID and the attachment ID. Pick this after List Email Attachments has given you the attachment ID. Read-only and idempotent.",
    idempotent: true,
  },
  props: {
    email_id: Property.ShortText({
      displayName: 'Email ID',
      description:
        'The Resend email ID the attachment belongs to (resolve via List Sent Emails or List Received Emails).',
      required: true,
    }),
    attachment_id: Property.ShortText({
      displayName: 'Attachment ID',
      description: 'The attachment ID (resolve via List Email Attachments).',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.GET,
        url: `${BASE_URL}/emails/${propsValue.email_id}/attachments/${propsValue.attachment_id}`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'email attachment');
    }
  },
});
