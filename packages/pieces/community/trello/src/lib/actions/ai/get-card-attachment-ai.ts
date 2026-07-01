import { createAction, Property } from '@activepieces/pieces-framework';
import {
  httpClient,
  HttpRequest,
  HttpMethod,
} from '@activepieces/pieces-common';
import { trelloCommon } from '../../common';
import { trelloAuth } from '../../..';

export const getCardAttachmentAi = createAction({
  auth: trelloAuth,
  name: 'get_card_attachment_ai',
  displayName: 'Get Card Attachment (Agent)',
  description: 'Get one specific attachment on a Trello card.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Retrieves the details of one specific attachment on a Trello card, identified by both card_id and attachment_id. Obtain card_id from Search Cards and attachment_id from List Card Attachments. Read-only and idempotent.',
    idempotent: true,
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
        'The ID of the attachment to retrieve. Obtain it from List Card Attachments.',
      required: true,
    }),
  },

  async run(context) {
    try {
      const request: HttpRequest = {
        method: HttpMethod.GET,
        url:
          `${trelloCommon.baseUrl}cards/${context.propsValue['card_id']}/attachments/${context.propsValue['attachment_id']}` +
          `?key=` +
          context.auth.username +
          `&token=` +
          context.auth.password,
        headers: {
          Accept: 'application/json',
        },
      };
      const response = await httpClient.sendRequest(request);
      return response.body;
    } catch (error: any) {
      const status = error?.response?.status;
      if (status === 401 || status === 403) {
        throw new Error(
          'Permission denied reading the attachment. Check the connection token and your access to the board.'
        );
      }
      if (status === 404) {
        throw new Error(
          'Attachment or card not found. Verify the card_id and attachment_id (resolve via List Card Attachments).'
        );
      }
      if (status === 429) {
        throw new Error('Trello rate limit exceeded. Retry after a short delay.');
      }
      throw error;
    }
  },
});
