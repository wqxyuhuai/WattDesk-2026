const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {envValue} = require('./scripts/env.cjs');
const root = __dirname;
const port = Number(process.env.WATTDESK_PREVIEW_PORT || 4173);
const mapboxToken = envValue('WATTDESK_MAPBOX_TOKEN');
const configuredDataSource = envValue('WATTDESK_DATA_SOURCE').toLowerCase();
const dataSource = ['stub', 'test', 'production'].includes(configuredDataSource)
  ? configuredDataSource
  : 'stub';
const runtimeApiBase = dataSource === 'stub' ? '' : `/api/${dataSource}`;
const testApiBase = envValue('WATTDESK_TEST_API_BASE') || 'http://121.40.203.12:8888';
const testUsername = envValue('WATTDESK_TEST_USERNAME');
const testPassword = envValue('WATTDESK_TEST_PASSWORD');
// Local preview keeps the test proxy available even when page data uses the
// stub source. Authentication must still be exercised against the test service.
const apiProxyPrefix = '/api/test';
const apiProxyRules = new Set([
  'POST /login',
  'POST /refreshToken',
  'GET /user/current',
  'PUT /user/current',
  'PUT /user/password',
  'GET /logout',
  'POST /user/password/reset/sendVerifyCode',
  'PUT /user/password/reset',
  'POST /user/end/register',
  'POST /company/register',
  'POST /term/record',
  'GET /countryMap/list',
  'GET /oss/token',
  'GET /dictionary/timezone',
  'GET /dictionary/CURRENCY',
  'GET /user/email/check',
  'GET /user/v2/list',
  'GET /user/list',
  'POST /user',
  'POST /visitor/plant/bind',
  'POST /visitor/plant/unbind',
  'POST /visitor/save',
  'POST /visitor/update',
  'GET /plant/pic/list',
  'POST /v2/plant/page',
  'GET /plant/messageCenter/unread',
  'POST /plant/messageCenter/page',
  'PUT /plant/messageCenter/read',
  'POST /v2/plant/runtimeInfo/ids',
  'GET /v2/plant/overview',
  'GET /plant/statistics/status/count',
  'GET /plant/alarm/record/ongoing/list',
  'POST /plant/log/page',
  'POST /workOrder/list',
  'GET /workOrder/count',
  'POST /workOrder',
  'PUT /workOrder',
  'PUT /workOrder/status',
  'POST /workOrder/reply',
  'PUT /workOrder/reply',
  'GET /v2/plant/list/currentUser/page',
  'GET /company/list',
  'GET /permit/list',
  'POST /pcs/statistics/daily',
  'POST /pcs/statistics/total',
  'POST /pcs/statistics/aggregate/list',
  'GET /tsd/condition/list',
  'GET /seq/chart/config/legend/list',
  'GET /seq/chart/config/tag/name/list',
  'POST /seq/chart/config/tag',
  'PUT /seq/chart/config/tag',
  'GET /plant/log/alarm/list',
  'POST /plant/log/manual',
  'PUT /plant/log/manual',
  'POST /plant/subSys/tsd/list',
  'POST /tsd/bat/cell',
  'POST /tsd/bat/cell/balance',
  'POST /tsd/download',
  'GET /company/tree',
  'GET /company/current',
  'GET /company/v2',
  'GET /plant/subSys/list/flat',
  'PUT /plant/subSys/sort',
  'POST /balance/task/page',
  'POST /balance/task/multi',
  'PUT /balance/task',
  'POST /ops/autoBalancePlan/list',
  'POST /ops/autoBalancePlan/multi/manual'
]);
const isAllowedApiProxyRoute = (method, path) =>
  apiProxyRules.has(`${method} ${path}`) ||
  (method === 'GET' && (
    /^\/v2\/plant\/[^/]+$/.test(path) ||
    /^\/company\/queryByCode\/[0-9]{6}$/.test(path) ||
    /^\/countryMap\/area\/[A-Za-z]{2}$/.test(path) ||
    /^\/plant\/subSys\/[^/]+$/.test(path) ||
    /^\/plant\/subSys\/detail\/[^/]+$/.test(path) ||
    /^\/plant\/product\/search\/[^/]+$/.test(path) ||
    /^\/plant\/product\/sn\/[^/]+$/.test(path) ||
    /^\/owner\/list\/[^/]+$/.test(path) ||
    /^\/user\/permitGroup\/relation\/[^/]+$/.test(path) ||
    /^\/permit\/list\/[^/]+$/.test(path) ||
    /^\/weather\/[^/]+$/.test(path) ||
    /^\/upgPackage\/latest\/[^/]+$/.test(path) ||
    /^\/plant\/pic\/list\/[^/]+$/.test(path) ||
    /^\/plant\/product\/replacement\/record\/list\/subSys\/[^/]+$/.test(path) ||
    /^\/tsd\/(?:bat|wattmate)\/statistic\/[^/]+$/.test(path) ||
    /^\/plant\/subSys\/upgrade\/latest\/result$/.test(path)
    || /^\/workOrder\/[^/]+$/.test(path)
    || /^\/workOrder\/reply\/list\/[^/]+$/.test(path)
    || /^\/plant\/log\/manual\/[^/]+$/.test(path)
    || /^\/balance\/task\/multi\/cell\/info\/[^/]+$/.test(path)
    || /^\/balance\/task\/detail\/[^/]+$/.test(path)
    || /^\/ops\/autoBalancePlan\/detail\/[^/]+$/.test(path)
    || /^\/ops\/autoBalancePlan\/stop\/[^/]+$/.test(path)
    || /^\/ops\/autoBalancePlan\/module\/info\/[^/]+$/.test(path)
  )) ||
  (method === 'DELETE' && (
    /^\/workOrder\/[^/]+$/.test(path) ||
    /^\/workOrder\/reply\/[^/]+$/.test(path) ||
    /^\/plant\/log\/manual\/[^/]+$/.test(path) ||
    /^\/seq\/chart\/config\/tag\/[^/]+$/.test(path)
  )) ||
  (method === 'POST' && (
    path === '/plant/pic' ||
    path === '/visitor/plant/bind' ||
    path === '/visitor/plant/unbind' ||
    path === '/visitor/update' ||
    /^\/v2\/plant\/available\/list\/[^/]+$/.test(path) ||
    /^\/visitor\/delete\/[^/]+$/.test(path) ||
    /^\/visitor\/password\/reset\/[^/]+$/.test(path) ||
    /^\/visitor\/plant\/list\/[^/]+$/.test(path) ||
    /^\/visitor\/company\/list\/[^/]+$/.test(path) ||
    /^\/plant\/product\/replace(?:\/precheck)?$/.test(path)
  )) ||
  (method === 'DELETE' && /^\/plant\/pic\/[^/]+$/.test(path)) ||
  (method === 'PUT' && (
    path === '/plant/subSys/bindPlant' ||
    path === '/plant/subSys/name' ||
    path === '/plant/subSys/upgrade' ||
    path === '/owner/bind' ||
    path === '/owner/unbind' ||
    path === '/owner' ||
    path === '/user/permitGroup/relation' ||
    path === '/company' ||
    path === '/user' ||
    path === '/user/status' ||
    path === '/visitor/status/update' ||
    path === '/v2/plant' ||
    path === '/v2/plant/focus' ||
    /^\/user\/password\/reset\/[^/]+$/.test(path) ||
    /^\/plant\/subSys\/unbindPlant\/[^/]+$/.test(path)
  ));
const annotationsFile = path.join(root, 'annotations.json');
const types = { '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.json':'application/json' };
const canonicalRoutes = new Set([
  '/home','/plants','/service','/statistics','/cell-balance','/module-balance',
  '/device-track','/organisation','/teams','/users','/settings',
  '/login','/login/password','/login/qr',
  '/forgot-password','/forgot-password/verify','/forgot-password/complete',
  '/register','/register/private','/register/professional',
  '/register/professional/company','/register/professional/profile','/register/complete'
]);

// 本地批注层：只在 ?annotate=1 时注入，正式页面与截图基线不受影响。
const annotateTags = '<link rel="stylesheet" href="./dev/annotate.css"><script src="./dev/annotate.js" defer></script>';
const escapeAttribute = value => value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const injectMapboxToken = html => mapboxToken
  ? html.replace(/<meta name="mapbox-access-token" content="[^"]*">/, `<meta name="mapbox-access-token" content="${escapeAttribute(mapboxToken)}">`)
  : html;
const injectRuntimeConfig = html => html
  .replace(/<meta name="wattdesk-data-source" content="[^"]*">/, `<meta name="wattdesk-data-source" content="${dataSource}">`)
  .replace(/<meta name="wattdesk-api-base" content="[^"]*">/, `<meta name="wattdesk-api-base" content="${runtimeApiBase}">`);
const send = (res, status, body, type = 'text/plain; charset=utf-8') => {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
  res.end(body);
};

function readRequestBody(req, limit = 1_000_000) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;
    req.on('data', chunk => {
      if (settled) return;
      size += chunk.length;
      if (size > limit) {
        settled = true;
        reject(new Error('payload too large'));
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!settled) resolve(Buffer.concat(chunks));
    });
    req.on('error', error => {
      if (!settled) reject(error);
      settled = true;
    });
  });
}

async function proxyWattDeskApi(req, res, url) {
  if (!apiProxyPrefix || (url.pathname !== apiProxyPrefix && !url.pathname.startsWith(`${apiProxyPrefix}/`))) {
    return false;
  }

  const targetPath = url.pathname.slice(apiProxyPrefix.length) || '/';
  const rule = `${req.method} ${targetPath}`;
  if (!isAllowedApiProxyRoute(req.method, targetPath)) {
    send(res, 404, JSON.stringify({
      code: 'API_PROXY_ROUTE_DENIED',
      msg: 'This API route is not enabled.',
      data: null
    }), 'application/json; charset=utf-8');
    return true;
  }

  let body;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    try {
      body = await readRequestBody(req);
    } catch (error) {
      send(res, error.message === 'payload too large' ? 413 : 400, JSON.stringify({
        code: 'API_PROXY_BODY_INVALID',
        msg: error.message,
        data: null
      }), 'application/json; charset=utf-8');
      return true;
    }
  }

  const forwardedHeaders = {};
  for (const name of ['accept', 'accept-language', 'content-type', 'access-token', 'refresh-token', 'platform', 'apps']) {
    const value = req.headers[name];
    if (typeof value === 'string' && value) forwardedHeaders[name] = value;
  }
  if (body?.length && !forwardedHeaders['content-type']) {
    forwardedHeaders['content-type'] = 'application/json';
  }

  const upstreamBase = testApiBase.endsWith('/') ? testApiBase : `${testApiBase}/`;
  const upstreamURL = new URL(targetPath.replace(/^\/+/, ''), upstreamBase);
  upstreamURL.search = url.search;

  try {
    const upstream = await fetch(upstreamURL, {
      method: req.method,
      headers: forwardedHeaders,
      body: body?.length ? body : undefined,
      redirect: 'manual',
      signal: AbortSignal.timeout(20_000)
    });
    const payload = Buffer.from(await upstream.arrayBuffer());
    const headers = {
      'Content-Type': upstream.headers.get('content-type') || 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    };
    const disposition = upstream.headers.get('content-disposition');
    if (disposition) headers['Content-Disposition'] = disposition;
    res.writeHead(upstream.status, headers);
    res.end(payload);
  } catch (error) {
    send(res, 502, JSON.stringify({
      code: 'API_PROXY_UNAVAILABLE',
      msg: error?.name === 'TimeoutError'
        ? 'The test API did not respond in time.'
        : 'The test API could not be reached.',
      data: null
    }), 'application/json; charset=utf-8');
  }
  return true;
}

async function restoreLocalTestSession(req, res, url) {
  if (url.pathname !== '/dev/api-session') return false;
  if (req.method !== 'POST') {
    send(res, 405, JSON.stringify({code: 'METHOD_NOT_ALLOWED', data: null}), 'application/json; charset=utf-8');
    return true;
  }
  if (!testUsername || !testPassword) {
    send(res, 503, JSON.stringify({
      code: 'TEST_CREDENTIALS_UNAVAILABLE',
      msg: 'Local test credentials are not configured.',
      data: null
    }), 'application/json; charset=utf-8');
    return true;
  }
  try {
    const upstreamBase = testApiBase.endsWith('/') ? testApiBase : `${testApiBase}/`;
    const response = await fetch(new URL('login', upstreamBase), {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Accept-Language': 'en-US',
        'Content-Type': 'application/json',
        'Platform': 'web',
        'apps': 'DESK'
      },
      body: JSON.stringify({username: testUsername, password: testPassword}),
      cache: 'no-store'
    });
    const payload = await response.json();
    if (!response.ok || String(payload?.code) !== '0000' || !payload?.data?.accessToken) {
      send(res, 502, JSON.stringify({
        code: 'TEST_SESSION_RESTORE_FAILED',
        msg: 'The test session could not be restored.',
        data: null
      }), 'application/json; charset=utf-8');
      return true;
    }
    send(res, 200, JSON.stringify({
      accessToken: payload.data.accessToken,
      refreshToken: payload.data.refreshToken || ''
    }), 'application/json; charset=utf-8');
  } catch {
    send(res, 502, JSON.stringify({
      code: 'TEST_SESSION_RESTORE_FAILED',
      msg: 'The test service could not be reached.',
      data: null
    }), 'application/json; charset=utf-8');
  }
  return true;
}

async function uploadPlantPicture(req, res, url) {
  if (url.pathname !== '/dev/plant-picture-upload') return false;
  if (req.method !== 'POST') {
    send(res, 405, JSON.stringify({message: 'Method not allowed.'}), 'application/json; charset=utf-8');
    return true;
  }
  try {
    const fileName = decodeURIComponent(req.headers['x-wattdesk-file-name'] || 'plant-picture');
    const credentials = JSON.parse(
      decodeURIComponent(req.headers['x-wattdesk-oss-credentials'] || ''),
    );
    const body = await readRequestBody(req, 10 * 1024 * 1024);
    const file = new File([body], fileName, {
      type: req.headers['content-type'] || 'application/octet-stream'
    });
    const {uploadPlantPictureFile} = await import(
      pathToFileURL(path.join(root, 'src/services/plant-picture-upload.js')).href
    );
    const pictureURL = await uploadPlantPictureFile({file, credentials});
    send(res, 200, JSON.stringify({url: pictureURL}), 'application/json; charset=utf-8');
  } catch (error) {
    send(res, 502, JSON.stringify({
      message: error?.message || 'Plant picture upload failed.'
    }), 'application/json; charset=utf-8');
  }
  return true;
}

async function uploadAvatar(req, res, url) {
  if (url.pathname !== '/dev/avatar-upload') return false;
  if (req.method !== 'POST') {
    send(res, 405, JSON.stringify({message: 'Method not allowed.'}), 'application/json; charset=utf-8');
    return true;
  }
  try {
    const fileName = decodeURIComponent(req.headers['x-wattdesk-file-name'] || 'avatar');
    const credentials = JSON.parse(
      decodeURIComponent(req.headers['x-wattdesk-oss-credentials'] || ''),
    );
    const body = await readRequestBody(req, 10 * 1024 * 1024);
    const file = new File([body], fileName, {
      type: req.headers['content-type'] || 'application/octet-stream'
    });
    const {uploadAvatarFile} = await import(
      pathToFileURL(path.join(root, 'src/services/plant-picture-upload.js')).href
    );
    const avatarURL = await uploadAvatarFile({file, credentials});
    send(res, 200, JSON.stringify({url: avatarURL}), 'application/json; charset=utf-8');
  } catch (error) {
    send(res, 502, JSON.stringify({
      message: error?.message || 'Avatar upload failed.'
    }), 'application/json; charset=utf-8');
  }
  return true;
}

async function uploadServiceTicketFile(req, res, url) {
  if (url.pathname !== '/dev/ticket-file-upload') return false;
  if (req.method !== 'POST') {
    send(res, 405, JSON.stringify({message: 'Method not allowed.'}), 'application/json; charset=utf-8');
    return true;
  }
  try {
    const fileName = decodeURIComponent(req.headers['x-wattdesk-file-name'] || 'ticket-file');
    const credentials = JSON.parse(
      decodeURIComponent(req.headers['x-wattdesk-oss-credentials'] || ''),
    );
    const body = await readRequestBody(req, 20 * 1024 * 1024);
    const file = new File([body], fileName, {
      type: req.headers['content-type'] || 'application/octet-stream'
    });
    const {uploadServiceTicketFile: uploadTicketFile} = await import(
      pathToFileURL(path.join(root, 'src/services/plant-picture-upload.js')).href
    );
    const fileURL = await uploadTicketFile({file, credentials});
    send(res, 200, JSON.stringify({url: fileURL}), 'application/json; charset=utf-8');
  } catch (error) {
    send(res, 502, JSON.stringify({
      message: error?.message || 'Ticket file upload failed.'
    }), 'application/json; charset=utf-8');
  }
  return true;
}

function normalizePath(pathname) {
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
}

// `/plants` and `/plants/p02` are real entry points. The preview server
// returns the SPA shell for them so a refresh never falls back to Home; the
// browser router then renders the route named by the URL.
function isAppPath(pathname) {
  const clean = normalizePath(pathname);
  return canonicalRoutes.has(clean) ||
    /^\/setup\/(?:20kw|50kw)$/.test(clean) ||
    /^\/plants\/[^/]+(?:\/[^/]+){0,2}$/.test(clean) ||
    /^\/service\/[^/]+$/.test(clean);
}

http.createServer(async (req, res) => {
  let url;
  try { url = new URL(req.url, 'http://localhost'); } catch { return send(res, 400, 'Bad request'); }
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { return send(res, 400, 'Bad request'); }

  if (await restoreLocalTestSession(req, res, url)) return;
  if (await uploadAvatar(req, res, url)) return;
  if (await uploadPlantPicture(req, res, url)) return;
  if (await uploadServiceTicketFile(req, res, url)) return;
  if (await proxyWattDeskApi(req, res, url)) return;

  if (pathname === '/__annotations') {
    if (req.method === 'GET') {
      try {
        return send(res, 200, fs.readFileSync(annotationsFile, 'utf8'), 'application/json');
      } catch {
        return send(res, 200, JSON.stringify({ annotations: [] }), 'application/json');
      }
    }
    if (req.method === 'POST') {
      let body = '';
      req.setEncoding('utf8');
      req.on('data', chunk => { body += chunk; if (body.length > 1_000_000) req.destroy(); });
      req.on('end', () => {
        try {
          const payload = JSON.parse(body);
          if (!payload || !Array.isArray(payload.annotations)) throw new Error('annotations must be an array');
          fs.writeFileSync(annotationsFile, JSON.stringify(payload, null, 2));
          send(res, 200, JSON.stringify({ ok: true }), 'application/json');
        } catch (error) {
          send(res, 400, JSON.stringify({ ok: false, error: String(error.message || error) }), 'application/json');
        }
      });
      return;
    }
    return send(res, 405, 'Method not allowed');
  }

  // Old bookmarks and the root URL canonicalise to /home. Keep the query so
  // `?glass=figma` and `?annotate=1` still work while developing.
  if (pathname === '/' || pathname === '/home.html' || pathname === '/index.html') {
    res.writeHead(308, { Location: `/home${url.search}`, 'Cache-Control': 'no-cache' });
    return res.end();
  }

  const appRequest = isAppPath(pathname);
  const file = appRequest ? path.join(root, 'home.html') : path.resolve(root, '.' + pathname);
  if (!file.startsWith(root + path.sep)) return send(res, 403, 'Forbidden');
  fs.readFile(file, (err, content) => {
    if (err) return send(res, 404, 'Not found');
    let body = content;
    if (path.extname(file) === '.html') {
      let html = injectRuntimeConfig(injectMapboxToken(content.toString('utf8')));
      if (url.searchParams.get('annotate') === '1') html = html.replace('</body>', `${annotateTags}</body>`);
      body = Buffer.from(html);
    }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(body);
  });
}).listen(port, '127.0.0.1', () => {
  console.log(`WattDesk Home: http://127.0.0.1:${port}/home?glass=figma`);
  console.log(`Plants: http://127.0.0.1:${port}/plants`);
  console.log(`Annotate: http://127.0.0.1:${port}/home?glass=figma&annotate=1`);
  console.log(`Data source: ${dataSource}${runtimeApiBase ? ` (${runtimeApiBase})` : ''}`);
});
