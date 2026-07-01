import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { sendinblueAuth } from '../..';

export const listEmailTemplates = createAction({
  auth: sendinblueAuth,
  name: 'list_email_templates',
  displayName: 'List Email Templates',
  description: 'List Brevo transactional email templates',
  audience: 'ai',
  aiMetadata: {
    description:
      'Returns the transactional email templates on the Brevo (Sendinblue) account, optionally filtered to active or inactive. Use this to resolve the template ID that Send Transactional Email can reference. Idempotent read-only call.',
    idempotent: true,
  },
  props: {
    template_status: Property.Checkbox({
      displayName: 'Active Only',
      description: 'When enabled, return only active templates. Leave unset to return all.',
      required: false,
    }),
    limit: Property.Number({
      displayName: 'Limit',
      description: 'Number of templates per page (max 1000). Defaults to 50.',
      required: false,
      defaultValue: 50,
    }),
    offset: Property.Number({
      displayName: 'Offset',
      description: 'Index of the first template to return (for pagination). Defaults to 0.',
      required: false,
      defaultValue: 0,
    }),
  },
  async run(context) {
    const { template_status, limit, offset } = context.propsValue;
    try {
      const queryParams: Record<string, string> = {};
      if (template_status != null) queryParams['templateStatus'] = String(template_status);
      if (limit != null) queryParams['limit'] = String(limit);
      if (offset != null) queryParams['offset'] = String(offset);
      const response = await httpClient.sendRequest<{
        templates: unknown[];
        count: number;
      }>({
        method: HttpMethod.GET,
        url: `https://api.sendinblue.com/v3/smtp/templates`,
        queryParams,
        headers: {
          'api-key': context.auth.secret_text,
        },
      });
      return {
        templates: response.body.templates ?? [],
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
