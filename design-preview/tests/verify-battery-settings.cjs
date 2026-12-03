const {chromium,launchOptions,previewURL}=require('./runtime.cjs');
const assert=require('node:assert/strict');

(async()=>{
 const origin=new URL(previewURL).origin;
 const browser=await chromium.launch({...launchOptions,headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1545,height:1252}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
  await page.goto(`${origin}/plants/p25/devices?device=inverter&glass=figma`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  await page.getByRole('button',{name:"Open iHybrid settings",exact:true}).click();
  await page.locator('.inverter-settings-window').waitFor({timeout:15000});
  await page.locator('[data-isw-go="batt"]').click();
  await page.waitForFunction(()=>document.querySelector('.isw-page:not(.isw-page--leaving)')?.dataset.page==='batt');
  await page.waitForFunction(()=>!document.querySelector('.isw-page--leaving'));
  const battery=page.locator('.isw-page[data-page="batt"]');
  assert.equal(await page.locator('[data-isw-switch="battery.parallel"]').count(),1,'parallel topology remains available');
  assert.equal(await battery.getByText('Battery Protocol',{exact:true}).count(),0,'the duplicated protocol row is removed');
  if(await page.locator('[data-isw-switch="battery.parallel"]').getAttribute('aria-checked')==='true'){
   await page.locator('[data-isw-switch="battery.parallel"]').click();
   await page.waitForTimeout(650);
  }
  assert.deepEqual(
   await battery.locator('[data-isw-battery-config]').evaluateAll(nodes=>nodes.map(node=>node.dataset.iswBatteryConfig)),
   ['bank1','bank2'],
   'parallel-off mode exposes two battery inputs'
  );
  assert.equal(await page.locator('[data-isw-switch="battery.bank1.active"]').count(),1,'Battery #1 has an independent enable switch');
  assert.equal(await page.locator('[data-isw-switch="battery.bank2.active"]').count(),1,'Battery #2 has an independent enable switch');
  await page.locator('[data-isw-switch="battery.bank1.active"]').click();
  await page.waitForFunction(()=>{
   const card=document.querySelector('[data-isw-battery-config="bank1"]');
   return card&&card.querySelectorAll('.isw-row').length===1;
  });
  assert.deepEqual(
   await page.locator('[data-isw-battery-config="bank1"] .isw-row-label').allTextContents(),
   ['Battery Enabled'],
   'disabling Battery #1 collapses that card to the enable row'
  );
  assert.equal(await page.locator('[data-isw-switch="battery.bank2.active"]').getAttribute('aria-checked'),'true','Battery #2 remains enabled');
  assert.deepEqual(
   await page.locator('[data-isw-battery-config="bank2"] .isw-row-label').allTextContents(),
   ['Battery Enabled','Battery Brand','BMS Communication','Max. Charge Current','Max. Discharge Current'],
   'Battery #2 keeps its full editable configuration'
  );
  await page.screenshot({path:'tests/output/battery-enabled-collapse-final.png'});
  await page.goto(`${origin}/setup/50kw?glass=figma`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  await page.locator('.isw-setup-window').waitFor();
  await page.locator('.isw-actions').getByRole('button',{name:'Next'}).click();
  await page.waitForTimeout(450);
  await page.getByRole('switch',{name:'Battery #1 battery enabled'}).click();
  await page.waitForTimeout(360);
  assert.deepEqual(
   await page.locator('.isw-setup-battery-card:visible').first().locator('.isw-row-label:visible').allTextContents(),
   ['Battery Enabled'],
   'initialization collapses a disabled battery input to its enable row'
  );
  assert.ok(
   await page.locator('.isw-setup-battery-card:visible').nth(1).locator('.isw-row-label:visible').count()>1,
   'the other initialization battery input remains editable'
  );
  await page.screenshot({path:'tests/output/battery-initialization-enabled-collapse-final.png'});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({ok:true,protocolRemoved:true,parallelSwitch:true,independentEnable:true,collapsed:true,initializationCollapsed:true,errors},null,2));
 }finally{
  await browser.close();
 }
})().catch(error=>{console.error(error);process.exit(1)});
