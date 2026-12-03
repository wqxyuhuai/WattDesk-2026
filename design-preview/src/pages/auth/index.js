import {createTextElement as text} from "../../foundations/dom.js";
import {applyTypeStyle} from "../../foundations/typography.js";
import {motionDuration,motionEasing,reducedMotion} from "../../foundations/motion.js";
import {button,createStandardButton} from "../../components/controls.js";
import {createIcon,createMaskedIcon,assetURL,opaqueMaskURL} from "../../components/icons.js";
import {closeActiveDialog,createDialogTitleIcon,createModalDialog} from "../../components/modal-dialog.js";
import {openAppDownloadDialog} from "../../components/app-download-dialog.js";
import {createScrollFeedback} from "../../components/scroll-feedback.js";
import {createSelectControl} from "../../components/select-control.js";
import {apiUserMessage} from "../../services/api-errors.js";
import {AUTH_LEGAL_DOCUMENTS} from "./legal-content.js";

const EMAIL_PATTERN=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_LENGTH=6;
const COUNTRY_OPTIONS=[
 {value:"GB",label:"United Kingdom"},
 {value:"DE",label:"Germany"},
 {value:"CZ",label:"Czechia"},
 {value:"AU",label:"Australia"},
 {value:"CN",label:"China"},
 {value:"US",label:"United States"},
 {value:"OTHER",label:"Other"}
];
const TITLE_OPTIONS=[
 {value:"Mr.",label:"Mr."},
 {value:"Ms.",label:"Ms."},
 {value:"Mrs.",label:"Mrs."},
 {value:"Mx.",label:"Mx."}
];

function uid(prefix){
 return `${prefix}-${Math.random().toString(36).slice(2,9)}`;
}

function isValidEmail(value){
 return EMAIL_PATTERN.test(String(value||"").trim());
}

function cleanCompanyId(value){
 return String(value||"").replace(/\D/g,"").slice(0,CODE_LENGTH);
}

function isStrongPassword(value){
 return /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])[a-zA-Z\d!@#$%^&*()\-_+=<>?]{6,}$/.test(String(value||""));
}

function passwordError(value){
 if(!value)return "Please enter password.";
 if(value.length<6)return "Please enter a password of at least 6 characters in length.";
 if(!isStrongPassword(value))return "Must contain both uppercase and lowercase letters, and at least one digit.";
 return "";
}

function sexValue(title){
 if(title==="Ms.")return 2;
 if(title==="Mx.")return 0;
 return 1;
}

function createTextAction(label,onClick,className=""){
 const action=text("button",["auth-text-action","wd-control-state",className].filter(Boolean).join(" "),label);
 action.type="button";
 action.addEventListener("click",onClick);
 return action;
}

function createRequiredLabel(label,id,required=false){
 const row=text("span","auth-field-label");
 const copy=text("label","",label,"Footnote/Medium");
 copy.htmlFor=id;
 const requiredMark=text("span","auth-required","*","Caption2/Emphasized");
 requiredMark.setAttribute("aria-hidden","true");
 requiredMark.hidden=!required;
 row.append(copy,requiredMark);
 return row;
}

function createInlineError(id){
 const error=text("p","auth-field-error","", "Caption1/Regular");
 error.id=`${id}-error`;
 error.setAttribute("role","alert");
 error.hidden=true;
 return error;
}

function createFormStatus(message=""){
 const status=text("p","auth-form-status",message,"Caption1/Regular");
 status.setAttribute("role","alert");
 status.hidden=!message;
 return status;
}

function setButtonBusy(action,busy,label){
 action.disabled=Boolean(busy);
 action.setAttribute("aria-busy",String(Boolean(busy)));
 const copy=action.querySelector(".wd-control-label");
 if(copy)copy.textContent=label;
 else action.textContent=label;
}

function createQrCode(){
 const qr=text("div","auth-qr");
 qr.setAttribute("role","img");
 qr.setAttribute("aria-label","Preview QR sign-in code. Scanning is not connected.");
 const size=21;
 const finder=(x,y,originX,originY)=>{
  const dx=x-originX,dy=y-originY;
  if(dx<0||dy<0||dx>6||dy>6)return null;
  if(dx===0||dy===0||dx===6||dy===6)return true;
  return dx>=2&&dx<=4&&dy>=2&&dy<=4;
 };
 for(let y=0;y<size;y+=1){
  for(let x=0;x<size;x+=1){
   const inTopLeft=finder(x,y,0,0);
   const inTopRight=finder(x,y,size-7,0);
   const inBottomLeft=finder(x,y,0,size-7);
   const finderValue=inTopLeft??inTopRight??inBottomLeft;
   const deterministic=((x*x*13+y*y*17+x*y*7+x*3+y*5)%23)<11;
   const cell=text("i","auth-qr-cell");
   if(finderValue??deterministic)cell.classList.add("is-dark");
   qr.append(cell);
  }
 }
 return qr;
}

function createHero(){
 const hero=text("aside","auth-hero");
 const card=text("div","auth-hero-card");
 const copy=text("div","auth-hero-copy");
 const title=text("h2","auth-hero-title");
 title.append(
  text("span","","A powerful and comprehensive tool to monitor and manage power stations, all in "),
  text("span","auth-hero-accent","WattDesk.")
 );
 copy.append(title);

 const image=document.createElement("img");
 image.className="auth-hero-image";
 image.src=assetURL("auth/register-art.png");
 image.alt="";
 card.append(copy,image);
 hero.append(card);
 return {element:hero};
}

function createField({
 label,
 id=uid("auth-field"),
 type="text",
 value="",
 placeholder="",
 autocomplete="off",
 inputMode=undefined,
 required=false,
 trailing=null,
 onInput=()=>{}
}){
 const group=text("div","auth-field");
 const input=document.createElement("input");
 input.id=id;
 input.name=id;
 input.type=type;
 input.value=value;
 input.placeholder=placeholder;
 input.autocomplete=autocomplete;
 input.spellcheck=false;
 input.required=Boolean(required);
 if(inputMode)input.inputMode=inputMode;
 applyTypeStyle(input,"14/14 medium");
 const surface=text("div","auth-field-surface wd-edit-field wd-edit-field--adaptive");
 surface.append(input);
 if(trailing)surface.append(trailing);
 const error=createInlineError(id);
 input.setAttribute("aria-describedby",error.id);
 group.append(createRequiredLabel(label,id,required),surface,error);
 const setInvalid=(invalid,message="")=>{
  const active=Boolean(invalid);
  surface.setAttribute("aria-invalid",String(active));
  input.setAttribute("aria-invalid",String(active));
  error.hidden=!active;
  error.textContent=message;
 };
 input.addEventListener("input",()=>{
  if(error.hidden===false)setInvalid(false);
  onInput(input.value);
 });
 return {
 group,
 input,
 surface,
 error,
 setInvalid,
 get value(){return input.value;},
 setValue(next,{notify=false}={}){
  input.value=String(next??"");
  if(notify)onInput(input.value);
 }
 };
}

function createPasswordField(options){
 const eye=createMaskedIcon(assetURL("plants/icons/eye-closed.svg"),"auth-eye");
 const toggle=button("Show password","auth-password-toggle");
 toggle.setAttribute("aria-pressed","false");
 toggle.append(eye);
 const field=createField({...options,type:"password",trailing:toggle});
 toggle.addEventListener("click",()=>{
  const visible=field.input.type==="text";
  field.input.type=visible?"password":"text";
  toggle.setAttribute("aria-pressed",String(!visible));
  toggle.setAttribute("aria-label",visible?"Show password":"Hide password");
  eye.classList.toggle("is-visible",!visible);
  eye.style.setProperty("--icon-mask",`url("${assetURL(visible?"plants/icons/eye-closed.svg":"plants/icons/eye.svg")}")`);
  field.input.focus({preventScroll:true});
 });
 return field;
}

function createSelectField({
 label,
 options,
 value="",
 placeholder="Select an option",
 onChange=()=>{},
 required=false,
  searchable=false,
 deps
}){
 const id=uid("auth-select");
 const group=text("div","auth-field auth-field--select");
 const error=createInlineError(id);
 const control=createSelectControl({
  label,
  value,
  options,
  onChange,
  placeholder,
  placeholderClassName:"auth-select-placeholder",
  variant:"adaptive",
  className:"auth-select",
  menuClassName:"auth-select-popover",
  chooseLabel:`Choose ${label}`,
  registerPanel:deps.registerPanel,
  close:deps.close,
  toggle:deps.toggle,
  align:"start",
  alignOffset:0,
  menuWidth:field=>field.offsetWidth,
  searchable,
  searchPlaceholder:`Search ${label.toLowerCase()}`,
  searchLabel:`Search ${label}`,
  id
 });
 control.element.setAttribute("aria-describedby",error.id);
 control.element.setAttribute("aria-required",String(required));
 group.append(createRequiredLabel(label,id,required),control.element,error);
 const setInvalid=(invalid,message="")=>{
  const active=Boolean(invalid);
  control.element.setAttribute("aria-invalid",String(active));
  error.hidden=!active;
  error.textContent=message;
 };
 return {group,control,error,setInvalid};
}

function createConsent({checked=false,onChange=()=>{},onPolicy=()=>{}}){
 const row=text("div","auth-consent");
 const input=document.createElement("input");
 input.type="checkbox";
 input.className="auth-consent-input";
 input.checked=checked;
 input.setAttribute("aria-label","I agree to the Terms of Use and Privacy Policy");
 const copy=text("span","auth-consent-copy","I agree to the ");
 const terms=createTextAction("Terms of Use",()=>{});
 terms.classList.add("auth-inline-link");
 const conjunction=text("span",""," and ");
 const privacy=createTextAction("Privacy Policy",()=>{});
 privacy.classList.add("auth-inline-link");
 const period=text("span","",".");
 input.addEventListener("change",()=>onChange(input.checked));
 const openPolicy=kind=>onPolicy(kind,{
  onAgree:()=>{
   input.checked=true;
   onChange(true);
  },
  onDisagree:()=>{
   input.checked=false;
   onChange(false);
  }
 });
 terms.addEventListener("click",()=>openPolicy("terms"));
 privacy.addEventListener("click",()=>openPolicy("privacy"));
 row.append(input,copy,terms,conjunction,privacy,period);
 return {element:row,input,get checked(){return input.checked;}};
}

function bindEmailValidation(field){
 field.input.addEventListener("blur",event=>{
  if(field.surface.contains(event.relatedTarget))return;
  const value=field.value.trim();
  if(value&&!isValidEmail(value))field.setInvalid(true,"Enter a valid email address.");
 });
}

function bindPasswordValidation(field){
 field.input.addEventListener("blur",event=>{
  if(field.surface.contains(event.relatedTarget))return;
  const message=passwordError(field.value);
  if(field.value&&message)field.setInvalid(true,message);
 });
}

function bindPasswordMatch(password,confirm){
 confirm.input.addEventListener("blur",event=>{
  if(confirm.surface.contains(event.relatedTarget))return;
  if(confirm.value&&password.value!==confirm.value)confirm.setInvalid(true,"Passwords do not match.");
 });
}

function createWizardProgress(index){
 const wizard=text("div","auth-wizard");
 const progress=text("div","auth-wizard-progress");
 progress.style.setProperty("--auth-wizard-progress",`${Math.min(index+1,3)/3*100}%`);
 const steps=[
  ["Superior Company","teams.svg"],
  ["Your Company Info","plants/detail/info2.svg"],
  ["Your Info","user.svg"]
 ];
 steps.forEach(([label,iconFile],itemIndex)=>{
  const item=text("div",`auth-wizard-step${itemIndex<index?" is-complete":itemIndex===index?" is-active":""}`);
  const icon=createMaskedIcon(opaqueMaskURL(iconFile),"auth-wizard-icon");
  item.append(icon,text("span","auth-wizard-label",label,"Caption1/Emphasized"));
  progress.append(item);
 });
 wizard.append(progress);
 wizard.append(text("p","auth-wizard-note","Note: To complete your organization's registration, you will need an ID of your superior company; if you don't have one, please contact your superior company's administrator.","Caption1/Regular"));
 return wizard;
}

function createScreen({
 eyebrow="",
 title,
 description,
 body,
 footer=null,
 back=null
}){
 const screen=text("div","auth-screen");
 const head=text("header","auth-screen-head");
 const kickerRow=text("div","auth-screen-kicker-row");
 if(eyebrow)kickerRow.append(text("p","auth-screen-kicker",eyebrow,"Caption1/Emphasized"));
 if(back)kickerRow.append(back);
 if(kickerRow.childElementCount)head.append(kickerRow);
 head.append(text("h1","auth-screen-title",title,"Title1/Emphasized"));
 if(description)head.append(text("p","auth-screen-description",description,"Subheadline/Regular"));
 if(body?.tagName==="FORM"){
  const actions=[...body.children].find(child=>child.classList?.contains("auth-actions"));
  if(actions){
   const fields=text("div","auth-form-fields");
   [...body.children].filter(child=>child!==actions).forEach(child=>fields.append(child));
   body.prepend(fields);
  }
 }
 screen.append(head,body);
 if(footer)screen.append(footer);
 return screen;
}

function createActions(...items){
 const row=text("div","auth-actions");
 row.append(...items);
 return row;
}

function createForm(){
 const form=text("form","auth-form");
 form.noValidate=true;
 return form;
}

export function createAuthPage({
 glass,
 registerPanel,
 close,
 toggle,
 toast,
 auth=null,
 onNavigate=()=>{},
 onAuthenticated=()=>{},
 onPreviewHome=()=>{}
}){
 const root=text("div","auth-view");
 root.hidden=true;
 root.dataset.authView="true";

 const state={
  login:{email:"",password:"",consent:false},
  reset:{email:"",code:"",password:"",confirm:"",seconds:0},
  register:{
   type:null,
   private:{title:"Mr.",name:"",email:"",phone:"",password:"",confirm:"",consent:false},
   company:{id:"",parentId:"",name:"",website:"",country:"",address:"",longitude:null,latitude:null},
   profile:{title:"Mr.",name:"",email:"",position:"",phone:"",password:"",confirm:"",consent:false}
  },
  countries:COUNTRY_OPTIONS,
  countriesLoaded:false
 };
 let screen="login";
 let themeHandler=null;
 let resetTimer=0;
 let screenSurfaces=new Set();
 let screenDisposers=[];
 let countryRequest=null;

 async function ensureCountries(){
  if(state.countriesLoaded||!auth?.enabled)return state.countries;
  if(countryRequest)return countryRequest;
  countryRequest=auth.getCountries()
   .then(rows=>{
    if(!Array.isArray(rows)||!rows.length)return state.countries;
    state.countries=rows.map(row=>({
     value:row.areaCode,
     label:row.commonName||row.localName||row.areaCode,
     longitude:Number(row.longitude),
     latitude:Number(row.latitude)
    })).filter(item=>item.value&&item.label);
    state.countriesLoaded=true;
    return state.countries;
   })
   .catch(()=>state.countries)
   .finally(()=>{countryRequest=null;});
  return countryRequest;
 }

 const shell=text("div","auth-shell");
 const topbar=text("header","auth-topbar");
 const brand=button("WattDesk preview home","auth-brand");
 const logo=document.createElement("img");
 logo.src=assetURL("logo.svg");
 logo.alt="";
 logo.width=30;
 logo.height=30;
 brand.append(logo,text("span","auth-brand-word","WattDesk","Title3/Emphasized"));
 brand.addEventListener("click",()=>onPreviewHome());

 const topActions=text("div","auth-top-actions");
 const themeButton=createStandardButton({
  label:"Toggle light and dark mode",
  variant:"neutral",
  iconOnly:true,
  className:"auth-theme-button"
 });
 const moon=createIcon("moon");moon.classList.add("auth-theme-glyph","auth-theme-glyph--moon");
 const sun=createIcon("sun");sun.classList.add("auth-theme-glyph","auth-theme-glyph--sun");
 themeButton.append(moon,sun);
 themeButton.addEventListener("click",()=>themeHandler?.());
 glass?.addSurface({host:themeButton,radius:18});
 topActions.append(themeButton);
 topbar.append(brand,topActions);

 const stage=text("main","auth-stage wd-glass--surface");
 const hero=createHero();
 const formPanel=text("section","auth-form-panel");
 formPanel.setAttribute("aria-label","WattDesk account");
 const formViewport=text("div","auth-form-viewport");
 const formContent=text("div","auth-form-content");
 formViewport.append(formContent);
 formPanel.append(formViewport);
 stage.append(hero.element,formPanel);
 glass?.addSurface({host:stage,radius:30,interactive:false});
 const scrollFeedback=createScrollFeedback({
  host:formPanel,
  viewport:formViewport,
  content:formContent,
  elastic:false,
  visibility:"hover",
  topInset:24,
  bottomInset:24
 });

 const footer=text("footer","auth-footer");
 const footerContent=text("div","auth-footer-content");
 const copyright=text("p","auth-footer-copy",`Copyright © ${new Date().getFullYear()} Wattsonic. All rights reserved.`,"Caption1/Regular");
 const versionRow=text("div","auth-footer-version");
 versionRow.append(
  createTextAction("Download APP",()=>openAppDownload(),"auth-footer-action"),
  text("span","auth-footer-separator","|","Caption1/Regular"),
  text("span","auth-footer-version-label","Cloud Version 2.0.1","Caption1/Regular")
 );
 const regulatory=text("div","auth-footer-regulatory");
 const beianIcon=document.createElement("img");
 beianIcon.src=assetURL("auth/beian-gov.png");
 beianIcon.alt="";
 beianIcon.width=16;
 beianIcon.height=16;
 const police=document.createElement("a");
 police.href="https://beian.mps.gov.cn/#/query/webSearch?code=32021402002429";
 police.target="_blank";
 police.rel="noopener noreferrer";
 police.textContent="苏公网安备32021402002429号";
 const icp=document.createElement("a");
 icp.href="https://beian.miit.gov.cn/";
 icp.target="_blank";
 icp.rel="noopener noreferrer";
 icp.textContent="苏ICP备19071352号-4";
 regulatory.append(beianIcon,police,icp);
 footerContent.append(copyright,versionRow,regulatory);
 footer.append(footerContent);
 shell.append(topbar,stage,footer);
 root.append(shell);

 const themeObserver=new MutationObserver(syncThemeControl);
 themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});

 function syncThemeControl(){
  const light=document.documentElement.dataset.theme==="light";
  themeButton.setAttribute("aria-label",light?"Switch to dark mode":"Switch to light mode");
  themeButton.dataset.themeMode=light?"light":"dark";
 }
 syncThemeControl();

 function addActionSurface(host,radius=18){
  if(!host||!glass)return host;
  glass.addSurface({host,radius});
  screenSurfaces.add(host);
  return host;
 }

 function clearScreenResources(){
  close?.(true);
  for(const dispose of screenDisposers.splice(0))dispose();
  for(const host of screenSurfaces)glass?.removeSurface(host);
  screenSurfaces=new Set();
 }

 function navigate(nextScreen,{replace=false}={}){
  if(!nextScreen||nextScreen===screen)return;
  onNavigate(nextScreen,{replace});
 }

 function primary(label,onClick=null){
  const action=createStandardButton({label,variant:"primary"});
  action.type="submit";
  addActionSurface(action,18);
  if(onClick)action.addEventListener("click",onClick);
  return action;
 }

 function neutral(label,onClick=null){
  const action=createStandardButton({label});
  action.type="button";
  addActionSurface(action,18);
  if(onClick)action.addEventListener("click",onClick);
  return action;
 }

 function openAppDownload(){
  openAppDownloadDialog({glass});
 }

 function openDocument(kind="privacy",{onAgree=null,onDisagree=null}={}){
  const document=kind==="terms"?AUTH_LEGAL_DOCUMENTS.terms:AUTH_LEGAL_DOCUMENTS.privacy;
  const title=kind==="terms"?"Terms of Use":document.title;
  const content=text("div","auth-policy-dialog");
  const intro=text("div","auth-policy-intro");
  for(const paragraph of Array.isArray(document.intro)?document.intro:[document.intro]){
   intro.append(text("p","",paragraph,"Footnote/Regular"));
  }
  const updated=text("p","auth-policy-updated",`Last updated: ${document.updated}`,"Caption1/Regular");
  const bodyHost=text("div","auth-policy-body");
  const body=text("div","auth-policy-copy");
  for(const sectionData of document.sections){
   const section=text("section","auth-policy-section");
   if(sectionData.heading)section.append(text("h3","",sectionData.heading,"Footnote/Emphasized"));
   for(const paragraph of sectionData.paragraphs){
    section.append(text("p","",paragraph,"Footnote/Regular"));
   }
   body.append(section);
  }
  bodyHost.append(body);
  const actions=text("div","auth-policy-actions");
  const cancel=createStandardButton({label:"Disagree"});
  const agree=createStandardButton({label:"Agree",variant:"primary"});
  actions.append(cancel,agree);
  content.append(intro,updated,bodyHost,actions);
  let scrollFeedback=null;
  const modal=createModalDialog({
   glass,
   title,
   description:"Review before continuing.",
   titleIcon:createDialogTitleIcon(assetURL("plants/detail/info2.svg")),
   className:"auth-policy-modal",
   content,
   onClose:()=>scrollFeedback?.destroy()
  });
  scrollFeedback=createScrollFeedback({
   host:bodyHost,
   viewport:body,
   elastic:false,
   visibility:"always",
   topInset:0,
   bottomInset:0
  });
  requestAnimationFrame(()=>scrollFeedback.sync());
  modal.registerSurface(cancel,18);
  modal.registerSurface(agree,18);
  cancel.addEventListener("click",()=>{
   modal.close();
   onDisagree?.();
  });
  agree.addEventListener("click",()=>{
   modal.close();
   onAgree?.();
  });
  return modal;
 }

function renderLoginCredentials(){
  const form=createForm();
  const email=createField({
   label:"Email",
   type:"email",
   value:state.login.email,
   placeholder:"name@company.com",
   autocomplete:"email",
   inputMode:"email",
   required:true,
   onInput:value=>{state.login.email=value;sync();}
  });
  const password=createPasswordField({
   label:"Password",
   value:state.login.password,
   placeholder:"Enter your password",
   autocomplete:"current-password",
   required:true,
   onInput:value=>{state.login.password=value;sync();}
  });
  bindEmailValidation(email);
  const consent=createConsent({
   checked:state.login.consent,
   onChange:checked=>{state.login.consent=checked;sync();},
   onPolicy:(kind,options)=>openDocument(kind,options)
  });
  const submit=primary("Continue");
  const formStatus=createFormStatus();
  const sync=()=>{
   submit.disabled=!isValidEmail(email.value)||!password.value.trim()||!consent.checked;
  };
  const footer=text("div","auth-secondary-links");
  footer.append(
   createTextAction("Register Now",()=>navigate("register-type")),
   createTextAction("Forgot Password",()=>navigate("reset-email"))
  );
  const divider=text("div","auth-divider");
  divider.append(text("span","","or"));
  form.append(email.group,password.group,consent.element,formStatus,submit,divider,footer);
  form.addEventListener("submit",async event=>{
   event.preventDefault();
   let invalid=false;
   if(!isValidEmail(email.value)){email.setInvalid(true,"Enter a valid email address.");invalid=true;}
   if(!password.value.trim()){password.setInvalid(true,"Enter your password.");invalid=true;}
   if(!consent.checked){toast?.("Agree to the Terms of Use and Privacy Policy to continue.");invalid=true;}
   if(invalid)return;
   formStatus.hidden=true;
   setButtonBusy(submit,true,"Signing in…");
   try{
    if(!auth?.enabled)throw new Error("The WattDesk test API is unavailable.");
    await auth.login(email.value.trim(),password.value);
    state.login.email=email.value.trim();
    state.login.password="";
    formStatus.textContent="Signed in.";
    formStatus.hidden=false;
    onAuthenticated();
   }catch(error){
    formStatus.textContent=apiUserMessage(error);
    formStatus.hidden=false;
    setButtonBusy(submit,false,"Continue");
    sync();
   }
  });
  sync();
  return createScreen({
   title:"Sign in to WattDesk",
   body:form
  });
 }

 function renderLoginQr(){
  const qr=createQrCode();
  const switchMode=text("div","auth-mode-switch");
  switchMode.append(createTextAction("Sign in by account & password",()=>navigate("login-password"),"auth-mode-link"));
  const qrStage=text("div","auth-qr-stage");
  qrStage.append(qr,text("p","auth-qr-caption","Open the WattDesk app and scan this preview code.","Footnote/Regular"));
  const previewAction=neutral("Continue to preview",()=>{
   toast?.("Preview sign-in complete — no account was authenticated.");
   onPreviewHome();
  });
  const divider=text("div","auth-divider");
  divider.append(text("span","","or"));
  const footer=text("div","auth-secondary-links");
  footer.append(
   createTextAction("Register Now",()=>navigate("register-type")),
   createTextAction("Forgot Password",()=>navigate("reset-email"))
  );
  const body=text("div","auth-qr-body");
  body.append(switchMode,qrStage,previewAction,divider,footer);
  return createScreen({
   title:"Sign in to WattDesk",
   description:"Scan with the WattDesk app.",
   body
  });
 }

 function startResetCountdown(canRequest=()=>true){
  clearInterval(resetTimer);
  state.reset.seconds=60;
  const tick=()=>{
   const control=root.querySelector("[data-auth-code-action]");
   if(control){
    const waiting=state.reset.seconds>0;
    control.disabled=waiting||!canRequest();
    control.setAttribute("aria-busy","false");
    const label=waiting?`${state.reset.seconds}s`:"Get code";
    const text=control.querySelector(".wd-control-label");
    if(text)text.textContent=label;
    else control.textContent=label;
    control.setAttribute("aria-label",label);
   }
   if(state.reset.seconds<=0){
    clearInterval(resetTimer);
    resetTimer=0;
    return;
   }
   state.reset.seconds-=1;
  };
  tick();
  resetTimer=setInterval(tick,1000);
 }

 function renderResetCredentials(){
  const form=createForm();
  const email=createField({
   label:"Email",
   type:"email",
   value:state.reset.email,
   placeholder:"name@company.com",
   autocomplete:"email",
   inputMode:"email",
   required:true,
   onInput:value=>{state.reset.email=value;sync();}
  });
  bindEmailValidation(email);
  const codeAction=createStandardButton({label:"Get code",variant:"primary"});
  codeAction.type="button";
  codeAction.classList.add("auth-code-action");
  codeAction.dataset.authCodeAction="true";
  codeAction.disabled=state.reset.seconds>0||!isValidEmail(email.value);
  if(state.reset.seconds>0){
   const label=`${state.reset.seconds}s`;
   codeAction.querySelector(".wd-control-label").textContent=label;
   codeAction.setAttribute("aria-label",label);
  }
  addActionSurface(codeAction,14);
  codeAction.addEventListener("click",async()=>{
   if(!isValidEmail(email.value)){
    email.setInvalid(true,"Enter a valid email address.");
    email.input.focus();
    return;
   }
   setButtonBusy(codeAction,true,"Sending…");
   try{
    if(!auth?.enabled)throw new Error("The WattDesk test API is unavailable.");
    await auth.sendResetCode(email.value.trim());
    startResetCountdown(()=>isValidEmail(email.value));
    toast?.("Verification code sent.");
   }catch(error){
    setButtonBusy(codeAction,false,"Get code");
    codeAction.disabled=!isValidEmail(email.value);
    toast?.(apiUserMessage(error));
   }
  });
  email.surface.append(codeAction);
  const code=createField({
   label:"Code",
   value:state.reset.code,
   placeholder:"6-digit code",
   autocomplete:"one-time-code",
   inputMode:"numeric",
   required:true,
   onInput:value=>{code.input.value=value.replace(/\D/g,"").slice(0,CODE_LENGTH);state.reset.code=code.input.value;sync();}
  });
  code.input.addEventListener("blur",()=>{
   if(code.value&&code.input.value.length!==CODE_LENGTH)code.setInvalid(true,`Enter the ${CODE_LENGTH}-digit code.`);
  });
  const password=createPasswordField({
   label:"New password",
   value:state.reset.password,
   placeholder:"At least 6 characters",
   autocomplete:"new-password",
   required:true,
   onInput:value=>{state.reset.password=value;sync();}
  });
  const confirm=createPasswordField({
   label:"Confirm password",
   value:state.reset.confirm,
   placeholder:"Re-enter the new password",
   autocomplete:"new-password",
   required:true,
   onInput:value=>{state.reset.confirm=value;sync();}
  });
  bindPasswordValidation(password);
  bindPasswordMatch(password,confirm);
  const submit=primary("Reset password");
  const formStatus=createFormStatus();
  const sync=()=>{
   const emailValid=isValidEmail(email.value);
   codeAction.disabled=state.reset.seconds>0||!emailValid;
   submit.disabled=!emailValid||code.input.value.length<CODE_LENGTH||!isStrongPassword(password.value)||confirm.value.length<6;
  };
  form.append(email.group,code.group,password.group,confirm.group,formStatus);
  form.addEventListener("submit",async event=>{
   event.preventDefault();
   let invalid=false;
   if(!isValidEmail(email.value)){email.setInvalid(true,"Enter a valid email address.");invalid=true;}
   if(code.input.value.length!==CODE_LENGTH){code.setInvalid(true,`Enter the ${CODE_LENGTH}-digit code.`);invalid=true;}
   const passwordMessage=passwordError(password.value);
   if(passwordMessage){password.setInvalid(true,passwordMessage);invalid=true;}
   if(confirm.value!==password.value){confirm.setInvalid(true,"Passwords do not match.");invalid=true;}
   if(invalid)return;
   state.reset.email=email.value.trim();
   state.reset.code=code.value;
   state.reset.password=password.value;
   state.reset.confirm=confirm.value;
   formStatus.hidden=true;
   setButtonBusy(submit,true,"Resetting…");
   try{
    if(!auth?.enabled)throw new Error("The WattDesk test API is unavailable.");
    await auth.resetPassword({email:state.reset.email,code:state.reset.code,newPassword:state.reset.password});
    clearInterval(resetTimer);
    resetTimer=0;
    navigate("reset-success");
   }catch(error){
    formStatus.textContent=apiUserMessage(error);
    formStatus.hidden=false;
    setButtonBusy(submit,false,"Reset password");
    sync();
   }
  });
  sync();
  const back=neutral("Back to sign in",()=>navigate("login"));
  const actions=createActions(back,submit);
  form.append(actions);
  return createScreen({
   title:"Reset your password",
   body:form
  });
 }

 function renderResetSuccess(){
  state.reset.password="";
  state.reset.confirm="";
  const success=text("div","auth-success");
  const mark=createMaskedIcon(opaqueMaskURL("icons/settings/check-circle.svg"),"auth-success-mark");
  success.append(mark,text("h2","auth-success-title","Password reset complete","Title2/Emphasized"),text("p","auth-success-copy","Your password has been reset in the WattDesk test environment.","Subheadline/Regular"));
  const primaryAction=neutral("Back to sign in",()=>navigate("login"));
  success.append(primaryAction);
  return createScreen({
   title:"You're all set.",
   body:success
  });
 }

 function renderRegisterType(){
  const list=text("div","auth-account-types");
  let selected=state.register.type;
  const cards=new Map();
  const sync=()=>{submit.disabled=!selected;};
  for(const [value,title,copy,iconFile] of [
   ["professional","Professional","Manage an organisation, its customers and connected sites.","organisation.svg"],
   ["private","Private","Control a home system and the devices assigned to you.","user.svg"]
  ]){
   const card=button(title,`auth-account-type${selected===value?" is-selected":""}`);
   card.setAttribute("role","radio");
   card.setAttribute("aria-checked",String(selected===value));
   card.tabIndex=selected===value?0:-1;
   const icon=createMaskedIcon(opaqueMaskURL(iconFile),"auth-account-type-icon");
   const copyWrap=text("span","auth-account-type-copy");
   copyWrap.append(text("strong","auth-account-type-title",title,"Footnote/Emphasized"),text("span","auth-account-type-description",copy,"Caption1/Regular"));
   card.append(icon,copyWrap,text("span","auth-account-type-check"));
   card.addEventListener("click",()=>selectAccountType(value));
   cards.set(value,card);
   list.append(card);
  }
 if(!selected)cards.values().next().value.tabIndex=0;
  list.setAttribute("role","radiogroup");
  list.setAttribute("aria-label","Choose account type");
  function selectAccountType(value,{focus=false}={}){
   selected=value;
   state.register.type=value;
   for(const [cardValue,item] of cards){
    const active=cardValue===value;
    item.classList.toggle("is-selected",active);
    item.setAttribute("aria-checked",String(active));
    item.tabIndex=active?0:-1;
    if(active&&focus)item.focus({preventScroll:true});
   }
   sync();
  }
  list.addEventListener("keydown",event=>{
   const values=[...cards.keys()];
   if(!values.length)return;
   const current=Math.max(0,values.indexOf(selected));
   let next=null;
   if(event.key==="ArrowRight"||event.key==="ArrowDown")next=values[(current+1)%values.length];
   if(event.key==="ArrowLeft"||event.key==="ArrowUp")next=values[(current-1+values.length)%values.length];
   if(event.key==="Home")next=values[0];
   if(event.key==="End")next=values[values.length-1];
   if(!next)return;
   event.preventDefault();
   selectAccountType(next,{focus:true});
  });
  const submit=primary("Continue",()=>{
   if(selected)navigate(selected==="professional"?"register-company":"register-private");
  });
  submit.type="button";
  const footer=text("div","auth-secondary-links auth-secondary-links--center");
  footer.append(createTextAction("Already have an account? Sign in",()=>navigate("login")));
  const body=text("div","auth-register-type");
  body.append(list,submit);
  sync();
  return createScreen({
   title:"How will you use WattDesk?",
   body,
   footer
  });
 }

 function renderPrivateRegistration(){
  const form=createForm();
  const data=state.register.private;
  const titleSelect=createSelectField({
   label:"Title",
   options:TITLE_OPTIONS,
   value:data.title,
   placeholder:"Title",
   deps:{registerPanel,close,toggle},
   onChange:value=>{data.title=value;}
  });
  const name=createField({label:"Name",value:data.name,placeholder:"Your full name",autocomplete:"name",required:true,onInput:value=>{data.name=value;sync();}});
  const email=createField({label:"Email",type:"email",value:data.email,placeholder:"name@company.com",autocomplete:"email",inputMode:"email",required:true,onInput:value=>{data.email=value;sync();}});
  const phone=createField({label:"Telephone",type:"tel",value:data.phone,placeholder:"Optional",autocomplete:"tel",inputMode:"tel",onInput:value=>{data.phone=value;}});
  const password=createPasswordField({label:"Password",value:data.password,placeholder:"At least 6 characters",autocomplete:"new-password",required:true,onInput:value=>{data.password=value;sync();}});
  const confirm=createPasswordField({label:"Confirm password",value:data.confirm,placeholder:"Re-enter your password",autocomplete:"new-password",required:true,onInput:value=>{data.confirm=value;sync();}});
  bindEmailValidation(email);
  bindPasswordValidation(password);
  bindPasswordMatch(password,confirm);
  const consent=createConsent({
   checked:data.consent,
   onChange:checked=>{data.consent=checked;sync();},
   onPolicy:(kind,options)=>openDocument(kind,options)
  });
  const submit=primary("Create account");
  const formStatus=createFormStatus();
  const back=neutral("Back",()=>navigate("register-type"));
  const sync=()=>{
   submit.disabled=!name.value.trim()||!isValidEmail(email.value)||!isStrongPassword(password.value)||confirm.value.length<6||!consent.checked;
  };
  const titleAndName=text("div","auth-field-row auth-field-row--title");
  titleAndName.append(titleSelect.group,name.group);
  form.append(titleAndName,email.group,phone.group,password.group,confirm.group,consent.element,formStatus);
  const actions=createActions(back,submit);
  form.append(actions);
  form.addEventListener("submit",async event=>{
   event.preventDefault();
   let invalid=false;
   if(!name.value.trim()){name.setInvalid(true,"Enter your name.");invalid=true;}
   if(!isValidEmail(email.value)){email.setInvalid(true,"Enter a valid email address.");invalid=true;}
   const passwordMessage=passwordError(password.value);
   if(passwordMessage){password.setInvalid(true,passwordMessage);invalid=true;}
   if(confirm.value!==password.value){confirm.setInvalid(true,"Passwords do not match.");invalid=true;}
   if(!consent.checked){toast?.("Agree to the Terms of Use and Privacy Policy to continue.");invalid=true;}
   if(invalid)return;
   Object.assign(data,{title:titleSelect.control.getValue(),name:name.value.trim(),email:email.value.trim(),phone:phone.value.trim()});
   formStatus.hidden=true;
   setButtonBusy(submit,true,"Creating…");
   try{
    if(!auth?.enabled)throw new Error("The WattDesk test API is unavailable.");
    await auth.registerPrivate({
     email:data.email,
     mobile:data.phone,
     password:password.value,
     name:data.name,
     sex:sexValue(data.title)
    });
    toast?.("Registration complete.");
    navigate("register-success");
   }catch(error){
    formStatus.textContent=apiUserMessage(error);
    formStatus.hidden=false;
    setButtonBusy(submit,false,"Create account");
    sync();
   }
  });
  sync();
  screenDisposers.push(()=>titleSelect.control.destroy());
  return createScreen({
   title:"Create your private account",
   body:form
  });
 }

 function createCompanyCodeInput({onChange=()=>{}}={}){
  const group=text("div","auth-field");
  const id=uid("company-id");
  const codeGrid=text("div","auth-code-grid");
  const inputs=[];
  const data=state.register.company;
  for(let index=0;index<CODE_LENGTH;index+=1){
   const cell=text("label","auth-code-cell");
   const input=document.createElement("input");
   input.type="text";
   input.inputMode="numeric";
   input.maxLength=1;
   input.autocomplete=index===0?"organization":"off";
   input.setAttribute("aria-label",`Company ID character ${index+1}`);
   input.value=data.id[index]||"";
   applyTypeStyle(input,"Subheadline/Emphasized");
   input.addEventListener("focus",()=>input.select());
   input.addEventListener("input",()=>{
    input.value=cleanCompanyId(input.value).slice(-1);
    const next=cleanCompanyId(inputs.map(item=>item.value).join(""));
    inputs.forEach((item,itemIndex)=>{item.value=next[itemIndex]||"";});
    data.id=next;
    if(input.value&&inputs[index+1])inputs[index+1].focus();
    onChange();
   });
   input.addEventListener("keydown",event=>{
    if(event.key==="Backspace"&&!input.value&&inputs[index-1])inputs[index-1].focus();
    if(event.key==="ArrowLeft"&&inputs[index-1]){event.preventDefault();inputs[index-1].focus();}
    if(event.key==="ArrowRight"&&inputs[index+1]){event.preventDefault();inputs[index+1].focus();}
   });
   input.addEventListener("paste",event=>{
    event.preventDefault();
    const pasted=cleanCompanyId(event.clipboardData?.getData("text")||"");
    if(!pasted)return;
    [...pasted].forEach((character,pastedIndex)=>{if(inputs[pastedIndex])inputs[pastedIndex].value=character;});
    data.id=cleanCompanyId(inputs.map(item=>item.value).join(""));
    inputs[Math.min(pasted.length,CODE_LENGTH)-1]?.focus();
    onChange();
   });
   inputs.push(input);
   cell.append(input);
   codeGrid.append(cell);
  }
  codeGrid.setAttribute("role","group");
  codeGrid.setAttribute("aria-labelledby",`${id}-label`);
  const labelRow=createRequiredLabel("Your Superior Company ID",id);
  labelRow.firstElementChild.id=`${id}-label`;
  const error=createInlineError(id);
  group.append(labelRow,codeGrid,error);
  return {
   group,
   get value(){return cleanCompanyId(inputs.map(input=>input.value).join(""));},
   focus:()=>inputs.find(input=>!input.value)?.focus()||inputs.at(-1)?.focus(),
   setInvalid(invalid,message=""){
    codeGrid.setAttribute("aria-invalid",String(Boolean(invalid)));
    error.hidden=!invalid;
    error.textContent=message;
   }
  };
 }

 function renderProfessionalCompany(){
  const form=createForm();
  const code=createCompanyCodeInput({onChange:()=>handleCodeChange()});
  const next=primary("Next");
  let checking=false;
  let autoCheckTimer=0;
  let attemptedCode="";
  const back=neutral("Back",()=>navigate("register-type"));
  const sync=()=>{
   next.disabled=checking||code.value.length!==CODE_LENGTH;
   if(!checking)code.setInvalid(false);
  };
  const lookupCompany=async({force=false}={})=>{
   const companyCode=code.value;
   if(checking||companyCode.length!==CODE_LENGTH||(!force&&attemptedCode===companyCode))return false;
   clearTimeout(autoCheckTimer);
   autoCheckTimer=0;
   attemptedCode=companyCode;
   checking=true;
   setButtonBusy(next,true,"Checking…");
   try{
    if(!auth?.enabled)throw new Error("The WattDesk test API is unavailable.");
    const company=await auth.lookupCompany(companyCode);
    if(!company?.companyId)throw new Error("Company ID does not exist.");
    state.register.company.id=companyCode;
    state.register.company.parentId=company.companyId;
    navigate("register-company-info");
    return true;
   }catch(error){
    const message=apiUserMessage(error);
    checking=false;
    setButtonBusy(next,false,"Next");
    sync();
    code.setInvalid(true,message);
    code.focus();
    return false;
   }
  };
  const handleCodeChange=()=>{
   clearTimeout(autoCheckTimer);
   autoCheckTimer=0;
   attemptedCode="";
   sync();
   if(code.value.length===CODE_LENGTH){
    autoCheckTimer=setTimeout(()=>{
     autoCheckTimer=0;
     if(code.value.length===CODE_LENGTH)void lookupCompany();
    },160);
   }
  };
  form.append(createWizardProgress(0),code.group,createActions(back,next));
  form.addEventListener("submit",async event=>{
   event.preventDefault();
   if(code.value.length!==CODE_LENGTH){
    code.setInvalid(true,"Enter the 6-digit superior company ID.");
    code.focus();
    return;
   }
   await lookupCompany({force:true});
  });
  screenDisposers.push(()=>clearTimeout(autoCheckTimer));
  sync();
  return createScreen({
   title:"Connect your company",
   body:form
  });
 }

 function renderCompanyInfo(){
  const form=createForm();
  const data=state.register.company;
  if(auth?.enabled&&!state.countriesLoaded){
   void ensureCountries().then(()=>{
    if(state.countriesLoaded&&screen==="register-company-info")render(screen,{animate:false});
   });
  }
  const name=createField({label:"Company name",value:data.name,placeholder:"Your company",autocomplete:"organization",required:true,onInput:value=>{data.name=value;sync();}});
  const website=createField({label:"Website",value:data.website,placeholder:"https://example.com",autocomplete:"url",inputMode:"url",onInput:value=>{data.website=value;}});
  const country=createSelectField({
   label:"Country",
   options:state.countries,
   value:data.country,
   placeholder:"Select country",
   required:true,
   searchable:true,
   deps:{registerPanel,close,toggle},
   onChange:value=>{
    data.country=value;
    const selected=state.countries.find(item=>item.value===value);
    data.longitude=selected?.longitude??null;
    data.latitude=selected?.latitude??null;
    sync();
   }
  });
  const address=createField({label:"Address",value:data.address,placeholder:"Company address",autocomplete:"street-address",required:true,onInput:value=>{data.address=value;sync();}});
  const next=primary("Next");
  const formStatus=createFormStatus();
  const back=neutral("Back",()=>navigate("register-company"));
  const sync=()=>{next.disabled=!name.value.trim()||!country.control.getValue()||!address.value.trim();};
  form.append(createWizardProgress(1),name.group,website.group,country.group,address.group,formStatus,createActions(back,next));
  form.addEventListener("submit",event=>{
   event.preventDefault();
   let invalid=false;
   if(!name.value.trim()){name.setInvalid(true,"Enter the company name.");invalid=true;}
   if(!country.control.getValue()){country.setInvalid(true,"Select a country.");invalid=true;}
   if(!address.value.trim()){address.setInvalid(true,"Enter the company address.");invalid=true;}
   if(invalid)return;
   Object.assign(data,{name:name.value.trim(),website:website.value.trim(),country:country.control.getValue(),address:address.value.trim()});
   navigate("register-profile");
  });
  sync();
  screenDisposers.push(()=>country.control.destroy());
  return createScreen({
   title:"Tell us about your company",
   body:form
  });
 }

 function renderProfessionalProfile(){
  const form=createForm();
  const data=state.register.profile;
  const titleSelect=createSelectField({
   label:"Title",
   options:TITLE_OPTIONS,
   value:data.title,
   placeholder:"Title",
   deps:{registerPanel,close,toggle},
   onChange:value=>{data.title=value;}
  });
  const name=createField({label:"Name",value:data.name,placeholder:"Your full name",autocomplete:"name",required:true,onInput:value=>{data.name=value;sync();}});
  const email=createField({label:"Email",type:"email",value:data.email,placeholder:"name@company.com",autocomplete:"email",inputMode:"email",required:true,onInput:value=>{data.email=value;sync();}});
  const position=createField({label:"Position",value:data.position,placeholder:"Your role",autocomplete:"organization-title",required:true,onInput:value=>{data.position=value;sync();}});
  const phone=createField({label:"Telephone",type:"tel",value:data.phone,placeholder:"Optional",autocomplete:"tel",inputMode:"tel",onInput:value=>{data.phone=value;}});
  const password=createPasswordField({label:"Password",value:data.password,placeholder:"At least 6 characters",autocomplete:"new-password",required:true,onInput:value=>{data.password=value;sync();}});
  const confirm=createPasswordField({label:"Confirm password",value:data.confirm,placeholder:"Re-enter your password",autocomplete:"new-password",required:true,onInput:value=>{data.confirm=value;sync();}});
  bindEmailValidation(email);
  bindPasswordValidation(password);
  bindPasswordMatch(password,confirm);
  const consent=createConsent({
   checked:data.consent,
   onChange:checked=>{data.consent=checked;sync();},
   onPolicy:(kind,options)=>openDocument(kind,options)
  });
  const submit=primary("Review & create");
  const formStatus=createFormStatus();
  const back=neutral("Back",()=>navigate("register-company-info"));
  const sync=()=>{
   submit.disabled=!name.value.trim()||!isValidEmail(email.value)||!position.value.trim()||!isStrongPassword(password.value)||confirm.value.length<6||!consent.checked;
  };
  const titleAndName=text("div","auth-field-row auth-field-row--title");
  titleAndName.append(titleSelect.group,name.group);
  const positionAndPhone=text("div","auth-field-row");
  positionAndPhone.append(position.group,phone.group);
  form.append(createWizardProgress(2),titleAndName,email.group,positionAndPhone,password.group,confirm.group,consent.element,formStatus,createActions(back,submit));
  form.addEventListener("submit",event=>{
   event.preventDefault();
   let invalid=false;
   if(!name.value.trim()){name.setInvalid(true,"Enter your name.");invalid=true;}
   if(!isValidEmail(email.value)){email.setInvalid(true,"Enter a valid email address.");invalid=true;}
   if(!position.value.trim()){position.setInvalid(true,"Enter your position.");invalid=true;}
   const passwordMessage=passwordError(password.value);
   if(passwordMessage){password.setInvalid(true,passwordMessage);invalid=true;}
   if(confirm.value!==password.value){confirm.setInvalid(true,"Passwords do not match.");invalid=true;}
   if(!consent.checked){toast?.("Agree to the Terms of Use and Privacy Policy to continue.");invalid=true;}
   if(invalid)return;
   Object.assign(data,{title:titleSelect.control.getValue(),name:name.value.trim(),email:email.value.trim(),position:position.value.trim(),phone:phone.value.trim(),password:password.value,confirm:confirm.value,consent:true});
   openDocument("privacy",{onAgree:async()=>{
    formStatus.hidden=true;
    setButtonBusy(submit,true,"Creating…");
    try{
     if(!auth?.enabled)throw new Error("The WattDesk test API is unavailable.");
     const company=state.register.company;
     await auth.registerOrganization({
      parentId:company.parentId,
      companyName:company.name,
      website:company.website,
      region:company.country,
      address:company.address,
      longitude:company.longitude,
      latitude:company.latitude,
      contactName:data.name,
      email:data.email,
      password:password.value,
      mobile:data.phone,
      position:data.position,
      sex:sexValue(data.title)
     });
     toast?.("Registration complete.");
     navigate("register-success");
    }catch(error){
     formStatus.textContent=apiUserMessage(error);
     formStatus.hidden=false;
     setButtonBusy(submit,false,"Review & create");
     sync();
    }
   },onDisagree:()=>{
    data.consent=false;
    consent.input.checked=false;
    sync();
   }});
  });
  sync();
  screenDisposers.push(()=>titleSelect.control.destroy());
  return createScreen({
   title:"Create your administrator account",
   body:form
  });
 }

 function renderRegisterSuccess(){
  state.register.private.password="";
  state.register.private.confirm="";
  state.register.profile.password="";
  state.register.profile.confirm="";
  const success=text("div","auth-success");
  const mark=createMaskedIcon(opaqueMaskURL("icons/settings/check-circle.svg"),"auth-success-mark");
  success.append(mark,text("p","auth-success-copy","Your account has been created in the WattDesk test environment.","Subheadline/Regular"));
  const actions=createActions(
   neutral("Back to sign in",()=>navigate("login")),
   primary("Return to preview",()=>onPreviewHome())
  );
  actions.firstElementChild.type="button";
  actions.lastElementChild.type="button";
  success.append(actions);
  return createScreen({
   title:"Registration complete",
   body:success
  });
 }

 const renderers={
  login:renderLoginCredentials,
  "login-password":renderLoginCredentials,
  "login-qr":renderLoginQr,
  "reset-email":renderResetCredentials,
  "reset-code":renderResetCredentials,
  "reset-success":renderResetSuccess,
  "register-type":renderRegisterType,
  "register-private":renderPrivateRegistration,
  "register-company":renderProfessionalCompany,
  "register-company-info":renderCompanyInfo,
  "register-profile":renderProfessionalProfile,
  "register-success":renderRegisterSuccess
 };

 function render(nextScreen,{animate=true}={}){
  const resolved=renderers[nextScreen]?nextScreen:"login";
  const changed=resolved!==screen;
  screen=resolved;
  clearScreenResources();
  root.dataset.screen=screen;
  root.dataset.authLayout=screen.startsWith("register")?"split":"centered";
  hero.element.hidden=!screen.startsWith("register");
  const content=renderers[screen]();
  if(changed&&animate&&!reducedMotion()){
   content.animate(
    [{opacity:0,transform:"translate3d(0,8px,0)"},{opacity:1,transform:"translate3d(0,0,0)"}],
    {duration:motionDuration("--wd-motion-panel"),easing:motionEasing("--wd-ease-panel")}
   );
  }
  formContent.replaceChildren(content);
  requestAnimationFrame(()=>{
   scrollFeedback.sync();
   formViewport.scrollTop=0;
   const target=content.querySelector("input:not([type=checkbox]),button.wd-select-trigger");
   target?.focus({preventScroll:true});
  });
 }

 function show(params={}){
  const nextScreen=renderers[params.screen]?params.screen:"login";
  document.documentElement.dataset.authRoute="true";
  root.hidden=false;
  render(nextScreen,{animate:screen===nextScreen?false:true});
 }

 function hide(){
  root.hidden=true;
  document.documentElement.dataset.authRoute="false";
  clearInterval(resetTimer);
  resetTimer=0;
  state.login.password="";
  state.reset.password="";
  state.reset.confirm="";
  state.register.private.password="";
  state.register.private.confirm="";
  state.register.profile.password="";
  state.register.profile.confirm="";
  closeActiveDialog({immediate:true});
  clearScreenResources();
  close?.(true);
 }

 function snapshot(){
  return {screen};
 }

 function restore(value={}){
  return value?.screen;
 }

 render("login",{animate:false});
 return {
  element:root,
  mountTarget:document.body,
  show,
  hide,
  snapshot,
  restore,
  setThemeHandler(handler){themeHandler=handler;},
  destroy(){
   clearScreenResources();
   clearInterval(resetTimer);
   themeObserver.disconnect();
   scrollFeedback.destroy();
   glass?.removeSurface(themeButton);
   glass?.removeSurface(stage);
   root.remove();
  }
 };
}
