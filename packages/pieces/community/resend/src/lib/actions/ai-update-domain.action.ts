import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiUpdateDomain = createAction({
  auth: resendAuth,
  name: 'resend_update_domain',
  displayName: 'Update Domain',
  description: 'Update the tracking/TLS configuration of a domain.',
  audience: 'ai',
  aiMetadata: {
    description:
      "Updates a sending domain's configuration toggles (TLS enforcement, open tracking, click tracking), identified by domain ID. Leave a toggle blank to keep it unchanged. Idempotent — re-applying the same values leaves the domain in the same state (resolve the ID via List Domains).",
    idempotent: true,
  },
  props: {
    domain_id: Property.ShortText({
      displayName: 'Domain ID',
      description: 'The domain to update (resolve via List Domains).',
      required: true,
    }),
    tls: Property.StaticDropdown({
      displayName: 'TLS',
      description:
        "TLS enforcement policy. Leave blank to keep unchanged. One of: 'opportunistic', 'enforced'.",
      required: false,
      options: {
        options: [
          { label: 'Opportunistic', value: 'opportunistic' },
          { label: 'Enforced', value: 'enforced' },
        ],
      },
    }),
    open_tracking: Property.Checkbox({
      displayName: 'Open Tracking',
      description: 'Whether to track email opens. Leave unset to keep unchanged.',
      required: false,
    }),
    click_tracking: Property.Checkbox({
      displayName: 'Click Tracking',
      description: 'Whether to track link clicks. Leave unset to keep unchanged.',
      required: false,
    }),
  },
  async run({ auth, propsValue }) {
    const body: Record<string, unknown> = {};
    if (propsValue.tls !== undefined && propsValue.tls !== null) body['tls'] = propsValue.tls;
    if (propsValue.open_tracking !== undefined) body['open_tracking'] = propsValue.open_tracking;
    if (propsValue.click_tracking !== undefined) body['click_tracking'] = propsValue.click_tracking;

    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.PATCH,
        url: `${BASE_URL}/domains/${propsValue.domain_id}`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
        body,
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'domain');
    }
  },
});
