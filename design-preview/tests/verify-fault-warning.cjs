const {chromium,launchOptions,previewURL}=require('./runtime.cjs');
const assert=require('node:assert/strict');

const origin=new URL(previewURL).origin;
const settle=page=>page.evaluate(()=>Promise.all(document.getAnimations()
 .filter(animation=>animation.effect?.getComputedTiming().iterations!==Infinity)
 .map(animation=>animation.finished.catch(()=>{}))));

(async()=>{
 const browser=await chromium.launch({...launchOptions,headless:true});
 const page=await browser.newPage({viewport:{width:1757,height:1261}});
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('response',response=>{
  if(response.status()>=400)errors.push(`${response.status()} ${response.url()}`);
 });

 await page.goto(`${origin}/plants/p25?device=inverter&glass=figma`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
 await settle(page);
 assert.equal(await page.locator('.plant-overview-faults .plant-overview-ops-count').textContent(),'5 alerts');
 assert.deepEqual(
  await page.locator('.plant-overview-faults .plant-overview-row-title').allTextContents(),
  ['Grid connection fault','DC link voltage warning','Battery charge current fault','Address conflict warning','Heater over-temperature fault'],
  'the Overview card and detail page use the same ongoing event source'
 );
 assert.equal(await page.locator('.plant-overview-fault-row .plants-icon').count(),0,'active overview fault rows do not repeat the type icon');
 assert.equal(await page.locator('.plant-overview-fault-row .plant-overview-row-meta').count(),0,'the live Overview fault rows do not repeat the system name');
 assert.equal(await page.locator('.plant-overview-faults .fault-warning-code-kind').count(),0,'overview badges omit the F/W letters');
 assert.deepEqual(await page.locator('.plant-overview-faults .fault-warning-code').allTextContents(),['8596','3172','6241','1855','7732']);
 const overviewFaultHeader=await page.locator('.plant-overview-faults').evaluate(card=>{
  const title=card.querySelector('.plant-overview-ops-label').getBoundingClientRect();
  const count=card.querySelector('.plant-overview-ops-count').getBoundingClientRect();
  return {
   countRightGap:card.getBoundingClientRect().right-count.right,
   countAfterTitle:count.left-title.right
  };
 });
 assert.ok(overviewFaultHeader.countRightGap<17,'the alert count sits at the right edge of the card header');
 assert.ok(overviewFaultHeader.countAfterTitle>20,'the alert count is separated from the card title');
 assert.equal(
  await page.locator('.plant-overview-fault-row').evaluateAll(rows=>rows.every(row=>{
   const title=row.querySelector('.plant-overview-row-title').getBoundingClientRect();
   const badge=row.querySelector('.fault-warning-code-badge').getBoundingClientRect();
   return Math.abs(badge.top-title.top)<1;
  })),
  true,
  'overview badges align with their event titles'
 );
 assert.deepEqual(
  await page.locator('.plant-overview-fault-body').evaluate(body=>{
   const viewport=body.querySelector('.plant-overview-fault-viewport');
   const card=body.closest('.plant-overview-faults');
   return {
    track:body.querySelectorAll(':scope > .wd-scroll-feedback').length,
    overflow:getComputedStyle(viewport).overflowY,
    mask:getComputedStyle(body).maskImage,
    overflowClass:card.classList.contains('has-error-overflow')
   };
  }),
  {track:0,overflow:'hidden',mask:'linear-gradient(rgb(0, 0, 0) 0px, rgb(0, 0, 0) calc(100% - 26px), rgba(0, 0, 0, 0) 100%)',overflowClass:true},
  'the Overview fault card clips and fades overflow without a scroll rail'
 );
 const operationsLayout=await page.locator('.plant-overview-operations').evaluate(rail=>{
  const cards=[...rail.querySelectorAll('.plant-overview-ops-section')];
  const heights=cards.map(card=>card.getBoundingClientRect().height);
  return {
   heights,
   railHeight:rail.getBoundingClientRect().height,
   gap:Number.parseFloat(getComputedStyle(rail).rowGap),
   display:getComputedStyle(rail).display
  };
 });
 assert.equal(operationsLayout.display,'flex','the Operations rail uses content-driven flex sizing');
 assert.ok(Math.abs(operationsLayout.heights.reduce((sum,value)=>sum+value,0)+operationsLayout.gap*2-operationsLayout.railHeight)<1,'the three Operations cards fill the rail while preserving two gaps');
 assert.ok(Math.max(...operationsLayout.heights)-Math.min(...operationsLayout.heights)>1,'the Operations cards are no longer forced to equal heights');
 assert.ok(Math.abs(operationsLayout.heights[0]-operationsLayout.heights[1])<4,'many faults share the remaining height with the log card');
 const faultRhythm=await page.locator('.plant-overview-faults').evaluate(card=>{
  const content=card.querySelector('.plant-overview-fault-content');
  const rows=[...card.querySelectorAll('.plant-overview-fault-row')];
  const boxes=rows.map(row=>row.getBoundingClientRect());
  const styles=rows.map(row=>getComputedStyle(row));
  return {
   contentGap:getComputedStyle(content).rowGap,
   spacing:boxes[1].top-boxes[0].bottom,
   heights:boxes.map(box=>box.height),
   verticalPadding:styles.map(style=>[style.paddingTop,style.paddingBottom])
  };
 });
 assert.equal(faultRhythm.contentGap,'0px','Overview fault rows add no extra column gap');
 assert.ok(Math.abs(faultRhythm.spacing)<0.5,'adjacent Overview fault rows meet directly');
 assert.equal(faultRhythm.heights.every(height=>Math.abs(height-30)<0.5),true,'Overview fault rows use the final 30px height');
 assert.equal(faultRhythm.verticalPadding.every(padding=>padding[0]==='0px'&&padding[1]==='0px'),true,'Overview fault rows have no vertical inset');
 const faultCardSizing=await page.locator('.plant-overview-faults').evaluate(card=>{
  const rail=card.parentElement;
  const count=card.querySelector('.plant-overview-ops-count');
  const content=card.querySelector('.plant-overview-fault-content');
  const rows=[...content.querySelectorAll('.plant-overview-fault-row')];
  const removed=rows.slice(2);
  const original={count:count.textContent,compact:card.classList.contains('is-compact'),alertCount:card.dataset.alertCount};
  for(const row of removed)row.remove();
  count.textContent='2 alerts';
  card.dataset.alertCount='2';
  card.classList.add('is-compact');
  const faultBox=card.getBoundingClientRect();
  const contentBox=content.getBoundingClientRect();
  const logBox=rail.querySelector('.plant-overview-log-section,.plant-overview-live-logs').getBoundingClientRect();
  const result={height:faultBox.height,bottomInset:faultBox.bottom-contentBox.bottom,logHeight:logBox.height};
  for(const row of removed)content.append(row);
  count.textContent=original.count;
  card.dataset.alertCount=original.alertCount;
  card.classList.toggle('is-compact',original.compact);
  return result;
 });
 assert.equal(await page.locator('.plant-overview-faults').getAttribute('data-alert-count'),'5','the Overview fault card exposes its live alert count');
 assert.equal(await page.locator('.plant-overview-faults').evaluate(card=>card.classList.contains('is-compact')),false,'many alerts keep the shared remaining-height layout');
 assert.ok(faultCardSizing.height>=80&&faultCardSizing.height<=117,'a two-alert Fault card contracts to its content height');
 assert.ok(Math.abs(faultCardSizing.bottomInset-10)<0.5,'the compact Fault card keeps 10px breathing room below its last row');
 assert.ok(faultCardSizing.logHeight>faultCardSizing.height+40,'the System log card receives the height released by a compact Fault card');

 const firstOverviewFault=page.locator('.plant-overview-fault-row').first();
 const firstOverviewFaultId=await firstOverviewFault.getAttribute('data-fault-id');
 await firstOverviewFault.hover();
 await settle(page);
 const faultHover=await page.locator('.plant-overview-faults').evaluate(card=>{
  const row=card.querySelector('.plant-overview-fault-row');
  const cardBox=card.getBoundingClientRect();
  const rowBox=row.getBoundingClientRect();
  const style=getComputedStyle(row);
  return {
   left:rowBox.left-cardBox.left,
   right:cardBox.right-rowBox.right,
   radius:style.borderRadius,
   background:style.backgroundColor
  };
 });
 assert.ok(Math.abs(faultHover.left)<1&&Math.abs(faultHover.right)<1,'the fault hover surface opens to both card edges');
 assert.equal(faultHover.radius,'0px','the full-width fault hover surface stays square');
 assert.notEqual(faultHover.background,'rgba(0, 0, 0, 0)','the fault hover surface remains visible');
 await firstOverviewFault.click();
 await page.waitForFunction(()=>location.pathname.endsWith('/faults'));
 await page.waitForFunction(id=>new URLSearchParams(location.search).get('faultId')===id,firstOverviewFaultId);
 await page.locator('.fault-warning-modal .fault-warning-detail').waitFor();
 await settle(page);
 assert.equal((await page.locator('.fault-warning-detail-event-number').textContent()).trim(),'Event 8596','a specific Overview fault opens its matching detail');
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
 await page.locator('.fault-warning-modal .fault-warning-detail').waitFor();
 await settle(page);
 assert.equal(new URL(page.url()).searchParams.get('faultId'),firstOverviewFaultId,'refresh restores the directly opened fault');
 assert.equal((await page.locator('.fault-warning-detail-event-number').textContent()).trim(),'Event 8596');
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>location.pathname==='/plants/p25'&&!new URLSearchParams(location.search).has('faultId'));
 await page.locator('.plant-overview-faults').waitFor();

 await page.locator('.plant-overview-faults .plant-overview-ops-head').click();
 await page.waitForFunction(()=>location.pathname.endsWith('/faults'));
 await page.waitForFunction(()=>document.querySelector('.fault-warning-modal .fault-warning-view.is-dialog'));
 await settle(page);

 assert.equal(await page.locator('.fault-warning-modal .fault-warning-view.is-dialog').isVisible(),true);
 assert.deepEqual(
  await page.locator('.plants-detail .wd-page-breadcrumb-item').evaluateAll(items=>items.map(item=>item.textContent.trim())),
  ['Plants','Wärmeverbund Nord'],
  'the underlying Overview remains mounted while Fault & warning opens over it'
 );
 assert.equal(await page.locator('.plants-device-dialog.fault-warning-modal').isVisible(),true);
 assert.equal(await page.locator('.plants-device-dialog.fault-warning-modal').getAttribute('role'),'dialog');
 assert.equal(await page.locator('.plants-device-dialog.fault-warning-modal').getAttribute('aria-modal'),'true');
 assert.equal((await page.locator('.fault-warning-modal .plants-device-dialog-title').textContent()).trim(),'Fault & warning');
 assert.equal(await page.locator('.fault-warning-modal .plants-device-dialog-title-icon').count(),1,'the modal title uses the shared semantic icon plate');
 assert.equal(await page.locator('.fault-warning-modal .fault-warning-page-header,.fault-warning-modal .fault-warning-title').count(),0,'the page-only title header is not duplicated inside the modal');
 assert.equal((await page.locator('.plant-overview').textContent()).includes('Fault & warning'),true,'the Overview stays behind the route-backed modal');
 assert.deepEqual(
  await page.evaluate(()=>({
   path:location.pathname,
   device:new URLSearchParams(location.search).get('device'),
   glass:new URLSearchParams(location.search).get('glass')
  })),
  {path:'/plants/p25/faults',device:'inverter',glass:'figma'},
  'opening the modal keeps the canonical Fault URL and Overview query context'
 );
 assert.equal((await page.locator('.fault-warning-system-filter').textContent()).trim(),'All systems');

 const eventCodes=await page.locator('.fault-warning-event .fault-warning-code').allTextContents();
 assert.equal(eventCodes.length,10,'every event exposes its type code badge');
 assert.equal(eventCodes.every(code=>/^\d{4}$/.test(code)),true,'every event code is four digits');
 assert.equal(await page.locator('.fault-warning-event .fault-warning-code-kind').count(),0,'event badges do not add F/W letter prefixes');
 assert.equal(await page.locator('.fault-warning-event[data-status="ongoing"]').count(),5);
 assert.equal(await page.locator('.fault-warning-event[data-status="closed"]').count(),5);
 const initialOngoing=page.locator('.fault-warning-event[data-status="ongoing"]').first();
 assert.equal(
  await initialOngoing.getAttribute('aria-current'),
  'true',
  'the first ongoing event is selected by default'
 );
 assert.equal(
  await page.locator('.fault-warning-detail').getAttribute('data-event-id'),
  await initialOngoing.getAttribute('data-event-id'),
  'the default detail belongs to the first ongoing event'
 );
 const faultRail=page.locator('.fault-warning-list-body > .wd-scroll-feedback');
 assert.equal(await faultRail.getAttribute('data-rail-placement'),'outside','the Fault list rail uses the shared outer-slot placement');
 assert.equal(await faultRail.evaluate(rail=>getComputedStyle(rail).right),'-14px','the shared 10px lane plus 4px gutter clears the event cards');
 assert.equal(
  await page.locator('.fault-warning-list-body').evaluate(host=>{
   const body=host.getBoundingClientRect();
   const track=host.querySelector(':scope > .wd-scroll-feedback');
   const rail=track.getBoundingClientRect();
   return track.hidden||rail.left>=body.right+3.5;
  }),
  true,
  'the scroll rail occupies the column gutter without covering the list content'
 );
 assert.deepEqual(
  await page.locator('.fault-warning-event').evaluateAll(rows=>rows.map(row=>row.dataset.status)),
  ['ongoing','ongoing','ongoing','ongoing','ongoing','closed','closed','closed','closed','closed'],
  'ongoing events are listed before closed events'
 );
 assert.deepEqual(
  await page.locator('.fault-warning-event[data-status="closed"] .fault-warning-event-title').allTextContents(),
  ['Address conflict fault','Ambient temperature warning','Battery communication warning','Battery cell imbalance fault','Heater relay response warning'],
  'closed events are newest first across month groups'
 );
 assert.deepEqual(
  await page.locator('.fault-warning-month-label').allTextContents(),
  ['Nov 2026','Oct 2026','Sep 2026','Aug 2026']
 );
 const monthToggles=page.locator('.fault-warning-month-toggle');
 assert.deepEqual(
  await monthToggles.evaluateAll(toggles=>toggles.map(toggle=>toggle.getAttribute('aria-expanded'))),
  ['false','false','false','false'],
  'all closed months start collapsed'
 );
 await page.locator('.fault-warning-event').first().focus();
 await page.keyboard.press('ArrowDown');
 assert.equal(await page.locator('.fault-warning-event').nth(1).evaluate(node=>node===document.activeElement),true);
 await page.keyboard.press('ArrowDown');
 assert.equal(await page.locator('.fault-warning-event').nth(2).evaluate(node=>node===document.activeElement),true);
 await page.keyboard.press('ArrowDown');
 assert.equal(await page.locator('.fault-warning-event').nth(3).evaluate(node=>node===document.activeElement),true);
 await page.keyboard.press('ArrowDown');
 assert.equal(await page.locator('.fault-warning-event').nth(4).evaluate(node=>node===document.activeElement),true);
 await page.keyboard.press('ArrowDown');
 assert.equal(await page.locator('.fault-warning-month-toggle').first().evaluate(node=>node===document.activeElement),true,'arrow navigation moves from the last visible event to the first folded month');
 assert.equal(await page.locator('.fault-warning-event').nth(5).evaluate(node=>node===document.activeElement),false,'folded events never receive keyboard focus');
 const november=page.locator('.fault-warning-month-toggle').filter({hasText:'Nov 2026'});
 const monthChevron=november.locator('.fault-warning-month-chevron');
 assert.equal(await monthChevron.evaluate(icon=>icon.classList.contains('wd-disclosure-glyph')),true,'the chevron uses the shared disclosure animation contract');
 const arrowStyle=await monthChevron.evaluate(icon=>({
  property:getComputedStyle(icon).transitionProperty,
  duration:getComputedStyle(icon).transitionDuration,
  before:getComputedStyle(icon).transform
 }));
 assert.match(arrowStyle.property,/transform/);
 assert.notEqual(arrowStyle.duration,'0s');
 assert.equal(arrowStyle.before,'matrix(1, 0, 0, 1, 0, 0)','the collapsed month arrow points right');
 await november.click();
 await settle(page);
 assert.equal(await november.getAttribute('aria-expanded'),'true');
 assert.equal(
  await monthChevron.evaluate(icon=>getComputedStyle(icon).transform),
  'matrix(0, 1, -1, 0, 0, 0)',
  'the expanded month arrow points down'
 );
 assert.equal(await page.locator('.fault-warning-event').filter({hasText:'Address conflict fault'}).isVisible(),true);
 await page.mouse.move(0,0);
 await page.evaluate(()=>document.activeElement?.blur());
 await settle(page);
 assert.equal(await page.locator('.fault-warning-view .fault-warning-code-badge.is-red').count()>0,true);
 assert.equal(await page.locator('.fault-warning-view .fault-warning-code-badge.is-orange').count()>0,true);
 assert.equal(await page.locator('.fault-warning-group-icon').count(),2,'status groups carry a readable semantic icon');
 assert.deepEqual(
  await page.locator('.fault-warning-group-icon').evaluateAll(icons=>icons.map(icon=>{
   const style=getComputedStyle(icon);
   return [style.width,style.height];
  })),
  [['13px','13px'],['11px','11px']],
  'the closed full-disc glyph uses a smaller box so both group icons read at the same optical size'
 );
 assert.equal(await page.locator('.fault-warning-event .fault-warning-code-badge').count(),10,'every list row has one event type and code badge');
 assert.equal(await page.locator('.fault-warning-event .fault-warning-event-device .fault-warning-inline-icon').count(),10,'every list row uses one device icon');
 assert.equal(await page.locator('.fault-warning-event .fault-warning-event-time .fault-warning-inline-icon').count(),10,'every list row uses one clock icon');
 assert.equal(await page.locator('.fault-warning-event-summary').count(),0,'list rows do not repeat the detailed summary');
 assert.equal(await page.locator('.fault-warning-event-device').count(),10,'list rows retain the compact device identity from the reference');
 assert.equal(await page.locator('.fault-warning-event-time').count(),10,'every list row uses one combined time line');
 assert.equal((await page.locator('.fault-warning-event-time').first().textContent()).replace(/\s+/g,' ').trim(),'2026/11/26 03:31');
 assert.equal(await page.locator('.fault-warning-event-time-label').count(),0,'list times do not repeat Started or End labels');
 assert.equal(
  await page.locator('.fault-warning-event .fault-warning-inline-icon').evaluateAll(icons=>icons.every(icon=>icon.style.getPropertyValue('--icon-mask').includes('/masks/'))),
  true,
  'list device and time icons use opaque masks on their first render'
 );
 assert.deepEqual(
  await page.locator('.fault-warning-event').first().evaluate(row=>getComputedStyle(row.querySelector('.fault-warning-event-time')).color),
  await page.locator('.fault-warning-event').first().evaluate(row=>getComputedStyle(row.querySelector('.fault-warning-event-device')).color),
  'time text uses the same colour as the device identity'
 );
 assert.equal(await page.locator('.fault-warning-group-count').count(),0,'status headings do not duplicate item counts');
 assert.equal(
  await page.locator('.fault-warning-group.is-ongoing').evaluate(group=>{
   const probe=document.createElement('span');
   probe.style.color='var(--wd-label-secondary)';
   group.append(probe);
   const matches=getComputedStyle(group.querySelector('.fault-warning-group-label')).color===getComputedStyle(probe).color;
   probe.remove();
   return matches;
  }),
  true,
  'the Ongoing heading uses the dark neutral label colour'
 );
 assert.equal(await page.locator('.fault-warning-event-card').count(),5,'ongoing events and each month use one grouped card');
 assert.equal(
  await page.locator('.fault-warning-event-card.wd-discussion-card').count(),
  5,
  'every grouped list card reuses the Service Ticket discussion-card material'
 );
 assert.equal(
  await page.locator('.fault-warning-detail.wd-discussion-card').count(),
  1,
  'the detail surface reuses the Service Ticket discussion-card material'
 );
 assert.equal(
  await page.locator('.fault-warning-event[data-status="closed"]').evaluateAll(rows=>rows.every(row=>row.querySelectorAll('.fault-warning-event-time .fault-warning-time').length===2)),
  true,
  'every closed event combines start and end times on one line'
 );
 assert.deepEqual(
  await page.locator('.fault-warning-event').first().evaluate(row=>{
   const style=getComputedStyle(row);
   return [style.paddingTop,style.paddingRight,style.paddingBottom,style.paddingLeft];
  }),
  ['12px','18px','13px','18px'],
  'event rows use the larger internal padding'
 );
 assert.deepEqual(
   await page.locator('.fault-warning-group-title').first().evaluate(title=>{
    const style=getComputedStyle(title);
    return {marginBottom:style.marginBottom,paddingLeft:style.paddingLeft,paddingRight:style.paddingRight};
   }),
   {marginBottom:'8px',paddingLeft:'18px',paddingRight:'18px'},
   'the group title keeps a tight gap and aligns with the card inner rhythm'
 );
 assert.equal(
  await page.locator('.fault-warning-month-toggle').first().evaluate(row=>getComputedStyle(row).paddingLeft),
  '18px',
  'month rows and event rows share the same horizontal inset'
 );
 assert.equal(
  await page.locator('.fault-warning-filter').evaluate(filter=>getComputedStyle(filter).paddingBottom),
  '20px',
  'the system filter keeps generous space before the Ongoing group'
 );
 assert.equal(
  await page.locator('.fault-warning-month').nth(1).evaluate(card=>getComputedStyle(card).marginTop),
  '8px',
  'adjacent month cards keep a visible gap'
 );
 assert.equal(
  await page.locator('.fault-warning-group.is-closed').evaluate(group=>getComputedStyle(group).marginTop),
  '26px',
  'the Ongoing and Closed groups keep clear separation'
 );
 assert.deepEqual(
  await page.locator('.fault-warning-view .fault-warning-code-badge').first().evaluate(badge=>{
   const style=getComputedStyle(badge);
   const code=getComputedStyle(badge.querySelector('.fault-warning-code'));
   return {gap:style.gap,size:code.fontSize,weight:code.fontWeight,family:code.fontFamily};
  }),
  {gap:'2px',size:'11px',weight:'510',family:'"SF Pro", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'},
  'the code badge uses tighter icon spacing and one lighter weight step'
 );
 assert.equal(
  /mono|consolas/i.test((await page.locator('.fault-warning-view .fault-warning-code-badge .fault-warning-code').first().evaluate(code=>getComputedStyle(code).fontFamily))),
  false,
  'event codes use the same non-monospace interface font as surrounding UI'
 );
 assert.deepEqual(
  await page.locator('.fault-warning-event-title').first().evaluate(title=>{
   const style=getComputedStyle(title);
   return [style.fontSize,style.fontWeight];
  }),
  ['15px','510'],
  'list event titles stay one step above supporting metadata without becoming too heavy'
 );
 const visualHierarchy=await page.evaluate(()=>{
  const dialog=document.querySelector('.plants-device-dialog.fault-warning-modal').getBoundingClientRect();
  const list=document.querySelector('.fault-warning-list-pane').getBoundingClientRect();
  const detail=document.querySelector('.fault-warning-detail-pane').getBoundingClientRect();
  const root=document.querySelector('.fault-warning-view').getBoundingClientRect();
  const workspace=document.querySelector('.fault-warning-workspace').getBoundingClientRect();
  const filter=document.querySelector('.fault-warning-system-filter').getBoundingClientRect();
  const filterText=document.querySelector('.fault-warning-system-filter .wd-select-value').getBoundingClientRect();
  const eventCard=document.querySelector('.fault-warning-event-card').getBoundingClientRect();
  const detailRect=document.querySelector('.fault-warning-detail').getBoundingClientRect();
  const closeButton=document.querySelector('.fault-warning-modal .plants-device-dialog-close').getBoundingClientRect();
  const firstTitle=document.querySelector('.fault-warning-event-title');
  const firstDevice=document.querySelector('.fault-warning-event-device');
  const month=getComputedStyle(document.querySelector('.fault-warning-month-toggle'));
  const monthCard=getComputedStyle(document.querySelector('.fault-warning-month.fault-warning-event-card'));
  const detailSection=getComputedStyle(document.querySelector('.fault-warning-detail-section'));
  const detailCard=getComputedStyle(document.querySelector('.fault-warning-detail'));
  const groupCard=getComputedStyle(document.querySelector('.fault-warning-event-card'));
  return {
   topDelta:Math.abs(list.top-detail.top),
   listRight:list.right,
   detailLeft:detail.left,
   rootHeight:root.height,
   rootWidth:root.width,
   dialogHeight:dialog.height,
   dialogWidth:dialog.width,
   dialogCentered:Math.abs((window.innerWidth/2)-(dialog.left+dialog.width/2)),
   workspaceWidth:workspace.width,
   workspaceHeight:workspace.height,
   filterLeft:filter.left,
   filterTextLeft:filterText.left,
   eventLeft:eventCard.left,
   eventContentLeft:firstTitle.getBoundingClientRect().left,
   eventRight:eventCard.right,
   filterRight:filter.right,
   filterWidth:filter.width,
   eventWidth:eventCard.width,
   detailTopGap:detailRect.top-detail.top,
   detailBottomGap:detail.bottom-detailRect.bottom,
   detailRightGap:dialog.right-detailRect.right,
   closeRightGap:dialog.right-closeButton.right,
   rootBottomGap:dialog.bottom-root.bottom,
   workspaceBottomGap:dialog.bottom-workspace.bottom,
   listBottomGap:dialog.bottom-list.bottom,
   detailHeight:detailRect.height,
   detailViewportHeight:document.querySelector('.fault-warning-detail-body').getBoundingClientRect().height,
   detailGap:detailCard.gap,
   titlePrecedesDevice:Boolean(firstTitle.compareDocumentPosition(firstDevice)&Node.DOCUMENT_POSITION_FOLLOWING),
   monthBackground:month.backgroundColor,
   monthCardBackground:monthCard.backgroundColor,
   monthBorder:[month.borderTopWidth,month.borderRightWidth,month.borderBottomWidth,month.borderLeftWidth],
   monthShadow:month.boxShadow,
   detailBackground:detailCard.backgroundColor,
   groupBackground:groupCard.backgroundColor,
   detailShadow:detailCard.boxShadow,
   groupShadow:groupCard.boxShadow,
   detailBorder:[detailCard.borderTopWidth,detailCard.borderRightWidth,detailCard.borderBottomWidth,detailCard.borderLeftWidth],
   detailSectionBorder:[detailSection.borderTopWidth,detailSection.borderRightWidth,detailSection.borderBottomWidth,detailSection.borderLeftWidth]
  };
 });
 assert.ok(visualHierarchy.topDelta<1,'the event navigator and detail start on the same horizontal line');
 assert.ok(visualHierarchy.listRight<=visualHierarchy.detailLeft+1,'the list and detail use adjacent columns');
 assert.ok(Math.abs(visualHierarchy.dialogWidth-1364)<1,'the desktop dialog preserves the 1320px Fault workspace plus equal 22px insets');
 assert.ok(Math.abs(visualHierarchy.dialogHeight-900)<1,'the desktop dialog uses the tall Fault workspace size');
 assert.ok(visualHierarchy.dialogCentered<1,'the route-backed Fault dialog is centered in the viewport');
 assert.ok(Math.abs(visualHierarchy.rootWidth-visualHierarchy.dialogWidth)<1,'the dialog content root fills the modal width');
 assert.ok(visualHierarchy.workspaceWidth<=1320.5,'the desktop Fault workspace remains capped to 1320px');
 assert.ok(Math.abs((visualHierarchy.rootWidth-visualHierarchy.workspaceWidth)-44)<1,'the modal keeps 22px content insets on both sides');
 assert.ok(visualHierarchy.rootHeight>=visualHierarchy.workspaceHeight,'the Fault root contains its workspace inside the modal frame');
 assert.ok(Math.abs(visualHierarchy.filterLeft-visualHierarchy.eventLeft)<1,'the system filter aligns with the event-card outer edge');
 assert.ok(Math.abs(visualHierarchy.filterWidth-visualHierarchy.eventWidth)<1,'the system filter matches the event-card width');
 assert.ok(Math.abs(visualHierarchy.filterRight-visualHierarchy.eventRight)<1,'the system filter matches the event-card right edge');
 assert.ok(Math.abs(visualHierarchy.filterTextLeft-visualHierarchy.eventContentLeft)<1,'the system filter label aligns with the event-card text');
 assert.ok(visualHierarchy.detailTopGap<1,'the detail card starts flush with the detail pane top');
 assert.ok(Math.abs(visualHierarchy.detailBottomGap-22)<1,'the detail card bottom inset matches the close-button margin');
 assert.ok(Math.abs(visualHierarchy.closeRightGap-22)<1,'the close button keeps the shared 22px dialog inset');
 assert.ok(Math.abs(visualHierarchy.detailRightGap-visualHierarchy.closeRightGap)<1,'the detail card right edge aligns with the close-button margin');
 assert.ok(visualHierarchy.rootBottomGap<1,'the Fault content root fills the dialog to its bottom edge');
 assert.ok(visualHierarchy.workspaceBottomGap<1,'the list and detail workspace fills the dialog height');
 assert.ok(visualHierarchy.listBottomGap<1,'the left list fills the dialog height');
 assert.ok(visualHierarchy.detailHeight>=visualHierarchy.detailViewportHeight-1,'the detail card stretches to fill the content viewport');
 assert.equal(visualHierarchy.detailGap,'32px');
 assert.equal(visualHierarchy.titlePrecedesDevice,true,'the event title leads and the compact device identity follows');
 assert.equal(visualHierarchy.monthBackground,'rgba(0, 0, 0, 0)','the month row itself stays transparent inside its grouped card');
 assert.notEqual(visualHierarchy.monthCardBackground,'rgba(0, 0, 0, 0)','each month owns one restrained grouped card');
 assert.deepEqual(visualHierarchy.monthBorder,['0px','0px','0px','0px']);
 assert.equal(visualHierarchy.monthShadow,'none');
 assert.notEqual(visualHierarchy.detailBackground,'rgba(0, 0, 0, 0)','the event detail owns one restrained content surface');
 assert.equal(visualHierarchy.detailBackground,visualHierarchy.groupBackground,'the detail card and left event cards share one surface');
 assert.equal(visualHierarchy.detailShadow,visualHierarchy.groupShadow,'the detail and grouped cards share the same depth treatment');
 assert.deepEqual(visualHierarchy.detailBorder,['0px','0px','0px','0px']);
 assert.deepEqual(visualHierarchy.detailSectionBorder,['0px','0px','0px','0px']);
 assert.equal(await page.locator('.fault-warning-card').count(),0,'the page is not wrapped in a compact outer card');
 assert.match(
  await page.locator('.fault-warning-view.is-dialog .fault-warning-list-body').evaluate(body=>getComputedStyle(body).maskImage),
  /linear-gradient/,
  'the list bottom dissolves into the modal glass highlight instead of exposing a hard content edge'
 );
 assert.deepEqual(
  await page.locator('.fault-warning-view.is-dialog').evaluate(view=>{
   const style=getComputedStyle(view);
   return [style.paddingTop,style.paddingRight,style.paddingBottom,style.paddingLeft];
  }),
  ['0px','22px','0px','22px'],
  'the modal owns the title header and the Fault content reaches the bottom edge'
 );
 assert.deepEqual(
  await page.locator('.fault-warning-detail').evaluate(card=>{
   const style=getComputedStyle(card);
   return [style.paddingTop,style.paddingRight,style.paddingBottom,style.paddingLeft];
  }),
  ['36px','40px','36px','40px'],
  'the detail card uses larger internal padding'
 );

 const selected=page.locator('.fault-warning-event.is-selected');
 assert.equal(await selected.count(),1,'one event owns the selected list state');
 assert.equal((await selected.locator('.fault-warning-code').textContent()).trim(),'8596');
 assert.equal((await page.locator('.fault-warning-detail-event-number').textContent()).trim(),'Event 8596');
 assert.equal(await page.locator('.fault-warning-detail-event-number').evaluate(title=>getComputedStyle(title).fontWeight),'590');
 assert.equal((await page.locator('.fault-warning-detail .fault-warning-type-label').textContent()).trim(),'Fault');
 assert.equal((await page.locator('.fault-warning-detail .fault-warning-status-label').textContent()).trim(),'Ongoing');
 assert.equal((await page.locator('.fault-warning-detail-title').textContent()).trim(),'Grid connection fault');
 assert.equal((await page.locator('.fault-warning-detail-summary').textContent()).trim(),'Wrong phase sequence');
 assert.deepEqual(
  await page.evaluate(()=>{
   const block=document.querySelector('.fault-warning-detail-title-block');
   const title=document.querySelector('.fault-warning-detail-title');
   const summary=document.querySelector('.fault-warning-detail-summary');
   return {
    blockWidth:getComputedStyle(block).borderLeftWidth,
    blockStyle:getComputedStyle(block).borderLeftStyle,
    blockPadding:getComputedStyle(block).paddingLeft,
    titleWidth:getComputedStyle(title).borderLeftWidth,
    summaryWidth:getComputedStyle(summary).borderLeftWidth
   };
  }),
  {blockWidth:'2px',blockStyle:'solid',blockPadding:'11px',titleWidth:'0px',summaryWidth:'0px'},
  'one continuous title accent rule spans both title and summary'
 );
 assert.deepEqual(
  await page.locator('.fault-warning-detail-label').allTextContents(),
  ['Device','Event type','Status','Started','Ended']
 );
 assert.equal(await page.locator('.fault-warning-detail-label .fault-warning-field-icon').count(),5,'every detail label pairs an icon with its text');
 const detailLabelStyles=await page.locator('.fault-warning-detail-label').evaluateAll(labels=>labels.map(label=>{
  const style=getComputedStyle(label);
  const icon=getComputedStyle(label.querySelector('.fault-warning-field-icon'));
  return {transform:style.textTransform,color:style.color,iconColor:icon.color};
 }));
 assert.equal(detailLabelStyles.every(item=>item.transform==='uppercase'),true,'all detail labels use uppercase text');
 assert.equal(new Set(detailLabelStyles.map(item=>item.color)).size,1,'all detail labels share one text colour');
 assert.equal(detailLabelStyles.every(item=>item.iconColor===item.color),true,'label icons inherit the unified label colour');
 assert.equal(
  await page.locator('.fault-warning-field-icon').evaluateAll(icons=>icons.every(icon=>icon.style.getPropertyValue('--icon-mask').includes('/masks/'))),
  true,
  'detail-label icons use opaque masks so their rendered colour matches the text'
 );
 const sectionLabelStyles=await page.locator('.fault-warning-detail-section-title').evaluateAll(titles=>titles.map(title=>{
  const style=getComputedStyle(title);
  return {transform:style.textTransform,color:style.color};
 }));
 assert.equal(sectionLabelStyles.every(item=>item.transform==='uppercase'),true);
 assert.equal(new Set(sectionLabelStyles.map(item=>item.color)).size,1);
 assert.equal((await page.locator('.fault-warning-detail-copy').textContent()).includes('abnormal phase sequence'),true);
 assert.equal(await page.locator('.fault-warning-measure').count(),3);
 assert.deepEqual(
  await page.locator('.fault-warning-detail-copy').evaluate(copy=>{
   const style=getComputedStyle(copy);
   return [style.fontSize,style.lineHeight];
  }),
  ['15px','22px'],
  'the explanation body is one step above the 14px detail values'
 );
 assert.deepEqual(
  await page.locator('.fault-warning-measures').evaluate(measures=>{
   const style=getComputedStyle(measures);
   return [style.fontSize,style.lineHeight];
  }),
  ['15px','22px'],
  'corrective measures match the explanation body size'
 );
 assert.equal(
  await page.locator('.fault-warning-detail-section').first().evaluate(body=>{
   const probe=document.createElement('span');
   probe.style.color='var(--wd-label-primary)';
   body.append(probe);
   const primary=getComputedStyle(probe).color;
   const explanation=getComputedStyle(body.querySelector('.fault-warning-detail-copy')).color;
   const measures=getComputedStyle(body.parentElement.querySelector('.fault-warning-measures')).color;
   probe.remove();
   return explanation===primary&&measures===primary;
  }),
  true,
  'explanation and corrective-measure copy both use the primary text colour'
 );
 assert.equal(
  await page.locator('.fault-warning-measure').first().evaluate(item=>getComputedStyle(item,'::marker').color===getComputedStyle(item).color),
  true,
  'measure numbers use the same colour as their body copy'
 );
 assert.match(await page.locator('.fault-warning-detail-field').nth(3).textContent(),/2026\/11\/26 03:31:20/);
 assert.match(await page.locator('.fault-warning-detail-field').nth(4).textContent(),/Not ended/);
 assert.equal(
  await page.locator('.fault-warning-detail-field').nth(4).evaluate(field=>{
   const placeholder=getComputedStyle(field.querySelector('.fault-warning-time.is-empty')).color;
   const label=getComputedStyle(field.querySelector('.fault-warning-detail-label')).color;
   return placeholder===label;
  }),
  true,
  'Not ended uses the same restrained colour as its field label'
 );
 const liveBars=page.locator('.fault-warning-status.is-ongoing .fault-warning-status-bar');
 assert.equal(await liveBars.count(),3,'the ongoing status uses a three-bar activity indicator');
 const statusIndicator=await page.locator('.fault-warning-status.is-ongoing .fault-warning-status-indicator').evaluate(indicator=>{
   const style=getComputedStyle(indicator);
   return [style.width,style.height,style.display,style.gap];
  });
 assert.deepEqual(statusIndicator,['16px','16px','flex','2px'],'the live activity icon keeps a compact 16px footprint');
 const barStyle=await liveBars.first().evaluate(bar=>{
  const style=getComputedStyle(bar);
  return {
   width:style.width,
   height:style.height,
   name:style.animationName,
   iterations:style.animationIterationCount,
   duration:style.animationDuration,
   color:style.backgroundColor
  };
 });
 assert.deepEqual([barStyle.width,barStyle.height],['3px','12px']);
 assert.match(barStyle.name,/fault-warning-status-live/);
 assert.equal(barStyle.iterations,'infinite');
 assert.equal(barStyle.duration,'1.1s','the live-status rhythm is fast enough to read at a glance');
 assert.equal(
  await page.locator('.fault-warning-status.is-ongoing').evaluate(status=>getComputedStyle(status.querySelector('.fault-warning-status-bar')).backgroundColor===getComputedStyle(status.querySelector('.fault-warning-status-label')).color),
  true,
  'all live-status bars use the status text colour'
 );
 assert.equal(
  await page.locator('.fault-warning-status.is-ongoing').evaluate(status=>{
   const detail=status.closest('.fault-warning-detail');
   return getComputedStyle(status.querySelector('.fault-warning-status-label')).color===getComputedStyle(detail.querySelector('.fault-warning-type.is-red')).backgroundColor;
  }),
  true,
  'an ongoing Fault status matches the red event-type colour'
 );
 const closedTime=page.locator('.fault-warning-event[data-status="closed"] .fault-warning-event-time').first();
 const closedTimeText=(await closedTime.textContent()).replace(/\s+/g,' ').trim();
 assert.equal((closedTimeText.match(/2026\/11\/20/g)||[]).length,1,'same-day ranges do not repeat the date');
 assert.match(closedTimeText,/01:14/);
 assert.match(closedTimeText,/02:02/);
 const dividerStyle=await page.locator('.fault-warning-event[data-status="closed"]').nth(1).evaluate(row=>({
  selected:getComputedStyle(document.querySelector('.fault-warning-event.is-selected')).backgroundColor,
  divider:getComputedStyle(row).boxShadow
 }));
 assert.equal(dividerStyle.divider.includes(dividerStyle.selected),true,'group dividers use the selected-row fill colour');
 const closedRows=page.locator('#fault-month-content-2026-11 .fault-warning-event');
 await closedRows.first().hover();
 await settle(page);
 const firstHover=await page.evaluate(()=>{
  const rows=[...document.querySelectorAll('.fault-warning-event[data-status="closed"]')];
  const monthEvents=document.querySelector('.fault-warning-month-events');
  const hoverFill=getComputedStyle(rows[0]).backgroundColor;
  return {
   firstShadow:getComputedStyle(rows[0]).boxShadow,
   nextShadow:getComputedStyle(rows[1]).boxShadow,
   hoverFill,
   borderColor:getComputedStyle(monthEvents).borderTopColor
  };
 });
 assert.equal(firstHover.firstShadow,'none');
 assert.equal(firstHover.nextShadow,'none');
 assert.equal(firstHover.borderColor,firstHover.hoverFill,'hovering the first row recolours the group boundary');
 await closedRows.last().hover();
 await settle(page);
 assert.ok(
  await page.locator('.fault-warning-month').first().evaluate(card=>{
   const row=card.querySelector('.fault-warning-event:last-child').getBoundingClientRect();
   const box=card.getBoundingClientRect();
   return Math.abs(row.bottom-box.bottom)<1;
  }),
  'the last hovered row reaches the group-card bottom without a white strip'
 );

 const closedFault=page.locator('.fault-warning-event[data-status="closed"]').filter({hasText:'Address conflict fault'});
 await closedFault.click();
 await settle(page);
 assert.equal(await page.locator('.fault-warning-status.is-closed .fault-warning-status-indicator').count(),0,'closed status is text-only');
 assert.equal(await page.locator('.fault-warning-detail-field').nth(4).locator('.fault-warning-time.is-empty').count(),0);
 assert.equal(
  await page.locator('.fault-warning-detail-field').nth(4).evaluate(field=>{
   const probe=document.createElement('span');
   probe.style.color='var(--wd-label-primary)';
   field.append(probe);
   const matches=getComputedStyle(field.querySelector('.fault-warning-time')).color===getComputedStyle(probe).color;
   probe.remove();
   return matches;
  }),
  true,
  'a completed Ended timestamp uses the black primary text colour'
 );

 const warning=page.locator('.fault-warning-event').filter({hasText:'Address conflict warning'});
 await warning.click();
 await settle(page);
 assert.equal(await warning.getAttribute('aria-current'),'true');
 assert.equal((await page.locator('.fault-warning-detail-event-number').textContent()).trim(),'Event 1855');
 assert.match(await page.locator('.fault-warning-detail .fault-warning-device-name').textContent(),/^iHeater \| WSAUTSM382R224HTR$/);
 assert.equal((await page.locator('.fault-warning-detail-title').textContent()).trim(),'Address conflict warning');
 assert.equal(await page.locator('.fault-warning-measure').count(),3);
 assert.equal(await page.locator('.fault-warning-detail .fault-warning-type-label').first().textContent(),'Warning');
 assert.equal(
  await page.locator('.fault-warning-status.is-ongoing').evaluate(status=>{
   const detail=status.closest('.fault-warning-detail');
   return getComputedStyle(status.querySelector('.fault-warning-status-label')).color===getComputedStyle(detail.querySelector('.fault-warning-type.is-orange')).backgroundColor;
  }),
  true,
  'an ongoing Warning status matches the orange event-type colour'
 );
 assert.deepEqual(
  await page.locator('.fault-warning-detail .fault-warning-detail-field').evaluateAll(fields=>{
   const read=selector=>{
    const node=document.querySelector(selector);
    const style=getComputedStyle(node);
    return [style.fontFamily,style.fontSize,style.fontWeight,style.lineHeight];
   };
   return {
    device:read('.fault-warning-detail .fault-warning-device-name'),
    status:read('.fault-warning-detail .fault-warning-status-label'),
    started:read('.fault-warning-detail .fault-warning-detail-field:nth-of-type(4) .fault-warning-time'),
    ended:read('.fault-warning-detail .fault-warning-detail-field:nth-of-type(5) .fault-warning-time')
   };
  }),
  {
   device:['"SF Pro", system-ui, sans-serif','14px','510','20px'],
   status:['"SF Pro", system-ui, sans-serif','14px','510','20px'],
   started:['"SF Pro", system-ui, sans-serif','14px','510','20px'],
   ended:['"SF Pro", system-ui, sans-serif','14px','510','20px']
  },
  'all detail values use the same type style'
 );
 assert.match(
  await page.locator('.fault-warning-detail-section').last().locator('.fault-warning-section-icon').evaluate(node=>node.style.getPropertyValue('--icon-mask')),
  /check-circle\.svg/
 );
 assert.match(
  await page.locator('.fault-warning-group.is-closed .fault-warning-group-icon').evaluate(node=>node.style.getPropertyValue('--icon-mask')),
  /check-circle\.svg/
 );

 await november.click();
 await settle(page);
 assert.equal(await november.getAttribute('aria-expanded'),'false');
 assert.equal(await monthChevron.evaluate(icon=>getComputedStyle(icon).transform),arrowStyle.before);
 assert.equal(await page.locator('.fault-warning-event').filter({hasText:'Address conflict fault'}).isVisible(),false);
 await november.click();
 await settle(page);
 assert.equal(await page.locator('.fault-warning-event').filter({hasText:'Address conflict fault'}).isVisible(),true);

 const filterBox=await page.locator('.fault-warning-system-filter').boundingBox();
 await page.locator('.fault-warning-system-filter').click();
 assert.equal(await page.locator('.wd-select-popover').isVisible(),true);
 await settle(page);
 const popoverBox=await page.locator('.wd-select-popover').boundingBox();
 assert.ok(Math.abs(popoverBox.x-filterBox.x)<1,'the system menu aligns to the filter left edge');
 assert.ok(Math.abs(popoverBox.width-filterBox.width)<1,'the system menu matches the filter width');
 assert.deepEqual(
  await page.locator('.wd-select-option').allTextContents(),
  ['All systems','iHybrid · Inverter','iStorage-G3 · Battery','iHeater · Heater']
 );
 await page.getByRole('option',{name:'iStorage-G3 · Battery'}).click();
 await settle(page);
 assert.equal(await page.locator('.fault-warning-event.is-selected').count(),0,'closed-only systems start without a selected event');
 assert.equal(
  (await page.locator('.fault-warning-detail-body .fault-warning-empty-title').textContent()).trim(),
  'No ongoing faults',
  'the detail pane explains why no event is selected'
 );
 const batteryNovember=page.locator('.fault-warning-month-toggle').filter({hasText:'Nov 2026'});
 if(await batteryNovember.getAttribute('aria-expanded')==='false'){
  await batteryNovember.click();
 }
 await settle(page);
 await page.locator('.fault-warning-event').filter({hasText:'Address conflict fault'}).click();
 await settle(page);
 assert.equal(await page.locator('.fault-warning-event.is-selected .fault-warning-code').textContent(),'4805');
 assert.equal(await page.locator('.fault-warning-event.is-selected').isVisible(),true,'the manually opened closed event becomes selected');
 await page.locator('.fault-warning-system-filter').click();
 await settle(page);
 await page.getByRole('option',{name:'iHeater · Heater'}).click();
 await settle(page);
 assert.equal((await page.locator('.fault-warning-system-filter').textContent()).trim(),'iHeater · Heater');
 assert.equal(await page.locator('.fault-warning-event').count(),3,'the system filter shows only heater events');
 assert.deepEqual(
  await page.locator('.fault-warning-event .fault-warning-event-title').allTextContents(),
  ['Address conflict warning','Heater over-temperature fault','Heater relay response warning']
 );
 const august=page.locator('.fault-warning-month-toggle').filter({hasText:'Aug 2026'});
 await august.click();
 await settle(page);
 assert.equal(await august.getAttribute('aria-expanded'),'true','the filtered closed month remains user-expandable');

 await page.emulateMedia({reducedMotion:'reduce'});
 assert.equal(
  await page.locator('.fault-warning-status.is-ongoing .fault-warning-status-bar').first().evaluate(bar=>getComputedStyle(bar).animationName),
  'none',
  'reduced motion stops the ongoing status activity animation'
 );
 await page.locator('.fault-warning-event').first().focus();
 await page.keyboard.press('ArrowDown');
 assert.equal(await page.locator('.fault-warning-event').nth(1).evaluate(node=>node===document.activeElement),true);
 await page.keyboard.press('ArrowDown');
 assert.equal(
  await august.evaluate(node=>node===document.activeElement),
  true,
  'fault list arrow keys move from the last visible event to the month toggle'
 );
 await page.keyboard.press('ArrowDown');
 assert.equal(await page.locator('.fault-warning-event').nth(2).evaluate(node=>node===document.activeElement),true);
 await page.keyboard.press('Enter');
 assert.equal(await page.locator('.fault-warning-event').nth(2).getAttribute('aria-current'),'true');
 await page.emulateMedia({reducedMotion:null});

 await page.screenshot({path:'tests/output/fault-warning-dark.png'});
 await page.evaluate(()=>localStorage.setItem('wattdesk-home-theme','light'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
 await page.waitForFunction(()=>document.querySelector('.fault-warning-modal .fault-warning-view.is-dialog'));
 await settle(page);
 assert.equal(await page.locator('.fault-warning-card').count(),0,'the full-page layout stays free of a compact outer card in both themes');
 assert.equal(await page.locator('.fault-warning-view').evaluate(view=>getComputedStyle(view).backgroundColor),'rgba(0, 0, 0, 0)');
 await page.screenshot({path:'tests/output/fault-warning-light.png'});

 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>!document.querySelector('.fault-warning-modal')&&!location.pathname.endsWith('/faults'));
 await settle(page);
 assert.deepEqual(
  await page.evaluate(()=>({
   path:location.pathname,
   device:new URLSearchParams(location.search).get('device'),
   glass:new URLSearchParams(location.search).get('glass')
  })),
  {path:'/plants/p25',device:'inverter',glass:'figma'},
  'Escape closes the modal and returns to the same Overview context'
 );
 assert.equal(await page.locator('.plant-overview').isVisible(),true,'the underlying Overview remains ready after dismissal');
 await page.locator('.plant-overview-faults .plant-overview-ops-head').click();
 await page.waitForFunction(()=>document.querySelector('.fault-warning-modal .fault-warning-view.is-dialog'));
 await settle(page);
 assert.equal(await page.locator('.plants-device-dialog.fault-warning-modal').count(),1,'reopening does not stack duplicate Fault dialogs');

 await page.setViewportSize({width:520,height:1000});
 await settle(page);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0,'the narrow layout has no horizontal overflow');
 const viewportScroll=page.locator('.plants-device-modal');
 const scrollBefore=await viewportScroll.evaluate(node=>node.scrollTop);
 await page.locator('.fault-warning-event').first().click();
 await page.waitForFunction(()=>document.querySelector('.plants-device-modal').scrollTop>24);
 assert.ok(await viewportScroll.evaluate(node=>node.scrollTop)>scrollBefore,'selecting an event reveals its detail on narrow screens');
 const stacked=await page.evaluate(()=>{
  const list=document.querySelector('.fault-warning-list-pane').getBoundingClientRect();
  const detail=document.querySelector('.fault-warning-detail-pane').getBoundingClientRect();
  return {listBottom:list.bottom,detailTop:detail.top,viewHeight:document.querySelector('.plants-device-modal').scrollHeight};
 });
 assert.ok(stacked.detailTop>=stacked.listBottom-1,'the narrow layout stacks detail below the list');
 assert.ok(stacked.viewHeight>1000,'the narrow detail remains reachable through the modal scroll layer');
 await page.setViewportSize({width:1402,height:1000});
 await page.goto(`${origin}/plants/p02/faults`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
 await page.waitForFunction(()=>document.querySelector('.fault-warning-modal .fault-warning-view.is-dialog'));
 await settle(page);
 assert.equal(
  await page.locator('.fault-warning-month-toggle').evaluateAll(toggles=>
   toggles.every(toggle=>toggle.getAttribute('aria-expanded')==='false')
  ),
  true,
  'closed months stay collapsed when there is no ongoing event'
 );
 assert.equal(
  await page.locator('.fault-warning-event').evaluateAll(events=>
   events.every(event=>event.getAttribute('aria-current')!=='true')
  ),
  true,
  'no closed event is selected before the user opens a month'
 );
 assert.equal(
  (await page.locator('.fault-warning-detail-body .fault-warning-empty-title').textContent()).trim(),
  'No ongoing faults',
  'the detail pane explains that no ongoing event is available'
 );
 assert.equal(
  await page.locator('.fault-warning-list-content > .fault-warning-empty').count(),
  0,
  'closed month summaries are not followed by a false empty-list state'
 );
 const emptyDetailLayout=await page.locator('.fault-warning-detail-content > .fault-warning-empty').evaluate(empty=>{
   const viewport=empty.closest('.fault-warning-detail-viewport').getBoundingClientRect();
   const icon=empty.querySelector('.fault-warning-empty-icon').getBoundingClientRect();
   const copyNode=empty.querySelector('.fault-warning-empty-copy');
   const copy=copyNode.getBoundingClientRect();
   const firstLine=document.createRange();
   firstLine.selectNodeContents(copyNode.childNodes[0]);
   const secondLine=document.createRange();
   secondLine.selectNodeContents(copyNode.childNodes[2]);
   const title=getComputedStyle(empty.querySelector('.fault-warning-empty-title'));
   return {
    centerDelta:((icon.top+copy.bottom)/2)-(viewport.top+viewport.height/2),
    transform:getComputedStyle(empty).transform,
    titleSize:title.fontSize,
    titleWeight:title.fontWeight,
    copyBreak:copyNode.childNodes[1].tagName,
    firstLineBottom:firstLine.getBoundingClientRect().bottom,
    secondLineTop:secondLine.getBoundingClientRect().top
   };
 });
 assert.ok(Math.abs(emptyDetailLayout.centerDelta+20)<1,'the no-ongoing detail placeholder keeps the shared 20px upward optical offset');
 assert.equal(emptyDetailLayout.transform,'none','the placeholder shifts through layout padding so text and mask edges stay pixel-aligned');
 assert.deepEqual(
  [emptyDetailLayout.titleSize,emptyDetailLayout.titleWeight],
  ['20px','590'],
  'the no-ongoing placeholder uses the shared empty-state title scale'
 );
 assert.equal(emptyDetailLayout.copyBreak,'BR','the no-ongoing copy breaks before the recovery instruction');
 assert.ok(
  emptyDetailLayout.secondLineTop>emptyDetailLayout.firstLineBottom,
  'the recovery instruction starts on a new line rather than wrapping after “Open a”'
 );
 await page.goto(`${origin}/plants/p02?device=inverter&glass=figma`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
 await settle(page);
 const emptyOverviewFault=page.locator('.plant-overview-faults.is-empty .plant-overview-fault-row');
 await emptyOverviewFault.hover();
 await settle(page);
 assert.equal(
  await emptyOverviewFault.evaluate(row=>getComputedStyle(row).backgroundColor),
  'rgba(0, 0, 0, 0)',
  'the no-fault state does not gain a hover surface'
 );
 await page.goto(`${origin}/plants/p06?device=inverter&glass=figma`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
 await settle(page);
 const emptyOpsHeights=await page.locator('.plant-overview-ops-section').evaluateAll(cards=>
  cards.map(card=>card.getBoundingClientRect().height)
 );
 const emptyOpsTitleTops=await page.locator('.plant-overview-ops-section').evaluateAll(cards=>
  cards.map(card=>{
   const cardBox=card.getBoundingClientRect();
   const title=card.querySelector('.plant-overview-ops-label').getBoundingClientRect();
   return title.top-cardBox.top;
  })
 );
 assert.ok(emptyOpsHeights[0]<emptyOpsHeights[1]-50,'an empty fault card stays at its minimum height');
 assert.ok(emptyOpsHeights[2]<emptyOpsHeights[1]-50,'an empty ticket card leaves the remaining height to System log');
 assert.ok(Math.abs(emptyOpsHeights[0]-emptyOpsHeights[2])<0.5,'empty fault and ticket cards use the same 80px height');
 assert.deepEqual(emptyOpsTitleTops,[12,12,12],'all Operations card titles keep the same top position');
 assert.deepEqual(
  await page.locator('.plant-overview-ticket-section:has(.plant-overview-empty-copy),.plant-overview-live-tickets:has(.plant-overview-empty-copy)').evaluate(card=>{
   const box=card.getBoundingClientRect();
   const empty=card.querySelector('.plant-overview-ticket-empty').getBoundingClientRect();
   const body=card.querySelector('.plant-overview-ticket-body').getBoundingClientRect();
   return {
    height:box.height,
    centerDelta:(empty.top+empty.height/2)-(body.top+body.height/2),
    transform:getComputedStyle(card.querySelector('.plant-overview-ticket-empty')).transform
   };
  }),
  {height:80,centerDelta:0,transform:'none'},
  'the empty Service tickets card matches Fault height and centers its copy'
 );
 const emptyFaultCenterDelta=await page.locator('.plant-overview-faults.is-empty .plant-overview-ops-empty').evaluate(row=>{
  const icon=row.querySelector('.plant-overview-no-fault-icon').getBoundingClientRect();
  const copy=row.querySelector('.plant-overview-ops-empty-copy').getBoundingClientRect();
  return (icon.top+icon.height/2)-(copy.top+copy.height/2);
 });
 assert.ok(Math.abs(emptyFaultCenterDelta)<1,'the empty fault icon and copy are vertically centered together');

 await page.goto(`${origin}/plants/p03?device=inverter&glass=figma`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
 await settle(page);
 const twoFaultOpsHeights=await page.locator('.plant-overview-ops-section').evaluateAll(cards=>
  cards.map(card=>card.getBoundingClientRect().height)
 );
 assert.ok(twoFaultOpsHeights[0]>emptyOpsHeights[0]+10,'two faults raise the Fault card above its empty height');
 assert.ok(twoFaultOpsHeights[1]<emptyOpsHeights[1],'two faults give part of the previous log height to the Fault card');
 assert.deepEqual(errors,[],'the fault history page raises no page or asset errors');

 console.log(JSON.stringify({
  ok:true,
  route:'/plants/p25/faults',
  events:10,
  ongoing:5,
  closed:5,
  months:4,
  filter:'system',
  detail:'explanation + corrective measures',
  errors
 },null,2));
 await browser.close();
})().catch(error=>{
 console.error(error);
 process.exit(1);
});
