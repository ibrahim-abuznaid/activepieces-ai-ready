import { createAction, Property } from '@activepieces/pieces-framework';
import {
  HttpRequest,
  HttpMethod,
  httpClient,
} from '@activepieces/pieces-common';
import { discordAuth } from '../auth';

export const discordKickMemberAi = createAction({
  auth: discordAuth,
  name: 'discord_kick_member',
  displayName: 'Kick Member',
  description: 'Remove a member from a guild (they may rejoin via invite).',
  audience: 'ai',
  aiMetadata: {
    description:
      'Kicks a member from a guild by guild ID and user ID (DELETE /guilds/{guild_id}/members/{user_id}); the user can rejoin later via an invite. Use this for a non-permanent removal (prefer over Ban Member when the removal need not be permanent). Idempotent: removing an absent member returns success (alreadyAbsent). Requires Kick Members permission.',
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
        'The numeric user ID to kick. Resolve from a username with Find Member.',
      required: true,
    }),
  },
  async run(configValue) {
    const request: HttpRequest<any> = {
      method: HttpMethod.DELETE,
      url: `https://discord.com/api/v9/guilds/${configValue.propsValue.guild_id}/members/${configValue.propsValue.user_id}`,
      headers: {
        authorization: `Bot ${configValue.auth.secret_text}`,
        'Content-Type': 'application/json',
      },
    };

    try {
      const res = await httpClient.sendRequest<never>(request);
      return {
        success: res.status === 204,
      };
    } catch (error: any) {
      const status = error?.response?.status;
      // 404 (Unknown Member, 10007) -> already absent; idempotent success.
      if (status === 404) {
        return { success: true, alreadyAbsent: true };
      }
      if (status === 403) {
        throw new Error(
          'Discord denied the request (403). The bot lacks Kick Members permission or a high enough role.'
        );
      }
      if (status === 429) {
        throw new Error('Discord rate limit hit (429). Retry after a short delay.');
      }
      throw error;
    }
  },
});
