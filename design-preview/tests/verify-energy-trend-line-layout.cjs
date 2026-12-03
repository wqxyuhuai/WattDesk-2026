const assert = require('node:assert/strict');
const {chromium,launchOptions,previewURL} = require('./runtime.cjs');

const origin = new URL(previewURL).origin;

async function trendReady(page) {
  await page.waitForFunction(
    () => document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready',
    {timeout:20_000},
  );
}

async function chartLayout(page, label) {
  await trendReady(page);
  const layout = await page.locator('.plant-overview-chart-line.is-data').evaluateAll(lines =>
    lines.map(line => ({
      group:line.dataset.scaleGroup,
      min:line.dataset.scaleMin,
      span:line.dataset.scaleSpan,
      center:Number(line.dataset.scaleCenter),
      amplitude:Number(line.dataset.scaleAmplitude),
      layered:line.dataset.scaleLayered === 'true',
      smooth:/C/.test(line.getAttribute('d') || ''),
      width:Number.parseFloat(getComputedStyle(line).strokeWidth),
    }))
  );
  assert.ok(layout.length > 0, `${label} renders trend lines`);
  assert.ok(layout.every(item => item.smooth), `${label} lines use smooth cubic segments`);
  assert.ok(
    layout.every(item => Math.abs(item.width - 1.6) < .001),
    `${label} lines use the final restrained 1.6px stroke`,
  );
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
    `${label} lines expose bounded scale and displacement metadata`,
  );
  const scales = new Map();
  for (const item of layout) {
    const scale = `${item.min}:${item.span}`;
    if (!scales.has(item.group)) scales.set(item.group, scale);
    assert.equal(
      scale,
      scales.get(item.group),
      `${label} metrics in ${item.group} share one scale`,
    );
  }
  return layout;
}

async function axisLayout(page, label) {
  const layout = await page.locator('.plant-overview-trend-axis').evaluate(axis => {
    const labels = [...axis.querySelectorAll('.plant-overview-trend-axis-label')]
      .map(node => {
        const rect = node.getBoundingClientRect();
        return {left:rect.left, right:rect.right, text:node.textContent || ''};
      })
      .sort((left, right) => left.left - right.left);
    return {
      count:labels.length,
      dataCount:Number(axis.dataset.labelCount),
      minimumGap:Number(axis.dataset.minimumGap),
      labels,
      noOverlap:labels.every((item, index) =>
        index === 0 || item.left >= labels[index - 1].right - .5
      ),
    };
  });
  assert.equal(
    layout.count,
    layout.dataCount,
    `${label} axis label DOM matches its adaptive density metadata`,
  );
  assert.ok(
    layout.count >= 2 && layout.count <= 6,
    `${label} axis keeps a bounded readable label count`,
  );
  assert.ok(layout.noOverlap, `${label} axis labels never overlap`);
  return layout;
}

async function strokePalette(page) {
  return page.locator('.plant-overview-chart-line.is-data').evaluateAll(lines => {
    const probe=document.createElement('span');
    probe.hidden=true;
    document.body.append(probe);
    const palette=lines.map(line => {
      probe.style.color=getComputedStyle(line).getPropertyValue('--trend-series-color').trim();
      return {
        stroke:getComputedStyle(line).stroke,
        source:getComputedStyle(probe).color,
        opacity:Number(getComputedStyle(line).strokeOpacity),
      };
    });
    probe.remove();
    return palette;
  });
}

(async () => {
  const browser = await chromium.launch({...launchOptions,headless:true});
  const errors = [];
  try {
    const page = await browser.newPage({viewport:{width:1545,height:1000}});
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
    });

    await page.goto(`${origin}/plants/p25?glass=figma`, {waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');

    const inverter = await chartLayout(page, 'Inverter');
    await axisLayout(page, 'Inverter');
    assert.ok(
      new Set(inverter.filter(item => item.layered).map(item => item.center)).size > 1,
      'overlapping Inverter lines use distinct collision-avoidance lanes',
    );
    await page.screenshot({path:'tests/output/energy-trend-line-colors-dark-inverter.png'});

    await page.locator('.plant-overview-device[data-device="bms"]').first().click();
    const battery = await chartLayout(page, 'Battery');
    await axisLayout(page, 'Battery');
    assert.ok(
      new Set(battery.map(item => item.group)).size > 1,
      'Battery metrics are grouped by unit instead of using one global normalized scale',
    );
    const batteryPlot = page.locator('.plant-overview-trend-plot');
    const batteryPlotBox = await batteryPlot.boundingBox();
    await page.mouse.move(
      batteryPlotBox.x + batteryPlotBox.width * .5,
      batteryPlotBox.y + batteryPlotBox.height * .5,
    );
    const batteryReadout = page.locator('.plant-overview-trend-readout');
    await batteryReadout.waitFor({state:'visible'});
    const batteryReadoutLayout = await batteryReadout.evaluate(readout => ({
      flat:readout.classList.contains('is-flat'),
      width:readout.getBoundingClientRect().width,
      labelsFit:[...readout.querySelectorAll('.plant-overview-trend-readout-label')]
        .every(label => label.scrollWidth <= label.clientWidth + 1),
    }));
    assert.equal(batteryReadoutLayout.flat, true);
    assert.ok(
      batteryReadoutLayout.width >= 219 && batteryReadoutLayout.width <= 281,
      'Battery flat readout uses a content-sized compact width',
    );
    assert.equal(
      batteryReadoutLayout.labelsFit,
      true,
      'compact Battery readout keeps every metric label readable',
    );
    await page.screenshot({path:'tests/output/energy-trend-battery-readout.png'});
    await page.mouse.move(5, 5);
    const systemSegment = page.locator(
      '.plant-overview-trend-system-switch .wd-segmented-control-option.is-selected'
    );
    assert.equal(
      (await systemSegment.innerText()).trim(),
      'System',
      'multi-cluster Battery systems default to the System segment',
    );
    assert.ok(
      await systemSegment.locator('.plant-overview-trend-system-caret').count() === 1,
      'System exposes the cluster menu caret',
    );
    await systemSegment.click();
    const clusterMenu = page.getByRole('menu', {name:'Choose battery system or cluster'});
    await clusterMenu.waitFor({state:'visible'});
    const clusterPlacement = await page.evaluate(() => {
      const trigger = document.querySelector(
        '.plant-overview-trend-system-switch .wd-segmented-control-option.is-selected'
      );
      const panel = document.querySelector('.plant-overview-trend-cluster-menu');
      const rect = trigger.getBoundingClientRect();
      const layoutLeft = rect.left + (rect.width - trigger.offsetWidth) / 2;
      const radius = Number.parseFloat(getComputedStyle(panel).borderTopLeftRadius);
      return {
        panelLeft:panel.getBoundingClientRect().left,
        expectedLeft:layoutLeft - radius,
        radius,
      };
    });
    assert.equal(clusterPlacement.radius, 30);
    assert.ok(
      Math.abs(clusterPlacement.panelLeft - clusterPlacement.expectedLeft) <= 2,
      'cluster menu extends one shared corner radius outward from its start edge',
    );
    const clusterRows = clusterMenu.getByRole('menuitemradio');
    assert.deepEqual(
      await clusterRows.locator('.wd-menu-label').allInnerTexts(),
      ['System', 'Cluster #1', 'Cluster #2'],
      'cluster menu exposes System plus every physical cluster',
    );
    assert.equal(
      await clusterRows.filter({hasText:'System'}).getAttribute('aria-checked'),
      'true',
      'Battery trends default to the unfiltered System scope',
    );
    assert.match(
      await clusterRows.filter({hasText:'System'}).locator('.wd-menu-check')
        .evaluate(mark => getComputedStyle(mark).maskImage),
      /check-circle\.svg/,
      'selected System uses the shared circular check glyph',
    );
    assert.equal(
      await clusterMenu.locator(':scope > .wd-menu-list > .wd-menu-row').count(),
      3,
      'cluster options use the shared menu-list anatomy',
    );
    assert.deepEqual(
      await clusterRows.evaluateAll(rows => rows.map(row => Number.parseFloat(
        getComputedStyle(row).height
      ))),
      [36, 36, 36],
      'cluster options use the shared 36px menu rows',
    );
    await page.screenshot({path:'tests/output/energy-trend-system-cluster-menu.png'});
    await clusterMenu.getByRole('menuitemradio', {name:'Cluster #2'}).click();
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready' &&
      !document.querySelector('.plant-overview-trend')?.hasAttribute('aria-busy')
    );
    assert.equal(
      (await systemSegment.innerText()).trim(),
      'Cluster #2',
      'selecting a cluster updates the System segment label',
    );
    await systemSegment.click();
    await clusterMenu.waitFor({state:'visible'});
    assert.equal(
      await clusterMenu.getByRole('menuitemradio', {name:'Cluster #2'})
        .getAttribute('aria-checked'),
      'true',
    );
    await clusterMenu.getByRole('menuitemradio', {name:'System'}).click();
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready' &&
      !document.querySelector('.plant-overview-trend')?.hasAttribute('aria-busy')
    );
    assert.equal(
      (await systemSegment.innerText()).trim(),
      'System',
      'selecting System restores the unfiltered scope label',
    );

    await page.getByRole('tab', {name:'Cell'}).click();
    await page.waitForFunction(
      () => document.querySelectorAll('.plant-overview-chart-line.is-data').length >= 24,
      {timeout:20_000},
    );
    const cell = await chartLayout(page, 'Cell');
    await axisLayout(page, 'Cell');
    const cellVoltages = cell.filter(item => item.group === 'cell-voltage');
    assert.equal(cellVoltages.length, 24, 'Cell chart renders all 24 cell voltage lines');
    assert.equal(
      new Set(cellVoltages.map(item => item.center)).size,
      24,
      'dense Cell voltages receive distinct lanes to avoid exact overlap',
    );
    assert.ok(
      cellVoltages.every(item => item.layered && item.amplitude < .03),
      'dense Cell lanes use restrained amplitude while remaining visible',
    );
    const initialCellPlot = page.locator('.plant-overview-trend-plot');
    const initialCellBox = await initialCellPlot.boundingBox();
    await page.mouse.move(
      initialCellBox.x + initialCellBox.width * .5,
      initialCellBox.y + initialCellBox.height * .5,
    );
    const initialCellReadout = page.locator('.plant-overview-trend-readout');
    await initialCellReadout.waitFor({state:'visible'});
    assert.ok(
      await initialCellReadout.evaluate(readout =>
        readout.dataset.cellModuleCount === '1' &&
        readout.getBoundingClientRect().width <= 521
      ),
      'single-module Cell readout uses the compact 520px width',
    );
    await page.mouse.click(
      initialCellBox.x + initialCellBox.width * .5,
      initialCellBox.y + initialCellBox.height * .5,
    );
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend-readout')?.classList.contains('is-pinned')
    );
    const closeButton = page.locator('.plant-overview-trend-readout-close');
    assert.deepEqual(
      await closeButton.evaluate(button => ({
        glass:button.classList.contains('wd-glass'),
        material:button.querySelectorAll(':scope>.wd-glass-material').length,
        size:button.getBoundingClientRect().width,
        radius:getComputedStyle(button).borderRadius,
        iconSize:button.querySelector('.plant-overview-trend-readout-close-icon')
          .getBoundingClientRect().width,
        mask:getComputedStyle(
          button.querySelector('.plant-overview-trend-readout-close-icon')
        ).maskImage,
      })).then(result => ({
        ...result,
        mask:/tab-close\.svg/.test(result.mask),
      })),
      {
        glass:true,
        material:1,
        size:20,
        radius:'10px',
        iconSize:10,
        mask:true,
      },
      'pinned readout close uses a compact 10px X inside a 20px shared glass circle',
    );
    await closeButton.click();
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend-readout')?.hidden
    );
    await page.mouse.move(5, 5);
    await page.locator('.plant-overview-trend-metrics-button').click();
    const cellMenu = page.getByRole('dialog', {name:'Cell chart data'});
    await cellMenu.waitFor({state:'visible'});
    let expectedCellLines = 48;
    for (const bmuSn of ['stub-battery-2', 'stub-battery-3']) {
      await cellMenu.locator(`[data-bmu-sn="${bmuSn}"]`).click();
      await page.waitForFunction(
        count => document.querySelectorAll('.plant-overview-chart-line.is-data').length >= count,
        expectedCellLines,
      );
      expectedCellLines += 24;
    }
    await cellMenu.locator('[data-category="balance-status"]').click();
    await page.waitForFunction(() =>
      document.querySelector('.plant-overview-trend')?.dataset.trendState === 'ready' &&
      !document.querySelector('.plant-overview-cell-balance')?.hidden
    );
    assert.ok(
      await page.locator('.plant-overview-cell-balance-segment').count() > 0,
      'Balance status renders discrete balancing intervals',
    );
    assert.equal(
      await page.locator('.plant-overview-cell-balance-line').count(),
      0,
      'Balance status does not connect states as a line',
    );
    assert.equal(
      await page.locator('.plant-overview-cell-balance-title').count(),
      0,
      'Balance status omits the left title',
    );
    const balanceReadout = page.locator('.plant-overview-cell-balance-readout');
    assert.deepEqual(
      await balanceReadout.evaluate(readout => ({
        hidden:readout.hidden,
        visibility:getComputedStyle(readout).visibility,
      })),
      {hidden:true, visibility:'hidden'},
      'Balance readout stays unpainted before its final coordinates are measured',
    );
    await page.keyboard.press('Escape');
    await cellMenu.waitFor({state:'hidden'});
    const cellPlot = page.locator('.plant-overview-trend-plot');
    const plotBox = await cellPlot.boundingBox();
    assert.ok(plotBox, 'Cell trend plot exposes a measurable hover target');
    let balancingCells = 0;
    for (const ratio of [.08, .18, .28, .38, .48, .58, .68, .78, .88]) {
      await page.mouse.move(
        plotBox.x + plotBox.width * ratio,
        plotBox.y + plotBox.height * .55,
      );
      await page.waitForTimeout(30);
      balancingCells = await page.locator(
        '.plant-overview-trend-readout-cell.is-balancing'
      ).count();
      if (balancingCells > 0) break;
    }
    await page.waitForFunction(() =>
      !document.querySelector('.plant-overview-trend-readout')?.hidden
    );
    assert.equal(
      await page.locator('.plant-overview-trend-readout-cell-module').count(),
      3,
      'Cell readout creates one module card for each selected module',
    );
    assert.ok(
      await page.locator('.plant-overview-trend-readout').evaluate(readout =>
        readout.getBoundingClientRect().width <= 721
      ),
      'Cell readout uses the compact three-module width',
    );
    assert.deepEqual(
      await page.locator('.plant-overview-trend-readout-cell-grid').evaluateAll(grids =>
        grids.map(grid => grid.querySelectorAll('.plant-overview-trend-readout-cell').length)
      ),
      [24, 24, 24],
      'each Cell module card keeps all 24 readings visible',
    );
    assert.ok(
      await page.locator('.plant-overview-trend-readout-cell-label').evaluateAll(labels =>
        labels.every(label => label.scrollWidth <= label.clientWidth + 1)
      ),
      'compact Cell cards keep every Cell number fully readable',
    );
    assert.ok(
      balancingCells > 0,
      'Cell voltage rows mark balancing cells inline with the soft balance state',
    );
    const cellSurfaces = await page.locator(
      '.plant-overview-trend-readout-cell-module'
    ).evaluateAll(cards => cards.map(card => ({
      background:getComputedStyle(card).backgroundColor,
      isolation:getComputedStyle(card.closest('.plant-overview-trend-readout')).isolation,
      borderTop:getComputedStyle(card).borderTopWidth,
      borderBottom:getComputedStyle(card).borderBottomWidth,
      borderLeft:getComputedStyle(card).borderLeftWidth,
      borderRight:getComputedStyle(card).borderRightWidth,
      boxShadow:getComputedStyle(card).boxShadow,
      radiusTopLeft:getComputedStyle(card).borderTopLeftRadius,
      radiusBottomLeft:getComputedStyle(card).borderBottomLeftRadius,
      radiusBottomRight:getComputedStyle(card).borderBottomRightRadius,
      summaryRadius:getComputedStyle(card.closest('.plant-overview-trend-readout')
        .querySelector('.plant-overview-trend-readout-cell-soc')).borderRadius,
    })));
    assert.ok(
      cellSurfaces.every(card => card.background !== 'rgba(0, 0, 0, 0)' && card.isolation === 'auto'),
      'Cell module cards use theme-aware inner surfaces inside the shared glass readout',
    );
    assert.ok(
      cellSurfaces.every(card =>
        card.borderTop === '0px' &&
        card.borderLeft === '0px' &&
        card.borderRight === '0px' &&
        card.borderBottom === '0px' &&
        card.boxShadow === 'none'
      ),
      'Cell module cards have no surrounding edge outline',
    );
    assert.ok(
      cellSurfaces.every(card =>
        card.radiusBottomLeft === '7px' &&
        card.radiusBottomRight === '7px' &&
        card.summaryRadius === '7px'
      ),
      'Cell module cards match the Cluster SOC bottom corner radius',
    );
    const cellTiles = await page.locator(
      '.plant-overview-trend-readout-cell'
    ).evaluateAll(tiles => tiles.slice(0, 4).map(tile => ({
      left:tile.getBoundingClientRect().left,
      right:tile.getBoundingClientRect().right,
      top:tile.getBoundingClientRect().top,
      width:tile.getBoundingClientRect().width,
      borderBottom:getComputedStyle(tile).borderBottomWidth,
      justifySelf:getComputedStyle(tile).justifySelf,
    })));
    assert.ok(
      cellTiles.every(tile => tile.borderBottom === '1px'),
      'individual Cell tiles keep their bottom stroke',
    );
    assert.deepEqual(
      cellTiles.map(tile => tile.justifySelf),
      ['start', 'end', 'start', 'end'],
      'two Cell columns stay at the outer edges',
    );
    assert.ok(
      Math.abs((cellTiles[1].left - cellTiles[0].right) - 10) <= 1,
      'Cell columns keep only a small central gap',
    );
    assert.ok(
      Math.abs((cellTiles[2].top - cellTiles[0].top) - 22) <= 1,
      'Cell rows remove vertical spacing',
    );
    assert.ok(
      await page.locator('.plant-overview-trend-readout-cell.is-balancing')
        .evaluateAll(elements => elements.some(element =>
          getComputedStyle(element).backgroundColor !== 'rgba(0, 0, 0, 0)'
        )),
      'balancing Cell rows receive a visible inline background',
    );
    assert.ok(
      await page.locator('.plant-overview-trend-readout-cell.is-balancing')
        .evaluateAll(elements => elements.every(element => {
          const style = getComputedStyle(element);
          return style.borderTopLeftRadius === '5px' &&
            style.borderTopRightRadius === '5px' &&
            style.borderBottomLeftRadius === '5px' &&
            style.borderBottomRightRadius === '5px';
        })),
      'balancing Cell tiles use rounded corners on all four sides',
    );
    assert.equal(
      await page.locator('.plant-overview-trend-readout-balancing-list').count(),
      0,
      'Cell readout does not add a separate balancing-cell list',
    );
    await page.screenshot({path:'tests/output/energy-trend-cell-readout.png'});
    await page.mouse.move(5, 5);
    await page.waitForTimeout(30);
    await page.locator('.plant-overview-cell-balance-segment').first().hover();
    await balanceReadout.waitFor({state:'visible'});
    assert.equal(
      await balanceReadout.evaluate(readout => getComputedStyle(readout).visibility),
      'visible',
    );
    const balanceReadoutGeometry = await balanceReadout.evaluate(readout => ({
      width:readout.getBoundingClientRect().width,
      top:getComputedStyle(readout).top,
      bottom:getComputedStyle(readout).bottom,
      pointerEvents:getComputedStyle(readout).pointerEvents,
      rect:readout.getBoundingClientRect().toJSON(),
      strip:readout.closest('.plant-overview-cell-balance-plot').getBoundingClientRect().toJSON(),
      segment:readout.closest('.plant-overview-cell-balance-plot')
        .querySelector('.plant-overview-cell-balance-segment')
        ?.getBoundingClientRect().toJSON(),
      controls:readout.closest('.plant-overview-trend')
        .querySelector('.plant-overview-section-head').getBoundingClientRect().toJSON(),
      balanceLayerZ:Number.parseInt(
        getComputedStyle(readout.closest('.plant-overview-cell-balance')).zIndex,
        10,
      ),
      controlsZ:Number.parseInt(
        getComputedStyle(
          readout.closest('.plant-overview-trend')
            .querySelector('.plant-overview-section-head')
        ).zIndex,
        10,
      ),
      body:readout.querySelector('.plant-overview-cell-balance-readout-body')
        ?.getBoundingClientRect().toJSON(),
      bodyScrollable:readout.querySelector('.plant-overview-cell-balance-readout-body')
        ?.scrollHeight > readout.querySelector('.plant-overview-cell-balance-readout-body')
          ?.clientHeight,
    }));
    assert.ok(
      balanceReadoutGeometry.width <= 441,
      'Balance readout respects its maximum compact width',
    );
    assert.ok(
      balanceReadoutGeometry.segment.top - balanceReadoutGeometry.rect.bottom >= 6 &&
      balanceReadoutGeometry.segment.top - balanceReadoutGeometry.rect.bottom <= 10,
      'Balance readout sits in the red-frame area above the status rectangle',
    );
    assert.ok(
      balanceReadoutGeometry.balanceLayerZ > balanceReadoutGeometry.controlsZ,
      'Balance readout paints above the control row when their regions overlap',
    );
    assert.equal(
      balanceReadoutGeometry.pointerEvents,
      'auto',
      'Balance readout can scroll internally after it is positioned away from the status strip',
    );
    assert.ok(
      balanceReadoutGeometry.body.bottom <= balanceReadoutGeometry.rect.bottom + 1,
      'Balance table content remains clipped inside the glass surface',
    );
    assert.ok(
      balanceReadoutGeometry.rect.height <= 330,
      'Balance readout stays within the red-frame area',
    );
    assert.equal(balanceReadoutGeometry.bodyScrollable, true);
    const balanceColumnGap = await balanceReadout.locator(
      '.plant-overview-cell-balance-readout-table-row'
    ).first().evaluate(row => {
      const cell = row.querySelector('.plant-overview-cell-balance-readout-cell')
        .getBoundingClientRect();
      const range = row.querySelector('.plant-overview-cell-balance-readout-range')
        .getBoundingClientRect();
      return range.left - cell.right;
    });
    assert.ok(
      balanceColumnGap >= 9 && balanceColumnGap <= 11,
      'Cell and range columns are separated by the compact 10px gap',
    );
    const balanceRightPadding = await balanceReadout.evaluate(readout => {
      const row = readout.querySelector('.plant-overview-cell-balance-readout-table-row');
      return readout.getBoundingClientRect().right - row.getBoundingClientRect().right;
    });
    assert.ok(
      balanceRightPadding <= 12,
      'Balance readout shrinks to its content instead of leaving a right-side blank area',
    );
    assert.equal(
      (await balanceReadout.locator('.plant-overview-cell-balance-readout-title').innerText()).trim(),
      'Balance Function',
      'Balance tooltip uses the requested title',
    );
    assert.equal(
      await balanceReadout.locator(
        '.plant-overview-cell-balance-readout-table-heading'
      ).count(),
      0,
      'Balance tooltip omits the CELL / FROM / TO headings',
    );
    assert.ok(
      await balanceReadout.locator('.plant-overview-cell-balance-readout-table-row').count() > 0,
      'Balance tooltip lists the active balancing intervals',
    );
    const balanceTimes = await balanceReadout.locator(
      '.plant-overview-cell-balance-readout-table-row'
    ).first().evaluate(row => ({
      cells:row.querySelectorAll('[role="cell"]').length,
      range:row.querySelector('.plant-overview-cell-balance-readout-range')
        ?.textContent || '',
    }));
    assert.equal(balanceTimes.cells, 2);
    assert.match(
      balanceTimes.range,
      /^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2} – (?:\d{2}:\d{2}|\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}|--)$/,
      'Balance uses the same combined start/end time rule as Fault & warning',
    );
    assert.equal(
      await balanceReadout.locator('.plant-overview-cell-balance-readout-icon').count(),
      1,
      'Balance tooltip uses the shared green balance glyph',
    );
    const readoutTypography = await page.evaluate(() => {
      const balanceTitle = document.querySelector(
        '.plant-overview-cell-balance-readout-title'
      );
      const balanceCell = document.querySelector(
        '.plant-overview-cell-balance-readout-cell'
      );
      const balanceRow = document.querySelector(
        '.plant-overview-cell-balance-readout-table-row'
      );
      const cellLabel = document.querySelector(
        '.plant-overview-trend-readout-cell-label'
      );
      const cellRow = document.querySelector('.plant-overview-trend-readout-cell');
      const sample = element => ({
        fontSize:Number.parseFloat(getComputedStyle(element).fontSize),
        color:getComputedStyle(element).color,
        minHeight:Number.parseFloat(getComputedStyle(element).minHeight),
      });
      return {
        title:Number.parseFloat(getComputedStyle(balanceTitle).fontSize),
        balanceCell:sample(balanceCell),
        balanceRow:sample(balanceRow),
        cellLabel:sample(cellLabel),
        cellRow:sample(cellRow),
      };
    });
    assert.equal(readoutTypography.title, 12);
    assert.equal(
      readoutTypography.balanceCell.fontSize,
      readoutTypography.cellLabel.fontSize,
      'Balance Cell labels use the same type size as Cell-voltage labels',
    );
    assert.equal(
      readoutTypography.balanceCell.color,
      readoutTypography.cellLabel.color,
      'Balance Cell labels use the same secondary ink as Cell-voltage labels',
    );
    assert.ok(
      Math.abs(readoutTypography.balanceRow.minHeight - readoutTypography.cellRow.minHeight) <= 1,
      `Balance rows and Cell rows share the same compact row rhythm: ${JSON.stringify(readoutTypography)}`,
    );
    await page.screenshot({path:'tests/output/energy-trend-cell-balance.png'});
    await page.locator('.plant-overview-period-button').click();
    await page.locator('.wd-date-preset[data-preset="Realtime"]').click();
    await page.waitForFunction(() =>
      !document.querySelector('.plant-overview-trend-realtime-cell')?.hidden
    );
    assert.ok(
      await page.locator('.plant-overview-trend-realtime-cell-reading').count() >= 24,
      'Realtime Cell mode exposes the latest per-cell snapshot',
    );
    await page.screenshot({path:'tests/output/energy-trend-cell-realtime.png'});
    await page.locator('.plant-overview-period-button').click();
    await page.locator('.wd-date-preset[data-preset="Today"]').click();

    await page.locator('.plant-overview-device[data-device="heater"]').first().click();
    const heater = await chartLayout(page, 'Heater');
    assert.ok(
      new Set(heater.map(item => item.group)).size > 1,
      'Heater power, temperature and other units use independent scales',
    );
    const heaterPlot = page.locator('.plant-overview-trend-plot');
    const heaterPlotBox = await heaterPlot.boundingBox();
    await page.mouse.move(
      heaterPlotBox.x + heaterPlotBox.width * .5,
      heaterPlotBox.y + heaterPlotBox.height * .5,
    );
    const heaterReadout = page.locator('.plant-overview-trend-readout');
    await heaterReadout.waitFor({state:'visible'});
    const heaterReadoutLayout = await heaterReadout.evaluate(readout => ({
      flat:readout.classList.contains('is-flat'),
      width:readout.getBoundingClientRect().width,
      labelsFit:[...readout.querySelectorAll('.plant-overview-trend-readout-label')]
        .every(label => label.scrollWidth <= label.clientWidth + 1),
    }));
    assert.equal(heaterReadoutLayout.flat, true);
    assert.ok(
      heaterReadoutLayout.width >= 219 && heaterReadoutLayout.width <= 281,
      'Heater flat readout uses the same content-sized compact width as Battery',
    );
    assert.equal(
      heaterReadoutLayout.labelsFit,
      true,
      'compact Heater readout keeps every metric label readable',
    );
    await page.screenshot({path:'tests/output/energy-trend-heater-readout.png'});
    await page.mouse.move(5, 5);
    const darkPalette = await strokePalette(page);
    assert.ok(
      darkPalette.every(item => item.stroke !== item.source),
      'dark mode applies the luminance-clamped semantic line color',
    );
    assert.ok(
      darkPalette.every(item => Math.abs(item.opacity - .82) < .001),
      'dark mode keeps softened semantic lines vivid at 82% opacity',
    );
    await page.screenshot({path:'tests/output/energy-trend-line-colors-dark.png'});
    await page.evaluate(() => {
      document.documentElement.dataset.theme='light';
    });
    await page.waitForTimeout(700);
    const lightPalette = await strokePalette(page);
    assert.deepEqual(
      lightPalette.map(item => item.stroke),
      lightPalette.map(item => item.source),
      'light mode keeps the original semantic line colors',
    );
    assert.ok(
      lightPalette.every(item => Math.abs(item.opacity - .72) < .001),
      'light mode retains the original 72% line opacity',
    );
    await page.evaluate(() => {
      document.documentElement.dataset.theme='dark';
    });

    assert.deepEqual(errors, [], 'all Energy trend chart variants render without runtime errors');
    console.log('Energy trend line layout: passed');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
