import {createTextElement as text} from "../../foundations/dom.js";
import {formatAbsoluteDate,formatClockTime} from "../../foundations/time.js";
import {assetURL,createMaskedIcon,opaqueMaskURL} from "../../components/icons.js";
import {createSelectControl} from "../../components/select-control.js";
import {bindDisclosure} from "../../components/disclosure.js";
import {createScrollFeedback} from "../../components/scroll-feedback.js";
import {createStandardButton} from "../../components/controls.js";
import {
 FAULT_STATUS_META,
 FAULT_SYSTEM_META,
 FAULT_TYPE_META,
 eventMonthKey,
 faultEventsForPlant,
 groupClosedFaultEvents
} from "./fault-data.js";
import {createFaultCodeBadge} from "./fault-code-badge.js";

const MONTH_NAMES=[
 "Jan","Feb","Mar","Apr","May","Jun",
 "Jul","Aug","Sep","Oct","Nov","Dec"
];

function icon(name,className){
 return createMaskedIcon(opaqueMaskURL(name),className);
}

function solidCheckIcon(className){
 return createMaskedIcon(opaqueMaskURL("icons/settings/check-circle.svg"),className);
}

function absoluteDateTime(value,{compact=false,timeZone}={}){
 if(!value)return text("span","fault-warning-time is-empty","Not ended","Caption1/Regular");
 const date=new Date(value);
 const label=`${formatAbsoluteDate(date,{timeZone})} ${formatClockTime(date,{seconds:!compact,timeZone})}`;
 const node=text("time","fault-warning-time",label,"Caption1/Regular");
 node.dateTime=date.toISOString();
 node.title=label;
 return node;
}

function sameDay(left,right,timeZone){
 const start=new Date(left);
 const end=new Date(right);
 return formatAbsoluteDate(start,{timeZone})===formatAbsoluteDate(end,{timeZone});
}

function eventEndTime(event,{timeZone}={}){
 if(sameDay(event.startedAt,event.endedAt,timeZone)){
  const date=new Date(event.endedAt);
  const node=text("time","fault-warning-time",formatClockTime(date,{seconds:false,timeZone}),"Caption1/Regular");
  node.dateTime=date.toISOString();
  node.title=`${formatAbsoluteDate(date,{timeZone})} ${formatClockTime(date,{timeZone})}`;
  return node;
 }
 return absoluteDateTime(event.endedAt,{compact:true,timeZone});
}

function monthLabel(key){
 const [year,month]=key.split("-").map(Number);
 return `${MONTH_NAMES[Math.max(0,Math.min(11,month-1))]} ${year}`;
}

function typeBadge(event){
 const meta=FAULT_TYPE_META[event.type];
 const badge=text("span",`fault-warning-type is-${meta.tone}`);
 badge.append(
  icon("asset-64.svg","fault-warning-type-icon"),
  text("span","fault-warning-type-label",meta.label,"Caption1/Emphasized")
 );
 return badge;
}

function statusBadge(event){
 const status=FAULT_STATUS_META[event.status];
 const type=FAULT_TYPE_META[event.type];
 const badge=text("span",`fault-warning-status is-${event.status} is-${type.tone}`);
 if(event.status==="ongoing"){
  const indicator=text("span","fault-warning-status-indicator");
  indicator.classList.add("is-live");
  for(let index=0;index<3;index+=1)indicator.append(text("span","fault-warning-status-bar"));
  badge.append(indicator);
 }
 badge.append(text("span","fault-warning-status-label",status.label,"Caption1/Medium"));
 return badge;
}

function systemLabel(event){
 return `${event.systemName} · ${event.systemKind}`;
}

function createEventButton(event,onSelect,{timeZone}={}){
 const button=text("button","fault-warning-event wd-control-state");
 button.type="button";
 button.dataset.eventId=event.eventId;
 button.dataset.faultType=event.type;
 button.dataset.status=event.status;
 button.setAttribute("aria-label",`${FAULT_TYPE_META[event.type].label} ${event.code}: ${event.title}`);

 const copy=text("span","fault-warning-event-copy");
 const titleLine=text("span","fault-warning-event-title-line");
 titleLine.append(
  text("span","fault-warning-event-title",event.title),
  createFaultCodeBadge(event)
 );
 const device=text("span","fault-warning-event-device");
 device.append(
  createMaskedIcon(opaqueMaskURL("plants/icons/device.svg"),"fault-warning-inline-icon"),
  text("span","fault-warning-event-device-copy",`${event.systemName} ${event.deviceSerial}`,"Caption1/Regular")
 );
 const time=text("span","fault-warning-event-time");
 time.append(
  createMaskedIcon(opaqueMaskURL("asset-52.svg"),"fault-warning-inline-icon"),
  absoluteDateTime(event.startedAt,{compact:true,timeZone})
 );
 if(event.status==="closed"){
  time.append(
   text("span","fault-warning-event-time-separator","–","Caption1/Regular"),
   eventEndTime(event,{timeZone})
  );
 }
 copy.append(titleLine,device,time);

 button.append(copy);
 button.addEventListener("click",()=>onSelect?.(event.eventId));
 return button;
}

function createMonthGroup(group,onSelect,{
 expanded=false,
 onToggle,
  onPrefetch,
 timeZone,
 loaded=true,
 loading=false,
 items=group.items,
 recordCount=items.length,
 error=null,
 deferItems=false
}={}){
 let currentItems=items;
 let currentLoaded=loaded;
 let currentLoading=loading;
 let currentError=error;
 const section=text("section","fault-warning-month fault-warning-event-card wd-discussion-card");
 const headingId=`fault-month-${group.key}`;
 const contentId=`fault-month-content-${group.key}`;
 const heading=text("button","fault-warning-month-toggle wd-control-state");
 heading.type="button";
 heading.id=headingId;
 heading.setAttribute("aria-controls",contentId);
 heading.setAttribute("aria-expanded",String(expanded));
 const copy=text("span","fault-warning-month-copy");
 copy.append(
  text("span","fault-warning-month-label",monthLabel(group.key),"Footnote/Emphasized"),
  text("span","fault-warning-month-count",`${recordCount} ${recordCount===1?"record":"records"}`,"Caption1/Regular")
 );
 const chevron=icon("asset-14.svg","fault-warning-month-chevron wd-disclosure-glyph");
 heading.append(copy,chevron);

 const content=text("div","fault-warning-month-events");
 content.id=contentId;
 content.hidden=!expanded;
 content.inert=!expanded;
 let rendered=false;
 const renderItems=()=>{
  if(rendered)return;
  rendered=true;
  if(currentLoading){
   return;
  }
  if(currentError){
   content.append(text("p","fault-warning-month-state is-error",currentError,"Footnote/Regular"));
   return;
  }
  if(!currentLoaded){
   content.append(text("p","fault-warning-month-state","Expand again to load this month.","Footnote/Regular"));
   return;
  }
  const fragment=document.createDocumentFragment();
  for(const event of currentItems){
   fragment.append(createEventButton(event,onSelect,{timeZone}));
  }
  content.append(fragment);
 };
 if(expanded||!deferItems)renderItems();
 heading.addEventListener("click",()=>{
  const expanding=heading.getAttribute("aria-expanded")!=="true";
  if(expanding)renderItems();
  onToggle?.(group.key,expanding);
 });
  const cleanup=bindDisclosure(heading,content,{
   animateHeight:!(deferItems&&recordCount>20)
  });
  let prefetchTimer=0;
  if(deferItems&&!currentLoaded){
   heading.addEventListener("pointerenter",()=>{
    clearTimeout(prefetchTimer);
    prefetchTimer=setTimeout(()=>onPrefetch?.(group.key),80);
   });
   heading.addEventListener("pointerdown",()=>onPrefetch?.(group.key),{passive:true});
   heading.addEventListener("pointerleave",()=>clearTimeout(prefetchTimer));
   heading.addEventListener("focus",()=>onPrefetch?.(group.key));
  }
 section.append(heading,content);
  return {
   element:section,
   cleanup(){
    clearTimeout(prefetchTimer);
    cleanup();
   },
   update(next={}){
    if("items" in next)currentItems=next.items||[];
    if("loaded" in next)currentLoaded=Boolean(next.loaded);
    if("loading" in next)currentLoading=Boolean(next.loading);
    if("error" in next)currentError=next.error||null;
    heading.setAttribute("aria-busy",String(currentLoading));
    rendered=false;
    content.replaceChildren();
    if(
      currentLoading||
      currentError||
      heading.getAttribute("aria-expanded")==="true"||
      !deferItems
    )renderItems();
   }
  };
}

function createEmptyState(message,{title="No events found"}={}){
 const empty=text("div","fault-warning-empty");
 const copy=text("p","fault-warning-empty-copy","","Footnote/Regular");
 if(message instanceof Node)copy.append(message);
 else copy.textContent=message;
 empty.append(
  icon("asset-64.svg","fault-warning-empty-icon"),
  text("p","fault-warning-empty-title",title,"Title3/Emphasized"),
  copy
 );
 return empty;
}

function createLoadState({kind="loading",message="",onRetry=null}){
 const state=text("div","fault-warning-empty fault-warning-load-state");
 state.dataset.state=kind;
 state.setAttribute("role",kind==="error"?"alert":"status");
 state.append(
  icon(kind==="error"?"asset-64.svg":"asset-52.svg","fault-warning-empty-icon"),
  text(
   "p",
   "fault-warning-empty-title",
   kind==="error"?"Fault history unavailable":"Loading fault history",
   "Footnote/Emphasized"
  ),
  text(
   "p",
   "fault-warning-empty-copy",
   message||(kind==="error"
    ?"The test API could not return this plant's fault history."
    :"Fetching ongoing faults and closed history."),
   "Footnote/Regular"
  )
 );
 if(kind==="error"&&onRetry){
  const retry=createStandardButton({
   label:"Retry",
   variant:"neutral",
   className:"fault-warning-retry"
  });
  retry.addEventListener("click",onRetry);
  state.append(retry);
 }
 return state;
}

function createDetailField(label,value,{className="",iconFile=""}={}){
 const field=text("div",`fault-warning-detail-field ${className}`.trim());
 const term=text("dt","fault-warning-detail-label");
 if(iconFile)term.append(createMaskedIcon(opaqueMaskURL(iconFile),"fault-warning-field-icon"));
 term.append(text("span",undefined,label,"Caption2/Emphasized"));
 const description=text("dd","fault-warning-detail-value");
 if(value instanceof Node)description.append(value);
 else description.textContent=value;
 field.append(term,description);
 return field;
}

function createEventDetail(event,{timeZone,noOngoing=false}={}){
 if(!event){
  const noOngoingCopy=document.createDocumentFragment();
  noOngoingCopy.append(
   "No active fault or warning is currently ongoing.",
   document.createElement("br"),
   "Open a closed month to inspect its history."
  );
  return noOngoing
   ?createEmptyState(
    noOngoingCopy,
    {title:"No ongoing faults"}
   )
   :createEmptyState("Choose a fault or warning from the list to inspect its event details.");
 }
 const article=text("article","fault-warning-detail wd-discussion-card");
 article.dataset.eventId=event.eventId;

 const header=text("header","fault-warning-detail-header");
 const heading=text("div","fault-warning-detail-heading");
 const titleBlock=text("div","fault-warning-detail-title-block");
 titleBlock.append(text("p","fault-warning-detail-title",event.title,"Subheadline/Emphasized"));
 if(event.summary){
  titleBlock.append(text("p","fault-warning-detail-summary",event.summary,"Subheadline/Regular"));
 }
 heading.append(
  text("h2","fault-warning-detail-event-number",`Event ${event.code}`,"Title2/Emphasized"),
  titleBlock
 );
 header.append(heading);

 const deviceValue=text("div","fault-warning-device-value");
 deviceValue.append(text("span","fault-warning-device-name",`${event.systemName} | ${event.deviceSerial}`,"Footnote/Medium"));
 const fields=text("dl","fault-warning-detail-fields");
 fields.append(
  createDetailField("Device",deviceValue,{className:"fault-warning-field--device",iconFile:"plants/icons/device.svg"}),
  createDetailField("Event type",typeBadge(event),{iconFile:"asset-64.svg"}),
  createDetailField("Status",statusBadge(event),{iconFile:"plants/icons/status.svg"}),
  createDetailField("Started",absoluteDateTime(event.startedAt,{timeZone}),{iconFile:"asset-52.svg"}),
  createDetailField("Ended",absoluteDateTime(event.endedAt,{timeZone}),{iconFile:"asset-52.svg"})
 );

 const explanation=text("section","fault-warning-detail-section");
 const explanationTitle=text("h3","fault-warning-detail-section-title");
 explanationTitle.append(
  createMaskedIcon(opaqueMaskURL("plants/detail/info2.svg"),"fault-warning-section-icon"),
  text("span",undefined,"Explanation","Caption1/Emphasized")
 );
 explanation.append(
  explanationTitle,
  text("p","fault-warning-detail-copy",event.explanation,"Footnote/Regular")
 );

 const measures=text("section","fault-warning-detail-section");
 const measuresTitle=text("h3","fault-warning-detail-section-title");
 measuresTitle.append(
  solidCheckIcon("fault-warning-section-icon"),
  text("span",undefined,"Corrective measures","Caption1/Emphasized")
 );
 measures.append(measuresTitle);
 const list=text("ol","fault-warning-measures");
 for(const measure of event.correctiveMeasures){
  list.append(text("li","fault-warning-measure",measure,"Footnote/Regular"));
 }
 measures.append(list);
 article.append(header,fields,explanation,measures);
 return article;
}

export function createPlantFaults({
 plant,
 timeZone=plant?.timezone||"UTC",
 presentation="page",
 initialEvents=null,
 initialEventId=null,
 systemOptions=null,
 loadEvents=null,
 loadMonth=null,
 glass=null,
 registerPanel,
 close,
 toggle
}={}){
 const systemOrder=["inverter","bms","heater"];
 let events=Array.isArray(initialEvents)?initialEvents:[];
 let loadState=typeof loadEvents==="function"?"loading":"ready";
 let loadError=null;
 let disposed=false;
 let requestToken=0;
 let closedMonthIndex=[];
 const loadedClosedMonths=new Map();
 const loadingClosedMonths=new Set();
 const closedMonthErrors=new Map();
 const monthRequestTokens=new Map();
 let loadStateButton=null;
 const inferredSystems=systemOrder
  .filter(id=>events.some(event=>event.systemId===id))
  .map(id=>({
   value:id,
   label:`${FAULT_SYSTEM_META[id].name} · ${FAULT_SYSTEM_META[id].kind}`
  }));
 const systems=Array.isArray(systemOptions)&&systemOptions.length
  ?[...systemOptions]
  :[...inferredSystems];
 if(!loadEvents&&!Array.isArray(initialEvents)){
  events=faultEventsForPlant(plant,{timeZone});
 }
 if(!systems.length&&!loadEvents){
  const localSystems=systemOrder.filter(id=>events.some(event=>event.systemId===id));
  systems.push(...localSystems.map(id=>({
   value:id,
   label:`${FAULT_SYSTEM_META[id].name} · ${FAULT_SYSTEM_META[id].kind}`
  })));
 }
 const root=text("section","fault-warning-view");
 root.classList.toggle("is-dialog",presentation==="dialog");
 root.setAttribute("aria-label","Fault & warning history");

 const header=text("header","fault-warning-page-header");
 const pageTitle=text("div","fault-warning-page-title");
 pageTitle.append(text("h1","fault-warning-title","Fault & warning","Title2/Emphasized"));
 header.append(pageTitle);

 const workspace=text("div","fault-warning-workspace");
 const listPane=text("aside","fault-warning-list-pane");
 listPane.setAttribute("aria-label","Fault and warning events");

 const filterOptions=[
  {value:"all",label:"All systems"},
  ...systems
 ];
 let selectedSystem="all";
 const systemFilter=createSelectControl({
  label:"System",
  value:selectedSystem,
  options:filterOptions,
  variant:"adaptive",
  className:"fault-warning-system-filter",
  menuWidth:()=>Math.round(systemFilter.element.getBoundingClientRect().width),
  align:"start",
  alignOffset:0,
  registerPanel,
  close,
  toggle,
  onChange:value=>{
   selectedSystem=value;
   if(loadEvents){
    void load({revealSelectedMonth:true});
   }else{
    syncVisibleEvents({resetSelection:true,revealSelectedMonth:true});
   }
  }
 });
 const filterBlock=text("div","fault-warning-filter");
 filterBlock.append(systemFilter.element);

 const listBody=text("div","fault-warning-list-body");
 const listViewport=text("div","fault-warning-list-viewport");
 listViewport.tabIndex=0;
 const listContent=text("div","fault-warning-list-content");
 listViewport.append(listContent);
 listBody.append(listViewport);
 listPane.append(filterBlock,listBody);

 const detailPane=text("div","fault-warning-detail-pane");
 const detailBody=text("div","fault-warning-detail-body");
 const detailViewport=text("div","fault-warning-detail-viewport");
 detailViewport.tabIndex=0;
 const detailContent=text("div","fault-warning-detail-content");
 detailViewport.append(detailContent);
 detailBody.append(detailViewport);
 detailPane.append(detailBody);
 workspace.append(listPane,detailPane);
 root.append(...(presentation==="dialog"?[workspace]:[header,workspace]));

 const listScroll=createScrollFeedback({
  host:listBody,
  viewport:listViewport,
  content:listContent,
  elastic:true,
  preserveBottomOnShrink:true,
  bottomInset:presentation==="dialog"?0:10,
  ...(presentation==="dialog"?{railGutter:4}:{})
 });
 const detailScroll=createScrollFeedback({
  host:detailBody,
  viewport:detailViewport,
  content:detailContent,
  elastic:false,
  bottomInset:presentation==="dialog"?0:10,
  ...(presentation==="dialog"?{railGutter:4}:{})
 });

 const preferredEventId=initialEventId?String(initialEventId):null;
 let preferredEventPending=Boolean(preferredEventId);
 let selectedEventId=preferredEventId;
 let disclosureCleanups=[];
 const expandedMonths=new Set();
 const monthViews=new Map();

 function clearLoadStateButton(){
  if(!loadStateButton)return;
  glass?.removeSurface(loadStateButton);
  loadStateButton=null;
 }

 function mountLoadState(){
  const state=createLoadState({
   kind:loadState,
   message:loadError?.message||"",
   onRetry:loadState==="error"?load:null
  });
  loadStateButton=state.querySelector(".fault-warning-retry");
  if(loadStateButton)glass?.addSurface({host:loadStateButton,radius:18});
  return state;
 }

 function filteredEvents(){
  return selectedSystem==="all"
   ?events
   :events.filter(event=>event.systemId===selectedSystem);
 }

 function setSelectedEvent(eventId,{focus=false,revealDetail=false}={}){
  selectedEventId=eventId;
  for(const button of listContent.querySelectorAll(".fault-warning-event")){
   const active=button.dataset.eventId===eventId;
   button.classList.toggle("is-selected",active);
   button.setAttribute("aria-current",active?"true":"false");
   if(active&&focus)button.focus({preventScroll:true});
  }
  const event=events.find(item=>item.eventId===eventId)||null;
  const hasOngoing=filteredEvents().some(item=>item.status==="ongoing");
  detailContent.replaceChildren(createEventDetail(event,{timeZone,noOngoing:!hasOngoing}));
  detailViewport.scrollTop=0;
  detailScroll.sync();
  if(revealDetail&&window.matchMedia("(max-width:900px)").matches){
   const behavior=window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth";
   requestAnimationFrame(()=>detailPane.scrollIntoView({behavior,block:"start",inline:"nearest"}));
  }
 }

 function renderList(nextEvents){
  for(const cleanup of disclosureCleanups)cleanup();
  disclosureCleanups=[];
 monthViews.clear();
  listContent.replaceChildren();
  const ongoing=nextEvents.filter(event=>event.status==="ongoing");
  const closed=nextEvents.filter(event=>event.status==="closed");
  const loadedGroups=groupClosedFaultEvents(closed,{timeZone});
  const loadedByMonth=new Map(loadedGroups.map(group=>[group.key,group.items]));
  const closedGroups=closedMonthIndex.length
   ?closedMonthIndex.map(month=>({
    key:month.month,
    items:loadedByMonth.get(month.month)||[],
    recordCount:month.recordCount,
    loaded:loadedClosedMonths.has(month.month),
    loading:loadingClosedMonths.has(month.month),
    error:closedMonthErrors.get(month.month)||null
   }))
   :loadedGroups;

  if(ongoing.length){
   const group=text("section","fault-warning-group is-ongoing");
   const heading=text("h2","fault-warning-group-title");
   const label=text("span","fault-warning-group-label");
   label.append(
    icon("asset-64.svg","fault-warning-group-icon"),
    text("span",undefined,"Ongoing","Caption1/Emphasized")
   );
   heading.append(label);
   group.append(heading);
   const eventCard=text("div","fault-warning-event-card wd-discussion-card");
   for(const event of ongoing)eventCard.append(createEventButton(event,id=>setSelectedEvent(id,{revealDetail:true}),{timeZone}));
   group.append(eventCard);
   listContent.append(group);
  }

  if(closedGroups.length){
   const group=text("section","fault-warning-group is-closed");
   group.append(text("h2","fault-warning-group-title",undefined,"Caption1/Emphasized"));
   const closedLabel=text("span","fault-warning-group-label");
   closedLabel.append(
    solidCheckIcon("fault-warning-group-icon"),
    text("span",undefined,"Closed","Caption1/Emphasized")
   );
   group.querySelector(".fault-warning-group-title").append(closedLabel);
   for(const month of closedGroups){
    const disclosure=createMonthGroup(month,id=>setSelectedEvent(id,{revealDetail:true}),{
     expanded:expandedMonths.has(month.key),
     timeZone,
     recordCount:month.recordCount??month.items.length,
     loaded:month.loaded??true,
     loading:Boolean(month.loading),
     error:month.error,
     deferItems:Boolean(loadMonth),
     onToggle:(key,expanded)=>{
      if(expanded)expandedMonths.add(key);
      else expandedMonths.delete(key);
      if(expanded)void ensureMonthLoaded(key);
     },
     onPrefetch:key=>void ensureMonthLoaded(key)
    });
    disclosureCleanups.push(disclosure.cleanup);
    monthViews.set(month.key,disclosure);
    group.append(disclosure.element);
   }
   listContent.append(group);
  }

  if(!nextEvents.length&&!closedGroups.length){
   listContent.append(createEmptyState("No fault or warning history is available for the selected system."));
  }
  listViewport.scrollTop=0;
  requestAnimationFrame(()=>listScroll.sync());
 }

 function syncVisibleEvents({resetSelection=false,revealSelectedMonth=false}={}){
  if(loadState!=="ready"){
   clearLoadStateButton();
   listContent.replaceChildren(mountLoadState());
   if(!preferredEventPending)selectedEventId=null;
   detailContent.replaceChildren();
   listViewport.scrollTop=0;
   detailViewport.scrollTop=0;
   requestAnimationFrame(()=>{
    listScroll.sync();
    detailScroll.sync();
   });
   return;
  }
  clearLoadStateButton();
  const visible=filteredEvents();
  const visibleIds=new Set(visible.map(event=>event.eventId));
  const keepPreferred=preferredEventPending&&visibleIds.has(selectedEventId);
  if((resetSelection&&!keepPreferred)||!visibleIds.has(selectedEventId)){
   selectedEventId=visible.find(event=>event.status==="ongoing")?.eventId||null;
  }
  preferredEventPending=false;
  const selectedEvent=visible.find(event=>event.eventId===selectedEventId);
  if(revealSelectedMonth&&selectedEvent?.status==="closed")expandedMonths.add(eventMonthKey(selectedEvent,{timeZone}));
  const eligibleMonths=new Set(groupClosedFaultEvents(
   visible.filter(event=>event.status==="closed"),
   {timeZone}
  ).map(group=>group.key));
  for(const key of [...expandedMonths]){
   if(!eligibleMonths.has(key))expandedMonths.delete(key);
  }
  renderList(visible);
  setSelectedEvent(selectedEventId);
 }

 async function ensureMonthLoaded(key){
  if(
   !loadMonth||
   !closedMonthIndex.some(month=>month.month===key)||
   loadedClosedMonths.has(key)||
   loadingClosedMonths.has(key)
  )return;
  const request=requestToken;
  const requestedSystem=selectedSystem;
  const monthRequest=(monthRequestTokens.get(key)||0)+1;
  monthRequestTokens.set(key,monthRequest);
  loadingClosedMonths.add(key);
  closedMonthErrors.delete(key);
  monthViews.get(key)?.update({loading:true,error:null});
  try{
   const rows=await loadMonth(key,{
    subSysId:requestedSystem==="all"?null:requestedSystem
   });
   if(
    disposed||
    request!==requestToken||
    selectedSystem!==requestedSystem||
    monthRequestTokens.get(key)!==monthRequest
   )return;
   const next=Array.isArray(rows)?rows:[];
   const existing=new Set(events.map(event=>event.eventId));
   events=[...events,...next.filter(event=>!existing.has(event.eventId))];
   loadedClosedMonths.set(key,true);
   monthViews.get(key)?.update({
    items:events.filter(event=>event.status==="closed"&&eventMonthKey(event,{timeZone})===key),
    loaded:true,
    loading:false,
    error:null
   });
  }catch(error){
   if(
    disposed||
    request!==requestToken||
    selectedSystem!==requestedSystem||
    monthRequestTokens.get(key)!==monthRequest
   )return;
   closedMonthErrors.set(
    key,
    error instanceof Error?error.message:"Could not load this month."
   );
   monthViews.get(key)?.update({
    loading:false,
    error:closedMonthErrors.get(key)
   });
  }finally{
   if(
    disposed||
    request!==requestToken||
    selectedSystem!==requestedSystem||
    monthRequestTokens.get(key)!==monthRequest
   )return;
   monthRequestTokens.delete(key);
   loadingClosedMonths.delete(key);
  }
 }

 listContent.addEventListener("keydown",event=>{
  if(!["ArrowDown","ArrowUp","Home","End"].includes(event.key))return;
  const controls=[...listContent.querySelectorAll(".fault-warning-event, .fault-warning-month-toggle")]
   .filter(node=>node.getClientRects().length>0);
  const current=controls.indexOf(event.target.closest(".fault-warning-event, .fault-warning-month-toggle"));
  if(current<0)return;
  event.preventDefault();
  let next=current;
  if(event.key==="ArrowDown")next=Math.min(controls.length-1,current+1);
  if(event.key==="ArrowUp")next=Math.max(0,current-1);
  if(event.key==="Home")next=0;
  if(event.key==="End")next=controls.length-1;
  controls[next]?.focus({preventScroll:true});
 });

 async function load({revealSelectedMonth=false}={}){
  if(!loadEvents||disposed)return;
  const request=++requestToken;
  const requestedSystem=selectedSystem;
  loadState="loading";
  loadError=null;
  closedMonthIndex=[];
  loadedClosedMonths.clear();
  loadingClosedMonths.clear();
  closedMonthErrors.clear();
  monthRequestTokens.clear();
  syncVisibleEvents({resetSelection:true});
  try{
   const next=await loadEvents({
    subSysId:requestedSystem==="all"?null:requestedSystem
   });
   if(disposed||request!==requestToken||selectedSystem!==requestedSystem)return;
   if(Array.isArray(next)){
    events=next;
   }else{
    events=Array.isArray(next?.events)?next.events:[];
    closedMonthIndex=Array.isArray(next?.months)?next.months:[];
   }
   loadState="ready";
   syncVisibleEvents({resetSelection:true,revealSelectedMonth});
  }catch(error){
   if(disposed||request!==requestToken||selectedSystem!==requestedSystem)return;
   loadError=error instanceof Error?error:new Error(String(error||"Unknown API error"));
   loadState="error";
   syncVisibleEvents();
  }
 }

 syncVisibleEvents({resetSelection:true});
 if(loadEvents)void load({revealSelectedMonth:true});

 return {
  element:root,
  destroy(){
   disposed=true;
   clearLoadStateButton();
   systemFilter.destroy();
   listScroll.destroy();
   detailScroll.destroy();
   for(const cleanup of disclosureCleanups)cleanup();
   disclosureCleanups=[];
  }
 };
}
