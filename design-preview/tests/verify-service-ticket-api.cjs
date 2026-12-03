const {chromium,launchOptions,previewURL}=require('./runtime.cjs');
const assert=require('node:assert/strict');

const origin=new URL(previewURL).origin;

(async()=>{
  const browser=await chromium.launch({...launchOptions,headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1545,height:1252},deviceScaleFactor:1});
    const errors=[];
    const requests=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',message=>{
      if(message.type()==='error')errors.push(message.text());
    });
    page.on('response',response=>{
      if(response.status()>=400)errors.push(`${response.status()} ${response.url()}`);
    });
    page.on('request',request=>{
      const url=new URL(request.url());
      if(
        url.pathname.includes('/workOrder')||
        url.pathname.endsWith('/v2/plant/list/currentUser/page')||
        url.pathname.endsWith('/user/list')||
        url.pathname.endsWith('/company/list')
      )requests.push({
        method:request.method(),
        path:url.pathname,
        body:request.postData()||'',
      });
    });

    await page.goto(`${origin}/service?dataSource=test`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
    await page.waitForFunction(()=>{
      const cards=[...document.querySelectorAll('.service-card:not(.service-card--loading)')];
      return cards.length>0||document.querySelector('.service-empty-title')?.textContent?.includes('could not');
    },{timeout:20_000});

    assert.equal(
      (await page.locator('.service-empty-title').textContent()).includes('could not'),
      false,
    );
    const cards=page.locator('.service-card:not(.service-card--loading)');
    assert.ok(await cards.count()>0,'live Service Ticket list returns cards');
    const ticketIDs=await cards.evaluateAll(nodes=>nodes.map(node=>node.dataset.ticketId));
    assert.ok(ticketIDs.every(id=>id&&!id.startsWith('st-')),'live cards do not use local sample IDs');
    assert.ok(
      await page.locator('.service-card-number').evaluateAll(nodes=>
        nodes.every(node=>node.textContent.trim().startsWith('NO.'))
      ),
      'live work order numbers keep the NO. prefix',
    );
    assert.ok(
      requests.some(request=>
        request.method==='POST'&&request.path.endsWith('/workOrder/list')
      ),
      'the list is loaded through POST /workOrder/list',
    );
    await page.screenshot({path:'tests/output/service-ticket-api-list.png'});

    await page.goto(`${origin}/plants?dataSource=test`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
    await page.locator('.plants-row').first().waitFor({timeout:20_000});
    const plantId=await page.locator('.plants-row').first().getAttribute('data-id');
    await page.locator('.plants-row').first().click();
    await page.locator('.plant-overview-live-tickets').waitFor({timeout:20_000});
    const overviewTicket=page.locator(
      '.plant-overview-live-tickets .plant-overview-ticket'
    ).first();
    await overviewTicket.waitFor({timeout:20_000});
    await overviewTicket.click();
    await page.waitForURL(url=>
      url.pathname===`/plants/${plantId}/tickets`&&
      Boolean(url.searchParams.get('ticketId'))
    );
    await page.locator('.plant-service-tickets-modal .service-detail-title').waitFor({
      timeout:20_000
    });
    const directTicketUrl=page.url();
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
    await page.locator('.plant-service-tickets-modal .service-detail-title').waitFor({
      timeout:20_000
    });
    assert.equal(page.url(),directTicketUrl,'refresh restores the live plant ticket detail');
    await page.keyboard.press('Escape');
    await page.waitForURL(url=>url.pathname===`/plants/${plantId}`);
    await page.evaluate(()=>{
      window.__plantTicketInitialSkeletonCount=0;
      new MutationObserver(records=>{
        for(const record of records){
          for(const node of record.addedNodes){
            if(node.nodeType!==1)continue;
            if(node.matches?.('.plant-service-tickets-modal .service-card--loading')){
              window.__plantTicketInitialSkeletonCount+=1;
            }
            window.__plantTicketInitialSkeletonCount+=node.querySelectorAll?.(
              '.plant-service-tickets-modal .service-card--loading'
            ).length||0;
          }
        }
      }).observe(document.body,{childList:true,subtree:true});
    });
    await page.locator('.plant-overview-live-tickets .plant-overview-ops-head').click();
    await page.waitForURL(url=>
      url.pathname===`/plants/${plantId}/tickets`&&
      !url.searchParams.has('ticketId')
    );
    await page.locator('.plant-service-tickets-modal .service-board').waitFor({
      timeout:20_000
    });
    await page.waitForTimeout(800);
    assert.equal(
      await page.evaluate(()=>window.__plantTicketInitialSkeletonCount),
      0,
      'opening the live plant ticket modal uses the Overview summary without an initial skeleton flash'
    );
    assert.ok(
      requests.some(request=>
        request.method==='POST'&&
        request.path.endsWith('/workOrder/list')&&
        request.body.includes('"size":500')&&
        request.body.includes(`"plantId":"${plantId}"`)&&
        request.body.includes('"status":0')
      ),
      'the plant-scoped modal sends plantId and the default Ongoing status',
    );

    await page.goto(`${origin}/service?dataSource=test`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
    await page.locator('.service-card:not(.service-card--loading)').first().waitFor({timeout:20_000});
    await page.locator('.service-status-filter').click();
    await page.getByRole('menuitem',{name:'Closed'}).click();
    await page.waitForTimeout(700);
    assert.ok(
      requests.some(request=>
        request.method==='POST'&&
        request.path.endsWith('/workOrder/list')&&
        request.body.includes('"status":1')
      ),
      'the Closed filter sends status=1 to the work-order endpoint',
    );

    await page.goto(`${origin}/service?dataSource=test`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
    await page.locator('.service-card:not(.service-card--loading)').first().waitFor({timeout:20_000});
    const firstCard=page.locator('.service-card:not(.service-card--loading)').first();
    const firstID=await firstCard.getAttribute('data-ticket-id');
    await firstCard.click();
    await page.locator('.service-detail-title').waitFor({timeout:20_000});
    assert.equal(await page.locator('.service-detail-loading').count(),0);
    assert.equal(await page.locator('.service-detail-error').count(),0);
    assert.equal(new URL(page.url()).pathname,`/service/${firstID}`);
    assert.ok(
      requests.some(request=>
        request.method==='GET'&&request.path.endsWith(`/workOrder/${firstID}`)
      ),
      'opening a card requests the work-order detail',
    );
    assert.ok(
      requests.some(request=>
        request.method==='GET'&&request.path.endsWith(`/workOrder/reply/list/${firstID}`)
      ),
      'opening a card requests its reply tree',
    );
    assert.equal(await page.locator('.service-more-button').count(),1);
    assert.equal(await page.locator('.service-status-toggle').count(),1);
    assert.ok(await page.locator('.service-reply-editor--standalone').count()>=1);
    await page.screenshot({path:'tests/output/service-ticket-api-detail.png'});

    await page.goto(`${origin}/service?dataSource=test`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
    await page.waitForTimeout(150);
    await page.locator('.service-new-ticket').click();
    await page.waitForURL(/\/service\/new(?:[/?]|$)/);
    await page.locator('.service-detail-title-input').waitFor();
    assert.equal(await page.locator('.service-property-plant-trigger').count(),1);
    await page.locator('.service-property-plant-trigger').click();
    await page.locator('.service-plant-option').first().waitFor({timeout:20_000});
    assert.ok(await page.locator('.service-plant-option').count()>0);
    await page.locator('.service-plant-option').first()
      .locator('.plants-filter-condition-choice').click();
    const newTicketBody=page.locator('.service-ticket-body-input');
    await newTicketBody.fill('Read-only mention check #');
    await page.locator('.service-mention-menu .wd-menu-row').first().waitFor({timeout:20_000});
    await page.keyboard.press('Escape');
    await page.waitForTimeout(320);
    await newTicketBody.fill('Read-only mention check @');
    await page.locator('.service-mention-menu .wd-menu-row').first().waitFor({timeout:20_000});
    assert.ok(requests.some(request=>
      request.method==='GET'&&request.path.endsWith('/v2/plant/list/currentUser/page')
    ));
    assert.ok(requests.some(request=>
      request.method==='GET'&&request.path.endsWith('/company/list')
    ));
    assert.ok(requests.some(request=>
      request.method==='GET'&&request.path.endsWith('/user/list')
    ));
    assert.equal(
      requests.some(request=>request.method!=='GET'&&
        request.path.endsWith('/workOrder')&&
        !request.path.endsWith('/workOrder/list')),
      false,
      'the browser test never mutates a shared test ticket',
    );
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({ok:true,ticketIDs,requests},null,2));
  }finally{
    await browser.close();
  }
})().catch(error=>{
  console.error(error);
  process.exit(1);
});
