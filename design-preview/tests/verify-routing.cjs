const { chromium, launchOptions, previewURL } = require('./runtime.cjs');
const assert = require('node:assert/strict');

const origin = new URL(previewURL).origin;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

(async () => {
  const browser = await chromium.launch({ ...launchOptions, headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) {
      errors.push(`${response.status()} ${response.request().resourceType()} ${response.url()} while ${page.url()}`);
    }
  });

  const ready = async () => {
    await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  };
  const pathname = () => new URL(page.url()).pathname;

  // The root and the legacy file entry canonicalise to /home without a page
  // reload loop.
  await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/home', 'root must canonicalise to /home');
  assert.equal(await page.title(), 'WattDesk · Home');
  assert.equal(await page.locator('[data-node-id="14578:7006"]').isVisible(), true);

  await page.goto(`${origin}/home.html?glass=figma`, { waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/home', 'legacy home.html must canonicalise to /home');
  assert.equal(new URL(page.url()).search, '?glass=figma', 'canonicalisation must preserve query state');
  const routeSurface = selector => page.locator(selector).evaluate(panel => {
    const style = getComputedStyle(panel);
    return {background: style.backgroundColor, boxShadow: style.boxShadow, radius: style.borderRadius};
  });
  assert.equal(await page.locator('.wd-main-panel').count(), 1, 'the workspace owns the single shared panel surface');

  // Sidebar navigation writes /plants; refresh keeps the list.
  await page.locator('.target-nav[data-route="plants"]').click();
  await page.waitForTimeout(420);
  assert.equal(pathname(), '/plants');
  assert.equal(await page.title(), 'WattDesk · Plants');
  assert.equal(await page.locator('.plants-view').isVisible(), true);
  assert.equal(await page.locator('.plants-table').isVisible(), true);
  const plantPullSurfaces=page.locator('.plants-table-shell > .wd-scroll-feedback__pull');
  assert.equal(await plantPullSurfaces.count(),2);
  assert.ok(
    await plantPullSurfaces.evaluateAll(surfaces=>surfaces.every(surface=>getComputedStyle(surface).backgroundColor==='rgba(0, 0, 0, 0)')),
    'Plants list pull surfaces must inherit the shared transparent default'
  );
  const initialPlantTheme=await page.evaluate(()=>document.documentElement.dataset.theme);
  if(initialPlantTheme!=="light"){
    await page.getByRole('button',{name:'Toggle light and dark mode'}).click();
    await page.waitForTimeout(700);
  }
  const plantTableViewport=page.locator('.plants-table-scroll');
  const plantTableBox=await plantTableViewport.boundingBox();
  await plantTableViewport.evaluate(element=>{element.scrollTop=0});
  await page.mouse.move(plantTableBox.x+8,plantTableBox.y+8);
  await page.mouse.wheel(0,-720);
  await page.waitForTimeout(250);
  const activePlantPull=await page.locator('.plants-table-shell > .wd-scroll-feedback__pull--start').evaluate(surface=>({
    background:getComputedStyle(surface).backgroundColor,
    height:Number.parseFloat(surface.style.height)||0
  }));
  assert.equal(activePlantPull.background,'rgba(0, 0, 0, 0)');
  assert.ok(activePlantPull.height>4,'the Plants list top pull must remain active');
  await page.screenshot({path:'tests/output/plants-list-top-pull-transparent-light.png'});
  await page.waitForTimeout(900);
  if(initialPlantTheme!=="light"){
    await page.getByRole('button',{name:'Toggle light and dark mode'}).click();
    await page.waitForTimeout(700);
  }
  assert.equal(await page.locator('.workspace-tab.selected .workspace-tab-label').textContent(), 'Plants');
  assert.deepEqual(
    await routeSurface('#plants-view'),
    {background:'rgba(0, 0, 0, 0)',boxShadow:'none',radius:'10px'},
    'Plants must let the shared workspace panel own its background and shadow'
  );
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/plants', 'refresh on /plants must stay on Plants');
  assert.equal(await page.locator('.plants-table').isVisible(), true);

  // The preview now carries enough rows to make the scroll indicator useful,
  // and its hover treatment follows the shared enter/leave motion contract.
  assert.equal(await page.locator('.plants-row').count(), 46);
  const fadingRow = page.locator('.plants-row').first();
  await fadingRow.focus();
  await page.waitForTimeout(280);
  await page.locator('.plants-search input').focus();
  await page.waitForTimeout(40);
  const fadingRowCorners = await fadingRow.evaluate(row => {
    const first = getComputedStyle(row.firstElementChild);
    const last = getComputedStyle(row.lastElementChild);
    return {
      firstLeft: first.borderTopLeftRadius,
      firstBottomLeft: first.borderBottomLeftRadius,
      lastRight: last.borderTopRightRadius,
      lastBottomRight: last.borderBottomRightRadius,
      background: first.backgroundColor
    };
  });
  assert.equal(fadingRowCorners.firstLeft, '10px', 'the leaving row keeps its left radius while the fill fades');
  assert.equal(fadingRowCorners.firstBottomLeft, '10px', 'the leaving row keeps its bottom-left radius while the fill fades');
  assert.equal(fadingRowCorners.lastRight, '10px', 'the leaving row keeps its right radius while the fill fades');
  assert.equal(fadingRowCorners.lastBottomRight, '10px', 'the leaving row keeps its bottom-right radius while the fill fades');
  assert.notEqual(fadingRowCorners.background, 'rgba(0, 0, 0, 0)', 'the assertion samples during the fill fade');
  const scrollUi = await page.evaluate(() => {
    const scroll = document.querySelector('.plants-table-scroll');
    const track = document.querySelector('.plants-table-shell > .wd-scroll-feedback');
    const thumb = document.querySelector('.plants-table-shell > .wd-scroll-feedback .wd-scroll-feedback__thumb');
    return {
      shell: document.querySelector('.plants-table-shell').getBoundingClientRect().toJSON(),
      header: document.querySelector('.plants-table-header thead').getBoundingClientRect().toJSON(),
      scroll: scroll.getBoundingClientRect().toJSON(),
      track: track.getBoundingClientRect().toJSON(),
      thumb: thumb.getBoundingClientRect().toJSON(),
      width: getComputedStyle(thumb).width
    };
  });
  assert.equal(Math.round(scrollUi.track.width), 10);
  assert.equal(scrollUi.track.top, scrollUi.header.bottom, 'the rail must start below the fixed table header');
  assert.equal(scrollUi.track.bottom, scrollUi.shell.bottom - 10, 'the rail must leave a 10px clearance above the content bottom edge');
  assert.ok(scrollUi.thumb.height < scrollUi.track.height * .7, 'the longer sample list must shorten the scrollbar thumb');
  assert.equal(scrollUi.width, '6px');
  await page.locator('.plants-table-shell > .wd-scroll-feedback').hover();
  await page.waitForTimeout(30);
  const scrollHover = await page.evaluate(() => {
    const style = getComputedStyle(document.querySelector('.plants-table-shell > .wd-scroll-feedback .wd-scroll-feedback__thumb'));
    return { duration: style.transitionDuration, easing: style.transitionTimingFunction };
  });
  assert.equal(scrollHover.duration, '0.24s');
  assert.equal(scrollHover.easing, 'cubic-bezier(0.16, 1, 0.3, 1)');
  await page.waitForTimeout(240);
  assert.ok(
    await page.locator('.plants-table-shell > .wd-scroll-feedback .wd-scroll-feedback__thumb').evaluate(element => Number.parseFloat(getComputedStyle(element).width)) >= 7.9
  );
  await page.mouse.move(700, 700);
  await page.waitForTimeout(30);
  assert.equal(
    await page.locator('.plants-table-shell > .wd-scroll-feedback .wd-scroll-feedback__thumb').evaluate(element => getComputedStyle(element).transitionDuration),
    '0.36s'
  );

  const thumbBox = await page.locator('.plants-table-shell > .wd-scroll-feedback .wd-scroll-feedback__thumb').boundingBox();
  await page.mouse.move(thumbBox.x + thumbBox.width / 2, thumbBox.y + thumbBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(thumbBox.x + thumbBox.width / 2, thumbBox.y + thumbBox.height / 2 + 100, { steps: 5 });
  await page.mouse.up();
  assert.ok(await page.locator('.plants-table-scroll').evaluate(element => element.scrollTop) > 0, 'the custom scrollbar thumb must be draggable');

  const pullWheel = (times, deltaY = -180) => page.locator('.plants-table-scroll').evaluate((element, options) => {
    element.scrollTop = options.deltaY < 0 ? 0 : element.scrollHeight;
    for (let index = 0; index < options.count; index += 1) {
      element.dispatchEvent(new WheelEvent('wheel', { deltaY: options.deltaY, bubbles: true, cancelable: true }));
    }
  }, { count: times, deltaY });
  await pullWheel(1);
  await page.waitForTimeout(80);
  assert.ok(
    await page.locator('.plants-table-shell > .wd-scroll-feedback__pull--start').evaluate(element => Number.parseFloat(getComputedStyle(element).height)) <= 1,
    'the first overscroll gesture must feel sticky before revealing the gap'
  );
  const restingTopThumbHeight = await page.locator('.plants-table-shell > .wd-scroll-feedback .wd-scroll-feedback__thumb').evaluate(element => element.getBoundingClientRect().height);
  await pullWheel(4);
  await page.waitForTimeout(120);
  const pulled = await page.evaluate(() => {
    const surface = document.querySelector('.plants-table-shell > .wd-scroll-feedback__pull--start');
    const thumb = document.querySelector('.plants-table-shell > .wd-scroll-feedback .wd-scroll-feedback__thumb');
    return {
      height: Number.parseFloat(getComputedStyle(surface).height),
      background: getComputedStyle(surface).backgroundColor,
      thumbHeight: thumb.getBoundingClientRect().height
    };
  });
  assert.ok(pulled.height > 0, 'pulling past the top must reveal the elastic surface');
  assert.ok(pulled.height <= 16, 'the elastic pull range must stay restrained');
  assert.notEqual(pulled.background, 'rgb(255, 255, 255)', 'the elastic region must use the page surface, not white');
  assert.ok(pulled.thumbHeight < restingTopThumbHeight - 5, 'elastic top overscroll must visibly compress the scroll thumb');
  await page.waitForTimeout(140);
  assert.deepEqual(
    await page.locator('.plants-table').evaluate(element => {
      const timing = element.getAnimations()[0]?.effect?.getTiming();
      return timing ? { duration: timing.duration, easing: timing.easing } : null;
    }),
    { duration: 640, easing: 'cubic-bezier(0.18, 1.12, 0.3, 1)' }
  );
  await page.waitForTimeout(720);
  assert.equal(
    await page.locator('.plants-table-shell > .wd-scroll-feedback__pull--start').evaluate(element => getComputedStyle(element).height),
    '0px',
    'the elastic surface must settle back after release'
  );

  await pullWheel(1, 180);
  await page.waitForTimeout(80);
  assert.ok(
    await page.locator('.plants-table-shell > .wd-scroll-feedback__pull--end').evaluate(element => Number.parseFloat(getComputedStyle(element).height)) <= 1,
    'the bottom edge must have the same sticky entry'
  );
  const restingBottomThumbHeight = await page.locator('.plants-table-shell > .wd-scroll-feedback .wd-scroll-feedback__thumb').evaluate(element => element.getBoundingClientRect().height);
  await pullWheel(4, 180);
  await page.waitForTimeout(120);
  const pulledEnd = await page.evaluate(() => {
    const surface = document.querySelector('.plants-table-shell > .wd-scroll-feedback__pull--end');
    const table = document.querySelector('.plants-table');
    const thumb = document.querySelector('.plants-table-shell > .wd-scroll-feedback .wd-scroll-feedback__thumb');
    return {
      height: Number.parseFloat(getComputedStyle(surface).height),
      background: getComputedStyle(surface).backgroundColor,
      offsetY: new DOMMatrix(getComputedStyle(table).transform).m42,
      thumbHeight: thumb.getBoundingClientRect().height
    };
  });
  assert.ok(pulledEnd.height > 0 && pulledEnd.height <= 16, 'the bottom blank area must stay restrained');
  assert.equal(pulledEnd.background, pulled.background, 'top and bottom overscroll must share the same surface');
  assert.ok(pulledEnd.offsetY < 0, 'bottom overscroll must pull the table upward');
  assert.ok(pulledEnd.thumbHeight < restingBottomThumbHeight - 5, 'elastic overscroll must visibly compress the scroll thumb');
  const bottomScrollbar = await page.evaluate(() => {
    const shell = document.querySelector('.plants-table-shell').getBoundingClientRect();
    const scroll = document.querySelector('.plants-table-scroll');
    const header = document.querySelector('.plants-table-header thead').getBoundingClientRect();
    const track = document.querySelector('.plants-table-shell > .wd-scroll-feedback').getBoundingClientRect();
    const thumb = document.querySelector('.plants-table-shell > .wd-scroll-feedback .wd-scroll-feedback__thumb').getBoundingClientRect();
    return { shellTop: shell.top, scrollOffsetTop: scroll.offsetTop, scrollClientTop: scroll.clientTop, headerHeight: header.height, shellBottom: shell.bottom, trackTop: track.top, trackBottom: track.bottom, thumbBottom: thumb.bottom };
  });
  assert.equal(
    bottomScrollbar.trackTop,
    bottomScrollbar.shellTop + bottomScrollbar.scrollOffsetTop + bottomScrollbar.scrollClientTop,
    JSON.stringify(bottomScrollbar)
  );
  assert.equal(bottomScrollbar.trackBottom, bottomScrollbar.shellBottom - 10);
  assert.equal(bottomScrollbar.thumbBottom, bottomScrollbar.trackBottom);
  await page.waitForTimeout(880);

  // Each tab keeps its own location; the URL follows the active tab.
  await page.locator('.target-add-tab').click();
  await page.waitForTimeout(420);
  assert.equal(await page.locator('.workspace-tab').count(), 2);
  assert.equal(pathname(), '/home', 'a new Home tab must publish /home');
  await page.locator('.workspace-tab').first().click();
  await page.waitForTimeout(420);
  assert.equal(pathname(), '/plants', 'switching back to the Plants tab must restore /plants');
  assert.equal(await page.locator('.plants-table').isVisible(), true);
  await page.locator('.workspace-tab').nth(1).click();
  await page.waitForTimeout(420);
  assert.equal(pathname(), '/home');
  assert.equal(await page.locator('[data-node-id="14578:7006"]').isVisible(), true);

  // In-app Back/Forward now writes the same canonical URL as direct
  // navigation instead of leaving the address bar behind.
  await page.locator('.workspace-tab').nth(1).click();
  await page.waitForTimeout(420);
  assert.equal(pathname(), '/home');
  await page.locator('.target-nav[data-route="statistics"]').click();
  await page.waitForTimeout(420);
  assert.equal(pathname(), '/statistics');
  await page.locator('.target-back').click();
  await page.waitForTimeout(420);
  assert.equal(pathname(), '/home');
  await page.locator('.target-forward').click();
  await page.waitForTimeout(420);
  assert.equal(pathname(), '/statistics');

  // A new Home is only a temporary origin. Reopening Plants focuses its
  // existing tab and removes that scratch Home instead of leaving two tabs.
  await page.locator('.target-nav[data-route="home"]').click();
  await page.waitForTimeout(420);
  await page.locator('.target-nav[data-route="plants"]').click();
  await page.waitForTimeout(420);
  assert.equal(pathname(), '/plants');
  assert.equal(await page.locator('.workspace-tab:not(.is-closing)').count(), 1);
  assert.equal(
    (await page.locator('.workspace-tab.selected .workspace-tab-label').textContent()).trim(),
    'Plants',
    'reopening Plants activates the existing list tab'
  );

  // A named plant owns /plants/:id. The detail surface is a labelled preview
  // placeholder, but the URL, title and refresh behaviour are real. Opening a
  // row creates and activates a detail tab without replacing the list tab.
  const tabsBeforePlant = await page.locator('.workspace-tab').count();
  await page.locator('.plants-row[data-id="p02"]').click();
  await page.waitForTimeout(420);
  assert.equal(pathname(), '/plants/p02');
  assert.equal(await page.title(), 'WattDesk · Silvio Bräuer');
  assert.equal(await page.locator('.plants-detail').isVisible(), true);
  assert.equal((await page.locator('.plants-detail-title').textContent()).trim(), 'Silvio Bräuer');
  const plantDetailHeader=page.locator('.plants-detail .wd-page-header');
  assert.equal(await plantDetailHeader.count(), 1, 'the plant detail uses the shared page header');
  assert.equal(await plantDetailHeader.evaluate(header=>getComputedStyle(header).height), '40px');
  assert.deepEqual(
    await plantDetailHeader.locator('.wd-page-breadcrumb-item').evaluateAll(items=>items.map(item=>item.textContent.trim())),
    ['Plants', 'Silvio Bräuer'],
    'the plant detail breadcrumb keeps its hierarchy'
  );
  assert.equal(await plantDetailHeader.locator('.wd-page-breadcrumb-link').evaluate(link=>link.tagName), 'BUTTON');
  assert.equal(await plantDetailHeader.locator('.wd-page-breadcrumb-current').getAttribute('aria-current'), 'page');
  assert.match(
    await plantDetailHeader.locator('.wd-page-breadcrumb-separator .target-icon-art').evaluate(icon=>icon.style.getPropertyValue('--icon-mask')),
    /masks\/asset-14\.svg/
  );
  await page.screenshot({ path: 'tests/output/plants-detail-shared-header-dark.png' });
  assert.equal(await page.locator('.target-nav[data-route="plants"]').getAttribute('aria-current'), 'page');
  assert.equal(await page.locator('.workspace-tab').count(), tabsBeforePlant + 1, 'opening a plant row creates one tab');
  assert.equal((await page.locator('.workspace-tab.selected .workspace-tab-label').textContent()).trim(), 'Silvio Bräuer');
  const plantDetailTabId = await page.locator('.workspace-tab.selected').getAttribute('data-tab-id');
  assert.equal(
    (await page.locator('.workspace-tab').first().locator('.workspace-tab-label').textContent()).trim(),
    'Plants',
    'the source list tab remains available'
  );
  await page.locator('.workspace-tab').first().click();
  await page.waitForTimeout(420);
  assert.equal(pathname(), '/plants', 'the source list tab still owns /plants');
  await page.locator('.plants-row[data-id="p02"]').click();
  await page.waitForTimeout(420);
  assert.equal(await page.locator('.workspace-tab').count(), tabsBeforePlant + 1, 'reopening a plant focuses its existing tab');
  assert.equal(await page.locator('.workspace-tab.selected').getAttribute('data-tab-id'), plantDetailTabId);
  assert.equal(pathname(), '/plants/p02');
  await page.locator('.plants-detail-back').click();
  await page.waitForFunction(count => document.querySelectorAll('.workspace-tab').length === count, tabsBeforePlant);
  assert.equal(await page.locator('.workspace-tab').count(), tabsBeforePlant, 'Back to Plants closes the source detail tab');
  assert.equal(pathname(), '/plants');
  assert.equal((await page.locator('.workspace-tab.selected .workspace-tab-label').textContent()).trim(), 'Plants');
  await page.locator('.plants-row[data-id="p02"]').click();
  await page.waitForTimeout(420);
  assert.equal(await page.locator('.workspace-tab').count(), tabsBeforePlant + 1);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/plants/p02', 'refresh on a plant detail must stay on that plant');
  assert.equal((await page.locator('.plants-detail-title').textContent()).trim(), 'Silvio Bräuer');
  assert.equal((await page.locator('.workspace-tab.selected .workspace-tab-label').textContent()).trim(), 'Silvio Bräuer');

  await page.goto(`${origin}/plants/p02/faults`, { waitUntil: 'domcontentloaded' });
  await ready();
  await page.waitForFunction(() => document.querySelector('.fault-warning-modal .fault-warning-view.is-dialog'));
  assert.equal(pathname(), '/plants/p02/faults');
  assert.deepEqual(
    await page.locator('.plants-detail .wd-page-breadcrumb-item').evaluateAll(items => items.map(item => item.textContent.trim())),
    ['Plants', 'Silvio Bräuer'],
    'the Fault deep link restores its modal without replacing the Overview breadcrumb'
  );
  assert.equal((await page.locator('.fault-warning-modal .plants-device-dialog-title').textContent()).trim(), 'Fault & warning');
  assert.equal(await page.locator('.fault-warning-view.is-dialog').isVisible(), true);
  assert.equal(await page.locator('.fault-warning-event').count() > 0, true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  await page.waitForFunction(() => document.querySelector('.fault-warning-modal .fault-warning-view.is-dialog'));
  assert.equal(pathname(), '/plants/p02/faults', 'refresh on a plant child page must stay there');
  await page.goBack();
  await ready();
  assert.equal(pathname(), '/plants/p02', 'Back from a plant child returns to its Overview');
  assert.equal(await page.locator('.plant-overview').isVisible(), true);

  // Browser history follows the same locations.
  await page.goBack();
  await sleep(420);
  assert.equal(pathname(), '/plants');
  assert.equal(await page.locator('.plants-table').isVisible(), true);
  await page.goForward();
  await sleep(420);
  assert.equal(pathname(), '/plants/p02');
  assert.equal(await page.locator('.plants-detail').isVisible(), true);

  // Service Ticket is now a real list and detail route. The list owns /service
  // while cards open a refresh-safe detail tab.
  await page.goto(`${origin}/service`, { waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/service');
  assert.equal(await page.title(), 'WattDesk · Service ticket');
  assert.equal(await page.locator('.service-view').isVisible(), true);
  assert.equal(await page.locator('.service-card').count(), 8);
  assert.deepEqual(
    await routeSurface('#service-view'),
    {background:'rgba(0, 0, 0, 0)',boxShadow:'none',radius:'10px'},
    'Service Ticket must let the shared workspace panel own its background and shadow'
  );
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/service', 'refresh on Service Ticket must keep the list');
  await page.goto(`${origin}/service/new`, { waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/service/new');
  assert.equal(await page.title(), 'WattDesk · New ticket');
  assert.equal(await page.locator('.service-ticket-edit--new').isVisible(), true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/service/new', 'refresh on new-ticket editor must stay in the editor');
  assert.equal(await page.locator('.service-detail-title-input').isVisible(), true);
  await page.goto(`${origin}/service`, { waitUntil: 'domcontentloaded' });
  await ready();
  const serviceTabs = await page.locator('.workspace-tab').count();
  await page.locator('.service-card[data-ticket-id="st-25638663"]').click();
  await page.waitForTimeout(420);
  assert.equal(pathname(), '/service/st-25638663');
  assert.equal(await page.title(), 'WattDesk · MPPT charge reduces to zero for no reason');
  assert.equal(await page.locator('.service-detail').isVisible(), true);
  assert.equal(await page.locator('.service-comment').count(), 4);
  assert.equal(await page.locator('.workspace-tab').count(), serviceTabs + 1);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/service/st-25638663', 'refresh on a service detail must stay on that ticket');
  await page.locator('.wd-page-breadcrumb-link').click();
  await page.waitForFunction(count => document.querySelectorAll('.workspace-tab').length === count, serviceTabs);
  assert.equal(pathname(), '/service', 'Back to tickets must return to the source list tab');
  await page.goto(`${origin}/service/not-a-ticket`, { waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/service/not-a-ticket');
  assert.equal(await page.title(), 'WattDesk · Ticket not found');
  assert.equal((await page.locator('.service-detail-missing-title').textContent()).trim(), 'Ticket not found');

  await page.goto(`${origin}/cell-balance?device=inverter`, { waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/cell-balance');
  assert.equal(await page.title(), 'WattDesk · Cell balance');
  assert.equal(await page.locator('.cell-balance-view').isVisible(), true);
  assert.equal(await page.locator('.workspace-empty').isVisible(), false);
  assert.equal(await page.locator('.cell-balance-header').count(), 1);
  assert.equal(await page.locator('.cell-balance-header').evaluate(header => header.getBoundingClientRect().height), 40);
  assert.deepEqual(
    await page.locator('.cell-balance-header .wd-page-breadcrumb-item').evaluateAll(items => items.map(item => item.textContent.trim())),
    ['Cell balance'],
    'Cell balance uses the shared one-level data page header'
  );
  assert.equal(await page.locator('.cell-balance-section--ongoing').isVisible(), true);
  assert.equal(await page.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-task-row').count() > 0, true);
  assert.equal(await page.locator('.cell-balance-task-list[data-section="finished"]').isVisible(), true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/cell-balance', 'refresh on Cell balance stays on the page');
  assert.equal(await page.locator('.cell-balance-view').isVisible(), true);

  await page.goto(`${origin}/module-balance`, { waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/module-balance');
  assert.equal(await page.title(), 'WattDesk · Module balance');
  assert.equal(await page.locator('.module-balance-view').isVisible(), true);
  assert.equal(await page.locator('.workspace-empty').isVisible(), false);
  assert.equal(await page.locator('.module-balance-header').count(), 1);
  assert.equal(
    await page.locator('.module-balance-header').evaluate(header => header.getBoundingClientRect().height),
    40
  );
  assert.deepEqual(
    await page.locator('.module-balance-header .wd-page-breadcrumb-item').evaluateAll(
      items => items.map(item => item.textContent.trim())
    ),
    ['Module balance'],
    'Module balance uses the shared one-level data page header'
  );
  assert.equal(await page.locator('.module-balance-section--ongoing').isVisible(), true);
  assert.equal(
    await page.locator(
      '.module-balance-task-list[data-section="ongoing"] .module-balance-task-row'
    ).count() > 0,
    true
  );
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/module-balance', 'refresh on Module balance stays on the page');
  assert.equal(await page.locator('.module-balance-view').isVisible(), true);

  await page.goto(`${origin}/device-track`, { waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/device-track');
  assert.equal(await page.title(), 'WattDesk · Device track');
  assert.equal(await page.locator('.device-track-view').isVisible(), true);
  assert.equal(await page.locator('.workspace-empty').isVisible(), false);
  assert.equal(await page.locator('.device-track-header').count(), 1);
  assert.equal(
    await page.locator('.device-track-header').evaluate(header => header.getBoundingClientRect().height),
    40
  );
  assert.deepEqual(
    await page.locator('.device-track-header .wd-page-breadcrumb-item').evaluateAll(
      items => items.map(item => item.textContent.trim())
    ),
    ['Device track'],
    'Device track uses the shared one-level data page header'
  );
  assert.equal(await page.locator('.device-track-state--initial').count(), 0);
  assert.equal(await page.locator('.device-track-search-status').count(), 0);
  assert.equal(await page.locator('.device-track-description').count(), 0);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/device-track', 'refresh on Device track stays on the page');
  assert.equal(await page.locator('.device-track-view').isVisible(), true);

  await page.goto(`${origin}/organisation`, { waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/organisation');
  assert.equal(await page.title(), 'WattDesk · Wattsonic Technology');
  assert.equal(await page.locator('.organisation-view.is-own-company').isVisible(), true);
  assert.equal(await page.locator('.workspace-empty').isVisible(), false);
  assert.equal(await page.locator('.organisation-view.is-own-company .organisation-tree-panel').isVisible(), false);
  await page.locator('.organisation-hero').waitFor({ state: 'visible' });
  assert.deepEqual(
    await page.locator('.organisation-view.is-own-company .organisation-header .wd-page-breadcrumb-item').evaluateAll(
      items => items.map(item => item.textContent.trim())
    ),
    ['Wattsonic Technology'],
    'Wattsonic Technology displays the current company workspace',
  );

  await page.goto(`${origin}/teams`, { waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/teams');
  assert.equal(await page.title(), 'WattDesk · Your teams');
  assert.equal(
    await page.getByRole('button', { name: 'Teams', exact: true }).getAttribute('aria-expanded'),
    'true',
    'a restored route must expand its collapsed sidebar group',
  );
  assert.equal(await page.locator('.organisation-view:not(.is-own-company)').isVisible(), true);
  assert.equal(await page.locator('.workspace-empty').isVisible(), false);
  assert.deepEqual(
    await page.locator('.organisation-view:not(.is-own-company) .organisation-header .wd-page-breadcrumb-item').evaluateAll(
      items => items.map(item => item.textContent.trim())
    ),
    ['Your teams'],
    'Your teams uses the shared data page header',
  );
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/teams', 'refresh on Your teams stays on the page');
  assert.equal(await page.locator('.organisation-view:not(.is-own-company)').isVisible(), true);

  for (const [path, title] of [
    ['/statistics', 'Statistics'],
    ['/users', 'End users']
  ]) {
    await page.goto(`${origin}${path}`, { waitUntil: 'domcontentloaded' });
    await ready();
    assert.equal(pathname(), path);
    assert.equal(await page.title(), `WattDesk · ${title}`);
    assert.equal(await page.locator('.wd-empty-state').isVisible(), true);
    assert.equal(await page.locator('.workspace-empty .wd-page-header').isVisible(), true);
    assert.equal(
      (await page.locator('.workspace-empty .wd-page-breadcrumb-current').textContent()).trim(),
      title,
      `${title} must use the shared page header`
    );
    assert.equal(await page.locator('.workspace-empty .wd-page-header').evaluate(header => header.getBoundingClientRect().height), 40);
    assert.equal((await page.locator('.wd-empty-state-label').textContent()).trim(), 'Coming soon');
  }

  // Direct deep links and unknown plant IDs are explicit, not Home fallbacks.
  await page.goto(`${origin}/plants/p03`, { waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/plants/p03');
  assert.equal((await page.locator('.plants-detail-title').textContent()).trim(), 'Lipovec');
  assert.deepEqual(
    await page.locator('.plants-detail .wd-page-breadcrumb-item').evaluateAll(items=>items.map(item=>item.textContent.trim())),
    ['Plants', 'Lipovec'],
    'a direct plant deep link restores the shared breadcrumb'
  );
  await page.goto(`${origin}/service/st-25638663`, { waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(
    await page.locator('.service-detail').evaluate(element=>getComputedStyle(element).backgroundColor),
    'rgba(0, 0, 0, 0)',
    'the Service detail must let the shared workspace panel own its background and border'
  );
  assert.match(
    await page.locator('#home-workspace-panel').evaluate(element=>getComputedStyle(element,'::after').boxShadow),
    /inset/
  );
  await page.goto(`${origin}/plants/not-a-plant`, { waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/plants/not-a-plant');
  assert.equal((await page.locator('.plants-detail-title').textContent()).trim(), 'Plant not found');
  assert.deepEqual(
    await page.locator('.plants-detail .wd-page-breadcrumb-item').evaluateAll(items=>items.map(item=>item.textContent.trim())),
    ['Plants', 'Plant not found'],
    'an unknown plant keeps the shared header and an explicit leaf'
  );
  assert.equal(await page.title(), 'WattDesk · Plant not found');

  // An unnamed plant is auto-created when its device comes online, so the row
  // itself opens a real detail tab titled "?". The question mark still opens
  // the explanation, whose underlined setup action is another detail entry.
  await page.goto(`${origin}/plants`, { waitUntil: 'domcontentloaded' });
  await ready();
  const autoCreatedTabs = await page.locator('.workspace-tab').count();
  await page.locator('.plants-row[data-id="p22"] .plants-unknown').click();
  await page.waitForTimeout(420);
  assert.equal(pathname(), '/plants/p22');
  assert.equal((await page.locator('.workspace-tab.selected .workspace-tab-label').textContent()).trim(), '?');
  assert.equal((await page.locator('.plants-detail-title').textContent()).trim(), '?');
  assert.match(await page.locator('.plants-detail-note').textContent(), /created automatically/);
  await page.locator('.plants-detail-back').click();
  await page.waitForFunction(count => document.querySelectorAll('.workspace-tab').length === count, autoCreatedTabs);
  const unknownTrigger = page.locator('.plants-row[data-id="p21"] .plants-unknown');
  await unknownTrigger.hover();
  await page.waitForTimeout(240);
  assert.equal(await page.locator('.plants-tooltip').isVisible(), true);
  assert.equal(
    (await page.locator('.plants-tooltip-text').textContent()).replace(/\s+/g, ' ').trim(),
    'This device is not currently associated with any plant. Please proceed with the setup.'
  );
  const tooltipBox = await page.locator('.plants-tooltip').boundingBox();
  await page.mouse.move(tooltipBox.x + tooltipBox.width / 2, tooltipBox.y + tooltipBox.height / 2);
  await page.waitForTimeout(420);
  assert.equal(await page.locator('.plants-tooltip').isVisible(), true, 'moving into the tooltip must keep it open');
  await page.mouse.move(12, 700);
  await page.waitForFunction(() => !document.querySelector('.plants-tooltip'), null, { timeout: 2000 });
  assert.equal(await unknownTrigger.getAttribute('aria-describedby'), null, 'a dismissed hint releases its description');
  await unknownTrigger.hover();
  await page.waitForTimeout(240);
  const reopenedTooltip = await page.locator('.plants-tooltip').boundingBox();
  await page.mouse.move(reopenedTooltip.x + reopenedTooltip.width / 2, reopenedTooltip.y + reopenedTooltip.height / 2);
  await page.waitForTimeout(120);
  const setupAction = page.locator('.plants-tooltip-setup');
  assert.equal((await setupAction.textContent()).trim(), 'setup.');
  const setupStyle = await setupAction.evaluate(action => {
    const style = getComputedStyle(action);
    const previous = action.previousSibling;
    const range = document.createRange();
    range.setStart(previous, Math.max(0, previous.length - 12));
    range.setEnd(previous, previous.length);
    const before = range.getBoundingClientRect();
    const setup = action.getBoundingClientRect();
    return {
      display: style.display,
      width: style.width,
      background: style.backgroundColor,
      decoration: style.textDecorationLine,
      inlineOffset: Math.abs((before.top + before.height / 2) - (setup.top + setup.height / 2))
    };
  });
  assert.notEqual(setupStyle.display, 'block', 'setup stays in the copy paragraph');
  assert.ok(setupStyle.inlineOffset < 2, 'setup remains on the final copy line instead of starting a new block');
  assert.match(setupStyle.decoration, /underline/);
  assert.equal(setupStyle.background, 'rgba(0, 0, 0, 0)');
  await setupAction.hover();
  await page.waitForTimeout(280);
  assert.match(await setupAction.evaluate(action => getComputedStyle(action).color), /255, 255, 255/);
  assert.equal(await setupAction.evaluate(action => getComputedStyle(action).backgroundColor), 'rgba(0, 0, 0, 0)');
  await setupAction.click();
  await page.waitForTimeout(420);
  assert.equal(pathname(), '/plants/p21');
  assert.equal(await page.locator('.workspace-tab').count(), autoCreatedTabs + 1);
  assert.equal((await page.locator('.workspace-tab.selected .workspace-tab-label').textContent()).trim(), '?');
  assert.equal((await page.locator('.plants-detail-title').textContent()).trim(), '?');

  // Bookmarking pins a plant to the top of the list. The pinned group keeps the
  // active column sort, the choice survives a reload, and removing the bookmark
  // returns the row to its normal position.
  await page.goto(`${origin}/plants`, { waitUntil: 'domcontentloaded' });
  await ready();
  await page.evaluate(() => localStorage.removeItem('wattdesk.plants.bookmarks.v1'));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  const firstUnpinnedId = await page.locator('.plants-row').first().getAttribute('data-id');
  assert.notEqual(firstUnpinnedId, 'p24');
  const bookmark = page.locator('.plants-row[data-id="p24"] .plants-bookmark');
  await bookmark.focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(340);
  const toastGeometry = await page.evaluate(() => {
    const box = selector => document.querySelector(selector).getBoundingClientRect();
    const toast = box('#toast');
    const title = box('.plants-header .wd-page-breadcrumb-current');
    return {
      visible: getComputedStyle(document.querySelector('#toast')).display !== 'none',
      toastCenter: toast.top + toast.height / 2,
      titleCenter: title.top + title.height / 2
    };
  });
  assert.equal(toastGeometry.visible, true);
  assert.ok(Math.abs(toastGeometry.toastCenter - toastGeometry.titleCenter) < 1.5, 'toast centre aligns with the page title');
  // Wait for the FLIP reorder to settle without tying the assertion to one
  // machine's frame timing.
  await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished.catch(() => {}))));
  assert.equal(await page.locator('.plants-row').first().getAttribute('data-id'), 'p24');
  assert.equal(await page.locator('.plants-row[data-id="p24"] .plants-bookmark').getAttribute('aria-pressed'), 'true');
  assert.equal(
    await page.evaluate(() => document.activeElement?.closest('.plants-row')?.dataset.id),
    'p24',
    'keyboard focus must follow the pinned row'
  );
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(await page.locator('.plants-row').first().getAttribute('data-id'), 'p24', 'a saved bookmark must stay pinned after reload');
  await page.locator('.plants-row[data-id="p24"] .plants-bookmark').click();
  await page.waitForTimeout(420);
  assert.equal(await page.locator('.plants-row').first().getAttribute('data-id'), firstUnpinnedId);
  assert.equal(await page.locator('.plants-row[data-id="p24"] .plants-bookmark').getAttribute('aria-pressed'), 'false');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(await page.locator('.plants-row').first().getAttribute('data-id'), firstUnpinnedId, 'removing a bookmark must restore the normal order');
  await page.evaluate(() => localStorage.removeItem('wattdesk.plants.bookmarks.v1'));

  // A direct load on Plants measures Home while it is hidden. Returning to
  // Home must reflow the absolute scene before paint so shortcuts, status
  // cards and statistics cannot keep the zero-height coordinates from boot.
  await page.goto(`${origin}/plants`, { waitUntil: 'domcontentloaded' });
  await ready();
  await page.locator('.target-nav[data-route="home"]').click();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const homeFlow = await page.evaluate(() => {
    const rect = selector => {
      const box = document.querySelector(selector).getBoundingClientRect();
      return { top: box.top, bottom: box.bottom };
    };
    return {
      shortcuts: rect('[data-node-id="14612:7837"]'),
      status: rect('[data-node-id="14537:3942"]'),
      period: rect('[data-node-id="14557:831"]')
    };
  });
  assert.ok(homeFlow.status.top >= homeFlow.shortcuts.bottom + 39, 'status cards must not overlap shortcuts after route entry');
  assert.ok(homeFlow.period.top >= homeFlow.status.bottom + 39, 'statistics must not overlap status cards after route entry');

  // Wide panels give the metric columns progressively more breathing room
  // while the table keeps its 24px content inset. The scrollbar viewport itself
  // reaches the panel edge instead of stopping inside the content gutter.
  const plantsMetrics = () => page.evaluate(() => {
    const rect = element => {
      const box = element.getBoundingClientRect();
      return { right: box.right, width: box.width };
    };
    const view = document.querySelector('.plants-view');
    const scroll = document.querySelector('.plants-table-scroll');
    const table = document.querySelector('.plants-table');
    return {
      view: rect(view),
      scroll: rect(scroll),
      table: rect(table),
      overflow: scroll.scrollWidth - scroll.clientWidth,
      marginRight: getComputedStyle(scroll).marginRight,
      paddingRight: Number.parseFloat(getComputedStyle(scroll).paddingRight) || 0,
      scrollbarWidth: scroll.offsetWidth - scroll.clientWidth,
      overflowX: getComputedStyle(scroll).overflowX,
      overflowY: getComputedStyle(scroll).overflowY,
      columns: [...table.querySelectorAll('col')].map(column => Math.round(column.getBoundingClientRect().width))
    };
  });

  await page.setViewportSize({ width: 1421, height: 1252 });
  await page.goto(`${origin}/plants`, { waitUntil: 'domcontentloaded' });
  await ready();
  const deviceColumn = await page.evaluate(() => {
    const row = document.querySelector('.plants-row[data-id="p25"]');
    const cell = row.querySelector('.plants-col-device');
    const value = cell.querySelector('.plants-text');
    const range = document.createRange();
    range.selectNodeContents(value);
    const cellBox = cell.getBoundingClientRect();
    const textBox = range.getBoundingClientRect();
    return {
      width: cellBox.width,
      trailingGap: cellBox.right - textBox.right,
      overflow: value.scrollWidth - value.clientWidth
    };
  });
  assert.ok(deviceColumn.width <= 160, `Device column must fit the three-device label: ${deviceColumn.width}`);
  assert.ok(deviceColumn.trailingGap <= 12, `Device column has excess trailing space: ${deviceColumn.trailingGap}`);
  assert.ok(deviceColumn.overflow <= 1, `Device combinations must not truncate: ${deviceColumn.overflow}`);

  await page.setViewportSize({ width: 1545, height: 1080 });
  await page.goto(`${origin}/plants`, { waitUntil: 'domcontentloaded' });
  await ready();
  const compactMetrics = await plantsMetrics();
  assert.equal(compactMetrics.marginRight, '-14px');
  assert.equal(Math.round(compactMetrics.scroll.right), Math.round(compactMetrics.view.right - 10));
  assert.ok(
    Math.abs(
      compactMetrics.table.right -
      (compactMetrics.scroll.right - compactMetrics.paddingRight - compactMetrics.scrollbarWidth)
    ) < 1,
    'compact and wide layouts must keep the same table-content edge'
  );
  assert.equal(compactMetrics.overflow, 0);
  assert.equal(compactMetrics.overflowX, 'auto');
  assert.equal(compactMetrics.overflowY, 'scroll');

  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`${origin}/plants`, { waitUntil: 'domcontentloaded' });
  await ready();
  const wideMetrics = await plantsMetrics();
  assert.equal(Math.round(wideMetrics.scroll.right), Math.round(wideMetrics.view.right - 10));
  assert.ok(
    Math.abs(
      wideMetrics.table.right -
      (wideMetrics.scroll.right - wideMetrics.paddingRight - wideMetrics.scrollbarWidth)
    ) < 1,
    'the table content edge must remain independent of the outer scrollbar gap'
  );
  assert.equal(wideMetrics.marginRight, '-14px');
  assert.equal(wideMetrics.overflow, 0);
  assert.equal(wideMetrics.overflowX, 'auto');
  assert.equal(wideMetrics.overflowY, 'scroll');
  assert.ok(wideMetrics.columns[2] < 520, 'the plant name must not absorb nearly all wide-screen surplus');
  for (const index of [3, 4, 5, 6, 7, 8]) {
    assert.ok(
      wideMetrics.columns[index] > compactMetrics.columns[index],
      `wide-screen column ${index} should receive additional breathing room`
    );
  }

  await page.goto(`${origin}/plants/p02/devices`, { waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/plants/p02/devices', 'Devices has a refreshable child route');
  assert.equal(await page.locator('.plants-devices').isVisible(), true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(pathname(), '/plants/p02/devices', 'refresh on Devices stays on Devices');
  assert.equal(await page.locator('.plants-detail-tab[data-section="devices"]').getAttribute('aria-current'), 'page');

  await page.goto(`${origin}/plants/p02/devices/inverter-settings?device=inverter`, {waitUntil:'domcontentloaded'});
  await ready();
  await page.waitForTimeout(450);
  assert.equal(pathname(), '/plants/p02/devices/inverter-settings', 'inverter settings has a stable deep link');
  assert.equal(await page.locator('.inverter-settings-window').isVisible(), true);
  await page.reload({waitUntil:'domcontentloaded'});
  await ready();
  await page.waitForTimeout(450);
  assert.equal(pathname(), '/plants/p02/devices/inverter-settings', 'refresh keeps the settings window open');
  assert.equal(await page.locator('.inverter-settings-window').isVisible(), true);

  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ ok: true, errors }, null, 2));
  await browser.close();
})().catch(error => {
  console.error(error);
  process.exit(1);
});
