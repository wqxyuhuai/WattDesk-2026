const assert=require('node:assert/strict');
const net=require('node:net');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {chromium,launchOptions}=require('./runtime.cjs');
const {envValue}=require('../scripts/env.cjs');

const root=path.resolve(__dirname,'..');
const hasCredentials=Boolean(
  envValue('WATTDESK_TEST_USERNAME')&&envValue('WATTDESK_TEST_PASSWORD')
);
const liveRequested=hasCredentials&&process.env.WATTDESK_DEVICE_TRACK_LIVE==='1';

async function freePort(){
 const server=net.createServer();
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const port=server.address().port;
 await new Promise(resolve=>server.close(resolve));
 return port;
}

function waitForServer(child){
 return new Promise((resolve,reject)=>{
  let output='';
  const timer=setTimeout(
   ()=>reject(new Error(`Preview server did not start in time: ${output}`)),
   10_000
  );
  child.stdout.on('data',chunk=>{
   output+=chunk.toString();
   if(output.includes('WattDesk Home:')){
    clearTimeout(timer);
    resolve();
   }
  });
  child.stderr.on('data',chunk=>{output+=chunk.toString();});
  child.once('exit',code=>{
   clearTimeout(timer);
   reject(new Error(`Preview server exited early (${code}): ${output}`));
  });
 });
}

function envelope(data){
 return JSON.stringify({code:'0000',msg:'Success',data});
}

function corsHeaders(request){
 return {
  'Access-Control-Allow-Origin':request.headers().origin||'http://127.0.0.1',
  'Access-Control-Allow-Methods':'GET,POST,PUT,OPTIONS',
  'Access-Control-Allow-Headers':request.headers()['access-control-request-headers']||
   'accept,accept-language,content-type,access-token,refresh-token,platform,apps',
  'Access-Control-Allow-Credentials':'true',
  'Content-Type':'application/json'
 };
}

async function main(){
 const port=await freePort();
 const preview=spawn(process.execPath,['server.js'],{
  cwd:root,
  env:{...process.env,WATTDESK_PREVIEW_PORT:String(port),WATTDESK_DATA_SOURCE:'stub'},
  stdio:['ignore','pipe','pipe']
 });
 let browser;
 const errors=[];
 try{
  await waitForServer(preview);
  browser=await chromium.launch({...launchOptions,headless:true});
  const origin=`http://127.0.0.1:${port}`;
  const context=await browser.newContext({
   viewport:{width:1402,height:1261},
   deviceScaleFactor:1,
   permissions:['clipboard-read','clipboard-write']
  });
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{
   if(message.type()==='error')errors.push(message.text());
  });

  await page.goto(`${origin}/device-track?glass=figma`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  assert.equal(await page.title(),'WattDesk · Device track');
  assert.equal(await page.locator('.workspace-empty').isVisible(),false);
  assert.equal(await page.locator('.device-track-view').isVisible(),true);
  assert.equal(
   await page.locator('.device-track-header').evaluate(header=>header.getBoundingClientRect().height),
   40
  );
  assert.deepEqual(
   await page.locator('.device-track-header .wd-page-breadcrumb-item').allTextContents(),
   ['Device track']
  );
  const rootSurface=await page.locator('.device-track-view').evaluate(view=>{
    const style=getComputedStyle(view);
    return {background:style.backgroundColor,shadow:style.boxShadow};
  });
  assert.equal(rootSurface.background,'rgba(0, 0, 0, 0)');
  assert.equal(rootSurface.shadow,'none');
  assert.equal(await page.locator('.device-track-state--initial').count(),0);
  assert.equal(await page.locator('.device-track-search-status').count(),0);
  assert.equal(await page.locator('.device-track-description').count(),0);
  const search=page.getByRole('searchbox',{name:'Search for product or logger serial number'});
  assert.equal(
   await search.evaluate(input=>document.activeElement===input),
   false,
   'Device track does not autofocus its search field on entry'
  );
  assert.equal(await search.getAttribute('placeholder'),'Search for product or logger SN');
  assert.notEqual(
   await search.evaluate(input=>getComputedStyle(input,'::placeholder').color),
   await search.evaluate(input=>getComputedStyle(input).color),
   'idle placeholder stays secondary instead of appearing black'
  );
  await page.screenshot({path:path.join(__dirname,'output','device-track-idle.png')});
  const lookupGeometry=await page.locator('.device-track-lookup').evaluate(lookup=>{
   const rect=lookup.getBoundingClientRect();
   return {width:rect.width,top:rect.top};
  });
  assert.equal(Math.round(lookupGeometry.width),600,'the lookup column uses the online compact width');
  assert.ok(
   lookupGeometry.top>320&&lookupGeometry.top<520,
   'the lookup sits above the page vertical centre'
  );
  const searchGeometry=await page.locator('.device-track-search').evaluate(field=>{
   const host=field.closest('.device-track-scroll-host').getBoundingClientRect();
   const rect=field.getBoundingClientRect();
   return {
    height:field.offsetHeight,
    leftGutter:rect.left-host.left,
    rightGutter:host.right-rect.right
   };
  });
  assert.equal(searchGeometry.height,46,'Device track uses the shared default search height');
  assert.ok(
   searchGeometry.leftGutter>=24&&searchGeometry.rightGutter>=24,
   'the scroll viewport keeps room for the search glass shadow on both sides'
  );
  assert.equal(
   await page.locator('.device-track-heading').evaluate(heading=>
    getComputedStyle(heading).paddingLeft
   ),
   '23px',
   'the heading is inset by the search field radius'
  );
  await page.locator('.device-track-search').hover();
  await page.waitForTimeout(420);
  const searchField=page.locator('.device-track-search');
  const hoverScale=await searchField.evaluate(field=>
   new DOMMatrixReadOnly(getComputedStyle(field).transform).a
  );
  assert.ok(hoverScale>1&&hoverScale<1.02,'Device track search uses a restrained hover scale');
  const searchBox=await searchField.boundingBox();
  await page.mouse.move(searchBox.x+searchBox.width/2,searchBox.y+searchBox.height/2);
  await page.mouse.down();
  await page.waitForTimeout(140);
  const pressScale=await searchField.evaluate(field=>
   new DOMMatrixReadOnly(getComputedStyle(field).transform).a
  );
  await page.mouse.up();
  assert.ok(pressScale>hoverScale&&pressScale<1.045,'Device track search uses a restrained press scale');
  assert.equal(
   await search.evaluate(input=>getComputedStyle(input,'::placeholder').color),
   await search.evaluate(input=>getComputedStyle(input).color),
   'search placeholder and icon share the primary hover colour'
  );
  await page.locator('.device-track-heading').click();
  assert.equal(
   await search.evaluate(input=>document.activeElement===input),
   true,
   'one click anywhere in the lookup area focuses the input'
  );
  assert.equal(await search.getAttribute('placeholder'),'');

  await search.fill('WD-BAT-240018');
  await page.locator('.device-track-card').waitFor({state:'visible'});
  assert.equal(await page.locator('.device-track-card').count(),1);
  assert.match(await page.locator('.device-track-card').innerText(),/Sub-Master BMS/);
  assert.match(await page.locator('.device-track-card').innerText(),/Online/);
  assert.match(await page.locator('.device-track-card').innerText(),/WD-BAT-240018/);
  assert.match(await page.locator('.device-track-card').innerText(),/WD-LOGGER-88241/);
  assert.match(await page.locator('.device-track-card').innerText(),/472\.109/);
  assert.match(await page.locator('.device-track-card').innerText(),/SM-C1000V-G3/);
  assert.equal(
   await page.locator('.device-track-connection').getAttribute('data-status'),
   'online'
  );
  assert.equal(
   await page.locator('.device-track-connection-glyph').getAttribute('data-connection-motion'),
   'online',
   'connection status uses the shared animated signal glyph'
  );
  const cardGrid=await page.locator('.device-track-card-grid').evaluate(grid=>
   getComputedStyle(grid).gridTemplateColumns.split(' ').map(Number)
  );
  assert.equal(cardGrid.length,3,'desktop cards use the online three-column field grid');
  assert.equal(
   await page.locator('.device-track-field-value').first()
    .evaluate(value=>getComputedStyle(value).whiteSpace),
   'nowrap',
   'metadata values stay on one line'
  );
  assert.deepEqual(
   await page.locator('.device-track-card').evaluate(card=>({
    headGap:getComputedStyle(card).rowGap,
    gridRowGap:getComputedStyle(card.querySelector('.device-track-card-grid')).rowGap
   })),
   {headGap:'14px',gridRowGap:'14px'},
   'card header-to-fields and inter-row spacing stay compact'
  );

  await page.locator('.device-track-serial').first().click();
  await page.waitForFunction(()=>
   document.querySelector('#toast')?.textContent.includes('Product SN copied')
  );
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'WD-BAT-240018');
  await page.locator('.device-track-plant-link').hover();
  assert.equal(
   await page.locator('.device-track-plant-name').evaluate(name=>
    getComputedStyle(name).textDecorationStyle
   ),
   'solid',
   'related plant hover uses a solid underline'
  );
  await page.locator('.device-track-plant-link').click();
  await page.waitForURL(url=>url.pathname==='/plants/p02');
  assert.ok(
   await page.locator('.workspace-tab').filter({hasText:/Silvio Bräuer/}).count()>0,
   'the related plant opens in the existing plant-tab flow'
  );
  await page.goBack();
  await page.waitForURL(url=>url.pathname==='/device-track');
  await page.locator('.device-track-card').waitFor({state:'visible'});
  assert.equal(await search.inputValue(),'WD-BAT-240018');

  await search.fill('WD-WM');
  await page.waitForFunction(()=>
   document.querySelector('.device-track-subtype')?.textContent.trim()==='Heater'
  );
  assert.match(
   await page.locator('.device-track-card').innerText(),
   /Not linked to any plant/
  );
  assert.equal(await page.locator('.device-track-connection').count(),0);

  await search.fill('WD-INV-20-0714');
  await page.waitForFunction(()=>
   document.querySelector('.device-track-subtype')?.textContent.trim()==='Inverter'
  );
  assert.equal(
   await page.locator('.device-track-connection-glyph').getAttribute('data-connection-motion'),
   'offline'
  );
  await page.waitForTimeout(640);
  await page.screenshot({path:path.join(__dirname,'output','device-track-offline.png')});

  await search.fill('WD-BAT-EXTERNAL');
  await page.waitForFunction(()=>
   document.querySelector('.device-track-subtype')?.textContent.trim()==='Sub-Master BMS'
  );
  assert.match(
   await page.locator('.device-track-card').innerText(),
   /Linked to an external plant/
  );
  assert.equal(
   await page.locator('.device-track-connection').getAttribute('data-status'),
   'unreported'
  );
  assert.equal(
   await page.locator('.device-track-connection-glyph').getAttribute('data-connection-motion'),
   'unreported',
   'Unreported has its own neutral signal animation'
  );
  assert.equal(
   await page.locator('.device-track-connection-glyph').evaluate(glyph=>
    [...glyph.querySelectorAll('path')].every(path=>path.getAnimations().length>0)
   ),
   true,
   'all Unreported signal bars animate even with custom muted opacity'
  );

  await search.fill('NO-SUCH-SERIAL');
  await page.locator('.device-track-state--empty').waitFor({state:'visible'});
  assert.match(await page.locator('.device-track-state--empty').innerText(),/No matching devices/);
  assert.match(
   await page.locator('.device-track-state--empty .device-track-state-copy').innerText(),
   /matched “NO-SUCH-SERIAL”\.\nCheck the SN and try again\./
  );
  assert.equal(
   await page.locator('.device-track-state--empty .device-track-state-copy')
    .evaluate(copy=>getComputedStyle(copy).whiteSpace),
   'pre-line'
  );
  assert.equal(await page.locator('.device-track-search-status').count(),0);
  await page.screenshot({path:path.join(__dirname,'output','device-track-empty.png')});

  await search.fill('WD-BAT-240018');
  await page.locator('.device-track-card').waitFor({state:'visible'});
  await page.waitForTimeout(900);
  await page.screenshot({path:path.join(__dirname,'output','device-track-results.png')});
  await page.getByRole('button',{name:'Clear search'}).click();
  assert.equal(await search.inputValue(),'');
  assert.equal(await search.getAttribute('placeholder'),'');
  assert.equal(await search.evaluate(input=>document.activeElement===input),true);
  assert.equal(await page.locator('.device-track-results').isVisible(),false);

  await search.fill('WD-BAT-240018');
  await page.locator('.device-track-card').waitFor({state:'visible'});
  await page.getByRole('button',{name:'Clear search'}).evaluate(button=>{
   button.dispatchEvent(new PointerEvent('pointerdown',{
    bubbles:true,
    cancelable:true,
    button:0,
    pointerType:'mouse'
   }));
  });
  assert.equal(await search.inputValue(),'');
  assert.equal(
   await page.locator('.device-track-results').isVisible(),
   false,
   'pointerdown-only activation clears a successful result without a click event'
  );

  await search.fill('WD-BAT-240018');
  await page.locator('.device-track-card').waitFor({state:'visible'});
  const keyboardClear=page.getByRole('button',{name:'Clear search'});
  await keyboardClear.focus();
  await keyboardClear.press('Enter');
  assert.equal(await search.inputValue(),'');
  assert.equal(
   await page.locator('.device-track-results').isVisible(),
   false,
   'keyboard activation clears a successful result'
  );

  await search.fill('WD-BAT-240018');
  await page.locator('.device-track-card').waitFor({state:'visible'});
  const themeButton=page.getByRole('button',{name:'Toggle light and dark mode'});
  if(await page.evaluate(()=>document.documentElement.dataset.theme)!=='light'){
   await themeButton.click();
   await page.waitForTimeout(700);
  }
  assert.equal(
   await page.locator('.device-track-card').evaluate(card=>getComputedStyle(card).backgroundColor),
   'rgb(255, 255, 255)',
   'Device track uses the shared pure-white card surface in light mode'
  );
  await page.screenshot({path:path.join(__dirname,'output','device-track-light.png')});
  await page.setViewportSize({width:520,height:900});
  await page.waitForTimeout(220);
  assert.equal(
   await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),
   true
  );
  assert.equal(
   (await page.locator('.device-track-card-grid').evaluate(grid=>
    getComputedStyle(grid).gridTemplateColumns.split(' ').length
   )),
   1,
   'narrow results stack every field in one column'
  );
  await page.screenshot({path:path.join(__dirname,'output','device-track-mobile.png')});
  await context.close();

  const errorContext=await browser.newContext({viewport:{width:1200,height:900}});
  const errorPage=await errorContext.newPage();
  let searchAttempts=0;
  let releaseSuccessfulSearch=null;
  const successfulSearchGate=new Promise(resolve=>{releaseSuccessfulSearch=resolve;});
  await errorPage.route('**/dev/api-session',route=>route.fulfill({
   status:200,
   contentType:'application/json',
   body:JSON.stringify({accessToken:'synthetic-token',refreshToken:'synthetic-refresh'})
  }));
  await errorPage.route('http://121.40.203.12:8888/**',async route=>{
   const url=new URL(route.request().url());
   if(route.request().method()==='OPTIONS'){
    await route.fulfill({status:204,headers:corsHeaders(route.request()),body:''});
    return;
   }
   if(url.pathname==='/user/current'){
    await route.fulfill({
     status:200,
     headers:corsHeaders(route.request()),
     body:envelope({userId:'synthetic-user',name:'Synthetic User'})
    });
    return;
   }
   if(url.pathname==='/permit/list/synthetic-user'){
    await route.fulfill({
     status:200,
     headers:corsHeaders(route.request()),
     body:envelope([
      {name:'view/plant_list/overview_page',isGranted:false},
      {name:'view/plant_list/device_page',isGranted:true},
      {name:'view/plant_list/plant_info_page',isGranted:false}
     ])
    });
    return;
   }
   if(url.pathname.startsWith('/plant/product/search/')){
    searchAttempts+=1;
    if(searchAttempts===1){
     await route.fulfill({
      status:503,
      headers:corsHeaders(route.request()),
      body:JSON.stringify({
       code:'SERVICE_UNAVAILABLE',
       msg:'Synthetic search failure',
       data:null
      })
     });
     return;
    }
    await successfulSearchGate;
    await route.fulfill({
     status:200,
     headers:corsHeaders(route.request()),
     body:envelope([{
      productId:'retry-device',
      productSn:'RETRY-OK-01',
      innerSn:'RETRY-LOGGER-01',
      outerModelName:'Retry model',
      softwareVersion:'1.0.0',
      hardwareVersion:'HW-1',
      plantId:'p02',
      plantName:'Silvio Bräuer',
      isBelong:true,
      displayComStatus:true,
      comStatus:1,
      subType:1,
      subTypeName:'Sub-Master BMS'
     }])
    });
    return;
   }
   await route.fulfill({
    status:200,
    headers:corsHeaders(route.request()),
    body:envelope(null)
   });
  });
  await errorPage.goto(`${origin}/device-track?dataSource=test`,{waitUntil:'domcontentloaded'});
  await errorPage.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  await errorPage.getByRole('searchbox',{name:'Search for product or logger serial number'})
   .fill('RETRY-OK');
  await errorPage.locator('.device-track-state--error').waitFor({state:'visible'});
  assert.match(await errorPage.locator('.device-track-state--error').innerText(),/Synthetic search failure/);
  await errorPage.getByRole('button',{name:'Retry',exact:true}).click();
  await errorPage.locator('.device-track-search.is-searching').waitFor({state:'visible'});
  assert.equal(
   await errorPage.getByRole('searchbox',{name:'Search for product or logger serial number'})
    .getAttribute('aria-busy'),
   'true'
  );
  releaseSuccessfulSearch();
  await errorPage.locator('.device-track-card').waitFor({state:'visible'});
  assert.equal(searchAttempts,2);
  assert.match(await errorPage.locator('.device-track-card').innerText(),/RETRY-OK-01/);
  await errorPage.locator('.device-track-plant-link').click();
  await errorPage.waitForURL(url=>url.pathname==='/plants/p02/devices');
  await errorContext.close();

  const deniedContext=await browser.newContext({viewport:{width:1200,height:900}});
  const deniedPage=await deniedContext.newPage();
  await deniedPage.route('**/dev/api-session',route=>route.fulfill({
   status:200,
   contentType:'application/json',
   body:JSON.stringify({accessToken:'synthetic-token',refreshToken:'synthetic-refresh'})
  }));
  await deniedPage.route('http://121.40.203.12:8888/**',async route=>{
   const url=new URL(route.request().url());
   if(route.request().method()==='OPTIONS'){
    await route.fulfill({status:204,headers:corsHeaders(route.request()),body:''});
    return;
   }
   if(url.pathname==='/user/current'){
    await route.fulfill({
     status:200,
     headers:corsHeaders(route.request()),
     body:envelope({userId:'denied-user',name:'Denied User'})
    });
    return;
   }
   if(url.pathname==='/permit/list/denied-user'){
    await route.fulfill({
     status:200,
     headers:corsHeaders(route.request()),
     body:envelope([{name:'Device_track',isGranted:false}])
    });
    return;
   }
   await route.fulfill({
    status:200,
    headers:corsHeaders(route.request()),
    body:envelope(null)
   });
  });
  await deniedPage.goto(`${origin}/device-track?dataSource=test`,{waitUntil:'domcontentloaded'});
  await deniedPage.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  await deniedPage.locator('.device-track-state--denied').waitFor({state:'visible'});
  assert.match(await deniedPage.locator('.device-track-state--denied').innerText(),/Access restricted/);
  assert.equal(
   await deniedPage.getByRole('searchbox',{name:'Search for product or logger serial number'}).isDisabled(),
   true
  );
  assert.equal(
   await deniedPage.locator('.target-nav[data-route="track"]').isVisible(),
   false,
   'an explicit Device_track denial removes the sidebar entry'
  );
  await deniedContext.close();

  const accessErrorContext=await browser.newContext({viewport:{width:1200,height:900}});
  const accessErrorPage=await accessErrorContext.newPage();
  let accessChecks=0;
  await accessErrorPage.route('**/dev/api-session',route=>route.fulfill({
   status:200,
   contentType:'application/json',
   body:JSON.stringify({accessToken:'synthetic-token',refreshToken:'synthetic-refresh'})
  }));
  await accessErrorPage.route('http://121.40.203.12:8888/**',async route=>{
   const url=new URL(route.request().url());
   if(route.request().method()==='OPTIONS'){
    await route.fulfill({status:204,headers:corsHeaders(route.request()),body:''});
    return;
   }
   if(url.pathname==='/user/current'){
    accessChecks+=1;
    if(accessChecks===1){
     await route.fulfill({
      status:503,
      headers:corsHeaders(route.request()),
      body:JSON.stringify({code:'SERVICE_UNAVAILABLE',msg:'Synthetic permission failure',data:null})
     });
     return;
    }
    await route.fulfill({
     status:200,
     headers:corsHeaders(route.request()),
     body:envelope({userId:'access-user',name:'Access User'})
    });
    return;
   }
   if(url.pathname==='/permit/list/access-user'){
    await route.fulfill({
     status:200,
     headers:corsHeaders(route.request()),
     body:envelope([])
    });
    return;
   }
   await route.fulfill({
    status:200,
    headers:corsHeaders(route.request()),
    body:envelope(null)
   });
  });
  await accessErrorPage.goto(`${origin}/device-track?dataSource=test`,{waitUntil:'domcontentloaded'});
  await accessErrorPage.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  await accessErrorPage.locator('.device-track-state--access-error').waitFor({state:'visible'});
  assert.match(
   await accessErrorPage.locator('.device-track-state--access-error').innerText(),
   /Access check unavailable/
  );
  await accessErrorPage.getByRole('button',{name:'Retry',exact:true}).click();
  await accessErrorPage.locator('.device-track-state--access-error').waitFor({state:'hidden'});
  assert.equal(
   await accessErrorPage.getByRole('searchbox',{name:'Search for product or logger serial number'}).isEnabled(),
   true
  );
  await accessErrorContext.close();

  if(liveRequested){
   const liveContext=await browser.newContext({viewport:{width:1400,height:1000}});
   const livePage=await liveContext.newPage();
   await livePage.goto(`${origin}/device-track?dataSource=test`,{waitUntil:'domcontentloaded'});
   await livePage.waitForFunction(()=>document.documentElement.dataset.ready==='true');
   const liveSearch=livePage.getByRole('searchbox',{name:'Search for product or logger serial number'});
   await liveSearch.fill('BATMQMOCK4');
   let liveReadSucceeded=true;
   try{
    await livePage.locator('.device-track-card').waitFor({state:'visible',timeout:20_000});
   }catch(error){
    liveReadSucceeded=false;
    const errorState=livePage.locator('.device-track-state--error');
    if(!await errorState.isVisible()){
     throw error;
    }
    console.log('Device track live test skipped: the controlled test API is unavailable.');
   }
   if(liveReadSucceeded){
    assert.match(await livePage.locator('.device-track-card').innerText(),/BATMQMOCK4/);
    assert.match(await livePage.locator('.device-track-card').innerText(),/SM-C1000V-G3/);
    assert.match(await livePage.locator('.device-track-card').innerText(),/Sub-Master BMS/);
    assert.equal(
     await livePage.locator('.device-track-plant-link').count(),
     1,
     'the controlled test record links to the current plant'
    );
   }
   await liveContext.close();
  }else{
   console.log('Device track live test skipped: set WATTDESK_DEVICE_TRACK_LIVE=1 to run it.');
  }

  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({ok:true,live:liveRequested,errors},null,2));
 }finally{
  await browser?.close();
  preview.kill();
 }
}

main().catch(error=>{
 console.error(error?.stack||error);
 process.exitCode=1;
});
