import { createAction, Property } from '@activepieces/pieces-framework';
import {
  HttpRequest,
  HttpMethod,
  httpClient,
} from '@activepieces/pieces-common';
import { discordAuth } from '../auth';

export const discordTimeoutMember = createAction({
  auth: discordAuth,
  name: 'discord_timeout_member',
  displayName: 'Timeout Member',
  description: 'Time out (mute) a member until a given time, or lift the timeout.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Times out (mutes) a guild member until an ISO 8601 timestamp by guild ID and user ID (PATCH /guilds/{guild_id}/members/{user_id} setting communication_disabled_until). Pass an empty value to lift the timeout. Idempotent: setting the same expiry yields the same state. Requires the bot to have Moderate Members permission.',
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
      description: 'The numeric user ID. Resolve from a username with Find Member.',
      required: true,
    }),
    timeout_until: Property.ShortText({
      displayName: 'Timeout Until',
      description:
        'ISO 8601 timestamp when the timeout ends (e.g. "2026-07-01T12:00:00Z"), max 28 days ahead. Leave empty to lift an existing timeout.',
      required: false,
    }),
    reason: Property.ShortText({
      displayName: 'Reason',
      description: 'Optional audit-log reason.',
      required: false,
    }),
  },
  async run(configValue) {
    const until = configValue.propsValue.timeout_until;
    const request: HttpRequest<any> = {
      method: HttpMethod.PATCH,
      url: `https://discord.com/api/v9/guilds/${configValue.propsValue.guild_id}/members/${configValue.propsValue.user_id}`,
      headers: {
        authorization: `Bot ${configValue.auth.secret_text}`,
        'Content-Type': 'application/json',
        'X-Audit-Log-Reason': `${configValue.propsValue.reason ?? ''}`,
      },
      body: {
        communication_disabled_until: until && until.length > 0 ? until : null,
      },
    };

    try {
      const res = await httpClient.sendRequest<any>(request);
      return {
        success: res.status === 200,
        communication_disabled_until:
          res.body?.communication_disabled_until ?? null,
      };
    } catch (error: any) {
      const status = error?.response?.status;
      if (status === 403) {
        throw new Error(
          'Discord denied the request (403). The bot needs Moderate Members and a role higher than the target.'
        );
      }
      if (status === 404) {
        throw new Error('Guild or member not found (404). Verify guild_id and user_id.');
      }
      if (status === 429) {
        throw new Error('Discord rate limit hit (429). Retry after a short delay.');
      }
      throw error;
    }
  },
});
