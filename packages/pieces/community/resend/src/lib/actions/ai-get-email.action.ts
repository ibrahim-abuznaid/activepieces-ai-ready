import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiGetEmail = createAction({
  auth: resendAuth,
  name: 'resend_get_email',
  displayName: 'Get Email',
  description: 'Retrieve a single sent email and its delivery status by ID.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Looks up one previously sent email by its Resend email ID, returning its current delivery status and details (delivered, bounced, scheduled). Pick this to check a specific email; use List Sent Emails to discover the email ID first. Read-only and idempotent.',
    idempotent: true,
  },
  props: {
    email_id: Property.ShortText({
      displayName: 'Email ID',
      description:
        'The Resend email ID returned when the email was sent (resolve via List Sent Emails), e.g. "4ef9a417-02e9-4d39-ad75-9611e0fcc33c".',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.GET,
        url: `${BASE_URL}/emails/${propsValue.email_id}`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'email');
    }
  },
});
