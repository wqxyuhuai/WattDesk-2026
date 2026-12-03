const { chromium, launchOptions, previewURL } = require('./runtime.cjs');
const assert = require('node:assert/strict');

const origin = new URL(previewURL).origin;
const settle = page => page.evaluate(() => Promise.all(
  document.getAnimations()
    .filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity)
    .map(animation => animation.finished.catch(() => {}))
));

(async () => {
  const browser = await chromium.launch({ ...launchOptions, headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });

  await page.goto(`${origin}/plants/p02`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await page.evaluate(() => localStorage.setItem('wattdesk-home-theme', 'dark'));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await settle(page);

  assert.equal(await page.locator('.plant-overview').count(), 1, 'the plant overview mounts');
  assert.equal(await page.locator('.plant-overview-trend-nav.wd-glass').count(), 2, 'trend period navigation uses shared glass discs');
  assert.equal(await page.locator('.plant-overview-trend-metrics-button.wd-glass').count(), 1, 'trend metric selection uses a shared glass action');
  assert.equal(await page.locator('.plant-overview-trend-reset.wd-glass').count(), 1, 'trend zoom reset reserves the shared glass action');
  assert.equal(await page.locator('.plant-overview-chart-readout.wd-glass--surface.wd-glass--static').count(), 3, 'each chart readout reuses the static Glass Surface branch');
  assert.equal(await page.locator('.plant-overview-stats.wd-glass,.plant-overview-context.wd-glass,.plant-overview-operations.wd-glass').count(), 0, 'static information surfaces do not use glass');
  assert.equal(await page.locator('.plant-overview-trend .wd-segmented-control').count(), 0, 'the obsolete placeholder mode switch is removed');
  assert.equal(await page.locator('.plant-overview-trend-switch').count(), 0, 'the page does not add a bespoke segmented-control class');
  assert.equal(await page.locator('.plant-overview-period-button.wd-glass').count(), 1, 'the Energy trend keeps the Home date control');
  assert.equal(await page.locator('.plant-statistics-period-control.wd-glass').count(), 1, 'Statistics uses its own multi-period glass control');
  assert.equal(await page.locator('.plant-overview-ticket-add').count(), 0, 'the ticket card does not add a pending New ticket button');
  assert.equal(await page.locator('.plant-overview-ticket-section .plant-overview-ops-count').count(), 0, 'the ticket card no longer shows a linked count');
  assert.equal((await page.locator('.plants-detail-title').textContent()).trim(), 'Silvio Bräuer');
  assert.deepEqual(await page.locator('.plants-detail-tab').allTextContents(), ['Overview', 'Devices', 'Site details']);
  assert.equal(await page.locator('.plants-detail-tab-list').evaluate(list => getComputedStyle(list).gap), '4px');
  assert.equal(await page.locator('.plants-detail-tab').first().getAttribute('aria-current'), 'page');
  assert.equal(await page.locator('.plants-detail-tab').nth(1).isDisabled(), false);
  assert.equal(await page.locator('.plants-detail-tab').nth(2).isDisabled(), false);
  const tabGeometry = await page.locator('.plants-detail-tab').first().evaluate(tab => ({
    height: tab.getBoundingClientRect().height,
    radius: getComputedStyle(tab).borderRadius
  }));
  assert.equal(tabGeometry.height, 36);
  assert.ok(Number.parseFloat(tabGeometry.radius) >= 34, 'section tabs use the pill radius');
  const tabLabelStyle = await page.locator('.plants-detail-tab .wd-control-label').first().evaluate(label => ({
    fontSize: getComputedStyle(label).fontSize,
    fontWeight: getComputedStyle(label).fontWeight
  }));
  assert.deepEqual(tabLabelStyle, {fontSize:'13px', fontWeight:'510'}, 'page tabs reuse the Service scope label style');
  const tabStates = await page.locator('.plants-detail-tab').evaluateAll(tabs => tabs.map(tab => ({
    background: getComputedStyle(tab).backgroundColor,
    border: getComputedStyle(tab).borderTopWidth,
    shadow: getComputedStyle(tab).boxShadow
  })));
  assert.ok(tabStates.every(tab => tab.border === '0px'), 'scope buttons do not draw a border');
  assert.ok(tabStates.every(tab => tab.background !== 'rgba(0, 0, 0, 0)'), 'all scope buttons use solid fill states');
  assert.notEqual(tabStates[0].shadow, 'none', 'the selected scope button uses the shared inset emphasis');
  assert.ok(tabStates.slice(1).every(tab => tab.shadow === 'none'), 'unselected tabs have no outline');
  const inactiveTab = page.locator('.plants-detail-tab').nth(2);
  const inactiveIdle = await inactiveTab.evaluate(tab => ({
    background: getComputedStyle(tab).backgroundColor,
    color: getComputedStyle(tab).color,
    labelColor: getComputedStyle(tab.querySelector('.wd-control-label')).color
  }));
  await inactiveTab.hover();
  await page.waitForFunction(() => {
    const tab = document.querySelectorAll('.plants-detail-tab')[2];
    const transform = getComputedStyle(tab).transform;
    return transform !== 'none' && new DOMMatrixReadOnly(transform).a > 1.03;
  });
  const inactiveHover = await inactiveTab.evaluate(tab => ({
    background: getComputedStyle(tab).backgroundColor,
    color: getComputedStyle(tab).color,
    labelColor: getComputedStyle(tab.querySelector('.wd-control-label')).color,
    scale: getComputedStyle(tab).transform === 'none' ? 1 : new DOMMatrixReadOnly(getComputedStyle(tab).transform).a
  }));
  assert.equal(inactiveIdle.labelColor, inactiveIdle.color, 'tab label inherits the same scope color');
  assert.notDeepEqual(inactiveHover, inactiveIdle, 'unselected scope tabs provide the shared hover feedback');
  assert.ok(inactiveHover.scale > 1.03, 'scope tabs visibly enlarge on hover');
  await page.mouse.move(0, 0);
  const tabHostPadding = await page.locator('.plants-detail-tabs-host').evaluate(host => ({
    top: getComputedStyle(host).paddingTop,
    bottom: getComputedStyle(host).paddingBottom
  }));
  assert.deepEqual(tabHostPadding, {top:'16px', bottom:'14px'}, 'scope tab row reuses the Service toolbar vertical rhythm');
  assert.equal(await page.locator('.plants-detail-tabs-host').evaluate(host => getComputedStyle(host).borderBottomWidth), '0px');
  assert.equal(await page.getByText('Current device', { exact: true }).count(), 0);
  assert.equal(await page.getByText('Whole plant', { exact: true }).count(), 0);
  const overviewLayout = await page.evaluate(() => {
    const viewport = document.querySelector('.plants-detail-viewport').getBoundingClientRect();
    const overview = document.querySelector('.plant-overview').getBoundingClientRect();
    const stats = document.querySelector('.plant-overview-stats').getBoundingClientRect();
    const trend = document.querySelector('.plant-overview-trend').getBoundingClientRect();
    return {
      viewportHeight: viewport.height,
      overviewHeight: overview.height,
      statsLeft: stats.left,
      statsRight: stats.right,
      trendLeft: trend.left,
      trendRight: trend.right,
      viewportLeft: viewport.left,
      viewportRight: viewport.right
    };
  });
  assert.ok(Math.abs(overviewLayout.overviewHeight - overviewLayout.viewportHeight) < 48, 'the overview fills the available vertical canvas');
  assert.ok(Math.abs(overviewLayout.statsLeft - overviewLayout.viewportLeft) < 34, 'the summary starts at the page content edge');
  assert.ok(Math.abs(overviewLayout.statsRight - overviewLayout.viewportRight) < 34, 'the summary reaches the opposite page edge');
  assert.ok(Math.abs(overviewLayout.trendLeft - overviewLayout.viewportLeft) < 34, 'the chart starts at the page content edge');
  assert.ok(Math.abs(overviewLayout.trendRight - overviewLayout.viewportRight) < 34, 'the chart reaches the opposite page edge');
  const structuralBorders = await page.evaluate(() => {
    const frame = selector => {
      const element = document.querySelector(selector);
      const style = getComputedStyle(element);
      return {
        borders: [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth],
        padding: [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft],
        background: style.backgroundColor,
        radius: style.borderRadius
      };
    };
    return {
      flow: getComputedStyle(document.querySelector('.plant-overview-flow')).borderTopWidth,
      operations: getComputedStyle(document.querySelector('.plant-overview-operations')).borderLeftWidth,
      statistics: frame('.plant-overview-day-statistics'),
      trend: frame('.plant-overview-trend')
    };
  });
  assert.deepEqual({flow: structuralBorders.flow, operations: structuralBorders.operations}, {flow:'0px', operations:'0px'}, 'the main canvas and operations rail keep their existing structure');
  const statisticsFrame = {borders:['2px','0px','0px','0px'], padding:['20px','0px','6px','0px'], background:'rgba(0, 0, 0, 0)', radius:'0px'};
  const trendFrame = {borders:['2px','0px','0px','0px'], padding:['20px','0px','0px','0px'], background:'rgba(0, 0, 0, 0)', radius:'0px'};
  assert.deepEqual(structuralBorders.statistics, statisticsFrame, 'statistics uses a stronger top separator with balanced vertical padding');
  assert.deepEqual(structuralBorders.trend, trendFrame, 'energy trend uses the same separator while removing bottom slack');
  const fullBleedSeparators = await page.evaluate(() => {
    const viewport = document.querySelector('.plants-detail-viewport').getBoundingClientRect();
    const read = selector => {
      const element = document.querySelector(selector);
      const rect = element.getBoundingClientRect();
      const line = getComputedStyle(element, '::before');
      return {
        left:rect.left+Number.parseFloat(line.left),
        right:rect.right-Number.parseFloat(line.right),
        height:Number.parseFloat(line.borderTopWidth),
        background:line.borderTopColor,
      };
    };
    return {
      viewport:{left:viewport.left,right:viewport.right},
      statistics:read('.plant-overview-stats'),
      trend:read('.plant-overview-trend'),
    };
  });
  const separatorGeometryMessage = JSON.stringify(fullBleedSeparators);
  assert.ok(Math.abs(fullBleedSeparators.statistics.left-fullBleedSeparators.viewport.left)<1, separatorGeometryMessage);
  assert.ok(Math.abs(fullBleedSeparators.statistics.right-fullBleedSeparators.viewport.right)<1, separatorGeometryMessage);
  assert.ok(Math.abs(fullBleedSeparators.trend.left-fullBleedSeparators.viewport.left)<1, separatorGeometryMessage);
  assert.ok(Math.abs(fullBleedSeparators.trend.right-fullBleedSeparators.viewport.right)<1, separatorGeometryMessage);
  assert.equal(fullBleedSeparators.statistics.height, 1, 'the statistics separator is half of the previous 2px line');
  assert.equal(fullBleedSeparators.trend.height, 1, 'the energy trend separator is half of the previous 2px line');
  assert.equal(
    await page.evaluate(() => {
      const transparent = 'rgba(0, 0, 0, 0)';
      return ['.plant-overview-stats','.plant-overview-trend']
        .every(selector => getComputedStyle(document.querySelector(selector)).borderTopColor === transparent);
    }),
    true,
    'the reserved 2px border track is invisible and does not add a second line',
  );
  assert.equal(
    fullBleedSeparators.statistics.background,
    fullBleedSeparators.trend.background,
    'both separators use the same opaque surface-independent color',
  );

  const favorite = page.locator('.plants-detail-favorite');
  const favoriteGeometry = await page.evaluate(() => {
    const title = document.querySelector('.plants-detail-heading .wd-page-breadcrumb-current').getBoundingClientRect();
    const button = document.querySelector('.plants-detail-favorite').getBoundingClientRect();
    const glyph = document.querySelector('.plants-detail-favorite .plants-bookmark-glyph').getBoundingClientRect();
    return {
      gap: button.left - title.right,
      titleCenter: title.top + title.height / 2,
      glyphCenter: glyph.top + glyph.height / 2,
      pressScale: document.querySelector('.plants-detail-favorite-glyph-frame').classList.contains('wd-press-scale')
    };
  });
  assert.ok(favoriteGeometry.gap >= 0 && favoriteGeometry.gap <= 5, 'favorite follows the title with compact spacing');
  assert.ok(Math.abs(favoriteGeometry.titleCenter - favoriteGeometry.glyphCenter) <= 1, 'favorite glyph is vertically aligned with the title');
  assert.equal(favoriteGeometry.pressScale, true, 'favorite uses the shared non-glass press feedback');
  assert.equal(await favorite.getAttribute('aria-pressed'), 'false');
  const favoriteBox = await favorite.boundingBox();
  await page.mouse.move(favoriteBox.x + favoriteBox.width / 2, favoriteBox.y + favoriteBox.height / 2);
  await page.waitForTimeout(140);
  const favoriteHover = await favorite.evaluate(element => {
    const glyph = element.querySelector('.plants-detail-favorite-glyph-frame');
    const transform = getComputedStyle(glyph).transform;
    const rect = glyph.getBoundingClientRect();
    const button = element.getBoundingClientRect();
    return {
      scale: transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a,
      centerX: rect.left + rect.width / 2,
      buttonCenterX: button.left + button.width / 2
    };
  });
  assert.ok(favoriteHover.scale > 1.2, 'favorite icon uses a visible hover enlargement');
  assert.ok(Math.abs(favoriteHover.centerX - favoriteHover.buttonCenterX) < 1, 'favorite icon retains the button center while enlarging');
  await page.mouse.down();
  await page.waitForTimeout(140);
  const favoritePressScale = await favorite.evaluate(element => {
    const transform = getComputedStyle(element.querySelector('.plants-detail-favorite-glyph-frame')).transform;
    return transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a;
  });
  await page.mouse.up();
  assert.ok(favoritePressScale > 1.3, 'favorite icon uses the shared press enlargement');
  assert.equal(await favorite.getAttribute('aria-pressed'), 'true');
  assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('wattdesk.plants.bookmarks.v1') || '[]').includes('p02')));

  const rail = page.locator('.plant-overview-device-rail');
  assert.equal(await rail.count(), 1, 'multiple devices expose the selector');
  assert.equal(await rail.locator('.plant-overview-device').count(), 2);
  assert.equal(await rail.locator('.plant-overview-device').first().getAttribute('aria-pressed'), 'true');

  assert.equal(await page.locator('.plant-overview-context').count(), 1, 'site context uses the horizontal strip');
  const p02Context = await page.locator('.plant-overview-context-item').allTextContents();
  assert.equal(p02Context.length, 4, 'site context keeps status, communications, weather and location');
  assert.equal(p02Context[0], 'Normal');
  assert.equal(p02Context[1], 'Online');
  assert.match(p02Context[2], /^-?\d+°C · /);
  assert.match(p02Context[3], /, Germany · \d{2}:\d{2}$/);
  const p02ContextLayout = await page.locator('.plant-overview-context-item').evaluateAll(items => ({
    tops:items.map(item => item.getBoundingClientRect().top),
    heights:items.map(item => item.getBoundingClientRect().height),
    icons:items.map(item => {
      const icon=item.querySelector('.plant-overview-context-icon,.plant-overview-context-connection-glyph');
      return {
        className:icon?.getAttribute('class') || '',
        fileName:icon?.dataset.contextIcon || '',
      };
    }),
  }));
  assert.ok(
    Math.max(...p02ContextLayout.tops) - Math.min(...p02ContextLayout.tops) <= 1,
    'all four plant context items share one desktop row',
  );
  assert.ok(
    p02ContextLayout.heights.every(height => height > 0),
    'every plant context item keeps a rendered box',
  );
  assert.match(String(p02ContextLayout.icons[0].className), /plants-health-glyph--green/);
  assert.match(String(p02ContextLayout.icons[1].className), /plants-connection-glyph--online/);
  assert.equal(p02ContextLayout.icons[2].fileName, 'cloud-sun.svg');
  assert.equal(p02ContextLayout.icons[3].fileName, 'location-solid.svg');
  assert.deepEqual(
    await page.locator('.plant-overview-context-group').evaluateAll(groups => groups.map(group => ({
      label:group.getAttribute('aria-label'),
      items:group.querySelectorAll('.plant-overview-context-item').length
    }))),
    [
      {label:'System status',items:2},
      {label:'Site environment',items:2}
    ],
    'site context separates operational status from environmental context'
  );
  assert.deepEqual(
    await page.locator('.plant-overview-context').evaluate(context => ({
      background:getComputedStyle(context).backgroundColor,
      radius:getComputedStyle(context).borderRadius
    })),
    {background:'rgba(0, 0, 0, 0)', radius:'0px'},
    'site context keeps its information but has no panel background'
  );
  assert.equal(await page.locator('.plant-overview-operations > section').count(), 3, 'operations rail has three distinct sections');
  const operationCardGaps = await page.locator('.plant-overview-operations > section').evaluateAll(cards => cards.slice(1).map((card,index) => {
    const previous = cards[index].getBoundingClientRect();
    const current = card.getBoundingClientRect();
    return current.top - previous.bottom;
  }));
  assert.ok(operationCardGaps.every(gap => gap >= 6), 'Fault & Warning, System Log and Service Tickets remain separate cards');
  const contextOperationsGeometry = await page.evaluate(() => {
    const context = document.querySelector('.plant-overview-context').getBoundingClientRect();
    const operations = document.querySelector('.plant-overview-operations').getBoundingClientRect();
    const flow = document.querySelector('.plant-overview-flow').getBoundingClientRect();
    return {
      contextTop: context.top,
      contextRight: context.right,
      operationsTop: operations.top,
      operationsLeft: operations.left,
      operationsBottom: operations.bottom,
      flowBottom: flow.bottom
    };
  });
  assert.ok(Math.abs(contextOperationsGeometry.operationsTop - contextOperationsGeometry.contextTop) < 1, 'operations rail starts level with the page status strip');
  assert.ok(contextOperationsGeometry.contextRight <= contextOperationsGeometry.operationsLeft + 1, 'status strip stops before the operations column');
  assert.ok(Math.abs(contextOperationsGeometry.operationsBottom - contextOperationsGeometry.flowBottom) < 2, 'operations rail aligns with the energy-flow row');
  assert.deepEqual(
    await page.locator('.plant-overview-ops-label').allTextContents(),
    ['Fault & warning', 'System log', 'Service tickets']
  );
  assert.equal(await page.locator('.plant-overview-operations').getByText('Clear', {exact:true}).count(), 0, 'the fault card no longer exposes a Clear action');
  const opsCards = page.locator('.plant-overview-ops-section');
  assert.equal(await opsCards.count(), 3);
  assert.equal(await opsCards.evaluateAll(cards => cards.every(card => card.classList.contains('wd-discussion-card'))), true, 'operations cards reuse the shared discussion-card material');
  assert.deepEqual(
    await opsCards.evaluateAll(cards => cards.map(card => card.querySelectorAll(':scope > .plant-overview-ops-body').length)),
    [1,1,1],
    'all operations cards share one body region below the title row'
  );
  const opsLayout = await page.locator('.plant-overview-operations').evaluate(rail => {
    const cards = [...rail.querySelectorAll(':scope > .plant-overview-ops-section')];
    return {
      display:getComputedStyle(rail).display,
      gap:Number.parseFloat(getComputedStyle(rail).rowGap),
      railHeight:rail.getBoundingClientRect().height,
      cardHeight:cards.reduce((sum,card)=>sum+card.getBoundingClientRect().height,0)
    };
  });
  assert.equal(opsLayout.display, 'flex', 'the operations rail sizes cards from their content');
  assert.ok(Math.abs(opsLayout.cardHeight + opsLayout.gap * 2 - opsLayout.railHeight) < 1, 'the adaptive Operations cards fill the rail while keeping two gaps');
  assert.deepEqual(
    await opsCards.evaluateAll(cards => cards.map(card => {
      const cardBox = card.getBoundingClientRect();
      const title = card.querySelector('.plant-overview-ops-label').getBoundingClientRect();
      return {top:title.top-cardBox.top, left:title.left-cardBox.left, radius:getComputedStyle(card).borderRadius};
    })),
    [
      {top:12, left:16, radius:'24px'},
      {top:12, left:16, radius:'24px'},
      {top:12, left:16, radius:'24px'}
    ],
    'all card titles share the same top inset while radii stay unified'
  );
  assert.deepEqual(
    await page.evaluate(() => {
      const read = selector => getComputedStyle(document.querySelector(selector));
      return {
        label:read('.plant-overview-ops-label').fontSize,
        labelWeight:read('.plant-overview-ops-label').fontWeight,
        title:read('.plant-overview-ops-empty-copy').fontSize,
        metaCount:document.querySelectorAll('.plant-overview-row-meta').length,
        log:read('.plant-overview-log-time').fontSize
      };
    }),
    {label:'13px', labelWeight:'510', title:'13px', metaCount:0, log:'12px'},
    'operations card typography uses the larger readable scale'
  );
  assert.equal(await page.locator('.plant-overview-terminal').count(), 0, 'the system log has no nested terminal rectangle');
  assert.equal(await page.locator('.plant-overview-log-section .plant-overview-log-row').count() > 0, true, 'log rows sit inside the shared discussion-card surface');
  assert.equal(await page.locator('.plant-overview-log-message').count(), 8, 'the system log includes enough records to exercise its cropped overflow');
  assert.ok(await page.locator('.plant-overview-log-row').count() <= 8, 'matching time and device rows are grouped');
  const logRowStyle = await page.locator('.plant-overview-log-row').first().evaluate(row => {
    const time=row.querySelector('.plant-overview-log-time').getBoundingClientRect();
    const copy=row.querySelector('.plant-overview-log-copy').getBoundingClientRect();
    return {
      display:getComputedStyle(row).display,
      columns:getComputedStyle(row).gridTemplateColumns.split(' ').length,
      lineHeight:getComputedStyle(row).lineHeight,
      paddingTop:getComputedStyle(row).paddingTop,
      aligned:Math.abs(time.top-copy.top)<1,
      copyStartsAfterTime:copy.left>=time.right,
    };
  });
  assert.deepEqual(
    logRowStyle,
    {display:'grid',columns:2,lineHeight:'18px',paddingTop:'0px',aligned:true,copyStartsAfterTime:true},
    'log time stays in its own column while wrapped copy remains entirely to its right',
  );
  const terminalStyle=await page.locator('.plant-overview-log-section').evaluate(card=>{
    const message=card.querySelector('.plant-overview-log-message');
    const glyph=message.querySelector('.plant-overview-log-char');
    return {
      background:getComputedStyle(card).backgroundColor,
      backdrop:getComputedStyle(card).backdropFilter||getComputedStyle(card).webkitBackdropFilter,
      shadow:getComputedStyle(card).boxShadow,
      color:getComputedStyle(message).color,
      glyphs:message.querySelectorAll('.plant-overview-log-char').length,
      ariaLabel:message.getAttribute('aria-label'),
      text:message.textContent,
      animationName:glyph?getComputedStyle(glyph).animationName:null,
    };
  });
  assert.equal(terminalStyle.background,'rgba(58, 58, 58, 0.9)','the Overview system log reuses the Generating pill fill');
  assert.match(terminalStyle.backdrop,/blur\(18px\)/,'the terminal surface uses the same frosted treatment');
  assert.ok(
    terminalStyle.shadow.includes('inset') && !terminalStyle.shadow.includes('10px 24px'),
    'the terminal material has no external downward shadow that can cover the ticket card',
  );
  assert.equal(terminalStyle.color,'rgb(245, 246, 244)','terminal text uses the light ink contract');
  assert.ok(terminalStyle.glyphs>0,'initial log copy is rendered as typewriter glyphs');
  assert.equal(terminalStyle.ariaLabel,terminalStyle.text,'typewriter glyphs preserve the complete accessible message');
  assert.equal(terminalStyle.animationName,'plant-overview-log-type','loaded log copy uses the restrained typing animation');
  assert.deepEqual(
    await page.locator('.plant-overview-log-message').first().evaluate(message => {
      const style = getComputedStyle(message);
      return {whiteSpace:style.whiteSpace, overflowWrap:style.overflowWrap, textOverflow:style.textOverflow, fontFamily:style.fontFamily};
    }),
    {
      whiteSpace:'pre-wrap',
      overflowWrap:'anywhere',
      textOverflow:'clip',
      fontFamily:await page.evaluate(()=>getComputedStyle(document.body).fontFamily),
    },
    'log messages use the global interface font, preserve source line breaks and wrap without an ellipsis'
  );
  const logColors = await page.locator('.plant-overview-log-row').first().evaluate(row => ({
    time:getComputedStyle(row.querySelector('.plant-overview-log-time')).color,
    device:getComputedStyle(row.querySelector('.plant-overview-log-device')).color,
    message:getComputedStyle(row.querySelector('.plant-overview-log-message')).color
  }));
  assert.equal(new Set(Object.values(logColors)).size, 3, 'log timestamps, devices and messages keep distinct colors');
  await page.waitForFunction(() => document.querySelector('.plant-overview-log-section')
    ?.classList.contains('has-log-overflow'));
  const logCrop = await page.evaluate(() => {
    const card=document.querySelector('.plant-overview-log-section');
    const head=card.querySelector('.plant-overview-ops-head').getBoundingClientRect();
    const bodyNode=card.querySelector('.plant-overview-log-body');
    const body=bodyNode.getBoundingClientRect();
    const viewport=card.querySelector('.plant-overview-log-viewport');
    const cardBox=card.getBoundingClientRect();
    return {
      overflow:viewport.scrollHeight-viewport.clientHeight,
      track:card.querySelectorAll('.wd-scroll-feedback').length,
      overflowY:getComputedStyle(viewport).overflowY,
      cardBottomDelta:Math.abs(cardBox.bottom-body.bottom),
      headBodyGap:Math.round(body.top-head.bottom),
      mask:getComputedStyle(bodyNode).maskImage,
    };
  });
  assert.ok(logCrop.overflow > 0, 'additional overview log rows remain available in the DOM');
  assert.deepEqual(
    [logCrop.track,logCrop.overflowY,logCrop.cardBottomDelta,logCrop.headBodyGap],
    [0,'hidden',0,6],
    'overview logs crop at the card edge without a scrollbar or residual bottom gap',
  );
  assert.match(logCrop.mask,/linear-gradient/, 'cropped overview logs fade into the same bottom mask as Fault & warning');
  const livePulse = await page.locator('.plant-overview-log-live').first()
    .evaluate(node => {
      const style=getComputedStyle(node,'::before');
      return {name:style.animationName,duration:style.animationDuration,timing:style.animationTimingFunction};
    });
  assert.deepEqual(
    livePulse,
    {name:'plant-overview-live-heartbeat',duration:'1.1s',timing:'cubic-bezier(0.4, 0, 0.2, 1)'},
    'the LIVE dot uses the shared heartbeat cadence',
  );
  const emptyFaultLayout = await page.evaluate(() => {
    const card = document.querySelector('.plant-overview-faults');
    const rowNode = card.querySelector('.plant-overview-fault-row');
    const row = rowNode.getBoundingClientRect();
    const head = card.querySelector('.plant-overview-ops-head').getBoundingClientRect();
    const cardBox = card.getBoundingClientRect();
    const icon = card.querySelector('.plant-overview-no-fault-icon');
    const copy = card.querySelector('.plant-overview-ops-empty-copy');
    const iconRect = icon.getBoundingClientRect();
    const copyRect = copy.getBoundingClientRect();
    const style = getComputedStyle(rowNode);
    const probe = document.createElement('span');
    probe.style.color = 'var(--plant-overview-ink-tertiary)';
    card.append(probe);
    const neutralColor = getComputedStyle(probe).color;
    probe.remove();
    const iconProbe = document.createElement('span');
    iconProbe.style.color = 'var(--wd-label-quaternary)';
    card.append(iconProbe);
    const iconNeutralColor = getComputedStyle(iconProbe).color;
    iconProbe.remove();
    return {
      rowCenter:row.top+row.height/2,
      blankCenter:(head.bottom+cardBox.bottom)/2,
      offset:style.transform,
      gap:style.gap,
      iconClass:icon.className,
      iconMask:getComputedStyle(icon).maskImage,
      iconColor:getComputedStyle(icon).color,
      iconNeutralColor,
      neutralColor,
      titleColor:getComputedStyle(copy).color,
      titleSize:getComputedStyle(copy).fontSize,
      titleWeight:getComputedStyle(copy).fontWeight,
      metaCount:card.querySelectorAll('.plant-overview-row-meta').length,
      groupCenter:(iconRect.left+copyRect.right)/2,
      rowMid:row.left+row.width/2,
      copyGrow:getComputedStyle(copy).flexGrow
    };
  });
  assert.ok(
    Math.abs(emptyFaultLayout.rowCenter-emptyFaultLayout.blankCenter) < 4,
    `the no-fault group stays centered with a slight upward optical offset: ${JSON.stringify(emptyFaultLayout)}`
  );
  assert.equal(emptyFaultLayout.offset, 'matrix(1, 0, 0, 1, 0, -6)');
  assert.equal(emptyFaultLayout.gap, '8px', 'the no-fault icon keeps a compact gap from the copy');
  assert.match(emptyFaultLayout.iconClass, /plant-overview-no-fault-icon/);
  assert.match(emptyFaultLayout.iconMask, /^url\("data:image\/svg\+xml/);
  assert.equal(emptyFaultLayout.iconColor, emptyFaultLayout.iconNeutralColor, 'the no-fault icon uses the lighter quaternary ink');
  assert.equal(emptyFaultLayout.titleColor, emptyFaultLayout.neutralColor, 'the no-fault label uses the same tertiary ink as the ticket empty state');
  assert.deepEqual(
    [emptyFaultLayout.titleSize,emptyFaultLayout.titleWeight],
    ['13px','400'],
    'the no-fault label uses the same regular type style as the ticket empty state'
  );
  assert.equal(emptyFaultLayout.metaCount, 0, 'the no-fault state does not render a second description line');
  assert.equal(emptyFaultLayout.copyGrow, '0', 'the no-fault copy does not stretch away from the centered group');
  assert.ok(Math.abs(emptyFaultLayout.groupCenter-emptyFaultLayout.rowMid) < 1, 'the no-fault icon and copy group is horizontally centered');
  const logTimes = await page.locator('.plant-overview-log-time').allTextContents();
  assert.ok(logTimes.every(value => /^\d{2}:\d{2}:\d{2}$/.test(value)), 'system log uses precise clock timestamps');
  assert.equal(await page.locator('.plant-overview-ticket').first().isVisible(), true, 'linked ticket is visible outside a menu');
  const ticketLayout = await page.locator('.plant-overview-ticket-section').evaluate(card => {
    const head=card.querySelector('.plant-overview-ops-head').getBoundingClientRect();
    const body=card.querySelector('.plant-overview-ticket-body').getBoundingClientRect();
    const box=card.getBoundingClientRect();
    return {
      compact:card.classList.contains('is-compact'),
      headHeight:head.height,
      headBodyGap:Math.round(body.top-head.bottom),
      bottomDelta:Math.abs(box.bottom-body.bottom),
    };
  });
  assert.deepEqual(
    ticketLayout,
    {compact:true,headHeight:20,headBodyGap:6,bottomDelta:0},
    'the ticket card sizes to its content with the compact Fault-style header and no bottom gap',
  );
  const ticketRow=page.locator('.plant-overview-ticket').first();
  const ticketStateColor=await ticketRow.locator('.plant-overview-ticket-state')
    .evaluate(node=>getComputedStyle(node).color);
  await ticketRow.hover();
  await page.waitForTimeout(320);
  const ticketHover=await ticketRow.evaluate(row => {
    const rect=row.getBoundingClientRect();
    const card=row.closest('.plant-overview-ticket-section,.plant-overview-live-tickets').getBoundingClientRect();
    const style=getComputedStyle(row);
    const state=row.querySelector('.plant-overview-ticket-state');
    return {
      leftGap:Math.round(rect.left-card.left),
      rightGap:Math.round(card.right-rect.right),
      radius:style.borderRadius,
      background:style.backgroundColor,
      stateColor:getComputedStyle(state).color,
      rowGap:getComputedStyle(row.parentElement).rowGap,
    };
  });
  assert.deepEqual(
    [ticketHover.leftGap,ticketHover.rightGap,ticketHover.radius],
    [0,0,'0px'],
    'the ticket hover surface spans both card edges without rounded corners',
  );
  assert.notEqual(ticketHover.background,'rgba(0, 0, 0, 0)','the ticket row keeps its hover fill');
  assert.equal(ticketHover.stateColor,ticketStateColor,'ONGOING keeps its status color on hover');
  assert.equal(ticketHover.rowGap,'2px','adjacent ticket rows use the tighter 2px rhythm');
  await opsCards.first().hover();
  await page.waitForTimeout(320);
  assert.ok(
    await opsCards.first().evaluate(card => {
      const transform = getComputedStyle(card).transform;
      return transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a;
    }) > 1.01,
    'operations cards visibly enlarge on hover'
  );
  const tabsBeforeSection = await page.locator('.workspace-tab').count();
  const overviewPlantCrumbLeft = await page.locator('.plants-detail .wd-page-breadcrumb-item').nth(1).evaluate(item => item.getBoundingClientRect().left);
  await page.locator('.plant-overview').evaluate(node=>{node.dataset.transitionProbe='keep';});
  const faultOpenLatency = await page.evaluate(() => {
    const start=performance.now();
    document.querySelector('.plant-overview-faults').click();
    return performance.now()-start;
  });
  assert.ok(faultOpenLatency<300,`the route-backed Fault dialog opens without rebuilding the Overview (${faultOpenLatency}ms)`);
  await page.waitForFunction(() => document.querySelector('.fault-warning-modal .fault-warning-view.is-dialog'));
  assert.equal(
    await page.locator('.plant-overview').getAttribute('data-transition-probe'),
    'keep',
    'opening a section dialog preserves the existing Overview DOM',
  );
  await settle(page);
  assert.match(page.url(), /\/plants\/p02\/faults\?device=inverter$/);
  assert.equal(await page.locator('.workspace-tab').count(), tabsBeforeSection, 'plant child pages open inside the current tab');
  assert.deepEqual(
    await page.locator('.plants-detail .wd-page-breadcrumb-item').evaluateAll(items => items.map(item => item.textContent.trim())),
    ['Plants', 'Silvio Bräuer'],
    'the route-backed Fault modal keeps the underlying Overview breadcrumb unchanged'
  );
  assert.equal(await page.locator('.fault-warning-modal .fault-warning-view.is-dialog').isVisible(), true);
  assert.equal((await page.locator('.fault-warning-modal .plants-device-dialog-title').textContent()).trim(), 'Fault & warning');
  assert.equal(await page.locator('.fault-warning-event').count() > 0, true, 'Fault & warning renders the actual event history');
  assert.equal(await page.locator('.plants-detail-tabs-host').isVisible(), true, 'the underlying Overview range tabs stay mounted behind the modal');
  const childFaultLayout = await page.evaluate(() => {
    const dialog = document.querySelector('.plants-device-dialog.fault-warning-modal').getBoundingClientRect();
    const faults = document.querySelector('.fault-warning-view.is-dialog').getBoundingClientRect();
    return {
      widthDelta:faults.width-dialog.width,
      heightDelta:dialog.height-faults.height,
      dialogHeight:dialog.height,
      centered:Math.abs((window.innerWidth/2)-(dialog.left+dialog.width/2))
    };
  });
  assert.ok(Math.abs(childFaultLayout.widthDelta) < 1, 'the Fault dialog content fills the modal width');
  assert.ok(childFaultLayout.dialogHeight > 600 && childFaultLayout.heightDelta > 0, 'the Fault modal keeps the split list and detail layout visible');
  assert.ok(childFaultLayout.centered < 1, 'the Fault modal stays centered over the Overview');
  assert.equal(
    await page.locator('.plants-detail .wd-page-breadcrumb-item').nth(1).evaluate(item => item.getBoundingClientRect().left),
    overviewPlantCrumbLeft,
    'the plant name keeps the same starting position while the modal is open'
  );
  assert.equal(await page.locator('.plants-detail-favorite').count(), 1, 'the plant favorite remains available behind the modal');
  await page.locator('.fault-warning-modal .plants-device-dialog-close').click();
  await page.waitForFunction(() => !document.querySelector('.fault-warning-modal'));
  await page.waitForFunction(() => location.pathname === '/plants/p02');
  await settle(page);
  assert.match(page.url(), /\/plants\/p02\?device=inverter$/);
  assert.equal(await page.locator('.plant-overview').isVisible(), true, 'closing the Fault modal returns to the same Overview');
  assert.equal(
    await page.evaluate(() => {
      const current = document.querySelector('.plants-detail .wd-page-breadcrumb-current');
      const favorite = document.querySelector('.plants-detail-favorite');
      return Math.abs(favorite.getBoundingClientRect().left-current.getBoundingClientRect().right) < 8;
    }),
    true,
    'the favorite keeps the same compact spacing after the plant name'
  );
  assert.equal(await page.locator('.plants-detail-tabs-host').isVisible(), true, 'the Overview tabs remain available after dismissal');
  await page.locator('.plant-overview').evaluate(node=>{node.dataset.logTransitionProbe='keep';});
  const logOpenLatency=await page.evaluate(()=>{
    const start=performance.now();
    document.querySelector('.plant-overview-log-section').click();
    return performance.now()-start;
  });
  assert.ok(logOpenLatency<300,`the System log modal responds without a synchronous wait (${logOpenLatency}ms)`);
  await page.waitForFunction(() => location.pathname === '/plants/p02/logs');
  await page.locator('.plant-system-log-modal .plants-device-dialog-title').waitFor({state:'visible'});
  assert.equal(
    await page.locator('.plant-overview').getAttribute('data-log-transition-probe'),
    'keep',
    'the System log modal opens over the existing Overview DOM',
  );
  await page.waitForFunction(() => document.querySelectorAll('.system-log-row').length > 0);
  assert.match(page.url(), /\/plants\/p02\/logs\?device=inverter$/);
  assert.equal((await page.locator('.plant-system-log-modal .plants-device-dialog-title').textContent()).trim(), 'System log');
  await page.locator('.plant-system-log-modal .plants-device-dialog-close').click();
  await page.waitForFunction(() =>
    location.pathname === '/plants/p02' &&
    !document.querySelector('.plant-system-log-modal')
  );
  assert.match(page.url(), /\/plants\/p02\?device=inverter$/);
  await page.locator('.plant-overview').evaluate(node=>{node.dataset.ticketTransitionProbe='keep';});
  const ticketOpenLatency=await page.evaluate(()=>{
    const start=performance.now();
    document.querySelector('.plant-overview-ticket-section .plant-overview-ops-label').click();
    return performance.now()-start;
  });
  assert.ok(ticketOpenLatency<300,`the Service tickets modal responds without a synchronous wait (${ticketOpenLatency}ms)`);
  await page.waitForFunction(() => location.pathname === '/plants/p02/tickets');
  await page.locator('.plant-service-tickets-modal .plants-device-dialog-title').waitFor({state:'visible'});
  assert.equal(
    await page.locator('.plant-overview').getAttribute('data-ticket-transition-probe'),
    'keep',
    'the Service tickets modal opens over the existing Overview DOM',
  );
  assert.equal(
    (await page.locator('.plant-service-tickets-modal .plants-device-dialog-title').textContent()).trim(),
    'Service tickets',
  );
  await page.locator('.plant-service-tickets-modal .plants-device-dialog-close').click();
  await page.waitForFunction(() =>
    location.pathname === '/plants/p02' &&
    !document.querySelector('.plant-service-tickets-modal')
  );
  await settle(page);
  assert.equal(await page.locator('.plant-overview-flow-stage').evaluate(stage => stage.children.length), 0, 'the energy flow interior stays empty until its next design pass');
  assert.equal(await page.locator('.plant-overview-flow .plant-overview-section-title').count(), 0, 'the empty energy flow block has no title');
  assert.equal(await page.locator('.plant-overview-flow-live').count(), 0, 'the empty energy flow block has no header strip');
  const emptyFlowSurface = await page.evaluate(() => {
    const canvas=document.querySelector('.plant-overview-canvas');
    const flow=document.querySelector('.plant-overview-flow');
    const style=getComputedStyle(flow);
    return {
      canvasGradient:getComputedStyle(canvas,'::before').backgroundImage,
      flowGradient:getComputedStyle(flow,'::before').backgroundImage,
      background:style.backgroundColor,
      backgroundImage:style.backgroundImage,
      borders:[style.borderTopWidth,style.borderRightWidth,style.borderBottomWidth,style.borderLeftWidth],
      radius:style.borderRadius,
      shadow:style.boxShadow
    };
  });
  assert.equal(emptyFlowSurface.canvasGradient, 'none', 'the empty main canvas has no background gradient');
  assert.equal(emptyFlowSurface.flowGradient, 'none', 'the empty energy-flow stage has no background gradient');
  assert.equal(emptyFlowSurface.background, 'rgba(0, 0, 0, 0)', 'the empty energy-flow stage is transparent');
  assert.equal(emptyFlowSurface.backgroundImage, 'none', 'the empty energy-flow stage has no surface image');
  assert.deepEqual(emptyFlowSurface.borders, ['0px','0px','0px','0px'], 'the empty energy-flow stage has no frame');
  assert.equal(emptyFlowSurface.radius, '0px', 'the empty energy-flow stage has no rounded frame');
  assert.equal(emptyFlowSurface.shadow, 'none', 'the empty energy-flow stage has no shadow');
  const flowStageGeometry = await page.evaluate(() => {
    const flow = document.querySelector('.plant-overview-flow').getBoundingClientRect();
    const stage = document.querySelector('.plant-overview-flow-stage').getBoundingClientRect();
    return {top:stage.top-flow.top, height:stage.height, flowHeight:flow.height};
  });
  assert.ok(Math.abs(flowStageGeometry.top) < 1 && Math.abs(flowStageGeometry.height-flowStageGeometry.flowHeight) < 1, 'the empty energy-flow stage fills the complete flow area');
  await settle(page);
  const compactAxisLabelCount = await page.locator(
    '.plant-overview-trend-axis-label'
  ).count();
  assert.ok(
    compactAxisLabelCount >= 2 && compactAxisLabelCount <= 6,
    'the live-style chart exposes a bounded adaptive time axis',
  );
  assert.equal(
    await page.locator('.plant-overview-trend-axis').evaluate(axis => getComputedStyle(axis).top),
    '14px',
    'the time labels keep the final optical offset above the lower bound',
  );
  assert.equal(
    await page.locator('.plant-overview-trend-zoom').evaluate(zoom => getComputedStyle(zoom).top),
    '8px',
    'the scale bar and time labels move down as one group',
  );
  assert.equal(
    await page.locator('.plant-overview-trend-plot').evaluate(plot => getComputedStyle(plot).top),
    '7px',
    'the chart shifts down to balance its top and bottom whitespace',
  );
  const timelineContext = await browser.newContext({viewport:{width:1484, height:1261}});
  const timelinePage = await timelineContext.newPage();
  await timelinePage.goto(`${origin}/plants/p02?device=inverter`, {waitUntil:'domcontentloaded'});
  await timelinePage.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await timelinePage.waitForFunction(
    () => document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready',
    null,
    {timeout:60_000}
  );
  await settle(timelinePage);
  const timelineSpacing = await timelinePage.evaluate(() => {
    const chart = document.querySelector('.plant-overview-chart').getBoundingClientRect();
    const plot = document.querySelector('.plant-overview-trend-plot').getBoundingClientRect();
    const zoom = document.querySelector('.plant-overview-trend-zoom').getBoundingClientRect();
    const track = document.querySelector('.plant-overview-trend-zoom-track').getBoundingClientRect();
    const axis = document.querySelector('.plant-overview-trend-axis').getBoundingClientRect();
    return {
      chartToPlot: plot.top - chart.top,
      plotToTrack: track.top - plot.bottom,
      trackToAxis: axis.top - track.bottom,
    };
  });
  await timelineContext.close();
  assert.ok(
    timelineSpacing.chartToPlot >= 6 &&
      timelineSpacing.plotToTrack >= 6 &&
      Math.abs(timelineSpacing.chartToPlot - timelineSpacing.plotToTrack) <= 1,
    `the chart balances its top and bottom whitespace: ${JSON.stringify(timelineSpacing)}`,
  );
  assert.ok(timelineSpacing.trackToAxis >= 4, `the time labels retain a compact gap: ${JSON.stringify(timelineSpacing)}`);
  assert.equal(await page.locator('.plant-overview-trend-metrics-button').isVisible(), true, 'the chart exposes metric selection');
  const chartVisibility = await page.evaluate(() => {
    const chart = document.querySelector('.plant-overview-chart').getBoundingClientRect();
    const plot = document.querySelector('.plant-overview-trend-plot').getBoundingClientRect();
    const grid = document.querySelector('.plant-overview-chart-grid').getBoundingClientRect();
    const gridStroke = getComputedStyle(document.querySelector('.plant-overview-chart-grid')).strokeWidth;
    const lineDisplays=[...document.querySelectorAll('.plant-overview-chart-line')]
      .map(line => getComputedStyle(line).display);
    return {
      gridTop:grid.top-chart.top,
      gridBottom:chart.bottom-grid.bottom,
      gridPlotGap:plot.bottom-grid.bottom,
      gridStroke,
      lineDisplays
    };
  });
  assert.ok(
    chartVisibility.gridTop >= 6 &&
      chartVisibility.gridTop <= 8 &&
      Math.abs(chartVisibility.gridPlotGap) <= 1.5,
    'the trend grid keeps the balanced top inset while filling its plot'
  );
  assert.equal(chartVisibility.gridStroke, '0.6px', 'the chart baseline stays finer than the module separator');
  assert.deepEqual(chartVisibility.lineDisplays, ['inline','inline','inline'], 'all available trend series render by default');
  assert.equal(await page.locator('.plant-overview-trend').evaluate(trend => getComputedStyle(trend).borderTopWidth), '2px');
  assert.equal(
    await page.locator('.plant-overview-trend').evaluate(
      trend => getComputedStyle(trend, '::before').borderTopWidth
    ),
    '1px',
    'module separators use the final 1px full-bleed line',
  );
  const statisticsMaterial=await page.locator('.plant-overview-day-statistics').evaluate(section => {
    const chart=section.querySelector('.plant-overview-stat-chart');
    const self=section.querySelector('.plant-overview-day-view .is-self-powered');
    const sectionStyle=getComputedStyle(section);
    const glow=getComputedStyle(self,'::after');
    const baseGrain=section.querySelector('.plant-overview-chart-wedge-base-grain');
    return {
      optimized:section.classList.contains('is-statistics-optimized'),
      background:sectionStyle.backgroundImage,
      shadow:sectionStyle.boxShadow,
      chartOverlay:getComputedStyle(chart,'::before').content,
      baseGrainFilter:baseGrain?.getAttribute('filter')||'',
      glow:glow.backgroundImage,
      readoutZ:getComputedStyle(section.querySelector('.plant-overview-chart-readout')).zIndex
    };
  });
  assert.equal(statisticsMaterial.optimized, true, 'the current statistics module receives the chart-only material pass');
  assert.equal(statisticsMaterial.background, 'none', 'the statistics module keeps the page background without a new panel fill');
  assert.equal(statisticsMaterial.shadow, 'none', 'the statistics module does not become a raised card');
  assert.equal(statisticsMaterial.chartOverlay, 'none', 'chart material does not create a rectangular overlay around the module');
  assert.match(statisticsMaterial.baseGrainFilter, /plant-self-base-grain-filter/, 'self-powered sector bases receive procedural grain clipped to their shape');
  assert.match(statisticsMaterial.glow, /radial-gradient/, 'self-powered receives a restrained local ambient glow');
  assert.match(statisticsMaterial.glow, /255, 255, 255/, 'the self-powered ambient glow stays strictly neutral');
  assert.equal(statisticsMaterial.readoutZ, '3', 'the unchanged glass readout stays above the chart material overlay');
  const initialChartPath = await page.locator('.plant-overview-chart-line').first().getAttribute('d');
  assert.match(initialChartPath, /C/, 'trend lines use smooth cubic segments instead of hard polyline joints');
  const initialScaleLayouts = await page.locator('.plant-overview-chart-line.is-data').evaluateAll(lines =>
    lines.map(line => ({
      group:line.dataset.scaleGroup,
      min:line.dataset.scaleMin,
      span:line.dataset.scaleSpan,
      center:Number(line.dataset.scaleCenter),
      amplitude:Number(line.dataset.scaleAmplitude)
    }))
  );
  const scaleByGroup = new Map();
  for(const item of initialScaleLayouts){
    assert.ok(item.group);
    assert.ok(Number.isFinite(item.center) && item.center>=0 && item.center<=1);
    assert.ok(Number.isFinite(item.amplitude) && item.amplitude>0 && item.amplitude<=1);
    const scale=`${item.min}:${item.span}`;
    if(!scaleByGroup.has(item.group))scaleByGroup.set(item.group,scale);
    assert.equal(scale,scaleByGroup.get(item.group),'same-unit Inverter lines share one group scale');
  }
  assert.equal(await page.locator('.plant-overview-day-statistics').isVisible(), true, 'inverter opens on the daily statistics view');
  const moduleOrder=await page.evaluate(() => {
    const trend=document.querySelector('.plant-overview-trend').getBoundingClientRect();
    const statistics=document.querySelector('.plant-overview-day-statistics').getBoundingClientRect();
    return {trendTop:trend.top,trendBottom:trend.bottom,statisticsTop:statistics.top};
  });
  assert.ok(
    moduleOrder.trendBottom<=moduleOrder.statisticsTop+1,
    'energy trend appears above statistics at the responsive desktop layout'
  );
  assert.deepEqual(await page.locator('.plant-overview-date-label').allTextContents(), ['Today'], 'the trend keeps its Home date label');
  assert.equal((await page.locator('.plant-statistics-period-label').textContent()).trim(), 'Today', 'statistics opens on the current day');
  assert.equal(await page.locator('.plant-statistics-period-control').evaluate(control => control.getBoundingClientRect().height), 36, 'the statistics period control matches the 36px control rhythm');
  const statisticsPeriodTrigger=page.locator('.plant-statistics-period-trigger');
  await statisticsPeriodTrigger.hover();
  assert.equal(
    await statisticsPeriodTrigger.evaluate(trigger => getComputedStyle(trigger).backgroundColor),
    'rgba(0, 0, 0, 0)',
    'the Today trigger keeps the outer glass control without adding a local grey capsule on hover'
  );
  await page.mouse.move(0,0);
  assert.deepEqual(
    await page.locator('.plant-overview-day-view .plant-overview-day-title').allTextContents(),
    ['Energy', 'Savings', 'Self-powered', 'Current state']
  );
  assert.deepEqual(
    await page.locator('.plant-overview-day-view .plant-overview-stat-chart').evaluateAll(charts => charts.map(chart => ({
      energy:chart.classList.contains('is-energy'),
      savings:chart.classList.contains('is-savings'),
      selfPowered:chart.classList.contains('is-self-powered'),
      current:chart.classList.contains('is-current')
    }))),
    [
      {energy:true,savings:false,selfPowered:false,current:false},
      {energy:false,savings:true,selfPowered:false,current:false},
      {energy:false,savings:false,selfPowered:true,current:false},
      {energy:false,savings:false,selfPowered:false,current:true}
    ],
    'statistics locks one distinct Lupi template per information group'
  );
  assert.equal(await page.locator('.plant-overview-day-view .plant-overview-chart-readout').evaluateAll(nodes => nodes.every(node => getComputedStyle(node).visibility === 'hidden')), true, 'chart values stay hidden until hover or focus');
  assert.equal(await page.locator('.plant-overview-day-view .is-energy .plant-overview-chart-mark').count(), 4, 'F6 renders grid, storage, solar and site groups');
  assert.deepEqual(
    await page.locator('.plant-overview-day-view .is-energy .plant-overview-chart-label').allTextContents(),
    ['Grid','Storage','Solar','Site'],
    'energy separates solar supply and site demand into their own sentence-case groups'
  );
  assert.deepEqual(
    await page.locator('.plant-overview-day-view .is-energy .plant-overview-chart-mark').evaluateAll(groups =>
      groups.map(group => group.querySelectorAll('.plant-overview-chart-energy-value').length)
    ),
    [2,2,1,1],
    'grid and storage keep paired columns while solar and site each keep one directional column'
  );
  assert.equal(
    await page.locator('.plant-overview-day-view .is-energy .plant-overview-chart-mark').evaluateAll(groups =>
      groups.flatMap(group => {
        const exactValues=[...group.querySelector('.plant-overview-stat-hit')
          .getAttribute('aria-label').matchAll(/(\d+\.\d+) kWh/g)]
          .map(match => Number(match[1]));
        return [...group.querySelectorAll('.plant-overview-chart-energy-value')]
          .map((label,index) => Number(label.textContent)===Math.floor(exactValues[index]));
      }).every(Boolean)
    ),
    true,
    'paired energy columns truncate fractional kWh above both series'
  );
  assert.deepEqual(
    await page.locator('.plant-overview-day-view .is-energy .plant-overview-chart-energy-dot').evaluateAll(dots => {
      const find=kind => dots.find(dot => dot.classList.contains(kind));
      return {
        supply:find('is-supply') ? getComputedStyle(find('is-supply')).fill : '',
        demand:find('is-demand') ? getComputedStyle(find('is-demand')).fill : ''
      };
    }),
    {supply:'rgb(240, 239, 235)',demand:'rgb(255, 146, 48)'},
    'energy keeps white supply dots and orange demand dots'
  );
  assert.deepEqual(
    await page.locator('.plant-overview-day-view .is-energy .plant-overview-chart-label').first().evaluate(label =>
      [getComputedStyle(label).fontSize,getComputedStyle(label).fontWeight]
    ),
    ['12px','600'],
    'energy category labels match the adjacent small-text scale'
  );
  assert.equal(
    await page.locator('.plant-overview-day-view .is-energy .plant-overview-chart-energy-value').first().evaluate(label => getComputedStyle(label).fontSize),
    '12px',
    'truncated energy values use the same readable small-text scale'
  );
  const energyLegendRadii=await page.locator('.plant-overview-day-view .is-energy svg > .plant-overview-chart-energy-dot').evaluateAll(dots =>
    dots.map(dot => Number(dot.getAttribute('r')))
  );
  const energyTopRadius=await page.locator('.plant-overview-day-view .is-energy .plant-overview-chart-energy-dot.is-top').first().evaluate(dot =>
    Number(dot.getAttribute('r'))
  );
  assert.ok(
    energyLegendRadii.every(radius => Math.abs(radius-energyLegendRadii[0])<.001)
      && Math.abs(energyLegendRadii[0]-energyTopRadius)<.001
      && energyTopRadius>=3.1,
    'both energy legend markers match the enlarged radius of the tallest data dot'
  );
  assert.deepEqual(
    await page.locator('.plant-overview-day-view .is-energy .plant-overview-chart-energy-legend').first().evaluate(label => ({
      size:getComputedStyle(label).fontSize,
      weight:getComputedStyle(label).fontWeight,
      baseline:label.getAttribute('dominant-baseline')
    })),
    {size:'12px',weight:'600',baseline:'middle'},
    'energy legend labels are larger and vertically centred with their markers'
  );
  assert.ok(
    await page.locator('.plant-overview-day-view .is-energy svg').evaluate(svg => {
      const markers=[...svg.children].filter(node => node.matches('.plant-overview-chart-energy-dot'));
      return [...svg.querySelectorAll('.plant-overview-chart-energy-legend')].every((label,index) => {
        const marker=markers[index].getBoundingClientRect();
        const text=label.getBoundingClientRect();
        return Math.abs(marker.top+marker.height/2-(text.top+text.height/2))<1;
      });
    }),
    true,
    'energy legend text shares the marker centre line within one pixel'
  );
  assert.ok(
    await page.locator('.plant-overview-day-view .is-energy svg').evaluate(svg => {
      const markers=[...svg.children].filter(node => node.matches('.plant-overview-chart-energy-dot'));
      const labels=[...svg.querySelectorAll('.plant-overview-chart-energy-legend')];
      return markers[1].getBoundingClientRect().left-labels[0].getBoundingClientRect().right>=6;
    }),
    'the two energy legend groups keep a deliberate horizontal gap'
  );
  assert.match(
    await page.locator('.plant-overview-day-view .is-energy .plant-overview-chart-energy-dot.is-top').first().evaluate(dot => getComputedStyle(dot).filter),
    /drop-shadow.*drop-shadow/,
    'the energy top marker receives a two-stage outer glow'
  );
  assert.equal(
    await page.locator('.plant-overview-day-view .is-energy .plant-overview-chart-mark').evaluateAll(groups => groups.every(group => {
      const columns=new Map();
      for(const dot of group.querySelectorAll('.plant-overview-chart-energy-dot')){
        const x=dot.getAttribute('cx');
        const items=columns.get(x)||[];
        items.push({y:Number(dot.getAttribute('cy')),r:Number(dot.getAttribute('r'))});
        columns.set(x,items);
      }
      return [...columns.values()].every(items => {
        items.sort((a,b)=>a.y-b.y);
        return items.slice(1).every((dot,index) => dot.y-items[index].y>=dot.r+items[index].r);
      });
    })),
    true,
    'energy dots keep a measurable gap in every paired column'
  );
  assert.ok(
    await page.locator('.plant-overview-day-view .is-energy').evaluate(figure => {
      const figureBox=figure.getBoundingClientRect();
      const legend=figure.querySelector('.plant-overview-chart-energy-legend').getBoundingClientRect();
      return legend.top-figureBox.top<=6;
    }),
    'energy content begins at the top of the available chart strip without letterboxed whitespace'
  );
  assert.ok(
    await page.locator('.plant-overview-day-view .is-energy').evaluate(figure => {
      const title=figure.closest('.plant-overview-day-group').querySelector('.plant-overview-day-title').getBoundingClientRect();
      const legend=figure.querySelector('.plant-overview-chart-energy-legend').getBoundingClientRect();
      const firstGroup=figure.querySelector('.plant-overview-chart-mark');
      const firstDotLeft=Math.min(...[...firstGroup.querySelectorAll('.plant-overview-chart-energy-dot')]
        .map(dot => dot.getBoundingClientRect().left));
      const firstGroupInset=firstDotLeft-title.left;
      return Math.abs(legend.left-title.left)<=9
        && firstGroupInset>=7
        && firstGroupInset<=9;
    }),
    'the energy legend aligns with the module title and the first category keeps an eight-pixel inset'
  );
  assert.equal(await page.locator('.plant-overview-day-view .is-energy .plant-overview-chart-axis').count(), 0, 'energy no longer draws a baseline beneath its categories');
  assert.equal(await page.locator('.plant-overview-day-view .is-savings .plant-overview-chart-mark').count(), 4, 'L3 renders four horizontal savings rows');
  assert.equal(await page.locator('.plant-overview-day-view .is-savings .plant-overview-chart-barcode').count(), 0, 'the vertical barcode field is removed from savings');
  assert.equal(await page.locator('.plant-overview-day-view .is-savings .plant-overview-chart-lollipop-track').count(), 4, 'every savings lollipop has its own light baseline');
  assert.equal(await page.locator('.plant-overview-day-view .is-savings .plant-overview-chart-lollipop-dot').count(), 4, 'L3 marks every savings value with a lollipop dot');
  assert.equal(await page.locator('.plant-overview-day-view .is-savings .plant-overview-chart-lollipop-dot.is-max').count(), 1, 'only the longest savings lollipop uses a solid endpoint');
  assert.equal(
    await page.evaluate(async () => {
      const {createSavingsChart}=await import('/src/pages/plants/statistics-charts.js');
      const figure=createSavingsChart({savings:0});
      figure.style.position='fixed';
      figure.style.left='-10000px';
      document.body.append(figure);
      const solidEndpoints=figure.querySelectorAll('.plant-overview-chart-lollipop-dot.is-max').length;
      figure.remove();
      return solidEndpoints;
    }),
    0,
    'an all-zero savings chart does not promote any endpoint to the solid maximum state'
  );
  assert.equal(
    await page.locator('.plant-overview-day-view .is-savings .plant-overview-chart-lollipop-dot').evaluateAll(dots =>
      dots.every(dot =>
        dot.tagName.toLowerCase()==='svg'
        && getComputedStyle(dot).width === '16px'
        && getComputedStyle(dot).height === '16px'
      )
    ),
    true,
    'all savings endpoints use the enlarged dot size'
  );
  assert.equal(await page.locator('.plant-overview-day-view .is-current .plant-overview-chart-mark').count(), 4, 'current state renders four status rows');
  assert.equal(await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-wedge:not(.is-hover)').count(), 3, 'self-powered renders one radial sector per source');
  assert.equal(await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-wedge-base').count(), 3, 'every self-powered data wedge sits on a pale full-length sector base');
  assert.equal(
    await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-wedge-base').first().evaluate(wedge => {
      const style=getComputedStyle(wedge);
      return style.stroke.includes('plant-self-base-stroke-gradient')
        && Number.parseFloat(style.strokeWidth)>0
        && style.filter!=='none'
        && wedge.getAttribute('d').includes('Q');
    }),
    true,
    'the pale sector bases are rounded with the shared faint glow edge'
  );
  assert.equal(
    await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-wedge:not(.is-hover)').first().evaluate(wedge => {
      const style=getComputedStyle(wedge);
      return style.stroke.includes('plant-self-wedge-stroke-gradient')
        && Number.parseFloat(style.strokeWidth)>0
        && style.filter!=='none'
        && wedge.getAttribute('d').includes('Q');
    }),
    true,
    'self-powered petals use rounded path corners with the shared faint glow edge'
  );
  const sectorStrokeGradients=await page.locator('.plant-overview-day-view .is-self-powered').evaluate(figure => ({
    coordinates:[...figure.querySelectorAll('#plant-self-base-stroke-gradient,#plant-self-wedge-stroke-gradient')]
      .map(gradient => ({
        units:gradient.getAttribute('gradientUnits'),
        x1:gradient.getAttribute('x1'),
        y1:gradient.getAttribute('y1'),
        x2:gradient.getAttribute('x2'),
        y2:gradient.getAttribute('y2')
      })),
    fills:[...figure.querySelectorAll('.plant-overview-chart-wedge-stroke-stop')]
      .filter(stop => stop.classList.contains('is-wedge-bright')||stop.classList.contains('is-wedge-dim'))
      .map(stop => getComputedStyle(stop).stopColor),
    bases:[...figure.querySelectorAll('.plant-overview-chart-wedge-stroke-stop')]
      .filter(stop => stop.classList.contains('is-base-bright')||stop.classList.contains('is-base-dim'))
      .map(stop => getComputedStyle(stop).stopColor)
  }));
  assert.notEqual(sectorStrokeGradients.fills[0], sectorStrokeGradients.fills[1], 'highlighted ring stroke fades from bright to dim');
  assert.notEqual(sectorStrokeGradients.bases[0], sectorStrokeGradients.bases[1], 'base ring stroke uses the same bright-to-dim direction');
  assert.deepEqual(
    sectorStrokeGradients.coordinates,
    [
      {units:'userSpaceOnUse',x1:'79',y1:'2',x2:'191',y2:'114'},
      {units:'userSpaceOnUse',x1:'79',y1:'2',x2:'191',y2:'114'}
    ],
    'both ring stroke gradients share one continuous chart-space coordinate system'
  );
  assert.equal(
    await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-wedge:not(.is-hover)').evaluateAll(wedges =>
      wedges.every(wedge => {
        const share=Number(wedge.dataset.share);
        const radius=Number(wedge.dataset.radius);
        const expected=14+(56-14)*(share/100);
        return Math.abs(radius-expected)<.01 && radius<56;
      })
    ),
    true,
    'data petals use the absolute percentage of the full radial track instead of normalising the largest value to full'
  );
  assert.equal(
    await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-wedge-base.plant-overview-stat-hit').count(),
    3,
    'each complete base sector is the pointer and focus target'
  );
  assert.equal(await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-source-value').count(), 3, 'each self-powered wedge carries its percentage');
  assert.equal(await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-source-name').count(), 3, 'each self-powered wedge carries its source name');
  assert.deepEqual(
    (await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-source-name').allTextContents()).sort(),
    ['Battery','Grid','Solar'],
    'self-powered wedge labels stay sentence case'
  );
  assert.deepEqual(
    await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-source-value').first().evaluate(label => ({
      size:getComputedStyle(label).fontSize,
      weight:getComputedStyle(label).fontWeight
    })),
    {size:'14px',weight:'600'},
    'self-powered percentage labels use the module heading scale'
  );
  assert.deepEqual(
    await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-source-name').first().evaluate(label => ({
      size:getComputedStyle(label).fontSize,
      weight:getComputedStyle(label).fontWeight
    })),
    {size:'11px',weight:'600'},
    'self-powered source names stay readable below the percentage labels'
  );
  assert.equal(
    await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-source-value').first().evaluate(label => getComputedStyle(label).fill),
    await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-source-name').first().evaluate(label => getComputedStyle(label).fill),
    'self-powered external labels share the quieter secondary ink'
  );
  assert.equal(await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-source-label.is-outside').count(), 3, 'all self-powered labels use external callouts');
  assert.equal(await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-callout-line').count(), 3, 'each external label has its own leader line');
  const orderedSelfPowered=await page.evaluate(async () => {
    const {createSelfPoweredChart}=await import('/src/pages/plants/statistics-charts.js');
    const figure=createSelfPoweredChart({selfPowered:0,homeToday:1},{idPrefix:'verify-zero-grid'});
    figure.style.cssText='position:fixed;left:-9999px;top:0;width:220px;height:116px';
    document.body.append(figure);
    const groups=[...figure.querySelectorAll('.plant-overview-chart-mark')].map(group=>{
      const points=group.querySelector('.plant-overview-chart-callout-line').getAttribute('points')
        .trim().split(/\s+/).map(point=>point.split(',').map(Number));
      return {
        source:group.dataset.source,
        value:group.querySelector('.plant-overview-chart-source-value').textContent,
        name:group.querySelector('.plant-overview-chart-source-name').textContent,
        start:points[0],
        label:points[2]
      };
    });
    const lines=[...figure.querySelectorAll('.plant-overview-chart-callout-line')]
      .map(line=>line.getAttribute('points').trim().split(/\s+/).map(point=>point.split(',').map(Number)));
    const cross=(a,b,c)=> (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    const intersects=(a,b,c,d)=>
      cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0;
    let crossings=0;
    for(let first=0;first<lines.length;first+=1){
      for(let second=first+1;second<lines.length;second+=1){
        for(let i=0;i<lines[first].length-1;i+=1){
          for(let j=0;j<lines[second].length-1;j+=1){
            if(intersects(lines[first][i],lines[first][i+1],lines[second][j],lines[second][j+1]))crossings+=1;
          }
        }
      }
    }
    const zeroFigure=createSelfPoweredChart({
      selfPowered:100,
      homeToday:0,
      hasSourceBreakdown:true,
      solarToHomeToday:0,
      batteryToHomeToday:0,
      gridToHomeToday:0
    },{idPrefix:'verify-zero-energy'});
    zeroFigure.style.cssText='position:fixed;left:-9999px;top:0;width:220px;height:116px';
    document.body.append(zeroFigure);
    const zeroLabels=[...zeroFigure.querySelectorAll('.plant-overview-chart-source-value')]
      .map(label=>label.textContent);
    zeroFigure.remove();
    figure.remove();
    return {groups,crossings,zeroLabels};
  });
  assert.deepEqual(
    orderedSelfPowered.groups.map(group=>[group.source,group.name,group.value]),
    [['grid','Grid','100%'],['solar','Solar','0%'],['battery','Battery','0%']],
    'self-powered labels follow the sorted radial slots instead of fixed source ids'
  );
  assert.equal(orderedSelfPowered.crossings,0,'self-powered callout lines do not cross');
  assert.deepEqual(
    orderedSelfPowered.zeroLabels,
    ['0%','0%','0%'],
    'zero source energy renders every self-powered share as 0% instead of assigning the remainder to grid'
  );
  assert.equal(
    await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-callout-line').evaluateAll(lines =>
      lines.every(line => {
        const points=line.getAttribute('points').trim().split(/\s+/).map(point => point.split(',').map(Number));
        const diagonalRise=Math.abs(points[1][1]-points[0][1]);
        const horizontalRun=Math.abs(points[2][0]-points[1][0]);
        return points.length===3
          && Math.abs(points[1][1]-points[2][1])<.01
          && diagonalRise>=3
          && horizontalRun>=12;
      })
    ),
    true,
    'each callout uses a visible diagonal segment followed by a horizontal segment toward its text'
  );
  assert.equal(await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-center-value').count(), 0, 'the radial composition keeps its centre free of text');
  assert.equal(
    new Set(await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-wedge:not(.is-hover)').evaluateAll(wedges => wedges.map(wedge => getComputedStyle(wedge).fill))).size,
    3,
    'self-powered wedges use a separated three-step grey ladder'
  );
  const darkSectorBase=await page.locator('.plant-overview-day-view .is-self-powered').evaluate(figure => ({
    fill:getComputedStyle(figure.querySelector('.plant-overview-chart-wedge-base')).fill,
    stops:[...figure.querySelectorAll('.plant-overview-chart-wedge-base-stop')].map(stop => getComputedStyle(stop).stopColor)
  }));
  assert.match(darkSectorBase.fill, /plant-self-base-gradient/, 'the dark sector base uses the shared radial material gradient');
  assert.notEqual(darkSectorBase.stops[0], darkSectorBase.stops[1], 'the dark sector base carries visible inner-to-outer material falloff');
  assert.equal(await page.locator('.plant-overview-stat-hit').evaluateAll(hits => hits.every(hit => hit.getAttribute('role') === 'img' && hit.getAttribute('aria-label'))), true, 'every chart hotspot exposes an accessible label');
  const statisticsTrackWidths = await page.locator('.plant-overview-day-grid').evaluate(grid =>
    getComputedStyle(grid).gridTemplateColumns.split(' ').map(Number.parseFloat)
  );
  const statisticsGroups = await page.locator('.plant-overview-day-group').evaluateAll(groups => groups.map(group => {
    const groupBox = group.getBoundingClientRect();
    const title = group.querySelector('.plant-overview-day-title');
    const titleBox = title.getBoundingClientRect();
    const body = group.children[group.children.length - 1].getBoundingClientRect();
    const firstRow = group.querySelector('.plant-overview-stat-chart').getBoundingClientRect();
    const style = getComputedStyle(title);
    return {
      x:groupBox.x,
      y:groupBox.y,
      width:groupBox.width,
      height:groupBox.height,
      titleY:titleBox.y,
      bodyY:body.y,
      firstRowY:firstRow.y,
      fontSize:style.fontSize,
      fontWeight:style.fontWeight
    };
  }));
  const spread = values => Math.max(...values) - Math.min(...values);
  const groupingSpread = values => Math.max(...[...new Set(values.map(value => Math.round(value)))]
    .map(key => spread(values.filter(value => Math.round(value) === key))));
  assert.equal(statisticsTrackWidths.length, 4, 'the compact desktop statistics board keeps one four-group row');
  assert.ok(
    Math.abs(statisticsTrackWidths[0]-statisticsTrackWidths[2])<1 &&
      Math.abs(statisticsTrackWidths[1]-statisticsTrackWidths[3])<1,
    'the compact desktop statistics board keeps paired narrow and wide columns',
  );
  assert.ok(
    statisticsTrackWidths[0]<statisticsTrackWidths[1],
    'savings keeps enough width for its lollipop rows at the compact desktop size',
  );
  const compactSelfAlignment=await page.locator('.plant-overview-day-self').evaluate(group => {
    const title=group.querySelector('.plant-overview-day-title').getBoundingClientRect();
    const contentBoxes=[...group.querySelectorAll(
      '.plant-overview-chart-wedge-base,.plant-overview-chart-source-label,.plant-overview-chart-callout-line'
    )].map(node => node.getBoundingClientRect());
    const groupBox=group.getBoundingClientRect();
    return {
      groupLeft:groupBox.left,
      groupRight:groupBox.right,
      titleLeft:title.left,
      contentLeft:Math.min(...contentBoxes.map(box => box.left)),
      contentRight:Math.max(...contentBoxes.map(box => box.right))
    };
  });
  assert.ok(
    Math.abs(compactSelfAlignment.titleLeft-compactSelfAlignment.groupLeft)<2 &&
      compactSelfAlignment.contentLeft>=compactSelfAlignment.groupLeft-1 &&
      compactSelfAlignment.contentRight<=compactSelfAlignment.groupRight+1,
    'the compact self-powered chart fills its four-column group without escaping the title edge'
  );
  assert.ok(spread(statisticsGroups.map(group => group.height)) < 1, 'all statistics groups use equal heights');
  assert.ok(groupingSpread(statisticsGroups.map(group => group.titleY)) < 1, 'statistics titles align inside each responsive row');
  assert.ok(groupingSpread(statisticsGroups.map(group => group.bodyY)) < 1, 'statistics bodies share a baseline inside each responsive row');
  assert.ok(groupingSpread(statisticsGroups.map(group => group.firstRowY)) < 1, 'each statistics group starts its first property row on the same line');
  assert.deepEqual(
    statisticsGroups.map(group => [group.fontSize, group.fontWeight]),
    Array.from({length:4}, () => ['14px', '510']),
    'statistics group titles use one readable shared heading size'
  );
  const statisticsStructure = await page.evaluate(() => {
    const section=document.querySelector('.plant-overview-day-statistics');
    const head=document.querySelector('.plant-overview-stats-head');
    const grid=document.querySelector('.plant-overview-day-grid');
    const sectionTitle=document.querySelector('.plant-overview-stats-title');
    const secondaryInk=document.querySelector(
      '.plant-overview-context-item--weather .plant-overview-context-value'
    );
    const groups=[...document.querySelectorAll('.plant-overview-day-group')];
    const charts=[...document.querySelectorAll('.plant-overview-day-view .plant-overview-stat-chart')];
    return {
      topToHeading:head.getBoundingClientRect().top-section.getBoundingClientRect().top,
      headingToContent:grid.getBoundingClientRect().top-head.getBoundingClientRect().bottom,
      groupTitleColors:[...document.querySelectorAll('.plant-overview-day-view .plant-overview-day-title')].map(title => getComputedStyle(title).color),
      secondaryInkColor:getComputedStyle(secondaryInk).color,
      sectionTitleColor:getComputedStyle(sectionTitle).color,
      groupsFlush:(() => {
        const gridBottom=grid.getBoundingClientRect().bottom;
        return groups.slice(-2).every(group => Math.abs(group.getBoundingClientRect().bottom-gridBottom)<1);
      })(),
      chartsFlush:groups.every(group => {
        const groupBottom=group.getBoundingClientRect().bottom;
        const chart=group.querySelector('.plant-overview-stat-chart').getBoundingClientRect();
        return Math.abs(chart.bottom-groupBottom)<1;
      }),
      chartsShareTop:new Set(charts.slice(0,2).map(chart => Math.round(chart.getBoundingClientRect().top))).size===1
    };
  });
  assert.ok(statisticsStructure.topToHeading>=20, 'statistics keeps deliberate clear space below its top separator');
  assert.ok(statisticsStructure.headingToContent >= 20, 'the Statistics heading and content strip have a deliberate vertical gap');
  assert.equal(
    statisticsStructure.groupTitleColors.every(color => color === statisticsStructure.secondaryInkColor),
    true,
    'statistics group headings use the shared secondary text level'
  );
  assert.notEqual(statisticsStructure.groupTitleColors[0], statisticsStructure.sectionTitleColor, 'statistics group headings stay one level softer than the module title');
  assert.equal(statisticsStructure.groupsFlush, true, 'responsive statistics groups fill the complete content strip');
  assert.equal(statisticsStructure.chartsFlush, true, 'each chart reaches the bottom edge of its statistics group without extra layout whitespace');
  assert.equal(statisticsStructure.chartsShareTop, true, 'the first responsive statistics row shares one chart-area top edge');
  await page.setViewportSize({width:1499,height:1252});
  await settle(page);
  await page.waitForFunction(() =>
    (() => {
      const tracks=getComputedStyle(document.querySelector('.plant-overview-day-grid')).gridTemplateColumns.split(' ').map(Number.parseFloat);
      return tracks.length===7&&tracks[1]>40;
    })()
  );
  const wideStatisticsLayout=await page.locator('.plant-overview-day-grid').evaluate(grid => {
    const groups=[...grid.querySelectorAll('.plant-overview-day-group')]
      .map(group => group.getBoundingClientRect());
    const tracks=getComputedStyle(grid).gridTemplateColumns.split(' ').map(Number.parseFloat);
    return {
      contentTracks:[tracks[0],tracks[2],tracks[4],tracks[6]],
      gapTracks:[tracks[1],tracks[3],tracks[5]],
      widths:groups.map(group => group.width),
      visibleGaps:groups.slice(1).map((group,index) => group.left-groups[index].right)
    };
  });
  assert.ok(
    Math.abs(wideStatisticsLayout.contentTracks[0]-wideStatisticsLayout.contentTracks[2])<1
      &&Math.abs(wideStatisticsLayout.contentTracks[1]-wideStatisticsLayout.contentTracks[3])<1,
    'energy and self-powered share one content width while savings and current state share another'
  );
  assert.ok(
    wideStatisticsLayout.contentTracks[0] < wideStatisticsLayout.contentTracks[1]-8,
    'the paired narrow statistics content stays visibly narrower than the wide content'
  );
  assert.ok(
    Math.max(...wideStatisticsLayout.gapTracks)-Math.min(...wideStatisticsLayout.gapTracks)<1
      &&Math.min(...wideStatisticsLayout.gapTracks)>=32,
    'three equal elastic gutters separate the statistics modules'
  );
  assert.ok(
    Math.abs(wideStatisticsLayout.widths[0]-wideStatisticsLayout.widths[2])<1,
    'energy and self-powered share the same visible content width'
  );
  assert.ok(
    Math.max(...wideStatisticsLayout.visibleGaps)-Math.min(...wideStatisticsLayout.visibleGaps)<1,
    'the three visible gaps between statistics modules remain equal'
  );
  const selfPoweredContentLayout=await page.locator('.plant-overview-day-self').evaluate(group => {
    const grid=group.closest('.plant-overview-day-grid');
    const trackWidths=getComputedStyle(grid).gridTemplateColumns.split(' ').map(Number.parseFloat);
    const groupBox=group.getBoundingClientRect();
    const title=group.querySelector('.plant-overview-day-title').getBoundingClientRect();
    const contentBoxes=[...group.querySelectorAll(
      '.plant-overview-chart-wedge-base,.plant-overview-chart-source-label,.plant-overview-chart-callout-line'
    )].map(node => node.getBoundingClientRect());
    const contentLeft=Math.min(...contentBoxes.map(box => box.left));
    const contentRight=Math.max(...contentBoxes.map(box => box.right));
    return {
      trackWidth:trackWidths[4],
      groupWidth:groupBox.width,
      titleLeft:title.left,
      contentLeft,
      contentRight,
      groupRight:groupBox.right
    };
  });
  assert.ok(
    Math.abs(selfPoweredContentLayout.groupWidth-selfPoweredContentLayout.trackWidth)<1,
    'self-powered content fills its dedicated narrow grid track without leftover side space'
  );
  assert.ok(
    Math.abs(selfPoweredContentLayout.titleLeft-selfPoweredContentLayout.contentLeft)<2,
    'self-powered title aligns with the left edge of its visible chart content'
  );
  assert.ok(
    selfPoweredContentLayout.contentRight<=selfPoweredContentLayout.groupRight+1,
    'self-powered visible chart content stays inside the narrowed group box'
  );
  const wideEnergyHit=page.locator('.plant-overview-day-view .is-energy .plant-overview-stat-hit').first();
  await wideEnergyHit.focus();
  await settle(page);
  const wideEnergyClearance=await page.locator('.plant-overview-day-view .is-energy').evaluate(figure => {
    const readout=figure.querySelector('.plant-overview-chart-readout').getBoundingClientRect();
    const group=figure.querySelector('.plant-overview-chart-mark');
    const topValueTop=Math.min(...[...group.querySelectorAll('.plant-overview-chart-energy-value')]
      .map(label => label.getBoundingClientRect().top));
    return {
      valueGap:topValueTop-readout.bottom,
      groupCenterCovered:group.getBoundingClientRect().left+group.getBoundingClientRect().width/2>=readout.left
        &&group.getBoundingClientRect().left+group.getBoundingClientRect().width/2<=readout.right
    };
  });
  assert.ok(wideEnergyClearance.valueGap>=5, 'the wide-screen energy tooltip stays above the truncated top value');
  assert.equal(wideEnergyClearance.groupCenterCovered, true, 'the wide-screen energy tooltip returns to the selected column group');
  await wideEnergyHit.blur();
  await page.setViewportSize({width:1920,height:1080});
  await settle(page);
  await page.waitForFunction(() =>
    (() => {
      const tracks=getComputedStyle(document.querySelector('.plant-overview-day-grid')).gridTemplateColumns.split(' ').map(Number.parseFloat);
      return tracks.length===7&&tracks[1]>100;
    })()
  );
  const ultraWideStatisticsLayout=await page.locator('.plant-overview-day-grid').evaluate(grid => {
    const groups=[...grid.querySelectorAll('.plant-overview-day-group')]
      .map(group => group.getBoundingClientRect());
    const tracks=getComputedStyle(grid).gridTemplateColumns.split(' ').map(Number.parseFloat);
    return {
      contentTracks:[tracks[0],tracks[2],tracks[4],tracks[6]],
      gapTracks:[tracks[1],tracks[3],tracks[5]],
      visibleGaps:groups.slice(1).map((group,index) => group.left-groups[index].right)
    };
  });
  assert.ok(
    Math.min(...ultraWideStatisticsLayout.gapTracks)>Math.max(...wideStatisticsLayout.gapTracks),
    'statistics gutters expand on ultra-wide screens'
  );
  assert.deepEqual(
    ultraWideStatisticsLayout.contentTracks.map((width,index) => width>wideStatisticsLayout.contentTracks[index]),
    [true,true,true,true],
    'every statistics group grows wider when the viewport expands'
  );
  assert.ok(
    Math.max(...ultraWideStatisticsLayout.visibleGaps)-Math.min(...ultraWideStatisticsLayout.visibleGaps)<1,
    'ultra-wide statistics modules keep all three visible gaps equal'
  );
  await page.setViewportSize({width:1440,height:900});
  await settle(page);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const firstEnergyHit = page.locator('.plant-overview-day-view .is-energy .plant-overview-stat-hit').first();
  await firstEnergyHit.focus();
  const energyReadoutLines=await page.locator('.plant-overview-day-view .is-energy .plant-overview-chart-readout .plant-overview-chart-readout-value').allTextContents();
  assert.equal(energyReadoutLines.length, 2, 'paired energy values render as two lines');
  assert.match(energyReadoutLines[0], /^\d+\.\d kWh supply$/);
  assert.match(energyReadoutLines[1], /^\d+\.\d kWh demand$/);
  const energyReadoutLayout=await page.locator('.plant-overview-day-view .is-energy').evaluate(figure => {
    const readout=figure.querySelector('.plant-overview-chart-readout');
    const group=figure.querySelector('.plant-overview-chart-mark');
    const readoutBox=readout.getBoundingClientRect();
    const groupBox=group.getBoundingClientRect();
    const figureBox=figure.getBoundingClientRect();
    const topDotTop=Math.min(...[...group.querySelectorAll('.plant-overview-chart-energy-dot.is-top')]
      .map(dot => dot.getBoundingClientRect().top));
    const topValueTop=Math.min(...[...group.querySelectorAll('.plant-overview-chart-energy-value')]
      .map(label => label.getBoundingClientRect().top));
    return {
      leftOverflow:Math.max(0,figureBox.left-readoutBox.left),
      rightOverflow:Math.max(0,readoutBox.right-figureBox.right),
      gapAboveColumn:topDotTop-readoutBox.bottom,
      gapAboveTopValue:topValueTop-readoutBox.bottom,
      groupCenterCovered:groupBox.left+groupBox.width/2>=readoutBox.left
        &&groupBox.left+groupBox.width/2<=readoutBox.right
    };
  });
  assert.ok(energyReadoutLayout.leftOverflow<1&&energyReadoutLayout.rightOverflow<1, 'the energy tooltip stays fully inside its module');
  assert.ok(energyReadoutLayout.gapAboveColumn>=5.5, 'the energy tooltip stays above the selected column');
  assert.ok(energyReadoutLayout.gapAboveTopValue>=5.5, 'the energy tooltip stays clear of the truncated top value');
  assert.equal(energyReadoutLayout.groupCenterCovered, true, 'the energy tooltip stays over its selected column group');
  assert.equal(
    await page.locator('.plant-overview-day-view .is-energy .plant-overview-chart-readout-label').evaluate(label => getComputedStyle(label).fontSize),
    '12px',
    'the energy tooltip category uses the standard caption size'
  );
  assert.match(await page.locator('.plant-overview-day-view .is-energy .plant-overview-stat-hit').nth(2).getAttribute('aria-label'), /^Solar: \d+\.\d kWh supply$/, 'solar exposes supply only');
  assert.match(await page.locator('.plant-overview-day-view .is-energy .plant-overview-stat-hit').nth(3).getAttribute('aria-label'), /^Site: \d+\.\d kWh demand$/, 'site exposes demand only');
  assert.equal(await page.locator('.plant-overview-day-view .is-energy .plant-overview-chart-readout').evaluate(node => getComputedStyle(node).visibility), 'visible', 'focused chart readout becomes visible');
  await firstEnergyHit.blur();
  const firstSavingsHit = page.locator('.plant-overview-day-view .is-savings .plant-overview-stat-hit').first();
  await firstSavingsHit.focus();
  const savingsReadout = page.locator('.plant-overview-day-view .is-savings .plant-overview-chart-readout');
  assert.match(await savingsReadout.textContent(), /^kr \d+\.\d{2}$/, 'savings reveals only the amount and unit on focus');
  assert.equal(
    await page.evaluate(() => {
      const rows=[...document.querySelectorAll('.plant-overview-day-view .is-savings .plant-overview-chart-savings-row')];
      return getComputedStyle(rows[0]).borderTopColor===getComputedStyle(rows[1]).borderTopColor;
    }),
    true,
    'savings hover does not brighten the row outline'
  );
  const savingsReadoutMaterial = await savingsReadout.evaluate(readout => {
    const material=readout.querySelector(':scope>.wd-glass-material');
    const fill=material?.querySelector('.wd-glass-fill');
    const firstLine=readout.closest('.plant-overview-stat-chart').querySelector('.plant-overview-chart-lollipop-track').getBoundingClientRect();
    const title=readout.closest('.plant-overview-day-group').querySelector('.plant-overview-day-title').getBoundingClientRect();
    const total=readout.closest('.plant-overview-day-group').querySelector('.plant-overview-day-total').getBoundingClientRect();
    const box=readout.getBoundingClientRect();
    const overlap=(a,b) => Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))
      * Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
    return {
      surface:readout.classList.contains('wd-glass--surface'),
      staticSurface:readout.classList.contains('wd-glass--static'),
      material:Boolean(material),
      backdrop:fill ? getComputedStyle(fill).backdropFilter : 'none',
      background:getComputedStyle(readout).backgroundColor,
      lineGap:box.top>=firstLine.bottom ? box.top-firstLine.bottom : firstLine.top-box.bottom,
      lineCenterDelta:(box.left+box.right)/2-firstLine.left,
      titleOverlap:overlap(box,title),
      totalOverlap:overlap(box,total)
    };
  });
  assert.equal(savingsReadoutMaterial.surface, true, 'savings hover readout uses the shared Glass Surface class');
  assert.equal(savingsReadoutMaterial.staticSurface, true, 'chart tooltips do not inherit interactive glass lift');
  assert.equal(savingsReadoutMaterial.material, true, 'savings hover readout mounts the shared glass material');
  assert.match(savingsReadoutMaterial.backdrop, /blur\(/, 'savings hover readout carries the shared glass blur');
  assert.equal(savingsReadoutMaterial.background, 'rgba(0, 0, 0, 0)', 'savings hover readout has no local opaque fill');
  assert.ok(savingsReadoutMaterial.lineGap >= 5.5, 'savings hover readout keeps the final six-pixel clearance above the plotted lines');
  assert.ok(Math.abs(savingsReadoutMaterial.lineCenterDelta) < 1, 'savings hover readout centres over the plotted line start');
  assert.equal(savingsReadoutMaterial.titleOverlap, 0, 'savings hover readout does not cover the group title');
  assert.equal(savingsReadoutMaterial.totalOverlap, 0, 'savings hover readout does not cover the total value');
  await firstSavingsHit.blur();
  assert.equal(
    await page.locator('.plant-overview-day-view .is-savings .plant-overview-chart-savings-row').count(),
    4,
    'the Figma savings component renders four pill-shaped row containers'
  );
  assert.equal(
    await page.locator('.plant-overview-day-view .is-savings .plant-overview-chart-savings-row').evaluateAll(rows =>
      rows.every(row => getComputedStyle(row).borderRadius === '999px')
    ),
    true,
    'savings row containers use a full pill radius'
  );
  assert.equal(
    await page.locator('.plant-overview-day-view .is-savings .plant-overview-chart-savings-row').first().evaluate(row => {
      const style=getComputedStyle(row);
      return style.borderTopWidth==='2px'
        && style.borderTopStyle==='solid'
        && style.borderTopColor!=='rgba(0, 0, 0, 0)'
        && style.borderTopColor!=='transparent';
    }),
    true,
    'savings row outlines are visibly thicker than a hairline'
  );
  assert.deepEqual(
    await page.locator('.plant-overview-day-view .is-savings .plant-overview-chart-label.is-row-label').allTextContents(),
    ['iStorage > home','iStorage > Grid','Solar > home','Solar > grid'],
    'savings labels match the updated Figma copy'
  );
  const savingsLabels = await page.locator('.plant-overview-day-view .is-savings .plant-overview-chart-label.is-row-label').evaluateAll(labels => labels.map(label => {
      const style=getComputedStyle(label);
      const row=label.closest('.plant-overview-chart-savings-row');
      const track=label.parentElement.querySelector('.plant-overview-chart-lollipop-track');
      const labelBox=label.getBoundingClientRect();
      const rowBox=row.getBoundingClientRect();
      const trackBox=track.getBoundingClientRect();
      return {
        fontSize:style.fontSize,
        fontWeight:style.fontWeight,
        letterSpacing:parseFloat(style.letterSpacing)||0,
        insideRow:labelBox.left>rowBox.left&&labelBox.right<rowBox.right,
        rowCenter:rowBox.top+rowBox.height/2,
        trackCenter:trackBox.top+trackBox.height/2,
        centerDelta:(labelBox.top+labelBox.height/2)
          -trackBox.top-trackBox.height/2
      };
    }));
  assert.ok(
    savingsLabels.every(label =>
      label.fontSize === '12px' &&
      label.fontWeight === '400' &&
      label.letterSpacing === 0 &&
      label.insideRow &&
      Math.abs(label.centerDelta) <= 1
    ),
    `savings labels stay inside their row pills and share the track centre line: ${JSON.stringify(savingsLabels)}`
  );
  assert.ok(
    await page.evaluate(() => {
      const rows=[...document.querySelectorAll('.plant-overview-day-view .is-savings .plant-overview-chart-savings-row')]
        .map(row => row.getBoundingClientRect());
      const labels=[...document.querySelectorAll('.plant-overview-day-view .is-savings .plant-overview-chart-label.is-row-label')]
        .map(label => label.getBoundingClientRect());
      return labels.every((label,index) => label.left-rows[index].left>=6);
    }),
    'savings labels keep a consistent inset from the row outline'
  );
  const savingsTotalEdge = await page.evaluate(() => {
      const total=document.querySelector('.plant-overview-day-savings .plant-overview-day-total').getBoundingClientRect();
      const row=document.querySelector('.plant-overview-day-view .is-savings .plant-overview-chart-savings-row').getBoundingClientRect();
      return {totalRight:total.right,rowRight:row.right,delta:total.right-row.right};
    });
  assert.ok(
    Math.abs(savingsTotalEdge.delta)<1,
    `the savings total aligns with the row container right edge: ${JSON.stringify(savingsTotalEdge)}`
  );
  assert.match(
    (await page.locator('.plant-overview-day-savings .plant-overview-day-total').textContent()).trim(),
    /^total: kr \d+\.\d{2}$/,
    'the savings total uses the updated Figma label'
  );
  assert.equal(
    await page.locator('.plant-overview-day-savings').evaluate(group => {
      const title=getComputedStyle(group.querySelector('.plant-overview-day-title')).color;
      const total=getComputedStyle(group.querySelector('.plant-overview-day-total')).color;
      return title===total;
    }),
    true,
    'Savings title and total share the same secondary text level'
  );
  assert.equal(await page.locator('.plant-overview-day-view .is-savings .plant-overview-chart-lollipop-start').count(), 4, 'each savings row has a start knob');
  assert.equal(
    await page.locator('.plant-overview-day-view .is-savings .plant-overview-chart-lollipop-start circle').first().evaluate(circle =>
      getComputedStyle(circle).fill
    ),
    'rgb(166, 166, 166)',
    'the dark-theme start knob stays one clear step brighter than the track'
  );
  const savingsTrackStyle=await page.locator('.plant-overview-day-view .is-savings .plant-overview-chart-lollipop-track').first().evaluate(track => ({
      height:getComputedStyle(track).height,
      radius:getComputedStyle(track).borderRadius,
      minWidth:getComputedStyle(track).minWidth,
      background:getComputedStyle(track).backgroundImage
    }));
  assert.deepEqual(
    {
      height:savingsTrackStyle.height,
      radius:savingsTrackStyle.radius,
      minWidth:savingsTrackStyle.minWidth
    },
    {height:'16px',radius:'999px 0px 0px 999px',minWidth:'26px'},
    'savings tracks use the heavier Figma bar weight'
  );
  assert.match(
    savingsTrackStyle.background,
    /data:image\/svg\+xml.*linear-gradient/,
    'savings tracks combine frosted grain with a visible gradient'
  );
  assert.ok(
    await page.evaluate(() => {
      const lane=[...document.querySelectorAll('.plant-overview-day-view .is-savings .plant-overview-chart-savings-lane')].at(-1);
      const track=lane.querySelector('.plant-overview-chart-lollipop-track');
      const trackBox=track.getBoundingClientRect();
      const start=track.querySelector('.plant-overview-chart-lollipop-start').getBoundingClientRect();
      const dot=track.querySelector('.plant-overview-chart-lollipop-dot').getBoundingClientRect();
      return dot.left-start.right>=3 && trackBox.width>=24;
    }),
    'the shortest lollipop keeps a non-collapsed minimum span with the endpoints close together'
  );
  assert.equal(
    await page.locator('.plant-overview-day-view .is-savings .plant-overview-chart-savings-lane').first().evaluate(lane => {
      const track=lane.querySelector('.plant-overview-chart-lollipop-track');
      const start=lane.querySelector('.plant-overview-chart-lollipop-start');
      const end=lane.querySelector('.plant-overview-chart-lollipop-dot');
      const trackStyle=getComputedStyle(track);
      const startStyle=getComputedStyle(start);
      const endStyle=getComputedStyle(end);
      const trackBox=track.getBoundingClientRect();
      const startBox=start.getBoundingClientRect();
      const endBox=end.getBoundingClientRect();
      const trackCenter=trackBox.top+trackBox.height/2;
      return trackStyle.height==='16px'
        && startStyle.width==='12px'
        && startStyle.height==='12px'
        && endStyle.width==='16px'
        && endStyle.height==='16px'
        && startBox.left>trackBox.left
        && startBox.right<trackBox.left+trackBox.height
        && startBox.top>trackBox.top
        && startBox.bottom<trackBox.bottom
        && Math.abs(startBox.top+startBox.height/2-trackCenter)<1
        && Math.abs(endBox.top+endBox.height/2-trackCenter)<1;
    }),
    true,
    'the left marker sits inside the bar while the right endpoint matches the bar height'
  );
  assert.equal(
    await page.locator('.plant-overview-day-view .is-savings .plant-overview-chart-lollipop-dot').nth(1).evaluate(dot => {
      const probe=document.createElement('span');
      probe.style.background='var(--chart-savings-hole)';
      dot.closest('.plant-overview-stat-chart').append(probe);
      const expected=getComputedStyle(probe).backgroundColor;
      probe.remove();
      const circle=dot.querySelector('circle');
      const style=getComputedStyle(circle);
      const track=getComputedStyle(dot.parentElement);
      return style.fill===expected
        && style.fill===track.backgroundColor
        && style.stroke!=='none'
        && style.strokeWidth==='2px'
        && getComputedStyle(dot).boxShadow==='none';
    }),
    true,
    'hollow savings endpoints use a vector inner ring without shadows and the configured fill'
  );
  assert.equal(
    await page.evaluate(() => {
      const rows=[...document.querySelectorAll('.plant-overview-day-view .is-savings .plant-overview-chart-savings-row')];
      return rows.every(row => [...row.querySelectorAll('.plant-overview-chart-lollipop-dot')]
        .every(dot => getComputedStyle(dot).boxShadow==='none'));
    }),
    true,
    'every savings endpoint keeps shadows and projections disabled'
  );
  assert.ok(
    await page.evaluate(() => {
      const row=document.querySelector('.plant-overview-day-view .is-savings .plant-overview-chart-savings-row');
      const track=row.querySelector('.plant-overview-chart-lollipop-track');
      const dot=row.querySelector('.plant-overview-chart-lollipop-dot.is-max');
      const rowBox=row.getBoundingClientRect();
      const trackBox=track.getBoundingClientRect();
      const dotBox=dot.getBoundingClientRect();
      const verticalGap=(trackBox.top-rowBox.top+rowBox.bottom-trackBox.bottom)/2;
      const horizontalGap=rowBox.right-dotBox.right;
      return Math.abs(horizontalGap-verticalGap)<=1;
    }),
    'the maximum endpoint keeps the same clearance from the right edge as the track does vertically'
  );
  assert.equal(
    await page.locator('.plant-overview-day-view .is-savings .plant-overview-chart-mark').evaluateAll(groups => groups.every(group => {
      const track=group.querySelector('.plant-overview-chart-lollipop-track');
      const width=parseFloat(track.style.getPropertyValue('--plant-savings-width'));
      return Math.abs(width/100-Number(group.dataset.ratio))<.001;
    })),
    true,
    'savings track lengths remain proportional to their actual kr values'
  );
  const firstSelfHit = page.locator('.plant-overview-day-view .is-self-powered .plant-overview-stat-hit').first();
  await firstSelfHit.focus();
  assert.match(await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-readout').textContent(), /^\d+\.\d kWh$/, 'self-powered reveals only the energy value and unit on focus');
  assert.equal(
    await firstSelfHit.evaluate(hit => hit.closest('.plant-overview-chart-mark').classList.contains('is-source-active')),
    true,
    'focus activates only the hit source band'
  );
  assert.equal(
    await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-mark.is-source-active .plant-overview-chart-wedge.is-hover').evaluateAll(wedges =>
      wedges.every(wedge => wedge.getAnimations().some(animation => {
        const timing=animation.effect?.getComputedTiming();
        return timing?.duration===240 && animation.effect?.getTiming().easing.includes('cubic-bezier');
      }))
    ),
    true,
    'source tick emphasis eases in with the shared hover motion'
  );
  await page.waitForTimeout(260);
  assert.equal(
    await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-mark.is-source-active .plant-overview-chart-wedge.is-hover').evaluateAll(wedges =>
      wedges.length===1 && wedges.every(wedge => getComputedStyle(wedge).opacity === '1')
    ),
    true,
    'the active source reveals its slightly enlarged wedge'
  );
  const selfReadout = page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-readout');
  assert.match(await selfReadout.textContent(), /^\d+\.\d kWh$/, 'self-powered tooltip contains only the energy value and unit');
  assert.equal(
    await selfReadout.evaluate(readout => {
      const material=readout.querySelector(':scope>.wd-glass-material');
      return readout.classList.contains('wd-glass--surface')
        && readout.classList.contains('wd-glass--static')
        && Boolean(material);
    }),
    true,
    'the self-powered hover tooltip reuses the shared static Glass Surface'
  );
  const selfTooltipClearance = await page.evaluate(() => {
    const readout=document.querySelector('.plant-overview-day-view .is-self-powered .plant-overview-chart-readout').getBoundingClientRect();
    const wedges=[...document.querySelectorAll('.plant-overview-day-view .is-self-powered .plant-overview-chart-wedge:not(.is-hover)')]
      .map(wedge => wedge.getBoundingClientRect());
    const labels=[...document.querySelectorAll('.plant-overview-day-view .is-self-powered .plant-overview-chart-source-label')]
      .map(label => label.getBoundingClientRect());
    const overlap=(a,b) => Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))
      *Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
    return wedges.every(wedge => overlap(readout,wedge)===0)
      && labels.every(label => overlap(readout,label)===0);
  });
  assert.equal(selfTooltipClearance, true, 'the self-powered tooltip stays clear of every radial wedge and external label');
  await firstSelfHit.blur();
  assert.equal(
    await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-mark.is-source-active').count(),
    0,
    'blur clears the active source band'
  );
  const selfSectorPoint = await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-stat-hit').first().evaluate(hit => {
    const svg=hit.ownerSVGElement;
    const angle=(-30)*Math.PI/180;
    const point=svg.createSVGPoint();
    point.x=135+Math.cos(angle)*50;
    point.y=58+Math.sin(angle)*50;
    const screen=point.matrixTransform(svg.getScreenCTM());
    return {x:screen.x,y:screen.y};
  });
  await page.mouse.move(selfSectorPoint.x,selfSectorPoint.y);
  await page.waitForTimeout(80);
  assert.equal(
    await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-mark.is-source-active').count(),
    1,
    'pointer hover activates the matching source band'
  );
  const pointerTooltip = await selfReadout.boundingBox();
  assert.ok(
    Math.abs(pointerTooltip.x+pointerTooltip.width/2-selfSectorPoint.x)<4
      && pointerTooltip.y+pointerTooltip.height<=selfSectorPoint.y-6,
    'the self-powered tooltip sits above and follows the pointer'
  );
  const firstTooltipPosition = await selfReadout.evaluate(readout => ({
    left:readout.style.getPropertyValue("--plant-self-tooltip-left"),
    top:readout.style.getPropertyValue("--plant-self-tooltip-top")
  }));
  await page.mouse.move(selfSectorPoint.x+12,selfSectorPoint.y+6);
  await page.waitForTimeout(80);
  const secondTooltipPosition = await selfReadout.evaluate(readout => ({
    left:readout.style.getPropertyValue("--plant-self-tooltip-left"),
    top:readout.style.getPropertyValue("--plant-self-tooltip-top")
  }));
  assert.notDeepEqual(secondTooltipPosition, firstTooltipPosition, 'pointer movement updates the tooltip position');
  await page.mouse.move(0,0);
  assert.equal(
    await page.locator('.plant-overview-day-view .is-self-powered .plant-overview-chart-mark.is-source-active').count(),
    0,
    'pointer leave clears the active source band'
  );
  assert.deepEqual(
    await page.locator('.plant-overview-day-view .is-current .plant-current-state-name').allTextContents(),
    ['Battery','Grid','Home','Solar'],
    'current state keeps four directly readable row labels'
  );
  const currentStateLabels = await page.locator('.plant-overview-day-view .is-current .plant-overview-chart-state').allTextContents();
  assert.equal(currentStateLabels.length, 4, 'current state renders four operating labels');
  assert.ok(
    currentStateLabels.every(label => /^(Charging|Discharging|Standby|Importing|Exporting|Using|Generating)$/.test(label)),
    'current state labels stay sentence-case readable text'
  );
  assert.equal(await page.locator('.plant-overview-day-view .is-current .plant-overview-chart-value').count(), 4, 'current state keeps one visible power value per operating row');
  assert.deepEqual(
    await page.evaluate(async () => {
      const {createCurrentStateChart}=await import('/src/pages/plants/statistics-charts.js');
      const figure=createCurrentStateChart({
        batteryRate:-0.01,
        grid:-0.01,
        home:0,
        solar:0
      });
      figure.style.position='fixed';
      figure.style.left='-10000px';
      document.body.append(figure);
      const values=[...figure.querySelectorAll('.plant-overview-chart-value')].map(node => node.textContent);
      figure.remove();
      return values;
    }),
    ['0.0 kW','0.0 kW','0.0 kW','0.0 kW'],
    'current-state values never render a negative zero'
  );
  assert.equal(await page.locator('.plant-overview-day-view .is-current .plant-overview-stat-hit').count(), 0, 'current state no longer depends on chart hotspots or hover values');
  assert.equal(await page.locator('.plant-overview-day-view .is-current svg').count(), 0, 'current state uses a readable status-list treatment instead of a chart');
  assert.deepEqual(
    await page.locator('.plant-overview-day-view .is-current .plant-current-state-pill').first().evaluate(pill => {
      const style=getComputedStyle(pill);
      return [style.fontSize,style.fontWeight];
    }),
    ['12px','400'],
    'current-state pills keep readable shared label scale'
  );
  const currentPillStyles = await page.locator('.plant-overview-day-view .is-current .plant-current-state-pill').evaluateAll(pills => pills.map(pill => ({
      background:getComputedStyle(pill).backgroundColor,
      color:getComputedStyle(pill).color
    })));
  assert.equal(
    currentPillStyles.every(pill => pill.background !== 'rgba(0, 0, 0, 0)' && new Set([pill.background]).size === 1),
    true,
    'current state keeps four filled status pills'
  );
  assert.equal(new Set(currentPillStyles.map(pill => pill.background)).size, 4, 'each current-state source keeps a distinct pill tone');
  assert.equal(currentPillStyles.every(pill => pill.color === 'rgb(255, 255, 255)'), true, 'current-state pill text remains white');
  const currentPillMaterials=await page.locator('.plant-overview-day-view .is-current .plant-current-state-pill').evaluateAll(pills => pills.map(pill => ({
    backgroundImage:getComputedStyle(pill).backgroundImage,
    shadow:getComputedStyle(pill).boxShadow,
    border:getComputedStyle(pill).borderTopWidth
  })));
  assert.equal(
    currentPillMaterials.every(pill =>
      /data:image\/svg\+xml.*linear-gradient\(90deg/.test(pill.backgroundImage)
      &&pill.shadow==='none'
      &&pill.border==='0px'
    ),
    true,
    'current-state pills carry frosted grain and a broad left-to-right sheen without outlines or shadows'
  );
  assert.equal(
    await page.locator('.plant-overview-day-view .is-current .plant-current-state-pill').evaluateAll(pills => {
      const channels=value => {
        const numbers=value.match(/[\d.]+/g)?.slice(0,3).map(Number)||[0,0,0];
        return value.startsWith('color(srgb')?numbers:numbers.map(number => number/255);
      };
      const luminance=value => {
        const [red,green,blue]=channels(value).map(channel =>
          channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4
        );
        return .2126*red+.7152*green+.0722*blue;
      };
      return pills.every(pill => {
        const style=getComputedStyle(pill);
        const foreground=luminance(style.color);
        const background=luminance(style.backgroundColor);
        return (Math.max(foreground,background)+.05)/(Math.min(foreground,background)+.05)>=4.5;
      });
    }),
    true,
    'current-state pill text keeps at least 4.5:1 contrast across all four monochrome tones'
  );
  assert.equal(
    await page.locator('.plant-overview-day-view .is-current .plant-current-state-list').evaluate(list => getComputedStyle(list).paddingTop),
    '8px',
    'current-state rows keep optical top breathing room aligned with the adjacent statistics'
  );
  assert.equal(
    await page.evaluate(() => {
      const strokes=[...document.querySelectorAll('.plant-overview-chart-rung')];
      const savingsTracks=[...document.querySelectorAll('.plant-overview-chart-lollipop-track')];
      return strokes.every(mark => parseFloat(getComputedStyle(mark).strokeWidth) >= 1.8)
        && savingsTracks.every(track => parseFloat(getComputedStyle(track).height) >= 4);
    }),
    true,
    'statistics marks remain visually substantial instead of hairline strokes'
  );
  assert.ok(
    await page.locator('.plant-overview-day-view .plant-overview-stat-chart').evaluateAll(charts => charts.every(chart => {
      const strokes=[...chart.querySelectorAll('line,path,rect')]
        .map(node => getComputedStyle(node).stroke)
        .filter(value => value && value !== 'none');
      return strokes.every(stroke => {
        const channels=stroke.match(/\d+(?:\.\d+)?/g);
        if(!channels)return true;
        const rgb=channels.slice(0,3).map(Number);
        return rgb.length<3||Math.max(...rgb)-Math.min(...rgb)<=8;
      });
    })),
    true,
    'Mono statistics charts contain no chromatic stroke'
  );
  assert.deepEqual(
    await page.locator('.plant-overview-chart-line.is-data').evaluateAll(lines =>
      lines.map(line => line.getAttribute('data-label'))
    ),
    ['Solar', 'Home use', 'Grid exchange'],
    'the chart opens with the device default series'
  );
  assert.equal(await page.locator('.plant-overview-trend-legend-item:visible').count(), 0, 'the title-side parameter strip is removed');
  assert.equal(await page.locator('.plant-overview-trend-title-group:visible').count(), 0, 'the redundant Energy trend title row is removed');
  assert.equal(await page.locator('.plant-overview-trend-source').count(), 0, 'the system/time source label is removed');
  assert.equal(await page.locator('.plant-overview-trend-status').count(), 0, 'the hidden status sentence is removed');
  const loadingControlVisibility = await page.locator('.plant-overview-trend').evaluate(element => {
    const previousState = element.dataset.trendState;
    element.dataset.trendState = 'loading';
    const visibility = [
      getComputedStyle(element.querySelector('.plant-overview-trend-zoom')).visibility,
      getComputedStyle(element.querySelector('.plant-overview-trend-axis')).visibility,
    ];
    element.dataset.trendState = previousState;
    return visibility;
  });
  assert.deepEqual(loadingControlVisibility, ['hidden', 'hidden'], 'the loading skeleton does not show a premature timeline');
  assert.equal(await page.locator('.plant-overview-trend-zoom-handle').count(), 2, 'the chart keeps an interactive timeline zoom bar');
  assert.deepEqual(
    await page.locator('.plant-overview-trend-zoom-handle').evaluateAll(handles => handles.map(handle => ({
      tag: handle.tagName,
      glass: handle.classList.contains('wd-glass'),
      width: handle.getBoundingClientRect().width,
      height: handle.getBoundingClientRect().height
    }))),
    [
      {tag:'BUTTON', glass:true, width:16, height:16},
      {tag:'BUTTON', glass:true, width:16, height:16}
    ],
    'timeline handles reuse the 16px neutral glass range-control treatment',
  );
  const zoomTrack = page.locator('.plant-overview-trend-zoom-track');
  assert.equal(
    await zoomTrack.evaluate(track => getComputedStyle(track, '::before').height),
    '4px',
    'the timeline starts with the compact SOC-style rail',
  );
  await page.locator('.plant-overview-trend-zoom-handle.is-end').hover();
  await page.waitForFunction(() => document.querySelector('.plant-overview-trend-zoom-tooltip')?.classList.contains('is-visible'));
  assert.match(
    await page.locator('.plant-overview-trend-zoom-tooltip-text').textContent(),
    /^(Start|End) /,
    'the range handle exposes a following Glass tooltip',
  );
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.plant-overview-trend-zoom-track'), '::before').height === '8px');
  const zoomTrackMotion = await zoomTrack.evaluate(track => {
    const style = getComputedStyle(track, '::before');
    return {
      duration:style.transitionDuration,
      easing:style.transitionTimingFunction,
    };
  });
  assert.match(zoomTrackMotion.duration, /0\.36s/, 'range growth uses the shared slower hover duration');
  assert.equal(zoomTrackMotion.easing, 'cubic-bezier(0.4, 0, 0.2, 1)', 'range growth uses shared ease-in-out');
  const zoomFillColor = await page.locator('.plant-overview-trend-zoom-window').evaluate(fill => {
    const value = getComputedStyle(fill).backgroundColor;
    const match = value.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/);
    return {value, neutral:Boolean(match && new Set(match.slice(1,4)).size === 1)};
  });
  assert.equal(zoomFillColor.neutral, true, 'the selected timeline range is neutral grey, not blue');
  await page.mouse.move(0, 0);
  assert.equal(
    await page.locator('.plant-overview-trend-metrics-label').textContent(),
    'Metrics',
    'the metric trigger does not expose a series count'
  );
  assert.equal(await page.locator('.plant-overview-trend-metrics-chevron').count(), 1, 'the metric trigger shows a popover chevron');
  const metricHeaderGeometry = await page.evaluate(() => {
    const trend = document.querySelector('.plant-overview-trend').getBoundingClientRect();
    const button = document.querySelector('.plant-overview-trend-metrics-button').getBoundingClientRect();
    const exportButton = document.querySelector('.plant-overview-trend-export');
    const fullscreenButton = document.querySelector('.plant-overview-trend-fullscreen');
    return {
      leftGap: button.left - trend.left,
      exportIcon: exportButton.querySelector('.plant-overview-trend-action-icon').getBoundingClientRect().width,
      fullscreenIcon: fullscreenButton.querySelector('.plant-overview-trend-action-icon').getBoundingClientRect().width
    };
  });
  assert.ok(metricHeaderGeometry.leftGap >= 0 && metricHeaderGeometry.leftGap < 2, 'Metrics starts at the left edge of the trend section');
  assert.equal(metricHeaderGeometry.exportIcon, 20, 'the download glyph is enlarged to its correct optical size');
  assert.equal(metricHeaderGeometry.fullscreenIcon, 13, 'the fullscreen glyph is reduced to its correct optical size');
  await page.locator('.plant-overview-trend-metrics-button').click();
  const trendMenu = page.getByRole('dialog', {name: 'Trend metrics'});
  await trendMenu.waitFor({state: 'visible'});
  const metricMenuStructure = await trendMenu.evaluate(menu => {
    const viewport = menu.querySelector('.plant-trend-menu-viewport');
    const selected = menu.querySelector('.plant-trend-metric-row.is-selected');
    const selectedStyle = getComputedStyle(selected);
    const selectedTabStyle = getComputedStyle(
      document.querySelector('.plants-detail-tab[aria-current="page"]'),
    );
    const selectedLabel = selected.querySelector('.plant-trend-metric-label');
    const selectedLabelRect = selectedLabel.getBoundingClientRect();
    const selectedRect = selected.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    const firstCardRect = menu.querySelector('.plant-trend-group').getBoundingClientRect();
    const actionsRect = menu.querySelector('.plant-trend-menu-actions').getBoundingClientRect();
    const clearRect = menu.querySelector('.plant-trend-menu-action').getBoundingClientRect();
    const triggerRect = document.querySelector('.plant-overview-trend-metrics-button').getBoundingClientRect();
    const workspaceRect = document.querySelector('#home-workspace-panel').getBoundingClientRect();
    for (const row of menu.querySelectorAll('.plant-trend-metric-row')) {
      if (row.children.length !== 1 || !row.querySelector('.plant-trend-metric-label')) {
        return {invalidRow:true};
      }
    }
    return {
      invalidRow:false,
      swatches:menu.querySelectorAll('.plant-trend-swatch').length,
      units:menu.querySelectorAll('.plant-trend-metric-unit').length,
      nativeScrollbar:getComputedStyle(viewport).scrollbarWidth,
      rails:menu.querySelectorAll('.wd-scroll-feedback').length,
      selectedBackground:selectedStyle.backgroundColor,
      selectedColor:selectedStyle.color,
      selectedShadow:selectedStyle.boxShadow,
      selectedTabBackground:selectedTabStyle.backgroundColor,
      selectedTabColor:selectedTabStyle.color,
      selectedTabShadow:selectedTabStyle.boxShadow,
      labelCenterDelta:Math.abs(
        selectedLabelRect.left + selectedLabelRect.width / 2 -
        (selectedRect.left + selectedRect.width / 2)
      ),
      actionCounts:[...menu.querySelectorAll('.plant-trend-menu-action')].map(button => ({
        glass:button.classList.contains('wd-glass'),
        material:button.querySelectorAll(':scope>.wd-glass-material').length,
        height:button.offsetHeight
      })),
      actionsGap:getComputedStyle(menu.querySelector('.plant-trend-menu-actions')).gap,
      columnCount:getComputedStyle(menu.querySelector('.plant-trend-menu-content'))
        .gridTemplateColumns.split(' ').filter(Boolean).length,
      cardPadding:getComputedStyle(menu.querySelector('.plant-trend-group')).padding,
      cardHeadGap:getComputedStyle(menu.querySelector('.plant-trend-group-head')).marginBottom,
      cardBodyGap:getComputedStyle(menu.querySelector('.plant-trend-group-body')).gap,
      cardHeights:[...menu.querySelectorAll('.plant-trend-group')].map(group => group.offsetHeight),
      menuWidth:menu.offsetWidth,
      menuLeft:menuRect.left,
      triggerLeft:triggerRect.left,
      workspaceLeft:workspaceRect.left,
      firstCardLeft:firstCardRect.left,
      clearButtonLeft:clearRect.left,
      actionsLeft:actionsRect.left,
      groupIcons:[...menu.querySelectorAll('.plant-trend-group-icon')].map(icon =>
        icon.style.getPropertyValue('--icon-mask')
      ),
      groupIconBackgrounds:[...menu.querySelectorAll('.plant-trend-group-icon')].map(icon =>
        getComputedStyle(icon).backgroundColor
      ),
      rowTypography:(() => {
        const label=menu.querySelector('.plant-trend-metric-label');
        return {
          size:getComputedStyle(label).fontSize,
          weight:getComputedStyle(label).fontWeight,
        };
      })(),
    };
  });
  assert.equal(metricMenuStructure.invalidRow, false, 'metric rows render one centered text label without a leading swatch');
  assert.equal(metricMenuStructure.swatches, 0, 'the Metrics menu does not repeat series colors before row labels');
  assert.equal(metricMenuStructure.units, 0, 'the Metrics menu follows the online alias-only row layout');
  assert.equal(metricMenuStructure.nativeScrollbar, 'none', 'the Metrics viewport hides the native scrollbar');
  assert.equal(metricMenuStructure.rails, 1, 'the Metrics viewport exposes only the shared scroll rail');
  assert.deepEqual(
    [
      metricMenuStructure.selectedBackground,
      metricMenuStructure.selectedColor,
      metricMenuStructure.selectedShadow,
    ],
    [
      metricMenuStructure.selectedTabBackground,
      metricMenuStructure.selectedTabColor,
      metricMenuStructure.selectedTabShadow,
    ],
    'selected metric rows reuse the exact selected page-tab surface, ink and inset outline',
  );
  assert.ok(metricMenuStructure.labelCenterDelta <= 1, 'metric text is centered on the online row alignment');
  assert.deepEqual(metricMenuStructure.actionCounts.map(item => item.glass), [true, true]);
  assert.deepEqual(metricMenuStructure.actionCounts.map(item => item.material), [1, 1]);
  assert.deepEqual(metricMenuStructure.actionCounts.map(item => item.height), [36, 36]);
  assert.equal(metricMenuStructure.actionsGap, '8px');
  assert.equal(metricMenuStructure.columnCount, 4, 'four metric groups keep the compact four-column layout');
  assert.equal(metricMenuStructure.cardPadding, '8px');
  assert.equal(metricMenuStructure.cardHeadGap, '6px');
  assert.equal(metricMenuStructure.cardBodyGap, '3px');
  assert.equal(metricMenuStructure.menuWidth, 1150, 'the Metrics surface uses the narrower capped desktop width');
  assert.ok(
    metricMenuStructure.menuLeft >= metricMenuStructure.workspaceLeft &&
    Math.abs(metricMenuStructure.triggerLeft - metricMenuStructure.menuLeft - 30) <= 1,
    `the Metrics surface starts inside the workspace and aligns to its trigger: ${JSON.stringify({
      menuLeft:metricMenuStructure.menuLeft,
      triggerLeft:metricMenuStructure.triggerLeft,
      workspaceLeft:metricMenuStructure.workspaceLeft,
    })}`,
  );
  assert.ok(
    Math.abs(metricMenuStructure.firstCardLeft - metricMenuStructure.clearButtonLeft) <= 1,
    'the Clear / Select all row aligns to the first card content edge',
  );
  assert.equal(
    new Set(metricMenuStructure.cardHeights).size,
    1,
    'cards in the same Metrics row share the online equal-height geometry',
  );
  assert.deepEqual(
    metricMenuStructure.groupIcons.map(source => source.match(/plants\/trend\/([^/]+\.svg)/)?.[1]),
    ['pv.svg', 'grid_meter.svg', 'status.svg', 'grid_load.svg'],
    'metric groups use the exact online semantic icons',
  );
  assert.ok(
    metricMenuStructure.groupIconBackgrounds.every(background => background !== 'rgba(0, 0, 0, 0)'),
    'semantic icons remain visible inside the portalled Metrics surface',
  );
  assert.deepEqual(
    metricMenuStructure.rowTypography,
    {size:'13px', weight:'510'},
    'metric option labels use the readable compact medium treatment',
  );
  assert.deepEqual(
    await trendMenu.locator('.plant-trend-metric-row').evaluateAll(rows =>
      rows.map(row => ({
        field: row.dataset.field,
        checked: row.getAttribute('aria-checked')
      }))
    ),
    [
      {field: 'solar', checked: 'true'},
      {field: 'grid', checked: 'true'},
      {field: 'errorFault', checked: 'false'},
      {field: 'home', checked: 'true'}
    ],
    'metric rows preserve the online multi-series selection model'
  );
  assert.deepEqual(
    await trendMenu.locator('.plant-trend-group-title').allTextContents(),
    ['PV', 'Grid(Meter)', 'Status', 'Grid Load'],
    'metric selection uses the online group hierarchy'
  );
  assert.equal(
    await trendMenu.locator('.plant-trend-group').first().evaluate(group => ({
      background: getComputedStyle(group).backgroundColor,
      border: getComputedStyle(group).borderTopWidth,
      radius: getComputedStyle(group).borderRadius
    })).then(style => style.border === '0px' && style.radius !== '0px'),
    true,
    'metric groups keep a rounded borderless surface'
  );
  await trendMenu.locator('.plant-trend-metric-row[data-field="solar"]').click();
  await page.waitForFunction(() =>
    document.querySelectorAll('.plant-overview-chart-line.is-data').length === 2
  );
  assert.equal(
    await page.locator('.plant-overview-trend-metrics-label').textContent(),
    'Metrics',
    'metric selection updates without adding a count'
  );
  await page.mouse.move(0, 0);
  await page.keyboard.press('Escape');
  await trendMenu.waitFor({state: 'hidden'});
  const trendPlot = page.locator('.plant-overview-trend-plot');
  await trendPlot.scrollIntoViewIfNeeded();
  const trendPlotBox = await trendPlot.boundingBox();
  await page.mouse.move(
    trendPlotBox.x + trendPlotBox.width * .35,
    trendPlotBox.y + trendPlotBox.height * .45
  );
  await page.locator('.plant-overview-trend-readout').waitFor({state: 'visible'});
  assert.match(
    await page.locator('.plant-overview-trend-readout-time').textContent(),
    /^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}$/,
    'trend readout uses the site date-time format with seconds',
  );
  const readoutTopAtFirstPointer = await page.locator('.plant-overview-trend-readout').evaluate(readout =>
    readout.getBoundingClientRect().top
  );
  await page.mouse.move(
    trendPlotBox.x + trendPlotBox.width * .35,
    trendPlotBox.y + trendPlotBox.height * .78
  );
  const readoutTopAtSecondPointer = await page.locator('.plant-overview-trend-readout').evaluate(readout =>
    readout.getBoundingClientRect().top
  );
  assert.ok(
    Math.abs(readoutTopAtFirstPointer - readoutTopAtSecondPointer) < 1,
    'the readout stays at a fixed vertical position inside the chart',
  );
  assert.match(
    await page.locator('.plant-overview-trend-readout').innerText(),
    /Home use|Grid exchange/
  );
  const tooltipStyle = await page.locator('.plant-overview-trend-readout').evaluate(readout => ({
    background: getComputedStyle(readout).backgroundColor,
    radius: getComputedStyle(readout).borderRadius,
    glass: readout.classList.contains('wd-glass'),
    material: readout.querySelectorAll(':scope>.wd-glass-material').length,
    labelSize: getComputedStyle(readout.querySelector('.plant-overview-trend-readout-label')).fontSize,
    labelWeight: getComputedStyle(readout.querySelector('.plant-overview-trend-readout-label')).fontWeight,
    labelColor: getComputedStyle(readout.querySelector('.plant-overview-trend-readout-label')).color,
    valueColor: getComputedStyle(readout.querySelector('.plant-overview-trend-readout-value')).color,
    labelWhiteSpace: getComputedStyle(readout.querySelector('.plant-overview-trend-readout-label')).whiteSpace,
    labelTextOverflow: getComputedStyle(readout.querySelector('.plant-overview-trend-readout-label')).textOverflow,
    readoutColumns:readout.querySelectorAll('.plant-overview-trend-readout-column').length,
    iconSize: getComputedStyle(readout.querySelector('.plant-overview-trend-tooltip-icon')).width,
    dotSize: getComputedStyle(readout.querySelector('.plant-overview-trend-tooltip-dot')).width,
    dotBorder: getComputedStyle(readout.querySelector('.plant-overview-trend-tooltip-dot')).borderTopWidth,
    dotShadow: getComputedStyle(readout.querySelector('.plant-overview-trend-tooltip-dot')).boxShadow,
    crosshairDash: getComputedStyle(document.querySelector('.plant-overview-trend-crosshair')).strokeDasharray,
    crosshairWidth: getComputedStyle(document.querySelector('.plant-overview-trend-crosshair')).strokeWidth,
    crosshairOpacity: getComputedStyle(document.querySelector('.plant-overview-trend-crosshair')).strokeOpacity,
    crosshairHidden: document.querySelector('.plant-overview-trend-crosshair').hasAttribute('hidden'),
    intersectionDots:[...document.querySelectorAll('.plant-overview-trend-dot')].map(dot => {
      const rect=dot.getBoundingClientRect();
      return {tag:dot.tagName.toLowerCase(),width:rect.width,height:rect.height};
    }),
  }));
  assert.equal(tooltipStyle.background, 'rgba(0, 0, 0, 0)', 'the tooltip color comes from the shared Glass Surface');
  assert.deepEqual([tooltipStyle.glass, tooltipStyle.material], [true, 1]);
  assert.equal(tooltipStyle.radius, '18px');
  assert.deepEqual([tooltipStyle.labelSize, tooltipStyle.labelWeight], ['12px', '510']);
  assert.notEqual(tooltipStyle.labelColor, tooltipStyle.valueColor, 'series names use a muted grey instead of the primary ink');
  assert.deepEqual(
    [tooltipStyle.labelWhiteSpace, tooltipStyle.labelTextOverflow],
    ['nowrap', 'clip'],
    'series names stay on one full line without an ellipsis',
  );
  assert.ok(tooltipStyle.readoutColumns <= 2, 'low-density readouts use one or two columns instead of always filling three');
  assert.deepEqual([tooltipStyle.iconSize, tooltipStyle.dotSize], ['8px', '8px']);
  assert.equal(tooltipStyle.dotBorder, '1px');
  assert.equal(tooltipStyle.dotShadow, 'none');
  assert.ok(['none', ''].includes(tooltipStyle.crosshairDash), 'the hover crosshair is a solid line');
  assert.equal(tooltipStyle.crosshairWidth, '1px');
  assert.ok(
    Number(tooltipStyle.crosshairOpacity) >= .7 && !tooltipStyle.crosshairHidden,
    `the active time line stays visible: ${JSON.stringify({
      opacity:tooltipStyle.crosshairOpacity,
      hidden:tooltipStyle.crosshairHidden,
    })}`,
  );
  assert.ok(tooltipStyle.intersectionDots.length > 0, 'the active time line includes intersection dots');
  assert.equal(
    tooltipStyle.intersectionDots.every(dot =>
      dot.tag === 'ellipse' &&
      Math.abs(dot.width - dot.height) < .75 &&
      dot.width >= 6 &&
      dot.width <= 7
    ),
    true,
    'non-uniform chart scaling preserves round intersection dots',
  );
  await page.mouse.move(0, 0);
  assert.equal(
    await page.locator('.plant-overview-trend-crosshair').evaluate(crosshair => ({
      hidden:crosshair.hasAttribute('hidden'),
      display:getComputedStyle(crosshair).display,
    })).then(value => value.hidden && value.display === 'none'),
    true,
    'leaving the plot hides the crosshair instead of parking it at the left edge',
  );
  await trendPlot.focus();
  const readoutIndexBefore = await page.locator('.plant-overview-trend-crosshair').getAttribute('data-index');
  await page.keyboard.press('ArrowRight');
  assert.notEqual(await page.locator('.plant-overview-trend-crosshair').getAttribute('data-index'), readoutIndexBefore);
  await page.mouse.move(
    trendPlotBox.x + trendPlotBox.width * .2,
    trendPlotBox.y + trendPlotBox.height * .5
  );
  await page.mouse.down();
  await page.mouse.move(
    trendPlotBox.x + trendPlotBox.width * .64,
    trendPlotBox.y + trendPlotBox.height * .5,
    {steps: 8}
  );
  await page.mouse.up();
  await page.waitForFunction(() => !document.querySelector('.plant-overview-trend-reset')?.hidden);
  assert.equal(await page.locator('.plant-overview-trend-reset').isVisible(), true, 'brush zoom exposes Reset');
  await page.locator('.plant-overview-trend-reset').click();
  await page.waitForFunction(() => document.querySelector('.plant-overview-trend-reset')?.hidden);
  await page.waitForFunction(() => document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready');
  await page.mouse.move(0, 0);
  const zoomStartHandle = page.locator('.plant-overview-trend-zoom-handle.is-start');
  await zoomStartHandle.focus();
  assert.deepEqual(
    await zoomStartHandle.evaluate(handle => {
      const style = getComputedStyle(handle);
      return {
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
      };
    }),
    {outlineStyle:'none', outlineWidth:'0px'},
    'timeline handles use their glass state instead of an outer black focus ring',
  );
  const keyboardStartValue = Number(await zoomStartHandle.getAttribute('aria-valuenow'));
  await page.keyboard.press('ArrowRight');
  assert.equal(Number(await zoomStartHandle.getAttribute('aria-valuenow')), keyboardStartValue + 1, 'timeline handles support SOC-style one-step keyboard adjustment');
  await page.keyboard.press('PageUp');
  assert.equal(Number(await zoomStartHandle.getAttribute('aria-valuenow')), keyboardStartValue + 11, 'Page keys provide the SOC-style coarse adjustment');
  await page.locator('.plant-overview-trend-reset').click();
  await page.waitForFunction(() => document.querySelector('.plant-overview-trend-reset')?.hidden);
  await page.waitForFunction(() => document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready');
  const zoomEndHandle = page.locator('.plant-overview-trend-zoom-handle.is-end');
  const zoomHandleBox = await zoomEndHandle.boundingBox();
  const zoomTrackBox = await page.locator('.plant-overview-trend-zoom-track').boundingBox();
  await page.mouse.click(
    zoomTrackBox.x + zoomTrackBox.width * .4,
    zoomTrackBox.y + zoomTrackBox.height / 2,
  );
  await page.waitForFunction(() => !document.querySelector('.plant-overview-trend-reset')?.hidden);
  assert.ok(
    await page.locator('.plant-overview-trend-zoom-window').evaluate(fill => parseFloat(getComputedStyle(fill).width) < fill.parentElement.clientWidth * .7),
    'clicking the track moves the nearest SOC-style handle',
  );
  await page.locator('.plant-overview-trend-reset').click();
  await page.waitForFunction(() => document.querySelector('.plant-overview-trend-reset')?.hidden);
  await page.waitForFunction(() => document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready');
  await page.mouse.move(
    zoomHandleBox.x + zoomHandleBox.width / 2,
    zoomHandleBox.y + zoomHandleBox.height / 2
  );
  await page.mouse.down();
  await page.mouse.move(
    zoomTrackBox.x + zoomTrackBox.width * .62,
    zoomHandleBox.y + zoomHandleBox.height / 2,
    {steps: 8}
  );
  await page.mouse.up();
  await page.waitForFunction(() => !document.querySelector('.plant-overview-trend-reset')?.hidden);
  assert.ok(
    await page.locator('.plant-overview-trend-zoom-window').evaluate(window => parseFloat(getComputedStyle(window).width) < window.parentElement.clientWidth - 1),
    'dragging a zoom handle narrows the visible timeline'
  );
  await page.locator('.plant-overview-trend-reset').click();
  await page.waitForFunction(() => document.querySelector('.plant-overview-trend-reset')?.hidden);
  await page.waitForFunction(() => document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready');
  const periodTrigger=page.locator('.plant-overview-period-button').last();
  await periodTrigger.click();
  await page.waitForTimeout(80);
  assert.equal(await page.locator('.wd-date-picker').isVisible(), true, 'the period trigger reuses the Home date picker');
  assert.deepEqual(
    await page.evaluate(() => {
      const today=document.querySelector('.wd-date-day[aria-current="date"]');
      const todayKey=today?.dataset.date||'';
      const future=[...document.querySelectorAll('.wd-date-day')]
        .filter(day=>day.dataset.date>todayKey);
      return {
        hasToday:Boolean(today),
        allFutureDisabled:future.every(day=>day.disabled&&day.classList.contains('is-disabled')),
        nextMonthDisabled:document.querySelector('.wd-date-nav-button:last-child')?.disabled,
      };
    }),
    {
      hasToday:true,
      allFutureDisabled:true,
      nextMonthDisabled:true,
    },
    'Energy trend calendar cannot move into or select future dates',
  );
  const wideDatePlacement=await page.evaluate(() => {
    const panel=document.querySelector('.wd-date-picker');
    const trigger=[...document.querySelectorAll('.plant-overview-period-button')]
      .find(node=>node.getAttribute('aria-expanded')==='true');
    const panelBox=panel.getBoundingClientRect();
    const triggerBox=trigger.getBoundingClientRect();
    return {
      panelRight:panelBox.right,
      expectedRight:Math.min(innerWidth-12,triggerBox.right+30),
      wider:panelBox.width>triggerBox.width,
      radius:getComputedStyle(panel).borderRadius
    };
  });
  assert.equal(wideDatePlacement.wider,true,'the date picker is a wide popover');
  assert.equal(wideDatePlacement.radius,'30px');
  assert.ok(
    Math.abs(wideDatePlacement.panelRight-wideDatePlacement.expectedRight)<=2.1,
    'the wide date picker aligns its right edge and extends outward by one 30px corner radius'
  );
  assert.deepEqual(
    await page.locator('.wd-date-preset').allTextContents(),
    [
      'Realtime',
      'Today',
      'Last 2 days',
      'Last 3 hours',
      'Yesterday',
      'Last 7 days',
      'Last 12 hours',
      'This month',
      'Last 30 days',
      'Last 24 hours',
      'This year',
      'Last 12 months',
      'Custom range',
    ],
    'Energy trend exposes every online time preset',
  );
  await page.locator('.wd-date-preset[data-preset="Last 7 days"]').click();
  await page.locator('.wd-date-picker').waitFor({state:'hidden'});
  assert.equal((await page.locator('.plant-overview-date-label').last().textContent()).trim(), 'Last 7 days');
  await page.locator('.plant-overview-period-button').last().click();
  await page.locator('.wd-date-preset[data-preset="Today"]').click();
  await page.locator('.wd-date-picker').waitFor({state:'hidden'});
  await page.waitForFunction(() =>
    document.querySelector('.plant-overview-date-label')?.textContent.trim() === 'Today' &&
    document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready'
  );
  const todayAxisLabels = await page.locator('.plant-overview-trend-axis-label').allTextContents();
  assert.equal(todayAxisLabels[0], '00:00:00', 'day-view axis starts at the exact range boundary');
  assert.equal(todayAxisLabels.at(-1), '23:59:59', 'day-view axis ends at the final second of the day');
  await page.locator('.plant-overview-trend-nav.is-previous').click();
  await page.waitForFunction(() => {
    const label=document.querySelector('.plant-overview-date-label')?.textContent.trim() || '';
    return /^(?:Yesterday|[A-Z][a-z]{2} \d{1,2})$/.test(label) &&
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready';
  });
  assert.match(
    (await page.locator('.plant-overview-date-label').last().textContent()).trim(),
    /^(?:Yesterday|[A-Z][a-z]{2} \d{1,2})$/,
    'a one-day range renders one date instead of an inclusive-looking two-day span',
  );
  await page.locator('.plant-overview-period-button').last().click();
  await page.locator('.wd-date-preset[data-preset="This month"]').click();
  await page.locator('.wd-date-picker').waitFor({state:'hidden'});
  await page.waitForFunction(() => {
    const label=document.querySelector('.plant-overview-date-label')?.textContent.trim() || '';
    return /^[A-Z][a-z]{2} \d{4}$/.test(label) &&
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready';
  });
  assert.match(
    (await page.locator('.plant-overview-date-label').last().textContent()).trim(),
    /^[A-Z][a-z]{2} \d{4}$/,
    'a full month renders month and year without spilling into another day',
  );
  await page.locator('.plant-overview-period-button').last().click();
  await page.locator('.wd-date-preset[data-preset="This year"]').click();
  await page.locator('.wd-date-picker').waitFor({state:'hidden'});
  await page.waitForFunction(() => {
    const label=document.querySelector('.plant-overview-date-label')?.textContent.trim() || '';
    return /^\d{4}$/.test(label) &&
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready';
  });
  assert.match(
    (await page.locator('.plant-overview-date-label').last().textContent()).trim(),
    /^\d{4}$/,
    'a full year renders only the year',
  );
  const yearAxisLabels = await page.locator('.plant-overview-trend-axis-label').allTextContents();
  assert.match(yearAxisLabels[0], / 00:00:00$/, 'year-view start uses the exact first second');
  assert.match(yearAxisLabels.at(-1), / 23:59:59$/, 'year-view end uses the exact final second');
  await page.locator('.plant-overview-period-button').last().click();
  await page.locator('.wd-date-preset[data-preset="Today"]').click();
  await page.locator('.wd-date-picker').waitFor({state:'hidden'});
  await page.waitForFunction(() =>
    document.querySelector('.plant-overview-date-label')?.textContent.trim() === 'Today' &&
    document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready'
  );

  const trend = page.locator('.plant-overview-trend');
  await trend.locator('.plant-overview-trend-fullscreen').click();
  await page.waitForFunction(() => document.querySelector('.plant-overview-trend')?.dataset.fullscreen === 'true');
  await page.waitForFunction(() =>
    document.querySelector('.plant-overview-trend')?.dataset.fullscreenMotion === 'enter'
  );
  const fullscreenEnterMotion = await trend.evaluate(element => {
    const animation = element.getAnimations().find(candidate =>
      candidate.effect?.getKeyframes().some(frame => frame.filter)
    );
    const timing = animation?.effect?.getTiming();
    return {
      duration:Number(timing?.duration || 0),
      frames:animation?.effect?.getKeyframes().map(frame => frame.filter) || [],
    };
  });
  assert.ok(fullscreenEnterMotion.duration >= 160 && fullscreenEnterMotion.duration <= 240);
  assert.ok(fullscreenEnterMotion.frames.some(filter => /blur\(7px\)/.test(filter)));
  await page.waitForFunction(() =>
    !document.querySelector('.plant-overview-trend')?.dataset.fullscreenMotion
  );
  const fullscreenGeometry = await trend.evaluate(element => ({
    parent:element.parentElement.tagName,
    rect:element.getBoundingClientRect().toJSON(),
    viewport:{width:innerWidth,height:innerHeight}
  }));
  assert.equal(fullscreenGeometry.parent, 'BODY');
  assert.ok(Math.abs(fullscreenGeometry.rect.width - fullscreenGeometry.viewport.width) < 1);
  assert.ok(Math.abs(fullscreenGeometry.rect.height - fullscreenGeometry.viewport.height) < 1);
  assert.equal(
    await trend.locator('.plant-overview-trend-fullscreen>.wd-glass-material').count(),
    1,
    'changing the fullscreen icon keeps the shared glass layer',
  );
  await page.keyboard.press('Escape');
  await page.waitForFunction(() =>
    document.querySelector('.plant-overview-trend:not(.is-fullscreen-exit-snapshot)')
      ?.dataset.fullscreenMotion === 'exit'
  );
  const exitSnapshot = page.locator('.plant-overview-trend.is-fullscreen-exit-snapshot');
  await exitSnapshot.waitFor({state:'visible'});
  const fullscreenExitMotion = await exitSnapshot.evaluate(element => {
    const animation = element.getAnimations().find(candidate =>
      candidate.effect?.getKeyframes().some(frame => frame.opacity !== undefined)
    );
    const timing = animation?.effect?.getTiming();
    return {
      duration:Number(timing?.duration || 0),
      transforms:animation?.effect?.getKeyframes().map(frame => frame.transform) || [],
      filters:animation?.effect?.getKeyframes().map(frame => frame.filter) || [],
    };
  });
  assert.ok(fullscreenExitMotion.duration >= 120 && fullscreenExitMotion.duration <= 160);
  assert.equal(
    fullscreenExitMotion.transforms.some(transform => transform && transform !== 'none'),
    false,
    'exit does not scale or move the fullscreen snapshot',
  );
  assert.equal(
    fullscreenExitMotion.filters.some(filter => filter && filter !== 'none'),
    false,
    'exit crossfades instead of blurring the full canvas',
  );
  const fullscreenExitSurface = await exitSnapshot.evaluate(element => {
    const animations=element.getAnimations();
    for(const animation of animations){
      animation.pause();
      animation.currentTime=animation.effect.getTiming().duration*.55;
    }
    const style=getComputedStyle(element);
    const result={
      opacity:style.opacity,
      transform:style.transform,
      background:style.backgroundImage!=='none'?style.backgroundImage:style.backgroundColor
    };
    animations.forEach(animation => animation.play());
    return result;
  });
  assert.ok(Number(fullscreenExitSurface.opacity) > 0 && Number(fullscreenExitSurface.opacity) <= 1);
  assert.ok(Number(fullscreenExitSurface.opacity) >= .45, 'the fullscreen snapshot remains legible through the crossfade');
  assert.equal(fullscreenExitSurface.transform, 'none', 'the exit snapshot stays at its fullscreen size');
  assert.notEqual(fullscreenExitSurface.background,'rgba(0, 0, 0, 0)','the exit motion does not expose the page background');
  const restoredTrend = page.locator('.plant-overview-trend:not(.is-fullscreen-exit-snapshot)');
  assert.equal(
    await restoredTrend.evaluate(element => element.closest('.plant-overview-canvas') !== null),
    true,
    'the real trend restores into its grid before the exit snapshot finishes',
  );
  await page.waitForFunction(() => !document.querySelector('.plant-overview-trend.is-fullscreen-exit-snapshot'));
  assert.equal(await restoredTrend.evaluate(element => element.closest('.plant-overview-canvas') !== null), true);
  assert.equal(
    await restoredTrend.locator('.plant-overview-trend-fullscreen>.wd-glass-material').count(),
    1,
    'leaving fullscreen restores the button without dropping its glass surface',
  );

  const exportBusyVisual = await page.evaluate(() => {
    const button=document.querySelector('.plant-overview-trend-export');
    const originalDisabled=button.disabled;
    button.disabled=true;
    button.setAttribute('aria-busy','true');
    const style=getComputedStyle(button);
    const spinner=getComputedStyle(button,'::after');
    const icon=getComputedStyle(button.querySelector('.plant-overview-trend-action-icon'));
    const probe=document.createElement('span');
    probe.style.color='var(--wd-blue)';
    document.body.append(probe);
    const expected=getComputedStyle(probe).color;
    probe.remove();
    const result={
      color:style.color,
      opacity:style.opacity,
      icon:icon.backgroundColor,
      spinner:spinner.borderTopColor,
      expected
    };
    button.removeAttribute('aria-busy');
    button.disabled=originalDisabled;
    return result;
  });
  assert.deepEqual(
    [exportBusyVisual.color,exportBusyVisual.icon,exportBusyVisual.spinner,exportBusyVisual.opacity],
    [exportBusyVisual.expected,exportBusyVisual.expected,exportBusyVisual.expected,'1'],
    'export loading keeps the icon and spinner blue at full opacity'
  );
  const exportPromise = page.waitForEvent('download');
  await trend.locator('.plant-overview-trend-export').click();
  const exported = await exportPromise;
  assert.equal(exported.suggestedFilename(), 'energy-trend-preview.csv');
  assert.equal(await exported.failure(), null);

  await trend.locator('.plant-overview-trend-tag-add').click();
  let tagDialog = page.getByRole('dialog', {name:'Add tag'});
  await tagDialog.waitFor({state:'visible'});
  await tagDialog.locator('.plant-trend-tag-choices-host').hover();
  await page.waitForTimeout(120);
  const addTagLayout = await tagDialog.evaluate(dialog => {
    const body=dialog.querySelector('.plant-trend-tag-body');
    const bodyRect=body.getBoundingClientRect();
    const card=dialog.querySelector('.plant-trend-tag-group');
    const cardRect=card.getBoundingClientRect();
    const titleIcon=dialog.querySelector('.plant-trend-tag-title-icon');
    const glyph=titleIcon.querySelector('.plants-device-dialog-title-glyph');
    const viewport=dialog.querySelector('.plant-trend-tag-choices');
    const choicesHost=dialog.querySelector('.plant-trend-tag-choices-host');
    const rail=dialog.querySelector('.plant-trend-tag-choices-host > .wd-scroll-feedback');
    const nameSurface=dialog.querySelector('.plant-trend-tag-field .wd-edit-field--adaptive');
    const choicesRect=choicesHost.getBoundingClientRect();
    const actionsRect=dialog.querySelector('.plant-trend-tag-actions').getBoundingClientRect();
    const selectedChoiceStyle=getComputedStyle(
      dialog.querySelector('.plant-trend-metric-row.is-selected'),
    );
    const selectedTabStyle=getComputedStyle(
      document.querySelector('.plants-detail-tab[aria-current="page"]'),
    );
    return {
      dialogWidth:dialog.offsetWidth,
      descriptionCount:dialog.querySelectorAll('.plants-device-dialog-description').length,
      titleMask:glyph?.style.getPropertyValue('--icon-source') || glyph?.style.getPropertyValue('--icon-mask') || '',
      titleIconColor:getComputedStyle(titleIcon).color,
      titleGlyphColor:getComputedStyle(glyph).backgroundColor,
      titleIconSize:titleIcon.offsetWidth,
      titleGlyphSize:getComputedStyle(glyph).width,
      bodyPadding:getComputedStyle(body).padding,
      nameFieldHeight:nameSurface.offsetHeight,
      nameFieldRadius:getComputedStyle(nameSurface).borderRadius,
      nameFocused:document.activeElement===dialog.querySelector('.plant-trend-tag-name'),
      cardLeftGap:cardRect.left-bodyRect.left,
      cardRightGap:bodyRect.right-cardRect.right,
      cardBorder:getComputedStyle(card).borderTopWidth,
      cardBackground:getComputedStyle(card).backgroundColor,
      cardBottomGaps:[...dialog.querySelectorAll('.plant-trend-tag-group')].map(group => {
        const groupRect=group.getBoundingClientRect();
        const bodyRect=group.querySelector('.plant-trend-group-body').getBoundingClientRect();
        return groupRect.bottom-bodyRect.bottom;
      }),
      optionFont:getComputedStyle(dialog.querySelector('.plant-trend-metric-label')).fontSize,
      optionWeight:getComputedStyle(dialog.querySelector('.plant-trend-metric-label')).fontWeight,
      selectedBackground:selectedChoiceStyle.backgroundColor,
      selectedColor:selectedChoiceStyle.color,
      selectedShadow:selectedChoiceStyle.boxShadow,
      selectedTabBackground:selectedTabStyle.backgroundColor,
      selectedTabColor:selectedTabStyle.color,
      selectedTabShadow:selectedTabStyle.boxShadow,
      nativeScrollbar:getComputedStyle(viewport).scrollbarWidth,
      rails:dialog.querySelectorAll('.wd-scroll-feedback').length,
      pullSurfaces:dialog.querySelectorAll('.plant-trend-tag-choices-host > .wd-scroll-feedback__pull').length,
      hostPaddingRight:getComputedStyle(choicesHost).paddingRight,
      viewportPaddingRight:getComputedStyle(viewport).paddingRight,
      railRight:getComputedStyle(rail).right,
      railPlacement:rail.dataset.railPlacement,
      choicesBottomGap:actionsRect.top-choicesRect.bottom,
    };
  });
  assert.equal(addTagLayout.dialogWidth, 640, 'Add tag uses the narrow dialog width');
  assert.equal(addTagLayout.descriptionCount, 0, 'the tag dialog does not repeat an explanatory subtitle');
  assert.match(addTagLayout.titleMask, /plants\/plus\.svg/, 'Add tag uses the shared semantic title glyph');
  assert.equal(addTagLayout.titleIconColor, addTagLayout.titleGlyphColor, 'the title icon host and glyph share the neutral color');
  assert.deepEqual(
    [addTagLayout.titleIconSize, addTagLayout.titleGlyphSize],
    [40, '18px'],
    'the tag title keeps its shared 40px tile while reducing the inner glyph',
  );
  assert.equal(addTagLayout.bodyPadding, '0px 22px');
  assert.equal(addTagLayout.nameFieldHeight, 36);
  assert.notEqual(addTagLayout.nameFieldRadius, '0px');
  assert.equal(addTagLayout.nameFocused, false, 'opening the tag dialog does not focus the name field');
  assert.ok(addTagLayout.cardLeftGap >= 21 && addTagLayout.cardRightGap >= 21);
  assert.equal(addTagLayout.cardBorder, '0px');
  assert.notEqual(addTagLayout.cardBackground, 'rgba(0, 0, 0, 0)');
  assert.ok(
    addTagLayout.cardBottomGaps.every(gap => gap >= 7 && gap <= 9),
    'tag choice cards hug their content instead of stretching a blank footer',
  );
  assert.deepEqual([addTagLayout.optionFont, addTagLayout.optionWeight], ['13px', '510']);
  assert.deepEqual(
    [
      addTagLayout.selectedBackground,
      addTagLayout.selectedColor,
      addTagLayout.selectedShadow,
    ],
    [
      addTagLayout.selectedTabBackground,
      addTagLayout.selectedTabColor,
      addTagLayout.selectedTabShadow,
    ],
    'tag metric selections reuse the selected page-tab styling',
  );
  assert.equal(addTagLayout.nativeScrollbar, 'none');
  assert.equal(addTagLayout.rails, 1);
  assert.equal(addTagLayout.pullSurfaces, 2, 'the tag chooser keeps both shared elastic pull surfaces');
  assert.equal(addTagLayout.hostPaddingRight, '0px', 'the tag chooser does not consume card width for the rail');
  assert.equal(addTagLayout.viewportPaddingRight, '0px', 'the scroll rail does not consume the content viewport');
  assert.equal(addTagLayout.railRight, '-14px', 'the scroll rail is painted in the body gutter outside the chooser');
  assert.equal(addTagLayout.railPlacement, 'outside', 'the shared rail owns the external-gutter placement');
  assert.ok(
    Math.abs(addTagLayout.choicesBottomGap) <= 1,
    'the chooser ends directly at the action divider without extra bottom whitespace',
  );
  await page.waitForTimeout(520);
  const tagChoicesViewport = tagDialog.locator('.plant-trend-tag-choices');
  await tagChoicesViewport.evaluate(viewport => { viewport.scrollTop = 0; });
  const choicesBox = await tagChoicesViewport.boundingBox();
  await page.mouse.move(choicesBox.x + choicesBox.width / 2, choicesBox.y + choicesBox.height / 2);
  for (let index = 0; index < 5; index += 1) {
    await page.mouse.wheel(0, -300);
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(20);
  const topPull = await tagDialog.evaluate(dialog => ({
    pulling:dialog.querySelector('.plant-trend-tag-choices-body').classList.contains('is-pulling'),
    transform:dialog.querySelector('.plant-trend-tag-choices-body').style.transform,
    surfaceHeight:dialog.querySelector('.wd-scroll-feedback__pull--start').getBoundingClientRect().height,
  }));
  await page.mouse.wheel(0, 80);
  await page.waitForTimeout(40);
  const released = await tagDialog.locator('.plant-trend-tag-choices-body').evaluate(content =>
    !content.classList.contains('is-pulling')
  );
  assert.equal(
    topPull.pulling,
    true,
    'pulling above the tag chooser activates the shared elastic state',
  );
  assert.notEqual(topPull.transform, '');
  assert.ok(topPull.surfaceHeight > 0, 'pulling above the tag chooser reveals the shared top rebound surface');
  assert.equal(released, true, 'reversing the tag chooser releases the shared elastic pull');
  await tagDialog.locator('.plant-trend-tag-name').fill('Total char/disc');
  await tagDialog.getByRole('button', {name:'Add', exact:true}).click();
  await tagDialog.waitFor({state:'hidden'});
  assert.equal(await trend.locator('.plant-overview-trend-tag-select').textContent(), 'Total char/disc');
  assert.equal(await trend.locator('.plant-overview-trend-tag-item').getAttribute('class').then(value => value.includes('is-active')), true);
  const tagAddMask=await trend.locator('.plant-overview-trend-tag-add-icon').evaluate(icon => icon.style.getPropertyValue('--icon-mask'));
  assert.ok(
    tagAddMask.includes('plants/plus.svg')||decodeURIComponent(tagAddMask).includes('M8 3.75v8.5M3.75 8h8.5'),
    'the tag add control uses the plus glyph',
  );
  const tagStates = await trend.locator('.plant-overview-trend-tag-item').evaluateAll(items => items.map(item => ({
    active:item.classList.contains('is-active'),
    graySolid:item.classList.contains('wd-button--gray-solid'),
    glass:item.classList.contains('wd-glass'),
    material:item.querySelectorAll(':scope>.wd-glass-material').length,
    fill:getComputedStyle(item.querySelector(':scope>.wd-glass-material>.wd-glass-fill')).backgroundColor,
    tint:getComputedStyle(item.querySelector(':scope>.wd-glass-material')).getPropertyValue('--wd-glass-tint').trim(),
    blur:getComputedStyle(item.querySelector(':scope>.wd-glass-material>.wd-glass-fill')).backdropFilter,
    color:getComputedStyle(item).color
  })));
  assert.equal(tagStates[0].active, true);
  assert.equal(tagStates[0].graySolid, true, 'the active tag uses the shared solid-grey button variant');
  assert.equal(tagStates[0].glass, true, 'the active tag uses the shared glass material');
  assert.equal(tagStates[0].material, 1, 'the active tag has exactly one shared glass layer');
  assert.match(tagStates[0].tint, /142,\s*142,\s*(?:142|147)/, 'the selected tag uses the shared solid grey fill');
  assert.match(tagStates[0].blur, /blur\(0px\)/, 'the selected solid button keeps a non-blurred fill');
  assert.equal(tagStates[0].color, 'rgb(255, 255, 255)', 'the selected tag label stays white');
  const tagEditGeometry = await trend.locator('.plant-overview-trend-tag-edit').evaluate(edit => ({
    mask:edit.querySelector('.plant-overview-trend-tag-edit-icon').style.getPropertyValue('--icon-mask'),
    iconWidth:getComputedStyle(edit.querySelector('.plant-overview-trend-tag-edit-icon')).width,
    color:getComputedStyle(edit).color
  }));
  assert.match(tagEditGeometry.mask, /masks\/settings\.svg/, 'the tag editor uses the simpler shared settings glyph');
  assert.equal(tagEditGeometry.iconWidth, '16px', 'the simplified tag editor glyph is optically larger');
  assert.equal(tagEditGeometry.color, 'rgb(255, 255, 255)', 'the selected tag editor icon stays white');
  const defaultTagStyle = await page.evaluate(() => {
    const list = document.querySelector('.plant-overview-trend-tag-list');
    const probe = document.createElement('div');
    probe.className = 'plant-overview-trend-tag-item';
    probe.textContent = 'Preview';
    list.append(probe);
    const style = getComputedStyle(probe);
    const result = {
      color:style.color,
      gap:getComputedStyle(list).gap
    };
    probe.remove();
    return result;
  });
  assert.notEqual(defaultTagStyle.color, tagStates[0].color, 'the default and selected tag text states remain distinct');
  assert.equal(defaultTagStyle.gap, '8px', 'tag buttons use the doubled shared spacing');
  const inactiveTagReference = await page.evaluate(() => {
    const tab=document.querySelector('.plants-detail-tab:not(.is-selected)');
    const add=document.querySelector('.plant-overview-trend-tag-add');
    return {
      tab:tab?getComputedStyle(tab).color:null,
      add:add?getComputedStyle(add).color:null
    };
  });
  assert.equal(
    defaultTagStyle.color,
    inactiveTagReference.tab,
    'unselected trend tags reuse the inactive Detail tab text color'
  );
  assert.equal(
    inactiveTagReference.add,
    inactiveTagReference.tab,
    'the tag add control reuses the inactive Detail tab text color'
  );
  const tagControlHeights = await trend.evaluate(trend => ({
    tag:trend.querySelector('.plant-overview-trend-tag-item').getBoundingClientRect().height,
    add:trend.querySelector('.plant-overview-trend-tag-add').getBoundingClientRect().height,
    addWidth:trend.querySelector('.plant-overview-trend-tag-add').getBoundingClientRect().width
  }));
  assert.deepEqual(
    tagControlHeights,
    {tag:28, add:28, addWidth:28},
    'the add control matches the tag height and uses a square hit target',
  );
  assert.equal(
    await trend.locator('.plant-overview-trend-tag-actions').evaluate(actions => getComputedStyle(actions).gap),
    '8px',
    'the tag buttons and add control use the same doubled spacing',
  );
  assert.equal(
    await trend.locator('.plant-overview-trend-tag-add').evaluate(add => Boolean(add.querySelector(':scope>.wd-glass-material'))),
    true,
    'the add button keeps the shared glass surface',
  );
  assert.equal(
    await trend.locator('.plant-overview-trend-tags').evaluate(tags => getComputedStyle(tags).marginBottom),
    '4px',
    'the tag row keeps additional vertical breathing room above the chart',
  );
  const tagShadowRoom = await trend.locator('.plant-overview-trend-tag-item.is-active').evaluate(item => {
    const list = item.closest('.plant-overview-trend-tag-list');
    const itemRect = item.getBoundingClientRect();
    const listRect = list.getBoundingClientRect();
    return {
      top: itemRect.top - listRect.top,
      bottom: listRect.bottom - itemRect.bottom,
      paddingTop: getComputedStyle(list).paddingTop,
      paddingBottom: getComputedStyle(list).paddingBottom,
      shadow: getComputedStyle(item.querySelector(':scope>.wd-glass-material>.wd-glass-fill')).boxShadow
    };
  });
  assert.ok(tagShadowRoom.top >= 16 && tagShadowRoom.bottom >= 16, 'the tag viewport reserves the complete solid-button shadow');
  assert.deepEqual([tagShadowRoom.paddingTop, tagShadowRoom.paddingBottom], ['16px', '16px']);
  assert.notEqual(tagShadowRoom.shadow, 'none', 'the selected tag keeps its raised solid-button shadow');

  await trend.locator('.plant-overview-trend-tag-add').click();
  tagDialog = page.getByRole('dialog', {name:'Add tag'});
  await tagDialog.waitFor({state:'visible'});
  await tagDialog.locator('.plant-trend-tag-name').fill('All');
  await tagDialog.getByRole('button', {name:'Add', exact:true}).click();
  await tagDialog.waitFor({state:'hidden'});
  await page.waitForFunction(() =>
    document.querySelectorAll('.plant-overview-trend-tag-item').length === 2
  );
  await page.evaluate(() => {
    window.__tagNodesBeforeToggle = [...document.querySelectorAll('.plant-overview-trend-tag-item')];
    window.__tagAddBeforeToggle = document.querySelector('.plant-overview-trend-tag-add');
  });
  const fieldsBeforeAppliedTag = await page.locator(
    '.plant-overview-chart-line.is-data'
  ).evaluateAll(lines => lines.map(line => line.getAttribute('data-series')).sort());
  await trend.locator('.plant-overview-trend-tag-item').first().click({position:{x:3,y:14}});
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.plant-overview-trend-tag-item')]
      .some(item => item.dataset.tagResizing === 'true')
  );
  const tagWidthMotion = await trend.locator('.plant-overview-trend-tag-item').evaluateAll(items =>
    items.flatMap(item => item.getAnimations()).map(animation => ({
      duration:animation.effect.getTiming().duration,
      keyframes:animation.effect.getKeyframes().map(frame => frame.width)
    }))
  );
  assert.equal(
    tagWidthMotion.some(animation =>
      animation.duration === 280 &&
      animation.keyframes.every(width => typeof width === 'string' && width.endsWith('px'))
    ),
    true,
    'tag width changes use the shared content-growth animation',
  );
  assert.equal(
    await page.evaluate(() =>
      window.__tagNodesBeforeToggle.every((node,index) =>
        node === document.querySelectorAll('.plant-overview-trend-tag-item')[index] &&
        node.isConnected
      ) &&
      window.__tagAddBeforeToggle === document.querySelector('.plant-overview-trend-tag-add')
    ),
    true,
    'toggling a tag preserves the existing tag and add-button DOM instead of rebuilding and remounting glass'
  );
  assert.equal(
    await trend.locator('.plant-overview-trend-tag-item.is-active').evaluate(item => ({
      noScale:item.classList.contains('wd-glass--no-scale'),
      transform:getComputedStyle(item).transform
    })).then(state => state.noScale && state.transform === 'none'),
    true,
    'tag width animation does not stack the shared glass hover/press scale on the clicked capsule'
  );
  await trend.locator('.plant-overview-trend-tag-select').first().click();
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.plant-overview-trend-tag-item')]
      .some(item => item.dataset.tagResizing === 'true')
  );
  const longTagMidAnimation = await trend.locator('.plant-overview-trend-tag-item').first().evaluate(item => {
    const label=item.querySelector('.plant-overview-trend-tag-select');
    const animation=item.getAnimations()[0];
    if(animation){
      animation.pause();
      animation.currentTime=animation.effect.getTiming().duration/2;
    }
    const itemStyle=getComputedStyle(item);
    const labelStyle=getComputedStyle(label);
    const textRange=document.createRange();
    textRange.selectNodeContents(label);
    const labelRect=textRange.getBoundingClientRect();
    const result = {
      itemWhiteSpace:itemStyle.whiteSpace,
      labelOverflow:labelStyle.overflow,
      labelWhiteSpace:labelStyle.whiteSpace,
      labelHeight:labelRect.height,
      lineHeight:Number.parseFloat(labelStyle.lineHeight),
    };
    animation?.play();
    return result;
  });
  assert.deepEqual(
    [
      longTagMidAnimation.itemWhiteSpace,
      longTagMidAnimation.labelOverflow,
      longTagMidAnimation.labelWhiteSpace,
    ],
    ['nowrap', 'hidden', 'nowrap'],
    'long tag labels stay on one line while the capsule width animates in either direction',
  );
  assert.ok(
    longTagMidAnimation.labelHeight <= longTagMidAnimation.lineHeight + 1,
    'long tag labels do not wrap into a second line during rapid toggling',
  );
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.plant-overview-trend-tag-item')]
      .every(item => item.dataset.tagResizing !== 'true') &&
    !document.querySelector('.plant-overview-trend-tag-item.is-active') &&
    document.querySelectorAll('.plant-overview-trend-tag-select[aria-pressed="false"]').length === 2
  );
  assert.equal(
    await trend.locator('.plant-overview-trend-tag-edit').count(),
    0,
    'clicking the active tag again clears the selection and its editor',
  );
  await trend.locator('.plant-overview-trend-tag-select').first().click();
  await page.waitForFunction(() =>
    document.querySelector('.plant-overview-trend-tag-select[aria-pressed="true"]')?.textContent === 'Total char/disc'
  );
  await trend.locator('.plant-overview-trend-tag-edit').click();
  tagDialog = page.getByRole('dialog', {name:'Edit tag'});
  await tagDialog.waitFor({state:'visible'});
  await page.waitForTimeout(650);
  await page.screenshot({path:'tests/output/energy-trend-tag-dialog-final.png'});
  const editTagLayout = await tagDialog.evaluate(dialog => {
    const titleIcon=dialog.querySelector('.plant-trend-tag-title-icon');
    const glyph=titleIcon.querySelector('.plants-device-dialog-title-glyph');
    const actions=dialog.querySelector('.plant-trend-tag-actions');
    const buttons=[...actions.querySelectorAll('.wd-button')];
    const headerDelete=dialog.querySelector('.plants-device-dialog-head .plant-trend-tag-delete');
    const actionsRect=actions.getBoundingClientRect();
    const first=buttons[0].getBoundingClientRect();
    const last=buttons.at(-1).getBoundingClientRect();
    return {
      dialogWidth:dialog.offsetWidth,
      titleMask:glyph?.style.getPropertyValue('--icon-source') || glyph?.style.getPropertyValue('--icon-mask') || '',
      buttonLabels:buttons.map(button=>button.textContent.trim()),
      headerDeleteText:headerDelete?.textContent.trim() || '',
      centerDelta:Math.abs((first.left+last.right)/2-(actionsRect.left+actionsRect.right)/2),
    };
  });
  assert.equal(editTagLayout.dialogWidth, 640, 'Edit tag uses the same narrow dialog width');
  assert.match(editTagLayout.titleMask, /plants\/devices\/actions\/rename\.svg/, 'Edit tag uses the shared edit glyph');
  assert.equal(editTagLayout.headerDeleteText, 'Delete');
  assert.deepEqual(editTagLayout.buttonLabels, ['Cancel','Save']);
  assert.ok(editTagLayout.centerDelta <= 1, 'the bottom Cancel / Save action group is centered');
  await tagDialog.locator('.plant-trend-tag-name').fill('Daily operations');
  await tagDialog.getByRole('button', {name:'Save', exact:true}).click();
  await tagDialog.waitFor({state:'hidden'});
  assert.equal(await trend.locator('.plant-overview-trend-tag-select').first().textContent(), 'Daily operations');
  assert.equal(
    await trend.locator('.plant-overview-trend-tag-item>.wd-glass-material').count(),
    2,
    're-rendering a tag keeps the shared glass layer',
  );
  await trend.locator('.plant-overview-trend-tag-edit').click();
  tagDialog = page.getByRole('dialog', {name:'Edit tag'});
  await tagDialog.waitFor({state:'visible'});
  await tagDialog.getByRole('button', {name:'Delete', exact:true}).click();
  const deleteDialog = page.getByRole('dialog', {name:'Delete tag?'});
  await deleteDialog.waitFor({state:'visible'});
  await deleteDialog.getByRole('button', {name:'Delete', exact:true}).click();
  await page.waitForFunction(() => document.querySelectorAll('.plant-overview-trend-tag-item').length === 1);
  await page.waitForFunction(() =>
    document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready'
  );
  assert.deepEqual(
    await page.locator('.plant-overview-chart-line.is-data').evaluateAll(lines =>
      lines.map(line => line.getAttribute('data-series')).sort()
    ),
    fieldsBeforeAppliedTag,
    'deleting the active tag restores the metric selection that existed before applying a tag',
  );
  await trend.locator('.plant-overview-trend-tag-select').click();
  await trend.locator('.plant-overview-trend-tag-edit').click();
  tagDialog = page.getByRole('dialog', {name:'Edit tag'});
  await tagDialog.waitFor({state:'visible'});
  await tagDialog.getByRole('button', {name:'Delete', exact:true}).click();
  const secondDeleteDialog = page.getByRole('dialog', {name:'Delete tag?'});
  await secondDeleteDialog.waitFor({state:'visible'});
  await secondDeleteDialog.getByRole('button', {name:'Delete', exact:true}).click();
  await page.waitForFunction(() => document.querySelectorAll('.plant-overview-trend-tag-item').length === 0);

  await trend.locator('.plant-overview-trend-metrics-button').click();
  const featureMenu = page.getByRole('dialog', {name:'Trend metrics'});
  await featureMenu.waitFor({state:'visible'});
  await featureMenu.locator('.plant-trend-group[data-group="gridMeter"] .plant-trend-group-split').click();
  await page.waitForFunction(() =>
    !document.querySelector('.plant-overview-trend-split')?.hidden &&
    document.querySelector('.plant-overview-trend')?.dataset.fullscreen === 'true'
  );
  assert.equal(await page.locator('.plant-trend-split-card').count(), 1);
  assert.equal(
    await trend.evaluate(element => element.parentElement === document.body),
    true,
    'opening a split chart also opens Energy trend fullscreen',
  );
  const singleSplitLayout = await page.locator('.plant-overview-trend-split').evaluate(split => ({
    splitWidth:split.getBoundingClientRect().width,
    cardWidth:split.querySelector('.plant-trend-split-card').getBoundingClientRect().width,
  }));
  assert.ok(
    Math.abs(singleSplitLayout.splitWidth - singleSplitLayout.cardWidth) < 1,
    'a single split chart spans the full available width',
  );

  await trend.locator('.plant-overview-trend-metrics-button').click();
  const secondFeatureMenu = page.getByRole('dialog', {name:'Trend metrics'});
  await secondFeatureMenu.waitFor({state:'visible'});
  await secondFeatureMenu.locator('.plant-trend-group[data-group="gridLoad"] .plant-trend-group-split').click();
  await page.waitForFunction(() => document.querySelectorAll('.plant-trend-split-card').length === 2);
  const twoSplitLayout = await page.locator('.plant-overview-trend-split').evaluate(split => {
    const cards=[...split.querySelectorAll('.plant-trend-split-card')].map(card => {
      const rect=card.getBoundingClientRect();
      return {width:rect.width,height:rect.height,top:rect.top,bottom:rect.bottom};
    });
    return {
      splitWidth:split.getBoundingClientRect().width,
      splitHeight:split.getBoundingClientRect().height,
      sectionHeight:document.querySelector('.plant-overview-trend').getBoundingClientRect().height,
      gridRows:getComputedStyle(document.querySelector('.plant-overview-trend')).gridTemplateRows,
      cards,
      viewportHeight:innerHeight,
    };
  });
  assert.ok(
    Math.abs(twoSplitLayout.cards[0].width - twoSplitLayout.cards[1].width) < 1,
    'two split charts divide the row equally',
  );
  assert.ok(
    Math.abs(twoSplitLayout.cards[0].height - twoSplitLayout.cards[1].height) < 1 &&
    Math.abs(twoSplitLayout.cards[0].top - twoSplitLayout.cards[1].top) < 1,
    'split charts distribute the available vertical space evenly',
  );
  assert.ok(
    Math.max(...twoSplitLayout.cards.map(card => card.bottom)) >=
      twoSplitLayout.viewportHeight - 32,
    `a single split row stretches to the fullscreen bottom edge: ${JSON.stringify(twoSplitLayout)}`,
  );

  const splitAxisClearance = await page.evaluate(() => {
    const labels = [...document.querySelectorAll('.plant-overview-trend-axis-label')];
    const split = document.querySelector('.plant-overview-trend-split');
    return {
      labelBottom:Math.max(...labels.map(label => label.getBoundingClientRect().bottom)),
      splitTop:split.getBoundingClientRect().top,
    };
  });
  assert.ok(
    splitAxisClearance.splitTop >= splitAxisClearance.labelBottom,
    'shared time labels remain above the split chart cards',
  );

  const splitActionIconSize = await page.locator(
    '.plant-trend-split-action.is-size .plant-trend-split-action-icon'
  ).first().evaluate(icon => icon.getBoundingClientRect().width);
  assert.equal(splitActionIconSize, 15);

  const firstSplitBody = page.locator('.plant-trend-split-body').first();
  const firstSplitBox = await firstSplitBody.boundingBox();
  const splitBorderBeforeHover = await page.locator('.plant-trend-split-card').first()
    .evaluate(card => getComputedStyle(card).borderTopColor);
  await page.mouse.move(
    firstSplitBox.x + firstSplitBox.width * .2,
    firstSplitBox.y + firstSplitBox.height * .5,
  );
  await page.waitForFunction(() => {
    const readouts = [...document.querySelectorAll('.plant-trend-split-readout')];
    return readouts.length === 2 && readouts.every(readout => !readout.hidden) &&
      !document.querySelector('.plant-overview-trend-readout')?.hidden;
  });
  if (process.env.CAPTURE_SPLIT_SYNC === '1') {
    await page.screenshot({path:'tests/output/split-sync.png', fullPage:false});
  }
  const synchronizedReadout = await page.evaluate(() => ({
    mainIndex:document.querySelector('.plant-overview-trend-crosshair')?.dataset.index,
    splitIndexes:[...document.querySelectorAll('.plant-trend-split-crosshair')]
      .map(crosshair => crosshair.dataset.index),
    times:[
      document.querySelector('.plant-overview-trend-readout-time')?.textContent || '',
      ...[...document.querySelectorAll('.plant-trend-split-readout-time')]
        .map(time => time.textContent || ''),
    ],
  }));
  assert.ok(synchronizedReadout.mainIndex !== undefined);
  assert.deepEqual(
    synchronizedReadout.splitIndexes,
    [synchronizedReadout.mainIndex, synchronizedReadout.mainIndex],
    'all split charts share the hovered time index',
  );
  assert.equal(new Set(synchronizedReadout.times).size, 1, 'all chart tooltips show the same timestamp');
  const splitTooltipSurface = await page.evaluate(() => ({
    materialCounts:[...document.querySelectorAll('.plant-trend-split-readout')]
      .map(readout => readout.querySelectorAll(':scope>.wd-glass-material').length),
    isolation:[...document.querySelectorAll('.plant-trend-split-readout')]
      .map(readout => getComputedStyle(readout).isolation),
    borderColor:document.querySelector('.plant-trend-split-card').style.borderColor ||
      getComputedStyle(document.querySelector('.plant-trend-split-card')).borderTopColor,
    lineWidth:getComputedStyle(document.querySelector('.plant-trend-split-card .plant-overview-chart-line.is-data')).strokeWidth,
  }));
  assert.deepEqual(splitTooltipSurface.materialCounts, [1, 1]);
  assert.deepEqual(splitTooltipSurface.isolation, ['auto', 'auto']);
  assert.equal(splitTooltipSurface.borderColor, splitBorderBeforeHover, 'hovering a split chart does not add a dark border');
  assert.equal(splitTooltipSurface.lineWidth, '1.6px');
  const splitTooltipAvoidance = await page.evaluate(() => (
    [...document.querySelectorAll('.plant-trend-split-card')].map(card => {
      const body=card.querySelector('.plant-trend-split-body').getBoundingClientRect();
      const svg=card.querySelector('.plant-trend-split-svg').getBoundingClientRect();
      const crosshair=card.querySelector('.plant-trend-split-crosshair');
      const crosshairX=Number(crosshair.getAttribute('x1')) / 1000;
      const readout=card.querySelector('.plant-trend-split-readout').getBoundingClientRect();
      const focusX=svg.left+svg.width*crosshairX;
      return {
        focusX,
        left:readout.left,
        right:readout.right,
        bodyCenter:body.top+body.height/2,
        readoutCenter:readout.top+readout.height/2,
        gap:readout.right<=focusX?focusX-readout.right:readout.left-focusX,
      };
    })
  ));
  assert.ok(
    splitTooltipAvoidance.every(item =>
      item.right <= item.focusX - 5.5 || item.left >= item.focusX + 5.5
    ),
    `split readouts stay on the side away from the hovered curve: ${JSON.stringify(splitTooltipAvoidance)}`,
  );
  assert.ok(
    splitTooltipAvoidance.every(item => item.gap >= 5.5 && item.gap <= 20),
    'split readouts stay next to the crosshair instead of drifting to the card edge',
  );
  assert.ok(
    splitTooltipAvoidance.every(item => Math.abs(item.bodyCenter-item.readoutCenter) <= 2),
    'split readouts stay vertically centered in their chart bodies',
  );
  const mainTooltipAvoidance = await page.evaluate(() => {
    const plot=document.querySelector('.plant-overview-trend-plot').getBoundingClientRect();
    const crosshair=document.querySelector('.plant-overview-trend-crosshair');
    const crosshairX=plot.left+Number(crosshair.getAttribute('x1')) / 1000 * plot.width;
    const readout=document.querySelector('.plant-overview-trend-readout').getBoundingClientRect();
    return {
      crosshairX,
      left:readout.left,
      right:readout.right,
      plotCenter:plot.top+plot.height/2,
      readoutCenter:readout.top+readout.height/2,
      gap:readout.right<=crosshairX?crosshairX-readout.right:readout.left-crosshairX,
    };
  });
  assert.ok(
    mainTooltipAvoidance.right < mainTooltipAvoidance.crosshairX - 6 ||
      mainTooltipAvoidance.left > mainTooltipAvoidance.crosshairX + 6,
    `the main readout stays on the side away from the hovered curve: ${JSON.stringify(mainTooltipAvoidance)}`,
  );
  assert.ok(
    mainTooltipAvoidance.gap >= 6 && mainTooltipAvoidance.gap <= 20,
    'the main readout stays next to the crosshair instead of drifting to the plot edge',
  );
  assert.ok(
    Math.abs(mainTooltipAvoidance.plotCenter-mainTooltipAvoidance.readoutCenter) <= 2,
    'the main readout stays vertically centered in the fullscreen plot',
  );

  await page.locator('.plant-trend-split-title').first().click();
  const compactSplitMenu = page.getByRole('dialog', {name:'Grid(Meter) metrics'});
  await compactSplitMenu.waitFor({state:'visible'});
  const compactSplitMenuBox = await compactSplitMenu.boundingBox();
  assert.ok(compactSplitMenuBox.width <= 500.5, 'the group metrics popover is narrower');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(650);

  await page.locator('.plant-trend-split-card').first().locator('.plant-trend-split-action.is-size').click();
  assert.equal(
    await page.locator('.plant-trend-split-card').first().evaluate(card => card.classList.contains('is-big')),
    true,
  );
  await page.locator('.plant-trend-split-card').first().locator('.plant-trend-split-action.is-remove').click();
  await page.waitForFunction(() => document.querySelectorAll('.plant-trend-split-card').length === 1);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('.plant-overview-trend')?.dataset.fullscreen);
  await page.waitForFunction(() => !document.querySelector('.plant-overview-trend.is-fullscreen-exit-snapshot'));
  assert.equal(await page.locator('.plant-trend-split-card').count(), 0);
  assert.equal(
    await page.locator('.plant-overview-trend-split').isVisible(),
    false,
    'leaving fullscreen discards split charts and restores the single overview chart',
  );

  const faultPlot = trend.locator('.plant-overview-trend-plot');
  const faultPlotBox = await faultPlot.boundingBox();
  await page.mouse.click(faultPlotBox.x + faultPlotBox.width * .45, faultPlotBox.y + faultPlotBox.height * .4);
  await page.waitForFunction(() => document.querySelector('.plant-overview-trend-readout')?.classList.contains('is-pinned'));
  await trend.locator('.plant-overview-trend-readout-close').click();
  assert.equal(await trend.locator('.plant-overview-trend-replacement').count(), 1);
  const replacementMarkerGeometry = await trend.locator('.plant-overview-trend-replacement').evaluate(marker => {
    const image=marker.querySelector('img').getBoundingClientRect();
    const plot=marker.closest('.plant-overview-trend-plot').getBoundingClientRect();
    return {
      centerDelta:Math.abs((image.top+image.height/2)-(plot.top+plot.height/2)),
      insidePlot:image.top>=plot.top-1&&image.bottom<=plot.bottom+1,
    };
  });
  assert.ok(replacementMarkerGeometry.centerDelta <= 1, 'the replacement marker icon sits on the chart centre line');
  assert.equal(replacementMarkerGeometry.insidePlot, true);

  const stableTrendGeometry = () => trend.evaluate(element => {
    const rect = selector => {
      const rect = document.querySelector(selector).getBoundingClientRect();
      return {top:rect.top, bottom:rect.bottom, height:Math.round(rect.height)};
    };
    const trendRect = rect('.plant-overview-trend');
    const chart = rect('.plant-overview-chart');
    const plot = rect('.plant-overview-trend-plot');
    const zoom = rect('.plant-overview-trend-zoom');
    const tags = rect('.plant-overview-trend-tags');
    const statistics = rect('.plant-overview-stats');
    return {
      trendHeight:trendRect.height,
      chartOffset:Math.round(chart.top-trendRect.top),
      chartHeight:chart.height,
      plotOffset:Math.round(plot.top-trendRect.top),
      plotHeight:plot.height,
      zoomOffset:Math.round(zoom.top-trendRect.top),
      zoomHeight:zoom.height,
      tagsOffset:Math.round(tags.top-trendRect.top),
      tagsHeight:tags.height,
      statisticsGap:Math.round(statistics.top-trendRect.bottom),
      statisticsHeight:statistics.height,
    };
  });
  const geometryBeforeFault = await stableTrendGeometry();
  await trend.locator('.plant-overview-trend-metrics-button').click();
  const faultMenu = page.getByRole('dialog', {name:'Trend metrics'});
  await faultMenu.waitFor({state:'visible'});
  await faultMenu.locator('.plant-trend-metric-row[data-field="errorFault"]').click();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('.plant-overview-trend-faults')?.hidden);
  await page.waitForFunction(() => document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready');
  assert.deepEqual(
    await stableTrendGeometry(),
    geometryBeforeFault,
    'loading the Fault overlay must not move the chart, timeline, tags or Statistics',
  );
  assert.equal(await trend.locator('.plant-overview-trend-fault-event').count(), 2);
  assert.equal(await trend.locator('.plant-overview-trend-fault-head').count(), 0, 'the fault overlay has no visible heading');
  assert.equal(await trend.locator('.plant-overview-trend-fault-empty').count(), 0, 'the fault overlay does not reserve an empty row');
  const faultLane = await trend.locator('.plant-overview-trend-fault-track').evaluate(track => ({
    background: getComputedStyle(track).backgroundColor,
    boxShadow: getComputedStyle(track).boxShadow,
    width: Math.round(track.getBoundingClientRect().width),
    trendWidth: Math.round(track.closest('.plant-overview-trend').getBoundingClientRect().width),
    height:Math.round(track.getBoundingClientRect().height),
    lanes:[...track.querySelectorAll('.plant-overview-trend-fault-event')]
      .map(event => Number(event.dataset.lane)),
    laneTops:[...track.querySelectorAll('.plant-overview-trend-fault-event')]
      .map(event => Math.round(event.getBoundingClientRect().top-track.getBoundingClientRect().top)),
    eventHeight:track.querySelector('.plant-overview-trend-fault-event')?.getBoundingClientRect().height || 0,
    guides:track.querySelectorAll('.plant-overview-trend-fault-guide').length,
  }));
  assert.equal(faultLane.background, 'rgba(0, 0, 0, 0)', 'the fault overlay has no grey plate');
  assert.equal(faultLane.boxShadow, 'none', 'the fault overlay has no inset lane border');
  assert.ok(Math.abs(faultLane.width - faultLane.trendWidth) < 1, 'fault events span the complete trend width');
  assert.ok(new Set(faultLane.lanes).size >= 2, 'overlapping faults are assigned to separate rows');
  assert.ok(Math.max(...faultLane.laneTops) - Math.min(...faultLane.laneTops) >= 8, 'fault rows have visible vertical separation');
  assert.ok(faultLane.eventHeight > 5 && faultLane.eventHeight < 14, 'multiple faults share the fixed lane height with thinner bars');
  assert.equal(faultLane.guides, new Set(faultLane.lanes).size, 'each occupied fault row keeps a guide line');
  assert.equal(faultLane.height, 28, 'the fault overlay keeps its original fixed height');
  await trendPlot.focus();
  await page.keyboard.press('ArrowRight');
  await page.locator('.plant-overview-trend-readout').waitFor({state:'visible'});
  await trend.locator('.plant-overview-trend-fault-event').first().hover();
  await page.waitForFunction(() => document.querySelector('.plant-trend-event-tooltip') !== null);
  await page.waitForTimeout(120);
  const faultTooltipContrast = await page.locator('.plant-trend-event-tooltip').evaluate(tooltip => {
    const label=tooltip.querySelector('.plant-trend-event-tooltip-label');
    const value=tooltip.querySelector('.plant-trend-event-tooltip-value');
    const tooltipRect=tooltip.getBoundingClientRect();
    const plotRect=document.querySelector('.plant-overview-trend-plot').getBoundingClientRect();
    return {
      labelColor:getComputedStyle(label).color,
      valueColor:getComputedStyle(value).color,
      abovePlot:tooltipRect.bottom<=plotRect.top,
      readoutHidden:document.querySelector('.plant-overview-trend-readout').hidden,
      crosshairHidden:document.querySelector('.plant-overview-trend-crosshair').hasAttribute('hidden'),
    };
  });
  assert.equal(
    faultTooltipContrast.labelColor,
    faultTooltipContrast.valueColor,
    'fault tooltip field labels use the same readable ink as their values',
  );
  assert.equal(faultTooltipContrast.abovePlot, true, 'fault details open above the line chart');
  assert.equal(faultTooltipContrast.readoutHidden, true, 'fault details dismiss the line-chart readout');
  assert.equal(faultTooltipContrast.crosshairHidden, true, 'fault details clear the background crosshair');

  await trend.locator('.plant-overview-trend-metrics-button').click();
  const statusMenu = page.getByRole('dialog', {name:'Trend metrics'});
  await statusMenu.waitFor({state:'visible'});
  await statusMenu.locator('.plant-trend-group[data-group="status"] .plant-trend-group-split').click();
  await page.waitForFunction(() =>
    document.querySelector('.plant-trend-split-card[data-group="status"]') &&
    document.querySelector('.plant-overview-trend')?.dataset.fullscreen === 'true'
  );
  await page.waitForFunction(() =>
    !document.querySelector('.plant-overview-trend')?.dataset.fullscreenMotion
  );
  const splitFaultLayout = await page.locator(
    '.plant-trend-split-card[data-group="status"] .plant-trend-split-faults'
  ).evaluate(layer => ({
    height:layer.getBoundingClientRect().height,
    bars:[...layer.querySelectorAll('.plant-overview-trend-fault-event')]
      .map(event => event.getBoundingClientRect().height),
  }));
  assert.equal(splitFaultLayout.height, 28, 'the Status split chart keeps the fixed fault area height');
  assert.ok(
    splitFaultLayout.bars.every(height => height > 5 && height < 14),
    'the Status split chart divides the same area into thinner fault bars',
  );
  await page.locator(
    '.plant-trend-split-card[data-group="status"] .plant-trend-split-action.is-remove'
  ).click();
  await trend.locator('.plant-overview-trend-fullscreen').click();
  await page.waitForFunction(() => !document.querySelector('.plant-overview-trend')?.dataset.fullscreen);

  await page.goto(`${origin}/plants/p01?device=inverter`, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await settle(page);
  assert.deepEqual(
    await page.locator('.plant-overview-context-item').allTextContents(),
    ['Normal', 'Online', '2°C · Partly cloudy', 'Åmål, Sweden · 08:15']
  );
  assert.equal(
    await page.locator('.plant-overview-context-item').first()
      .locator('.plants-health-glyph--green').count(),
    1,
    'Normal reuses the green Plants-list health glyph',
  );
  assert.equal(
    await page.locator('.plant-overview-context-item').nth(1)
      .locator('.plants-connection-glyph--online').count(),
    1,
    'Online reuses the Plants-list connection glyph',
  );
  assert.equal((await page.locator('.plant-overview-ops-count').first().textContent()).trim(), '2 alerts');
  assert.deepEqual(await page.locator('.plant-overview-faults .fault-warning-code').allTextContents(), ['4300', '8093']);
  assert.equal(await page.locator('.plant-overview-faults .fault-warning-code-kind').count(), 0);
  assert.deepEqual(
    (await page.locator('.plant-overview-log-message').allTextContents()).slice(0,2),
    [
      'Completed the planned inspection and verified that the inverter and battery communication were stable after the service visit.',
      'Grid voltage briefly exceeded the configured warning threshold.'
    ]
  );
  await page.goto(`${origin}/plants/p04`, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await settle(page);
  assert.deepEqual(
    (await page.locator('.plant-overview-context-item').allTextContents()).slice(0,2),
    ['Attention', 'Partially online'],
  );
  assert.equal(
    await page.locator('.plant-overview-context-item').first()
      .locator('.plants-health-glyph--red').count(),
    1,
    'Attention reuses the red Plants-list health glyph',
  );
  assert.equal(
    await page.locator('.plant-overview-context-item').nth(1)
      .locator('.plants-connection-glyph--partial').count(),
    1,
    'Partially online reuses the Plants-list partial connection glyph',
  );
  await page.goto(`${origin}/plants/p25?device=inverter`, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await settle(page);
  assert.equal(await page.locator('.plant-overview-ticket-section .plant-overview-ops-count').count(), 0, 'an empty ticket card omits the None count');
  const emptyTicketLayout = await page.evaluate(() => {
    const card = document.querySelector('.plant-overview-ticket-section');
    const copyNode = card.querySelector('.plant-overview-empty-copy');
    const copy = copyNode.getBoundingClientRect();
    const emptyNode = card.querySelector('.plant-overview-ticket-empty');
    const empty = emptyNode.getBoundingClientRect();
    const body = card.querySelector('.plant-overview-ticket-body').getBoundingClientRect();
    return {
      horizontal:Math.abs((empty.left+empty.width/2)-(body.left+body.width/2)),
      copyCenter:copy.top+copy.height/2,
      bodyCenter:body.top+body.height/2-6,
      transform:getComputedStyle(emptyNode).transform,
      whiteSpace:getComputedStyle(copyNode).whiteSpace
    };
  });
  assert.ok(emptyTicketLayout.horizontal < 1 && Math.abs(emptyTicketLayout.copyCenter-emptyTicketLayout.bodyCenter) < 1, 'the empty ticket state centers with a slight upward optical offset');
  assert.equal(emptyTicketLayout.transform, 'matrix(1, 0, 0, 1, 0, -6)');
  assert.equal(emptyTicketLayout.whiteSpace, 'nowrap', 'the ongoing ticket empty state stays on one line');

  await page.goto(`${origin}/plants/p02?device=inverter`, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await settle(page);
  await page.locator('.plant-overview-device[data-device="bms"]').click();
  await settle(page);
  assert.match(page.url(), /\/plants\/p02\?device=bms$/);
  assert.equal(await page.locator('.plant-overview-device[data-device="bms"]').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('.plant-overview-day-statistics').count(), 0, 'device-specific summary replaces the inverter day board');
  assert.equal(await page.locator('.plant-overview-device-statistics[data-device-statistics="bms"]').count(), 1, 'Battery uses the full device statistics module');
  const deviceStatsGeometry = await page.evaluate(() => {
    const stats = document.querySelector('.plant-overview-device-statistics').getBoundingClientRect();
    const trend = document.querySelector('.plant-overview-trend').getBoundingClientRect();
    return {
      height: stats.height,
      trendHeight: trend.height,
      overflow: document.querySelector('.plant-overview-device-statistics').scrollHeight -
        document.querySelector('.plant-overview-device-statistics').clientHeight
    };
  });
  assert.equal(deviceStatsGeometry.height, 160, 'Battery statistics uses the lower fixed device-statistics height');
  assert.ok(deviceStatsGeometry.trendHeight >= 245, 'the lower statistics row preserves the Energy trend minimum while releasing height at viewport heights that can absorb it');
  assert.ok(deviceStatsGeometry.overflow <= 1, 'Battery statistics fits without internal clipping');
  await page.setViewportSize({width:1400,height:1261});
  await settle(page);
  await page.waitForFunction(() =>
    document.querySelector('.plant-overview-trend')?.getBoundingClientRect().height >= 400
  );
  const tallDeviceGeometry = await page.evaluate(() => ({
    stats:document.querySelector('.plant-overview-device-statistics').getBoundingClientRect().height,
    trend:document.querySelector('.plant-overview-trend').getBoundingClientRect().height,
  }));
  assert.deepEqual(
    tallDeviceGeometry,
    {stats:160, trend:433},
    'the single-row context and released statistics height expand Energy trend at the reference viewport',
  );
  await page.setViewportSize({width:1440,height:900});
  await settle(page);
  assert.equal(await page.locator('.plant-device-statistics-card').count(), 4, 'Battery uses one summary card and three compact impact cards');
  assert.deepEqual(
    await page.locator('.plant-device-statistics-battery-label').allTextContents(),
    ['Total charged', 'Total discharged'],
    'Battery summary keeps the two lifetime charge values',
  );
  assert.equal(await page.locator('.plant-device-statistics-trend-line').count(), 1, 'Battery renders its recent 30-day charge trend');
  const batteryTrendDot = await page.locator('.plant-device-statistics-trend-last').evaluate(dot => {
    const box=dot.getBoundingClientRect();
    return {width:box.width,height:box.height,border:getComputedStyle(dot).borderTopWidth};
  });
  assert.ok(Math.abs(batteryTrendDot.width-batteryTrendDot.height)<.1, 'Battery trend endpoint stays circular');
  assert.notEqual(batteryTrendDot.border, '0px', 'Battery trend endpoint keeps its outline');
  assert.deepEqual(
    (await page.locator('.plant-device-statistics-impact-label').allTextContents()),
    ['Coal saved', 'CO2 emission avoided', 'Trees saved'],
    'Battery keeps every environmental saving metric from the online statistics module',
  );
  const batteryCardStyle = await page.locator('.plant-device-statistics-card').first().evaluate(card => ({
    background:getComputedStyle(card).backgroundColor,
    radius:getComputedStyle(card).borderRadius,
  }));
  assert.equal(batteryCardStyle.background, 'rgba(0, 0, 0, 0)', 'Battery statistics stays transparent like the rest of the site');
  assert.equal(batteryCardStyle.radius, '0px', 'Battery statistics does not add a private grey card surface');
  assert.equal(await page.locator('.plant-device-statistics-impact-icon').count(), 3, 'Battery impact values keep compact semantic icons');
  const impactLayout = await page.locator('.plant-device-statistics-impact-list').evaluate(list => {
    const items=[...list.children].map(item => {
      const icon=item.querySelector('.plant-device-statistics-impact-icon').getBoundingClientRect();
      const copy=item.querySelector('.plant-device-statistics-impact-copy').getBoundingClientRect();
      return {x:item.getBoundingClientRect().x,iconBottom:icon.bottom,copyTop:copy.top};
    });
    return {
      columns:getComputedStyle(list).gridTemplateColumns.split(' ').length,
      items,
    };
  });
  assert.equal(impactLayout.columns, 3, 'Battery environmental values use a horizontal three-column group');
  assert.equal(
    impactLayout.items.every(item => item.iconBottom <= item.copyTop + 1),
    true,
    'Battery environmental icons sit above their values',
  );
  const batteryColumns = await page.locator('.plant-device-statistics-layout.is-battery').evaluate(layout => {
    const children=[...layout.children].map(child=>child.getBoundingClientRect().width);
    return {left:children[0],right:children[1],total:children[0]+children[1]};
  });
  assert.ok(
    batteryColumns.left/batteryColumns.total >= .47 &&
      batteryColumns.left/batteryColumns.total <= .53,
    'Battery summary and impact columns use an even half-and-half split',
  );
  assert.equal(await page.locator('.plant-overview-chart-line').count(), 6, 'Battery uses the online default metric set without a text legend');
  const batteryLineLayouts = await page.locator('.plant-overview-chart-line.is-data').evaluateAll(lines =>
    lines.map(line => ({
      group:line.dataset.scaleGroup,
      min:line.dataset.scaleMin,
      span:line.dataset.scaleSpan,
      center:Number(line.dataset.scaleCenter),
      amplitude:Number(line.dataset.scaleAmplitude),
      smooth:/C/.test(line.getAttribute('d')||'')
    }))
  );
  const batteryScales = new Map();
  for(const item of batteryLineLayouts){
    assert.ok(item.group&&item.smooth);
    assert.ok(Number.isFinite(item.center)&&Number.isFinite(item.amplitude));
    const scale=`${item.min}:${item.span}`;
    if(!batteryScales.has(item.group))batteryScales.set(item.group,scale);
    assert.equal(scale,batteryScales.get(item.group),'Battery metrics sharing a unit share their scale');
  }
  await page.locator('.plant-overview-trend-metrics-button').click();
  const batteryMetrics = page.getByRole('dialog', {name:'Trend metrics'});
  await batteryMetrics.waitFor({state:'visible'});
  const batteryMetricsContract = await batteryMetrics.evaluate(menu => {
    const selectedStyle=getComputedStyle(
      menu.querySelector('.plant-trend-metric-row.is-selected'),
    );
    const selectedTabStyle=getComputedStyle(
      document.querySelector('.plants-detail-tab[aria-current="page"]'),
    );
    return {
      width:menu.offsetWidth,
      groupHeads:menu.querySelectorAll('.plant-trend-group-head').length,
      groupCards:menu.querySelectorAll('.plant-trend-group').length,
      flatLists:menu.querySelectorAll('.plant-trend-flat-list').length,
      labels:[...menu.querySelectorAll('.plant-trend-metric-label')].map(label => label.textContent.trim()),
      flatRows:[...menu.querySelectorAll('.plant-trend-flat-row')].map(row => ({
        kind:row.dataset.rowKind,
        labels:[...row.querySelectorAll('.plant-trend-metric-label')]
          .map(label => label.textContent.trim()),
        widths:[...row.querySelectorAll('.plant-trend-metric-row')]
          .map(button => button.getBoundingClientRect().width),
        clipped:[...row.querySelectorAll('.plant-trend-metric-label')]
          .some(label => label.scrollWidth > label.clientWidth + 1),
      })),
      selectedStyle:[
        selectedStyle.backgroundColor,
        selectedStyle.color,
        selectedStyle.boxShadow,
      ],
      selectedTabStyle:[
        selectedTabStyle.backgroundColor,
        selectedTabStyle.color,
        selectedTabStyle.boxShadow,
      ],
    };
  });
  assert.ok(batteryMetricsContract.width <= 340, 'Battery Metrics uses the compact flat-menu width');
  assert.equal(batteryMetricsContract.groupHeads, 0, 'Battery Metrics does not render group headings');
  assert.equal(batteryMetricsContract.groupCards, 0, 'Battery Metrics does not wrap rows in group cards');
  assert.equal(batteryMetricsContract.flatLists, 1, 'Battery Metrics renders one vertical list');
  assert.deepEqual(
    batteryMetricsContract.labels,
    [
      'Fault & Warnings',
      'SOC(%)',
      'CCL(A)',
      'DCL(A)',
      'Max. Cell(V)(ID)',
      'Min. Cell(V)(ID)',
      'SOH(%)',
      'Current(A)',
      'Voltage(V)',
      'Power(W)',
      'Total Charged(kWh)',
      'Total Discharged(kWh)',
    ],
    'Battery Metrics preserves the online legend order',
  );
  assert.deepEqual(
    batteryMetricsContract.flatRows.map(row => ({kind:row.kind, labels:row.labels})),
    [
      {kind:'single', labels:['Fault & Warnings']},
      {kind:'single', labels:['SOC(%)']},
      {kind:'pair', labels:['CCL(A)', 'DCL(A)']},
      {kind:'pair', labels:['Max. Cell(V)(ID)', 'Min. Cell(V)(ID)']},
      {kind:'single', labels:['SOH(%)']},
      {kind:'pair', labels:['Current(A)', 'Voltage(V)']},
      {kind:'single', labels:['Power(W)']},
      {kind:'pair', labels:['Total Charged(kWh)', 'Total Discharged(kWh)']},
    ],
    'Battery Metrics keeps important values full-width and pairs related readings',
  );
  assert.ok(
    batteryMetricsContract.flatRows
      .filter(row => row.kind === 'pair')
      .every(row => Math.abs(row.widths[0] - row.widths[1]) <= 1),
    'paired Battery readings share equal-width cells',
  );
  assert.equal(
    batteryMetricsContract.flatRows.some(row => row.clipped),
    false,
    'paired Battery labels remain fully readable without ellipsis',
  );
  assert.deepEqual(
    batteryMetricsContract.selectedStyle,
    batteryMetricsContract.selectedTabStyle,
    'selected Battery readings reuse the selected page-tab style',
  );
  await page.keyboard.press('Escape');
  await batteryMetrics.waitFor({state:'hidden'});
  const batteryPlot = page.locator('.plant-overview-trend-plot');
  await batteryPlot.scrollIntoViewIfNeeded();
  const batteryPlotBox = await batteryPlot.boundingBox();
  await page.mouse.move(
    batteryPlotBox.x + batteryPlotBox.width * .42,
    batteryPlotBox.y + batteryPlotBox.height * .5,
  );
  await page.locator('.plant-overview-trend-readout').waitFor({state:'visible'});
  const batteryReadout = await page.locator('.plant-overview-trend-readout').evaluate(readout => ({
    flat:readout.classList.contains('is-flat'),
    groupHeads:readout.querySelectorAll('.plant-overview-trend-readout-group-head').length,
    columns:readout.querySelectorAll('.plant-overview-trend-readout-column.is-flat').length,
    labels:[...readout.querySelectorAll('.plant-overview-trend-readout-label')]
      .map(label => label.textContent.trim()),
  }));
  assert.equal(batteryReadout.flat, true, 'Battery readout uses the flat surface branch');
  assert.equal(batteryReadout.groupHeads, 0, 'Battery readout omits group headings');
  assert.equal(batteryReadout.columns, 1, 'Battery readout keeps one vertical column');
  assert.deepEqual(
    batteryReadout.labels,
    [
      'SOC(%)',
      'CCL(A)',
      'DCL(A)',
      'Max. Cell(V)(ID)',
      'Min. Cell(V)(ID)',
      'Power(W)',
    ],
    'Battery readout follows the same online metric order as Metrics',
  );
  await page.mouse.move(0, 0);
  assert.equal(
    await page.locator('.plant-overview-trend-system').count(),
    0,
    'two trend systems switch to the shared segmented control',
  );
  const systemSwitch = page.locator('.plant-overview-trend-system-switch');
  await systemSwitch.waitFor({state:'visible'});
  const systemControlPosition = await page.evaluate(() => {
    const metrics=document.querySelector('.plant-overview-trend-metrics-button').getBoundingClientRect();
    const system=document.querySelector('.plant-overview-trend-system-switch').getBoundingClientRect();
    const trailing=document.querySelector('.plant-overview-trend-trailing-actions').getBoundingClientRect();
    return {
      systemLeft:system.left,
      systemRight:system.right,
      systemWidth:system.width,
      metricsLeft:metrics.left,
      metricsRight:metrics.right,
      trailingLeft:trailing.left,
    };
  });
  assert.ok(systemControlPosition.systemRight < systemControlPosition.metricsLeft);
  assert.ok(systemControlPosition.systemRight < systemControlPosition.trailingLeft);
  assert.ok(systemControlPosition.systemWidth < 240, 'two-system switch width hugs its labels');
  await systemSwitch.evaluate(control => {
    control.dataset.motionStable = 'true';
    window.__metricSwitchWidthBefore =
      document.querySelector('.plant-overview-trend-metrics-button').getBoundingClientRect().width;
    const label=document.querySelector('.plant-overview-trend-metrics-label');
    new MutationObserver(() => {
      if(label.textContent !== 'Cells') return;
      queueMicrotask(() => {
        const button=document.querySelector('.plant-overview-trend-metrics-button');
        window.__metricSwitchMotion = button.getAnimations().map(animation =>
          animation.effect.getTiming().duration
        );
      });
    }).observe(label, {childList:true,characterData:true,subtree:true});
  });
  await page.getByRole('tab', {name:'Cell'}).click();
  await page.waitForFunction(() =>
    document.querySelector('.plant-overview-trend')?.dataset.trendMode === 'cells' &&
    document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready'
  );
  await page.waitForTimeout(350);
  const cellModeContract = await page.evaluate(() => ({
    label:document.querySelector('.plant-overview-trend-metrics-label')?.textContent || '',
    system:document.querySelector('.plant-overview-trend-system-switch')?.innerText || '',
    systemStable:document.querySelector('.plant-overview-trend-system-switch')?.dataset.motionStable,
    tagsHidden:document.querySelector('.plant-overview-trend-tags')?.hidden,
    lines:document.querySelectorAll('.plant-overview-chart-line.is-data').length,
    metricWidthBefore:window.__metricSwitchWidthBefore,
    metricWidthAfter:document.querySelector('.plant-overview-trend-metrics-button').getBoundingClientRect().width,
    metricMotion:window.__metricSwitchMotion || [],
  }));
  assert.equal(cellModeContract.label, 'Cells');
  assert.match(cellModeContract.system, /System\s+Cell/);
  assert.equal(cellModeContract.systemStable, 'true', 'system switching keeps the same segmented-control DOM');
  assert.equal(cellModeContract.tagsHidden, true, 'Cell charts do not show Battery metric tags');
  assert.equal(cellModeContract.lines, 25, 'Cell chart defaults to 24 cells plus Cluster SOC');
  const cellVoltageLayouts = await page.locator(
    '.plant-overview-chart-line.is-data[data-scale-group="cell-voltage"]'
  ).evaluateAll(lines => lines.map(line => ({
    center:Number(line.dataset.scaleCenter),
    amplitude:Number(line.dataset.scaleAmplitude),
    layered:line.dataset.scaleLayered==='true'
  })));
  assert.equal(cellVoltageLayouts.length, 24, 'all selected cell voltages keep their own rendered lane');
  assert.equal(
    new Set(cellVoltageLayouts.map(item => item.center)).size,
    24,
    'Cell voltage lines use distinct vertical centers to avoid exact overlap'
  );
  assert.ok(
    cellVoltageLayouts.every(item => item.layered && item.amplitude > 0 && item.amplitude < .03),
    'dense Cell lanes stay layered with restrained amplitude'
  );
  assert.ok(
    cellModeContract.metricMotion.some(duration => Number(duration) >= 240),
    'Metrics / Cells label changes use a natural width and fade transition',
  );
  assert.ok(
    Math.abs(cellModeContract.metricWidthAfter - cellModeContract.metricWidthBefore) >= 4,
    'the Metrics / Cells trigger width follows its adaptive label',
  );
  await page.locator('.plant-overview-trend-metrics-button').click();
  const cellMenu = page.getByRole('dialog', {name:'Cell chart data'});
  await cellMenu.waitFor({state:'visible'});
  assert.deepEqual(
    await cellMenu.locator('.plant-trend-cell-category-row .plant-trend-metric-label')
      .allTextContents(),
    [
      'Module voltage [V]',
      'Cell voltage [V]',
      'Balance status',
      'Cluster SOC [%]',
      'Module balance',
    ],
  );
  assert.deepEqual(
    await cellMenu.locator('.plant-trend-cell-module-option').allTextContents(),
    ['Bat #1', 'Bat #2', 'Bat #3', 'Bat #4'],
  );
  const cellMenuOptionStyles = await cellMenu.evaluate(menu => {
    const category=menu.querySelector('.plant-trend-cell-category-row');
    const module=menu.querySelector('.plant-trend-cell-module-option');
    return {
      categoryClasses:[...category.classList],
      moduleClasses:[...module.classList],
      categoryHeight:category.getBoundingClientRect().height,
      moduleHeight:module.getBoundingClientRect().height,
      moduleColumns:getComputedStyle(menu.querySelector('.plant-trend-cell-module-list'))
        .gridTemplateColumns.split(' ').filter(Boolean).length,
    };
  });
  assert.ok(cellMenuOptionStyles.moduleClasses.includes('plant-trend-metric-row'));
  assert.ok(
    Math.abs(cellMenuOptionStyles.moduleHeight-cellMenuOptionStyles.categoryHeight)<=.1,
    'data and module choices share the same rendered row height',
  );
  assert.equal(cellMenuOptionStyles.moduleColumns, 3, 'module choices use three equal columns');
  await cellMenu.locator('[data-category="module-voltage"]').click();
  await page.waitForFunction(() =>
    document.querySelectorAll('.plant-overview-chart-line.is-data').length === 26
  );
  await cellMenu.locator('[data-category="cell-voltage"]').click();
  await page.waitForFunction(() =>
    document.querySelectorAll('.plant-overview-chart-line.is-data').length === 2
  );
  await cellMenu.locator('.plant-trend-cell-module-option[data-bmu-sn="stub-battery-2"]').click();
  await page.waitForFunction(() =>
    document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready' &&
    document.querySelectorAll('.plant-overview-chart-line.is-data').length === 4
  );
  await cellMenu.locator('.plant-trend-cell-module-option[data-bmu-sn="stub-battery-3"]').click();
  await page.waitForFunction(() =>
    document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready' &&
    document.querySelectorAll('.plant-overview-chart-line.is-data').length === 6
  );
  await cellMenu.locator('.plant-trend-cell-module-option[data-bmu-sn="stub-battery-4"]').click();
  await page.waitForFunction(() =>
    document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready' &&
    document.querySelectorAll('.plant-overview-chart-line.is-data').length === 6
  );
  assert.deepEqual(
    await cellMenu.locator('.plant-trend-cell-module-option.is-selected .plant-trend-metric-label')
      .allTextContents(),
    ['Bat #2', 'Bat #3', 'Bat #4'],
    'module selection keeps the last three clicked batteries',
  );
  await page.keyboard.press('Escape');
  await cellMenu.waitFor({state:'hidden'});
  const cellPlot = page.locator('.plant-overview-trend-plot');
  const cellPlotBox = await cellPlot.boundingBox();
  await page.mouse.move(
    cellPlotBox.x + cellPlotBox.width * .5,
    cellPlotBox.y + cellPlotBox.height * .5,
  );
  await page.locator('.plant-overview-trend-readout').waitFor({state:'visible'});
  const cellReadout = await page.locator('.plant-overview-trend-readout').evaluate(readout => ({
    cell:readout.classList.contains('is-cell'),
    flat:readout.classList.contains('is-flat'),
    groupHeads:readout.querySelectorAll('.plant-overview-trend-readout-group-head').length,
    soc:readout.querySelector('.plant-overview-trend-readout-cell-soc')?.textContent.trim() || '',
    modules:[...readout.querySelectorAll('.plant-overview-trend-readout-cell-module')]
      .map(card => ({
        name:card.querySelector('.plant-overview-trend-readout-cell-module-name')
          ?.textContent.trim() || '',
        summaries:[...card.querySelectorAll(
          '.plant-overview-trend-readout-cell-module-summary-label'
        )].map(label => label.textContent.trim()),
      })),
  }));
  assert.equal(cellReadout.cell, true);
  assert.equal(cellReadout.flat, false);
  assert.equal(cellReadout.groupHeads, 0);
  assert.deepEqual(
    cellReadout.modules.map(module => module.name),
    ['Bat #2', 'Bat #3', 'Bat #4'],
  );
  assert.ok(
    cellReadout.modules.every(module => module.summaries.includes('Module Voltage')),
    'every selected Cell module keeps its own module-voltage summary',
  );
  assert.match(cellReadout.soc, /Cluster SOC/);
  await page.mouse.move(0, 0);
  await page.locator('.plant-overview-trend-metrics-button').click();
  const emptyCellMenu = page.getByRole('dialog', {name:'Cell chart data'});
  await emptyCellMenu.waitFor({state:'visible'});
  await emptyCellMenu.locator('[data-category="module-voltage"]').click();
  await emptyCellMenu.locator('[data-category="cluster-soc"]').click();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() =>
    document.querySelector('.plant-overview-trend')?.dataset.trendState === 'empty'
  );
  const centeredCellState = await page.evaluate(() => {
    const trend=document.querySelector('.plant-overview-trend');
    const chart=document.querySelector('.plant-overview-chart').getBoundingClientRect();
    const plot=document.querySelector('.plant-overview-trend-plot').getBoundingClientRect();
    const state=document.querySelector('.plant-overview-trend-state').getBoundingClientRect();
    return {
      chartCenter:chart.top+chart.height/2,
      plotCenter:plot.top+plot.height/2,
      stateCenter:state.top+state.height/2,
      gridRows:getComputedStyle(trend).gridTemplateRows,
      padding:getComputedStyle(trend).getPropertyValue('--plant-overview-state-padding').trim(),
      offset:getComputedStyle(trend).getPropertyValue('--plant-overview-state-offset-y').trim(),
    };
  });
  assert.ok(
    Math.abs(centeredCellState.stateCenter-centeredCellState.chartCenter) <= 5,
    `Cell empty state centers in the complete chart area: ${JSON.stringify(centeredCellState)}`,
  );
  assert.deepEqual(
    [centeredCellState.padding, centeredCellState.offset],
    ['24px', '20px'],
    'chart empty states share one padding and vertical-offset control',
  );
  await page.locator('.plant-overview-trend-retry').evaluate(button => button.click());
  await page.waitForFunction(() =>
    document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready' &&
    document.querySelectorAll('.plant-overview-chart-line.is-data').length === 25
  );
  await page.locator('.plant-overview-faults .plant-overview-ops-head').click();
  await page.waitForFunction(() => document.querySelector('.fault-warning-view.is-dialog'));
  assert.match(page.url(), /\/plants\/p02\/faults\?device=bms$/);
  await page.locator('.fault-warning-modal .plants-device-dialog-close').click();
  await page.waitForFunction(() => location.pathname === '/plants/p02' && !document.querySelector('.fault-warning-modal'));
  assert.match(page.url(), /\/plants\/p02\?device=bms$/, 'returning from a child page preserves the active device');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  assert.match(page.url(), /\/plants\/p02\?device=bms$/);
  assert.equal(await page.locator('.plant-overview-device[data-device="bms"]').getAttribute('aria-pressed'), 'true');

  await page.goto(`${origin}/plants/p17`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  assert.equal(await page.locator('.plant-overview-device-rail').count(), 0, 'single-device plants hide the selector');
  assert.equal(await page.locator('.plant-overview-canvas.is-single-device').count(), 1);

  await page.goto(`${origin}/plants/missing`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  assert.equal((await page.locator('.plants-detail-title').textContent()).trim(), 'Plant not found');
  assert.equal(await page.locator('.plant-overview-missing').isVisible(), true);

  await page.goto(`${origin}/plants/p02?device=bms`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await page.setViewportSize({ width: 1227, height: 1270 });
  await settle(page);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    0,
    'the reference desktop size has no horizontal page overflow'
  );
  await page.screenshot({ path: 'tests/output/plant-overview-reference-size.png' });
  const heaterPage = await browser.newPage({ viewport:{width:1400,height:1270} });
  await heaterPage.goto(`${origin}/plants/p01?device=heater`, { waitUntil:'domcontentloaded' });
  await heaterPage.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await settle(heaterPage);
  const heaterStatistics = await heaterPage.locator(
    '.plant-overview-device-statistics[data-device-statistics="heater"]'
  ).evaluate(statistics => ({
    height:statistics.getBoundingClientRect().height,
    overflow:statistics.scrollHeight-statistics.clientHeight,
    periods:[...statistics.querySelectorAll('.plant-device-statistics-heater-period-title')]
      .map(period => period.textContent.trim()),
    labels:[...statistics.querySelectorAll('.plant-device-statistics-heater-label')]
      .map(label => label.textContent.trim()),
    rings:statistics.querySelectorAll('.plant-device-statistics-ring-value').length,
    cards:statistics.querySelectorAll('.plant-device-statistics-card').length,
  }));
  assert.equal(heaterStatistics.height, 160, 'Heater statistics shares the lower fixed device-statistics height');
  assert.ok(heaterStatistics.overflow <= 1, 'Heater statistics fits without clipping');
  assert.deepEqual(
    heaterStatistics.periods,
    ['Today', 'Total'],
    'Heater keeps today and lifetime statistics from the online module',
  );
  assert.deepEqual(
    heaterStatistics.labels,
    [
      'Solar energy', 'Grid energy',
      'Consumption ratio',
      'Solar energy', 'Grid energy',
      'Consumption ratio',
    ],
    'Heater preserves solar, grid and source-ratio fields for both periods',
  );
  assert.equal(heaterStatistics.rings, 2, 'Heater renders both today and lifetime source rings');
  assert.equal(heaterStatistics.cards, 0, 'Heater avoids grey card surfaces');
  assert.equal(
    await heaterPage.locator('.plant-device-statistics-heater-period').evaluateAll(periods =>
      periods.every(period => period.querySelectorAll('.plant-device-statistics-concentric-ring').length === 1)
    ),
    true,
    'Today and Total each own their ring and metrics',
  );
  assert.equal(
    await heaterPage.locator('.plant-device-statistics-heater-period').evaluateAll(periods =>
      periods.every(period => getComputedStyle(period).backgroundColor === 'rgba(0, 0, 0, 0)')
    ),
    true,
    'Today and Total use separate transparent sections',
  );
  assert.doesNotMatch(
    await heaterPage.locator('.plant-overview-device-statistics').innerText(),
    /Firmware|Model|Running status|Heating power|Systems/i,
    'Heater statistics omits low-value device metadata',
  );
  const heaterLineLayouts = await heaterPage.locator('.plant-overview-chart-line.is-data').evaluateAll(lines =>
    lines.map(line => ({
      group:line.dataset.scaleGroup,
      min:line.dataset.scaleMin,
      span:line.dataset.scaleSpan,
      center:Number(line.dataset.scaleCenter),
      amplitude:Number(line.dataset.scaleAmplitude),
      smooth:/C/.test(line.getAttribute('d')||'')
    }))
  );
  assert.ok(heaterLineLayouts.length>0,'Heater renders its metric lines');
  const heaterScales = new Map();
  for(const item of heaterLineLayouts){
    assert.ok(item.group&&item.smooth);
    assert.ok(Number.isFinite(item.center)&&Number.isFinite(item.amplitude));
    const scale=`${item.min}:${item.span}`;
    if(!heaterScales.has(item.group))heaterScales.set(item.group,scale);
    assert.equal(scale,heaterScales.get(item.group),'Heater metrics sharing a unit share their scale');
  }
  await heaterPage.locator('.plant-overview-trend-metrics-button').click();
  const heaterMetrics = heaterPage.getByRole('dialog', {name:'Trend metrics'});
  await heaterMetrics.waitFor({state:'visible'});
  const heaterMetricsContract = await heaterMetrics.evaluate(menu => ({
    width:menu.offsetWidth,
    groupHeads:menu.querySelectorAll('.plant-trend-group-head').length,
    groupCards:menu.querySelectorAll('.plant-trend-group').length,
    labels:[...menu.querySelectorAll('.plant-trend-metric-label')].map(label => label.textContent.trim()),
    rowKinds:[...menu.querySelectorAll('.plant-trend-flat-row')]
      .map(row => row.dataset.rowKind),
  }));
  assert.ok(heaterMetricsContract.width <= 340, 'Heater Metrics uses the compact flat-menu width');
  assert.equal(heaterMetricsContract.groupHeads, 0, 'Heater Metrics does not render group headings');
  assert.equal(heaterMetricsContract.groupCards, 0, 'Heater Metrics does not wrap rows in group cards');
  assert.equal(
    heaterMetricsContract.rowKinds.every(kind => kind === 'single'),
    true,
    'Heater Metrics keeps its existing one-item-per-row layout',
  );
  assert.deepEqual(
    heaterMetricsContract.labels,
    [
      'Fault & Warnings',
      'Heating Power(W)',
      'EMS Target Power(W)',
      'Grid Target Temp.(°C)',
      'Solar Target Temp.(°C)',
      'Water Temp.(°C)',
      'Solar Heating(W)',
      'Grid Heating(W)',
      'L1 Voltage(V)',
      'L1 Current(A)',
    ],
    'Heater Metrics preserves the online legend order',
  );
  await heaterPage.keyboard.press('Escape');
  await heaterMetrics.waitFor({state:'hidden'});
  await heaterPage.close();
  await page.setViewportSize({ width: 420, height: 900 });
  await settle(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(overflow <= 1, `plant overview must not create horizontal page overflow (received ${overflow}px)`);
  const trendOverflow = await page.locator('.plant-overview-trend').evaluate(element => ({
    overflow:element.scrollWidth - element.clientWidth,
    separatorBleed:Number.parseFloat(
      getComputedStyle(element).getPropertyValue('--plant-overview-separator-bleed')
    ) || 0,
  }));
  assert.ok(
    trendOverflow.overflow <= trendOverflow.separatorBleed + 1,
    `the trend card contains its controls while allowing only the required separator bleed (received ${trendOverflow.overflow}px)`,
  );
  assert.equal(await page.locator('.plant-overview-operations').isVisible(), true, 'operations remain available on narrow screens');
  const mobileLayout = await page.evaluate(() => {
    const operations = document.querySelector('.plant-overview-operations').getBoundingClientRect();
    const statistics = document.querySelector('.plant-overview-stats').getBoundingClientRect();
    const trend = document.querySelector('.plant-overview-trend').getBoundingClientRect();
    const flow = document.querySelector('.plant-overview-flow').getBoundingClientRect();
    const devices = document.querySelector('.plant-overview-device-rail').getBoundingClientRect();
    return {
      devicesBottom: devices.bottom,
      flowTop: flow.top,
      operationsBottom: operations.bottom,
      trendTop: trend.top,
      trendBottom: trend.bottom,
      statisticsTop: statistics.top
    };
  });
  assert.ok(mobileLayout.devicesBottom <= mobileLayout.flowTop, 'the device rail occupies its own row on mobile');
  assert.ok(mobileLayout.operationsBottom <= mobileLayout.trendTop, 'operations content ends before energy trend on mobile');
  assert.ok(mobileLayout.trendBottom <= mobileLayout.statisticsTop, 'energy trend appears above statistics on mobile');
  const mobileOpsLayout = await page.locator('.plant-overview-operations').evaluate(rail => ({
    display:getComputedStyle(rail).display,
    heights:[...rail.querySelectorAll(':scope > .plant-overview-ops-section')]
      .map(card=>card.getBoundingClientRect().height)
  }));
  assert.equal(mobileOpsLayout.display, 'flex', 'mobile operations keep content-driven sizing');
  assert.ok(Math.max(...mobileOpsLayout.heights) - Math.min(...mobileOpsLayout.heights) > 1, 'mobile operations cards do not collapse back to equal heights');

  await page.screenshot({ path: 'tests/output/plant-overview-mobile.png' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => localStorage.setItem('wattdesk-home-theme', 'light'));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await settle(page);
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
  const lightOps = await page.locator('.plant-overview-ops-section').evaluateAll(cards => cards.map(card => ({
    material:card.classList.contains('wd-discussion-card'),
    background:getComputedStyle(card).backgroundColor,
    shadow:getComputedStyle(card).boxShadow,
    backdrop:getComputedStyle(card).backdropFilter||getComputedStyle(card).webkitBackdropFilter,
  })));
  assert.ok(lightOps.every(card => card.material), 'all light operations cards keep the shared material hook');
  assert.deepEqual(
    lightOps.filter((_,index) => index !== 1).map(({background,shadow}) => ({background,shadow})),
    Array.from({length:2},() => ({background:'rgb(255, 255, 255)',shadow:'none'})),
    'Fault and Service tickets keep the shared white discussion surface',
  );
  assert.equal(lightOps[1].background,'rgba(58, 58, 58, 0.9)','System log keeps its fixed Generating fill in light mode');
  assert.match(lightOps[1].backdrop,/blur\(18px\)/,'System log keeps its frosted material in light mode');
  await page.screenshot({ path: 'tests/output/plant-overview-light.png' });
  await page.goto(`${origin}/plants/p25?device=inverter`, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await settle(page);
  const lightSelfColors=await page.evaluate(() => ({
    wedges:[...document.querySelectorAll('.plant-overview-day-view .is-self-powered .plant-overview-chart-wedge:not(.is-hover)')]
      .map(wedge => getComputedStyle(wedge).fill),
    startStops:[...document.querySelectorAll('.plant-overview-day-view .is-self-powered .plant-overview-chart-wedge-stop')]
      .filter(stop => stop.classList.contains('is-battery-start')||stop.classList.contains('is-solar-start')||stop.classList.contains('is-grid-start'))
      .map(stop => getComputedStyle(stop).stopColor),
    base:getComputedStyle(document.querySelector('.plant-overview-day-view .is-self-powered .plant-overview-chart-wedge-base')).fill
  }));
  assert.deepEqual(
    lightSelfColors.wedges,
    ['url("#plant-self-battery-gradient")','url("#plant-self-solar-gradient")','url("#plant-self-grid-gradient")'],
    'light self-powered wedges use distinct material gradients'
  );
  assert.equal(new Set(lightSelfColors.startStops).size, 3, 'light self-powered gradient stops retain three separated grey levels');
  assert.match(lightSelfColors.base, /plant-self-base-gradient/, 'the light sector base keeps the quiet radial material gradient');
  const lightEnergyTop=await page.locator('.plant-overview-day-view .is-energy .plant-overview-chart-energy-dot.is-top.is-supply').first().evaluate(dot => ({
    fill:getComputedStyle(dot).fill,
    filter:getComputedStyle(dot).filter
  }));
  assert.equal(lightEnergyTop.fill, 'rgb(115, 114, 109)', 'light energy supply dots soften from black to neutral grey');
  assert.match(lightEnergyTop.filter, /rgba\(28, 28, 26, 0\.16\)/, 'light energy supply glow stays restrained and neutral');
  await page.screenshot({ path: 'tests/output/plant-overview-light-inverter.png' });
  assert.deepEqual(errors, []);

  await browser.close();
  console.log(JSON.stringify({ ok: true, errors }, null, 2));
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
