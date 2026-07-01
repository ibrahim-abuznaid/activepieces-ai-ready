import { createAction } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

interface DomainRecord {
  id: string;
  name: string;
  status: string;
  region: string;
  created_at: string;
  capabilities: { sending: string; receiving: string };
}

export const aiListDomains = createAction({
  auth: resendAuth,
  name: 'resend_list_domains',
  displayName: 'List Domains',
  description: 'Retrieve all sending domains on the Resend account.',
  audience: 'ai',
  aiMetadata: {
    description:
      "Retrieves all sending domains configured on the connected Resend account, including each domain's ID, name, verification status, and region. This is the domain-ID resolver for Get/Verify/Update/Delete Domain, and shows which domains are verified before sending. Read-only and idempotent.",
    idempotent: true,
  },
  props: {},
  async run({ auth }) {
    try {
      const response = await httpClient.sendRequest<{ data: DomainRecord[] }>({
        method: HttpMethod.GET,
        url: `${BASE_URL}/domains`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body.data.map((d) => ({
        id: d.id,
        name: d.name,
        status: d.status,
        region: d.region,
        created_at: d.created_at,
        sending: d.capabilities?.sending ?? '',
        receiving: d.capabilities?.receiving ?? '',
      }));
    } catch (error) {
      throwResendError(error, 'domain');
    }
  },
});
