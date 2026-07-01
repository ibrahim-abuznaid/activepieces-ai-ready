import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { sendinblueAuth } from '../..';

export const deleteContact = createAction({
  auth: sendinblueAuth,
  name: 'delete_contact',
  displayName: 'Delete Contact',
  description: 'Permanently delete a Brevo contact by email, ID, or external ID',
  audience: 'ai',
  aiMetadata: {
    description:
      'Permanently deletes a Brevo (Sendinblue) contact identified by email, internal numeric ID, or external ID (use for GDPR erasure or cleanup). This is destructive and not recoverable. Not idempotent: deleting an already-deleted contact returns a 404 error, which this action surfaces rather than swallowing. To remove a contact only from a specific list without deleting it, use Remove Contacts From List instead.',
    idempotent: false,
  },
  props: {
    identifier: Property.ShortText({
      displayName: 'Identifier',
      description:
        "The contact's email (e.g. 'jane@example.com'), internal numeric contact ID, or external ID. Set Identifier Type when this is not an email.",
      required: true,
    }),
    identifier_type: Property.ShortText({
      displayName: 'Identifier Type',
      description:
        "How to interpret the identifier when it is not an email. One of: 'email_id', 'contact_id', or 'ext_id'. Leave blank when passing an email address.",
      required: false,
    }),
  },
  async run(context) {
    const { identifier, identifier_type } = context.propsValue;
    try {
      const queryParams: Record<string, string> = {};
      if (identifier_type) {
        queryParams['identifierType'] = identifier_type;
      }
      await httpClient.sendRequest({
        method: HttpMethod.DELETE,
        url: `https://api.sendinblue.com/v3/contacts/${encodeURIComponent(
          identifier
        )}`,
        queryParams,
        headers: {
          'api-key': context.auth.secret_text,
        },
      });
      return { deleted: true, identifier };
    } catch (error: any) {
      if (error.response?.status === 404) {
        throw new Error(
          `Brevo contact not found for identifier "${identifier}"; nothing was deleted.`
        );
      }
      if (error.response?.status === 401) {
        throw new Error('Brevo authentication failed: check the project API key.');
      }
      throw error;
    }
  },
});
