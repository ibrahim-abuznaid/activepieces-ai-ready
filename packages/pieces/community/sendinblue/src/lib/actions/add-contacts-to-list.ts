import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { sendinblueAuth } from '../..';

export const addContactsToList = createAction({
  auth: sendinblueAuth,
  name: 'add_contacts_to_list',
  displayName: 'Add Contacts To List',
  description: 'Add existing contacts to a Brevo contact list by email',
  audience: 'ai',
  aiMetadata: {
    description:
      'Attaches up to 150 existing contacts (by email) to a Brevo (Sendinblue) contact list in one call. Use to segment an audience; the list ID comes from List Contact Lists. Idempotent for membership: re-adding an already-member email is a no-op. The result reports which emails succeeded and which failed (e.g. emails not in the account), and a bad list ID fails the whole call rather than being reported as success.',
    idempotent: true,
  },
  props: {
    list_id: Property.Number({
      displayName: 'List ID',
      description:
        'Numeric ID of the target contact list. Resolve it with List Contact Lists.',
      required: true,
    }),
    emails: Property.Array({
      displayName: 'Emails',
      description:
        "Email addresses of existing contacts to add, max 150 per call, e.g. ['jane@example.com','bob@example.com']. Contacts must already exist in the account.",
      required: true,
    }),
  },
  async run(context) {
    const { list_id, emails } = context.propsValue;
    const emailList = (emails as string[]) ?? [];
    if (emailList.length === 0) {
      throw new Error('Provide at least one email to add to the list.');
    }
    if (emailList.length > 150) {
      throw new Error('Brevo accepts at most 150 emails per add-to-list call.');
    }
    try {
      const response = await httpClient.sendRequest<{
        contacts: { success: string[]; failure: string[] };
      }>({
        method: HttpMethod.POST,
        url: `https://api.sendinblue.com/v3/contacts/lists/${list_id}/contacts/add`,
        body: { emails: emailList },
        headers: {
          'api-key': context.auth.secret_text,
        },
      });
      const success = response.body.contacts?.success ?? [];
      const failure = response.body.contacts?.failure ?? [];
      return {
        list_id,
        success,
        failure,
        success_count: success.length,
        failure_count: failure.length,
      };
    } catch (error: any) {
      if (error.response?.status === 404) {
        throw new Error(
          `Brevo list ${list_id} not found; resolve a valid list ID with List Contact Lists.`
        );
      }
      if (error.response?.status === 401) {
        throw new Error('Brevo authentication failed: check the project API key.');
      }
      throw error;
    }
  },
});
