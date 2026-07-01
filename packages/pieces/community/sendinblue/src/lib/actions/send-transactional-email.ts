import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { sendinblueAuth } from '../..';

interface EmailContact {
  email?: string;
  name?: string;
}

export const sendTransactionalEmail = createAction({
  auth: sendinblueAuth,
  name: 'send_transactional_email',
  displayName: 'Send Transactional Email',
  description: 'Send a transactional email through Brevo',
  audience: 'ai',
  aiMetadata: {
    description:
      'Sends a single transactional email through Brevo (Sendinblue) to one or more recipients, returning the message ID. Provide content either inline (subject plus HTML and/or text content) or by referencing an existing template ID (resolve via List Email Templates) with template params; at least one content path is required or Brevo rejects the request. The sender must be a verified sender (resolve via List Senders). Not idempotent: each call sends a new email, so retries re-send.',
    idempotent: false,
  },
  props: {
    to: Property.Array({
      displayName: 'To',
      description:
        "Recipients as objects with email (required) and optional name. Add one item per recipient.",
      required: true,
      properties: {
        email: Property.ShortText({
          displayName: 'Email',
          description: "Recipient email, e.g. 'jane@example.com'.",
          required: true,
        }),
        name: Property.ShortText({
          displayName: 'Name',
          description: 'Recipient display name.',
          required: false,
        }),
      },
    }),
    sender_email: Property.ShortText({
      displayName: 'Sender Email',
      description:
        'Email of a verified sender to send from (resolve via List Senders). Every account owner email is verified by default.',
      required: true,
    }),
    sender_name: Property.ShortText({
      displayName: 'Sender Name',
      description: 'Display name shown for the sender.',
      required: false,
    }),
    subject: Property.ShortText({
      displayName: 'Subject',
      description:
        'Email subject line. Required unless a Template ID is provided.',
      required: false,
    }),
    html_content: Property.LongText({
      displayName: 'HTML Content',
      description:
        'HTML body of the email. Provide this and/or Text Content, or a Template ID instead.',
      required: false,
    }),
    text_content: Property.LongText({
      displayName: 'Text Content',
      description:
        'Plain-text body of the email. Provide this and/or HTML Content, or a Template ID instead.',
      required: false,
    }),
    template_id: Property.Number({
      displayName: 'Template ID',
      description:
        'Numeric ID of an existing Brevo template to use instead of inline content (resolve via List Email Templates). When set, Subject/content are taken from the template unless overridden.',
      required: false,
    }),
    params: Property.Json({
      displayName: 'Template Params',
      description:
        'Key-value pairs to interpolate into the template, e.g. {"FIRSTNAME":"Jane","ORDER_ID":"1234"}. Only used with a Template ID.',
      required: false,
    }),
    cc: Property.Array({
      displayName: 'CC',
      description: 'Carbon-copy recipients as objects with email and optional name.',
      required: false,
      properties: {
        email: Property.ShortText({
          displayName: 'Email',
          required: true,
        }),
        name: Property.ShortText({
          displayName: 'Name',
          required: false,
        }),
      },
    }),
    bcc: Property.Array({
      displayName: 'BCC',
      description: 'Blind-carbon-copy recipients as objects with email and optional name.',
      required: false,
      properties: {
        email: Property.ShortText({
          displayName: 'Email',
          required: true,
        }),
        name: Property.ShortText({
          displayName: 'Name',
          required: false,
        }),
      },
    }),
    reply_to_email: Property.ShortText({
      displayName: 'Reply-To Email',
      description: 'Email address replies should go to.',
      required: false,
    }),
    reply_to_name: Property.ShortText({
      displayName: 'Reply-To Name',
      description: 'Display name for the reply-to address.',
      required: false,
    }),
  },
  async run(context) {
    const {
      to,
      sender_email,
      sender_name,
      subject,
      html_content,
      text_content,
      template_id,
      params,
      cc,
      bcc,
      reply_to_email,
      reply_to_name,
    } = context.propsValue;

    const hasInlineContent =
      Boolean(subject) && Boolean(html_content || text_content);
    const hasTemplate = template_id != null;
    if (!hasInlineContent && !hasTemplate) {
      throw new Error(
        'Provide either a Template ID, or a Subject together with HTML Content and/or Text Content. Brevo rejects an email with no content path.'
      );
    }

    const recipients = (to as EmailContact[]) ?? [];
    if (recipients.length === 0) {
      throw new Error('Provide at least one recipient in To.');
    }

    const mapContacts = (items?: EmailContact[]) =>
      (items ?? [])
        .filter((c) => c && c.email)
        .map((c) => ({ email: c.email, ...(c.name ? { name: c.name } : {}) }));

    const body: Record<string, unknown> = {
      sender: {
        email: sender_email,
        ...(sender_name ? { name: sender_name } : {}),
      },
      to: mapContacts(recipients),
    };
    if (subject) body['subject'] = subject;
    if (html_content) body['htmlContent'] = html_content;
    if (text_content) body['textContent'] = text_content;
    if (template_id != null) body['templateId'] = template_id;
    if (params) body['params'] = params;
    if (cc && (cc as EmailContact[]).length > 0) body['cc'] = mapContacts(cc as EmailContact[]);
    if (bcc && (bcc as EmailContact[]).length > 0) body['bcc'] = mapContacts(bcc as EmailContact[]);
    if (reply_to_email) {
      body['replyTo'] = {
        email: reply_to_email,
        ...(reply_to_name ? { name: reply_to_name } : {}),
      };
    }

    try {
      const response = await httpClient.sendRequest<{ messageId: string }>({
        method: HttpMethod.POST,
        url: `https://api.sendinblue.com/v3/smtp/email`,
        body,
        headers: {
          'api-key': context.auth.secret_text,
        },
      });
      return response.body;
    } catch (error: any) {
      if (error.response?.status === 400) {
        throw new Error(
          `Brevo rejected the email: ${JSON.stringify(
            error.response?.body
          )}. Check the sender is verified and a content path (subject+content or templateId) is set.`
        );
      }
      if (error.response?.status === 401) {
        throw new Error('Brevo authentication failed: check the project API key.');
      }
      throw error;
    }
  },
});
