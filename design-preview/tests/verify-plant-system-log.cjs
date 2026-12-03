const {chromium,launchOptions,previewURL}=require('./runtime.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const origin=new URL(previewURL).origin;
const settle=page=>page.evaluate(()=>Promise.all(document.getAnimations()
 .filter(animation=>animation.effect?.getComputedTiming().iterations!==Infinity)
 .map(animation=>animation.finished.catch(()=>{}))));

(async()=>{
 const {mapSystemLogPage}=await import('../src/services/adapters/operations.js');
 const {createPlantsRepository}=await import('../src/services/repositories/plants.js');
 const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'../output/api-capture/test/system-logs.json'),'utf8'));
 const fixturePage=mapSystemLogPage(fixture);
 assert.equal(fixturePage.items.length,50,'the live system-log fixture maps the complete API page');
 assert.equal(fixturePage.total,fixture.total,'mapped total follows the captured API response');
 assert.equal(fixturePage.pages,fixture.pages,'mapped page count follows the captured API response');
 assert.deepEqual(
  [fixturePage.items[0].typeCode,fixturePage.items[0].typeLabel,fixturePage.items[0].typeTone],
  [1,'Running','running'],
  'API type 1 maps to the Running category',
 );
 assert.equal(fixturePage.items[0].deviceName,'iStorage-G3-1111');
 assert.equal(fixturePage.items[0].detailAvailable,false,'automatic logs are read-only rows');
 const apiCalls=[];
 const repository=createPlantsRepository({
  client:{
   config:{live:true,source:'test'},
   hasSession:()=>true,
   post:async(path,body)=>{
    apiCalls.push({method:'POST',path,body});
    return path==='/plant/log/page'?fixture:null;
   },
   put:async(path,body)=>{
    apiCalls.push({method:'PUT',path,body});
    return null;
   },
   delete:async path=>{
    apiCalls.push({method:'DELETE',path});
    return null;
   },
  },
 });
 await repository.listSystemLogs('p02',{
  current:2,size:50,subsystemId:'sub-1',types:[2],content:'Grid voltage',startTime:123456,
 });
 await repository.createSystemLog({
  plantId:'p02',
  subSysId:'sub-1',
  deviceName:'Ignored local label',
  title:'Inspection completed',
  content:'Verified the system.',
  logDetailList:[],
 });
 await repository.updateSystemLog({
  plantLogId:'log-1',
  plantId:'p02',
  subSysId:'sub-1',
  deviceName:'Ignored local label',
  title:'Updated title',
  content:'Updated content.',
  logDetailList:[],
 });
 await repository.deleteSystemLog('log-1');
 assert.deepEqual(apiCalls[0],{
  method:'POST',
  path:'/plant/log/page',
  body:{
   current:2,size:50,plantId:'p02',subSysIds:['sub-1'],types:[2],
   content:'Grid voltage',startTime:123456,
  },
 });
 assert.deepEqual(apiCalls[1],{
  method:'POST',
  path:'/plant/log/manual',
  body:{
   plantId:'p02',subSysId:'sub-1',title:'Inspection completed',
   content:'Verified the system.',logDetailList:[],
  },
 },'the live create payload matches the online API contract without local-only fields');
 assert.deepEqual(apiCalls[2],{
  method:'PUT',
  path:'/plant/log/manual',
  body:{
   plantLogId:'log-1',plantId:'p02',subSysId:'sub-1',title:'Updated title',
   content:'Updated content.',logDetailList:[],
  },
 },'the live edit payload matches the online API contract');
 assert.deepEqual(apiCalls[3],{
  method:'DELETE',
  path:'/plant/log/manual/log-1',
 },'the live delete request uses the log id');

 const browser=await chromium.launch({...launchOptions,headless:true});
 const page=await browser.newPage({viewport:{width:1402,height:1261}});
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('response',response=>{
  if(response.status()>=400)errors.push(`${response.status()} ${response.url()}`);
 });

 await page.goto(`${origin}/plants/p02?device=inverter&glass=figma`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
 await settle(page);

 assert.equal(
  await page.locator('.plant-overview-log-row').count(),
  8,
  'the Overview card shows the latest eight system-log records',
 );
 assert.match(
  (await page.locator('.plant-overview-log-message').first().textContent()).trim(),
  /Completed the planned inspection|Grid voltage/,
 );

 await page.locator('.plant-overview-log-section').click();
 await page.waitForFunction(()=>location.pathname==='/plants/p02/logs');
 await page.waitForFunction(()=>document.querySelectorAll('.system-log-row').length>0);
 await settle(page);

 assert.equal(await page.locator('.plant-overview').isVisible(),true,'the Overview remains mounted behind the log modal');
 assert.equal((await page.locator('.plant-system-log-modal .plants-device-dialog-title').textContent()).trim(),'System log');
 assert.match(await page.locator('.plant-system-log-modal .plants-device-dialog-title-icon').evaluate(node=>getComputedStyle(node.querySelector(':scope > *')).getPropertyValue('--icon-mask')),/operation-log\.svg/);
 assert.equal(await page.locator('.system-log-row').count(),50,'the first page contains the online page size');
 assert.equal(await page.locator('.system-log-page-input').inputValue(),'1');
 assert.equal((await page.locator('.system-log-page-total').textContent()).trim(),'of 3');
 assert.deepEqual(
  await page.locator('.system-log-filter .wd-select-value').allTextContents(),
  ['All systems','All categories','Any date'],
 );
 assert.equal(await page.locator('.system-log-head-author,.system-log-author').count(),0,'the redundant Source column is removed');
 assert.equal(
  await page.locator('.system-log-time').first().evaluate(node=>getComputedStyle(node).whiteSpace),
  'nowrap',
  'log timestamps stay on one line',
 );
 assert.deepEqual(
  await page.locator('.system-log-row').first().evaluate(row=>{
   const style=getComputedStyle(row);
   return {
    columns:style.gridTemplateColumns.split(' ').length,
    category:getComputedStyle(row.querySelector('.system-log-type')).fontSize,
    system:getComputedStyle(row.querySelector('.system-log-device')).fontSize,
    message:getComputedStyle(row.querySelector('.system-log-message')).fontSize,
   };
  }),
  {columns:4,category:'14px',system:'14px',message:'14px'},
  'desktop rows use four columns and the standard readable body scale',
 );
 assert.equal(
  await page.locator('.system-log-message').first().evaluate(node=>getComputedStyle(node).fontFamily),
  await page.evaluate(()=>getComputedStyle(document.body).fontFamily),
  'log messages use the global interface font instead of a code font',
 );
 assert.equal(
  await page.locator('.system-log-message').first().evaluate(node=>getComputedStyle(node).whiteSpace),
  'pre-wrap',
  'automatic log messages preserve API line breaks while still wrapping long lines',
 );
 assert.equal(
  await page.locator('.system-log-type-icon-frame').evaluateAll(frames=>frames.every(frame=>Math.abs(frame.getBoundingClientRect().width-18)<1)),
  true,
  'all category icons share the same layout slot',
 );
 assert.match(
  await page.locator('.system-log-type-icon-frame.is-running .system-log-type-icon').first().evaluate(node=>getComputedStyle(node).getPropertyValue('--icon-mask')),
  /plants\/system-log\/running\.svg/,
  'Running uses a running glyph instead of a check mark',
 );
 const toolbarLayout=await page.evaluate(()=>{
  const filters=[...document.querySelectorAll('.system-log-filter')].map(node=>node.getBoundingClientRect());
  const search=document.querySelector('.system-log-search').getBoundingClientRect();
  const add=document.querySelector('.system-log-add').getBoundingClientRect();
  const toolbar=document.querySelector('.system-log-toolbar').getBoundingClientRect();
  return {
   filterGaps:filters.slice(1).map((box,index)=>Math.round(box.left-filters[index].right)),
   searchGap:Math.round(search.left-filters.at(-1).right),
   searchWidth:Math.round(search.width),
   addRightInset:Math.round(toolbar.right-add.right),
  };
 });
 assert.deepEqual(toolbarLayout.filterGaps,[6,6],'filter controls keep a compact shared gap');
 assert.ok(toolbarLayout.searchGap>100,'search moves to the right-side action group');
 assert.ok(toolbarLayout.searchWidth<=372,'search uses a compact fixed width instead of consuming the row');
 assert.ok(toolbarLayout.addRightInset>=0&&toolbarLayout.addRightInset<=8,'the add button sits at the toolbar right edge');
 const pagerLayout=await page.locator('.system-log-pager').evaluate(pager=>{
  const main=pager.querySelector('.system-log-pager-main').getBoundingClientRect();
  const box=pager.getBoundingClientRect();
  const frame=pager.closest('.plants-device-dialog-frame').getBoundingClientRect();
  const buttons=[...pager.querySelectorAll('.system-log-page-button')].map(node=>node.getBoundingClientRect());
  const style=getComputedStyle(pager);
  return {
   centerDelta:Math.abs((main.left+main.width/2)-(box.left+box.width/2)),
   separatorHeight:style.borderTopWidth,
   leftDelta:Math.abs(box.left-frame.left),
   rightDelta:Math.abs(box.right-frame.right),
   topGap:Math.min(...buttons.map(rect=>rect.top))-box.top,
   bottomGap:frame.bottom-Math.max(...buttons.map(rect=>rect.bottom)),
   labelSize:getComputedStyle(pager.querySelector('.system-log-page-label')).fontSize,
  };
 });
 assert.ok(pagerLayout.centerDelta<1,'pagination controls are centered');
 assert.equal(pagerLayout.separatorHeight,'1px','pagination has a full-width separator');
 assert.ok(pagerLayout.leftDelta<1&&pagerLayout.rightDelta<1,'the pagination action bar reaches both modal edges');
 assert.ok(pagerLayout.topGap>=16&&pagerLayout.topGap<=17,'pagination keeps the shared Add device top inset');
 assert.ok(pagerLayout.bottomGap>=15&&pagerLayout.bottomGap<=17,'pagination keeps the shared Add device bottom inset');
 assert.equal(pagerLayout.labelSize,'13px','page status uses the compact caption scale');
 assert.equal(await page.locator('.system-log-page-jump').count(),0,'pagination no longer renders a separate Go to control');
 assert.equal(await page.locator('.system-log-page-input').getAttribute('aria-label'),'Go to system log page');

 await page.locator('.system-log-filter').first().click();
 const systemMenuWidth=await page.locator('.wd-select-popover').first().evaluate(panel=>panel.getBoundingClientRect().width);
 assert.ok(systemMenuWidth>220&&systemMenuWidth<360,'the system menu adapts to its longest device name');
 assert.deepEqual(
  await page.locator('.wd-select-option .wd-menu-label').allTextContents(),
  ['All systems','iHybrid · Inverter','iStorage-G3 · Battery'],
 );
 assert.equal(
  await page.locator('.wd-select-option').nth(1).getAttribute('title'),
  'iHybrid · Inverter',
  'even an exceptionally long system label keeps its full text available on hover',
 );
 assert.ok(
  await page.locator('.wd-select-option .wd-menu-label').nth(1).evaluate(label=>label.scrollWidth<=label.clientWidth+1),
  'the adaptive system menu does not truncate the current labels',
 );
 await page.getByRole('option',{name:/iStorage-G3/}).click();
 await page.waitForFunction(()=>document.querySelectorAll('.system-log-row').length>0
  && [...document.querySelectorAll('.system-log-device')]
   .every(device=>device.textContent.includes('iStorage-G3')));
 assert.ok(await page.locator('.system-log-row').count()>0,'the system filter returns matching device logs');
 await page.locator('.system-log-filter-shell.is-system').hover();
 await page.waitForTimeout(320);
 const systemClear=page.locator('.system-log-filter-shell.is-system .system-log-filter-clear');
 assert.equal(await systemClear.evaluate(button=>getComputedStyle(button).opacity),'1','a selected system exposes the clear control on hover');
 await systemClear.click();
 await page.waitForFunction(()=>document.querySelectorAll('.system-log-row').length===50);

 await page.locator('.system-log-filter').nth(1).click();
 assert.ok(
  await page.locator('.wd-select-popover').first().evaluate(panel=>panel.getBoundingClientRect().width)>=160,
  'the category menu shows complete labels',
 );
 assert.deepEqual(
  await page.locator('.wd-select-option .wd-menu-label').allTextContents(),
  ['All categories','Running','Warning','Fault','Manual input'],
 );
 assert.equal(
  await page.locator('.wd-select-option .wd-menu-label').evaluateAll(labels=>labels.every(label=>label.scrollWidth<=label.clientWidth+1)),
  true,
  'the category menu displays every label without truncation',
 );
 const categoryIcons=await page.locator('.wd-select-option').evaluateAll(options=>options.map(option=>({
  reserved:Boolean(option.querySelector('.target-nav-icon')),
  mask:getComputedStyle(option.querySelector('.system-log-type-icon')||option).getPropertyValue('--icon-mask'),
  frameWidth:option.querySelector('.system-log-type-icon-frame')?.getBoundingClientRect().width||0,
 })));
 assert.deepEqual(categoryIcons.map(item=>item.reserved),[true,true,true,true,true],'every category row keeps an equal icon slot');
 assert.equal(categoryIcons[0].mask,'','All categories intentionally leaves the icon slot empty');
 assert.match(categoryIcons[1].mask,/plants\/system-log\/running\.svg/,'Running uses the running glyph');
 assert.match(categoryIcons[2].mask,/asset-64\.svg/);
 assert.match(categoryIcons[3].mask,/asset-64\.svg/);
 assert.match(categoryIcons[4].mask,/operation-log\.svg/);
 await page.getByRole('option',{name:'Warning'}).click();
 await page.waitForFunction(()=>[...document.querySelectorAll('.system-log-type-label')]
  .every(label=>label.textContent==='Warning'));
 assert.ok(await page.locator('.system-log-row').count()>0,'the category filter returns matching logs');

 await page.locator('.system-log-filter-shell.is-category').hover();
 await page.waitForTimeout(320);
 const categoryClear=page.locator('.system-log-filter-shell.is-category .system-log-filter-clear');
 assert.equal(await categoryClear.evaluate(button=>getComputedStyle(button).opacity),'1','a selected category exposes the clear control on hover');
 await categoryClear.click();
 await page.waitForFunction(()=>document.querySelectorAll('.system-log-row').length===50);

 const search=page.locator('.system-log-search input');
 await search.fill('Grid voltage');
 await page.waitForFunction(()=>document.querySelectorAll('.system-log-row').length>0
  && [...document.querySelectorAll('.system-log-message')].every(node=>node.textContent.includes('Grid voltage')));
 assert.ok(await page.locator('.system-log-row').count()>0,'search narrows the system log');
 await search.fill('');
 await page.waitForFunction(()=>document.querySelectorAll('.system-log-row').length===50);

 await page.locator('.system-log-page-button').filter({hasText:'Next'}).click();
 await page.waitForFunction(()=>document.querySelector('.system-log-page-input')?.value==='2');
 const pageInput=page.locator('.system-log-page-input');
 await pageInput.fill('3');
 await pageInput.press('Enter');
 await page.waitForFunction(()=>document.querySelector('.system-log-page-input')?.value==='3');
 await pageInput.fill('1');
 await pageInput.press('Enter');
 await page.waitForFunction(()=>document.querySelector('.system-log-page-input')?.value==='1');

 await page.locator('.system-log-date-trigger').click();
 await page.locator('.wd-date-picker.is-single-date').waitFor({state:'visible'});
 assert.equal(await page.locator('.wd-date-picker.is-single-date .wd-date-quick').isVisible(),false,'single-date mode omits quick ranges');
 assert.equal(await page.locator('.wd-date-picker.is-single-date .wd-date-inputs').isVisible(),false,'single-date mode omits manual date fields');
 assert.equal(await page.locator('.wd-date-picker.is-single-date .wd-date-footer').isVisible(),false,'single-date mode applies directly without footer actions');
 assert.equal(await page.locator('.wd-date-picker.is-single-date .wd-date-field').nth(1).isVisible(),false,'single-date mode renders only one date field');
 const calendarHeader=await page.locator('.wd-date-calendar-head.is-single-date-head').evaluate(head=>{
  const [previous,label,next]=[
   head.querySelector('.wd-date-nav-button'),
   head.querySelector('.wd-date-month'),
   [...head.querySelectorAll('.wd-date-nav-button')].at(-1),
  ].map(node=>node.getBoundingClientRect());
  return {previousRight:previous.right,labelLeft:label.left,labelRight:label.right,nextLeft:next.left,panel:head.closest('.wd-date-picker').getBoundingClientRect().width};
 });
 assert.ok(calendarHeader.previousRight<calendarHeader.labelLeft&&calendarHeader.labelRight<calendarHeader.nextLeft,'single-date header reads previous arrow, month/year, next arrow');
 assert.ok(calendarHeader.panel<=302,'the single-date popup fits the calendar without a large empty right column');
 const labelBefore=await page.locator('.wd-date-month.is-selectable').boundingBox();
 await page.locator('.wd-date-nav-button').first().click();
 await page.waitForTimeout(260);
 const labelAfter=await page.locator('.wd-date-month.is-selectable').boundingBox();
 assert.ok(Math.abs(labelAfter.x-labelBefore.x)<2&&Math.abs(labelAfter.y-labelBefore.y)<2,'month changes keep the title in place');
 assert.equal(await page.locator('.wd-date-month-outgoing').count(),0,'single-date month changes do not create a sliding duplicate label');
 await page.locator('.wd-date-month.is-selectable').click();
 await page.locator('.wd-date-period-view').waitFor({state:'visible'});
 assert.equal(await page.locator('.wd-date-days').isVisible(),false,'month and year selection replaces the day grid');
 assert.equal(await page.locator('.wd-date-period-option').count(),12,'the month chooser exposes all twelve months');
 assert.deepEqual(
  await page.locator('.wd-date-nav-button').evaluateAll(buttons=>buttons.map(button=>button.getAttribute('aria-label'))),
  ['Previous year','Next year'],
  'the month chooser changes month navigation into year navigation',
 );
 await page.locator('.wd-date-period-option').filter({hasText:'Nov'}).click();
 await page.waitForFunction(()=>!document.querySelector('.wd-date-period-view')?.offsetParent);
 await page.locator('.wd-date-day[data-date="2026-11-30"]').click();
 await page.waitForFunction(()=>!document.querySelector('.wd-date-picker'));
 await page.waitForFunction(()=>document.querySelector('.system-log-date-value')?.textContent==='2026/11/30'
  && document.querySelectorAll('.system-log-row').length>0);
 await page.locator('.system-log-date-trigger').hover();
 await page.waitForTimeout(320);
 const dateClear=page.locator('.system-log-date-clear');
 assert.equal(await dateClear.evaluate(button=>getComputedStyle(button).opacity),'1','a chosen date exposes the clear control on hover');
 await dateClear.click();
 await page.waitForFunction(()=>document.querySelector('.system-log-date-value')?.textContent==='Any date'
  && document.querySelector('.system-log-page-input')?.value==='1');

 await search.fill('__no_system_log_match__');
 await page.waitForFunction(()=>document.querySelector('.system-log-state.is-empty'));
 const emptyLayout=await page.locator('.system-log-state.is-empty').evaluate(state=>{
  const viewport=state.closest('.system-log-list-viewport').getBoundingClientRect();
  const icon=state.querySelector('.system-log-state-icon').getBoundingClientRect();
  const copyNode=state.querySelector('.system-log-state-copy');
  const copy=copyNode.getBoundingClientRect();
  const colorProbe=document.createElement('span');
  colorProbe.style.color='var(--wd-label-tertiary)';
  state.append(colorProbe);
  const tertiary=getComputedStyle(colorProbe).color;
  colorProbe.remove();
  const secondaryProbe=document.createElement('span');
  secondaryProbe.style.color='var(--wd-label-secondary)';
  state.append(secondaryProbe);
  const secondary=getComputedStyle(secondaryProbe).color;
  secondaryProbe.remove();
  const quaternaryProbe=document.createElement('span');
  quaternaryProbe.style.color='var(--wd-label-quaternary)';
  state.append(quaternaryProbe);
  const quaternary=getComputedStyle(quaternaryProbe).color;
  quaternaryProbe.remove();
  return {
   centerDelta:(icon.top+copy.bottom)/2-(viewport.top+viewport.height/2),
   iconColor:getComputedStyle(state.querySelector('.system-log-state-icon')).color,
   titleColor:getComputedStyle(state.querySelector('.system-log-state-title')).color,
   copyColor:getComputedStyle(copyNode).color,
   tertiary,
   secondary,
   quaternary,
  };
 });
 assert.ok(emptyLayout.centerDelta<0&&emptyLayout.centerDelta>-64,'the empty placeholder centers slightly above the content midpoint');
 assert.equal(emptyLayout.iconColor,emptyLayout.quaternary,'the empty icon uses the shared quaternary placeholder ink');
 assert.equal(emptyLayout.titleColor,emptyLayout.secondary,'the empty title uses secondary placeholder ink');
 assert.equal(emptyLayout.copyColor,emptyLayout.tertiary,'the empty description uses tertiary placeholder ink');
 await search.fill('');
 await page.waitForFunction(()=>document.querySelectorAll('.system-log-row').length===50);

 await page.locator('.system-log-add').click();
 assert.equal(await page.locator('.system-log-toolbar').isVisible(),false,'the list toolbar hides while creating a log');
 assert.equal(await page.locator('.system-log-editor-title').count(),0,'the editor does not repeat a page title');
 assert.equal(await page.locator('.system-log-editor-document .system-log-editor-heading').count(),1,'the document restores a compact title input');
 assert.notEqual(await page.evaluate(()=>document.activeElement?.className||''),'system-log-editor-heading','opening the editor does not focus the title or draw a blue frame');
 assert.equal(await page.locator('.system-log-editor-head .system-log-back').evaluate(button=>button.classList.contains('wd-glass')),true,'Back to logs uses the shared glass button');
 await page.getByRole('button',{name:'Create log'}).click();
 assert.equal(await page.locator('.system-log-editor-system').evaluate(node=>node.classList.contains('is-invalid')),true,'an unselected system enters the red invalid state');
 const inlineError=await page.locator('.system-log-editor-system-row').evaluate(row=>{
  const select=row.querySelector('.system-log-editor-system').getBoundingClientRect();
  const error=row.querySelector('.system-log-editor-error').getBoundingClientRect();
  return {
   errorVisible:!row.querySelector('.system-log-editor-error').hidden,
   inline:error.left>=select.right,
   sameLine:Math.abs((error.top+error.height/2)-(select.top+select.height/2))<12,
  };
 });
 assert.deepEqual(inlineError,{errorVisible:true,inline:true,sameLine:true},'the system error sits beside the selector');
 await page.locator('.system-log-editor-system').click();
 const editorMenu=await page.locator('.wd-select-popover').first().evaluate(panel=>({
  width:panel.getBoundingClientRect().width,
  longest:Math.max(...[...panel.querySelectorAll('.wd-menu-label')].map(label=>label.scrollWidth)),
  available:Math.max(...[...panel.querySelectorAll('.wd-menu-label')].map(label=>label.clientWidth)),
 }));
 assert.ok(editorMenu.width>180&&editorMenu.width<360,'the editor system menu uses an adaptive width');
 assert.ok(editorMenu.longest<=editorMenu.available+1,'the editor system menu shows complete system names');
 await page.getByRole('option').first().click();
 assert.equal(await page.locator('.system-log-editor-system').evaluate(node=>node.classList.contains('is-invalid')),false,'choosing a system clears the red state');
 assert.equal(await page.locator('.system-log-editor-error').isVisible(),false,'the system error clears after selection');
 await page.locator('.system-log-editor-heading').fill('Long inspection report for this plant');
 await page.locator('.system-log-editor-textarea').fill('Manual verification completed successfully. The inverter and battery were checked across multiple operating states, communication remained stable, all measured values stayed within the expected range, and no additional corrective action was required after the inspection.');
 const editorLayout=await page.evaluate(()=>{
  const pane=document.querySelector('.system-log-editor-pane');
  const form=document.querySelector('.system-log-editor-form');
  const documentCard=document.querySelector('.system-log-editor-document').getBoundingClientRect();
  const actions=document.querySelector('.system-log-editor-actions').getBoundingClientRect();
  const frame=document.querySelector('.plant-system-log-modal .plants-device-dialog-frame').getBoundingClientRect();
  const actionButtons=[...document.querySelectorAll('.system-log-editor-actions .wd-button')].map(node=>node.getBoundingClientRect());
  const actionGroupLeft=Math.min(...actionButtons.map(box=>box.left));
  const actionGroupRight=Math.max(...actionButtons.map(box=>box.right));
  const actionButtonTop=Math.min(...actionButtons.map(box=>box.top));
  const actionButtonBottom=Math.max(...actionButtons.map(box=>box.bottom));
  const actionsStyle=getComputedStyle(document.querySelector('.system-log-editor-actions'));
  return {
   paneOverflowX:getComputedStyle(pane).overflowX,
   actionsBelowDocument:actions.top>=documentCard.bottom-1,
   actionCenterDelta:Math.abs((actionGroupLeft+actionGroupRight)/2-(actions.left+actions.width/2)),
   actionsLeftDelta:Math.abs(actions.left-frame.left),
   actionsRightDelta:Math.abs(actions.right-frame.right),
   dividerWidth:actionsStyle.borderTopWidth,
   actionTopGap:actionButtonTop-actions.top,
   bottomInset:frame.bottom-actionButtonBottom,
   paneOverflowY:getComputedStyle(pane).overflowY,
  };
 });
 assert.equal(editorLayout.paneOverflowX,'visible','the editor pane leaves room for the Back to logs glass shadow');
 assert.equal(editorLayout.actionsBelowDocument,true,'Create and Cancel actions sit below the log editor');
 assert.ok(editorLayout.actionCenterDelta<1,'Create and Cancel actions are centered');
 assert.equal(editorLayout.dividerWidth,'1px','the action separator spans the editor width');
 assert.ok(editorLayout.actionsLeftDelta<1&&editorLayout.actionsRightDelta<1,'the shared action bar reaches both modal edges');
 assert.ok(editorLayout.actionTopGap>=16&&editorLayout.actionTopGap<=17,'the editor footer keeps the shared Add device top inset');
 assert.ok(editorLayout.bottomInset>=15&&editorLayout.bottomInset<=17,'the editor footer keeps the shared Add device bottom inset');
 assert.equal(editorLayout.paneOverflowY,'visible','the editor pane does not clip the Back to logs shadow');
 await page.getByRole('button',{name:'Create log'}).click();
 await page.waitForFunction(()=>!document.querySelector('.system-log-list-pane')?.hidden
  && [...document.querySelectorAll('.system-log-message')]
   .some(node=>node.textContent.includes('Manual verification completed successfully.')));
 const createdRow=page.locator('.system-log-row.is-manual').filter({hasText:'Long inspection report for this plant'}).first();
 assert.equal(
  (await createdRow.locator('.system-log-message').textContent()).trim(),
  'Manual verification completed successfully. The inverter and battery were checked across multiple operating states, communication remained stable, all measured values stayed within the expected range, and no additional corrective action was required after the inspection.',
  'a new manual log is prepended after a successful create',
 );
 const manualAlignment=await createdRow.evaluate(row=>{
  const time=row.querySelector('.system-log-time').getBoundingClientRect();
  const title=row.querySelector('.system-log-manual-title').getBoundingClientRect();
  const body=row.querySelector('.system-log-message');
  return {
   topDelta:Math.abs(title.top-time.top),
   gap:getComputedStyle(row.querySelector('.system-log-manual-copy')).rowGap,
   bodyMargin:getComputedStyle(body).marginTop,
  };
 });
 assert.ok(manualAlignment.topDelta<2,'manual title starts on the same top line as the time column');
 assert.deepEqual([manualAlignment.gap,manualAlignment.bodyMargin],['1px','0px'],'manual title and body use the compact shared spacing');
 await page.waitForFunction(()=>[...document.querySelectorAll('.system-log-row.is-manual')]
  .some(row=>row.textContent.includes('Long inspection report for this plant')
   && row.querySelector('.system-log-expand')?.hidden===false));
 await createdRow.click();
 assert.equal(
  await createdRow.locator('.system-log-manual-copy').evaluate(node=>node.classList.contains('is-expanded')),
  true,
  'clicking a long manual log expands its title and body in place',
 );
 assert.equal(new URL(page.url()).searchParams.has('logId'),false,'manual rows no longer open a secondary detail page');
 assert.equal(await page.locator('.system-log-detail-pane').isVisible(),false,'inline expansion does not show the secondary detail pane');

 await createdRow.hover();
 await page.waitForTimeout(320);
 const rowOptions=createdRow.locator('.system-log-row-options');
 assert.equal(await rowOptions.evaluate(button=>getComputedStyle(button).opacity),'1','hover exposes the glass options button');
 assert.deepEqual(
  await rowOptions.evaluate(button=>{
   const box=button.getBoundingClientRect();
   return [Math.round(box.width),Math.round(box.height)];
  }),
  [36,36],
  'the row options button matches the shared 36px button size',
 );
 await rowOptions.click();
 assert.deepEqual(
  await page.getByRole('menuitem').allTextContents(),
  ['Edit','Delete'],
  'manual log options provide edit and delete',
 );
 await page.getByRole('menuitem',{name:'Edit'}).click();
 assert.equal(await page.locator('.system-log-editor-heading').inputValue(),'Long inspection report for this plant');
 assert.match(await page.locator('.system-log-editor-textarea').inputValue(),/Manual verification completed successfully/);
 await page.locator('.system-log-editor-heading').fill('Updated inspection report');
 await page.locator('.system-log-editor-head .system-log-back').click();
 const discardDialog=page.locator('.plants-device-dialog--confirm');
 await discardDialog.waitFor({state:'visible'});
 await discardDialog.getByRole('button',{name:'Stay'}).click();
 await page.waitForFunction(()=>!document.querySelector('.plants-device-dialog--confirm'));
 assert.equal(await page.locator('.system-log-editor-pane').isVisible(),true,'Stay keeps the unsaved system log editor open');
 await page.locator('.plant-system-log-modal .plants-device-dialog-close').click();
 await page.locator('.plants-device-dialog--confirm').waitFor({state:'visible'});
 await page.locator('.plants-device-dialog--confirm').getByRole('button',{name:'Stay'}).click();
 await page.waitForFunction(()=>!document.querySelector('.plants-device-dialog--confirm'));
 assert.equal(await page.locator('.system-log-editor-pane').isVisible(),true,'the Modal close button also guards unsaved content');
 await page.locator('.system-log-editor-textarea').fill('Updated content from the inline edit flow.');
 await page.getByRole('button',{name:'Save changes'}).click();
 await page.waitForFunction(()=>[...document.querySelectorAll('.system-log-manual-title')]
  .some(node=>node.textContent==='Updated inspection report'));
 const updatedRow=page.locator('.system-log-row.is-manual').filter({hasText:'Updated inspection report'}).first();
 await updatedRow.hover();
 await page.waitForTimeout(320);
 await updatedRow.locator('.system-log-row-options').click();
 await page.getByRole('menuitem',{name:'Delete'}).click();
 await page.locator('.plants-device-dialog--confirm').waitFor({state:'visible'});
 await page.locator('.plants-device-dialog--confirm').getByRole('button',{name:'Delete'}).click();
 await page.waitForFunction(()=>![...document.querySelectorAll('.system-log-manual-title')]
  .some(node=>node.textContent==='Updated inspection report'));

 await page.setViewportSize({width:520,height:1000});
 await settle(page);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0,'the log modal has no horizontal page overflow');
 assert.ok(
  await page.locator('.system-log-row').first().evaluate(row=>
   getComputedStyle(row).gridTemplateColumns.split(' ').length===2
  ),
  'narrow layouts use stacked log records',
 );
 await page.setViewportSize({width:1402,height:1261});
 await settle(page);

 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>!document.querySelector('.plant-system-log-modal')&&location.pathname==='/plants/p02');
 assert.equal(await page.locator('.plant-overview').isVisible(),true,'closing the log modal returns to the Overview');

 await page.goto(`${origin}/plants/p04/logs?glass=figma`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
 await page.locator('.plant-system-log-modal').waitFor();
 await settle(page);
 await page.locator('.system-log-add').click();
 assert.equal(
  (await page.locator('.system-log-editor-system .wd-select-value').textContent()).trim(),
  'iStorage-G3 · Battery',
  'a plant with one device preselects that device when creating a log',
 );
 assert.equal(
  await page.locator('.system-log-editor-system').evaluate(node=>node.classList.contains('is-invalid')),
  false,
  'the automatically selected single device does not enter the invalid state',
 );

 assert.deepEqual(errors,[],'the System log page raises no page or asset errors');
 console.log(JSON.stringify({
  ok:true,
  route:'/plants/p02/logs',
  pageSize:50,
  pages:3,
  filters:['system','category','time','search'],
  pagination:['previous','next','jump'],
  create:'manual system log',
  detail:'manual input',
  errors,
 },null,2));
 await browser.close();
})().catch(error=>{
 console.error(error);
 process.exit(1);
});
