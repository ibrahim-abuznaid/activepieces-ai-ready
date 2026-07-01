import { createAction, Property } from '@activepieces/pieces-framework';
import {
  AuthenticationType,
  HttpError,
  HttpMethod,
  httpClient,
} from '@activepieces/pieces-common';
import { resendAuth } from '../..';

const BASE_URL = 'https://api.resend.com';

export const aiSendEmail = createAction({
  auth: resendAuth,
  name: 'resend_send_email',
  displayName: 'Send Email',
  description: 'Send a single text or HTML email via Resend.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Sends one transactional email (plain text or HTML) to one or more recipients via Resend. Pick this for a single one-off message; use Send Batch Emails to send many independent emails in one call. The sender address must be on a domain you have verified in Resend (see List Domains) — each call sends a new email.',
    idempotent: false,
  },
  props: {
    to: Property.Array({
      displayName: 'To',
      description: 'Recipient email addresses, e.g. "jane@example.com".',
      required: true,
    }),
    from_name: Property.ShortText({
      displayName: 'Sender Name',
      description: 'Display name shown to the recipient, e.g. "Acme Support".',
      required: true,
    }),
    from: Property.ShortText({
      displayName: 'Sender Email (From)',
      description:
        'Sender email address. Must be on a domain you have verified in Resend (see List Domains), e.g. "support@mail.acme.com".',
      required: true,
    }),
    bcc: Property.Array({
      displayName: 'BCC',
      description: 'Email addresses to blind-copy.',
      required: false,
    }),
    cc: Property.Array({
      displayName: 'CC',
      description: 'Email addresses to copy.',
      required: false,
    }),
    reply_to: Property.ShortText({
      displayName: 'Reply To',
      description: 'Address that replies should go to. Defaults to the sender.',
      required: false,
    }),
    subject: Property.ShortText({
      displayName: 'Subject',
      description: 'Email subject line.',
      required: true,
    }),
    content_type: Property.StaticDropdown<'text' | 'html'>({
      displayName: 'Content Type',
      description: "Whether Content is plain text or HTML. One of: 'text', 'html'.",
      required: true,
      defaultValue: 'html',
      options: {
        options: [
          { label: 'Plain Text', value: 'text' },
          { label: 'HTML', value: 'html' },
        ],
      },
    }),
    content: Property.LongText({
      displayName: 'Content',
      description: 'Email body. Use HTML markup only if Content Type is HTML.',
      required: true,
    }),
  },
  async run(context) {
    const {
      to,
      from,
      from_name,
      reply_to,
      subject,
      content_type,
      content,
      cc,
      bcc,
    } = context.propsValue;
    const requestBody: Record<string, unknown> = {
      to,
      from: from_name ? `${from_name} <${from}>` : from,
      reply_to: reply_to ?? from,
      cc,
      bcc,
      subject,
    };
    if (content_type === 'text') {
      requestBody['text'] = content;
    } else {
      requestBody['html'] = content;
    }
    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.POST,
        url: `${BASE_URL}/emails`,
        body: requestBody,
        authentication: {
          type: AuthenticationType.BEARER_TOKEN,
          token: context.auth.secret_text,
        },
      });
      return response.body;
    } catch (error) {
      if (error instanceof HttpError) {
        const status = error.response.status;
        if (status === 403)
          throw new Error(
            'Permission denied (403). The API key may be restricted or the sending domain is not authorized.'
          );
        if (status === 422)
          throw new Error(
            'Invalid email (422). Check the sender is on a verified domain (see List Domains) and all addresses are valid.'
          );
        if (status === 429)
          throw new Error('Rate limit exceeded (429). Retry after a short delay.');
      }
      throw error;
    }
  },
});
