const {chromium,launchOptions,previewURL}=require('./runtime.cjs');
const assert=require('node:assert/strict');

const origin=new URL(previewURL).origin;

async function ready(page){
 await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
}

async function openAuth(page,path){
 await page.goto(`${origin}${path}`,{waitUntil:'domcontentloaded'});
 await ready(page);
 await page.locator('.auth-view').waitFor({state:'visible'});
}

async function fillPassword(page,label,value){
 await page.getByLabel(label,{exact:true}).fill(value);
}

async function requestFormSubmit(page){
 await page.locator('.auth-form').evaluate(form=>form.requestSubmit());
}

(async()=>{
 const browser=await chromium.launch({...launchOptions,headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:980},deviceScaleFactor:1});
  const errors=[];
  const authRequests=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{
   if(response.status()>=400)errors.push(`${response.status()} ${response.url()}`);
  });
  await page.route('**/api/test/**',async route=>{
   const request=route.request();
   const path=new URL(request.url()).pathname.replace('/api/test','');
   const method=request.method();
   let body=null;
   try{body=request.postDataJSON();}catch{}
   authRequests.push({method,path,body});
   const fulfill=data=>route.fulfill({
    status:200,
    contentType:'application/json',
    body:JSON.stringify({code:'0000',msg:'',data})
   });
   if(method==='POST'&&path==='/login')return fulfill({accessToken:'test-access',refreshToken:'test-refresh'});
   if(method==='POST'&&path==='/user/password/reset/sendVerifyCode')return fulfill(true);
   if(method==='PUT'&&path==='/user/password/reset')return fulfill(true);
   if(method==='POST'&&path==='/user/end/register')return fulfill(true);
   if(method==='POST'&&path==='/company/register')return fulfill(true);
   if(method==='POST'&&path==='/term/record')return fulfill(true);
   if(method==='GET'&&path==='/countryMap/list')return fulfill([
    {areaCode:'CN',commonName:'China',officialName:'People’s Republic of China',localName:'中国',longitude:104.2,latitude:35.8},
    {areaCode:'DE',commonName:'Germany',officialName:'Federal Republic of Germany',localName:'Deutschland',longitude:10.4,latitude:51.1},
    ...Array.from({length:28},(_,index)=>({
     areaCode:`T${String(index+1).padStart(2,'0')}`,
     commonName:`Test Country ${index+1}`,
     localName:`Test Country ${index+1}`,
     longitude:0,
     latitude:0
    }))
   ]);
   if(method==='GET'&&path.startsWith('/company/queryByCode/')){
    const code=path.split('/').at(-1);
    if(code==='951236')return fulfill({companyId:'company-parent-1',companyCode:code,companyName:'Wattsonic Test Parent'});
    return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({code:'0201',msg:`Company ID ${code} does not exist.`,data:null})});
   }
   return route.fulfill({status:404,contentType:'application/json',body:JSON.stringify({code:'0101',msg:'Not mocked',data:null})});
  });

  await openAuth(page,'/login');
  assert.equal(await page.title(),'WattDesk · Sign in');
  assert.equal(await page.locator('#home').evaluate(node=>getComputedStyle(node).visibility),'hidden');
  assert.equal(await page.locator('.auth-stage').isVisible(),true);
  assert.equal(await page.locator('.auth-hero').isVisible(),false,'login must not render the registration hero');
  assert.equal(await page.locator('.auth-preview-badge').count(),0,'the preview badge must stay removed');
  assert.equal(await page.locator('.auth-screen-title').textContent(),'Sign in to WattDesk');
  assert.equal(await page.locator('.auth-screen-title').evaluate(node=>getComputedStyle(node.parentElement).textAlign),'center');
  assert.equal(await page.locator('.auth-topbar .auth-brand-word').evaluate(node=>getComputedStyle(node).fontSize),'20px');
  assert.equal(await page.locator('.auth-view').evaluate(node=>getComputedStyle(node).backgroundImage),'none','auth background must stay flat');
  assert.equal(await page.locator('.auth-screen-description').count(),0,'login must not restore descriptive copy');
  assert.equal(await page.getByRole('button',{name:'Sign in by QR code'}).count(),0,'email login must stay focused on account sign-in');
  assert.equal(await page.getByLabel('Password',{exact:true}).isVisible(),true,'password must be visible on the default login screen');
  assert.equal(await page.locator('.auth-field-surface').first().getAttribute('class'),'auth-field-surface wd-edit-field wd-edit-field--adaptive');
  assert.equal(await page.getByRole('checkbox',{name:/I agree to the Terms of Use and Privacy Policy/}).isVisible(),true,'consent must be visible on the default login screen');
  assert.equal(await page.getByRole('button',{name:'Continue',exact:true}).evaluate(node=>getComputedStyle(node).borderRadius),'999px');
  const loginLayout=await page.evaluate(()=>{
   const rect=selector=>document.querySelector(selector).getBoundingClientRect().toJSON();
   return {topbar:rect('.auth-topbar'),brand:rect('.auth-brand'),theme:rect('.auth-theme-button'),stage:rect('.auth-stage'),screen:rect('.auth-screen')};
  });
  assert.ok(loginLayout.brand.left-loginLayout.topbar.left<12,'the logo must sit at the true left edge of the top bar');
  assert.ok(loginLayout.topbar.right-loginLayout.theme.right<12,'the theme action must sit at the true right edge of the top bar');
  assert.ok(loginLayout.stage.height<650,'the centered login card must hug its form instead of keeping a blank bottom');
  assert.ok(loginLayout.screen.width<=360.5,'the centered login content must stay compact');
  const loginConsentGap=await page.evaluate(()=>{
   const consent=document.querySelector('.auth-consent').getBoundingClientRect();
   const submit=document.querySelector('.auth-form > .wd-button--primary').getBoundingClientRect();
   return submit.top-consent.bottom;
  });
  assert.ok(loginConsentGap>=31.5,'the login consent-to-submit gap must use the doubled auth rhythm');
  assert.equal(await page.locator('.auth-stage>.wd-glass-material').evaluate(node=>getComputedStyle(node).display),'none');
  assert.equal(await page.locator('.auth-form-panel').evaluate(node=>getComputedStyle(node).backgroundColor),'rgba(0, 0, 0, 0)');
  assert.equal(await page.getByRole('button',{name:'Continue',exact:true}).isDisabled(),true);
  const centeredShift=await page.locator('.auth-screen').evaluate(node=>parseFloat(getComputedStyle(node).translate.split(' ').at(-1)));
  assert.equal(centeredShift,-104,'auth content must use the shared center-then-shift rule');
  await page.getByRole('textbox',{name:'Email',exact:true}).fill('not-an-email');
  assert.equal(await page.getByRole('button',{name:'Continue',exact:true}).isDisabled(),true);
  await fillPassword(page,'Password','preview-pass');
  await page.locator('.auth-password-toggle').click();
  assert.equal(await page.getByLabel('Password',{exact:true}).getAttribute('type'),'text','password visibility toggle must reveal the value');
  assert.equal(await page.locator('.auth-password-toggle').getAttribute('aria-label'),'Hide password');
  await page.locator('.auth-password-toggle').click();
  assert.equal(await page.getByLabel('Password',{exact:true}).getAttribute('type'),'password');
  const consentCheckbox=page.getByRole('checkbox',{name:/I agree to the Terms of Use and Privacy Policy/});
  assert.equal(await consentCheckbox.isChecked(),false,'consent must start unchecked');
  await page.getByRole('button',{name:'Terms of Use',exact:true}).click();
  const termsDialog=page.getByRole('dialog',{name:'Terms of Use'});
  await termsDialog.waitFor({state:'visible'});
  assert.equal(await termsDialog.locator('.plants-device-dialog-title-icon').count(),1,'policy modal keeps the shared title icon');
  assert.match(
   await termsDialog.locator('.plants-device-dialog-title-glyph').evaluate(node=>getComputedStyle(node).getPropertyValue('--icon-mask')),
   /info2\.svg/,
   'policy modal uses the semantic information icon'
  );
  assert.equal(await termsDialog.locator('.plants-device-dialog-close .plants-device-action-icon').count(),1,'policy modal close action must show the shared close glyph');
  assert.equal(await termsDialog.locator('.auth-policy-body > .wd-scroll-feedback').isVisible(),true,'policy body must use shared scroll feedback');
  const termsLayout=await termsDialog.evaluate(dialog=>{
   const dialogRect=dialog.getBoundingClientRect();
   const actions=dialog.querySelector('.auth-policy-actions').getBoundingClientRect();
   const intro=dialog.querySelector('.auth-policy-intro p').getBoundingClientRect();
   const copy=dialog.querySelector('.auth-policy-copy');
   const copyRect=copy.getBoundingClientRect();
   const track=dialog.querySelector('.auth-policy-body>.wd-scroll-feedback').getBoundingClientRect();
   return {
    actionsInside:actions.bottom<=dialogRect.bottom+1,
    introRight:intro.right,
    copyRight:copyRect.right,
    trackClear:track.left>=copyRect.right-1,
    scrollHeight:copy.scrollHeight,
    clientHeight:copy.clientHeight
   };
  });
  assert.equal(termsLayout.actionsInside,true,'policy actions must remain inside the modal');
  assert.ok(Math.abs(termsLayout.introRight-termsLayout.copyRight)<1,'policy content must share the modal right inset');
  assert.equal(termsLayout.trackClear,true,'policy scroll rail must occupy a separate right gutter');
  assert.ok(termsLayout.scrollHeight>termsLayout.clientHeight,'terms content must scroll within the fixed body');
  assert.match(await termsDialog.locator('.auth-policy-copy').textContent(),/Intellectual Property Right/);
  assert.match(await termsDialog.locator('.auth-policy-copy').textContent(),/And please note that WATTSONIC/);
  assert.match(await termsDialog.locator('.auth-policy-updated').textContent(),/March 30, 2026/);
  await termsDialog.getByRole('button',{name:'Agree',exact:true}).click();
  assert.equal(await consentCheckbox.isChecked(),true,'Agree must check the login consent control');
  await requestFormSubmit(page);
  assert.match(await page.locator('.auth-field-error:not([hidden])').textContent(),/Enter a valid email address/);
  await page.getByRole('button',{name:'Privacy Policy',exact:true}).click();
  const privacyDialog=page.getByRole('dialog',{name:'Privacy Policy'});
  await privacyDialog.waitFor({state:'visible'});
  assert.equal(await privacyDialog.locator('.plants-device-dialog-title-icon').count(),1,'privacy modal matches the shared terms header');
  assert.equal(await privacyDialog.locator('.plants-device-dialog-close .plants-device-action-icon').count(),1,'privacy modal close action must stay visible');
  const privacyScroll=privacyDialog.locator('.auth-policy-body > .wd-scroll-feedback');
  await privacyScroll.waitFor({state:'visible'});
  assert.equal(await privacyScroll.isVisible(),true,'privacy body must use shared scroll feedback');
  assert.match(await privacyDialog.locator('.auth-policy-copy').textContent(),/Information We Collect/);
  assert.match(await privacyDialog.locator('.auth-policy-updated').textContent(),/April 27, 2025/);
  await privacyDialog.getByRole('button',{name:'Disagree',exact:true}).click();
  assert.equal(await consentCheckbox.isChecked(),false,'Disagree must clear the login consent control');
  await consentCheckbox.check();
  assert.match(await page.locator('.auth-footer-copy').textContent(),/Copyright © 2026 Wattsonic\. All rights reserved\./);
  assert.match(await page.locator('.auth-footer-version').textContent(),/Download APP.*Cloud Version 2\.0\.1/);
  assert.match(await page.locator('.auth-footer-regulatory').textContent(),/苏公网安备32021402002429号.*苏ICP备19071352号-4/);
  const footerType=await page.evaluate(()=>{
   const nodes=[...document.querySelectorAll('.auth-footer-copy,.auth-footer-version,.auth-footer-regulatory')];
   return nodes.map(node=>({fontSize:getComputedStyle(node).fontSize,color:getComputedStyle(node).color}));
  });
  assert.equal(new Set(footerType.map(item=>item.fontSize)).size,1,'footer copy must use one font size');
  assert.equal(new Set(footerType.map(item=>item.color)).size,1,'footer copy must use one stronger text color');
  await page.getByRole('button',{name:'Download APP',exact:true}).click();
  const appDownloadDialog=page.getByRole('dialog',{name:'Download WattDesk App'});
  assert.equal(await appDownloadDialog.getByRole('img',{name:'WattDesk App download QR code'}).isVisible(),true);
  assert.equal(await appDownloadDialog.locator('.plants-device-dialog-title-icon').count(),1,'app download exposes a title icon');
  assert.match(
   await appDownloadDialog.locator('.plants-device-dialog-title-glyph').evaluate(node=>getComputedStyle(node).getPropertyValue('--icon-mask')),
   /download-app\.svg/,
   'app download uses its semantic download icon'
  );
  assert.equal(await appDownloadDialog.locator('.plants-device-dialog-close .plants-device-action-icon').count(),1,'app download close action must show the shared close glyph');
  assert.equal((await appDownloadDialog.locator('.auth-app-download-brand').innerText()).trim(),'WattDesk');
  await appDownloadDialog.getByRole('button',{name:'Close',exact:true}).click();
  await page.getByRole('textbox',{name:'Email',exact:true}).fill('jane@wattsonic.com');
  assert.equal(await page.getByRole('button',{name:'Continue',exact:true}).isEnabled(),true);
  await page.evaluate(()=>document.dispatchEvent(new Event('scroll',{bubbles:true})));
  await page.waitForTimeout(180);
  assert.doesNotMatch(
   await page.evaluate(()=>sessionStorage.getItem('wattdesk.workspace.v1')||''),
   /preview-pass|jane@wattsonic\.com/,
   'auth snapshots must not persist credentials or form values'
  );
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  await page.waitForURL('**/home');
  assert.equal(new URL(page.url()).pathname,'/home');
  assert.equal(await page.locator('.auth-view').isVisible(),false);
  assert.equal(await page.locator('.target-sidebar').isVisible(),true);

  await openAuth(page,'/login/password');
  assert.equal(await page.getByLabel('Email',{exact:true}).isVisible(),true);
  assert.equal(await page.getByLabel('Password',{exact:true}).isVisible(),true);
  assert.equal(await page.locator('.auth-screen-kicker').count(),0);
  assert.equal(await page.locator('.auth-screen-description').count(),0);
  assert.equal(await page.getByRole('button',{name:'Sign in by QR code'}).count(),0);

  await openAuth(page,'/login/qr');
  assert.equal(await page.getByRole('img',{name:/Preview QR sign-in code/}).isVisible(),true);
  await page.getByRole('button',{name:'Sign in by account & password'}).click();
  await page.waitForURL('**/login/password');

  await openAuth(page,'/forgot-password');
  assert.equal(await page.locator('.auth-screen-kicker').count(),0,'reset email must not show a kicker');
  assert.equal(await page.locator('.auth-screen-description').count(),0,'reset email must not show descriptive copy');
  assert.equal(await page.locator('.auth-form-note').count(),0,'reset email must not show a preview note');
  assert.equal(await page.getByLabel('Email',{exact:true}).isVisible(),true);
  assert.equal(await page.getByLabel('Code',{exact:true}).isVisible(),true);
  assert.equal(await page.getByLabel('New password',{exact:true}).isVisible(),true);
  assert.equal(await page.getByLabel('Confirm password',{exact:true}).isVisible(),true);
  assert.equal(await page.getByRole('button',{name:'Back to sign in'}).isVisible(),true);
  assert.equal(await page.getByRole('button',{name:'Reset password'}).isVisible(),true);
  const codePlacement=await page.evaluate(()=>{
   const email=document.querySelector('input[autocomplete="email"]');
   const code=document.querySelector('input[autocomplete="one-time-code"]');
   const action=document.querySelector('[data-auth-code-action]');
   return {
    inEmailRow:action?.parentElement===email?.closest('.auth-field-surface'),
    inCodeRow:Boolean(code?.closest('.auth-field-surface')?.contains(action))
   };
  });
  assert.deepEqual(codePlacement,{inEmailRow:true,inCodeRow:false},'Get code must sit in the email row');
  const resetLayout=await page.evaluate(()=>{
   const rect=selector=>document.querySelector(selector).getBoundingClientRect().toJSON();
   return {
    stage:rect('.auth-stage'),
    screen:rect('.auth-screen'),
    shift:parseFloat(getComputedStyle(document.querySelector('.auth-screen')).translate.split(' ').at(-1))
   };
  });
  assert.ok(Math.abs(resetLayout.stage.width-loginLayout.stage.width)<.5,'reset content must use the login stage width');
  assert.ok(
   Math.abs(
    resetLayout.stage.top+resetLayout.stage.height/2-
    (loginLayout.stage.top+loginLayout.stage.height/2)
   )<1,
   'reset content must share the login stage vertical center'
  );
  assert.ok(Math.abs(resetLayout.screen.width-loginLayout.screen.width)<.5,'reset content must use the login form width');
  assert.equal(resetLayout.shift,centeredShift,'reset must use the same vertical shift rule as login');
  const resetActionGap=await page.evaluate(()=>{
   const fields=document.querySelectorAll('.auth-form .auth-field');
   const lastField=fields[fields.length-1].getBoundingClientRect();
   const action=document.querySelector('.auth-actions .wd-button').getBoundingClientRect();
   return action.top-lastField.bottom;
  });
  assert.ok(resetActionGap>=29.5,'the reset confirmation-to-actions gap must use the increased auth rhythm');
  const codeAction=page.locator('[data-auth-code-action]');
  assert.match(await codeAction.getAttribute('class'),/wd-button--primary/,'Get code must use the shared primary glass button');
  assert.equal(await codeAction.locator('.wd-glass-material').count(),1);
  assert.equal(await codeAction.isDisabled(),true,'Get code must stay disabled while the email is empty');
  await page.getByRole('textbox',{name:'Email',exact:true}).fill('owner@');
  await page.getByLabel('Code',{exact:true}).focus();
  assert.equal(await page.getByRole('textbox',{name:'Email',exact:true}).getAttribute('aria-invalid'),'true');
  assert.match(await page.locator('.auth-field-error:not([hidden])').textContent(),/Enter a valid email address/);
  const resetClip=await page.evaluate(()=>{
   const fields=document.querySelector('.auth-form-fields').getBoundingClientRect();
   const surface=document.querySelector('.auth-field-surface').getBoundingClientRect();
   return {left:surface.left-fields.left,right:fields.right-surface.right};
  });
  assert.ok(resetClip.left>=5&&resetClip.right>=5,'focused auth fields must reserve room for the complete outline');
  assert.equal(await codeAction.isDisabled(),true,'Get code must stay disabled for an incomplete email');
  await page.getByRole('textbox',{name:'Email',exact:true}).fill('owner@example.com');
  assert.equal(await codeAction.isEnabled(),true);
  const codeTintBefore=await codeAction.locator('.wd-glass-material').evaluate(node=>getComputedStyle(node).getPropertyValue('--wd-glass-tint'));
  await codeAction.hover();
  const codeTintHover=await codeAction.locator('.wd-glass-material').evaluate(node=>getComputedStyle(node).getPropertyValue('--wd-glass-tint'));
  assert.notEqual(codeTintHover,codeTintBefore,'Get code hover must use the shared glass state');
  await codeAction.click();
  assert.equal(new URL(page.url()).pathname,'/forgot-password','requesting a code must not remove the remaining reset fields');
  await page.waitForFunction(()=>/\d+s/.test(document.querySelector('[data-auth-code-action]')?.getAttribute('aria-label')||''));
  assert.equal(await codeAction.isDisabled(),true,'countdown must block repeated code requests');
  assert.equal(await codeAction.locator('.wd-glass-material').count(),1,'countdown updates must preserve the shared glass material');
  assert.match(await codeAction.getAttribute('aria-label'),/\d+s/);
  assert.equal(await codeAction.getAttribute('aria-busy'),'false','countdown must clear the request busy state');
  assert.equal(await codeAction.evaluate(node=>getComputedStyle(node).opacity),'0.48','disabled Get code must use the shared primary disabled opacity');
  assert.equal(await page.locator('.auth-screen-description').count(),0);
  assert.equal(await page.locator('.auth-form-note').count(),0);
  await page.getByLabel('Code',{exact:true}).fill('482913');
  await fillPassword(page,'New password','Aa1');
  await page.getByLabel('Confirm password',{exact:true}).focus();
  assert.match(await page.locator('.auth-field-error:not([hidden])').textContent(),/at least 6 characters/);
  await fillPassword(page,'New password','lowercase1');
  await page.getByLabel('Confirm password',{exact:true}).focus();
  assert.match(await page.locator('.auth-field-error:not([hidden])').textContent(),/uppercase and lowercase letters/);
  await fillPassword(page,'New password','Preview-pass1');
  await fillPassword(page,'Confirm password','Different-pass2');
  await page.getByRole('button',{name:'Reset password'}).click();
  assert.equal(await page.getByLabel('Confirm password',{exact:true}).getAttribute('aria-invalid'),'true');
  assert.match(await page.locator('.auth-field-error:not([hidden])').last().textContent(),/Passwords do not match/);
  await fillPassword(page,'Confirm password','Preview-pass1');
  await page.getByRole('button',{name:'Reset password'}).click();
  await page.waitForURL('**/forgot-password/complete');
  assert.equal((await page.locator('.auth-success-title').textContent()).trim(),'Password reset complete');
  assert.equal(await page.locator('.auth-screen-kicker').count(),0,'reset completion must not restore the removed kicker');
  assert.equal(await page.locator('.auth-screen-description').count(),0,'reset completion must not restore the removed description');
  await page.getByRole('button',{name:'Back to sign in'}).click();
  await page.waitForURL('**/login');

  await openAuth(page,'/forgot-password/verify');
  assert.equal(await page.getByLabel('Code',{exact:true}).isVisible(),true,'verify route must retain the complete reset form');
  assert.equal(await page.getByLabel('New password',{exact:true}).isVisible(),true);
  assert.equal(await page.getByLabel('Confirm password',{exact:true}).isVisible(),true);

  await openAuth(page,'/register');
  assert.equal(await page.locator('.auth-hero').isVisible(),true,'registration keeps the hero artwork');
  assert.equal(await page.locator('.auth-hero-image').isVisible(),true,'registration must render the transparent Figma hero asset');
  assert.match(await page.locator('.auth-hero-image').getAttribute('src'),/auth\/register-art\.png$/);
  assert.equal(await page.locator('.auth-hero-image').evaluate(node=>node.naturalWidth>0),true);
  assert.notEqual(await page.locator('.auth-hero-card').evaluate(node=>getComputedStyle(node).boxShadow),'none','registration hero card must keep its shadow');
  const heroBackground=await page.locator('.auth-hero-card').evaluate(node=>getComputedStyle(node).backgroundImage);
  assert.notEqual(heroBackground,'none','registration hero card must use coded gradients');
  assert.doesNotMatch(heroBackground,/86,\s*145,\s*255/,'registration hero background must stay neutral grey');
  assert.equal(await page.locator('.auth-hero-brand').count(),0,'the card must not repeat the site logo');
  assert.equal(await page.locator('.auth-topbar .auth-brand').isVisible(),true,'the site logo must stay in the shared topbar');
  assert.equal(await page.locator('.auth-hero-title').evaluate(node=>getComputedStyle(node).fontSize),'22px');
  assert.ok(await page.locator('.auth-hero-card').evaluate(node=>node.getBoundingClientRect().height)>=699,'the registration card must keep the taller desktop height');
  assert.match(await page.locator('.auth-hero-title').textContent(),/all in WattDesk/);
  assert.equal(await page.locator('.auth-hero-accent').textContent(),'WattDesk.');
  assert.equal(await page.locator('.auth-stage>.wd-glass-material').evaluate(node=>getComputedStyle(node).display),'none');
  assert.equal(await page.locator('.auth-form-panel').evaluate(node=>getComputedStyle(node).backgroundColor),'rgba(0, 0, 0, 0)');
  assert.equal(await page.locator('.auth-form-panel').evaluate(node=>getComputedStyle(node).borderLeftWidth),'0px');
  assert.equal(await page.locator('.auth-screen-kicker').count(),0,'registration must not restore marketing kickers');
  assert.equal(await page.locator('.auth-screen-description').count(),0,'registration must not restore descriptive placeholder copy');
  assert.equal(await page.locator('.auth-form-note').count(),0,'registration must not restore placeholder notes');
  assert.equal(await page.locator('.auth-footer').evaluate(node=>getComputedStyle(node).display),'none','registration must hide the duplicate global preview footer');
  const registerLayout=await page.evaluate(()=>{
   const rect=selector=>document.querySelector(selector).getBoundingClientRect().toJSON();
   return {topbar:rect('.auth-topbar'),brand:rect('.auth-brand'),stage:rect('.auth-stage'),hero:rect('.auth-hero-card'),panel:rect('.auth-form-panel'),screen:rect('.auth-screen')};
  });
  assert.ok(Math.abs(registerLayout.brand.left-loginLayout.brand.left)<1,'registration logo must match the login position');
  assert.ok(registerLayout.hero.width<registerLayout.panel.width,'the Figma card must stay smaller than the right operation area');
  assert.ok(registerLayout.hero.width<registerLayout.stage.width/2);
  assert.ok(registerLayout.hero.top-registerLayout.stage.top<=12,'registration card must sit near the elevated stage top');
  assert.ok(registerLayout.screen.width<=360.5,'registration forms must reuse the login content width');
  assert.equal(await page.locator('.auth-account-type').first().evaluate(node=>getComputedStyle(node).borderTopWidth),'0px','account type cards must be borderless by default');
  const lightCardTheme=await page.locator('.auth-hero-card').evaluate(node=>({
   background:getComputedStyle(node).backgroundImage,
   color:getComputedStyle(node).color
  }));
  await page.locator('.auth-theme-button').click();
  await page.waitForTimeout(700);
  const darkCardTheme=await page.locator('.auth-hero-card').evaluate(node=>({
   background:getComputedStyle(node).backgroundImage,
   color:getComputedStyle(node).color,
   shadow:getComputedStyle(node).boxShadow
  }));
  assert.notEqual(darkCardTheme.background,lightCardTheme.background,'registration card must change its gradient in dark mode');
  assert.notEqual(darkCardTheme.color,lightCardTheme.color,'registration card title must change ink in dark mode');
  assert.notEqual(darkCardTheme.shadow,'none');
  await page.locator('.auth-theme-button').click();
  await page.waitForTimeout(700);
  const registerTypeGap=await page.evaluate(()=>{
   const list=document.querySelector('.auth-account-types').getBoundingClientRect();
   const submit=document.querySelector('.auth-register-type > .wd-button--primary').getBoundingClientRect();
   return submit.top-list.bottom;
  });
  assert.ok(registerTypeGap>=29.5,'registration account choices and submit must use the shared 30px action gap');
  assert.equal(
   await page.locator('.auth-screen').evaluate(node=>parseFloat(getComputedStyle(node).translate.split(' ').at(-1))),
   -40,
   'registration must use its stable fixed-frame shift'
  );
  await page.getByRole('radio',{name:/Private/}).click();
  const selectedType=await page.locator('.auth-account-type').nth(1).evaluate(node=>({
   border:getComputedStyle(node).borderTopWidth,
   background:getComputedStyle(node).backgroundColor,
   outline:getComputedStyle(node).outlineStyle
  }));
  assert.equal(selectedType.border,'0px');
  assert.equal(selectedType.outline,'none');
  assert.doesNotMatch(selectedType.background,/0,\s*136,\s*255|15,\s*127,\s*240/,'selected account type must not turn blue');
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  await page.waitForURL('**/register/private');
  await page.getByLabel('Name',{exact:true}).fill('Jane Doe');
  await page.getByLabel('Email',{exact:true}).fill('jane@');
  await fillPassword(page,'Password','Private-pass1');
  assert.equal(await page.getByLabel('Email',{exact:true}).getAttribute('aria-invalid'),'true','private registration must validate email format');
  await page.getByLabel('Email',{exact:true}).fill('jane@example.com');
  await fillPassword(page,'Confirm password','Different-private2');
  await page.getByLabel('Name',{exact:true}).focus();
  await page.getByRole('checkbox',{name:/I agree to the Terms of Use and Privacy Policy/}).check();
  await page.getByRole('button',{name:'Create account'}).click();
  assert.match(await page.locator('.auth-field-error:not([hidden])').last().textContent(),/Passwords do not match/);
  await fillPassword(page,'Confirm password','Private-pass1');
  await page.getByRole('button',{name:'Create account'}).click();
  await page.waitForURL('**/register/complete');
  assert.match(await page.locator('.auth-success-copy').textContent(),/account has been created in the WattDesk test environment/);

  await openAuth(page,'/register/professional');
  assert.equal(await page.locator('.auth-screen-title').textContent(),'Connect your company');
  assert.ok(await page.locator('.auth-screen-title').evaluate(node=>node.getBoundingClientRect().height)<40,'company title must stay on one line');
  assert.deepEqual(await page.locator('.auth-wizard-label').allTextContents(),['Superior Company','Your Company Info','Your Info']);
  assert.equal(await page.locator('.auth-wizard-icon').count(),3);
  assert.equal(await page.locator('.auth-wizard-marker').count(),0,'wizard steps must not render numbered markers');
  assert.match(await page.locator('.auth-wizard-note').textContent(),/you will need an ID of your superior company/);
  const stepOneProgress=await page.locator('.auth-wizard-progress').evaluate(node=>({
   total:node.getBoundingClientRect().width,
   fill:parseFloat(getComputedStyle(node,'::before').width)
  }));
  assert.ok(stepOneProgress.fill>0&&stepOneProgress.fill<stepOneProgress.total);
  assert.equal(await page.locator('.auth-field-hint').count(),0,'company ID preview hint must stay removed');
  const companyFieldGap=await page.evaluate(()=>{
   const progress=document.querySelector('.auth-wizard').getBoundingClientRect();
   const field=document.querySelector('.auth-form-fields > .auth-field').getBoundingClientRect();
   return field.top-progress.bottom;
  });
  assert.ok(companyFieldGap>=29.5,'company ID field must keep the increased step-to-field spacing');
  const companyStepLayout=await page.evaluate(()=>{
   const rect=selector=>document.querySelector(selector).getBoundingClientRect().toJSON();
   return {head:rect('.auth-screen-head'),actions:rect('.auth-actions')};
  });
  const idInputs=page.locator('.auth-code-cell input');
  await idInputs.first().focus();
  await page.keyboard.type('123456');
  await page.locator('.auth-field-error:not([hidden])').waitFor({state:'visible'});
  assert.match(await page.locator('.auth-field-error:not([hidden])').textContent(),/does not exist/);
  assert.equal(await page.locator('.auth-field-error:not([hidden])').count(),1,'company lookup must render one inline error only');
  const companyClip=await page.evaluate(()=>{
   const fields=document.querySelector('.auth-form-fields').getBoundingClientRect();
   const grid=document.querySelector('.auth-code-grid').getBoundingClientRect();
   return {left:grid.left-fields.left,right:fields.right-grid.right};
  });
  assert.ok(companyClip.left>=5&&companyClip.right>=5,'company ID outline must not be clipped by the field scroller');
  await idInputs.first().focus();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('951236');
  await page.waitForURL('**/register/professional/company',{timeout:5000});
  await page.waitForTimeout(500);
  const companyInfoLayout=await page.evaluate(()=>{
   const rect=selector=>document.querySelector(selector).getBoundingClientRect().toJSON();
   return {head:rect('.auth-screen-head'),actions:rect('.auth-actions')};
  });
  assert.ok(Math.abs(companyInfoLayout.head.top-companyStepLayout.head.top)<1,'wizard titles must stay on the same top baseline');
  assert.ok(Math.abs(companyInfoLayout.actions.bottom-companyStepLayout.actions.bottom)<1,'wizard actions must stay on the same bottom baseline');
  const stepTwoProgress=await page.locator('.auth-wizard-progress').evaluate(node=>parseFloat(getComputedStyle(node,'::before').width));
  assert.ok(stepTwoProgress>stepOneProgress.fill,'step two progress fill must grow');
  assert.equal(await page.locator('.auth-wizard-step.is-complete').count(),1);
  assert.deepEqual(await page.locator('.auth-wizard-step.is-complete .auth-wizard-label').allTextContents(),['Superior Company']);
  assert.match(await page.locator('.auth-wizard-note').textContent(),/you will need an ID of your superior company/);
  assert.equal(await page.getByRole('button',{name:'Next',exact:true}).isDisabled(),true,'company step must stay blocked until required fields are complete');
  assert.equal(await page.getByRole('button',{name:'Upload a company logo'}).count(),0,'company logo upload must stay removed');
  await page.getByLabel('Company name',{exact:true}).fill('WattDesk Labs');
  const countryTrigger=page.getByRole('combobox',{name:'Country'});
  assert.equal(await countryTrigger.inputValue(),'');
  assert.equal(await countryTrigger.getAttribute('placeholder'),'Select country');
  const countryTriggerFrame=page.locator('.auth-field--select .wd-select-trigger');
  const triggerBox=await countryTriggerFrame.boundingBox();
  await countryTrigger.click();
  const countryMenu=page.locator('#home-active-popover');
  await countryMenu.waitFor({state:'visible'});
  await page.waitForTimeout(550);
  assert.equal(await countryTrigger.evaluate(node=>document.activeElement===node),true,'country trigger must remain the search input');
  assert.equal(await countryTrigger.getAttribute('placeholder'),'','focused country input must hide its placeholder');
  assert.equal(await countryMenu.locator('.wd-select-search').count(),0,'searchable Select must not add a second search field inside the popup');
  const countryLayout=await countryMenu.evaluate(menu=>{
   const rect=menu.getBoundingClientRect();
   const options=menu.querySelector('.wd-select-options');
   return {left:rect.left,width:rect.width,height:rect.height,scrollHeight:options.scrollHeight,clientHeight:options.clientHeight};
  });
  assert.ok(Math.abs(countryLayout.left-triggerBox.x)<1,`country popup must align to the trigger left edge: ${JSON.stringify({triggerBox,countryLayout})}`);
  assert.ok(Math.abs(countryLayout.width-triggerBox.width)<1,`country popup must match the trigger width: ${JSON.stringify({triggerBox,countryLayout})}`);
  assert.ok(countryLayout.height<=430,'country popup must use a bounded height');
  assert.ok(countryLayout.scrollHeight>countryLayout.clientHeight,'country options must scroll inside the bounded popup');
  await countryTrigger.fill('China');
  await page.waitForFunction(()=>!document.querySelector('.wd-select-option[data-value="CN"]')?.hidden);
  assert.equal(await page.locator('.wd-select-option:not([hidden])').count(),1,'country search must filter to the matching option');
  await page.getByRole('option',{name:'China',exact:true}).click();
  await page.getByLabel('Address',{exact:true}).fill('88 Energy Avenue');
  await page.getByRole('button',{name:'Next',exact:true}).click();
  await page.waitForURL('**/register/professional/profile');
  await page.waitForTimeout(500);
  const profileLayout=await page.evaluate(()=>{
   const rect=selector=>document.querySelector(selector).getBoundingClientRect().toJSON();
   const fields=document.querySelector('.auth-form-fields');
   return {
    head:rect('.auth-screen-head'),
    actions:rect('.auth-actions'),
    stage:rect('.auth-stage'),
    fieldsOverflow:getComputedStyle(fields).overflowY,
    fieldsScroll:fields.scrollHeight,
    fieldsClient:fields.clientHeight
   };
  });
  assert.ok(Math.abs(profileLayout.head.top-companyStepLayout.head.top)<1,'profile title must stay on the fixed wizard baseline');
  assert.equal(profileLayout.fieldsOverflow,'visible','profile fields must not create an internal scroller');
  assert.ok(profileLayout.fieldsScroll<=profileLayout.fieldsClient+1,'profile form should fit without internal scrolling');
  assert.ok(profileLayout.actions.bottom>=companyStepLayout.actions.bottom-1,'profile actions may move down to preserve a one-screen form');
  assert.ok(profileLayout.actions.bottom<=profileLayout.stage.bottom,`profile actions must remain inside the auth stage: ${JSON.stringify(profileLayout)}`);
  const profileFieldRow=await page.evaluate(()=>{
   const position=document.querySelector('input[autocomplete="organization-title"]').closest('.auth-field').getBoundingClientRect();
   const phone=document.querySelector('input[autocomplete="tel"]').closest('.auth-field').getBoundingClientRect();
   return {sameTop:Math.abs(position.top-phone.top)<1,widthDelta:Math.abs(position.width-phone.width)};
  });
  assert.equal(profileFieldRow.sameTop,true,'Position and Telephone must share one row');
  assert.ok(profileFieldRow.widthDelta<1,'Position and Telephone must use equal widths');
  const stepThreeProgress=await page.locator('.auth-wizard-progress').evaluate(node=>({
   total:node.getBoundingClientRect().width,
   fill:parseFloat(getComputedStyle(node,'::before').width)
  }));
  assert.ok(stepThreeProgress.fill>stepTwoProgress,'step three progress fill must grow again');
  assert.ok(Math.abs(stepThreeProgress.fill-stepThreeProgress.total)<1,'step three progress fill must reach the full width');
  assert.equal(await page.locator('.auth-wizard-step.is-complete').count(),2);
  assert.match(await page.locator('.auth-wizard-note').textContent(),/you will need an ID of your superior company/);
  await page.getByLabel('Name',{exact:true}).fill('Jane Doe');
  await page.getByLabel('Email',{exact:true}).fill('jane@');
  await page.getByLabel('Position',{exact:true}).focus();
  assert.equal(await page.getByLabel('Email',{exact:true}).getAttribute('aria-invalid'),'true','professional registration must validate email format');
  await page.getByLabel('Email',{exact:true}).fill('jane@example.com');
  await page.getByLabel('Position',{exact:true}).fill('Operations lead');
  await fillPassword(page,'Password','Professional-pass1');
  await fillPassword(page,'Confirm password','Different-professional2');
  await page.getByLabel('Name',{exact:true}).focus();
  await page.getByRole('checkbox',{name:/I agree to the Terms of Use and Privacy Policy/}).check();
  await page.getByRole('button',{name:'Review & create'}).click();
  assert.match(await page.locator('.auth-field-error:not([hidden])').last().textContent(),/Passwords do not match/);
  await fillPassword(page,'Confirm password','Professional-pass1');
  await page.getByRole('button',{name:'Review & create'}).click();
  const registrationPolicyDialog=page.getByRole('dialog',{name:'Privacy Policy'});
  await registrationPolicyDialog.waitFor({state:'visible'});
  await registrationPolicyDialog.getByRole('button',{name:'Disagree',exact:true}).click();
  await registrationPolicyDialog.waitFor({state:'hidden'});
  assert.equal(await page.getByRole('checkbox',{name:/I agree to the Terms of Use and Privacy Policy/}).isChecked(),false,'registration Disagree must clear consent');
  assert.equal(await page.getByRole('button',{name:'Review & create'}).isDisabled(),true,'registration must require consent again after Disagree');
  await page.getByRole('checkbox',{name:/I agree to the Terms of Use and Privacy Policy/}).check();
  await page.getByRole('button',{name:'Review & create'}).click();
  await registrationPolicyDialog.waitFor({state:'visible'});
  await registrationPolicyDialog.getByRole('button',{name:'Agree',exact:true}).click();
  await page.waitForURL('**/register/complete');

  await page.getByRole('button',{name:'Return to preview'}).click();
  await page.waitForURL('**/home');

  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:420,height:760});
  await openAuth(page,'/login');
  const mobile=await page.evaluate(()=>({
   width:document.documentElement.scrollWidth,
   viewport:innerWidth,
   stage:document.querySelector('.auth-stage').getBoundingClientRect().toJSON(),
   hero:getComputedStyle(document.querySelector('.auth-hero')).display
  }));
  assert.equal(mobile.width,mobile.viewport);
  assert.equal(mobile.hero,'none');
  assert.ok(mobile.stage.width<=mobile.viewport);
  await openAuth(page,'/forgot-password');
  const mobileReset=await page.evaluate(()=>({
   width:document.documentElement.scrollWidth,
   viewport:innerWidth
  }));
  assert.equal(mobileReset.width,mobileReset.viewport,'complete reset form must not overflow on mobile');
  assert.equal(await page.getByLabel('Confirm password',{exact:true}).isVisible(),true);
  assert.equal(await page.getByRole('button',{name:'Reset password'}).isVisible(),true);
  await openAuth(page,'/register/private');
  assert.equal(await page.locator('.auth-hero').evaluate(node=>getComputedStyle(node).display),'none','registration hero must hide on mobile');
  const mobileRegister=await page.evaluate(()=>({
   width:document.documentElement.scrollWidth,
   viewport:innerWidth,
   screen:document.querySelector('.auth-screen').getBoundingClientRect().width
  }));
  assert.equal(mobileRegister.width,mobileRegister.viewport,'registration form must not overflow on mobile');
  assert.ok(mobileRegister.screen<=mobileRegister.viewport);
  await page.emulateMedia({reducedMotion:null});

  const loginRequest=authRequests.find(item=>item.method==='POST'&&item.path==='/login');
  assert.equal(loginRequest.body.username,'jane@wattsonic.com');
  assert.equal(loginRequest.body.password,'preview-pass');
  const sendCodeRequest=authRequests.find(item=>item.path==='/user/password/reset/sendVerifyCode');
  assert.deepEqual(sendCodeRequest.body,{email:'owner@example.com',type:1});
  const resetRequest=authRequests.find(item=>item.method==='PUT'&&item.path==='/user/password/reset');
  assert.deepEqual(resetRequest.body,{email:'owner@example.com',code:'482913',newPassword:'Preview-pass1'});
  assert.equal(authRequests.some(item=>item.path==='/company/queryByCode/123456'),true);
  assert.equal(authRequests.some(item=>item.path==='/company/queryByCode/951236'),true);
  const privateRequest=authRequests.find(item=>item.path==='/user/end/register');
  assert.deepEqual(privateRequest.body,{
   email:'jane@example.com',
   mobile:'',
   password:'Private-pass1',
   name:'Jane Doe',
   sex:1
  });
  const organizationRequest=authRequests.find(item=>item.path==='/company/register');
  assert.equal(organizationRequest.body.parentId,'company-parent-1');
  assert.equal(organizationRequest.body.contactName,'Jane Doe');
  assert.equal(organizationRequest.body.region,'CN');
  assert.equal(organizationRequest.body.password,'Professional-pass1');
  assert.equal(organizationRequest.body.sex,1);
  assert.equal(authRequests.filter(item=>item.path==='/company/queryByCode/123456').length,1,'invalid company ID must auto-check once');
  assert.equal(authRequests.filter(item=>item.path==='/company/queryByCode/951236').length,1,'valid company ID must auto-check once');

  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({ok:true,login:true,qr:true,reset:true,privateRegistration:true,professionalRegistration:true,responsive:true,errors},null,2));
 }finally{
  await browser.close();
 }
})().catch(error=>{
 console.error(error);
 process.exit(1);
});
