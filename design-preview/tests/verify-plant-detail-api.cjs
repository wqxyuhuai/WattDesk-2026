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
    console.log('Plant detail API browser check skipped: test credentials are not configured.');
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
    const context = await browser.newContext({viewport: {width: 1440, height: 1000}});
    const page = await context.newPage();
    const apiRequests = [];
    const pageErrors = [];
    const consoleErrors = [];
    page.on('request', request => {
      const url = new URL(request.url());
      if (url.origin === new URL(testApiBase).origin) {
        apiRequests.push(`${request.method()} ${url.pathname}`);
      }
    });
    page.on('pageerror', error => pageErrors.push(error.stack || error.message));
    page.on('console', message => {
      if (message.type() === 'error') {
        const location = message.location().url || 'unknown';
        if (location.includes('api.mapbox.com') && message.text().includes('Failed to load resource')) {
          return;
        }
        if (
          location.includes('/plant/alarm/record/complete/group') &&
          message.text().includes('500 (Internal Server Error)')
        ) {
          return;
        }
        consoleErrors.push(`${message.text()} @ ${location}`);
      }
    });
    page.on('requestfailed', request => {
      const url = new URL(request.url());
      if (url.origin === new URL(testApiBase).origin) {
        consoleErrors.push(
          `${request.method()} ${url.pathname} failed: ${request.failure()?.errorText || 'unknown error'}`,
        );
      }
    });

    const baseURL = `http://127.0.0.1:${port}`;
    await page.goto(`${baseURL}/plants?dataSource=test`, {waitUntil: 'domcontentloaded'});
    await page.locator('.plants-row').first().waitFor({state: 'visible', timeout: 15_000});
    const plantRow = page.locator('.plants-row').first();
    const plantId = await plantRow.getAttribute('data-id');
    const plantName = (await plantRow.locator('.plants-name').textContent()).trim();
    const plantListStatus = (await plantRow.locator('.plants-health').textContent()).trim();
    const plantListConnection = await plantRow
      .locator('.plants-cell--connection .plants-connection-glyph')
      .getAttribute('aria-label');
    await plantRow.click();
    await page.waitForURL(url => url.pathname === `/plants/${plantId}`, {timeout: 5_000});

    await page.locator('.plant-overview-canvas').waitFor({state: 'visible', timeout: 25_000});
    assert.equal(
      (await page.locator('.plants-detail-title').textContent()).trim(),
      plantName,
    );
    assert.equal(await page.title(), `WattDesk · ${plantName}`);
    assert.equal(await page.locator('.plant-overview-missing').count(), 0);
    const liveContext = await page.locator('.plant-overview-context-item').evaluateAll(items =>
      items.map(item => ({
        text:item.innerText.trim(),
        top:item.getBoundingClientRect().top,
      }))
    );
    assert.equal(liveContext.length, 4, 'live Overview keeps all four context values');
    assert.equal(liveContext[0].text, plantListStatus, 'Overview status matches the Plants list');
    assert.equal(liveContext[1].text, plantListConnection, 'Overview connection matches the Plants list');
    assert.match(liveContext[2].text, /^-?\d+(?:\.\d+)?°C · \S.+$/, 'weather uses live temperature and description');
    assert.match(liveContext[3].text, / · \d{2}:\d{2}$/, 'location uses the resolved live local time');
    assert.ok(
      Math.max(...liveContext.map(item => item.top)) - Math.min(...liveContext.map(item => item.top)) <= 1,
      'live plant context stays on one desktop row',
    );
    const clockPage = await context.newPage();
    try {
      await clockPage.clock.install({time: new Date('2026-12-02T03:10:20.000Z')});
      await clockPage.goto(`${baseURL}/plants/${plantId}?dataSource=test`, {
        waitUntil: 'domcontentloaded',
      });
      await clockPage.waitForFunction(() =>
        document.documentElement.dataset.ready === 'true'
      );
      await clockPage.locator('.plant-overview-canvas').waitFor({state: 'visible', timeout: 25_000});
      const clockValue = clockPage.locator(
        '.plant-overview-context-item--location .plant-overview-context-value'
      );
      const beforeClock = (await clockValue.textContent()).trim();
      assert.match(beforeClock, / · \d{2}:\d{2}$/, 'live context starts with a real local clock');
      await clockPage.clock.fastForward(60_000);
      await clockPage.waitForFunction(previous =>
        document.querySelector(
          '.plant-overview-context-item--location .plant-overview-context-value'
        )?.textContent.trim() !== previous,
        beforeClock,
      );
      const afterClock = (await clockValue.textContent()).trim();
      const beforeMinutes = Number(beforeClock.match(/(\d{2}):(\d{2})$/).slice(1).reduce(
        (total, part, index) => total + Number(part) * (index === 0 ? 60 : 1),
        0,
      ));
      const afterMinutes = Number(afterClock.match(/(\d{2}):(\d{2})$/).slice(1).reduce(
        (total, part, index) => total + Number(part) * (index === 0 ? 60 : 1),
        0,
      ));
      assert.equal(
        (afterMinutes - beforeMinutes + 1440) % 1440,
        1,
        'the live context clock advances without a page reload',
      );
    } finally {
      await clockPage.close();
    }
    const ticketPage = await context.newPage();
    let releasePermissionRequest = null;
    let markPermissionRequested = null;
    const permissionRequested = new Promise(resolve => {
      markPermissionRequested = resolve;
    });
    const permissionGate = new Promise(resolve => {
      releasePermissionRequest = resolve;
    });
    await ticketPage.route('**/permit/list/**', async route => {
      markPermissionRequested();
      await permissionGate;
      await route.continue();
    });
    try {
      await ticketPage.goto(`${baseURL}/plants/${plantId}/tickets?dataSource=test`, {
        waitUntil: 'domcontentloaded',
      });
      await ticketPage.locator('.plant-service-tickets-modal').waitFor({
        state: 'visible',
        timeout: 25_000,
      });
      await Promise.race([
        permissionRequested,
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Ticket permissions were not requested.')), 10_000)
        ),
      ]);
      const modalNewTicket = ticketPage.locator(
        '.plant-service-tickets-modal .service-modal-new-ticket'
      );
      assert.equal(
        await modalNewTicket.isVisible(),
        true,
        'New ticket is visible as soon as the modal toolbar renders',
      );
      assert.equal(
        await modalNewTicket.isDisabled(),
        true,
        'New ticket waits for the permission response without leaving the toolbar',
      );
      assert.equal(
        await modalNewTicket.evaluate(button => getComputedStyle(button).opacity),
        '1',
        'the pending New ticket action keeps its final visual weight while permissions load',
      );
      const pendingSize = await modalNewTicket.evaluate(button => ({
        width: button.offsetWidth,
        height: button.offsetHeight,
      }));
      releasePermissionRequest();
      await ticketPage.waitForFunction(() =>
        !document.querySelector(
          '.plant-service-tickets-modal .service-modal-new-ticket'
        )?.disabled
      );
      const resolvedSize = await modalNewTicket.evaluate(button => ({
        width: button.offsetWidth,
        height: button.offsetHeight,
      }));
      assert.equal(await modalNewTicket.isVisible(), true);
      assert.deepEqual(
        resolvedSize,
        pendingSize,
        'permission resolution enables New ticket without shifting the toolbar',
      );
    } finally {
      releasePermissionRequest?.();
      await ticketPage.close();
    }
    assert.equal(
      (await page.locator('.plant-statistics-period-label').textContent()).trim(),
      'Today',
    );
    assert.deepEqual(
      await page.locator('.plant-overview-statistics-view').evaluateAll(views => views.map(view => ({
        mode: view.dataset.periodView,
        hidden: view.hidden,
      }))),
      [
        {mode: 'day', hidden: false},
        {mode: 'month', hidden: true},
        {mode: 'year', hidden: true},
        {mode: 'total', hidden: true},
      ],
    );
    assert.deepEqual(
      await page.locator('.plant-overview-day-view .plant-overview-day-title').allTextContents(),
      ['Energy', 'Savings', 'Self-powered', 'Current state'],
    );
    await page.addInitScript(() => {
      const added = new WeakSet();
      const counts = {
        added: {canvas:0, trend:0, trendSvg:0, statistics:0, statisticsCharts:0},
        removed: {canvas:0, trend:0, trendSvg:0, statistics:0, statisticsCharts:0},
      };
      const bump = (node, selector, key, phase) => {
        if (!node || node.nodeType !== 1) return;
        const matches = [
          ...(node.matches?.(selector) ? [node] : []),
          ...(node.querySelectorAll?.(selector) || []),
        ];
        for (const match of matches) {
          if (phase === 'added') {
            if (added.has(match)) continue;
            added.add(match);
          }
          counts[phase][key] += 1;
        }
      };
      new MutationObserver(records => {
        for (const record of records) {
          const phase = record.addedNodes.length ? 'added' : 'removed';
          for (const node of [...record.addedNodes, ...record.removedNodes]) {
            bump(node, '.plant-overview-canvas', 'canvas', phase);
            bump(node, '.plant-overview-trend', 'trend', phase);
            bump(node, '.plant-overview-trend-svg', 'trendSvg', phase);
            bump(node, '.plant-overview-stats', 'statistics', phase);
            bump(node, '.plant-overview-stat-chart', 'statisticsCharts', phase);
          }
        }
      }).observe(document, {childList: true, subtree: true});
      window.__overviewCacheProbe = counts;
    });
    await page.reload({waitUntil: 'domcontentloaded'});
    await page.locator('.plant-overview-canvas').waitFor({state: 'visible', timeout: 25_000});
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready',
      {timeout: 25_000}
    );
    const chartMountsAtReady = await page.evaluate(() =>
      window.__overviewCacheProbe.added.statisticsCharts
    );
    await page.waitForTimeout(1_400);
    assert.equal(
      await page.evaluate(() => window.__overviewCacheProbe.added.statisticsCharts),
      chartMountsAtReady,
      'background Statistics revalidation must not remount an already visible chart',
    );
    assert.deepEqual(
      await page.evaluate(() => window.__overviewCacheProbe),
      {
        added: {
          canvas:1,
          trend:1,
          trendSvg:1,
          statistics:1,
          statisticsCharts:chartMountsAtReady,
        },
        removed: {canvas:0, trend:0, trendSvg:0, statistics:0, statisticsCharts:0},
      },
      'cached detail revalidation must update in place without remounting the Overview charts',
    );

    const focusRequests = [];
    await page.route('**/v2/plant/focus', async route => {
      focusRequests.push(JSON.parse(route.request().postData() || '{}'));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({code: '0000', msg: '', data: true}),
      });
    });
    const favorite = page.locator('.plants-detail-favorite');
    const initialFavorite = await favorite.getAttribute('aria-pressed');
    await favorite.click();
    await page.waitForFunction(
      previous => document.querySelector('.plants-detail-favorite')?.getAttribute('aria-pressed') !== previous,
      initialFavorite,
    );
    await favorite.click();
    await page.waitForFunction(
      previous => document.querySelector('.plants-detail-favorite')?.getAttribute('aria-pressed') === previous,
      initialFavorite,
    );
    assert.equal(focusRequests.length, 2);
    assert.equal(focusRequests[0].plantId, plantId);
    assert.equal(focusRequests[1].focus, !focusRequests[0].focus);
    await page.unroute('**/v2/plant/focus');
    assert.match(await page.locator('.plant-overview-live-faults').textContent(), /No ongoing faults|alerts/);
    assert.match(
      await page.locator('.plant-overview-live-logs').textContent(),
      /Inverter online|Battery online|No system logs/,
    );
    assert.match(
      await page.locator('.plant-overview-live-tickets').textContent(),
      /NO\.\d+|No ongoing service tickets/,
    );
    const faultRequests = [];
    page.on('request', request => {
      const pathname = new URL(request.url()).pathname;
      if (pathname.startsWith('/plant/alarm/record/')) faultRequests.push(pathname);
    });
    let failClosedGroupOnce = true;
    await page.route('**/plant/alarm/record/complete/group*', async route => {
      if (failClosedGroupOnce) {
        failClosedGroupOnce = false;
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({code: '5000', msg: 'Synthetic alarm failure', data: null}),
        });
        return;
      }
      await route.continue();
    });
    await page.locator('.plant-overview-live-faults').click();
    await page.waitForURL(url => url.pathname === `/plants/${plantId}/faults`);
    await page.locator('.fault-warning-load-state[data-state="error"]').waitFor({
      state:'visible',
      timeout:15_000,
    });
    assert.ok(faultRequests.includes('/plant/alarm/record/ongoing/list'));
    assert.ok(faultRequests.includes('/plant/alarm/record/complete/group'));
    await page.locator('.fault-warning-retry').click();
    await page.waitForFunction(() =>
      !document.querySelector('.fault-warning-load-state') &&
      (document.querySelector('.fault-warning-event') ||
       document.querySelector('.fault-warning-empty'))
    , null, {timeout:30_000});
    assert.ok(
      await page.locator('.fault-warning-event').count() > 0 ||
      await page.locator('.fault-warning-empty').count() > 0,
      'the live Fault modal renders API events or a real empty state after retry',
    );
    const firstMonth = page.locator('.fault-warning-month-toggle[aria-expanded="true"]').first();
    const monthRequests = faultRequests
      .filter(path => path === '/plant/alarm/record/complete/month/list').length;
    if (await firstMonth.count()) {
      const firstMonthCount = Number.parseInt(
        (await firstMonth.locator('.fault-warning-month-count').textContent()).trim(),
        10,
      );
      assert.equal(
        await page.locator('.fault-warning-event').count(),
        firstMonthCount,
        'the live Fault modal mounts only the currently expanded month',
      );
    } else {
      assert.equal(monthRequests, 0, 'a plant with only ongoing events does not request closed months');
    }
    assert.equal(
      monthRequests,
      await firstMonth.count() ? 1 : 0,
      'opening the modal requests only the initially expanded closed month when one is auto-selected',
    );
    await page.unroute('**/plant/alarm/record/complete/group*');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.fault-warning-modal'));
    await page.waitForFunction(
      path => location.pathname === path,
      `/plants/${plantId}`,
    );

    for (const section of ['logs', 'tickets']) {
      const card = page.locator(`.plant-overview-live-${section}`);
      assert.equal(await card.getAttribute('role'), 'link');
      assert.ok((await card.getAttribute('class')).includes('is-clickable'));
      await card.click();
      await page.waitForURL(url => url.pathname === `/plants/${plantId}/${section}`);
      await page.goBack();
      await page.waitForURL(url => url.pathname === `/plants/${plantId}`);
      await page.locator('.plant-overview-canvas').waitFor({state: 'visible'});
    }

    const batteryDevice = page.locator('.plant-overview-device[data-device="bms"]').first();
    if (await batteryDevice.count()) {
      const batteryStatisticsRequests = [];
      await page.route('**/tsd/bat/statistic/**', async route => {
        batteryStatisticsRequests.push(new URL(route.request().url()).pathname);
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: '0000',
            msg: '',
            data: {
              totalCharge: 13.25,
              totalDischarge: 11.4,
              totalChargeTrend: Array.from({length:30},(_, index) => 700 + index),
              dioxide: 10.4,
              trees: 0.9,
              carbons: 3.9,
            },
          }),
        });
      });
      await batteryDevice.click();
      await page.locator(
        '.plant-overview-device-statistics[data-statistics-state="ready"]'
      ).waitFor({state:'visible', timeout:10_000});
      assert.equal(batteryStatisticsRequests.length, 1, 'Battery statistics requests its own subsystem endpoint');
      assert.match(batteryStatisticsRequests[0], /\/tsd\/bat\/statistic\//);
      assert.deepEqual(
        await page.locator('.plant-device-statistics-battery-label').allTextContents(),
        ['Total charged', 'Total discharged'],
      );
      assert.match(
        await page.locator('.plant-device-statistics-impact-list').textContent(),
        /3.9 kgCoal saved10.4 kgCO2 emission avoided0.9Trees saved/,
      );
      assert.doesNotMatch(
        await page.locator('.plant-overview-device-statistics').innerText(),
        /State of charge|Installed capacity|Firmware|Model/i,
        'Battery statistics omits low-value device metadata',
      );
      await page.unroute('**/tsd/bat/statistic/**');
      await page.locator('.plant-overview-device[data-device="inverter"]').click();
      await page.locator('.plant-overview-day-statistics').waitFor({state:'visible'});
    }

    const savingsText = await page.locator('.plant-overview-total-metric')
      .filter({hasText: 'Savings'}).locator('.plant-overview-total-value').textContent();
    assert.match(savingsText, /^kr \d+(?:\.\d+)?$/);
    assert.ok(
      Number.parseFloat(savingsText.replace(/[^\d.-]/g, '')) > 0,
      'total savings must come from the Total API',
    );

    await page.locator('.plants-detail-tab[data-section="devices"]').click();
    await page.waitForURL(url => url.pathname === `/plants/${plantId}/devices`);
    await page.locator('.plants-device-card').first().waitFor({state: 'visible', timeout: 10_000});
    const cards = page.locator('.plants-device-card');
    const deviceCount = await cards.count();
    assert.ok(deviceCount >= 2, 'the live device list must include the returned devices');
    assert.ok(await page.locator('.plants-device-card[data-device-type="inverter"]').count() >= 1);
    assert.ok(await page.locator('.plants-device-card[data-device-type="bms"]').count() >= 1);
    assert.equal(await page.getByRole('button', {name: 'Add device'}).count(), 1);
    assert.ok(await page.locator('.plants-device-actions:visible').count() >= 1);

    const sortRequests = [];
    let resolveSortRequest;
    const sortObserved = new Promise(resolve => {
      resolveSortRequest = resolve;
    });
    await page.route('**/plant/subSys/sort', async route => {
      sortRequests.push({
        method: route.request().method(),
        body: route.request().postDataJSON(),
      });
      resolveSortRequest();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({code: '0000', msg: '', data: true}),
      });
    });
    const orderBeforeSort = await page.locator('.plants-device-card').evaluateAll(
      cards => cards.map(card => card.dataset.deviceId),
    );
    await page.locator('.plants-device-card').evaluateAll(cards => {
      for(const card of cards)card.dataset.sortProbe='stable';
    });
    const firstHandle = page.locator('.plants-device-drag').first();
    await firstHandle.focus();
    await page.keyboard.down('Alt');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.up('Alt');
    await sortObserved;
    await page.getByText('Device order updated', {exact: true}).waitFor({
      state: 'visible',
      timeout: 15_000,
    });
    assert.equal(sortRequests.length, 1, 'a keyboard reorder submits exactly one sort request');
    assert.equal(sortRequests[0].method, 'PUT');
    assert.equal(sortRequests[0].body.length, deviceCount, 'the sort request includes every device in the plant');
    assert.deepEqual(
      sortRequests[0].body.map(entry => entry.sorted),
      Array.from({length: deviceCount}, (_, index) => index),
      'the sort request writes one continuous zero-based order',
    );
    assert.ok(
      sortRequests[0].body.every(entry => String(entry.subSysId || '').length > 0),
      'the sort request always includes each product subSysId',
    );
    assert.deepEqual(
      await page.locator('.plants-device-card').evaluateAll(cards =>
        cards.map(card => card.dataset.deviceId),
      ),
      [orderBeforeSort[1], orderBeforeSort[0], ...orderBeforeSort.slice(2)],
      'the successful live sort keeps the optimistic order instead of restoring a stale reload order',
    );
    assert.equal(
      await page.locator('.plants-device-card[data-sort-probe="stable"]').count(),
      deviceCount,
      'live sorting updates the existing rows without flashing through a full detail rerender',
    );
    await page.unroute('**/plant/subSys/sort');

    await page.route('**/plant/product/sn/MQMOCKINV20', route => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        code: '0000',
        msg: '',
        data: {
          status: false,
          failedMessage: 'This SN is already registered to another device.',
        },
      }),
    }));
    await page.getByRole('button', {name: 'Add device'}).click();
    await page.getByLabel('Device SN').fill('MQMOCKINV20');
    await page.getByLabel('Device name').fill('Duplicate device');
    await page.getByLabel('Device SN').blur();
    await page.waitForFunction(() => {
      return [...document.querySelectorAll('.plants-device-field-error')]
        .some(error => !error.hidden && error.textContent.trim());
    });
    assert.equal(
      await page.getByLabel('Device SN').evaluate(input =>
        input.closest('.plants-device-field')?.querySelector('.plants-device-field-error')?.textContent
      ).then(Boolean),
      true,
      'SN validation error must render under the SN field',
    );
    const immediateInvalidState = await page.getByLabel('Device SN').evaluate(input => ({
      ariaInvalid: input.getAttribute('aria-invalid'),
      className: input.closest('.plants-device-field-control')?.className,
    }));
    assert.equal(immediateInvalidState.ariaInvalid, 'true', 'SN error immediately marks the input invalid');
    assert.match(immediateInvalidState.className || '', /\bis-invalid\b/, 'SN error immediately applies the shared field state');
    const editFieldCSS = await page.evaluate(async () => {
      const response = await fetch('/src/components/edit-field.css', {cache: 'no-store'});
      return response.text();
    });
    assert.match(editFieldCSS, /\.wd-edit-field--adaptive\.is-invalid[\s\S]*border-color:var\(--wd-edit-field-invalid-outline\)/);
    assert.match(editFieldCSS, /--wd-edit-field-invalid-fill:/);
    await page.keyboard.press('Escape');
    await page.getByRole('heading', {name: 'Add device'}).waitFor({state: 'hidden'});
    await page.unroute('**/plant/product/sn/MQMOCKINV20');

    await page.route('**/plant/product/sn/VALID-SN', route => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        code: '0000',
        msg: '',
        data: {
          status: true,
          subSysId: 'mock-subsystem',
          defaultSubSysName: 'Auto device',
          hasCheckCode: true,
        },
      }),
    }));
    await page.getByRole('button', {name: 'Add device'}).click();
    await page.getByLabel('Device SN').fill('VALID-SN');
    await page.getByLabel('Device SN').blur();
    await page.waitForFunction(() => {
      const name = document.querySelector('input[aria-label="Device name"], .plants-device-field:nth-of-type(2) input');
      const check = document.querySelector('.plants-device-field:nth-of-type(3) input');
      return name?.value === 'Auto device' && check && !check.closest('label').hidden;
    }, null, {timeout: 10_000});
    assert.equal(await page.getByLabel('Device name').inputValue(), 'Auto device');
    assert.equal(await page.getByLabel('Check code').isVisible(), true);
    await page.locator('.plants-device-dialog-actions')
      .getByRole('button', {name: 'Cancel'})
      .evaluate(button => button.click());
    await page.getByRole('heading', {name: 'Add device'}).waitFor({state: 'hidden'});
    await page.unroute('**/plant/product/sn/VALID-SN');

    const inverterCard = page.locator('.plants-device-card[data-device-type="inverter"]').first();
    await inverterCard.getByRole('button', {name: /Check firmware/}).click();
    await page.getByText('Latest V8', {exact: false}).waitFor({state: 'visible', timeout: 10_000});
    await page.keyboard.press('Escape');
    await page.getByText('Latest V8', {exact: false}).waitFor({state: 'hidden'});

    const more = inverterCard.getByRole('button', {name: /More actions/});
    await more.click();
    await page.getByText('Rename', {exact: true}).click();
    await page.getByRole('heading', {name: 'Rename device'}).waitFor({state: 'visible'});
    await page.locator('.plants-device-dialog-actions')
      .getByRole('button', {name: 'Cancel'})
      .evaluate(button => button.click());
    await page.getByRole('heading', {name: 'Rename device'}).waitFor({state: 'hidden'});

    await more.click();
    await page.getByText('Replace device', {exact: true}).click();
    await page.getByRole('heading', {name: 'Replace device'}).waitFor({state: 'visible'});
    await page.locator('.plants-device-dialog-actions')
      .getByRole('button', {name: 'Cancel'})
      .evaluate(button => button.click());
    await page.getByRole('heading', {name: 'Replace device'}).waitFor({state: 'hidden'});

    await more.click();
    await page.getByText('Unbind device', {exact: true}).click();
    await page.getByRole('heading', {name: 'Unbind device'}).waitFor({state: 'visible'});
    await page.locator('.plants-device-confirm-actions')
      .getByRole('button', {name: 'Cancel'})
      .evaluate(button => button.click());
    await page.getByRole('heading', {name: 'Unbind device'}).waitFor({state: 'hidden'});

    await page.locator('.plants-detail-tab[data-section="site-v2"]').click();
    await page.waitForURL(url => url.pathname === `/plants/${plantId}/site-v2`);
    await page.locator('.plant-site-details-v2').waitFor({state: 'visible', timeout: 10_000});
    assert.equal(await page.getByRole('button', {name: 'Edit', exact: true}).count(), 1);
    assert.equal((await page.locator('.site-v2-map-country').textContent()).trim(), 'China');
    assert.ok(await page.locator('.site-v2-owner').count() > 0, 'live owners must replace demo owners');
    assert.ok(await page.locator('.site-v2-picture-image').count() > 0, 'the API plant picture must render');
    assert.ok((await page.locator('.site-v2-map-address').textContent()).trim().length > 0);
    const currentOwnerEmail = await page
      .locator('.site-v2-owner-meta [data-copy-value]')
      .first()
      .getAttribute('data-copy-value');
    const ownerBindings = [];
    const ownerChecks = [];
    await page.route('**/user/email/check**', async route => {
      const email = new URL(route.request().url()).searchParams.get('email');
      ownerChecks.push(email);
      const existing = email === 'existing.owner@example.com';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: '0000',
          msg: '',
          data: existing
            ? {
                ownerType: 1,
                userId: 'existing-owner',
                sex: 2,
                name: 'Existing Owner',
                mobile: '13900001111',
                bindPlant: false,
              }
            : {
                ownerType: 0,
                userId: null,
                sex: null,
                name: null,
                mobile: null,
                bindPlant: false,
              },
        }),
      });
    });
    await page.route('**/owner/bind', async route => {
      ownerBindings.push(route.request().postDataJSON());
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({code: '0000', msg: '', data: true}),
      });
    });
    await page.getByRole('button', {name: 'Add account'}).click();
    const ownerDialog = page.getByRole('dialog', {name: 'Add owner'});
    await ownerDialog.waitFor({state: 'visible'});
    assert.equal(await ownerDialog.locator('.plants-device-dialog-title-icon').count(), 1, 'Add owner exposes a title icon');
    assert.match(
      await ownerDialog.locator('.plants-device-dialog-title-glyph').evaluate(node => getComputedStyle(node).getPropertyValue('--icon-mask')),
      /icons\/account\/add-user\.svg/,
      'Add owner uses the semantic account icon',
    );
    const ownerEmail = ownerDialog.getByLabel('Email', {exact: true});
    const mobileField = ownerDialog.locator('.site-v2-account-field').nth(2);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const mobileHeightBeforeError = (await mobileField.boundingBox()).height;
    await ownerEmail.fill(currentOwnerEmail);
    await ownerEmail.blur();
    const duplicateOwnerError = ownerDialog.locator('.site-v2-account-field-error:not([hidden])');
    await duplicateOwnerError.waitFor({state: 'visible'});
    assert.match(await duplicateOwnerError.innerText(), /This account is already an owner of this plant\./);
    const mobileHeightAfterError = (await mobileField.boundingBox()).height;
    assert.ok(
      mobileHeightAfterError <= mobileHeightBeforeError + 1,
      `an Email error does not grow the Mobile field (${mobileHeightBeforeError} → ${mobileHeightAfterError})`,
    );
    assert.equal(await ownerDialog.getByRole('button', {name: 'Add owner', exact: true}).isDisabled(), true, 'duplicate owner emails disable submission');
    assert.equal(ownerBindings.length, 0, 'an existing plant owner is blocked inside the dialog before any bind request');
    await ownerEmail.fill('existing.owner@example.com');
    await ownerEmail.blur();
    const existingAccountFeedback = ownerDialog.locator('.site-v2-account-form-feedback');
    await existingAccountFeedback.waitFor({state: 'visible'});
    assert.match(await existingAccountFeedback.innerText(), /This email is already registered\. Existing account details have been filled in\./);
    assert.equal(await ownerDialog.getByLabel('Name', {exact: true}).inputValue(), 'Existing Owner');
    assert.equal(await ownerDialog.getByLabel('Mobile', {exact: true}).inputValue(), '13900001111');
    assert.equal(await ownerDialog.getByLabel('Name', {exact: true}).isDisabled(), true);
    assert.equal(await ownerDialog.getByLabel('Mobile', {exact: true}).isDisabled(), true);
    assert.deepEqual(ownerChecks, ['existing.owner@example.com']);
    await ownerDialog.getByRole('button', {name: 'Add owner', exact: true}).click();
    const existingOwnerSuccess = page.getByRole('dialog', {name: 'Owner added'});
    await existingOwnerSuccess.waitFor({state: 'visible'});
    assert.match(await existingOwnerSuccess.innerText(), /Existing Owner can now access this plant\./);
    await page.locator('.site-v2-owner-meta [data-copy-value="existing.owner@example.com"]').waitFor();
    assert.equal(ownerBindings.length, 1, 'submitting the dialog sends one owner bind request');
    assert.deepEqual(ownerBindings[0], {
      plantId,
      email: 'existing.owner@example.com',
      ownerName: 'Existing Owner',
      mobile: '13900001111',
      sex: 2,
      ownerType: 1,
    });
    await existingOwnerSuccess.getByRole('button', {name: 'OK', exact: true}).click();
    await existingOwnerSuccess.waitFor({state: 'hidden'});
    await page.locator('.site-v2-account-dialog').waitFor({state: 'detached'});
    await page.getByRole('button', {name: 'Add account'}).click();
    const newOwnerDialog = page.getByRole('dialog', {name: 'Add owner'});
    await newOwnerDialog.waitFor({state: 'visible'});
    await newOwnerDialog.getByLabel('Name', {exact: true}).fill('Brand New Owner');
    await newOwnerDialog.getByLabel('Email', {exact: true}).fill('brand.new.owner@example.com');
    await newOwnerDialog.getByLabel('Email', {exact: true}).blur();
    const newAccountFeedback = newOwnerDialog.locator('.site-v2-account-form-feedback');
    await newAccountFeedback.waitFor({state: 'visible'});
    assert.match(await newAccountFeedback.innerText(), /A new owner account will be created with the default password\./);
    assert.equal(await newOwnerDialog.getByLabel('Name', {exact: true}).isDisabled(), false);
    assert.equal(await newOwnerDialog.getByRole('button', {name: 'Add owner', exact: true}).isEnabled(), true);
    await newOwnerDialog.getByRole('button', {name: 'Add owner', exact: true}).click();
    const newOwnerSuccess = page.getByRole('dialog', {name: 'New owner added'});
    await newOwnerSuccess.waitFor({state: 'visible'});
    assert.match(await newOwnerSuccess.innerText(), /Brand New Owner/);
    assert.match(await newOwnerSuccess.innerText(), /brand\.new\.owner@example\.com/);
    assert.match(await newOwnerSuccess.innerText(), /Watt4freedom!/);
    assert.equal(await newOwnerSuccess.getByRole('button', {name: 'Copy all', exact: true}).isVisible(), true);
    await page.locator('.site-v2-owner-meta [data-copy-value="brand.new.owner@example.com"]').waitFor();
    await page.screenshot({path: path.join(__dirname, 'output', 'plant-detail-add-owner-success.png')});
    assert.equal(ownerBindings.length, 2, 'a new owner also submits one bind request');
    assert.deepEqual(ownerBindings[1], {
      plantId,
      email: 'brand.new.owner@example.com',
      ownerName: 'Brand New Owner',
      mobile: '',
      sex: 1,
      ownerType: 0,
      password: 'Watt4freedom!',
    });
    await newOwnerSuccess.getByRole('button', {name: 'Done', exact: true}).click();
    await newOwnerSuccess.waitFor({state: 'hidden'});
    await page.unroute('**/user/email/check**');
    await page.unroute('**/owner/bind');
    await page.getByRole('button', {name: 'Add visitor'}).click();
    const visitorDialog = page.getByRole('dialog', {name: 'Add visitor'});
    await visitorDialog.waitFor({state: 'visible'});
    assert.equal(await visitorDialog.locator('.plants-device-dialog-title-icon').count(), 1, 'Add visitor exposes a title icon');
    assert.match(
      await visitorDialog.locator('.plants-device-dialog-title-glyph').evaluate(node => getComputedStyle(node).getPropertyValue('--icon-mask')),
      /masks\/teams\.svg/,
      'Add visitor uses the semantic visitor icon',
    );
    await visitorDialog.locator('.plants-device-dialog-close').click();
    const pictureInput = page.locator('.site-v2-panel--media input[type="file"]');
    assert.equal(await pictureInput.count(), 1, 'Add picture is backed by a direct file picker');
    assert.equal(await pictureInput.evaluate(input => input.multiple), true, 'Add picture accepts multiple files');
    assert.equal(await pictureInput.getAttribute('accept'), 'image/jpeg,image/png', 'Add picture only accepts JPEG and PNG files');
    assert.equal(await page.getByRole('dialog', {name: 'Add picture'}).count(), 0, 'Add picture does not ask for a URL');
    await page.locator('.site-v2-owner-options').first().click();
    await page.getByText('Manage access', {exact: true}).click();
    const accessDialog = page.getByRole('dialog', {name: 'Manage access'});
    await accessDialog.waitFor({state: 'visible', timeout: 10_000});
    assert.match(
      await accessDialog.locator('.plants-device-dialog-title-glyph').evaluate(node => getComputedStyle(node).getPropertyValue('--icon-mask')),
      /inverter-settings\/lock\.svg/,
      'Manage access uses the semantic permission lock icon',
    );
    await accessDialog.locator('.plants-device-dialog-close').click();
    await page.locator('.site-v2-owner-options').first().click();
    await page.getByText('Reset password', {exact: true}).click();
    const resetOwnerDialog = page.getByRole('dialog', {name: 'Reset password?'});
    await resetOwnerDialog.waitFor({state: 'visible'});
    assert.match(
      await resetOwnerDialog.locator('.plants-device-confirm-mark .plants-device-action-icon').evaluate(node => getComputedStyle(node).getPropertyValue('--icon-mask')),
      /icons\/account\/modify-password\.svg/,
      'Reset password uses the semantic password icon',
    );
    const passwordResets = [];
    await page.route('**/user/password/reset/*', async route => {
      passwordResets.push(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({code: '0000', msg: '', data: true}),
      });
    });
    await resetOwnerDialog.locator('.plants-device-confirm-actions').getByRole('button', {name: 'Reset password', exact: true}).click();
    const passwordSuccess = page.getByRole('dialog', {name: 'Password reset successful'});
    await passwordSuccess.waitFor({state: 'visible'});
    assert.equal(passwordResets.length, 1, 'reset password sends one mocked reset request');
    assert.match(await passwordSuccess.innerText(), /Watt4freedom!/);
    assert.match(await passwordSuccess.innerText(), new RegExp(currentOwnerEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    await passwordSuccess.getByRole('button', {name: 'Done', exact: true}).click();
    await passwordSuccess.waitFor({state: 'hidden'});
    await page.unroute('**/user/password/reset/*');

    const plantUpdates = [];
    await page.route('**/v2/plant', async route => {
      if (route.request().method() !== 'PUT') return route.continue();
      plantUpdates.push(route.request().postDataJSON());
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({code: '0000', msg: '', data: true}),
      });
    });
    await page.getByRole('button', {name: 'Edit', exact: true}).click();
    await page.locator('.plant-site-details-v2.is-editing').waitFor({state: 'visible'});
    assert.equal(await page.locator('.site-v2-map-select .wd-select-input').inputValue(), 'China');
    await page.getByLabel('Plant name').fill(`${plantName} updated`);
    await page.getByRole('button', {name: 'Save changes'}).click();
    await page.waitForFunction(() => document.querySelector('#toast')?.textContent.includes('Site details saved'));
    assert.equal(plantUpdates.length, 1);
    assert.equal(plantUpdates[0].plantId, plantId);
    assert.equal(plantUpdates[0].region, 'CN');
    assert.equal(plantUpdates[0].plantName, `${plantName} updated`);
    assert.equal(typeof plantUpdates[0].longitude, 'number');
    assert.equal(typeof plantUpdates[0].latitude, 'number');
    await page.unroute('**/v2/plant');
    assert.ok(
      await page.evaluate(key => Boolean(localStorage.getItem(key)), 'wattdesk.api.plant-details.v1'),
      'the live detail must be cached for the next refresh',
    );

    await page.addInitScript(() => {
      window.__plantDetailFailureProbe = false;
      const inspect = () => {
        if (document.querySelector('.plant-overview-missing-title')?.textContent
          .includes('Plant details could not be loaded')) {
          window.__plantDetailFailureProbe = true;
        }
      };
      new MutationObserver(inspect).observe(document, {childList: true, subtree: true, characterData: true});
      inspect();
    });
    await page.reload({waitUntil: 'domcontentloaded'});
    await page.locator('.plant-site-details-v2').waitFor({state: 'visible', timeout: 3000});
    assert.equal(await page.evaluate(() => window.__plantDetailFailureProbe), false);
    assert.equal(await page.getByText('Plant details could not be loaded', {exact: true}).count(), 0);

    await page.locator('.plants-detail-tab[data-section="devices"]').click();
    await page.waitForURL(url => url.pathname === `/plants/${plantId}/devices`);
    const settingsInverter = page.locator('.plants-device-card[data-device-type="inverter"]').first();
    await settingsInverter.waitFor({state: 'visible', timeout: 10_000});
    await page.evaluate(() => {
      window.__inverterSettingsMounts = 0;
      window.__inverterSettingsObserver = new MutationObserver(records => {
        for (const record of records) {
          for (const node of record.addedNodes) {
            if (node.nodeType !== 1) continue;
            if (node.matches?.('.inverter-settings-window') ||
              node.querySelector?.('.inverter-settings-window')) {
              window.__inverterSettingsMounts += 1;
            }
          }
        }
      });
      window.__inverterSettingsObserver.observe(document.body, {childList: true, subtree: true});
    });
    await settingsInverter.getByRole('button', {name: /Open .* settings/}).click();
    await page.waitForURL(url => url.pathname === `/plants/${plantId}/devices/inverter-settings`);
    await page.locator('.inverter-settings-window').waitFor({state: 'visible', timeout: 10_000});
    await page.waitForTimeout(1_200);
    assert.equal(
      await page.evaluate(() => window.__inverterSettingsMounts),
      1,
      'the route-backed settings window must mount once instead of reopening after background detail revalidation',
    );
    await page.evaluate(() => window.__inverterSettingsObserver?.disconnect());
    await page.locator('.isw-close-button').click();
    await page.waitForURL(url => url.pathname === `/plants/${plantId}/devices`);

    const requiredPaths = [
      `/v2/plant/${plantId}`,
      `/owner/list/${plantId}`,
      `/visitor/plant/list/${plantId}`,
      `/v2/plant/runtimeInfo/ids`,
      '/v2/plant/overview',
      '/countryMap/list',
      '/plant/subSys/list/flat',
      `/weather/${plantId}`,
      '/plant/alarm/record/ongoing/list',
      '/plant/log/page',
      '/workOrder/list',
      '/pcs/statistics/daily',
      '/pcs/statistics/total',
      '/pcs/statistics/aggregate/list',
    ];
    for (const pathname of requiredPaths) {
      assert.ok(
        apiRequests.some(value => value.endsWith(` ${pathname}`)),
        `missing live request: ${pathname}`,
      );
    }
    assert.ok(
      apiRequests.some(value => value.startsWith('GET /plant/subSys/detail/')),
      'subsystem detail was not requested',
    );
    assert.ok(
      apiRequests.some(value => value.startsWith('GET /plant/product/sn/')),
      'device serial validation was not requested',
    );
    assert.ok(
      apiRequests.some(value => value.startsWith('GET /upgPackage/latest/')),
      'latest firmware lookup was not requested',
    );
    const errorCentering = await page.evaluate(() => {
      const viewport = document.querySelector('.plants-detail-viewport');
      const inner = document.querySelector('.plants-detail-inner');
      const missing = document.createElement('div');
      missing.className = 'plant-overview-missing';
      missing.append(
        Object.assign(document.createElement('h2'), {
          className: 'plant-overview-missing-title',
          textContent: 'Plant details could not be loaded',
        }),
        Object.assign(document.createElement('p'), {
          className: 'plant-overview-missing-copy',
          textContent: 'Your session has expired. Please sign in again.',
        }),
      );
      inner.replaceChildren(missing);
      const viewportRect = viewport.getBoundingClientRect();
      const missingRect = missing.getBoundingClientRect();
      const viewportStyle = getComputedStyle(viewport);
      const contentTop = viewportRect.top + parseFloat(viewportStyle.paddingTop);
      const contentHeight = viewport.clientHeight -
        parseFloat(viewportStyle.paddingTop) -
        parseFloat(viewportStyle.paddingBottom);
      return {
        horizontal: Math.abs(
          viewportRect.left + viewportRect.width / 2 -
          (missingRect.left + missingRect.width / 2),
        ),
        vertical: Math.abs(
          contentTop + contentHeight / 2 -
          (missingRect.top + missingRect.height / 2),
        ),
      };
    });
    assert.ok(
      errorCentering.horizontal < 2,
      `the detail error must be horizontally centred: ${JSON.stringify(errorCentering)}`,
    );
    assert.ok(
      errorCentering.vertical < 2,
      `the detail error must be vertically centred: ${JSON.stringify(errorCentering)}`,
    );
    assert.deepEqual(pageErrors, []);
    assert.deepEqual(consoleErrors, []);

    console.log(`Plant detail API browser check passed: ${deviceCount} devices.`);
  } finally {
    await browser?.close();
    preview.kill();
  }
}

main().catch(error => {
  console.error(error?.stack || error);
  process.exitCode = 1;
});
