import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiVerifyDomain = createAction({
  auth: resendAuth,
  name: 'resend_verify_domain',
  displayName: 'Verify Domain',
  description: 'Trigger a DNS verification check for a domain.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Triggers Resend to re-check a domain\'s DNS records and update its verification status, identified by domain ID. Run this after publishing the DNS records from Create Domain to confirm the domain is ready to send. Safe to call repeatedly — it only re-runs the check (resolve the ID via List Domains).',
    idempotent: true,
  },
  props: {
    domain_id: Property.ShortText({
      displayName: 'Domain ID',
      description: 'The domain to verify (resolve via List Domains).',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest<{ object: string; id: string }>({
        method: HttpMethod.POST,
        url: `${BASE_URL}/domains/${propsValue.domain_id}/verify`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'domain');
    }
  },
});
