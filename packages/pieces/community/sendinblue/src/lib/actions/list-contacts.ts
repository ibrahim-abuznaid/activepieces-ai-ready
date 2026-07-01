import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { sendinblueAuth } from '../..';

export const listContacts = createAction({
  auth: sendinblueAuth,
  name: 'list_contacts',
  displayName: 'List Contacts',
  description: 'List Brevo contacts with pagination and optional filters',
  audience: 'ai',
  aiMetadata: {
    description:
      'Returns a paginated page of Brevo (Sendinblue) contacts, optionally filtered by list ID or by a modified-since timestamp. Brevo has no full-text/search-by-name endpoint, so this is a paginate-and-filter tool: page through with limit/offset and match locally. To fetch one known contact use Get Contact instead. Idempotent read-only call.',
    idempotent: true,
  },
  props: {
    limit: Property.Number({
      displayName: 'Limit',
      description: 'Number of contacts per page (max 1000). Defaults to 50.',
      required: false,
      defaultValue: 50,
    }),
    offset: Property.Number({
      displayName: 'Offset',
      description: 'Index of the first contact to return (for pagination). Defaults to 0.',
      required: false,
      defaultValue: 0,
    }),
    list_ids: Property.Array({
      displayName: 'List IDs',
      description:
        'Only return contacts belonging to these numeric list IDs. Resolve IDs with List Contact Lists.',
      required: false,
    }),
    modified_since: Property.ShortText({
      displayName: 'Modified Since',
      description:
        "Only return contacts modified after this UTC timestamp, in ISO 8601, e.g. '2026-04-17T10:30:00Z'.",
      required: false,
    }),
  },
  async run(context) {
    const { limit, offset, list_ids, modified_since } = context.propsValue;
    try {
      const queryParams: Record<string, string> = {};
      if (limit != null) queryParams['limit'] = String(limit);
      if (offset != null) queryParams['offset'] = String(offset);
      if (modified_since) queryParams['modifiedSince'] = modified_since;
      if (list_ids && list_ids.length > 0) {
        queryParams['listIds'] = (list_ids as string[]).join(',');
      }
      const response = await httpClient.sendRequest<{
        contacts: unknown[];
        count: number;
      }>({
        method: HttpMethod.GET,
        url: `https://api.sendinblue.com/v3/contacts`,
        queryParams,
        headers: {
          'api-key': context.auth.secret_text,
        },
      });
      return {
        contacts: response.body.contacts ?? [],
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
