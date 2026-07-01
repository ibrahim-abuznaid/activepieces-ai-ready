import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiCreateDomain = createAction({
  auth: resendAuth,
  name: 'resend_create_domain',
  displayName: 'Create Domain',
  description: 'Add a sending domain and get its DNS records to verify it.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Registers a new sending domain on the Resend account and returns the DNS records that must be added to verify it. This is the first step in setting up a custom sending domain, followed by publishing the DNS records and Verify Domain. Not idempotent — each call attempts to create a new domain entry.',
    idempotent: false,
  },
  props: {
    name: Property.ShortText({
      displayName: 'Domain Name',
      description: 'The domain to send from, e.g. "mail.yourdomain.com".',
      required: true,
    }),
    region: Property.StaticDropdown({
      displayName: 'Region',
      description:
        "AWS region for email delivery. One of: 'us-east-1', 'eu-west-1', 'ap-northeast-1', 'sa-east-1'. Defaults to US East.",
      required: false,
      options: {
        options: [
          { label: 'US East (N. Virginia)', value: 'us-east-1' },
          { label: 'EU West (Ireland)', value: 'eu-west-1' },
          { label: 'Asia Pacific (Tokyo)', value: 'ap-northeast-1' },
          { label: 'South America (São Paulo)', value: 'sa-east-1' },
        ],
      },
    }),
  },
  async run({ auth, propsValue }) {
    const body: Record<string, unknown> = { name: propsValue.name };
    if (propsValue.region) body['region'] = propsValue.region;

    try {
      const response = await httpClient.sendRequest<{
        id: string;
        name: string;
        status: string;
        region: string;
        created_at: string;
        capabilities: { sending: string; receiving: string };
        records: { record: string; name: string; type: string; value: string; status: string; ttl: string }[];
      }>({
        method: HttpMethod.POST,
        url: `${BASE_URL}/domains`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
        body,
      });

      const d = response.body;
      return {
        id: d.id,
        name: d.name,
        status: d.status,
        region: d.region,
        created_at: d.created_at,
        sending: d.capabilities?.sending ?? '',
        receiving: d.capabilities?.receiving ?? '',
        dns_records: d.records,
      };
    } catch (error) {
      throwResendError(error, 'domain');
    }
  },
});
