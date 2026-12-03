const {chromium, launchOptions, previewURL} = require('./runtime.cjs');
const assert = require('node:assert/strict');

const origin = new URL(previewURL).origin;
const settle = page => page.evaluate(() => Promise.all(
  document.getAnimations()
    .filter(animation => animation.effect?.getTiming().iterations !== Infinity)
    .map(animation => animation.finished.catch(() => {}))
));

async function ready(page, url, {settleAnimations=true}={}) {
  await page.goto(url, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  if(settleAnimations)await settle(page);
}

(async () => {
  const browser = await chromium.launch({...launchOptions, headless:true});
  const page = await browser.newPage({viewport:{width:1545,height:1252}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if(response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });

  await page.goto(`${origin}/plants/p25/devices?glass=figma`, {waitUntil:'domcontentloaded'});
  await page.evaluate(() => localStorage.setItem('wattdesk-home-theme', 'dark'));
  await ready(page, `${origin}/plants/p25/devices?glass=figma`, {settleAnimations:false});

  await page.waitForTimeout(40);
  const connectionMotion=await page.locator('.plants-device-connection-glyph').evaluateAll(icons => icons.map(icon => ({
    state:icon.dataset.connectionMotion,
    timings:[...icon.querySelectorAll('path')].map(path => path.getAnimations().map(animation => ({
      duration:animation.effect.getTiming().duration,
      delay:animation.effect.getTiming().delay,
      infinite:animation.effect.getTiming().iterations===Infinity
    })))
  })));
  assert.deepEqual(connectionMotion.map(item => item.state), ['online','offline','online']);
  assert.deepEqual(connectionMotion[0].timings.map(item => item[0]?.delay), [0,180,360,540], 'online signal bars grow from left to right');
  assert.deepEqual(connectionMotion[1].timings.slice(0,4).map(item => item[0]?.delay), [0,180,360,540], 'offline signal bars preserve the same staggered cadence');
  assert.deepEqual(connectionMotion[1].timings[4][0], {duration:3200,delay:760,infinite:true}, 'offline alert rotates after the muted signal bars');
  assert.ok(connectionMotion.every(icon => icon.timings.flat().every(animation => animation.duration===3200&&animation.infinite)), 'connection icon motion loops continuously at an unhurried cadence');
  await settle(page);
  const reducedMotionPage=await browser.newPage({viewport:{width:1545,height:1252}});
  await reducedMotionPage.emulateMedia({reducedMotion:'reduce'});
  await reducedMotionPage.goto(`${origin}/plants/p25/devices?glass=figma`,{waitUntil:'domcontentloaded'});
  await reducedMotionPage.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await reducedMotionPage.waitForTimeout(40);
  assert.equal(
    await reducedMotionPage.locator('.plants-device-connection-glyph path').evaluateAll(paths => paths.reduce((total,path)=>total+path.getAnimations().length,0)),
    0,
    'connection signal motion is disabled when reduced motion is requested'
  );
  await reducedMotionPage.close();

  assert.equal(new URL(page.url()).pathname, '/plants/p25/devices', 'Devices tab has a refreshable URL');
  assert.equal(await page.locator('.plants-devices').count(), 1, 'the real Devices page replaces the disabled placeholder');
  assert.equal(await page.locator('.plants-devices-preview-note').count(), 0, 'the local preview note is removed from the page');
  assert.equal(await page.locator('.plants-devices-summary').count(), 0, 'the device count summary is removed from the toolbar');
  assert.equal(await page.locator('.plants-device-card').count(), 3, 'all three device types render as separate cards');
  assert.deepEqual(await page.locator('.plants-device-name').allTextContents(), ['iHybrid','iStorage-G3','iHeater']);
  assert.deepEqual(
    await page.locator('.plants-device-card').nth(0).locator('.plants-device-field-name').allTextContents(),
    ['Model','Hardware version','Firmware version','Boot version','SN','Check code'],
    'Inverter fields follow the requested order'
  );
  assert.deepEqual(
    await page.locator('.plants-device-card').nth(1).locator('.plants-device-cluster').first().locator('.plants-device-cluster-submaster .plants-device-feedback-label').allTextContents(),
    ['ID','Model','Hardware version','Firmware version','SN'],
    'Sub-master fields follow the requested order'
  );
  assert.deepEqual(
    await page.locator('.plants-device-card').nth(1).locator('.plants-device-cluster').first().locator('.plants-device-battery-heading').allTextContents(),
    ['ID','Hardware version','Firmware version','SN'],
    'Battery columns follow the requested order'
  );
  assert.deepEqual(
    await page.locator('.plants-device-card').nth(2).locator('.plants-device-field-name').allTextContents(),
    ['Model','Hardware version','Firmware version','SN','Check code'],
    'Heater fields follow the requested order'
  );
  const exposedCheckCodes=await page.locator('.plants-device-card').evaluateAll(cards => cards.flatMap(card => {
    const item=[...card.querySelectorAll('.plants-device-field-item')].find(candidate =>
      candidate.querySelector('.plants-device-field-name')?.textContent.trim()==='Check code'
    );
    return item ? [item.querySelector('.plants-device-field-value')?.textContent.trim()] : [];
  }));
  assert.equal(exposedCheckCodes.length, 2, 'Inverter and Heater expose their Check code fields');
  assert.ok(
    exposedCheckCodes.every(value => /^\d{4}$/.test(value)),
    `Devices shows the four-digit Check code without masking: ${JSON.stringify(exposedCheckCodes)}`
  );
  assert.deepEqual(
    await page.locator('.plants-device-identity').first().evaluate(identity => Array.from(identity.children).map(child => child.className)),
    ['plants-device-title-line','plants-device-meta-line'],
    'device identity is grouped into exactly two information lines'
  );
  assert.equal(await page.locator('.plants-device-identity').first().evaluate(identity => getComputedStyle(identity).rowGap), '10px', 'the two identity lines retain a clear gap');
  assert.equal(
    await page.locator('.plants-device-meta-line').first().evaluate(meta => meta.firstElementChild?.classList.contains('plants-device-status')),
    true,
    'online status is the first item in the second line'
  );
  assert.equal(await page.locator('.plants-device-status-dot').count(), 0, 'device status no longer uses the bespoke dot');
  assert.equal(await page.locator('.plants-device-status-icon').count(), 0, 'device status does not reuse the separate health-check icon');
  assert.equal(await page.locator('.plants-device-connection-glyph').count(), 3, 'every device status uses the Plants-list connection glyph');
  const deviceStatusGlyphs=await page.locator('.plants-device-status').evaluateAll(statuses => statuses.map(status => {
   const icon=status.querySelector('.plants-device-connection-glyph');
   return {
    label:status.querySelector('.plants-device-status-label').textContent,
    tag:icon.tagName.toLowerCase(),
    width:icon.getAttribute('width'),
    height:icon.getAttribute('height'),
    gap:getComputedStyle(status).gap,
    translateY:getComputedStyle(icon).transform,
    paths:icon.querySelectorAll('path').length,
    mutedOpacity:icon.querySelectorAll('path[fill-opacity="0.55"]').length,
    alertPaths:icon.querySelectorAll('path[fill="#FF4245"]').length
   };
  }));
  assert.deepEqual(deviceStatusGlyphs, [
   {label:'Online',tag:'svg',width:'16',height:'16',gap:'4px',translateY:'matrix(1, 0, 0, 1, 0, -1)',paths:4,mutedOpacity:0,alertPaths:0},
   {label:'Offline',tag:'svg',width:'16',height:'16',gap:'4px',translateY:'matrix(1, 0, 0, 1, 0, -1)',paths:5,mutedOpacity:4,alertPaths:1},
   {label:'Online',tag:'svg',width:'16',height:'16',gap:'4px',translateY:'matrix(1, 0, 0, 1, 0, -1)',paths:4,mutedOpacity:0,alertPaths:0}
  ], 'device status uses compact, optically aligned online and offline connection signals');
  assert.deepEqual(
    await page.locator('.plants-detail-tab').evaluateAll(tabs => tabs.map(tab => ({
      label:tab.textContent.trim(),
      current:tab.getAttribute('aria-current'),
      disabled:tab.disabled
    }))),
    [
      {label:'Overview',current:null,disabled:false},
      {label:'Devices',current:'page',disabled:false},
      {label:'Site details',current:null,disabled:false}
    ],
    'Devices is active while the sole Site details tab remains available'
  );
  assert.equal(await page.locator('.plants-device-card.wd-discussion-card').count(), 0, 'device cards do not reuse the bordered discussion surface');
  assert.equal(
    await page.locator('.plants-device-card').evaluateAll(cards => cards.every(card => {
      const style=getComputedStyle(card);
      return style.borderTopWidth==='0px'&&style.borderRightWidth==='0px'&&style.borderBottomWidth==='0px'&&style.borderLeftWidth==='0px'&&style.boxShadow==='none';
    })),
    true,
    'every device card is flat, without outline or shadow'
  );
  assert.equal(await page.locator('.plants-device-media img').count(), 3);
  assert.ok(await page.locator('.plants-device-media img').evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0)), 'product images load locally');
  assert.equal(
    await page.locator('.plants-device-card').nth(1).locator('.plants-device-media img').evaluate(image => ({
      file:new URL(image.src).pathname.split('/').pop(),
      width:image.naturalWidth,
      height:image.naturalHeight
    })).then(value => `${value.file}/${value.width}x${value.height}`),
    'istorage-r13.png/600x600',
    'Battery uses the supplied transparent R13 product archive image'
  );
  const cardGeometry = await page.locator('.plants-device-card').first().evaluate(card => {
    const media = card.querySelector('.plants-device-media').getBoundingClientRect();
    const main = card.querySelector('.plants-device-main').getBoundingClientRect();
    return {
      width:card.getBoundingClientRect().width,
      columns:getComputedStyle(card).gridTemplateColumns,
      mediaWidth:media.width,
      gap:main.left-media.right
    };
  });
  assert.ok(cardGeometry.width > 900, 'device rows keep a readable wide content column');
  assert.ok(cardGeometry.width <= 1147, 'device rows stay within the compact left-aligned content width');
  const contentLayout=await page.locator('.plants-devices').evaluate(root => {
    const host=root.closest('.plants-devices-host');
    const rootBox=root.getBoundingClientRect();
    const hostBox=host.getBoundingClientRect();
    return {
      width:rootBox.width,
      leftGap:rootBox.left-hostBox.left,
      rightGap:hostBox.right-rootBox.right
    };
  });
  assert.ok(Math.abs(contentLayout.width-1130)<=1, 'the devices content stays in a controlled compact column');
  assert.ok(Math.abs(contentLayout.leftGap-contentLayout.rightGap)<=1, 'the compact devices column is centered in the workspace');
  assert.ok(cardGeometry.mediaWidth >= 118, 'the product image uses a wider left-hand row thumbnail');
  assert.equal(
    await page.locator('.plants-device-media img').first().evaluate(image => getComputedStyle(image).objectFit),
    'contain',
    'product imagery remains uncropped inside the wider media frame'
  );
  assert.ok(cardGeometry.gap >= 14, 'product image and device content retain clear separation');
  assert.equal(
    await page.locator('.plants-device-card').evaluateAll(cards => cards.every(card => getComputedStyle(card).backgroundColor === 'rgba(0, 0, 0, 0)')),
    true,
    'device rows remain flat at rest'
  );
  await page.getByRole('button', {name:'More actions for iStorage-G3'}).hover();
  assert.equal(
    await page.locator('.plants-device-card').nth(1).evaluate(card => getComputedStyle(card).backgroundColor),
    'rgba(0, 0, 0, 0)',
    'action hover does not paint a background across the whole device group'
  );
  await page.mouse.move(0, 0);
  assert.equal(await page.locator('.plants-devices-add.wd-glass').count(), 1, 'the page-level Add action keeps the shared glass material');
  assert.equal(
    await page.locator('.plants-devices-toolbar').evaluate(toolbar => {
      const toolbarBox=toolbar.getBoundingClientRect();
      const addBox=toolbar.querySelector('.plants-devices-add').getBoundingClientRect();
      return Math.abs(toolbarBox.right-addBox.right)<=1;
    }),
    true,
    'Add device remains aligned to the right edge of the compact toolbar'
  );
  assert.equal(await page.locator('.plants-device-icon-action.wd-glass').count(), 10, 'important row actions keep the previous glass material');
  assert.equal(await page.getByRole('button', {name:'Open iStorage-G3 settings'}).count(), 0, 'Battery does not expose a settings action');
  assert.equal(await page.locator('.plants-device-card').nth(1).locator('.plants-device-icon-action').count(), 4, 'Battery exposes cell balance, upgrade, module balance and more actions');
  assert.deepEqual(
    await page.locator('.plants-device-card').nth(0).locator('.plants-device-actions-buttons').evaluate(group =>
      [...group.querySelectorAll('.plants-device-icon-action')].map(button=>button.dataset.deviceAction).reverse()
    ),
    ['option','upgrade','settings'],
    'Inverter actions read Option → Upgrade → Settings from right to left',
  );
  assert.deepEqual(
    await page.locator('.plants-device-card').nth(1).locator('.plants-device-actions-buttons').evaluate(group =>
      [...group.querySelectorAll('.plants-device-icon-action')].map(button=>button.dataset.deviceAction).reverse()
    ),
    ['option','upgrade','module-balance','cell-balance'],
    'Battery actions read Option → Upgrade → Module balance → Cell balance from right to left',
  );
  const cellBalanceAction=page.getByRole('button', {name:'Open cell balance for iStorage-G3'});
  await cellBalanceAction.waitFor({state:'visible'});
  assert.equal(
    await cellBalanceAction.evaluate(button => {
      const style=getComputedStyle(button);
      return parseFloat(style.width)===36&&parseFloat(style.height)===36;
    }),
    true,
    'Cell balance reuses the shared 36px glass action geometry',
  );
  await cellBalanceAction.click();
  const cellBalanceDialog=page.getByRole('dialog', {name:'Cell balance'});
  await cellBalanceDialog.waitFor({state:'visible'});
  assert.equal(
    await cellBalanceDialog.evaluate(dialog => Boolean(
      dialog.classList.contains('wd-balance-dialog') &&
      dialog.querySelector('.wd-balance-dialog-content')
    )),
    true,
    'Cell balance uses the shared balance dialog shell',
  );
  await cellBalanceDialog.locator('.cell-balance-create-cell').first().waitFor();
  await page.waitForTimeout(420);
  await settle(page);
  await cellBalanceDialog.getByRole('tab', {name:'Task history', exact:true}).click();
  await cellBalanceDialog.locator('.cell-balance-device-task-state').waitFor();
  await page.mouse.move(0,0);
  await page.waitForTimeout(340);
  const segmentedWidths=await cellBalanceDialog.locator('.cell-balance-create-tabs').evaluate(control => ({
    control:Math.round(control.getBoundingClientRect().width),
    height:Math.round(control.getBoundingClientRect().height),
    options:[...control.querySelectorAll('.wd-segmented-control-option')]
      .map(option=>option.offsetWidth),
  }));
  assert.ok(segmentedWidths.control>=700, 'Create plan / Task history uses the full dialog content width');
  assert.equal(segmentedWidths.height, 36, 'Create plan / Task history uses the shared dialog-tab height');
  assert.ok(
    Math.abs(segmentedWidths.options[0]-segmentedWidths.options[1])<=1,
    'both segments use equal width',
  );
  const cellBalanceTabsGeometry=await cellBalanceDialog.locator('.cell-balance-create-tabs').evaluate(tabs => {
    const dialog=tabs.closest('.plants-device-dialog');
    const tabBox=tabs.getBoundingClientRect();
    const dialogBox=dialog.getBoundingClientRect();
    const style=getComputedStyle(tabs);
    return {
      left:Math.round(tabBox.left-dialogBox.left),
      top:Math.round(tabBox.top-dialogBox.top),
      width:Math.round(tabBox.width),
      height:Math.round(tabBox.height),
      marginTop:style.marginTop,
      marginBottom:style.marginBottom,
      shared:tabs.classList.contains('wd-segmented-control--dialog-tabs'),
      noScale:tabs.classList.contains('wd-glass--no-scale'),
      hoverScale:style.getPropertyValue('--wd-glass-hover-scale').trim(),
      pressScale:style.getPropertyValue('--wd-glass-press-scale').trim(),
    };
  });
  assert.equal(cellBalanceTabsGeometry.noScale, false);
  assert.equal(cellBalanceTabsGeometry.hoverScale, '1.018');
  assert.equal(cellBalanceTabsGeometry.pressScale, '1.055');
  const tasksSegment=cellBalanceDialog.getByRole('tab',{name:'Task history',exact:true});
  const tasksSegmentBox=await tasksSegment.boundingBox();
  await page.mouse.move(tasksSegmentBox.x+tasksSegmentBox.width/2,tasksSegmentBox.y+tasksSegmentBox.height/2);
  await page.waitForTimeout(340);
  const hoverScale=await cellBalanceDialog.locator('.cell-balance-create-tabs').evaluate(tabs =>
    new DOMMatrixReadOnly(getComputedStyle(tabs).transform).a
  );
  await page.mouse.down();
  await page.waitForTimeout(140);
  const pressScale=await cellBalanceDialog.locator('.cell-balance-create-tabs').evaluate(tabs =>
    new DOMMatrixReadOnly(getComputedStyle(tabs).transform).a
  );
  await page.mouse.up();
  assert.ok(hoverScale>1.015&&hoverScale<1.025, 'dialog switch restores a restrained hover scale');
  assert.ok(pressScale>hoverScale&&pressScale<1.065, 'dialog switch press scale is stronger but compact');
  assert.equal(
    await tasksSegment.evaluate(option => getComputedStyle(option).transform),
    'none',
    'dialog switch scales once on the whole control instead of compounding option transforms',
  );
  await page.mouse.move(0,0);
  await page.waitForTimeout(340);
  await page.waitForFunction(() => {
    const dialog=document.querySelector('.cell-balance-create-dialog');
    return dialog&&Math.abs(dialog.getBoundingClientRect().height-680)<1;
  });
  assert.equal(
    Math.round((await cellBalanceDialog.boundingBox()).height),
    680,
    'Tasks keeps the default Cell balance dialog height',
  );
  const emptyStateOffset=await cellBalanceDialog.locator('.cell-balance-device-task-state').evaluate(stateNode => {
    const box=stateNode.getBoundingClientRect();
    const title=stateNode.querySelector('.cell-balance-device-task-state-title').getBoundingClientRect();
    return {
      titleCenter:Math.round(title.top+title.height/2-box.top),
      availableCenter:Math.round(box.height/2),
    };
  });
  assert.ok(
    emptyStateOffset.titleCenter<emptyStateOffset.availableCenter-8,
    'the empty-state prompt sits slightly above the geometric center',
  );
  assert.equal(
    (await cellBalanceDialog.locator('.cell-balance-device-task-footer').innerText()).trim(),
    'Close',
    'empty Task list also exposes the shared bottom Close action',
  );
  await cellBalanceDialog.getByRole('tab', {name:'Create plan', exact:true}).click();
  await page.waitForFunction(() => {
    const dialog=document.querySelector('.cell-balance-create-dialog');
    return dialog&&Math.abs(dialog.getBoundingClientRect().height-680)<1;
  });
  assert.equal(
    Math.round((await cellBalanceDialog.boundingBox()).height),
    680,
    'Balance view retains the shared Module balance dialog height',
  );
  const createDialogGeometry=await cellBalanceDialog.evaluate(dialog => {
    const panel=dialog.getBoundingClientRect();
    const style=getComputedStyle(dialog);
    const card=dialog.querySelector('.cell-balance-create-card').getBoundingClientRect();
    const actions=dialog.querySelector('.cell-balance-create-actions').getBoundingClientRect();
    return {
      renderedWidth:Math.round(panel.width),
      renderedHeight:Math.round(panel.height),
      width:Math.round(parseFloat(style.width)),
      height:Math.round(parseFloat(style.height)),
      cardHeight:Math.round(card.height),
      bottomGap:Math.round(actions.top-card.bottom),
    };
  });
  assert.ok(createDialogGeometry.cardHeight<=600, 'cell list body stays shorter than the previous full-height panel');
  assert.ok(createDialogGeometry.bottomGap>=12, 'cell list body leaves breathing room above the action bar');
  assert.equal(await cellBalanceDialog.locator('.cell-balance-create-helper').count(), 0);
  const cyclesFieldState=await cellBalanceDialog.locator('.cell-balance-create-cycles-field').evaluate(field => {
    const input=field.querySelector('.cell-balance-create-cycles-input');
    const control=field.querySelector('.plants-device-field-control');
    const unit=field.querySelector('.cell-balance-create-cycles-unit');
    return {
      stacked:field.classList.contains('plants-device-field') &&
        field.querySelector('.plants-device-field-label')?.textContent==='Balance cycles',
      adaptive:control.classList.contains('wd-edit-field--adaptive'),
      unitInside:unit.parentElement===control,
      textAlign:getComputedStyle(input).textAlign,
      controlWidth:parseFloat(getComputedStyle(control).width),
      controlHeight:parseFloat(getComputedStyle(control).height),
    };
  });
  assert.deepEqual(
    cyclesFieldState,
    {stacked:true,adaptive:true,unitInside:true,textAlign:'left',controlWidth:132,controlHeight:36},
    'Balance cycles uses the Module balance field anatomy with an inset unit and left-aligned value',
  );
  assert.equal(await cellBalanceDialog.locator('.cell-balance-create-cluster-tab').count(), 2);
  assert.equal(await cellBalanceDialog.locator('.cell-balance-create-bmu').count(), 6);
  assert.equal(await cellBalanceDialog.locator('.cell-balance-create-cell').count(), 144);
  assert.deepEqual(
    await cellBalanceDialog.locator(
      '.cell-balance-create-row-actions .cell-balance-create-inline-action[data-row-action="select"]'
    ).allTextContents(),
    Array(6).fill('Select all'),
    'BMU bulk selection uses the same Select all label as the cluster action',
  );
  const rowSelectStyle=await cellBalanceDialog.locator(
    '.cell-balance-create-row-actions .cell-balance-create-inline-action[data-row-action="select"]'
  ).first().evaluate(button => {
    const style=getComputedStyle(button);
    return {
      background:style.backgroundColor,
      width:button.getBoundingClientRect().width,
      columnWidth:button.parentElement.getBoundingClientRect().width,
    };
  });
  assert.notEqual(rowSelectStyle.background, 'rgba(0, 0, 0, 0)');
  assert.ok(rowSelectStyle.width<rowSelectStyle.columnWidth,
    'Select all uses a content-sized grey background inside its alignment column');
  const rightAlignedControls=await cellBalanceDialog.evaluate(dialog =>
    [...dialog.querySelectorAll(
      '.cell-balance-create-cluster-actions, .cell-balance-create-row-actions'
    )].map(group => [...group.children].map(child =>
      Math.round(child.getBoundingClientRect().right)
    ))
  );
  assert.ok(
    rightAlignedControls.every(columns =>
      columns.every((right,index) => right === rightAlignedControls[0][index])
    ),
    `count, Select all / Select row and Reset share aligned right columns: ${JSON.stringify(rightAlignedControls)}`,
  );
  assert.match(
    await cellBalanceDialog.locator('.cell-balance-create-summary').textContent(),
    /2 clusters · 0 cells selected/,
  );
  await cellBalanceDialog.locator('.cell-balance-create-cluster-tab').nth(1).click();
  assert.equal(
    await cellBalanceDialog.locator('.cell-balance-create-cluster-title').textContent(),
    'BMS 02',
  );
  assert.equal(await cellBalanceDialog.locator('.cell-balance-create-cell').count(), 144);
  await cellBalanceDialog.locator('.cell-balance-create-cluster-tab').first().click();
  assert.equal(
    await cellBalanceDialog.getByRole('button', {name:'Start balancing', exact:true}).isDisabled(),
    true,
    'Cell balance cannot submit before a cell is selected',
  );
  await cellBalanceDialog.getByRole('button', {name:'Select all cells in BMS 01', exact:true}).click();
  assert.match(
    await cellBalanceDialog.locator('.cell-balance-create-summary').textContent(),
    /144 cells selected/,
  );
  await cellBalanceDialog.getByRole('button', {name:'Reset BMS 01', exact:true}).click();
  assert.match(
    await cellBalanceDialog.locator('.cell-balance-create-summary').textContent(),
    /0 cells selected/,
  );
  await cellBalanceDialog.locator('.cell-balance-create-cell').first().click();
  assert.match(
    await cellBalanceDialog.locator('.cell-balance-create-summary').textContent(),
    /1 cell selected/,
  );
  assert.equal(
    await cellBalanceDialog.locator('.cell-balance-create-cell').first().getAttribute('aria-pressed'),
    'true',
  );
  await cellBalanceDialog.getByRole('tab', {name:'Task history', exact:true}).click();
  await cellBalanceDialog.locator('.cell-balance-device-task-state').waitFor();
  await cellBalanceDialog.locator('.plants-device-dialog-close').click();
  const discardCellSelection=page.getByRole('dialog', {name:'Discard unsaved cell selection?'});
  await discardCellSelection.waitFor();
  await discardCellSelection.getByRole('button', {name:'Stay', exact:true}).click();
  await discardCellSelection.waitFor({state:'hidden'});
  assert.equal(await cellBalanceDialog.isVisible(), true);
  await cellBalanceDialog.getByRole('tab', {name:'Create plan', exact:true}).click();
  assert.equal(
    await cellBalanceDialog.locator('.cell-balance-create-cell').first().getAttribute('aria-pressed'),
    'true',
    'dismissing the discard guard keeps the current cell selection',
  );
  await page.screenshot({path:'tests/output/cell-balance-create.png'});
  await cellBalanceDialog.locator('.cell-balance-create-cluster-tab').nth(1).click();
  await cellBalanceDialog.locator('.cell-balance-create-cell').first().click();
  assert.match(
    await cellBalanceDialog.locator('.cell-balance-create-summary').textContent(),
    /2 cells selected/,
    'selections from multiple BMS clusters are retained together',
  );
  await cellBalanceDialog.getByRole('button', {name:'Start balancing', exact:true}).click();
  await page.getByText('Cell balance task created', {exact:true}).waitFor();
  assert.match(
    await cellBalanceDialog.locator('.cell-balance-create-summary').textContent(),
    /0 cells selected/,
    'successful submission resets the cell selection',
  );
  await cellBalanceDialog.getByRole('tab', {name:'Task history', exact:true}).click();
  await cellBalanceDialog.locator('.cell-balance-device-task-row').nth(1).waitFor();
  await page.mouse.move(0,0);
  await page.waitForTimeout(340);
  assert.equal(
    await cellBalanceDialog.locator('.cell-balance-device-task-row').count(),
    2,
    'the Device Tasks tab is scoped to newly created tasks for this sub-system',
  );
  assert.equal(
    Math.round(await cellBalanceDialog.locator('.cell-balance-device-task-group-head').first()
      .evaluate(head => head.getBoundingClientRect().height)),
    36,
    'Device Tasks uses the same 36px collapsible group header as the task center',
  );
  assert.notEqual(
    await cellBalanceDialog.locator('.cell-balance-device-task-group-head').first()
      .evaluate(head => getComputedStyle(head).backgroundColor),
    'rgba(0, 0, 0, 0)',
    'Device Tasks group headers use the task center surface',
  );
  const taskListEdgeAlignment=await cellBalanceDialog.evaluate(dialog => {
    const tabs=dialog.querySelector('.cell-balance-create-tabs').getBoundingClientRect();
    const head=dialog.querySelector('.cell-balance-device-task-group-head').getBoundingClientRect();
    return {
      left:Math.round(head.left-tabs.left),
      right:Math.round(tabs.right-head.right),
    };
  });
  assert.ok(
    Math.abs(taskListEdgeAlignment.left)<=1&&taskListEdgeAlignment.right>=17,
    'Device Tasks list keeps its left edge and reserves the right scrollbar gutter',
  );
  const taskScrollGeometry=await cellBalanceDialog.evaluate(dialog => {
    const host=dialog.querySelector('.cell-balance-device-task-scroll-host').getBoundingClientRect();
    const track=dialog.querySelector('.cell-balance-device-task-scroll-host > .wd-scroll-feedback');
    return {
      top:parseFloat(track.style.top),
      height:parseFloat(track.style.height),
      hostHeight:host.height,
      rightOffset:parseFloat(getComputedStyle(track).right),
    };
  });
  assert.equal(taskScrollGeometry.top, 8, 'task scrollbar keeps top breathing room');
  assert.ok(
    Math.abs(taskScrollGeometry.height-(taskScrollGeometry.hostHeight-16))<=1,
    'task scrollbar track stays inside the content area above the action bar',
  );
  assert.ok(
    taskScrollGeometry.rightOffset<=-9,
    'task scrollbar sits in the reserved right gutter',
  );
  const taskTopFade=await cellBalanceDialog.evaluate(async dialog => {
    const scroll=dialog.querySelector('.cell-balance-device-task-shell');
    scroll.style.height='80px';
    void scroll.offsetHeight;
    scroll.scrollTop=12;
    scroll.dispatchEvent(new Event('scroll'));
    await new Promise(requestAnimationFrame);
    const style=getComputedStyle(scroll);
    const faded=scroll.classList.contains('wd-scroll-feedback--top-faded')&&
      `${style.maskImage} ${style.webkitMaskImage}`.includes('linear-gradient');
    scroll.style.height='';
    scroll.scrollTop=0;
    scroll.dispatchEvent(new Event('scroll'));
    await new Promise(requestAnimationFrame);
    return faded;
  });
  assert.equal(taskTopFade, true, 'scrolled task content fades naturally beneath the segmented control');
  const disclosureCenters=await cellBalanceDialog.locator('.cell-balance-device-task-group-head').first().evaluate(head => {
    const headBox=head.getBoundingClientRect();
    const iconBox=head.querySelector('.cell-balance-device-task-disclosure').getBoundingClientRect();
    return {
      head:headBox.top+headBox.height/2,
      icon:iconBox.top+iconBox.height/2,
    };
  });
  assert.ok(
    Math.abs(disclosureCenters.head-disclosureCenters.icon)<=1,
    'the disclosure glyph is vertically centred in the group header',
  );
  assert.equal(
    await cellBalanceDialog.locator('.cell-balance-device-task-row').first()
      .locator(':scope > div').count(),
    4,
    'Device Tasks rows use the compact task-center columns',
  );
  assert.match(
    await cellBalanceDialog.locator('.cell-balance-device-task-row').first()
      .locator('.cell-balance-device-task-range').innerText(),
    /–\s*In progress/,
    'the task row merges created and end state into one time range',
  );
  assert.equal(
    await cellBalanceDialog.locator('.cell-balance-device-task-row').first()
      .evaluate(row => getComputedStyle(row).columnGap),
    '18px',
    'task row columns keep a readable middle gap',
  );
  assert.equal(
    await cellBalanceDialog.locator('.cell-balance-device-task-status').first()
      .evaluate(status => getComputedStyle(status).color),
    await page.evaluate(() => {
      const probe=document.createElement('span');
      probe.style.color='var(--wd-label-secondary)';
      document.body.append(probe);
      const color=getComputedStyle(probe).color;
      probe.remove();
      return color;
    }),
    'Device Tasks status text uses the same secondary tone as the task center',
  );
  const deviceTaskGroupHead=cellBalanceDialog.locator('.cell-balance-device-task-group-head').first();
  const deviceTaskGroupContent=cellBalanceDialog.locator('.cell-balance-device-task-group-content').first();
  await deviceTaskGroupHead.click();
  await deviceTaskGroupContent.waitFor({state:'hidden'});
  await deviceTaskGroupHead.click();
  await deviceTaskGroupContent.waitFor({state:'visible'});
  assert.equal(
    await cellBalanceDialog.locator('.cell-balance-device-task-row').first()
      .evaluate(row=>getComputedStyle(row).backgroundColor),
    'rgba(0, 0, 0, 0)',
    'Device Tasks rows keep the same transparent list treatment as the task center',
  );
  assert.equal(
    await cellBalanceDialog.locator('.cell-balance-device-task-row').first()
      .evaluate(row=>getComputedStyle(row).contentVisibility),
    'visible',
    'task rows do not paint-clip the right-side action button shadow',
  );
  assert.equal(
    (await cellBalanceDialog.locator('.cell-balance-device-task-footer').innerText()).trim(),
    'Close',
    'Device Tasks list has a Close action in the shared bottom action bar',
  );
  await cellBalanceDialog.locator('.cell-balance-device-task-row').first().click();
  await cellBalanceDialog.getByRole('button', {name:'Back to tasks', exact:true}).waitFor();
  assert.equal(
    await cellBalanceDialog.locator('.cell-balance-create-tabs').isVisible(),
    true,
    'the Create plan / Task history switch remains available while task detail is open',
  );
  const detailFooterPosition=await cellBalanceDialog.evaluate(dialog => {
    const panel=dialog.getBoundingClientRect();
    const footer=dialog.querySelector('.cell-balance-device-task-footer').getBoundingClientRect();
    return Math.round(panel.bottom-footer.bottom);
  });
  assert.ok(detailFooterPosition<=1, 'task detail uses the bottom action bar');
  assert.equal(
    await cellBalanceDialog.locator('.cell-balance-device-task-detail-view > .cell-balance-device-task-back').count(),
    0,
    'task detail no longer duplicates the Back action at the top',
  );
  assert.equal(
    await cellBalanceDialog.locator('.cell-balance-device-task-cell-row').count() > 0,
    true,
    'Device Tasks opens task detail inside the same dialog',
  );
  const detailLayout=await cellBalanceDialog.evaluate(dialog => {
    const tabs=dialog.querySelector('.cell-balance-create-tabs').getBoundingClientRect();
    const summary=dialog.querySelector('.cell-balance-device-task-detail-summary');
    const summaryBox=summary.getBoundingClientRect();
    const grid=dialog.querySelector('.cell-balance-device-task-detail-grid').getBoundingClientRect();
    const footer=dialog.querySelector('.cell-balance-device-task-footer').getBoundingClientRect();
    const actions=dialog.querySelector('.cell-balance-device-task-detail-top > .cell-balance-device-task-actions')
      .getBoundingClientRect();
    return {
      summaryLeft:Math.round(summaryBox.left-tabs.left),
      gridLeft:Math.round(grid.left-tabs.left),
      gridRight:Math.round(tabs.right-grid.right),
      actionRight:Math.round(tabs.right-actions.right),
      display:getComputedStyle(summary).display,
      gap:getComputedStyle(summary).gap,
      bottomGap:Math.round(footer.top-grid.bottom),
    };
  });
  assert.ok(detailLayout.summaryLeft>=18, 'task detail summary keeps a rounded-corner side inset');
  assert.equal(detailLayout.gridLeft, 0, 'task detail panels start at the content edge');
  assert.equal(detailLayout.gridRight, 0, 'task detail panels fill the content width');
  assert.ok(detailLayout.actionRight>=18, 'detail action shadows have room inside the content edge');
  assert.equal(detailLayout.display, 'flex', 'task detail summary is packed instead of equal-width columns');
  assert.equal(detailLayout.gap, '40px', 'task detail summary uses the tighter fixed gap');
  assert.ok(detailLayout.bottomGap>=14, 'task detail panels keep shared bottom spacing above the action bar');
  const cellPanelInsets=await cellBalanceDialog.evaluate(dialog => {
    const panel=dialog.querySelector('.cell-balance-device-task-panel').getBoundingClientRect();
    const row=dialog.querySelector('.cell-balance-device-task-cell-row').getBoundingClientRect();
    return {
      left:Math.round(row.left-panel.left),
      right:Math.round(panel.right-row.right),
    };
  });
  assert.ok(
    Math.abs(cellPanelInsets.left-cellPanelInsets.right)<=1,
    'Cell progress rows keep the same left and right inset',
  );
  await cellBalanceDialog.getByRole('tab', {name:'Task history', exact:true}).click();
  await cellBalanceDialog.locator('.cell-balance-device-task-row').first().waitFor();
  assert.equal(
    (await cellBalanceDialog.locator('.cell-balance-device-task-footer').innerText()).trim(),
    'Close',
    'clicking the active Task history segment returns from task detail to the task list',
  );
  await cellBalanceDialog.locator('.cell-balance-device-task-row').first().click();
  await cellBalanceDialog.getByRole('button', {name:'Back to tasks', exact:true}).waitFor();
  await cellBalanceDialog.getByRole('button', {name:'Back to tasks', exact:true}).click();
  await cellBalanceDialog.locator('.cell-balance-device-task-row').first().waitFor();
  assert.equal(await cellBalanceDialog.locator('.cell-balance-create-tabs').isVisible(), true);
  await cellBalanceDialog.getByRole('tab', {name:'Create plan', exact:true}).click();
  await cellBalanceDialog.getByRole('button', {name:'Cancel', exact:true}).click();
  await cellBalanceDialog.waitFor({state:'hidden'});
  await page.locator('.target-nav[data-route="cell"]').click();
  await page.waitForURL(/\/cell-balance(?:[?#]|$)/);
  await page.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-task-row').nth(3).waitFor();
  assert.equal(
    await page.locator('.cell-balance-task-list[data-section="ongoing"] .cell-balance-task-row').count(),
    4,
    'the stub creates a task for each selected BMS cluster',
  );
  await page.goBack({waitUntil:'domcontentloaded'});
  await page.waitForURL(/\/plants\/p25\/devices(?:[?#]|$)/);
  await page.locator('.plants-devices').waitFor();
  const moduleBalanceAction=page.getByRole('button', {name:'Open module balance plan for iStorage-G3'});
  await moduleBalanceAction.waitFor({state:'visible'});
  assert.equal(
    await moduleBalanceAction.evaluate(button => {
      const box=button.getBoundingClientRect();
      return Math.round(box.width)===36&&Math.round(box.height)===36;
    }),
    true,
    'Module balance reuses the shared 36px glass action geometry',
  );
  await moduleBalanceAction.click();
  const moduleBalanceDialog=page.getByRole('dialog', {name:'Module balance'});
  await moduleBalanceDialog.waitFor({state:'visible'});
  assert.equal(
    await moduleBalanceDialog.evaluate(dialog => Boolean(
      dialog.classList.contains('wd-balance-dialog') &&
      dialog.querySelector('.wd-balance-dialog-content')
    )),
    true,
    'Module balance uses the shared balance dialog shell',
  );
  await page.waitForTimeout(420);
  await settle(page);
  const moduleBalanceSize=await moduleBalanceDialog.evaluate(dialog => {
    const style=getComputedStyle(dialog);
    const box=dialog.getBoundingClientRect();
    return {
      width:Math.round(parseFloat(style.width)),
      height:Math.round(parseFloat(style.height)),
      renderedWidth:Math.round(box.width),
      renderedHeight:Math.round(box.height),
    };
  });
  assert.ok(
    createDialogGeometry.width===moduleBalanceSize.width &&
      createDialogGeometry.height===moduleBalanceSize.height,
    `Cell balance creation matches the Module balance dialog size: ${JSON.stringify({
      cell:{width:createDialogGeometry.width,height:createDialogGeometry.height},
      module:moduleBalanceSize,
    })}`,
  );
  assert.deepEqual(
    {
      width:moduleBalanceSize.renderedWidth,
      height:moduleBalanceSize.renderedHeight,
    },
    {
      width:createDialogGeometry.renderedWidth,
      height:createDialogGeometry.renderedHeight,
    },
    'Module balance and Cell balance dialogs keep the same rendered size',
  );
  await moduleBalanceDialog.locator('.module-balance-plan-row').first().waitFor();
  assert.equal(await moduleBalanceDialog.locator('.module-balance-plan-cluster').count(), 2);
  assert.equal(await moduleBalanceDialog.locator('.module-balance-plan-row').count(), 12);
  const timeFieldLayout=await moduleBalanceDialog.locator('.module-balance-plan-time-field').evaluate(field => {
    const label=field.querySelector('.plants-device-field-label').getBoundingClientRect();
    const control=field.querySelector('.plants-device-field-control');
    return {
      isSettingsField:field.classList.contains('plants-device-field'),
      stacked:label.bottom<control.getBoundingClientRect().top,
      controlWidth:parseFloat(getComputedStyle(control).width),
      controlHeight:parseFloat(getComputedStyle(control).height),
    };
  });
  assert.equal(timeFieldLayout.isSettingsField, true, 'Balance time reuses the settings field structure');
  assert.equal(timeFieldLayout.stacked, true, 'Balance time label sits above the value like device settings');
  assert.equal(
    timeFieldLayout.controlWidth,
    cyclesFieldState.controlWidth,
    'Module balance time input matches the Cell balance input width',
  );
  assert.equal(
    timeFieldLayout.controlHeight,
    cyclesFieldState.controlHeight,
    'Module balance time input matches the Cell balance input height',
  );
  const moduleBalanceTabs=moduleBalanceDialog.getByRole('tab');
  assert.deepEqual(
    await moduleBalanceTabs.allTextContents(),
    ['Create plan','Task history'],
    'Battery Module balance exposes creation and task history in the same modal',
  );
  const moduleBalanceTabsLayout=await moduleBalanceDialog.evaluate(dialog => {
    const host=dialog.querySelector('.module-balance-plan-view-switch').getBoundingClientRect();
    const control=dialog.querySelector('.module-balance-plan-view-tabs').getBoundingClientRect();
    return {
      leftGap:Math.round(control.left-host.left),
      rightGap:Math.round(host.right-control.right),
      widthDifference:Math.round(Math.abs(control.width-host.width)),
    };
  });
  assert.deepEqual(
    moduleBalanceTabsLayout,
    {leftGap:0,rightGap:0,widthDifference:0},
    'Module balance segmented control fills the dialog content width',
  );
  const moduleBalanceTabsGeometry=await moduleBalanceDialog
    .locator('.module-balance-plan-view-tabs')
    .evaluate(tabs => {
      const dialog=tabs.closest('.plants-device-dialog');
      const tabBox=tabs.getBoundingClientRect();
      const dialogBox=dialog.getBoundingClientRect();
      const style=getComputedStyle(tabs);
      return {
        left:Math.round(tabBox.left-dialogBox.left),
        top:Math.round(tabBox.top-dialogBox.top),
        width:Math.round(tabBox.width),
        height:Math.round(tabBox.height),
        marginTop:style.marginTop,
        marginBottom:style.marginBottom,
        shared:tabs.classList.contains('wd-segmented-control--dialog-tabs'),
      noScale:tabs.classList.contains('wd-glass--no-scale'),
      hoverScale:style.getPropertyValue('--wd-glass-hover-scale').trim(),
      pressScale:style.getPropertyValue('--wd-glass-press-scale').trim(),
      };
    });
  assert.deepEqual(
    moduleBalanceTabsGeometry,
    cellBalanceTabsGeometry,
    'Module balance and Cell balance place the shared dialog tabs identically',
  );
  await moduleBalanceDialog.getByRole('tab',{name:'Task history',exact:true}).click();
  await moduleBalanceDialog.locator('.module-balance-task-row').first().waitFor();
  assert.deepEqual(
    await moduleBalanceDialog.locator('.module-balance-group-title').allTextContents(),
    ['Ongoing','Finished'],
    'Battery task history reuses the sidebar task-center groups',
  );
  assert.equal(
    await moduleBalanceDialog.locator('.module-balance-task-row').count(),
    4,
    'Battery task history shows the tasks returned for this product',
  );
  const historyRail=moduleBalanceDialog.locator(
    '.module-balance-plan-history-scroll-host>.wd-scroll-feedback'
  ).first();
  assert.equal(
    await historyRail.getAttribute('data-rail-placement'),
    'outside',
    'Task history places the scroll rail outside the content viewport',
  );
  assert.equal(
    await historyRail.evaluate(rail =>
      rail.style.getPropertyValue('--wd-scroll-feedback-gutter')
    ),
    '4px',
    'Task history keeps a 4px right-side rail gutter',
  );
  const historyListBottomGap=await moduleBalanceDialog.evaluate(dialog => {
    const viewport=dialog.querySelector('.module-balance-plan-history-scroll').getBoundingClientRect();
    const actions=dialog.querySelector('.module-balance-plan-history-actions').getBoundingClientRect();
    return Math.round(actions.top-viewport.bottom);
  });
  assert.equal(
    historyListBottomGap,
    0,
    'Task history list extends to the bottom action divider without a blank strip',
  );
  assert.equal(
    await moduleBalanceDialog.locator('.module-balance-task-row').first().evaluate(row =>
      row.classList.contains('module-balance-task-row') &&
      row.querySelectorAll(':scope > .module-balance-task-cell').length===5
    ),
    true,
    'Battery task history reuses the sidebar row with the dialog-specific five-column layout',
  );
  assert.equal(
    await moduleBalanceDialog.locator('.module-balance-task-cell--plant').count(),
    0,
    'Battery task history hides the Plant column inside the device dialog',
  );
  await moduleBalanceDialog.locator('.module-balance-task-row').first().click();
  await moduleBalanceDialog.locator('.module-balance-plan-history-detail').waitFor();
  assert.equal(
    await moduleBalanceDialog.locator('.module-balance-plan-history-detail-metric').count(),
    6,
    'Opening a historical task shows its plan metadata without leaving the dialog',
  );
  const detailHorizontalSpacing=await moduleBalanceDialog
    .locator('.module-balance-plan-history-detail')
    .evaluate(detail => {
      const viewport=detail.closest('.module-balance-plan-history-scroll').getBoundingClientRect();
      const firstMetric=detail.querySelector(
        '.module-balance-plan-history-detail-metric'
      ).getBoundingClientRect();
      const modules=detail.querySelector('.module-balance-plan-history-modules').getBoundingClientRect();
      const host=detail.closest('.module-balance-plan-history-scroll-host');
      const hostBox=host.getBoundingClientRect();
      const rail=host.querySelector('.wd-scroll-feedback').getBoundingClientRect();
      const overviewStyle=getComputedStyle(
        detail.querySelector('.module-balance-plan-history-overview')
      );
      return {
        leftGap:Math.round(firstMetric.left-viewport.left),
        overviewRightPadding:overviewStyle.paddingRight,
        rightGap:Math.round(viewport.right-modules.right),
        modulesLeftGap:Math.round(modules.left-viewport.left),
        railGapAfterContent:Math.round(rail.left-modules.right),
        railOffsetAfterHost:Math.round(rail.left-hostBox.right),
      };
    });
  assert.deepEqual(
    detailHorizontalSpacing,
    {
      leftGap:18,
      overviewRightPadding:'18px',
      rightGap:0,
      modulesLeftGap:0,
      railGapAfterContent:4,
      railOffsetAfterHost:4,
    },
    'Historical task details inset the summary, keep the module card full width and place the scroll rail in the right gutter',
  );
  assert.equal(
    await moduleBalanceDialog.locator('.module-balance-plan-history-module-row').count(),
    6,
    'Historical task details retain module level information',
  );
  await moduleBalanceDialog.getByRole('tab',{name:'Task history',exact:true}).click();
  await moduleBalanceDialog.locator('.module-balance-task-row').first().waitFor();
  assert.equal(
    await moduleBalanceDialog.locator('.module-balance-plan-history-detail').count(),
    0,
    'Selecting Task history again returns from task details to the task list',
  );
  await moduleBalanceDialog.getByRole('tab',{name:'Create plan',exact:true}).click();
  await moduleBalanceDialog.locator('.module-balance-plan-row').first().waitFor();
  assert.equal(
    await moduleBalanceDialog.locator('.module-balance-plan-time-input').inputValue(),
    '1',
    'Switching to task history and back preserves the create form state',
  );
  await page.screenshot({path:'tests/output/module-balance-plan-create.png'});
  const planHelper=moduleBalanceDialog.locator('.module-balance-plan-helper');
  assert.equal(await planHelper.isVisible(), false, 'Module selection guidance stays hidden when no module is selected');
  assert.equal(
    await moduleBalanceDialog.getByRole('button', {name:'Start balancing', exact:true}).isDisabled(),
    true,
    'Start balancing remains disabled until at least one module is selected',
  );
  assert.equal(
    await planHelper.evaluate(node => getComputedStyle(node).whiteSpace),
    'nowrap',
    'Module selection validation stays on one line',
  );
  await moduleBalanceDialog.locator('.module-balance-plan-time-input').fill('0');
  await moduleBalanceDialog.locator('.module-balance-plan-time-input').blur();
  assert.equal(
    await moduleBalanceDialog.locator('.module-balance-plan-time-input').inputValue(),
    '1',
    'Balance time clamps to the one-hour minimum',
  );
  const firstPlanCluster=moduleBalanceDialog.locator('.module-balance-plan-cluster').first();
  const firstPlanRow=firstPlanCluster.locator('.module-balance-plan-row').nth(0);
  const rowHeightBefore=await firstPlanRow.evaluate(row => row.getBoundingClientRect().height);
  await firstPlanRow.click();
  assert.equal(
    await moduleBalanceDialog.getByRole('button', {name:'Start balancing', exact:true}).isDisabled(),
    false,
    'Selecting a module enables Start balancing',
  );
  const rowHeightAfter=await firstPlanRow.evaluate(row => row.getBoundingClientRect().height);
  assert.ok(Math.abs(rowHeightAfter-rowHeightBefore)<=0.5, `Selecting a module must not change its row height; got ${rowHeightBefore}px → ${rowHeightAfter}px`);
  await firstPlanCluster.locator('.module-balance-plan-row').nth(1).click();
  await firstPlanCluster.locator('.module-balance-plan-row').nth(2).click();
  assert.deepEqual(
    await firstPlanCluster.locator('.module-balance-plan-checkbox').evaluateAll(inputs =>
      inputs.slice(0,3).map(input => input.checked)
    ),
    [false,true,true],
    'Selecting a third module evicts the earliest selection in the cluster',
  );
  assert.match(
    await moduleBalanceDialog.locator('.module-balance-plan-summary').textContent(),
    /2 selected/,
  );
  const planLayout=await moduleBalanceDialog.evaluate(dialog => {
    const cardBody=dialog.querySelector('.module-balance-plan-card-body').getBoundingClientRect();
    const selectedRow=dialog.querySelector('.module-balance-plan-row.is-selected').getBoundingClientRect();
    const table=dialog.querySelector('.module-balance-plan-table').getBoundingClientRect();
    const header=dialog.querySelector('.module-balance-plan-heading.is-voltage');
    const value=dialog.querySelector('.module-balance-plan-voltage');
    const headerRange=document.createRange();
    headerRange.selectNodeContents(header);
    const valueRange=document.createRange();
    valueRange.selectNodeContents(value);
    const title=dialog.querySelector('.module-balance-plan-cluster-title').getBoundingClientRect();
    const sn=dialog.querySelector('.module-balance-plan-cluster-sn').getBoundingClientRect();
    const card=dialog.querySelector('.module-balance-plan-card').getBoundingClientRect();
    const actions=dialog.querySelector('.module-balance-plan-actions').getBoundingClientRect();
    return {
      selectedRowLeft:Math.round(selectedRow.left),
      selectedRowRight:Math.round(selectedRow.right),
      bodyLeft:Math.round(cardBody.left),
      bodyRight:Math.round(cardBody.right),
      tableWidth:Math.round(table.width),
      selectedRowWidth:Math.round(selectedRow.width),
      voltageHeaderLeft:Math.round(headerRange.getBoundingClientRect().left),
      voltageValueLeft:Math.round(valueRange.getBoundingClientRect().left),
      titleToSn:Math.round(sn.left-title.right),
      cardToActions:Math.round(actions.top-card.bottom),
    };
  });
  assert.equal(planLayout.selectedRowLeft, planLayout.bodyLeft, 'Selected row fill reaches the left card edge');
  assert.equal(planLayout.selectedRowRight, planLayout.bodyRight, 'Selected row fill reaches the right card edge');
  assert.ok(Math.abs(planLayout.selectedRowWidth-planLayout.tableWidth)<=1, 'Selected row fill spans the full module table');
  assert.ok(Math.abs(planLayout.voltageHeaderLeft-planLayout.voltageValueLeft)<=1, 'Voltage heading aligns to the voltage value left edge');
  assert.ok(planLayout.titleToSn>=6&&planLayout.titleToSn<=14, `Cluster SN sits close to the BMS label; got ${planLayout.titleToSn}px`);
  assert.ok(planLayout.cardToActions>=8, `Module card leaves space before the action divider; got ${planLayout.cardToActions}px`);
  await page.screenshot({path:'tests/output/module-balance-plan.png'});
  await moduleBalanceDialog.getByRole('tab',{name:'Task history',exact:true}).click();
  await moduleBalanceDialog.locator('.module-balance-task-row').first().waitFor();
  await moduleBalanceDialog.locator('.plants-device-dialog-close').click();
  const discardModulePlan=page.getByRole('dialog', {name:'Discard unsaved balance plan?'});
  await discardModulePlan.waitFor();
  await discardModulePlan.getByRole('button', {name:'Stay', exact:true}).click();
  await discardModulePlan.waitFor({state:'hidden'});
  assert.equal(await moduleBalanceDialog.isVisible(), true);
  await moduleBalanceDialog.getByRole('tab',{name:'Create plan',exact:true}).click();
  assert.deepEqual(
    await moduleBalanceDialog.locator('.module-balance-plan-checkbox').evaluateAll(inputs =>
      inputs.slice(0,3).map(input => input.checked)
    ),
    [false,true,true],
    'the discard guard preserves module selection after visiting Task history',
  );
  await moduleBalanceDialog.getByRole('button', {name:'Cancel', exact:true}).click();
  await discardModulePlan.waitFor();
  await discardModulePlan.getByRole('button', {name:'Discard', exact:true}).click();
  await moduleBalanceDialog.waitFor({state:'hidden'});
  assert.match(
    await page.locator('.plants-device-firmware .plants-device-action-icon').first().evaluate(icon => icon.style.getPropertyValue('--icon-mask')),
    /M13\.6478/,
    'the upgrade action uses the Figma update icon'
  );
  assert.equal(
    await page.locator('.plants-device-card').nth(1).evaluate(card => {
      const separator=getComputedStyle(card,'::before');
      return separator.content!=='none'&&
        separator.borderTopStyle==='solid'&&
        Math.abs(parseFloat(separator.borderTopWidth)*devicePixelRatio-2)<=0.01&&
        separator.maskImage.includes('linear-gradient');
    }),
    true,
    'adjacent devices use a two-device-pixel rule with softened ends'
  );
  const deviceDividerBounds=await page.locator('.plants-device-card').nth(1).evaluate(card => {
    const host=card.closest('.plants-devices-host');
    const cardBox=card.getBoundingClientRect();
    const hostBox=host.getBoundingClientRect();
    const separator=getComputedStyle(card,'::before');
    return {
      leftGap:Math.abs(cardBox.left+parseFloat(separator.left)-hostBox.left),
      rightGap:Math.abs(cardBox.right-parseFloat(separator.right)-hostBox.right)
    };
  });
  assert.ok(deviceDividerBounds.leftGap<=1&&deviceDividerBounds.rightGap<=1, 'device separators run to both workspace edges');
  const idleDividerStates=await page.locator('.plants-device-card').evaluateAll(cards=>cards.map(card=>({
    first:card.classList.contains('is-flow-first'),
    beforeOpacity:getComputedStyle(card,'::before').opacity
  })));
  assert.equal(idleDividerStates[0].first,true,'the first device row does not draw a divider above the list');
  assert.equal(idleDividerStates[0].beforeOpacity,'0');
  assert.ok(
    idleDividerStates.slice(1).every(state=>!state.first&&state.beforeOpacity==='1'),
    'every following device row owns a persistent divider instead of relying on a preceding card sibling'
  );
  assert.equal(
    await page.locator('.plants-device-icon-action').first().evaluate(button => {
      const box=button.getBoundingClientRect();
      return Math.round(box.width)===36&&Math.round(box.height)===36;
    }),
    true,
    'important row actions use the 36px shared glass geometry'
  );
  assert.equal(
    await page.locator('.plants-device-icon-action .plants-device-action-icon')
      .evaluateAll(icons => icons.every(icon => {
        const box=icon.getBoundingClientRect();
        return Math.round(box.width)===18&&Math.round(box.height)===18;
      })),
    true,
    'row action glyphs use the enlarged 18px icon box',
  );
  assert.deepEqual(
    await page.locator('.plants-device-actions-buttons').first().evaluate(group => {
      const buttons=[...group.querySelectorAll('.plants-device-icon-action')].map(button => button.getBoundingClientRect());
      return buttons.slice(1).map((button,index)=>Math.round(button.left-buttons[index].right));
    }),
    [8,8],
    'device action buttons use the shared 8px control-group spacing'
  );
  const alignment = await page.locator('.plants-device-card').nth(1).evaluate(card => {
    const left = selector => card.querySelector(selector).getBoundingClientRect().left;
    return {
      contentLeft:left('.plants-device-main'),
      titleLeft:left('.plants-device-name'),
      fieldLeft:left('.plants-device-field-item'),
      clusterLeft:left('.plants-device-cluster-label')
    };
  });
  for(const key of ['titleLeft','fieldLeft','clusterLeft']){
    assert.ok(Math.abs(alignment[key]-alignment.contentLeft)<=1, `${key} aligns with the device content column`);
  }
  const sharedFieldColumns = await page.locator('.plants-device-card').evaluateAll(cards => {
    const inverter=cards.find(card=>card.dataset.deviceType==='inverter');
    const battery=cards.find(card=>card.dataset.deviceType==='bms');
    const heater=cards.find(card=>card.dataset.deviceType==='heater');
    const itemLeft=(card,index)=>card.querySelectorAll('.plants-device-field-item')[index]?.getBoundingClientRect().left;
    return [itemLeft(inverter,0),itemLeft(inverter,1),itemLeft(battery,0),itemLeft(battery,1),itemLeft(heater,0),itemLeft(heater,1)];
  });
  assert.ok(Math.abs(sharedFieldColumns[0]-sharedFieldColumns[2])<=1, 'Battery and Inverter first fields share a column');
  assert.ok(Math.abs(sharedFieldColumns[1]-sharedFieldColumns[3])<=1, 'Installation capacity aligns with Hardware version above');
  assert.ok(Math.abs(sharedFieldColumns[0]-sharedFieldColumns[4])<=1, 'Heater uses the same first field column');
  assert.deepEqual(
    await page.locator('.plants-device-card').nth(1).evaluate(card => ({
      name:[getComputedStyle(card.querySelector('.plants-device-name')).fontSize,getComputedStyle(card.querySelector('.plants-device-name')).fontWeight],
      meta:getComputedStyle(card.querySelector('.plants-device-meta-line')).fontSize,
      field:getComputedStyle(card.querySelector('.plants-device-field-name')).fontSize,
      cluster:getComputedStyle(card.querySelector('.plants-device-cluster-label')).fontSize,
      battery:getComputedStyle(card.querySelector('.plants-device-battery-cell')).fontSize
    })),
    {name:['16px','590'],meta:'13px',field:'12px',cluster:'14px',battery:'13px'},
    'device typography uses one compact type scale'
  );
  assert.equal(
    await page.locator('.plants-device-field-value').first().getAttribute('data-type-style'),
    'Footnote/Medium',
    'technical values retain the established Footnote/Medium type binding'
  );
  const topLevelSerialCopies=page.locator('.plants-device-field-value .plants-device-serial-copy');
  assert.equal(await topLevelSerialCopies.count(), 2, 'Inverter and Heater expose their device SN as copy targets');
  await topLevelSerialCopies.first().hover();
  assert.match(await topLevelSerialCopies.first().evaluate(button => getComputedStyle(button).textDecorationLine), /underline/, 'device SN shows an underline on hover');
  await topLevelSerialCopies.last().hover();
  assert.match(await topLevelSerialCopies.last().evaluate(button => getComputedStyle(button).textDecorationLine), /underline/, 'every device SN uses the same hover interaction');
  const batteryBodyFont=await page.locator('.plants-device-card').nth(1).evaluate(card => ({
    cell:getComputedStyle(card.querySelector('.plants-device-battery-cell')).fontFamily,
    identity:getComputedStyle(card.querySelector('.plants-device-name')).fontFamily
  }));
  assert.equal(batteryBodyFont.cell, batteryBodyFont.identity, 'battery records use the standard interface font');

  const firstClusterGroup = page.locator('.plants-device-cluster').first();
  const firstCluster = firstClusterGroup.locator('.plants-device-cluster-toggle');
  assert.equal(await firstCluster.getAttribute('aria-expanded'), 'false');
  assert.equal(await page.locator('.plants-device-cluster-detail').first().isVisible(), false);
  assert.deepEqual(
    await page.locator('.plants-device-cluster-summary').allTextContents(),
    ['6 modules','6 modules','6 modules','6 modules'],
    'every collapsed cluster exposes its battery module count'
  );
  assert.equal(
    await firstClusterGroup.locator('.plants-device-cluster-summary').evaluate(summary=>{
      const chevron=summary.parentElement.querySelector('.plants-device-cluster-chevron');
      return summary.nextElementSibling===chevron;
    }),
    true,
    'the module count sits immediately before the disclosure chevron'
  );
  assert.equal(
    await firstClusterGroup.locator('.plants-device-cluster-summary').evaluate(summary=>getComputedStyle(summary).color),
    await page.evaluate(()=>{
      const probe=document.createElement('span');
      probe.style.color='var(--wd-label-tertiary)';
      document.body.append(probe);
      const color=getComputedStyle(probe).color;
      probe.remove();
      return color;
    }),
    'the module count uses the quiet tertiary label tone'
  );
  const chevronDefaultColor=await firstClusterGroup.locator('.plants-device-cluster-chevron').evaluate(node => getComputedStyle(node).backgroundColor);
  await firstCluster.click();
  assert.equal(await firstCluster.getAttribute('aria-expanded'), 'true');
  const clusterOpenMotion=await page.locator('.plants-device-cluster-detail').first().evaluate(detail => ({
    animations:detail.getAnimations().map(animation=>animation.effect.getTiming().duration),
    clipping:detail.classList.contains('is-disclosing'),
    targetHeight:parseFloat(detail.getAnimations()[0]?.effect.getKeyframes().at(-1)?.height||'0')
  }));
  assert.ok(clusterOpenMotion.animations.includes(380), 'cluster expansion uses the shared disclosure duration');
  assert.equal(clusterOpenMotion.clipping, true, 'cluster content is clipped only while its height animates');
  assert.ok(clusterOpenMotion.targetHeight>0, 'cluster content has a real animated target height instead of snapping open');
  await settle(page);
  assert.equal(await page.locator('.plants-device-cluster-detail').first().isVisible(), true);
  assert.equal(
    await page.locator('.plants-device-cluster-detail').first().evaluate(detail => detail.classList.contains('is-disclosing')),
    false,
    'cluster clipping is removed after the expansion settles'
  );
  const expandedClusterAlignment=await page.locator('.plants-device-card').nth(1).evaluate(card => ({
    label:card.querySelector('.plants-device-cluster-label').getBoundingClientRect().left,
    detail:card.querySelector('.plants-device-cluster-detail .plants-device-cluster-section').getBoundingClientRect().left
  }));
  assert.ok(Math.abs(expandedClusterAlignment.detail-expandedClusterAlignment.label)<=1, 'expanded cluster content shares the cluster label left edge');
  const clusterHoverGeometry = await page.locator('.plants-device-card').nth(1).evaluate(card => {
    const main=card.querySelector('.plants-device-main').getBoundingClientRect();
    const toggle=card.querySelector('.plants-device-cluster-toggle').getBoundingClientRect();
    const chevron=card.querySelector('.plants-device-cluster-chevron').getBoundingClientRect();
    return {
      leftOverhang:main.left-toggle.left,
      rightOverhang:toggle.right-main.right,
      toggleHeight:toggle.height,
      chevronWidth:chevron.width
    };
  });
  assert.ok(clusterHoverGeometry.leftOverhang>=9.5&&clusterHoverGeometry.leftOverhang<=10.5, 'cluster hover surface has a restrained left overhang');
  assert.ok(clusterHoverGeometry.rightOverhang>=9.5&&clusterHoverGeometry.rightOverhang<=10.5, 'cluster hover surface has a restrained right overhang');
  assert.ok(clusterHoverGeometry.toggleHeight>=39.5, 'cluster rows use a taller hit area');
  assert.ok(clusterHoverGeometry.chevronWidth>=17.5, 'cluster expand arrow is visibly larger');
  assert.equal(
    await firstCluster.evaluate(button => getComputedStyle(button).borderRadius),
    '12px',
    'cluster hover surface keeps rounded outer corners'
  );
  await firstClusterGroup.hover();
  await page.waitForTimeout(260);
  const clusterSurface = await firstClusterGroup.evaluate(cluster => {
    const hoverSurface=cluster.querySelector('.plants-device-cluster-hover');
    const surface=getComputedStyle(hoverSurface);
    return {
      opacity:Number(surface.opacity),
      radius:surface.borderRadius,
      chevronColor:getComputedStyle(cluster.querySelector('.plants-device-cluster-chevron')).backgroundColor,
      labelColor:getComputedStyle(cluster.querySelector('.plants-device-cluster-label')).color
    };
  });
  assert.equal(clusterSurface.opacity, 1, 'the whole expanded cluster exposes one hover surface');
  assert.equal(clusterSurface.radius, '12px', 'the whole-cluster hover surface keeps its rounded corners');
  assert.notEqual(chevronDefaultColor, clusterSurface.chevronColor, 'the cluster chevron gets brighter on hover');
  assert.equal(clusterSurface.chevronColor, clusterSurface.labelColor, 'the hovered chevron reaches the primary label color');
  await page.mouse.move(0, 0);
  const clusterTopAlignment = await page.locator('.plants-device-cluster-detail').first().evaluate(detail => {
    const detailBox=detail.getBoundingClientRect();
    const titleBox=detail.querySelector('.plants-device-cluster-section-title').getBoundingClientRect();
    return {
      detailTop:detailBox.top,
      titleTop:titleBox.top,
      paddingTop:getComputedStyle(detail).paddingTop,
      sectionGap:getComputedStyle(detail).rowGap
    };
  });
  assert.equal(clusterTopAlignment.paddingTop, '8px', 'cluster detail has a clear top breathing space');
  assert.ok(Math.abs((clusterTopAlignment.titleTop-clusterTopAlignment.detailTop)-8)<=1, 'left-side cluster text starts after the top breathing space');
  assert.equal(clusterTopAlignment.sectionGap, '18px', 'Sub-master and Batteries sections have a larger separator space');
  assert.ok(
    await page.locator('.plants-device-card').nth(1).evaluate(card => {
      const fields=card.querySelector('.plants-device-fields').getBoundingClientRect();
      const cluster=card.querySelector('.plants-device-cluster').getBoundingClientRect();
      const gap=cluster.top-fields.bottom;
      return gap>=15&&gap<=17;
    }),
    'the technical field row keeps a tighter vertical rhythm before the first cluster'
  );
  assert.equal(
    await page.locator('.plants-device-cluster').evaluateAll(clusters => clusters.every(cluster => {
      const style=getComputedStyle(cluster);
      return style.borderTopWidth==='1px'&&style.borderTopStyle==='solid';
    })),
    true,
    'cluster rows expose low-contrast separators above and between groups'
  );
  assert.equal(await page.locator('.plants-device-cluster-detail').first().locator('.plants-device-feedback-row').count(), 5, 'expanded clusters match the reference sub-master field set');
  assert.equal(await page.locator('.plants-device-cluster-detail').first().locator('.plants-device-battery-row').count(), 6, 'expanded clusters list six battery modules');
  const clusterTextScale = await page.locator('.plants-device-cluster-detail').first().evaluate(detail => ({
    section:getComputedStyle(detail.querySelector('.plants-device-cluster-section-title')).fontSize,
    model:getComputedStyle(detail.querySelector('.plants-device-feedback-value')).fontSize,
    subMasterId:getComputedStyle(detail.querySelector('.plants-device-feedback-label')).fontSize,
    batteryId:getComputedStyle(detail.querySelector('.plants-device-battery-heading')).fontSize
  }));
  assert.ok(Number.parseFloat(clusterTextScale.section)>Number.parseFloat(clusterTextScale.model), 'Sub-master and Batteries headings are larger than their values');
  assert.equal(clusterTextScale.subMasterId, '13px');
  assert.equal(clusterTextScale.batteryId, clusterTextScale.subMasterId, 'Battery headers match the Sub-master ID header size');
  const sharedGridAlignment=await page.locator('.plants-device-card').nth(1).evaluate(card => {
    const fieldGrid=card.querySelector('.plants-device-fields');
    const fieldGridBox=fieldGrid.getBoundingClientRect();
    const fieldColumn=parseFloat(getComputedStyle(fieldGrid).gridTemplateColumns);
    const fieldStarts=Array.from({length:5},(_,index)=>fieldGridBox.left+(index*(fieldColumn+20)));
    const subMaster=[...card.querySelectorAll('.plants-device-cluster:not([hidden]) .plants-device-cluster-submaster .plants-device-feedback-row')]
      .filter(node => node.getBoundingClientRect().width>0)
      .map(node => node.getBoundingClientRect().left);
    const batteryHeaders=[...card.querySelectorAll('.plants-device-cluster:not([hidden]) .plants-device-battery-table th')]
      .filter(node => node.getBoundingClientRect().width>0)
      .map(node => node.getBoundingClientRect().left);
    return {
      subMaster:subMaster.map((left,index)=>left-fieldStarts[index]),
      batteries:batteryHeaders.map((left,index)=>left-fieldStarts[index])
    };
  });
  assert.ok(sharedGridAlignment.subMaster.every(delta => Math.abs(delta)<=1), `Sub-master fields continue the device six-column grid: ${JSON.stringify(sharedGridAlignment.subMaster)}`);
  assert.ok(sharedGridAlignment.batteries.every(delta => Math.abs(delta)<=1), `Battery fields continue the device six-column grid: ${JSON.stringify(sharedGridAlignment.batteries)}`);
  const longModelLayout=await page.locator('.plants-device-card').nth(1).evaluate(card => {
    const values=card.querySelectorAll('.plants-device-cluster-submaster .plants-device-feedback-value');
    const model=values[1];
    model.textContent='Energy Block Sub-Master BMS GEN3 2.0';
    const hardware=values[2];
    const modelBox=model.getBoundingClientRect();
    const hardwareBox=hardware.getBoundingClientRect();
    const lineHeight=parseFloat(getComputedStyle(model).lineHeight);
    const firmwareHeader=card.querySelectorAll('.plants-device-battery-table th')[1];
    return {
      modelWhiteSpace:getComputedStyle(model).whiteSpace,
      modelHeight:modelBox.height,
      lineHeight,
      overlapsHardware:modelBox.right>hardwareBox.left+1,
      headerFits:firmwareHeader.scrollWidth<=firmwareHeader.clientWidth
    };
  });
  assert.equal(longModelLayout.modelWhiteSpace,'normal','long Sub-master model text wraps inside its column');
  assert.ok(longModelLayout.modelHeight>longModelLayout.lineHeight,'long Sub-master model uses more than one line');
  assert.equal(longModelLayout.overlapsHardware,false,'wrapped model text does not overlap Hardware version');
  assert.equal(longModelLayout.headerFits,true,'firmware heading stays within its aligned column');
  const batterySpacing = await page.locator('.plants-device-cluster-detail').first().locator('.plants-device-battery-row').evaluateAll(rows => rows.map(row => getComputedStyle(row.querySelector('td')).paddingTop));
  assert.equal(batterySpacing[0], '12px', 'the first battery row gets a little extra space below the table header');
  assert.ok(batterySpacing.slice(1).every(padding => padding === '7px'), 'subsequent battery rows keep the normal compact rhythm');
  const batteryColumnAlignment = await page.locator('.plants-device-cluster-detail').first().evaluate(detail => {
    const subMaster=[...detail.querySelectorAll('.plants-device-cluster-submaster .plants-device-feedback-row')]
      .map(row => row.getBoundingClientRect().left);
    const batteryHeaders=[...detail.querySelectorAll('.plants-device-battery-table th')]
      .map(cell => cell.getBoundingClientRect().left);
    return batteryHeaders.map((left,index)=>left-subMaster[index]);
  });
  assert.ok(batteryColumnAlignment.every(delta => Math.abs(delta)<=2), `battery columns align to the first four Sub-master columns: ${JSON.stringify(batteryColumnAlignment)}`);
  await page.locator('.plants-device-battery-row').first().hover();
  assert.equal(
    await page.locator('.plants-device-battery-row').first().evaluate(row => getComputedStyle(row).backgroundColor),
    'rgba(0, 0, 0, 0)',
    'battery rows do not highlight on hover'
  );
  await page.evaluate(() => {
    window.__copiedSerial=null;
    Object.defineProperty(navigator,'clipboard',{
      configurable:true,
      value:{writeText:async value=>{window.__copiedSerial=value;}}
    });
  });
  const inverterSerial=topLevelSerialCopies.first();
  const inverterSerialValue=await inverterSerial.textContent();
  await inverterSerial.click();
  await page.waitForFunction(() => window.__copiedSerial !== null);
  assert.equal(await page.evaluate(() => window.__copiedSerial), inverterSerialValue, 'clicking a device-level SN copies its serial number');
  await page.evaluate(() => {window.__copiedSerial=null;});
  const serialCopy=firstClusterGroup.locator('.plants-device-serial-copy').first();
  const serialValue=await serialCopy.textContent();
  assert.equal(await serialCopy.evaluate(button => getComputedStyle(button).whiteSpace), 'nowrap', 'desktop SN values stay on one line');
  await serialCopy.hover();
  assert.match(
    await serialCopy.evaluate(button => getComputedStyle(button).textDecorationLine),
    /underline/,
    'SN copy targets expose an underline on hover'
  );
  await serialCopy.click();
  await page.waitForFunction(() => window.__copiedSerial !== null);
  assert.equal(await page.evaluate(() => window.__copiedSerial), serialValue, 'clicking SN copies the serial number');
  assert.equal(await firstCluster.getAttribute('aria-expanded'), 'true', 'copying SN does not collapse the cluster');
  assert.equal(await page.locator('.plants-device-cluster-detail').first().isVisible(), true, 'cluster content stays open after copying SN');
  await page.mouse.move(0, 0);
  await page.locator('.plants-device-card').nth(1).evaluate(card => {
    window.__clusterLayoutStyleMutations=0;
    window.__clusterLayoutMutationObserver?.disconnect();
    window.__clusterLayoutMutationObserver=new MutationObserver(records => {
      window.__clusterLayoutStyleMutations+=records.length;
    });
    window.__clusterLayoutMutationObserver.observe(card,{attributes:true,attributeFilter:['style']});
  });
  await firstClusterGroup.locator('.plants-device-cluster-section-title').first().click();
  assert.equal(await firstCluster.getAttribute('aria-expanded'), 'false');
  assert.ok(
    await page.locator('.plants-device-cluster-detail').first().evaluate(detail => detail.getAnimations().some(animation => animation.effect.getTiming().duration===380)),
    'clicking anywhere in the expanded cluster animates its collapse'
  );
  assert.deepEqual(
    await page.locator('.plants-device-cluster-detail').first().evaluate(detail => {
      const keyframes=detail.getAnimations()[0].effect.getKeyframes();
      const last=keyframes.at(-1);
      return [last.paddingTop,last.paddingBottom];
    }),
    ['0px','0px'],
    'collapse removes the detail padding so its height can reach zero continuously'
  );
  await settle(page);
  assert.equal(await page.locator('.plants-device-cluster-detail').first().isVisible(), false);
  assert.equal(
    await page.evaluate(() => {
      window.__clusterLayoutMutationObserver?.disconnect();
      return window.__clusterLayoutStyleMutations;
    }),
    0,
    'height-only disclosure motion does not rewrite card alignment styles every frame'
  );
  await page.emulateMedia({reducedMotion:'reduce'});
  await firstCluster.click();
  assert.equal(await page.locator('.plants-device-cluster-detail').first().isVisible(), true);
  assert.equal(
    await page.locator('.plants-device-cluster-detail').first().evaluate(detail => detail.getAnimations().length),
    0,
    'reduced motion opens the cluster immediately'
  );
  await firstCluster.click();
  assert.equal(await page.locator('.plants-device-cluster-detail').first().isVisible(), false);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await firstCluster.click();
  await settle(page);
  await firstCluster.click();
  await settle(page);
  await page.mouse.move(0,0);
  await page.waitForTimeout(400);
  assert.equal(
    await firstClusterGroup.locator('.plants-device-cluster-hover').evaluate(surface => Number(getComputedStyle(surface).opacity)),
    0,
    'pointer focus left by closing a cluster does not keep the hover surface visible'
  );

  await page.locator('.plants-device-card').first().getByRole('button', {name:'Open iHybrid settings'}).click();
  await page.waitForTimeout(420);
  assert.match(page.url(), /\/plants\/p25\/devices\/inverter-settings\?device=inverter&serial=/, 'inverter settings open as a shareable route');
  assert.equal(await page.locator('.inverter-settings-window').isVisible(), true, 'the dedicated inverter settings window is visible');
  const inverterPrimaryContract=await page.locator('.isw-actions .wd-button--primary').evaluate(button => {
    const style=getComputedStyle(button);
    return {
      classes:button.className,
      glass:button.querySelector(':scope>.wd-glass-material')?.className||"",
      font:[style.fontSize,style.fontWeight,style.lineHeight,style.letterSpacing],
      radius:style.borderRadius,
      transition:[style.transitionProperty,style.transitionDuration,style.transitionTimingFunction]
    };
  });
  await page.locator('.isw-close-button').click();
  await page.waitForTimeout(650);
  assert.match(page.url(), /\/plants\/p25\/devices\?device=inverter/, 'Close X plays the shared exit before returning to Devices');

  await page.getByRole('button', {name:'Open iHeater settings'}).click();
  assert.equal(await page.getByRole('button', {name:'Save changes'}).isDisabled(), true, 'Heater uses the same clean-state save logic');
  assert.equal(
    await page.getByRole('button', {name:'Save changes'}).evaluate(button => getComputedStyle(button).opacity),
    '0.48',
    'disabled primary actions are visibly lighter than their clickable state'
  );
  const disabledPrimary=page.getByRole('button', {name:'Save changes'});
  const disabledPrimaryBeforeHover=await disabledPrimary.evaluate(button => {
    const material=button.querySelector(':scope>.wd-glass-material');
    return {
      tint:getComputedStyle(material).getPropertyValue('--wd-glass-tint').trim(),
      transform:getComputedStyle(button).transform
    };
  });
  await disabledPrimary.hover();
  await page.waitForTimeout(300);
  assert.deepEqual(
    await disabledPrimary.evaluate(button => {
      const material=button.querySelector(':scope>.wd-glass-material');
      return {
        tint:getComputedStyle(material).getPropertyValue('--wd-glass-tint').trim(),
        transform:getComputedStyle(button).transform
      };
    }),
    disabledPrimaryBeforeHover,
    'disabled primary actions do not brighten or grow on hover'
  );
  const heaterPrimaryContract=await page.getByRole('button', {name:'Save changes'}).evaluate(button => {
    const style=getComputedStyle(button);
    return {
      classes:button.className,
      glass:button.querySelector(':scope>.wd-glass-material')?.className||"",
      font:[style.fontSize,style.fontWeight,style.lineHeight,style.letterSpacing],
      radius:style.borderRadius,
      transition:[style.transitionProperty,style.transitionDuration,style.transitionTimingFunction]
    };
  });
  assert.deepEqual(
    heaterPrimaryContract,
    inverterPrimaryContract,
    'device dialog primary actions reuse the Inverter settings button material, typography and interaction contract'
  );
  assert.equal(
    await page.locator('.plants-device-dialog-actions').evaluate(actions => actions.classList.contains('wd-dialog-actions')),
    true,
    'device dialog actions use the shared settings action bar'
  );
  await page.getByRole('button', {name:'Temperature'}).click();
  const heaterField=await page.getByLabel('Heating target', {exact:false}).evaluate(input => {
    const shell=input.closest('.wd-edit-field');
    const actions=input.closest('.plants-device-dialog-form').querySelector(':scope>.plants-device-dialog-actions');
    return {
      adaptive:shell.classList.contains('wd-edit-field--adaptive'),
      height:getComputedStyle(shell).height,
      radius:getComputedStyle(shell).borderRadius,
      justify:getComputedStyle(actions).justifyContent,
      buttonWidths:[...actions.querySelectorAll(':scope>.wd-button')].map(button => getComputedStyle(button).width)
    };
  });
  assert.equal(heaterField.adaptive,true,'heater settings reuse the Inverter-style field');
  assert.equal(heaterField.height,'36px');
  assert.equal(heaterField.radius,'18px');
  assert.equal(heaterField.justify,'center');
  assert.ok(heaterField.buttonWidths.every(width => parseFloat(width)>=100), 'dialog buttons keep the 100px minimum');
  assert.ok(parseFloat(heaterField.buttonWidths[1])>100, 'longer dialog button labels expand beyond the minimum width');
  await page.getByRole('button', {name:'Operating mode'}).click();
  await page.getByRole('radio', {name:/Eco/}).click();
  assert.equal(await page.getByRole('button', {name:'Save changes'}).isEnabled(), true, 'Heater uses the same dirty-state save logic');
  await page.getByRole('button', {name:'Cancel'}).click();

  const hybridMore=page.getByRole('button', {name:'More actions for iHybrid'});
  await hybridMore.click();
  await page.waitForTimeout(320);
  assert.equal(await page.locator('.plants-device-actions-menu').count(),1,'device actions open from the more trigger');
  await hybridMore.click();
  await page.waitForTimeout(260);
  assert.equal(await page.locator('.plants-device-actions-menu').count(),0,'device actions close from the same more trigger');
  assert.equal(await hybridMore.getAttribute('aria-expanded'),'false','the device more trigger exposes its closed state');
  await hybridMore.click();
  await page.waitForTimeout(320);
  const actionMenuRows=page.locator('.plants-device-actions-menu .wd-menu-row');
  await page.mouse.move(0,0);
  await page.waitForTimeout(320);
  const actionMenuGeometry=await page.locator('.plants-device-actions-menu').evaluate(panel => {
    const panelBox=panel.getBoundingClientRect();
    const anchor=document.querySelector('.plants-device-actions button[aria-expanded="true"]').getBoundingClientRect();
    return {
      radius:getComputedStyle(panel).borderRadius,
      rightOutset:panelBox.right-anchor.right
    };
  });
  assert.equal(actionMenuGeometry.radius, '30px', 'device actions use the standard menu corner radius');
  assert.ok(
    Math.abs(actionMenuGeometry.rightOutset-30)<=1,
    'the wide device-actions panel aligns right and extends outward by its 30px corner radius'
  );
  assert.deepEqual(await actionMenuRows.locator('.wd-menu-label').allTextContents(), ['Run system test','Replace device','Rename','Unbind device']);
  assert.equal(await actionMenuRows.locator('.target-nav-icon').count(), 4, 'every device menu action carries a Figma icon');
  assert.deepEqual(
    await actionMenuRows.evaluateAll(rows => rows.map(row => row.querySelector('.target-nav-icon .target-icon-art')?.style.getPropertyValue('--icon-mask').match(/actions\/([^\"]+)/)?.[1])),
    ['system-tests.svg','replace.svg','rename.svg','delete.svg'],
    'device menu icons use their matching Figma exports'
  );
  assert.ok(
    await actionMenuRows.evaluateAll(rows => rows.every(row => {
      const rowBox=row.getBoundingClientRect();
      const iconBox=row.querySelector('.target-nav-icon').getBoundingClientRect();
      return Math.abs((iconBox.left-rowBox.left)-14)<=1;
    })),
    'device menu icons align before the labels'
  );
  assert.deepEqual(
    await actionMenuRows.evaluateAll(rows => rows.map(row => getComputedStyle(row.querySelector('.plants-device-menu-icon')).maskSize)),
    ['108% 108%','105% 105%','78% 78%','112% 112%'],
    'device menu icons use their calibrated visual sizes'
  );
  const dangerRow=page.getByRole('menuitem', {name:'Unbind device'});
  await dangerRow.hover();
  await page.waitForTimeout(300);
  const dangerHover=await dangerRow.evaluate(row => {
    const label=row.querySelector('.wd-menu-label');
    const icon=row.querySelector('.target-nav-icon');
    const canvas=document.createElement('canvas');
    canvas.width=1;
    canvas.height=1;
    const context=canvas.getContext('2d');
    context.clearRect(0,0,1,1);
    context.fillStyle=getComputedStyle(row).backgroundColor;
    context.fillRect(0,0,1,1);
    return {
      background:[...context.getImageData(0,0,1,1).data],
      backgroundCss:getComputedStyle(row).backgroundColor,
      rowColor:getComputedStyle(row).color,
      labelColor:getComputedStyle(label).color,
      iconColor:getComputedStyle(icon).color
    };
  });
  assert.equal(dangerHover.iconColor, dangerHover.labelColor, 'danger icon matches the red label on hover');
  assert.ok(dangerHover.background[0]>dangerHover.background[1]+80&&dangerHover.background[0]>dangerHover.background[2]+80, 'danger hover uses a red-tinted surface');
  assert.ok(dangerHover.background[3]>=27&&dangerHover.background[3]<=31, 'danger hover tint stays pale at roughly 11%');
  await page.mouse.move(0,0);
  await actionMenuRows.nth(2).focus();
  await page.keyboard.press('Tab');
  await page.waitForTimeout(300);
  assert.equal(await dangerRow.evaluate(row => row.matches(':focus-visible')), true, 'keyboard focus reaches the danger row');
  const dangerFocus=await dangerRow.evaluate(row => ({
    background:getComputedStyle(row).backgroundColor,
    labelColor:getComputedStyle(row.querySelector('.wd-menu-label')).color,
    iconColor:getComputedStyle(row.querySelector('.target-nav-icon')).color
  }));
  assert.equal(dangerFocus.background, dangerHover.backgroundCss, 'danger focus-visible shares the hover surface');
  assert.equal(dangerFocus.iconColor, dangerFocus.labelColor, 'danger focus-visible keeps icon and label red');
  await actionMenuRows.nth(2).hover();
  await page.waitForTimeout(300);
  const safeHoverBackground=await actionMenuRows.nth(2).evaluate(row => {
    const canvas=document.createElement('canvas');
    canvas.width=1;
    canvas.height=1;
    const context=canvas.getContext('2d');
    context.fillStyle=getComputedStyle(row).backgroundColor;
    context.fillRect(0,0,1,1);
    return [...context.getImageData(0,0,1,1).data];
  });
  assert.ok(safeHoverBackground[0]<safeHoverBackground[1]+12&&safeHoverBackground[0]<safeHoverBackground[2]+20, 'ordinary menu rows keep a neutral hover background');
  await page.getByRole('menuitem', {name:'Rename'}).click();
  assert.equal(
    await page.locator('.plants-device-dialog').evaluate(dialog => dialog.offsetWidth),
    640,
    'Rename remains in the narrow dialog width'
  );
  assert.equal(await page.locator('.plants-device-dialog-title-icon').count(), 1, 'Rename exposes a title icon');
  assert.equal(await page.locator('.plants-device-dialog-description').count(), 0, 'Rename has no explanatory subtitle');
  const renameInput=page.getByLabel('Device name', {exact:false});
  const renameSave=page.getByRole('button', {name:'Save name'});
  assert.equal(await renameSave.isDisabled(), true, 'Rename starts with Save name disabled');
  await renameInput.evaluate(input => input.blur());
  await page.waitForTimeout(420);
  const editFieldDefault=await renameInput.evaluate(input => {
    const shell=input.closest('.wd-edit-field');
    return {
      adaptive:shell.classList.contains('wd-edit-field--adaptive'),
      height:getComputedStyle(shell).height,
      radius:getComputedStyle(shell).borderRadius,
      border:getComputedStyle(shell).borderWidth,
      fill:getComputedStyle(shell).backgroundColor,
      inputFontSize:getComputedStyle(input).fontSize,
      inputFontWeight:getComputedStyle(input).fontWeight,
      outline:getComputedStyle(shell).outlineStyle,
      outlineColor:getComputedStyle(shell).outlineColor
    };
  });
  assert.equal(editFieldDefault.adaptive, true, 'device fields reuse the shared Inverter-style adaptive surface');
  assert.equal(editFieldDefault.height, '36px', 'device fields use the 36px Inverter field height');
  assert.equal(editFieldDefault.radius, '18px', 'device fields use the 18px capsule radius');
  assert.equal(editFieldDefault.border, '1px');
  assert.match(editFieldDefault.fill, /0\.08\)/);
  assert.equal(editFieldDefault.inputFontSize, '13px', 'device field values use the Inverter field typography');
  assert.equal(editFieldDefault.inputFontWeight, '510', 'device field values use the Inverter field weight');
  assert.equal(editFieldDefault.outline, 'solid');
  assert.equal(editFieldDefault.outlineColor, 'rgba(0, 0, 0, 0)', 'editable fields reserve an invisible outline for smooth focus colour');
  await renameInput.hover();
  await page.waitForTimeout(420);
  assert.notEqual(await renameInput.evaluate(input => getComputedStyle(input.closest('.wd-edit-field')).backgroundColor), editFieldDefault.fill, 'editable fields brighten on hover');
  await renameInput.focus();
  await page.waitForTimeout(420);
  const editFocus=await renameInput.evaluate(input => {
    const shell=input.closest('.wd-edit-field');
    return {
      inputOutline:getComputedStyle(input).outlineStyle,
      shellOutline:getComputedStyle(shell).outlineColor,
      blue:getComputedStyle(document.documentElement).getPropertyValue('--wd-blue').trim()
    };
  });
  assert.equal(editFocus.inputOutline, 'none', 'focused input has no native blue outline');
  assert.notEqual(editFocus.shellOutline, editFocus.blue, 'editable field shell uses a neutral focus outline');
  const renameActions=await page.locator('.plants-device-dialog-actions').evaluate(actions => {
    const buttonElements=[...actions.querySelectorAll(':scope>.wd-button')];
    const buttons=buttonElements.map(button => button.getBoundingClientRect());
    const box=actions.getBoundingClientRect();
    return {
      justify:getComputedStyle(actions).justifyContent,
      gap:getComputedStyle(actions).gap,
      minHeight:getComputedStyle(actions).minHeight,
      buttonWidths:buttonElements.map(button => getComputedStyle(button).width),
      actionsCenter:box.left+box.width/2,
      buttonsCenter:(buttons[0].left+buttons.at(-1).right)/2
    };
  });
  assert.equal(renameActions.justify, 'center', 'device dialog actions use the Inverter settings centered footer');
  assert.equal(renameActions.gap, '8px');
  assert.equal(renameActions.minHeight, '68px', 'device dialog actions reserve the Inverter settings action-bar height');
  assert.deepEqual(renameActions.buttonWidths, ['100px','100px'], 'desktop device dialog buttons use the Inverter settings widths');
  assert.ok(Math.abs(renameActions.actionsCenter-renameActions.buttonsCenter)<=1, 'device dialog buttons are centered in the footer');
  await renameInput.fill('North inverter');
  assert.equal(await renameSave.isEnabled(), true, 'Rename enables Save name after a real change');
  await renameInput.fill('iHybrid');
  assert.equal(await renameSave.isDisabled(), true, 'Rename disables Save name when the original name is restored');
  await renameInput.fill('North inverter');
  await renameSave.click();
  assert.equal(await page.locator('.plants-device-name').first().textContent(), 'North inverter', 'rename updates the card in place');

  await page.getByRole('button', {name:'More actions for North inverter'}).click();
  await page.getByRole('menuitem', {name:'Replace device'}).click();
  await settle(page);
  assert.equal(await page.locator('.plants-device-dialog-title-icon').count(), 1, 'Replace exposes a title icon');
  assert.equal(await page.locator('.plants-device-dialog-description').count(), 0, 'Replace has no explanatory subtitle');
  assert.equal(
    await page.locator('.plants-device-dialog--replace').evaluate(dialog => {
      const box=dialog.getBoundingClientRect();
      return {
        width:dialog.offsetWidth,
        centerOffset:(innerHeight/2)-(box.top+box.height/2),
        columns:getComputedStyle(dialog.querySelector('.plants-device-replace-columns')).gridTemplateColumns.split(' ').length
      };
    }).then(result => `${result.width}/${result.columns}/${Math.round(result.centerOffset)}`),
    '640/1/80',
    'Replace uses the narrow single-flow dialog with the standard narrow modal offset'
  );
  const replaceActionGeometry=await page.locator('.plants-device-dialog-actions').getByRole('button',{name:'Replace device'}).evaluate(button => ({
    width:parseFloat(getComputedStyle(button).width),
    labelWidth:button.querySelector('.wd-control-label').getBoundingClientRect().width
  }));
  assert.ok(replaceActionGeometry.width>=100, 'dialog actions keep the shared 100px minimum');
  assert.ok(replaceActionGeometry.width>replaceActionGeometry.labelWidth+24, 'long action labels expand instead of clipping');
  await page.locator('.plants-device-dialog-actions').getByRole('button', {name:'Cancel'}).click();
  await page.waitForFunction(() => !document.querySelector('.plants-device-modal'));

  await page.getByRole('button', {name:'Add device'}).click();
  assert.equal(await page.getByRole('heading', {name:'Add device'}).count(), 1);
  const dialogMaterial=await page.locator('.plants-device-dialog').evaluate(dialog => {
    const modal=dialog.closest('.plants-device-modal');
    const backdrop=modal.querySelector(':scope>.wd-modal-backdrop');
    const frame=dialog.querySelector('.wd-modal-panel-frame');
    const animations=[...dialog.getAnimations({subtree:true}),...backdrop.getAnimations()];
    return {
      width:dialog.offsetWidth,
      radius:getComputedStyle(dialog).borderRadius,
      glass:dialog.classList.contains('wd-glass'),
      chrome:dialog.classList.contains('wd-glass-chrome'),
      static:dialog.classList.contains('wd-glass--static'),
      modalClass:modal.classList.contains('wd-modal-fullscreen'),
      panelClass:dialog.classList.contains('wd-modal-panel'),
      frameClass:frame.classList.contains('wd-modal-panel-frame'),
      searchClass:modal.classList.contains('wd-search-fullscreen'),
      searchPanelClass:dialog.classList.contains('wd-search-panel'),
      entering:modal.hasAttribute('data-entering'),
      animationNames:animations.map(animation=>animation.animationName).filter(Boolean),
      backdropDuration:backdrop.getAnimations().find(animation=>animation.animationName==='wd-modal-backdrop-in')?.effect.getTiming().duration,
      backdropKeyframes:backdrop.getAnimations().find(animation=>animation.animationName==='wd-modal-backdrop-in')?.effect.getKeyframes()
        .map(keyframe=>({offset:keyframe.offset,easing:keyframe.easing})),
      panelKeyframes:dialog.getAnimations().find(animation=>animation.animationName==='wd-modal-panel-in')?.effect.getKeyframes(),
      panelDepths:dialog.getAnimations().find(animation=>animation.animationName==='wd-modal-panel-in')?.effect.getKeyframes()
        .map(keyframe=>new DOMMatrixReadOnly(keyframe.transform||'none').m43),
      frameKeyframes:frame.getAnimations().find(animation=>animation.animationName==='wd-modal-panel-frame-in')?.effect.getKeyframes(),
      frameBlurValues:frame.getAnimations().find(animation=>animation.animationName==='wd-modal-panel-frame-in')?.effect.getKeyframes()
        .map(keyframe=>parseFloat(keyframe.filter.match(/blur\(([\d.]+)px\)/)?.[1]||'0')),
      frameDuration:frame.getAnimations().find(animation=>animation.animationName==='wd-modal-panel-frame-in')?.effect.getTiming().duration,
      titleIcons:dialog.querySelectorAll('.plants-device-dialog-title-icon').length,
      descriptions:dialog.querySelectorAll('.plants-device-dialog-description').length
    };
  });
  assert.equal(dialogMaterial.width, 640, 'Add device uses the narrow dialog width');
  assert.equal(dialogMaterial.titleIcons, 1, 'Add device exposes a title icon');
  assert.equal(dialogMaterial.descriptions, 0, 'Add device has no explanatory subtitle');
  assert.equal(dialogMaterial.radius, '30px', 'device dialogs use the standard floating-surface radius');
  assert.equal(dialogMaterial.glass, true, 'device dialogs use the shared Glass Surface');
  assert.equal(dialogMaterial.chrome, false, 'device dialogs use the standard Home glass branch');
  assert.equal(dialogMaterial.static, false, 'device dialogs use the interactive Home glass branch');
  assert.equal(dialogMaterial.modalClass, true, 'device dialogs use the shared modal overlay class');
  assert.equal(dialogMaterial.panelClass, true, 'device dialogs use the shared modal panel class');
  assert.equal(dialogMaterial.frameClass, true, 'device dialogs use the shared modal content frame');
  assert.equal(dialogMaterial.searchClass, false, 'device dialogs no longer reuse the Home search overlay');
  assert.equal(dialogMaterial.searchPanelClass, false, 'device dialogs no longer reuse the Home search panel');
  assert.equal(dialogMaterial.entering, true, 'device dialogs enter with the dedicated modal animation');
  assert.ok(dialogMaterial.animationNames.includes('wd-modal-backdrop-in'), 'modal backdrop frost enters on its own layer');
  assert.equal(dialogMaterial.backdropDuration, 220, 'the completed modal frost appears before the window finishes approaching');
  assert.deepEqual(
    dialogMaterial.backdropKeyframes,
    [
      {offset:0,easing:'linear'},
      {offset:1,easing:'linear'}
    ],
    'modal backdrop fades the completed frost layer without rebuilding its filter'
  );
  assert.ok(dialogMaterial.animationNames.includes('wd-modal-panel-in'), 'modal panel approaches on the Z axis');
  assert.ok(dialogMaterial.animationNames.includes('wd-modal-panel-frame-in'), 'modal content resolves from blur to sharp');
  assert.match(dialogMaterial.panelKeyframes?.[0]?.transform||'', /translate3d.*64px/, 'modal panel starts slightly closer than its settled plane');
  assert.ok(dialogMaterial.panelDepths?.every(depth => depth>=0), 'modal panel only recedes toward the settled plane during entry');
  assert.equal(dialogMaterial.panelDepths?.at(-1), 0, 'modal panel settles at the screen plane without overshoot');
  assert.equal(dialogMaterial.frameKeyframes?.[0]?.filter, 'blur(16px)', 'modal content starts visibly blurred at the larger entry size');
  assert.equal(dialogMaterial.frameKeyframes?.[0]?.opacity, '0.22', 'the distant modal remains softly visible instead of appearing from nothing');
  assert.equal(dialogMaterial.frameKeyframes?.at(-1)?.filter, 'blur(0px)', 'modal content resolves fully sharp');
  assert.ok(
    dialogMaterial.frameBlurValues?.every((value,index,values) => index===0||value<=values[index-1]),
    'modal content blur decreases monotonically without a late snap'
  );
  assert.equal(dialogMaterial.frameDuration, 300, 'modal content resolves blur within the shortened entrance duration');
  await settle(page);
  await page.waitForFunction(() => document.querySelector('.plants-device-modal')?.hasAttribute('data-entered'));
  assert.deepEqual(
    await page.locator('.plants-device-modal').evaluate(modal => {
      const backdrop=modal.querySelector(':scope>.wd-modal-backdrop');
      const probe=document.createElement('span');
      probe.style.backgroundColor='var(--wd-search-veil)';
      document.body.append(probe);
      const expectedVeil=getComputedStyle(probe).backgroundColor;
      probe.remove();
      const sample=color=>{
        const canvas=document.createElement('canvas');
        canvas.width=1;
        canvas.height=1;
        const context=canvas.getContext('2d');
        context.clearRect(0,0,1,1);
        context.fillStyle=color;
        context.fillRect(0,0,1,1);
        return [...context.getImageData(0,0,1,1).data];
      };
      return {
        veil:sample(getComputedStyle(backdrop).backgroundColor),
        expectedVeil:sample(expectedVeil),
        blur:getComputedStyle(backdrop).backdropFilter,
        willChange:getComputedStyle(backdrop).willChange,
        entering:modal.hasAttribute('data-entering'),
        entered:modal.hasAttribute('data-entered')
      };
    }),
    {veil:[0,0,0,74],expectedVeil:[0,0,0,74],blur:'blur(28px) saturate(1.05)',willChange:'opacity',entering:true,entered:true},
    'settled modal backdrop keeps its Home search veil and fixed frost while only opacity is composited'
  );
  assert.ok(
    await page.locator('.plants-device-dialog').evaluate(dialog => {
      const box=dialog.getBoundingClientRect();
      return Math.abs((innerHeight/2)-(box.top+box.height/2)-80)<=1;
    }),
    'narrow dialogs use the stronger center-up placement rule'
  );
  await page.locator('.plants-device-dialog-actions').getByRole('button', {name:'Cancel'}).click();
  await page.waitForFunction(() => document.querySelector('.plants-device-modal')?.dataset.closing === 'true');
  const modalExitMotion=await page.locator('.plants-device-modal').evaluate(modal => Object.fromEntries(
    modal.getAnimations({subtree:true})
      .filter(animation=>animation.animationName?.startsWith('wd-modal-'))
      .map(animation=>[animation.animationName,animation.effect.getTiming()])
  ));
  assert.equal(modalExitMotion['wd-modal-backdrop-out']?.duration,420,'modal backdrop exits with the unified duration');
  assert.equal(modalExitMotion['wd-modal-backdrop-out']?.delay,0,'modal backdrop starts with the window instead of trailing it');
  assert.equal(modalExitMotion['wd-modal-panel-out']?.duration,420,'modal window exits over the same duration as its backdrop');
  assert.equal(modalExitMotion['wd-modal-panel-out']?.delay,0,'modal window starts its exit immediately');
  assert.equal(modalExitMotion['wd-modal-panel-frame-out']?.duration,420,'modal content shares the unified exit timeline');
  await page.waitForFunction(() => !document.querySelector('.plants-device-modal'));
  await page.getByRole('button', {name:'Add device'}).click();
  await page.getByLabel('Device SN', {exact:false}).fill('WMT-PREVIEW-99');
  await page.getByLabel('Device name', {exact:false}).fill('Workshop heater');
  await page.locator('.plants-device-dialog-actions').getByRole('button', {name:'Add device'}).click();
  assert.equal(await page.locator('.plants-device-card').count(), 4, 'Add Device appends a local preview device');
  assert.equal(await page.getByText('Workshop heater', {exact:true}).count(), 1);

  await page.getByRole('button', {name:'More actions for Workshop heater'}).click();
  await page.getByRole('menuitem', {name:'Unbind device'}).click();
  await settle(page);
  const confirmDialog=await page.locator('.plants-device-dialog--confirm').evaluate(dialog => {
    const box=dialog.getBoundingClientRect();
    const mark=dialog.querySelector('.plants-device-confirm-mark').getBoundingClientRect();
    const glyph=dialog.querySelector('.plants-device-confirm-mark .plants-device-action-icon').getBoundingClientRect();
    return {
      width:dialog.offsetWidth,
      centerOffset:Math.abs((innerHeight/2)-(box.top+box.height/2)-80),
      closeCount:dialog.querySelectorAll('.plants-device-dialog-close').length,
      headerCount:dialog.querySelectorAll('.plants-device-dialog-head').length,
      markWidth:mark.width,
      glyphWidth:glyph.width,
      buttonCount:dialog.querySelectorAll('.plants-device-confirm-actions .wd-button').length
    };
  });
  assert.equal(confirmDialog.width, 480, 'confirmation dialog uses the compact width');
  assert.ok(confirmDialog.centerOffset<=1, 'confirmation dialog follows the narrow center-up placement rule');
  assert.equal(confirmDialog.closeCount, 0, 'confirmation dialog omits the top close button');
  assert.equal(confirmDialog.headerCount, 0, 'confirmation dialog uses its centered custom header');
  assert.equal(confirmDialog.markWidth, 64, 'confirmation icon uses the large 64px plate');
  assert.equal(confirmDialog.glyphWidth, 28, 'confirmation icon glyph is enlarged inside the plate');
  assert.equal(confirmDialog.buttonCount, 2, 'confirmation dialog keeps exactly two actions');
  assert.match(await page.locator('.plants-device-confirm-description').textContent(), /WMT-PREVIEW-99/);
  await page.getByRole('button', {name:'Unbind device'}).click();
  assert.equal(await page.locator('.plants-device-card').count(), 3, 'unbinding removes only the chosen device');
  assert.equal(await page.getByText('Workshop heater', {exact:true}).count(), 0);

  await page.getByRole('button', {name:'Overview'}).click();
  assert.equal(new URL(page.url()).pathname, '/plants/p25');
  assert.equal(await page.locator('.plant-overview').count(), 1);
  await page.getByRole('button', {name:'Devices'}).click();
  assert.equal(new URL(page.url()).pathname, '/plants/p25/devices');

  await page.setViewportSize({width:420,height:900});
  await page.evaluate(() => localStorage.setItem('wattdesk-home-theme', 'light'));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await settle(page);
  const mobile = await page.evaluate(() => ({
    innerWidth,
    bodyWidth:document.body.scrollWidth,
    cardCount:document.querySelectorAll('.plants-device-card').length,
    columns:getComputedStyle(document.querySelector('.plants-device-card')).gridTemplateColumns
  }));
  assert.equal(mobile.cardCount, 3);
  assert.ok(mobile.bodyWidth <= mobile.innerWidth + 1, 'Devices page has no page-level horizontal scroll at 420px');
  assert.equal(mobile.columns.split(' ').length, 1, 'mobile device cards collapse to one column');
  await page.screenshot({path:'tests/output/plants-devices-420-light.png', fullPage:true});
  await page.getByRole('button', {name:'Add device'}).click();
  await page.waitForFunction(() => document.querySelector('.plants-device-modal')?.hasAttribute('data-entered'));
  const mobileDialog=await page.locator('.plants-device-dialog').evaluate(dialog => {
    const actions=dialog.querySelector('.plants-device-dialog-actions');
    const buttons=[...actions.querySelectorAll(':scope>.wd-button')];
    const field=dialog.querySelector('.plants-device-field-control');
    return {
      actionsPadding:getComputedStyle(actions).padding,
      buttonWidths:buttons.map(button => button.getBoundingClientRect().width),
      fieldWidth:field.getBoundingClientRect().width,
      bodyWidth:dialog.querySelector('.plants-device-dialog-body').getBoundingClientRect().width
    };
  });
  assert.equal(mobileDialog.actionsPadding, '9px 16px', 'mobile dialog actions use the Inverter settings narrow-screen inset');
  assert.ok(mobileDialog.buttonWidths.every(width => width>100), 'mobile dialog buttons expand evenly across the available width');
  assert.ok(Math.abs(mobileDialog.buttonWidths[0]-mobileDialog.buttonWidths[1])<=1, 'mobile dialog buttons remain equal width');
  assert.ok(mobileDialog.fieldWidth>mobileDialog.bodyWidth-60, 'mobile dialog fields stay full width');
  await page.screenshot({path:'tests/output/plants-devices-add-dialog-420-light.png'});
  await page.locator('.plants-device-dialog-actions').getByRole('button',{name:'Cancel'}).click();
  await page.waitForFunction(() => !document.querySelector('.plants-device-modal'));

  await page.setViewportSize({width:1545,height:1252});
  await page.evaluate(() => localStorage.setItem('wattdesk-home-theme', 'light'));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await settle(page);
  assert.equal(
    await page.locator('.plants-device-field-name').first().evaluate(node => getComputedStyle(node).color),
    await page.locator('.plants-device-meta-line').first().evaluate(node => getComputedStyle(node).color),
    'light-theme technical labels use the readable secondary label color'
  );
  await page.getByRole('button',{name:'More actions for iHybrid'}).click();
  await page.getByRole('menuitem',{name:'Rename'}).click();
  await settle(page);
  const lightField=page.getByLabel('Device name',{exact:false});
  await lightField.evaluate(input => input.blur());
  await page.waitForTimeout(420);
  const lightFieldDefault=await lightField.evaluate(input => {
    const shell=input.closest('.wd-edit-field');
    const fill=getComputedStyle(shell).backgroundColor;
    const canvas=document.createElement('canvas');
    canvas.width=1;
    canvas.height=1;
    const context=canvas.getContext('2d');
    context.fillStyle=fill;
    context.fillRect(0,0,1,1);
    return {
      fill,
      fillAlpha:context.getImageData(0,0,1,1).data[3]/255,
      border:getComputedStyle(shell).borderColor
    };
  });
  assert.ok(lightFieldDefault.fillAlpha<0.01,'light adaptive fields use the Inverter settings transparent baseline');
  assert.match(lightFieldDefault.border,/0\.1\)/,'light adaptive fields keep the Inverter settings hairline rim');
  await lightField.hover();
  await page.waitForTimeout(420);
  assert.match(
    await lightField.evaluate(input => getComputedStyle(input.closest('.wd-edit-field')).backgroundColor),
    /0\.06\)/,
    'light adaptive fields use the Inverter settings neutral hover tint'
  );
  await lightField.focus();
  await page.waitForTimeout(420);
  assert.match(
    await lightField.evaluate(input => getComputedStyle(input.closest('.wd-edit-field')).backgroundColor),
    /0\.12\)/,
    'light adaptive field focus keeps the Inverter settings neutral tint'
  );
  const lightDialogButtonShadows=await page.locator('.plants-device-dialog-actions').evaluate(actions => {
    const primary=actions.querySelector('.wd-button--primary>.wd-glass-material');
    const neutral=actions.querySelector('.wd-button--neutral>.wd-glass-material');
    const read=host => {
      const style=getComputedStyle(host);
      return {
        drop:style.getPropertyValue('--wd-glass-drop').trim(),
        y:style.getPropertyValue('--wd-glass-drop-y').trim(),
        blur:style.getPropertyValue('--wd-glass-drop-blur').trim(),
        contact:style.getPropertyValue('--wd-glass-contact').trim()
      };
    };
    return {primary:read(primary),neutral:read(neutral)};
  });
  assert.deepEqual(
    lightDialogButtonShadows.primary,
    {drop:'rgba(0,0,0,.18)',y:'4px',blur:'10px',contact:'rgba(0,0,0,.08)'},
    'light primary actions use a visible raised shadow instead of a flat contact shadow'
  );
  assert.ok(
    parseFloat(lightDialogButtonShadows.neutral.blur)>parseFloat(lightDialogButtonShadows.primary.blur),
    'neutral and primary shadows stay distinct while both retain depth'
  );
  await page.locator('.plants-device-dialog-actions').getByRole('button',{name:'Cancel'}).click();
  await page.waitForFunction(() => !document.querySelector('.plants-device-modal'));
  await page.screenshot({path:'tests/output/plants-devices-light.png'});

  await page.evaluate(() => localStorage.setItem('wattdesk-home-theme', 'dark'));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await settle(page);
  await page.screenshot({path:'tests/output/plants-devices-dark.png'});

  const mobileCellPage=await browser.newPage({viewport:{width:420,height:900}});
  mobileCellPage.on('pageerror', error => errors.push(error.message));
  mobileCellPage.on('response', response => {
    if(response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  await mobileCellPage.addInitScript(() => localStorage.setItem('wattdesk-home-theme', 'light'));
  await ready(mobileCellPage, `${origin}/plants/p25/devices?glass=figma`);
  await mobileCellPage.getByRole('button', {name:'Open cell balance for iStorage-G3'}).click();
  const mobileCellDialog=mobileCellPage.getByRole('dialog', {name:'Cell balance'});
  await mobileCellDialog.locator('.cell-balance-create-cell').first().waitFor();
  await settle(mobileCellPage);
  const mobileCellBounds=await mobileCellDialog.evaluate(dialog => {
    const box=dialog.getBoundingClientRect();
    return {top:box.top,bottom:box.bottom,left:box.left,right:box.right};
  });
  assert.ok(mobileCellBounds.top>=0&&mobileCellBounds.bottom<=900,
    `Cell balance task dialog stays vertically inside the 900px viewport: ${JSON.stringify(mobileCellBounds)}`);
  assert.ok(mobileCellBounds.left>=0&&mobileCellBounds.right<=420,
    `Cell balance task dialog stays horizontally inside the 420px viewport: ${JSON.stringify(mobileCellBounds)}`);
  assert.equal(
    await mobileCellPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    true,
    'Cell balance task creation does not create page overflow at 420px',
  );
  assert.equal(await mobileCellDialog.locator('.cell-balance-create-cell').count(), 144);
  await mobileCellPage.screenshot({path:'tests/output/cell-balance-create-mobile-light.png'});
  await mobileCellPage.close();

  const sortPage=await browser.newPage({viewport:{width:1545,height:1252}});
  sortPage.on('pageerror', error => errors.push(error.message));
  sortPage.on('response', response => {
    if(response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  await ready(sortPage, `${origin}/plants/p25/devices?glass=figma`);
  const initialOrder=await sortPage.locator('.plants-device-name').allTextContents();
  const sortHandles=sortPage.locator('.plants-device-drag');
  assert.equal(await sortHandles.count(), initialOrder.length, 'every reorderable device exposes one drag handle');
  assert.ok(
    await sortHandles.first().evaluate(handle => Number(getComputedStyle(handle).opacity) < .01),
    'drag handles stay hidden at rest'
  );
  await sortPage.locator('.plants-device-card').first().hover();
  await sortPage.waitForFunction(() =>
    Number(getComputedStyle(document.querySelector('.plants-device-drag')).opacity) > .9
  );
  const handleGeometry=await sortPage.locator('.plants-device-card').first().evaluate(card => {
    const handle=card.querySelector('.plants-device-drag').getBoundingClientRect();
    const image=card.querySelector('.plants-device-media').getBoundingClientRect();
    return {
      handleRight:handle.right,
      imageLeft:image.left,
      handleCenter:(handle.top+handle.bottom)/2,
      imageCenter:(image.top+image.bottom)/2,
      mask:(() => {
        const value=card.querySelector('.plants-device-drag-icon').style.getPropertyValue('--icon-mask');
        try{return decodeURIComponent(value);}catch{return value;}
      })()
    };
  });
  assert.ok(handleGeometry.handleRight<=handleGeometry.imageLeft, 'the drag handle appears immediately left of the product image');
  assert.ok(
    Math.abs(handleGeometry.handleCenter-handleGeometry.imageCenter)<=2,
    'the drag handle is vertically centered on the product image'
  );
  assert.equal((handleGeometry.mask.match(/<circle/g)||[]).length,6, 'the drag handle exposes six product-alignment points');
  assert.match(handleGeometry.mask, /fill="currentColor"/, 'the drag handle is a filled, current-color icon');
  const sourceBox=await sortPage.locator('.plants-device-card').first().boundingBox();
  const targetBox=await sortPage.locator('.plants-device-card').last().boundingBox();
  const handleBox=await sortHandles.first().boundingBox();
  await sortPage.locator('.plants-device-card').evaluateAll(cards => {
    for(const card of cards)card.dataset.sortProbe='stable';
  });
  await sortPage.mouse.move(handleBox.x+handleBox.width/2,handleBox.y+handleBox.height/2);
  await sortPage.mouse.down();
  await sortPage.mouse.move(handleBox.x+handleBox.width/2,handleBox.y+handleBox.height/2+14,{steps:4});
  await sortPage.mouse.move(targetBox.x+targetBox.width/2,targetBox.y+targetBox.height-1,{steps:12});
  await sortPage.waitForFunction(() =>
    document.querySelector('.plants-device-card.is-dragging.is-floating') &&
    document.querySelector('.plants-device-drag-placeholder')
  );
  await sortPage.waitForFunction(() =>
    [...document.querySelectorAll('.plants-device-card:not(.is-floating)')]
      .some(card=>card.getAnimations().some(animation =>
        animation.effect.getTiming().duration===280
      ))
  );
  const dragPreview=await sortPage.evaluate(() => {
    const card=document.querySelector('.plants-device-card.is-dragging.is-floating');
    const placeholder=document.querySelector('.plants-device-drag-placeholder');
    return {
      position:getComputedStyle(card).position,
      transform:getComputedStyle(card).transform,
      willChange:getComputedStyle(card).willChange,
      background:(() => {
        const style=getComputedStyle(card);
        return style.backgroundImage!=='none'?style.backgroundImage:style.backgroundColor;
      })(),
      placeholderBackground:(() => {
        const style=getComputedStyle(placeholder);
        return style.backgroundImage!=='none'?style.backgroundImage:style.backgroundColor;
      })(),
      placeholderHeight:placeholder.getBoundingClientRect().height,
      cardHeight:card.getBoundingClientRect().height
    };
  });
  const siblingMotion=await sortPage.evaluate(() =>
    [...document.querySelectorAll('.plants-device-card:not(.is-floating)')]
      .flatMap(card=>card.getAnimations())
      .filter(animation=>animation.effect.getTiming().duration===280)
      .map(animation=>animation.effect.getKeyframes().map(frame=>({
        transform:frame.transform,
        opacity:frame.opacity
      })))
  );
  assert.equal(dragPreview.position,'absolute','the dragged device is lifted out of flow inside the list without a transformed fixed containing block');
  assert.notEqual(dragPreview.transform,'none','pointer movement updates a transform instead of repeatedly rebuilding siblings');
  assert.equal(dragPreview.willChange,'transform','the drag preview opts into compositor transforms');
  assert.notEqual(dragPreview.background,'rgba(0, 0, 0, 0)','the floating card has an opaque surface');
  assert.equal(dragPreview.placeholderBackground,dragPreview.background,'the placeholder and floating card share the same opaque surface');
  assert.ok(Math.abs(dragPreview.placeholderHeight-dragPreview.cardHeight)<=1,'the placeholder preserves the original card slot while dragging');
  assert.ok(siblingMotion.length>0,'neighbor cards animate when insertion crosses a card midpoint');
  assert.ok(
    siblingMotion.every(frames=>frames.length===3&&frames[0].opacity==='0.72'&&frames.at(-1).opacity==='1'),
    'neighbor cards use an eased translate with a soft fade into their final position'
  );
  await settle(sortPage);
  await sortPage.waitForTimeout(160);
  const draggingDividerStates=await sortPage.evaluate(()=>{
    const list=document.querySelector('.plants-devices-list');
    const flow=[...list.children].filter(item =>
      item.classList.contains('plants-device-drag-placeholder') ||
      item.classList.contains('plants-device-card')&&!item.classList.contains('is-floating')
    );
    const boundaryBeforePlaceholder=flow.find((item,index)=>
      item.classList.contains('plants-device-card')&&
      flow[index+1]?.classList.contains('plants-device-drag-placeholder')
    );
    return {
      flowCount:flow.length,
      first:flow[0]?.classList.contains('plants-device-drag-placeholder')
        ?'placeholder'
        :getComputedStyle(flow[0],'::before').opacity,
      beforePlaceholder:boundaryBeforePlaceholder
        ?getComputedStyle(boundaryBeforePlaceholder,'::after').opacity
        :null,
      floatingBefore:getComputedStyle(document.querySelector('.plants-device-card.is-floating'),'::before').opacity
    };
  });
  assert.equal(draggingDividerStates.floatingBefore,'0','the floating card does not carry a moving divider');
  assert.equal(draggingDividerStates.beforePlaceholder,'1','the divider immediately before the insertion placeholder stays visible');
  const siblingTopsBeforeRelease=await sortPage.evaluate(() =>
    [...document.querySelectorAll('.plants-device-card:not(.is-floating)')]
      .map(card=>Math.round(card.getBoundingClientRect().top))
  );
  await sortPage.mouse.up();
  await sortPage.waitForFunction(() =>
    document.querySelector('.plants-device-card.is-floating')
      ?.getAnimations()
      .some(animation=>animation.effect.getTiming().duration===220)
  );
  const settlingState=await sortPage.evaluate(() => {
    const list=document.querySelector('.plants-devices-list');
    const card=document.querySelector('.plants-device-card.is-floating');
    return {
      reordering:list.classList.contains('is-reordering'),
      position:getComputedStyle(card).position,
      placeholderConnected:Boolean(document.querySelector('.plants-device-drag-placeholder')),
      siblingTops:[...document.querySelectorAll('.plants-device-card:not(.is-floating)')]
        .map(node=>Math.round(node.getBoundingClientRect().top))
    };
  });
  assert.deepEqual(
    [settlingState.reordering,settlingState.position,settlingState.placeholderConnected],
    [true,'absolute',true],
    'the source stays absolutely positioned against its placeholder until the release animation finishes'
  );
  assert.deepEqual(
    settlingState.siblingTops,
    siblingTopsBeforeRelease,
    'neighbor cards stay fixed while the released source animates into its existing slot'
  );
  const settleGeometry=await sortPage.evaluate(() => {
    const card=document.querySelector('.plants-device-card.is-floating');
    const frames=card.getAnimations()
      .find(animation=>animation.effect.getTiming().duration===220)
      ?.effect.getKeyframes()||[];
    return {
      startLeft:parseFloat(frames[0]?.left||'NaN'),
      endLeft:parseFloat(frames.at(-1)?.left||'NaN'),
      startTop:parseFloat(frames[0]?.top||'NaN'),
      endTop:parseFloat(frames.at(-1)?.top||'NaN')
    };
  });
  assert.ok(
    Math.abs(settleGeometry.startLeft-settleGeometry.endLeft)<=1,
    `the released card settles vertically without a horizontal jump: ${JSON.stringify(settleGeometry)}`
  );
  assert.ok(
    Math.abs(settleGeometry.endTop-settleGeometry.startTop)>1,
    `the released card animates into its final vertical slot: ${JSON.stringify(settleGeometry)}`
  );
  const pointerOrder=[...initialOrder.slice(1),initialOrder[0]];
  await sortPage.waitForFunction(
    expected => [...document.querySelectorAll('.plants-device-name')]
      .map(node=>node.textContent).join('|')===expected,
    pointerOrder.join('|')
  );
  assert.deepEqual(await sortPage.locator('.plants-device-name').allTextContents(), pointerOrder, 'pointer dragging rewrites the full device order');
  assert.equal(
    await sortPage.locator('.plants-devices-list').evaluate(list => list.classList.contains('is-reordering')),
    false,
    'the reordering state ends only after the source reaches its final slot'
  );
  assert.equal(
    await sortPage.locator('.plants-device-drag-placeholder').count(),
    0,
    'the placeholder is removed only after the source finishes settling'
  );
  assert.equal(
    await sortPage.locator('.plants-device-card[data-sort-probe="stable"]').count(),
    initialOrder.length,
    'pointer sorting keeps the mounted device rows instead of flashing through a full rerender'
  );

  const keyboardHandle=sortPage.locator('.plants-device-drag').first();
  await keyboardHandle.focus();
  await sortPage.keyboard.down('Alt');
  await sortPage.keyboard.press('ArrowDown');
  await sortPage.keyboard.up('Alt');
  const keyboardOrder=[pointerOrder[1],pointerOrder[0],...pointerOrder.slice(2)];
  await sortPage.waitForFunction(
    expected => [...document.querySelectorAll('.plants-device-name')]
      .map(node=>node.textContent).join('|')===expected,
    keyboardOrder.join('|')
  );
  assert.deepEqual(await sortPage.locator('.plants-device-name').allTextContents(), keyboardOrder, 'Alt + ArrowDown provides a keyboard-equivalent reorder');
  assert.equal(
    await sortPage.locator('.plants-device-card[data-sort-probe="stable"]').count(),
    initialOrder.length,
    'keyboard sorting also updates the existing DOM order without remounting the page'
  );

  await sortPage.getByRole('button',{name:'Overview',exact:true}).click();
  await sortPage.waitForFunction(() => document.querySelectorAll('.plant-overview-device').length>1);
  assert.deepEqual(
    await sortPage.locator('.plant-overview-device').evaluateAll(nodes=>nodes.map(node=>node.dataset.device)),
    keyboardOrder.map(name=>name.includes('iStorage')?'bms':name.includes('iHeater')?'heater':'inverter'),
    'Overview device rail preserves the same order as the Devices list'
  );
  await sortPage.close();
  assert.deepEqual(errors, [], 'Devices page has no runtime or asset errors');

  await browser.close();
  console.log('Plant Devices page: passed');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
