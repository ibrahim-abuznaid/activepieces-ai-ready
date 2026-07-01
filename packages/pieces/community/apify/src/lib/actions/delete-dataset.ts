import { createAction, Property } from '@activepieces/pieces-framework';
import { apifyAuth } from '../..';
import { createApifyClient } from '../common';

export const apifyDeleteDataset = createAction({
  name: 'apify_delete_dataset',
  auth: apifyAuth,
  displayName: 'Delete Dataset',
  description: 'Permanently deletes an Apify dataset by dataset ID.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Permanently delete one dataset by its dataset ID. DESTRUCTIVE and irreversible — the dataset and all its items are removed; only call this for cleanup with explicit intent, never to "clear" a dataset you still need. Obtain the dataset ID from List Datasets. Not idempotent — deleting an already-deleted dataset errors.',
    idempotent: false,
  },
  props: {
    datasetId: Property.ShortText({
      displayName: 'Dataset ID',
      description:
        'The ID of the dataset to permanently delete. Obtain it from List Datasets. This cannot be undone.',
      required: true,
    }),
  },
  async run(context) {
    const apifyToken = context.auth.props.apikey;
    const { datasetId } = context.propsValue;

    const client = createApifyClient(apifyToken);

    try {
      await client.dataset(datasetId).delete();
      return {
        success: true,
        datasetId,
      };
    } catch (error: any) {
      if (error.statusCode === 403) {
        throw new Error(`Permission denied deleting dataset "${datasetId}".`);
      }
      if (error.statusCode === 404) {
        throw new Error(
          `Dataset "${datasetId}" not found (it may already be deleted).`
        );
      }
      if (error.statusCode === 429) {
        throw new Error('Apify rate limit exceeded. Retry after a short delay.');
      }
      throw new Error(`Failed to delete dataset: ${error.message || error}`);
    }
  },
});
