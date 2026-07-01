import { createAction, Property } from '@activepieces/pieces-framework';
import {
  httpClient,
  HttpRequest,
  HttpMethod,
  QueryParams,
} from '@activepieces/pieces-common';
import { trelloCommon } from '../../common';
import { trelloAuth } from '../../..';

export const addCardAttachmentAi = createAction({
  auth: trelloAuth,
  name: 'add_card_attachment_ai',
  displayName: 'Add Card Attachment (Agent)',
  description: 'Upload a file as an attachment to a Trello card.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Uploads a file as an attachment to a Trello card identified by card_id, optionally naming it, setting its MIME type, and using it as the card cover. Obtain card_id from Search Cards. Each call adds a new attachment, so it is not idempotent.',
    idempotent: false,
  },
  props: {
    card_id: Property.ShortText({
      displayName: 'Card ID',
      description:
        'The ID of the card to add the attachment to. Obtain it from Search Cards.',
      required: true,
    }),
    attachment: Property.File({
      displayName: 'Attachment File',
      required: true,
    }),
    name: Property.ShortText({
      displayName: 'Attachment Name',
      required: false,
    }),
    mime_type: Property.ShortText({
      displayName: 'MIME Type',
      required: false,
    }),
    set_cover: Property.Checkbox({
      displayName: 'Set as Cover',
      description: 'Set this attachment as the card cover.',
      required: false,
    }),
  },

  async run(context) {
    const attachment = context.propsValue.attachment;
    const qs: QueryParams = {};

    // Use the global (WHATWG) FormData + Blob so native fetch sets a correct
    // Content-Length. The node `form-data` package streams the body with
    // chunked transfer-encoding, which Trello's attachment endpoint rejects
    // with 400 "Error parsing body".
    const formData = new FormData();
    formData.append(
      'file',
      new Blob([attachment.data]),
      attachment.filename
    );

    if (context.propsValue['name']) {
      qs['name'] = context.propsValue['name'];
    }
    if (context.propsValue['mime_type']) {
      qs['mimeType'] = context.propsValue['mime_type'];
    }
    if (context.propsValue['set_cover']) {
      qs['setCover'] = context.propsValue['set_cover'] ? 'true' : 'false';
    }

    try {
      const request: HttpRequest = {
        method: HttpMethod.POST,
        url:
          `${trelloCommon.baseUrl}cards/${context.propsValue['card_id']}/attachments` +
          `?key=` +
          context.auth.username +
          `&token=` +
          context.auth.password,
        headers: {
          Accept: 'application/json',
        },
        body: formData,
        queryParams: qs,
      };
      const response = await httpClient.sendRequest(request);
      return response.body;
    } catch (error: any) {
      const status = error?.response?.status;
      if (status === 401 || status === 403) {
        throw new Error(
          'Permission denied adding the attachment. Check the connection token and your write access.'
        );
      }
      if (status === 404) {
        throw new Error(
          'Card not found. Verify the card_id (resolve it via Search Cards).'
        );
      }
      if (status === 429) {
        throw new Error('Trello rate limit exceeded. Retry after a short delay.');
      }
      throw error;
    }
  },
});
