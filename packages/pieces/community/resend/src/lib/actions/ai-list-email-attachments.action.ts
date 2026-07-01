import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiListEmailAttachments = createAction({
  auth: resendAuth,
  name: 'resend_list_email_attachments',
  displayName: 'List Email Attachments',
  description: 'List the attachments on a specific email.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Lists the attachments belonging to a single email, identified by its Resend email ID. Use this to discover attachment IDs before fetching one with Get Email Attachment. Read-only and idempotent; resolve the email ID via List Sent Emails or List Received Emails.',
    idempotent: true,
  },
  props: {
    email_id: Property.ShortText({
      displayName: 'Email ID',
      description:
        'The Resend email ID whose attachments to list (resolve via List Sent Emails or List Received Emails).',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest<{ data: unknown[] }>({
        method: HttpMethod.GET,
        url: `${BASE_URL}/emails/${propsValue.email_id}/attachments`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body.data ?? response.body;
    } catch (error) {
      throwResendError(error, 'email attachment');
    }
  },
});
