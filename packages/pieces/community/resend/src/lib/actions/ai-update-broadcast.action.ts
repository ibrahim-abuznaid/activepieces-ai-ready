import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiUpdateBroadcast = createAction({
  auth: resendAuth,
  name: 'resend_update_broadcast',
  displayName: 'Update Broadcast',
  description: 'Edit the fields of a draft broadcast.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Edits a draft broadcast campaign in place (sender, subject, HTML/text body, name, reply-to, preview text, audience/segment), identified by broadcast ID. Use this to revise a broadcast before it is sent; only draft broadcasts can be edited. Requires a paid Resend plan. Idempotent — re-applying the same values leaves the broadcast unchanged (resolve the ID via List Broadcasts).',
    idempotent: true,
  },
  props: {
    broadcast_id: Property.ShortText({
      displayName: 'Broadcast ID',
      description: 'The draft broadcast to update (resolve via List Broadcasts).',
      required: true,
    }),
    name: Property.ShortText({
      displayName: 'Name',
      description: 'Internal label for the broadcast.',
      required: false,
    }),
    from: Property.ShortText({
      displayName: 'From',
      description: 'Sender address on a verified domain, e.g. "Acme <news@mail.acme.com>".',
      required: false,
    }),
    subject: Property.ShortText({
      displayName: 'Subject',
      required: false,
    }),
    reply_to: Property.ShortText({
      displayName: 'Reply To',
      required: false,
    }),
    preview_text: Property.ShortText({
      displayName: 'Preview Text',
      description: 'Inbox preview line shown after the subject.',
      required: false,
    }),
    html: Property.LongText({
      displayName: 'HTML',
      description: 'HTML body of the broadcast.',
      required: false,
    }),
    text: Property.LongText({
      displayName: 'Text',
      description: 'Plain-text body of the broadcast.',
      required: false,
    }),
    audience_id: Property.ShortText({
      displayName: 'Audience ID',
      description: 'Audience to send to (resolve via List Audiences).',
      required: false,
    }),
    segment_id: Property.ShortText({
      displayName: 'Segment ID',
      description: 'Segment to target within the audience (resolve via List Segments).',
      required: false,
    }),
  },
  async run({ auth, propsValue }) {
    const body: Record<string, unknown> = {};
    if (propsValue.name) body['name'] = propsValue.name;
    if (propsValue.from) body['from'] = propsValue.from;
    if (propsValue.subject) body['subject'] = propsValue.subject;
    if (propsValue.reply_to) body['reply_to'] = propsValue.reply_to;
    if (propsValue.preview_text) body['preview_text'] = propsValue.preview_text;
    if (propsValue.html) body['html'] = propsValue.html;
    if (propsValue.text) body['text'] = propsValue.text;
    if (propsValue.audience_id) body['audience_id'] = propsValue.audience_id;
    if (propsValue.segment_id) body['segment_id'] = propsValue.segment_id;

    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.PATCH,
        url: `${BASE_URL}/broadcasts/${propsValue.broadcast_id}`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
        body,
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'broadcast');
    }
  },
});
