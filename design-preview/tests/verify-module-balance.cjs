const {chromium, launchOptions, previewURL} = require('./runtime.cjs');
const assert = require('node:assert/strict');

const origin = new URL(previewURL).origin;
const testApiOrigin = 'http://121.40.203.12:8888';

const envelope = data => JSON.stringify({code: '0000', msg: '', data});

function corsHeaders(request) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
    'Access-Control-Allow-Headers': request.headers()['access-control-request-headers'] ||
      'accept,accept-language,content-type,access-token,refresh-token,platform,apps',
    'Access-Control-Allow-Credentials': 'true',
    'Content-Type': 'application/json',
  };
}

(async () => {
  const {createModuleBalanceRepository} = await import(
    '../src/services/repositories/module-balance.js'
  );
  const nullResponseRepository = createModuleBalanceRepository({
    client: {
      config: {live: true, source: 'test'},
      hasSession: () => true,
      ensureDevSession: () => true,
      async get() { return null; },
      async post() { return null; },
    },
  });
  assert.equal(
    await nullResponseRepository.endTask('null-stop-response'),
    false,
    'A null stop response is not treated as success',
  );
  assert.equal(
    await nullResponseRepository.createManualPlan([{bcuSn: 'BCU-NULL'}]),
    false,
    'A null create response is not treated as success',
  );

  const browser = await chromium.launch({...launchOptions, headless: true});
  const errors = [];
  try {
    const stubPage = await browser.newPage({
      viewport: {width: 1480, height: 1261},
      deviceScaleFactor: 1,
    });
    stubPage.on('pageerror', error => errors.push(error.message));
    stubPage.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await stubPage.goto(`${origin}/module-balance?dataSource=stub`, {waitUntil: 'domcontentloaded'});
    await stubPage.waitForFunction(() => document.documentElement.dataset.ready === 'true');

    assert.equal(await stubPage.title(), 'WattDesk · Module balance');
    assert.equal(await stubPage.locator('.workspace-empty').isVisible(), false);
    assert.equal(await stubPage.locator('.module-balance-view').isVisible(), true);
    assert.deepEqual(
      await stubPage.locator('.module-balance-group-title').allTextContents(),
      ['Ongoing', 'Finished'],
    );
    assert.equal(await stubPage.locator('.module-balance-header').evaluate(
      header => header.getBoundingClientRect().height,
    ), 40);
    assert.equal(
      await stubPage.locator('.module-balance-task-list[data-section="ongoing"] .module-balance-task-row').count(),
      2,
    );
    assert.equal(
      await stubPage.locator('.module-balance-task-list[data-section="finished"] .module-balance-task-row').count(),
      2,
    );
    assert.deepEqual(
      await stubPage.locator('.module-balance-task-list[data-section="ongoing"] .module-balance-mode-pill').allTextContents(),
      ['Manual', 'Automatic'],
    );
    assert.equal(
      (await stubPage.locator(
        '.module-balance-task-list[data-section="ongoing"] .module-balance-task-row').first()
        .locator('.module-balance-task-cell--time .module-balance-time-value').textContent()).trim(),
      '2 hours',
    );
    assert.equal(
      await stubPage.locator('.module-balance-task-list[data-section="finished"] .module-balance-task-sn')
        .evaluateAll(nodes => nodes.every(node => node.scrollWidth <= node.clientWidth + 1)),
      true,
      'BMS serial numbers remain fully visible',
    );
    const ongoingCells = await stubPage.locator(
      '.module-balance-task-list[data-section="ongoing"] .module-balance-task-row').first()
      .locator(':scope > .module-balance-task-cell')
      .evaluateAll(cells => cells.map(cell => Math.round(cell.getBoundingClientRect().width)));
    const finishedCells = await stubPage.locator(
      '.module-balance-task-list[data-section="finished"] .module-balance-task-row').first()
      .locator(':scope > .module-balance-task-cell')
      .evaluateAll(cells => cells.map(cell => Math.round(cell.getBoundingClientRect().width)));
    assert.deepEqual(ongoingCells, finishedCells, 'Ongoing and Finished columns align');
    assert.equal(
      await stubPage.locator('.module-balance-task-action').first().evaluate(
        button => Math.round(button.getBoundingClientRect().width),
      ),
      80,
    );
    assert.equal(
      await stubPage.locator('.module-balance-task-action').first()
        .evaluate(button => button.classList.contains('wd-button--danger-solid')),
      true,
      'list End uses the shared solid danger button',
    );

    const firstRow = stubPage.locator(
      '.module-balance-task-list[data-section="ongoing"] .module-balance-task-row').first();
    assert.equal(
      await firstRow.evaluate(row => getComputedStyle(row).backgroundColor),
      'rgba(0, 0, 0, 0)',
      'task rows have no persistent fill',
    );
    await firstRow.hover();
    await stubPage.waitForTimeout(260);
    assert.notEqual(
      await firstRow.evaluate(row => getComputedStyle(row).backgroundColor),
      'rgba(0, 0, 0, 0)',
    );

    const ongoingHeader = stubPage.locator('.module-balance-section--ongoing .module-balance-group-header');
    const ongoingContent = stubPage.locator('.module-balance-section--ongoing .module-balance-group-content');
    await ongoingHeader.click();
    await ongoingContent.waitFor({state: 'hidden'});
    await ongoingHeader.click();
    await ongoingContent.waitFor({state: 'visible'});
    await stubPage.waitForTimeout(420);

    await stubPage.screenshot({path: 'tests/output/module-balance-list.png'});
    await stubPage.setViewportSize({width: 1804, height: 1261});
    await stubPage.waitForTimeout(180);
    const wideLayout = await stubPage.evaluate(() => {
      const content = document.querySelector('.module-balance-scroll-host').getBoundingClientRect();
      const workspace = document.querySelector('#home-workspace-panel').getBoundingClientRect();
      const title = document.querySelector('.module-balance-header').getBoundingClientRect();
      return {
        width: Math.round(content.width),
        leftGap: Math.round(content.left - workspace.left),
        rightGap: Math.round(workspace.right - content.right),
        titleGap: Math.round(title.left - workspace.left),
      };
    });
    assert.equal(wideLayout.width, 1180);
    assert.ok(Math.abs(wideLayout.leftGap - wideLayout.rightGap) <= 1);
    assert.equal(wideLayout.titleGap, 24);
    await stubPage.setViewportSize({width: 1480, height: 1261});
    await stubPage.waitForTimeout(180);

    await stubPage.locator(
      '.module-balance-task-list[data-section="ongoing"] .module-balance-task-sn').first().click();
    let detailDialog = stubPage.getByRole('dialog', {name: 'Module balance task'});
    await detailDialog.waitFor({state: 'visible'});
    await stubPage.waitForTimeout(650);
    assert.equal(await detailDialog.locator('.plants-device-dialog-description').count(), 0);
    assert.equal(await detailDialog.locator('.module-balance-detail-top').count(), 0);
    assert.equal(await detailDialog.locator('.module-balance-detail-metric').count(), 6);
    const overviewLayout = await detailDialog.locator('.module-balance-detail-overview').evaluate(
      overview => {
        const style = getComputedStyle(overview);
        return {
          display: style.display,
          gap: style.gap,
          justifyContent: style.justifyContent,
          borderBottomWidth: style.borderBottomWidth,
        };
      },
    );
    assert.equal(overviewLayout.display, 'flex');
    assert.equal(overviewLayout.gap, '20px');
    assert.ok(['flex-start', 'flow-start'].includes(overviewLayout.justifyContent));
    assert.equal(overviewLayout.borderBottomWidth, '0px');
    assert.ok(
      await detailDialog.locator('.module-balance-detail-overview').evaluate(overview => {
        const area = overview.getBoundingClientRect();
        const content = overview.querySelector('.module-balance-detail-metric').getBoundingClientRect();
        return Math.abs(
          (content.top + content.height / 2) - (area.top + area.height / 2),
        ) <= 1;
      }),
      'plan metadata is vertically centered',
    );
    assert.equal(
      await detailDialog.locator('.module-balance-detail-overview').evaluate(
        overview => getComputedStyle(overview).paddingLeft,
      ),
      '20px',
      'detail metadata is inset from the Modules card radius edge',
    );
    assert.equal(
      await detailDialog.locator('.module-balance-detail-metric').first()
        .locator('.module-balance-mode-pill').textContent(),
      'Manual',
      'Mode reuses the task-list tag',
    );
    assert.ok(
      await detailDialog.locator('.module-balance-detail-metric').first()
        .locator('.module-balance-mode-pill').evaluate(
          pill => pill.getBoundingClientRect().width < 66,
        ),
      'detail Mode pill hugs its label',
    );
    assert.equal(await detailDialog.locator('.module-balance-module-row').count(), 6);
    assert.equal(await detailDialog.locator('.module-balance-module-list').getAttribute('role'), 'list');
    assert.equal(await detailDialog.locator('.module-balance-module-row').first().getAttribute('role'), 'listitem');
    assert.equal(await detailDialog.locator('.module-balance-module-state[data-active="true"]').count(), 3);
    assert.equal(await detailDialog.locator('.module-balance-module-voltage').first().textContent(), '3.326 V');
    assert.match(await detailDialog.locator('.module-balance-module-legend').innerText(), /Balancing 3\/6/);
    assert.equal(await detailDialog.locator('.module-balance-module-progress').getAttribute('aria-valuenow'), '3');
    const legendAlignment = await detailDialog.evaluate(dialog => {
      const legend = dialog.querySelector('.module-balance-legend-label');
      const voltage = dialog.querySelector('.module-balance-module-voltage');
      const progress = dialog.querySelector('.module-balance-module-progress');
      const range = document.createRange();
      range.selectNodeContents(voltage);
      const voltageText = range.getBoundingClientRect();
      const legendRange = document.createRange();
      legendRange.selectNodeContents(legend);
      const legendText = legendRange.getBoundingClientRect();
      return {
        leftDelta: Math.round(
          legendText.left - voltageText.left,
        ),
        progressGap: Math.round(
          progress.getBoundingClientRect().left - legendText.right,
        ),
        sameColor:
          getComputedStyle(legend).color === getComputedStyle(voltage).color,
      };
    });
    assert.ok(Math.abs(legendAlignment.leftDelta) <= 2,
      `Balancing header aligns with the voltage column; got ${legendAlignment.leftDelta}px`);
    assert.equal(legendAlignment.progressGap, 8);
    assert.equal(legendAlignment.sameColor, true);
    assert.ok(
      await detailDialog.evaluate(dialog => {
        const title = dialog.querySelector('.module-balance-panel-title').getBoundingClientRect();
        const legend = dialog.querySelector('.module-balance-module-legend').getBoundingClientRect();
        return Math.abs(
          (title.top + title.height / 2) - (legend.top + legend.height / 2),
        ) <= 1;
      }),
      'Modules title and Balancing status share one vertically centered row',
    );
    const detailRightGap = await detailDialog.evaluate(dialog => {
      const card = dialog.querySelector('.module-balance-panel').getBoundingClientRect();
      const progress = dialog.querySelector('.module-balance-module-progress').getBoundingClientRect();
      return Math.round(card.right - progress.right);
    });
    assert.ok(detailRightGap >= 24,
      `Balancing header keeps a wider right inset; got ${detailRightGap}px`);
    assert.equal(await detailDialog.locator('.module-balance-legend-swatch').count(), 0);
    assert.equal(
      await detailDialog.locator('.module-balance-module-state').evaluateAll(nodes =>
        nodes.every(node => {
          const state = node.getBoundingClientRect();
          const glyph = node.firstElementChild.getBoundingClientRect();
          const label = node.lastElementChild.getBoundingClientRect();
          return Math.abs(glyph.left - state.left) <= 1 && label.left > glyph.right;
        })
      ),
      true,
      'module state icons and labels share a left-aligned column',
    );
    const plantLink = detailDialog.locator('.module-balance-plant-link');
    assert.equal(await plantLink.textContent(), 'Silvio Bräuer');
    assert.equal(
      await plantLink.evaluate((link, valueSelector) =>
        getComputedStyle(link).color ===
          getComputedStyle(document.querySelector(valueSelector)).color,
      '.module-balance-detail-value'),
      true,
      'Plant uses the primary text color by default',
    );
    const modulePanelGap = await detailDialog.evaluate(dialog => {
      const host = dialog.querySelector('.module-balance-detail-scroll-host').getBoundingClientRect();
      const panel = dialog.querySelector('.module-balance-panel').getBoundingClientRect();
      return Math.round(host.bottom - panel.bottom);
    });
    assert.ok(modulePanelGap >= 18 && modulePanelGap <= 28,
      `Modules card fills the detail body with one bottom inset; got ${modulePanelGap}px`);
    assert.deepEqual(
      await detailDialog.locator('.module-balance-detail-actions button').allTextContents(),
      ['End task'],
    );
    assert.equal(
      await detailDialog.locator('.module-balance-detail-action')
        .evaluate(button => button.classList.contains('wd-button--danger-solid')),
      true,
      'detail End task uses the shared solid danger button',
    );
    await stubPage.screenshot({path: 'tests/output/module-balance-detail.png'});

    await plantLink.click();
    await stubPage.waitForURL(/\/plants\/p02(?:[?#]|$)/);
    assert.equal(await stubPage.locator('.plants-detail').count() > 0, true);
    await stubPage.goBack({waitUntil: 'domcontentloaded'});
    await stubPage.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    await stubPage.locator(
      '.module-balance-task-list[data-section="ongoing"] .module-balance-task-sn').first().click();
    detailDialog = stubPage.getByRole('dialog', {name: 'Module balance task'});
    await detailDialog.waitFor({state: 'visible'});

    await detailDialog.getByRole('button', {name: 'End task', exact: true}).click();
    const confirm = stubPage.getByRole('dialog', {name: 'End this module balance task?'});
    await confirm.waitFor({state: 'visible'});
    await confirm.getByRole('button', {name: 'Cancel', exact: true}).click();
    await confirm.waitFor({state: 'hidden'});
    assert.equal(await detailDialog.getByRole('button', {name: 'End task', exact: true}).isVisible(), true);

    await detailDialog.getByRole('button', {name: 'End task', exact: true}).click();
    const confirmAgain = stubPage.getByRole('dialog', {name: 'End this module balance task?'});
    await confirmAgain.getByRole('button', {name: 'End task', exact: true}).click();
    await detailDialog.locator('.module-balance-detail-actions')
      .getByRole('button', {name: 'Close', exact: true}).waitFor();
    assert.equal(
      await stubPage.locator('.module-balance-task-list[data-section="ongoing"] .module-balance-task-row').count(),
      1,
    );
    assert.equal(
      await stubPage.locator('.module-balance-task-list[data-section="finished"] .module-balance-task-row').count(),
      3,
    );
    await detailDialog.locator('.module-balance-detail-actions')
      .getByRole('button', {name: 'Close', exact: true}).click();
    await detailDialog.waitFor({state: 'hidden'});

    const themeButton = stubPage.getByRole('button', {name: 'Toggle light and dark mode'});
    if (await stubPage.evaluate(() => document.documentElement.dataset.theme) !== 'light') {
      await themeButton.click();
      await stubPage.waitForTimeout(700);
    }
    await stubPage.screenshot({path: 'tests/output/module-balance-light.png'});
    await stubPage.locator(
      '.module-balance-task-list[data-section="finished"] .module-balance-task-sn').first().click();
    const lightDetail = stubPage.getByRole('dialog', {name: 'Module balance task'});
    await lightDetail.waitFor({state: 'visible'});
    await stubPage.waitForTimeout(650);
    assert.equal(await lightDetail.locator('.plants-device-dialog-description').count(), 0);
    assert.equal(await lightDetail.locator('.module-balance-detail-metric').count(), 6);
    assert.equal(await lightDetail.locator('.module-balance-module-progress').isVisible(), true);
    assert.match(
      await lightDetail.locator('.module-balance-legend-label').textContent(),
      /^Balanced \d+\/\d+$/,
      'Finished tasks describe their completed module coverage',
    );
    assert.match(
      await lightDetail.locator('.module-balance-module-progress').getAttribute('aria-label'),
      /Modules balanced: \d+ of \d+/,
    );
    await stubPage.screenshot({path: 'tests/output/module-balance-detail-light.png'});
    await lightDetail.locator('.module-balance-detail-actions')
      .getByRole('button', {name: 'Close', exact: true}).click();
    await lightDetail.waitFor({state: 'hidden'});
    await stubPage.locator('.module-balance-task-row').filter({hasText: 'BCU-30K-0091-C'}).click();
    const emptyDetail = stubPage.getByRole('dialog', {name: 'Module balance task'});
    await emptyDetail.waitFor({state: 'visible'});
    await stubPage.waitForTimeout(650);
    assert.equal(await emptyDetail.locator('.module-balance-panel.is-empty').count(), 1);
    assert.equal(await emptyDetail.locator('.module-balance-module-legend').count(), 0);
    assert.equal(await emptyDetail.locator('.module-balance-voltage-anchor').count(), 0);
    const emptyOffset = await emptyDetail.locator('.module-balance-panel-body.is-empty').evaluate(body => {
      const area = body.getBoundingClientRect();
      const text = body.querySelector('.module-balance-panel-empty').getBoundingClientRect();
      return {
        x: Math.round((text.left + text.width / 2) - (area.left + area.width / 2)),
        y: Math.round((text.top + text.height / 2) - (area.top + area.height / 2)),
      };
    });
    assert.ok(
      Math.abs(emptyOffset.x) <= 1 && Math.abs(emptyOffset.y) <= 1,
      `empty module copy is centered in the remaining card area; got ${JSON.stringify(emptyOffset)}`,
    );
    await stubPage.screenshot({path: 'tests/output/module-balance-empty-light.png'});
    await emptyDetail.locator('.module-balance-detail-actions')
      .getByRole('button', {name: 'Close', exact: true}).click();
    await emptyDetail.waitFor({state: 'hidden'});
    await stubPage.setViewportSize({width: 420, height: 900});
    await stubPage.waitForTimeout(240);
    assert.equal(
      await stubPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
      'mobile rows must not create page overflow',
    );
    assert.equal(await stubPage.locator('.module-balance-group-header').count(), 2);
    await stubPage.screenshot({path: 'tests/output/module-balance-mobile-light.png'});
    await stubPage.close();

    const liveContext = await browser.newContext({
      viewport: {width: 1440, height: 1000},
      deviceScaleFactor: 1,
    });
    const livePage = await liveContext.newPage();
    livePage.on('pageerror', error => errors.push(error.message));
    livePage.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });
    let allowWrite = true;
    let failAccess = false;
    let failNextList = true;
    let planStatus = 0;
    let manualPlanCreated = false;
    let moduleHistoryFlow = false;
    let historyActiveStatus = 0;
    const manualPlanBodies = [];
    const calls = [];
    const liveTask = {
      autoBalancePlanId: 'live-module-plan-1',
      bcuSn: 'LIVE-MODULE-BCU-01',
      plantId: 'live-plant-1',
      plantName: 'Synthetic module plant',
      triggerMode: 0,
      balanceTime: 3,
      planStatus,
      createTime: 1_764_000_000_000,
      endTime: null,
      createName: null,
    };
    const historyTask = {
      autoBalancePlanId: 'live-module-history-1',
      bcuSn: 'LIVE-MODULE-BCU-HISTORY',
      plantId: 'live-plant-1',
      plantName: 'Synthetic module plant',
      triggerMode: 1,
      balanceTime: 2,
      planStatus: 1,
      createTime: 1_763_000_000_000,
      endTime: 1_763_003_600_000,
      createName: 'History Operator',
    };
    const historyActiveTask = {
      autoBalancePlanId: 'live-module-history-active-1',
      bcuSn: 'LIVE-MODULE-BCU-ACTIVE',
      plantId: 'live-plant-1',
      plantName: 'Synthetic module plant',
      triggerMode: 0,
      balanceTime: 4,
      planStatus: historyActiveStatus,
      createTime: 1_764_000_200_000,
      endTime: null,
      createName: null,
    };
    const moduleDetail = {
      ...liveTask,
      plantId: null,
      plantName: null,
      moduleBalanceDetailVoList: [
        {bmuIndex: 1, bmuSn: 'LIVE-BMU-01', voltage: 3.321, isBalance: true},
        {bmuIndex: 2, bmuSn: 'LIVE-BMU-02', voltage: 3.318, isBalance: false},
      ],
    };

    await livePage.route('**/dev/api-session', route => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({accessToken: 'synthetic-token', refreshToken: 'synthetic-refresh'}),
    }));
    await livePage.route(`${testApiOrigin}/**`, async route => {
      const request = route.request();
      if (request.method() === 'OPTIONS') {
        await route.fulfill({status: 204, headers: corsHeaders(request), body: ''});
        return;
      }
      const url = new URL(request.url());
      const path = url.pathname;
      const method = request.method();
      let body = null;
      try {
        body = request.postDataJSON();
      } catch {
        body = null;
      }
      calls.push({method, path, body});
      const respond = async data => route.fulfill({
        status: 200,
        headers: corsHeaders(request),
        body: envelope(data),
      });
      if (path === '/user/current') {
        await respond({userId: 'live-user', name: 'Live Operator'});
        return;
      }
      if (path === '/countryMap/list' || path === '/dictionary/timezone' ||
        path === '/dictionary/CURRENCY') {
        await respond([]);
        return;
      }
      if (path === '/countryMap/area/CN') {
        await respond([]);
        return;
      }
      if (path === '/plant/messageCenter/unread') {
        await respond(0);
        return;
      }
      if (path === '/permit/list/live-user') {
        if (failAccess) {
          await route.fulfill({
            status: 503,
            headers: corsHeaders(request),
            body: JSON.stringify({
              code: 'SERVICE_UNAVAILABLE',
              msg: 'Synthetic permission failure',
              data: null,
            }),
          });
          return;
        }
        await respond([
          {name: 'view/battery_module_balance_page', isGranted: true},
          {name: 'Module_balance_read', isGranted: true},
          {name: 'Module_balance_set', isGranted: allowWrite},
        ]);
        return;
      }
      if (path === '/v2/plant/live-plant-1' && method === 'GET') {
        await respond({
          plantId: 'live-plant-1',
          plantName: 'Synthetic module plant',
          plantType: 2,
          plantTypeName: 'Battery system',
          comStatus: 1,
          runningStatus: 0,
          timezone: 'Asia/Shanghai',
          address: 'China',
          sn: 'PLANT-SN-1',
        });
        return;
      }
      if (path === '/v2/plant/runtimeInfo/ids' && method === 'POST') {
        await respond([{
          plantId: 'live-plant-1',
          plantName: 'Synthetic module plant',
          comStatus: 1,
          runningStatus: 0,
          timezone: 'Asia/Shanghai',
          now: 1_764_000_000_000,
        }]);
        return;
      }
      if (path === '/v2/plant/overview' && method === 'GET') {
        await respond({todayTotalCharge: 0, todayTotalDischarge: 0});
        return;
      }
      if (path === '/plant/subSys/list/flat' && method === 'GET') {
        await respond([{
          subSysId: 'live-battery-1',
          subSysName: 'Synthetic Battery',
          systemType: 0,
          comStatus: 1,
          runningStatus: 0,
          productSn: 'PLAN-BAT-PRODUCT-SN',
          sn: 'PLAN-BAT-SERIAL-SN',
          outerModel: 'iStorage Test',
          systemName: 'Battery storage',
          softwareVersion: 'V1.0.0',
          hardwareVersion: 'V1',
          installedCapacity: 50,
          canModuleBalance: true,
          bcuBriefList: [{
            productSn: 'BCU-PLAN-01',
            bmuBriefList: [
              {productSn: 'BMU-PLAN-01'},
              {productSn: 'BMU-PLAN-02'},
            ],
          }],
        }]);
        return;
      }
      if (path === '/plant/subSys/detail/live-battery-1' && method === 'GET') {
        await respond({});
        return;
      }
      if (path === '/weather/live-plant-1' && method === 'GET') {
        await respond({weatherCurrent: {temperature: 20, weatherDesc: 'Clear'}, weatherDailyList: []});
        return;
      }
      if (path === '/owner/list/live-plant-1' ||
        path === '/plant/pic/list/live-plant-1' ||
        path === '/plant/alarm/record/ongoing/list' ||
        path === '/plant/alarm/record/complete/group') {
        await respond([]);
        return;
      }
      if (path === '/visitor/plant/list/live-plant-1') {
        await respond([]);
        return;
      }
      if (path === '/plant/log/page' && method === 'POST') {
        await respond({records: [], total: 0, current: 1, size: 0, pages: 0});
        return;
      }
      if (path === '/workOrder/list' && method === 'POST') {
        await respond({records: [], total: 0, current: 1, size: 0, pages: 0});
        return;
      }
      if (path === '/ops/autoBalancePlan/module/info/PLAN-BAT-PRODUCT-SN' && method === 'GET') {
        await respond([
          {
            bcuSn: 'BCU-PLAN-01',
            moduleBalanceDetailVoList: [
              {bmuIndex: 1, bmuSn: 'BMU-PLAN-01', voltage: 3.321, isBalance: true},
              {bmuIndex: 2, bmuSn: 'BMU-PLAN-02', voltage: 3.318, isBalance: false},
            ],
          },
          {
            bcuSn: 'BCU-PLAN-02',
            moduleBalanceDetailVoList: [
              {bmuIndex: 1, bmuSn: 'BMU-PLAN-03', voltage: 3.329, isBalance: false},
              {bmuIndex: 2, bmuSn: 'BMU-PLAN-04', voltage: 3.317, isBalance: false},
            ],
          },
        ]);
        return;
      }
      if (path === '/ops/autoBalancePlan/multi/manual' && method === 'POST') {
        manualPlanBodies.push(body);
        manualPlanCreated = true;
        await new Promise(resolve => setTimeout(resolve, 300));
        await respond(true);
        return;
      }
      if (path === '/ops/autoBalancePlan/list' && method === 'POST') {
        assert.equal(body.current, 1);
        assert.equal(body.size, 100000);
        assert.equal(body.planType, 0);
        if (body.sn !== undefined) assert.equal(body.sn, 'PLAN-BAT-PRODUCT-SN');
        if (failNextList) {
          failNextList = false;
          await new Promise(resolve => setTimeout(resolve, 450));
          await route.fulfill({
            status: 503,
            headers: corsHeaders(request),
            body: JSON.stringify({code: 'SERVICE_UNAVAILABLE', msg: 'Synthetic list failure', data: null}),
          });
          return;
        }
        const records = moduleHistoryFlow && body.sn === 'PLAN-BAT-PRODUCT-SN'
          ? [{...historyActiveTask, planStatus: historyActiveStatus}, historyTask]
          : [
            ...(manualPlanCreated ? [{
              autoBalancePlanId: 'live-manual-plan-1',
              bcuSn: 'BCU-PLAN-01',
              plantId: 'live-plant-1',
              plantName: 'Synthetic module plant',
              triggerMode: 1,
              balanceTime: 3,
              planStatus: 0,
              createTime: 1_764_000_100_000,
              endTime: null,
              createName: 'Widget Tester',
            }] : []),
            {...liveTask, planStatus},
          ];
        await respond({
          records,
          total: records.length,
          current: 1,
          size: records.length,
          pages: 1,
        });
        return;
      }
      if (path === `/ops/autoBalancePlan/detail/${liveTask.autoBalancePlanId}` && method === 'GET') {
        await respond({...moduleDetail, planStatus});
        return;
      }
      if (
        path === `/ops/autoBalancePlan/detail/${historyActiveTask.autoBalancePlanId}` &&
        method === 'GET'
      ) {
        await new Promise(resolve => setTimeout(resolve, 250));
        await respond({
          ...historyActiveTask,
          planStatus: historyActiveStatus,
          moduleBalanceDetailVoList: [
            {bmuIndex: 1, bmuSn: 'HISTORY-BMU-01', voltage: 3.322, isBalance: true},
            {bmuIndex: 2, bmuSn: 'HISTORY-BMU-02', voltage: 3.319, isBalance: false},
          ],
        });
        return;
      }
      if (path === `/ops/autoBalancePlan/stop/${liveTask.autoBalancePlanId}` && method === 'GET') {
        planStatus = 1;
        await respond(true);
        return;
      }
      if (
        path === `/ops/autoBalancePlan/stop/${historyActiveTask.autoBalancePlanId}` &&
        method === 'GET'
      ) {
        historyActiveStatus = 1;
        await respond(true);
        return;
      }
      await route.fulfill({
        status: 404,
        headers: corsHeaders(request),
        body: JSON.stringify({code: 'NOT_FOUND', msg: `Unexpected ${method} ${path}`, data: null}),
      });
    });

    await livePage.goto(`${origin}/module-balance?dataSource=test`, {waitUntil: 'domcontentloaded'});
    await livePage.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    const loadingSection = livePage.locator('.module-balance-section').first();
    await loadingSection.locator('.module-balance-table-skeleton').waitFor({state: 'visible'});
    const loadingGap = await loadingSection.evaluate(section => {
      const heading = section.querySelector('.module-balance-group-header').getBoundingClientRect();
      const body = section.querySelector('.module-balance-group-content').getBoundingClientRect();
      return Math.round(body.top - heading.bottom);
    });
    assert.equal(loadingGap, 4, 'loading skeleton uses the same heading gap as loaded rows');
    await livePage.screenshot({path: 'tests/output/module-balance-loading.png'});
    await livePage.getByText('Module balance tasks unavailable', {exact: true}).waitFor();
    await livePage.getByRole('button', {name: 'Retry', exact: true}).click();
    await livePage.locator(
      '.module-balance-task-list[data-section="ongoing"] .module-balance-task-row').waitFor();
    assert.equal(await livePage.locator('.module-balance-task-list[data-section="ongoing"] .module-balance-task-row').count(), 1);
    const listCalls = calls.filter(call => call.path === '/ops/autoBalancePlan/list');
    assert.ok(listCalls.some(call => call.body?.planType === 0 && call.body?.size === 100000));

    await livePage.locator(
      '.module-balance-task-list[data-section="ongoing"] .module-balance-task-sn').click();
    const liveDialog = livePage.getByRole('dialog', {name: 'Module balance task'});
    await liveDialog.waitFor({state: 'visible'});
    assert.equal(await liveDialog.locator('.plants-device-dialog-description').count(), 0);
    assert.equal(
      await liveDialog.locator('.module-balance-plant-link').textContent(),
      'Synthetic module plant',
      'detail metadata keeps the list plant context when the detail DTO omits it',
    );
    assert.equal(await liveDialog.locator('.module-balance-module-row').count(), 2);
    assert.equal(await liveDialog.locator('.module-balance-module-state[data-active="true"]').count(), 1);
    assert.equal(
      await liveDialog.locator('.module-balance-detail-metric').last()
        .locator('.module-balance-detail-value').textContent(),
      'System',
      'Automatic plans without an operator fall back to System',
    );
    await liveDialog.getByRole('button', {name: 'End task', exact: true}).click();
    await livePage.getByRole('dialog', {name: 'End this module balance task?'})
      .getByRole('button', {name: 'End task', exact: true}).click();
    await liveDialog.locator('.module-balance-detail-actions')
      .getByRole('button', {name: 'Close', exact: true}).waitFor();
    assert.ok(calls.some(call =>
      call.method === 'GET' &&
      call.path === `/ops/autoBalancePlan/stop/${liveTask.autoBalancePlanId}`
    ));
    await liveDialog.locator('.plants-device-dialog-close').click();

    await livePage.goto(`${origin}/plants/live-plant-1/devices?dataSource=test`, {
      waitUntil: 'domcontentloaded',
    });
    await livePage.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    const moduleAction = livePage.getByRole('button', {
      name: 'Open module balance plan for Synthetic Battery',
    });
    await moduleAction.waitFor({state: 'visible'});
    await moduleAction.click();
    const planDialog = livePage.getByRole('dialog', {name: 'Module balance'});
    await planDialog.waitFor({state: 'visible'});
    await planDialog.locator('.module-balance-plan-row').first().waitFor();
    const planClusters = planDialog.locator('.module-balance-plan-cluster');
    assert.equal(await planClusters.count(), 2);
    assert.equal(
      await planDialog.locator('.module-balance-plan-active-icon').count(),
      1,
      'The creation table marks a module that is already balancing',
    );
    assert.equal(
      await planDialog.locator('.module-balance-plan-active-icon').getAttribute('aria-label'),
      'Currently balancing',
    );
    assert.equal(
      await planDialog.getByRole('button', {name: 'Start balancing', exact: true}).isDisabled(),
      true,
      'Start balancing stays disabled before a Battery module is selected',
    );
    moduleHistoryFlow = true;
    await planDialog.getByRole('tab', {name: 'Task history', exact: true}).click();
    await planDialog.locator('.module-balance-task-row').first().waitFor();
    assert.deepEqual(
      await planDialog.locator('.module-balance-group-title').allTextContents(),
      ['Ongoing', 'Finished'],
      'Battery task history reuses the sidebar task-center groups',
    );
    assert.equal(
      await planDialog.locator('.module-balance-task-cell--plant').count(),
      0,
      'Battery task history hides the Plant column inside the device dialog',
    );
    assert.ok(
      calls.some(call =>
        call.method === 'POST' &&
        call.path === '/ops/autoBalancePlan/list' &&
        call.body?.sn === 'PLAN-BAT-PRODUCT-SN'
      ),
      'Battery task history is scoped to the current product SN',
    );
    const liveHistoryRow = planDialog.locator('.module-balance-task-row')
      .filter({hasText: 'LIVE-MODULE-BCU-ACTIVE'});
    await liveHistoryRow.click();
    assert.equal(
      await liveHistoryRow.isVisible(),
      true,
      'The task list remains mounted while the history detail request is in flight',
    );
    assert.equal(
      await planDialog.locator('.module-balance-plan-history-detail-loading').count(),
      0,
      'Opening task details does not flash through an empty loading surface',
    );
    await planDialog.locator('.module-balance-plan-history-detail').waitFor();
    assert.equal(
      await planDialog.locator('.module-balance-plan-history-module-row').count(),
      2,
      'Historical plan details load module rows in the same dialog',
    );
    assert.deepEqual(
      await planDialog.locator('.module-balance-plan-history-detail').evaluate(detail => {
        const viewport=detail.closest('.module-balance-plan-history-scroll').getBoundingClientRect();
        const firstMetric=detail.querySelector(
          '.module-balance-plan-history-detail-metric'
        ).getBoundingClientRect();
        const modules=detail.querySelector('.module-balance-plan-history-modules').getBoundingClientRect();
        const overviewStyle=getComputedStyle(
          detail.querySelector('.module-balance-plan-history-overview')
        );
        return {
          leftGap:Math.round(firstMetric.left-viewport.left),
          overviewRightPadding:overviewStyle.paddingRight,
          rightGap:Math.round(viewport.right-modules.right),
          modulesLeftGap:Math.round(modules.left-viewport.left),
        };
      }),
      {
        leftGap:18,
        overviewRightPadding:'18px',
        rightGap:0,
        modulesLeftGap:0,
      },
      'Historical task details inset the summary while the module card spans the content width',
    );
    await planDialog.locator('.module-balance-plan-history-actions')
      .getByRole('button', {name: 'End task', exact: true}).click();
    await livePage.getByRole('dialog', {name: 'End this module balance task?'})
      .getByRole('button', {name: 'End task', exact: true}).click();
    await planDialog.locator('.module-balance-plan-history-status')
      .filter({hasText: 'Finished'}).waitFor();
    assert.ok(calls.some(call =>
      call.method === 'GET' &&
      call.path === `/ops/autoBalancePlan/stop/${historyActiveTask.autoBalancePlanId}`
    ));
    assert.equal(
      await planDialog.locator('.module-balance-plan-history-actions')
        .getByRole('button', {name: 'End task', exact: true}).count(),
      0,
      'Ending a module plan removes its write action after the refreshed detail returns',
    );
    await planDialog.getByRole('button', {name: 'Back to tasks', exact: true}).click();
    assert.deepEqual(
      await planDialog.locator('.module-balance-group-count').allTextContents(),
      ['0', '2'],
      'Ending a module plan refreshes both history groups',
    );
    moduleHistoryFlow = false;
    await planDialog.getByRole('tab', {name: 'Create plan', exact: true}).click();
    await planDialog.locator('.module-balance-plan-row').first().waitFor();
    await planDialog.locator('.module-balance-plan-time-input').fill('3');
    await planClusters.nth(0).locator('.module-balance-plan-row').nth(0).click();
    assert.equal(
      await planDialog.getByRole('button', {name: 'Start balancing', exact: true}).isDisabled(),
      false,
      'Selecting a Battery module enables Start balancing',
    );
    await planClusters.nth(0).locator('.module-balance-plan-row').nth(1).click();
    await planClusters.nth(1).locator('.module-balance-plan-row').nth(1).click();
    await planDialog.getByRole('button', {name: 'Start balancing', exact: true}).click();
    await livePage.waitForTimeout(60);
    assert.equal(
      await planDialog.locator('.module-balance-plan-checkbox').evaluateAll(inputs =>
        inputs.every(input => input.disabled)
      ),
      true,
      'Module selectors lock while the create request is in flight',
    );
    await livePage.locator('.module-balance-view').waitFor({state: 'visible'});
    await livePage.locator('.module-balance-filter-label')
      .filter({hasText: 'PLAN-BAT-PRODUCT-SN'}).waitFor();
    assert.ok(calls.some(call =>
      call.method === 'GET' &&
      call.path === '/ops/autoBalancePlan/module/info/PLAN-BAT-PRODUCT-SN'
    ), 'Battery module lookup uses productSn rather than the display serial');
    assert.equal(
      calls.some(call => call.path === '/ops/autoBalancePlan/module/info/PLAN-BAT-SERIAL-SN'),
      false,
    );
    assert.deepEqual(manualPlanBodies, [[
      {
        bcuSn: 'BCU-PLAN-01',
        planType: 0,
        activeBalanceSaveEvent: {
          activeBalanceDataList: [1, 1],
          activeBalanceHourList: [3, 3],
        },
      },
      {
        bcuSn: 'BCU-PLAN-02',
        planType: 0,
        activeBalanceSaveEvent: {
          activeBalanceDataList: [0, 1],
          activeBalanceHourList: [0, 3],
        },
      },
    ]]);
    await livePage.locator('.module-balance-task-row')
      .filter({hasText: 'BCU-PLAN-01'})
      .waitFor();
    assert.ok(calls.some(call =>
      call.method === 'POST' &&
      call.path === '/ops/autoBalancePlan/list' &&
      call.body?.sn === 'PLAN-BAT-PRODUCT-SN'
    ), `Creation opens the task center filtered to the current Battery product SN: ${JSON.stringify(
      calls.filter(call => call.path === '/ops/autoBalancePlan/list')
    )}`);

    allowWrite = false;
    planStatus = 0;
    await livePage.reload({waitUntil: 'domcontentloaded'});
    await livePage.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    await livePage.locator('.module-balance-readonly').first().waitFor();
    assert.equal(await livePage.locator('.module-balance-task-action').count(), 0);
    await livePage.goto(`${origin}/plants/live-plant-1/devices?dataSource=test`, {
      waitUntil: 'domcontentloaded',
    });
    await livePage.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    const readOnlyModuleAction = livePage.getByRole('button', {
      name: 'Open module balance plan for Synthetic Battery',
    });
    await readOnlyModuleAction.waitFor({state: 'visible'});
    await readOnlyModuleAction.click();
    const readOnlyPlanDialog = livePage.getByRole('dialog', {name: 'Module balance'});
    await readOnlyPlanDialog.locator('.module-balance-plan-row').first().waitFor();
    assert.equal(
      await readOnlyPlanDialog.getByRole('button', {name: 'Start balancing', exact: true}).count(),
      0,
      'Read access can inspect modules without exposing plan creation',
    );
    assert.equal(
      await readOnlyPlanDialog.locator('.module-balance-plan-checkbox').evaluateAll(inputs =>
        inputs.every(input => input.disabled)
      ),
      true,
      'Read-only plan inspection keeps module selectors disabled',
    );
    await readOnlyPlanDialog.locator('.module-balance-plan-actions')
      .getByRole('button', {name: 'Close', exact: true}).click();
    const listCallsBeforeAccessFailure = calls.filter(
      call => call.path === '/ops/autoBalancePlan/list'
    ).length;
    failAccess = true;
    await livePage.goto(`${origin}/module-balance?dataSource=test`, {
      waitUntil: 'domcontentloaded',
    });
    await livePage.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    await livePage.getByText('Module balance access unavailable', {exact: true}).waitFor();
    assert.equal(
      calls.filter(call => call.path === '/ops/autoBalancePlan/list').length,
      listCallsBeforeAccessFailure,
      'Task data is not requested when permissions cannot be verified',
    );
    await liveContext.close();

    const fallbackContext = await browser.newContext({
      viewport: {width: 1440, height: 1000},
      deviceScaleFactor: 1,
    });
    const fallbackPage = await fallbackContext.newPage();
    let fallbackListFailures = 1;
    fallbackPage.on('pageerror', error => errors.push(error.message));
    fallbackPage.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await fallbackPage.route('**/dev/api-session', route => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({accessToken: 'synthetic-token', refreshToken: 'synthetic-refresh'}),
    }));
    await fallbackPage.route(`${testApiOrigin}/**`, async route => {
      const request = route.request();
      if (request.method() === 'OPTIONS') {
        await route.fulfill({status: 204, headers: corsHeaders(request), body: ''});
        return;
      }
      const path = new URL(request.url()).pathname;
      const respond = data => route.fulfill({
        status: 200,
        headers: corsHeaders(request),
        body: envelope(data),
      });
      if (path === '/user/current') {
        await respond({userId: 'fallback-user', name: 'Fallback User'});
        return;
      }
      if (path === '/permit/list/fallback-user') {
        await respond([
          {name: 'view/battery_module_balance_page', isGranted: true},
          {name: 'Module_balance_read', isGranted: true},
          {name: 'Module_balance_set', isGranted: true},
        ]);
        return;
      }
      if (path === '/ops/autoBalancePlan/list') {
        if (fallbackListFailures > 0) {
          fallbackListFailures -= 1;
          await route.fulfill({
            status: 502,
            headers: corsHeaders(request),
            body: JSON.stringify({
              code: 'API_PROXY_UNAVAILABLE',
              msg: 'The test API could not be reached.',
              data: null,
            }),
          });
          return;
        }
        await respond({
          records: [{
            autoBalancePlanId: 'fallback-live-plan',
            bcuSn: 'FALLBACK-LIVE-BCU',
            plantId: 'fallback-live-plant',
            plantName: 'Fallback live plant',
            triggerMode: 0,
            balanceTime: 2,
            planStatus: 0,
            createTime: 1_764_000_000_000,
            endTime: null,
            createName: 'System',
          }],
          total: 1,
          current: 1,
          size: 1,
          pages: 1,
        });
        return;
      }
      if (path.startsWith('/ops/autoBalancePlan/detail/')) {
        await route.fulfill({
          status: 502,
          headers: corsHeaders(request),
          body: JSON.stringify({
            code: 'API_PROXY_UNAVAILABLE',
            msg: 'The test API could not be reached.',
            data: null,
          }),
        });
        return;
      }
      await respond([]);
    });
    await fallbackPage.goto(`${origin}/module-balance?dataSource=test`, {
      waitUntil: 'domcontentloaded',
    });
    await fallbackPage.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    await fallbackPage.getByText(
      'The test API is unavailable. Showing local sample module tasks; actions are disabled.',
      {exact: true},
    ).waitFor();
    assert.equal(
      await fallbackPage.locator(
        '.module-balance-task-list[data-section="ongoing"] .module-balance-task-row',
      ).count(),
      2,
    );
    assert.equal(await fallbackPage.locator('.module-balance-task-action').count(), 0);
    await fallbackPage.locator(
      '.module-balance-task-list[data-section="ongoing"] .module-balance-task-sn',
    ).first().click();
    const fallbackDialog = fallbackPage.getByRole('dialog', {name: 'Module balance task'});
    await fallbackDialog.waitFor({state: 'visible'});
    assert.equal(await fallbackDialog.locator('.module-balance-module-row').count(), 6);
    await fallbackDialog.locator('.module-balance-detail-actions')
      .getByRole('button', {name: 'Close', exact: true}).click();
    await fallbackPage.getByRole('button', {name: 'Reconnect', exact: true}).click();
    await fallbackPage.locator('.module-balance-notice:not([hidden])').waitFor({state: 'hidden'});
    await fallbackPage.locator('.module-balance-task-row')
      .filter({hasText: 'FALLBACK-LIVE-BCU'}).waitFor();
    assert.equal(await fallbackPage.locator('.module-balance-task-action').count(), 1);
    await fallbackContext.close();

    const unexpectedErrors = errors.filter(error =>
      !error.includes('503 (Service Unavailable)') &&
      !error.includes('502 (Bad Gateway)')
    );
    if (unexpectedErrors.length) console.error(JSON.stringify({errors, calls}, null, 2));
    assert.deepEqual(unexpectedErrors, []);
    console.log(JSON.stringify({ok: true, errors}, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
