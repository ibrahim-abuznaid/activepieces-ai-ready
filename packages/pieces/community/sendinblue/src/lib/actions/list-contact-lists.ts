import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { sendinblueAuth } from '../..';

export const listContactLists = createAction({
  auth: sendinblueAuth,
  name: 'list_contact_lists',
  displayName: 'List Contact Lists',
  description: 'List Brevo contact lists with their IDs',
  audience: 'ai',
  aiMetadata: {
    description:
      'Returns the Brevo (Sendinblue) contact lists with their numeric IDs and names. Use this to resolve a list name to the list ID that Create or Update Contact (Agent), Add Contacts To List, and Remove Contacts From List require. Idempotent read-only call.',
    idempotent: true,
  },
  props: {
    limit: Property.Number({
      displayName: 'Limit',
      description: 'Number of lists per page (max 50). Defaults to 50.',
      required: false,
      defaultValue: 50,
    }),
    offset: Property.Number({
      displayName: 'Offset',
      description: 'Index of the first list to return (for pagination). Defaults to 0.',
      required: false,
      defaultValue: 0,
    }),
  },
  async run(context) {
    const { limit, offset } = context.propsValue;
    try {
      const queryParams: Record<string, string> = {};
      if (limit != null) queryParams['limit'] = String(limit);
      if (offset != null) queryParams['offset'] = String(offset);
      const response = await httpClient.sendRequest<{
        lists: unknown[];
        count: number;
      }>({
        method: HttpMethod.GET,
        url: `https://api.sendinblue.com/v3/contacts/lists`,
        queryParams,
        headers: {
          'api-key': context.auth.secret_text,
        },
      });
      return {
        lists: response.body.lists ?? [],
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
