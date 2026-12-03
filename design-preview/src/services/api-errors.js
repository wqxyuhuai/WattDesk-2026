export const API_ERROR_CODES = Object.freeze({
  SESSION_EXPIRED: '0202',
  REQUEST_ABORTED: 'REQUEST_ABORTED',
  REQUEST_TIMEOUT: 'REQUEST_TIMEOUT',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
  HTTP_ERROR: 'HTTP_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR',
});

export class WattDeskApiError extends Error {
  constructor(message, {
    code = 'API_ERROR',
    status = 0,
    kind = 'api',
    details = null,
    cause = null,
  } = {}) {
    super(message || 'WattDesk API request failed', cause ? {cause} : undefined);
    this.name = 'WattDeskApiError';
    this.code = code;
    this.status = status;
    this.kind = kind;
    this.details = details;
  }
}

export function isSessionExpired(errorOrPayload) {
  return Boolean(errorOrPayload && (
    errorOrPayload.code === API_ERROR_CODES.SESSION_EXPIRED ||
    errorOrPayload.code === Number(API_ERROR_CODES.SESSION_EXPIRED)
  ));
}

export function apiUserMessage(error) {
  if (!error) return 'The data service is unavailable.';
  if (error.kind === 'timeout') return 'The data service did not respond in time.';
  if (error.kind === 'abort') return 'The request was cancelled.';
  if (error.kind === 'auth') return 'Your session has expired. Please sign in again.';
  if (error.kind === 'permission') return 'You do not have permission to view this data.';
  if (error.kind === 'network') return 'The data service could not be reached.';
  return error.message || 'The data service is unavailable.';
}
