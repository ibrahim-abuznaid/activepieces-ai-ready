import { HttpError } from '@activepieces/pieces-common';

/**
 * Maps a Resend HTTP error to an agent-friendly message with per-status guidance,
 * then rethrows. `resource` is a short label used in the 404 message
 * (e.g. 'email', 'contact', 'domain').
 */
export function throwResendError(error: unknown, resource: string): never {
  if (error instanceof HttpError) {
    const status = error.response.status;
    if (status === 403) {
      throw new Error(
        `Permission denied (403). The API key is restricted or lacks access to this ${resource}; use a Full-access key.`
      );
    }
    if (status === 404) {
      throw new Error(
        `${resource} not found (404). Check the id is correct (resolve it via the matching List action).`
      );
    }
    if (status === 422) {
      throw new Error(
        `Invalid request (422). Check the supplied ${resource} fields and ids.`
      );
    }
    if (status === 429) {
      throw new Error('Rate limit exceeded (429). Retry after a short delay.');
    }
  }
  throw error;
}
