const assert = require('node:assert/strict');
const net = require('node:net');
const path = require('node:path');
const {spawn} = require('node:child_process');
const runtime = require('./runtime.cjs');
const {envValue} = require('../scripts/env.cjs');

const root = path.resolve(__dirname, '..');
const username = envValue('WATTDESK_TEST_USERNAME');
const password = envValue('WATTDESK_TEST_PASSWORD');
const testApiBase = envValue('WATTDESK_TEST_API_BASE') || 'http://121.40.203.12:8888';

async function freePort() {
  const server = net.createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function waitForServer(child) {
  return new Promise((resolve, reject) => {
    let output = '';
    const timer = setTimeout(() => reject(new Error('Preview server did not start in time.')), 10_000);
    child.stdout.on('data', chunk => {
      output += chunk.toString();
      if (output.includes('WattDesk Home:')) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.stderr.on('data', chunk => {
      output += chunk.toString();
    });
    child.once('exit', code => {
      clearTimeout(timer);
      reject(new Error(`Preview server exited early (${code}): ${output}`));
    });
  });
}

async function main() {
  if (!username || !password) {
    console.log('Home API browser check skipped: test credentials are not configured.');
    return;
  }

  const port = await freePort();
  const preview = spawn(process.execPath, ['server.js'], {
    cwd: root,
    env: {
      ...process.env,
      WATTDESK_PREVIEW_PORT: String(port),
      WATTDESK_TEST_API_BASE: testApiBase,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let browser;
  try {
    await waitForServer(preview);
    browser = await runtime.chromium.launch(runtime.launchOptions);
    const context = await browser.newContext({viewport: {width: 1440, height: 1000}});
    const page = await context.newPage();
    const apiRequests = [];
    const consoleErrors = [];
    const pageErrors = [];
    page.on('request', request => {
      const url = new URL(request.url());
      if (url.origin === new URL(testApiBase).origin) {
        apiRequests.push(`${request.method()} ${url.origin}${url.pathname}`);
      }
    });
    page.on('console', message => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('pageerror', error => pageErrors.push(error.stack || error.message));

    const baseURL = `http://127.0.0.1:${port}`;
    await page.goto(`${baseURL}/dev/api-login.html?next=/home`);
    await page.getByLabel(/email/i).fill(username);
    await page.getByLabel(/password/i).fill(password);
    await page.getByRole('button', {name: 'Continue'}).click();
    await page.waitForURL(`${baseURL}/home`);
    await page.waitForFunction(() => document.documentElement.dataset.homeApi === 'ready', null, {
      timeout: 20_000,
    });
    await page.waitForFunction(
      () => document.querySelector('.target-account .wd-avatar')?.hasAttribute('data-avatar-image') &&
        document.querySelector('.target-account .wd-avatar-image') &&
        document.querySelector('.target-account-role')?.textContent === 'Designerrrrr',
      null,
      {timeout: 20_000},
    );
    await page.locator('.target-account').click();
    await page.waitForFunction(
      () => document.querySelector('.wd-account-menu-avatar')?.hasAttribute('data-avatar-image') &&
        document.querySelector('.wd-account-menu-avatar .wd-avatar-image'),
      null,
      {timeout: 20_000},
    );
    assert.equal(
      await page.locator('.target-account-role').innerText(),
      'Designerrrrr',
    );
    assert.equal(
      await page.locator('.wd-account-menu-email').innerText(),
      'carl.wang@wattsonic.com',
    );
    await page.locator('.target-account').click();
    await page.getByRole('button',{name:/Notifications/}).click();
    const notificationPanel=page.getByRole('dialog',{name:'Notifications'});
    await notificationPanel.waitFor({state:'visible'});
    await page.waitForFunction(
      () => document.querySelectorAll('.notification-row').length > 0,
      null,
      {timeout: 20_000},
    );
    await page.getByRole('button',{name:/Notifications/}).click();

    const sitesOnline = page.locator('[data-node-id="I14537:4416;14536:3823"]');
    const attention = page.locator('[data-node-id="I14537:3925;14536:3823"]');
    assert.match(await sitesOnline.getAttribute('data-live-value'), /^\d+ \/ \d+$/);
    assert.match(await attention.getAttribute('data-live-value'), /^\d+ sites$/);

    const followingRows = page.locator(
      '[data-node-id="14613:1250"],' +
      '[data-node-id="14613:1270"],' +
      '[data-node-id="14613:1290"],' +
      '[data-node-id="14613:1310"],' +
      '[data-node-id="14613:1330"]',
    );
    const visibleRows = await followingRows.evaluateAll(rows =>
      rows.filter(row => !row.hidden).length,
    );
    assert.ok(visibleRows >= 1 && visibleRows <= 5, `unexpected following row count: ${visibleRows}`);
    const followedLabels = await page.locator(
      '[data-node-id^="I14613:1250;14612:7804"],' +
      '[data-node-id^="I14613:1270;14612:7804"],' +
      '[data-node-id^="I14613:1290;14612:7804"],' +
      '[data-node-id^="I14613:1310;14612:7804"],' +
      '[data-node-id^="I14613:1330;14612:7804"]',
    ).evaluateAll(nodes => nodes.filter(node => node.dataset.liveValue).map(node => node.dataset.liveValue));
    assert.ok(followedLabels.length >= 1);

    const loginRequest = `POST ${new URL(testApiBase).origin}/login`;
    assert.equal(apiRequests.filter(value => value === loginRequest).length, 1);

    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.homeApi === 'ready', null, {
      timeout: 20_000,
    });
    assert.equal(apiRequests.filter(value => value === loginRequest).length, 1);

    const secondPage = await context.newPage();
    const secondRequests = [];
    secondPage.on('request', request => {
      const url = new URL(request.url());
      if (url.origin === new URL(testApiBase).origin) {
        secondRequests.push(`${request.method()} ${url.origin}${url.pathname}`);
      }
    });
    await secondPage.goto(`${baseURL}/home`);
    try {
      await secondPage.waitForFunction(
        () => document.documentElement.dataset.homeApi === 'ready',
        null,
        {timeout: 20_000},
      );
    } catch {
      const state = await secondPage.evaluate(() => ({
        homeApi: document.documentElement.dataset.homeApi || '',
        source: localStorage.getItem('wattdesk.api.data-source.v1') || '',
        hasToken: Boolean(localStorage.getItem('wattdesk.api.session.v1')),
      }));
      throw new Error(
        `A new tab did not restore the test session: ${JSON.stringify(state)}; ` +
        `requests: ${secondRequests.join(', ') || 'none'}`,
      );
    }
    assert.equal(secondRequests.filter(value => value === loginRequest).length, 0);
    await secondPage.close();

    assert.ok(apiRequests.includes(`POST ${new URL(testApiBase).origin}/v2/plant/page`));
    assert.ok(apiRequests.includes(
      `GET ${new URL(testApiBase).origin}/plant/statistics/status/count`,
    ));
    assert.ok(apiRequests.includes(
      `GET ${new URL(testApiBase).origin}/user/current`,
    ));
    assert.ok(apiRequests.includes(
      `GET ${new URL(testApiBase).origin}/plant/messageCenter/unread`,
    ));
    assert.ok(apiRequests.includes(
      `POST ${new URL(testApiBase).origin}/plant/messageCenter/page`,
    ));
    const allowedRequests = new Set([
      loginRequest,
      `POST ${new URL(testApiBase).origin}/refreshToken`,
      `POST ${new URL(testApiBase).origin}/v2/plant/page`,
      `GET ${new URL(testApiBase).origin}/plant/statistics/status/count`,
      `GET ${new URL(testApiBase).origin}/user/current`,
      `GET ${new URL(testApiBase).origin}/plant/messageCenter/unread`,
      `POST ${new URL(testApiBase).origin}/plant/messageCenter/page`,
      `GET ${new URL(testApiBase).origin}/countryMap/list`,
      `GET ${new URL(testApiBase).origin}/dictionary/timezone`,
      `GET ${new URL(testApiBase).origin}/dictionary/CURRENCY`,
    ]);
    const permitRequestPrefix = `GET ${new URL(testApiBase).origin}/permit/list/`;
    assert.ok(apiRequests.every(value =>
      allowedRequests.has(value) || value.startsWith(permitRequestPrefix)
    ),
      `unexpected API request: ${apiRequests.join(', ')}`);
    assert.deepEqual(pageErrors, []);
    assert.deepEqual(consoleErrors, []);

    console.log(`Home API browser check passed: ${visibleRows} followed plants and live summary cards.`);
  } finally {
    await browser?.close();
    preview.kill();
  }
}

main().catch(error => {
  console.error(error?.stack || error);
  process.exitCode = 1;
});
