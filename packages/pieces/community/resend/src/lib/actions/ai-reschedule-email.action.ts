import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiRescheduleEmail = createAction({
  auth: resendAuth,
  name: 'resend_reschedule_email',
  displayName: 'Reschedule Email',
  description: 'Change the future send time of a scheduled email.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Moves an already scheduled email to a new send time, identified by its Resend email ID, without cancelling and recreating it. Idempotent when called with the same target time; requires an ISO 8601 date-time and only works while the email is still scheduled (resolve the ID via List Sent Emails).',
    idempotent: true,
  },
  props: {
    email_id: Property.ShortText({
      displayName: 'Email ID',
      description:
        'The ID of the scheduled email to reschedule (resolve via List Sent Emails), e.g. "4ef9a417-02e9-4d39-ad75-9611e0fcc33c".',
      required: true,
    }),
    scheduled_at: Property.ShortText({
      displayName: 'New Send Time',
      description: 'ISO 8601 date-time for when to send the email, e.g. "2026-12-01T10:00:00Z".',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest<{ object: string; id: string }>({
        method: HttpMethod.PATCH,
        url: `${BASE_URL}/emails/${propsValue.email_id}`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
        body: { scheduled_at: propsValue.scheduled_at },
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'email');
    }
  },
});
