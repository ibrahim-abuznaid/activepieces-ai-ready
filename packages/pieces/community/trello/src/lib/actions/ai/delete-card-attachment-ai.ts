import { createAction, Property } from '@activepieces/pieces-framework';
import {
  httpClient,
  HttpRequest,
  HttpMethod,
} from '@activepieces/pieces-common';
import { trelloCommon } from '../../common';
import { trelloAuth } from '../../..';

export const deleteCardAttachmentAi = createAction({
  auth: trelloAuth,
  name: 'delete_card_attachment_ai',
  displayName: 'Delete Card Attachment (Agent)',
  description: 'Remove an attachment from a Trello card.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Permanently removes a specific attachment from a Trello card, identified by both card_id and attachment_id. Obtain card_id from Search Cards and attachment_id from List Card Attachments. Deleting the same attachment again returns an error once it no longer exists, so it is not idempotent.',
    idempotent: false,
  },
  props: {
    card_id: Property.ShortText({
      displayName: 'Card ID',
      description: 'The ID of the card. Obtain it from Search Cards.',
      required: true,
    }),
    attachment_id: Property.ShortText({
      displayName: 'Attachment ID',
      description:
        'The ID of the attachment to delete. Obtain it from List Card Attachments.',
      required: true,
    }),
  },

  async run(context) {
    try {
      const request: HttpRequest = {
        method: HttpMethod.DELETE,
        url:
          `${trelloCommon.baseUrl}cards/${context.propsValue['card_id']}/attachments/${context.propsValue['attachment_id']}` +
          `?key=` +
          context.auth.username +
          `&token=` +
          context.auth.password,
        headers: {
          Accept: 'application/json',
        },
        queryParams: {},
      };
      const response = await httpClient.sendRequest(request);
      return response.body;
    } catch (error: any) {
      const status = error?.response?.status;
      if (status === 401 || status === 403) {
        throw new Error(
          'Permission denied deleting the attachment. Check the connection token and your write access.'
        );
      }
      if (status === 404) {
        throw new Error(
          'Attachment or card not found (it may already be deleted). Verify the card_id and attachment_id.'
        );
      }
      if (status === 429) {
        throw new Error('Trello rate limit exceeded. Retry after a short delay.');
      }
      throw error;
    }
  },
});
