import { createCustomApiCallAction } from '@activepieces/pieces-common';
import { PieceAuth, createPiece } from '@activepieces/pieces-framework';
import { PieceCategory } from '@activepieces/pieces-framework';
import { createOrUpdateContact } from './lib/actions/create-or-update-contact';
import { upsertContact } from './lib/actions/upsert-contact';
import { getContact } from './lib/actions/get-contact';
import { deleteContact } from './lib/actions/delete-contact';
import { listContacts } from './lib/actions/list-contacts';
import { listContactLists } from './lib/actions/list-contact-lists';
import { createContactList } from './lib/actions/create-contact-list';
import { addContactsToList } from './lib/actions/add-contacts-to-list';
import { removeContactsFromList } from './lib/actions/remove-contacts-from-list';
import { sendTransactionalEmail } from './lib/actions/send-transactional-email';
import { sendTransactionalSms } from './lib/actions/send-transactional-sms';
import { listSenders } from './lib/actions/list-senders';
import { listEmailTemplates } from './lib/actions/list-email-templates';
import { listEmailCampaigns } from './lib/actions/list-email-campaigns';
import { getEmailCampaign } from './lib/actions/get-email-campaign';
import { listSmsCampaigns } from './lib/actions/list-sms-campaigns';
import { getSmsCampaign } from './lib/actions/get-sms-campaign';
import { createCompany } from './lib/actions/create-company';
import { getCompany } from './lib/actions/get-company';
import { listCompanies } from './lib/actions/list-companies';
import { listFolders } from './lib/actions/list-folders';

export const sendinblueAuth = PieceAuth.SecretText({
  displayName: 'Project API key',
  description: 'Your project API key',
  required: true,
});

export const sendinblue = createPiece({
  displayName: 'Brevo',
  description:
    'Formerly Sendinblue, is a SaaS solution for relationship marketing',
  minimumSupportedRelease: '0.30.0',
  logoUrl: 'https://cdn.activepieces.com/pieces/brevo.png',
  authors: ["kanarelo","BLaidzX","Salem-Alaa","kishanprmr","MoShizzle","khaledmashaly","abuaboud"],
  categories: [PieceCategory.MARKETING],
  auth: sendinblueAuth,
  actions: [
    createOrUpdateContact,
    upsertContact,
    getContact,
    deleteContact,
    listContacts,
    listContactLists,
    createContactList,
    addContactsToList,
    removeContactsFromList,
    sendTransactionalEmail,
    sendTransactionalSms,
    listSenders,
    listEmailTemplates,
    listEmailCampaigns,
    getEmailCampaign,
    listSmsCampaigns,
    getSmsCampaign,
    createCompany,
    getCompany,
    listCompanies,
    listFolders,
    createCustomApiCallAction({
      baseUrl: () => 'https://api.sendinblue.com/v3',
      auth: sendinblueAuth,
      authMapping: async (auth) => ({
        'api-key': auth.secret_text,
      }),
    }),
  ],
  triggers: [],
});
