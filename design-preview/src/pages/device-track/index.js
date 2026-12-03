import {createTextElement as text} from "../../foundations/dom.js";
import {createPageHeader} from "../../components/page-header.js";
import {createStandardButton} from "../../components/controls.js";
import {createMaskedIcon,opaqueMaskURL} from "../../components/icons.js";
import {createScrollFeedback} from "../../components/scroll-feedback.js";
import {createSearchField} from "../../components/search-surface.js";
import {createConnectionGlyph} from "../plants/connection-icon.js";

const CONNECTION_META=Object.freeze({
 online:{label:"Online",tone:"online"},
 offline:{label:"Offline",tone:"offline"},
 unreported:{label:"Unreported",tone:"unreported"}
});

async function copyText(value){
 try{
  if(navigator.clipboard?.writeText){
   await navigator.clipboard.writeText(value);
   return true;
  }
 }catch{
  // The selection fallback still works when clipboard permission is denied.
 }
 const field=document.createElement("textarea");
 const previousFocus=document.activeElement;
 field.value=value;
 field.setAttribute("readonly","");
 field.style.cssText="position:fixed;opacity:0;pointer-events:none;";
 document.body.append(field);
 field.select();
 let copied=false;
 try{
  copied=document.execCommand("copy");
 }catch{
  copied=false;
 }
 field.remove();
 previousFocus?.focus?.({preventScroll:true});
 return copied;
}

function connectionMeta(device){
 return CONNECTION_META[device.connection]||CONNECTION_META.unreported;
}

function field(label,value,className=""){
 const group=text("div",["device-track-field",className].filter(Boolean).join(" "));
 const valueNode=text("span","device-track-field-value",value||"--","Footnote/Regular");
 valueNode.title=value||"--";
 group.append(
  text("span","device-track-field-label",label,"Caption1/Regular"),
  valueNode
 );
 return group;
}

export function createDeviceTrackPage({
 glass,
 repository,
 toast=()=>{},
 onOpenPlant=()=>{},
 onAccessChange=()=>{}
}){
 const element=text("section","device-track-view");
 element.id="device-track-view";
 const inner=text("div","device-track-inner");
 const header=createPageHeader({
  breadcrumb:[{label:"Device track",current:true}],
  className:"device-track-header"
 });
 const scrollHost=text("div","device-track-scroll-host");
 const viewport=text("div","device-track-scroll");
 const content=text("div","device-track-content");
 viewport.append(content);
 scrollHost.append(viewport);
 inner.append(header.element,scrollHost);
 element.append(inner);

 const pageScroll=createScrollFeedback({
  host:scrollHost,
  viewport,
  content,
  visibility:"always",
  preserveBottomOnShrink:true,
  bottomInset:10
 });
 const pageButtons=new Set();
 let visible=false;
 let destroyed=false;
 let accessLoaded=false;
 let accessLoading=false;
 let canRead=true;
 let searchTimer=0;
 let loadingTimer=0;
 let requestController=null;
 let requestGeneration=0;
 let currentQuery="";
 let state="initial";
 let devices=[];
 let plantLanding="overview";
 let pendingScrollTop=0;

 function addPageButton(button){
  pageButtons.add(button);
  glass?.addSurface({host:button,radius:18});
  return button;
 }

 function clearPageButtons(){
  for(const button of pageButtons)glass?.removeSurface(button);
  pageButtons.clear();
 }

 function cancelSearch(){
  clearTimeout(searchTimer);
  clearTimeout(loadingTimer);
  searchTimer=0;
  loadingTimer=0;
  requestController?.abort();
  requestController=null;
  requestGeneration+=1;
 }

 function createSearch(){
  const lookup=text("section","device-track-lookup");
  const copy=text("div","device-track-lookup-copy");
  copy.append(
   text("h1","device-track-heading","Find a device","Title2/Emphasized")
  );
  const search=createSearchField({
   glass,
   role:"searchbox",
   scalable:true,
   placeholder:"Search for product or logger SN",
   label:"Search for product or logger serial number",
   className:"device-track-search"
  });
  const placeholder=search.input.placeholder;
  search.input.setAttribute("aria-controls","device-track-results");
  search.input.addEventListener("focus",()=>{
   search.input.placeholder="";
  });
  search.input.addEventListener("blur",()=>{
   if(!search.input.value.trim())search.input.placeholder=placeholder;
  });
  search.input.addEventListener("input",event=>scheduleSearch(event.currentTarget.value));
  // Some embedded and accessibility click paths deliver pointerdown but no
  // click. Complete the clear during pointer activation as well as click, and
  // stop the shared pointer handler so focus cannot hand back with a stale value.
  const clearFromControl=event=>{
   if(!event.target.closest(".wd-input-clear"))return;
   event.preventDefault();
   event.stopImmediatePropagation();
   cancelSearch();
   currentQuery="";
   devices=[];
   search.input.value="";
   search.input.dispatchEvent(new Event("input",{bubbles:true}));
   renderInitial();
   search.input.focus({preventScroll:true});
  };
  search.field.addEventListener("pointerdown",clearFromControl,true);
  search.field.addEventListener("click",clearFromControl,true);
  lookup.addEventListener("pointerdown",event=>{
   if(search.input.disabled||event.button!==0)return;
   if(event.target.closest(".wd-input-clear"))return;
   search.input.focus({preventScroll:true});
  });
  lookup.addEventListener("click",event=>{
   if(search.input.disabled||event.target.closest("button"))return;
   search.input.focus({preventScroll:true});
  });
  lookup.append(copy,search.field);
  return {lookup,search};
 }

 const {lookup,search}=createSearch();
 const results=text("div","device-track-results");
 results.id="device-track-results";
 results.setAttribute("role","region");
 results.setAttribute("aria-label","Device search results");
 const live=text("span","device-track-live");
 live.setAttribute("role","status");
 live.setAttribute("aria-live","polite");
 live.setAttribute("aria-atomic","true");
 content.append(lookup,results,live);

 function announce(message){
  live.textContent="";
  requestAnimationFrame(()=>{live.textContent=message;});
 }

 function renderState({
  kind,
  title,
  description,
  retry=null,
  icon=true
 }){
  state=kind;
  search.field.classList.remove("is-searching");
  search.input.removeAttribute("aria-busy");
  clearPageButtons();
  const node=text("div",`device-track-state device-track-state--${kind}`);
  if(icon){
   const mark=text("span","device-track-state-icon");
   mark.append(createMaskedIcon(
    opaqueMaskURL("device-track.svg"),
    "device-track-state-glyph"
   ));
   node.append(mark);
  }
  node.append(
   text("h2","device-track-state-title",title,"Headline/Regular"),
   text("p","device-track-state-copy",description,"Footnote/Regular")
  );
  if(retry){
   const button=addPageButton(createStandardButton({
    label:"Retry",
    className:"device-track-retry"
   }));
   button.addEventListener("click",retry);
   node.append(button);
  }
  results.hidden=false;
  results.replaceChildren(node);
  announce(`${title}. ${description}`);
  requestAnimationFrame(()=>pageScroll.sync());
 }

 function renderInitial(){
  state="initial";
  search.field.classList.remove("is-searching");
  search.input.removeAttribute("aria-busy");
  results.replaceChildren();
  results.hidden=true;
  requestAnimationFrame(()=>pageScroll.sync());
 }

 function renderSearching({hasResults=false}={}){
  state="loading";
  search.field.classList.add("is-searching");
  search.input.setAttribute("aria-busy","true");
  announce("Searching devices.");
  if(hasResults){
   results.hidden=false;
   results.setAttribute("aria-busy","true");
   return;
  }
  results.hidden=false;
  const node=text("div","device-track-state device-track-state--loading");
  const mark=text("span","device-track-loading-mark");
  mark.setAttribute("aria-hidden","true");
  node.append(
   mark,
   text("h2","device-track-state-title","Searching devices","Headline/Regular"),
   text("p","device-track-state-copy","Checking product and logger serial numbers.","Footnote/Regular")
  );
  results.replaceChildren(node);
 }

 function createConnectionBadge(device){
  if(!device.showConnection)return null;
  const meta=connectionMeta(device);
  const badge=text("span","device-track-connection");
  badge.dataset.status=meta.tone;
  const glyph=createConnectionGlyph(
   device.connection,
   {
    size:18,
    className:"device-track-connection-glyph",
    mutedOpacity:.55,
    animate:true
   }
  );
  badge.append(glyph,text("span","device-track-connection-label",meta.label,"Caption1/Emphasized"));
  return badge;
 }

 function createSerial(value,label){
  if(!value)return text("span","device-track-field-value","--","Footnote/Regular");
  const button=text("button","device-track-serial wd-control-state");
  button.type="button";
  button.title=`Copy ${label}: ${value}`;
  button.setAttribute("aria-label",`Copy ${label}: ${value}`);
  button.append(text("span","device-track-serial-value wd-control-state",value,"Footnote/Medium"));
  button.addEventListener("click",async()=>{
   const copied=await copyText(value);
   toast(copied?`${label} copied`:`Could not copy ${label.toLocaleLowerCase()}`);
  });
  return button;
 }

 function createPlantValue(device){
  if(!device.plantId){
   return text(
    "span",
    "device-track-field-value device-track-field-value--muted",
    "Not linked to any plant",
    "Footnote/Regular"
   );
  }
  if(device.belongsToAccount===false){
   return text(
    "span",
    "device-track-field-value",
    "Linked to an external plant",
    "Footnote/Regular"
   );
  }
  if(device.belongsToAccount===null){
   return text(
    "span",
    "device-track-field-value",
    "Plant relationship unavailable",
    "Footnote/Regular"
   );
  }
  if(!plantLanding){
   return text(
    "span",
    "device-track-field-value",
    device.plantName||"Linked plant",
    "Footnote/Regular"
   );
  }
  const button=text("button","device-track-plant-link wd-control-state");
  button.type="button";
  button.title=`Open ${device.plantName||"linked plant"}`;
  button.setAttribute("aria-label",`Open linked plant: ${device.plantName||"Unnamed plant"}`);
  button.append(
   text("span","device-track-plant-name wd-control-state",device.plantName||"Linked plant","Footnote/Regular"),
   createMaskedIcon(
    opaqueMaskURL("date-arrow-right.svg"),
    "device-track-plant-arrow"
   )
  );
  button.addEventListener("click",()=>onOpenPlant(device.plantId,{section:plantLanding}));
  return button;
 }

 function createDeviceCard(device){
  const card=text("article","device-track-card wd-discussion-card");
  card.setAttribute("role","listitem");
  card.dataset.productId=device.id;

  const head=text("header","device-track-card-head");
  const identity=text("div","device-track-card-identity");
  const connection=createConnectionBadge(device);
  if(connection)identity.append(connection,text("span","device-track-head-divider","|","Footnote/Regular"));
  const subtype=text("span","device-track-subtype",device.subtype||"Device","Footnote/Medium");
  subtype.title=device.subtype||"Device";
  identity.append(subtype);
  head.append(identity);

  const grid=text("div","device-track-card-grid");
  const productSn=field("Product SN","");
  productSn.querySelector(".device-track-field-value")?.remove();
  productSn.append(createSerial(device.productSn,"Product SN"));
  const loggerSn=field("Logger SN","");
  loggerSn.querySelector(".device-track-field-value")?.remove();
  loggerSn.append(createSerial(device.loggerSn,"Logger SN"));
  grid.append(
   productSn,
   field("Firmware version",device.firmware),
   field("Model",device.model),
   loggerSn,
   field("Hardware version",device.hardware),
   field("Related plant","")
  );
  const plantField=grid.lastElementChild;
  plantField.querySelector(".device-track-field-value")?.remove();
  plantField.append(createPlantValue(device));
  card.append(head,grid);
  return card;
 }

 function renderDevices(nextDevices,{animate=true}={}){
  state="results";
  devices=[...nextDevices];
  search.field.classList.remove("is-searching");
  search.input.removeAttribute("aria-busy");
  results.removeAttribute("aria-busy");
  results.hidden=false;
  clearPageButtons();
  if(!devices.length){
   renderState({
    kind:"empty",
    title:"No matching devices",
    description:`No product or logger serial number matched “${currentQuery}”.\nCheck the SN and try again.`,
    icon:true
   });
   announce(`No devices found for ${currentQuery}.`);
   return;
  }
  const list=text("div","device-track-card-list");
  list.setAttribute("role","list");
  list.setAttribute("aria-label","Matching devices");
  for(const device of devices)list.append(createDeviceCard(device));
  results.replaceChildren(list);
  announce(`${devices.length} ${devices.length===1?"device":"devices"} found.`);
  if(animate&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
   list.animate(
    [{opacity:0,translate:"0 5px"},{opacity:1,translate:"0 0"}],
    {duration:220,easing:"cubic-bezier(.4,0,.2,1)"}
   ).finished.catch(()=>{});
  }
  requestAnimationFrame(()=>pageScroll.sync());
 }

 function renderError(message){
  state="error";
  search.field.classList.remove("is-searching");
  search.input.removeAttribute("aria-busy");
  renderState({
   kind:"error",
   title:"Device search unavailable",
   description:`${message||"The device records could not be loaded."} Check the connection and try again.`,
   retry:()=>runSearch(currentQuery,{force:true})
  });
 }

 async function runSearch(query,{force=false}={}){
  const keyword=String(query||"").trim();
  if(!canRead)return;
  if(!accessLoaded)return;
  if(!keyword){
   cancelSearch();
   currentQuery="";
   devices=[];
   renderInitial();
   return;
  }
  if(!force&&keyword===currentQuery&&state==="results")return;
  currentQuery=keyword;
  const generation=++requestGeneration;
  requestController?.abort();
  requestController=new AbortController();
  clearTimeout(loadingTimer);
  loadingTimer=setTimeout(()=>{
   if(generation===requestGeneration&&visible)renderSearching({hasResults:state==="results"});
  },140);
  try{
   const nextDevices=await repository.search(keyword,{
    signal:requestController.signal
   });
   if(generation!==requestGeneration||!visible)return;
   clearTimeout(loadingTimer);
   renderDevices(nextDevices);
  }catch(error){
   if(generation!==requestGeneration||error?.kind==="abort"||error?.name==="AbortError")return;
   clearTimeout(loadingTimer);
   renderError(error?.message);
  }finally{
   if(generation===requestGeneration)requestController=null;
  }
 }

 function scheduleSearch(value){
  clearTimeout(searchTimer);
  const keyword=String(value||"").trim();
  if(!keyword){
   cancelSearch();
   currentQuery="";
   devices=[];
   renderInitial();
   search.input.focus({preventScroll:true});
   return;
  }
  if(!accessLoaded)return;
  searchTimer=setTimeout(()=>void runSearch(keyword),300);
 }

 async function loadAccess(){
  if(accessLoaded||accessLoading||destroyed)return;
  accessLoading=true;
  try{
   const access=await repository.getAccess();
   canRead=access?.canRead!==false;
   plantLanding=access?.plantLanding??null;
   accessLoaded=true;
   onAccessChange(access);
  }catch(error){
   accessLoaded=false;
   canRead=false;
   search.input.disabled=true;
   search.field.classList.remove("is-searching");
   renderState({
    kind:"access-error",
    title:"Access check unavailable",
    description:`${error?.message||"Device permissions could not be loaded."} Check the connection and try again.`,
    retry:()=>{
     search.input.disabled=false;
     accessLoaded=false;
     void loadAccess();
    },
    icon:true
   });
   return;
  }finally{
   accessLoading=false;
  }
  if(!canRead){
   search.input.value="";
   search.input.dispatchEvent(new Event("input",{bubbles:true}));
   search.input.disabled=true;
   renderState({
    kind:"denied",
    title:"Access restricted",
    description:"Your account can open Device track but does not have permission to search device records.",
    icon:true
   });
   return;
  }
  search.input.disabled=false;
  if(search.input.value.trim())void runSearch(search.input.value,{force:true});
  else renderInitial();
 }

 function show(){
  visible=true;
  if(document.activeElement===search.input){
   search.input.blur();
  }
  requestAnimationFrame(()=>pageScroll.sync());
  void loadAccess();
  if(accessLoaded&&canRead&&search.input.value.trim()&&state!=="results"){
   void runSearch(search.input.value,{force:true});
  }
 }

 function hide(){
  visible=false;
  if(document.activeElement===search.input)search.input.blur();
  cancelSearch();
 }

 function snapshot(){
  return {
   scrollTop:viewport.scrollTop,
   query:search.input.value
  };
 }

 function restore(value={}){
  pendingScrollTop=Number(value?.scrollTop)||0;
  if(typeof value?.query==="string"&&value.query!==search.input.value){
   search.input.value=value.query;
   search.input.dispatchEvent(new Event("input",{bubbles:true}));
  }
  requestAnimationFrame(()=>{
   viewport.scrollTop=pendingScrollTop;
   pageScroll.sync();
  });
 }

 function destroy(){
  destroyed=true;
  cancelSearch();
  clearPageButtons();
  pageScroll.destroy();
  glass?.removeSurface(search.field);
  element.remove();
 }

 renderInitial();
 return {
  element,
  show,
  hide,
  snapshot,
  restore,
  destroy,
  isVisible:()=>visible
 };
}
