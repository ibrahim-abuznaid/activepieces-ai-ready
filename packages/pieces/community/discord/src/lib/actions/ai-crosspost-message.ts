import { createAction, Property } from '@activepieces/pieces-framework';
import {
  HttpRequest,
  HttpMethod,
  httpClient,
} from '@activepieces/pieces-common';
import { discordAuth } from '../auth';

export const discordCrosspostMessage = createAction({
  auth: discordAuth,
  name: 'discord_crosspost_message',
  displayName: 'Crosspost Message',
  description: 'Publish an announcement-channel message to following channels.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Publishes (crossposts) a message from an announcement channel to all channels following it (POST /channels/{channel_id}/messages/{message_id}/crosspost). Only works in announcement channels. Not idempotent: re-crossposting an already-published message errors. Requires Send Messages, and Manage Messages for others\' messages.',
    idempotent: false,
  },
  props: {
    channel_id: Property.ShortText({
      displayName: 'Channel ID',
      description: 'The numeric announcement channel ID.',
      required: true,
    }),
    message_id: Property.ShortText({
      displayName: 'Message ID',
      description: 'The numeric message ID to crosspost.',
      required: true,
    }),
  },
  async run(configValue) {
    const request: HttpRequest<any> = {
      method: HttpMethod.POST,
      url: `https://discord.com/api/v9/channels/${configValue.propsValue.channel_id}/messages/${configValue.propsValue.message_id}/crosspost`,
      headers: {
        authorization: `Bot ${configValue.auth.secret_text}`,
        'Content-Type': 'application/json',
      },
    };

    try {
      const res = await httpClient.sendRequest<any>(request);
      return { success: res.status === 200, id: res.body?.id };
    } catch (error: any) {
      const status = error?.response?.status;
      if (status === 403) {
        throw new Error(
          'Discord denied the request (403). The bot lacks Send/Manage Messages, or this is not an announcement channel.'
        );
      }
      if (status === 404) {
        throw new Error('Channel or message not found (404). Verify the IDs.');
      }
      if (status === 429) {
        throw new Error('Discord rate limit hit (429). Retry after a short delay.');
      }
      throw error;
    }
  },
});
