import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { sendinblueAuth } from '../..';

export const listSmsCampaigns = createAction({
  auth: sendinblueAuth,
  name: 'list_sms_campaigns',
  displayName: 'List SMS Campaigns',
  description: 'List Brevo SMS campaigns with optional filters',
  audience: 'ai',
  aiMetadata: {
    description:
      'Returns a paginated list of Brevo (Sendinblue) SMS campaigns, optionally filtered by status. Requires the SMS module on the account; accounts without it return empty or a feature-unavailable error, which is expected. For a single campaign use Get SMS Campaign. Idempotent read-only call.',
    idempotent: true,
  },
  props: {
    status: Property.ShortText({
      displayName: 'Status',
      description:
        "Filter by status: one of 'suspended', 'archive', 'sent', 'queued', 'draft', 'inProcess'.",
      required: false,
    }),
    limit: Property.Number({
      displayName: 'Limit',
      description: 'Number of campaigns per page (max 100). Defaults to 50.',
      required: false,
      defaultValue: 50,
    }),
    offset: Property.Number({
      displayName: 'Offset',
      description: 'Index of the first campaign to return (for pagination). Defaults to 0.',
      required: false,
      defaultValue: 0,
    }),
  },
  async run(context) {
    const { status, limit, offset } = context.propsValue;
    try {
      const queryParams: Record<string, string> = {};
      if (status) queryParams['status'] = status;
      if (limit != null) queryParams['limit'] = String(limit);
      if (offset != null) queryParams['offset'] = String(offset);
      const response = await httpClient.sendRequest<{
        campaigns: unknown[];
        count: number;
      }>({
        method: HttpMethod.GET,
        url: `https://api.sendinblue.com/v3/smsCampaigns`,
        queryParams,
        headers: {
          'api-key': context.auth.secret_text,
        },
      });
      return {
        campaigns: response.body.campaigns ?? [],
        count: response.body.count ?? 0,
      };
    } catch (error: any) {
      if (error.response?.status === 401) {
        throw new Error('Brevo authentication failed: check the project API key.');
      }
      throw error;
    }
  },
});
