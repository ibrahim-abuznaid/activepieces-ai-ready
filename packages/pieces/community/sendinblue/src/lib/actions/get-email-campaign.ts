import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { sendinblueAuth } from '../..';

export const getEmailCampaign = createAction({
  auth: sendinblueAuth,
  name: 'get_email_campaign',
  displayName: 'Get Email Campaign',
  description: 'Retrieve a single Brevo email campaign by ID',
  audience: 'ai',
  aiMetadata: {
    description:
      'Reads a single Brevo (Sendinblue) email campaign by its numeric ID, returning its settings and (optionally) aggregate statistics. Resolve the campaign ID with List Email Campaigns. Idempotent read-only call.',
    idempotent: true,
  },
  props: {
    campaign_id: Property.Number({
      displayName: 'Campaign ID',
      description:
        'Numeric ID of the email campaign. Resolve it with List Email Campaigns.',
      required: true,
    }),
  },
  async run(context) {
    const { campaign_id } = context.propsValue;
    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.GET,
        url: `https://api.sendinblue.com/v3/emailCampaigns/${campaign_id}`,
        headers: {
          'api-key': context.auth.secret_text,
        },
      });
      return response.body;
    } catch (error: any) {
      if (error.response?.status === 404) {
        throw new Error(
          `Brevo email campaign ${campaign_id} not found; resolve a valid ID with List Email Campaigns.`
        );
      }
      if (error.response?.status === 401) {
        throw new Error('Brevo authentication failed: check the project API key.');
      }
      throw error;
    }
  },
});
