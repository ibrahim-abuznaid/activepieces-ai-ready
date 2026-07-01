import { createAction, Property } from '@activepieces/pieces-framework';
import { AuthenticationType, HttpMethod, httpClient } from '@activepieces/pieces-common';
import { resendAuth } from '../..';
import { throwResendError } from '../common/errors';

const BASE_URL = 'https://api.resend.com';

export const aiGetContact = createAction({
  auth: resendAuth,
  name: 'resend_get_contact',
  displayName: 'Get Contact',
  description: 'Retrieve a contact by email address or contact ID.',
  audience: 'ai',
  aiMetadata: {
    description:
      'Looks up a single contact via the top-level contacts endpoint, where the identifier may be an EMAIL ADDRESS or a contact UUID. Pick this to turn an email you already have into the full contact record — it is the key way to resolve a contact without knowing its audience. Distinct from the audience-scoped contact actions (Create/Update/Delete Contact), which require an audience ID. Read-only and idempotent.',
    idempotent: true,
  },
  props: {
    id: Property.ShortText({
      displayName: 'Contact Email or ID',
      description:
        'An email address (e.g. "jane@example.com") OR a contact UUID. The top-level endpoint accepts either — do NOT pass an audience ID here.',
      required: true,
    }),
  },
  async run({ auth, propsValue }) {
    try {
      const response = await httpClient.sendRequest({
        method: HttpMethod.GET,
        url: `${BASE_URL}/contacts/${encodeURIComponent(propsValue.id)}`,
        authentication: { type: AuthenticationType.BEARER_TOKEN, token: auth.secret_text },
      });
      return response.body;
    } catch (error) {
      throwResendError(error, 'contact');
    }
  },
});
