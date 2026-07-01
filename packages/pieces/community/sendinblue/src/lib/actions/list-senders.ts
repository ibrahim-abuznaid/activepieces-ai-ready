import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { sendinblueAuth } from '../..';

export const listSenders = createAction({
  auth: sendinblueAuth,
  name: 'list_senders',
  displayName: 'List Senders',
  description: 'List Brevo verified senders',
  audience: 'ai',
  aiMetadata: {
    description:
      'Returns the verified senders configured on the Brevo (Sendinblue) account. Use this to resolve which sender email Send Transactional Email can send from. Idempotent read-only call.',
    idempotent: true,
  },
  props: {
    ip: Property.ShortText({
      displayName: 'IP',
      description: 'Optionally filter senders by a dedicated IP address.',
      required: false,
    }),
    domain: Property.ShortText({
      displayName: 'Domain',
      description: "Optionally filter senders by domain, e.g. 'example.com'.",
      required: false,
    }),
  },
  async run(context) {
    const { ip, domain } = context.propsValue;
    try {
      const queryParams: Record<string, string> = {};
      if (ip) queryParams['ip'] = ip;
      if (domain) queryParams['domain'] = domain;
      const response = await httpClient.sendRequest<{ senders: unknown[] }>({
        method: HttpMethod.GET,
        url: `https://api.sendinblue.com/v3/senders`,
        queryParams,
        headers: {
          'api-key': context.auth.secret_text,
        },
      });
      const senders = response.body.senders ?? [];
      return { senders, count: senders.length };
    } catch (error: any) {
      if (error.response?.status === 401) {
        throw new Error('Brevo authentication failed: check the project API key.');
      }
      throw error;
    }
  },
});
