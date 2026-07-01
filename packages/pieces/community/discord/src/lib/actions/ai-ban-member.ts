import { createAction, Property } from '@activepieces/pieces-framework';
import {
  HttpRequest,
  HttpMethod,
  httpClient,
} from '@activepieces/pieces-common';
import { discordAuth } from '../auth';

export const discordBanMemberAi = createAction({
  auth: discordAuth,
  name: 'discord_ban_member',
  displayName: 'Ban Member',
  description: 'Ban a user from a guild.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Bans a user from a guild by guild ID and user ID (PUT /guilds/{guild_id}/bans/{user_id}), removing them and blocking rejoin until unbanned. Idempotent: re-banning an already-banned user yields the same end state. Requires the bot to have Ban Members permission.',
    idempotent: true,
  },
  props: {
    guild_id: Property.ShortText({
      displayName: 'Guild ID',
      description: 'The numeric guild (server) ID.',
      required: true,
    }),
    user_id: Property.ShortText({
      displayName: 'User ID',
      description:
        'The numeric user ID to ban. Resolve from a username with Find Member.',
      required: true,
    }),
    ban_reason: Property.ShortText({
      displayName: 'Reason',
      description: 'Optional audit-log reason for the ban.',
      required: false,
    }),
  },
  async run(configValue) {
    const request: HttpRequest<any> = {
      method: HttpMethod.PUT,
      url: `https://discord.com/api/v9/guilds/${configValue.propsValue.guild_id}/bans/${configValue.propsValue.user_id}`,
      headers: {
        authorization: `Bot ${configValue.auth.secret_text}`,
        'Content-Type': 'application/json',
        'X-Audit-Log-Reason': `${configValue.propsValue.ban_reason ?? ''}`,
      },
      body: {
        reason: `${configValue.propsValue.ban_reason ?? ''}`,
      },
    };

    try {
      const res = await httpClient.sendRequest<never>(request);
      return {
        success: res.status === 204,
      };
    } catch (error: any) {
      const status = error?.response?.status;
      if (status === 403) {
        throw new Error(
          'Discord denied the request (403). The bot lacks Ban Members permission.'
        );
      }
      if (status === 404) {
        throw new Error('Guild or user not found (404). Verify guild_id and user_id.');
      }
      if (status === 429) {
        throw new Error('Discord rate limit hit (429). Retry after a short delay.');
      }
      throw error;
    }
  },
});
