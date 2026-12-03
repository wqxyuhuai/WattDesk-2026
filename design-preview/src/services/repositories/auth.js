import {WattDeskApiError} from '../api-errors.js';
import {
  uploadAvatarFile,
  uploadAvatarThroughLocalProxy,
} from '../plant-picture-upload.js';

function requireClient(client) {
  if (!client) {
    throw new WattDeskApiError(
      'The WattDesk test API is not available in this preview.',
      {code: 'AUTH_API_UNAVAILABLE', kind: 'configuration'},
    );
  }
  return client;
}

export function createAuthRepository({client = null} = {}) {
  return Object.freeze({
    enabled: Boolean(client),
    login: (username, password) => requireClient(client).login(username, password),
    getCurrentUser: () => requireClient(client).getCurrentUser(),
    updateCurrentUser: payload => requireClient(client).put('/user/current', payload),
    updatePassword: payload => requireClient(client).put('/user/password', payload),
    logout: () => requireClient(client).get('/logout'),
    async uploadAvatar(file) {
      const credentials = await requireClient(client).get('/oss/token');
      const localPreview =
        globalThis.location?.hostname === '127.0.0.1' ||
        globalThis.location?.hostname === 'localhost' ||
        globalThis.location?.hostname === '::1';
      return localPreview
        ? uploadAvatarThroughLocalProxy({file, credentials})
        : uploadAvatarFile({file, credentials});
    },
    getCountries: () => requireClient(client).get('/countryMap/list', {
      skipBootstrap: true,
      retryAuth: false,
    }),
    lookupCompany: code => requireClient(client).get(
      `/company/queryByCode/${encodeURIComponent(String(code).trim())}`,
      {skipBootstrap: true, retryAuth: false},
    ),
    sendResetCode: email => requireClient(client).post(
      '/user/password/reset/sendVerifyCode',
      {email, type: 1},
      {skipBootstrap: true, retryAuth: false},
    ),
    resetPassword: ({email, code, newPassword}) => requireClient(client).put(
      '/user/password/reset',
      {email, code, newPassword},
      {skipBootstrap: true, retryAuth: false},
    ),
    registerPrivate: payload => requireClient(client).post(
      '/user/end/register',
      payload,
      {skipBootstrap: true, retryAuth: false},
    ),
    registerOrganization: payload => requireClient(client).post(
      '/company/register',
      payload,
      {skipBootstrap: true, retryAuth: false},
    ),
    recordPolicyRead: payload => requireClient(client).post(
      '/term/record',
      payload,
      {skipBootstrap: true, retryAuth: false},
    ),
    clearSession: () => client?.clearSession?.(),
  });
}
