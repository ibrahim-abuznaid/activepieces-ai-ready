import { createAction, Property } from '@activepieces/pieces-framework';
import {
  httpClient,
  HttpRequest,
  HttpMethod,
} from '@activepieces/pieces-common';
import { trelloCommon } from '../../common';
import { trelloAuth } from '../../..';
import { withAuthParams, rethrowTrelloError } from './ai-common';

// TIER-B (permission-gated): DELETE /1/boards/{idBoard}/members/{idMember}
// requires the connected user to be a board admin. On boards where the user is
// a normal member this returns a permission error — that is correct behavior,
// not a bug. Tier-2-test only against a board the connected account administers.
export const removeBoardMember = createAction({
  auth: trelloAuth,
  name: 'remove_board_member',
  displayName: 'Remove Board Member (Agent)',
  description: 'Remove a member from a Trello board.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Removes a member from a Trello board. This is permission-gated: the connected user must be an admin of the target board, otherwise it returns a permission error. Obtain board_id from List Boards and member_id from List Board Members. Removing an already-absent member converges to the same state, so it is idempotent.',
    idempotent: true,
  },
  props: {
    board_id: Property.ShortText({
      displayName: 'Board ID',
      description: 'The ID of the board. Obtain it from List Boards.',
      required: true,
    }),
    member_id: Property.ShortText({
      displayName: 'Member ID',
      description:
        'The member id to remove. Obtain it from List Board Members.',
      required: true,
    }),
  },

  async run(context) {
    try {
      const request: HttpRequest = {
        method: HttpMethod.DELETE,
        url: `${trelloCommon.baseUrl}boards/${context.propsValue['board_id']}/members/${context.propsValue['member_id']}`,
        headers: { Accept: 'application/json' },
        queryParams: withAuthParams(context.auth),
      };
      const response = await httpClient.sendRequest(request);
      return response.body;
    } catch (error: any) {
      rethrowTrelloError(
        error,
        'Board or member not found. Verify the board_id and member_id (resolve via List Boards / List Board Members).'
      );
    }
  },
});
