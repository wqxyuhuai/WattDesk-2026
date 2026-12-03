const assert = require('node:assert/strict');
const net = require('node:net');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {pathToFileURL} = require('node:url');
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
    const timer = setTimeout(
      () => reject(new Error('Preview server did not start in time.')),
      10_000,
    );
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

async function readTrendLineLayout(page) {
  return page.locator('.plant-overview-chart-line.is-data').evaluateAll(lines =>
    lines.map(line => ({
      field:line.getAttribute('data-series'),
      group:line.dataset.scaleGroup,
      min:line.dataset.scaleMin,
      span:line.dataset.scaleSpan,
      center:Number(line.dataset.scaleCenter),
      amplitude:Number(line.dataset.scaleAmplitude),
      layered:line.dataset.scaleLayered === 'true',
      smooth:/C/.test(line.getAttribute('d') || ''),
    }))
  );
}

function assertTrendLineLayout(layout, label, {minimumGroups = 1} = {}) {
  assert.ok(layout.length > 0, `${label} renders trend lines`);
  assert.ok(layout.every(item => item.smooth), `${label} uses smooth cubic paths`);
  assert.ok(
    layout.every(item =>
      item.group &&
      Number.isFinite(item.center) &&
      item.center >= 0 &&
      item.center <= 1 &&
      Number.isFinite(item.amplitude) &&
      item.amplitude > 0 &&
      item.amplitude <= 1
    ),
    `${label} exposes bounded scale and displacement metadata`,
  );
  const scaleByGroup = new Map();
  for (const item of layout) {
    const scale = `${item.min}:${item.span}`;
    if (!scaleByGroup.has(item.group)) scaleByGroup.set(item.group, scale);
    assert.equal(
      scale,
      scaleByGroup.get(item.group),
      `${label} metrics in ${item.group} share one unit scale`,
    );
  }
  assert.ok(
    scaleByGroup.size >= minimumGroups,
    `${label} keeps at least ${minimumGroups} unit scale group(s)`,
  );
}

async function main() {
  const {
    mapDeviceReplacements,
    mapTrendCellBalance,
    mapTrendCells,
    mapTrendCondition,
    mapTrendFaults,
    mapTrendSeries,
    mapTrendTags,
  } = await import(pathToFileURL(
    path.join(root, 'src/services/adapters/trend.js'),
  ).href);
  const {
    trendBatteryGroupTitle,
    trendFieldMeta,
    trendLegendVisible,
  } = await import(pathToFileURL(
    path.join(root, 'src/pages/plants/trend-field-meta.js'),
  ).href);
  const {hasMultipleTrendClusters,layoutTrendSeries} = await import(pathToFileURL(
    path.join(root, 'src/pages/plants/energy-trend.js'),
  ).href);
  assert.equal(
    hasMultipleTrendClusters({deviceType:0, clusters:[]}),
    false,
    'Battery without clusters does not expose a cluster menu',
  );
  assert.equal(
    hasMultipleTrendClusters({deviceType:0, clusters:[{id:'one'}]}),
    false,
    'single-cluster Battery exposes only the System scope',
  );
  assert.equal(
    hasMultipleTrendClusters({deviceType:0, clusters:[{id:'one'},{id:'two'}]}),
    true,
    'multi-cluster Battery exposes System plus cluster choices',
  );
  assert.equal(
    hasMultipleTrendClusters({deviceType:2, clusters:[{id:'one'},{id:'two'}]}),
    false,
    'Cell chart keeps cluster choice inside its Cell data menu',
  );
  assert.deepEqual(
    trendFieldMeta('pv3Power'),
    {
      subgroup:'PV #3',
      alias:'Power',
      color:'#F35336',
      unit:'kW',
      name:'PV3 Power',
    },
    'online PV field colors and aliases remain exact',
  );
  assert.equal(
    trendFieldMeta('gridTiedInverterActivePowerTotal').color,
    '#EA580C',
    'Grid-Tied Inverter keeps the online series color',
  );
  assert.deepEqual(
    {
      maxCell:trendFieldMeta('maxVoltage').name,
      minCell:trendFieldMeta('minVoltage').name,
      maxTemp:trendFieldMeta('maxTemperature').name,
      power:trendFieldMeta('power').name,
      heating:trendFieldMeta('currentPower').name,
      target:trendFieldMeta('targetTotalPower').name,
    },
    {
      maxCell:'Max. Cell(V)(ID)',
      minCell:'Min. Cell(V)(ID)',
      maxTemp:'Max. Temp.(°C)(ID)',
      power:'Power(W)',
      heating:'Heating Power(W)',
      target:'EMS Target Power(W)',
    },
    'Battery and heater legends use the online hard-coded names and units',
  );
  assert.equal(trendFieldMeta('bat2PowerTotal').name, 'Battery Total Power');
  const overlappingSeries = layoutTrendSeries([
    {field:'pv1Voltage', unit:'V', values:[400,401,400.5,401.2]},
    {field:'pv2Voltage', unit:'V', values:[400.01,401.01,400.51,401.21]},
    {field:'gridVoltageA', unit:'V', values:[400.02,401.02,400.52,401.22]},
    {field:'pv1Power', unit:'kW', values:[0,2.4,1.2,2.8]},
  ], item => item.unit);
  assert.equal(
    new Set(overlappingSeries.slice(0,3).map(item => `${item._scale.min}:${item._scale.span}`)).size,
    1,
    'same-unit metrics share one scale instead of each stretching independently',
  );
  assert.equal(
    new Set(overlappingSeries.slice(0,3).map(item => item._scale.center)).size,
    3,
    'nearly overlapping same-unit metrics receive distinct vertical lanes',
  );
  assert.ok(
    overlappingSeries.slice(0,3).every(item =>
      item._scale.layered && item._scale.amplitude < 1
    ),
    'overlap correction compresses each lane while keeping the full chart readable',
  );
  assert.equal(overlappingSeries[3]._scale.layered, false);
  const cellCollisionLayout = layoutTrendSeries(
    Array.from({length:24}, (_, index) => ({
      field:`cell-${index}`,
      kind:'cell-voltage',
      values:[3.2 + index*.0001, 3.21 + index*.0001, 3.205 + index*.0001],
    })),
    item => item.kind,
  );
  assert.equal(
    new Set(cellCollisionLayout.map(item => item._scale.center)).size,
    24,
    'dense Cell charts distribute all similar cell voltages across collision-free lanes',
  );
  assert.ok(
    cellCollisionLayout.every(item =>
      item._scale.amplitude > 0 && item._scale.amplitude < .03
    ),
    'dense Cell lanes keep a restrained amplitude so all 24 cells remain visible',
  );
  const mappedCellData = mapTrendCells([{
    chartsId:'battery1',
    chartsName:'CELL-SN-1',
    data:{
      battery1_cell1:[
        [1000,3.21,{cellNo:'Cell #1',value:3.21,isBalance:false}],
        [2000,3.2,{cellNo:'Cell #1',value:3.2,isBalance:true}],
      ],
      battery1_voltage:[[1000,51.2,51.2],[2000,51.3,51.3]],
      battery1_moduleBalance:[[1000,0,0],[2000,1,1]],
      battery1_soc:[[1000,78,78],[2000,78.1,78.1]],
    },
  }]);
  assert.deepEqual(mappedCellData.times, [1000, 2000]);
  assert.deepEqual(
    mappedCellData.datasets[0].series.map(series => ({
      kind:series.kind,
      label:series.label,
      unit:series.unit,
      values:series.values,
    })),
    [
      {kind:'cell-voltage', label:'Cell #1', unit:'V', values:[3.21, 3.2]},
      {kind:'module-voltage', label:'Module voltage', unit:'V', values:[51.2, 51.3]},
      {kind:'module-balance', label:'Module balance', unit:'', values:[0, 1]},
      {kind:'cluster-soc', label:'Cluster SOC', unit:'%', values:[78, 78.1]},
    ],
    'cell response maps to normalized cell, module, balance and SOC series',
  );
  const mappedCellBalance = mapTrendCellBalance([{
    chartsId:'battery1',
    chartsName:'CELL-SN-1',
    data:{
      battery1_cell1:[
        [1000,0,{cellNo:'Cell #1',startTime:1000,endTime:1200}],
        [1200,1,{cellNo:'Cell #1',startTime:1200,endTime:null}],
      ],
    },
  }]);
  assert.equal(mappedCellBalance.datasets[0].series[0].kind, 'balance-status');
  assert.deepEqual(mappedCellBalance.datasets[0].series[0].values, [0, 1]);
  assert.equal(
    mappedCellBalance.datasets[0].series[0].points[1].metadata.endTime,
    null,
    'cell balance metadata preserves open intervals',
  );
  const condition = mapTrendCondition({
    subSysId:'trend-system',
    dataType:3,
    tsdType:5,
    pvList:[1,3,4],
    meterCtChannelMode:14049,
  });
  assert.equal(
    trendLegendVisible({field:'gensetTotalPower'}, condition),
    true,
    'Genset remains available for genset-capable inverter types',
  );
  assert.equal(
    trendLegendVisible({field:'pv2Power'}, condition),
    false,
    'PV streams outside pvList are hidden',
  );
  assert.equal(
    trendLegendVisible({field:'gridTiedInverterActivePowerTotal'}, condition),
    false,
    'Grid-Tied Inverter remains hidden outside the six-CT meter mode',
  );
  assert.equal(
    trendLegendVisible(
      {field:'gridTiedInverterActivePowerTotal'},
      {...condition, meterCtChannelMode:14050},
    ),
    true,
    'Grid-Tied Inverter appears when six-CT metering is active',
  );
  assert.equal(
    trendLegendVisible(
      {field:'gensetTotalPower'},
      {...condition, tsdType:10},
    ),
    false,
    'Genset is absent for inverter types without generator support',
  );
  assert.equal(
    trendLegendVisible(
      {field:'gensetTotalPower'},
      {...condition, tsdType:6, gensetAvailable:false},
    ),
    false,
    'Genset is hidden when subsystem detail reports no generator light',
  );
  assert.equal(
    trendLegendVisible({field:'bat1Power'}, condition),
    false,
    'single-battery headers omit the duplicate Battery Power row',
  );
  assert.equal(
    trendLegendVisible({field:'bat1Power'}, {...condition, tsdType:7}),
    true,
    'dual-battery headers retain the Battery #1 Power row',
  );
  assert.equal(trendBatteryGroupTitle('battery1', 5), 'Battery');
  assert.equal(trendBatteryGroupTitle('battery2', 11), 'Battery');
  assert.equal(trendBatteryGroupTitle('battery1', 7), 'Battery #1');
  assert.equal(trendBatteryGroupTitle('battery2', 12), 'Battery #2');
  const inverterTrend = mapTrendSeries({
    time: [1000, 2000],
    pvTotalPower: [1.2, null],
  });
  const batteryTrend = mapTrendSeries({
    xaxis: [1000, 2000],
    yaxis: [{
      soc: [74, 73],
      power: [null, 1.8],
    }],
  });
  assert.deepEqual(inverterTrend.times, [1000, 2000]);
  assert.deepEqual(
    inverterTrend.series.find(series => series.field === 'pvTotalPower').values,
    [1.2, null],
  );
  assert.deepEqual(batteryTrend.times, [1000, 2000]);
  assert.deepEqual(
    batteryTrend.series.find(series => series.field === 'soc').values,
    [74, 73],
  );
  const batteryExtremaTrend = mapTrendSeries({
    xaxis: [1000, 2000, 3000],
    yaxis: [{
      maxVoltage: [3.271, null, 3.269],
      maxVoltageDeviceNo: ['C1-M1-C19', null, 'C1-M1-C04'],
      minVoltage: [
        {value: 3.102, deviceNo: 'C1-M1-C03'},
        null,
        {value: 3.108, deviceNo: 'C1-M1-C17'},
      ],
      minVoltageDeviceNo: ['C1-M1-C03', null, 'C1-M1-C17'],
    }],
  });
  assert.deepEqual(
    batteryExtremaTrend.series.find(series => series.field === 'maxVoltage'),
    {
      field: 'maxVoltage',
      values: [3.271, null, 3.269],
      deviceNumbers: ['C1-M1-C19', null, 'C1-M1-C04'],
    },
    'Battery extrema keep numeric readings and paired device numbers',
  );
  assert.deepEqual(
    batteryExtremaTrend.series.find(series => series.field === 'minVoltage').values,
    [3.102, null, 3.108],
    'Battery extrema also accept online-compatible value objects',
  );
  assert.equal(
    batteryExtremaTrend.series.some(series => /DeviceNo$/.test(series.field)),
    false,
    'device-number metadata never appears as an independent chart series',
  );
  const tags = mapTrendTags([{
    tagId: 'tag-1',
    tagName: 'Daily',
    type: 3,
    legendVoList: [{
      legendId: 'legend-1',
      serverPropertyName: 'pvTotalPower',
      legendName: 'Solar power',
      legendUnit: 'kW',
    }],
  }]);
  assert.deepEqual(tags[0].legendIds, ['legend-1']);
  assert.equal(tags[0].legends[0].field, 'pvTotalPower');
  const faults = mapTrendFaults([{
    alarmName: 'Grid relay fault',
    code: '9121',
    realStartTime: 1000,
    realEndTime: null,
  }]);
  assert.equal(faults[0].startedAt, 1000);
  assert.equal(faults[0].endedAt, null);
  const replacements = mapDeviceReplacements([{
    effectiveTime: '2000',
    oldProductSn: 'old',
    newProductSn: 'new',
    operatorEmail: 'operator@example.com',
  }]);
  assert.equal(replacements[0].effectiveTime, 2000);
  assert.equal(replacements[0].newProductSn, 'new');

  if (!username || !password) {
    console.log('Energy trend API browser check skipped: test credentials are not configured.');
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
    const page = await browser.newPage({viewport: {width: 1440, height: 1000}});
    const apiRequests = [];
    const trendBodies = [];
    const cellBodies = [];
    const cellBalanceBodies = [];
    const tagWriteBodies = [];
    const downloadBodies = [];
    const mockTags = [];
    const errors = [];
    await page.route('**/seq/chart/config/tag**', async route => {
      const request = route.request();
      const url = new URL(request.url());
      const path = url.pathname.startsWith('/api/test/')
        ? url.pathname.slice('/api/test'.length)
        : url.pathname;
      const corsHeaders = {
        'Access-Control-Allow-Origin': request.headers().origin || '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': request.headers()['access-control-request-headers']
          || 'Accept, Accept-Language, Content-Type, Access-Token, Refresh-Token, Platform, Apps',
      };
      if (request.method() === 'OPTIONS') {
        await route.fulfill({status: 204, headers: corsHeaders, body: ''});
        return;
      }
      if (request.method() === 'GET' && path === '/seq/chart/config/tag/name/list') {
        await route.fulfill({
          status: 200,
          headers: corsHeaders,
          contentType: 'application/json',
          body: JSON.stringify({code: '0000', msg: '', data: mockTags}),
        });
        return;
      }
      const body = request.postDataJSON();
      tagWriteBodies.push({method: request.method(), path, body});
      if (request.method() === 'POST') {
        mockTags.push({
          tagId: 'mock-trend-tag',
          tagName: body.tagName,
          type: body.type,
          legendVoList: body.legendIdList.map(legendId => ({
            legendId,
            serverPropertyName: `mock-${legendId}`,
          })),
        });
      }
      await route.fulfill({
        status: 200,
        headers: corsHeaders,
        contentType: 'application/json',
        body: JSON.stringify({code: '0000', msg: '', data: null}),
      });
    });
    await page.route('**/tsd/download', async route => {
      const request = route.request();
      const corsHeaders = {
        'Access-Control-Allow-Origin': request.headers().origin || '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': request.headers()['access-control-request-headers']
          || 'Accept, Accept-Language, Content-Type, Access-Token, Refresh-Token, Platform, Apps',
        'Access-Control-Expose-Headers': 'Content-Disposition',
      };
      if (request.method() === 'OPTIONS') {
        await route.fulfill({status: 204, headers: corsHeaders, body: ''});
        return;
      }
      downloadBodies.push(route.request().postDataJSON());
      await route.fulfill({
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': 'attachment; filename="energy-trend.xlsx"',
        },
        body: 'mock-xlsx',
      });
    });
    await page.route('**/tsd/bat/cell/balance', async route => {
      const request = route.request();
      const body = request.postDataJSON();
      cellBalanceBodies.push(body);
      const bmuSn = body.bmuSns?.[0] || 'mock-battery';
      const data = {};
      for (let index = 1; index <= 24; index += 1) {
        const balanced = index % 4 === 0;
        data[`battery1_cell${index}`] = [
          [body.startTime, balanced ? 1 : 0, {
            cellNo:`Cell #${index}`,
            startTime:balanced ? body.startTime : null,
            endTime:balanced ? body.endTime : null,
          }],
          [body.endTime, 0, {
            cellNo:`Cell #${index}`,
            startTime:null,
            endTime:null,
          }],
        ];
      }
      await route.fulfill({
        status:200,
        contentType:'application/json',
        body:JSON.stringify({
          code:'0000',
          msg:'',
          data:[{chartsId:'battery1',chartsName:bmuSn,data}],
        }),
      });
    });
    page.on('request', request => {
      const url = new URL(request.url());
      const isProxy = url.pathname.startsWith('/api/test/');
      const isTestApi = url.origin === new URL(testApiBase).origin;
      if (!isProxy && !isTestApi) return;
      const apiPath = isProxy
        ? url.pathname.slice('/api/test'.length)
        : url.pathname;
      apiRequests.push(`${request.method()} ${apiPath}`);
      if (apiPath.endsWith('/plant/subSys/tsd/list')) {
        trendBodies.push(request.postDataJSON());
      }
      if (apiPath.endsWith('/tsd/bat/cell')) {
        cellBodies.push(request.postDataJSON());
      }
      if (apiPath.endsWith('/tsd/bat/cell/balance')) {
        cellBalanceBodies.push(request.postDataJSON());
      }
    });
    page.on('pageerror', error => errors.push(error.stack || error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });

    const baseURL = `http://127.0.0.1:${port}`;
    await page.goto(`${baseURL}/plants?dataSource=test`, {waitUntil: 'domcontentloaded'});
    await page.locator('.plants-row').first().waitFor({state: 'visible', timeout: 15_000});
    const row = page.locator('.plants-row').first();
    const plantId = await row.getAttribute('data-id');
    await row.click();
    await page.waitForURL(url => url.pathname === `/plants/${plantId}`);
    await page.waitForFunction(
      () => document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready',
      null,
      {timeout: 30_000},
    );

    assert.equal(await page.locator('.plant-overview-live-note').count(), 0);
    assert.ok(await page.locator('.plant-overview-chart-line.is-data').count() > 0);
    const liveLineColors = await page.locator('.plant-overview-chart-line.is-data').evaluateAll(lines =>
      lines.map(line => ({
        field:line.getAttribute('data-series'),
        color:getComputedStyle(line).getPropertyValue('--trend-series-color').trim(),
        opacity:Number.parseFloat(getComputedStyle(line).strokeOpacity),
      }))
    );
    assertTrendLineLayout(await readTrendLineLayout(page), 'Inverter', {minimumGroups:2});
    for (const line of liveLineColors) {
      const meta = trendFieldMeta(line.field);
      if (meta) {
        assert.equal(
          line.color.toLowerCase(),
          meta.color.toLowerCase(),
          `${line.field} keeps its online series color`,
        );
      }
    }
    assert.ok(
      liveLineColors.every(line => Math.abs(line.opacity - .82) < .001),
      'live dark-mode trend line colors keep the softened vivid opacity',
    );
    const livePointDensity = await page.locator(
      '.plant-overview-trend-plot'
    ).evaluate(plot => ({
      source:Number(plot.dataset.pointCount),
      rendered:Number(plot.dataset.renderedPointCount),
      sampling:plot.dataset.renderSampling,
      perLine:[...plot.querySelectorAll('.plant-overview-chart-line.is-data')]
        .map(line => ({
          source:Number(line.dataset.sourcePointCount),
          rendered:Number(line.dataset.renderedPointCount),
        })),
    }));
    assert.ok(livePointDensity.source > 0);
    assert.ok(livePointDensity.rendered > 0);
    assert.ok(['full', 'adaptive'].includes(livePointDensity.sampling));
    assert.ok(
      livePointDensity.rendered <= 1200,
      'live SVG path density is capped independently of raw API density',
    );
    assert.ok(
      livePointDensity.perLine.every(line =>
        line.source >= line.rendered && line.rendered <= 1200
      ),
      'every live trend path keeps a bounded render-point budget',
    );
    const livePlot = page.locator('.plant-overview-trend-plot');
    await livePlot.scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    await livePlot.focus();
    const liveReadout = page.locator('.plant-overview-trend-readout');
    await liveReadout.waitFor({state: 'visible'});
    const readoutRows = await liveReadout.locator('.plant-overview-trend-readout-row').evaluateAll(rows =>
      rows.map(row => ({
        field:row.dataset.field,
        label:row.querySelector('.plant-overview-trend-readout-label')?.textContent || '',
      }))
    );
    for (const row of readoutRows) {
      const meta = trendFieldMeta(row.field);
      if (meta) assert.equal(row.label, meta.name, `${row.field} uses the online frontend name`);
    }
    assert.equal(
      await liveReadout.evaluate(readout => ({
        glass:readout.classList.contains('wd-glass'),
        material:readout.querySelectorAll(':scope>.wd-glass-material').length,
      })).then(value => value.glass && value.material === 1),
      true,
      'live trend readout uses the shared Glass Surface',
    );
    await page.screenshot({path:'tests/output/energy-trend-readout-final.png'});
    await livePlot.blur();
    assert.equal(
      await page.locator('.plant-overview-trend-metrics-label').textContent(),
      'Metrics',
    );
    assert.equal(await page.locator('.plant-overview-trend-metrics-chevron').count(), 1);
    const liveAxisLabelCount = await page.locator(
      '.plant-overview-trend-axis-label'
    ).count();
    assert.ok(
      liveAxisLabelCount >= 2 && liveAxisLabelCount <= 6,
      'live time axis uses a bounded adaptive label density',
    );
    assert.equal(await page.locator('.plant-overview-trend-source').count(), 0);
    assert.equal(await page.locator('.plant-overview-trend-status').count(), 0);
    assert.equal(await page.locator('.plant-overview-trend-legend-item:visible').count(), 0);
    assert.equal(await page.locator('.plant-overview-trend-zoom-handle').count(), 2);

    for (const endpoint of [
      '/tsd/condition/list',
      '/seq/chart/config/legend/list',
      '/plant/subSys/tsd/list',
      '/seq/chart/config/tag/name/list',
      '/plant/log/alarm/list',
      '/plant/product/replacement/record/list/subSys',
    ]) {
      assert.ok(
        apiRequests.some(value => value.includes(` ${endpoint}`)),
        `missing trend API request: ${endpoint}`,
      );
    }
    assert.ok(trendBodies.length > 0);
    assert.ok(Array.isArray(trendBodies[0].fieldList));
    assert.ok(trendBodies[0].fieldList.length > 0);
    assert.equal(typeof trendBodies[0].startTime, 'number');
    assert.equal(typeof trendBodies[0].endTime, 'number');
    assert.equal(
      trendBodies.some(body => body.fieldList.includes('errorFault')),
      false,
      'the fault overlay must not be sent as a timeseries field',
    );

    const downloadPromise = page.waitForEvent('download');
    await page.locator('.plant-overview-trend-export').click();
    const download = await downloadPromise;
    assert.equal(download.suggestedFilename(), 'energy-trend.xlsx');
    assert.equal(downloadBodies[0].downloadType, 'INVERTER');
    assert.equal(downloadBodies[0].fieldList.includes('errorFault'), false);
    assert.equal(typeof downloadBodies[0].startTime, 'number');
    assert.equal(typeof downloadBodies[0].endTime, 'number');

    await page.locator('.plant-overview-period-button').click();
    const realtimePreset = page.locator('.wd-date-preset[data-preset="Realtime"]');
    await realtimePreset.waitFor({state: 'visible'});
    const realtimeRequestStart = trendBodies.length;
    await realtimePreset.click();
    await page.locator('.wd-date-picker').waitFor({state: 'hidden'});
    await page.waitForTimeout(4300);
    assert.ok(
      trendBodies.length > realtimeRequestStart,
      'Realtime must poll the timeseries endpoint every four seconds',
    );
    assert.equal(await page.locator('.plant-overview-trend-nav.is-next').isDisabled(), true);
    await page.locator('.plant-overview-period-button').click();
    await page.locator('.wd-date-preset[data-preset="Today"]').click();
    await page.locator('.wd-date-picker').waitFor({state: 'hidden'});

    await page.locator('.plant-overview-trend-metrics-button').click();
    let menu = page.getByRole('dialog', {name: 'Trend metrics'});
    await menu.waitFor({state: 'visible'});
    const liveMenuStructure = await menu.evaluate(menu => ({
      groups:[...menu.querySelectorAll('.plant-trend-group')].map(group => ({
        title:group.querySelector('.plant-trend-group-title')?.textContent || '',
        titleColor:getComputedStyle(group.querySelector('.plant-trend-group-title')).color,
        rows:group.querySelectorAll('.plant-trend-metric-row').length,
        icon:group.querySelector('.plant-trend-group-icon')?.style.getPropertyValue('--icon-mask') || '',
        iconBackground:getComputedStyle(group.querySelector('.plant-trend-group-icon')).backgroundColor,
        fields:[...group.querySelectorAll('.plant-trend-metric-row')].map(row => row.dataset.field),
        labels:[...group.querySelectorAll('.plant-trend-metric-label')].map(label => label.textContent),
      })),
      optionFit:[...menu.querySelectorAll('.plant-trend-metric-label')].map(label => ({
        text:label.textContent,
        overflow:label.scrollWidth-label.clientWidth,
      })),
      clusterTypography:[...menu.querySelectorAll('.plant-trend-metric-cluster')].map(cluster => {
        const clusterLabel=cluster.querySelector('.plant-trend-metric-cluster-label');
        const optionLabel=cluster.querySelector('.plant-trend-metric-label');
        return clusterLabel&&optionLabel ? {
          clusterSize:getComputedStyle(clusterLabel).fontSize,
          clusterWeight:getComputedStyle(clusterLabel).fontWeight,
          clusterColor:getComputedStyle(clusterLabel).color,
          clusterOverflow:clusterLabel.scrollWidth-clusterLabel.clientWidth,
          optionSize:getComputedStyle(optionLabel).fontSize,
          optionWeight:getComputedStyle(optionLabel).fontWeight,
          titleColor:getComputedStyle(cluster.closest('.plant-trend-group').querySelector('.plant-trend-group-title')).color,
          iconColor:getComputedStyle(cluster.closest('.plant-trend-group').querySelector('.plant-trend-group-icon')).backgroundColor,
        } : null;
      }).filter(Boolean),
      swatches:menu.querySelectorAll('.plant-trend-swatch').length,
      nativeScrollbar:getComputedStyle(menu.querySelector('.plant-trend-menu-viewport')).scrollbarWidth,
      rails:menu.querySelectorAll('.wd-scroll-feedback').length,
      actions:[...menu.querySelectorAll('.plant-trend-menu-action')].map(button => ({
        glass:button.classList.contains('wd-glass'),
        height:button.offsetHeight,
      })),
    }));
    assert.ok(liveMenuStructure.groups.length > 0);
    assert.ok(
      liveMenuStructure.groups.every(group => group.rows > 0 && /plants\/trend\/[^/]+\.svg/.test(group.icon)),
      'every visible live metric group has rows and the exact online semantic icon',
    );
    assert.ok(
      liveMenuStructure.groups.every(group => group.iconBackground !== 'rgba(0, 0, 0, 0)'),
      'metric group icons inherit a visible neutral paint token outside the page scope',
    );
    assert.ok(!liveMenuStructure.groups.some(group => group.title === 'Genset'));
    const batteryGroup = liveMenuStructure.groups.find(group => group.title === 'Battery');
    assert.equal(batteryGroup.fields[0], 'bat2PowerTotal');
    assert.equal(batteryGroup.labels[0], 'Battery Total Power');
    const inverterGroup = liveMenuStructure.groups.find(group => group.title === 'Inverter AC');
    assert.equal(inverterGroup.labels[2], 'Grid Frequency');
    const backupGroup = liveMenuStructure.groups.find(group => group.title === 'Backup Load');
    assert.equal(backupGroup.labels[1], 'Inverter Frequency');
    assert.ok(liveMenuStructure.clusterTypography.length > 0);
    assert.ok(liveMenuStructure.clusterTypography.every(item =>
      item.clusterSize === '11px' &&
      item.clusterWeight === '590' &&
      item.clusterOverflow <= 1 &&
      item.optionSize === '13px' &&
      item.optionWeight === '510' &&
      item.clusterColor === item.titleColor &&
      item.titleColor === item.iconColor
    ));
    assert.ok(
      liveMenuStructure.optionFit.every(item => item.overflow <= 1),
      `metric option labels must remain fully visible: ${JSON.stringify(liveMenuStructure.optionFit.filter(item => item.overflow > 1))}`,
    );
    assert.equal(liveMenuStructure.swatches, 0, 'live metric rows do not repeat line colors');
    assert.equal(liveMenuStructure.nativeScrollbar, 'none');
    assert.equal(liveMenuStructure.rails, 1);
    assert.deepEqual(liveMenuStructure.actions, [{glass:true,height:36},{glass:true,height:36}]);
    await page.screenshot({path:'tests/output/energy-trend-metrics-final.png'});
    const trendRequestsBeforeMenuClose = trendBodies.length;
    await page.keyboard.press('Escape');
    await menu.waitFor({state:'hidden'});
    await page.waitForTimeout(320);
    assert.equal(
      trendBodies.length,
      trendRequestsBeforeMenuClose,
      'opening and closing Metrics without changing a row does not issue a redundant trend request',
    );
    await page.locator('.plant-overview-trend-metrics-button').click();
    menu = page.getByRole('dialog', {name: 'Trend metrics'});
    await menu.waitFor({state: 'visible'});
    await menu.getByRole('button', {name:'Select all', exact:true}).click();
    await page.waitForTimeout(900);
    assert.ok(
      trendBodies.at(-1).fieldList.length > 10,
      'Select all requests the complete applicable metric set',
    );
    const denseLineCount = await page.locator(
      '.plant-overview-chart-line.is-data'
    ).count();
    assert.equal(
      await page.locator('.plant-overview-trend-plot').getAttribute(
        'data-line-animation-mode'
      ),
      denseLineCount > 24 ? 'group' : 'staggered',
      'dense charts replace dozens of per-line animations with one grouped reveal',
    );
    await page.keyboard.press('Escape');
    await menu.waitFor({state:'hidden'});
    await livePlot.focus();
    await liveReadout.waitFor({state:'visible'});
    const multiReadoutLayout = await liveReadout.evaluate(readout => {
      const rect=readout.getBoundingClientRect();
      const plot=document.querySelector('.plant-overview-trend-plot').getBoundingClientRect();
      const labels=[...readout.querySelectorAll('.plant-overview-trend-readout-label')];
      const groups=[...readout.querySelectorAll('.plant-overview-trend-readout-group')];
      const groupIds=[...new Set(groups.map(group => group.dataset.group))];
      return {
        rows:readout.querySelectorAll('.plant-overview-trend-readout-row').length,
        columns:readout.querySelectorAll('.plant-overview-trend-readout-column').length,
        groupIds,
        groupSegmentCount:groups.length,
        firstGroupFields:groups
          .filter(group => group.dataset.group === 'pv')
          .flatMap(group => [...group.querySelectorAll('.plant-overview-trend-readout-row')])
          .map(row => row.dataset.field),
        hiddenRowsNotice:readout.querySelectorAll('.plant-overview-trend-readout-more').length,
        labelsNotTruncated:labels.every(label =>
          getComputedStyle(label).textOverflow === 'clip' &&
          getComputedStyle(label).whiteSpace === 'nowrap' &&
          label.scrollWidth <= label.clientWidth + 1
        ),
        allRowsFit:readout.scrollHeight <= readout.clientHeight + 1,
        insideViewport:rect.left>=11 && rect.right<=innerWidth-11 && rect.bottom<=innerHeight-11,
        insidePlotWidth:rect.left>=plot.left-1 && rect.right<=plot.right+1,
        clearsCrosshair:rect.bottom<=plot.top-1,
        geometry:{
          left:rect.left,
          right:rect.right,
          top:rect.top,
          bottom:rect.bottom,
          width:rect.width,
          height:rect.height,
          scrollHeight:readout.scrollHeight,
          clientHeight:readout.clientHeight,
          viewportWidth:innerWidth,
          viewportHeight:innerHeight,
          plotLeft:plot.left,
          plotRight:plot.right,
          plotTop:plot.top,
        },
      };
    });
    assert.ok(multiReadoutLayout.rows > 10);
    assert.equal(multiReadoutLayout.columns, 4, 'dense Select-all readouts use four columns to stay inside the viewport');
    const groupOrder = ['pv','genset','gridMeter','backup','status','battery1','battery2','inverter','gridLoad','gridTied'];
    assert.deepEqual(
      multiReadoutLayout.groupIds,
      [...multiReadoutLayout.groupIds].sort((left, right) => groupOrder.indexOf(left) - groupOrder.indexOf(right)),
      'readout groups follow the Metrics card order',
    );
    assert.ok(
      multiReadoutLayout.groupSegmentCount > multiReadoutLayout.groupIds.length,
      'dense groups may continue into another column instead of reserving a blank card footer',
    );
    const pvOrder = ['pvTotalPower','pv1Power','pv1Voltage','pv1Current','pv2Power','pv2Voltage','pv2Current','pv3Power','pv3Voltage','pv3Current','pv4Power','pv4Voltage','pv4Current'];
    assert.deepEqual(
      multiReadoutLayout.firstGroupFields,
      pvOrder.filter(field => multiReadoutLayout.firstGroupFields.includes(field)),
      'PV readings keep the same attractive sub-order as the Metrics card',
    );
    assert.equal(multiReadoutLayout.hiddenRowsNotice, 0, 'dense readouts render every selected value');
    assert.equal(multiReadoutLayout.labelsNotTruncated, true, 'readout labels stay on one line without ellipsis');
    assert.equal(
      multiReadoutLayout.allRowsFit,
      true,
      `the taller readout shows all selected values without clipping: ${JSON.stringify(multiReadoutLayout)}`,
    );
    assert.equal(multiReadoutLayout.insideViewport, true, 'the taller readout stays inside the viewport');
    assert.equal(multiReadoutLayout.insidePlotWidth, true, 'the readout is not clipped by the left content edge');
    assert.equal(multiReadoutLayout.clearsCrosshair, true, 'the readout stays above the chart and leaves the crosshair visible');
    await page.screenshot({path:'tests/output/energy-trend-readout-final.png'});
    await livePlot.blur();
    await page.locator('.plant-overview-trend-metrics-button').click();
    menu = page.getByRole('dialog', {name: 'Trend metrics'});
    await menu.waitFor({state: 'visible'});
    const checked = menu.locator('.plant-trend-metric-row[aria-checked="true"]');
    assert.ok(await checked.count() > 0, 'the API defaults must select at least one metric');
    const firstCheckedField = await checked.first().getAttribute('data-field');
    const requestsBeforeToggle = trendBodies.length;
    await checked.first().click();
    await page.waitForTimeout(800);
    assert.ok(trendBodies.length > requestsBeforeToggle, 'metric changes request a new series list');
    const latestFields = trendBodies.at(-1).fieldList;
    assert.equal(latestFields.includes(firstCheckedField), false);

    await page.keyboard.press('Escape');
    await page.locator('.plant-overview-trend-tag-add').click();
    const tagDialog = page.getByRole('dialog', {name: 'Add tag'});
    await tagDialog.waitFor({state: 'visible'});
    await tagDialog.locator('.plant-trend-tag-choices-host').hover();
    await page.waitForTimeout(120);
    const tagScrollGutter = await tagDialog.evaluate(dialog => {
      const viewport=dialog.querySelector('.plant-trend-tag-choices');
      const rail=dialog.querySelector('.plant-trend-tag-choices-host > .wd-scroll-feedback');
      return {
        viewportRight:viewport.getBoundingClientRect().right,
        railLeft:rail.getBoundingClientRect().left,
      };
    });
    assert.ok(
      tagScrollGutter.railLeft-tagScrollGutter.viewportRight >= 4,
      'the tag chooser scroll rail sits in a separate right gutter',
    );
    await page.waitForTimeout(650);
    const tagChooserRows = await tagDialog.evaluate(dialog => {
      const viewport=dialog.querySelector('.plant-trend-tag-choices');
      const viewportRect=viewport.getBoundingClientRect();
      const actionsRect=dialog.querySelector('.plant-trend-tag-actions').getBoundingClientRect();
      const cardRects=[...dialog.querySelectorAll('.plant-trend-tag-group')]
        .map(card=>card.getBoundingClientRect())
        .filter(rect=>rect.bottom<=viewportRect.bottom+1);
      return {
        scrollable:viewport.scrollHeight>viewport.clientHeight+1,
        lastCardBottomGap:actionsRect.top-Math.max(...cardRects.map(rect=>rect.bottom)),
        partialCards:[...dialog.querySelectorAll('.plant-trend-tag-group')]
          .filter(card => {
            const rect=card.getBoundingClientRect();
            return rect.top<viewportRect.bottom-1 && rect.bottom>viewportRect.bottom+1;
          })
          .map(card=>card.querySelector('.plant-trend-group-title')?.textContent || ''),
      };
    });
    assert.equal(tagChooserRows.scrollable, true);
    assert.ok(tagChooserRows.lastCardBottomGap <= 1, 'the final card row sits directly above the action divider');
    assert.deepEqual(tagChooserRows.partialCards, [], 'the tag chooser viewport ends on a complete card row');
    await page.screenshot({path:'tests/output/energy-trend-tag-dialog-final.png'});
    await tagDialog.locator('.plant-trend-tag-name').fill('Mocked API tag');
    await tagDialog.getByRole('button', {name: 'Add', exact: true}).click();
    await tagDialog.waitFor({state: 'hidden'});
    assert.equal(tagWriteBodies.length, 1);
    assert.equal(tagWriteBodies[0].method, 'POST');
    assert.equal(tagWriteBodies[0].path, '/seq/chart/config/tag');
    assert.equal(tagWriteBodies[0].body.tagName, 'Mocked API tag');
    assert.equal(tagWriteBodies[0].body.type, 3);
    assert.ok(tagWriteBodies[0].body.legendIdList.length > 0);
    assert.equal(
      await page.locator('.plant-overview-trend-tag-select').textContent(),
      'Mocked API tag',
    );
    const batteryProducts = page.locator(
      '.plant-overview-device[data-device="bms"]',
    );
    assert.ok(
      await batteryProducts.count() >= 2,
      'each physical Battery is an independent Overview device',
    );
    assert.equal(
      await page.locator('.plant-overview-device-rail').evaluate(rail =>
        new Set([...rail.querySelectorAll('.plant-overview-device')]
          .map(button => button.dataset.subsystem)).size
      ),
      await page.locator('.plant-overview-device-rail .plant-overview-device').count(),
      'Overview device rail uses unique subsystem identities',
    );
    await batteryProducts.nth(1).click();
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-device[data-device="bms"][aria-pressed="true"]')
        ?.dataset.subsystem &&
      document.querySelector('.plant-overview-trend-system-switch')
    , null, {timeout: 30_000});
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState !== 'loading'
    , null, {timeout: 30_000});
    const secondBatteryLayout = await readTrendLineLayout(page);
    if (secondBatteryLayout.length) {
      assertTrendLineLayout(secondBatteryLayout, 'Battery product', {minimumGroups:2});
    }
    assert.equal(
      await page.locator('.plant-overview-trend-system-switch').count(),
      1,
      'one physical Battery exposes only its System / Cell switch',
    );
    assert.equal(
      await page.locator('.plant-overview-trend-system').count(),
      0,
      'the product-scoped view does not mix other batteries into a dropdown',
    );
    assert.deepEqual(
      await page.locator('.plant-overview-trend-system-switch .wd-control-label')
        .allTextContents(),
      ['System', 'Cell'],
    );
    const selectedProduct = await page.evaluate(() => ({
      type:document.querySelector('.plant-overview')?.dataset.activeDevice,
      subsystem:document.querySelector('.plant-overview')?.dataset.activeSubsystem,
      url:location.href,
      name:document.querySelector(
        '.plant-overview-device[data-device="bms"][aria-pressed="true"] .plant-overview-device-name',
      )?.textContent || '',
    }));
    assert.equal(selectedProduct.type, 'bms');
    assert.ok(selectedProduct.subsystem);
    assert.match(selectedProduct.url, new RegExp(`subsystem=${selectedProduct.subsystem}`));
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForFunction(() =>
      document.documentElement.dataset.ready === 'true' &&
      document.querySelector('.plant-overview-device[data-device="bms"][aria-pressed="true"]')
    , null, {timeout: 30_000});
    assert.deepEqual(
      await page.evaluate(() => ({
        subsystem:document.querySelector('.plant-overview')?.dataset.activeSubsystem,
        name:document.querySelector(
          '.plant-overview-device[data-device="bms"][aria-pressed="true"] .plant-overview-device-name',
        )?.textContent || '',
      })),
      {subsystem:selectedProduct.subsystem, name:selectedProduct.name},
      'refreshing the deep link restores the same physical Battery product',
    );
    const firstBatteryId=await batteryProducts.first().getAttribute('data-subsystem');
    await batteryProducts.first().click();
    await page.waitForFunction(expectedId =>
      document.querySelector('.plant-overview-trend-system-switch') &&
      document.querySelector('.plant-overview')?.dataset.activeSubsystem === expectedId &&
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready'
    , firstBatteryId, {timeout: 30_000});
    assertTrendLineLayout(await readTrendLineLayout(page), 'Battery', {minimumGroups:2});
    const liveBatteryColors = await page.locator(
      '.plant-overview-chart-line.is-data'
    ).evaluateAll(lines => lines.map(line => ({
      field:line.getAttribute('data-series'),
      color:getComputedStyle(line).getPropertyValue('--trend-series-color').trim(),
    })));
    assert.ok(
      liveBatteryColors.every(line =>
        line.color.toLowerCase() === trendFieldMeta(line.field)?.color?.toLowerCase()
      ),
      'Battery trend lines keep their exact online semantic colors',
    );
    const batteryPlotForExtrema = page.locator('.plant-overview-trend-plot');
    await batteryPlotForExtrema.evaluate(plot => {
      plot.dispatchEvent(new KeyboardEvent('keydown', {
        key:'ArrowRight',
        bubbles:true,
        cancelable:true,
      }));
    });
    const batteryExtremaReadout = page.locator('.plant-overview-trend-readout');
    await batteryExtremaReadout.waitFor({state:'visible'});
    const batteryExtremaRows = await batteryExtremaReadout.locator(
      '.plant-overview-trend-readout-row'
    ).evaluateAll(rows => rows
      .filter(row => ['maxVoltage', 'minVoltage'].includes(row.dataset.field))
      .map(row => ({
        field:row.dataset.field,
        label:row.querySelector('.plant-overview-trend-readout-label')?.textContent || '',
        value:row.querySelector('.plant-overview-trend-readout-value')?.textContent || '',
      }))
    );
    assert.deepEqual(
      batteryExtremaRows.map(row => row.field),
      ['maxVoltage', 'minVoltage'],
      'Battery default metrics include both Cell extrema',
    );
    assert.ok(
      batteryExtremaRows.every(row => /\(C\d+-M\d+-C\d+\)$/.test(row.value)),
      'Battery Cell extrema append their paired device numbers in the live readout',
    );
    assert.deepEqual(
      batteryExtremaRows.map(row => row.label),
      ['Max. Cell(V)(ID)', 'Min. Cell(V)(ID)'],
      'Battery readout uses the exact online hard-coded legend names',
    );
    await page.mouse.move(5, 5);
    await page.getByRole('tab', {name:'Cell'}).click();
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendMode === 'cells' &&
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready'
    , null, {timeout: 30_000});
    assert.match(
      await page.locator('.plant-overview-trend-system-switch').innerText(),
      /System\s+Cell/,
    );
    assert.ok(cellBodies.length > 0, 'Cell chart requests the dedicated cell endpoint');
    assert.ok(Array.isArray(cellBodies.at(-1).bmuSns));
    assert.ok(cellBodies.at(-1).bmuSns.length >= 1);
    assert.equal(typeof cellBodies.at(-1).startTime, 'number');
    assert.equal(typeof cellBodies.at(-1).endTime, 'number');
    assert.equal(
      await page.locator('.plant-overview-trend-metrics-label').textContent(),
      'Cells',
    );
    assert.ok(
      await page.locator('.plant-overview-chart-line.is-data').count() >= 24,
      'the live Cell chart renders per-cell voltage series',
    );
    const liveCellLayout = await readTrendLineLayout(page);
    assertTrendLineLayout(liveCellLayout, 'Cell', {minimumGroups:2});
    const liveCellVoltages = liveCellLayout.filter(item => item.group === 'cell-voltage');
    assert.equal(liveCellVoltages.length, 24, 'the live Cell chart renders all 24 voltage lanes');
    assert.equal(
      new Set(liveCellVoltages.map(item => item.center)).size,
      24,
      'real per-cell voltage series use distinct vertical centers',
    );
    assert.ok(
      liveCellVoltages.every(item => item.layered && item.amplitude < .03),
      'real per-cell voltage lanes keep restrained amplitude',
    );
    assert.equal(
      await page.locator('.plant-overview-trend-tags').evaluate(tags => tags.hidden),
      true,
      'Cell chart mode suppresses Battery metric tags',
    );
    await page.locator('.plant-overview-trend-metrics-button').click();
    const balanceMenu = page.getByRole('dialog', {name:'Cell chart data'});
    await balanceMenu.waitFor({state:'visible'});
    await balanceMenu.locator('[data-category="balance-status"]').click();
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready' &&
      !document.querySelector('.plant-overview-cell-balance')?.hidden
    , null, {timeout:30_000});
    assert.ok(cellBalanceBodies.length > 0, 'Cell balance requests the dedicated endpoint');
    assert.deepEqual(
      cellBalanceBodies.at(-1).bmuSns,
      cellBodies.at(-1).bmuSns,
      'Cell balance uses the same selected modules as the cell chart',
    );
    await page.keyboard.press('Escape');
    await balanceMenu.waitFor({state:'hidden'});
    const cellExportPromise = page.waitForEvent('download');
    await page.locator('.plant-overview-trend-export').click();
    await cellExportPromise;
    assert.equal(
      downloadBodies.at(-1).downloadType,
      'BATTERY_MODULE',
      'Cell chart exports the selected battery modules',
    );
    assert.deepEqual(downloadBodies.at(-1).bmuSns, cellBodies.at(-1).bmuSns);
    assert.deepEqual(errors, []);
    console.log(`Energy trend API browser check passed for plant ${plantId}.`);
  } finally {
    await browser?.close();
    preview.kill();
  }
}

main().catch(error => {
  console.error(error?.stack || error);
  process.exitCode = 1;
});
