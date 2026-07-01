import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { sendinblueAuth } from '../..';

export const createContactList = createAction({
  auth: sendinblueAuth,
  name: 'create_contact_list',
  displayName: 'Create Contact List',
  description: 'Create a new Brevo contact list inside a folder',
  audience: 'ai',
  aiMetadata: {
    description:
      'Creates a new Brevo (Sendinblue) contact list inside an existing folder, returning the new list ID. The folder ID is required and comes from List Folders. Not idempotent: each call creates a separate new list even with the same name, so list first if you only want one. To add contacts to the resulting list use Add Contacts To List.',
    idempotent: false,
  },
  props: {
    name: Property.ShortText({
      displayName: 'List Name',
      description: "Name for the new contact list, e.g. 'Spring 2026 Leads'.",
      required: true,
    }),
    folder_id: Property.Number({
      displayName: 'Folder ID',
      description:
        'Numeric ID of the folder to create the list in. Resolve it with List Folders.',
      required: true,
    }),
  },
  async run(context) {
    const { name, folder_id } = context.propsValue;
    try {
      const response = await httpClient.sendRequest<{ id: number }>({
        method: HttpMethod.POST,
        url: `https://api.sendinblue.com/v3/contacts/lists`,
        body: {
          name,
          folderId: folder_id,
        },
        headers: {
          'api-key': context.auth.secret_text,
        },
      });
      return { id: response.body.id, name, folder_id };
    } catch (error: any) {
      if (error.response?.status === 404) {
        throw new Error(
          `Brevo folder ${folder_id} not found; resolve a valid folder ID with List Folders.`
        );
      }
      if (error.response?.status === 401) {
        throw new Error('Brevo authentication failed: check the project API key.');
      }
      throw error;
    }
  },
});
