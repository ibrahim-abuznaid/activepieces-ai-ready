import { createAction, Property } from '@activepieces/pieces-framework';
import {
  HttpRequest,
  HttpMethod,
  httpClient,
} from '@activepieces/pieces-common';
import { discordAuth } from '../auth';

interface ThreadMember {
  user_id?: string;
  thread_id?: string;
  join_timestamp?: string;
}

export const discordListThreadMembers = createAction({
  auth: discordAuth,
  name: 'discord_list_thread_members',
  displayName: 'List Thread Members',
  description: 'List the members of a thread.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Lists the members of a thread by thread (channel) ID (GET /channels/{channel_id}/thread-members), returning user IDs. Read-only and idempotent. Enriching with full member objects requires the privileged Server Members intent, which this action does not request.',
    idempotent: true,
  },
  props: {
    channel_id: Property.ShortText({
      displayName: 'Thread ID',
      description: 'The numeric thread (channel) ID.',
      required: true,
    }),
  },
  async run(configValue) {
    const request: HttpRequest<any> = {
      method: HttpMethod.GET,
      url: `https://discord.com/api/v9/channels/${configValue.propsValue.channel_id}/thread-members`,
      headers: {
        authorization: `Bot ${configValue.auth.secret_text}`,
        'Content-Type': 'application/json',
      },
    };

    try {
      const res = await httpClient.sendRequest<ThreadMember[]>(request);
      const members = (res.body ?? []).map((m) => ({
        user_id: m.user_id,
        join_timestamp: m.join_timestamp ?? null,
      }));
      return { members, count: members.length };
    } catch (error: any) {
      const status = error?.response?.status;
      if (status === 403) {
        throw new Error(
          'Discord denied the request (403). The bot lacks access to this thread.'
        );
      }
      if (status === 404) {
        throw new Error('Thread not found (404). Verify the thread ID.');
      }
      if (status === 429) {
        throw new Error('Discord rate limit hit (429). Retry after a short delay.');
      }
      throw error;
    }
  },
});
