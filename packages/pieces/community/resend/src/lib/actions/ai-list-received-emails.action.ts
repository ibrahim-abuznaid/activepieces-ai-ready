import { createAction } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiListReceivedEmails = createAction({
  auth: resendAuth,
  name: 'resend_list_received_emails',
  displayName: 'List Received Emails',
  description: 'Retrieve inbound emails received by the connected Resend account.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Retrieves inbound (received) emails for the connected Resend account. Pick this over List Sent Emails when you need messages the account received rather than ones it sent. Read-only and idempotent; requires inbound email to be enabled on the account, otherwise the list is empty or feature-gated.',
    idempotent: true,
  },
  props: {},
  async run({ auth }) {
    try {
      const response = await httpClient.sendRequest<{ data: unknown[] }>({
        method: HttpMethod.GET,
        url: `${BASE_URL}/emails/received`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body.data ?? response.body;
    } catch (error) {
      throwResendError(error, 'received email');
    }
  },
});
