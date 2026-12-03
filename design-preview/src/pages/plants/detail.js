import {createTextElement as text} from "../../foundations/dom.js";
import {motionDuration,motionEasing,reducedMotion} from "../../foundations/motion.js";
import {applyTypeStyle} from "../../foundations/typography.js";
import {assetURL,createMaskedIcon,opaqueMaskURL} from "../../components/icons.js";
import {createStandardButton} from "../../components/controls.js";
import {createScrollFeedback} from "../../components/scroll-feedback.js";
import {createSegmentedControl} from "../../components/segmented-control.js";
import {createTimeLabel} from "../../components/time-label.js";
import {formatClockTime} from "../../foundations/time.js";
import {SERVICE_TICKETS} from "../service-ticket/data.js";
import {PLANT_SECTIONS} from "./sections.js";
import {createEnergyTrend} from "./energy-trend.js";
import {
 createCurrentStateChart,
 createCombinedHistoryChart,
 createEnergyChart,
 createHistoryChart,
 createSavingsChart,
 createSelfPoweredChart
} from "./statistics-charts.js";
import {createStatisticsPeriodControl,statisticsPeriodLabel} from "./statistics-period.js";
import {plantDeviceIds} from "./devices.js";
import {FAULT_TYPE_META,ongoingFaultEventsForPlant} from "./fault-data.js";
import {createFaultCodeBadge} from "./fault-code-badge.js";
import {timeZoneForPlant} from "./plant-timezone.js";
import {createDeviceStatistics} from "./device-statistics.js";
import {systemLogItemsForPlant} from "./system-log-data.js";
import {createConnectionGlyph} from "./connection-icon.js";
import {CONNECTION_META,HEALTH_META,connectionOf,healthOf} from "./data.js";

const DEVICE_ORDER=Object.freeze(["inverter","bms","heater"]);
const DEVICE_META=Object.freeze({
 inverter:{name:"iHybrid",kind:"Inverter",model:"Hybrid inverter",icon:"asset-40.svg"},
 bms:{name:"iStorage-G3",kind:"Battery",model:"Storage system",icon:"asset-45.svg"},
 heater:{name:"iHeater",kind:"Heater",model:"Heating regulator",icon:"asset-49.svg"}
});

const STATUS_VIEW=Object.freeze({
 normal:{label:"Normal",tone:"green",connection:"Online"},
 attention:{label:"Attention",tone:"orange",connection:"Online"},
 offline:{label:"Offline",tone:"red",connection:"Offline"},
 partially_offline:{label:"Partially offline",tone:"orange",connection:"Partially online"},
 unbound:{label:"Unbound",tone:"neutral",connection:"Unbound"}
});

const SITE_PREVIEW=Object.freeze({
 p01:{
  communications:"Partially offline",
  weather:"2°C · Partly cloudy",
  location:"Åmål, Sweden",
  localTime:"08:15",
  faults:[
   {title:"Battery-1 connection fault",meta:"iHybrid · ended Oct 2",tone:"red",code:"4300"},
   {title:"BMS CAN communication",meta:"iHybrid · warning",tone:"orange",code:"8093"}
  ],
  logs:[
   {age:2,device:"iStorage",event:"battery online"},
   {age:15,device:"iHybrid",event:"inverter online"}
  ]
 }
});

const WEATHER_SAMPLES=Object.freeze([
 "2°C · Partly cloudy",
 "7°C · Light rain",
 "11°C · Overcast",
 "18°C · Clear"
]);

const LOCATION_SAMPLES=Object.freeze([
 "Kassel, Germany",
 "Berlin, Germany",
 "Hamburg, Germany",
 "Ulm, Germany"
]);

function hash(value){
 return [...String(value)].reduce((total,char)=>((total*31)+char.charCodeAt(0))>>>0,7);
}

function round(value,digits=1){
 const factor=10**digits;
 return Math.round(value*factor)/factor;
}

function statusFor(plant){
 return STATUS_VIEW[plant.status]||STATUS_VIEW.attention;
}

function communicationsFor(plant){
 const preview=SITE_PREVIEW[plant.id];
 const connection=statusFor(plant).connection;
 if(preview?.communications)return preview.communications;
 if(connection==="Online")return "Online";
 return connection;
}

export function siteContextFor(plant){
  const location=plant?.live
   ?plant.locationLabel||plant.address||"Location unavailable"
   :SITE_PREVIEW[plant.id]?.location??LOCATION_SAMPLES[hash(plant.id)%LOCATION_SAMPLES.length];
 if(plant?.live){
  return {
   communications:communicationsFor(plant),
   weather:plant.weatherSummary||"Weather unavailable",
   location,
   localTime:plant.localTime||"--:--",
   timezone:timeZoneForPlant(plant,{location}),
   latitude:plant.latitude??null,
   longitude:plant.longitude??null
  };
 }
 const preview=SITE_PREVIEW[plant.id];
 return {
  communications:communicationsFor(plant),
  weather:preview?.weather??WEATHER_SAMPLES[hash(plant.id)%WEATHER_SAMPLES.length],
  location,
  localTime:preview?.localTime??formatClockTime(new Date(),{seconds:false,timeZone:timeZoneForPlant(plant,{location})}),
  timezone:timeZoneForPlant(plant,{location})
 };
}

export function devicesFor(plant){
 const resolved=plantDeviceIds(plant);
 const ids=[...new Set(resolved.length?resolved:plant.devices||[])]
  .filter(id=>DEVICE_ORDER.includes(id));
 return ids.length?ids:DEVICE_ORDER.slice(0,1);
}

function liveProductsFor(bundle){
 if(!bundle?.devices?.length)return [];
 return bundle.devices.filter(device=>DEVICE_ORDER.includes(device.type));
}

function overviewData(plant,deviceId){
 const seed=hash(`${plant.id}:${deviceId}`);
 const online=plant.status!=="offline"&&plant.status!=="unbound";
 const nominal=Math.abs(Number(plant.powerKw)||2.4);
 const solar=online?round(Math.max(0.2,nominal*(.48+(seed%17)/100)),1):0;
 const batteryRate=online?round(((seed%23)-8)/10,1):0;
 const home=online?round(Math.max(.3,nominal*(.62+(seed%13)/100)),1):0;
 const grid=online?round(home-solar-batteryRate,1):0;
 const soc=Math.max(8,Math.min(96,34+(seed%53)));
 const temperature=Math.max(18,Math.min(72,28+(seed%31)));
 const solarToday=online?round(1.2+((seed%82)/10),1):0;
 const homeToday=online?round(8.4+((seed%141)/10),1):0;
 const gridToday=online?round(3.1+((seed%93)/10),1):0;
 const importedToday=online?round(gridToday*.68,1):0;
 const exportedToday=online?round(gridToday*.16,1):0;
 const chargedToday=online?round(homeToday*.24,1):0;
 const dischargedToday=online?round(homeToday*.43,1):0;
 const savings=round(gridToday*1.2+2.4,2);
 const selfPowered=online?Math.max(28,Math.min(94,58+(seed%31))):0;
 const targetTemp=46+(seed%14);
 return {
  solar,
  batteryRate,
  home,
  grid,
  soc,
  temperature,
  solarToday,
  homeToday,
  gridToday,
  importedToday,
  exportedToday,
  chargedToday,
  dischargedToday,
  savings,
  selfPowered,
  targetTemp
 };
}

function addType(element,style){
 applyTypeStyle(element,style);
 return element;
}

function noFaultIcon(){
 return createMaskedIcon(
  opaqueMaskURL("icons/settings/check-circle.svg"),
  "plants-icon plants-icon--16 plant-overview-status-icon is-neutral plant-overview-no-fault-icon"
 );
}

function createOpsEmptyState(message,className="",showIcon=true){
 const row=text("div",`plant-overview-ops-empty ${className}`.trim());
 if(showIcon)row.append(noFaultIcon());
 row.append(
  text(
   "p",
   "plant-overview-empty-copy plant-overview-ops-empty-copy",
   message,
   "Footnote/Regular"
  )
 );
 return row;
}

function contextIcon(file,tone="neutral"){
 const icon=createMaskedIcon(
  assetURL(`plants/detail/${file}`),
  `plant-overview-context-icon is-${tone}`
 );
 icon.dataset.contextIcon=file;
 return icon;
}

function healthContextIcon(plant,health){
 if(health.tone==="neutral"){
  return createConnectionGlyph("unbound",{
   size:16,
   className:"plant-overview-context-connection-glyph",
   alertFill:"currentColor"
  });
 }
 return createMaskedIcon(
  opaqueMaskURL(health.icon),
  `plants-icon plants-health-glyph plants-health-glyph--${health.tone} plant-overview-context-icon is-${health.tone}`
 );
}

function faultRowsFor(plant){
 const ongoing=ongoingFaultEventsForPlant(plant);
 if(ongoing.length){
  return ongoing.map(event=>({
   eventId:event.eventId,
   title:event.title,
   meta:`${event.systemName} · ${FAULT_TYPE_META[event.type].label.toLowerCase()}`,
   tone:FAULT_TYPE_META[event.type].tone,
   code:event.code
  }));
 }
 const preview=SITE_PREVIEW[plant.id];
 if(preview?.faults)return preview.faults;
 if(plant.status==="normal")return [{title:"No ongoing faults",meta:"",tone:"green",code:""}];
 return [
  {title:plant.status==="offline"?"Inverter communication lost":"Battery connection fault",meta:`${DEVICE_META[devicesFor(plant)[0]].name} · current`,tone:"red",code:"4300"},
  {title:"Communication warning",meta:"Signal interrupted intermittently",tone:"orange",code:"1855"}
 ];
}

function createFaultRow(item,onOpenFault){
 const row=text("button","plant-overview-fault-row wd-control-state");
 row.type="button";
 row.dataset.faultId=item.eventId||"";
 row.style.setProperty("--plant-overview-tone",`var(--wd-figma-accents-${item.tone})`);
 row.setAttribute("aria-label",`Open fault ${item.code}: ${item.title}`);
 const titleLine=text("div","plant-overview-fault-title-line");
 titleLine.append(
  text("div","plant-overview-row-title",item.title,"Footnote/Medium"),
  createFaultCodeBadge(item)
 );
 row.append(titleLine);
 row.addEventListener("click",event=>{
  event.stopPropagation();
  onOpenFault?.(item.eventId||null);
 });
 return row;
}

function setOpsCardWeight(card,weight){
 card.style.setProperty("--plant-ops-weight",String(weight));
}

function setFaultCardSizing(card,count){
 card.dataset.alertCount=String(count);
 card.classList.toggle("is-compact",count>=1&&count<=2);
 setOpsCardWeight(card,count>2?1.1:1);
}

function setTicketCardSizing(card,count){
 card.dataset.ticketCount=String(count);
 card.classList.toggle("is-compact",count>=1&&count<=2);
 setOpsCardWeight(card,count>2?.85:1);
}

function logRowsFor(plant){
 return systemLogItemsForPlant(plant.id,{size:8});
}

function createOpsCard(sectionId,className,onOpenSection){
 const label=PLANT_SECTIONS[sectionId].label;
 const card=text("section",`plant-overview-ops-section ${className} wd-discussion-card`);
 if(onOpenSection){
  card.classList.add("is-clickable","wd-press-scale");
  card.tabIndex=0;
  card.setAttribute("role","link");
  card.setAttribute("aria-label",`Open ${label}`);
  card.addEventListener("click",event=>{
   if(event.target.closest("button,a"))return;
   onOpenSection(sectionId);
  });
  card.addEventListener("keydown",event=>{
   if(event.target!==card||!["Enter"," "].includes(event.key))return;
   event.preventDefault();
   onOpenSection(sectionId);
  });
 }
 return card;
}

function syncLogOverflow(card,viewport,content){
 requestAnimationFrame(()=>{
  if(!card.isConnected)return;
  card.classList.toggle(
   "has-log-overflow",
   content.scrollHeight>viewport.clientHeight+1
  );
 });
}

function syncTicketOverflow(card,body){
 requestAnimationFrame(()=>{
  if(!card.isConnected)return;
  card.classList.toggle(
   "has-ticket-overflow",
   body.scrollHeight>body.clientHeight+1
  );
 });
}

function createTerminalLogMessage(value,{animate=false,startDelay=0}={}){
 const message=text("span","plant-overview-log-message","","Caption1/Regular");
 const content=String(value??"")
  .replace(/\r\n?/g,"\n")
  .split(/\n|\s*•\s*/)
  .map(part=>part.trim())
  .filter(Boolean)
  .join("\n");
 message.setAttribute("aria-label",content);
 if(!animate||reducedMotion()){
  message.textContent=content;
  return message;
 }
 message.classList.add("is-typing");
 Array.from(content).forEach((character,index)=>{
  const glyph=text("span","plant-overview-log-char",character);
  glyph.style.setProperty("--plant-log-type-delay",`${startDelay+index*12}ms`);
  message.append(glyph);
 });
 return message;
}

function createOverviewLogRenderer(logCard,logBody,timeZone){
 let renderedKeys=new Set();
 const logKey=log=>String(
  log.id||log.logId||`${log.createdAt||""}:${log.deviceName||""}:${log.message||""}`
 );
 return (nextLogs,{animateAll=false}={})=>{
  const items=(Array.isArray(nextLogs)?nextLogs:[]).slice(0,8);
  const previousKeys=new Set(renderedKeys);
  logCard.classList.remove("has-log-overflow");
  logBody.replaceChildren();
  if(!items.length){
   renderedKeys=new Set();
   logBody.append(text("p","plant-overview-empty-copy","No system logs for this plant.","Footnote/Regular"));
   return;
  }
  const viewport=text("div","plant-overview-log-viewport");
  const content=text("div","plant-overview-log-content");
  const groups=[];
  items.forEach((log,index)=>{
   const clock=formatClockTime(new Date(log.createdAt),{seconds:true,timeZone});
   const groupKey=`${clock}:${log.deviceName||""}`;
   const previous=groups.at(-1);
   if(previous?.key===groupKey){
    previous.items.push({log,index});
   }else{
    groups.push({key:groupKey,clock,items:[{log,index}]});
   }
  });
  groups.forEach(group=>{
   const row=text("div","plant-overview-log-row");
   const copy=text("div","plant-overview-log-copy");
   copy.append(text("span","plant-overview-log-device",group.items[0].log.deviceName,"Caption1/Regular"));
   const stack=text("div","plant-overview-log-message-stack");
   group.items.forEach(({log,index})=>{
    const key=logKey(log);
    const animate=animateAll||!previousKeys.has(key);
    const line=text("div","plant-overview-log-message-line");
    const marker=text("span",`plant-overview-log-marker is-${log.typeTone||"running"}`);
    marker.setAttribute("aria-hidden","true");
    line.append(marker,createTerminalLogMessage(log.message,{
     animate,
     startDelay:animateAll?Math.min(index*70,420):0
    }));
    stack.append(line);
   });
   copy.append(stack);
   row.append(
    createTimeLabel(group.items[0].log.createdAt,{
     clock:true,
     timeZone,
     className:"plant-overview-log-time",
     typeStyle:"Caption1/Regular"
    }),
    copy
   );
   content.append(row);
  });
  viewport.append(content);
  logBody.append(viewport);
  renderedKeys=new Set(items.map(logKey));
  syncLogOverflow(logCard,viewport,content);
 };
}

function createOpsRail(plant,onOpenTicket,onOpenNewTicket,onOpenSection){
 const timeZone=siteContextFor(plant).timezone;
 const state=statusFor(plant);
 const rail=text("aside","plant-overview-operations");
 rail.setAttribute("aria-label","System health and service");

 const faults=createOpsCard("faults","plant-overview-faults",onOpenSection);
 const faultsHead=text("div","plant-overview-ops-head");
 faultsHead.append(text("span","plant-overview-ops-label",PLANT_SECTIONS.faults.label,"Footnote/Medium"));
 const faultBody=text("div","plant-overview-ops-body plant-overview-fault-body");
 const faultRows=faultRowsFor(plant);
 const activeFaultCount=faultRows.filter(item=>item.code).length;
 faults.classList.toggle("is-empty",activeFaultCount===0);
 if(activeFaultCount)faultsHead.append(text("span","plant-overview-ops-count",`${activeFaultCount} alerts`,"Caption1/Regular"));

 const faultViewport=text("div","plant-overview-fault-viewport");
 const faultContent=text("div","plant-overview-fault-content");
 for(const item of faultRows){
  if(item.code){
   faultContent.append(createFaultRow(
    item,
    faultId=>onOpenSection?.("faults",faultId)
   ));
   continue;
  }else{
   const row=createOpsEmptyState(item.title,"plant-overview-fault-row");
   faultContent.append(row);
  }
 }
 faultViewport.append(faultContent);
 faultBody.append(faultViewport);
 faults.append(faultsHead,faultBody);
 faults.classList.toggle("has-error-overflow",activeFaultCount>2);

 const log=createOpsCard("logs","plant-overview-log-section",onOpenSection);
 const logHead=text("div","plant-overview-ops-head");
 logHead.append(text("span","plant-overview-ops-label",PLANT_SECTIONS.logs.label,"Footnote/Medium"));
 const live=text("span","plant-overview-log-live","LIVE","Caption1/Emphasized");
 logHead.append(live);
 log.append(logHead);
 const logRows=logRowsFor(plant).slice();
 const logBody=text("div","plant-overview-ops-body plant-overview-log-body");
 const renderLogs=createOverviewLogRenderer(log,logBody,timeZone);
 renderLogs(logRows,{animateAll:true});
 log.updateLogs=nextLogs=>renderLogs(nextLogs,{animateAll:false});
 log.append(logHead,logBody);

 const tickets=createOpsCard("tickets","plant-overview-ticket-section",onOpenSection);
 const ticketHead=text("div","plant-overview-ops-head");
 ticketHead.append(text("span","plant-overview-ops-label",PLANT_SECTIONS.tickets.label,"Footnote/Medium"));
 const related=SERVICE_TICKETS
  .filter(ticket=>ticket.plantId===plant.id&&ticket.status==="ongoing");
 const ticketBody=text("div","plant-overview-ops-body plant-overview-ticket-body");
 if(related.length){
  related.forEach(ticket=>{
   const row=text("button","plant-overview-ticket wd-control-state");
   row.type="button";
   row.setAttribute("aria-label",`Open ${ticket.number}: ${ticket.title}`);
   row.append(text("span","plant-overview-ticket-number",ticket.number,"Caption1/Regular"));
   row.append(text("span","plant-overview-ticket-title",ticket.title,"Footnote/Medium"));
   row.append(text("span",`plant-overview-ticket-state is-${ticket.status}`,ticket.status==="ongoing"?"ONGOING":"CLOSED","Caption1/Emphasized"));
   row.addEventListener("click",event=>{
    event.stopPropagation();
    onOpenTicket?.(ticket);
   });
   ticketBody.append(row);
  });
 }else{
  ticketBody.append(createOpsEmptyState("No ongoing service tickets","plant-overview-ticket-empty",false));
 }
 tickets.append(ticketHead,ticketBody);
 syncTicketOverflow(tickets,ticketBody);

 setFaultCardSizing(faults,activeFaultCount);
 setOpsCardWeight(log,1.1);
 setTicketCardSizing(tickets,related.length);
 rail.append(faults,log,tickets);
 return {
  element:rail,
  controls:[],
  cleanups:[]
 };
}

function createDeviceRail(plant,devices,activeId,onSelect,{productMode=false}={}){
 if(devices.length<=1)return null;
 const rail=text("aside","plant-overview-device-rail");
 rail.setAttribute("aria-label","Plant devices");
 rail.append(text("div","plant-overview-rail-label","Devices","Caption2/Emphasized"));
 for(const item of devices){
  const deviceId=productMode?item.type:item;
  const productId=productMode?item.id:"";
  const meta=DEVICE_META[deviceId];
  const tone=productMode
   ? STATUS_VIEW[item.status]?.tone || statusFor(plant).tone
   : statusFor(plant).tone;
  const button=text("button","plant-overview-device wd-control-state");
  button.type="button";
  button.dataset.device=deviceId;
  if(productId)button.dataset.subsystem=productId;
  const displayName=productMode?item.name||meta.name:meta.name;
  button.setAttribute(
   "aria-pressed",
   String(productMode?productId===activeId:deviceId===activeId),
  );
  button.setAttribute(
   "aria-label",
   `${displayName}, ${meta.kind}, ${productMode?STATUS_VIEW[item.status]?.label||item.status||"Unknown":statusFor(plant).label}`,
  );
  button.title=`${displayName} · ${meta.kind}`;
  const dot=text("span",`plant-overview-device-dot is-${tone}`);
  dot.setAttribute("aria-hidden","true");
  const copy=text("span","plant-overview-device-copy");
  copy.append(
   text("span","plant-overview-device-name wd-control-label",displayName,"Footnote/Medium"),
   text("span","plant-overview-device-state",meta.kind,"Caption2/Regular")
  );
  button.append(dot,copy);
  button.addEventListener("click",()=>onSelect(productMode?item:deviceId));
  rail.append(button);
 }
 return rail;
}

function createFlow(){
 const section=text("section","plant-overview-flow");
 section.setAttribute("aria-label","Live energy flow");
 section.append(text("div","plant-overview-flow-stage"));
 return {element:section};
}

function stubDeviceStatistics(plant,deviceId,data){
 if(deviceId==="heater"){
  const todaySolar=round(data.solarToday*.08,3);
  const todayGrid=round(Math.max(0,data.home-data.solar)*.7,3);
  return {
   todaySolarKwh:todaySolar,
   todayGridKwh:todayGrid,
   totalSolarKwh:round(todaySolar*365+hash(`${plant.id}:heater-solar`)%70,2),
   totalGridKwh:round(todayGrid*365+hash(`${plant.id}:heater-grid`)%120,2)
  };
 }
 const seed=hash(`${plant.id}:${deviceId}:statistics`);
 const totalChargeKwh=round(Math.max(4.2,data.homeToday*178+seed%900),2);
 const totalDischargeKwh=round(totalChargeKwh*(.72+(seed%15)/100),2);
 const totalChargeTrend=Array.from({length:30},(_,index)=>(
  round(.35+((seed+index*97)%120)/100,2)
 ));
 return {
  totalChargeKwh,
  totalDischargeKwh,
  totalChargeTrend,
  coalSavedKg:round(totalDischargeKwh*.31,2),
  carbonDioxideKg:round(totalDischargeKwh*.82,2),
  treesSaved:round(totalDischargeKwh*.072,1)
 };
}

function createLiveOpsRail(liveBundle,onOpenSection,onOpenTicket){
 const timeZone=liveBundle?.plant?.timezone||"UTC";
 const rail=text("aside","plant-overview-operations");
 rail.setAttribute("aria-label","System health and service");
 const faults=liveBundle?.faults||[];
 const faultCard=createOpsCard(
  "faults",
  "plant-overview-live-faults plant-overview-faults",
  onOpenSection
 );
 const faultHead=text("div","plant-overview-ops-head");
 faultHead.append(text("span","plant-overview-ops-label",PLANT_SECTIONS.faults.label,"Footnote/Medium"));
 if(faults.length)faultHead.append(text("span","plant-overview-ops-count",`${faults.length} alerts`,"Caption1/Regular"));
 const faultBody=text("div","plant-overview-ops-body plant-overview-fault-body");
 if(faults.length){
  const viewport=text("div","plant-overview-fault-viewport");
  const content=text("div","plant-overview-fault-content");
  for(const fault of faults){
   const tone=fault.type==="warning"?"orange":"red";
   content.append(createFaultRow(
    {...fault,tone},
    faultId=>onOpenSection?.("faults",faultId)
   ));
  }
  viewport.append(content);
  faultBody.append(viewport);
  faultCard.append(faultHead,faultBody);
  faultCard.classList.toggle("has-error-overflow",faults.length>2);
 }else{
  faultCard.classList.add("is-empty");
  const viewport=text("div","plant-overview-fault-viewport");
  const content=text("div","plant-overview-fault-content");
  const row=createOpsEmptyState("No ongoing faults","plant-overview-fault-row");
  content.append(row);
  viewport.append(content);
  faultBody.append(viewport);
  faultCard.append(faultHead,faultBody);
 }
 rail.append(faultCard);

 const logs=liveBundle?.systemLogs?.items||[];
 const logCard=createOpsCard("logs","plant-overview-live-logs",onOpenSection);
 const logHead=text("div","plant-overview-ops-head");
 logHead.append(
  text("span","plant-overview-ops-label",PLANT_SECTIONS.logs.label,"Footnote/Medium"),
  text("span","plant-overview-log-live","LIVE","Caption1/Emphasized")
 );
 const logBody=text("div","plant-overview-ops-body plant-overview-log-body");
 const renderLogs=createOverviewLogRenderer(logCard,logBody,timeZone);
 renderLogs(logs,{animateAll:true});
 logCard.updateLogs=nextLogs=>renderLogs(nextLogs,{animateAll:false});
 logCard.append(logHead,logBody);
 rail.append(logCard);

 const tickets=(liveBundle?.serviceTickets?.items||[])
  .filter(ticket=>ticket.status==="ongoing");
 const ticketCard=createOpsCard("tickets","plant-overview-live-tickets",onOpenSection);
 const ticketHead=text("div","plant-overview-ops-head");
 ticketHead.append(text("span","plant-overview-ops-label",PLANT_SECTIONS.tickets.label,"Footnote/Medium"));
 const ticketBody=text("div","plant-overview-ops-body plant-overview-ticket-body");
 if(tickets.length){
  for(const ticket of tickets){
   const row=text("button","plant-overview-ticket wd-control-state");
   row.type="button";
   row.setAttribute("aria-label",`Open ${ticket.number}: ${ticket.title}`);
   row.addEventListener("click",event=>{
    event.stopPropagation();
    onOpenTicket?.(ticket);
   });
   row.append(
    text("span","plant-overview-ticket-number",ticket.number,"Caption1/Regular"),
    text("span","plant-overview-ticket-title",ticket.title,"Footnote/Medium"),
    text("span",`plant-overview-ticket-state is-${ticket.status}`,ticket.status==="ongoing"?"ONGOING":"CLOSED","Caption1/Emphasized")
   );
   ticketBody.append(row);
  }
 }else{
  ticketBody.append(createOpsEmptyState("No ongoing service tickets","plant-overview-ticket-empty",false));
 }
 ticketCard.append(ticketHead,ticketBody);
 syncTicketOverflow(ticketCard,ticketBody);
 setFaultCardSizing(faultCard,faults.length);
 setOpsCardWeight(logCard,1.1);
 setTicketCardSizing(ticketCard,tickets.length);
 rail.append(ticketCard);
 return rail;
}

const STATISTICS_TODAY=new Date(2026,10,9);
const MONTH_NAMES=["January","February","March","April","May","June","July","August","September","October","November","December"];
const MONTH_SHORT=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function calendarDateInTimeZone(value,timeZone){
 const date=value instanceof Date?new Date(value):new Date(value);
 if(Number.isNaN(date.getTime()))return new Date(STATISTICS_TODAY);
 if(!timeZone)return new Date(date.getFullYear(),date.getMonth(),date.getDate());
 try{
  const parts=Object.fromEntries(
   new Intl.DateTimeFormat("en-US",{
    timeZone,
    year:"numeric",
    month:"2-digit",
    day:"2-digit"
   }).formatToParts(date)
    .filter(part=>part.type!=="literal")
    .map(part=>[part.type,Number(part.value)])
  );
  return new Date(parts.year,parts.month-1,parts.day);
 }catch{
  return calendarDateInTimeZone(date,"UTC");
 }
}

function statisticsToday(liveBundle){
 if(!liveBundle)return new Date(STATISTICS_TODAY);
 return calendarDateInTimeZone(
  liveBundle.runtime?.now||Date.now(),
  liveBundle.info?.timezone||liveBundle.runtime?.timezone||liveBundle.plant?.timezone||"UTC"
 );
}

function sameStatisticsDay(a,b){
 return a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
}

function statisticsDayData(base,date){
 if(sameStatisticsDay(date,STATISTICS_TODAY))return base;
 const key=`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
 const seed=hash(key);
 const homeScale=.78+(seed%39)/100;
 const solarScale=.58+((seed>>>4)%73)/100;
 const storageScale=.2+((seed>>>9)%25)/100;
 const homeToday=round(base.homeToday*homeScale,1);
 const solarToday=round(base.solarToday*solarScale,1);
 const dischargedToday=round(homeToday*storageScale,1);
 const chargedToday=round(Math.max(.1,solarToday*(.2+((seed>>>13)%18)/100)),1);
 const importedToday=round(Math.max(.1,homeToday-dischargedToday*.58-solarToday*.22),1);
 const exportedToday=round(Math.max(0,solarToday-chargedToday*.62)*.3,1);
 return {
  ...base,
  solarToday,
  homeToday,
  gridToday:round(importedToday+exportedToday,1),
  importedToday,
  exportedToday,
  chargedToday,
  dischargedToday,
  savings:round(base.savings*homeScale*.94,2),
  selfPowered:Math.max(24,Math.min(96,Math.round(base.selfPowered*.78+homeScale*22)))
 };
}

function historyPoints(base,period,kind,{dailyYear=false}={}){
 const points=[];
 if(kind==="month"){
  const year=period.date.getFullYear(),month=period.date.getMonth();
  const days=new Date(year,month+1,0).getDate();
  for(let day=1;day<=days;day+=1){
   const date=new Date(year,month,day);
   const sample=statisticsDayData(base,date);
   points.push({
    label:day===1?`${MONTH_SHORT[month]} 1`:day===days?`${MONTH_SHORT[month]} ${days}`:`${day}`,
    fullLabel:`${MONTH_NAMES[month]} ${day}, ${year}`,
    value:sample,
    weekend:date.getDay()===0||date.getDay()===6
   });
  }
  return points;
 }
 if(dailyYear){
  const year=period.date.getFullYear();
  const dayCount=(new Date(year+1,0,1)-new Date(year,0,1))/86400000;
  for(let offset=0;offset<dayCount;offset+=1){
   const date=new Date(year,0,offset+1);
   const sample=statisticsDayData(base,date);
   points.push({
    label:offset===0?"Jan 1":offset===dayCount-1?"Dec 31":`${MONTH_SHORT[date.getMonth()]} ${date.getDate()}`,
    fullLabel:`${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${year}`,
    value:sample,
    weekend:date.getDay()===0||date.getDay()===6
   });
  }
  return points;
 }
 for(let month=0;month<12;month+=1){
  let home=0,solar=0,storage=0,imported=0,exported=0;
  const days=new Date(period.date.getFullYear(),month+1,0).getDate();
  for(let day=1;day<=days;day+=1){
   const sample=statisticsDayData(base,new Date(period.date.getFullYear(),month,day));
   home+=sample.homeToday;
   solar+=sample.solarToday;
   storage+=sample.dischargedToday;
   imported+=sample.importedToday;
   exported+=sample.exportedToday;
  }
  points.push({
   label:MONTH_SHORT[month],
   fullLabel:`${MONTH_NAMES[month]} ${period.date.getFullYear()}`,
   value:{homeToday:round(home,1),solarToday:round(solar,1),dischargedToday:round(storage,1),importedToday:round(imported,1),exportedToday:round(exported,1)},
   weekend:false
  });
 }
 return points;
}

function historySnapshot(base,period,kind,{dailyYear=false}={}){
 const points=historyPoints(base,period,kind,{dailyYear});
 const rangeLabel=kind==="month"
  ? `${MONTH_NAMES[period.date.getMonth()]} ${period.date.getFullYear()}`
  : String(period.date.getFullYear());
 return {
  rangeLabel,
  series:[
   {
    id:"home",
    title:"Home Usage",
    points:points.map(point=>({
     ...point,
     value:point.value.homeToday,
     detail:`${point.value.homeToday.toFixed(1)} kWh`
    }))
   },
   {
    id:"solar",
    title:"Solar Energy",
    points:points.map(point=>({
     ...point,
     value:point.value.solarToday,
     detail:`${point.value.solarToday.toFixed(1)} kWh`
    }))
   },
   {
    id:"storage",
    title:"From iStorage",
    points:points.map(point=>({
     ...point,
     value:point.value.dischargedToday,
     detail:`${point.value.dischargedToday.toFixed(1)} kWh`
    }))
   },
   {
    id:"grid",
    title:"Grid Usage",
    signed:true,
    inputPoints:points.map(point=>({
     ...point,
     value:point.value.importedToday,
     detail:`${point.value.importedToday.toFixed(1)} kWh purchased`
    })),
    outputPoints:points.map(point=>({
     ...point,
     value:point.value.exportedToday,
     detail:`${point.value.exportedToday.toFixed(1)} kWh injected`
    })),
    points:points.map(point=>({
     ...point,
     value:round(point.value.importedToday-point.value.exportedToday,1),
     detail:`${point.value.importedToday.toFixed(1)} kWh from grid\n${point.value.exportedToday.toFixed(1)} kWh to grid`
    }))
   }
  ]
 };
}

function liveStatisticsDayData(bundle){
 const day=bundle?.inverterDailyStatistics||{};
 const total=bundle?.inverterTotalStatistics||{};
 const inverter=bundle?.devices?.find(device=>device.type==="inverter");
 const sourceComposition=liveSourceComposition(day);
 return {
  solarToday:Number(day.solarGenerationKwh)||0,
  homeToday:Number(day.loadConsumptionKwh)||0,
  gridToday:(Number(day.injectedKwhToGrid)||0)-(Number(day.purchasedKwhFromGrid)||0),
  importedToday:Number(day.purchasedKwhFromGrid)||0,
  exportedToday:Number(day.injectedKwhToGrid)||0,
  chargedToday:Number(day.bmsChargeKwh)||0,
  dischargedToday:Number(day.bmsDischargeKwh)||0,
  savings:Number(day.totalCost)||0,
  totalSavings:Number(total.totalCost)||0,
  selfPowered:sourceComposition.selfPowered,
  hasSourceBreakdown:sourceComposition.hasSourceBreakdown,
  solarToHomeToday:sourceComposition.solarToHome,
  batteryToHomeToday:sourceComposition.batteryToHome,
  gridToHomeToday:sourceComposition.gridToHome,
  solar:(Number(day.pvActivePower)||0)/1000,
  batteryRate:0,
  home:(Number(day.loadActivePower)||0)/1000,
  grid:(Number(day.gridActivePower)||0)/1000,
  soc:Number(inverter?.soc)||0,
  temperature:0,
  targetTemp:0
 };
}

function liveSourceComposition(statistics={}){
 const fields=["solarToHomeKwh","batToHomeKwh","gridToHomeKwh"];
 const hasSourceBreakdown=fields.every(key=>statistics?.[key]!==null&&statistics?.[key]!==undefined);
 const solarToHome=Number(statistics?.solarToHomeKwh)||0;
 const batteryToHome=Number(statistics?.batToHomeKwh)||0;
 const gridToHome=Number(statistics?.gridToHomeKwh)||0;
 const totalToHome=solarToHome+batteryToHome+gridToHome;
 return {
  hasSourceBreakdown,
  solarToHome,
  batteryToHome,
  gridToHome,
  selfPowered:totalToHome>0?Math.round(((solarToHome+batteryToHome)/totalToHome)*100):0
 };
}

function liveHistoryRecord(record={}){
 const imported=Number(record.purchasedKwhFromGrid)||0;
 const exported=Number(record.injectedKwhToGrid)||0;
 return {
  homeToday:Number(record.loadConsumptionKwh)||0,
  solarToday:Number(record.solarGenerationKwh)||0,
  dischargedToday:Number(record.bmsDischargeKwh)||0,
  chargedToday:Number(record.bmsChargeKwh)||0,
  importedToday:imported,
  exportedToday:exported
 };
}

function liveHistorySnapshot(records,kind){
 const points=(Array.isArray(records)?records:[]).map(record=>{
  const parts=String(record.period||"").split("/").map(Number);
  const date=kind==="year"
   ?new Date(parts[0]||2000,(parts[1]||1)-1,1)
   :new Date(parts[0]||2000,(parts[1]||1)-1,parts[2]||1);
  return {
   label:kind==="year"?MONTH_SHORT[date.getMonth()]:String(date.getDate()),
   fullLabel:kind==="year"
    ?`${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`
    :`${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`,
   value:liveHistoryRecord(record),
   weekend:kind==="month"&&(date.getDay()===0||date.getDay()===6)
  };
 });
 return {
  rangeLabel:points[0]?.fullLabel&&points.at(-1)?.fullLabel
   ?`${points[0].fullLabel} – ${points.at(-1).fullLabel}`
   :"",
  series:[
   {
    id:"home",
    title:"Home Usage",
    points:points.map(point=>({...point,value:point.value.homeToday,detail:`${point.value.homeToday.toFixed(1)} kWh`}))
   },
   {
    id:"solar",
    title:"Solar Energy",
    points:points.map(point=>({...point,value:point.value.solarToday,detail:`${point.value.solarToday.toFixed(1)} kWh`}))
   },
   {
    id:"storage",
    title:"From iStorage",
    points:points.map(point=>({...point,value:point.value.dischargedToday,detail:`${point.value.dischargedToday.toFixed(1)} kWh`}))
   },
   {
    id:"grid",
    title:"Grid Usage",
    signed:true,
    inputPoints:points.map(point=>({
     ...point,
     value:point.value.importedToday,
     detail:`${point.value.importedToday.toFixed(1)} kWh purchased`
    })),
    outputPoints:points.map(point=>({
     ...point,
     value:point.value.exportedToday,
     detail:`${point.value.exportedToday.toFixed(1)} kWh injected`
    })),
    points:points.map(point=>({
     ...point,
     value:round(point.value.importedToday-point.value.exportedToday,1),
     detail:`${point.value.importedToday.toFixed(1)} kWh from grid\n${point.value.exportedToday.toFixed(1)} kWh to grid`
    }))
   }
  ]
 };
}

function createDayStatisticsView(data){
 const view=text("div","plant-overview-statistics-view plant-overview-day-view");
 view.dataset.periodView="day";
 const grid=text("div","plant-overview-day-grid");
 const energy=text("div","plant-overview-day-group plant-overview-day-energy");
 energy.append(text("h3","plant-overview-day-title","Energy","14/14 medium"),createEnergyChart(data));
 const savings=text("div","plant-overview-day-group plant-overview-day-savings");
 const savingsHead=text("div","plant-overview-day-title-row");
 savingsHead.append(
  text("h3","plant-overview-day-title","Savings","14/14 medium"),
  text("strong","plant-overview-day-total",`total: kr ${data.savings.toFixed(2)}`,"14/14 medium")
 );
 savings.append(savingsHead,createSavingsChart(data));
 const self=text("div","plant-overview-day-group plant-overview-day-self");
 self.append(text("h3","plant-overview-day-title","Self-powered","14/14 medium"),createSelfPoweredChart(data));
 const current=text("div","plant-overview-day-group plant-overview-current");
 current.append(text("h3","plant-overview-day-title","Current state","14/14 medium"),createCurrentStateChart(data));
 grid.append(energy,savings,self,current);
 view.append(grid);
 return {element:view,replaceData(nextData){view.replaceChildren(createDayStatisticsView(nextData).element.firstElementChild)}};
}

function createHistoryStatisticsView(base,kind,liveRecords=null){
 const view=text("div",`plant-overview-statistics-view plant-overview-history-view is-${kind}`);
 view.dataset.periodView=kind;
  let records=liveRecords;
  let latestPeriod={mode:kind,date:new Date(STATISTICS_TODAY)};
 const grid=text("div","plant-overview-history-grid");
 const chartBySeries={};
 for(const id of ["home","solar","storage","grid"]){
  const group=text("div",`plant-overview-history-group is-${id}`);
   const title=text("h3","plant-overview-day-title",id==="home"?"Home Usage":id==="solar"?"Solar Energy":id==="storage"?"From iStorage":"Grid Usage","14/14 medium");
  const chart=createHistoryChart(kind,title.textContent);
  chartBySeries[id]=chart;
  group.append(title,chart.element);
  grid.append(group);
 }
 const combined=createCombinedHistoryChart(kind);
 combined.element.hidden=true;
 view.append(grid,combined.element);
 const update=period=>{
  latestPeriod=period;
  const snapshot=Array.isArray(records)
   ?liveHistorySnapshot(records,kind)
   :historySnapshot(base,period,kind);
  for(const series of snapshot.series)chartBySeries[series.id].update({...snapshot,...series});
  combined.update(Array.isArray(records)
   ?snapshot
   :kind==="year"?historySnapshot(base,period,kind,{dailyYear:true}):snapshot);
  view.dataset.range=snapshot.rangeLabel;
 };
 const setLayout=layout=>{
  const combinedLayout=layout==="combined";
  view.dataset.layout=layout;
  grid.hidden=combinedLayout;
  combined.element.hidden=!combinedLayout;
 };
 return {
  element:view,
  update,
  setLayout,
  setRecords(nextRecords){
   records=Array.isArray(nextRecords)?nextRecords:null;
   update(latestPeriod);
  }
 };
}

function createTotalStatisticsView(base,totalData=null){
 const view=text("div","plant-overview-statistics-view plant-overview-total-view");
 view.dataset.periodView="total";
 const totalComposition=totalData?liveSourceComposition(totalData):null;
 const cumulative=totalData
  ?{
    ...base,
    solarToday:Number(totalData.solarGenerationKwh)||0,
    homeToday:Number(totalData.loadConsumptionKwh)||0,
    gridToday:(Number(totalData.injectedKwhToGrid)||0)-(Number(totalData.purchasedKwhFromGrid)||0),
    importedToday:Number(totalData.purchasedKwhFromGrid)||0,
    exportedToday:Number(totalData.injectedKwhToGrid)||0,
    chargedToday:Number(totalData.bmsChargeKwh)||0,
    dischargedToday:Number(totalData.bmsDischargeKwh)||0,
    savings:Number(totalData.totalCost)||0,
    selfPowered:totalComposition.selfPowered,
    hasSourceBreakdown:totalComposition.hasSourceBreakdown,
    solarToHomeToday:totalComposition.solarToHome,
    batteryToHomeToday:totalComposition.batteryToHome,
    gridToHomeToday:totalComposition.gridToHome
   }
  :{
    ...base,
    solarToday:round(base.solarToday*365,1),
    homeToday:round(base.homeToday*365,1),
    gridToday:round(base.gridToday*365,1),
    importedToday:round(base.importedToday*365,1),
    exportedToday:round(base.exportedToday*365,1),
    chargedToday:round(base.chargedToday*365,1),
    dischargedToday:round(base.dischargedToday*365,1),
    savings:round(base.savings*365,2)
   };
 const metrics=text("section","plant-overview-total-metrics");
 metrics.setAttribute("aria-label","Total energy summary");
 const metricItems=[
  ["From grid",cumulative.importedToday,"kWh"],
  ["To grid",cumulative.exportedToday,"kWh"],
  ["From iStorage",cumulative.dischargedToday,"kWh"],
  ["To iStorage",cumulative.chargedToday,"kWh"],
  ["Solar energy",cumulative.solarToday,"kWh"],
  ["Home use",cumulative.homeToday,"kWh"],
  ["Self-powered",cumulative.selfPowered,"%"],
  ["Savings",cumulative.savings,"kr"]
 ];
 const metricGrid=text("div","plant-overview-total-metric-grid");
 for(const [label,value,unit] of metricItems){
  const item=text("div","plant-overview-total-metric");
  const display=unit==="kWh"
   ?value>=1000?`${(value/1000).toFixed(1)} MWh`:`${value.toFixed(1)} kWh`
   :unit==="%"
    ?`${value.toFixed(0)}%`
    :`kr ${value.toFixed(2)}`;
  item.append(
   text("span","plant-overview-total-label",label,"Caption2/Regular"),
   text("strong","plant-overview-total-value",display,"Subheadline/Emphasized")
  );
  metricGrid.append(item);
 }
 metrics.append(metricGrid);

 const savingsSection=text("section","plant-overview-total-section is-savings");
 savingsSection.append(
  text("h3","plant-overview-day-title","Savings","14/14 medium"),
  createSavingsChart(cumulative,{showValues:true})
 );
 const selfSection=text("section","plant-overview-total-section is-self");
 selfSection.append(
  text("h3","plant-overview-day-title","Self-powered","14/14 medium"),
  createSelfPoweredChart(cumulative,{idPrefix:"plant-total-self"})
 );
 view.append(metrics,savingsSection,selfSection);
 return {element:view};
}

function animateChartMarks(chart,{groupIndex=0}={}){
 const marks=[...chart.querySelectorAll(".plant-overview-chart-mark")];
 return marks.map((mark,index)=>{
  mark.getAnimations().forEach(animation=>animation.cancel());
  return mark.animate(
   [
    {clipPath:"inset(-3px 100% -3px -3px)"},
    {clipPath:"inset(-3px -3px -3px -3px)"}
   ],
   {
    duration:motionDuration("--wd-motion-chart"),
    delay:groupIndex*motionDuration("--wd-motion-stagger")*.8+index*3,
    easing:motionEasing("--wd-ease-chart"),
    fill:"backwards"
   }
  );
 });
}

function animateChartSet(charts){
 return charts.flatMap((chart,groupIndex)=>animateChartMarks(chart,{groupIndex}));
}

function createInverterStatistics(
 initialData,
 {
  glass,
  registerPanel,
  close,
  toggle,
  liveBundle: initialLiveBundle=null,
  onLivePeriodChange=null,
  today=STATISTICS_TODAY
 }={}
){
 let data=initialData;
 let liveBundle=initialLiveBundle;
 const currentToday=()=>{
  const value=typeof today==="function"?today():today;
  return value instanceof Date?new Date(value.getTime()):new Date(STATISTICS_TODAY);
 };
 const section=text("section","plant-overview-stats plant-overview-day-statistics");
 const head=text("div","plant-overview-stats-head");
 const title=text("h2","plant-overview-stats-title","Statistics","Subheadline/Emphasized");
 const actions=text("div","plant-overview-stats-actions");
 const historyRefreshState=text(
  "button",
  "plant-overview-statistics-refresh-state wd-control-state",
  "Update failed · Retry",
  "Caption2/Emphasized"
 );
 historyRefreshState.type="button";
 historyRefreshState.hidden=true;
 historyRefreshState.setAttribute("aria-live","polite");
 let layoutControl=null;
 let historyLayout="separate";
 const periodState={mode:"day",date:currentToday()};
 const dayView=createDayStatisticsView(data);
 const monthView=createHistoryStatisticsView(
  data,
  "month",
  liveBundle?.inverterMonthStatistics||null
 );
 const yearView=createHistoryStatisticsView(
  data,
  "year",
  liveBundle?.inverterYearStatistics||null
 );
 const totalView=createTotalStatisticsView(data,liveBundle?.inverterTotalStatistics||null);
 const views=text("div","plant-overview-statistics-views");
 views.append(dayView.element,monthView.element,yearView.element,totalView.element);

 const localSurfaces=[];
 let mounted=false;
 let viewAnimation=null;
 let chartAnimations=[];
 let initial=true;
 let liveRequest=0;
 let statisticsRevision=JSON.stringify([
  data,
  liveBundle?.inverterMonthStatistics||null,
  liveBundle?.inverterYearStatistics||null,
  liveBundle?.inverterTotalStatistics||null
 ]);

 function removeLocalSurfaces(){
  if(!glass)return;
  while(localSurfaces.length)glass.removeSurface(localSurfaces.pop());
 }

 function syncReadoutSurfaces(){
  if(!mounted||!glass)return;
  removeLocalSurfaces();
  glass.addSurface({host:period.element,radius:18});
  localSurfaces.push(period.element);
  const activeView=views.querySelector(".plant-overview-statistics-view:not([hidden])");
  for(const host of activeView?.querySelectorAll(".plant-overview-chart-readout")||[]){
   if(host.closest("[hidden]"))continue;
   glass.addSurface({host,radius:12,interactive:false});
   localSurfaces.push(host);
  }
 }

 function animateActiveView(){
  const activeView=views.querySelector(".plant-overview-statistics-view:not([hidden])");
  if(!activeView||reducedMotion())return;
  viewAnimation?.cancel();
  chartAnimations.forEach(animation=>animation.cancel());
  viewAnimation=activeView.animate(
   [{opacity:0,transform:"translateY(6px)"},{opacity:1,transform:"translateY(0)"}],
   {duration:motionDuration("--wd-motion-panel"),easing:motionEasing("--wd-ease-panel")}
  );
  const charts=[...activeView.querySelectorAll(".plant-overview-stat-chart")]
   .filter(chart=>!chart.closest("[hidden]"));
  chartAnimations=animateChartSet(charts);
 }

 function applyHistoryLayout({animate=true}={}){
  monthView.setLayout(historyLayout);
  yearView.setLayout(historyLayout);
  section.dataset.statisticsLayout=historyLayout;
  syncReadoutSurfaces();
  if(animate&&!initial)requestAnimationFrame(animateActiveView);
  if(!initial&&liveBundle&&onLivePeriodChange&&periodState.mode==="year"){
   void refreshLivePeriod("year",new Date(periodState.date));
  }
 }

 async function refreshLivePeriod(mode,date){
  if(!liveBundle||!onLivePeriodChange)return;
  const request=++liveRequest;
  try{
   const result=await onLivePeriodChange({mode,date:new Date(date),layout:historyLayout});
   if(request!==liveRequest)return;
   if(mode==="day"&&result)dayView.replaceData(result);
   else if(mode==="month"&&Array.isArray(result))monthView.setRecords(result);
   else if(mode==="year"&&Array.isArray(result))yearView.setRecords(result);
   historyRefreshState.hidden=true;
  }catch{
   if(request!==liveRequest)return;
   // Keep the last successful chart visible while clearly marking it as stale.
   historyRefreshState.hidden=false;
  }
 }

 function ensureLayoutControl(){
  if(layoutControl)return;
  layoutControl=createSegmentedControl({
   items:[
    {id:"separate",label:"Separate"},
    {id:"combined",label:"Combined"}
   ],
   value:historyLayout,
   label:"Statistics chart layout",
   className:"plant-statistics-layout-control",
   glass,
   onChange:layout=>{
    historyLayout=layout;
    applyHistoryLayout();
   }
  });
  actions.prepend(layoutControl.element);
 }

 function applyPeriod(period,{animate=true}={}){
  const wasInitial=initial;
  periodState.mode=period.mode;
  periodState.date=new Date(period.date.getFullYear(),period.date.getMonth(),period.date.getDate());
  if(period.mode==="day"){
   dayView.replaceData(liveBundle?data:statisticsDayData(data,periodState.date));
  }
  else if(period.mode==="month")monthView.update(periodState);
  else if(period.mode==="year")yearView.update(periodState);
  section.dataset.periodMode=period.mode;
  const isHistory=period.mode==="month"||period.mode==="year";
  if(isHistory)ensureLayoutControl();
  if(layoutControl)layoutControl.element.hidden=!isHistory;
  applyHistoryLayout({animate:false});
  const label=statisticsPeriodLabel(periodState,{today:currentToday()});
  section.setAttribute("aria-label",`Inverter statistics, ${label.toLowerCase()==="total"?"all time":label}`);
  for(const view of views.children)view.hidden=view.dataset.periodView!==period.mode;
  syncReadoutSurfaces();
  if(animate&&!initial)requestAnimationFrame(animateActiveView);
  initial=false;
  historyRefreshState.hidden=true;
  if(!wasInitial&&(period.mode==="day"||period.mode==="month"||period.mode==="year")&&liveBundle){
   void refreshLivePeriod(period.mode,new Date(periodState.date));
  }
 }

 const period=createStatisticsPeriodControl({
  glass,
  registerPanel,
  close,
  toggle,
  state:periodState,
  today:currentToday,
  maxDate:currentToday,
  onChange:nextPeriod=>applyPeriod(nextPeriod)
 });
 historyRefreshState.addEventListener("click",()=>{
  void refreshLivePeriod(periodState.mode,new Date(periodState.date));
 });
 actions.append(historyRefreshState,period.element);
 head.append(title,actions);
 monthView.update({mode:"month",date:new Date(periodState.date)});
 yearView.update({mode:"year",date:new Date(periodState.date)});
 section.append(head,views);
 applyPeriod({mode:"day",date:new Date(periodState.date)},{animate:false});

 return {
  element:section,
  controls:[],
  mountSurfaces(){
   mounted=true;
   syncReadoutSurfaces();
  },
  refresh(nextData,nextBundle){
   const nextRevision=JSON.stringify([
    nextData,
    nextBundle?.inverterMonthStatistics||null,
    nextBundle?.inverterYearStatistics||null,
    nextBundle?.inverterTotalStatistics||null
   ]);
   if(nextRevision===statisticsRevision)return false;
   data=nextData;
   liveBundle=nextBundle;
   statisticsRevision=nextRevision;
   dayView.replaceData(liveBundle?data:statisticsDayData(data,periodState.date));
   monthView.setRecords(liveBundle?.inverterMonthStatistics||null);
   yearView.setRecords(liveBundle?.inverterYearStatistics||null);
   syncReadoutSurfaces();
   return true;
  },
  destroy(){
   layoutControl?.destroy();
   removeLocalSurfaces();
  }
 };
}

function createContext(plant){
 const context=siteContextFor(plant);
 const health=HEALTH_META[healthOf(plant)]||HEALTH_META.attention;
 const connection=connectionOf(plant);
 const connectionMeta=CONNECTION_META[connection]||CONNECTION_META.offline;
 const strip=text("div","plant-overview-context");
 strip.setAttribute("aria-label","Plant context");
 const operational=text("div","plant-overview-context-group is-operational");
 operational.setAttribute("aria-label","System status");
 const environment=text("div","plant-overview-context-group is-environment");
 environment.setAttribute("aria-label","Site environment");
 const add=(icon,label,value,target,className="")=>{
  const item=text("div","plant-overview-context-item");
  if(className)item.classList.add(...className.split(/\s+/).filter(Boolean));
  item.setAttribute("aria-label",`${label}: ${value}`);
  item.title=`${label}: ${value}`;
  item.append(icon,text("span","plant-overview-context-value",value,"Footnote/Medium"));
  (label==="Running status"||label==="Communications"?operational:environment).append(item);
  return item;
 };
 add(
  healthContextIcon(plant,health),
  "Running status",
  health.label,
  operational,
  `plants-health plants-health--${health.tone}`
 );
 add(
  createConnectionGlyph(connection,{
   size:16,
   className:`plants-connection-glyph plants-connection-glyph--${connection} plant-overview-context-connection-glyph`
  }),
  "Communications",
  connectionMeta.label,
  operational,
  "plant-overview-context-item--connection"
 );
 add(
  contextIcon("cloud-sun.svg"),
  "Weather",
  context.weather,
  environment,
  "plant-overview-context-item--weather"
 );
 const locationItem=add(
  contextIcon("location-solid.svg"),
  "Location",
  `${context.location} · ${context.localTime}`,
  environment,
  "plant-overview-context-item--location"
 );
 locationItem.dataset.contextLocation=context.location;
 locationItem.dataset.contextTimeZone=context.timezone;
 strip.append(operational,environment);
 return strip;
}

export function createPlantOverview({
 plant,
 requestedDevice,
 requestedSubsystemId=null,
 liveBundle: initialLiveBundle=null,
 onLivePeriodChange=null,
 onDeviceStatisticsRequest=null,
 onTrendRequest=null,
 onSystemLogRefresh=null,
 trendGateway=null,
 onDeviceChange,
 onOpenTicket,
 onOpenNewTicket,
 onOpenSection,
 glass,
 registerPanel,
 close,
 toggle,
 toast
}){
 let liveBundle=initialLiveBundle;
 const devices=devicesFor(plant);
 const initialLiveProducts=liveProductsFor(liveBundle);
 const initialLiveProduct=initialLiveProducts.find(device =>
  device.id===requestedSubsystemId
 ) || initialLiveProducts.find(device =>
  device.type===requestedDevice
 ) || null;
 let activeProductId=initialLiveProduct?.id||null;
 let activeId=initialLiveProduct?.type||(
  devices.includes(requestedDevice)?requestedDevice:devices[0]
 );
 const root=text("div","plant-overview");
 root.dataset.activeDevice=activeId;
 root.dataset.activeSubsystem=activeProductId||"";
 const mountedSurfaces=[];
 const mountedCleanups=[];
 let liveContext=null;
 let liveStatistics=null;
 let liveLogCard=null;
 let contextClockTimer=0;
 let systemLogPollTimer=0;
 let systemLogPollGeneration=0;
 let systemLogPollInFlight=false;
 const contextClockLifecycle=new AbortController();

 function syncLiveContextClock(){
  if(!liveBundle||!liveContext)return;
  const item=liveContext.querySelector(".plant-overview-context-item--location");
  const value=item?.querySelector(".plant-overview-context-value");
  if(!item||!value)return;
  const location=item.dataset.contextLocation||liveBundle.plant.locationLabel||"Location unavailable";
  const timeZone=item.dataset.contextTimeZone||
   timeZoneForPlant(liveBundle.plant,{location});
  const localTime=formatClockTime(new Date(),{seconds:false,timeZone});
  const label=`${location} · ${localTime}`;
  if(value.textContent!==label)value.textContent=label;
  item.title=`Location: ${label}`;
  item.setAttribute("aria-label",`Location: ${label}`);
 }

 function scheduleLiveContextClock(){
  clearTimeout(contextClockTimer);
  if(!liveBundle)return;
  const delay=60_000-(Date.now()%60_000)+32;
  contextClockTimer=setTimeout(()=>{
   syncLiveContextClock();
   scheduleLiveContextClock();
  },delay);
 }

 function systemLogSignature(items=[]){
  return (Array.isArray(items)?items:[])
   .map(item=>`${item.id||item.logId||""}:${item.createdAt||""}:${item.message||""}`)
   .join("|");
 }

 function scheduleSystemLogPoll(delay=8_000){
  clearTimeout(systemLogPollTimer);
  if(!liveBundle||!onSystemLogRefresh)return;
  systemLogPollTimer=setTimeout(()=>{
   if(document.visibilityState!=="visible"){
    scheduleSystemLogPoll();
    return;
   }
   void refreshSystemLogs();
  },delay);
 }

 async function refreshSystemLogs(){
  if(!liveBundle||!onSystemLogRefresh||systemLogPollInFlight)return;
  systemLogPollInFlight=true;
  const generation=++systemLogPollGeneration;
  try{
   const page=await onSystemLogRefresh();
   if(
    generation!==systemLogPollGeneration||
    !liveBundle||
    !liveLogCard?.isConnected||
    !page
   )return;
   const previousItems=liveBundle.systemLogs?.items||[];
   const nextItems=Array.isArray(page.items)?page.items:[];
   if(systemLogSignature(previousItems)===systemLogSignature(nextItems))return;
   liveBundle={...liveBundle,systemLogs:page};
   liveLogCard.updateLogs?.(nextItems);
  }catch{
   // Realtime system logs are opportunistic; keep the last successful view.
  }finally{
   systemLogPollInFlight=false;
   if(generation===systemLogPollGeneration)scheduleSystemLogPoll();
  }
 }

 document.addEventListener("visibilitychange",()=>{
  if(document.visibilityState!=="visible")return;
  syncLiveContextClock();
  scheduleLiveContextClock();
  scheduleSystemLogPoll(0);
 },{signal:contextClockLifecycle.signal});

 function clearGlassSurfaces(){
  while(mountedCleanups.length)mountedCleanups.pop()();
  while(mountedSurfaces.length)glass?.removeSurface(mountedSurfaces.pop());
 }

 function mountGlassSurfaces(surfaces){
  if(!glass)return;
  for(const {host,radius=14,chrome=false,interactive=true} of surfaces){
   glass.addSurface({host,radius,chrome,interactive});
   mountedSurfaces.push(host);
  }
 }

 function render(){
  clearGlassSurfaces();
  if(liveBundle){
   const liveProducts=liveProductsFor(liveBundle);
   if(!liveProducts.some(product => product.id===activeProductId)){
    activeProductId=liveProducts.find(product => product.type===activeId)?.id ||
     liveProducts[0]?.id ||
     null;
   }
   const activeProduct=liveProducts.find(product => product.id===activeProductId) || null;
   if(activeProduct)activeId=activeProduct.type;
   root.dataset.activeDevice=activeId;
   root.dataset.activeSubsystem=activeProductId||"";
   const rail=createDeviceRail(
    liveBundle.plant,
    liveProducts,
    activeProductId,
    selectDeviceProduct,
    {productMode:true},
   );
   const context=createContext(liveBundle.plant);
   const flow=createFlow();
   const trend=createEnergyTrend({
    deviceType:activeId,
    initialSubSysId:activeProductId,
    live:true,
    loadLive:onTrendRequest,
    gateway:trendGateway,
    now:new Date(liveBundle.runtime?.now||Date.now()),
    timezone:liveBundle.info?.timezone||liveBundle.runtime?.timezone||undefined,
    glass,
    registerPanel,
    close,
    toggle,
    toast
   });
   const ops=createLiveOpsRail(
    liveBundle,
    (section,faultId)=>onOpenSection?.(
     section,
     activeId,
     activeProductId,
     null,
     faultId||null
    ),
    ticket=>onOpenSection?.(
     "tickets",
     activeId,
     activeProductId,
     ticket?.id||null,
     null
    )
   );
   liveLogCard=ops.querySelector(".plant-overview-live-logs");
   const statistics=activeId==="inverter"
    ?createInverterStatistics(liveStatisticsDayData(liveBundle),{
      glass,
      registerPanel,
      close,
      toggle,
      liveBundle,
      onLivePeriodChange,
      today:()=>statisticsToday(liveBundle)
     })
    :createDeviceStatistics({
      deviceType:activeId,
      subSysId:activeProductId,
      load:onDeviceStatisticsRequest
     });
   liveContext=context;
   liveStatistics=statistics;
   const canvas=text("div","plant-overview-canvas");
   canvas.classList.toggle("is-single-device",liveProducts.length<=1);
   canvas.classList.toggle("has-daily-statistics",activeId==="inverter");
   canvas.classList.toggle("has-device-statistics",activeId!=="inverter");
   if(rail)canvas.append(rail);
   canvas.append(context,flow.element,ops,trend.element,statistics.element);
   for(const card of ops.children){
    if(card._liveCleanup)mountedCleanups.push(card._liveCleanup);
   }
   if(statistics.destroy)mountedCleanups.push(statistics.destroy);
   mountedCleanups.push(trend.destroy);
   if(activeId==="inverter")statistics.element.classList.add("is-statistics-optimized");
   root.replaceChildren(canvas);
   mountGlassSurfaces(trend.controls);
   statistics.mountSurfaces?.();
   prepareAnimation();
   syncLiveContextClock();
   scheduleLiveContextClock();
   scheduleSystemLogPoll();
   return;
  }
  liveLogCard=null;
  clearTimeout(systemLogPollTimer);
  const data=overviewData(plant,activeId);
  const rail=createDeviceRail(plant,devices,activeId,selectDevice);
  const flow=createFlow();
  const trend=createEnergyTrend({
   deviceType:activeId,
   live:false,
   now:new Date(2026,9,10,14,32),
   timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC",
   glass,
   registerPanel,
   close,
   toggle,
   toast
  });
  const ops=createOpsRail(
   plant,
   ticket=>onOpenSection?.("tickets",activeId,null,ticket?.id||null),
   onOpenNewTicket,
   (section,faultId)=>onOpenSection?.(section,activeId,null,null,faultId||null)
  );
  const context=createContext(plant);
  const isInverter=activeId==="inverter";
  const stats=isInverter
   ?createInverterStatistics(data,{glass,registerPanel,close,toggle})
   :createDeviceStatistics({
     deviceType:activeId,
     subSysId:`stub:${plant.id}:${activeId}`,
     initialData:stubDeviceStatistics(plant,activeId,data)
    });
  const canvas=text("div","plant-overview-canvas");
  canvas.classList.toggle("is-single-device",devices.length<=1);
  canvas.classList.toggle("has-daily-statistics",isInverter);
  canvas.classList.toggle("has-device-statistics",!isInverter);
  if(rail)canvas.append(rail);
  canvas.append(context,flow.element,ops.element,trend.element,stats.element);
  root.replaceChildren(canvas);
  mountGlassSurfaces([
   ...trend.controls,
   ...stats.controls,
   ...ops.controls
  ]);
  stats.mountSurfaces?.();
  if(isInverter)stats.element.classList.add("is-statistics-optimized");
  mountedCleanups.push(trend.destroy);
  if(stats.destroy)mountedCleanups.push(stats.destroy);
  for(const cleanup of ops.cleanups)mountedCleanups.push(cleanup);
  prepareAnimation();
 }

 function selectDevice(deviceId){
  if(deviceId===activeId)return;
  activeId=deviceId;
  root.dataset.activeDevice=deviceId;
  onDeviceChange?.(deviceId,null);
  render();
 }

 function selectDeviceProduct(product){
  if(!product?.id||product.id===activeProductId)return;
  activeProductId=product.id;
  activeId=product.type;
  root.dataset.activeDevice=activeId;
  root.dataset.activeSubsystem=activeProductId;
  onDeviceChange?.(activeId,activeProductId);
  render();
 }

 function prepareAnimation(){
  if(reducedMotion())return;
  const stage=root.querySelector(".plant-overview-flow-stage");
  if(stage){
   stage.animate(
    [{opacity:.35,transform:"translateY(5px)"},{opacity:1,transform:"translateY(0)"}],
    {duration:motionDuration("--wd-motion-panel"),easing:motionEasing("--wd-ease-panel")}
   );
  }
  const charts=[...root.querySelectorAll(".plant-overview-stat-chart")]
   .filter(chart=>!chart.closest("[hidden]"));
  if(!charts.length)return;
  const animations=new WeakMap();
  const chartOrder=new Map(charts.map((chart,index)=>[chart,index]));
  const controller=new AbortController();
  const reveal=chart=>{
   animations.get(chart)?.forEach(animation=>animation.cancel());
   const running=animateChartMarks(chart,{groupIndex:chartOrder.get(chart)||0});
   running.forEach(animation=>{
    animation.finished.catch(()=>{});
   });
   animations.set(chart,running);
  };
  const observer=new IntersectionObserver(entries=>{
   for(const entry of entries){
    if(!entry.isIntersecting)continue;
    observer.unobserve(entry.target);
    reveal(entry.target);
   }
  },{root:root.closest(".plants-detail-viewport"),threshold:.18});
  for(const chart of charts){
   observer.observe(chart);
   chart.addEventListener("click",()=>reveal(chart),{signal:controller.signal});
  }
  mountedCleanups.push(()=>{
   observer.disconnect();
   controller.abort();
  });
 }

 render();
 return {
  element:root,
  refreshLiveBundle(nextBundle){
   const previous=liveBundle;
   const previousLogSignature=systemLogSignature(previous?.systemLogs?.items||[]);
   const previousProducts=liveProductsFor(previous);
   const nextProducts=liveProductsFor(nextBundle);
   const structureChanged=!previous ||
    previous.plant.id!==nextBundle.plant.id ||
    previous.plant.name!==nextBundle.plant.name ||
    previousProducts.map(product=>product.id).join("|")!==
      nextProducts.map(product=>product.id).join("|") ||
    !nextProducts.some(product=>product.id===activeProductId);
   liveBundle=nextBundle;
   if(structureChanged){
    if(!nextProducts.some(product=>product.id===activeProductId)){
     const nextProduct=nextProducts.find(product=>product.type===activeId)||
      nextProducts[0]||
      null;
     activeProductId=nextProduct?.id||null;
     activeId=nextProduct?.type||devicesFor(nextBundle.plant)[0];
    }
    root.dataset.activeDevice=activeId;
    root.dataset.activeSubsystem=activeProductId||"";
    render();
    return;
   }
   if(liveContext){
    const nextContext=createContext(nextBundle.plant);
    liveContext.replaceWith(nextContext);
    liveContext=nextContext;
    syncLiveContextClock();
    scheduleLiveContextClock();
   }
   if(activeId==="inverter"){
    liveStatistics?.refresh?.(
     liveStatisticsDayData(nextBundle),
     nextBundle
    );
   }
   const nextLogs=nextBundle.systemLogs?.items||[];
   if(systemLogSignature(nextLogs)!==previousLogSignature){
    liveLogCard?.updateLogs?.(nextLogs);
   }
  },
  destroy(){
   clearTimeout(contextClockTimer);
   clearTimeout(systemLogPollTimer);
   systemLogPollGeneration++;
   contextClockLifecycle.abort();
   clearGlassSurfaces();
  }
 };
}

export function createPlantSectionPlaceholder(sectionId){
 const meta=PLANT_SECTIONS[sectionId];
 const section=text("section","plant-overview-subpage");
 section.setAttribute("aria-label",meta.label);
 section.append(
  text("p","plant-overview-subpage-kicker","Plant detail","Caption2/Emphasized"),
  text("h2","plant-overview-subpage-title",meta.label,"Title2/Emphasized"),
  text("p","plant-overview-subpage-copy",meta.description,"Footnote/Regular")
 );
 return section;
}

export function createPlantDetailTabs({current="overview",onSelect=null}={}){
 const nav=text("nav","plants-detail-tabs");
 nav.setAttribute("aria-label","Plant sections");
 const list=text("div","plants-detail-tab-list wd-scope-control");
 const definitions=[
  {id:"overview",label:"Overview"},
  {id:"devices",label:"Devices"},
  {id:"site-v2",label:"Site details"}
 ];
 for(const definition of definitions){
  const selected=definition.id===current;
  const button=text("button","plants-detail-tab wd-scope-button wd-press-scale");
  button.type="button";
  button.disabled=Boolean(definition.disabled);
  if(!definition.disabled)button.classList.add("wd-control-state");
  button.classList.toggle("is-selected",selected);
  button.dataset.current=String(selected);
  button.dataset.section=definition.id;
  button.dataset.disabled=String(Boolean(definition.disabled));
  if(selected)button.setAttribute("aria-current","page");
  button.append(text("span","wd-control-label",definition.label,"Footnote/Medium"));
  if(!definition.disabled&&!selected)button.addEventListener("click",()=>onSelect?.(definition.id));
  list.append(button);
 }
 nav.append(list);
 return nav;
}
