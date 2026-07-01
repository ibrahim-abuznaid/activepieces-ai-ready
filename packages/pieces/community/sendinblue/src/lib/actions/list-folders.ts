import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { sendinblueAuth } from '../..';

export const listFolders = createAction({
  auth: sendinblueAuth,
  name: 'list_folders',
  displayName: 'List Folders',
  description: 'List Brevo contact folders',
  audience: 'ai',
  aiMetadata: {
    description:
      'Returns the contact folders on the Brevo (Sendinblue) account with their numeric IDs. Use this to resolve the folder ID that Create Contact List requires. Idempotent read-only call.',
    idempotent: true,
  },
  props: {
    limit: Property.Number({
      displayName: 'Limit',
      description: 'Number of folders per page (max 50). Defaults to 10.',
      required: false,
      defaultValue: 10,
    }),
    offset: Property.Number({
      displayName: 'Offset',
      description: 'Index of the first folder to return (for pagination). Defaults to 0.',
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
        folders: unknown[];
        count: number;
      }>({
        method: HttpMethod.GET,
        url: `https://api.sendinblue.com/v3/contacts/folders`,
        queryParams,
        headers: {
          'api-key': context.auth.secret_text,
        },
      });
      return {
        folders: response.body.folders ?? [],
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
