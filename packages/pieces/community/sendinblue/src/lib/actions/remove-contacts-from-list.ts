import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { sendinblueAuth } from '../..';

export const removeContactsFromList = createAction({
  auth: sendinblueAuth,
  name: 'remove_contacts_from_list',
  displayName: 'Remove Contacts From List',
  description: 'Remove contacts from a Brevo contact list by email',
  audience: 'ai',
  aiMetadata: {
    description:
      'Detaches contacts (by email) from a Brevo (Sendinblue) contact list in one call without deleting the contacts themselves. Use to segment an audience; the list ID comes from List Contact Lists. Idempotent for membership: removing an email that is not a member is a no-op. The result reports which emails succeeded and which failed, and a bad list ID fails the whole call rather than being reported as success. To delete a contact entirely use Delete Contact.',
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
        "Email addresses to remove from the list, e.g. ['jane@example.com','bob@example.com'].",
      required: true,
    }),
  },
  async run(context) {
    const { list_id, emails } = context.propsValue;
    const emailList = (emails as string[]) ?? [];
    if (emailList.length === 0) {
      throw new Error('Provide at least one email to remove from the list.');
    }
    try {
      const response = await httpClient.sendRequest<{
        contacts: { success: string[]; failure: string[] };
      }>({
        method: HttpMethod.POST,
        url: `https://api.sendinblue.com/v3/contacts/lists/${list_id}/contacts/remove`,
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
