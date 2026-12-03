import {
  API_ERROR_CODES,
  WattDeskApiError,
  isSessionExpired,
} from './api-errors.js';
import {readApiConfig} from './api-config.js';
import {apiSession} from './auth-session.js';

function isEnvelope(value) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value) &&
    Object.prototype.hasOwnProperty.call(value, 'code'));
}

function appendQuery(url, query) {
  if (!query) return url;
  const values = query instanceof URLSearchParams
    ? query
    : new URLSearchParams(
      Object.entries(query).flatMap(([key, value]) => {
        if (value === undefined || value === null || value === '') return [];
        if (Array.isArray(value)) return value.map(item => [key, String(item)]);
        return [[key, String(value)]];
      }),
    );
  for (const [key, value] of values) url.searchParams.append(key, value);
  return url;
}

function endpointURL(config, path, query) {
  const base = config.apiBase.endsWith('/') ? config.apiBase : `${config.apiBase}/`;
  const relativePath = String(path || '').replace(/^\/+/, '');
  const origin = globalThis.location?.origin || 'http://127.0.0.1';
  const url = new URL(`${base}${relativePath}`, origin);
  return appendQuery(url, query);
}

function requestHeaders(config, tokens, locale, headers) {
  const values = {
    Accept: 'application/json',
    Platform: 'web',
    apps: 'DESK',
    'Accept-Language': locale,
    ...headers,
  };
  if (tokens?.accessToken) values['Access-Token'] = tokens.accessToken;
  if (tokens?.refreshToken) values['Refresh-Token'] = tokens.refreshToken;
  return values;
}

function classifyStatus(status, payload) {
  if (payload?.code === API_ERROR_CODES.SESSION_EXPIRED) return 'auth';
  if (status === 401) return 'auth';
  if (status === 403) return 'permission';
  return 'http';
}

function canRestoreLocalTestSession(config, locationRef) {
  const hostname = locationRef?.hostname;
  return config?.source === 'test' &&
    (hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '::1');
}

function filenameFromDisposition(disposition, fallback) {
  const value = String(disposition || '');
  const utf8 = value.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8?.[1]) {
    try {
      return decodeURIComponent(utf8[1]);
    } catch {
      return utf8[1];
    }
  }
  const plain = value.match(/filename="?([^";]+)"?/i);
  return plain?.[1] || fallback;
}

export function createApiClient({
  config = readApiConfig(),
  session = apiSession,
  fetchImpl = globalThis.fetch,
  locale = 'en-US',
  locationRef = globalThis.location,
} = {}) {
  if (!config.live) {
    throw new WattDeskApiError('API client is disabled while the stub data source is active.', {
      code: 'API_STUB_MODE',
      kind: 'configuration',
    });
  }
  if (typeof fetchImpl !== 'function') {
    throw new WattDeskApiError('This browser does not support the API transport.', {
      code: 'API_FETCH_UNAVAILABLE',
      kind: 'configuration',
    });
  }

  let refreshPromise = null;
  let bootstrapPromise = null;
  let bootstrapUnavailable = false;

  async function ensureDevSession() {
    if (session.hasSession()) return true;
    if (bootstrapUnavailable || !canRestoreLocalTestSession(config, locationRef)) return false;
    if (bootstrapPromise) return bootstrapPromise;
    bootstrapPromise = (async () => {
      try {
        const response = await fetchImpl('/dev/api-session', {
          method: 'POST',
          headers: {Accept: 'application/json'},
          credentials: 'same-origin',
          cache: 'no-store',
        });
        if (!response.ok) {
          bootstrapUnavailable = true;
          return false;
        }
        const tokens = await response.json();
        if (!tokens?.accessToken) {
          bootstrapUnavailable = true;
          return false;
        }
        session.setTokens(tokens);
        return true;
      } catch {
        bootstrapUnavailable = true;
        return false;
      } finally {
        bootstrapPromise = null;
      }
    })();
    return bootstrapPromise;
  }

  async function parseResponse(response) {
    const contentType = response.headers?.get?.('content-type') || '';
    const text = typeof response.text === 'function' ? await response.text() : '';
    if (!text) return null;
    if (contentType.includes('json') || /^[\s]*[\[{]/.test(text)) {
      try {
        return JSON.parse(text);
      } catch {
        throw new WattDeskApiError('The data service returned invalid JSON.', {
          code: API_ERROR_CODES.INVALID_RESPONSE,
          status: response.status,
          kind: 'protocol',
          details: text.slice(0, 240),
        });
      }
    }
    return text;
  }

  function unwrap(payload, {status = 0, path = ''} = {}) {
    if (!isEnvelope(payload)) {
      if (status >= 400) {
        throw new WattDeskApiError(`API ${path} failed with HTTP ${status}.`, {
          code: API_ERROR_CODES.HTTP_ERROR,
          status,
          kind: classifyStatus(status, payload),
          details: payload,
        });
      }
      return payload;
    }

    const code = String(payload.code);
    if (code === '0000') return payload.data;

    throw new WattDeskApiError(payload.msg || `API ${path} failed.`, {
      code,
      status,
      kind: classifyStatus(status, payload),
      details: payload,
    });
  }

  async function perform(path, {
    method = 'GET',
    body,
    query,
    headers = {},
    signal,
    retryAuth = true,
    skipBootstrap = false,
    responseType = 'json',
  } = {}) {
    if (!session.hasSession() &&
      !skipBootstrap &&
      path !== '/login' &&
      path !== '/refreshToken' &&
      path !== '/dev/api-session') {
      await ensureDevSession();
    }
    const normalizedMethod = String(method).toUpperCase();
    const url = endpointURL(config, path, query);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort('timeout'), config.timeoutMs);
    const onAbort = () => controller.abort(signal.reason);
    signal?.addEventListener?.('abort', onAbort, {once: true});

    const init = {
      method: normalizedMethod,
      headers: requestHeaders(config, session.getTokens(), locale, headers),
      signal: controller.signal,
      credentials: 'same-origin',
      cache: 'no-store',
    };
    if (body !== undefined && normalizedMethod !== 'GET' && normalizedMethod !== 'HEAD') {
      init.body = body instanceof FormData ? body : JSON.stringify(body);
      if (!(body instanceof FormData) && !init.headers['Content-Type']) {
        init.headers['Content-Type'] = 'application/json';
      }
    }

    let response;
    try {
      response = await fetchImpl(url, init);
    } catch (error) {
      if (error?.name === 'AbortError') {
        const timedOut = controller.signal.reason === 'timeout';
        throw new WattDeskApiError(
          timedOut ? 'The data service did not respond in time.' : 'The request was cancelled.',
          {
            code: timedOut ? API_ERROR_CODES.REQUEST_TIMEOUT : API_ERROR_CODES.REQUEST_ABORTED,
            kind: timedOut ? 'timeout' : 'abort',
            cause: error,
          },
        );
      }
      throw new WattDeskApiError('The data service could not be reached.', {
        code: API_ERROR_CODES.NETWORK_ERROR,
        kind: 'network',
        cause: error,
      });
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener?.('abort', onAbort);
    }

    const contentType = response.headers?.get?.('content-type') || '';
    const binaryResponse = responseType === 'blob' &&
      response.ok &&
      !contentType.includes('json');
    const payload = binaryResponse ? null : await parseResponse(response);
    if (isEnvelope(payload) && String(payload.code) === API_ERROR_CODES.SESSION_EXPIRED &&
      retryAuth && path !== '/login' && path !== '/refreshToken') {
      try {
        await refreshSession();
      } catch (error) {
        if (await ensureDevSession()) {
          return perform(path, {
            method,
            body,
            query,
            headers,
            signal,
            retryAuth: false,
            skipBootstrap,
          });
        }
        throw error;
      }
      return perform(path, {
        method,
        body,
        query,
        headers,
        signal,
        retryAuth: false,
        skipBootstrap,
      });
    }

    if (!response.ok && !isEnvelope(payload)) {
      throw new WattDeskApiError(`API ${path} failed with HTTP ${response.status}.`, {
        code: API_ERROR_CODES.HTTP_ERROR,
        status: response.status,
        kind: classifyStatus(response.status, payload),
        details: payload,
      });
    }
    if (binaryResponse) {
      const data = await response.blob();
      return Object.freeze({
        data,
        filename: filenameFromDisposition(
          response.headers?.get?.('content-disposition'),
          path.split('/').filter(Boolean).at(-1) || 'download',
        ),
        contentType,
      });
    }
    if (responseType === 'blob') {
      throw new WattDeskApiError(
        isEnvelope(payload)
          ? payload.msg || 'The export request did not return a file.'
          : 'The export request did not return a file.',
        {
          code: isEnvelope(payload) ? String(payload.code) : 'API_EXPORT_INVALID',
          status: response.status,
          kind: classifyStatus(response.status, payload),
          details: payload,
        },
      );
    }
    return unwrap(payload, {status: response.status, path});
  }

  async function refreshSession() {
    if (refreshPromise) return refreshPromise;
    refreshPromise = perform('/refreshToken', {
      method: 'POST',
      retryAuth: false,
    })
      .then(tokens => {
        if (!tokens?.accessToken) {
          throw new WattDeskApiError('Token refresh returned no access token.', {
            code: 'API_REFRESH_EMPTY',
            kind: 'auth',
          });
        }
        session.setTokens(tokens);
        return tokens;
      })
      .catch(error => {
        session.clear();
        if (error instanceof WattDeskApiError) error.kind = 'auth';
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
    return refreshPromise;
  }

  async function login(username, password) {
    const tokens = await perform('/login', {
      method: 'POST',
      body: {username, password},
      retryAuth: false,
    });
    if (!tokens?.accessToken) {
      throw new WattDeskApiError('Sign in returned no access token.', {
        code: 'API_LOGIN_EMPTY',
        kind: 'auth',
      });
    }
    return session.setTokens(tokens);
  }

  return Object.freeze({
    config,
    request: perform,
    get: (path, options = {}) => perform(path, {...options, method: 'GET'}),
    post: (path, body, options = {}) => perform(path, {...options, method: 'POST', body}),
    requestBlob: (path, options = {}) => perform(path, {...options, responseType: 'blob'}),
    put: (path, body, options = {}) => perform(path, {...options, method: 'PUT', body}),
    delete: (path, options = {}) => perform(path, {...options, method: 'DELETE'}),
    login,
    ensureDevSession,
    getCurrentUser: () => perform('/user/current'),
    clearSession: () => session.clear(),
    hasSession: () => session.hasSession(),
  });
}

export function tryCreateApiClient(options = {}) {
  try {
    return createApiClient(options);
  } catch {
    return null;
  }
}
