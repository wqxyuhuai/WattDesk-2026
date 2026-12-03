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
    console.log('Plants API browser check skipped: test credentials are not configured.');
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
    const page = await browser.newPage({viewport: {width: 1440, height: 1000}});
    const apiRequests = [];
    const consoleErrors = [];
    const pageErrors = [];
    page.on('request', request => {
      const url = new URL(request.url());
      if (url.pathname.startsWith('/api/test/') || url.origin === new URL(testApiBase).origin) {
        apiRequests.push(`${request.method()} ${url.origin}${url.pathname}`);
      }
    });
    page.on('console', message => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('pageerror', error => pageErrors.push(error.stack || error.message));

    const baseURL = `http://127.0.0.1:${port}`;
    await page.goto(`${baseURL}/dev/api-login.html?next=/plants`);
    await page.getByLabel(/email/i).fill(username);
    await page.getByLabel(/password/i).fill(password);
    await page.getByRole('button', {name: 'Continue'}).click();
    try {
      await page.waitForFunction(
        () => {
          if (location.pathname === '/plants') return true;
          const text = document.querySelector('#status')?.textContent || '';
          return Boolean(text) && !text.includes('Signing in') && !text.includes('Signed in');
        },
        null,
        {timeout: 15_000},
      );
    } catch {
      throw new Error(`Sign in timed out. Console errors: ${consoleErrors.join(' | ') || 'none'}`);
    }
    if (new URL(page.url()).pathname !== '/plants') {
      const status = await page.locator('#status').textContent();
      throw new Error(`Sign in did not complete: ${status || 'no status message'}`);
    }
    try {
      await page.locator('.plants-row').first().waitFor({state: 'visible', timeout: 12_000});
    } catch {
      const emptyTitle = await page.locator('.plants-empty-title').textContent().catch(() => '');
      const emptyBody = await page.locator('.plants-empty-body').textContent().catch(() => '');
      throw new Error(
        `Live rows did not render. Empty state: ${emptyTitle || 'none'} / ${emptyBody || 'none'}. ` +
        `Page errors: ${pageErrors.join(' | ') || 'none'}. ` +
        `Console errors: ${consoleErrors.join(' | ') || 'none'}. ` +
        `API requests: ${apiRequests.join(', ') || 'none'}.`,
      );
    }

    const rowCount = await page.locator('.plants-row').count();
    assert.ok(rowCount > 0 && rowCount <= 100, `unexpected live row count: ${rowCount}`);
    const order = await page.locator('.plants-row').evaluateAll(rows => rows.map(row => ({
      focused: row.dataset.focus === 'true',
      updated: Number(row.dataset.lastUpdate || 0),
    })));
    let foundUnfocused = false;
    let focusedTime = Number.POSITIVE_INFINITY;
    let unfocusedTime = Number.POSITIVE_INFINITY;
    for(const row of order){
      if(row.focused){
        assert.equal(foundUnfocused, false, 'focused plants must stay before other plants');
        assert.ok(row.updated <= focusedTime, 'focused plants must be newest first');
        focusedTime = row.updated;
      }else{
        foundUnfocused = true;
        assert.ok(row.updated <= unfocusedTime, 'other plants must be newest first');
        unfocusedTime = row.updated;
      }
    }
    const caption = await page.locator('.plants-caption').textContent();
    assert.match(caption, /^Showing \d+ of \d+ plants;/);
    assert.equal(await page.locator('.plants-empty').isVisible(), false);
    assert.equal(
      await page.locator('.plants-th.plants-col-company').count(),
      0,
      'the live Company column starts hidden'
    );
    const columnTrigger = page.locator('.plants-toolbar-actions .plants-icon-button').nth(1);
    await columnTrigger.click();
    await page.locator('.plants-column-row[data-column="company"]').waitFor({state: 'visible'});
    await page.locator('.plants-column-row[data-column="company"]').click();
    await columnTrigger.click();
    try {
      await page.locator('.plants-table-header-table').getByText('Company', {exact: true})
        .waitFor({state: 'attached', timeout: 12_000});
    } catch {
      const headers = await page.locator('.plants-table-header-table th').allTextContents();
      throw new Error(`Company column is missing. Headers: ${headers.join(' | ')}`);
    }
    await page.waitForFunction(
      () => [...document.querySelectorAll('.plants-col-company .plants-text')]
        .some(node => node.textContent.trim() && node.textContent.trim() !== '--'),
      null,
      {timeout: 20_000},
    );
    const unknownName = page.locator('.plants-unknown').first();
    assert.ok(await unknownName.count() > 0, 'a live "?" plant must use the special name treatment');
    assert.equal(await unknownName.locator('.plants-unknown-label').textContent(), '?');
    assert.equal(await unknownName.locator('svg, img').count(), 0, 'the "?" control must not add an info icon');
    await unknownName.hover();
    await page.locator('.plants-tooltip').waitFor({state: 'visible'});
    await page.mouse.move(10, 10);
    await page.waitForFunction(() => !document.querySelector('.plants-tooltip'), null, {
      timeout: 2000,
    });
    const filterTrigger = page.locator('.plants-toolbar-actions .plants-icon-button').first();
    await filterTrigger.click();
    await page.waitForTimeout(360);
    assert.equal(
      await page.locator('.plants-filter-category').filter({hasText: 'Company'}).count(),
      1,
      'the live Company filter is present',
    );
    await page.locator('.plants-filter-category').filter({hasText: 'Company'}).click();
    await page.locator('.plants-filter-company-row').first().waitFor({state: 'visible'});
    assert.ok(await page.locator('.plants-filter-company-row').count() > 1);
    await filterTrigger.click();
    await page.waitForTimeout(260);

    const loginRequest = `POST ${new URL(testApiBase).origin}/login`;
    const refreshTokenRequest = `POST ${new URL(testApiBase).origin}/refreshToken`;
    const plantPageRequest = `POST ${new URL(testApiBase).origin}/v2/plant/page`;
    const companyTreeRequest = `GET ${new URL(testApiBase).origin}/company/tree`;
    const startupRequests = new Set([
      `GET ${new URL(testApiBase).origin}/countryMap/list`,
      `GET ${new URL(testApiBase).origin}/dictionary/timezone`,
      `GET ${new URL(testApiBase).origin}/dictionary/CURRENCY`,
      `GET ${new URL(testApiBase).origin}/user/current`,
      `GET ${new URL(testApiBase).origin}/plant/messageCenter/unread`,
    ]);
    const cachedState = await page.evaluate(() => {
      const raw = localStorage.getItem('wattdesk.api.plants-page.v1');
      if (!raw) return null;
      const value = JSON.parse(raw);
      return {
        count: Array.isArray(value.items) ? value.items.length : 0,
        source: value.source,
        total: value.total,
      };
    });
    assert.deepEqual(
      await page.evaluate(() => ({
        localStorage: Boolean(localStorage.getItem('wattdesk.api.session.v1')),
        cookie: document.cookie.split(';').some(cookie =>
          cookie.trim().startsWith('wattdesk.api.session.v1=')),
      })),
      {localStorage: true, cookie: true},
      'the test session must persist in localStorage and its cookie mirror',
    );
    assert.equal(cachedState?.source, 'test', 'Plants cache must be source-scoped');
    assert.equal(cachedState?.count, rowCount, 'Plants cache must contain the rendered rows');
    assert.equal(cachedState?.total, Number((await page.locator('.plants-caption').textContent())
      .match(/of (\d+) plants/)?.[1] || 0));

    await page.addInitScript(() => {
      window.__plantsRefreshProbe = {
        fullPageLoadingSeen: false,
        skeletonSeen: false,
      };
      const inspect = () => {
        const loadingTitle = [...document.querySelectorAll('.plants-empty-title')]
          .find(node => node.textContent.trim() === 'Loading plants…');
        if (loadingTitle && loadingTitle.offsetParent !== null) {
          window.__plantsRefreshProbe.fullPageLoadingSeen = true;
        }
        if (document.querySelector('.plants-skeleton-row')) {
          window.__plantsRefreshProbe.skeletonSeen = true;
        }
      };
      new MutationObserver(inspect).observe(document, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['hidden', 'class'],
      });
      inspect();
    });

    await page.route('**/v2/plant/page**', async route => {
      await new Promise(resolve => setTimeout(resolve, 2_500));
      await route.continue();
    });
    const revalidated = page.waitForResponse(
      response => response.url().includes('/v2/plant/page') && response.ok(),
      {timeout: 10_000},
    );
    await page.reload({waitUntil: 'domcontentloaded'});
    await page.locator('.plants-row').first().waitFor({state: 'visible', timeout: 900});
    const refreshProbe = await page.evaluate(() => window.__plantsRefreshProbe);
    assert.deepEqual(refreshProbe, {
      fullPageLoadingSeen: false,
      skeletonSeen: false,
    });
    await revalidated;
    await page.unroute('**/v2/plant/page**');
    assert.equal(
      apiRequests.filter(value => value === loginRequest).length,
      1,
      'a browser refresh must reuse the persisted test session',
    );
    assert.ok(apiRequests.includes(loginRequest), 'direct test login request was not observed');
    assert.ok(apiRequests.includes(plantPageRequest), 'direct plant page request was not observed');
    assert.ok(apiRequests.includes(companyTreeRequest), 'company tree request was not observed');
    assert.ok(apiRequests.every(value =>
      value === loginRequest ||
      value === refreshTokenRequest ||
      value === plantPageRequest ||
      value === companyTreeRequest ||
      startupRequests.has(value) ||
      /^GET https?:\/\/[^/]+\/v2\/plant\/[^/]+$/.test(value),
    ), `unexpected API request: ${apiRequests.join(', ')}`);
    assert.deepEqual(pageErrors, []);
    assert.deepEqual(consoleErrors, []);

    await page.evaluate(() => {
      localStorage.removeItem('wattdesk.api.session.v1');
      document.cookie = 'wattdesk.api.session.v1=; Path=/; Max-Age=0; SameSite=Lax';
    });
    await page.reload();
    await page.locator('.plants-row').first().waitFor({state: 'visible', timeout: 15_000});
    assert.equal(await page.getByText('Sign in to load test data', {exact: true}).count(), 0);
    assert.equal(
      apiRequests.filter(value => value === loginRequest).length,
      1,
      'the local test service must restore the session without another manual login',
    );
    assert.deepEqual(
      await page.evaluate(() => ({
        localStorage: Boolean(localStorage.getItem('wattdesk.api.session.v1')),
        cookie: document.cookie.split(';').some(cookie =>
          cookie.trim().startsWith('wattdesk.api.session.v1=')),
      })),
      {localStorage: true, cookie: true},
    );

    await page.evaluate(() => {
      const expired = JSON.stringify({
        accessToken: 'expired-access',
        refreshToken: 'expired-refresh',
      });
      localStorage.setItem('wattdesk.api.session.v1', expired);
      document.cookie = `wattdesk.api.session.v1=${encodeURIComponent(expired)}; Path=/; SameSite=Lax`;
    });
    await page.reload();
    await page.locator('.plants-row').first().waitFor({state: 'visible', timeout: 15_000});
    assert.equal(await page.getByText('Sign in to load test data', {exact: true}).count(), 0);
    assert.equal(
      apiRequests.filter(value => value === loginRequest).length,
      1,
      'an expired persisted token must recover without another manual login',
    );
    assert.deepEqual(pageErrors, []);
    assert.deepEqual(consoleErrors, []);

    console.log(`Plants API browser check passed: ${rowCount} rows loaded.`);
  } finally {
    await browser?.close();
    preview.kill();
  }
}

main().catch(error => {
  console.error(error?.stack || error);
  process.exitCode = 1;
});
