import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiGetDomain = createAction({
  auth: resendAuth,
  name: 'resend_get_domain',
  displayName: 'Get Domain',
  description: 'Retrieve a single domain and its per-record DNS status.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Retrieves one sending domain by ID, including the per-DNS-record verification status that List Domains omits. Pick this as the read step in the create -> publish-DNS -> verify loop to see which records are still pending. Requires the domain ID (resolve via List Domains). Read-only and idempotent.',
    idempotent: true,
  },
  props: {
    domain_id: Property.ShortText({
      displayName: 'Domain ID',
      description: 'The domain to retrieve (resolve via List Domains).',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.GET,
        url: `${BASE_URL}/domains/${propsValue.domain_id}`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'domain');
    }
  },
});
