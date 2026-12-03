const assert = require('node:assert/strict');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {spawn} = require('node:child_process');

const root = path.resolve(__dirname, '..');

function response(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get(name) {
        return String(name).toLowerCase() === 'content-type' ? 'application/json' : null;
      },
    },
    async text() {
      return JSON.stringify(payload);
    },
    async json() {
      return payload;
    },
  };
}

function binaryResponse(bytes, {
  status = 200,
  contentType = 'application/octet-stream',
  disposition = '',
} = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get(name) {
        const key = String(name).toLowerCase();
        if (key === 'content-type') return contentType;
        if (key === 'content-disposition') return disposition || null;
        return null;
      },
    },
    async blob() {
      return new Blob([bytes], {type: contentType});
    },
    async text() {
      return new TextDecoder().decode(bytes);
    },
  };
}

function memorySession(initial = null) {
  let tokens = initial;
  return {
    getTokens: () => tokens,
    setTokens: value => {
      tokens = value;
      return value;
    },
    clear: () => {
      tokens = null;
    },
    hasSession: () => Boolean(tokens?.accessToken),
  };
}

async function freePort() {
  const server = net.createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function waitForServer(child, marker) {
  return new Promise((resolve, reject) => {
    let output = '';
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for ${marker}`)), 8000);
    child.stdout.on('data', chunk => {
      output += chunk.toString();
      if (output.includes(marker)) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.stderr.on('data', chunk => {
      output += chunk.toString();
    });
    child.once('exit', code => {
      clearTimeout(timer);
      reject(new Error(`Server exited before ${marker}: ${code}\n${output}`));
    });
  });
}

async function testClient() {
  const {
    createApiConfig,
    readApiConfig,
    setApiDataSource,
  } = await import(pathToFileURL(path.join(root, 'src/services/api-config.js')));
  const {createAuthSession} = await import(
    pathToFileURL(path.join(root, 'src/services/auth-session.js'))
  );
  const {createPersistentStorage} = await import(
    pathToFileURL(path.join(root, 'src/services/persistent-storage.js'))
  );
  const {createApiClient} = await import(pathToFileURL(path.join(root, 'src/services/api-client.js')));
  const {WattDeskApiError} = await import(pathToFileURL(path.join(root, 'src/services/api-errors.js')));
  const {
    uploadPlantPictureFile,
    uploadPlantPictureThroughLocalProxy,
  } = await import(
    pathToFileURL(path.join(root, 'src/services/plant-picture-upload.js'))
  );

  const stub = createApiConfig();
  assert.equal(stub.source, 'stub');
  assert.equal(stub.apiBase, '');
  assert.equal(stub.live, false);
  assert.throws(
    () => createApiClient({config: stub}),
    error => error instanceof WattDeskApiError && error.code === 'API_STUB_MODE',
  );

  const newLocal = new Map();
  const oldSession = new Map([
    ['wattdesk.api.session.v1', JSON.stringify({
      accessToken: 'migrated-access',
      refreshToken: 'migrated-refresh',
    })],
  ]);
  const storageAdapter = entries => ({
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
    removeItem: key => entries.delete(key),
  });
  const migratedSession = createAuthSession(
    storageAdapter(newLocal),
    storageAdapter(oldSession),
  );
  assert.equal(migratedSession.getTokens().accessToken, 'migrated-access');
  assert.ok(newLocal.has('wattdesk.api.session.v1'));
  assert.equal(oldSession.has('wattdesk.api.session.v1'), false);

  function cookieDocument() {
    const cookies = new Map();
    return {
      get cookie() {
        return [...cookies].map(([key, value]) => `${key}=${value}`).join('; ');
      },
      set cookie(value) {
        const [pair, ...attributes] = String(value).split(';').map(part => part.trim());
        const separator = pair.indexOf('=');
        if (separator < 0) return;
        const key = pair.slice(0, separator);
        const cookieValue = pair.slice(separator + 1);
        if (attributes.some(attribute => /^Max-Age=0$/i.test(attribute))) cookies.delete(key);
        else cookies.set(key, cookieValue);
      },
    };
  }
  const blockedStorage = {
    getItem() { throw new Error('localStorage is blocked'); },
    setItem() { throw new Error('localStorage is blocked'); },
    removeItem() { throw new Error('localStorage is blocked'); },
  };
  const mirroredDocument = cookieDocument();
  const mirroredStorage = createPersistentStorage({
    storage: blockedStorage,
    documentRef: mirroredDocument,
    locationRef: {hostname: '127.0.0.1', protocol: 'http:'},
  });
  const existingPrimary = new Map([
    ['wattdesk.api.session.v1', JSON.stringify({accessToken: 'existing-access'})],
  ]);
  const existingMirrorDocument = cookieDocument();
  const existingPrimaryStorage = createPersistentStorage({
    storage: storageAdapter(existingPrimary),
    documentRef: existingMirrorDocument,
    locationRef: {hostname: '127.0.0.1', protocol: 'http:'},
  });
  assert.equal(
    JSON.parse(existingPrimaryStorage.getItem('wattdesk.api.session.v1')).accessToken,
    'existing-access',
  );
  assert.match(existingMirrorDocument.cookie, /wattdesk\.api\.session\.v1=/);
  const firstMirroredSession = createAuthSession(mirroredStorage, null);
  firstMirroredSession.setTokens({accessToken: 'cookie-access', refreshToken: 'cookie-refresh'});
  const restoredMirroredSession = createAuthSession(mirroredStorage, null);
  assert.equal(restoredMirroredSession.getTokens().accessToken, 'cookie-access');
  setApiDataSource('test', mirroredStorage);
  assert.equal(
    readApiConfig(
      {querySelector: () => null},
      {hostname: '127.0.0.1', search: ''},
      mirroredStorage,
      null,
    ).source,
    'test',
  );
  restoredMirroredSession.clear();
  setApiDataSource('stub', mirroredStorage);
  assert.equal(createAuthSession(mirroredStorage, null).hasSession(), false);
  assert.equal(
    readApiConfig(
      {querySelector: () => null},
      {hostname: '127.0.0.1', search: ''},
      mirroredStorage,
      null,
    ).source,
    'stub',
  );

  const fakeDocument = {
    querySelector(selector) {
      if (selector.includes('wattdesk-data-source')) return {getAttribute: () => 'stub'};
      if (selector.includes('wattdesk-api-base')) return {getAttribute: () => ''};
      if (selector.includes('wattdesk-api-timeout-ms')) return {getAttribute: () => '20000'};
      return null;
    },
  };
  const configLocal = new Map();
  const configLegacy = new Map([['wattdesk.api.data-source.v1', 'test']]);
  const migratedConfig = readApiConfig(
    fakeDocument,
    {hostname: '127.0.0.1', search: ''},
    storageAdapter(configLocal),
    storageAdapter(configLegacy),
  );
  assert.equal(migratedConfig.source, 'test');
  assert.equal(configLocal.get('wattdesk.api.data-source.v1'), 'test');
  assert.equal(configLegacy.has('wattdesk.api.data-source.v1'), false);

  const configStorage = memorySession();
  configStorage.getItem = key => key === 'wattdesk.api.data-source.v1' ? 'test' : null;
  configStorage.removeItem = () => {};
  configStorage.setItem = () => {};
  const localConfig = readApiConfig(
    fakeDocument,
    {hostname: '127.0.0.1', search: ''},
    configStorage,
  );
  assert.equal(localConfig.source, 'test');
  assert.equal(localConfig.apiBase, 'http://121.40.203.12:8888');
  setApiDataSource('stub', configStorage);
  assert.equal(setApiDataSource('test', configStorage), 'test');

  const config = createApiConfig({
    source: 'test',
    apiBase: 'http://wattdesk.mock/api/test',
    timeoutMs: 2000,
  });
  const session = memorySession();
  const calls = [];
  let fetchImpl = async (url, init) => {
    calls.push({url: String(url), init});
    if (String(url).endsWith('/login')) {
      return response({code: '0000', msg: '', data: {
        accessToken: 'access-one',
        refreshToken: 'refresh-one',
      }});
    }
    if (String(url).endsWith('/user/current')) {
      return response({code: '0000', msg: '', data: {userId: 'u-1', name: 'Test User'}});
    }
    throw new Error(`Unexpected request ${url}`);
  };
  const client = createApiClient({config, session, fetchImpl});

  const tokens = await client.login('test@example.com', 'not-printed');
  assert.deepEqual(tokens, {accessToken: 'access-one', refreshToken: 'refresh-one'});
  assert.equal(session.getTokens().accessToken, 'access-one');
  assert.equal(calls[0].init.headers['Access-Token'], undefined);
  assert.equal(JSON.parse(calls[0].init.body).username, 'test@example.com');

  const current = await client.getCurrentUser();
  assert.equal(current.userId, 'u-1');
  assert.equal(calls[1].init.headers['Access-Token'], 'access-one');
  assert.equal(calls[1].init.headers['Refresh-Token'], 'refresh-one');
  assert.equal(calls[1].init.headers.apps, 'DESK');
  assert.equal(calls[1].init.headers.Platform, 'web');

  fetchImpl = async url => {
    assert.equal(String(url), 'http://wattdesk.mock/api/test/tsd/download');
    return binaryResponse(new Uint8Array([0x50, 0x4b, 0x03, 0x04]), {
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      disposition: 'attachment; filename="energy trend.xlsx"',
    });
  };
  const binaryClient = createApiClient({config, session, fetchImpl});
  const exported = await binaryClient.requestBlob('/tsd/download', {
    method: 'POST',
    body: {downloadType: 'INVERTER'},
  });
  assert.equal(exported.filename, 'energy trend.xlsx');
  assert.equal(exported.contentType, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  assert.deepEqual(
    [...new Uint8Array(await exported.data.arrayBuffer())],
    [0x50, 0x4b, 0x03, 0x04],
  );

  const retryCalls = [];
  const retrySession = memorySession({accessToken: 'expired', refreshToken: 'refresh-old'});
  fetchImpl = async (url, init) => {
    retryCalls.push({url: String(url), init});
    if (String(url).endsWith('/user/current') && retryCalls.length === 1) {
      return response({code: '0202', msg: 'Access token expired', data: null});
    }
    if (String(url).endsWith('/refreshToken')) {
      return response({code: '0000', msg: '', data: {
        accessToken: 'access-new',
        refreshToken: 'refresh-new',
      }});
    }
    if (String(url).endsWith('/user/current')) {
      return response({code: '0000', msg: '', data: {userId: 'u-2'}});
    }
    throw new Error(`Unexpected retry request ${url}`);
  };
  const retryClient = createApiClient({config, session: retrySession, fetchImpl});
  assert.deepEqual(await retryClient.getCurrentUser(), {userId: 'u-2'});
  assert.equal(retryCalls.length, 3);
  assert.equal(retrySession.getTokens().accessToken, 'access-new');
  assert.equal(retryCalls[2].init.headers['Access-Token'], 'access-new');

  const failedSession = memorySession({accessToken: 'expired', refreshToken: 'refresh-bad'});
  fetchImpl = async url => {
    if (String(url).endsWith('/refreshToken')) {
      return response({code: '0101', msg: 'Refresh token expired', data: null});
    }
    return response({code: '0202', msg: 'Access token expired', data: null});
  };
  const failedClient = createApiClient({config, session: failedSession, fetchImpl});
  await assert.rejects(
    () => failedClient.getCurrentUser(),
    error => error.code === '0101' && error.kind === 'auth',
  );
  assert.equal(failedSession.getTokens(), null);

  const recoveryCalls = [];
  let recoveryUserCalls = 0;
  const recoverySession = memorySession({
    accessToken: 'expired',
    refreshToken: 'refresh-expired',
  });
  fetchImpl = async (url, init) => {
    const target = String(url);
    recoveryCalls.push({target, init});
    if (target === '/dev/api-session') {
      return response({accessToken: 'restored-access', refreshToken: 'restored-refresh'});
    }
    if (target.endsWith('/refreshToken')) {
      return response({code: '0101', msg: 'Refresh token expired', data: null});
    }
    if (target.endsWith('/user/current')) {
      recoveryUserCalls += 1;
      return recoveryUserCalls === 1
        ? response({code: '0202', msg: 'Access token expired', data: null})
        : response({code: '0000', msg: '', data: {userId: 'u-restored'}});
    }
    throw new Error(`Unexpected recovery request ${url}`);
  };
  const recoveryClient = createApiClient({
    config,
    session: recoverySession,
    fetchImpl,
    locationRef: {hostname: '127.0.0.1'},
  });
  assert.deepEqual(await recoveryClient.getCurrentUser(), {userId: 'u-restored'});
  assert.equal(recoverySession.getTokens().accessToken, 'restored-access');
  assert.deepEqual(
    recoveryCalls.map(call => call.target.split('/').at(-1)),
    ['current', 'refreshToken', 'api-session', 'current'],
  );

  const uploadCalls = [];
  const uploadedURL = await uploadPlantPictureFile({
    file: new Blob(['png'], {type: 'image/png'}),
    credentials: {
      accessKeyId: 'test-access',
      accessKeySecret: 'test-secret',
      securityToken: 'test-token',
    },
    now: new Date('2026-11-27T12:00:00.000Z'),
    objectName: 'desk-v4-test/plantPicture/2026-11-27/test-uuid/plant.png',
    fetchImpl: async (url, init) => {
      uploadCalls.push({url: String(url), init});
      return {ok: true, status: 200};
    },
  });
  assert.equal(
    uploadedURL,
    'https://oss.wattsonic.com/desk-v4-test/plantPicture/2026-11-27/test-uuid/plant.png',
  );
  assert.equal(uploadCalls.length, 1);
  assert.equal(
    uploadCalls[0].url,
    'https://wattsonic-download.oss-cn-shanghai.aliyuncs.com/desk-v4-test/plantPicture/2026-11-27/test-uuid/plant.png',
  );
  assert.equal(uploadCalls[0].init.method, 'PUT');
  assert.equal(uploadCalls[0].init.body instanceof Blob, true);
  assert.equal(uploadCalls[0].init.headers['content-type'], 'image/png');
  assert.equal(uploadCalls[0].init.headers['x-oss-object-acl'], 'public-read');
  assert.equal(uploadCalls[0].init.headers['x-oss-security-token'], 'test-token');
  assert.equal(
    uploadCalls[0].init.headers.authorization,
    'OSS4-HMAC-SHA256 Credential=test-access/20261127/cn-shanghai/oss/aliyun_v4_request,Signature=f251560e78aa71eaf64004a3f209a17f34dded89241f7393ffa2e21ce03c3dfe',
  );

  const localUploadCalls = [];
  const localFile = new File(['png'], 'campus.png', {type: 'image/png'});
  const localUploadURL = await uploadPlantPictureThroughLocalProxy({
    file: localFile,
    credentials: {
      accessKeyId: 'proxy-access',
      accessKeySecret: 'proxy-secret',
      securityToken: 'proxy-token',
    },
    fetchImpl: async (url, init) => {
      localUploadCalls.push({url: String(url), init});
      return {
        ok: true,
        status: 200,
        async json() {
          return {url: 'https://oss.wattsonic.com/desk-v4-test/plantPicture/campus.png'};
        },
      };
    },
  });
  assert.equal(localUploadURL, 'https://oss.wattsonic.com/desk-v4-test/plantPicture/campus.png');
  assert.equal(localUploadCalls.length, 1);
  assert.equal(localUploadCalls[0].url, '/dev/plant-picture-upload');
  assert.equal(localUploadCalls[0].init.body, localFile);
  assert.equal(localUploadCalls[0].init.headers['Content-Type'], 'image/png');
  assert.equal(
    localUploadCalls[0].init.headers['X-WattDesk-File-Name'],
    'campus.png',
  );
}

async function testProxy() {
  const upstreamPort = await freePort();
  const previewPort = await freePort();
  let upstreamHits = 0;
  const upstream = http.createServer((req, res) => {
    upstreamHits += 1;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (req.url === '/user/current') {
      res.end(JSON.stringify({code: '0202', msg: 'Access token expired', data: null}));
      return;
    }
    if (req.url === '/login' && req.method === 'POST') {
      res.end(JSON.stringify({code: '0000', msg: '', data: {
        accessToken: 'proxy-access',
        refreshToken: 'proxy-refresh',
      }}));
      return;
    }
    if (
      ['/user/password/reset/sendVerifyCode', '/user/end/register', '/company/register', '/term/record', '/oss/token'].includes(req.url) ||
      req.url === '/user/password/reset' ||
      req.url === '/countryMap/list' ||
      /^\/company\/queryByCode\/[0-9]{6}$/.test(req.url)
    ) {
      res.end(JSON.stringify({code: '0000', msg: '', data: true}));
      return;
    }
    res.statusCode = 404;
    res.end(JSON.stringify({code: '404', msg: 'not found', data: null}));
  });
  await new Promise(resolve => upstream.listen(upstreamPort, '127.0.0.1', resolve));

  const preview = spawn(process.execPath, ['server.js'], {
    cwd: root,
    env: {
      ...process.env,
      WATTDESK_DATA_SOURCE: 'test',
      WATTDESK_PREVIEW_PORT: String(previewPort),
      WATTDESK_TEST_API_BASE: `http://127.0.0.1:${upstreamPort}`,
      WATTDESK_TEST_USERNAME: 'test@example.com',
      WATTDESK_TEST_PASSWORD: 'not-printed',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    await waitForServer(preview, 'WattDesk Home:');
    const baseURL = `http://127.0.0.1:${previewPort}`;

    const html = await (await fetch(`${baseURL}/home.html`)).text();
    assert.match(html, /<meta name="wattdesk-data-source" content="test">/);
    assert.match(html, /<meta name="wattdesk-api-base" content="\/api\/test">/);

    const current = await fetch(`${baseURL}/api/test/user/current`);
    assert.equal(current.status, 200);
    assert.equal((await current.json()).code, '0202');

    const login = await fetch(`${baseURL}/api/test/login`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({username: 'test@example.com', password: 'not-printed'}),
    });
    const loginPayload = await login.json();
    assert.equal(loginPayload.code, '0000');
    assert.equal(loginPayload.data.accessToken, 'proxy-access');

    for (const [path, method] of [
      ['/user/password/reset/sendVerifyCode', 'POST'],
      ['/user/password/reset', 'PUT'],
      ['/user/end/register', 'POST'],
      ['/company/register', 'POST'],
      ['/term/record', 'POST'],
      ['/countryMap/list', 'GET'],
      ['/oss/token', 'GET'],
      ['/company/queryByCode/951236', 'GET'],
    ]) {
      const response = await fetch(`${baseURL}/api/test${path}`, {
        method,
        headers: {'Content-Type': 'application/json'},
        body: method === 'GET' ? undefined : '{}',
      });
      assert.equal(response.status, 200, `${method} ${path} must be proxied`);
      assert.equal((await response.json()).code, '0000');
    }

    const restored = await fetch(`${baseURL}/dev/api-session`, {method: 'POST'});
    assert.equal(restored.status, 200);
    const restoredPayload = await restored.json();
    assert.equal(restoredPayload.accessToken, 'proxy-access');
    assert.equal(restoredPayload.refreshToken, 'proxy-refresh');

    const denied = await fetch(`${baseURL}/api/test/workOrder/delete`);
    assert.equal(denied.status, 404);

    const malformedUpload = await fetch(`${baseURL}/dev/plant-picture-upload`, {
      method: 'POST',
      headers: {'Content-Type': 'image/png'},
      body: Buffer.from('png'),
    });
    assert.equal(malformedUpload.status, 502, 'the local picture upload route exists and rejects missing credentials');

    const rejectedUpload = await fetch(`${baseURL}/dev/plant-picture-upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
        'X-WattDesk-File-Name': 'not-an-image.txt',
        'X-WattDesk-OSS-Credentials': encodeURIComponent(JSON.stringify({
          accessKeyId: 'test-access',
          accessKeySecret: 'test-secret',
          securityToken: 'test-token',
        })),
      },
      body: Buffer.from('not an image'),
    });
    assert.equal(rejectedUpload.status, 502);
    assert.match((await rejectedUpload.json()).message, /JPEG and PNG/);
  } finally {
    preview.kill();
    await new Promise(resolve => upstream.close(resolve));
  }
}

async function main() {
  await testClient();
  await testProxy();
  console.log('API client tests passed.');
}

main().catch(error => {
  console.error(error?.stack || error);
  process.exitCode = 1;
});
