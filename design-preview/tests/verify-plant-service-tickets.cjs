const {chromium,launchOptions,previewURL}=require('./runtime.cjs');
const assert=require('node:assert/strict');

const origin=new URL(previewURL).origin;
const settle=page=>page.evaluate(()=>Promise.all(document.getAnimations()
 .filter(animation=>animation.effect?.getComputedTiming().iterations!==Infinity)
 .map(animation=>animation.finished.catch(()=>{}))));

(async()=>{
 const browser=await chromium.launch({...launchOptions,headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1402,height:1261}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));

  await page.goto(`${origin}/plants/p02?device=inverter&glass=figma`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  await page.locator('.plant-overview-ticket-section .plant-overview-ticket').waitFor();
  assert.equal(await page.locator('.plant-overview-ticket-section .plant-overview-ticket').count(),1);
  assert.equal(
   (await page.locator('.plant-overview-ticket-section .plant-overview-ticket-state').textContent()).trim(),
   'ONGOING',
   'the Overview ticket card only shows ongoing service tickets'
  );
  const directTicketTitle=await page.locator(
   '.plant-overview-ticket-section .plant-overview-ticket-title'
  ).textContent();

  await page.locator('.plant-overview-ticket-section .plant-overview-ticket').click();
  await page.waitForFunction(()=>location.pathname==='/plants/p02/tickets');
  await page.locator('.plant-service-tickets-modal .service-detail-title').waitFor();
  await settle(page);

  assert.equal(
   (await page.locator('.plant-service-tickets-modal .plants-device-dialog-title').textContent()).trim(),
   'Service tickets'
  );
  assert.equal(
   (await page.locator('.plant-service-tickets-modal .service-detail-title').textContent()).trim(),
   directTicketTitle.trim(),
   'clicking the specific Overview ticket opens its detail directly'
  );
  assert.equal(
   new URL(page.url()).searchParams.has('ticketId'),
   true,
   'the direct detail state is represented in the route'
  );
  assert.deepEqual(
   await page.locator('.plants-detail .wd-page-breadcrumb-item').evaluateAll(items=>
    items.map(item=>item.textContent.trim())
   ),
   ['Plants','Silvio Bräuer'],
   'the Overview remains mounted underneath the modal'
  );

  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>location.pathname==='/plants/p02');
  await page.locator('.plant-overview-ticket-section').waitFor();

  await page.goto(`${origin}/plants/p06?device=inverter&glass=figma`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  await settle(page);
  assert.equal(
   await page.locator('.plant-overview-ticket-section .plant-overview-ticket').count(),
   0,
   'a closed ticket is not promoted into the Overview ongoing card'
  );
  assert.equal(
   (await page.locator('.plant-overview-ticket-section .plant-overview-empty-copy').textContent()).trim(),
   'No ongoing service tickets'
  );
  assert.equal(
   await page.locator('.plant-overview-ticket-section .plant-overview-ticket-empty .plants-icon').count(),
   0,
   'the ticket empty state matches the position of the fault prompt without adding an icon'
  );
  assert.equal(
   await page.locator('.plant-overview-ticket-section .plant-overview-empty-copy').evaluate(node=>getComputedStyle(node).whiteSpace),
   'nowrap',
   'the ongoing ticket empty state stays on one line'
  );
  await page.goto(`${origin}/plants/p02?device=inverter&glass=figma`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  await settle(page);
  await page.locator('.plant-overview-ticket-section .plant-overview-ops-head').click();
  await page.waitForFunction(()=>location.pathname==='/plants/p02/tickets');
  await page.locator('.plant-service-tickets-modal .service-card').first().waitFor();
  await settle(page);
  assert.equal(
   new URL(page.url()).searchParams.has('ticketId'),
   false,
   'clicking the card surface opens the list'
  );
  assert.equal(
   await page.locator('.plant-service-tickets-modal .service-card').count()>0,
   true,
   'the plant-scoped list reuses Service Ticket cards'
  );

  const listCard=page.locator('.plant-service-tickets-modal .service-card').first();
  const listTicketId=await listCard.getAttribute('data-ticket-id');
  await listCard.click();
  await page.locator('.plant-service-tickets-modal .service-detail-title').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('ticketId'),listTicketId);

  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  await page.locator('.plant-service-tickets-modal .service-detail-title').waitFor();
  assert.equal(
   new URL(page.url()).searchParams.get('ticketId'),
   listTicketId,
   'refresh restores the ticket detail route'
  );

  await page.goto(`${origin}/plants/p25/tickets?device=inverter&glass=figma`,{
   waitUntil:'domcontentloaded'
  });
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  await page.locator('.plant-service-tickets-modal .service-empty').waitFor();
  const plantName=(await page.locator('.plants-detail-title').textContent()).trim();
  const modalNewTicket=page.locator('.plant-service-tickets-modal .service-modal-new-ticket');
  assert.equal(await modalNewTicket.count(),1);
  assert.equal(await modalNewTicket.isVisible(),true);
  assert.equal(await modalNewTicket.evaluate(button=>button.classList.contains('wd-glass')),true);
  assert.deepEqual(
   await modalNewTicket.evaluate(button=>{
    const icon=button.querySelector('.service-icon');
    return [getComputedStyle(icon).width,getComputedStyle(icon).height];
   }),
   ['26px','26px'],
   'the inset plus glyph uses a larger icon box so its visible stroke matches the close X'
  );
  assert.ok(
   await modalNewTicket.evaluate(button=>{
    const toolbar=button.closest('.service-toolbar').getBoundingClientRect();
    return Math.abs(toolbar.right-button.getBoundingClientRect().right)<1;
   }),
   'the modal New ticket action is the right-most toolbar control'
  );
  assert.equal(
   (await page.locator('.plant-service-tickets-modal .service-empty-title').textContent()).trim(),
   'No service tickets yet'
  );
  assert.equal(
   (await page.locator('.plant-service-tickets-modal .service-empty-body').textContent()).trim(),
   'No service tickets are linked to this plant.'
  );
  assert.equal(
   await page.locator('.plant-service-tickets-modal .service-empty-action').isVisible(),
   false,
   'the untouched default Ongoing state is not described as a user filter'
  );
  await page.evaluate(()=>{
   window.__serviceTicketLoadingProbe=0;
   new MutationObserver(records=>{
    for(const record of records){
     for(const node of record.addedNodes){
      if(node.nodeType!==1)continue;
      if(node.matches?.('.service-card--loading'))window.__serviceTicketLoadingProbe+=1;
      window.__serviceTicketLoadingProbe+=node.querySelectorAll?.(
       '.service-card--loading'
      ).length||0;
     }
    }
   }).observe(document.querySelector('.plant-service-tickets-modal'),{
    childList:true,
    subtree:true
   });
  });
  await page.locator(
   '.plant-service-tickets-modal .service-scope-button[data-scope="created"]'
  ).click();
  await page.waitForFunction(()=>
   document.querySelector('.plant-service-tickets-modal .service-empty-title')
    ?.textContent==='No tickets match this view'
  );
  assert.equal(
   await page.evaluate(()=>window.__serviceTicketLoadingProbe),
   0,
   'filtering an empty plant list must not flash loading skeletons'
  );
  await page.locator('.plant-service-tickets-modal .plants-device-dialog-close').click();
  await page.waitForFunction(()=>!document.querySelector('.plant-service-tickets-modal'));
  assert.equal(
   (await page.locator(
    '.plant-overview-ticket-section .plant-overview-empty-copy'
   ).textContent()).trim(),
   'No ongoing service tickets'
  );
  await page.locator('.plant-overview-ticket-section .plant-overview-ops-head').click();
  await page.locator('.plant-service-tickets-modal .service-modal-new-ticket').click();
  await page.waitForURL(url=>
   url.pathname==='/service/new'&&url.searchParams.get('plantId')==='p25'
  );
  await page.locator('.service-property-plant-value').waitFor();
  assert.equal(
   (await page.locator('.service-property-plant-value').textContent()).trim(),
   plantName,
   'the new ticket page preselects the source plant'
  );
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({ok:true,ticketId:listTicketId}));
 }finally{
  await browser.close();
 }
})().catch(error=>{
 console.error(error);
 process.exit(1);
});
