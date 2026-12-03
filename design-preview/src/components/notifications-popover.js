import {createTextElement as text} from "../foundations/dom.js";
import {button,createStandardButton} from "./controls.js";
import {createAvatar} from "./avatar.js";
import {assetURL,createMaskedIcon} from "./icons.js";
import {createSegmentedControl} from "./segmented-control.js";
import {createScrollFeedback} from "./scroll-feedback.js";
import {createTimeLabel} from "./time-label.js";

const FILTERS=Object.freeze([
 {id:"all",label:"All"},
 {id:"ticket",label:"Service ticket"},
 {id:"firmware",label:"Firmware update"}
]);

function notificationSummary(item){
 if(item.category==="firmware"){
  return {
   title:item.relationType===3?"Firmware update completed":"Firmware update failed",
   body:[item.plantName&&`Plant: ${item.plantName}`,item.deviceName&&`Device: ${item.deviceName}`]
    .filter(Boolean).join(" · ")
  };
 }
 const actions={
  0:"mentioned you in",
  1:"replied to your service ticket",
  2:"replied to your comment",
  5:"published a service ticket"
 };
 return {
  actor:item.creatorName,
  action:actions[item.relationType]||"sent a notification",
  title:item.title,
  body:item.content
 };
}

function notificationIcon(item){
 if(item.category==="ticket"){
  return createAvatar((item.creatorName||"U").split(/\s+/).slice(0,2).map(part=>part[0]).join("").toUpperCase(),{
   size:32,
   src:item.creatorAvatar
  });
 }
 const icon=text(
  "span",
  `notification-row-symbol ${item.relationType===3?"is-success":"is-error"}`
 );
 icon.append(createMaskedIcon(
  assetURL(item.relationType===3?"icons/settings/check-circle.svg":"light/imgBoldEssentionalUiDanger.svg"),
  "notification-row-glyph"
 ));
 return icon;
}

function createNotificationRow(item,{onOpen}){
 const row=button(
  `Open notification: ${notificationSummary(item).title||item.title}`,
  "notification-row"
 );
 const iconHost=text("span","notification-row-icon");
 iconHost.append(notificationIcon(item));
 if(!item.read){
  const dot=text("span","notification-unread-dot");
  dot.setAttribute("aria-label","Unread");
  iconHost.append(dot);
 }
 const copy=text("span","notification-row-copy");
 const summary=notificationSummary(item);
 if(summary.actor){
  const intro=text("span","notification-row-intro");
  intro.append(
   text("strong","notification-row-actor",summary.actor,"Footnote/Emphasized"),
   document.createTextNode(` ${summary.action}`)
  );
  copy.append(intro);
 }
 copy.append(text(
  "strong",
  "notification-row-title",
  summary.title,
  item.category==="ticket"?"Footnote/Medium":"Subheadline/Emphasized"
 ));
 if(summary.body){
  copy.append(text("span","notification-row-body",summary.body,"Footnote/Regular"));
 }
 const meta=text("span","notification-row-meta");
 meta.append(
  text("span","",item.category==="firmware"?"Firmware update":"Service ticket","Caption1/Regular"),
  text("span","notification-row-meta-separator","·","Caption1/Regular"),
  createTimeLabel(item.createdAt,{className:"notification-row-time",typeStyle:"Caption1/Regular"})
 );
 copy.append(meta);
 row.append(iconHost,copy);
 row.classList.toggle("is-unread",!item.read);
 row.addEventListener("click",()=>onOpen(item));
 return row;
}

export function createNotificationCenter({
 trigger,
 glass,
 repository,
 registerPanel,
 close,
 toggle,
 toast=console.warn,
 onOpenTicket,
 onOpenDevice
}={}){
 let badge=trigger?.querySelector(".target-notification-badge");
 let unreadCount=0;
 let panelOpen=false;
 let requestToken=0;

 function syncBadge(count){
  unreadCount=Math.max(0,Number(count)||0);
  if(!badge)return;
  badge.textContent=unreadCount>99?"99+":String(unreadCount);
  badge.hidden=unreadCount===0;
  const label=unreadCount===0
   ? "Notifications"
   : `Notifications, ${unreadCount} unread`;
  trigger.setAttribute("aria-label",label);
  trigger.title=label;
 }

 async function refreshUnread(){
  try{
   syncBadge(await repository.getUnreadCount());
  }catch{
   syncBadge(0);
  }
 }

 function buildPanel(){
  const panel=text("div","popover popover--notifications");
  const content=text("div","notification-panel-content");
  const header=text("header","notification-panel-header");
  const heading=text("h2","notification-panel-title","Notifications","Subheadline/Emphasized");
  const markAll=createStandardButton({
   label:"Mark all as read",
   className:"notification-mark-all"
  });
  glass?.addSurface({host:markAll,radius:18});
  header.append(heading,markAll);

  const filterRow=text("div","notification-filter-row");
  let selectedFilter="all";
  const segmented=createSegmentedControl({
   items:FILTERS,
   value:selectedFilter,
   label:"Notification type",
   glass,
   className:"notification-filter",
   onChange:value=>{
    selectedFilter=value;
    void load(value);
   }
  });
  filterRow.append(segmented.element);

  const listHost=text("div","notification-list-host");
  const listViewport=text("div","notification-list-viewport");
  const listContent=text("div","notification-list");
  listViewport.append(listContent);
  listHost.append(listViewport);
  content.append(header,filterRow,listHost);
  panel.append(content);
  panel._wdFade=content;
  let scrollFeedback=createScrollFeedback({
   host:listHost,
   viewport:listViewport,
   content:listContent,
   visibility:"hover"
  });
  const token=++requestToken;

  function updateMarkAll(){
   markAll.disabled=unreadCount===0;
  }
  function renderMessage(message,{retry=false}={}){
   const state=text("div","notification-empty");
   state.append(
    text("span","notification-empty-icon"),
    text("strong","notification-empty-title",message,"Footnote/Medium")
   );
   if(retry){
    const action=button("Retry","notification-retry");
    action.textContent="Retry";
    action.addEventListener("click",()=>load(selectedFilter));
    state.append(action);
   }
   listContent.replaceChildren(state);
   scrollFeedback?.sync();
  }
  function openItem(item){
   const complete=async()=>{
    if(!item.read){
     try{
      await repository.markRead([item.id]);
      await Promise.all([load(selectedFilter),refreshUnread()]);
     }catch(error){
      toast(error?.message||"Could not mark the notification as read.");
     }
    }
    if(item.category==="ticket"&&item.ticketId){
     onOpenTicket?.(item.ticketId);
    }else if(item.category==="firmware"&&item.plantId){
     onOpenDevice?.(item.plantId,item);
    }
    close();
   };
   void complete();
  }
  async function load(filter=selectedFilter){
   const loadToken=++requestToken;
   renderMessage("Loading notifications…");
   try{
    const result=await repository.list({filter});
    if(loadToken!==requestToken)return;
    const notifications=Array.isArray(result?.notifications)?result.notifications:[];
    if(!notifications.length){
     renderMessage("No notifications");
     updateMarkAll();
     return;
    }
    listContent.replaceChildren(
     ...notifications.map(item=>createNotificationRow(item,{onOpen:openItem}))
    );
    updateMarkAll();
    scrollFeedback?.sync();
   }catch(error){
    if(loadToken!==requestToken)return;
    renderMessage(error?.message||"Notifications could not be loaded.",{retry:true});
   }
  }
  markAll.addEventListener("click",async()=>{
   if(markAll.disabled)return;
   markAll.disabled=true;
   try{
    await repository.markRead([]);
    await Promise.all([load(selectedFilter),refreshUnread()]);
   }catch(error){
    markAll.disabled=false;
    toast(error?.message||"Notifications could not be updated.");
   }
  });
  refreshUnread().then(updateMarkAll);
  void load();
  panel._notificationsCleanup=()=>{
   requestToken+=1;
   glass?.removeSurface(markAll);
   scrollFeedback?.destroy();
   scrollFeedback=null;
   segmented.destroy();
   panelOpen=false;
  };
  panelOpen=true;
  return panel;
 }

 function open(){
  return toggle(trigger,()=>{
   const panel=buildPanel();
   const mounted=registerPanel(panel,trigger,{
    label:"Notifications",
    radius:24,
    align:"start"
   });
   const previousClose=mounted._onClose;
   mounted._onClose=()=>{
    try{panel._notificationsCleanup?.();}
    finally{previousClose?.();}
   };
   return mounted;
  });
 }

 return Object.freeze({
  open,
  refreshUnread,
  preloadUnread(){
   if(!panelOpen)void refreshUnread();
  },
  isOpen:()=>panelOpen
 });
}
