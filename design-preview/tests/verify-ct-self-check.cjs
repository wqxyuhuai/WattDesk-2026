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
  await page.goto(`${origin}/plants/1766026824565043202/devices?device=inverter&serial=MQMOCKINV20&glass=figma`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  await page.locator('.plants-device-card').first().getByRole('button',{name:/^Open .+ settings$/}).click();
  await page.locator('.inverter-settings-window').waitFor({timeout:15000});
  await page.locator('[data-isw-go="ct"]').click();
  await page.waitForFunction(()=>document.querySelector('.isw-page:not(.isw-page--leaving)')?.dataset.page==='ct');
  await page.waitForFunction(()=>!document.querySelector('.isw-page--leaving')&&!document.querySelector('.isw-title-label--ghost'));
  const ctPage=page.locator('.isw-page[data-page="ct"]');
  assert.deepEqual(
   (await ctPage.locator(':scope>.isw-group-title').allTextContents()).map(text=>text.trim()),
   ['CT Self-check','Self-check status','Self-check history'],
   'CT page keeps the self-check controls and shows both result states above history'
  );
  assert.equal(await ctPage.locator('[data-isw-seg="ctCurrentMode"]').count(),1,'Current Mode is preserved');
  assert.equal(await ctPage.locator('.isw-table--readonly-data').count(),0,'the old result table is removed');
  assert.equal(await ctPage.locator('[data-isw-ct-result]').count(),2,'success and failure cards are both visible by default');
  const initialResults=await ctPage.evaluate(panel=>{
   const success=panel.querySelector('[data-isw-ct-result="success"]');
   const failure=panel.querySelector('[data-isw-ct-result="failure"]');
   const style=node=>getComputedStyle(node);
   return {
    successId:success?.dataset.iswCtResultId,
    failureId:failure?.dataset.iswCtResultId,
    successText:success?.innerText,
    failureText:failure?.innerText,
    successBorder:style(success).borderTopWidth,
    failureBorder:style(failure).borderTopWidth,
    successMask:style(success.querySelector('.isw-ct-result-icon')).maskImage,
    failureMask:style(failure.querySelector('.isw-ct-result-icon')).maskImage,
    successIconColor:style(success.querySelector('.isw-ct-result-icon')).color,
    failureIconColor:style(failure.querySelector('.isw-ct-result-icon')).color,
    successMinHeight:style(success).minHeight,
    failureTags:[...failure.querySelectorAll('.isw-ct-result-tag')].map(tag=>tag.textContent.trim())
   };
  });
  assert.match(initialResults.successText,/Self-check Success[\s\S]*Finished/);
  assert.match(initialResults.failureText,/Self-check Failed/);
  assert.equal(initialResults.successBorder,'0px','success result card has no stroke');
  assert.equal(initialResults.failureBorder,'0px','failure result card has no stroke');
  assert.equal(initialResults.successMask,initialResults.failureMask,'both result states reuse the CT check icon');
  assert.notEqual(initialResults.successIconColor,initialResults.failureIconColor,'result icons use semantic success and failure colours');
  assert.equal(initialResults.successMinHeight,'0px','result cards use content-driven height');
  assert.ok(initialResults.failureTags.length>=2,'failure result supports multiple error tags');
  assert.equal(
   await ctPage.locator('.isw-ct-results').evaluate(node=>getComputedStyle(node).gridTemplateColumns.split(' ').length),
   1,
   'success and failure cards are stacked vertically'
  );
  const initial=await ctPage.evaluate(panel=>{
   const table=panel.querySelector('.isw-ct-history-table');
   const rows=[...table.querySelectorAll('[data-isw-ct-history-row]')];
   const headings=[...table.querySelectorAll('[role="columnheader"]')].map(node=>node.textContent.trim());
   const reasonRow=rows.find(row=>row.querySelectorAll('.isw-ct-history-reason-tag').length>1);
   const reasonTags=[...reasonRow.querySelectorAll('.isw-ct-history-reason-tag')];
   return {
    headings,
    rows:rows.length,
    page:table.querySelector('.isw-ct-history-page').textContent.trim(),
    previous:table.querySelector('[data-isw-action="ctPrev"]').disabled,
    next:table.querySelector('[data-isw-action="ctNext"]').disabled,
    firstStatus:rows[0].querySelector('.isw-ct-history-status').textContent.trim(),
    multipleReasons:reasonTags.length,
    reasonTitles:reasonTags.map(tag=>tag.title),
    headerAlignments:[...table.querySelectorAll('[role="columnheader"]')].map(node=>getComputedStyle(node).textAlign),
    rowAlignments:[...rows[0].children].map(node=>getComputedStyle(node).textAlign)
   };
  });
  assert.deepEqual(initial.headings,['Start Time','Finish Time','Status','Running','Derating','Reason']);
  assert.equal(initial.rows,5,'history displays five rows per page');
  assert.equal(initial.page,'1 / 2');
  assert.equal(initial.previous,true,'Previous is disabled on the first page');
  assert.equal(initial.next,false,'Next is enabled while another page exists');
  assert.equal(initial.firstStatus,'Finished','FINISHED maps to Finished');
  assert.equal(initial.multipleReasons,2,'a failed history row can display multiple error tags');
  assert.ok(initial.reasonTitles.every(Boolean),'history error tags retain their full native titles');
  assert.deepEqual(initial.headerAlignments,['start','start','center','center','center','start'],'only Status, Running and Derating headings are centred');
  assert.deepEqual(initial.rowAlignments,['start','start','center','center','center','start'],'only Status, Running and Derating values are centred');
  await ctPage.locator('[data-isw-action="ctNext"]').click();
  assert.equal(await ctPage.locator('[data-isw-ct-history-row]').count(),3,'the final history page contains the remaining rows');
  assert.equal(await ctPage.locator('.isw-ct-history-page').textContent(),'2 / 2');
  assert.equal(await ctPage.locator('[data-isw-action="ctNext"]').isDisabled(),true);
  await ctPage.locator('[data-isw-action="ctPrev"]').click();
  assert.equal(await ctPage.locator('.isw-ct-history-page').textContent(),'1 / 2');
  await ctPage.locator('[data-isw-action="ctRun"]').click();
  assert.equal(await ctPage.locator('[data-isw-action="ctRun"]').isDisabled(),true,'self-check cannot be repeated while checking');
  await page.waitForFunction(expected=>{
   const node=document.querySelector('[data-isw-ct-result="derating"]');
   return node&&node.dataset.iswCtResultId!==expected;
  },initialResults.failureId,{timeout:3500});
  const failure=await ctPage.locator('[data-isw-ct-result="derating"]').evaluate(node=>({
   kind:node.dataset.iswCtResult,
   text:node.innerText,
   tags:[...node.querySelectorAll('.isw-ct-result-tag')].map(tag=>tag.textContent.trim())
  }));
  assert.equal(failure.kind,'derating');
  assert.match(failure.text,/Derating Operation/);
  assert.deepEqual(failure.tags,['L3 Reversed','CT Loss A']);
  assert.match(await ctPage.locator('[data-isw-ct-history-row]').first().innerText(),/L3 Reversed/);
  await ctPage.locator('[data-isw-action="ctRun"]').click();
  await page.waitForFunction(expected=>{
   const node=document.querySelector('[data-isw-ct-result="success"]');
   return node&&node.dataset.iswCtResultId!==expected;
  },initialResults.successId,{timeout:3500});
  const success=await ctPage.locator('[data-isw-ct-result="success"]').evaluate(node=>({
   kind:node.dataset.iswCtResult,
   text:node.innerText,
   time:node.querySelector('.isw-ct-result-time')?.textContent.trim(),
   dateTime:node.querySelector('.isw-ct-result-time')?.getAttribute('datetime')
  }));
  assert.equal(success.kind,'success');
  assert.match(success.text,/Self-check Success/);
  assert.match(success.time,/^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}$/);
  assert.ok(!Number.isNaN(Date.parse(success.dateTime)));
  assert.match(await ctPage.locator('[data-isw-ct-history-row]').first().innerText(),/No/);
  await page.screenshot({path:'tests/output/inverter-ct-self-check-final.png'});
  await page.setViewportSize({width:600,height:900});
  await page.waitForTimeout(280);
  const narrow=await ctPage.evaluate(panel=>({
   scrollWidth:panel.scrollWidth,
   clientWidth:panel.clientWidth,
   headDisplay:getComputedStyle(panel.querySelector('.isw-ct-history-head')).display
  }));
  assert.ok(narrow.scrollWidth<=narrow.clientWidth+1,'CT history does not create horizontal overflow');
  assert.equal(narrow.headDisplay,'none','narrow history rows use labeled stacked fields');
  await page.screenshot({path:'tests/output/inverter-ct-self-check-narrow.png'});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({ok:true,historyPages:2,resultStates:['derating','success'],narrow:true,errors},null,2));
 }finally{
  await browser.close();
 }
})().catch(error=>{console.error(error);process.exit(1)});
