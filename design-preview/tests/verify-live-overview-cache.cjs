const assert = require('node:assert/strict');
const { chromium, launchOptions, previewURL } = require('./runtime.cjs');
const { envValue } = require('../scripts/env.cjs');

const origin = new URL(previewURL).origin;
const hasCredentials = Boolean(envValue('WATTDESK_TEST_USERNAME') && envValue('WATTDESK_TEST_PASSWORD'));

(async () => {
  if (!hasCredentials) {
    console.log('Live Overview cache revalidation check skipped: test credentials are not configured.');
    return;
  }

  const browser = await chromium.launch({ ...launchOptions, headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  try {
    await page.goto(`${origin}/plants?dataSource=test`, { waitUntil: 'domcontentloaded' });
    const firstRow = page.locator('.plants-row').first();
    await firstRow.waitFor({ state: 'visible', timeout: 20_000 });
    const plantId = await firstRow.getAttribute('data-id');
    await firstRow.click();
    await page.waitForURL(url => url.pathname === `/plants/${plantId}`, { timeout: 10_000 });
    await page.locator('.plant-overview-canvas').waitFor({ state: 'visible', timeout: 25_000 });
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready'
    , { timeout: 25_000 });
    await page.waitForTimeout(900);

    await page.addInitScript(() => {
      const seen = new WeakSet();
      const counts = {
        canvas: 0,
        trend: 0,
        trendSvg: 0,
        statistics: 0,
        statisticsCharts: 0,
        removed: 0,
      };
      const count = (node, selector) => {
        if (!node || node.nodeType !== 1) return 0;
        const matches = [
          ...(node.matches?.(selector) ? [node] : []),
          ...(node.querySelectorAll?.(selector) || []),
        ];
        let added = 0;
        for (const match of matches) {
          if (seen.has(match)) continue;
          seen.add(match);
          added += 1;
        }
        return added;
      };
      new MutationObserver(records => {
        for (const record of records) {
          for (const node of record.removedNodes) {
            if (
              node.nodeType === 1 &&
              (node.matches?.('.plant-overview-canvas,.plant-overview-trend,.plant-overview-stats') ||
                node.querySelector?.('.plant-overview-canvas,.plant-overview-trend,.plant-overview-stats'))
            ) counts.removed += 1;
          }
          for (const node of record.addedNodes) {
            counts.canvas += count(node, '.plant-overview-canvas');
            counts.trend += count(node, '.plant-overview-trend');
            counts.trendSvg += count(node, '.plant-overview-trend-svg');
            counts.statistics += count(node, '.plant-overview-stats');
            counts.statisticsCharts += count(node, '.plant-overview-stat-chart');
          }
        }
      }).observe(document, { childList: true, subtree: true });
      window.__liveOverviewMountCounts = counts;
    });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('.plant-overview-canvas').waitFor({ state: 'visible', timeout: 25_000 });
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready'
    , { timeout: 25_000 });
    const chartsAtReady = await page.evaluate(() =>
      window.__liveOverviewMountCounts.statisticsCharts
    );
    await page.waitForTimeout(1_400);
    const counts = await page.evaluate(() => window.__liveOverviewMountCounts);
    assert.deepEqual(
      {
        canvas: counts.canvas,
        trend: counts.trend,
        trendSvg: counts.trendSvg,
        statistics: counts.statistics,
        removed: counts.removed,
      },
      { canvas: 1, trend: 1, trendSvg: 1, statistics: 1, removed: 0 },
      'cached detail revalidation must keep the Overview and both chart modules mounted',
    );
    assert.equal(
      counts.statisticsCharts,
      chartsAtReady,
      'background Statistics revalidation must not remount an already visible chart',
    );
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ ok: true, counts, errors }, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
