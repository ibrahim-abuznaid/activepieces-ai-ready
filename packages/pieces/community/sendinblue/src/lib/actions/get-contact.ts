import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { sendinblueAuth } from '../..';

export const getContact = createAction({
  auth: sendinblueAuth,
  name: 'get_contact',
  displayName: 'Get Contact',
  description: 'Retrieve a single Brevo contact by email, ID, or external ID',
  audience: 'ai',
  aiMetadata: {
    description:
      'Reads a single Brevo (Sendinblue) contact by its email address, internal numeric ID, or external ID, returning its attributes, list membership, and blacklist flags. Use to check whether a contact exists and read its current values before deciding to email or update it; to write a contact use Create or Update Contact (Agent). Idempotent read-only call. When the identifier is not an email, set Identifier Type accordingly.',
    idempotent: true,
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
        "How to interpret the identifier when it is not an email. One of: 'email_id' (numeric contact ID), 'contact_id', or 'ext_id'. Leave blank when passing an email address.",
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
      const response = await httpClient.sendRequest({
        method: HttpMethod.GET,
        url: `https://api.sendinblue.com/v3/contacts/${encodeURIComponent(
          identifier
        )}`,
        queryParams,
        headers: {
          'api-key': context.auth.secret_text,
        },
      });
      return response.body;
    } catch (error: any) {
      if (error.response?.status === 404) {
        throw new Error(
          `Brevo contact not found for identifier "${identifier}".`
        );
      }
      if (error.response?.status === 401) {
        throw new Error('Brevo authentication failed: check the project API key.');
      }
      throw error;
    }
  },
});
