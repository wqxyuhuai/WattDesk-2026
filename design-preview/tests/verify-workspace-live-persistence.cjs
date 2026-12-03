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
    child.once('exit', code => {
      clearTimeout(timer);
      reject(new Error(`Preview server exited early (${code}): ${output}`));
    });
  });
}

async function main() {
  if (!username || !password) {
    console.log('Live workspace persistence check skipped: test credentials are not configured.');
    return;
  }
  const port = await freePort();
  const preview = spawn(process.execPath, ['server.js'], {
    cwd: root,
    env: {
      ...process.env,
      WATTDESK_PREVIEW_PORT: String(port),
      WATTDESK_TEST_API_BASE: testApiBase,
      WATTDESK_TEST_USERNAME: username,
      WATTDESK_TEST_PASSWORD: password,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let browser;
  try {
    await waitForServer(preview);
    browser = await runtime.chromium.launch(runtime.launchOptions);
    const page = await browser.newPage({viewport: {width: 1400, height: 1000}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`http://127.0.0.1:${port}/plants?dataSource=test`, {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForFunction(() => document.documentElement.dataset.ready === 'true', {
      timeout: 30_000,
    });
    await page.locator('.plants-row').first().waitFor({timeout: 30_000});
    const plantIds = await page.locator('.plants-row').evaluateAll(rows =>
      rows.slice(0, 2).map(row => row.dataset.id)
    );
    assert.equal(plantIds.length, 2);

    await page.locator(`.plants-row[data-id="${plantIds[0]}"]`).click();
    await page.waitForURL(url => url.pathname === `/plants/${plantIds[0]}`);
    await page.waitForTimeout(600);
    await page.locator('.workspace-tab').first().click();
    await page.waitForTimeout(400);
    await page.locator(`.plants-row[data-id="${plantIds[1]}"]`).click();
    await page.waitForURL(url => url.pathname === `/plants/${plantIds[1]}`);
    await page.waitForTimeout(600);

    const before = await page.locator('.workspace-tab').evaluateAll(tabs =>
      tabs.map(tab => ({
        id:tab.dataset.tabId,
        label:tab.querySelector('.workspace-tab-label')?.textContent.trim(),
      }))
    );
    assert.equal(before.length, 3);

    await page.reload({waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => document.documentElement.dataset.ready === 'true', {
      timeout: 30_000,
    });
    await page.waitForTimeout(1_200);
    const after = await page.locator('.workspace-tab').evaluateAll(tabs =>
      tabs.map(tab => ({
        id:tab.dataset.tabId,
        label:tab.querySelector('.workspace-tab-label')?.textContent.trim(),
      }))
    );
    assert.deepEqual(after, before, 'refresh preserves live plant tabs, ids and titles');
    const stored = await page.evaluate(() =>
      JSON.parse(sessionStorage.getItem('wattdesk.workspace.v1'))
    );
    assert.equal(stored.tabs.length, before.length);
    assert.equal(stored.activeId, before.at(-1).id);
    assert.deepEqual(errors, []);
    console.log('Live workspace persistence check passed.');
  } finally {
    await browser?.close();
    preview.kill();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
