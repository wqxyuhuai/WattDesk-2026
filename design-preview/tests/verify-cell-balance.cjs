const {chromium, launchOptions, previewURL} = require('./runtime.cjs');
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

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
  const [
    {createCellBalanceRepository},
    {mapBalanceCellConfiguration},
    {buildCellBalanceTaskPayload},
    {createSerialQueue},
  ] = await Promise.all([
    import(pathToFileURL(path.join(__dirname, '../src/services/repositories/cell-balance.js'))),
    import(pathToFileURL(path.join(__dirname, '../src/services/adapters/cell-balance.js'))),
    import(pathToFileURL(path.join(__dirname, '../src/pages/cell-balance/task-dialog.js'))),
    import(pathToFileURL(path.join(__dirname, '../src/foundations/serial-queue.js'))),
  ]);
  const calls = [];
  const repository = createCellBalanceRepository({
    client: {
      config: {live: true, source: 'test'},
      get: async pathName => {
        calls.push({method: 'GET', path: pathName});
        return [{
          bcuSn: 'BCU-CONTRACT-01',
          batteryCellVoList: [{
            bmuIndex: 1,
            bmuSn: 'BMU-CONTRACT-01',
            cellCount: 4,
            balanceList: [1, 1, 0, 0],
          }],
        }];
      },
      post: async (pathName, body) => {
        calls.push({method: 'POST', path: pathName, body});
        return true;
      },
    },
  });
  const configuration = await repository.getCellConfiguration('battery-contract-01');
  assert.equal(calls[0].path, '/balance/task/multi/cell/info/battery-contract-01');
  assert.deepEqual(
    configuration[0].cells[0].balanceData,
    [0, 0, 0, 0],
    'task creation starts from an empty local selection matrix',
  );
  assert.equal(
    mapBalanceCellConfiguration([{
      bcuSn: 'BCU-CONTRACT-01',
      batteryCellVoList: [{
        bmuIndex: 1,
        bmuSn: 'BMU-CONTRACT-01',
        cellCount: 2,
      }],
    }])[0].cells[0].balanceData.length,
    2,
  );
  const taskPayload = [{
    bcuSn: 'BCU-CONTRACT-01',
    nestedBalanceList: [[1, 0, 0, 0]],
    targetCount: '10',
  }];
  assert.equal(await repository.createTasks(taskPayload), true);
  assert.deepEqual(
    calls.find(call => call.method === 'POST' && call.path === '/balance/task/multi'),
    {method: 'POST', path: '/balance/task/multi', body: taskPayload},
    'multi-cluster task creation preserves the online payload contract',
  );
  assert.deepEqual(
    buildCellBalanceTaskPayload([
      {bcuSn: 'BCU-A', cells: [{balanceData: [1, 0]}, {balanceData: [0, 1]}]},
      {bcuSn: 'BCU-B', cells: [{balanceData: [0, 0]}]},
    ], 20),
    [{
      bcuSn: 'BCU-A',
      nestedBalanceList: [[1, 0], [0, 1]],
      targetCount: '20',
    }],
    'clusters without selected cells are omitted from the create payload',
  );
  assert.deepEqual(
    mapBalanceCellConfiguration([
      {bcuSn: 'EMPTY-CLUSTER', batteryCellVoList: []},
      {
        bcuSn: 'ZERO-CELL-CLUSTER',
        batteryCellVoList: [{bmuIndex: 1, cellCount: 0}],
      },
    ]),
    [],
    'empty clusters and modules with no cells are excluded from creation',
  );
  const falsyWriteCalls = [];
  const falsyWriteRepository = createCellBalanceRepository({
    client: {
      config: {live: true, source: 'test'},
      put: async (pathName, body) => {
        falsyWriteCalls.push({pathName, body});
        return false;
      },
    },
  });
  assert.equal(
    await falsyWriteRepository.updateTaskStatus('rejected-task', 'PAUSE'),
    false,
    'falsy write responses remain failures for the page to handle',
  );
  assert.deepEqual(
    falsyWriteCalls,
    [{
      pathName: '/balance/task',
      body: {taskId: 'rejected-task', opTargetStatus: 'PAUSE'},
    }],
  );
  const scopedListCalls = [];
  const scopedListRepository = createCellBalanceRepository({
    client: {
      config: {live: true, source: 'test'},
      post: async (pathName, body) => {
        scopedListCalls.push({pathName, body});
        return {
          records: [{
            taskId: 'scoped-task',
            subSysId: 'device-subsystem-01',
            taskStatus: 'PROCESSING',
          }],
          total: 1,
          current: 1,
          size: 1,
          pages: 1,
        };
      },
    },
  });
  const scopedPage = await scopedListRepository.listTasks({
    subSysId: 'device-subsystem-01',
  });
  assert.deepEqual(
    scopedListCalls,
    [{
      pathName: '/balance/task/page',
      body: {current: 1, size: 100000, subSysId: 'device-subsystem-01'},
    }],
    'Device Tasks scopes the online list endpoint to its sub-system without an ongoing flag',
  );
  assert.equal(scopedPage.items[0].subSysId, 'device-subsystem-01');
  const serialQueue=createSerialQueue();
  const serialOrder=[];
  await Promise.all([
    serialQueue.enqueue(async()=>{
      serialOrder.push('first:start');
      await Promise.resolve();
      serialOrder.push('first:end');
    }),
    serialQueue.enqueue(()=>{
      serialOrder.push('second');
    }),
  ]);
  assert.deepEqual(
    serialOrder,
    ['first:start','first:end','second'],
    'serial queue preserves operation order across rejected and successful writes',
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
    await stubPage.goto(`${origin}/cell-balance?device=inverter`, {waitUntil: 'domcontentloaded'});
    await stubPage.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    await stubPage.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-task-row').nth(1).waitFor();
    await stubPage.locator('.cell-balance-task-list[data-section="finished"] .cell-balance-task-row').nth(2).waitFor();

    assert.equal(await stubPage.title(), 'WattDesk · Cell balance');
    assert.equal(await stubPage.locator('.workspace-empty').isVisible(), false);
    assert.equal(await stubPage.locator('.cell-balance-view').isVisible(), true);
    assert.equal(await stubPage.locator('.cell-balance-view').evaluate(view => {
      const style = getComputedStyle(view);
      return {background: style.backgroundColor, shadow: style.boxShadow};
    }).then(value => value.background), 'rgba(0, 0, 0, 0)');
    assert.deepEqual(
      await stubPage.locator('.cell-balance-group-title').allTextContents(),
      ['Ongoing', 'Finished'],
    );
    assert.equal(
      await stubPage.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-task-row').count(),
      2,
    );
    assert.equal(
      await stubPage.locator('.cell-balance-task-list[data-section="finished"] .cell-balance-task-row').count(),
      3,
    );
    assert.equal(
      (await stubPage.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-task-row').first()
        .getByText('18/50 cycles', {exact: true}).textContent()).trim(),
      '18/50 cycles',
    );
    assert.deepEqual(
      await stubPage.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-status-label').first()
        .evaluate(label => {
          const style = getComputedStyle(label);
          return {fontSize: style.fontSize, fontWeight: style.fontWeight};
        }),
      {fontSize: '12px', fontWeight: '590'},
    );
    const firstTaskRow = await stubPage.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-task-row').first().boundingBox();
    assert.ok(firstTaskRow.height <= 64, 'ongoing tasks use a compact horizontal row');
    assert.ok(firstTaskRow.width > 500, 'ongoing tasks span the available workbench width');
    assert.equal(await stubPage.locator('.cell-balance-summary').count(), 0);
    assert.equal(await stubPage.locator('.cell-balance-progress').count(), 5);
    assert.equal(await stubPage.locator('.cell-balance-table').count(), 0, 'task lists do not use table headers');
    const finishedColumns = await stubPage.locator('.cell-balance-task-list[data-section="finished"] .cell-balance-task-row').first()
      .locator(':scope > .cell-balance-task-cell').evaluateAll(cells => cells.map(cell => cell.getBoundingClientRect().width));
    assert.deepEqual(
      await stubPage.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-task-row').first()
        .locator(':scope > .cell-balance-task-cell').evaluateAll(cells => cells.map(cell => Math.round(cell.getBoundingClientRect().width))),
      finishedColumns.map(width => Math.round(width)),
      'Ongoing and Finished columns must align',
    );
    assert.ok(finishedColumns[1] > finishedColumns[2]);
    assert.ok(finishedColumns[2] < finishedColumns[0]);
    assert.ok(finishedColumns[3] < finishedColumns[0]);
    assert.ok(finishedColumns[4] < finishedColumns[1]);
    assert.equal(
      await stubPage.locator('.cell-balance-task-list[data-section="finished"] .cell-balance-task-sn')
        .evaluateAll(nodes => nodes.every(node => node.scrollWidth <= node.clientWidth + 1)),
      true,
      'BMS SN values must be fully visible',
    );
    assert.equal(
      await stubPage.locator('.cell-balance-task-list[data-section="finished"] .cell-balance-task-row .cell-balance-task-cell--plant')
        .first().evaluate(cell => getComputedStyle(cell).paddingRight),
      '36px',
    );
    assert.equal(
      await stubPage.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-row-actions').first()
        .evaluate(actions => ['flex-start','flow-start'].includes(getComputedStyle(actions).justifyContent)),
      true,
      'ongoing row actions align to the left edge of the final column',
    );
    const actionWidths = await stubPage.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-row-actions').first()
      .locator('.cell-balance-task-action').evaluateAll(buttons => buttons.map(button => Math.round(button.getBoundingClientRect().width)));
    assert.equal(actionWidths.length, 2);
    assert.equal(actionWidths.every(width => width === actionWidths[0]), true);
    assert.equal(actionWidths[0], 80);
    assert.equal(
      await stubPage.locator('.cell-balance-task-list[data-section="ongoing"]')
        .getByRole('button', {name: 'End', exact: true}).first()
        .evaluate(button => button.classList.contains('wd-button--danger-solid')),
      true,
      'list End uses the shared solid danger button',
    );
    assert.ok(finishedColumns[0] <= 245, 'BMS column should not leave excessive unused width');
    assert.equal(
      await stubPage.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-task-row').first()
        .evaluate(row => getComputedStyle(row).backgroundColor),
      'rgba(0, 0, 0, 0)',
      'task rows have no persistent background',
    );
    const hoverRow = stubPage.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-task-row').first();
    await hoverRow.hover();
    await stubPage.waitForTimeout(260);
    const hoverStyle = await hoverRow.evaluate(row => {
      const style = getComputedStyle(row);
      return {background: style.backgroundColor, radius: style.borderRadius};
    });
    assert.notEqual(hoverStyle.background, 'rgba(0, 0, 0, 0)');
    assert.equal(hoverStyle.radius, '10px');
    const ongoingHeader = stubPage.locator('.cell-balance-section--ongoing .cell-balance-group-header');
    const ongoingContent = stubPage.locator('.cell-balance-section--ongoing .cell-balance-group-content');
    assert.equal(await ongoingHeader.getAttribute('aria-expanded'), 'true');
    assert.equal(await ongoingHeader.evaluate(header => header.getBoundingClientRect().height), 36);
    assert.ok(
      await ongoingHeader.evaluate(header => {
        const head=header.getBoundingClientRect();
        const icon=header.querySelector('.cell-balance-disclosure-icon').getBoundingClientRect();
        return Math.abs(
          head.top+head.height/2-(icon.top+icon.height/2)
        )<=1;
      }),
      'expanded disclosure glyph is vertically centred in the task-center group header',
    );
    await ongoingHeader.click();
    await ongoingContent.waitFor({state: 'hidden'});
    assert.equal(await ongoingHeader.getAttribute('aria-expanded'), 'false');
    await ongoingHeader.click();
    await ongoingContent.waitFor({state: 'visible'});
    assert.equal(await ongoingHeader.getAttribute('aria-expanded'), 'true');
    assert.equal(await stubPage.locator('.cell-balance-header').evaluate(header => header.getBoundingClientRect().height), 40);
    await stubPage.screenshot({path: 'tests/output/cell-balance-list.png'});
    await stubPage.setViewportSize({width: 1804, height: 1261});
    await stubPage.waitForTimeout(180);
    const wideLayout = await stubPage.evaluate(() => {
      const content = document.querySelector('.cell-balance-scroll-host').getBoundingClientRect();
      const workspace = document.querySelector('#home-workspace-panel').getBoundingClientRect();
      const title = document.querySelector('.cell-balance-header').getBoundingClientRect();
      return {
        width: Math.round(content.width),
        leftGap: Math.round(content.left - workspace.left),
        rightGap: Math.round(workspace.right - content.right),
        titleGap: Math.round(title.left - workspace.left),
      };
    });
    assert.equal(wideLayout.width, 1180);
    assert.ok(Math.abs(wideLayout.leftGap - wideLayout.rightGap) <= 1);
    assert.equal(wideLayout.titleGap, 24, 'the page title remains on the original full-width inset');
    await stubPage.setViewportSize({width: 1480, height: 1261});
    await stubPage.waitForTimeout(180);

    await stubPage.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-task-sn').first().click();
    const detailDialog = stubPage.getByRole('dialog', {name: 'Cell balance task'});
    await detailDialog.waitFor({state: 'visible'});
    assert.equal(await detailDialog.locator('.cell-balance-cell-row').count(), 2);
    assert.equal(await detailDialog.locator('.cell-balance-subtask-row').count(), 18);
    assert.equal(await detailDialog.locator('.cell-balance-cell-rail').count(), 48);
    assert.equal(await detailDialog.locator('.cell-balance-cell-rail.is-balanced').count(), 32);
    assert.equal(
      await detailDialog.locator('.cell-balance-detail-metric').first().locator('.cell-balance-detail-value').textContent(),
      '18/50 cycles',
    );
    assert.match(await detailDialog.locator('.cell-balance-cell-legend').innerText(), /Balanced\s+32\/48/);
    assert.deepEqual(
      await detailDialog.locator('.cell-balance-detail-actions button').allTextContents(),
      ['Pause', 'End task'],
    );
    assert.equal(
      await detailDialog.getByRole('button', {name: 'End task', exact: true})
        .evaluate(button => button.classList.contains('wd-button--danger-solid')),
      true,
      'detail End task uses the shared solid danger button',
    );
    await stubPage.screenshot({path: 'tests/output/cell-balance-detail.png'});

    await detailDialog.getByRole('button', {name: 'Pause', exact: true}).click();
    await detailDialog.getByRole('button', {name: 'Continue', exact: true}).waitFor();
    assert.equal(
      await stubPage.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-status-label').first().textContent(),
      'Paused',
      'detail writes refresh the list silently',
    );

    await detailDialog.getByRole('button', {name: 'End task', exact: true}).click();
    const confirm = stubPage.getByRole('dialog', {name: 'End this balance task?'});
    await confirm.waitFor({state: 'visible'});
    await confirm.getByRole('button', {name: 'Cancel', exact: true}).click();
    await confirm.waitFor({state: 'hidden'});
    assert.equal(await detailDialog.getByRole('button', {name: 'Continue', exact: true}).isVisible(), true);

    await detailDialog.getByRole('button', {name: 'End task', exact: true}).click();
    const confirmAgain = stubPage.getByRole('dialog', {name: 'End this balance task?'});
    await confirmAgain.getByRole('button', {name: 'End task', exact: true}).click();
    await detailDialog.locator('.cell-balance-detail-actions').getByRole('button', {name: 'Close', exact: true}).waitFor();
    assert.equal(
      await stubPage.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-task-row').count(),
      1,
    );
    assert.equal(
      await stubPage.locator('.cell-balance-task-list[data-section="finished"] .cell-balance-task-row').count(),
      4,
    );
    await detailDialog.locator('.cell-balance-detail-actions').getByRole('button', {name: 'Close', exact: true}).click();
    await detailDialog.waitFor({state: 'hidden'});

    const themeButton = stubPage.getByRole('button', {name: 'Toggle light and dark mode'});
    if(await stubPage.evaluate(() => document.documentElement.dataset.theme) !== 'light'){
      await themeButton.click();
      await stubPage.waitForTimeout(700);
    }
    await stubPage.screenshot({path: 'tests/output/cell-balance-light.png'});
    await stubPage.setViewportSize({width: 420, height: 900});
    await stubPage.waitForTimeout(240);
    assert.equal(
      await stubPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
      'the mobile task cards must not create page overflow',
    );
    assert.equal(await stubPage.locator('.cell-balance-table thead').count(), 0);
    assert.equal(await stubPage.locator('.cell-balance-group-header').count(), 2);
    await stubPage.screenshot({path: 'tests/output/cell-balance-mobile-light.png'});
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
    let allowView = true;
    let failAccess = false;
    let failOngoingList = true;
    let rejectNextWrite = true;
    let liveStatus = 'PROCESSING';
    const calls = [];
    const liveTask = {
      taskId: 'live-task-1',
      bauSn: 'LIVE-BAU-01',
      bcuSn: 'LIVE-BCU-01',
      productSn: 'LIVE-BMS-01',
      successCount: 4,
      failureCount: 1,
      targetCount: 10,
      taskStatus: liveStatus,
      createTime: 1_764_000_000_000,
      endTime: null,
      plantId: 'live-plant-1',
      plantName: 'Synthetic live plant',
    };
    const detail = {
      successCount: 4,
      failureCount: 1,
      targetCount: 10,
      createTime: liveTask.createTime,
      operator: 'Live Operator',
      taskStatus: liveStatus,
      balanceCellVoList: null,
      multiBalanceCellVoList: [{
        bcuSn: liveTask.bcuSn,
        bcuIndex: 1,
        batteryCellVoList: [{
          bcuSn: liveTask.bcuSn,
          bmuIndex: 1,
          bmuSn: 'LIVE-BMU-01',
          productSn: null,
          cellCount: 4,
          balanceList: [1, 1, 0, 0],
        }],
      }],
      subTaskVoList: [{
        displayStatus: 'COMPLETED',
        startTime: 1_764_000_000_000,
        endTime: 1_764_000_060_000,
      }],
    };
    const finishedTask = {
      ...liveTask,
      taskId: 'live-task-finished',
      bcuSn: 'LIVE-BCU-FINISHED',
      taskStatus: 'COMPLETED',
      successCount: 10,
      failureCount: 0,
      endTime: 1_764_000_600_000,
    };
    const finishedShanghaiTask = {
      ...finishedTask,
      taskId: 'live-task-finished-shanghai',
      bcuSn: 'LIVE-BCU-SHANGHAI',
      plantId: 'live-plant-2',
      plantName: 'Synthetic Shanghai plant',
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
      if (path === '/plant/messageCenter/unread') {
        await respond(0);
        return;
      }
      if (path === '/permit/list/live-user') {
        if(failAccess) {
          await route.fulfill({
            status: 503,
            headers: corsHeaders(request),
            body: JSON.stringify({code: 'SERVICE_UNAVAILABLE', msg: 'Synthetic permission failure', data: null}),
          });
          return;
        }
        await respond([
          ...(allowView ? [{name: 'view/battery_cell_balance_page', isGranted: true}] : []),
          {name: 'Cell_balance_read', isGranted: true},
          {name: 'Cell_balance_set', isGranted: allowWrite},
        ]);
        return;
      }
      if (path === '/balance/task/page' && method === 'POST') {
        if (body?.ongoing === true && failOngoingList) {
          failOngoingList = false;
          await new Promise(resolve => setTimeout(resolve, 500));
          await route.fulfill({
            status: 503,
            headers: corsHeaders(request),
            body: JSON.stringify({code: 'SERVICE_UNAVAILABLE', msg: 'Synthetic list failure', data: null}),
          });
          return;
        }
        const records = body?.ongoing
          ? (liveStatus === 'PROCESSING' || liveStatus === 'PAUSE' ? [{...liveTask, taskStatus: liveStatus}] : [])
          : (
            liveStatus === 'PROCESSING' || liveStatus === 'PAUSE'
              ? [finishedTask,finishedShanghaiTask]
              : [{...liveTask, taskStatus: liveStatus},finishedTask,finishedShanghaiTask]
          );
        await respond({
          records,
          total: records.length,
          current: 1,
          size: records.length,
          pages: records.length ? 1 : 0,
        });
        return;
      }
      if (path === `/balance/task/detail/${liveTask.taskId}` && method === 'GET') {
        await respond({...detail, taskStatus: liveStatus});
        return;
      }
      if (path === '/v2/plant/live-plant-1' && method === 'GET') {
        await respond({
          id: 'live-plant-1',
          plantId: 'live-plant-1',
          plantName: 'Synthetic live plant',
          timezone: 'Europe/Berlin',
        });
        return;
      }
      if (path === '/v2/plant/live-plant-2' && method === 'GET') {
        await respond({
          id: 'live-plant-2',
          plantId: 'live-plant-2',
          plantName: 'Synthetic Shanghai plant',
          timezone: 'Asia/Shanghai',
        });
        return;
      }
      if (path === '/balance/task' && method === 'PUT') {
        assert.deepEqual(body, {taskId: liveTask.taskId, opTargetStatus: 'PAUSE'});
        if(rejectNextWrite) {
          rejectNextWrite = false;
          await respond(false);
          return;
        }
        liveStatus = 'PAUSE';
        await respond(true);
        return;
      }
      await route.fulfill({
        status: 404,
        headers: corsHeaders(request),
        body: JSON.stringify({code: 'NOT_FOUND', msg: `Unexpected ${method} ${path}`, data: null}),
      });
    });

    await livePage.goto(`${origin}/cell-balance?dataSource=test&device=inverter`, {waitUntil: 'domcontentloaded'});
    await livePage.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    const loadingSection = livePage.locator('.cell-balance-section').first();
    await loadingSection.locator('.cell-balance-table-skeleton').waitFor({state: 'visible'});
    await livePage.waitForTimeout(180);
    const loadingGap = await loadingSection.evaluate(section => {
      const heading = section.querySelector('.cell-balance-group-header').getBoundingClientRect();
      const body = section.querySelector('.cell-balance-group-content').getBoundingClientRect();
      return Math.round(body.top - heading.bottom);
    });
    assert.equal(loadingGap, 4, 'loading skeleton uses the same heading gap as loaded rows');
    await livePage.screenshot({path: 'tests/output/cell-balance-loading.png'});
    const ongoingRetry=livePage
      .locator('.cell-balance-section--ongoing .cell-balance-group-error')
      .getByRole('button', {name: 'Retry', exact: true});
    await ongoingRetry.waitFor();
    assert.equal(
      await livePage.locator('.cell-balance-task-list[data-section="finished"] .cell-balance-task-row').count(),
      2,
      'a failing ongoing request must not discard successful finished tasks',
    );
    await livePage.waitForFunction(() => {
      const times=[...document.querySelectorAll(
        '.cell-balance-task-list[data-section="finished"] .cell-balance-task-cell--created .cell-balance-time'
      )];
      return times.length===2&&times.every(time=>time.textContent!=='--');
    });
    assert.deepEqual(
      await livePage.locator('.cell-balance-task-list[data-section="finished"] .cell-balance-task-row')
        .evaluateAll(rows => rows.map(row => ({
          text: row.querySelector('.cell-balance-task-cell--created .cell-balance-time')?.textContent,
          title: row.querySelector('.cell-balance-task-cell--created .cell-balance-time')?.title,
        }))),
      [
        {text: '2025/11/24 17:00', title: '2025/11/24 17:00'},
        {text: '2025/11/25 00:00', title: '2025/11/25 00:00'},
      ],
      'task times use each task plant timezone instead of the browser timezone',
    );
    await ongoingRetry.click();
    await livePage.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-task-row').waitFor();
    assert.equal(await livePage.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-task-row').count(), 1);
    const listCalls = calls.filter(call => call.path === '/balance/task/page');
    assert.ok(listCalls.some(call => call.body?.ongoing === true && call.body?.size === 100000));
    assert.ok(listCalls.some(call => call.body?.ongoing === false && call.body?.size === 100000));

    await livePage.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-task-sn').click();
    const liveDialog = livePage.getByRole('dialog', {name: 'Cell balance task'});
    await liveDialog.waitFor({state: 'visible'});
    assert.equal(
      new URL(livePage.url()).searchParams.get('taskId'),
      'live-task-1',
      'opening a task mirrors it into the route-backed detail URL',
    );
    assert.equal(new URL(livePage.url()).searchParams.get('device'), 'inverter');
    assert.equal(await liveDialog.locator('.cell-balance-cell-rail').count(), 4);
    await liveDialog.getByRole('button', {name: 'Pause', exact: true}).click();
    await livePage.getByText('Could not update balance task', {exact: true}).waitFor();
    assert.equal(
      await liveDialog.getByRole('button', {name: 'Pause', exact: true}).isEnabled(),
      true,
      'a falsy write response restores the action without changing status',
    );
    await liveDialog.getByRole('button', {name: 'Pause', exact: true}).click();
    await liveDialog.getByRole('button', {name: 'Continue', exact: true}).waitFor();
    assert.ok(calls.some(call => call.method === 'PUT' && call.path === '/balance/task'));
    await liveDialog.locator('.plants-device-dialog-close').click();
    await livePage.waitForFunction(() => !new URL(location.href).searchParams.has('taskId'));
    assert.equal(new URL(livePage.url()).searchParams.get('device'), 'inverter');

    await livePage.goto(`${origin}/cell-balance?dataSource=test&device=inverter&taskId=live-task-1`, {
      waitUntil: 'domcontentloaded',
    });
    await livePage.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    await livePage.getByRole('dialog', {name: 'Cell balance task'}).waitFor();
    assert.equal(await livePage.locator('.cell-balance-cell-rail').count(), 4);
    await livePage.getByRole('dialog', {name: 'Cell balance task'})
      .locator('.plants-device-dialog-close').click();
    await livePage.waitForFunction(() => !new URL(location.href).searchParams.has('taskId'));

    allowWrite = false;
    await livePage.reload({waitUntil: 'domcontentloaded'});
    await livePage.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    await livePage.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-task-row').waitFor();
    assert.equal(await livePage.locator('.cell-balance-readonly').count() > 0, true);
    assert.equal(await livePage.locator('.cell-balance-task-action').count(), 0);

    allowWrite = true;
    allowView = false;
    await livePage.reload({waitUntil: 'domcontentloaded'});
    await livePage.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    await livePage.getByText('Access restricted', {exact: true}).waitFor();
    assert.equal(await livePage.locator('.cell-balance-task-row').count(), 0);
    assert.equal(await livePage.locator('.target-nav[data-route="cell"]').isVisible(), false);

    allowView = true;
    failAccess = true;
    const listCallsBeforeAccessFailure = calls.filter(call => call.path === '/balance/task/page').length;
    await livePage.reload({waitUntil: 'domcontentloaded'});
    await livePage.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    await livePage.getByText('Access check unavailable', {exact: true}).waitFor();
    assert.equal(
      calls.filter(call => call.path === '/balance/task/page').length,
      listCallsBeforeAccessFailure,
      'failed permission checks must not load task data',
    );
    await liveContext.close();

    const unexpectedErrors = errors.filter(error => !error.includes('503 (Service Unavailable)'));
    if(unexpectedErrors.length)console.error(JSON.stringify({errors,calls},null,2));
    assert.deepEqual(unexpectedErrors, []);
    console.log(JSON.stringify({ok: true, errors}, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
