import { createAction, Property } from '@activepieces/pieces-framework';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';
import { firecrawlAuth } from '../auth';
import { FIRECRAWL_API_BASE_URL } from '../common/common';

export const getExtractResults = createAction({
  auth: firecrawlAuth,
  name: 'get_extract_results',
  displayName: 'Get Extract Results',
  description: 'Get the status and result of an extract job by its ID.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Looks up the status and structured result of an extract job by its ID. Pick this to fetch an extraction that exceeded the inline timeout of Extract Data (which otherwise waits and returns the result directly). Read-only, so repeating the call is safe. Note: Firecrawl is deprecating /v2/extract in favor of the agent endpoint.',
    idempotent: true,
  },
  props: {
    jobId: Property.ShortText({
      displayName: 'Extract Job ID',
      description: 'The ID of the extract job to check. Obtain it from a long-running Extract Data job.',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.GET,
        url: `${FIRECRAWL_API_BASE_URL}/extract/${propsValue.jobId}`,
        headers: {
          'Authorization': `Bearer ${auth.secret_text}`,
        },
      });
      return response.body;
    } catch (error: any) {
      const status = error?.response?.status;
      if (status === 403) {
        throw new Error('Firecrawl denied the request (403): this extract job is not accessible with your API key.');
      }
      if (status === 404) {
        throw new Error('Extract job not found (404): the job ID does not exist or has expired.');
      }
      if (status === 429) {
        throw new Error('Firecrawl rate limit reached (429): slow down requests or upgrade your plan, then retry.');
      }
      throw error;
    }
  },
});
