import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { sendinblueAuth } from '../..';

export const sendTransactionalSms = createAction({
  auth: sendinblueAuth,
  name: 'send_transactional_sms',
  displayName: 'Send Transactional SMS',
  description: 'Send a transactional SMS through Brevo',
  audience: 'ai',
  aiMetadata: {
    description:
      'Sends a single transactional SMS through Brevo (Sendinblue) to one recipient in E.164 format. Requires the SMS module to be enabled on the account with a registered/credited SMS sender; accounts without it return a feature-unavailable error, which is expected. Not idempotent: each call sends a new SMS, so retries re-send.',
    idempotent: false,
  },
  props: {
    sender: Property.ShortText({
      displayName: 'Sender',
      description:
        "Registered SMS sender name (alphanumeric, up to 11 chars) or short code, e.g. 'MyBrand'.",
      required: true,
    }),
    recipient: Property.ShortText({
      displayName: 'Recipient',
      description:
        "Recipient phone number in E.164 format with country code, e.g. '+14155550100'.",
      required: true,
    }),
    content: Property.LongText({
      displayName: 'Content',
      description: 'The SMS message text.',
      required: true,
    }),
    type: Property.ShortText({
      displayName: 'Type',
      description:
        "Message type: 'transactional' (default) or 'marketing'.",
      required: false,
    }),
    tag: Property.ShortText({
      displayName: 'Tag',
      description: 'Optional tag to label the message for reporting.',
      required: false,
    }),
  },
  async run(context) {
    const { sender, recipient, content, type, tag } = context.propsValue;
    const body: Record<string, unknown> = {
      sender,
      recipient,
      content,
    };
    if (type) body['type'] = type;
    if (tag) body['tag'] = tag;
    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.POST,
        url: `https://api.sendinblue.com/v3/transactionalSMS/sms`,
        body,
        headers: {
          'api-key': context.auth.secret_text,
        },
      });
      return response.body;
    } catch (error: any) {
      if (error.response?.status === 401) {
        throw new Error('Brevo authentication failed: check the project API key.');
      }
      throw error;
    }
  },
});
