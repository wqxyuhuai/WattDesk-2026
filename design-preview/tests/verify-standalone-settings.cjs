const {chromium,launchOptions,previewURL}=require('./runtime.cjs');
const assert=require('node:assert/strict');

(async()=>{
 const origin=new URL(previewURL).origin;
 const browser=await chromium.launch({...launchOptions,headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1315,height:1261}});
  const errors=[];
  const apiRequests=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
  page.on('request',request=>{
   if(request.url().includes('/api/'))apiRequests.push(request.url());
  });
  await page.addInitScript(()=>{
   try{
    localStorage.setItem('wattdesk.api.data-source.v1','test');
    sessionStorage.setItem('wattdesk.workspace.v1',JSON.stringify({
     version:1,
     activeId:'stale-route',
     tabs:[{
      id:'stale-route',
      route:'plants',
      params:{plantId:'p25',device:'inverter',section:'devices',settings:true}
     }]
    }));
   }catch{}
  });
  await page.goto(`${origin}/settings`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  await page.locator('.inverter-settings-window').waitFor({timeout:15000});
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.standaloneSettings),'true');
  assert.equal(await page.locator('#home').evaluate(node=>getComputedStyle(node).visibility),'hidden','standalone keeps the app shell hidden');
  assert.equal(await page.locator('.target-sidebar').isVisible(),false,'standalone exposes no app sidebar');
  const close=page.getByRole('button',{name:'Close inverter settings'});
  assert.equal(await close.isVisible(),true,'standalone keeps the shared close control visible');
  assert.equal(await close.isEnabled(),true,'standalone close control remains interactive');
  const closeBox=await close.boundingBox();
  const dialogBox=await page.locator('.inverter-settings-dialog').boundingBox();
  assert.ok(closeBox&&dialogBox,'standalone close and settings dialog have layout boxes');
  assert.ok(Math.abs((dialogBox.x+dialogBox.width)-(closeBox.x+closeBox.width)-20)<=1,'standalone close keeps the shared 20px right inset');
  await close.click();
  await page.waitForTimeout(80);
  assert.equal(await page.locator('.inverter-settings-window').isVisible(),true,'standalone close remains visual-only');
  assert.equal(new URL(page.url()).pathname,'/settings','standalone close does not navigate back to the plant list');
  assert.equal(await page.getByRole('button',{name:'Switch to dark mode'}).isVisible(),true,'standalone keeps the shared theme control');
  assert.deepEqual(apiRequests,[],'standalone preview does not inherit the persisted live data source');
  assert.deepEqual(errors,[]);
  await page.screenshot({path:'tests/output/inverter-settings-standalone-close.png'});
  console.log(JSON.stringify({ok:true,closeVisible:true,stubForced:true,shellHidden:true,errors},null,2));
 }finally{
  await browser.close();
 }
})().catch(error=>{console.error(error);process.exit(1)});
