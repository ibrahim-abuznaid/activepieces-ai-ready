import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { sendinblueAuth } from '../..';

export const createCompany = createAction({
  auth: sendinblueAuth,
  name: 'create_company',
  displayName: 'Create Company',
  description: 'Create a CRM company in Brevo',
  audience: 'ai',
  aiMetadata: {
    description:
      'Creates a CRM company record in Brevo (Sendinblue), returning the new company ID. Requires the Brevo CRM/companies add-on on the account; accounts without it return a feature-unavailable error, which is expected. Not idempotent: each call creates a new company even with the same name. To read companies use Get Company or List Companies.',
    idempotent: false,
  },
  props: {
    name: Property.ShortText({
      displayName: 'Name',
      description: "Company name, e.g. 'Acme Inc'.",
      required: true,
    }),
    attributes: Property.Json({
      displayName: 'Attributes',
      description:
        'Custom company attributes as JSON key-value pairs, e.g. {"industry":"Tech","number_of_employees":50}.',
      required: false,
    }),
    country_code: Property.Number({
      displayName: 'Country Code',
      description: 'Numeric country code for the company phone, e.g. 91.',
      required: false,
    }),
    linked_contacts_ids: Property.Array({
      displayName: 'Linked Contact IDs',
      description: 'Numeric contact IDs to link to this company.',
      required: false,
    }),
    linked_deals_ids: Property.Array({
      displayName: 'Linked Deal IDs',
      description: 'Deal IDs to link to this company.',
      required: false,
    }),
  },
  async run(context) {
    const {
      name,
      attributes,
      country_code,
      linked_contacts_ids,
      linked_deals_ids,
    } = context.propsValue;
    const body: Record<string, unknown> = { name };
    if (attributes) body['attributes'] = attributes;
    if (country_code != null) body['countryCode'] = country_code;
    if (linked_contacts_ids && (linked_contacts_ids as unknown[]).length > 0) {
      body['linkedContactsIds'] = (linked_contacts_ids as string[]).map((id) =>
        parseInt(id, 10)
      );
    }
    if (linked_deals_ids && (linked_deals_ids as unknown[]).length > 0) {
      body['linkedDealsIds'] = linked_deals_ids;
    }
    try {
      const response = await httpClient.sendRequest<{ id: string }>({
        method: HttpMethod.POST,
        url: `https://api.sendinblue.com/v3/companies`,
        body,
        headers: {
          'api-key': context.auth.secret_text,
        },
      });
      return response.body;
    } catch (error: any) {
      if (error.response?.status === 401) {
        throw new Error('Brevo authentication failed: check the project API key.');
      }
      throw error;
    }
  },
});
