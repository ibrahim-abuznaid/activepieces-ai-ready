import { createPiece, PieceAuth } from '@activepieces/pieces-framework';
import {
  AuthenticationType,
  createCustomApiCallAction,
  HttpError,
  HttpMethod,
  httpClient,
} from '@activepieces/pieces-common';
import { PieceCategory } from '@activepieces/pieces-framework';
import { sendEmail } from './lib/actions/send-email';
import { sendBatchEmails } from './lib/actions/send-batch-emails.action';
import { createContact } from './lib/actions/create-contact.action';
import { updateContact } from './lib/actions/update-contact.action';
import { deleteContact } from './lib/actions/delete-contact.action';
import { listContacts } from './lib/actions/list-contacts.action';
import { getEmailStatus } from './lib/actions/get-email-status.action';
import { listEmails } from './lib/actions/list-emails.action';
import { cancelScheduledEmail } from './lib/actions/cancel-scheduled-email.action';
import { rescheduleEmail } from './lib/actions/reschedule-email.action';
import { listDomains } from './lib/actions/list-domains.action';
import { createDomain } from './lib/actions/create-domain.action';
import { deleteDomain } from './lib/actions/delete-domain.action';
import { verifyDomain } from './lib/actions/verify-domain.action';
import { listAudiences } from './lib/actions/list-audiences.action';
import { createAudience } from './lib/actions/create-audience.action';
import { deleteAudience } from './lib/actions/delete-audience.action';
import { listBroadcasts } from './lib/actions/list-broadcasts.action';
import { createBroadcast } from './lib/actions/create-broadcast.action';
import { sendBroadcast } from './lib/actions/send-broadcast.action';
import { deleteBroadcast } from './lib/actions/delete-broadcast.action';
import { emailBounced } from './lib/triggers/email-bounced.trigger';
// audience:'ai' atomics
import { aiSendEmail } from './lib/actions/ai-send-email.action';
import { aiSendBatchEmails } from './lib/actions/ai-send-batch-emails.action';
import { aiGetEmail } from './lib/actions/ai-get-email.action';
import { aiRescheduleEmail } from './lib/actions/ai-reschedule-email.action';
import { aiCancelScheduledEmail } from './lib/actions/ai-cancel-scheduled-email.action';
import { aiListEmails } from './lib/actions/ai-list-emails.action';
import { aiListReceivedEmails } from './lib/actions/ai-list-received-emails.action';
import { aiListEmailAttachments } from './lib/actions/ai-list-email-attachments.action';
import { aiGetEmailAttachment } from './lib/actions/ai-get-email-attachment.action';
import { aiCreateContact } from './lib/actions/ai-create-contact.action';
import { aiGetContact } from './lib/actions/ai-get-contact.action';
import { aiUpdateContact } from './lib/actions/ai-update-contact.action';
import { aiDeleteContact } from './lib/actions/ai-delete-contact.action';
import { aiListContacts } from './lib/actions/ai-list-contacts.action';
import { aiCreateAudience } from './lib/actions/ai-create-audience.action';
import { aiGetAudience } from './lib/actions/ai-get-audience.action';
import { aiListAudiences } from './lib/actions/ai-list-audiences.action';
import { aiDeleteAudience } from './lib/actions/ai-delete-audience.action';
import { aiCreateDomain } from './lib/actions/ai-create-domain.action';
import { aiGetDomain } from './lib/actions/ai-get-domain.action';
import { aiUpdateDomain } from './lib/actions/ai-update-domain.action';
import { aiVerifyDomain } from './lib/actions/ai-verify-domain.action';
import { aiDeleteDomain } from './lib/actions/ai-delete-domain.action';
import { aiListDomains } from './lib/actions/ai-list-domains.action';
import { aiListBroadcasts } from './lib/actions/ai-list-broadcasts.action';
import { aiUpdateBroadcast } from './lib/actions/ai-update-broadcast.action';
import { aiDeleteBroadcast } from './lib/actions/ai-delete-broadcast.action';
import { aiCreateTemplate } from './lib/actions/ai-create-template.action';
import { aiGetTemplate } from './lib/actions/ai-get-template.action';
import { aiListTemplates } from './lib/actions/ai-list-templates.action';
import { aiUpdateTemplate } from './lib/actions/ai-update-template.action';
import { aiDeleteTemplate } from './lib/actions/ai-delete-template.action';
import { aiPublishTemplate } from './lib/actions/ai-publish-template.action';
import { aiListSegments } from './lib/actions/ai-list-segments.action';
import { aiGetSegment } from './lib/actions/ai-get-segment.action';
import { aiDeleteSegment } from './lib/actions/ai-delete-segment.action';

const BASE_URL = 'https://api.resend.com';

export const resendAuth = PieceAuth.SecretText({
  displayName: 'API Key',
  description: `To get your API key:
1. Log in to your [Resend dashboard](https://resend.com/overview)
2. Go to **API Keys** in the left sidebar
3. Click **Create API Key**, give it a name, and copy the key`,
  required: true,
  validate: async ({ auth }) => {
    try {
      await httpClient.sendRequest({
        method: HttpMethod.GET,
        url: `${BASE_URL}/api-keys`,
        authentication: {
          type: AuthenticationType.BEARER_TOKEN,
          token: auth,
        },
      });
      return { valid: true };
    } catch (error) {
      // A restricted (send-only) key returns 401 with name 'restricted_api_key' — it is valid
      if (error instanceof HttpError) {
        const body = error.response.body;
        if (typeof body === 'object' && body !== null && 'name' in body && body.name === 'restricted_api_key') {
          return { valid: true };
        }
      }
      return { valid: false, error: 'Invalid API key. Please check your Resend API key.' };
    }
  },
});

export const resend = createPiece({
  displayName: 'Resend',
  description: 'The email API for developers',
  auth: resendAuth,
  minimumSupportedRelease: '0.36.1',
  logoUrl: 'https://cdn.activepieces.com/pieces/resend.png',
  categories: [PieceCategory.COMMUNICATION],
  authors: ['Tosh94'],
  actions: [
    sendEmail,
    sendBatchEmails,
    getEmailStatus,
    listEmails,
    cancelScheduledEmail,
    rescheduleEmail,
    createContact,
    updateContact,
    deleteContact,
    listContacts,
    listDomains,
    createDomain,
    deleteDomain,
    verifyDomain,
    listAudiences,
    createAudience,
    deleteAudience,
    listBroadcasts,
    createBroadcast,
    sendBroadcast,
    deleteBroadcast,
    // audience:'ai' atomics
    aiSendEmail,
    aiSendBatchEmails,
    aiGetEmail,
    aiRescheduleEmail,
    aiCancelScheduledEmail,
    aiListEmails,
    aiListReceivedEmails,
    aiListEmailAttachments,
    aiGetEmailAttachment,
    aiCreateContact,
    aiGetContact,
    aiUpdateContact,
    aiDeleteContact,
    aiListContacts,
    aiCreateAudience,
    aiGetAudience,
    aiListAudiences,
    aiDeleteAudience,
    aiCreateDomain,
    aiGetDomain,
    aiUpdateDomain,
    aiVerifyDomain,
    aiDeleteDomain,
    aiListDomains,
    aiListBroadcasts,
    aiUpdateBroadcast,
    aiDeleteBroadcast,
    aiCreateTemplate,
    aiGetTemplate,
    aiListTemplates,
    aiUpdateTemplate,
    aiDeleteTemplate,
    aiPublishTemplate,
    aiListSegments,
    aiGetSegment,
    aiDeleteSegment,
    createCustomApiCallAction({
      baseUrl: () => BASE_URL,
      auth: resendAuth,
      authMapping: async (auth) => ({
        Authorization: `Bearer ${(auth as { secret_text: string }).secret_text}`,
      }),
    }),
  ],
  triggers: [emailBounced],
});
