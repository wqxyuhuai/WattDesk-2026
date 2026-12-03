const {envValue} = require('./env.cjs');

const rawBase = envValue('WATTDESK_TEST_API_BASE') || 'http://121.40.203.12:8888';
const apiBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
const webOrigin = envValue('WATTDESK_TEST_WEB_ORIGIN') || 'http://127.0.0.1:4173';
const timeoutMs = Number(envValue('WATTDESK_API_TIMEOUT_MS') || 20_000);

function endpoint(path) {
  return new URL(String(path).replace(/^\/+/, ''), apiBase);
}

function safeBody(text) {
  if (!text) return '';
  try {
    const parsed = JSON.parse(text);
    return JSON.stringify({
      code: parsed?.code,
      msg: parsed?.msg,
      hasData: parsed?.data !== null && parsed?.data !== undefined,
    });
  } catch {
    return text.slice(0, 240);
  }
}

async function request(label, path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort('timeout'), timeoutMs);
  try {
    const response = await fetch(endpoint(path), {
      ...options,
      signal: controller.signal,
      redirect: 'manual',
    });
    const text = await response.text();
    return {
      label,
      path,
      status: response.status,
      allowOrigin: response.headers.get('access-control-allow-origin') || '',
      allowHeaders: response.headers.get('access-control-allow-headers') || '',
      body: safeBody(text),
    };
  } catch (error) {
    return {
      label,
      path,
      status: 0,
      error: error?.name === 'AbortError' ? 'timeout' : String(error?.message || error),
    };
  } finally {
    clearTimeout(timer);
  }
}

function print(result) {
  const cors = result.allowOrigin ? ` CORS=${result.allowOrigin}` : '';
  const body = result.body ? ` body=${result.body}` : '';
  const error = result.error ? ` error=${result.error}` : '';
  console.log(`${result.label}: HTTP ${result.status}${cors}${body}${error}`);
}

async function main() {
  console.log(`Test API: ${apiBase}`);
  console.log(`Browser origin: ${webOrigin}`);

  const root = await request('root', '/');
  const currentUser = await request('current user without token', '/user/current');
  const loginPreflight = await request('login preflight', '/login', {
    method: 'OPTIONS',
    headers: {
      Origin: webOrigin,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type,access-token,refresh-token,platform,apps',
    },
  });

  print(root);
  print(currentUser);
  print(loginPreflight);

  const failures = [];
  if (root.status < 200 || root.status >= 500) failures.push('test API root is unavailable');
  if (currentUser.status !== 200 || !currentUser.body.includes('"code":"0202"')) {
    failures.push('unauthenticated /user/current did not return code 0202');
  }
  if (loginPreflight.status < 200 || loginPreflight.status >= 300 ||
    !loginPreflight.allowOrigin || !loginPreflight.allowHeaders.toLowerCase().includes('access-token')) {
    failures.push('login preflight did not allow the WattDesk auth headers');
  }

  if (failures.length) {
    console.error(`Probe failed: ${failures.join('; ')}`);
    process.exitCode = 1;
    return;
  }
  console.log('Probe passed: test API is reachable and the expected CORS/auth contract is present.');
}

main().catch(error => {
  console.error(`Probe failed: ${error?.stack || error}`);
  process.exitCode = 1;
});
