import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiDeleteDomain = createAction({
  auth: resendAuth,
  name: 'resend_delete_domain',
  displayName: 'Delete Domain',
  description: 'Remove a sending domain from the Resend account.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Permanently removes a sending domain from the Resend account, identified by its domain ID. Use this to decommission a domain you no longer send from. Effectively idempotent — once deleted, repeating the call has no further effect (resolve the ID via List Domains).',
    idempotent: true,
  },
  props: {
    domain_id: Property.ShortText({
      displayName: 'Domain ID',
      description: 'The domain to delete (resolve via List Domains).',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest<{ object: string; id: string; deleted: boolean }>({
        method: HttpMethod.DELETE,
        url: `${BASE_URL}/domains/${propsValue.domain_id}`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'domain');
    }
  },
});
