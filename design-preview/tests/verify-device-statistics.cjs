const {chromium, launchOptions, previewURL} = require('./runtime.cjs');
const assert = require('node:assert/strict');

const origin = new URL(previewURL).origin;
const settle = page => page.evaluate(() =>
  Promise.all(document.getAnimations().map(animation => animation.finished.catch(() => {})))
);

(async () => {
  const browser = await chromium.launch({...launchOptions, headless: true});
  const page = await browser.newPage({viewport: {width: 1400, height: 1261}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto(`${origin}/plants/p02?device=bms`, {waitUntil: 'domcontentloaded'});
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await settle(page);
  const battery = await page.locator('.plant-overview-device-statistics').evaluate(statistics => {
    const layout = statistics.querySelector('.plant-device-statistics-layout.is-battery');
    const columns = [...layout.children].map(child => child.getBoundingClientRect().width);
    const main = statistics.querySelector('.is-battery-main');
    const batteryLayout = statistics.querySelector('.plant-device-statistics-layout.is-battery');
    const readings = main.querySelector('.plant-device-statistics-battery-readings');
    const trend = main.querySelector('.plant-device-statistics-trend');
    const trendCaption = trend.querySelector('.plant-device-statistics-trend-caption');
    const trendPlot = trend.querySelector('.plant-device-statistics-trend-plot');
    const dot = statistics.querySelector('.plant-device-statistics-trend-last');
    const dotBox = dot.getBoundingClientRect();
    const impactList = statistics.querySelector('.plant-device-statistics-impact-list');
    const impactItems = [...statistics.querySelectorAll('.plant-device-statistics-impact-item')];
    const typeOf = node => {
      const style = getComputedStyle(node);
      return {
        family: style.fontFamily,
        size: style.fontSize,
        weight: style.fontWeight,
        lineHeight: style.lineHeight,
        tracking: style.letterSpacing,
      };
    };
    return {
      height: statistics.getBoundingClientRect().height,
      overflow: statistics.scrollHeight - statistics.clientHeight,
      trendHeight: statistics.closest('.plant-overview-canvas')
        .querySelector('.plant-overview-trend').getBoundingClientRect().height,
      columns,
      columnGap: Number.parseFloat(getComputedStyle(batteryLayout).columnGap),
      mainColumns: [
        readings.getBoundingClientRect().left,
        trend.getBoundingClientRect().left,
      ],
      readingTrendGap: trend.getBoundingClientRect().left -
        readings.getBoundingClientRect().right,
      readingItems: [...readings.children].map(item => ({
        x:item.getBoundingClientRect().x,
        y:item.getBoundingClientRect().y,
      })),
      captionAbovePlot: trendCaption.getBoundingClientRect().bottom <= trendPlot.getBoundingClientRect().top + 1,
      dot: {
        width: dotBox.width,
        height: dotBox.height,
        border: getComputedStyle(dot).borderTopWidth,
      },
      impactColumns: getComputedStyle(statistics.querySelector('.plant-device-statistics-impact-list'))
        .gridTemplateColumns.split(' ').length,
      impactPaddingLeft: Number.parseFloat(getComputedStyle(impactList).paddingLeft),
      icons: statistics.querySelectorAll('.plant-device-statistics-impact-icon').length,
      iconMasks: [...statistics.querySelectorAll('.plant-device-statistics-impact-icon')]
        .map(icon => icon.style.getPropertyValue('--icon-source')),
      iconAboveCopy: impactItems.every(item =>
        item.querySelector('.plant-device-statistics-impact-icon').getBoundingClientRect().bottom <=
        item.querySelector('.plant-device-statistics-impact-copy').getBoundingClientRect().top + 1
      ),
      batteryValueTypes: [...statistics.querySelectorAll('.plant-device-statistics-battery-value')]
        .map(typeOf),
      impactValueTypes: [...statistics.querySelectorAll('.plant-device-statistics-impact-value')]
        .map(typeOf),
      batteryLabelTypes: [...statistics.querySelectorAll('.plant-device-statistics-battery-label')]
        .map(typeOf),
      impactLabelTypes: [...statistics.querySelectorAll('.plant-device-statistics-impact-label')]
        .map(typeOf),
      transparent: [
        ...statistics.querySelectorAll('.plant-device-statistics-card'),
      ].every(card => getComputedStyle(card).backgroundColor === 'rgba(0, 0, 0, 0)'),
      text: statistics.innerText,
    };
  });
  assert.equal(battery.height, 160);
  assert.equal(battery.trendHeight, 409);
  assert.ok(battery.overflow <= 1);
  assert.ok(Math.abs(battery.columns[0] - battery.columns[1]) < 1);
  assert.equal(battery.columnGap, 36);
  assert.ok(battery.mainColumns[0] < battery.mainColumns[1]);
  assert.equal(battery.readingTrendGap, 16);
  assert.ok(Math.abs(battery.readingItems[0].y - battery.readingItems[1].y) < 1);
  assert.ok(battery.readingItems[0].x < battery.readingItems[1].x);
  assert.equal(battery.captionAbovePlot, true);
  assert.ok(Math.abs(battery.dot.width - battery.dot.height) < .1);
  assert.equal(battery.dot.border, '1px');
  assert.equal(battery.impactColumns, 3);
  assert.equal(battery.impactPaddingLeft, 28);
  assert.equal(battery.icons, 3);
  assert.deepEqual(
    battery.iconMasks.map(mask => ['coal.svg', 'co2.svg', 'tree.svg']
      .find(file => mask.includes(file))),
    ['coal.svg', 'co2.svg', 'tree.svg'],
  );
  assert.equal(battery.iconAboveCopy, true);
  assert.deepEqual(
    [...battery.batteryValueTypes, ...battery.impactValueTypes]
      .map(({size, weight}) => [size, weight]),
    Array(5).fill(['18px', '590']),
  );
  assert.deepEqual(
    [...battery.batteryLabelTypes, ...battery.impactLabelTypes]
      .map(({size, weight}) => [size, weight]),
    Array(5).fill(['12px', '400']),
  );
  const batteryFamilies = new Set([
    ...battery.batteryValueTypes,
    ...battery.impactValueTypes,
    ...battery.batteryLabelTypes,
    ...battery.impactLabelTypes,
  ].map(({family}) => family));
  assert.equal(batteryFamilies.size, 1);
  assert.equal(battery.transparent, true);
  assert.doesNotMatch(battery.text, /Firmware|Model|State of charge|Installed capacity/i);

  await page.setViewportSize({width: 1227, height: 1270});
  await settle(page);
  assert.equal(
    await page.locator('.plant-overview-device-statistics').evaluate(element =>
      element.getBoundingClientRect().height
    ),
    220,
  );
  await page.setViewportSize({width: 420, height: 900});
  await settle(page);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    0,
  );

  await page.setViewportSize({width: 1400, height: 1261});
  await page.goto(`${origin}/plants/p01?device=heater`, {waitUntil: 'domcontentloaded'});
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await settle(page);
  const heater = await page.locator('.plant-overview-device-statistics').evaluate(statistics => {
    const periods = [...statistics.querySelectorAll('.plant-device-statistics-heater-period')];
    return {
      height: statistics.getBoundingClientRect().height,
      overflow: statistics.scrollHeight - statistics.clientHeight,
      titles: periods.map(period =>
        period.querySelector('.plant-device-statistics-heater-period-title').textContent.trim()
      ),
      rings: periods.map(period =>
        period.querySelectorAll('.plant-device-statistics-concentric-ring').length
      ),
      metrics: periods.map(period =>
        period.querySelectorAll('.plant-device-statistics-heater-cell').length
      ),
      periodLayout: periods.map(period => {
        const ring=period.querySelector('.plant-device-statistics-concentric-ring').getBoundingClientRect();
        const title=period.querySelector('.plant-device-statistics-heater-period-title').getBoundingClientRect();
        const content=period.querySelector('.plant-device-statistics-heater-period-content').getBoundingClientRect();
        const metrics=period.querySelector('.plant-device-statistics-heater-metrics').getBoundingClientRect();
        const contentNode=period.querySelector('.plant-device-statistics-heater-period-content');
        const cellNode=period.querySelector('.plant-device-statistics-heater-cell');
        const cells=[...period.querySelectorAll('.plant-device-statistics-heater-cell')]
          .map(cell => cell.getBoundingClientRect());
        return {
          ringWidth:ring.width,
          titleAboveMetrics:title.bottom<=metrics.top+1,
          titleRightOfRing:title.left>ring.right,
          ringContentGap:content.left-ring.right,
          titleRingTopDelta:title.top-ring.top,
          contentRowGap:Number.parseFloat(getComputedStyle(contentNode).rowGap),
          cellRowGap:Number.parseFloat(getComputedStyle(cellNode).rowGap),
          metricsColumnGap:Number.parseFloat(getComputedStyle(
            period.querySelector('.plant-device-statistics-heater-metrics')
          ).columnGap),
          metricContentGaps:cells.slice(1).map((cell, index) =>
            cell.left - cells[index].right
          ),
          centerFont:Number.parseFloat(getComputedStyle(
            period.querySelector('.plant-device-statistics-ring-center')
          ).fontSize),
        };
      }),
      columns: periods.map(period => period.getBoundingClientRect().width),
      transparent: periods.every(period => getComputedStyle(period).backgroundColor === 'rgba(0, 0, 0, 0)'),
      text: statistics.innerText,
    };
  });
  assert.equal(heater.height, 160);
  assert.ok(heater.overflow <= 1);
  assert.deepEqual(heater.titles, ['Today', 'Total']);
  assert.deepEqual(heater.rings, [1, 1]);
  assert.deepEqual(heater.metrics, [3, 3]);
  assert.ok(Math.abs(heater.columns[0] - heater.columns[1]) < 1);
  assert.equal(
    heater.periodLayout.every(period =>
      period.ringWidth >= 80 &&
      period.centerFont >= 14 &&
      period.titleAboveMetrics &&
      period.titleRightOfRing &&
      period.ringContentGap >= 35 &&
      period.ringContentGap <= 37 &&
      Math.abs(period.titleRingTopDelta) <= 1 &&
      period.contentRowGap === 2 &&
      period.cellRowGap === 2 &&
      period.metricsColumnGap === 0 &&
      period.metricContentGaps.every(gap => gap >= 8 && gap <= 76) &&
      Math.abs(period.metricContentGaps[0] - period.metricContentGaps[1]) < 1
    ),
    true,
  );
  assert.equal(heater.transparent, true);
  assert.doesNotMatch(heater.text, /Firmware|Model|Running status|Heating power|Systems/i);

  await page.evaluate(() => localStorage.setItem('wattdesk-home-theme', 'light'));
  await page.reload({waitUntil: 'domcontentloaded'});
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await settle(page);
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('Device statistics checks passed.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
