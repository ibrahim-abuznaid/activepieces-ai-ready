import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiCancelScheduledEmail = createAction({
  auth: resendAuth,
  name: 'resend_cancel_scheduled_email',
  displayName: 'Cancel Scheduled Email',
  description: 'Cancel a scheduled email before it is sent.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Cancels a previously scheduled email so it will not be delivered, identified by its Resend email ID. Use this to stop a future send before its scheduled time; only works while the email is still pending. Effectively idempotent — re-cancelling has no further effect (resolve the ID via List Sent Emails).',
    idempotent: true,
  },
  props: {
    email_id: Property.ShortText({
      displayName: 'Email ID',
      description:
        'The ID of the scheduled email to cancel (resolve via List Sent Emails), e.g. "4ef9a417-02e9-4d39-ad75-9611e0fcc33c".',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest<{ object: string; id: string }>({
        method: HttpMethod.POST,
        url: `${BASE_URL}/emails/${propsValue.email_id}/cancel`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'email');
    }
  },
});
