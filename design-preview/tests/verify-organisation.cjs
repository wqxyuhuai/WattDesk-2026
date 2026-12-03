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
      viewport:{width:1345,height:1261},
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
    assert.equal(await teamsView.locator('.organisation-metric').count(),4);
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
    await teamsView.locator('.site-v2-map-address').click();
    await page.waitForFunction(()=>
      document.querySelector('#toast')?.textContent.includes('Company address copied')
    );
    assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/Aumühlweg/);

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
