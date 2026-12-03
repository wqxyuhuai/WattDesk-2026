const assert = require('node:assert/strict');
const { chromium, launchOptions, previewURL } = require('./runtime.cjs');

const origin = new URL(previewURL).origin;
const wait = page => page.waitForTimeout(40);

(async () => {
  const browser = await chromium.launch({ ...launchOptions, headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });

  try {
    await page.goto(`${origin}/templates/page.html`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(async () => {
      const { createEnergyTrend } = await import('/src/pages/plants/energy-trend.js');
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/src/pages/plants/detail.css';
      document.head.append(link);
      await new Promise(resolve => { link.onload = resolve; });

      const host = document.querySelector('#page');
      host.style.cssText = 'display:grid;width:1200px;height:620px;padding:20px;grid-template-rows:minmax(0,1fr)';
      document.documentElement.dataset.theme = 'light';

      const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
      const start = Date.UTC(2026, 10, 30, 0, 0, 0);
      const end = start + 4 * 60 * 60 * 1000;
      const times = Array.from({ length: 120 }, (_, index) =>
        Math.round(start + (end - start) * index / 119)
      );
      const values = times.map((_, index) => Math.max(0, Math.sin(index / 10) * 20 + 30));
      const fixture = {
        conditions: [{ subSysId: 'system', name: 'iHybrid', deviceType: 3 }],
        activeSubSysId: 'system',
        legendOptions: [
          { field: 'solar', legendId: 'solar', defaultShow: true },
          { field: 'grid', legendId: 'grid', defaultShow: true },
          { field: 'errorFault', legendId: 'errorFault', defaultShow: true },
        ],
        defaultFieldIds: ['solar', 'grid', 'errorFault'],
        times,
        series: [
          { field: 'solar', label: 'Solar power', unit: 'kW', group: 'pv', values },
          { field: 'grid', label: 'Grid power', unit: 'kW', group: 'gridMeter', values: values.map(value => 40 - value) },
        ],
        timezone: 'UTC',
      };
      window.__trendLoadingFixture = createEnergyTrend({
        deviceType: 'inverter',
        live: true,
        loadLive: async () => {
          await wait(650);
          return fixture;
        },
        gateway: {
          listTags: async () => {
            await wait(800);
            return [{ tagId: 'tag-1', tagName: '222', type: 3, legendIdList: ['solar', 'grid', 'errorFault'] }];
          },
          listFaults: async () => {
            await wait(900);
            return [{
              id: 'fault-1',
              name: 'Grid relay fault',
              code: '9121',
              type: 3,
              startedAt: start + 60 * 60 * 1000,
              endedAt: null,
              deviceName: 'iHybrid',
              serialNumber: 'SN-1',
            }];
          },
          listReplacements: async () => {
            await wait(900);
            return [];
          },
        },
        now: new Date('2026-11-30T08:00:00Z'),
        timezone: 'UTC',
        registerPanel() {},
        close() {},
        toggle() {},
        toast() {},
      });
      host.append(window.__trendLoadingFixture.element);
    });

    const geometry = () => page.evaluate(() => {
      const trend = document.querySelector('.plant-overview-trend');
      const read = selector => {
        const element = document.querySelector(selector);
        const rect = element.getBoundingClientRect();
        return {
          top: rect.top,
          bottom: rect.bottom,
          height: Math.round(rect.height),
          visibility: getComputedStyle(element).visibility,
          hidden: element.hidden,
        };
      };
      const trendRect = read('.plant-overview-trend');
      const chart = read('.plant-overview-chart');
      const plot = read('.plant-overview-trend-plot');
      const zoom = read('.plant-overview-trend-zoom');
      const tags = read('.plant-overview-trend-tags');
      const fault = read('.plant-overview-trend-faults');
      return {
        state: trend.dataset.trendState,
        trendHeight: trendRect.height,
        chartOffset: Math.round(chart.top - trendRect.top),
        chartHeight: chart.height,
        plotOffset: Math.round(plot.top - trendRect.top),
        plotHeight: plot.height,
        zoomOffset: Math.round(zoom.top - trendRect.top),
        zoomHeight: zoom.height,
        tagsOffset: Math.round(tags.top - trendRect.top),
        tagsHeight: tags.height,
        zoomVisibility: zoom.visibility,
        faultHidden: fault.hidden,
        lines: document.querySelectorAll('.plant-overview-chart-line.is-data').length,
      };
    });

    await wait(page);
    const loading = await geometry();
    assert.equal(loading.state, 'loading');
    assert.equal(loading.tagsHeight, 30, 'the tag row reserves its layout before data arrives');
    assert.equal(loading.zoomVisibility, 'hidden', 'the loading skeleton does not expose a premature timeline');
    assert.equal(loading.faultHidden, true);
    assert.equal(loading.lines, 0);
    assert.equal(await page.locator('.wd-skeleton-layer').count(), 1, 'the chart keeps one shared loading skeleton');

    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready'
    );
    await page.waitForFunction(() =>
      !document.querySelector('.plant-overview-trend-faults')?.hidden
    );
    const ready = await geometry();
    assert.equal(ready.zoomVisibility, 'visible');
    assert.equal(ready.faultHidden, false);
    assert.equal(ready.lines, 2);
    assert.deepEqual(
      {
        trendHeight: ready.trendHeight,
        chartOffset: ready.chartOffset,
        chartHeight: ready.chartHeight,
        plotOffset: ready.plotOffset,
        plotHeight: ready.plotHeight,
        zoomOffset: ready.zoomOffset,
        zoomHeight: ready.zoomHeight,
        tagsOffset: ready.tagsOffset,
        tagsHeight: ready.tagsHeight,
      },
      {
        trendHeight: loading.trendHeight,
        chartOffset: loading.chartOffset,
        chartHeight: loading.chartHeight,
        plotOffset: loading.plotOffset,
        plotHeight: loading.plotHeight,
        zoomOffset: loading.zoomOffset,
        zoomHeight: loading.zoomHeight,
        tagsOffset: loading.tagsOffset,
        tagsHeight: loading.tagsHeight,
      },
      'timeseries, Fault and replacement data settle without a second layout pass',
    );

    await page.waitForTimeout(300);
    assert.deepEqual(await geometry(), ready, 'the loaded Energy trend remains stationary after render');

    await page.evaluate(async () => {
      window.__trendLoadingFixture?.destroy?.();
      const host = document.querySelector('#page');
      host.replaceChildren();
      const { createEnergyTrend } = await import('/src/pages/plants/energy-trend.js');
      const times = [1000, 2000, 3000];
      window.__trendSlowAuxFixture = createEnergyTrend({
        deviceType: 'inverter',
        live: true,
        loadLive: async () => ({
          conditions: [{ subSysId: 'system', name: 'iHybrid', deviceType: 3, tsdType: 5 }],
          activeSubSysId: 'system',
          legendOptions: [{ field: 'pvTotalPower', legendId: 'pvTotalPower', defaultShow: true }],
          defaultFieldIds: ['pvTotalPower'],
          times,
          series: [{ field: 'pvTotalPower', values: [1, 2, 3] }],
          timezone: 'UTC',
        }),
        gateway: {
          listTags: async () => [],
          listFaults: async () => new Promise(() => {}),
          listReplacements: async () => [],
        },
        now: new Date('2026-11-30T08:00:00Z'),
        timezone: 'UTC',
        registerPanel() {},
        close() {},
        toggle() {},
        toast() {},
      });
      host.append(window.__trendSlowAuxFixture.element);
    });
    const slowAuxiliaryStartedAt = Date.now();
    await page.waitForTimeout(850);
    assert.equal(
      await page.locator('.plant-overview-trend-state-title').textContent(),
      'Loading Energy trend',
      'a slow request replaces the quiet skeleton with a readable loading message',
    );
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready'
    , { timeout: 5000 });
    assert.ok(
      Date.now() - slowAuxiliaryStartedAt < 4500,
      'a stalled Fault request cannot hold the main chart behind the loading skeleton',
    );
    assert.equal(
      await page.locator('.plant-overview-chart-line.is-data').count(),
      1,
      'the main chart commits after the bounded auxiliary wait',
    );

    await page.evaluate(async () => {
      window.__trendSlowAuxFixture?.destroy?.();
      const host = document.querySelector('#page');
      host.replaceChildren();
      const { createEnergyTrend } = await import('/src/pages/plants/energy-trend.js');
      window.__trendErrorFixture = createEnergyTrend({
        deviceType: 'inverter',
        live: true,
        loadLive: async () => {
          await new Promise(resolve => setTimeout(resolve, 80));
          throw new Error('Fixture trend failure');
        },
        gateway: {
          listTags: async () => [],
          listFaults: async () => [],
          listReplacements: async () => [],
        },
        now: new Date('2026-11-30T08:00:00Z'),
        timezone: 'UTC',
        registerPanel() {},
        close() {},
        toggle() {},
        toast() {},
      });
      host.append(window.__trendErrorFixture.element);
    });
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'error'
    );
    const errorState = await page.evaluate(() => {
      const panel = document.querySelector('.plant-overview-trend-state');
      const retry = panel?.querySelector('.plant-overview-trend-retry');
      return {
        connected:Boolean(panel?.isConnected),
        hidden:panel?.hidden ?? null,
        title:panel?.querySelector('.plant-overview-trend-state-title')?.textContent || '',
        copy:panel?.querySelector('.plant-overview-trend-state-copy')?.textContent || '',
        retryVisible:Boolean(retry && !retry.hidden),
      };
    });
    assert.deepEqual(
      errorState,
      {
        connected:true,
        hidden:false,
        title:'Trend data unavailable',
        copy:'Fixture trend failure',
        retryVisible:true,
      },
      'a failed trend request must show its connected error panel and Retry action',
    );

    await page.evaluate(async () => {
      window.__trendErrorFixture?.destroy?.();
      const host = document.querySelector('#page');
      host.replaceChildren();
      const { createEnergyTrend } = await import('/src/pages/plants/energy-trend.js');
      const start = Date.UTC(2026, 10, 30, 0, 0, 0);
      const times = [start, start + 60_000, start + 120_000];
      const fixture = {
        conditions: [{ subSysId: 'system', name: 'iHybrid', deviceType: 3, tsdType: 5 }],
        activeSubSysId: 'system',
        legendOptions: [
          { field: 'solar', legendId: 'solar', defaultShow: true },
          { field: 'errorFault', legendId: 'errorFault', defaultShow: true },
        ],
        defaultFieldIds: ['solar', 'errorFault'],
        times,
        series: [{ field: 'solar', values: [1, 2, 3] }],
        timezone: 'UTC',
      };
      window.__trendRefreshFails = false;
      window.__trendRefreshErrorFixture = createEnergyTrend({
        deviceType: 'inverter',
        live: true,
        loadLive: async () => {
          if (window.__trendRefreshFails) throw new Error('Refresh failed');
          return fixture;
        },
        gateway: {
          listTags: async () => [],
          listFaults: async () => [{
            id: 'fault-before-refresh',
            name: 'Persisted fault',
            code: '9121',
            type: 3,
            startedAt: times[1],
            endedAt: null,
          }],
          listReplacements: async () => [],
        },
        now: new Date('2026-11-30T08:00:00Z'),
        timezone: 'UTC',
        registerPanel() {},
        close() {},
        toggle() {},
        toast() {},
      });
      host.append(window.__trendRefreshErrorFixture.element);
    });
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready' &&
      !document.querySelector('.plant-overview-trend-faults')?.hidden
    );
    await page.evaluate(async () => {
      window.__trendRefreshFails = true;
      await window.__trendRefreshErrorFixture.refresh();
    });
    assert.deepEqual(
      await page.evaluate(() => ({
        state:document.querySelector('.plant-overview-trend')?.dataset.trendState,
        faultsHidden:document.querySelector('.plant-overview-trend-faults')?.hidden,
        lines:document.querySelectorAll('.plant-overview-chart-line.is-data').length,
        exportDisabled:document.querySelector('.plant-overview-trend-export')?.disabled,
      })),
      {
        state:'error',
        faultsHidden:true,
        lines:0,
        exportDisabled:true,
      },
      'a failed refresh clears stale chart overlays and disables export',
    );
    await page.evaluate(() => window.__trendRefreshErrorFixture?.destroy?.());

    await page.evaluate(async () => {
      const host = document.querySelector('#page');
      host.replaceChildren();
      const { createEnergyTrend } = await import('/src/pages/plants/energy-trend.js');
      const start = Date.UTC(2026, 10, 30, 0, 0, 0);
      const end = start + 24 * 60 * 60 * 1000 - 1000;
      const faultTime = start + 12 * 60 * 60 * 1000;
      window.__trendFaultLaneFixture = createEnergyTrend({
        deviceType: 'inverter',
        live: true,
        loadLive: async () => ({
          conditions: [{ subSysId: 'system', name: 'iHybrid', deviceType: 3, tsdType: 5 }],
          activeSubSysId: 'system',
          legendOptions: [
            { field: 'solar', legendId: 'solar', defaultShow: true },
            { field: 'errorFault', legendId: 'errorFault', defaultShow: true },
          ],
          defaultFieldIds: ['solar', 'errorFault'],
          times: [start, faultTime, end],
          series: [{ field: 'solar', label: 'Solar power', unit: 'kW', values: [0, 2, 1] }],
          timezone: 'UTC',
        }),
        gateway: {
          listTags: async () => [],
          listFaults: async () => Array.from({length:12}, (_, index) => ({
            id: `fault-instant-${index}`,
            name: `Instant event ${index + 1}`,
            code: String(1000 + index),
            type: index % 3 === 0 ? 3 : 2,
            startedAt: faultTime,
            endedAt: faultTime,
          })),
          listReplacements: async () => [],
        },
        now: new Date('2026-11-30T08:00:00Z'),
        timezone: 'UTC',
        registerPanel() {},
        close() {},
        toggle() {},
        toast() {},
      });
      host.append(window.__trendFaultLaneFixture.element);
    });
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready' &&
      !document.querySelector('.plant-overview-trend-faults')?.hidden
    );
    const instantFaultLayout = await page
      .locator('.plant-overview-trend-fault-track')
      .evaluate(track => ({
        height:track.getBoundingClientRect().height,
        lanes:[...track.querySelectorAll('.plant-overview-trend-fault-event')]
          .map(event => Number(event.dataset.lane)),
        barHeights:[...track.querySelectorAll('.plant-overview-trend-fault-event')]
          .map(event => event.getBoundingClientRect().height),
      }));
    assert.equal(instantFaultLayout.lanes.length, 12);
    assert.equal(
      new Set(instantFaultLayout.lanes).size,
      12,
      'zero-duration faults at the same instant use separate visible lanes',
    );
    assert.equal(instantFaultLayout.height, 28, 'many fault lanes keep the original track height');
    assert.ok(
      instantFaultLayout.barHeights.every(height => height < 2.5),
      'many fault lanes become thinner instead of growing the chart area',
    );

    await page.evaluate(async () => {
      window.__trendFaultLaneFixture?.destroy?.();
      const host = document.querySelector('#page');
      host.replaceChildren();
      const { createEnergyTrend } = await import('/src/pages/plants/energy-trend.js');
      const start = Date.UTC(2026, 10, 30, 0, 0, 0);
      const end = start + 24 * 60 * 60 * 1000 - 1000;
      const times = [start, start + 60 * 60 * 1000, start + 2 * 60 * 60 * 1000];
      window.__trendResetCalls = [];
      const resultFor = (fieldList, empty = false) => {
        const fields = fieldList || ['solar', 'grid'];
        return {
          conditions: [{ subSysId: 'system', name: 'iHybrid', deviceType: 3, tsdType: 5 }],
          activeSubSysId: 'system',
          legendOptions: [
            { field: 'solar', legendId: 'solar', defaultShow: true },
            { field: 'grid', legendId: 'grid', defaultShow: true },
          ],
          defaultFieldIds: ['solar', 'grid'],
          times: empty ? [] : times,
          series: empty
            ? []
            : fields.map((field, index) => ({
              field,
              label: field === 'solar' ? 'Solar power' : 'Grid power',
              unit: 'kW',
              values: [index + 1, index + 2, index + 3],
            })),
          timezone: 'UTC',
        };
      };
      window.__trendResetFixture = createEnergyTrend({
        deviceType: 'inverter',
        live: true,
        loadLive: async input => {
          window.__trendResetCalls.push({
            startTime: input.startTime,
            endTime: input.endTime,
            fieldList: input.fieldList,
          });
          const day = new Date(input.startTime).getUTCDate();
          return resultFor(input.fieldList, day !== 30);
        },
        gateway: {
          listTags: async () => [
            { tagId: 'solo-solar', tagName: 'Solo solar', type: 3, legendIdList: ['solar'] },
          ],
          listFaults: async () => [],
          listReplacements: async () => [],
        },
        now: new Date('2026-11-30T08:00:00Z'),
        timezone: 'UTC',
        registerPanel() {},
        close() {},
        toggle() {},
        toast() {},
      });
      host.append(window.__trendResetFixture.element);
    });
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready'
    );
    await page.getByRole('button', {name:'Apply trend tag Solo solar'}).click();
    await page.waitForFunction(() => {
      const calls = window.__trendResetCalls || [];
      return calls.at(-1)?.fieldList?.join(',') === 'solar';
    });
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready'
    );
    await page.locator('[aria-label="Previous trend period"]').click();
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'empty'
    );
    const emptyAction = await page.locator('.plant-overview-trend-retry').evaluate(button => ({
      label:button.querySelector('.wd-control-label')?.textContent || '',
      visible:!button.hidden,
    }));
    assert.deepEqual(
      emptyAction,
      {label:'Reset', visible:true},
      'empty trend data offers Reset instead of Retry',
    );
    await page.locator('.plant-overview-trend-retry').click();
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready'
    );
    const resetState = await page.evaluate(() => {
      const calls = window.__trendResetCalls || [];
      return {
        period:document.querySelector('.plant-overview-date-label')?.textContent || '',
        lastCall:calls.at(-1) || null,
        activeTags:document.querySelectorAll('.plant-overview-trend-tag-item.is-active').length,
        zoomResetHidden:document.querySelector('.plant-overview-trend-reset')?.hidden ?? null,
        crosshairHidden:document.querySelector('.plant-overview-trend-crosshair')?.hasAttribute('hidden') ?? null,
      };
    });
    assert.equal(resetState.period, 'Today');
    assert.equal(new Date(resetState.lastCall.startTime).getUTCDate(), 30);
    assert.deepEqual(resetState.lastCall.fieldList, ['solar', 'grid']);
    assert.equal(resetState.activeTags, 0);
    assert.equal(resetState.zoomResetHidden, true);
    assert.equal(resetState.crosshairHidden, true);

    await page.evaluate(async () => {
      window.__trendResetFixture?.destroy?.();
      const host = document.querySelector('#page');
      host.replaceChildren();
      const { createEnergyTrend } = await import('/src/pages/plants/energy-trend.js');
      const start = Date.UTC(2026, 10, 30, 0, 0, 0);
      const end = start + 24 * 60 * 60 * 1000 - 1000;
      const times = [start, start + 60 * 60 * 1000, start + 2 * 60 * 60 * 1000];
      window.__trendNoMetricCalls = 0;
      window.__trendNoMetricFixture = createEnergyTrend({
        deviceType: 'inverter',
        live: true,
        loadLive: async fieldList => {
          void fieldList;
          window.__trendNoMetricCalls += 1;
          const firstLoad = window.__trendNoMetricCalls === 1;
          return {
            conditions: [{ subSysId: 'system', name: 'iHybrid', deviceType: 3, tsdType: 5 }],
            activeSubSysId: 'system',
            legendOptions: [
              { field: 'solar', legendId: 'solar', defaultShow: true },
              { field: 'grid', legendId: 'grid', defaultShow: true },
            ],
            defaultFieldIds: firstLoad ? [] : ['solar', 'grid'],
            times: firstLoad ? [] : times,
            series: firstLoad
              ? []
              : [
                { field: 'solar', label: 'Solar power', unit: 'kW', values: [1, 2, 3] },
                { field: 'grid', label: 'Grid power', unit: 'kW', values: [3, 2, 1] },
              ],
            timezone: 'UTC',
          };
        },
        gateway: {
          listTags: async () => [],
          listFaults: async () => [],
          listReplacements: async () => [],
        },
        now: new Date('2026-11-30T08:00:00Z'),
        timezone: 'UTC',
        registerPanel() {},
        close() {},
        toggle() {},
        toast() {},
      });
      host.append(window.__trendNoMetricFixture.element);
    });
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'empty'
    );
    const noMetricAction = await page.locator('.plant-overview-trend-retry').evaluate(button => ({
      label:button.querySelector('.wd-control-label')?.textContent || '',
      visible:!button.hidden,
    }));
    assert.deepEqual(
      noMetricAction,
      {label:'Reset', visible:true},
      'clearing every metric also offers Reset',
    );
    await page.locator('.plant-overview-trend-retry').click();
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready'
    );
    const restoredAfterNoMetric = await page.evaluate(() => {
      return {
        calls:window.__trendNoMetricCalls,
        period:document.querySelector('.plant-overview-date-label')?.textContent || '',
        activeTags:document.querySelectorAll('.plant-overview-trend-tag-item.is-active').length,
        lines:document.querySelectorAll('.plant-overview-chart-line.is-data').length,
      };
    });
    assert.equal(restoredAfterNoMetric.period, 'Today');
    assert.equal(restoredAfterNoMetric.calls, 2, 'Reset reloads after an empty-metric state');
    assert.equal(restoredAfterNoMetric.activeTags, 0);
    assert.equal(restoredAfterNoMetric.lines, 2, 'Reset restores the default metric series');
  } finally {
    await page.evaluate(() => window.__trendLoadingFixture?.destroy?.()).catch(() => {});
    await page.evaluate(() => window.__trendSlowAuxFixture?.destroy?.()).catch(() => {});
    await page.evaluate(() => window.__trendErrorFixture?.destroy?.()).catch(() => {});
    await page.evaluate(() => window.__trendFaultLaneFixture?.destroy?.()).catch(() => {});
    await page.evaluate(() => window.__trendResetFixture?.destroy?.()).catch(() => {});
    await page.evaluate(() => window.__trendNoMetricFixture?.destroy?.()).catch(() => {});
    await browser.close();
  }

  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ ok: true, errors }, null, 2));
})().catch(error => {
  console.error(error);
  process.exit(1);
});
