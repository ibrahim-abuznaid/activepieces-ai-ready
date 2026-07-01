import { createAction, Property } from '@activepieces/pieces-framework';
import {
  HttpRequest,
  HttpMethod,
  httpClient,
} from '@activepieces/pieces-common';
import { discordAuth } from '../auth';

export const discordUnbanMemberAi = createAction({
  auth: discordAuth,
  name: 'discord_unban_member',
  displayName: 'Unban Member',
  description: 'Lift a guild ban for a user.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Lifts a guild ban for a user by guild ID and user ID (DELETE /guilds/{guild_id}/bans/{user_id}), allowing them to rejoin. Idempotent: unbanning a user who is not banned returns success (alreadyAbsent). Requires the bot to have Ban Members permission.',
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
      description: 'The numeric user ID to unban.',
      required: true,
    }),
    unban_reason: Property.ShortText({
      displayName: 'Reason',
      description: 'Optional audit-log reason for the unban.',
      required: false,
    }),
  },
  async run(configValue) {
    const request: HttpRequest<any> = {
      method: HttpMethod.DELETE,
      url: `https://discord.com/api/v9/guilds/${configValue.propsValue.guild_id}/bans/${configValue.propsValue.user_id}`,
      headers: {
        authorization: `Bot ${configValue.auth.secret_text}`,
        'Content-Type': 'application/json',
        'X-Audit-Log-Reason': `${configValue.propsValue.unban_reason ?? ''}`,
      },
      body: {
        reason: `${configValue.propsValue.unban_reason ?? ''}`,
      },
    };

    try {
      const res = await httpClient.sendRequest<never>(request);
      return {
        success: res.status === 204,
      };
    } catch (error: any) {
      const status = error?.response?.status;
      // 404 (Unknown Ban, 10026) -> user not banned; idempotent success.
      if (status === 404) {
        return { success: true, alreadyAbsent: true };
      }
      if (status === 403) {
        throw new Error(
          'Discord denied the request (403). The bot lacks Ban Members permission.'
        );
      }
      if (status === 429) {
        throw new Error('Discord rate limit hit (429). Retry after a short delay.');
      }
      throw error;
    }
  },
});
