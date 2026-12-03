const {chromium, launchOptions, previewURL} = require('./runtime.cjs');
const assert = require('node:assert/strict');

const origin = new URL(previewURL).origin;
const settle = page => page.evaluate(() =>
  Promise.all(document.getAnimations().map(animation => animation.finished.catch(() => {})))
);

const readSeparators = page => page.evaluate(() => {
  const viewport = document.querySelector('.plants-detail-viewport').getBoundingClientRect();
  const read = selector => {
    const element = document.querySelector(selector);
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const line = getComputedStyle(element, '::before');
    return {
      left:rect.left + Number.parseFloat(line.left),
      right:rect.right - Number.parseFloat(line.right),
      height:Number.parseFloat(line.borderTopWidth),
      color:line.borderTopColor,
      borderWidth:style.borderTopWidth,
      borderColor:style.borderTopColor,
    };
  };
  return {
    viewport:{left:viewport.left, right:viewport.right},
    statistics:read('.plant-overview-stats'),
    trend:read('.plant-overview-trend'),
  };
});

const assertFullBleed = (geometry, label) => {
  assert.ok(Math.abs(geometry.statistics.left - geometry.viewport.left) < 1, `${label}: statistics starts at the viewport edge`);
  assert.ok(Math.abs(geometry.statistics.right - geometry.viewport.right) < 1, `${label}: statistics ends at the viewport edge`);
  assert.ok(Math.abs(geometry.trend.left - geometry.viewport.left) < 1, `${label}: trend starts at the viewport edge`);
  assert.ok(Math.abs(geometry.trend.right - geometry.viewport.right) < 1, `${label}: trend ends at the viewport edge`);
  assert.equal(geometry.statistics.height, 1, `${label}: statistics separator is 1px`);
  assert.equal(geometry.trend.height, 1, `${label}: trend separator is 1px`);
  assert.equal(geometry.statistics.color, geometry.trend.color, `${label}: separators share one opaque color`);
  for(const line of [geometry.statistics, geometry.trend]){
    assert.equal(line.borderWidth, '2px', `${label}: a 2px transparent track preserves layout`);
    assert.equal(line.borderColor, 'rgba(0, 0, 0, 0)', `${label}: the layout track stays invisible`);
  }
};

(async () => {
  const browser = await chromium.launch({...launchOptions, headless:true});
  const page = await browser.newPage({viewport:{width:1693, height:1261}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });

  await page.goto(`${origin}/plants/p02?device=inverter`, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await page.waitForFunction(() => document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready');
  await settle(page);
  assertFullBleed(await readSeparators(page), 'desktop');

  await page.setViewportSize({width:900, height:1000});
  await settle(page);
  const narrow = await page.evaluate(() => {
    const left = getComputedStyle(document.querySelector('.plant-overview-trend'), '::before').left;
    return {left};
  });
  assert.equal(narrow.left, '-16px', 'narrow layout uses the 16px side bleed');
  assertFullBleed(await readSeparators(page), 'narrow');

  const denseContext = await browser.newContext({
    viewport:{width:1693, height:1261},
    deviceScaleFactor:1.5,
  });
  const densePage = await denseContext.newPage();
  await densePage.goto(`${origin}/plants/p02?device=inverter`, {waitUntil:'domcontentloaded'});
  await densePage.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await densePage.waitForFunction(() => document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready');
  await settle(densePage);
  const denseLines = await densePage.evaluate(() => {
    const read = selector => {
      const line = getComputedStyle(document.querySelector(selector), '::before');
      return {width:Number.parseFloat(line.borderTopWidth), color:line.borderTopColor};
    };
    return {dpr:devicePixelRatio, trend:read('.plant-overview-trend'), statistics:read('.plant-overview-stats')};
  });
  assert.equal(denseLines.trend.width, denseLines.statistics.width, 'DPR 1.5: both separators use identical used border width');
  assert.equal(denseLines.trend.color, denseLines.statistics.color, 'DPR 1.5: both separators use identical color');
  await denseContext.close();

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('Plant overview separator checks passed.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
