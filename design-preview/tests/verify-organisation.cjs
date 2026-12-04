const assert=require('node:assert/strict');
const net=require('node:net');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {chromium,launchOptions}=require('./runtime.cjs');

const root=path.resolve(__dirname,'..');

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
      10_000,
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

async function main(){
  const port=await freePort();
  const preview=spawn(process.execPath,['server.js'],{
    cwd:root,
    env:{...process.env,WATTDESK_PREVIEW_PORT:String(port),WATTDESK_DATA_SOURCE:'stub'},
    stdio:['ignore','pipe','pipe'],
  });
  let browser;
  const errors=[];
  try{
    await waitForServer(preview);
    browser=await chromium.launch({...launchOptions,headless:true});
    const origin=`http://127.0.0.1:${port}`;
    const context=await browser.newContext({
      viewport:{width:1719,height:1261},
      deviceScaleFactor:1,
      permissions:['clipboard-read','clipboard-write'],
    });
    const page=await context.newPage();
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',message=>{
      if(message.type()==='error')errors.push(message.text());
    });

    await page.goto(`${origin}/organisation?glass=figma`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
    const ownView=page.locator('#own-company-view');
    await ownView.locator('.organisation-hero').waitFor({state:'visible'});
    assert.equal(await page.title(),'WattDesk · Wattsonic Technology');
    assert.equal(await ownView.isVisible(),true);
    assert.equal(await page.locator('.workspace-empty').isVisible(),false);
    assert.deepEqual(
      await page.locator('.organisation-view.is-own-company .organisation-header .wd-page-breadcrumb-item').allTextContents(),
      ['Wattsonic Technology'],
    );
    assert.equal(await ownView.locator('.organisation-tree-panel').count(),1);
    assert.equal(await ownView.locator('.organisation-tree-panel').isVisible(),false);
    assert.equal(
      await ownView.locator('.organisation-content').evaluate(content=>content.classList.contains('is-own-company')),
      true,
    );
    assert.match(await ownView.locator('.organisation-title').textContent(),/Wattsonic Technology/);
    assert.equal(await ownView.locator('.organisation-team-row').count(),4);
    assert.equal(await ownView.locator('.organisation-visitor-row').count(),2);
    assert.equal(await ownView.locator('.organisation-metric').count(),6);
    assert.deepEqual(
      await ownView.locator('.organisation-metric-label').allTextContents(),
      ['Total plants','End users','Country','Superior company','Website','Created'],
    );
    assert.deepEqual(
      await ownView.locator('.organisation-metric-column').nth(0).locator('.organisation-metric-label').allTextContents(),
      ['Total plants','End users','Country'],
    );
    assert.deepEqual(
      await ownView.locator('.organisation-metric-column').nth(1).locator('.organisation-metric-label').allTextContents(),
      ['Superior company','Website','Created'],
    );
    const leftMetricColumn=await ownView.locator('.organisation-metric-column').nth(0).boundingBox();
    const rightMetricColumn=await ownView.locator('.organisation-metric-column').nth(1).boundingBox();
    assert.ok(
      rightMetricColumn.x-(leftMetricColumn.x+leftMetricColumn.width)<=40,
      'metric columns keep only the intended gap instead of preserving an empty half-column',
    );
    assert.equal(
      await ownView.locator('.organisation-metric-action.is-copy').textContent(),
      'https://www.wattsonic.com',
    );
    const metricLayout=await ownView.locator('.organisation-metric').evaluateAll(nodes=>
      nodes.map(node=>{
        const box=node.getBoundingClientRect();
        return {
          label:node.querySelector('.organisation-metric-label')?.textContent,
          left:Math.round(box.left),
          top:Math.round(box.top)
        };
      })
    );
    const metricRows=Object.values(metricLayout.reduce((rows,item)=>{
      (rows[item.top]??=[]).push(item);
      return rows;
    },{}));
    assert.equal(metricRows.length,3,'company metrics use three rows');
    assert.deepEqual(
      metricRows.map(row=>row.sort((left,right)=>left.left-right.left).map(item=>item.label)),
      [
        ['Total plants','Superior company'],
        ['End users','Website'],
        ['Country','Created'],
      ],
      'the left column contains plants / users / country and the right contains parent / website / creation',
    );
    await ownView.locator('.organisation-code').click();
    await page.waitForFunction(()=>document.querySelector('#toast')?.textContent.includes('Company ID copied'));
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'951236');
    await ownView.locator('.organisation-metric-action.is-copy').click();
    await page.waitForFunction(()=>document.querySelector('#toast')?.textContent.includes('Company website copied'));
    assert.equal(
      await page.evaluate(()=>navigator.clipboard.readText()),
      'https://www.wattsonic.com',
    );
    assert.equal(await ownView.locator('.organisation-edit-button').isVisible(),true);
    await page.screenshot({path:path.join(__dirname,'output','organisation-own-company.png')});
    await ownView.locator('.organisation-edit-button').click();
    await page.getByRole('dialog').waitFor({state:'visible'});
    await page.waitForTimeout(420);
    await page.screenshot({path:path.join(__dirname,'output','organisation-company-edit-final.png')});
    assert.match(await page.getByRole('dialog').textContent(),/Edit company information/);
    await page.getByRole('button',{name:'Cancel'}).click();
    await page.getByRole('dialog').waitFor({state:'hidden'});
    await page.locator('.target-quick-search').click();
    await page.locator('.wd-search-fullscreen .wd-search-input').waitFor({state:'visible'});
    assert.equal(
      await page.evaluate(()=>document.activeElement?.classList.contains('wd-search-input')),
      true,
      'Quick search opens a focused fullscreen field from the organisation page',
    );
    await page.keyboard.press('Escape');
    await page.locator('.wd-search-fullscreen').waitFor({state:'detached',timeout:3000});
    assert.match(
      await ownView.locator('.organisation-team-card .organisation-card-subtitle').textContent(),
      /^4 people with access$/,
    );
    assert.equal(await ownView.locator('.organisation-person-options').count(),4);
    const teamCard=ownView.locator('.organisation-team-card');
    assert.equal(
      Math.round((await teamCard.locator('.organisation-card-heading').boundingBox()).width),
      Math.round((await teamCard.boundingBox()).width),
      'the collapsible header and its divider span the full card width',
    );
    const headingLeft=await teamCard.locator('.organisation-card-heading-copy').evaluate(node=>node.getBoundingClientRect().left);
    const rowLeft=await teamCard.locator('.organisation-person-identity').first().evaluate(node=>node.getBoundingClientRect().left);
    assert.ok(Math.abs(headingLeft-rowLeft)<=1,'card heading aligns with the row content inset');
    assert.equal(
      await teamCard.locator('.organisation-team-row').first().evaluate(row=>getComputedStyle(row,'::after').right),
      '0px',
    );
    assert.equal(
      await teamCard.locator('.organisation-team-row').first().evaluate(row=>getComputedStyle(row,'::after').left),
      '28px',
      'member dividers keep the left content inset while extending to the right edge',
    );
    const firstContactCopies=teamCard.locator('.organisation-team-row').first().locator('.organisation-contact-copy');
    await firstContactCopies.first().click();
    await page.waitForFunction(()=>document.querySelector('#toast')?.textContent.includes('Email copied'));
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'carl.wang@wattsonic.com');
    await firstContactCopies.nth(1).click();
    await page.waitForFunction(()=>document.querySelector('#toast')?.textContent.includes('Phone number copied'));
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'+86 122 5550 1225');
    const hoverRow=teamCard.locator('.organisation-team-row').first();
    await hoverRow.hover();
    assert.equal(
      Math.round((await hoverRow.boundingBox()).width),
      Math.round((await teamCard.boundingBox()).width),
      'member hover fill spans the full card width',
    );
    const workspaceBox=await page.locator('#home-workspace-panel').boundingBox();
    const scrollHostBox=await ownView.locator('.organisation-scroll-host').boundingBox();
    const contentBox=await ownView.locator('.organisation-content').boundingBox();
    assert.equal(
      await ownView.locator('.organisation-scroll-host > .wd-scroll-feedback').count(),
      1,
      'the page uses the shared scroll-feedback rail',
    );
    assert.ok(
      scrollHostBox.width>contentBox.width,
      'the scroll host reaches beyond the centered content column',
    );
    assert.ok(
      workspaceBox.x+workspaceBox.width-(scrollHostBox.x+scrollHostBox.width)>=16,
      'the page scroll host keeps a visible inset from the workspace edge',
    );
    const teamHeading=ownView.getByRole('button',{name:/Team management/});
    const teamBody=ownView.locator('.organisation-team-card .organisation-card-body');
    assert.equal(
      await teamHeading.locator('.organisation-card-disclosure').evaluate(icon=>getComputedStyle(icon).width),
      '18px',
    );
    assert.equal(
      await teamHeading.evaluate(button=>getComputedStyle(button).borderBottomLeftRadius),
      '0px',
      'expanded card keeps square lower corners on its header',
    );
    await teamHeading.click();
    await page.waitForTimeout(20);
    assert.equal(
      (await teamBody.evaluate(body=>body.getAnimations().length))>0,
      true,
      'card collapse uses the shared growth animation',
    );
    assert.equal(
      await teamHeading.evaluate(button=>button.classList.contains('is-collapsing')),
      true,
    );
    assert.equal(
      await teamHeading.evaluate(button=>getComputedStyle(button).borderBottomLeftRadius),
      '0px',
      'collapse keeps the header corners square until the content has finished closing',
    );
    assert.notEqual(
      await teamHeading.evaluate(button=>getComputedStyle(button).borderBottomColor),
      'rgba(0, 0, 0, 0)',
    );
    await teamBody.waitFor({state:'hidden'});
    assert.equal(await teamHeading.getAttribute('aria-expanded'),'false');
    assert.equal(
      await teamHeading.evaluate(button=>getComputedStyle(button).borderBottomLeftRadius),
      '18px',
      'lower header corners become round only after collapse completes',
    );
    assert.equal(
      await teamHeading.evaluate(button=>getComputedStyle(button).borderBottomColor),
      'rgba(0, 0, 0, 0)',
      'collapsed card removes the bottom divider',
    );
    assert.equal(
      Math.round((await teamCard.boundingBox()).height),
      Math.round((await teamHeading.boundingBox()).height),
      'collapsed card removes the body and trailing blank area',
    );
    await teamHeading.click();
    await teamBody.waitFor({state:'visible'});
    assert.equal(await teamHeading.getAttribute('aria-expanded'),'true');
    assert.equal(
      await teamHeading.evaluate(button=>button.classList.contains('is-expanding')),
      true,
    );
    assert.equal(
      await teamHeading.evaluate(button=>getComputedStyle(button).borderBottomLeftRadius),
      '18px',
      'opening keeps round header corners while the content grows',
    );
    await page.waitForTimeout(450);
    assert.equal(
      await teamHeading.evaluate(button=>getComputedStyle(button).borderBottomLeftRadius),
      '0px',
      'expanded header corners become square only after opening completes',
    );
    await teamHeading.click();
    await page.waitForTimeout(80);
    assert.equal(
      await teamHeading.evaluate(button=>button.classList.contains('is-collapsing')),
      true,
    );
    await teamHeading.click();
    await page.waitForTimeout(20);
    assert.equal(
      await teamHeading.evaluate(button=>button.classList.contains('is-expanding')),
      true,
    );
    assert.equal(
      await teamHeading.evaluate(button=>getComputedStyle(button).borderBottomLeftRadius),
      '18px',
      'mid-animation reversal keeps round corners while reopening',
    );
    await page.waitForTimeout(450);
    assert.equal(await teamHeading.getAttribute('aria-expanded'),'true');
    assert.equal(await teamBody.isVisible(),true);
    await ownView.locator('.organisation-person-options').first().click();
    assert.equal(
      await page.locator('.organisation-account-menu .wd-menu-row').filter({hasText:'Edit profile'}).isVisible(),
      true,
    );
    assert.deepEqual(
      await page.locator('.organisation-account-menu .wd-menu-row').evaluateAll(rows=>
        rows.map(row=>row.textContent.trim())
      ),
      ['Edit profile','Manage access','Reset password'],
    );
    await page.locator('.organisation-account-menu .wd-menu-row').filter({hasText:'Manage access'}).click();
    await page.getByRole('dialog').waitFor({state:'visible'});
    await page.waitForFunction(()=>document.querySelectorAll('.site-v2-account-permission-row').length>0);
    assert.equal(await page.locator('.site-v2-account-permission-row').count(),4);
    assert.equal(
      await page.locator('.site-v2-account-permission-row.is-granted').count()>0,
      true,
    );
    await page.waitForTimeout(420);
    await page.screenshot({path:path.join(__dirname,'output','organisation-permissions-final.png')});
    await page.getByRole('button',{name:'Cancel'}).click();
    await page.getByRole('dialog').waitFor({state:'hidden'});
    await ownView.locator('.organisation-person-options').first().click();
    await page.locator('.organisation-account-menu .wd-menu-row').filter({hasText:'Reset password'}).click();
    await page.getByRole('dialog').waitFor({state:'visible'});
    assert.equal(
      await page.locator('.plants-device-confirm-mark .plants-device-action-icon')
        .evaluate(icon=>getComputedStyle(icon).width),
      '28px',
    );
    await page.getByRole('button',{name:'Reset password'}).click();
    await page.getByRole('dialog').filter({hasText:'Password reset successful'})
      .waitFor({state:'visible',timeout:3000});
    assert.match(
      await page.getByRole('dialog').filter({hasText:'Password reset successful'}).textContent(),
      /Default password\s*Watt4freedom!/,
    );
    await page.waitForTimeout(260);
    await page.screenshot({path:path.join(__dirname,'output','organisation-password-reset-success.png')});
    await page.getByRole('button',{name:'Done'}).click();
    await page.getByRole('dialog').waitFor({state:'hidden'});
    await ownView.locator('.organisation-person-options').nth(1).click();
    await page.locator('.organisation-account-menu .wd-menu-row').filter({hasText:'Edit account'}).click();
    await page.getByRole('dialog').waitFor({state:'visible'});
    await page.waitForTimeout(420);
    await page.screenshot({path:path.join(__dirname,'output','organisation-account-edit-final.png')});
    await page.getByRole('button',{name:'Cancel'}).click();
    await page.getByRole('dialog').waitFor({state:'hidden'});
    assert.equal(
      await page.getByRole('button',{name:'Teams',exact:true}).getAttribute('aria-expanded'),
      'true',
      'the active own-company route reveals its collapsed Teams sidebar group',
    );
    assert.equal(
      await page.locator('.target-nav[data-route="org"]').isVisible(),
      true,
    );

    await page.goto(`${origin}/teams?glass=figma`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
    const teamsView=page.locator('#organisation-view');
    await teamsView.locator('.organisation-tree-row').first().waitFor({state:'visible'});
    assert.equal(await page.title(),'WattDesk · Your teams');
    assert.equal(
      await page.getByRole('button',{name:'Teams',exact:true}).getAttribute('aria-expanded'),
      'true',
      'the active route reveals its collapsed Teams sidebar group after refresh',
    );
    assert.equal(
      await page.locator('.target-nav[data-route="your-teams"]').isVisible(),
      true,
    );
    assert.equal(await page.locator('.organisation-view:not(.is-own-company)').isVisible(),true);
    assert.equal(await page.locator('.workspace-empty').isVisible(),false);
    assert.equal(
      await teamsView.locator('.organisation-header').evaluate(header=>header.getBoundingClientRect().height),
      40,
    );
    assert.deepEqual(
      await page.locator('.organisation-view:not(.is-own-company) .organisation-header .wd-page-breadcrumb-item').allTextContents(),
      ['Your teams'],
    );
    assert.equal(
      await teamsView.locator('.organisation-tree-row').count(),
      2,
      'the page starts with the company list and excludes the current company root',
    );
    assert.equal(
      await teamsView.locator('.organisation-tree-heading-count').textContent(),
      '4',
    );
    assert.equal(await teamsView.locator('.organisation-hero').count(),0);
    assert.equal(await teamsView.locator('.organisation-detail').isVisible(),false);
    assert.equal(
      await teamsView.locator('.organisation-tree-row').filter({hasText:/^Wattsonic Technology$/}).count(),
      0,
      'the current company root is not shown in the company list',
    );
    await page.screenshot({path:path.join(__dirname,'output','organisation-default.png')});

    await teamsView.locator('.organisation-tree-row').filter({hasText:'M-TEC Energy Systems GmbH'})
      .click();
    await teamsView.locator('.organisation-hero').waitFor({state:'visible'});
    assert.equal(await teamsView.locator('.organisation-detail').isVisible(),true);
    assert.equal(await teamsView.locator('.organisation-team-row').count(),2);
    assert.equal(await teamsView.locator('.organisation-visitor-row').count(),1);
    assert.equal(await teamsView.locator('.organisation-metric').count(),6);
    assert.equal(await teamsView.locator('.site-v2-map').count(),1);
    assert.match(
      await teamsView.locator('.site-v2-map').getAttribute('aria-label'),
      /M-TEC Energy Systems GmbH/,
    );
    assert.equal(await teamsView.locator('.site-v2-map-pin').count(),1);
    assert.match(
      await teamsView.locator('.site-v2-map-address').textContent(),
      /Aumühlweg 20/,
    );
    assert.equal(
      await teamsView.locator('.site-v2-map-address').evaluate(node=>getComputedStyle(node).fontSize),
      '14px',
    );
    await teamsView.locator('.site-v2-map-address').click();
    await page.waitForFunction(()=>
      document.querySelector('#toast')?.textContent.includes('Company address copied')
    );
    assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/Aumühlweg/);

    const superiorCompany=teamsView.locator('.organisation-metric')
      .filter({hasText:'Superior company'})
      .locator('.organisation-metric-action.is-link');
    assert.equal(await superiorCompany.textContent(),'Wattsonic Technology');
    await superiorCompany.click();
    await page.waitForFunction(()=>
      document.querySelector('.organisation-title')?.textContent.includes('Wattsonic Technology')
    );
    assert.equal(await teamsView.locator('.organisation-detail').isVisible(),true);
    await teamsView.locator('.organisation-tree-row').filter({hasText:'M-TEC Energy Systems GmbH'})
      .click();
    await page.waitForFunction(()=>
      document.querySelector('.organisation-title')?.textContent.includes('M-TEC Energy Systems')
    );

    const tree=teamsView.locator('.organisation-tree-panel');
    const treeRect=await tree.boundingBox();
    assert.ok(treeRect.width>=240&&treeRect.width<=260,'desktop company tree stays compact');
    const firstRowHeight=await teamsView.locator('.organisation-tree-row').first()
      .evaluate(row=>row.getBoundingClientRect().height);
    assert.ok(firstRowHeight>=34&&firstRowHeight<=36);

    assert.match(await teamsView.locator('.organisation-metric-value').nth(0).textContent(),/18/);
    assert.match(await teamsView.locator('.organisation-metric-value').nth(1).textContent(),/44/);

    await teamsView.locator('.organisation-plant-access-button').click();
    await page.locator('.organisation-plant-access-row').waitFor({state:'visible'});
    assert.equal(await page.locator('.organisation-plant-access-row').count(),1);
    assert.match(
      await page.locator('.organisation-plant-access-row').textContent(),
      /Sunrise Solar Station/,
    );
    await page.keyboard.press('Escape');

    const search=teamsView.getByRole('searchbox',{name:'Search companies'});
    await search.fill('north');
    assert.equal(await teamsView.locator('.organisation-tree-row').count(),1);
    assert.match(await teamsView.locator('.organisation-tree-heading-count').textContent(),/1 of 4/);
    await teamsView.locator('.organisation-tree-row').filter({hasText:'Wattsonic North Europe'}).click();
    await page.waitForFunction(()=>
      document.querySelector('.organisation-title')?.textContent.includes('North Europe')
    );
    assert.equal(await teamsView.locator('.organisation-team-row').count(),1);
    assert.equal(await teamsView.locator('.organisation-visitor-row').count(),0);

    await search.fill('M-TEC Service');
    assert.equal(await teamsView.locator('.organisation-tree-row').count(),3);
    assert.match(
      await teamsView.locator('.organisation-tree-row').last().textContent(),
      /M-TEC Service Europe/,
    );
    await page.screenshot({path:path.join(__dirname,'output','organisation-dark.png')});

    await page.goto(`${origin}/teams?companyId=company-mtec`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
    await page.locator('.organisation-hero').waitFor({state:'visible'});
    assert.match(await page.locator('.organisation-title').textContent(),/M-TEC Energy Systems/);
    assert.equal(new URL(page.url()).searchParams.get('companyId'),'company-mtec');

    await page.goto(`${origin}/teams`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
    await page.locator('.organisation-tree-row').first().waitFor({state:'visible'});
    assert.equal(
      await page.getByRole('button',{name:'Teams',exact:true}).getAttribute('aria-expanded'),
      'true',
      'refresh keeps the active Teams group expanded',
    );
    assert.equal(
      new URL(page.url()).pathname,
      '/teams',
      'refresh keeps the canonical organisation route',
    );
    if(!await page.locator('.organisation-hero').isVisible()){
      await page.locator('.organisation-tree-row').filter({hasText:'M-TEC Energy Systems GmbH'})
        .click();
      await page.locator('.organisation-hero').waitFor({state:'visible'});
    }
    await page.getByRole('button',{name:'Toggle light and dark mode'}).click();
    await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
    await page.screenshot({path:path.join(__dirname,'output','organisation-light.png')});

    await page.setViewportSize({width:520,height:980});
    await page.waitForTimeout(240);
    assert.equal(await page.locator('.organisation-team-column-head').isVisible(),false);
    assert.equal(
      await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),
      true,
      'organisation page has no horizontal page overflow at 520px',
    );
    await page.screenshot({path:path.join(__dirname,'output','organisation-mobile-light.png')});
    await page.goto(`${origin}/home`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
    assert.equal(
      await page.getByRole('button',{name:'Teams',exact:true}).getAttribute('aria-expanded'),
      'false',
      'the default Teams collapse state remains unchanged when no Teams route is active',
    );
    assert.deepEqual(errors,[]);
    await context.close();
  }finally{
    await browser?.close().catch(()=>{});
    preview.kill();
  }
}

main().catch(error=>{
  console.error(error);
  process.exitCode=1;
});
