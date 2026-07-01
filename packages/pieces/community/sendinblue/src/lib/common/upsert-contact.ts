import { httpClient, HttpMethod } from '@activepieces/pieces-common';

export interface UpsertContactInput {
  email: string;
  ext_id?: string;
  attributes?: unknown;
  email_blacklisted?: boolean;
  sms_blacklisted?: boolean;
  list_ids?: unknown[];
  smtp_blacklist_sender?: boolean;
}

/**
 * Shared run() body for the contact upsert (POST /v3/contacts with
 * updateEnabled:true, then GET /v3/contacts/{email}). Reused verbatim by both
 * the human action `create_or_update_contact` and the agent twin `upsert_contact`.
 */
export async function runUpsertContact(input: UpsertContactInput, apiKey: string) {
  let listIds: number[] = [];
  if (input.list_ids) {
    listIds = input.list_ids.map((listId) => {
      return parseInt(listId as unknown as string);
    });
  }
  const contact = {
    email: input.email,
    ext_id: input.ext_id,
    attributes: input.attributes,
    emailBlacklisted: input.email_blacklisted,
    smsBlacklisted: input.sms_blacklisted,
    listIds: listIds,
    smtpBlacklistSender: input.smtp_blacklist_sender,
    updateEnabled: true,
  };
  const identifier = input.email;

  // filter out undefined values
  const body = Object.fromEntries(
    Object.entries(contact).filter(([_, value]) => Boolean(value))
  );

  const updateResponse = await httpClient.sendRequest({
    method: HttpMethod.POST,
    url: `https://api.sendinblue.com/v3/contacts`,
    body,
    headers: {
      'api-key': apiKey,
    },
  });
  console.debug('Contact update response', updateResponse);

  const contactResponse = await httpClient.sendRequest({
    method: HttpMethod.GET,
    url: `https://api.sendinblue.com/v3/contacts/${encodeURI(identifier)}`,
    headers: {
      'api-key': apiKey,
    },
  });
  return contactResponse.body;
}
