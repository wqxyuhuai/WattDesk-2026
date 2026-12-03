import {createTextElement as text} from "../../foundations/dom.js";
import {applyTypeStyle} from "../../foundations/typography.js";
import {assetURL,createMaskedIcon,opaqueMaskURL} from "../../components/icons.js";
import {createStandardButton} from "../../components/controls.js";
import {createAvatar} from "../../components/avatar.js";
import {menuList,mountMenu,menuRow} from "../../components/menu-popover.js";
import {createSelectControl as createSharedSelectControl} from "../../components/select-control.js";
import {createToggleSwitch} from "../../components/toggle-switch.js";
import {createDialogTitleIcon,createModalDialog} from "../../components/modal-dialog.js";
import {createConfirmDialog} from "../../components/confirm-dialog.js";
import {createImagePreview} from "../../components/image-preview.js";
import {createMapboxStaticMap} from "../../components/mapbox-static-map.js";
import {createScrollFeedback} from "../../components/scroll-feedback.js";
import {motionDuration} from "../../foundations/motion.js";
import {PLANTS} from "./data.js";
import {siteContextFor} from "./detail.js";
import {
 AREA_OPTIONS,
 COUNTRY_CODE_BY_NAME,
 COUNTRY_OPTIONS,
 COUNTRY_SELECT_OPTIONS,
 CURRENCY_OPTIONS,
 TIMEZONE_OPTIONS
} from "./site-details.js";
const DEMO_ADDRESS_BY_LOCATION=Object.freeze({
 "Kassel, Germany":"Untere Königsstraße 52, 34117 Kassel, Gebäude Nord, Eingang B, 2. Obergeschoss, Raum 2.14",
 "Berlin, Germany":"Friedrichstraße 120, 10117 Berlin",
 "Hamburg, Germany":"Mönckebergstraße 11, 20095 Hamburg",
 "Ulm, Germany":"Münsterplatz 5, 89073 Ulm",
 "Åmål, Sweden":"Kungsgatan 8, 662 30 Åmål"
});

function addressCountry(address){
 const parts=String(address||"").split(",").map(part=>part.trim()).filter(Boolean);
 const value=parts.at(-1)||"";
 return value&&!/^\d+$/.test(value)?value:"";
}

function validEmail(value){
 return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value||"").trim());
}

function timezoneRule(timezone){
 try{
  const part=new Intl.DateTimeFormat("en-US",{
   timeZone:timezone,
   timeZoneName:"longOffset"
  }).formatToParts(new Date()).find(item=>item.type==="timeZoneName");
  return String(part?.value||"").replace(/^GMT/,"UTC");
 }catch{
  return "";
 }
}

function normalizeCountryOptions(options=[]){
 return (Array.isArray(options)?options:[])
  .map(option=>typeof option==="string"
   ?{value:COUNTRY_CODE_BY_NAME[option]||option,label:option}
   :{value:String(option?.value||""),label:String(option?.label||option?.value||"")})
  .filter(option=>option.value&&option.label);
}

function normalizeSelectOptions(options=[]){
 return (Array.isArray(options)?options:[])
  .map(option=>typeof option==="string"
   ?{value:option,label:option}
   :{...option,value:String(option?.value||""),label:String(option?.label||option?.value||""),description:String(option?.description||"")})
  .filter(option=>option.value);
}

function cloneDetails(value){
 return {
  ...value,
  owners:Array.isArray(value.owners)?value.owners.map(owner=>({...owner})):[],
  visitors:Array.isArray(value.visitors)?value.visitors.map(visitor=>({...visitor})):[],
  pictures:Array.isArray(value.pictures)?value.pictures.map(picture=>({...picture})):[]
 };
}

function unique(values){
 return [...new Set(values.filter(Boolean))];
}

const PLANT_PICTURE_MAX_BYTES=10*1024*1024;
const PLANT_PICTURE_TYPES=new Set(["image/jpeg","image/png"]);

async function copyText(value){
 try{
  if(navigator.clipboard?.writeText){
   await navigator.clipboard.writeText(value);
   return true;
  }
 }catch{
  // Fall through to the selection-based fallback for restricted contexts.
 }
 const field=document.createElement("textarea");
 field.value=value;
 field.setAttribute("readonly","");
 field.style.cssText="position:fixed;left:-9999px;top:0;opacity:0";
 document.body.append(field);
 field.select();
 const copied=document.execCommand("copy");
 field.remove();
 return copied;
}

function createMetric(label,value,detail="",iconFile=""){
 const metric=createInfoGroup(iconFile,"site-v2-metric");
 metric.content.append(
  text("span","site-v2-metric-label",label,"Caption1/Regular"),
  text("strong","site-v2-metric-value",value,"Subheadline/Emphasized")
 );
 if(detail)metric.content.append(text("span","site-v2-metric-detail",detail,"Caption1/Regular"));
 return metric.group;
}

function createInfoRow(label,value,{mono=false,href="",strong=false,readOnly=false}={}){
 const row=text("div","site-v2-info-row");
 row.append(text("span","site-v2-info-label",label,"14/14 medium"));
 const content=href&&value
  ?Object.assign(document.createElement("a"),{className:"site-v2-info-value site-v2-info-link",href,textContent:value})
  :text("span","site-v2-info-value",value||"Not set","Footnote/Regular");
 content.classList.toggle("is-mono",mono);
 content.classList.toggle("is-strong",strong);
 content.classList.toggle("is-readonly",readOnly);
 if(!href)content.classList.toggle("is-empty",!value);
 row.append(content);
 return row;
}

function createControlRow(label,control){
 const row=text("div","site-v2-info-row site-v2-info-row--control");
 row.append(text("span","site-v2-info-label",label,"14/14 medium"),control);
 return row;
}

function createInstallerLabel(label){
 return text("span","site-v2-installer-label",label,"Caption1/Regular");
}

function createInfoGroup(iconFile,className=""){
 const group=text("div",`site-v2-info-group ${className}`.trim());
 const content=text("div","site-v2-info-group-content");
 if(iconFile){
  const icon=createMaskedIcon(opaqueMaskURL(iconFile),"site-v2-info-group-icon");
  icon.dataset.iconSource=iconFile.replace(/\.svg$/,"");
  group.append(icon);
 }
 group.append(content);
 return {group,content};
}

function createSiteSelectControl({label,value,options,onChange,className="",registerPanel,close,toggle}){
 const control=createSharedSelectControl({
  label,
  value,
  options,
  onChange,
  className:`site-v2-select ${className}`.trim(),
  menuClassName:"site-details-select-popover",
  variant:"adaptive",
  ariaLabel:label,
  registerPanel,
  close,
  toggle,
  radius:30,
  align:"start",
  alignOffset:0,
  menuWidth:field=>field.getBoundingClientRect().width,
  searchable:true
 });
 control.element._wdSelectControl=control;
 return control.element;
}

function createPanel(title,body,{className="",iconFile="",iconNode=null,action=null}={}){
 const panel=text("section","site-v2-panel");
 if(className)panel.classList.add(...className.split(/\s+/).filter(Boolean));
 const head=text("header","site-v2-panel-head");
 if(iconNode)head.append(iconNode);
 else if(iconFile)head.append(createMaskedIcon(opaqueMaskURL(iconFile),"site-v2-panel-icon"));
 head.append(text("h2","site-v2-panel-title",title,"Subheadline/Emphasized"));
 if(action){
  action.classList.add("site-v2-panel-action");
  head.append(action);
 }
 panel.append(head,body);
 return panel;
}

function pictureGlyph(){
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
 svg.setAttribute("viewBox","0 0 18 18");
 svg.setAttribute("aria-hidden","true");
 svg.classList.add("site-v2-picture-glyph");
 svg.dataset.iconStyle="solid";
 const frame=document.createElementNS("http://www.w3.org/2000/svg","path");
 frame.setAttribute("d","M4 1.5h10A2.5 2.5 0 0 1 16.5 4v10a2.5 2.5 0 0 1-2.5 2.5H4A2.5 2.5 0 0 1 1.5 14V4A2.5 2.5 0 0 1 4 1.5ZM11.8 4.9a1.35 1.35 0 1 0 0 2.7 1.35 1.35 0 0 0 0-2.7ZM3.6 13.5 7.2 9.9l2.2 2.2 1.6-1.6 3.4 3H3.6Z");
 frame.setAttribute("fill","currentColor");
 frame.setAttribute("fill-rule","evenodd");
 frame.setAttribute("clip-rule","evenodd");
 svg.append(frame);
 return svg;
}

function menuActionGlyph(kind){
 if(kind==="password"){
  return createMaskedIcon(
   assetURL("icons/account/modify-password.svg"),
   "site-v2-account-menu-glyph site-v2-account-menu-mask"
  );
 }
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
 svg.setAttribute("viewBox","0 0 16 16");
 svg.setAttribute("aria-hidden","true");
 svg.classList.add("site-v2-account-menu-glyph");
 svg.dataset.iconStyle="solid";
 const paths=kind==="access"
  ?[
   {d:"M8 1.75A3.75 3.75 0 0 0 4.25 5.5V7.25h1.65V5.5a2.1 2.1 0 1 1 4.2 0V7.25h1.65V5.5A3.75 3.75 0 0 0 8 1.75Z"},
   {d:"M3.25 7h9.5v6.75h-9.5V7Zm4.75 1.55a1.2 1.2 0 0 0-.6 2.24v1.21h1.2v-1.21A1.2 1.2 0 0 0 8 8.55Z",fillRule:"evenodd"}
  ]
  :kind==="delete"
   ?[
    {d:"M6 1.5h4l.6 1.2H14v1.5H2V2.7h3.4L6 1.5Z"},
    {d:"M3.2 5.4h9.6l-.65 8.1a1.4 1.4 0 0 1-1.4 1.3H5.25a1.4 1.4 0 0 1-1.4-1.3L3.2 5.4Z",fillRule:"evenodd"}
   ]
  :[
   {d:"M10.75 2.15 13.85 5.25 6.55 12.55l-3.65.55.55-3.65 7.3-7.3Z"},
   {d:"M2.5 13.45h11v1.2h-11z"}
  ];
 for(const item of paths){
  const path=document.createElementNS("http://www.w3.org/2000/svg","path");
  path.setAttribute("d",item.d);
  path.setAttribute("fill","currentColor");
  if(item.fillRule){
   path.setAttribute("fill-rule",item.fillRule);
   path.setAttribute("clip-rule",item.fillRule);
  }
  svg.append(path);
 }
 return svg;
}

function initialsFor(name){
 return String(name||"?").split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]).join("").toUpperCase()||"?";
}

function contactRecords(draft){
 const owner=draft.owners[0];
 const records=[
  {
   name:draft.contactPerson||"Installer contact",
   email:draft.contactEmail||"",
   phone:draft.contactPhone||""
  }
 ];
 if(owner?.name&&owner.name!==records[0].name){
  records.push({name:owner.name,email:owner.email||"",phone:owner.phone||""});
 }
 return records.filter((record,index)=>records.findIndex(candidate=>candidate.name===record.name)===index);
}

function createMapLocation(context,locationControl){
 return createMapboxStaticMap({
  location:context.location,
  latitude:context.latitude,
  longitude:context.longitude,
  zoom:13,
  showLocation:false,
  locationControl
 });
}

function createMapLocationButton(onActivate){
 const button=createStandardButton({
  label:"Plant location",
  iconOnly:true,
  className:"site-v2-map-pin"
 });
 const visual=text("span","site-v2-map-location-visual");
 visual.append(
  text("span","site-v2-map-ripple site-v2-map-ripple--one"),
  text("span","site-v2-map-ripple site-v2-map-ripple--two"),
  text("span","site-v2-map-pin-core")
 );
 button.append(visual);
 button.addEventListener("click",onActivate);
 return button;
}

export function createPlantSiteDetailsV2({
 plant,
 details,
 glass,
 registerPanel,
 close,
 toggle,
 toast,
 onSave,
 live=false,
  readOnly=false,
  canEditDetails=false,
  countryOptions=null,
  timezoneOptions=null,
  currencyOptions=null,
  areaOptions=null,
  companyOptions=null,
  contactOptions=null,
  onLoadAreas=null,
  onLoadContacts=null,
  onCheckOwnerEmail=null,
  onAddOwner=null,
  onUnbindOwner=null,
  onUpdateOwner=null,
  onResetOwnerPassword=null,
  onLoadOwnerPermissions=null,
  onSaveOwnerPermissions=null,
  onAddVisitor=null,
  onUnbindVisitor=null,
  onUploadPictures=null,
  onAddPicture=null,
  onRemovePicture=null
}={}){
 const context=siteContextFor(plant);
 const root=text("div","plant-site-details-v2 wd-page-content");
 const buttonSurfaces=[];
 const toggleControls=[];
 const scrollFeedbacks=[];
 const pictureResizeObservers=[];
 const objectUrls=new Set();
 let savedDetails=cloneDetails(details);
 let draft=cloneDetails(savedDetails);
 let editing=false;
 let dirty=false;
 let saving=false;
 let areaControl=null;
 let areaRow=null;
 const availableCountryOptions=normalizeCountryOptions(
  Array.isArray(countryOptions)&&countryOptions.length
   ?countryOptions
   :COUNTRY_OPTIONS.map(country=>({value:country,label:country}))
 );
 const availableTimezoneOptions=normalizeSelectOptions(
  timezoneOptions?.length?timezoneOptions:TIMEZONE_OPTIONS
 ).map(option=>({
  ...option,
  description:option.description||timezoneRule(option.value)
 }));
 const availableCurrencyOptions=normalizeSelectOptions(
  currencyOptions?.length?currencyOptions:CURRENCY_OPTIONS
 );
 let availableAreaOptions=normalizeSelectOptions(
  areaOptions===null&&!live?AREA_OPTIONS:areaOptions
 );
 const availableCompanyOptions=normalizeSelectOptions(
  companyOptions?.length?companyOptions:PLANTS.map(item=>item.installer)
 );
 let availableContactOptions=normalizeSelectOptions(contactOptions||[]);
 const inferredCountry=addressCountry(savedDetails.address);
 if(inferredCountry&&(!savedDetails.countryCode||savedDetails.country!==inferredCountry)){
  savedDetails.country=inferredCountry;
  savedDetails.countryCode=availableCountryOptions.find(
   option=>option.label.toLocaleLowerCase("en")===inferredCountry.toLocaleLowerCase("en")
  )?.value||COUNTRY_CODE_BY_NAME[inferredCountry]||"";
  draft=cloneDetails(savedDetails);
 }

 function releaseButtonSurfaces(){
  while(buttonSurfaces.length)glass?.removeSurface(buttonSurfaces.pop());
 }

 function releaseToggleControls(){
  while(toggleControls.length)toggleControls.pop().destroy();
 }

 function releaseScrollFeedbacks(){
  while(scrollFeedbacks.length)scrollFeedbacks.pop().destroy();
 }

 function releasePictureResizeObservers(){
  while(pictureResizeObservers.length)pictureResizeObservers.pop().disconnect();
 }

 function releaseObjectUrls(){
  for(const url of objectUrls)URL.revokeObjectURL(url);
  objectUrls.clear();
 }

 function mountButton(button){
  glass?.addSurface({host:button,radius:18});
  buttonSurfaces.push(button);
 }

 function selectControl(options){
  return createSiteSelectControl(options);
 }

 function openFormDialog({
  title,
  fields,
  submitLabel,
  onSubmit,
  layout="",
  titleIcon=null,
  beforeSubmit=null,
  onSubmitError=null,
  onClose=null
 }){
  const form=text("form",`site-v2-account-form${layout==="owner"?" is-owner-layout":""}`);
  form.noValidate=true;
  const body=text("div","site-v2-account-form-body");
  const inputs={};
  for(const definition of fields){
   const label=text("label","site-v2-account-field");
   const labelText=text("span","site-v2-account-field-label",definition.label,"Caption1/Emphasized");
   if(definition.required)labelText.append(text("span","site-v2-account-required"," *"));
   label.append(labelText);
   const shell=text("span","wd-edit-field wd-edit-field--adaptive");
   const input=document.createElement("input");
   input.type=definition.type||"text";
   input.placeholder=definition.placeholder||"";
   input.value=definition.value||"";
   input.disabled=Boolean(definition.disabled);
   input.setAttribute("aria-label",definition.label);
   input.required=Boolean(definition.required);
   shell.append(input);
   label.append(shell);
   const error=text("span","site-v2-account-field-error");
   error.hidden=true;
   label.append(error);
   body.append(label);
   inputs[definition.name]=input;
   inputs[`${definition.name}Error`]=error;
  }
  const feedback=text("p","site-v2-account-form-feedback");
  feedback.hidden=true;
  feedback.setAttribute("role","status");
  body.append(feedback);
  let submitButton=null;
  let submitBlocked=false;
  const helpers={
   form,
   body,
   feedback,
   inputs,
   getValue(name){
    return inputs[name]?.value.trim()||"";
   },
   setValue(name,value){
    const input=inputs[name];
    if(!input)return;
    input.value=value??"";
   },
   setDisabled(name,disabled){
    const input=inputs[name];
    if(input)input.disabled=Boolean(disabled);
   },
   setError(name,message=""){
    const input=inputs[name];
    const error=inputs[`${name}Error`];
    if(!input||!error)return;
    input.setAttribute("aria-invalid",String(Boolean(message)));
    input.closest(".wd-edit-field")?.classList.toggle("is-invalid",Boolean(message));
    error.hidden=!message;
    error.textContent=message;
   },
   setFeedback(message="",{tone="info"}={}){
    feedback.hidden=!message;
    feedback.textContent=message;
    feedback.dataset.tone=tone;
    feedback.setAttribute("role",tone==="error"?"alert":"status");
   },
   clearFeedback(){
    this.setFeedback("");
   },
   setSubmitBlocked(blocked){
    submitBlocked=Boolean(blocked);
    if(submitButton)submitButton.disabled=submitBlocked;
   }
  };
  for(const definition of fields){
   const input=inputs[definition.name];
   if(definition.onInput)input.addEventListener("input",()=>definition.onInput(input.value,helpers));
   if(definition.onBlur)input.addEventListener("blur",()=>definition.onBlur(input.value,helpers));
  }
  const actions=text("div","wd-dialog-actions");
  const cancel=createStandardButton({label:"Cancel"});
  const save=createStandardButton({label:submitLabel,variant:"primary"});
  submitButton=save;
  save.type="submit";
  actions.append(cancel,save);
  form.append(body,actions);
  const modal=createModalDialog({
   glass,title,content:form,titleIcon,
   className:"site-v2-account-dialog",
   closeOnBackdrop:false,
   onClose
  });
  modal.registerSurface(cancel,18);
  modal.registerSurface(save,18);
  cancel.addEventListener("click",()=>modal.close());
  form.addEventListener("submit",async event=>{
   event.preventDefault();
   let firstInvalid=null;
   for(const definition of fields){
    const input=inputs[definition.name];
    const error=inputs[`${definition.name}Error`];
    const value=input.value.trim();
    let message="";
    if(definition.required&&!value)message=`Enter ${definition.label.toLowerCase()}.`;
    else if(definition.type==="email"&&value&&!validEmail(value))message="Enter a valid email address.";
    input.setAttribute("aria-invalid",String(Boolean(message)));
    input.closest(".wd-edit-field")?.classList.toggle("is-invalid",Boolean(message));
    error.hidden=!message;
    error.textContent=message;
    if(message&&!firstInvalid)firstInvalid=input;
   }
   if(firstInvalid){
    firstInvalid.focus({preventScroll:true});
    return;
   }
   let values=Object.fromEntries(
    fields.map(definition=>[
     definition.name,
     inputs[definition.name].value.trim()
    ])
   );
   save.disabled=true;
   try{
    if(beforeSubmit){
     const prepared=await beforeSubmit(values,helpers);
     if(prepared===false)return;
     if(prepared&&typeof prepared==="object")values=prepared;
    }
    await onSubmit(values);
    modal.close();
   }catch(error){
    if(onSubmitError)onSubmitError(error,helpers);
    else toast?.(error?.message||"Operation failed.");
   }finally{
    if(save.isConnected)save.disabled=submitBlocked;
   }
  });
 }

 function openOperationSuccessDialog({title,description}){
  return createConfirmDialog({
   glass,
   title,
   description,
   confirmLabel:"OK",
   confirmVariant:"primary",
   showCancel:false,
   danger:false,
   icon:createMaskedIcon(assetURL("icons/selection/check-circle.svg"),"plants-device-action-icon")
  });
 }

 function openAccountCredentialsDialog({title,name,email,description="Copy and share these sign-in details with the account owner."}){
  const content=text("div","site-v2-account-credentials");
  const body=text("div","site-v2-account-credentials-body");
  const details=text("dl","site-v2-account-credentials-list");
  const rows=[
   ["Account",name||email],
   ["Email",email],
   ["Default password","Watt4freedom!"],
   ["Login","https://www.wattdesk.com"]
  ];
  for(const [label,value] of rows){
   const row=text("div","site-v2-account-credential-row");
   row.append(
    text("dt","",label,"Caption1/Regular"),
    text("dd","",value,"Footnote/Medium")
   );
   details.append(row);
  }
  const actions=text("div","wd-dialog-actions");
  const copy=createStandardButton({label:"Copy all"});
  const done=createStandardButton({label:"Done",variant:"primary"});
  actions.append(copy,done);
  body.append(details);
  content.append(body,actions);
  const modal=createModalDialog({
   glass,
   title,
   description,
   titleIcon:createDialogTitleIcon(assetURL("icons/account/modify-password.svg")),
   content,
   className:"site-v2-account-dialog site-v2-account-credentials-dialog",
   closeOnBackdrop:false
  });
  modal.registerSurface(copy,18);
  modal.registerSurface(done,18);
  copy.addEventListener("click",async()=>{
   const copied=await copyText(rows.map(([label,value])=>`${label}: ${value}`).join("\n"));
   toast?.(copied?"Account details copied":"Could not copy account details");
  });
  done.addEventListener("click",()=>modal.close());
  return modal;
 }

 const mapLocationButton=createMapLocationButton(()=>toast?.("Location actions are not connected in this preview."));
 const map=createMapLocation(context,mapLocationButton);

 function markDirty(){
  dirty=true;
 }

 function startEditing(){
  if(readOnly&&!canEditDetails){
   toast?.("Site details editing is not connected in this API phase.");
   return;
  }
  editing=true;
  dirty=false;
  draft=cloneDetails(savedDetails);
  render();
 }

 function cancelEditing(){
  editing=false;
  dirty=false;
  draft=cloneDetails(savedDetails);
  render();
 }

 function validateDraft(){
  const textValue=value=>String(value??"").trim();
  const selectedCountry=draft.countryCode||draft.country;
  if(!textValue(draft.plantName))return ["Enter a plant name.",'[aria-label="Plant name"]'];
  if(!selectedCountry)return ["Select a country.",'[aria-label="Country"]'];
  if(!textValue(draft.address))return ["Enter a site address.",'[aria-label="Address"]'];
  if(!textValue(draft.timezone))return ["Select a timezone.",'[aria-label="Timezone"]'];
  if(availableAreaOptions.length&&!textValue(draft.area))return ["Select a price area.",'[aria-label="Price area"]'];
  if(!textValue(draft.currency))return ["Select a currency.",'[aria-label="Currency"]'];
  const pvCapacity=Number(draft.pvCapacity);
  if(!Number.isFinite(pvCapacity)||pvCapacity<0)return ["Use a valid PV capacity.",''];
  const batteryCapacity=Number(draft.batteryCapacity||0);
  if(!Number.isFinite(batteryCapacity)||batteryCapacity<0)return ["Use a valid battery capacity.",''];
  const gridPrice=Number(draft.gridPrice);
  if(!Number.isFinite(gridPrice)||gridPrice<0)return ["Use a valid grid price.",'[aria-label="Grid price"]'];
  if(draft.contactEmail&&!validEmail(draft.contactEmail))return ["Enter a valid contact email.",''];
  const recipients=String(draft.alarmEmailRecipient||"").split(/[,;\s]+/).filter(Boolean);
  if(draft.alarmEmailNotification&&(!recipients.length||recipients.some(email=>!validEmail(email)))){
   return ["Enter a valid alarm email recipient.",'[aria-label="Alarm email"]'];
  }
  return null;
 }

 async function saveEditing(button=null){
  if(dirty){
   const validation=validateDraft();
   if(validation){
    const [message,selector]=validation;
    const target=selector?root.querySelector(selector):null;
    target?.setAttribute("aria-invalid","true");
    target?.focus?.({preventScroll:true});
    toast?.(message);
    return;
   }
   saving=true;
   if(button)button.disabled=true;
   const label=button?.querySelector(".wd-control-label");
   if(label)label.textContent="Saving…";
   try{
    const next=cloneDetails(draft);
    await onSave?.(next);
    savedDetails=next;
    draft=cloneDetails(savedDetails);
   }catch(error){
    if(label)label.textContent="Save changes";
    if(button)button.disabled=false;
    saving=false;
    toast?.(error?.message||"Site details could not be saved.");
    return;
   }
   saving=false;
   toast?.(live?"Site details saved":"Site details saved in this local preview.");
  }
  editing=false;
  dirty=false;
  render();
 }

 function openEditOwner(owner){
  openFormDialog({
   title:"Edit account information",
   submitLabel:"Save changes",
   layout:"owner",
   titleIcon:createDialogTitleIcon(opaqueMaskURL("user.svg")),
   fields:[
    {name:"ownerName",label:"Name",required:true,value:owner.name},
    {name:"email",label:"Email",type:"email",required:true,value:owner.email,disabled:true},
    {name:"mobile",label:"Mobile",value:owner.phone||""}
   ],
   onSubmit:async values=>{
    await onUpdateOwner?.({
     ownerId:owner.id,
     name:values.ownerName,
     email:owner.email,
     mobile:values.mobile,
     sex:owner.raw?.sex??1
    });
    setTimeout(()=>openOperationSuccessDialog({
     title:"Account updated",
     description:`${values.ownerName||owner.email}'s account information has been updated.`
    }),480);
   }
  });
 }

 function openAddOwnerDialog(existingOwners=[]){
  const ownerEmails=new Set(
   existingOwners
    .map(owner=>String(owner.email||"").trim().toLocaleLowerCase("en"))
    .filter(Boolean)
  );
  let helpers=null;
  let checkTimer=0;
  let checkGeneration=0;
  let checkedEmail="";
  let ownerState={ownerType:0,sex:1,password:"Watt4freedom!"};

  const normalizeEmail=value=>String(value||"").trim().toLocaleLowerCase("en");
  const resetForNewOwner=()=>{
   ownerState={ownerType:0,sex:1,password:"Watt4freedom!"};
   checkedEmail="";
   if(!helpers)return;
   helpers.setDisabled("ownerName",false);
   helpers.setDisabled("mobile",false);
   helpers.setSubmitBlocked(false);
  };
  const checkOwnerEmail=async value=>{
   const email=normalizeEmail(value);
   const generation=++checkGeneration;
   clearTimeout(checkTimer);
   checkedEmail="";
   helpers?.clearFeedback();
   helpers?.setError("email","");
   if(!email)return false;
   if(!validEmail(email)){
    helpers?.setError("email","Enter a valid email address.");
    return false;
   }
   if(ownerEmails.has(email)){
    helpers?.setError("email","This account is already an owner of this plant.");
    helpers?.setSubmitBlocked(true);
    return false;
   }
   if(!onCheckOwnerEmail){
    checkedEmail=email;
    resetForNewOwner();
    return true;
   }
   helpers?.setFeedback("Checking account…",{tone:"info"});
   helpers?.setSubmitBlocked(true);
   let result;
   try{
    result=await onCheckOwnerEmail(email);
   }catch(error){
    if(generation!==checkGeneration)return false;
    helpers?.setError("email",error?.message||"Email could not be checked.");
    helpers?.clearFeedback();
    helpers?.setSubmitBlocked(true);
    return false;
   }
   if(generation!==checkGeneration)return false;
   const ownerType=Number(result?.ownerType);
   if(ownerType===2){
    checkedEmail="";
    helpers?.setError("email","Company employee emails cannot be added as plant owners.");
    helpers?.setSubmitBlocked(true);
    return false;
   }
   if(ownerType===1){
    ownerState={
     ownerType:1,
     sex:Number(result?.sex)||1,
     password:""
    };
    helpers?.setValue("ownerName",result?.name||"");
    helpers?.setValue("mobile",result?.mobile||"");
    helpers?.setDisabled("ownerName",true);
    helpers?.setDisabled("mobile",true);
    helpers?.setError("ownerName","");
    helpers?.setFeedback(
     "This email is already registered. Existing account details have been filled in.",
     {tone:"info"}
    );
    helpers?.setSubmitBlocked(false);
   }else{
    resetForNewOwner();
    helpers?.setFeedback("A new owner account will be created with the default password.",{tone:"info"});
    helpers?.setSubmitBlocked(false);
   }
   checkedEmail=email;
   return true;
  };

  openFormDialog({
   title:"Add owner",
   submitLabel:"Add owner",
   layout:"owner",
   titleIcon:createDialogTitleIcon(assetURL("icons/account/add-user.svg")),
   fields:[
    {
     name:"ownerName",
     label:"Name",
     required:true,
     onInput:(_value,formHelpers)=>{
      helpers=formHelpers;
      if(ownerState.ownerType===0)helpers?.setError("ownerName","");
     }
    },
    {
     name:"email",
     label:"Email",
     type:"email",
     required:true,
     onInput:(value,formHelpers)=>{
      helpers=formHelpers;
      const clearAutoFilled=ownerState.ownerType===1;
      resetForNewOwner();
      if(clearAutoFilled){
       helpers?.setValue("ownerName","");
       helpers?.setValue("mobile","");
      }
      helpers?.setFeedback("");
      clearTimeout(checkTimer);
      const email=normalizeEmail(value);
      if(!email||!validEmail(email))return;
      if(ownerEmails.has(email)){
       helpers?.setError("email","This account is already an owner of this plant.");
       helpers?.setSubmitBlocked(true);
       return;
      }
      checkTimer=setTimeout(()=>void checkOwnerEmail(value),500);
     },
     onBlur:(value,formHelpers)=>{
      helpers=formHelpers;
      if(normalizeEmail(value)!==checkedEmail)void checkOwnerEmail(value);
     }
    },
    {
     name:"mobile",
     label:"Mobile",
     onInput:(_value,formHelpers)=>{
      helpers=formHelpers;
      if(ownerState.ownerType===0)helpers?.setError("mobile","");
     }
    }
   ],
   beforeSubmit:async(values,formHelpers)=>{
    helpers=formHelpers;
    const email=normalizeEmail(values.email);
    if(email!==checkedEmail){
     const valid=await checkOwnerEmail(values.email);
     if(!valid)return false;
    }
    return values;
   },
   onSubmit:async values=>{
    const payload={
     email:values.email,
     ownerName:values.ownerName,
     mobile:values.mobile,
     sex:ownerState.sex,
     ownerType:ownerState.ownerType,
     ...(ownerState.password?{password:ownerState.password}:{})
    };
    const result=await onAddOwner(payload);
    const addedOwner=result?.owner||{
     id:`pending:${String(values.email).trim().toLocaleLowerCase("en")}`,
     name:values.ownerName,
     email:values.email,
     phone:values.mobile||null,
     primary:false,
     pending:true,
     raw:Object.freeze({...payload})
    };
    savedDetails.owners=Array.isArray(result?.owners)
     ?result.owners.map(owner=>({...owner}))
     :[
       ...savedDetails.owners.filter(owner=>
        String(owner.email||"").trim().toLocaleLowerCase("en")!==String(values.email).trim().toLocaleLowerCase("en")
       ),
       {...addedOwner}
      ];
    draft=cloneDetails(savedDetails);
    render();
    setTimeout(()=>{
     if(ownerState.ownerType===0){
      openAccountCredentialsDialog({
       title:"New owner added",
       name:values.ownerName,
       email:values.email
      });
     }else{
      openOperationSuccessDialog({
       title:"Owner added",
       description:`${values.ownerName||values.email} can now access this plant.`
      });
     }
    },480);
   },
   onSubmitError:(error,formHelpers)=>{
    formHelpers.clearFeedback();
    formHelpers.setFeedback(error?.message||"Owner could not be added.",{tone:"error"});
   },
   onClose:()=>clearTimeout(checkTimer)
  });
 }

 function openResetOwnerPassword(owner){
  if(!onResetOwnerPassword)return;
  createConfirmDialog({
   glass,
   title:"Reset password?",
   description:`The password for ${owner.name||owner.email} will be reset to Watt4freedom!.`,
   confirmLabel:"Reset password",
   confirmVariant:"danger-solid",
   icon:createMaskedIcon(assetURL("icons/account/modify-password.svg"),"plants-device-action-icon"),
   danger:true,
   onConfirm:()=>void onResetOwnerPassword(owner.id)
    .then(()=>{
     openAccountCredentialsDialog({
      title:"Password reset successful",
      name:owner.name||owner.email,
      email:owner.email
     });
    })
    .catch(error=>toast?.(error?.message||"Password could not be reset."))
  });
 }

 function openRemoveOwnerConfirm(owner){
  createConfirmDialog({
   glass,
   title:"Remove owner?",
   description:`${owner.name||owner.email} will no longer have access to this plant.`,
   confirmLabel:"Remove owner",
   confirmVariant:"danger-solid",
   icon:createMaskedIcon(assetURL("plants/devices/actions/delete.svg"),"plants-device-action-icon"),
   danger:true,
   onConfirm:()=>void onUnbindOwner(owner.id)
    .then(()=>setTimeout(()=>openOperationSuccessDialog({
      title:"Owner removed",
      description:`${owner.name||owner.email} no longer has access to this plant.`
     }),480))
    .catch(error=>{
     setTimeout(()=>createConfirmDialog({
      glass,
      title:"Owner could not be removed",
      description:error?.message||"Try again after checking the account and connection.",
      confirmLabel:"OK",
      confirmVariant:"primary",
      showCancel:false,
      danger:false,
      icon:createMaskedIcon(assetURL("plants/detail/info2.svg"),"plants-device-action-icon")
     }),480);
    })
  });
 }

 function openOwnerPermissions(owner){
  if(!onLoadOwnerPermissions||!onSaveOwnerPermissions)return;
  void onLoadOwnerPermissions(owner.id).then(rows=>{
   const content=text("div","site-v2-account-permissions");
   const list=text("div","site-v2-account-permission-list");
   const permissions=rows.map(row=>({...row}));
   for(const permission of permissions){
    const row=text("button","site-v2-account-permission-row");
    row.type="button";
    row.setAttribute("aria-pressed",String(permission.displayStatus===1));
    const main=text("span","site-v2-account-permission-main");
    const iconURL=String(permission.icon||"").trim();
    if(iconURL){
     const icon=document.createElement("img");
     icon.className="site-v2-account-permission-icon";
     icon.src=iconURL;
     icon.alt="";
     icon.loading="lazy";
     icon.decoding="async";
     icon.setAttribute("aria-hidden","true");
     main.append(icon);
    }
    main.append(text("span","site-v2-account-permission-name",permission.permitGroupName,"Footnote/Medium"));
    row.append(main,text("span","site-v2-account-permission-check"));
    row.classList.toggle("is-granted",permission.displayStatus===1);
    row.addEventListener("click",()=>{
     permission.displayStatus=permission.displayStatus===1?0:1;
     row.classList.toggle("is-granted",permission.displayStatus===1);
     row.setAttribute("aria-pressed",String(permission.displayStatus===1));
    });
    list.append(row);
   }
   const actions=text("div","wd-dialog-actions");
   const cancel=createStandardButton({label:"Cancel"});
   const save=createStandardButton({label:"Save permissions",variant:"primary"});
   actions.append(cancel,save);
   content.append(list,actions);
   const modal=createModalDialog({
    glass,
    title:"Manage access",
    titleIcon:createDialogTitleIcon(assetURL("inverter-settings/lock.svg")),
    content,
    className:"site-v2-account-dialog"
   });
   modal.registerSurface(cancel,18);
   modal.registerSurface(save,18);
   cancel.addEventListener("click",()=>modal.close());
   save.addEventListener("click",async()=>{
    save.disabled=true;
    try{
     await onSaveOwnerPermissions(permissions.map(permission=>({
      userId:owner.id,
      permitGroupId:permission.permitGroupId,
      displayStatus:permission.displayStatus
     })));
     modal.close();
     setTimeout(()=>openOperationSuccessDialog({
      title:"Permissions updated",
      description:`Access permissions for ${owner.name||owner.email} have been updated.`
     }),480);
    }catch(error){
     toast?.(error?.message||"Permissions could not be updated.");
     save.disabled=false;
    }
   });
  }).catch(error=>toast?.(error?.message||"Permissions could not be loaded."));
 }

 function openAccountOptions(anchor,owner){
  if(!registerPanel){
   toast?.("Account actions are not connected in this preview.");
   return;
  }
  toggle?.(anchor,()=>{
   const panel=document.createElement("div");
   panel.className="popover popover--menu site-v2-account-menu";
   const list=menuList();
   const edit=menuRow("Edit account",{iconNode:menuActionGlyph("edit"),showCheck:false});
   edit.addEventListener("click",()=>{
    close?.(true);
    openEditOwner(owner);
   });
   const access=menuRow("Manage access",{iconNode:menuActionGlyph("access"),showCheck:false});
   access.addEventListener("click",()=>{
    close?.(true);
    openOwnerPermissions(owner);
   });
   list.append(edit);
   if(onResetOwnerPassword){
    const reset=menuRow("Reset password",{iconNode:menuActionGlyph("password"),showCheck:false});
    reset.addEventListener("click",()=>{
     close?.(true);
     openResetOwnerPassword(owner);
    });
    list.append(reset);
   }
   list.append(access);
   if(onUnbindOwner&&!owner?.primary&&!owner?.primaryOwner){
    const remove=menuRow("Remove owner",{iconNode:menuActionGlyph("delete"),showCheck:false});
    remove.classList.add("is-danger");
    remove.addEventListener("click",()=>{
     close?.(true);
     openRemoveOwnerConfirm(owner);
    });
    list.append(remove);
   }
   mountMenu(panel,{label:`Actions for ${owner?.name||"account"}`,children:[list]});
   return registerPanel(panel,anchor,{
    label:`Actions for ${owner?.name||"account"}`,
    radius:24,
    width:200,
    align:"end"
   });
  });
 }

 function createMapInfo(){
  const copy=text("div","site-v2-map-copy");
  const countryValue=draft.country||addressCountry(draft.address)||"Germany";
  const rawAddress=draft.address||context.location||"Location not set";
  let addressValue=rawAddress;
  if(rawAddress===context.location){
   addressValue=DEMO_ADDRESS_BY_LOCATION[context.location]||rawAddress;
  }else if(countryValue&&addressValue.toLocaleLowerCase("en").endsWith(countryValue.toLocaleLowerCase("en"))){
   addressValue=addressValue.slice(0,-countryValue.length).replace(/[,，\s]+$/,"");
  }
  if(editing){
   copy.classList.add("is-editing");
   const currentCountryCode=draft.countryCode||availableCountryOptions.find(
    option=>option.label.toLocaleLowerCase("en")===countryValue.toLocaleLowerCase("en")
   )?.value||COUNTRY_CODE_BY_NAME[countryValue]||"";
   const countryChoices=availableCountryOptions.some(option=>option.value===currentCountryCode)
    ?availableCountryOptions
    :[{value:currentCountryCode||countryValue,label:countryValue},...availableCountryOptions];
   const countryField=text("label","site-v2-map-field");
   countryField.append(text("span","site-v2-map-field-label","Country","Footnote/Regular"));
   const country=selectControl({
    label:"Country",
    value:currentCountryCode||countryValue,
    options:countryChoices,
    registerPanel,
    close,
    toggle,
    className:"site-v2-map-select",
    onChange:value=>{
     const option=countryChoices.find(candidate=>candidate.value===value);
     draft.countryCode=value;
     draft.country=option?.label||value;
     markDirty();
     if(onLoadAreas){
      void onLoadAreas(value).then(rows=>{
       availableAreaOptions=normalizeSelectOptions(rows);
       const nextArea=availableAreaOptions.some(item=>item.value===draft.area)
        ?draft.area
        :availableAreaOptions[0]?.value||"";
       draft.area=nextArea;
       areaControl?._wdSelectControl?.setOptions(availableAreaOptions,{value:nextArea});
       if(areaRow)areaRow.hidden=availableAreaOptions.length===0;
      });
     }
    }
   });
   const addressField=text("label","site-v2-map-field");
   addressField.append(text("span","site-v2-map-field-label","Address","Footnote/Regular"));
   const addressShell=text("span","site-v2-map-input-shell isw-wifi-field wd-edit-field");
   const address=document.createElement("input");
   address.className="site-v2-map-input";
   address.type="text";
   address.value=rawAddress===context.location?addressValue:rawAddress;
   address.setAttribute("aria-label","Address");
   address.addEventListener("input",()=>{
    draft.address=address.value;
    markDirty();
   });
   countryField.append(country);
   addressShell.append(address);
   addressField.append(addressShell);
   copy.append(countryField,addressField);
  }else{
   const addressRow=text("div","site-v2-map-address-row");
   const addressCopy=text("div","site-v2-map-address-copy");
   const addressButton=text("button","site-v2-map-address wd-control-state",addressValue,"Footnote/Emphasized");
   addressButton.type="button";
   addressButton.setAttribute("aria-label",`Full address: ${addressValue}`);
   addressButton.setAttribute("aria-haspopup","dialog");
   let panel=null;
   let closeTimer=0;
   const cancelClose=()=>{
    clearTimeout(closeTimer);
    closeTimer=0;
   };
   const closeTip=()=>{
    cancelClose();
    if(panel?.isConnected)close?.();
    panel=null;
    addressButton.removeAttribute("aria-describedby");
   };
   const scheduleClose=()=>{
    cancelClose();
    closeTimer=setTimeout(closeTip,motionDuration("--wd-motion-panel-exit"));
   };
   const openTip=()=>{
    cancelClose();
    if(panel?.isConnected||!registerPanel)return;
    const tip=text("div","popover site-v2-address-popover");
    const panelAddress=text("button","site-v2-address-popover-address",addressValue,"Footnote/Emphasized");
    panelAddress.type="button";
    panelAddress.setAttribute("aria-label",`Copy address: ${addressValue}`);
    panelAddress.dataset.copyValue=addressValue;
    panelAddress.addEventListener("click",async()=>{
     const copied=await copyText(addressValue);
     closeTip();
     toast?.(copied?"Address copied":"Could not copy address");
    });
    tip.append(
     panelAddress
    );
    tip.addEventListener("pointerenter",cancelClose);
    tip.addEventListener("pointerleave",scheduleClose);
    tip.addEventListener("focusin",cancelClose);
    tip.addEventListener("focusout",event=>{
     if(!tip.contains(event.relatedTarget))scheduleClose();
    });
    panel=registerPanel(tip,addressButton,{
     label:"Full address",
     radius:18,
     width:340,
     align:"start"
    });
    const previousClose=panel._onClose;
    panel._onClose=()=>{
     try{previousClose?.();}
     finally{
      addressButton.removeAttribute("aria-describedby");
      if(panel===tip)panel=null;
     }
    };
    addressButton.setAttribute("aria-describedby",panel.id);
   };
   addressButton.addEventListener("pointerenter",openTip);
   addressButton.addEventListener("pointerleave",scheduleClose);
   addressButton.addEventListener("focus",openTip);
   addressButton.addEventListener("blur",event=>{
    if(panel?.contains(event.relatedTarget))cancelClose();
    else scheduleClose();
   });
   addressRow.append(
    createMaskedIcon(assetURL("plants/detail/location-solid.svg"),"site-v2-map-address-icon"),
    addressCopy
   );
   addressCopy.append(
    text("span","site-v2-map-country",countryValue,"Footnote/Regular"),
    addressButton
   );
   copy.append(addressRow);
  }
  return copy;
 }

 function createContactMethod(value,label){
  const button=text("button","site-v2-installer-method-copy",value||"Not set","Footnote/Regular");
  button.type="button";
  button.dataset.copyValue=value||"";
  button.setAttribute("aria-label",`Copy ${label}: ${value||"Not set"}`);
  button.addEventListener("click",async()=>{
   const copied=await copyText(value||"");
   toast?.(copied?`${label} copied`:`Could not copy ${label.toLowerCase()}`);
  });
  return button;
 }

 function createContactSeparator(){
  return text("span","site-v2-installer-method-separator");
 }

 function ownerRow(owner,{onOptions,mountControl=newButton=>mountButton(newButton)}={}){
  const row=text("div","site-v2-owner");
  row.append(createAvatar(owner.initials||initialsFor(owner.name),{size:40,className:"site-v2-owner-avatar"}));
  const copy=text("div","site-v2-owner-copy");
  copy.append(text("strong","site-v2-owner-name",owner.name,"Subheadline/Emphasized"));
  const meta=text("div","site-v2-owner-meta");
  meta.append(
   createContactMethod(owner.email,"Email"),
   createContactSeparator(),
   createContactMethod(owner.phone,"Phone number")
  );
  copy.append(meta);
  row.append(copy);
  if(!readOnly||onUnbindOwner){
   const options=createStandardButton({
    label:`Actions for ${owner.name}`,
    iconOnly:true,
    className:"site-v2-owner-options",
    icon:createMaskedIcon(opaqueMaskURL("asset-70.svg"),"site-v2-owner-options-icon")
   });
   options.addEventListener("click",()=>onOptions?.(options,owner));
   mountControl(options);
   row.append(options);
  }
  return row;
 }

 function createHero(){
  const hero=text("section","site-v2-hero");
  const intro=text("div","site-v2-hero-copy");
  const actions=text("div","site-v2-hero-actions");
  if(editing){
   const cancel=createStandardButton({label:"Cancel",className:"site-v2-cancel"});
   const save=createStandardButton({label:"Save changes",variant:"primary",className:"site-v2-save"});
   cancel.disabled=saving;
   save.disabled=saving;
   cancel.addEventListener("click",cancelEditing);
   save.addEventListener("click",()=>void saveEditing(save));
   mountButton(cancel);
   mountButton(save);
   actions.append(cancel,save);
  }else if(!readOnly||canEditDetails){
   const edit=createStandardButton({label:"Edit",className:"site-v2-edit"});
   edit.addEventListener("click",startEditing);
   mountButton(edit);
   actions.append(edit);
  }
  const metrics=text("div","site-v2-metrics");
  const [commissionDate="Not set",commissionTime=""]=String(draft.createdAt||"").split(/\s+/,2);
  const commissioned=[commissionDate,commissionTime].filter(Boolean).join(" ");
  metrics.append(
   createMetric("Plant type",draft.plantType,"","organisation.svg"),
   createMetric("PV capacity",draft.pvCapacity?`${draft.pvCapacity} kWp`:"Not set","","solar-panel.svg"),
   createMetric("Commissioned",commissioned,"","imgBoldTimeCalendar.svg"),
   createMetric("Battery storage",draft.batteryCapacity?`${draft.batteryCapacity} kWh`:"Not installed","","battery-storage.svg")
  );
  const titleRegion=text("div","site-v2-title-region");
  if(editing){
   const titleEditor=text("div","site-v2-title-editor wd-edit-field wd-edit-field--adaptive");
   const titleInput=document.createElement("textarea");
   titleInput.className="site-details-page-title-input site-v2-hero-title-input";
   titleInput.rows=1;
   titleInput.wrap="soft";
   titleInput.value=draft.plantName||plant.name||"?";
   titleInput.placeholder="Plant name";
   titleInput.setAttribute("aria-label","Plant name");
   applyTypeStyle(titleInput,"Title2/Emphasized");
   const resizeTitle=()=>{
    titleInput.style.height="auto";
    titleInput.style.height=`${Math.max(42,titleInput.scrollHeight)}px`;
   };
   titleInput.addEventListener("keydown",event=>{
    if(event.key==="Enter")event.preventDefault();
   });
   titleInput.addEventListener("input",()=>{
    const normalized=titleInput.value.replace(/\s*\r?\n\s*/g," ");
    if(normalized!==titleInput.value){
     titleInput.value=normalized;
     titleInput.setSelectionRange(normalized.length,normalized.length);
    }
    draft.plantName=titleInput.value;
    markDirty();
    resizeTitle();
   });
   titleEditor.append(titleInput);
   titleRegion.append(titleEditor);
   requestAnimationFrame(resizeTitle);
  }else{
   titleRegion.append(text("h2","site-v2-title",draft.plantName||plant.name||"?","Title2/Emphasized"));
  }
  intro.append(titleRegion,metrics);
  hero.append(map.element,actions,intro);
  return hero;
 }

 function createEnergyPanel(){
  const body=text("div","site-v2-panel-body");
  if(editing){
   const priceField=text("span","site-v2-energy-field isw-number wd-edit-field");
   const price=document.createElement("input");
   price.className="site-v2-energy-input";
   price.type="number";
   price.inputMode="decimal";
   price.min="0";
   price.step="0.01";
   price.value=draft.gridPrice;
   price.setAttribute("aria-label","Grid price");
   const priceUnit=text("span","site-v2-energy-unit isw-number-unit",draft.currency);
   price.addEventListener("input",()=>{
    draft.gridPrice=price.value;
    markDirty();
   });
   priceField.append(price,priceUnit);
   const currency=selectControl({
    label:"Currency",
    value:draft.currency,
    options:availableCurrencyOptions.some(option=>option.value===draft.currency)
     ?availableCurrencyOptions
     :[{value:draft.currency,label:draft.currency},...availableCurrencyOptions],
    registerPanel,
    close,
    toggle,
    className:"site-v2-energy-select",
    onChange:value=>{
     draft.currency=value;
     priceUnit.textContent=value;
     markDirty();
    }
   });
   const area=selectControl({
    label:"Price area",
    value:draft.area,
    options:availableAreaOptions.some(option=>option.value===draft.area)||!draft.area
     ?availableAreaOptions
     :[{value:draft.area,label:draft.area},...availableAreaOptions],
    registerPanel,
    close,
    toggle,
    className:"site-v2-energy-select",
    onChange:value=>{
     draft.area=value;
     markDirty();
    }
   });
   areaControl=area;
   const timezone=selectControl({
    label:"Timezone",
    value:draft.timezone,
    options:availableTimezoneOptions.some(option=>option.value===draft.timezone)
     ?availableTimezoneOptions
     :[{value:draft.timezone,label:draft.timezone},...availableTimezoneOptions],
    registerPanel,
    close,
    toggle,
    className:"site-v2-energy-select",
    onChange:value=>{
     draft.timezone=value;
     markDirty();
    }
   });
   areaRow=createControlRow("Price area",area);
   areaRow.hidden=availableAreaOptions.length===0;
   body.append(
    createControlRow("Timezone",timezone),
    areaRow,
    createControlRow("Currency",currency),
    createControlRow("Grid price",priceField)
   );
  }else{
   body.append(createInfoRow("Timezone",draft.timezone));
   if(availableAreaOptions.length)body.append(createInfoRow("Price area",draft.area));
   body.append(
    createInfoRow("Currency",draft.currency),
    createInfoRow("Grid price",`${draft.gridPrice} ${draft.currency}`)
   );
  }
  return createPanel("Energy & tariff",body,{
   className:"site-v2-panel--energy",
   iconFile:"imgBoldTimeCalendar.svg"
  });
 }

 function createInstallerPanel(){
  const body=text("div","site-v2-panel-body site-v2-installer-body");
  const fallbackContacts=contactRecords(draft).map(contact=>({
   value:contact.name,
   label:contact.name,
   description:contact.email,
   email:contact.email,
   phone:contact.phone
  }));
  let contactChoices=availableContactOptions.length?availableContactOptions:fallbackContacts;
  const company=createInfoGroup("organisation.svg","site-v2-installer-company-row");
  company.content.append(createInstallerLabel("Installer company"));
  let contactControl=null;
  company.content.append(
   editing
    ?selectControl({
     label:"Installer company",
     value:draft.installerId||draft.installerCompany,
     options:availableCompanyOptions.some(option=>option.value===(draft.installerId||draft.installerCompany))
      ?availableCompanyOptions
      :[{value:draft.installerId||draft.installerCompany,label:draft.installerCompany},...availableCompanyOptions],
     registerPanel,
     close,
     toggle,
     className:"site-v2-installer-select",
     onChange:value=>{
      const option=availableCompanyOptions.find(item=>item.value===value);
      draft.installerId=value;
      draft.installerCompany=option?.label||value;
      markDirty();
      if(onLoadContacts){
       void onLoadContacts(value).then(rows=>{
        availableContactOptions=normalizeSelectOptions(rows);
        contactChoices=availableContactOptions;
        const next=availableContactOptions[0]||null;
        draft.contactId=next?.value||"";
        draft.contactPerson=next?.label||"";
        draft.contactEmail=next?.email||next?.description||"";
        draft.contactPhone=next?.phone||"";
        contactControl?._wdSelectControl?.setOptions(availableContactOptions,{value:draft.contactId});
       });
      }
     }
    })
    :text("strong","site-v2-installer-company",draft.installerCompany,"Footnote/Emphasized")
  );

  const contact=createInfoGroup("user.svg","site-v2-installer-contact-row");
  contact.content.classList.add("site-v2-installer-contact-copy");
  contact.content.append(createInstallerLabel("Contact"));
  if(editing){
   const contactOptionsWithCurrent=contactChoices.some(option=>option.value===(draft.contactId||draft.contactPerson))
    ?contactChoices
    :[{value:draft.contactId||draft.contactPerson,label:draft.contactPerson||"Contact",description:draft.contactEmail||""},...contactChoices];
   const contactSelect=selectControl({
     label:"Contact",
     value:draft.contactId||draft.contactPerson,
     options:contactOptionsWithCurrent,
     registerPanel,
     close,
     toggle,
     className:"site-v2-installer-select",
     onChange:value=>{
      const selected=contactChoices.find(item=>item.value===value);
      draft.contactId=value;
      draft.contactPerson=selected?.label||value;
      draft.contactEmail=selected?.email||selected?.description||"";
      draft.contactPhone=selected?.phone||"";
      markDirty();
      render();
     }
    });
   contactSelect.style.width="100%";
   contactSelect.style.maxWidth="100%";
   contact.content.append(contactSelect);
   contactControl=contact.content.lastElementChild;
  }else{
   contact.content.append(text("strong","site-v2-installer-contact-name",draft.contactPerson,"Footnote/Emphasized"));
  }

  const methods=text("div","site-v2-installer-methods");
  methods.append(
   createContactMethod(draft.contactEmail,"Email"),
   createContactSeparator(),
   createContactMethod(draft.contactPhone,"Phone number")
  );
  contact.content.append(methods);
  body.append(company.group,contact.group);

  const alarmRow=text("div","site-v2-installer-alarm");
  const alarmLabel=text("span","site-v2-installer-alarm-label");
  alarmLabel.append(text("span","site-v2-installer-label","Alarm email","Footnote/Regular"));
  const info=text("button","site-v2-alarm-info wd-control-state");
  info.type="button";
  info.setAttribute("aria-label","About alarm emails");
  info.setAttribute("aria-haspopup","dialog");
  const infoGlyph=createMaskedIcon(assetURL("plants/detail/info2.svg"),"site-v2-alarm-info-glyph");
  infoGlyph.dataset.iconSource="info2";
  info.append(infoGlyph);
  let infoPanel=null;
  let infoCloseTimer=0;
  const cancelInfoClose=()=>{
   clearTimeout(infoCloseTimer);
   infoCloseTimer=0;
  };
  const closeInfo=()=>{
   cancelInfoClose();
   if(infoPanel?.isConnected)close?.();
   infoPanel=null;
   info.removeAttribute("aria-describedby");
  };
  const scheduleInfoClose=()=>{
   cancelInfoClose();
   infoCloseTimer=setTimeout(closeInfo,motionDuration("--wd-motion-panel-exit"));
  };
  const openInfo=()=>{
   cancelInfoClose();
   if(infoPanel?.isConnected||!registerPanel)return;
   const panel=text("div","popover site-v2-alarm-info-popover");
   const copy=text(
    "p",
    "site-v2-alarm-info-copy",
    "Alarm emails will be sent to the installer contact email when selected critical device alarms occur.",
    "Footnote/Regular"
   );
   panel.append(copy);
   panel.addEventListener("pointerenter",cancelInfoClose);
   panel.addEventListener("pointerleave",scheduleInfoClose);
   panel.addEventListener("focusin",cancelInfoClose);
   panel.addEventListener("focusout",event=>{
    if(!panel.contains(event.relatedTarget))scheduleInfoClose();
   });
   infoPanel=registerPanel(panel,info,{
    label:"Alarm email information",
    radius:14,
    width:360,
    align:"start"
   });
   const previousClose=infoPanel._onClose;
   infoPanel._onClose=()=>{
    try{previousClose?.();}
    finally{
     info.removeAttribute("aria-describedby");
     if(infoPanel===panel)infoPanel=null;
    }
   };
   info.setAttribute("aria-describedby",infoPanel.id);
  };
  info.addEventListener("pointerenter",openInfo);
  info.addEventListener("pointerleave",scheduleInfoClose);
  info.addEventListener("focus",openInfo);
  info.addEventListener("blur",event=>{
   if(infoPanel?.contains(event.relatedTarget))cancelInfoClose();
   else scheduleInfoClose();
  });
  alarmLabel.append(info);
  alarmRow.append(alarmLabel);
  const alarmSwitch=createToggleSwitch({
   label:"Alarm email",
   checked:Boolean(draft.alarmEmailNotification),
   disabled:!editing,
   className:"site-v2-alarm-switch",
   glass,
   onChange:value=>{
    draft.alarmEmailNotification=value;
    markDirty();
   }
  });
  toggleControls.push(alarmSwitch);
  alarmRow.append(alarmSwitch.element);
  body.append(alarmRow);
  return createPanel("Installer & support",body,{
   className:"site-v2-panel--installer",
   iconFile:"organisation.svg"
  });
 }

 function createPeoplePanel(){
  const body=text("div","site-v2-panel-body site-v2-account-list");
  const accounts=live
   ?draft.owners
   :[
     draft.owners[0],
     {
      id:"demo-installer-contact",
      name:draft.contactPerson||"Maria Hoffmann",
      initials:initialsFor(draft.contactPerson||"Maria Hoffmann"),
      email:draft.contactEmail||"service@installer.example",
      phone:draft.contactPhone||"+49 561 555 0125"
     },
     {
      id:"demo-site-manager",
      name:"Jonas Weber",
      initials:"JW",
      email:"jonas.weber@example.com",
      phone:"+49 561 555 0188"
     }
    ].filter(Boolean).filter((account,index,list)=>list.findIndex(item=>item.name===account.name)===index);
  if(live&&!accounts.length){
   body.append(text("p","site-v2-visitor-empty","No owner information is available.","Footnote/Regular"));
  }
  body.append(
   ...accounts.map(account=>ownerRow(account,{onOptions:openAccountOptions}))
  );
  const addAccount=createStandardButton({
   label:"Add account",
   iconOnly:true,
   className:"site-v2-add-account",
   icon:createMaskedIcon(assetURL("plants/plus.svg"),"site-v2-picture-icon")
  });
  if(!readOnly||onAddOwner){
   addAccount.addEventListener("click",()=>{
    if(!onAddOwner){
     toast?.("Adding an account is not connected in this preview.");
     return;
    }
    openAddOwnerDialog(accounts);
   });
   mountButton(addAccount);
  }
  return createPanel("Owner information",body,{
   className:"site-v2-panel--people",
   iconFile:"user.svg",
   action:(readOnly&&!onAddOwner)?null:addAccount
  });
 }

 function createPicturePanel(){
  const mediaBody=text("div","site-v2-media");
  const pictureRow=text("div","site-v2-picture-row");
  const pictures=(draft.pictures||[])
   .filter(picture=>picture?.url)
   .map((picture,index)=>({
    id:String(picture.id||picture.picId||""),
    url:String(picture.url||picture.picUrl||""),
    index
   }));
  if(!pictures.length&&draft.picture){
   pictures.push({id:"",url:String(draft.picture),index:0,legacy:true});
  }
  const openPreview=(index=0)=>createImagePreview({
   glass,
   title:"Plant picture",
   legacyClassPrefix:"site-v2-picture-preview",
   images:pictures.map((picture,pictureIndex)=>({
    ...picture,
    name:`Plant picture ${pictureIndex+1}`,
    alt:`Plant picture ${pictureIndex+1}`
   })),
   startIndex:index,
   previousLabel:"Previous picture",
   nextLabel:"Next picture",
   fallbackLabel:"Picture unavailable",
   ariaLabel:(pictureIndex,total)=>`Plant picture ${pictureIndex+1} of ${total}`
  });
  const createPictureItem=(picture,index)=>{
   const item=text("div","site-v2-picture-item wd-hover-reveal-host");
   item.dataset.pictureId=picture.id;
   const open=document.createElement("button");
   open.type="button";
   open.className="site-v2-picture-open wd-control-state";
   open.setAttribute("aria-label",`View plant picture ${index+1} of ${pictures.length}`);
   open.setAttribute("aria-haspopup","dialog");
   const image=document.createElement("img");
   image.src=picture.url;
   image.alt=`Plant picture ${index+1}`;
   image.className="site-v2-picture-image";
   image.loading="lazy";
   image.decoding="async";
   image.draggable=false;
   const fallback=text("span","site-v2-picture-fallback","Picture unavailable");
   fallback.hidden=true;
   image.addEventListener("error",()=>{
    image.hidden=true;
    fallback.hidden=false;
   });
   open.append(image,fallback);
   open.addEventListener("click",()=>openPreview(index));
   item.append(open);
   if(picture.id&&onRemovePicture){
    const remove=createStandardButton({
     label:`Delete plant picture ${index+1}`,
     iconOnly:true,
     className:"site-v2-picture-delete wd-hover-reveal",
     icon:createMaskedIcon(assetURL("plants/devices/actions/delete.svg"),"site-v2-picture-delete-icon")
    });
    remove.addEventListener("click",event=>{
     event.stopPropagation();
     createConfirmDialog({
      glass,
      title:"Delete this picture?",
      description:`Plant picture ${index+1} will be removed from this site.`,
      confirmLabel:"Delete picture",
      icon:createMaskedIcon(assetURL("plants/devices/actions/delete.svg"),"plants-device-action-icon"),
      onConfirm:()=>void Promise.resolve(onRemovePicture(picture.id))
       .then(()=>toast?.("Plant picture removed"))
       .catch(error=>toast?.(error?.message||"Picture could not be removed."))
     });
    });
    mountButton(remove);
    item.append(remove);
   }
   return item;
  };
  if(pictures.length===1){
   pictureRow.append(createPictureItem(pictures[0],0));
   pictureRow.classList.add("has-image","is-single-picture");
  }else if(pictures.length>1){
   const scrollHost=text("div","site-v2-picture-scroll-host");
   const viewport=text("div","site-v2-picture-scroll-viewport wd-scroll-feedback-viewport");
   viewport.tabIndex=0;
   viewport.setAttribute("aria-label","Plant pictures");
   const gallery=text("div","site-v2-picture-gallery is-multiple");
   const columns=[text("div","site-v2-picture-masonry-column"),text("div","site-v2-picture-masonry-column")];
   gallery.append(...columns);
   const pictureItems=pictures.map((picture,index)=>createPictureItem(picture,index));
   pictureItems.forEach((item,index)=>columns[index%2].append(item));
   viewport.append(gallery);
   scrollHost.append(viewport);
   mediaBody.append(scrollHost);
   let feedback=null;
   let masonryFrame=0;
   const syncMasonry=()=>{
    cancelAnimationFrame(masonryFrame);
    masonryFrame=requestAnimationFrame(()=>{
     const columnHeights=[0,0];
     for(const item of pictureItems){
      const columnIndex=columnHeights[0]<=columnHeights[1]?0:1;
      if(item.parentElement!==columns[columnIndex])columns[columnIndex].append(item);
      columnHeights[columnIndex]+=item.offsetHeight+12;
     }
     feedback?.sync();
    });
   };
   feedback=createScrollFeedback({
    host:scrollHost,
    viewport,
    content:gallery,
    elastic:false,
    railGutter:4,
    topInset:8,
    bottomInset:8,
    visibility:"hover"
   });
   scrollFeedbacks.push(feedback);
   if(typeof ResizeObserver!=="undefined"){
    const observer=new ResizeObserver(()=>{
     syncMasonry();
    });
    observer.observe(viewport);
    observer.observe(gallery);
    pictureItems.forEach(item=>observer.observe(item));
    pictureResizeObservers.push(observer);
   }
   syncMasonry();
   requestAnimationFrame(()=>feedback.sync());
  }else{
   pictureRow.append(text("span","site-v2-picture-empty","No plant picture"));
  }
  if(pictures.length<2)mediaBody.append(pictureRow);
  const fileInput=document.createElement("input");
  fileInput.type="file";
  fileInput.multiple=true;
  fileInput.accept="image/jpeg,image/png";
  fileInput.hidden=true;
  fileInput.className="site-v2-picture-file-input";
  mediaBody.append(fileInput);
  const pictureAction=createStandardButton({
   label:"Add picture",
   iconOnly:true,
   className:"site-v2-add-picture",
   icon:createMaskedIcon(assetURL("plants/plus.svg"),"site-v2-picture-icon")
  });
  const pictureActions=text("div","site-v2-panel-actions");
  const canAddPicture=!readOnly||Boolean(onAddPicture)||Boolean(onUploadPictures);
  if(canAddPicture){
   pictureAction.addEventListener("click",()=>{
    if(!pictureAction.disabled)fileInput.click();
   });
   fileInput.addEventListener("change",async()=>{
    const files=[...fileInput.files||[]];
    fileInput.value="";
    if(!files.length)return;
    const invalidType=files.filter(file=>!PLANT_PICTURE_TYPES.has(file.type));
    const oversized=files.filter(
     file=>PLANT_PICTURE_TYPES.has(file.type)&&file.size>=PLANT_PICTURE_MAX_BYTES
    );
    const valid=files.filter(
     file=>PLANT_PICTURE_TYPES.has(file.type)&&file.size<PLANT_PICTURE_MAX_BYTES
    );
    const uploadMessage=[
     invalidType.length?"Only JPEG and PNG pictures can be uploaded.":"",
     oversized.length?"Each picture must be smaller than 10MB.":""
    ].filter(Boolean).join(" ");
    if(uploadMessage)toast?.(uploadMessage);
    if(!valid.length)return;
    pictureAction.disabled=true;
    try{
     let urls;
     if(onUploadPictures){
      urls=await onUploadPictures(valid);
     }else if(!live){
      urls=valid.map(file=>{
       const url=URL.createObjectURL(file);
       objectUrls.add(url);
       return url;
      });
     }else{
      throw new Error("Picture upload is not connected.");
     }
     urls=(Array.isArray(urls)?urls:[urls]).filter(Boolean);
     if(!urls.length)throw new Error("No plant pictures were uploaded.");
     if(onAddPicture){
      await onAddPicture(urls);
     }else{
      const existingPictures=draft.pictures?.length
       ?draft.pictures
       :pictures.map(picture=>({id:picture.id,url:picture.url}));
      draft.pictures=[
       ...existingPictures,
       ...urls.map((url,index)=>({
        id:`local-picture-${Date.now()}-${index}`,
        url
       }))
      ];
      draft.picture=draft.picture||urls[0];
      render();
     }
     toast?.(urls.length===1?"Plant picture added":"Plant pictures added");
    }catch(error){
     toast?.(error?.message||"Plant pictures could not be uploaded.");
    }finally{
     pictureAction.disabled=false;
    }
   });
   mountButton(pictureAction);
  }
  pictureActions.append(pictureAction);
  return createPanel("Plant picture",mediaBody,{
   className:`site-v2-panel--media ${pictures.length?"has-picture":"is-empty-picture"}${pictures.length>1?" is-multiple-pictures":""}`,
   iconNode:pictureGlyph(),
   action:canAddPicture?pictureActions:null
  });
 }

 function createVisitorPanel(){
  const body=text("div","site-v2-panel-body site-v2-visitor-body");
  if(draft.visitors.length){
   const list=text("div","site-v2-visitor-list");
   for(const visitor of draft.visitors){
    const row=text("div","site-v2-visitor-row");
    row.append(text("span","site-v2-visitor-name",visitor.name||visitor.email||"Visitor","Footnote/Regular"));
    if(onUnbindVisitor){
     const remove=createStandardButton({
      label:`Remove ${visitor.name||visitor.email||"visitor"}`,
      iconOnly:true,
      className:"site-v2-visitor-remove",
      icon:createMaskedIcon(opaqueMaskURL("asset-70.svg"),"site-v2-owner-options-icon")
     });
     remove.addEventListener("click",async()=>{
      try{
       await onUnbindVisitor(visitor.id);
       openOperationSuccessDialog({
        title:"Visitor removed",
        description:`${visitor.name||visitor.email} no longer has access to this plant.`
       });
      }
      catch(error){toast?.(error?.message||"Visitor could not be removed.");}
     });
     mountButton(remove);
     row.append(remove);
    }
    list.append(row);
   }
   body.append(list);
  }else{
   body.append(text("p","site-v2-visitor-empty","No visitors have access to this plant.","Footnote/Regular"));
  }
  const addVisitor=createStandardButton({
   label:"Add visitor",
   iconOnly:true,
   className:"site-v2-add-visitor",
   icon:createMaskedIcon(assetURL("plants/plus.svg"),"site-v2-picture-icon")
  });
  if(!readOnly||onAddVisitor){
   addVisitor.addEventListener("click",()=>{
    if(!onAddVisitor){
     toast?.("Adding a visitor is not connected in this preview.");
     return;
    }
    openFormDialog({
     title:"Add visitor",
     submitLabel:"Add visitor",
     titleIcon:createDialogTitleIcon(opaqueMaskURL("teams.svg")),
     fields:[{name:"email",label:"Email",type:"email",required:true}],
     onSubmit:async values=>{
      await onAddVisitor(values.email);
      setTimeout(()=>openOperationSuccessDialog({
       title:"Visitor added",
       description:`${values.email} can now access this plant.`
      }),480);
     }
    });
   });
   mountButton(addVisitor);
  }
  return createPanel("Visitor access",body,{
   className:"site-v2-panel--visitors",
   iconFile:"teams.svg",
   action:(readOnly&&!onAddVisitor)?null:addVisitor
  });
 }

 function render(){
  close?.();
  releaseToggleControls();
  releaseButtonSurfaces();
  releaseScrollFeedbacks();
  releasePictureResizeObservers();
  mountButton(mapLocationButton);
  root.classList.toggle("is-editing",editing);
  root.classList.toggle("is-live",live);
  const lower=text("div","site-v2-grid");
  const leftColumn=text("div","site-v2-grid-column site-v2-grid-column--primary");
  const rightColumn=text("div","site-v2-grid-column site-v2-grid-column--secondary");
  leftColumn.append(createEnergyPanel(),createPeoplePanel(),createVisitorPanel());
  rightColumn.append(createInstallerPanel(),createPicturePanel());
  lower.append(leftColumn,rightColumn);
  const hero=createHero();
  hero.append(createMapInfo());
  root.replaceChildren(hero,lower);
 }

 render();
 return {
  element:root,
  hasUnsavedChanges:()=>editing&&dirty,
  discardChanges:cancelEditing,
  destroy(){
   releaseScrollFeedbacks();
   releasePictureResizeObservers();
   releaseToggleControls();
   releaseButtonSurfaces();
   releaseObjectUrls();
   map.destroy();
  }
 };
}
