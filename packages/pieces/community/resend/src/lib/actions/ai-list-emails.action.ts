import { createAction } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

interface EmailRecord {
  id: string;
  to: string[] | null;
  from: string;
  created_at: string;
  subject: string;
  bcc: string[] | null;
  cc: string[] | null;
  reply_to: string[] | null;
  last_event: string;
  scheduled_at: string | null;
}

export const aiListEmails = createAction({
  auth: resendAuth,
  name: 'resend_list_emails',
  displayName: 'List Sent Emails',
  description: 'Retrieve emails sent from the connected Resend account.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Retrieves emails sent from the connected Resend account, including IDs, recipients, subjects, and latest delivery event. Use this to discover email IDs to feed Get Email, Cancel Scheduled Email, or Reschedule Email, or to audit recent sends. Read-only and idempotent; Resend has no native search filter on this endpoint.',
    idempotent: true,
  },
  props: {},
  async run({ auth }) {
    try {
      const response = await httpClient.sendRequest<{ data: EmailRecord[] }>({
        method: HttpMethod.GET,
        url: `${BASE_URL}/emails`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body.data.map((email) => ({
        id: email.id,
        from: email.from,
        to: (email.to ?? []).join(', '),
        subject: email.subject,
        last_event: email.last_event,
        created_at: email.created_at,
        scheduled_at: email.scheduled_at ?? '',
        cc: (email.cc ?? []).join(', '),
        bcc: (email.bcc ?? []).join(', '),
        reply_to: (email.reply_to ?? []).join(', '),
      }));
    } catch (error) {
      throwResendError(error, 'email');
    }
  },
});
