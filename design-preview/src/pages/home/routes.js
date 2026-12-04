// Single source of truth for the routes the shell can show. Adding a page
// means one entry here plus a page module under ../<route>/.
//
// `path` is the canonical browser URL. The workspace keeps its tab history in
// memory, but the address bar and reloads always resolve through this table so
// `/plants` or `/plants/p02` cannot silently fall back to Home.
import {isPlantSection,isPlantTab} from "../plants/sections.js";
import {authPathForScreen,authScreenFromPath,authScreenTitle} from "../auth/screens.js";

export const ROUTE_CATALOG={
 home:{title:"Home",icon:null,path:"/home"},
 plants:{title:"Plants",icon:"asset-6.svg",path:"/plants"},
 service:{title:"Service ticket",icon:"asset-7.svg",path:"/service"},
 statistics:{title:"Statistics",icon:"statistics.svg",path:"/statistics"},
 cell:{title:"Cell balance",icon:"cell-balance.svg",path:"/cell-balance"},
 module:{title:"Module balance",icon:"module-balance.svg",path:"/module-balance"},
 track:{title:"Device track",icon:"device-track.svg",path:"/device-track"},
 org:{title:"Wattsonic Technology",icon:"organisation.svg",path:"/organisation"},
 "your-teams":{title:"Your teams",icon:"teams.svg",path:"/teams"},
 "end-users":{title:"End users",icon:"user.svg",path:"/users"},
 auth:{title:"Account",icon:null,path:"/login"}
};
export const SEARCH_QUICK_LINKS=["home","plants","service","track"];
const PATH_TO_ROUTE=new Map(Object.entries(ROUTE_CATALOG).map(([route,definition])=>[definition.path,route]));
const PLANT_DETAIL_PATH=/^\/plants\/([^/]+)(?:\/([^/]+))?(?:\/([^/]+))?$/;
const SERVICE_DETAIL_PATH=/^\/service\/([^/]+)$/;
const PLANT_FILTER_VALUES=Object.freeze({
 connection:new Set(["online"]),
 status:new Set(["attention"])
});
const PLANT_DEVICE_VALUES=new Set(["inverter","bms","heater"]);
const INITIALIZATION_VARIANTS=new Set(["20kw","50kw"]);

function initializationVariant(pathname){
 const match=/^\/setup\/(20kw|50kw)$/.exec(pathname);
 return match&&INITIALIZATION_VARIANTS.has(match[1])?match[1]:null;
}

function normalizePath(pathname){
 const value=String(pathname||"/");
 const withLeadingSlash=value.startsWith("/")?value:`/${value}`;
 return withLeadingSlash.length>1?withLeadingSlash.replace(/\/+$/,""):withLeadingSlash;
}

// Translate a location into the shell's route + params. Unknown URLs stay
// explicit (`route:null`) instead of being rewritten to Home, so a bad deep
// link is visibly a not-found state and a refresh cannot hide it.
function plantFiltersFromSearch(search){
 const values=new URLSearchParams(search||"");
 const params={};
 for(const [key,allowed] of Object.entries(PLANT_FILTER_VALUES)){
  const value=values.get(key);
  if(allowed.has(value))params[key]=value;
 }
 return params;
}

export function routeFromPath(pathname,search=""){
 const path=normalizePath(pathname);
 const authScreen=authScreenFromPath(path);
 if(authScreen)return {route:"auth",params:{screen:authScreen}};
 const setupVariant=initializationVariant(path);
 if(setupVariant){
  return {route:"plants",params:{
   plantId:"p25",
   device:"inverter",
   section:"devices",
   settings:true,
   standalone:true,
   setupVariant,
   standalonePath:path
  }};
 }
 if(path==="/settings"){
  return {route:"plants",params:{
   plantId:"p25",
   device:"inverter",
   section:"devices",
   settings:true,
   standalone:true,
   standalonePath:"/settings"
  }};
 }
 if(path==="/"||path==="/home"||path==="/home.html"||path==="/index.html"){
  return {route:"home",params:{}};
 }
 if(path==="/plants")return {route:"plants",params:plantFiltersFromSearch(search)};
 const detail=path.match(PLANT_DETAIL_PATH);
 if(detail){
  let plantId;
  try{plantId=decodeURIComponent(detail[1]);}catch{/* malformed escape */ }
  if(plantId&&!plantId.includes("/")){
   const values=new URLSearchParams(search||"");
   const device=values.get("device");
   const subsystem=values.get("subsystem");
   const serial=values.get("serial");
   const ticketId=values.get("ticketId");
   const faultId=values.get("faultId");
   const logId=values.get("logId");
   const standalone=values.get("standalone")==="1";
   const segment=detail[2];
   const childSegment=detail[3];
   const shared={
    plantId,
    ...(PLANT_DEVICE_VALUES.has(device)?{device}:{}),
    ...(subsystem?{subsystem}:{}),
    ...(serial?{serial}:{}),
    ...(segment==="tickets"&&ticketId?{ticketId}:{}),
    ...(segment==="faults"&&faultId?{faultId}:{}),
    ...(segment==="logs"&&logId?{logId}:{}),
    ...(standalone?{standalone:true}:{})
   };
   if(segment==="devices"&&childSegment==="inverter-settings"){
    return {route:"plants",params:{...shared,section:"devices",settings:true}};
   }
   if(childSegment)return {route:null,params:{},notFound:true};
   if(segment&&isPlantTab(segment))return {route:"plants",params:{...shared,tab:segment}};
   if(segment&&!isPlantSection(segment))return {route:null,params:{},notFound:true};
   return {route:"plants",params:{...shared,...(segment?{section:segment}:{})}};
  }
  return {route:null,params:{},notFound:true};
 }
 if(path==="/service")return {route:"service",params:{}};
 if(path==="/service/new"){
  const values=new URLSearchParams(search||"");
  const plantId=values.get("plantId");
  const plantName=values.get("plantName");
  return {
   route:"service",
   params:{
    newTicket:true,
    ...(plantId?{plantId}:{}),
    ...(plantName?{plantName}:{})
   }
  };
 }
 const serviceDetail=path.match(SERVICE_DETAIL_PATH);
 if(serviceDetail){
  let ticketId;
  try{ticketId=decodeURIComponent(serviceDetail[1]);}catch{/* malformed escape */ }
  if(ticketId&&!ticketId.includes("/"))return {route:"service",params:{ticketId}};
  return {route:null,params:{},notFound:true};
 }
 if(path==="/cell-balance"){
  const values=new URLSearchParams(search||"");
  const taskId=values.get("taskId");
  const device=values.get("device");
  const subsystem=values.get("subsystem");
  return {
   route:"cell",
   params:{
    ...(taskId?{taskId}:{}),
    ...(PLANT_DEVICE_VALUES.has(device)?{device}:{}),
    ...(subsystem?{subsystem}:{})
   }
  };
 }
 if(path==="/teams"){
  const values=new URLSearchParams(search||"");
  const companyId=values.get("companyId");
  return {
   route:"your-teams",
   params:{
    ...(companyId?{companyId}:{})
   }
  };
 }
 const route=PATH_TO_ROUTE.get(path);
 if(route)return {route,params:{}};
 return {route:null,params:{},notFound:true};
}

// The detail URL is part of the route contract, not page-local state.
export function pathForRoute(route,params={}){
 if(route==="auth")return authPathForScreen(params?.screen);
 if(route==="plants"&&params?.plantId){
  if(params?.setupVariant&&params?.standalonePath)return params.standalonePath;
  if(params?.settings&&params?.standalonePath)return params.standalonePath;
  const child=params?.settings&&params?.section==="devices"
   ?"/devices/inverter-settings"
   :isPlantTab(params?.tab)
    ?`/${params.tab}`
    :isPlantSection(params?.section)?`/${params.section}`:"";
  const path=`/plants/${encodeURIComponent(String(params.plantId))}${child}`;
  const search=new URLSearchParams();
  if(PLANT_DEVICE_VALUES.has(params?.device))search.set("device",params.device);
  if(params?.subsystem)search.set("subsystem",params.subsystem);
  if(params?.serial)search.set("serial",params.serial);
  if(params?.section==="tickets"&&params?.ticketId)search.set("ticketId",params.ticketId);
  if(params?.section==="faults"&&params?.faultId)search.set("faultId",params.faultId);
  if(params?.section==="logs"&&params?.logId)search.set("logId",params.logId);
  if(params?.settings&&params?.standalone)search.set("standalone","1");
  const query=search.toString();
  return query?`${path}?${query}`:path;
 }
 if(route==="service"&&params?.newTicket){
  const search=new URLSearchParams();
  if(params?.plantId)search.set("plantId",params.plantId);
  if(params?.plantName)search.set("plantName",params.plantName);
  const query=search.toString();
  return query?`/service/new?${query}`:"/service/new";
 }
 if(route==="service"&&params?.ticketId)return `/service/${encodeURIComponent(String(params.ticketId))}`;
 if(route==="plants"){
  const search=new URLSearchParams();
  for(const [key,allowed] of Object.entries(PLANT_FILTER_VALUES)){
   if(allowed.has(params?.[key]))search.set(key,params[key]);
  }
  const query=search.toString();
  return query?`/plants?${query}`:"/plants";
 }
 if(route==="cell"){
  const search=new URLSearchParams();
  if(params?.taskId)search.set("taskId",String(params.taskId));
  if(PLANT_DEVICE_VALUES.has(params?.device))search.set("device",params.device);
  if(params?.subsystem)search.set("subsystem",params.subsystem);
  const query=search.toString();
  return query?`/cell-balance?${query}`:"/cell-balance";
 }
 if(route==="your-teams"&&params?.companyId){
  return `/teams?companyId=${encodeURIComponent(String(params.companyId))}`;
 }
 return ROUTE_CATALOG[route]?.path??null;
}

export function displayTitle(route,params={}){
 if(route==="auth")return authScreenTitle(params?.screen);
 return route==="statistics"?"Statistics (coming soon)":ROUTE_CATALOG[route]?.title||"Home";
}

export function documentTitle(route,params={},resourceName=""){
 if(!route)return "WattDesk · Page not found";
 if(route==="auth")return `WattDesk · ${authScreenTitle(params?.screen)}`;
 if(route==="plants"&&INITIALIZATION_VARIANTS.has(params?.setupVariant)){
  return `WattDesk · Initial setup · ${params.setupVariant==="50kw"?"50 kW":"20 kW"}`;
 }
 if(route==="plants"&&params?.settings)return `WattDesk · Inverter settings${resourceName?` · ${resourceName}`:""}`;
 if(route==="plants"&&params?.plantId)return `WattDesk · ${resourceName||"Plant not found"}`;
 if(route==="service"&&params?.newTicket)return "WattDesk · New ticket";
 if(route==="service"&&params?.ticketId)return `WattDesk · ${resourceName||"Ticket not found"}`;
 return `WattDesk · ${displayTitle(route,params).replace(" (coming soon)","")}`;
}

// Search stays local until a real index endpoint exists. Pages come from the
// route catalog; sites and people are the design's static examples.
export function buildSearchIndex(){
 return [
  ...Object.entries(ROUTE_CATALOG).filter(([route])=>route!=="statistics"&&route!=="auth").map(([route,definition],index)=>({
   id:`page-${route}`,title:definition.title,group:"Pages",route,iconFile:definition.icon,order:index,
   quickLink:SEARCH_QUICK_LINKS.includes(route)
  })),
  ...["Summit Energy Hub","Eastshore Power Plant","Green Valley Wind Farm","Sunrise Solar Station"].map((title,index)=>({
   id:`site-${index}`,title,group:"Sites",order:index,iconFile:"statistics.svg",comingSoon:true
  })),
  {id:"device-cell",title:"Cell balance",group:"Devices",route:"cell",iconFile:"cell-balance.svg",order:0,quickLink:true},
  {id:"device-module",title:"Module balance",group:"Devices",route:"module",iconFile:"module-balance.svg",order:1},
  {id:"device-track",title:"Device track",group:"Devices",route:"track",iconFile:"device-track.svg",order:2},
  {id:"tool-service",title:"Service ticket",group:"Tools",route:"service",iconFile:"asset-7.svg",order:0},
  {id:"tool-statistics",title:"Statistics",group:"Tools",route:"statistics",iconFile:"statistics.svg",order:1},
  {id:"person-carl",title:"Carl Wang",group:"People",order:0,iconFile:"user.svg",comingSoon:true},
  {id:"org-wattsonic",title:"Wattsonic Technology",group:"People",route:"org",iconFile:"organisation.svg",order:1}
 ];
}
