const {chromium,launchOptions,previewURL}=require('./runtime.cjs');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({...launchOptions,headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1439,height:1261}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{
   if(response.status()>=400)errors.push(`${response.status()} ${response.url()}`);
  });
  await page.goto(previewURL.replace('/home.html','/home'));
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  await page.waitForFunction(()=>{
   const badge=document.querySelector('.target-notification-badge');
   return badge && !badge.hidden && badge.textContent==='2';
  });

  const trigger=page.getByRole('button',{name:/Notifications/});
  if(await page.locator('html').getAttribute('data-theme')!=='light'){
   await page.locator('.target-theme').click();
   await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
   await page.waitForTimeout(720);
  }
  await trigger.hover();
  await page.waitForTimeout(300);
  assert.equal(
   await page.locator('.target-notification-badge').evaluate(element=>getComputedStyle(element).color),
   'rgb(255, 255, 255)'
  );
  await trigger.click();
  const dialog=page.getByRole('dialog',{name:'Notifications'});
  await dialog.waitFor({state:'visible'});
  await dialog.evaluate(element=>Promise.all(
   element.getAnimations({subtree:true}).map(animation=>animation.finished)
  ));
  const geometry=await dialog.evaluate(element=>{
   const panel=element.closest('.popover--notifications');
   const trigger=panel._anchor;
   const row=element.querySelector('.notification-row');
   const avatar=row?.querySelector('.wd-avatar');
   const markAll=element.querySelector('.notification-mark-all');
   const markAllLabel=markAll?.querySelector('.wd-control-label');
   const filterRow=element.querySelector('.notification-filter-row');
   const filter=element.querySelector('.notification-filter');
   const filterTabs=[...filter.querySelectorAll('.wd-segmented-control-option')];
   const viewport=element.querySelector('.notification-list-viewport');
   const host=element.querySelector('.notification-list-host');
   const styles=getComputedStyle(filterRow);
   return {
    width:panel.getBoundingClientRect().width,
    left:panel.getBoundingClientRect().left,
    expectedLeft:Math.max(12,trigger.getBoundingClientRect().left-24),
    listHeight:viewport.getBoundingClientRect().height,
    avatarWidth:avatar?.getBoundingClientRect().width||0,
    markAllGlass:markAll?.classList.contains('wd-glass')||false,
    markAllColor:markAll?getComputedStyle(markAll).color:null,
    markAllLabelColor:markAllLabel?getComputedStyle(markAllLabel).color:null,
    filterWidth:filter.getBoundingClientRect().width,
    filterAvailable:filterRow.clientWidth-parseFloat(styles.paddingLeft)-parseFloat(styles.paddingRight),
    filterTabWidths:filterTabs.map(tab=>tab.getBoundingClientRect().width),
    listHostRadius:getComputedStyle(host).borderBottomLeftRadius,
    listViewportRadius:getComputedStyle(viewport).borderBottomLeftRadius,
    listHostOverflow:getComputedStyle(host).overflow
   };
  });
  assert.ok(Math.abs(geometry.width-380)<=1);
  assert.ok(
   Math.abs(geometry.left-geometry.expectedLeft)<=2.1,
   'the wide notification panel aligns left and extends outward by its 24px corner radius'
  );
  assert.ok(Math.abs(geometry.listHeight-500)<=1);
  assert.ok(Math.abs(geometry.avatarWidth-32)<=1);
  assert.equal(geometry.markAllGlass,true);
  assert.equal(geometry.markAllLabelColor,geometry.markAllColor);
  assert.notEqual(geometry.markAllLabelColor,'rgb(10, 132, 255)');
  assert.ok(Math.abs(geometry.filterWidth-geometry.filterAvailable)<=1);
  assert.ok(geometry.filterTabWidths[0]<geometry.filterTabWidths[1]-20);
  assert.ok(Math.abs(geometry.filterTabWidths[1]-geometry.filterTabWidths[2])<=1);
  assert.equal(geometry.listHostRadius,'24px');
  assert.equal(geometry.listViewportRadius,'23px');
  assert.equal(geometry.listHostOverflow,'hidden');
  assert.equal(
   await dialog.evaluate(element=>element._wdFade===element.querySelector('.notification-panel-content')),
   true
  );
  const listViewport=dialog.locator('.notification-list-viewport');
  await listViewport.evaluate(element=>{element.style.height='150px';});
  await page.waitForFunction(()=>{
   const viewport=document.querySelector('.notification-list-viewport');
   return viewport.scrollHeight>viewport.clientHeight;
  });
  const startPull=await listViewport.evaluate(async element=>{
   element.dispatchEvent(new WheelEvent('wheel',{deltaY:-320,bubbles:true,cancelable:true}));
   await new Promise(resolve=>{
    let frames=8;
    const step=()=>frames--?requestAnimationFrame(step):resolve();
    step();
   });
   const host=element.closest('.notification-list-host');
   return Number.parseFloat(
    host.querySelector('.wd-scroll-feedback__pull--start')?.style.height||'0'
   );
  });
  assert.ok(startPull>0);
  await listViewport.evaluate(element=>{element.scrollTop=element.scrollHeight;});
  await page.waitForTimeout(80);
  const endPull=await listViewport.evaluate(async element=>{
   element.dispatchEvent(new WheelEvent('wheel',{deltaY:320,bubbles:true,cancelable:true}));
   await new Promise(resolve=>{
    let frames=8;
    const step=()=>frames--?requestAnimationFrame(step):resolve();
    step();
   });
   const host=element.closest('.notification-list-host');
   return Number.parseFloat(
    host.querySelector('.wd-scroll-feedback__pull--end')?.style.height||'0'
   );
  });
  assert.ok(endPull>0);
  assert.equal(await dialog.locator('.notification-row').count(),4);
  assert.equal(await dialog.locator('.notification-row.is-unread').count(),2);
  assert.equal(
   await dialog.locator('.notification-row.is-unread').first()
    .evaluate(element=>getComputedStyle(element).opacity),
   '1'
  );
  assert.equal(
   await dialog.locator('.notification-row:not(.is-unread)').first()
    .evaluate(element=>getComputedStyle(element).opacity),
   '0.68'
  );

  await dialog.getByRole('tab',{name:'Firmware update'}).click();
  await page.waitForFunction(()=>document.querySelectorAll('.notification-row').length===2);
  assert.equal(await dialog.locator('.notification-row.is-unread').count(),1);
  await dialog.getByRole('tab',{name:'Service ticket'}).click();
  await page.waitForFunction(()=>document.querySelectorAll('.notification-row').length===2);
  await dialog.getByRole('tab',{name:'All'}).click();
  await page.waitForFunction(()=>document.querySelectorAll('.notification-row').length===4);

  await dialog.getByRole('button',{name:'Mark all as read'}).click();
  await page.waitForFunction(()=>{
   const badge=document.querySelector('.target-notification-badge');
   return badge?.hidden && document.querySelectorAll('.notification-row.is-unread').length===0;
  });

  await trigger.click();
  const exitPlan=await page.evaluate(()=>{
   const panel=document.querySelector('.popover--notifications');
   if(!panel?.dataset.closing)return null;
   const content=panel._wdFade;
   const fill=panel.querySelector(':scope>.wd-glass-material>.wd-glass-fill');
   const optics=panel.querySelector(':scope>.wd-glass-material>.wd-glass-optics');
   const duration=element=>element?.getAnimations()
    .find(animation=>animation.effect?.getTiming?.().duration>0)?.effect.getTiming().duration||0;
   return {
    hasContent:Boolean(content),
    contentFade:duration(content),
    fillFade:duration(fill),
    opticsFade:duration(optics)
   };
  });
  assert.ok(exitPlan);
  assert.equal(exitPlan.hasContent,true);
  assert.ok(exitPlan.contentFade>0);
  assert.equal(exitPlan.contentFade,exitPlan.fillFade);
  assert.equal(exitPlan.contentFade,exitPlan.opticsFade);
  await dialog.waitFor({state:'hidden'});
  assert.deepEqual(errors,[]);
  console.log('Notifications verification passed.');
 }finally{
  await browser.close();
 }
})().catch(error=>{
 console.error(error);
 process.exit(1);
});
