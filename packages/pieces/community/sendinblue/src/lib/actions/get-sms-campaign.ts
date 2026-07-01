import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { sendinblueAuth } from '../..';

export const getSmsCampaign = createAction({
  auth: sendinblueAuth,
  name: 'get_sms_campaign',
  displayName: 'Get SMS Campaign',
  description: 'Retrieve a single Brevo SMS campaign by ID',
  audience: 'ai',
  aiMetadata: {
    description:
      'Reads a single Brevo (Sendinblue) SMS campaign by its numeric ID. Requires the SMS module on the account; accounts without it return a feature-unavailable error, which is expected. Resolve the campaign ID with List SMS Campaigns. Idempotent read-only call.',
    idempotent: true,
  },
  props: {
    campaign_id: Property.Number({
      displayName: 'Campaign ID',
      description:
        'Numeric ID of the SMS campaign. Resolve it with List SMS Campaigns.',
      required: true,
    }),
  },
  async run(context) {
    const { campaign_id } = context.propsValue;
    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.GET,
        url: `https://api.sendinblue.com/v3/smsCampaigns/${campaign_id}`,
        headers: {
          'api-key': context.auth.secret_text,
        },
      });
      return response.body;
    } catch (error: any) {
      if (error.response?.status === 404) {
        throw new Error(
          `Brevo SMS campaign ${campaign_id} not found; resolve a valid ID with List SMS Campaigns.`
        );
      }
      if (error.response?.status === 401) {
        throw new Error('Brevo authentication failed: check the project API key.');
      }
      throw error;
    }
  },
});
