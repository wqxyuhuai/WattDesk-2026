const {chromium,launchOptions,previewURL}=require('./runtime.cjs');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({...launchOptions,headless:true});
 try{
  const cachePage=await browser.newPage({viewport:{width:1439,height:1261},deviceScaleFactor:1});
  let releaseCurrentUser;
  const currentUserGate=new Promise(resolve=>{releaseCurrentUser=resolve;});
  const cachedAvatar='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%222%22 height=%222%22%3E%3Crect width=%222%22 height=%222%22 fill=%22green%22/%3E%3C/svg%3E';
  await cachePage.addInitScript(()=>{
   localStorage.setItem('wattdesk.api.data-source.v1','test');
   localStorage.setItem('wattdesk.api.session.v1',JSON.stringify({accessToken:'cached-session',refreshToken:''}));
   localStorage.setItem('wattdesk.api.account.v1',JSON.stringify({
    name:'Cached User',
    email:'cached@example.com',
    position:'Cached position',
    avatar:'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%222%22 height=%222%22%3E%3Crect width=%222%22 height=%222%22 fill=%22green%22/%3E%3C/svg%3E',
    roleNameList:[]
   }));
  });
  await cachePage.route('**/user/current',async route=>{
   await currentUserGate;
   await route.fulfill({
    status:200,
    contentType:'application/json',
    body:JSON.stringify({
     code:'0000',
     msg:'',
     data:{name:'Fresh User',email:'fresh@example.com',position:'Fresh position',avatar:cachedAvatar}
    })
   });
  });
  await cachePage.goto(new URL('/home?glass=figma&dataSource=test',previewURL).href);
  const cachedAccount=cachePage.locator('.target-account');
  await cachedAccount.waitFor({state:'visible'});
  assert.deepEqual(
   await cachePage.locator('.target-account-name, .target-account-role').allTextContents(),
   ['Cached User','Cached position'],
   'refresh paints the cached account identity before requesting the live user'
  );
  assert.equal(
   await cachePage.locator('.target-account-arrow img').count(),
   0,
   'the account disclosure arrow never paints as a raw image placeholder'
  );
  await cachePage.waitForFunction(() =>
   document.querySelector('.target-account .wd-avatar')?.hasAttribute('data-avatar-image')
  );
  assert.equal(
   await cachePage.locator('.target-account .wd-avatar-label').evaluate(label=>label.hidden),
   true,
   'the initials fallback stays hidden while the cached image avatar is shown'
  );
  await cachePage.locator('.target-account .wd-avatar-image').evaluate(image=>{
   image.dataset.cacheProbe='stable';
  });
  releaseCurrentUser();
  await cachePage.waitForFunction(() =>
   document.querySelector('.target-account-role')?.textContent==='Fresh position'
  );
  assert.equal(await cachePage.locator('.target-account-name').textContent(),'Fresh User');
  assert.equal(
   await cachePage.locator('.target-account .wd-avatar-image[data-cache-probe="stable"]').count(),
   1,
   'refreshing the same avatar URL reuses the painted image instead of flashing initials'
  );
  assert.equal(
   await cachePage.locator('.target-account .wd-avatar-label').evaluate(label=>label.hidden),
   true
  );
  await cachePage.close();

  const page=await browser.newPage({viewport:{width:1439,height:1261},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{
   if(response.status()>=400)errors.push(`${response.status()} ${response.url()}`);
  });
  await page.route('**/api/test/oss/token',route=>route.fulfill({
   status:200,
   contentType:'application/json',
   body:JSON.stringify({
    code:'0000',
    data:{accessKeyId:'test-access',accessKeySecret:'test-secret',securityToken:'test-token'}
   })
  }));
  await page.route('**/dev/avatar-upload',route=>route.fulfill({
   status:200,
   contentType:'application/json',
   body:JSON.stringify({url:'http://127.0.0.1:4173/home-assets/logo.svg'})
  }));
  let releaseDelayedAvatar;
  const delayedAvatarGate=new Promise(resolve=>{releaseDelayedAvatar=resolve;});
  await page.route('**/account-avatar-delayed.svg',async route=>{
   await delayedAvatarGate;
   await route.fulfill({
    status:200,
    contentType:'image/svg+xml',
    body:'<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"><rect width="2" height="2" fill="blue"/></svg>'
   });
  });
  await page.goto(previewURL.replace('/home.html','/home'));
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');

  const mappedUser=await page.evaluate(async()=>{
   const {resolveAccountUser}=await import('/src/components/account-menu.js');
   return resolveAccountUser({
    name:'Carl Wang',
    email:'carl.wang@wattsonic.com',
    position:'Designerrrrr',
    roleNameList:['SALES'],
    avatar:'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>'
   });
  });
  assert.equal(mappedUser.title,'Designerrrrr');
  assert.match(mappedUser.avatar,/^data:image\/svg\+xml/);
  assert.equal(mappedUser.initials,'CW');
  await page.evaluate(async()=>{
   const {createAvatar}=await import('/src/components/avatar.js');
   const host=document.createElement('div');
   host.id='avatar-branch-fixture';
   const imageAvatar=createAvatar('CW',{
    size:48,
    src:'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"><rect width="2" height="2" fill="green"/></svg>'
   });
   const fallbackAvatar=createAvatar('CW',{size:48});
   host.append(imageAvatar,fallbackAvatar);
   document.body.append(host);
  });
  await page.waitForFunction(
   () => document.querySelector('#avatar-branch-fixture .wd-avatar')?.hasAttribute('data-avatar-image')
  );
  assert.equal(
   await page.locator('#avatar-branch-fixture .wd-avatar').first().locator('.wd-avatar-image').count(),
   1
  );
  assert.equal(
   await page.locator('#avatar-branch-fixture .wd-avatar').first().locator('.wd-avatar-label')
    .evaluate(element=>element.hidden),
   true
  );
  assert.equal(
   await page.locator('#avatar-branch-fixture .wd-avatar').nth(1).locator('.wd-avatar-image').count(),
   0
  );
  const sameAvatarImage=await page.evaluate(async()=>{
   const {updateAvatar}=await import('/src/components/avatar.js');
   const avatar=document.querySelector('#avatar-branch-fixture .wd-avatar');
   const before=avatar.querySelector('.wd-avatar-image');
   updateAvatar(avatar,'CW',{
    src:'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"><rect width="2" height="2" fill="green"/></svg>'
   });
   return {
    same:before===avatar.querySelector('.wd-avatar-image'),
    initialsHidden:avatar.querySelector('.wd-avatar-label').hidden,
    imageHidden:before.hidden
   };
  });
  assert.deepEqual(
   sameAvatarImage,
   {same:true,initialsHidden:true,imageHidden:false},
   'the shared Avatar reuses an already loaded image for the same source'
  );
  const delayedAvatarRequest=page.waitForRequest('**/account-avatar-delayed.svg');
  await page.evaluate(async()=>{
   const {updateAvatar}=await import('/src/components/avatar.js');
   const avatar=document.querySelector('#avatar-branch-fixture .wd-avatar');
   const image=avatar.querySelector('.wd-avatar-image');
   image.dataset.transitionProbe='old';
   updateAvatar(avatar,'CW',{src:'/account-avatar-delayed.svg'});
  });
  await delayedAvatarRequest;
  assert.deepEqual(
   await page.evaluate(()=>{
    const avatar=document.querySelector('#avatar-branch-fixture .wd-avatar');
    const old=avatar.querySelector('.wd-avatar-image[data-transition-probe="old"]');
    return {
     oldVisible:Boolean(old&&!old.hidden),
     initialsHidden:avatar.querySelector('.wd-avatar-label').hidden
    };
   }),
   {oldVisible:true,initialsHidden:true},
   'the shared Avatar keeps the prior image visible while a replacement loads'
  );
  releaseDelayedAvatar();
  await page.waitForFunction(() =>
   document.querySelector('#avatar-branch-fixture .wd-avatar-image[src*="account-avatar-delayed.svg"]')?.closest('.wd-avatar')?.hasAttribute('data-avatar-image')
  );
  assert.equal(
   await page.locator('#avatar-branch-fixture .wd-avatar-image[data-transition-probe="old"]').count(),
   0,
   'the prior avatar image is removed only after the replacement is ready'
  );
  await page.evaluate(()=>document.querySelector('#avatar-branch-fixture')?.remove());

  const account=page.locator('.target-account');
  const accountCache=await page.evaluate(async()=>{
   const cache=await import('/src/services/account-cache.js');
   const key='wattdesk.api.account.v1';
   localStorage.removeItem(key);
   cache.writeCachedAccountUser({name:'Cached User',email:'cached@example.com',position:'Cached position'});
   const restored=cache.readCachedAccountUser();
   cache.clearCachedAccountUser();
   return {restored,cleared:cache.readCachedAccountUser()};
  });
  assert.equal(accountCache.restored?.position,'Cached position');
  assert.equal(accountCache.cleared,null);
  const roleTone=await page.evaluate(()=>{
   const alpha=value=>{
    const canvas=document.createElement('canvas');canvas.width=1;canvas.height=1;
    const context=canvas.getContext('2d');context.fillStyle=value;context.fillRect(0,0,1,1);
    return context.getImageData(0,0,1,1).data[3]/255;
   };
   const token=name=>getComputedStyle(document.documentElement).getPropertyValue(name).trim();
   return {
    role:alpha(getComputedStyle(document.querySelector('.target-account-role')).color),
    tertiary:alpha(token('--wd-label-tertiary')),
    secondary:alpha(token('--wd-label-secondary'))
   };
  });
  assert.ok(
   roleTone.role>roleTone.tertiary+0.04&&roleTone.role<roleTone.secondary-0.1,
   `account position ink is slightly stronger than tertiary without competing with secondary: ${JSON.stringify(roleTone)}`
  );
  assert.equal(
   await account.locator('.wd-avatar-label').evaluate(element=>getComputedStyle(element).fontSize),
   '14px'
  );
  assert.match(
   await page.getByRole('button',{name:'Language'}).locator('.target-icon-art').getAttribute('style'),
   /icons\/account\/language\.svg/
  );
  assert.equal(
   await page.getByRole('button',{name:'Language'}).locator('.target-icon-art')
    .evaluate(element=>getComputedStyle(element).width),
   '22px'
  );
  const triggerBox=await account.boundingBox();
  await account.click();
  const menu=page.getByRole('dialog',{name:'Account menu'});
  await menu.waitFor({state:'visible'});
  await menu.evaluate(element=>Promise.all(element.getAnimations({subtree:true}).map(animation=>animation.finished)));
  assert.equal(await account.getAttribute('aria-expanded'),'true');
  assert.equal(await menu.locator('[data-account-menu-row]').count(),4);
  assert.equal(await menu.locator('.wd-account-menu-role').count(),0);
  assert.equal(await menu.getByText('Language',{exact:true}).count(),0);
  assert.equal(
   await menu.locator('.wd-account-menu-avatar').evaluate(element=>getComputedStyle(element).width),
   '48px'
  );
  assert.equal(await menu.locator('.wd-account-menu-avatar.wd-avatar--elevated').count(),1);
  assert.match(
   await menu.locator('.wd-account-menu-avatar').evaluate(element=>getComputedStyle(element).boxShadow),
   /rgba\(0, 0, 0, 0\.16\)/
  );
  assert.equal(
   await menu.locator('.wd-account-menu-name').evaluate(element=>getComputedStyle(element).fontSize),
   '17px'
  );
  assert.equal(
   await menu.locator('.wd-menu-row').first().evaluate(element=>getComputedStyle(element).fontSize),
   '13px'
  );
  assert.match(
   await menu.locator('[data-account-menu-row="edit-profile"] .target-icon-art').getAttribute('style'),
   /icons\/account\/edit-profile\.svg/
  );
  assert.match(
   await menu.locator('[data-account-menu-row="download-app"] .target-icon-art').getAttribute('style'),
   /icons\/account\/download-app\.svg/
  );
  assert.match(
   await menu.locator('[data-account-menu-row="modify-password"] .target-icon-art').getAttribute('style'),
   /icons\/account\/modify-password\.svg/
  );
  assert.match(
   await menu.locator('[data-account-menu-row="logout"] .target-icon-art').getAttribute('style'),
   /icons\/account\/logout\.svg/
  );
  assert.deepEqual(
   await menu.locator('[data-account-menu-row]').evaluateAll(rows=>rows.map(row=>row.innerText.trim())),
   ['Edit Profile','Download APP','Modify Password','Logout']
  );

  const geometry=await page.evaluate(()=>{
   const box=element=>{
    const rect=element.getBoundingClientRect();
    return {left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom,width:rect.width,height:rect.height};
   };
   const panel=document.querySelector('.popover--account');
   const trigger=document.querySelector('.target-account');
   const copy=panel.querySelector('.wd-account-menu-copy');
   const name=panel.querySelector('.wd-account-menu-name');
   const email=panel.querySelector('.wd-account-menu-email');
   return {
    panel:box(panel),trigger:box(trigger),copy:box(copy),name:box(name),email:box(email),
    radius:parseFloat(getComputedStyle(panel).borderTopLeftRadius),
    textAlign:getComputedStyle(copy).textAlign,
    icons:[...panel.querySelectorAll('[data-account-menu-row] .target-icon-art')].map(icon=>{
     const rect=icon.getBoundingClientRect();
     return {width:rect.width,height:rect.height};
    })
   };
  });
  assert.ok(
   Math.abs(geometry.panel.left-Math.max(12,geometry.trigger.left-geometry.radius))<=1,
   'the wide account menu aligns left and extends outward by its corner radius'
  );
  assert.ok(Math.abs(geometry.panel.bottom-(geometry.trigger.top-8))<=1);
  assert.equal(geometry.textAlign,'left');
  assert.ok(Math.abs(geometry.name.left-geometry.email.left)<=1);
  assert.equal(geometry.icons.length,4);
  for(const icon of geometry.icons){
   assert.ok(Math.abs(icon.width-20)<=1);
   assert.ok(Math.abs(icon.height-20)<=1);
  }

  await account.click();
  await menu.waitFor({state:'hidden'});
  await account.click();
  await menu.waitFor({state:'visible'});
  await page.keyboard.press('Escape');
  await menu.waitFor({state:'hidden'});

  await account.click();
  await menu.getByRole('menuitem',{name:'Download APP'}).click();
  const download=page.getByRole('dialog',{name:'Download WattDesk App'});
  await download.waitFor({state:'visible'});
  assert.match(
   await download.locator('.wd-app-download-qr').getAttribute('src'),
   /\/home-assets\/auth\/download-app-qr\.svg$/
  );
  await download.getByRole('button',{name:'Close'}).click();
  await download.waitFor({state:'hidden'});

  await account.click();
  await menu.getByRole('menuitem',{name:'Edit Profile'}).click();
  const profileDialog=page.getByRole('dialog',{name:'Edit account information'});
  await profileDialog.waitFor({state:'visible'});
  await profileDialog.evaluate(element=>Promise.all(
   element.getAnimations({subtree:true}).map(animation=>animation.finished)
  ));
  assert.equal(await profileDialog.getByText(/JPG or PNG/).count(),0);
  const profileGeometry=await profileDialog.evaluate(element=>{
   const action=element.querySelector('.account-dialog-actions');
   const hero=element.querySelector('.account-profile-hero');
   const row=element.querySelector('.account-profile-name-row');
   const sex=row.querySelector('.account-dialog-select');
   const name=row.querySelector('.account-dialog-field');
   const dialogRect=element.getBoundingClientRect();
   const actionRect=action.getBoundingClientRect();
   return {
    width:dialogRect.width,
    actionLeft:actionRect.left-dialogRect.left,
    actionRight:dialogRect.right-actionRect.right,
    actionBottom:dialogRect.bottom-actionRect.bottom,
    heroDirection:getComputedStyle(hero).flexDirection,
    rowGap:getComputedStyle(row).columnGap,
    actualGap:name.getBoundingClientRect().left-sex.getBoundingClientRect().right
   };
  });
  assert.ok(Math.abs(profileGeometry.width-520)<=1);
  assert.ok(Math.abs(profileGeometry.actionLeft)<=1);
  assert.ok(Math.abs(profileGeometry.actionRight)<=1);
  assert.ok(Math.abs(profileGeometry.actionBottom)<=1);
  assert.equal(profileGeometry.heroDirection,'column');
  assert.equal(profileGeometry.rowGap,'8px');
  assert.ok(Math.abs(profileGeometry.actualGap-8)<=1);
  assert.equal(await profileDialog.getByLabel('Email').isDisabled(),true);
  assert.equal(await profileDialog.getByLabel('Name').count(),1);
  assert.equal(await profileDialog.getByLabel('Position').count(),1);
  assert.equal(await profileDialog.getByLabel('Mobile').count(),1);
  assert.equal(await profileDialog.getByRole('button',{name:'Gender'}).count(),1);
  const gender=profileDialog.getByRole('button',{name:/Gender: Mx/});
  await gender.click();
  const genderMenu=page.getByRole('listbox',{name:'Choose gender'});
  await genderMenu.waitFor({state:'visible'});
  await page.getByRole('option',{name:'Ms.'}).click();
  await profileDialog.getByRole('button',{name:/Gender: Ms/}).waitFor({state:'visible'});
  assert.equal(
   await profileDialog.locator('input[type="file"]').getAttribute('accept'),
   'image/jpeg,image/png'
  );
  await profileDialog.locator('input[type="file"]').setInputFiles({
   name:'avatar.png',
   mimeType:'image/png',
   buffer:Buffer.from('avatar')
  });
  await page.waitForFunction(()=>document.querySelector(
   '[aria-label="Edit account information"] .account-profile-avatar .wd-avatar-image'
  )?.getAttribute('src')?.endsWith('/home-assets/logo.svg'));
  await profileDialog.getByRole('button',{name:'Close'}).click();
  await profileDialog.waitFor({state:'hidden'});

  await account.click();
  await menu.getByRole('menuitem',{name:'Modify Password'}).click();
  const passwordDialog=page.getByRole('dialog',{name:'Modify password'});
  await passwordDialog.waitFor({state:'visible'});
  assert.equal(await passwordDialog.locator('input[type="password"]').count(),3);
  await passwordDialog.locator('input[aria-label="Current password"]').fill('current-password');
  await passwordDialog.locator('input[aria-label="New password"]').fill('weak');
  await passwordDialog.locator('input[aria-label="Confirm password"]').fill('weak');
  await passwordDialog.getByRole('button',{name:'Update password'}).click();
  assert.match(await passwordDialog.innerText(),/at least 6 characters/);
  await passwordDialog.getByRole('button',{name:'Close'}).click();
  await passwordDialog.waitFor({state:'hidden'});

  await page.evaluate(()=>localStorage.setItem('wattdesk.api.session.v1',JSON.stringify({accessToken:'preview-token'})));
  await account.click();
  await menu.getByRole('menuitem',{name:'Logout'}).click();
  const logoutDialog=page.getByRole('dialog',{name:'Log out of WattDesk?'});
  await logoutDialog.waitFor({state:'visible'});
  assert.match(await logoutDialog.innerText(),/You’ll need to sign in again/);
  assert.equal(await logoutDialog.locator('.plants-device-confirm-mark').count(),1);
  await logoutDialog.getByRole('button',{name:'Cancel'}).click();
  await logoutDialog.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>location.pathname),'/home');
  assert.equal(
   await page.evaluate(()=>localStorage.getItem('wattdesk.api.session.v1')),
   JSON.stringify({accessToken:'preview-token'})
  );

  await account.click();
  await menu.getByRole('menuitem',{name:'Logout'}).click();
  await logoutDialog.waitFor({state:'visible'});
  await logoutDialog.getByRole('button',{name:'Logout'}).click();
  await page.waitForFunction(()=>location.pathname==='/login');
  assert.equal(
   await page.evaluate(()=>localStorage.getItem('wattdesk.api.session.v1')),
   null
  );
  assert.deepEqual(errors,[]);
  console.log('Account menu verification passed.');
 }finally{
  await browser.close();
 }
})().catch(error=>{
 console.error(error);
 process.exit(1);
});
