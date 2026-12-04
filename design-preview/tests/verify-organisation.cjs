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
    let latestCurrentUser=null;
    await page.route('**/api/test/user/current',async route=>{
      const request=route.request();
      if(request.method()==='PUT'){
        const payload=request.postDataJSON();
        latestCurrentUser={
          name:payload.name,
          email:payload.email,
          sex:payload.sex,
          position:payload.position,
          mobile:payload.mobile,
          avatar:payload.avatar,
        };
        await route.fulfill({
          status:200,
          contentType:'application/json',
          body:JSON.stringify({code:'0000',msg:'',data:true}),
        });
        return;
      }
      await route.fulfill({
        status:200,
        contentType:'application/json',
        body:JSON.stringify({code:'0000',msg:'',data:latestCurrentUser}),
      });
    });
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',message=>{
      if(message.type()==='error')errors.push(message.text());
    });

    await page.goto(`${origin}/organisation?glass=figma`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
    const ownView=page.locator('#own-company-view');
    await ownView.locator('.organisation-hero').waitFor({state:'visible'});
    assert.deepEqual(
      await ownView.locator('.organisation-hero').evaluate(hero=>{
        const style=getComputedStyle(hero);
        return {
          background:style.backgroundColor,
          border:style.borderTopWidth,
          radius:style.borderTopLeftRadius,
        };
      }),
      {
        background:'rgba(0, 0, 0, 0)',
        border:'0px',
        radius:'0px',
      },
      'company overview uses the workspace surface instead of a container card',
    );
    const heroBox=await ownView.locator('.organisation-hero').boundingBox();
    const heroMapBox=await ownView.locator('.organisation-hero>.site-v2-map').boundingBox();
    assert.ok(Math.abs(heroBox.y-heroMapBox.y)<=1,'map begins at the top edge of the company information area');
    const contentBoxOwn=await ownView.locator('.organisation-content').boundingBox();
    const firstRowIdentityBox=await ownView.locator('.organisation-team-row .organisation-person-identity').first().boundingBox();
    assert.ok(
      Math.abs((heroBox.x-contentBoxOwn.x)-(firstRowIdentityBox.x-contentBoxOwn.x))<=1,
      'hero inset matches the content inset used by the directory rows',
    );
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
    const identityMarkBox=await ownView.locator('.organisation-hero-identity .organisation-company-mark').boundingBox();
    const identityTitleBox=await ownView.locator('.organisation-title').boundingBox();
    const editButtonBox=await ownView.locator('.organisation-edit-button').boundingBox();
    assert.ok(
      identityMarkBox.y+identityMarkBox.height<identityTitleBox.y,
      'the company logo sits above the company name and ID',
    );
    assert.ok(
      Math.abs(identityMarkBox.y-editButtonBox.y)<=1,
      'Edit button aligns with the top of the company logo',
    );
    assert.equal(
      await ownView.locator('.organisation-hero-actions').evaluate(node=>getComputedStyle(node).right),
      '12px',
      'Edit action keeps a safe right inset for hover and focus rings',
    );
    assert.equal(
      await ownView.locator('.organisation-hero-copy').evaluate(node=>getComputedStyle(node).paddingTop),
      '100px',
      'company overview uses the final top breathing room',
    );
    const organisationCodeBox=await ownView.locator('.organisation-code').boundingBox();
    const metricGridBoxOwn=await ownView.locator('.organisation-metrics').boundingBox();
    assert.ok(
      Math.abs(metricGridBoxOwn.y-(organisationCodeBox.y+organisationCodeBox.height)-40)<=1,
      'company ID and metric grid use the doubled 40px vertical gap',
    );
    const companyCodeBoxForPin=await ownView.locator('.organisation-code').boundingBox();
    const pinBox=await ownView.locator('.site-v2-map-pin').boundingBox();
    assert.ok(
      Math.abs((companyCodeBoxForPin.y+companyCodeBoxForPin.height/2)-(pinBox.y+pinBox.height/2))<=1,
      'map location control is vertically centered with the Company ID row',
    );
    assert.equal(await ownView.locator('.organisation-team-row').count(),4);
    assert.equal(await ownView.locator('.organisation-visitor-row').count(),2);
    assert.equal(
      await ownView.locator('.organisation-visitor-row[data-status="disabled"] .organisation-plant-access-empty').textContent(),
      '--',
      'visitors without plants use the compact empty placeholder',
    );
    assert.equal(await ownView.locator('.organisation-metric').count(),6);
    const skeletonProfiles=await page.evaluate(async()=>{
      const {createSkeleton}=await import('/src/components/skeleton.js');
      async function read(profile,width,height){
        const host=document.createElement('div');
        host.style.cssText=`position:fixed;left:-10000px;top:0;width:${width}px;height:${height}px`;
        document.body.append(host);
        const instance=createSkeleton({host,profile,delay:0});
        await new Promise(resolve=>setTimeout(resolve,20));
        const bars=[...host.querySelectorAll('[data-skeleton-part]')].map(node=>({
          part:node.dataset.skeletonPart,
          x:Number.parseFloat(node.style.left),
          y:Number.parseFloat(node.style.top),
          width:Number.parseFloat(node.style.width),
          height:Number.parseFloat(node.style.height),
        }));
        instance.destroy();
        host.remove();
        return bars;
      }
      return {
        detail:await read('organisation',800,620),
        tree:await read('organisation-tree',252,520),
      };
    });
    const parts=(rows,name)=>rows.filter(row=>row.part===name);
    assert.deepEqual(parts(skeletonProfiles.detail,'organisation-logo')[0],{
      part:'organisation-logo',x:12,y:100,width:64,height:64,
    });
    assert.deepEqual(parts(skeletonProfiles.detail,'organisation-title')[0],{
      part:'organisation-title',x:12,y:182,width:448,height:28,
    });
    assert.deepEqual(parts(skeletonProfiles.detail,'organisation-metric-icon')[0],{
      part:'organisation-metric-icon',x:12,y:275,width:16,height:16,
    });
    assert.deepEqual(parts(skeletonProfiles.detail,'organisation-directory-title')[0],{
      part:'organisation-directory-title',x:12,y:459,width:150,height:16,
    });
    assert.equal(parts(skeletonProfiles.detail,'organisation-row-avatar').length,4);
    assert.deepEqual(parts(skeletonProfiles.detail,'organisation-row-avatar')[0],{
      part:'organisation-row-avatar',x:12,y:528,width:32,height:32,
    });
    assert.ok(parts(skeletonProfiles.tree,'organisation-tree-mark').length>=10);
    assert.deepEqual(parts(skeletonProfiles.tree,'organisation-tree-mark')[0],{
      part:'organisation-tree-mark',x:8,y:12,width:16,height:16,
    });
    const mergedCurrentUser=await page.evaluate(async()=>{
      const {mergeCurrentUserRow}=await import('/src/pages/organisation/index.js');
      const unchanged=Object.freeze({id:'user-2',name:'Other user'});
      const rows=mergeCurrentUserRow([
        Object.freeze({id:'user-1',name:'Old name',gender:1,position:'Old role',mobile:'111'}),
        unchanged,
      ],{
        userId:'user-1',
        name:'Updated name',
        sex:2,
        position:'Updated role',
        mobile:'222',
        avatar:'/updated.png',
      });
      return {
        updated:rows[0],
        unchangedPreserved:rows[1]===unchanged,
        immutable:Object.isFrozen(rows[0]),
      };
    });
    assert.deepEqual(mergedCurrentUser.updated,{
      id:'user-1',name:'Updated name',gender:2,position:'Updated role',mobile:'222',avatar:'/updated.png',
    });
    assert.equal(mergedCurrentUser.unchangedPreserved,true);
    assert.equal(mergedCurrentUser.immutable,true);
    const metricLabels=await ownView.locator('.organisation-metric').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('aria-label')));
    assert.deepEqual(
      metricLabels.filter(label=>!label.startsWith('Created:')),
      [
        'Total plants: 236 plants',
        'Superior company: --',
        'End users: 127 end users',
        'Website: https://www.wattsonic.com',
        'Company address: Xinwu Qu, Wuxi Shi, Jiangsu, China',
      ],
    );
    assert.match(metricLabels[4],/^Created: Created .+ ago$/);
    assert.equal(
      await ownView.locator('.organisation-metric[aria-label^="Created:"] .organisation-metric-value').getAttribute('title'),
      '2023/10/26 16:44',
    );
    assert.equal(await ownView.locator('.organisation-metric-label').count(),0);
    assert.equal(await ownView.locator('.organisation-metric-icon').count(),6);
    const plantsMetricIcon=await ownView.locator('.organisation-metric-icon').first().evaluate(icon=>({
      tag:icon.tagName,
      mask:getComputedStyle(icon).getPropertyValue('--icon-mask'),
    }));
    assert.equal(plantsMetricIcon.tag,'SPAN');
    assert.match(
      plantsMetricIcon.mask,
      /\/home-assets\/asset-6\.svg/,
      'plant count reuses the sidebar Plants geometry through a neutral mask',
    );
    for(const [metric,file] of [
      ['Superior company','organisation'],
      ['End users','user'],
    ]){
      const mask=await ownView.locator(`.organisation-metric[aria-label^="${metric}:"] .organisation-metric-icon`)
        .evaluate(icon=>getComputedStyle(icon).getPropertyValue('--icon-mask'));
      assert.match(
        mask,
        new RegExp(`/home-assets/masks/${file}\\.svg`),
        `${metric} uses its opaque mask instead of the source SVG's 70% fill`,
      );
    }
    const firstMetricBoxes=await ownView.locator('.organisation-metric').first().evaluate(node=>{
      const icon=node.querySelector('.organisation-metric-icon').getBoundingClientRect();
      const copy=node.querySelector('.organisation-metric-copy').getBoundingClientRect();
      return {iconLeft:icon.left,iconRight:icon.right,copyLeft:copy.left,iconWidth:icon.width};
    });
    assert.ok(firstMetricBoxes.iconRight<firstMetricBoxes.copyLeft,'metric icon sits left of its label and value');
    assert.equal(Math.round(firstMetricBoxes.iconWidth),16);
    assert.equal(
      await ownView.locator('.organisation-metric-value').first().evaluate(node=>getComputedStyle(node).fontSize),
      '13px',
    );
    assert.deepEqual(
      await ownView.locator('.organisation-metric').first().evaluate(node=>({
        iconColor:getComputedStyle(node.querySelector('.organisation-metric-icon')).color,
        iconOpacity:getComputedStyle(node.querySelector('.organisation-metric-icon')).opacity,
        valueColor:getComputedStyle(node.querySelector('.organisation-metric-value')).color,
      })),
      {
        iconColor:'rgba(235, 235, 245, 0.7)',
        iconOpacity:'1',
        valueColor:'rgba(235, 235, 245, 0.7)',
      },
      'metric icons and values share the same secondary color in dark mode',
    );
    const organisationContentWidth=Math.round(
      (await ownView.locator('.organisation-content').boundingBox()).width,
    );
    const sharedContentMax=await page.evaluate(()=>
      Math.round(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--wd-page-content-max')))
    );
    assert.equal(
      organisationContentWidth,
      Math.min(sharedContentMax,800),
      'organisation content uses the final 800px column',
    );
    assert.equal(
      await ownView.locator('.organisation-metric[aria-label^="Website:"] .organisation-metric-action.is-copy').textContent(),
      'https://www.wattsonic.com',
    );
    const metricLayout=await ownView.locator('.organisation-metric').evaluateAll(nodes=>
      nodes.map(node=>{
        const box=node.getBoundingClientRect();
        return {
          label:node.getAttribute('aria-label')?.split(':')[0],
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
    assert.deepEqual(metricRows.map(row=>row.length),[2,2,2]);
    assert.deepEqual(
      metricRows.map(row=>row.sort((left,right)=>left.left-right.left).map(item=>item.label)),
      [
        ['Total plants','Superior company'],
        ['End users','Website'],
        ['Created','Company address'],
      ],
      'creation time and address share the third row after the duplicate country field is removed',
    );
    const metricColumns=metricRows.map(row=>row[1].left-row[0].left);
    assert.ok(
      Math.max(...metricColumns)-Math.min(...metricColumns)<=1,
      'company metric rows keep one consistent compact column gap',
    );
    const metricRowTops=[...new Set(metricLayout.map(item=>item.top))].sort((left,right)=>left-right);
    assert.deepEqual(
      metricRowTops.slice(1).map((top,index)=>top-metricRowTops[index]),
      [32,32],
      'three metric rows use a larger 12px vertical rhythm',
    );
    await ownView.locator('.organisation-code').click();
    await page.waitForFunction(()=>document.querySelector('#toast')?.textContent.includes('Company ID copied'));
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'951236');
    await ownView.locator('.organisation-metric[aria-label^="Website:"] .organisation-metric-action.is-copy').click();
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
    const companyDialog=page.getByRole('dialog');
    assert.equal(
      await companyDialog.locator('.organisation-dialog-logo .organisation-company-mark-fallback').textContent(),
      'WT',
      'company logo falls back to initials when no image exists',
    );
    const logoLayout=await companyDialog.locator('.organisation-dialog-logo-row').evaluate(row=>{
      const rowBox=row.getBoundingClientRect();
      const logo=row.querySelector('.organisation-dialog-logo').getBoundingClientRect();
      const button=row.querySelector('.organisation-dialog-logo-copy .wd-button').getBoundingClientRect();
      return {
        direction:getComputedStyle(row).flexDirection,
        align:getComputedStyle(row).alignItems,
        textAlign:getComputedStyle(row).textAlign,
        logoCentered:Math.abs((logo.left+logo.width/2)-(rowBox.left+rowBox.width/2))<=1,
        buttonCentered:Math.abs((button.left+button.width/2)-(rowBox.left+rowBox.width/2))<=1,
        buttonBelow:button.top>=logo.bottom,
      };
    });
    assert.deepEqual(logoLayout,{
      direction:'column',
      align:'center',
      textAlign:'center',
      logoCentered:true,
      buttonCentered:true,
      buttonBelow:true,
    },'company logo follows the centered contact-profile layout with its action below');
    assert.equal(
      await companyDialog.locator('.organisation-dialog-logo-label, .organisation-dialog-logo-hint').count(),
      0,
      'the company logo block omits redundant label and format hint copy',
    );
    const websiteInput=companyDialog.getByRole('textbox',{name:'Website'});
    await websiteInput.fill('ftp://wattsonic.com');
    await websiteInput.blur();
    await companyDialog.getByText('Enter a valid website URL.').waitFor({state:'visible'});
    await websiteInput.fill('www.wattsonic.com');
    await companyDialog.getByText('Enter a valid website URL.').waitFor({state:'hidden'});
    await websiteInput.fill('');
    await websiteInput.blur();
    assert.equal(
      await companyDialog.getByText('Enter a valid website URL.').isVisible(),
      false,
      'website remains optional',
    );
    await websiteInput.fill('https://www.wattsonic.com');
    await companyDialog.locator('input[type="file"]').setInputFiles({
      name:'company-logo.png',
      mimeType:'image/png',
      buffer:Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        'base64',
      ),
    });
    await page.waitForFunction(()=>document.querySelector('.organisation-dialog-logo')?.dataset.hasImage!==undefined);
    assert.match(
      await companyDialog.locator('.organisation-company-mark-image').getAttribute('src'),
      /^data:image\/png/,
    );
    assert.equal(
      await companyDialog.getByRole('button',{name:'Change logo'}).isVisible(),
      true,
    );
    await page.screenshot({path:path.join(__dirname,'output','organisation-company-logo-uploaded.png')});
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
    assert.equal(await ownView.locator('.organisation-team-row .organisation-person-options').count(),4);
    assert.equal(await ownView.locator('.organisation-visitor-row .organisation-person-options').count(),2);
    const teamCard=ownView.locator('.organisation-team-card');
    const teamHeading=ownView.getByRole('button',{name:/Team management/});
    assert.equal(
      Math.round((await teamCard.locator('.organisation-card-heading').boundingBox()).width),
      Math.round((await teamCard.boundingBox()).width),
      'the section header and member rows share the same hover geometry',
    );
    assert.deepEqual(
      await teamCard.evaluate(card=>{
        const style=getComputedStyle(card);
        return {
          background:style.backgroundColor,
          border:style.borderTopWidth,
          radius:style.borderRadius,
          shadow:style.boxShadow,
        };
      }),
      {
        background:'rgba(0, 0, 0, 0)',
        border:'0px',
        radius:'0px',
        shadow:'none',
      },
      'team directory is separated by lines instead of an obvious card surface',
    );
    const headingLeft=await teamCard.locator('.organisation-card-heading-copy').evaluate(node=>node.getBoundingClientRect().left);
    const rowLeft=await teamCard.locator('.organisation-person-identity').first().evaluate(node=>node.getBoundingClientRect().left);
    assert.ok(Math.abs(headingLeft-rowLeft)<=1,'card heading aligns with the row content inset');
    const firstTeamRow=teamCard.locator('.organisation-team-row').first();
    assert.equal(
      await firstTeamRow.evaluate(row=>getComputedStyle(row,'::after').content),
      'none',
      'member rows no longer draw separator lines',
    );
    assert.equal(
      await teamCard.locator('.organisation-team-column-head').count(),
      0,
      'the member column-header row is removed entirely',
    );
    assert.equal(
      Math.round((await firstTeamRow.locator('.wd-avatar').boundingBox()).width),
      32,
      'member avatars use the compact 32px size',
    );
    assert.equal(
      await firstTeamRow.locator('.wd-avatar').evaluate(node=>getComputedStyle(node).getPropertyValue('--wd-avatar-outline-width').trim()),
      '.5px',
      'member avatars use a finer outline than the shared default',
    );
    assert.equal(
      await firstTeamRow.locator('.organisation-person-name').textContent(),
      'Mr. Carl Wang',
      'gender title uses normal title case with the full member name',
    );
    assert.deepEqual(
      await firstTeamRow.locator('.organisation-person-name').evaluate(node=>({
        fontSize:getComputedStyle(node).fontSize,
        fontWeight:getComputedStyle(node).fontWeight,
      })),
      {fontSize:'14px',fontWeight:'510'},
      'member names use a lighter, more readable weight',
    );
    const identityLayout=await firstTeamRow.locator('.organisation-person-copy').evaluate(copy=>{
      const name=copy.querySelector('.organisation-person-name-group').getBoundingClientRect();
      const position=copy.querySelector('.organisation-person-position').getBoundingClientRect();
      return {
        stacked:position.top>=name.bottom,
        aligned:Math.abs(position.left-name.left)<=1,
      };
    });
    assert.deepEqual(identityLayout,{stacked:true,aligned:true},'position sits below the name on the same left edge');
    assert.equal(
      await firstTeamRow.locator('.organisation-admin-badge').isVisible(),
      true,
      'ADMIN stays beside the member name',
    );
    assert.deepEqual(
      await firstTeamRow.locator('.organisation-person-name-group').evaluate(group=>({
        centered:[...group.children].every((child,index)=>{
          if(index===0)return true;
          const first=group.children[0].getBoundingClientRect();
          const box=child.getBoundingClientRect();
          return Math.abs((first.top+first.height/2)-(box.top+box.height/2))<=2;
        }),
        leftToRight:[...group.children].every((child,index)=>{
          if(index===0)return true;
          return group.children[index-1].getBoundingClientRect().left<child.getBoundingClientRect().left;
        }),
      })),
      {centered:true,leftToRight:true},
      'name and ADMIN badge remain one line',
    );
    const alignedPositions=await teamCard.locator('.organisation-team-row .organisation-person-position').evaluateAll(nodes=>
      nodes.map(node=>Math.round(node.getBoundingClientRect().left))
    );
    assert.ok(
      Math.max(...alignedPositions)-Math.min(...alignedPositions)<=1,
      `positions share one left edge: ${alignedPositions.join(', ')}`,
    );
    assert.equal(
      await teamCard.locator('.organisation-team-row').nth(2).locator('.organisation-person-position').count(),
      0,
      'missing positions are not rendered',
    );
    const contactLayout=await firstTeamRow.locator('.organisation-contact').evaluate(contact=>{
      const children=[...contact.children].map(child=>child.getBoundingClientRect());
      return {
        columns:getComputedStyle(contact).gridTemplateColumns,
        paddingLeft:getComputedStyle(contact).paddingLeft,
        emailJustify:getComputedStyle(contact.children[0]).justifySelf,
        phoneJustify:getComputedStyle(contact.children[1]).justifySelf,
        sameTop:Math.abs(children[0].top-children[1].top)<=1,
        leftToRight:children[0].left<children[1].left,
      };
    });
    assert.equal(contactLayout.columns.split(' ').at(-1),'112px');
    assert.deepEqual(contactLayout.columns.split(' '),['190px','112px']);
    assert.equal(contactLayout.paddingLeft,'52px','team contact content gains wider left breathing room');
    assert.equal(contactLayout.emailJustify,'start','team email keeps one shared left edge inside its fixed column');
    assert.equal(contactLayout.phoneJustify,'start','phone numbers share a left-aligned fixed column');
    assert.equal(
      await firstTeamRow.evaluate(row=>{
        const identity=row.querySelector('.organisation-person-identity').getBoundingClientRect();
        const contact=row.querySelector('.organisation-contact');
        const contactBox=contact.getBoundingClientRect();
        const padding=Number.parseFloat(getComputedStyle(contact).paddingLeft);
        return Math.round(contactBox.left+padding-identity.right);
      }),
      60,
      'team email column starts after the reviewed 60px interval',
    );
    assert.equal(
      await firstTeamRow.evaluate(row=>{
        const contact=row.querySelector('.organisation-contact');
        const email=contact.children[0].getBoundingClientRect();
        const columnStart=contact.getBoundingClientRect().left+
          Number.parseFloat(getComputedStyle(contact).paddingLeft);
        return Math.round(email.left-columnStart);
      }),
      16,
      'email text shifts 16px right without changing the column geometry',
    );
    assert.equal(
      Math.round(
        await firstTeamRow.locator('.organisation-contact-copy').nth(1)
          .evaluate(node=>node.getBoundingClientRect().left)-
        await firstTeamRow.locator('.organisation-contact-copy').first()
          .evaluate(node=>node.getBoundingClientRect().right)
      ),
      75,
      'email and phone keep the reviewed 75px visual interval',
    );
    assert.equal(
      new Set(
        await teamCard.locator('.organisation-team-row .organisation-contact-copy:first-child')
          .evaluateAll(nodes=>nodes.map(node=>Math.round(node.getBoundingClientRect().left)))
      ).size,
      1,
      'every team email shares the same left edge',
    );
    assert.equal(
      new Set(
        await teamCard.locator('.organisation-team-row .organisation-contact-copy:nth-child(2)')
          .evaluateAll(nodes=>nodes.map(node=>Math.round(node.getBoundingClientRect().left)))
      ).size,
      1,
      'every team phone shares the same left edge',
    );
    assert.deepEqual(
      await firstTeamRow.locator('.organisation-contact-copy').evaluateAll(nodes=>
        nodes.map(node=>{
          const style=getComputedStyle(node);
          return [style.fontFamily,style.fontSize,style.fontWeight,style.lineHeight,style.letterSpacing,style.color];
        })
      ),
      await firstTeamRow.locator('.organisation-contact-copy').first().evaluate(node=>{
        const style=getComputedStyle(node);
        return [
          [style.fontFamily,style.fontSize,style.fontWeight,style.lineHeight,style.letterSpacing,style.color],
          [style.fontFamily,style.fontSize,style.fontWeight,style.lineHeight,style.letterSpacing,style.color],
        ];
      }),
      'email and phone share identical typography and color',
    );
    const contactCopies=firstTeamRow.locator('.organisation-contact-copy');
    await contactCopies.first().hover();
    await page.waitForTimeout(320);
    assert.notEqual(
      await contactCopies.nth(0).evaluate(node=>getComputedStyle(node).color),
      await contactCopies.nth(1).evaluate(node=>getComputedStyle(node).color),
      'hovering email does not darken phone',
    );
    await contactCopies.nth(1).hover();
    await page.waitForTimeout(320);
    assert.notEqual(
      await contactCopies.nth(1).evaluate(node=>getComputedStyle(node).color),
      await contactCopies.nth(0).evaluate(node=>getComputedStyle(node).color),
      'hovering phone does not darken email',
    );
    await page.mouse.move(2,2);
    await page.waitForTimeout(420);
    const visiblePageScroll=page.locator('.organisation-scroll:visible').first();
    await page.evaluate(()=>{
      const spacer=document.createElement('div');
      spacer.id='organisation-scroll-test-spacer';
      spacer.style.height='900px';
      spacer.style.flex='0 0 900px';
      document.querySelector('.organisation-team-list').append(spacer);
    });
    await firstTeamRow.scrollIntoViewIfNeeded();
    const scrollBefore=await visiblePageScroll.evaluate(node=>node.scrollTop);
    const firstTeamBox=await firstTeamRow.boundingBox();
    await page.mouse.move(firstTeamBox.x+firstTeamBox.width/2,firstTeamBox.y+firstTeamBox.height/2);
    await page.mouse.wheel(0,420);
    await page.waitForTimeout(260);
    assert.ok(
      await visiblePageScroll.evaluate(node=>node.scrollTop)>scrollBefore,
      'wheel scrolling remains available while hovering a member row',
    );
    await visiblePageScroll.evaluate((node,top)=>{node.scrollTop=top},scrollBefore);
    await page.evaluate(()=>document.querySelector('#organisation-scroll-test-spacer')?.remove());
    await page.mouse.move(2,2);
    await page.waitForTimeout(420);
    assert.equal(contactLayout.sameTop,true);
    assert.equal(contactLayout.leftToRight,true,'email and phone use two adjacent columns');
    assert.equal(
      await firstTeamRow.locator('.organisation-contact-copy').first().evaluate(node=>node.scrollWidth<=node.clientWidth),
      true,
      'the email column is wide enough to show the full common address',
    );
    assert.ok(
      await firstTeamRow.locator('.organisation-contact-copy').first().evaluate(node=>{
        const range=document.createRange();
        range.selectNodeContents(node);
        const textWidth=range.getBoundingClientRect().width;
        return node.getBoundingClientRect().width-textWidth<=2;
      }),
      'the email action hugs its content instead of adding trailing blank space',
    );
    assert.equal(
      await ownView.locator('.organisation-team-row .organisation-status-pill').count()+
        await ownView.locator('.organisation-visitor-row .organisation-status-pill').count(),
      0,
      'team and visitor rows no longer render account-status labels',
    );
    assert.equal(
      await ownView.locator('.organisation-team-row .organisation-time, .organisation-visitor-row .organisation-time').count(),
      0,
      'created time is removed from Team and Visitor rows',
    );
    await page.mouse.move(2,2);
    await page.waitForFunction(()=>
      !document.querySelector('.organisation-team-row .organisation-person-options > .wd-glass-material')
    );
    const initialOptions=firstTeamRow.locator('.organisation-person-options');
    assert.deepEqual(
      await initialOptions.evaluate(button=>{
        const style=getComputedStyle(button);
        return {
          background:style.backgroundColor,
          shadow:style.boxShadow,
          glass:Boolean(button.querySelector(':scope>.wd-glass-material')),
        };
      }),
      {background:'rgba(0, 0, 0, 0)',shadow:'none',glass:false},
      'row actions start as a bare icon without a persistent glass surface',
    );
    await firstTeamRow.hover();
    await page.waitForFunction(()=>Boolean(document.querySelector('.organisation-team-row .organisation-person-options > .wd-glass-material')));
    assert.equal(await initialOptions.locator(':scope>.wd-glass-material').count(),1);
    await page.mouse.move(2,2);
    await page.waitForFunction(()=>!document.querySelector('.organisation-team-row .organisation-person-options > .wd-glass-material'));
    const titleBox=await teamCard.locator('.organisation-card-title').boundingBox();
    const arrowBox=await teamCard.locator('.organisation-card-disclosure').boundingBox();
    const optionsCenter=await initialOptions.evaluate(node=>{
      const box=node.getBoundingClientRect();
      return box.left+box.width/2;
    });
    const addMember=teamCard.getByRole('button',{name:'Add team member'});
    assert.equal(await addMember.isVisible(),true,'the permission-aware add-member control is restored');
    assert.ok(
      arrowBox.x-(titleBox.x+titleBox.width)>=4&&arrowBox.x-(titleBox.x+titleBox.width)<=8,
      'the disclosure sits immediately after the section title',
    );
    assert.equal(
      await teamCard.locator('.organisation-card-disclosure').evaluate(node=>getComputedStyle(node).top),
      '1px',
      'the disclosure is optically lowered against the title',
    );
    await teamCard.locator('.organisation-card-title-row').screenshot({
      path:path.join(__dirname,'output','organisation-directory-title-arrow.png'),
    });
    const addCenter=await addMember.evaluate(node=>{
      const box=node.getBoundingClientRect();
      return box.left+box.width/2;
    });
    assert.ok(Math.abs(addCenter-optionsCenter)<=1,'the add action aligns with the row Options column');
    await addMember.click();
    const addDialog=page.getByRole('dialog').filter({hasText:'Add team member'});
    await addDialog.waitFor({state:'visible'});
    const titleFieldLayout=await addDialog.locator('.organisation-dialog-gender-field').evaluate(field=>{
      const fieldBox=field.getBoundingClientRect();
      const selectBox=field.querySelector('.wd-select-trigger').getBoundingClientRect();
      return {
        width:Math.round(fieldBox.width),
        trailingGap:Math.round(fieldBox.right-selectBox.right),
        overflow:getComputedStyle(field).overflow,
        zIndex:getComputedStyle(field).zIndex,
        rowOverflow:getComputedStyle(field.closest('.organisation-dialog-name-row')).overflow,
        formOverflow:getComputedStyle(field.closest('.organisation-dialog-form')).overflow,
        shadow:getComputedStyle(field.querySelector('.wd-select-trigger')).boxShadow,
      };
    });
    assert.ok(titleFieldLayout.width>=80&&titleFieldLayout.width<=88);
    assert.equal(titleFieldLayout.trailingGap,0,'title select fills its compact grid column without a right gap');
    assert.equal(titleFieldLayout.overflow,'visible','title select shadow is not clipped by its field');
    assert.equal(titleFieldLayout.zIndex,'1');
    assert.equal(titleFieldLayout.rowOverflow,'visible');
    assert.equal(titleFieldLayout.formOverflow,'visible');
    assert.notEqual(titleFieldLayout.shadow,'none');
    assert.equal(
      await addDialog.locator('.organisation-required-mark').count(),
      3,
      'title, name and email are marked required',
    );
    assert.deepEqual(
      await addDialog.locator('.organisation-dialog-field-label').evaluateAll(nodes=>
        nodes.slice(0,3).map(node=>node.textContent.trim())
      ),
      ['Gender*','Name*','Email*'],
    );
    await addDialog.getByLabel('Name').fill('Test Member');
    await addDialog.getByLabel('Email').fill('test.member@example.com');
    await addDialog.getByLabel('Position').fill('Service engineer');
    await addDialog.getByLabel('Mobile').fill('+49 123 456 789');
    await page.waitForTimeout(420);
    await page.screenshot({path:path.join(__dirname,'output','organisation-add-member.png')});
    const addSubmit=addDialog.getByRole('button',{name:'Add member'});
    assert.equal(await addSubmit.isEnabled(),true,'completed add-member form enables submission');
    await addSubmit.click();
    await page.waitForTimeout(500);
    if(await addDialog.isVisible()){
      const debug=await addDialog.evaluate(dialog=>{
        const button=[...dialog.querySelectorAll('button')].find(node=>node.textContent.trim()==='Add member');
        const form=dialog.querySelector('form');
        return {
          buttonType:button?.type,
          buttonDisabled:button?.disabled,
          formPresent:Boolean(form),
          formValid:form?.checkValidity(),
          errors:[...dialog.querySelectorAll('.organisation-dialog-field-error')].map(node=>({
            text:node.textContent,
            hidden:node.hidden,
          })),
        };
      });
      throw new Error(`Add member did not complete: ${await addDialog.textContent()} ${JSON.stringify(debug)}`);
    }
    const createdDialog=page.getByRole('dialog').filter({hasText:'Account created'});
    await createdDialog.waitFor({state:'visible'});
    assert.match(await createdDialog.textContent(),/Mr\. Test Member/);
    assert.match(await createdDialog.textContent(),/Watt4freedom!/);
    await createdDialog.getByRole('button',{name:'Copy all'}).click();
    const copiedCredentials=await page.evaluate(()=>navigator.clipboard.readText());
    assert.match(copiedCredentials,/Account: Mr\. Test Member/);
    assert.match(copiedCredentials,/Email: test\.member@example\.com/);
    assert.match(copiedCredentials,/Default password: Watt4freedom!/);
    assert.match(copiedCredentials,/Login: https:\/\/www\.wattdesk\.com/);
    await createdDialog.getByRole('button',{name:'Done'}).click();
    await createdDialog.waitFor({state:'detached'});
    await page.waitForFunction(()=>document.querySelectorAll('.organisation-team-row').length===5);
    const visitorCard=ownView.locator('.organisation-visitor-card');
    const firstVisitorRow=visitorCard.locator('.organisation-visitor-row').first();
    const noPhoneRow=visitorCard.locator('.organisation-visitor-row').filter({hasText:'Sara Lind'});
    assert.equal(await noPhoneRow.locator('.organisation-contact-line').count(),1);
    assert.equal(await noPhoneRow.locator('.organisation-contact').evaluate(node=>node.classList.contains('is-single')),true);
    const singleTeamIndex=await teamCard.locator('.organisation-team-row').evaluateAll(rows=>
      rows.findIndex(row=>row.querySelector('.organisation-contact.is-single'))
    );
    assert.ok(singleTeamIndex>=0,'a team member without a phone is available for truncation regression');
    const singleTeamEmail=teamCard.locator('.organisation-team-row').nth(singleTeamIndex)
      .locator('.organisation-contact-copy');
    const originalSingleEmail=await singleTeamEmail.textContent();
    const longEmailResult=await singleTeamEmail.evaluate(node=>{
      node.textContent='admin1232331232312@wattsonic.com';
      const style=getComputedStyle(node);
      return {
        overflow:style.textOverflow,
        clipped:node.scrollWidth>node.clientWidth,
        width:Math.round(node.getBoundingClientRect().width),
      };
    });
    assert.deepEqual(longEmailResult,{overflow:'ellipsis',clipped:true,width:190});
    await singleTeamEmail.evaluate((node,text)=>{node.textContent=text},originalSingleEmail);
    const plantAccessButton=firstVisitorRow.locator('.organisation-plant-access-button');
    assert.equal(
      await plantAccessButton.evaluate(node=>getComputedStyle(node).whiteSpace),
      'nowrap',
      'plant access counts stay on one line',
    );
    assert.deepEqual(
      await Promise.all([
        firstTeamRow.evaluate(row=>({
          gap:getComputedStyle(row).columnGap,
          identity:Math.round(row.querySelector('.organisation-person-identity').getBoundingClientRect().width),
        })),
        firstVisitorRow.evaluate(row=>({
          gap:getComputedStyle(row).columnGap,
          identity:Math.round(row.querySelector('.organisation-person-identity').getBoundingClientRect().width),
        })),
      ]),
      [
        {gap:'8px',identity:210},
        {gap:'8px',identity:210},
      ],
      'Team and Visitor rows share the tightened grid rhythm and wider name columns',
    );
    assert.deepEqual(
      await ownView.evaluate(()=>{
        const rows=[...document.querySelectorAll(
          '.organisation-team-row,.organisation-visitor-row'
        )];
        return {
          timesRemoved:rows.every(row=>row.querySelectorAll('.organisation-time').length===0),
          contactsExposeFullValue:rows.every(row=>
            [...row.querySelectorAll('.organisation-contact-copy')]
              .every(node=>node.title===node.textContent)
          ),
        };
      }),
      {timesRemoved:true,contactsExposeFullValue:true},
      'created time is hidden while truncated contact values keep their full hover text',
    );
    assert.equal(
      await visitorCard.evaluate(card=>getComputedStyle(card).borderTopWidth),
      '0px',
      'visitor section has no separator rule above it',
    );
    const visitorGap=await ownView.evaluate(()=>{
      const team=document.querySelector('.organisation-team-card').getBoundingClientRect();
      const visitors=document.querySelector('.organisation-visitor-card').getBoundingClientRect();
      return Math.round(visitors.top-team.bottom);
    });
    assert.ok(visitorGap>=22&&visitorGap<=26,'team and visitor sections keep a 24px breathing gap');
    const addVisitor=visitorCard.getByRole('button',{name:'Add visitor'});
    assert.equal(await addVisitor.isVisible(),true,'visitor add control is available with visitor-management permission');
    const teamAddCenter=await addMember.evaluate(node=>{
      const box=node.getBoundingClientRect();
      return box.left+box.width/2;
    });
    const visitorAddCenter=await addVisitor.evaluate(node=>{
      const box=node.getBoundingClientRect();
      return box.left+box.width/2;
    });
    assert.ok(Math.abs(teamAddCenter-visitorAddCenter)<=1,'team and visitor add controls share the right-hand column');
    await addVisitor.click();
    const visitorDialog=page.getByRole('dialog').filter({hasText:'Add visitor'});
    await visitorDialog.waitFor({state:'visible'});
    assert.equal(
      await visitorDialog.locator('.organisation-dialog-field-label').first().textContent(),
      'Gender*',
      'the visitor gender label matches the member form',
    );
    const initialPlantPickerHeight=await visitorDialog.locator('.organisation-visitor-plant-picker')
      .evaluate(node=>node.offsetHeight);
    const firstPlantOption=visitorDialog.getByRole('checkbox',{name:'Sunrise Solar Station'});
    await firstPlantOption.waitFor({state:'visible'});
    assert.equal(
      await visitorDialog.locator('.organisation-visitor-plant-picker').evaluate(node=>node.offsetHeight),
      initialPlantPickerHeight,
      'visitor plant picker keeps a stable height while async options load',
    );
    assert.equal(initialPlantPickerHeight,210);
    assert.equal(await visitorDialog.locator('.organisation-visitor-plant-option input').count(),0);
    assert.equal(await firstPlantOption.getAttribute('aria-checked'),'false');
    const longVisitorName='Jimmy Visitor Longname WWWWWWWWW';
    await visitorDialog.getByLabel('Name').fill(longVisitorName);
    await visitorDialog.getByLabel('Email').fill('test.visitor@example.com');
    await visitorDialog.getByLabel('Mobile').fill('+49 222 333 444');
    await firstPlantOption.click();
    assert.equal(await firstPlantOption.getAttribute('aria-checked'),'true');
    assert.equal(
      await firstPlantOption.locator('.organisation-visitor-plant-check').count(),
      1,
    );
    assert.equal(
      await visitorDialog.locator('.organisation-visitor-plant-count').textContent(),
      '1 selected',
    );
    await page.screenshot({path:path.join(__dirname,'output','organisation-add-visitor.png')});
    await visitorDialog.getByRole('button',{name:'Add visitor'}).click();
    const visitorCreated=page.getByRole('dialog').filter({hasText:'Visitor created'});
    await visitorCreated.waitFor({state:'visible'});
    assert.match(await visitorCreated.textContent(),new RegExp(`Mr\\. ${longVisitorName}`));
    await visitorCreated.getByRole('button',{name:'Copy all'}).click();
    const visitorCredentials=await page.evaluate(()=>navigator.clipboard.readText());
    assert.match(visitorCredentials,new RegExp(`Account: Mr\\. ${longVisitorName}`));
    assert.match(visitorCredentials,/Email: test\.visitor@example\.com/);
    await visitorCreated.getByRole('button',{name:'Done'}).click();
    await visitorCreated.waitFor({state:'detached'});
    await page.waitForFunction(()=>document.querySelectorAll('.organisation-visitor-row').length===3);
    assert.equal(
      await teamCard.locator('.organisation-team-row').last().getAttribute('data-status'),
      'disabled',
      'disabled team members sort after active members',
    );
    assert.equal(
      await visitorCard.locator('.organisation-visitor-row').last().getAttribute('data-status'),
      'disabled',
      'disabled visitors sort after active visitors',
    );
    assert.equal(await visitorCard.locator('.organisation-person-options').count(),3);
    const longVisitorRow=visitorCard.locator('.organisation-visitor-row').filter({hasText:longVisitorName});
    const longVisitorNameNode=longVisitorRow.locator('.organisation-person-name');
    assert.equal(await longVisitorNameNode.evaluate(node=>node.scrollWidth>node.clientWidth),true);
    await longVisitorNameNode.hover();
    const fullNamePopover=page.locator('.organisation-person-name-popover');
    await fullNamePopover.waitFor({state:'visible'});
    assert.equal(await fullNamePopover.textContent(),`Mr. ${longVisitorName}`);
    const fullNameTypography=await Promise.all([
      longVisitorNameNode.evaluate(node=>{
        const style=getComputedStyle(node);
        return {
          family:style.fontFamily,
          size:style.fontSize,
          weight:style.fontWeight,
          lineHeight:style.lineHeight,
          letterSpacing:style.letterSpacing,
        };
      }),
      fullNamePopover.evaluate(node=>{
        const style=getComputedStyle(node);
        return {
          family:style.fontFamily,
          size:style.fontSize,
          weight:style.fontWeight,
          lineHeight:style.lineHeight,
          letterSpacing:style.letterSpacing,
        };
      }),
    ]);
    assert.deepEqual(
      fullNameTypography[1],
      fullNameTypography[0],
      'the full-name popover inherits the hovered name typography',
    );
    assert.ok(
      (await fullNamePopover.boundingBox()).width<=Math.min(
        360,
        await longVisitorNameNode.evaluate(node=>node.scrollWidth)+32
      ),
      'the full-name popover hugs its content while retaining a readable maximum width',
    );
    await page.mouse.move(2,2);
    await fullNamePopover.waitFor({state:'detached'});
    const firstVisitorOptions=visitorCard.locator('.organisation-person-options').first();
    await firstVisitorOptions.click();
    const visitorMenu=page.locator('.organisation-account-menu').last();
    await visitorMenu.waitFor({state:'visible'});
    assert.deepEqual(
      await visitorMenu.locator('.wd-menu-row').evaluateAll(rows=>rows.map(row=>row.textContent.trim())),
      ['Edit visitor','Reset password','Disable visitor','Delete visitor'],
    );
    await visitorMenu.locator('.wd-menu-row').filter({hasText:'Edit visitor'}).click();
    const editVisitorDialog=page.getByRole('dialog').filter({hasText:'Edit visitor'});
    await editVisitorDialog.waitFor({state:'visible'});
    assert.equal(
      await editVisitorDialog.locator('.organisation-dialog-field-label').first().textContent(),
      'Gender*',
      'editing a visitor keeps the corrected gender label',
    );
    assert.equal(await editVisitorDialog.getByLabel('Email').isDisabled(),true);
    await editVisitorDialog.getByRole('button',{name:'Cancel'}).click();
    await editVisitorDialog.waitFor({state:'detached'});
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
    const teamBody=ownView.locator('.organisation-team-card .organisation-card-body');
    assert.equal(
      await teamHeading.locator('.organisation-card-disclosure').evaluate(icon=>getComputedStyle(icon).width),
      '18px',
    );
    assert.equal(
      await teamHeading.evaluate(button=>getComputedStyle(button).borderBottomLeftRadius),
      '10px',
      'the transparent hover header uses one rounded interaction surface',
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
      await teamHeading.locator('.organisation-card-disclosure').evaluate(icon=>icon.getAnimations().length>0),
      true,
      'the disclosure arrow rotates through the shared transition instead of snapping',
    );
    await teamBody.waitFor({state:'hidden'});
    assert.equal(await teamHeading.getAttribute('aria-expanded'),'false');
    await teamCard.locator('.organisation-card-title-row').screenshot({
      path:path.join(__dirname,'output','organisation-directory-title-arrow-collapsed.png'),
    });
    assert.equal(
      await teamHeading.locator('.organisation-card-disclosure').evaluate(icon=>new DOMMatrix(getComputedStyle(icon).transform).m42),
      -1,
      'the right-pointing disclosure is raised to the optical center',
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
    await page.waitForTimeout(450);
    assert.equal(await teamCard.evaluate(card=>getComputedStyle(card).backgroundColor),'rgba(0, 0, 0, 0)');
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
      ['Edit profile','Modify password'],
    );
    await page.locator('.organisation-account-menu .wd-menu-row').filter({hasText:'Modify password'}).click();
    const modifyPasswordDialog=page.getByRole('dialog').filter({hasText:'Modify password'});
    await modifyPasswordDialog.waitFor({state:'visible'});
    assert.equal(
      await modifyPasswordDialog.evaluate(dialog=>
        dialog.matches('.account-password-modal')||Boolean(dialog.querySelector('.account-password-modal'))
      ),
      true,
    );
    assert.equal(await modifyPasswordDialog.locator('input[aria-label="Current password"]').isVisible(),true);
    assert.equal(await modifyPasswordDialog.locator('input[aria-label="New password"]').isVisible(),true);
    assert.equal(await modifyPasswordDialog.locator('input[aria-label="Confirm password"]').isVisible(),true);
    await modifyPasswordDialog.getByRole('button',{name:'Cancel'}).click();
    await modifyPasswordDialog.waitFor({state:'detached'});
    await ownView.locator('.organisation-person-options').first().click();
    await page.locator('.organisation-account-menu .wd-menu-row').filter({hasText:'Edit profile'}).click();
    const editProfileDialog=page.getByRole('dialog',{name:'Edit account information'});
    await editProfileDialog.waitFor({state:'visible'});
    await editProfileDialog.getByLabel('Position').fill('Designer updated');
    await editProfileDialog.getByLabel('Mobile').fill('122999');
    await editProfileDialog.getByRole('button',{name:'Save changes'}).click();
    await editProfileDialog.waitFor({state:'detached'});
    await page.waitForFunction(()=>{
      const row=document.querySelector('.organisation-team-row');
      return row?.querySelector('.organisation-person-position')?.textContent==='Designer updated'
        &&row?.querySelector('.organisation-contact-copy[title="122999"]');
    });
    assert.match(await firstTeamRow.textContent(),/Designer updated/);
    assert.match(await firstTeamRow.textContent(),/122999/);
    await ownView.locator('.organisation-person-options').nth(1).click();
    assert.deepEqual(
      await page.locator('.organisation-account-menu .wd-menu-row').evaluateAll(rows=>
        rows.map(row=>row.textContent.trim())
      ),
      ['Edit account','Manage access','Reset password','Disable account'],
    );
    await page.locator('.organisation-account-menu .wd-menu-row').filter({hasText:'Manage access'}).click();
    await page.getByRole('dialog').waitFor({state:'visible'});
    await page.waitForFunction(()=>document.querySelectorAll('.site-v2-account-permission-row').length>0);
    assert.equal(await page.locator('.site-v2-account-permission-row').count(),4);
    assert.equal(
      await page.locator('.site-v2-account-permission-row.is-granted').count()>0,
      true,
    );
    const permissionColors=await page.locator('.site-v2-account-permission-row').first().evaluate(row=>{
      const icon=row.querySelector('.organisation-permission-icon');
      const text=row.querySelector('.site-v2-account-permission-name');
      return {
        tag:icon?.tagName,
        iconColor:getComputedStyle(icon).color,
        textColor:getComputedStyle(text).color,
        opacity:getComputedStyle(icon).opacity,
      };
    });
    assert.equal(permissionColors.tag,'SPAN');
    assert.equal(permissionColors.iconColor,permissionColors.textColor);
    assert.equal(permissionColors.opacity,'1');
    await page.waitForTimeout(420);
    await page.screenshot({path:path.join(__dirname,'output','organisation-permissions-final.png')});
    await page.getByRole('button',{name:'Cancel'}).click();
    await page.getByRole('dialog').waitFor({state:'hidden'});
    await ownView.locator('.organisation-person-options').nth(1).click();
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
    const themeToggle=page.getByRole('button',{name:'Toggle light and dark mode'});
    await themeToggle.click();
    await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
    const lightSecondaryColors=await page.evaluate(()=>{
      const normalize=value=>String(value||"")
        .replace(/\s+/g,"")
        .split(",.")
        .join(",0.");
      const secondary=normalize(
        getComputedStyle(document.documentElement).getPropertyValue("--wd-label-secondary")
      );
      const subtitle=getComputedStyle(
        document.querySelector(".organisation-team-card .organisation-card-subtitle")
      ).color;
      const position=getComputedStyle(
        document.querySelector(".organisation-team-row .organisation-person-position")
      ).color;
      return {
        secondary,
        subtitle:normalize(subtitle),
        position:normalize(position),
      };
    });
    assert.equal(lightSecondaryColors.subtitle,lightSecondaryColors.secondary);
    assert.equal(lightSecondaryColors.position,lightSecondaryColors.secondary);
    await page.waitForTimeout(700);
    await page.screenshot({path:path.join(__dirname,'output','organisation-directory-light.png')});
    await themeToggle.click();
    await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark');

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
    const defaultTeamsContentBox=await teamsView.locator('.organisation-content').boundingBox();
    const defaultTeamsTreeBox=await teamsView.locator('.organisation-tree-panel').boundingBox();
    const defaultScrollHostBox=await teamsView.locator('.organisation-scroll-host').boundingBox();
    assert.equal(
      Math.round(defaultTeamsContentBox.width),
      organisationContentWidth,
      'the default company list uses the same 800px page column as Wattsonic Technology',
    );
    assert.equal(
      Math.round(defaultTeamsTreeBox.width),
      Math.round(defaultTeamsContentBox.width),
      'the unselected company list fills the page column before a company is opened',
    );
    assert.ok(
      Math.abs(
        (defaultTeamsTreeBox.y+defaultTeamsTreeBox.height)
        -(defaultScrollHostBox.y+defaultScrollHostBox.height)
      )<=1,
      'the unselected company canvas extends to the bottom of the workspace',
    );
    assert.equal(
      await teamsView.locator('.organisation-tree-panel').evaluate(node=>getComputedStyle(node).overflow),
      'visible',
      'the unselected company canvas does not clip edge shadows',
    );
    assert.equal(
      await teamsView.locator('.organisation-tree-scroll').evaluate(node=>
        getComputedStyle(node).getPropertyValue('--wd-scroll-feedback-top-fade').trim()
      ),
      '24px',
      'the company tree reserves the shared 24px top fade under its search header',
    );
    await page.screenshot({path:path.join(__dirname,'output','organisation-default.png')});

    await teamsView.locator('.organisation-tree-row').filter({hasText:'M-TEC Energy Systems GmbH'})
      .click();
    await teamsView.locator('.organisation-hero').waitFor({state:'visible'});
    await page.waitForTimeout(320);
    const selectedTreeRow=teamsView.locator('.organisation-tree-row[data-selected="true"]').first();
    assert.equal(
      await selectedTreeRow.getAttribute('aria-expanded'),
      'true',
      'selecting a company also expands its child companies',
    );
    assert.ok(
      await teamsView.locator('.organisation-tree-row').count()>2,
      'selecting a parent inserts its child rows immediately',
    );
    assert.equal(
      await selectedTreeRow.evaluate(row=>getComputedStyle(row).borderRadius),
      '999px',
      'the selected company uses a fully rounded left and right pill',
    );
    const openedContentBox=await teamsView.locator('.organisation-content').boundingBox();
    const openedTreeBox=await teamsView.locator('.organisation-tree-panel').boundingBox();
    const openedDetailBox=await teamsView.locator('.organisation-detail').boundingBox();
    const openedScrollBox=await teamsView.locator('.organisation-scroll').boundingBox();
    const openedDetailScrollBox=await teamsView.locator('.organisation-detail-scroll').boundingBox();
    assert.ok(
      openedContentBox.width>defaultTeamsContentBox.width,
      'opening a company expands the master-detail page column',
    );
    assert.equal(
      Math.round(openedDetailBox.width),
      Math.round(defaultTeamsContentBox.width),
      'the company detail keeps the standard 800px content width',
    );
    assert.ok(
      Math.abs((openedTreeBox.x-openedScrollBox.x))<=1,
      'the selected company index docks to the far left of the workspace',
    );
    assert.ok(
      Math.abs(
        ((openedTreeBox.x+openedTreeBox.width)+(openedScrollBox.x+openedScrollBox.width))/2
        -(openedDetailBox.x+openedDetailBox.width/2)
      )<=1,
      'the fixed company detail is centered in the space to the right of the company index',
    );
    assert.ok(
      openedDetailScrollBox.width>=openedDetailBox.width+48,
      'the detail scroll viewport keeps shadow gutters outside the 800px content area',
    );
    assert.equal(
      await teamsView.locator('.organisation-tree-panel').evaluate(node=>getComputedStyle(node).overflow),
      'visible',
      'the company index does not clip the search field shadow',
    );
    const fixedScrollGeometry=await teamsView.evaluate(view=>{
      const detailHost=view.querySelector('.organisation-scroll-host');
      const treeHost=view.querySelector('.organisation-tree-scroll-host');
      const rail=(host,node=host.querySelector(':scope > .wd-scroll-feedback'))=>{
        const box=node.getBoundingClientRect();
        const hostBox=host.getBoundingClientRect();
        const styleTop=Number.parseFloat(node.style.top)||0;
        const styleHeight=Number.parseFloat(node.style.height)||0;
        return {
          bottomGap:box.height
            ?Math.round(hostBox.bottom-box.bottom)
            :Math.round(hostBox.height-styleTop-styleHeight),
          height:Math.round(box.height||styleHeight),
          rightInset:Math.round(Number.parseFloat(getComputedStyle(node).right)||0),
        };
      };
      const detailRail=view.querySelector('.organisation-detail-scroll-feedback');
      return {
        detail:rail(detailHost,detailRail),
        tree:rail(treeHost),
      };
    });
    assert.ok(fixedScrollGeometry.detail.height>800,'the fixed detail owns a full-height scroll range');
    assert.ok(fixedScrollGeometry.detail.bottomGap<=12,'the detail scroll range reaches the workspace bottom');
    assert.ok(fixedScrollGeometry.tree.height>800,'the company index owns a full-height scroll range');
    assert.ok(fixedScrollGeometry.tree.bottomGap<=1,'the company-index scroll range reaches the workspace bottom');
    assert.equal(
      await teamsView.locator('.organisation-tree-list').evaluate(node=>getComputedStyle(node).paddingBottom),
      '0px',
      'the company list has no trailing blank band at the scroll boundary',
    );
    assert.ok(fixedScrollGeometry.detail.rightInset<=1,'the detail scrollbar stays at the far-right workspace edge');
    assert.equal(
      await teamsView.locator('.organisation-content').evaluate(node=>node.classList.contains('is-detail-visible')),
      true,
    );
    assert.equal(await teamsView.locator('.organisation-detail').isVisible(),true);
    assert.equal(await teamsView.locator('.organisation-team-row').count(),2);
    assert.equal(await teamsView.locator('.organisation-visitor-row').count(),1);
    assert.equal(await teamsView.locator('.organisation-metric').count(),6);
    await page.waitForTimeout(320);
    await teamsView.locator('.organisation-tree-row').filter({hasText:'Wattsonic North Europe'})
      .click();
    await page.waitForFunction(()=>document.querySelectorAll('.organisation-detail-page').length===2);
    const companySwitchMotion=await page.evaluate(()=>{
      const pages=[...document.querySelectorAll('.organisation-detail-page')];
      const durations=pages.flatMap(page=>
        page.getAnimations().map(animation=>animation.effect.getTiming().duration)
      );
      return {
        pages:pages.length,
        titles:pages.map(page=>page.querySelector('.organisation-title')?.textContent),
        durations,
        outgoingPosition:getComputedStyle(pages[0]).position,
      };
    });
    assert.equal(companySwitchMotion.pages,2);
    assert.deepEqual(companySwitchMotion.titles,['M-TEC Energy Systems GmbH','Wattsonic North Europe']);
    assert.equal(
      companySwitchMotion.outgoingPosition,
      'absolute',
      'the old detail leaves from the same layer instead of stacking above the incoming page',
    );
    assert.ok(
      companySwitchMotion.durations.every(duration=>duration===260),
      'company switches reuse the shared Inverter settings 260ms content crossfade',
    );
    await page.waitForFunction(()=>document.querySelectorAll('.organisation-detail-page').length===1);
    await teamsView.locator('.organisation-tree-row').filter({hasText:'M-TEC Energy Systems GmbH'})
      .click();
    await page.waitForFunction(()=>
      document.querySelector('.organisation-title')?.textContent.includes('M-TEC Energy Systems')
    );
    assert.equal(await teamsView.locator('.site-v2-map').count(),1);
    assert.match(
      await teamsView.locator('.site-v2-map').getAttribute('aria-label'),
      /M-TEC Energy Systems GmbH/,
    );
    assert.equal(await teamsView.locator('.site-v2-map-pin').count(),1);
    assert.equal(await teamsView.locator('.organisation-map-copy').count(),0);
    const addressMetric=teamsView.locator('.organisation-metric[aria-label^="Company address:"]');
    assert.match(await addressMetric.textContent(),/Aumühlweg 20/);
    const metricGridBox=await teamsView.locator('.organisation-metrics').boundingBox();
    const teamsHeroBox=await teamsView.locator('.organisation-hero').boundingBox();
    assert.ok(
      Math.abs((teamsHeroBox.y+teamsHeroBox.height)-(metricGridBox.y+metricGridBox.height)-80)<=1,
      'company information uses the final 80px bottom breathing room',
    );
    assert.equal(
      await addressMetric.locator('.organisation-metric-value').evaluate(node=>getComputedStyle(node).fontSize),
      '13px',
    );
    assert.equal(
      await addressMetric.locator('.organisation-metric-icon').evaluate(node=>getComputedStyle(node).color),
      await addressMetric.locator('.organisation-metric-value').evaluate(node=>getComputedStyle(node).color),
      'address icon and text use the same company-detail styling',
    );
    await addressMetric.locator('.organisation-metric-action.is-copy').click();
    await page.waitForFunction(()=>
      document.querySelector('#toast')?.textContent.includes('Company address copied')
    );
    assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/Aumühlweg/);

    const superiorCompany=teamsView.locator('.organisation-metric[aria-label^="Superior company:"]')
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
    assert.ok(treeRect.width>=272&&treeRect.width<=320,'desktop company tree widens on large screens');
    const firstRowHeight=await teamsView.locator('.organisation-tree-row').first()
      .evaluate(row=>row.getBoundingClientRect().height);
    assert.ok(firstRowHeight>=34&&firstRowHeight<=36);

    assert.match(
      await teamsView.locator('.organisation-metric[aria-label^="Total plants:"] .organisation-metric-value').textContent(),
      /18/,
    );
    assert.match(
      await teamsView.locator('.organisation-metric[aria-label^="End users:"] .organisation-metric-value').textContent(),
      /44/,
    );

    await teamsView.locator('.organisation-plant-access-button').hover();
    await page.locator('.organisation-plant-access-row').waitFor({state:'visible'});
    assert.equal(await page.locator('.organisation-plant-access-row').count(),1);
    assert.equal(await page.locator('.organisation-plant-access-heading').count(),0);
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
    assert.equal(
      await teamsView.locator('.organisation-visitor-card .organisation-card-empty').count(),
      0,
      'an empty visitor directory hides the explanatory empty-state sentence',
    );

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
