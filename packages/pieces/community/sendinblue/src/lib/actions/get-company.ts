import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { sendinblueAuth } from '../..';

export const getCompany = createAction({
  auth: sendinblueAuth,
  name: 'get_company',
  displayName: 'Get Company',
  description: 'Retrieve a CRM company in Brevo by ID',
  audience: 'ai',
  aiMetadata: {
    description:
      'Reads a single Brevo (Sendinblue) CRM company by its ID. Requires the Brevo CRM/companies add-on on the account; accounts without it return a feature-unavailable error, which is expected. Resolve the company ID with List Companies. Idempotent read-only call.',
    idempotent: true,
  },
  props: {
    company_id: Property.ShortText({
      displayName: 'Company ID',
      description: 'ID of the company. Resolve it with List Companies.',
      required: true,
    }),
  },
  async run(context) {
    const { company_id } = context.propsValue;
    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.GET,
        url: `https://api.sendinblue.com/v3/companies/${encodeURIComponent(
          company_id
        )}`,
        headers: {
          'api-key': context.auth.secret_text,
        },
      });
      return response.body;
    } catch (error: any) {
      if (error.response?.status === 404) {
        throw new Error(
          `Brevo company "${company_id}" not found; resolve a valid ID with List Companies.`
        );
      }
      if (error.response?.status === 401) {
        throw new Error('Brevo authentication failed: check the project API key.');
      }
      throw error;
    }
  },
});
