import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { sendinblueAuth } from '../..';

export const listCompanies = createAction({
  auth: sendinblueAuth,
  name: 'list_companies',
  displayName: 'List Companies',
  description: 'List CRM companies in Brevo',
  audience: 'ai',
  aiMetadata: {
    description:
      'Returns a page of Brevo (Sendinblue) CRM companies, optionally filtered by linked contacts. Requires the Brevo CRM/companies add-on on the account; accounts without it return a feature-unavailable error, which is expected. Use to resolve a company ID for Get Company. Idempotent read-only call.',
    idempotent: true,
  },
  props: {
    limit: Property.Number({
      displayName: 'Limit',
      description: 'Number of companies per page (max 100). Defaults to 50.',
      required: false,
      defaultValue: 50,
    }),
    page: Property.Number({
      displayName: 'Page',
      description: 'Page index (1-based) for pagination. Defaults to 1.',
      required: false,
      defaultValue: 1,
    }),
    filters: Property.Json({
      displayName: 'Filters',
      description:
        'Optional filter object as JSON, e.g. {"attributes.name":"Acme"}.',
      required: false,
    }),
    linked_contacts_ids: Property.Array({
      displayName: 'Linked Contact IDs',
      description: 'Only return companies linked to these numeric contact IDs.',
      required: false,
    }),
  },
  async run(context) {
    const { limit, page, filters, linked_contacts_ids } = context.propsValue;
    try {
      const queryParams: Record<string, string> = {};
      if (limit != null) queryParams['limit'] = String(limit);
      if (page != null) queryParams['page'] = String(page);
      if (filters) queryParams['filters'] = JSON.stringify(filters);
      if (linked_contacts_ids && (linked_contacts_ids as unknown[]).length > 0) {
        queryParams['linkedContactsIds'] = (linked_contacts_ids as string[]).join(',');
      }
      const response = await httpClient.sendRequest<{
        items: unknown[];
      }>({
        method: HttpMethod.GET,
        url: `https://api.sendinblue.com/v3/companies`,
        queryParams,
        headers: {
          'api-key': context.auth.secret_text,
        },
      });
      const items = response.body.items ?? [];
      return { items, count: items.length };
    } catch (error: any) {
      if (error.response?.status === 401) {
        throw new Error('Brevo authentication failed: check the project API key.');
      }
      throw error;
    }
  },
});
