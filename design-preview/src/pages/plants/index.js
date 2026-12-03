// Plants list and `/plants/:id` preview surface.
// Everything here is client-side: sample rows from ./data.js, filters, sorting,
// column visibility and bookmarks stay in this module (bookmarks persist in
// localStorage). There is no backend or permission model, and the detail
// surface is explicitly a placeholder rather than invented device controls.
import {createTextElement as text} from "../../foundations/dom.js";
import {assetURL,createMaskedIcon as maskedIcon,opaqueMaskURL} from "../../components/icons.js";
import {createStandardButton} from "../../components/controls.js";
import {menuHeading,menuList,mountMenu} from "../../components/menu-popover.js";
import {prepareControlStates,prepareIconMasks} from "../../components/control-states.js";
import {createPageHeader,createPageHeaderAction} from "../../components/page-header.js";
import {createSearchField} from "../../components/search-surface.js";
import {createScrollFeedback} from "../../components/scroll-feedback.js";
import {createTimeLabel} from "../../components/time-label.js";
import {createHoverPanelBinder} from "../../components/hover-panel.js";
import {createDialogTitleIcon,createModalDialog} from "../../components/modal-dialog.js";
import {createConfirmDialog} from "../../components/confirm-dialog.js";
import {
 clearPlantsCache,
 readPlantsCache,
 writePlantsCache
} from "../../services/plants-cache.js";
import {
 clearPlantDetailCache,
 readPlantDetailCache,
 writePlantDetailCache
} from "../../services/plant-detail-cache.js";
import {motionDuration,motionEasing,reducedMotion} from "../../foundations/motion.js";
import {createPlantDetailTabs,createPlantOverview,createPlantSectionPlaceholder,siteContextFor} from "./detail.js";
import {createPlantDevices,resolvePlantDevice} from "./devices.js";
import {openInverterSettings} from "../inverter-settings/index.js";
import {openInitializationWizard} from "../inverter-settings/initialization.js";
import {createConnectionGlyph as connectionGlyph} from "./connection-icon.js";
import {
 COUNTRY_SELECT_OPTIONS,
 CURRENCY_OPTIONS,
 TIMEZONE_OPTIONS,
 createPlantSiteDetails,
 defaultSiteDetails
} from "./site-details.js";
import {createPlantSiteDetailsV2} from "./site-details-v2.js";
import {createPlantFaults} from "./faults.js";
import {createPlantSystemLog} from "./system-log.js";
import {systemLogItemsForPlant} from "./system-log-data.js";
import {createServiceTicketPage} from "../service-ticket/index.js";
import {buildLivePlantDetail} from "./live-detail.js";
import {trendLegendVisible} from "./trend-field-meta.js";
import {PLANT_SECTIONS} from "./sections.js";
import {apiUserMessage} from "../../services/api-errors.js";
import {
 COMPANY_TREE,CONNECTION_META,DEVICES,HEALTH_META,PLANTS,AUTO_CREATED_TOOLTIP,
 companyLabel,connectionOf,deviceLabel,distributorLabel,healthOf,plantById
} from "./data.js";

const BOOKMARK_KEY="wattdesk.plants.bookmarks.v1";
const DEFAULT_DIR={name:"asc",power:"desc",status:"asc",firmware:"desc",updated:"desc"};

// Column order is the single source for the header, the colgroup and the
// "Columns" menu. The bookmark is its own leading control column: it owns the
// left edge of both the table and its header, so the title "Plants" starts on
// that same line. Connection is a compact icon immediately before the name,
// because the two are read together as one identity block.
const DEFAULT_HIDDEN=["company"];
const COLUMNS=[
 {id:"bookmark",label:"Bookmark",control:true,width:"32px",fixed:true,locked:true},
 // Connection has no visible header label and no text in the row.
 {id:"connection",label:"Connection",width:"28px",fixed:true,iconOnly:true,locked:true},
 // Minimum widths preserve every label and the full SN. The value columns stay
 // close to their content so each group reads as one unit; the name carries
 // most of the elastic width because it is the only truncating field, and the
 // right-hand columns still receive a share so the row keeps moving when the
 // panel grows instead of parking the spare width on the left.
 {id:"name",label:"Plant name",sortable:true,width:"176px",grow:1,wideGrow:.7,locked:true},
 {id:"device",label:"Device",sortable:false,width:"148px",grow:.035,wideGrow:.1},
 // The header label and its sort caret decide the minimum, not the value, so
 // "Power" never truncates to "Po…" in the narrow layout.
 {id:"power",label:"Power",sortable:true,width:"60px",grow:.015,wideGrow:.04},
 {id:"status",label:"Status",sortable:true,width:"132px",grow:.045,wideGrow:.16},
 {id:"sn",label:"SN",sortable:false,width:"196px",grow:.045,wideGrow:.2,mono:true},
 // The visible header is shortened to "Firmware" so the column can stay as
 // narrow as its versions; the Columns menu keeps the full "Software version"
 // name, and the header button carries it as its accessible label.
 {id:"firmware",label:"Software version",headerLabel:"Firmware",sortable:true,width:"84px",wideGrow:.08,mono:true},
 // The time column keeps only the width its header and time strings need, so
 // the group sits against the table's right edge instead of expanding into a
 // wide empty strip. The reclaimed width stays with the middle columns.
 {id:"updated",label:"Last update",sortable:true,width:"112px",wideGrow:.12},
 {id:"company",label:"Company",sortable:false,width:"176px",fixed:true}
];

const FILTER_CATEGORIES=Object.freeze([
 {id:"company",label:"Company",icon:"organisation.svg",kind:"company",search:true},
 {id:"device",label:"Device",icon:"plants/icons/device.svg",kind:"options"},
 {id:"connection",label:"Connection",icon:"plants/icons/company.svg",kind:"options"},
 {id:"status",label:"Running status",icon:"plants/icons/status.svg",kind:"options"}
]);

function flattenCompanies(nodes,depth=0,parentId=null){
 return nodes.flatMap(node=>[
  {id:node.id,label:node.label,depth,parentId,children:node.children||[]},
  ...flattenCompanies(node.children||[],depth+1,node.id)
 ]);
}

const COMPANY_NODES=Object.freeze(flattenCompanies(COMPANY_TREE));
const COMPANY_BY_ID=new Map(COMPANY_NODES.map(node=>[node.id,node]));
const VISIBILITY_ICON=Object.freeze({
 visible:"plants/icons/eye.svg",
 hidden:"plants/icons/eye-closed.svg"
});
const FILTER_PANEL_WIDTH=260;
const FILTER_COMPANY_PANEL_WIDTH=288;
const FILTER_OPTION_PANEL_WIDTH=208;
const COLUMN_PANEL_WIDTH=220;
const FILTER_HOVER_INTENT=380;

const collator=new Intl.Collator(undefined,{numeric:true,sensitivity:"base"});

function readBookmarks(){
 try{
  const raw=JSON.parse(localStorage.getItem(BOOKMARK_KEY)||"[]");
  return new Set(Array.isArray(raw)?raw.filter(id=>typeof id==="string"):[]);
 }catch{
  return new Set();
 }
}

function writeBookmarks(set){
 try{localStorage.setItem(BOOKMARK_KEY,JSON.stringify([...set]));}catch{/* session only */}
}

function versionParts(value){
 return String(value||"").replace(/^v/i,"").split(/[^0-9]+/).filter(Boolean).map(Number);
}

function compareVersion(a,b){
 const left=versionParts(a),right=versionParts(b);
 for(let index=0;index<Math.max(left.length,right.length);index+=1){
  const delta=(left[index]||0)-(right[index]||0);
  if(delta)return delta;
 }
 return 0;
}

function formatPower(plant){
 if(plant.powerLabel)return plant.powerLabel;
 if(plant.powerKw===null||plant.powerKw===undefined)return "--";
 const magnitude=Math.abs(plant.powerKw).toFixed(1);
 if(!plant.powerSigned)return magnitude;
 if(plant.powerKw>0)return `+${magnitude}`;
 if(plant.powerKw<0)return `−${magnitude}`;
 return magnitude;
}

// The bookmark glyph shares the supplied 24px export geometry.
const ICON_NS="http://www.w3.org/2000/svg";
const BOOKMARK_PATH="M21 11.0975V16.0909C21 19.1875 21 20.7358 20.2659 21.4123C19.9158 21.735 19.4739 21.9377 19.0031 21.9915C18.016 22.1045 16.8633 21.0849 14.5578 19.0458C13.5388 18.1445 13.0292 17.6938 12.4397 17.5751C12.1494 17.5166 11.8506 17.5166 11.5603 17.5751C10.9708 17.6938 10.4612 18.1445 9.44216 19.0458C7.13673 21.0849 5.98402 22.1045 4.99692 21.9915C4.52615 21.9377 4.08421 21.735 3.73411 21.4123C3 20.7358 3 19.1875 3 16.0909V11.0975C3 6.80891 3 4.6646 4.31802 3.3323C5.63604 2 7.75736 2 12 2C16.2426 2 18.364 2 19.682 3.3323C21 4.6646 21 6.80891 21 11.0975ZM8.25 6C8.25 5.58579 8.58579 5.25 9 5.25H15C15.4142 5.25 15.75 5.58579 15.75 6C15.75 6.41421 15.4142 6.75 15 6.75H9C8.58579 6.75 8.25 6.41421 8.25 6Z";

function svgIcon(className,size){
 const svg=document.createElementNS(ICON_NS,"svg");
 svg.setAttribute("viewBox","0 0 24 24");
 svg.setAttribute("width",String(size));
 svg.setAttribute("height",String(size));
 svg.setAttribute("fill","none");
 svg.setAttribute("aria-hidden","true");
 svg.setAttribute("focusable","false");
 for(const token of className.split(/\s+/).filter(Boolean))svg.classList.add(token);
 return svg;
}

function bookmarkGlyph(){
 const svg=svgIcon("plants-bookmark-glyph",18);
 const path=document.createElementNS(ICON_NS,"path");
 path.setAttribute("d",BOOKMARK_PATH);
 path.setAttribute("fill","currentColor");
 path.setAttribute("fill-rule","evenodd");
 path.setAttribute("clip-rule","evenodd");
 svg.append(path);
 return svg;
}

export function createPlantsPage({
 glass,registerPanel,close,toggle,reposition,toast,onOpenPlant,onBackToList,onRouteParamsChange,
 onOpenTicket,onOpenNewTicket,onOpenPlantSection,onOpenModuleBalance,onPlantTitleChange,
 onCellBalanceTasksCreated,onModuleBalanceTasksChanged,moduleBalanceRepository=null,cellBalanceRepository=null,repository=null
}){
 const element=document.createElement("section");
 element.className="plants-view";
 element.id="plants-view";
 element.hidden=true;
 element.setAttribute("aria-label","Plants");

 const state={
  query:"",
  filters:Object.fromEntries(FILTER_CATEGORIES.map(category=>[category.id,new Set()])),
  sort:{key:"updated",dir:DEFAULT_DIR.updated},
  hidden:new Set(DEFAULT_HIDDEN),
  bookmarks:readBookmarks()
 };
 const dataState={
  live:Boolean(repository&&repository.source!=="stub"),
  rows:PLANTS,
  total:PLANTS.length,
  loaded:!repository||repository.source==="stub",
  loading:false,
  error:null,
  authRequired:false,
  emptyAction:"clear",
  cacheBacked:false
 };
 const cachedPlants=dataState.live?readPlantsCache(repository.source):null;
 if(cachedPlants){
  dataState.rows=cachedPlants.items;
  dataState.total=cachedPlants.total;
  dataState.loaded=true;
  dataState.cacheBacked=true;
 }
 let liveCountryOptions=[];
 let liveCountryRequest=null;
 let liveTimezoneOptions=[];
 let liveCurrencyOptions=[];
 let liveDictionaryRequest=null;
 const liveAreaOptionsByCountry=new Map();
 const liveAreaRequests=new Map();
 const liveContactsByCompany=new Map();
 const liveContactRequests=new Map();
 async function ensureLiveCountries(){
  if(!dataState.live)return COUNTRY_SELECT_OPTIONS;
  if(liveCountryOptions.length)return liveCountryOptions;
  if(!liveCountryRequest){
   liveCountryRequest=repository.listCountries()
    .then(rows=>{
     liveCountryOptions=rows
      .map(row=>({
       value:String(row.areaCode||"").trim().toUpperCase(),
       label:String(row.commonName||row.localName||row.areaCode||"").trim()
      }))
      .filter(option=>option.value&&option.label)
      .sort((left,right)=>left.label.localeCompare(right.label));
     return liveCountryOptions.length?liveCountryOptions:COUNTRY_SELECT_OPTIONS;
    })
    .catch(()=>COUNTRY_SELECT_OPTIONS)
    .finally(()=>{
     liveCountryRequest=null;
    });
  }
  return liveCountryRequest;
 }
 if(dataState.live)void ensureLiveCountries();
 async function ensureLiveDictionaries(){
  if(!dataState.live)return {
   timezones:[],
   currencies:[]
  };
  if(liveTimezoneOptions.length&&liveCurrencyOptions.length){
   return {timezones:liveTimezoneOptions,currencies:liveCurrencyOptions};
  }
  if(!liveDictionaryRequest){
   liveDictionaryRequest=Promise.all([
    repository.listTimezones().catch(()=>[]),
    repository.listCurrencies().catch(()=>[])
   ]).then(([timezones,currencies])=>{
    liveTimezoneOptions=timezones.map(row=>{
     const rule=String(row.value||"").match(/^UTC[+-]\d{2}:\d{2}/)?.[0]||"";
     return {
      value:String(row.key||""),
      label:String(row.key||""),
      description:rule
     };
    }).filter(option=>option.value);
    liveCurrencyOptions=currencies.map(row=>({
     value:String(row.key||""),
     label:String(row.key||""),
     description:String(row.value||row.desc||"")
    })).filter(option=>option.value);
    return {timezones:liveTimezoneOptions,currencies:liveCurrencyOptions};
   }).finally(()=>{
    liveDictionaryRequest=null;
   });
  }
  return liveDictionaryRequest;
 }
 async function loadLiveAreas(countryCode){
  if(!dataState.live||!countryCode)return [];
  const key=String(countryCode).trim().toUpperCase();
  if(liveAreaOptionsByCountry.has(key))return liveAreaOptionsByCountry.get(key);
  if(!liveAreaRequests.has(key)){
   liveAreaRequests.set(
    key,
    repository.listAreas(key)
     .then(rows=>{
      const options=rows.map(row=>({
       value:String(row.areaCode||row.value||row.key||""),
       label:String(row.areaCode||row.value||row.key||"")
      })).filter(option=>option.value);
      liveAreaOptionsByCountry.set(key,options);
      return options;
     })
     .catch(()=>[])
     .finally(()=>liveAreaRequests.delete(key))
   );
  }
  return liveAreaRequests.get(key);
 }
 async function loadLiveContacts(companyId){
  if(!dataState.live||!companyId)return [];
  const key=String(companyId);
  if(liveContactsByCompany.has(key))return liveContactsByCompany.get(key);
  if(!liveContactRequests.has(key)){
   liveContactRequests.set(
    key,
    repository.listCompanyUsers(key)
     .then(rows=>{
      const options=rows
       .filter(row=>row.status!==0)
       .map(row=>({
        value:String(row.userId||""),
        label:String(row.name||row.email||""),
        description:String(row.email||""),
        email:String(row.email||""),
        phone:String(row.mobile||"")
       }))
       .filter(option=>option.value);
      liveContactsByCompany.set(key,options);
      return options;
     })
     .catch(()=>[])
     .finally(()=>liveContactRequests.delete(key))
   );
  }
  return liveContactRequests.get(key);
 }
 if(dataState.live)void ensureLiveDictionaries();
 let activeCompanyTree=cachedPlants?.companyTree
  ?[cachedPlants.companyTree]
  :COMPANY_TREE;
 let activeCompanyNodes=Object.freeze(flattenCompanies(activeCompanyTree));
 let activeCompanyById=new Map(activeCompanyNodes.map(node=>[node.id,node]));
 const hoverDisposers=[];
 const bindHoverPanel=createHoverPanelBinder({
  registerPanel,
  closePanels:close,
  addDisposer:dispose=>hoverDisposers.push(dispose)
 });
 if(dataState.live){
  if(!cachedPlants){
   dataState.rows=[];
   dataState.total=0;
   dataState.loaded=false;
  }else{
   state.bookmarks.clear();
   for(const plant of dataState.rows){
    if(plant.focus)state.bookmarks.add(plant.id);
   }
  }
 }

 // ── Shell: header, toolbar, chips, table, empty ──────────────────────────
 const inner=text("div","plants-inner");

 const {element:header,actions}=createPageHeader({
  breadcrumb:[{label:"Plants"}],
  className:"plants-header",
  headingClassName:"plants-heading"
 });
 const newButton=createPageHeaderAction({
  label:"New plant",
  icon:maskedIcon(assetURL("plants/plus.svg"),"plants-icon"),
  className:"plants-new",
  onClick:()=>{
   toast("Plant creation is a preview in this build — no plant was created");
  }
 });
 actions.append(newButton);

 const toolbar=text("div","plants-toolbar");
 // Shared search field: glyph, clear control and glass material all come from
 // `createSearchField`. Its compact size is the same 36px control as the
 // sidebar Quick search; only the width stays page-specific.
 const {field:searchShell,input}=createSearchField({
  glass,
  placeholder:"Search plants, installers or SN",
  label:"Search plants, installers or SN",
  className:"plants-search",
  // Match the sidebar Quick search rather than the 46px Home capsule.
  size:"compact",
  // Unlike the anchored Home/fullscreen search surfaces, this field narrows
  // the table below it instead of opening a result sheet, so it can use the
  // shared glass hover/press depth like the rest of the toolbar.
  scalable:true
 });
 input.setAttribute("role","searchbox");
 input.removeAttribute("aria-autocomplete");
 input.addEventListener("input",()=>{
  state.query=input.value;
  render();
 });

 // Filters, column display and refresh use the shared 36px circular glass
 // button. Only the activity dot stays page-specific.
 const filterTrigger=createStandardButton({
  label:"Filters",
  iconOnly:true,
  className:"plants-icon-button",
  icon:maskedIcon(assetURL("plants/filter.svg"),"plants-icon plants-icon--16")
 });
 filterTrigger.dataset.dot="false";

 const columnTrigger=createStandardButton({
  label:"Columns",
  iconOnly:true,
  className:"plants-icon-button",
  icon:maskedIcon(assetURL("plants/columns.svg"),"plants-icon plants-icon--16")
 });
 columnTrigger.dataset.dot="false";
 const columnMenuRight=()=>{
  const rect=columnTrigger.getBoundingClientRect();
  const left=Math.max(12,Math.min(rect.left,innerWidth-COLUMN_PANEL_WIDTH-12));
  return left+COLUMN_PANEL_WIDTH;
 };

 const toolbarSpacer=text("div","plants-toolbar-spacer");
 const refreshIcon=maskedIcon(assetURL("light/imgLinearArrowsRefresh.svg"),"plants-icon plants-icon--16");
 const refresh=createStandardButton({
  label:"Refresh plants",
  iconOnly:true,
  className:"plants-icon-button",
  icon:refreshIcon
 });

 const toolbarActions=text("div","plants-toolbar-actions");
 toolbarActions.append(filterTrigger,columnTrigger,refresh);
 toolbar.append(searchShell,toolbarSpacer,toolbarActions);

 const chips=text("div","plants-chips");
 chips.hidden=true;
 chips.setAttribute("role","group");
 chips.setAttribute("aria-label","Active filters");
 const chipList=text("div","plants-chip-list");
 const chipAdd=text("button","plants-filter-add wd-control-state");
 chipAdd.type="button";
 chipAdd.setAttribute("aria-label","Add filter");
 chipAdd.title="Add filter";
 chipAdd.append(maskedIcon(assetURL("plants/plus.svg"),"plants-icon plants-icon--14"));
 chipAdd.addEventListener("click",()=>toggle(chipAdd,()=>filterPanel(chipAdd)));
 const chipClear=text("button","plants-clear wd-control-state");
 chipClear.type="button";
 chipClear.append(text("span","plants-clear-label wd-control-label","Clear","Footnote/Regular"));
 chipClear.addEventListener("click",clearFilters);
 chips.append(chipList,chipClear);

 const scrollShell=text("div","plants-table-shell");
 const scroll=text("div","plants-table-scroll");
 scroll.tabIndex=0;
 const table=text("table","plants-table");
 const caption=text("caption","plants-caption","Plants with connection and running status, power, firmware and last update.");
 const colgroup=document.createElement("colgroup");
 const tbody=document.createElement("tbody");
 tbody.id="plants-rows";
 table.append(caption,colgroup,tbody);
 const tableHeader=text("div","plants-table-header");
 const headerTable=text("table","plants-table-header-table");
 const headerColgroup=document.createElement("colgroup");
 const thead=document.createElement("thead");
 headerTable.append(headerColgroup,thead);
 tableHeader.append(headerTable);
 scroll.append(table);
 scrollShell.append(tableHeader,scroll);
 const scrollFeedback=createScrollFeedback({
  host:scrollShell,
  viewport:scroll,
  content:table,
  preserveBottomOnShrink:true,
  topInset:()=>scroll.offsetTop,
  bottomInset:10
 });
 const syncHeaderScroll=()=>{
  headerTable.style.transform=`translateX(${-scroll.scrollLeft}px)`;
 };
 scroll.addEventListener("scroll",syncHeaderScroll,{passive:true});

 const empty=text("div","plants-empty");
 empty.hidden=true;
 const emptyTitle=text("p","plants-empty-title",undefined,"Subheadline/Emphasized");
 const emptyBody=text("p","plants-empty-body",undefined,"Footnote/Regular");
 const emptyAction=createStandardButton({
  label:"Clear filters",
  className:"plants-empty-action"
 });
 emptyAction.addEventListener("click",()=>{
  if(dataState.emptyAction==="signin"){
   location.assign(`/dev/api-login.html?next=${encodeURIComponent(location.pathname+location.search)}`);
   return;
  }
  if(dataState.emptyAction==="retry"){
   void loadLiveData({force:true});
   return;
  }
  input.value="";
  state.query="";
  clearFilters();
 });
 empty.append(emptyTitle,emptyBody,emptyAction);

 // `/plants/:id` is a real location, but the detail surface is not designed
 // yet. Keep the route and refresh behaviour real, and label this surface
 // plainly as a preview placeholder instead of inventing device controls.
 const detail=text("section","plants-detail");
 detail.hidden=true;
 detail.setAttribute("aria-labelledby","plants-detail-title");
 const detailHeaderHost=text("div","plants-detail-header-host");
 const detailTabsHost=text("div","plants-detail-tabs-host");
 const detailViewport=text("div","plants-detail-viewport");
 detailViewport.tabIndex=0;
 const detailInner=text("div","plants-detail-inner");
 function leaveDetail(){
  if(activeSiteDetailsController?.hasUnsavedChanges()){
   toast("Save or cancel the Site details changes before leaving");
   return;
  }
  if(onBackToList)onBackToList();
  else show();
 }
 const detailA11y=text("div","plants-detail-a11y");
 const detailKicker=text("p","plants-detail-kicker","Plant","Caption1/Emphasized");
 const detailTitle=text("h1","plants-detail-title");
 detailTitle.id="plants-detail-title";
 const detailMeta=text("p","plants-detail-meta",undefined,"Footnote/Regular");
 const detailNote=text("p","plants-detail-note",undefined,"Footnote/Regular");
 detailA11y.append(detailKicker,detailTitle,detailMeta,detailNote);
 detailInner.append(detailA11y);
 detailViewport.append(detailInner);
 detail.append(detailHeaderHost,detailTabsHost,detailViewport);
 const detailScrollFeedback=createScrollFeedback({
  host:detail,
  viewport:detailViewport,
  content:detailInner,
  preserveBottomOnShrink:true,
  topInset:()=>detailHeaderHost.offsetHeight+detailTabsHost.offsetHeight,
  bottomInset:10
 });
 let activeOverviewController=null;
 let activeDevicesController=null;
 let activeInverterSettings=null;
 let activeInitializationWizard=null;
 let activeSiteDetailsController=null;
 let activeSiteV2Controller=null;
 let activeFaultsController=null;
 let activeFaultsDialog=null;
 let suppressFaultDialogCloseNavigation=false;
 let activePlantTicketsDialog=null;
 let activePlantTicketsController=null;
 let suppressPlantTicketsDialogCloseNavigation=false;
 let activeSystemLogDialog=null;
 let activeSystemLogController=null;
 let suppressSystemLogDialogCloseNavigation=false;
 const liveDetailCache=new Map();
 const liveDetailRequests=new Map();
const liveDeviceStatisticsCache=new Map();
const liveDeviceStatisticsRequests=new Map();
 const liveTrendConditionCache=new Map();
 const liveTrendConditionRequests=new Map();
 const liveTrendLegendCache=new Map();
 const liveTrendLegendRequests=new Map();
 const pendingOwnerEmails=new Map();
 let liveDetailRequestId=0;
 let currentDetailPlantId=null;
 let currentDetailDevice=null;
let currentDetailSubsystemId=null;
 const siteDetailsByPlant=new Map();

 function activePlantTimeZone(plantId){
  const bundle=liveDetailCache.get(plantId);
  return bundle?.info?.timezone||bundle?.runtime?.timezone||"UTC";
 }

 inner.append(header,toolbar,chips,scrollShell,empty);
 element.append(inner,detail);

 glass.addSurface({host:emptyAction,radius:18});
 for(const button of [filterTrigger,columnTrigger,refresh])glass.addSurface({host:button,radius:18});

 // ── State helpers ────────────────────────────────────────────────────────
 const filtersFor=id=>state.filters[id];
 const filterCategories=()=>FILTER_CATEGORIES;
 const activeFilterCount=()=>Object.values(state.filters).reduce((sum,values)=>sum+values.size,0);

 // Only the two Home summary presets have a URL contract today. Once another
 // filter or query joins them, omit the preset instead of publishing a partial
 // state that would produce a different list after refresh.
 function routeFilterParams(){
  if(state.query.trim())return {};
  const unsupported=Object.entries(state.filters).some(([id,values])=>
   id!=="connection"&&id!=="status"&&values.size
  );
  if(unsupported)return {};
  const connection=[...filtersFor("connection")];
  const status=[...filtersFor("status")];
  if(connection.some(value=>value!=="online")||status.some(value=>value!=="attention"))return {};
  const params={};
  if(connection.length)params.connection=connection[0];
  if(status.length)params.status=status[0];
  return params;
 }

 function matchesQuery(plant,query){
  if(!query)return true;
  const haystack=[
   plant.name||"",
    activeCompanyById.get(plant.companyId)?.label||companyLabel(plant.companyId)||plant.companyName||"",
   distributorLabel(plant.companyId),
   plant.installer||"",
   plant.sn||""
  ].join(" ").toLocaleLowerCase();
  return haystack.includes(query);
 }

 function companyDescendantIds(id){
  const node=activeCompanyById.get(id);
  if(!node)return [];
  return [id,...node.children.flatMap(child=>companyDescendantIds(child.id))];
 }

 function companySelectionState(id){
  const descendants=companyDescendantIds(id);
  const selectedIds=filtersFor("company");
  const selected=descendants.filter(item=>selectedIds.has(item)).length;
  if(selected===descendants.length)return "checked";
  return selected?"mixed":"unchecked";
 }

 function toggleCompany(id){
  const values=filtersFor("company");
  const selection=companySelectionState(id);
  const descendants=companyDescendantIds(id);
  for(const descendant of descendants)values.delete(descendant);
  if(selection!=="checked")for(const descendant of descendants)values.add(descendant);
 }

 function matchesCompany(plant,values){
  if(!values.size)return true;
  return values.has(plant.companyId);
 }

 function matchesSelected(values,candidate){
  const candidates=Array.isArray(candidate)?candidate:[candidate];
  return candidates.some(value=>values.has(value));
 }

 function matchesCondition(categoryId,plant,values){
  if(!values.size)return true;
  if(categoryId==="company")return matchesCompany(plant,values);
  if(categoryId==="device")return matchesSelected(values,plant.devices);
  if(categoryId==="connection")return matchesSelected(values,connectionOf(plant));
  if(categoryId==="status")return matchesSelected(values,healthOf(plant));
  return true;
 }

 function categoryOptions(categoryId){
  if(categoryId==="device")return DEVICES.map(option=>({...option}));
  if(categoryId==="connection")return ["online","partial","offline","unbound"]
   .map(id=>({id,label:CONNECTION_META[id].label}));
  if(categoryId==="status")return ["attention","unbound","normal"]
   .map(id=>({id,label:HEALTH_META[id].label}));
  return [];
 }

  function sortValue(plant,key){
  switch(key){
   case "power":return plant.powerKw;
    case "status":return HEALTH_META[healthOf(plant)].severity;
   case "firmware":return plant.firmware||"";
   // Minutes ago inverted, so "descending" always means newest first.
   case "updated":return -(plant.updatedMinutes??1e9);
   default:return plant.name||"";
  }
 }

function compareRows(left,right){
 const {key,dir}=state.sort;
 const sign=dir==="asc"?1:-1;
 if(key==="updated"){
  const timeOf=plant=>Number.isFinite(plant.lastUpdateTime)
   ?plant.lastUpdateTime
   :-(plant.updatedMinutes??1e9);
  const a=timeOf(left),b=timeOf(right);
  if(a===b)return collator.compare(left.name||"",right.name||"");
  return (a<b?-1:1)*sign;
 }
 if(key==="power"){
  const a=left.powerKw,b=right.powerKw;
  if(a===null&&b===null)return collator.compare(left.name||"",right.name||"");
  if(a===null)return 1;
  if(b===null)return -1;
  return (a-b)*sign;
 }
 if(key==="firmware")return compareVersion(left.firmware,right.firmware)*sign;
 if(key==="status"){
  const delta=HEALTH_META[healthOf(left)].severity-HEALTH_META[healthOf(right)].severity;
  if(delta)return delta*sign;
  return collator.compare(left.name||"",right.name||"");
 }
 if(key==="name")return collator.compare(left.name||"?",right.name||"?")*sign;
 const a=sortValue(left,key),b=sortValue(right,key);
 if(a===b)return collator.compare(left.name||"",right.name||"");
 return (a<b?-1:1)*sign;
}

function visibleRows({ignoreCategory=null}={}){
  const query=state.query.trim().toLocaleLowerCase();
  const rows=dataState.rows.filter(plant=>
   matchesQuery(plant,query)&&
   filterCategories().every(category=>
    category.id===ignoreCategory||matchesCondition(category.id,plant,filtersFor(category.id))
   )
  );
  // Bookmarked plants form a leading group so Following stays at the top of
  // the list. The chosen column sort still decides the order inside both the
  // pinned and the unpinned group, and unbookmarking returns a row to its
  // normal position immediately.
  return rows.slice().sort((left,right)=>{
   const pinned=Number(state.bookmarks.has(right.id))-Number(state.bookmarks.has(left.id));
   return pinned||compareRows(left,right);
  });
 }

 function toggleSort(key){
  if(state.sort.key===key)state.sort.dir=state.sort.dir==="asc"?"desc":"asc";
  else state.sort={key,dir:DEFAULT_DIR[key]||"asc"};
  updateSortState();
  render();
 }

 function updateSortState(){
  for(const th of thead.querySelectorAll("th[data-sort]")){
   const active=th.dataset.sort===state.sort.key;
   th.setAttribute("aria-sort",active?(state.sort.dir==="asc"?"ascending":"descending"):"none");
   const button=th.querySelector(".plants-sort");
   if(button)button.dataset.dir=active?state.sort.dir:"";
  }
 }

 function clearFilters(){
  for(const values of Object.values(state.filters))values.clear();
  render();
 }

 function resetListConfiguration(){
  for(const values of Object.values(state.filters))values.clear();
  state.hidden=new Set(DEFAULT_HIDDEN);
  state.sort={key:"updated",dir:DEFAULT_DIR.updated};
  renderColgroup();
  renderHeader();
  render();
 }

  function renderColgroup(){
   colgroup.replaceChildren();
   headerColgroup.replaceChildren();
   // The leading bookmark/connection slots are locked and never grow. Every
   // other column declares a minimum and a share of the spare width, so the
   // grid stays aligned at its minimum and breathes with a wider panel.
   const visible=COLUMNS.filter(column=>!state.hidden.has(column.id));
   const baseWidth=column=>Number.parseInt(column.width,10);
   const minimum=visible.reduce((sum,column)=>sum+baseWidth(column),0);
   // The visual scrollbar lives in the right gutter while the table keeps its
   // content line. Exclude that reserved gutter from the measured table width
   // so the columns still end on the same line as the toolbar controls.
   const scrollStyle=getComputedStyle(scroll);
   const scrollPadding=(Number.parseFloat(scrollStyle.paddingLeft)||0)+(Number.parseFloat(scrollStyle.paddingRight)||0);
   const available=Math.max(scroll.clientWidth-scrollPadding,minimum);
   // Once the panel has enough room, keep the generous name column from
   // swallowing almost all spare width. The right-hand metrics then retain
   // readable, progressively larger gutters instead of bunching at the edge.
   const wideMix=Math.max(0,Math.min(1,(available-1100)/400));
   const growthOf=column=>{
    const compact=column.grow||0;
    const wide=column.wideGrow??compact;
    return compact+(wide-compact)*wideMix;
   };
   const growTotal=visible.reduce((sum,column)=>sum+growthOf(column),0);
   const widths=visible.map(column=>baseWidth(column));
   if(growTotal){
    const spare=available-minimum;
    let allocated=0;
    const lastGrow=visible.reduce((last,column,index)=>growthOf(column)?index:last,-1);
    visible.forEach((column,index)=>{
     const growth=growthOf(column);
     if(!growth)return;
     const width=index===lastGrow?spare-allocated:Math.round(spare*growth/growTotal);
     allocated+=width;
     widths[index]+=width;
    });
   }
   visible.forEach((column,index)=>{
    const col=document.createElement("col");
    if(column.id==="bookmark")col.className="plants-col-bookmark";
    col.style.width=`${widths[index]}px`;
    colgroup.append(col);
    headerColgroup.append(col.cloneNode());
   });
   table.style.minWidth=`${minimum}px`;
   headerTable.style.minWidth=`${minimum}px`;
   syncHeaderScroll();
   columnTrigger.dataset.dot=state.hidden.size===DEFAULT_HIDDEN.length&&DEFAULT_HIDDEN.every(id=>state.hidden.has(id))?"false":"true";
  }

  function renderHeader(){
   const row=document.createElement("tr");
   for(const column of COLUMNS){
    if(state.hidden.has(column.id))continue;
    const th=document.createElement("th");
    th.scope="col";
    th.className="plants-th";
    // Every visible column carries its id class so page CSS can set the cell
    // and header inset from one place instead of positional selectors.
    th.classList.add(`plants-col-${column.id}`);
    if(column.id==="connection")th.classList.add("plants-th--connection");
    if(column.control){
     // The bookmark is the row's leading action, not a titled data field. Keep
     // the header cell empty so it aligns with the title instead of printing a
     // truncated label.
     th.setAttribute("aria-label",column.label);
    }else if(column.sortable){
     th.dataset.sort=column.id;
     const button=text("button","plants-sort wd-control-state");
     button.type="button";
     const label=text("span","plants-sort-label wd-control-label",column.headerLabel||column.label,"Caption1/Regular");
     if(column.headerLabel)button.setAttribute("aria-label",`Sort by ${column.label}`);
     const caret=maskedIcon(opaqueMaskURL("disclosure.svg"),"plants-icon plants-icon--10 plants-sort-caret");
     button.append(label,caret);
     button.addEventListener("click",()=>toggleSort(column.id));
     th.append(button);
    }else{
     th.append(text("span","plants-th-label",column.headerLabel||column.label,"Caption1/Regular"));
    }
    row.append(th);
   }
   thead.replaceChildren(row);
   updateSortState();
  }

 // ── Cells ────────────────────────────────────────────────────────────────
 function cell(className){
  const td=document.createElement("td");
  td.className="plants-cell"+(className?" "+className:"");
  return td;
 }

  function healthCell(plant){
   const meta=HEALTH_META[healthOf(plant)];
   const td=cell("plants-cell--status");
   const wrap=text("span",`plants-health plants-health--${meta.tone}`,undefined,"Footnote/Regular");
   if(meta.tone==="neutral"){
    // Unbound reuses the connection column's supplied signal glyph, tinted with
    // the Status cell's own ink, so both places describe the same condition.
    wrap.append(connectionGlyph("unbound",{
     size:14,
     className:`plants-health-glyph plants-health-glyph--${meta.tone}`,
     alertFill:"currentColor"
    }));
   }else{
    wrap.append(maskedIcon(opaqueMaskURL(meta.icon),"plants-icon plants-health-glyph plants-health-glyph--"+meta.tone+" plants-icon--14"));
   }
   wrap.append(document.createTextNode(meta.label));
   td.append(wrap);
   return td;
  }

  function connectionCell(plant){
   const connection=connectionOf(plant);
   const meta=CONNECTION_META[connection];
   const td=cell("plants-cell--connection plants-cell--icon");
   const icon=connectionGlyph(connection);
   icon.classList.add(`plants-connection-glyph--${connection}`);
   icon.title=meta.label;
   icon.setAttribute("role","img");
   icon.setAttribute("aria-label",meta.label);
   icon.removeAttribute("aria-hidden");
   td.append(icon);
   return td;
  }

  function powerCell(plant){
  const td=cell("plants-cell--power");
  const value=text("span","plants-power",formatPower(plant),"Footnote/Regular");
  if((plant.powerKw===null||plant.powerKw===undefined)&&!plant.powerLabel)value.classList.add("plants-power--empty");
  td.append(value);
  return td;
 }

 function updatedCell(plant){
  const td=cell();
  const value=createTimeLabel(plant.updatedMinutes,{
   ageMinutes:true,
   timeZone:siteContextFor(plant).timezone,
   className:"plants-updated",
   typeStyle:"Footnote/Regular"
  });
  td.append(value);
  return td;
 }

 function plainCell(content,typeStyle="Footnote/Regular",className=""){
  const td=cell(className);
  td.append(text("span","plants-text",content,typeStyle));
  return td;
 }

 function monoCell(content){
  const td=cell("plants-cell--mono");
  const value=text("span","plants-mono",content||"--","Footnote/Regular");
  if(content)value.title=content;
  td.append(value);
  return td;
 }

  function bookmarkCell(plant){
   const td=cell("plants-bookmark-cell plants-col-bookmark");
  const button=text("button","plants-bookmark wd-control-state");
  button.type="button";
  const following=state.bookmarks.has(plant.id);
  button.setAttribute("aria-pressed",String(following));
  button.setAttribute("aria-label",`Bookmark ${plant.name||"auto-created plant"}`);
  button.append(bookmarkGlyph());
  button.addEventListener("click",event=>{
    event.stopPropagation();
    toggleBookmark(plant,button);
  });
  td.append(button);
  return td;
 }

 function toggleBookmark(plant,button){
  if(dataState.live){
   toast("Favorite changes are not connected in this API phase");
   return;
  }
  const following=!state.bookmarks.has(plant.id);
  if(following)state.bookmarks.add(plant.id);
  else state.bookmarks.delete(plant.id);
  writeBookmarks(state.bookmarks);
  // Keep keyboard focus on the same plant's bookmark after the row is
  // re-rendered in its new group, so pinning does not drop focus to the page.
  const keepFocus=document.activeElement===button;
  const positions=new Map();
  for(const row of tbody.querySelectorAll(".plants-row")){
   positions.set(row.dataset.id,row.getBoundingClientRect().top);
  }
  render();
  if(keepFocus){
   tbody.querySelector(`.plants-row[data-id="${CSS.escape(plant.id)}"] .plants-bookmark`)
    ?.focus({preventScroll:true});
  }
  if(!reducedMotion())animateRowReorder(positions);
  const label=plant.name||"this plant";
  toast(following?`Following ${label}`:`Removed ${label} from Following`);
 }

 // FLIP reorder: rows that changed place glide from their previous offset to
 // the new one. Only rows whose position actually changed are animated; the
 // scroll position is left where the user put it.
 function animateRowReorder(positions){
  const duration=motionDuration("--wd-motion-panel");
  const easing=motionEasing("--wd-ease-panel");
  for(const row of tbody.querySelectorAll(".plants-row")){
   const previous=positions.get(row.dataset.id);
   if(previous===undefined)continue;
   const delta=previous-row.getBoundingClientRect().top;
   if(Math.abs(delta)<0.5)continue;
   row.animate(
    [{transform:`translateY(${delta}px)`},{transform:"translateY(0)"}],
    {duration,easing}
   );
  }
 }

 // An auto-created plant has no name yet, so the cell shows "?" and explains
 // itself on hover or keyboard focus through the shared anchored glass tooltip.
 function autoCreatedCell(plant){
  const td=cell("plants-col-name");
  const button=text("button","plants-unknown wd-control-state");
  button.type="button";
  button.setAttribute("aria-label","Auto-created plant, information incomplete");
  button.setAttribute("aria-haspopup","dialog");
  button.append(text("span","plants-unknown-label","?","Footnote/Emphasized"));
  bindHoverPanel(
   button,
   AUTO_CREATED_TOOLTIP,
   "Plant setup",
   248,
   {
    align:"center",
    panelClassName:"plants-tooltip",
    renderContent({close:closePanel}){
     const content=text("div","plants-tooltip-content");
     const copy=text("p","plants-tooltip-text",undefined,"Footnote/Regular");
     copy.append(document.createTextNode(AUTO_CREATED_TOOLTIP.replace(/setup\.$/,"")));
     const setup=text("button","plants-tooltip-setup","setup.","Footnote/Regular");
     setup.type="button";
     setup.addEventListener("click",event=>{
      event.stopPropagation();
      closePanel();
      onOpenPlant?.(plant);
     });
     copy.append(setup);
     content.append(copy);
     return content;
    }
   }
  );
  td.append(button);
  return td;
 }

 function nameCell(plant){
  if(!plant.name||String(plant.name).trim()==="?")return autoCreatedCell(plant);
  const td=cell("plants-col-name");
   const value=text("span","plants-name",plant.name,"Subheadline/Regular");
  value.title=plant.name;
  td.append(value);
  return td;
 }

 function companyText(plant){
  return activeCompanyById.get(plant.companyId)?.label||plant.companyName||companyLabel(plant.companyId)||"--";
 }

 function refreshCompanyCell(plant){
  const row=[...tbody.querySelectorAll(".plants-row")].find(candidate=>candidate.dataset.id===plant.id);
  const value=row?.querySelector(".plants-col-company .plants-text");
  if(value)value.textContent=companyText(plant);
 }

  function plantCell(column,plant){
   switch(column.id){
    case "bookmark":return bookmarkCell(plant);
    case "name":return nameCell(plant);
    case "connection":return connectionCell(plant);
    case "company":return plainCell(companyText(plant));
    case "sn":return monoCell(plant.sn);
    case "device":return plainCell(plant.devices.map(deviceLabel).join("/"));
    case "power":return powerCell(plant);
    case "status":return healthCell(plant);
    case "firmware":return monoCell(plant.firmware);
    case "updated":return updatedCell(plant);
    default:return cell();
   }
  }

 function createRow(plant,index){
  const row=document.createElement("tr");
  row.className="plants-row";
  row.dataset.id=plant.id;
  row.dataset.focus=String(state.bookmarks.has(plant.id));
  row.dataset.lastUpdate=String(plant.lastUpdateTime??"");
  row.tabIndex=index===0?0:-1;
   for(const column of COLUMNS){
    if(state.hidden.has(column.id))continue;
    const td=plantCell(column,plant);
    td.classList.add(`plants-col-${column.id}`);
    row.append(td);
   }
  row.addEventListener("click",()=>activatePlant(plant));
  row.addEventListener("keydown",event=>{
  // The bookmark owns its keyboard activation; Enter on the auto-created
  // plant's "?" follows normal button click bubbling and opens the row.
   if(event.key!=="Enter"||event.target!==row)return;
   event.preventDefault();
   activatePlant(plant);
  });
  return row;
 }

 function createSkeletonRows(count=12){
  const visible=COLUMNS.filter(column=>!state.hidden.has(column.id));
  return Array.from({length:count},(_,rowIndex)=>{
   const row=document.createElement("tr");
   row.className="plants-skeleton-row";
   row.setAttribute("aria-hidden","true");
   visible.forEach((column,columnIndex)=>{
    const td=cell(`plants-col-${column.id}`);
    const bar=text("span","plants-skeleton-bar");
    const width=column.id==="bookmark"||column.id==="connection"
     ?"16px"
     :`${52+((rowIndex*17+columnIndex*11)%38)}%`;
    bar.style.width=width;
    td.append(bar);
    row.append(td);
   });
   return row;
  });
 }

 function activatePlant(plant){
  if(dataState.live){
   onOpenPlant?.(plant);
   return;
  }
  if(onOpenPlant){
   onOpenPlant(plant);
   return;
  }
  toast(`${plant.name||"This plant"} — the plant detail page is not part of this build`);
 }

 function closeSectionDialogs({suppressNavigation=true}={}){
  if(activeFaultsDialog){
   const previous=suppressFaultDialogCloseNavigation;
   if(suppressNavigation)suppressFaultDialogCloseNavigation=true;
   activeFaultsDialog.close({immediate:true,restoreFocus:false});
   activeFaultsDialog=null;
   suppressFaultDialogCloseNavigation=previous;
  }
  activeFaultsController?.destroy();
  activeFaultsController=null;
  if(activePlantTicketsDialog){
   const previous=suppressPlantTicketsDialogCloseNavigation;
   if(suppressNavigation)suppressPlantTicketsDialogCloseNavigation=true;
   activePlantTicketsDialog.close({immediate:true,restoreFocus:false});
   activePlantTicketsDialog=null;
   suppressPlantTicketsDialogCloseNavigation=previous;
  }
  activePlantTicketsController?.hide();
  activePlantTicketsController=null;
  if(activeSystemLogDialog){
   const previous=suppressSystemLogDialogCloseNavigation;
   if(suppressNavigation)suppressSystemLogDialogCloseNavigation=true;
   activeSystemLogDialog.close({immediate:true,restoreFocus:false,force:true});
   activeSystemLogDialog=null;
   suppressSystemLogDialogCloseNavigation=previous;
  }
  activeSystemLogController?.destroy();
  activeSystemLogController=null;
 }

 function openFaultSectionDialog(plantId,requestedFaultId,liveBundle){
  const plant=liveBundle?.plant||plantById(plantId);
  if(!plant)return;
  const systemOptions=(liveBundle?.devices||[]).map(device=>({
   value:String(device.id),
   label:`${device.name||device.model||"Device"} · ${
    device.type==="inverter"?"Inverter":
    device.type==="bms"?"Battery":
    device.type==="heater"?"Heater":"Device"
   }`
  }));
  activeFaultsController=createPlantFaults({
   plant,
   timeZone:siteContextFor(plant).timezone,
   presentation:"dialog",
   initialEventId:requestedFaultId,
   systemOptions,
   loadEvents:liveBundle
    ?({subSysId})=>repository.listFaultIndex(plantId,{subSysId})
    :null,
   loadMonth:liveBundle
    ?(month,{subSysId})=>repository.listClosedFaultsByMonth(
      plantId,
      month,
      {subSysId}
     )
    :null,
   glass,
   registerPanel,
   close,
   toggle
  });
  activeFaultsDialog=createModalDialog({
   glass,
   title:"Fault & warning",
   titleIcon:createDialogTitleIcon(opaqueMaskURL("asset-64.svg")),
   className:"fault-warning-modal",
   content:activeFaultsController.element,
   closeOnBackdrop:true,
   closeOnEscape:true,
   autoFocus:true,
   onClose:()=>{
    activeFaultsDialog=null;
    activeFaultsController?.destroy();
    activeFaultsController=null;
    if(suppressFaultDialogCloseNavigation)return;
    onOpenPlantSection?.({
     plantId,
     device:currentDetailDevice,
     ...(currentDetailSubsystemId?{subsystem:currentDetailSubsystemId}:{}),
     section:null
    });
   }
  });
 }

 function openTicketsSectionDialog(plantId,requestedTicketId,liveBundle){
  const plant=liveBundle?.plant||plantById(plantId);
  if(!plant)return;
  let ticketsController=null;
  const focusTicketsView=ticketId=>requestAnimationFrame(()=>{
   const target=ticketsController?.element.querySelector(
    ticketId?".service-detail-viewport":".service-board-viewport"
   );
   target?.focus({preventScroll:true});
  });
  const ticketRouteParams=ticketId=>({
   plantId,
   device:currentDetailDevice,
   ...(currentDetailSubsystemId?{subsystem:currentDetailSubsystemId}:{}),
   section:"tickets",
   ...(ticketId?{ticketId}:{})
  });
  ticketsController=createServiceTicketPage({
   glass,
   registerPanel,
   reposition,
   close,
   toggle,
   toast,
   repository,
   fixedPlantId:plantId,
   timeZone:siteContextFor(plant).timezone,
   embedded:true,
   initialStatus:"ongoing",
   initialPage:liveBundle?.serviceTickets||null,
   onOpenTicket:ticket=>{
    ticketsController.show({ticketId:ticket.id});
    focusTicketsView(ticket.id);
    onRouteParamsChange?.(ticketRouteParams(ticket.id));
   },
   onBackToList:()=>{
    ticketsController.show({});
    focusTicketsView(null);
    onRouteParamsChange?.(ticketRouteParams(null));
   },
   onOpenNewTicket:()=>onOpenNewTicket?.({
    plantId,
    plantName:plant?.name||plant?.plantName||""
   }),
   onCancelNewTicket:()=>ticketsController.show({})
  });
  activePlantTicketsController=ticketsController;
  activePlantTicketsDialog=createModalDialog({
   glass,
   title:"Service tickets",
   titleIcon:createDialogTitleIcon(assetURL("asset-7.svg")),
   className:"plant-service-tickets-modal",
   content:ticketsController.element,
   closeOnBackdrop:true,
   closeOnEscape:true,
   autoFocus:false,
   onClose:()=>{
    activePlantTicketsDialog=null;
    activePlantTicketsController?.hide();
    activePlantTicketsController=null;
    if(suppressPlantTicketsDialogCloseNavigation)return;
    onOpenPlantSection?.({
     plantId,
     device:currentDetailDevice,
     ...(currentDetailSubsystemId?{subsystem:currentDetailSubsystemId}:{}),
     section:null
    });
   }
  });
  ticketsController.show(requestedTicketId?{ticketId:requestedTicketId}:{});
  focusTicketsView(requestedTicketId);
 }

 function openLogsSectionDialog(plantId,requestedLogId,liveBundle){
  const plant=liveBundle?.plant||plantById(plantId);
  if(!plant)return;
  const systemOptions=liveBundle
   ?(liveBundle.devices||[]).map(device=>({
     value:String(device.id),
     label:`${device.name||device.model||"Device"} · ${
      device.type==="inverter"?"Inverter":
      device.type==="bms"?"Battery":
      device.type==="heater"?"Heater":"Device"
     }`
    }))
   :(plant?.devices||[]).map(type=>({
     value:`${plantId}-${type==="bms"?"battery":type}`,
     label:`${
      type==="inverter"?"iHybrid":
      type==="bms"?"iStorage-G3":
      type==="heater"?"iHeater":"Device"
     } · ${
      type==="inverter"?"Inverter":
      type==="bms"?"Battery":
      type==="heater"?"Heater":"Device"
     }`
    }));
  const logRouteParams=logId=>({
   plantId,
   device:currentDetailDevice,
   ...(currentDetailSubsystemId?{subsystem:currentDetailSubsystemId}:{}),
   section:"logs",
   ...(logId?{logId}:{})
  });
  const summaryItems=liveBundle?.systemLogs?.items||systemLogItemsForPlant(plantId,{size:8});
  activeSystemLogController=createPlantSystemLog({
   plant,
   timeZone:siteContextFor(plant).timezone,
   systemOptions,
   initialPage:liveBundle?.systemLogs||{
    items:summaryItems,
    total:summaryItems.length,
    current:1,
    size:8,
    pages:1
   },
   loadPage:request=>repository.listSystemLogs(plantId,request),
   loadDetail:logId=>repository.getSystemLog(logId),
   createLog:payload=>repository.createSystemLog(payload),
   updateLog:payload=>repository.updateSystemLog(payload),
   deleteLog:logId=>repository.deleteSystemLog(logId),
   onOpenDetail:logId=>onRouteParamsChange?.(logRouteParams(logId)),
   onBackToList:()=>onRouteParamsChange?.(logRouteParams(null)),
   toast,
   glass,
   registerPanel,
   close,
   toggle
  });
  activeSystemLogDialog=createModalDialog({
   glass,
   title:"System log",
   titleIcon:createDialogTitleIcon(opaqueMaskURL("icons/settings/operation-log.svg")),
   className:"plant-system-log-modal",
   content:activeSystemLogController.element,
   closeOnBackdrop:true,
   closeOnEscape:true,
   autoFocus:false,
   onBeforeClose:()=>{
    if(!activeSystemLogController?.hasUnsavedChanges())return true;
    createConfirmDialog({
     glass,
     title:"Discard changes?",
     description:"Your changes to this system log have not been saved.",
     confirmLabel:"Discard",
     cancelLabel:"Stay",
     danger:true,
     onConfirm:()=>activeSystemLogDialog?.close({force:true})
    });
    return false;
   },
   onClose:()=>{
    activeSystemLogDialog=null;
    activeSystemLogController?.destroy();
    activeSystemLogController=null;
    if(suppressSystemLogDialogCloseNavigation)return;
    onOpenPlantSection?.({
     plantId,
     device:currentDetailDevice,
     ...(currentDetailSubsystemId?{subsystem:currentDetailSubsystemId}:{}),
     section:null
    });
   }
  });
  activeSystemLogController.show(requestedLogId?{logId:requestedLogId}:{});
 }

 function openSectionDialog(plantId,section,liveBundle,{ticketId=null,logId=null,faultId=null}={}){
  closeSectionDialogs();
  if(section==="faults")openFaultSectionDialog(plantId,faultId,liveBundle);
  if(section==="tickets")openTicketsSectionDialog(plantId,ticketId,liveBundle);
  if(section==="logs")openLogsSectionDialog(plantId,logId,liveBundle);
 }

 function canOpenSectionInPlace(plantId,params){
  if(!activeOverviewController||currentDetailPlantId!==plantId)return false;
  if(params.tab||params.settings||params.serial||params.setupVariant)return false;
  if(params.device&&params.device!==currentDetailDevice)return false;
  if(params.subsystem&&params.subsystem!==currentDetailSubsystemId)return false;
  return params.section==null||["faults","tickets","logs"].includes(params.section);
 }

function renderDetail(
 plantId,
 requestedDevice,
 requestedSection,
 requestedTab,
 requestedSettings=false,
 requestedSerial=null,
 requestedSetupVariant=null,
 liveBundle=null,
 requestedSubsystemId=null,
 requestedTicketId=null,
 requestedLogId=null,
 requestedFaultId=null
){
  activeOverviewController?.destroy();
  activeOverviewController=null;
  activeDevicesController?.destroy();
  activeDevicesController=null;
  activeInverterSettings?.destroy();
  activeInverterSettings=null;
  activeInitializationWizard?.destroy();
  activeInitializationWizard=null;
  activeSiteDetailsController?.destroy();
  activeSiteDetailsController=null;
 activeSiteV2Controller?.destroy();
 activeSiteV2Controller=null;
 if(activeFaultsDialog){
  suppressFaultDialogCloseNavigation=true;
  activeFaultsDialog.close({immediate:true,restoreFocus:false});
  activeFaultsDialog=null;
  suppressFaultDialogCloseNavigation=false;
 }
 activeFaultsController?.destroy();
 activeFaultsController=null;
 if(activePlantTicketsDialog){
  suppressPlantTicketsDialogCloseNavigation=true;
  activePlantTicketsDialog.close({immediate:true,restoreFocus:false});
  activePlantTicketsDialog=null;
  suppressPlantTicketsDialogCloseNavigation=false;
 }
 activePlantTicketsController?.hide();
 activePlantTicketsController=null;
 if(activeSystemLogDialog){
  suppressSystemLogDialogCloseNavigation=true;
  activeSystemLogDialog.close({immediate:true,restoreFocus:false,force:true});
  activeSystemLogDialog=null;
  suppressSystemLogDialogCloseNavigation=false;
 }
 activeSystemLogController?.destroy();
 activeSystemLogController=null;
  const plant=liveBundle?.plant||plantById(plantId);
  currentDetailPlantId=plantId;
  const isDevices=requestedSection==="devices";
  const isFaultSection=requestedSection==="faults";
  const isTicketsSection=requestedSection==="tickets";
  const isLogsSection=requestedSection==="logs";
  const isSite=!requestedSection&&requestedTab==="site";
 const isSiteV2=!requestedSection&&requestedTab==="site-v2";
  const sectionMeta=requestedSection&&!isDevices&&!isFaultSection&&!isTicketsSection&&!isLogsSection
   ?PLANT_SECTIONS[requestedSection]
   :null;
  const liveProducts=liveBundle?.devices||[];
  const activeProduct=liveProducts.find(product =>
   product.id===requestedSubsystemId
  ) || liveProducts.find(product =>
   product.type===requestedDevice
  ) || liveProducts[0] || null;
  currentDetailSubsystemId=activeProduct?.id||null;
  currentDetailDevice=plant
   ?(activeProduct?.type||(
    plant.devices.includes(requestedDevice)?requestedDevice:plant.devices[0]
   ))
   :null;
  const {element:detailHeader,heading,actions}=createPageHeader({
    breadcrumb:[
      {label:"Plants",onClick:leaveDetail},
      {label:plant?(plant.name||"?"):"Plant not found",onClick:sectionMeta?()=>onOpenPlantSection?.({
       plantId,
       device:currentDetailDevice,
       ...(currentDetailSubsystemId?{subsystem:currentDetailSubsystemId}:{}),
       section:null
      }):undefined},
      ...(sectionMeta?[{label:sectionMeta.label}]:[])
    ],
    className:"plants-detail-header",
    headingClassName:"plants-detail-heading"
  });
  detailHeader.querySelector(".wd-page-breadcrumb-link")?.classList.add("plants-detail-back");
  const favorite=text("button","plants-detail-favorite wd-control-state");
  favorite.type="button";
  const favoriteGlyph=text("span","plants-detail-favorite-glyph-frame wd-press-scale");
  favoriteGlyph.append(bookmarkGlyph());
  favorite.append(favoriteGlyph);
  if(plant){
   const syncFavorite=()=>{
    const active=state.bookmarks.has(plant.id);
    favorite.setAttribute("aria-pressed",String(active));
    favorite.classList.toggle("selected",active);
    favorite.setAttribute("aria-label",active?`Remove ${plant.name||"plant"} from bookmarks`:`Bookmark ${plant.name||"plant"}`);
   };
   syncFavorite();
   favorite.addEventListener("click",()=>{
    const active=state.bookmarks.has(plant.id);
    if(dataState.live){
     favorite.disabled=true;
     void repository.setPlantFocus(plant.id,!active).then(result=>{
      if(result===false)throw new Error("The test service did not update this plant.");
      if(active)state.bookmarks.delete(plant.id);
      else state.bookmarks.add(plant.id);
      syncFavorite();
      toast(active?`Removed ${plant.name||"plant"} from Following`:`Following ${plant.name||"plant"}`);
     }).catch(error=>{
      toast(apiUserMessage(error));
     }).finally(()=>{
      favorite.disabled=false;
     });
     return;
    }
    if(active)state.bookmarks.delete(plant.id);
    else state.bookmarks.add(plant.id);
    writeBookmarks(state.bookmarks);
    syncFavorite();
    toast(active?`Removed ${plant.name||"plant"} from Following`:`Following ${plant.name||"plant"}`);
   });
   const breadcrumbItems=heading.querySelectorAll(".wd-page-breadcrumb-item");
   const plantBreadcrumb=breadcrumbItems[sectionMeta?1:breadcrumbItems.length-1];
   plantBreadcrumb?.append(favorite);
  }
  actions.hidden=!actions.childElementCount;
  detailHeaderHost.replaceChildren(detailHeader);
  detailTabsHost.hidden=Boolean(sectionMeta);
  detailTabsHost.replaceChildren(...(sectionMeta?[]:[createPlantDetailTabs({
   current:isSite?"site":isSiteV2?"site-v2":isDevices?"devices":"overview",
   onSelect:view=>{
    if(activeSiteDetailsController?.hasUnsavedChanges()||activeSiteV2Controller?.hasUnsavedChanges()){
     toast("Save or cancel the Site details changes before leaving");
     return;
    }
    const params={
     plantId,
     device:currentDetailDevice,
     ...(currentDetailSubsystemId?{subsystem:currentDetailSubsystemId}:{}),
     ...(view==="devices"?{section:"devices"}:{}),
     ...(view==="site"?{tab:"site"}:{}),
     ...(view==="site-v2"?{tab:"site-v2"}:{})
    };
    onOpenPlantSection?.(params);
   }
  })]));
  if(!plant){
   detailTitle.textContent="Plant not found";
   detailMeta.textContent="";
   detailNote.textContent="This plant ID is not in the preview data. Return to Plants to choose an existing plant.";
   const missing=text("div","plant-overview-missing");
   missing.append(
    text("h2","plant-overview-missing-title","Plant not found","Title2/Emphasized"),
    text("p","plant-overview-missing-copy","This plant is not available in the local preview.","Footnote/Regular")
   );
   detailInner.replaceChildren(detailA11y,missing);
   return;
  }
  const autoCreated=!plant.name||String(plant.name).trim()==="?";
  detailTitle.textContent=sectionMeta
   ?`${plant.name||"?"} — ${sectionMeta.label}`
   :isSite
    ?`${plant.name||"?"} — Site details`
   :isSiteV2
    ?`${plant.name||"?"} — Site details`
   :isDevices
    ?`${plant.name||"?"} — Devices`
    :plant.name||"?";
  detailMeta.textContent=[
   plant.companyName||activeCompanyById.get(plant.companyId)?.label||companyLabel(plant.companyId),
   plant.sn
  ].filter(Boolean).join(" · ");
  detailNote.textContent=autoCreated
   ?"This plant was created automatically when its device came online. Some plant information is still incomplete."
   :"";
  if(sectionMeta&&!isTicketsSection){
   detailInner.replaceChildren(detailA11y,createPlantSectionPlaceholder(requestedSection));
   detailViewport.scrollTop=0;
   return;
  }
  if(isDevices){
   const liveDeviceApi=liveBundle?{
    lookupDevice:sn=>repository.lookupDeviceBySn(sn),
    bindDevice:subSysParams=>repository.bindDevices(plantId,subSysParams),
    renameDevice:(subSysId,subSysName)=>repository.renameDevice(subSysId,subSysName),
    unbindDevice:subSysId=>repository.unbindDevice(subSysId),
    precheckReplaceDevice:params=>repository.precheckReplaceDevice(params),
    replaceDevice:params=>repository.replaceDevice(params),
    getLatestFirmware:modelId=>repository.getLatestFirmware(modelId),
    startUpgrade:(subSysId,upgradeType)=>
     repository.startDeviceUpgrade(subSysId,upgradeType),
    sortDevices:entries=>repository.sortDevices(entries),
    applyDeviceOrder:devices=>{
     const cached=liveDetailCache.get(plantId);
     if(!cached)return;
     const nextBundle=Object.freeze({
      ...cached,
      devices:Object.freeze([...devices])
     });
     liveDetailCache.set(plantId,nextBundle);
     writePlantDetailCache(repository.source,plantId,nextBundle);
    },
    reload:async()=>{
     const bundle=await fetchLiveDetail(plantId,{force:true});
     renderDetail(
      plantId,
      currentDetailDevice||"inverter",
      "devices",
      null,
      false,
      null,
      null,
      bundle,
      currentDetailSubsystemId
     );
    }
   }:null;
   activeDevicesController=createPlantDevices({
    plant,
    devices:liveBundle?.devices||null,
    readOnly:Boolean(liveBundle&&!liveDeviceApi),
    liveApi:liveDeviceApi,
    glass,
    registerPanel,
    close,
    toggle,
   toast,
   onSave:next=>siteDetailsByPlant.set(plant.id,next),
   onOpenInverterSettings:device=>{
    onOpenPlantSection?.({
     plantId,
     device:"inverter",
     section:"devices",
     settings:true,
     serial:device.serial
    });
   },
   moduleBalanceRepository,
    onOpenModuleBalance,
    cellBalanceRepository,
    onCellBalanceTasksCreated,
    onModuleBalanceTasksChanged
   });
   detailInner.replaceChildren(detailA11y,activeDevicesController.element);
   detailViewport.scrollTop=0;
   if(requestedSettings){
    const device=liveBundle
     ? liveBundle.devices?.find(item=>
       item.type==="inverter"&&(!requestedSerial||item.serial===requestedSerial)
      )
     : resolvePlantDevice(plant,{
       type:"inverter",
       serial:requestedSerial
      });
    if(device){
     if(requestedSetupVariant){
      activeInitializationWizard=openInitializationWizard({
       plant,
       device,
       variant:requestedSetupVariant,
       glass,
       toast,
       registerPanel,
       toggle,
       close,
       onClose:()=>{
        activeInitializationWizard=null;
       }
      });
      return;
     }
     const settingsSiteDetails=siteDetailsByPlant.get(plant.id)??defaultSiteDetails(plant);
     const settingsInverter=liveBundle?.detailByDeviceId?.[device.id]?.inverter;
     const settingsDevice=settingsInverter
      ?Object.freeze({
        ...device,
        batteryPathCount:settingsInverter.batteryPathCount,
        supportsBatteryParallel:settingsInverter.supportsBatteryParallel,
        batteryParallel:settingsInverter.batteryParallelSwitch
       })
      :device;
     activeInverterSettings=openInverterSettings({
      plant,
      device:settingsDevice,
      siteDetails:settingsSiteDetails,
      glass,
      toast,
      registerPanel,
      togglePanel:toggle,
      closePanels:close,
      onSave:state=>{
       const tou=state?.tou?.config;
       if(!tou)return;
       siteDetailsByPlant.set(plant.id,{
        ...settingsSiteDetails,
        country:tou.country,
        area:tou.area,
        timezone:tou.timezone,
        currency:tou.currency
       });
      },
      onClose:()=>onOpenPlantSection?.({
       plantId,
       device:"inverter",
       section:"devices"
      })
     });
    }else{
     toast("Inverter not found for this settings link.");
     onOpenPlantSection?.({
      plantId,
      device:"inverter",
      section:"devices"
     });
    }
   }
   return;
  }
  if(isSite){
   const details=siteDetailsByPlant.get(plant.id)??liveBundle?.siteDetails??defaultSiteDetails(plant);
   siteDetailsByPlant.set(plant.id,details);
   activeSiteDetailsController=createPlantSiteDetails({
    plant,
    details,
    glass,
    registerPanel,
    close,
    toggle,
    toast,
    onSave:next=>siteDetailsByPlant.set(plant.id,next)
   });
   actions.hidden=true;
   detailInner.replaceChildren(detailA11y,activeSiteDetailsController.element);
   detailViewport.scrollTop=0;
   return;
  }
  if(isSiteV2){
   const details=siteDetailsByPlant.get(plant.id)??liveBundle?.siteDetails??defaultSiteDetails(plant);
   activeSiteV2Controller=createPlantSiteDetailsV2({
    plant,
    details,
    glass,
    registerPanel,
    close,
    toggle,
    toast,
    live:Boolean(liveBundle),
    readOnly:Boolean(liveBundle),
    canEditDetails:Boolean(liveBundle?.info),
    countryOptions:liveBundle
     ?(liveCountryOptions.length?liveCountryOptions:COUNTRY_SELECT_OPTIONS)
     :null,
    timezoneOptions:liveBundle
     ?(liveTimezoneOptions.length
       ?liveTimezoneOptions.map(option=>({...option,description:""}))
       :TIMEZONE_OPTIONS.map(value=>({value,label:value,description:""})))
     :null,
    currencyOptions:liveBundle
     ?(liveCurrencyOptions.length?liveCurrencyOptions:CURRENCY_OPTIONS.map(value=>({value,label:value})))
     :null,
    areaOptions:liveBundle
     ?(liveAreaOptionsByCountry.get(liveBundle?.siteDetails?.countryCode)||[])
     :null,
    companyOptions:liveBundle
     ?activeCompanyNodes.map(node=>({
       value:String(node.id),
       label:node.label,
       depth:node.depth,
       parentId:node.parentId,
       hasChildren:Boolean(node.children?.length)
      }))
     :null,
    contactOptions:liveBundle
     ?(liveContactsByCompany.get(String(liveBundle?.info?.installerId||""))||[])
     :null,
    onLoadAreas:liveBundle?loadLiveAreas:null,
    onLoadContacts:liveBundle?loadLiveContacts:null,
    onCheckOwnerEmail:liveBundle
     ?email=>repository.checkOwnerEmail(email)
     :null,
    onAddOwner:liveBundle
     ?async owner=>{
       await repository.bindOwner({plantId:plant.id,...owner});
       return refreshPlantOwnersAfterBind(plantId,owner);
      }
     :null,
    onUnbindOwner:liveBundle
     ?async ownerId=>{
       await repository.unbindOwner({plantId:plant.id,ownerId});
       const bundle=await fetchLiveDetail(plantId,{force:true});
       renderDetail(plantId,"inverter",null,"site-v2",false,null,null,bundle);
      }
     :null,
    onUpdateOwner:liveBundle
     ?async owner=>{
       await repository.updateOwner(owner);
       const bundle=await fetchLiveDetail(plantId,{force:true});
       renderDetail(plantId,"inverter",null,"site-v2",false,null,null,bundle);
      }
     :null,
    onResetOwnerPassword:liveBundle
     ?userId=>repository.resetOwnerPassword(userId)
     :null,
    onLoadOwnerPermissions:liveBundle
     ?userId=>repository.getOwnerPermissions(userId)
     :null,
    onSaveOwnerPermissions:liveBundle
     ?rows=>repository.updateOwnerPermissions(rows)
     :null,
    onAddVisitor:liveBundle
     ?async email=>{
       await repository.bindVisitor({email,plantIds:[plant.id]});
       const bundle=await fetchLiveDetail(plantId,{force:true});
       renderDetail(plantId,"inverter",null,"site-v2",false,null,null,bundle);
      }
     :null,
    onUnbindVisitor:liveBundle
     ?async visitorId=>{
       await repository.unbindVisitor({plantIds:[plant.id],visitorId});
       const bundle=await fetchLiveDetail(plantId,{force:true});
       renderDetail(plantId,"inverter",null,"site-v2",false,null,null,bundle);
      }
     :null,
    onUploadPictures:liveBundle
     ?files=>repository.uploadPlantPictures(files)
     :null,
    onAddPicture:liveBundle
     ?async urls=>{
       const picUrls=(Array.isArray(urls)?urls:[urls]).filter(Boolean);
       await repository.addPlantPicture({plantId:plant.id,picUrls});
       const bundle=await fetchLiveDetail(plantId,{force:true});
       renderDetail(plantId,"inverter",null,"site-v2",false,null,null,bundle);
      }
     :null,
    onRemovePicture:liveBundle
     ?async picId=>{
       await repository.removePlantPicture(picId);
       const bundle=await fetchLiveDetail(plantId,{force:true});
       renderDetail(plantId,"inverter",null,"site-v2",false,null,null,bundle);
      }
     :null,
    onSave:liveBundle?.info
     ?async next=>{
       const info=liveBundle.info;
       await repository.updatePlantInfo({
        plantId:plant.id,
        plantName:String(next.plantName||"").trim(),
        timezone:next.timezone,
        region:next.countryCode||next.country,
        area:next.area,
        address:String(next.address||"").trim(),
        longitude:info.longitude,
        latitude:info.latitude,
        ...(info.picture?{plantPicture:info.picture}:{}),
        gridPricePerKWh:String(next.gridPrice),
        localCurrency:next.currency,
        installerId:next.installerId||info.installerId,
        contactId:next.contactId||info.contactId,
        alarmEmailEnabled:Boolean(next.alarmEmailNotification),
        alarmEmailRecipient:next.alarmEmailRecipient||"",
        pvCapacity:Number(next.pvCapacity),
        batTotalCapacity:Number(next.batteryCapacity)||0,
        category:info.category??undefined
       });
       siteDetailsByPlant.set(plant.id,next);
       if(String(info.timezone||"")!==String(next.timezone||"")){
        liveDetailCache.delete(plant.id);
        clearPlantDetailCache(repository.source,plant.id);
        liveDeviceStatisticsCache.clear();
       }
      }
     :next=>siteDetailsByPlant.set(plant.id,next)
   });
   actions.hidden=true;
   detailInner.replaceChildren(detailA11y,activeSiteV2Controller.element);
   detailViewport.scrollTop=0;
   return;
  }
  activeOverviewController=createPlantOverview({
    plant,
    requestedDevice,
    requestedSubsystemId:currentDetailSubsystemId,
    liveBundle,
    glass,
    registerPanel,
    close,
    toggle,
    toast,
    onOpenTicket,
    onOpenNewTicket,
    onOpenSection:(section,device,subsystem,ticketId,faultId)=>onOpenPlantSection?.({
      plantId,
      device:device||currentDetailDevice,
      ...(subsystem||currentDetailSubsystemId
        ?{subsystem:subsystem||currentDetailSubsystemId}
        :{}),
      section,
      ...(ticketId?{ticketId}:{}),
      ...(faultId?{faultId}:{})
    }),
    onLivePeriodChange:request=>loadLiveStatisticsPeriod(plantId,request),
    onDeviceStatisticsRequest:(deviceType,subSysId)=>loadLiveDeviceStatistics(
      plantId,
      deviceType,
      subSysId
    ),
    onSystemLogRefresh:()=>repository.listSystemLogs(plantId,{current:1,size:8}),
    onTrendRequest:request=>loadLiveTrend(plantId,request),
    trendGateway:{
     listTags:type=>repository.listTrendTags(type),
     createTag:payload=>repository.createTrendTag(payload),
     updateTag:payload=>repository.updateTrendTag(payload),
     deleteTag:tagId=>repository.deleteTrendTag(tagId),
     listFaults:request=>repository.listTrendFaults(request),
     listReplacements:request=>repository.listTrendReplacements(request),
     download:payload=>repository.downloadTrendData(payload)
    },
    onDeviceChange:(device,subsystem)=>{
     currentDetailDevice=device;
     currentDetailSubsystemId=subsystem||null;
     onRouteParamsChange?.({
       plantId,
       device,
       ...(subsystem?{subsystem}:{})
     });
    }
  });
  detailInner.replaceChildren(detailA11y,activeOverviewController.element);
  detailViewport.scrollTop=0;
  if(isFaultSection){
   openFaultSectionDialog(plantId,requestedFaultId,liveBundle);
  }
  if(isTicketsSection){
   openTicketsSectionDialog(plantId,requestedTicketId,liveBundle);
  }
  if(isLogsSection){
   openLogsSectionDialog(plantId,requestedLogId,liveBundle);
  }
 }

 // ── Chips, triggers, empty state ─────────────────────────────────────────
 function filterValueLabel(categoryId,value){
  if(categoryId==="company")return activeCompanyById.get(value)?.label||companyLabel(value);
  if(categoryId==="device")return deviceLabel(value);
  if(categoryId==="connection")return CONNECTION_META[value]?.label||value;
  if(categoryId==="status")return HEALTH_META[value]?.label||value;
  return value;
 }

 function renderChips(){
  const companyCategory=FILTER_CATEGORIES.find(category=>category.id==="company");
  const selectedCompanies=filtersFor("company");
  const companySummaryIds=new Set();
  for(const id of selectedCompanies){
   let node=activeCompanyById.get(id),summaryId=id;
   while(node?.parentId){
    if(selectedCompanies.has(node.parentId))summaryId=node.parentId;
    node=activeCompanyById.get(node.parentId);
   }
   companySummaryIds.add(summaryId);
  }
  const companyItems=[...companySummaryIds].map(id=>({
   category:companyCategory,
   value:id,
   removeIds:companyDescendantIds(id)
  }));
  const items=[
   ...companyItems,
   ...FILTER_CATEGORIES.filter(category=>category.id!=="company").flatMap(category=>
    [...filtersFor(category.id)].map(value=>({category,value,removeIds:[value]}))
   )
  ];
  if(!items.length){
   chipList.replaceChildren();
   chips.hidden=true;
   return;
  }
  const rendered=[];
  for(const {category,value,removeIds} of items){
   const label=filterValueLabel(category.id,value);
   const chip=text("span","plants-chip");
   chip.setAttribute("aria-label",`${category.label}: ${label}`);
   chip.append(text("span","plants-chip-label",label,"Footnote/Regular"));
   const remove=text("button","plants-chip-remove wd-control-state");
   remove.type="button";
   remove.setAttribute("aria-label",`Remove ${category.label} filter ${label}`);
   remove.append(maskedIcon(assetURL("tab-close.svg"),"plants-icon plants-icon--8"));
   remove.addEventListener("click",()=>{
    for(const id of removeIds)filtersFor(category.id).delete(id);
    render();
   });
   chip.append(remove);
   rendered.push(chip);
  }
  chipList.replaceChildren(...rendered,chipAdd);
  chips.hidden=false;
 }

 function updateFilterTrigger(){
  const total=activeFilterCount();
  filterTrigger.dataset.active=total?"true":"false";
  filterTrigger.dataset.dot=total?"true":"false";
  filterTrigger.setAttribute("aria-label",total?`Filters, ${total} active`:"Filters");
 }

 function renderEmpty(){
  if(dataState.authRequired){
   dataState.emptyAction="signin";
   emptyTitle.textContent="Sign in to load test data";
   emptyBody.textContent="The test API needs an active sign-in in this browser.";
   emptyAction.hidden=false;
   emptyAction.textContent="Sign in";
   return;
  }
  if(dataState.error){
   dataState.emptyAction="retry";
   emptyTitle.textContent="Plants could not be loaded";
   emptyBody.textContent=apiUserMessage(dataState.error);
   emptyAction.hidden=false;
   emptyAction.textContent="Try again";
   return;
  }
  const searching=activeFilterCount()>0||state.query.trim()!=="";
  dataState.emptyAction="clear";
  emptyTitle.textContent=searching?"No plants match your search":"No plants yet";
  emptyBody.textContent=searching
   ?"Try another name, installer or SN, or clear the active filters."
   :"Plants appear here once a device on the site is linked to a plant.";
  emptyAction.hidden=!searching;
  emptyAction.textContent="Clear filters";
 }

 function setLiveCompanyTree(tree){
  const nodes=tree?flattenCompanies([tree]):[];
  activeCompanyTree=tree?[tree]:[];
  activeCompanyNodes=Object.freeze(nodes);
  activeCompanyById=new Map(nodes.map(node=>[node.id,node]));
 }

 async function enrichLiveCompanies(rows){
  const pending=rows.filter(plant=>!plant.companyId);
  let cursor=0;
  async function worker(){
   while(cursor<pending.length){
    const plant=pending[cursor++];
    try{
     const info=await repository.getPlant(plant.id);
     if(info?.companyId){
      plant.companyId=info.companyId;
      plant.companyName=info.companyName;
      plant.installer=info.installerName;
      refreshCompanyCell(plant);
     }
    }catch{
     // Company enrichment is non-blocking; the row remains available with "--".
    }
   }
  }
  await Promise.all(Array.from({length:Math.min(6,pending.length)},worker));
  writePlantsCache(repository.source,{
   items:dataState.rows,
   total:dataState.total,
   companyTree:activeCompanyTree[0]||null
  });
 }

 async function loadLiveData({force=false}={}){
  if(!dataState.live||dataState.loading||(dataState.loaded&&!force&&!dataState.cacheBacked))return;
  dataState.loading=true;
  dataState.authRequired=false;
  dataState.error=null;
  render();
  try{
   const [page,companyTree]=await Promise.all([
    repository.list({current:1,size:100}),
    repository.listCompanies().catch(()=>null)
   ]);
   if(companyTree)setLiveCompanyTree(companyTree);
   dataState.rows=page.items.map(plant=>({...plant}));
   dataState.total=page.total;
   state.bookmarks.clear();
   for(const plant of page.items){
    if(plant.focus)state.bookmarks.add(plant.id);
   }
   dataState.loaded=true;
   dataState.cacheBacked=false;
   writePlantsCache(repository.source,{
    items:dataState.rows,
    total:dataState.total,
    companyTree:activeCompanyTree[0]||null
   });
   render();
   void enrichLiveCompanies(dataState.rows);
  }catch(error){
   dataState.error=error;
   dataState.authRequired=error?.kind==="auth";
   dataState.loaded=true;
   if(dataState.authRequired){
    clearPlantsCache();
    clearPlantDetailCache();
    dataState.rows=[];
    dataState.cacheBacked=false;
   }
  }finally{
   dataState.loading=false;
   render();
  }
 }

 // ── Panels ───────────────────────────────────────────────────────────────
 function filterPanel(anchor){
  const panel=document.createElement("div");
  panel.className="popover popover--menu plants-panel plants-filter-panel";
  panel.style.setProperty("--plants-filter-check-mask",`url("${assetURL("tickle.svg")}")`);
  const primary=text("div","plants-filter-primary wd-filter-menu");
  const primaryHeading=menuHeading("Filter");
  const categoryList=text("div","plants-filter-categories");
  categoryList.setAttribute("role","menu");
  categoryList.setAttribute("aria-label","Filter categories");
  const categoryButtons=new Map();
  for(const category of filterCategories()){
   const row=text("button","plants-filter-category wd-control-state");
   row.type="button";
   row.dataset.category=category.id;
   row.setAttribute("role","menuitem");
   row.setAttribute("aria-controls","plants-filter-options");
   row.setAttribute("aria-expanded","false");
   row.append(
    maskedIcon(
     category.id==="company"?opaqueMaskURL(category.icon):assetURL(category.icon),
     "plants-icon plants-icon--18 plants-filter-category-icon"
    ),
    text("span","plants-filter-category-label wd-control-label",category.label,"14/14 medium")
   );
   const count=text("span","plants-filter-category-count",undefined,"Caption2/Regular");
   const chevron=maskedIcon(opaqueMaskURL("disclosure.svg"),"plants-icon plants-icon--10 plants-filter-category-chevron");
   row.append(count,chevron);
   categoryButtons.set(category.id,{row,count});
   categoryList.append(row);
  }
  primary.append(primaryHeading,categoryList);
  panel.append(primary);
  panel._wdFade=primary;

  let activeCategory=null;
  let activeRow=null;
  let secondaryPanel=null;
  let secondaryTitle=null;
  let selectionCount=null;
  let searchField=null;
  let secondaryBody=null;
  let secondaryScrollFeedback=null;
  let categoryHoverTimer=0;
  const expandedCompanies=new Set(activeCompanyTree.map(node=>node.id));
  const descendantsWithChildren=activeCompanyNodes.filter(node=>node.children.length).map(node=>node.id);
  for(const id of descendantsWithChildren)expandedCompanies.add(id);

  function syncPrimary(){
   for(const category of filterCategories()){
    const items=categoryButtons.get(category.id);
    const total=filtersFor(category.id).size;
    items.count.textContent=total?String(total):"";
    items.row.classList.toggle("is-active",category.id===activeCategory);
    items.row.setAttribute("aria-current",category.id===activeCategory?"true":"false");
    items.row.setAttribute("aria-expanded",String(category.id===activeCategory));
   }
  }

  function updateSecondaryHeader(category,count){
   secondaryTitle.textContent=category.label;
   selectionCount.textContent=count?`${count} selected`:"";
   searchField.field.hidden=!category.search;
   searchField.input.placeholder=`Search ${category.label.toLocaleLowerCase()}`;
   searchField.input.setAttribute("aria-label",`Search ${category.label}`);
   secondaryPanel.setAttribute("aria-label",`${category.label} filter options`);
  }

  function makeCheckbox({label,checked,indeterminate=false,onChange}){
   const input=text("input","plants-filter-checkbox");
   input.type="checkbox";
   input.checked=checked;
   input.indeterminate=indeterminate;
   input.setAttribute("aria-label",label);
   input.addEventListener("change",()=>onChange(input.checked));
   return input;
  }

  function optionIcon(categoryId,optionId){
   if(categoryId==="connection"){
    return connectionGlyph(optionId,{
     size:16,
     className:`plants-filter-option-glyph plants-connection-glyph--${optionId}`
    });
   }
   if(categoryId==="status"){
    const meta=HEALTH_META[optionId];
    if(meta.tone==="neutral"){
     return connectionGlyph("unbound",{
      size:16,
      className:"plants-filter-option-glyph plants-health-glyph--neutral",
      alertFill:"currentColor"
     });
    }
    return maskedIcon(opaqueMaskURL(meta.icon),`plants-icon plants-icon--16 plants-filter-option-glyph plants-health-glyph plants-health-glyph--${meta.tone}`);
   }
   const category=FILTER_CATEGORIES.find(item=>item.id===categoryId);
   return maskedIcon(assetURL(category?.icon||"plants/icons/company.svg"),"plants-icon plants-icon--16 plants-filter-option-glyph");
  }

  function conditionRow(category,option){
   const row=text("div","plants-filter-condition");
   row.dataset.option=option.id;
   const values=filtersFor(category.id);
   const checked=values.has(option.id);
   const checkbox=makeCheckbox({
    label:option.label,
    checked,
    onChange:next=>{
     if(next)values.add(option.id);
     else values.delete(option.id);
     render();
     renderSecondary();
     requestAnimationFrame(()=>{
      const match=[...secondaryBody.querySelectorAll(".plants-filter-condition")].find(item=>item.dataset.option===option.id);
      match?.querySelector(".plants-filter-checkbox")?.focus({preventScroll:true});
     });
    }
   });
   const choice=text("button","plants-filter-condition-choice wd-control-state");
   choice.type="button";
   if(category.id==="connection"||category.id==="status")choice.append(optionIcon(category.id,option.id));
   choice.append(text("span","plants-filter-condition-label wd-control-label",option.label,"14/14 medium"));
   choice.addEventListener("click",()=>{
    values.add(option.id);
    render();
    close();
   });
   row.append(checkbox,choice);
   return row;
  }

  function companyRow(node,{flat=false}={}){
   const row=text("div","plants-filter-company-row");
   row.dataset.option=node.id;
   const depth=flat?0:activeCompanyById.get(node.id)?.depth??0;
   row.style.setProperty("--plants-tree-indent",`${depth*12}px`);
   const hasChildren=(node.children?.length||0)>0;
   let disclosure=null;
   if(hasChildren){
    disclosure=text("button","plants-filter-company-toggle wd-control-state");
    disclosure.type="button";
    const isOpen=searchField.input.value.trim()?true:expandedCompanies.has(node.id);
    disclosure.setAttribute("aria-expanded",String(isOpen));
    disclosure.setAttribute("aria-label",`${isOpen?"Collapse":"Expand"} ${node.label}`);
    const icon=maskedIcon(opaqueMaskURL("disclosure.svg"),"plants-icon plants-icon--12 plants-filter-company-disclosure wd-tree-disclosure-icon");
    disclosure.append(icon);
    disclosure.addEventListener("click",()=>{
     if(expandedCompanies.has(node.id))expandedCompanies.delete(node.id);
     else expandedCompanies.add(node.id);
     renderSecondary();
    });
   }else{
    disclosure=text("span","plants-filter-company-toggle-spacer");
    disclosure.setAttribute("aria-hidden","true");
   }
   const selection=companySelectionState(node.id);
   const checkbox=makeCheckbox({
    label:node.label,
    checked:selection==="checked",
    indeterminate:selection==="mixed",
    onChange:()=>{
     toggleCompany(node.id);
     render();
     renderSecondary();
     requestAnimationFrame(()=>{
      const match=[...secondaryBody.querySelectorAll(".plants-filter-company-row")].find(item=>item.dataset.option===node.id);
      match?.querySelector(".plants-filter-checkbox")?.focus({preventScroll:true});
     });
    }
   });
   const choice=text("button","plants-filter-condition-choice plants-filter-company-choice wd-control-state");
   choice.type="button";
   choice.append(text("span","plants-filter-condition-label wd-control-label",node.label,"Footnote/Medium"));
   choice.addEventListener("click",()=>{
    if(companySelectionState(node.id)!=="checked")toggleCompany(node.id);
    render();
    close();
   });
   row.append(disclosure,checkbox,choice);
   return row;
  }

  function companyTree(){
   const query=searchField.input.value.trim().toLocaleLowerCase();
   if(query){
    return activeCompanyNodes
     .filter(node=>node.label.toLocaleLowerCase().includes(query))
     .map(node=>companyRow(node,{flat:true}));
   }
   const rows=[];
   function visit(nodes){
    for(const node of nodes){
     rows.push(companyRow(node));
     if(node.children?.length&&expandedCompanies.has(node.id))visit(node.children);
    }
   }
   visit(activeCompanyTree);
   return rows;
  }

  function renderSecondary(){
   if(!activeCategory)return;
   const category=FILTER_CATEGORIES.find(item=>item.id===activeCategory);
   if(!category)return;
   secondaryPanel.style.width=`${category.kind==="company"?FILTER_COMPANY_PANEL_WIDTH:FILTER_OPTION_PANEL_WIDTH}px`;
  secondaryBody.classList.toggle("is-company",category.kind==="company");
   updateSecondaryHeader(category,filtersFor(category.id).size);
   if(category.kind==="company"){
    secondaryBody.replaceChildren(...companyTree());
   }else{
    const query=searchField.input.value.trim().toLocaleLowerCase();
    const options=categoryOptions(category.id)
     .filter(option=>!query||option.label.toLocaleLowerCase().includes(query));
    secondaryBody.replaceChildren(...options.map(option=>conditionRow(category,option)));
   }
   if(!secondaryBody.children.length){
    secondaryBody.append(text("p","plants-filter-empty","No options match this search.","Footnote/Regular"));
   }
   secondaryScrollFeedback?.sync();
   syncPrimary();
   reposition?.();
  }

  function ensureSecondary(row){
   if(secondaryPanel)return;
   secondaryPanel=document.createElement("div");
   secondaryPanel.className="popover plants-panel plants-filter-flyout";
   secondaryPanel.style.setProperty("--plants-filter-check-mask",`url("${assetURL("tickle.svg")}")`);
   const content=text("div","plants-filter-flyout-content wd-filter-menu");
   const header=text("header","plants-filter-secondary-header");
   secondaryTitle=menuHeading("Filter");
   secondaryTitle.classList.add("plants-filter-secondary-title");
   selectionCount=text("span","plants-filter-selection-count",undefined,"Caption2/Regular");
   selectionCount.setAttribute("role","status");
   header.append(secondaryTitle,selectionCount);
   const field=createSearchField({
    glass,
    placeholder:"Search options",
    label:"Search options",
    className:"plants-filter-search-field",
    size:"compact",
    scalable:true
   });
   searchField=field;
   searchField.input.addEventListener("input",renderSecondary);
   secondaryBody=text("div","plants-filter-options");
   content.append(header,searchField.field,secondaryBody);
   secondaryPanel.append(content);
   secondaryScrollFeedback=createScrollFeedback({
    host:content,
    viewport:secondaryBody,
    content:secondaryBody,
    topInset:()=>secondaryBody.offsetTop+4,
    bottomInset:()=>content.clientHeight-secondaryBody.offsetTop-secondaryBody.clientHeight+4
   });
   secondaryPanel._wdFade=content;
   const previousClose=secondaryPanel._onClose;
   secondaryPanel._onClose=()=>{
    try{previousClose?.();}
    finally{
     secondaryScrollFeedback?.destroy();
     secondaryScrollFeedback=null;
     glass.removeSurface(searchField.field);
    }
   };
   registerPanel(secondaryPanel,row,{
    label:"Filter options",
    radius:24,
    width:FILTER_COMPANY_PANEL_WIDTH,
    keepOpen:true,
    placement:"side",
    sideTopOffset:()=>activeCategory==="company"?100:54,
    id:"plants-filter-options"
   });
  }

  function activateCategory(categoryId,row){
   if(activeCategory===categoryId&&secondaryPanel)return;
   ensureSecondary(row);
   if(activeRow&&activeRow!==row)activeRow.setAttribute("aria-expanded","false");
   activeRow=row;
   activeCategory=categoryId;
   searchField.input.value="";
   secondaryPanel._anchor=row;
   row.setAttribute("aria-expanded","true");
   row.setAttribute("aria-controls","plants-filter-options");
   renderSecondary();
  }

  for(const category of filterCategories()){
   const {row}=categoryButtons.get(category.id);
   row.addEventListener("pointerenter",()=>{
    clearTimeout(categoryHoverTimer);
    if(activeCategory===category.id&&secondaryPanel)return;
    categoryHoverTimer=setTimeout(()=>activateCategory(category.id,row),FILTER_HOVER_INTENT);
   });
   row.addEventListener("pointerleave",()=>clearTimeout(categoryHoverTimer));
   row.addEventListener("focus",()=>activateCategory(category.id,row));
   row.addEventListener("click",()=>activateCategory(category.id,row));
  }

  syncPrimary();
  panel._onClose=()=>clearTimeout(categoryHoverTimer);
  const placement=anchor===chipAdd
   ?{align:"start"}
   :{align:"end",alignRight:columnMenuRight};
  registerPanel(panel,anchor,{
   label:"Filters",
   radius:30,
   width:FILTER_PANEL_WIDTH,
   ...placement,
   pinPosition:anchor===chipAdd,
   id:"home-active-popover"
  });
 }

 function columnPanel(anchor){
  const panel=document.createElement("div");
  panel.className="popover popover--menu plants-panel";
  const list=menuList();
 for(const column of COLUMNS){
  if(column.locked)continue;
   const visible=!state.hidden.has(column.id);
   const row=text("button","plants-column-row wd-control-state");
   row.type="button";
   row.dataset.column=column.id;
   row.dataset.visible=String(visible);
   row.setAttribute("role","menuitemcheckbox");
   row.setAttribute("aria-checked",String(visible));
   row.append(
    maskedIcon(assetURL(visible?VISIBILITY_ICON.visible:VISIBILITY_ICON.hidden),"plants-icon plants-icon--18 plants-column-eye"),
    text("span","plants-column-label wd-control-label",column.label,"14/14 medium")
   );
   row.addEventListener("click",()=>{
    const nextVisible=row.getAttribute("aria-checked")!=="true";
    if(!nextVisible)state.hidden.add(column.id);
    else state.hidden.delete(column.id);
    row.setAttribute("aria-checked",String(nextVisible));
    row.dataset.visible=String(nextVisible);
    const eye=row.querySelector(".plants-column-eye");
    eye?.style.setProperty("--icon-mask",`url("${assetURL(nextVisible?VISIBILITY_ICON.visible:VISIBILITY_ICON.hidden)}")`);
    renderColgroup();
    renderHeader();
    render();
   });
   list.append(row);
  }
  mountMenu(panel,{label:"Columns",children:[menuHeading("Columns"),list]});
  registerPanel(panel,anchor,{label:"Columns",radius:30,width:COLUMN_PANEL_WIDTH,align:"start"});
 }

 filterTrigger.addEventListener("click",()=>toggle(filterTrigger,()=>filterPanel(filterTrigger)));
 columnTrigger.addEventListener("click",()=>toggle(columnTrigger,()=>columnPanel(columnTrigger)));

 // ── Refresh ──────────────────────────────────────────────────────────────
 let refreshing=false;
 refresh.addEventListener("click",()=>{
  if(refreshing)return;
  refreshing=true;
  close(true);
  resetListConfiguration();
  const done=()=>{
   refreshing=false;
   toast("Plants refreshed — filters and view reset");
  };
  if(reducedMotion()){
   done();
   return;
  }
  const animation=refreshIcon.animate(
   [{transform:"rotate(0deg)"},{transform:"rotate(360deg)"}],
   {duration:motionDuration("--wd-motion-refresh"),easing:motionEasing("--wd-ease-chart")}
  );
  animation.finished.then(done).catch(()=>{refreshing=false;});
 });

 // ── Row keyboard navigation (roving tabindex) ────────────────────────────
 tbody.addEventListener("keydown",event=>{
  const row=event.target.closest(".plants-row");
  if(!row)return;
  if(!["ArrowDown","ArrowUp","Home","End"].includes(event.key))return;
  const rows=[...tbody.querySelectorAll(".plants-row")];
  const index=rows.indexOf(row);
  if(index<0)return;
  event.preventDefault();
  let next=index;
  if(event.key==="ArrowDown")next=Math.min(rows.length-1,index+1);
  if(event.key==="ArrowUp")next=Math.max(0,index-1);
  if(event.key==="Home")next=0;
  if(event.key==="End")next=rows.length-1;
  const target=rows[next];
  if(!target||target===row)return;
  row.tabIndex=-1;
  target.tabIndex=0;
  target.focus();
 });

 // ── Render ───────────────────────────────────────────────────────────────
 function render(){
  const rows=visibleRows();
  const loadingWithoutCache=dataState.loading&&dataState.rows.length===0;
  if(loadingWithoutCache){
   caption.textContent="Loading plants from the test environment…";
   tbody.setAttribute("aria-busy","true");
   tbody.replaceChildren(...createSkeletonRows());
   scrollShell.hidden=false;
   scroll.hidden=false;
   empty.hidden=true;
   updateFilterTrigger();
   renderChips();
   scrollFeedback.sync();
   return;
  }
  tbody.removeAttribute("aria-busy");
  caption.textContent=dataState.live
   ?`Showing ${rows.length} of ${dataState.total} plants; ${dataState.rows.length} rows loaded from the test environment.`
   :"Plants with connection and running status, power, firmware and last update.";
  tbody.replaceChildren(...rows.map((plant,index)=>createRow(plant,index)));
  scrollShell.hidden=rows.length===0;
  scroll.hidden=rows.length===0;
  empty.hidden=rows.length!==0;
  if(!rows.length)renderEmpty();
  updateFilterTrigger();
  renderChips();
  scrollFeedback.sync();
  if(!element.hidden)onRouteParamsChange?.(routeFilterParams());
 }

 function renderLiveDetailPending(plantId,{
  title="Plant detail",
  copy="Loading the current plant, devices and site information from the test environment.",
  error=false
 }={}){
  const {element}=createPageHeader({
   breadcrumb:[
    {label:"Plants",onClick:leaveDetail},
    {label:"Plant detail"}
   ],
   className:"plants-detail-header",
   headingClassName:"plants-detail-heading"
  });
  element.querySelector(".wd-page-breadcrumb-link")?.classList.add("plants-detail-back");
  detailHeaderHost.replaceChildren(element);
  detailTabsHost.hidden=true;
  detailTitle.textContent=title;
  detailMeta.textContent="Test environment";
  detailNote.textContent="";
  const pending=text("div",error?"plant-overview-missing":"plants-detail-skeleton");
  if(error){
   pending.append(
    text("h2","plant-overview-missing-title",title,"Title2/Emphasized"),
    text("p","plant-overview-missing-copy",copy,"Footnote/Regular")
   );
  }else{
   pending.setAttribute("aria-label","Loading plant details");
   const context=text("div","plants-detail-skeleton-context");
   const main=text("div","plants-detail-skeleton-main");
   const rail=text("div","plants-detail-skeleton-rail");
   for(const column of [main,rail]){
    for(let index=0;index<3;index+=1)column.append(text("span","plants-detail-skeleton-block"));
   }
   pending.append(context,main,rail);
  }
  detailInner.replaceChildren(detailA11y,pending);
  detailViewport.scrollTop=0;
  detailScrollFeedback.sync();
 }

 function mergePendingOwners(plantId,owners){
  const pending=pendingOwnerEmails.get(plantId);
  if(!pending?.size)return owners;
  const rows=Array.isArray(owners)?owners.map(owner=>({...owner})):[];
  const emails=new Set(rows.map(owner=>String(owner.email||"").trim().toLocaleLowerCase("en")).filter(Boolean));
  for(const email of [...pending]){
   if(emails.has(email))pending.delete(email);
  }
  if(!pending.size)return rows;
  const cached=liveDetailCache.get(plantId)||readPlantDetailCache(repository.source,plantId);
  for(const owner of cached?.owners||[]){
   const email=String(owner.email||"").trim().toLocaleLowerCase("en");
   if(!email||!pending.has(email)||emails.has(email))continue;
   rows.push({...owner});
   emails.add(email);
  }
  return rows;
 }

 async function fetchLiveDetail(plantId,{force=false}={}){
  if(!force&&liveDetailCache.has(plantId))return liveDetailCache.get(plantId);
  if(liveDetailRequests.has(plantId))return liveDetailRequests.get(plantId);
  const listPlant=dataState.rows.find(item=>item.id===plantId)||null;
  const request=(async()=>{
   const [
    info,runtime,overview,devices,weather,owners,visitors,faults,systemLogs,serviceTickets,pictures
   ]=await Promise.all([
    repository.getPlant(plantId),
    repository.getRuntimeInfo(plantId).catch(()=>null),
    repository.getOverview(plantId).catch(()=>null),
    repository.listDevices(plantId),
    repository.getWeather(plantId).catch(()=>null),
    repository.listOwners(plantId).catch(()=>[]),
    repository.listVisitors(plantId).catch(()=>[]),
    repository.listOngoingFaults(plantId).catch(()=>[]),
    repository.listSystemLogs(plantId).catch(()=>null),
    repository.listServiceTickets(plantId).catch(()=>null),
    repository.listPlantPictures(plantId).catch(()=>[])
   ]);
   if(!info?.id)throw new Error("The test API returned no plant information.");
   const inverter=devices.find(device=>device.kind==="inverter")||null;
   let statisticsDate="";
   if(inverter){
    try{
     statisticsDate=new Intl.DateTimeFormat("en-CA",{
      year:"numeric",
      month:"2-digit",
      day:"2-digit",
      timeZone:info.timezone||runtime?.timezone||undefined
     }).format(new Date(runtime?.now||Date.now())).replaceAll("-","/");
    }catch{
     statisticsDate=new Date().toISOString().slice(0,10).replaceAll("-","/");
    }
   }
   let inverterDailyStatistics=null;
   let inverterTotalStatistics=null;
   let inverterMonthStatistics=null;
   let inverterYearStatistics=null;
   if(inverter){
    const [year,month,day]=statisticsDate.split("/").map(Number);
    const monthStart=`${year}/${String(month).padStart(2,"0")}/01`;
    const monthEnd=statisticsDate;
    const yearStart=`${year}/01/01`;
    const yearEnd=`${year}/12/31`;
    [
     inverterDailyStatistics,
     inverterTotalStatistics,
     inverterMonthStatistics,
     inverterYearStatistics
    ]=await Promise.all([
     repository.getInverterDailyStatistics(inverter.id,statisticsDate).catch(()=>null),
     repository.getInverterTotalStatistics(inverter.id).catch(()=>null),
     repository.getInverterAggregateStatistics(inverter.id,{
      aggregateUnit:"DAY",startDate:monthStart,endDate:monthEnd
     }).catch(()=>null),
     repository.getInverterAggregateStatistics(inverter.id,{
      aggregateUnit:"MONTH",startDate:yearStart,endDate:yearEnd
     }).catch(()=>null)
    ]);
   }
   const subsystemDetails=await Promise.all(
    devices.map(device=>repository.getSubsystemDetail(device.id).catch(()=>null))
   );
   const [countries]=await Promise.all([
    ensureLiveCountries(),
    ensureLiveDictionaries(),
    loadLiveContacts(info.installerId)
   ]);
   const resolvedOwners=mergePendingOwners(plantId,owners);
   const bundle=buildLivePlantDetail({
    listPlant,
    info,
    runtime,
    overview,
    devices,
    weather,
    owners:resolvedOwners,
    visitors,
    subsystemDetails,
    faults,
    systemLogs,
    serviceTickets,
    pictures,
    inverterDailyStatistics,
    inverterTotalStatistics,
    inverterMonthStatistics,
    inverterYearStatistics,
    countries
   });
   if(bundle.siteDetails.countryCode){
    await loadLiveAreas(bundle.siteDetails.countryCode);
   }
   liveDetailCache.set(plantId,bundle);
   writePlantDetailCache(repository.source,plantId,bundle);
   onPlantTitleChange?.(plantId,bundle.plant.name||"?");
   return bundle;
  })().finally(()=>liveDetailRequests.delete(plantId));
  liveDetailRequests.set(plantId,request);
  return request;
 }

 function optimisticPlantOwner(owner){
  const email=String(owner?.email||"").trim();
  return Object.freeze({
   id:String(owner?.userId||owner?.id||`pending:${email.toLocaleLowerCase("en")}`),
   name:String(owner?.ownerName||owner?.name||email||"Owner").trim(),
   email,
   phone:String(owner?.mobile||owner?.phone||"").trim()||null,
   avatar:null,
   primary:false,
   pending:true,
   raw:Object.freeze({...owner})
  });
 }

 async function refreshPlantOwnersAfterBind(plantId,owner){
  const base=liveDetailCache.get(plantId)||readPlantDetailCache(repository.source,plantId);
  const previous=Array.isArray(base?.owners)?base.owners:[];
  const expectedEmail=String(owner?.email||"").trim().toLocaleLowerCase("en");
  const listed=await repository.listOwners(plantId).catch(()=>null);
  const listedMatch=Array.isArray(listed)
   ?listed.find(item=>String(item.email||"").trim().toLocaleLowerCase("en")===expectedEmail)
   :null;
  if(expectedEmail){
   const pending=pendingOwnerEmails.get(plantId)||new Set();
   if(listedMatch)pending.delete(expectedEmail);
   else pending.add(expectedEmail);
   if(pending.size)pendingOwnerEmails.set(plantId,pending);
   else pendingOwnerEmails.delete(plantId);
  }
  const optimistic=optimisticPlantOwner(owner);
  const nextOwner=listedMatch||optimistic;
  const merged=Array.isArray(listed)&&listed.length
   ?listed.map(item=>item)
   :[
     ...previous.filter(item=>String(item.email||"").trim().toLocaleLowerCase("en")!==expectedEmail),
     optimistic
    ];
  if(!listedMatch&&expectedEmail&&!merged.some(item=>String(item.email||"").trim().toLocaleLowerCase("en")===expectedEmail)){
   merged.push(optimistic);
  }
  const owners=Object.freeze(merged);
  if(base){
   const nextBundle=Object.freeze({
    ...base,
    owners,
    siteDetails:Object.freeze({
     ...(base.siteDetails||{}),
     owners
    })
   });
   liveDetailCache.set(plantId,nextBundle);
   writePlantDetailCache(repository.source,plantId,nextBundle);
  }
  return {owners,owner:nextOwner,bundle:base||null};
 }

 const trendTypeForDevice=Object.freeze({inverter:3,bms:0,heater:1});

 async function loadTrendConditions(plantId){
  if(liveTrendConditionCache.has(plantId))return liveTrendConditionCache.get(plantId);
  if(!liveTrendConditionRequests.has(plantId)){
   liveTrendConditionRequests.set(
    plantId,
    repository.listTrendConditions(plantId)
     .then(rows=>{
      const conditions=Object.freeze(rows||[]);
      liveTrendConditionCache.set(plantId,conditions);
      return conditions;
     })
     .finally(()=>liveTrendConditionRequests.delete(plantId))
   );
  }
  return liveTrendConditionRequests.get(plantId);
 }

 async function loadTrendLegends({type,subSysId}){
  const key=`${type}:${subSysId}`;
  if(liveTrendLegendCache.has(key))return liveTrendLegendCache.get(key);
  if(!liveTrendLegendRequests.has(key)){
   liveTrendLegendRequests.set(
    key,
    repository.listTrendLegends({type,platform:0,subSysId})
     .then(rows=>{
      const legends=Object.freeze(rows||[]);
      liveTrendLegendCache.set(key,legends);
      return legends;
     })
     .finally(()=>liveTrendLegendRequests.delete(key))
   );
  }
  return liveTrendLegendRequests.get(key);
 }

 async function loadLiveTrend(plantId,{
  deviceType,
  trendType=trendTypeForDevice[deviceType],
  trendId,
  subSysId,
  bcuSn,
  startTime,
  endTime,
  fieldList,
  cellSettings,
  cellClusterId
 }={}){
  const legendPrefetch = subSysId
   ? loadTrendLegends({type:trendType,subSysId}).catch(()=>null)
   : null;
  const conditions=await loadTrendConditions(plantId);
  const deviceConditions=conditions.filter(condition=>
   condition.deviceType===trendType ||
   (trendType===3&&condition.deviceType===4) ||
   (trendType===0&&condition.deviceType===2)
  );
  let condition=deviceConditions.find(item=>item.id===trendId)||
   deviceConditions.find(item=>item.subSysId===subSysId)||
   deviceConditions[0]||null;
  if(!condition){
   return {
    conditions:deviceConditions,
    activeTrendId:"",
    activeSubSysId:"",
    legendOptions:[],
    defaultFieldIds:[],
    times:[],
    series:[],
    timezone:activePlantTimeZone(plantId)
   };
  }
  const productConditions=deviceConditions.filter(item =>
   item.subSysId===condition.subSysId
  );
  condition=productConditions.find(item=>item.id===trendId)||
   productConditions.find(item=>item.deviceType===condition.deviceType)||
   productConditions[0]||
   condition;
  if(condition.deviceType===2){
   const cluster=condition.clusters?.find(item=>item.id===cellClusterId)||
    condition.clusters?.[0]||
    null;
   const availableBatteries=new Set(
    (cluster?.batterys||[]).map(battery=>battery.bmuSn)
   );
   const hasRequestedBatteries=Array.isArray(cellSettings?.bmuSns);
   const requestedBatteries=(cellSettings?.bmuSns||[])
    .filter(bmuSn=>availableBatteries.has(bmuSn));
   const bmuSns=hasRequestedBatteries
    ?requestedBatteries.slice(0,3)
    :[...availableBatteries].slice(0,1);
   const wantsBalance=(cellSettings?.categories||[]).includes("balance-status");
   const [cellData,cellBalanceData]=await Promise.all([
    repository.getTrendCells({
     startTime,
     endTime,
     bmuSns
    }),
    wantsBalance
     ?repository.getTrendCellBalance({startTime,endTime,bmuSns}).catch(()=>null)
     :Promise.resolve(null)
   ]);
   return {
    conditions:productConditions.map(item=>
     item.id===condition.id?condition:item
    ),
    activeTrendId:condition.id,
    activeSubSysId:condition.subSysId,
    cellMode:true,
    cellData,
    cellBalanceData,
    cellSettings:{
     bmuSns,
     categories:[...(cellSettings?.categories||[])]
    },
    legendOptions:[],
    defaultFieldIds:[],
    selectedFieldIds:[],
    times:cellData.times,
    series:[],
    timezone:activePlantTimeZone(plantId)
   };
  }
  const detail=liveDetailCache.get(plantId)?.subsystemDetails
   ?.find(item=>String(item.id||item.deviceId||"")===String(condition.subSysId));
  if(detail?.inverter){
   const inverter=detail.inverter;
   const rawDgLight=inverter.raw?.dgLight;
   condition=Object.freeze({
    ...condition,
    ...(inverter.meterCtChannelMode!==undefined
      ?{meterCtChannelMode:inverter.meterCtChannelMode}
      :{}),
    ...(rawDgLight!==undefined
      ?{gensetAvailable:Number(rawDgLight)>0}
      :{})
   });
  }
  const prefetchedLegends=legendPrefetch && condition.subSysId===subSysId
   ? await legendPrefetch
   : null;
  const legends=prefetchedLegends || await loadTrendLegends({
   type:trendType,
   subSysId:condition.subSysId
  });
  const legendOptions=legends
   .filter(legend=>trendLegendVisible(legend,condition))
   .map(legend=>({
    legendId:legend.legendId,
    field:legend.field,
    name:legend.name,
    unit:legend.unit,
    groupName:legend.groupName,
    defaultShow:legend.defaultShow
   }));
  const available=new Set(legendOptions.map(legend=>legend.field));
  const defaultFieldIds=legendOptions
   .filter(legend=>legend.defaultShow)
   .map(legend=>legend.field);
  const selectedFields=Array.isArray(fieldList)
   ?fieldList.filter(field=>available.has(field))
   :defaultFieldIds;
  const queryFields=selectedFields.filter(field=>field!=="errorFault");
  let trend={times:Object.freeze([]),series:Object.freeze([])};
  if(queryFields.length){
   trend=await repository.getTrendSeries({
    subSysId:condition.subSysId,
     bcuSn,
    startTime,
    endTime,
    fieldList:queryFields
   });
   const selected=new Set(queryFields);
   trend=Object.freeze({
    ...trend,
    series:Object.freeze(trend.series.filter(series=>selected.has(series.field)))
   });
  }
  return {
   conditions:productConditions.map(item=>
    item.id===condition.id?condition:item
   ),
   activeTrendId:condition.id,
   activeSubSysId:condition.subSysId,
   cellMode:false,
   legendOptions,
   defaultFieldIds,
   selectedFieldIds:selectedFields,
   times:trend.times,
   series:trend.series,
   timezone:activePlantTimeZone(plantId)
  };
 }

 async function loadLiveDeviceStatistics(plantId,deviceType,subSysId){
  if(!dataState.live||!subSysId)return null;
  const key=`${repository.source}:${activePlantTimeZone(
   plantId
  )}:${deviceType}:${subSysId}`;
  const cached=liveDeviceStatisticsCache.get(key);
  if(cached&&Date.now()-cached.at<30_000)return cached.data;
  if(liveDeviceStatisticsRequests.has(key))return liveDeviceStatisticsRequests.get(key);
  const request=(deviceType==="heater"
   ?repository.getHeaterStatistics(subSysId)
   :repository.getBatteryStatistics(subSysId))
   .then(data=>{
    liveDeviceStatisticsCache.set(key,{at:Date.now(),data});
    return data;
   })
   .finally(()=>liveDeviceStatisticsRequests.delete(key));
  liveDeviceStatisticsRequests.set(key,request);
  return request;
 }

 async function loadLiveStatisticsPeriod(plantId,{mode,date,layout="separate"}){
  const bundle=liveDetailCache.get(plantId);
  const inverter=bundle?.devices?.find(device=>device.type==="inverter");
  if(!inverter)return null;
  const year=date.getFullYear();
  const month=String(date.getMonth()+1).padStart(2,"0");
  const day=String(date.getDate()).padStart(2,"0");
  if(mode==="day"){
   return repository.getInverterDailyStatistics(inverter.id,`${year}/${month}/${day}`);
  }
  if(mode==="month"){
   const lastDay=new Date(year,date.getMonth()+1,0).getDate();
   return repository.getInverterAggregateStatistics(inverter.id,{
    aggregateUnit:"DAY",
    startDate:`${year}/${month}/01`,
    endDate:`${year}/${month}/${String(lastDay).padStart(2,"0")}`
   });
  }
  if(mode==="year"){
   return repository.getInverterAggregateStatistics(inverter.id,{
    aggregateUnit:layout==="combined"?"DAY":"MONTH",
    startDate:`${year}/01/01`,
    endDate:`${year}/12/31`
   });
  }
  return null;
 }

 async function loadLiveDetail(plantId,params={}){
  const wasSamePlant=currentDetailPlantId===plantId;
  const requestId=++liveDetailRequestId;
  currentDetailPlantId=plantId;
  const cached=liveDetailCache.get(plantId)||readPlantDetailCache(repository.source,plantId);
  if(cached){
   liveDetailCache.set(plantId,cached);
   onPlantTitleChange?.(plantId,cached.plant.name||"?");
   const inPlaceSection=wasSamePlant&&canOpenSectionInPlace(plantId,params);
   if(inPlaceSection){
    if(params.section==null){
     closeSectionDialogs();
    }else{
     openSectionDialog(plantId,params.section,cached,{
      ticketId:params.ticketId||null,
      logId:params.logId||null,
      faultId:params.faultId||null
     });
    }
    void fetchLiveDetail(plantId,{force:true}).then(bundle=>{
     if(requestId!==liveDetailRequestId||currentDetailPlantId!==plantId)return;
     activeOverviewController?.refreshLiveBundle?.(bundle);
    }).catch(()=>{});
    return;
   }
   renderDetail(
    plantId,
    params.device,
    params.section,
    params.tab,
    params.settings,
    params.serial,
    params.setupVariant,
    cached,
    params.subsystem,
    params.ticketId,
    params.logId,
    params.faultId
   );
   void fetchLiveDetail(plantId,{force:true}).then(bundle=>{
    if(requestId!==liveDetailRequestId||currentDetailPlantId!==plantId)return;
    // Settings and device dialogs mount under body, not #overlays. Do not
    // replace the detail tree while any active modal is using its route state.
    if(document.querySelector("body > .wd-modal-fullscreen:not([data-closing])"))return;
    if(activeSiteV2Controller?.hasUnsavedChanges())return;
    if(
     activeOverviewController?.refreshLiveBundle &&
     !params.section &&
     !params.tab &&
     !params.settings
    ){
     activeOverviewController.refreshLiveBundle(bundle);
     return;
    }
    renderDetail(
     plantId,
     params.device,
     params.section,
     params.tab,
     params.settings,
     params.serial,
     params.setupVariant,
     bundle,
     params.subsystem,
     params.ticketId,
     params.logId,
     params.faultId
    );
   }).catch(()=>{
    // Keep the last successful detail visible when revalidation is transient.
   });
   return;
  }
  renderLiveDetailPending(plantId);
  try{
   let bundle;
   try{
    bundle=await fetchLiveDetail(plantId);
   }catch(error){
    if(error?.kind!=="auth")throw error;
    const restored=await repository.ensureSession?.();
    if(!restored){
     clearPlantDetailCache();
     throw error;
    }
    bundle=await fetchLiveDetail(plantId,{force:true});
   }
   if(requestId!==liveDetailRequestId||currentDetailPlantId!==plantId)return;
   renderDetail(
    plantId,
    params.device,
    params.section,
    params.tab,
    params.settings,
    params.serial,
    params.setupVariant,
    bundle,
    params.subsystem,
    params.ticketId,
    params.logId,
    params.faultId
   );
  }catch(error){
   if(requestId!==liveDetailRequestId||currentDetailPlantId!==plantId)return;
   renderLiveDetailPending(plantId,{
    title:"Plant details could not be loaded",
    copy:apiUserMessage(error),
    error:true
   });
  }
 }

 function show(params={}){
  element.hidden=false;
  close(true);
  const plantId=params?.plantId;
  if(plantId){
   const samePlant=currentDetailPlantId===plantId;
   inner.hidden=true;
   detail.hidden=false;
   if(dataState.live){
    void loadLiveDetail(plantId,params);
    return;
   }
   if(samePlant&&canOpenSectionInPlace(plantId,params)){
    if(params.section==null){
     closeSectionDialogs();
    }else{
     openSectionDialog(plantId,params.section,null,{
      ticketId:params.ticketId||null,
      logId:params.logId||null,
      faultId:params.faultId||null
     });
    }
    return;
   }
   renderDetail(
    plantId,
    params?.device,
    params?.section,
    params?.tab,
    params?.settings,
    params?.serial,
    params?.setupVariant,
    null,
    params?.subsystem,
    params?.ticketId,
    params?.logId,
    params?.faultId
   );
   detailScrollFeedback.sync();
   return;
  }
  detail.hidden=true;
  currentDetailPlantId=null;
  currentDetailDevice=null;
  currentDetailSubsystemId=null;
  inner.hidden=false;
  if(params?.connection||params?.status){
   for(const values of Object.values(state.filters))values.clear();
   if(params.connection)filtersFor("connection").add(params.connection);
   if(params.status)filtersFor("status").add(params.status);
  }
  if(dataState.live&&(!dataState.loaded||dataState.cacheBacked)&&!dataState.loading){
   void loadLiveData();
  }
  else render();
 }

 renderColgroup();
 // The panel is resizable, so the colgroup re-measures when the scroll box
 // changes width instead of holding the width from the first paint.
 let lastColumnWidth=0;
 const columnResize=new ResizeObserver(entries=>{
  const width=Math.round(entries[0]?.contentRect.width||0);
  if(!width||width===lastColumnWidth)return;
  lastColumnWidth=width;
  renderColgroup();
  scrollFeedback.sync();
 });
 columnResize.observe(scroll);
 renderHeader();
 render();
 prepareIconMasks(element);
 prepareControlStates(element);

 return {
  element,
  show,
  hasUnsavedChanges(){
   return Boolean(
    activeSiteDetailsController?.hasUnsavedChanges()||
    activeSiteV2Controller?.hasUnsavedChanges()||
    activeSystemLogController?.hasUnsavedChanges()
   );
  },
  discardChanges(){
   activeSiteDetailsController?.setEditing(false);
   activeSiteV2Controller?.discardChanges();
   activeSystemLogController?.discardChanges();
  },
  plantTitle(id){
   return liveDetailCache.get(id)?.plant?.name ||
    readPlantDetailCache(repository.source,id)?.plant?.name ||
    dataState.rows.find(plant=>plant.id===id)?.name ||
    plantById(id)?.name ||
    "";
  },
  snapshot(){
   return {
    listScrollTop:scroll.scrollTop,
    detailScrollTop:detailViewport.scrollTop
   };
  },
  restore(snapshot={}){
   const apply=()=>{
    scroll.scrollTop=snapshot.listScrollTop??0;
    detailViewport.scrollTop=snapshot.detailScrollTop??0;
    scrollFeedback.sync();
    detailScrollFeedback.sync();
   };
   apply();
   requestAnimationFrame(apply);
  },
  hide(){
   close(true);
   if(activeFaultsDialog){
    suppressFaultDialogCloseNavigation=true;
    activeFaultsDialog.close({immediate:true,restoreFocus:false});
    activeFaultsDialog=null;
    suppressFaultDialogCloseNavigation=false;
   }
   activeFaultsController?.destroy();
   activeFaultsController=null;
   if(activePlantTicketsDialog){
    suppressPlantTicketsDialogCloseNavigation=true;
    activePlantTicketsDialog.close({immediate:true,restoreFocus:false});
    activePlantTicketsDialog=null;
    suppressPlantTicketsDialogCloseNavigation=false;
   }
   activePlantTicketsController?.hide();
   activePlantTicketsController=null;
   if(activeSystemLogDialog){
    suppressSystemLogDialogCloseNavigation=true;
    activeSystemLogDialog.close({immediate:true,restoreFocus:false,force:true});
    activeSystemLogDialog=null;
    suppressSystemLogDialogCloseNavigation=false;
   }
   activeSystemLogController?.destroy();
   activeSystemLogController=null;
   activeInverterSettings?.destroy();
   activeInverterSettings=null;
   activeInitializationWizard?.destroy();
   activeInitializationWizard=null;
   activeSiteV2Controller?.destroy();
   activeSiteV2Controller=null;
   element.hidden=true;
  }
 };
}
