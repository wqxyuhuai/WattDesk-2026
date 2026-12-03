// Service Ticket list and detail surfaces.
//
// This is a functional local preview: filtering, card creation, inline edits,
// replies, mentions and attachment previews operate on session data. It does
// not claim server-side permissions, persistence, uploads, notifications or
// ticket numbering. Those remain explicit API integration work.
import {applyTypeStyle} from "../../foundations/typography.js";
import {createTextElement as text} from "../../foundations/dom.js";
import {assetURL,createMaskedIcon,opaqueMaskURL} from "../../components/icons.js";
import {createAvatar} from "../../components/avatar.js";
import {createStandardButton} from "../../components/controls.js";
import {createConfirmDialog} from "../../components/confirm-dialog.js";
import {createImagePreview} from "../../components/image-preview.js";
import {createSearchField} from "../../components/search-surface.js";
import {createScrollFeedback} from "../../components/scroll-feedback.js";
import {createPageHeader,createPageHeaderAction} from "../../components/page-header.js";
import {createSkeleton} from "../../components/skeleton.js";
import {createTimeLabel} from "../../components/time-label.js";
import {mountPixelCard} from "../../components/pixel-card.js";
import {mountFlipCardInteraction} from "../../components/flip-card.js";
import {animateContentHeight,motionDuration,motionEasing,reducedMotion} from "../../foundations/motion.js";
import {
  menuHeading,
  menuList,
  menuNote,
  menuRow,
  mountMenu
} from "../../components/menu-popover.js";
import {
  CURRENT_USER,
  SERVICE_TICKETS,
  ticketById,
  userById,
  usersWithPlantAccess
} from "./data.js";
import {PLANTS,plantById} from "../plants/data.js";

const STATUS_META=Object.freeze({
  ongoing:{label:"Ongoing"},
  closed:{label:"Closed"}
});
const SCOPE_OPTIONS=Object.freeze([
  {id:"all",label:"All"},
  {id:"mentioned",label:"Mentioned me"},
  {id:"created",label:"Created by me"}
]);
const STATUS_FILTERS=Object.freeze([
  {id:"all",label:"All status"},
  {id:"ongoing",label:"Ongoing"},
  {id:"closed",label:"Closed"}
]);
const TICKET_PERMISSIONS=Object.freeze([
  "Add_service_ticket",
  "Edit_service_ticket",
  "Delete_service_ticket",
  "Comment_service_ticket",
  "Reply_service_ticket",
  "Edit_comment",
  "Delete_comment",
  "Edit_service_ticket_status"
]);

let nextLocalTicket=1;

const cloneTickets=()=>JSON.parse(JSON.stringify(SERVICE_TICKETS));
const plantName=value=>{
  if(value&&typeof value==="object"){
    return value.plantName||plantById(value.plantId)?.name||"?";
  }
  return plantById(value)?.name||"?";
};

function maskedPlus(){
  return createMaskedIcon(assetURL("plants/plus.svg"),"service-icon service-icon--14 wd-control-icon");
}

function maskedMore(){
  return createMaskedIcon(opaqueMaskURL("asset-70.svg"),"service-more-icon wd-control-icon");
}

function maskedSend(){
  return createMaskedIcon(assetURL("service-ticket/send-up.svg"),"service-icon service-icon--14 service-send-icon wd-control-icon");
}

function maskedSortArrow(){
  return createMaskedIcon(opaqueMaskURL("asset-14.svg"),"service-icon service-icon--14 service-sort-icon");
}

function maskedPaperclip(){
  return createMaskedIcon(assetURL("service-ticket/paperclip.svg"),"service-icon service-icon--14 wd-control-icon");
}

function maskedCancel(){
  return createMaskedIcon(assetURL("tab-close.svg"),"service-icon service-icon--14 wd-control-icon");
}

function maskedPlantDisclosure(){
  return createMaskedIcon(assetURL("disclosure.svg"),"service-icon service-property-plant-chevron");
}

function userAvatar(user,size=30){
  const avatar=createAvatar(user.initials,{size,className:"service-avatar",src:user.avatar});
  avatar.setAttribute("aria-label",user.name);
  avatar.title=user.name;
  return avatar;
}

function excerpt(value,length=180){
  const compact=String(value||"").replace(/\s+/g," ").trim();
  return compact.length>length?`${compact.slice(0,length-1).trimEnd()}…`:compact;
}

function commentCount(ticket){
  return Number(ticket.replyCount)>0?Number(ticket.replyCount):ticket.comments?.length||0;
}

function mentionedBy(ticket,userId){
  return Boolean(ticket.mentionedMe) ||
    Boolean(ticket.mentionedUserIds?.includes(userId)) ||
    Boolean(ticket.comments?.some(comment=>comment.mentionedUserIds?.includes(userId)));
}

function statusPill(status,{compact=false}={}){
  const meta=STATUS_META[status]||STATUS_META.ongoing;
  const node=text("span",`service-status service-status--${status}`);
  node.append(text("span","service-status-dot"));
  node.append(text("span","service-status-label",meta.label,compact?"Caption1/Regular":"Footnote/Medium"));
  return node;
}

function ticketNumberPill(number,{className=""}={}){
  return text(
    "span",
    ["service-card-number",className].filter(Boolean).join(" "),
    number,
    "Caption2/Emphasized"
  );
}

function metadataItem(label,value,className=""){
  const row=text("div",`service-meta-item ${className}`.trim());
  const content=value instanceof Node
    ? value
    : text("span","service-meta-value",value,"Footnote/Regular");
  row.append(text("span","service-meta-label",label,"Caption1/Regular"),content);
  return row;
}

function fillTextParagraphs(container,value){
  const source=String(value||"").replace(/\r\n?/g,"\n");
  if(!source)return;
  for(const paragraph of source.split(/\n{2,}/)){
    const block=text("p","service-text-paragraph");
    const lines=paragraph.split("\n");
    lines.forEach((line,index)=>{
      if(index)block.append(document.createElement("br"));
      if(line)block.append(document.createTextNode(line));
    });
    container.append(block);
  }
}

function paragraphBlock(value,className="service-body-text"){
  const body=text("div",className);
  fillTextParagraphs(body,value||"");
  applyTypeStyle(body,"Subheadline/Regular");
  return body;
}

const PREVIEWABLE_IMAGE_EXTENSIONS=Object.freeze(new Set([
  "avif","bmp","gif","jpeg","jpg","png","svg","webp"
]));
const BROWSER_VIEWABLE_EXTENSIONS=Object.freeze(new Set([
  "csv","json","log","md","pdf","text","tsv","txt","xml","yaml","yml"
]));
const BROWSER_VIEWABLE_TYPES=Object.freeze(new Set([
  "application/json",
  "application/pdf",
  "application/xml",
  "text/csv",
  "text/markdown",
  "text/plain",
  "text/tab-separated-values",
  "text/xml"
]));

function attachmentExtension(attachment){
  const match=String(attachment?.name||"").trim().toLowerCase().match(/\.([a-z0-9]+)$/);
  return match?.[1]||"";
}

function attachmentMime(attachment){
  const explicit=String(
    attachment?.mimeType||attachment?.contentType||attachment?.mime||""
  ).toLowerCase();
  if(explicit)return explicit;
  return String(attachment?.rawFile?.type||"").toLowerCase();
}

export function isImageAttachment(attachment){
  return attachment?.kind==="image"||
    attachmentMime(attachment).startsWith("image/")||
    PREVIEWABLE_IMAGE_EXTENSIONS.has(attachmentExtension(attachment));
}

export function attachmentActionFor(attachment){
  if(!attachment?.url)return "unavailable";
  if(isImageAttachment(attachment))return "preview";
  const mime=attachmentMime(attachment);
  if(BROWSER_VIEWABLE_TYPES.has(mime)||BROWSER_VIEWABLE_EXTENSIONS.has(attachmentExtension(attachment))){
    return "open";
  }
  return "download";
}

function attachmentImage(attachment,index){
  return {
    id:String(attachment?.id||index),
    url:String(attachment?.url||attachment?.previewUrl||""),
    name:String(attachment?.name||`Image ${index+1}`),
    alt:String(attachment?.name||`Image ${index+1}`)
  };
}

function downloadAttachment(attachment,onNotify){
  const anchor=document.createElement("a");
  anchor.href=attachment.url;
  anchor.download=attachment.name||"attachment";
  anchor.target="_blank";
  anchor.rel="noopener noreferrer";
  anchor.hidden=true;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  onNotify?.(`Downloading ${attachment.name||"attachment"}`);
}

function attachmentView(attachment,{
  compact=false,
  glass=null,
  imageItems=[],
  imageIndex=-1,
  onNotify=null
}={}){
  const item=text("div",`service-attachment ${compact?"service-attachment--compact":""}`.trim());
  const isImage=isImageAttachment(attachment);
  const imageSource=attachment.previewUrl||attachment.url;
  if(isImage&&imageSource){
    const image=document.createElement("img");
    image.className="service-attachment-image";
    image.src=imageSource;
    image.alt=attachment.name||"Attachment preview";
    item.append(image);
  }else{
    const file=text("span","service-attachment-file");
    file.append(
      text("span","service-attachment-extension",String(attachment.name||"").split(".").pop()?.slice(0,4).toUpperCase()||"FILE"),
      text("span","service-attachment-name",attachment.name||"Attachment","Footnote/Medium")
    );
    item.append(file);
  }
  const action=attachmentActionFor(attachment);
  if(action==="unavailable")return item;
  item.tabIndex=0;
  item.classList.add(`is-${action}`);
  item.dataset.attachmentAction=action;
  item.setAttribute("role","button");
  item.setAttribute(
    "aria-label",
    action==="preview"
      ? `Preview image ${attachment.name||""}`.trim()
      : action==="open"
        ? `Open ${attachment.name||"attachment"} in a new page`
        : `Download ${attachment.name||"attachment"}`
  );
  if(action==="preview")item.setAttribute("aria-haspopup","dialog");
  const activate=()=>{
    if(action==="preview"){
      createImagePreview({
        glass,
        title:"Attachment preview",
        images:imageItems.length?imageItems:[attachmentImage(attachment,0)],
        startIndex:Math.max(0,imageIndex),
        previousLabel:"Previous image",
        nextLabel:"Next image"
      });
      return;
    }
    if(action==="open"){
      window.open(attachment.url,"_blank","noopener,noreferrer");
      return;
    }
    downloadAttachment(attachment,onNotify);
  };
  item.addEventListener("click",activate);
  item.addEventListener("keydown",event=>{
    if(event.key!=="Enter"&&event.key!==" ")return;
    event.preventDefault();
    activate();
  });
  return item;
}

function attachmentList(attachments,{compact=false,glass=null,onNotify=null}={}){
  if(!attachments?.length)return null;
  const list=text("div",`service-attachment-list ${compact?"service-attachment-list--compact":""}`.trim());
  const imageItems=attachments
    .filter(attachment=>attachmentActionFor(attachment)==="preview")
    .map(attachmentImage);
  for(const attachment of attachments){
    const imageIndex=imageItems.findIndex(image=>image.id===String(attachment.id));
    list.append(attachmentView(attachment,{compact,glass,imageItems,imageIndex,onNotify}));
  }
  return list;
}

function makeAttachment(file,index){
  const previewUrl=file.type.startsWith("image/")?URL.createObjectURL(file):null;
  return {
    id:`local-attachment-${Date.now()}-${index}`,
    kind:file.type.startsWith("image/")?"image":"file",
    name:file.name,
    size:file.size,
    rawFile:file,
    previewUrl,
    localFile:true
  };
}

export function createServiceTicketPage({
  glass,
  registerPanel,
  reposition,
  close,
  toggle,
  toast,
  repository,
  fixedPlantId = "",
  timeZone = "",
  embedded = false,
  initialStatus = "all",
  initialPage = null,
  onTicketTitleChange,
  onOpenTicket,
  onOpenNewTicket,
  onNewTicketPublished,
  onCancelNewTicket,
  onBackToList
}){
  const tickets=cloneTickets();
  const liveMode=Boolean(repository?.source&&repository.source!=="stub");
  const objectUrls=new Set();
  const dynamicSurfaces=new Set();
  const cardEffectCleanups=new Set();
  const replyScrollFeedbacks=new Set();
  let listSkeletonControllers=[];
  let detailSkeletonController=null;
  let detailAlignmentObserver=null;
  let activeConfirmation=null;
  let liveLoadTimer=0;
  let listRequestId=0;
  let listRenderId=0;
  let detailRequestId=0;
  let ticketPlantsPromise=null;
  const mentionCache=new Map();
  const state={
    query:"",
    scope:"all",
    status:STATUS_FILTERS.some(option=>option.id===initialStatus)?initialStatus:"all",
    fixedPlantId:String(fixedPlantId||""),
    currentUser:CURRENT_USER,
    currentUserLoaded:false,
    permissions:new Set(liveMode?[]:TICKET_PERMISSIONS),
    permissionsLoaded:!liveMode,
    ticketPlants:liveMode?[]:PLANTS,
    listStatus:liveMode?"idle":"ready",
    listError:null,
    detailStatus:"idle",
    detailError:null,
    detailTicketId:null,
    newTicketPlantId:"",
    newTicketPlantName:"",
    newTicketDraft:null,
    editingTicket:false,
    ticketEdit:null,
    replyTargetId:null,
    replyDraft:null,
    commentDraft:null,
    editingCommentId:null,
    commentEdit:null,
    replySort:"asc"
  };
  let initialListRefreshPending=Boolean(liveMode&&initialPage);
  if(liveMode&&initialPage){
    tickets.splice(
      0,
      tickets.length,
      ...(Array.isArray(initialPage.items)?initialPage.items:[])
    );
    state.listStatus="ready";
  }

  function can(permission){
    return !liveMode||state.permissions.has(permission);
  }

  function draftHasContent(draft){
    return Boolean(
      draft&&(
        String(draft.title||"").trim()||
        String(draft.body||"").trim()||
        draft.plantId||
        draft.attachments?.length
      )
    );
  }

  function releaseDraftAttachments(draft){
    for(const attachment of draft?.attachments||[])revokeObjectUrl(attachment.previewUrl);
  }

  function hasUnsavedChanges(){
    return Boolean(
      state.editingTicket||
      state.editingCommentId||
      draftHasContent(state.newTicketDraft)||
      draftHasContent(state.replyDraft)||
      draftHasContent(state.commentDraft)
    );
  }

  function discardChanges(){
    releaseDraftAttachments(state.ticketEdit);
    releaseDraftAttachments(state.newTicketDraft);
    releaseDraftAttachments(state.replyDraft);
    releaseDraftAttachments(state.commentDraft);
    state.editingTicket=false;
    state.ticketEdit=null;
    state.newTicketDraft=null;
    state.replyTargetId=null;
    state.replyDraft=null;
    state.commentDraft=null;
    state.editingCommentId=null;
    state.commentEdit=null;
  }

  function currentUser(){
    return state.currentUser||CURRENT_USER;
  }

  function initialsForName(name){
    return String(name||"")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0,2)
      .map(part=>part.charAt(0).toUpperCase())
      .join("")||"?";
  }

  function decodeTicketText(value){
    const source=String(value||"");
    if(!source)return "";
    let decoded=source
      .replace(/<br\s*\/?>/gi,"\n")
      .replace(/<\/p>/gi,"\n\n");
    for(let pass=0;pass<3&&/&(?:amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/i.test(decoded);pass++){
      const template=document.createElement("template");
      template.innerHTML=decoded;
      decoded=template.content.textContent||"";
    }
    return decoded.replace(/\n{3,}/g,"\n\n").trimEnd();
  }

  function normaliseUser(user,fallbackId=""){
    const id=String(user?.id||fallbackId||"");
    const name=user?.name||userById(id).name;
    return {
      id,
      name,
      initials:user?.initials||initialsForName(name),
      avatar:user?.avatar||"",
      role:user?.role||"service"
    };
  }

  function ticketUser(ticket,source=null){
    if(source?.author)return normaliseUser(source.author,source.author.id);
    return normaliseUser(ticket?.author,ticket?.authorId||"");
  }

  function ticketTime(ticket,field){
    const timestamp=field==="created"?ticket.createdAt:ticket.updatedAt;
    if(timestamp)return createTimeLabel(timestamp,{
      timeZone,
      className:field==="created"?"service-meta-value":"service-card-time",
      typeStyle:field==="created"?"Footnote/Regular":"Caption1/Regular"
    });
    return createTimeLabel(
      field==="created"?ticket.createdMinutes:ticket.updatedMinutes,
      {
        ageMinutes:true,
        timeZone,
        className:field==="created"?"service-meta-value":"service-card-time",
        typeStyle:field==="created"?"Footnote/Regular":"Caption1/Regular"
      }
    );
  }

  function commentTime(comment){
    if(comment.createdAt)return createTimeLabel(comment.createdAt,{
      timeZone,
      className:"service-comment-time",
      typeStyle:"Caption1/Regular"
    });
    return createTimeLabel(comment.createdMinutes,{
      ageMinutes:true,
      timeZone,
      className:"service-comment-time",
      typeStyle:"Caption1/Regular"
    });
  }

  function sortTime(ticket){
    if(ticket.updatedAt)return new Date(ticket.updatedAt).getTime()||0;
    return Date.now()-Number(ticket.updatedMinutes||0)*60_000;
  }

  function commentSortTime(comment){
    if(comment.createdAt)return new Date(comment.createdAt).getTime()||0;
    return Date.now()-Number(comment.createdMinutes||0)*60_000;
  }

  function pageTicketFromApi(dto){
    const author=normaliseUser(dto.author,dto.author?.id||"");
    return {
      ...dto,
      title:decodeTicketText(dto.title),
      body:decodeTicketText(dto.body),
      authorId:author.id,
      author,
      createdMinutes:0,
      updatedMinutes:0,
      comments:dto.comments||[]
    };
  }

  function pageCommentFromApi(dto){
    const author=normaliseUser(dto.author,dto.author?.id||"");
    return {
      id:dto.id,
      authorId:author.id,
      author,
      parentId:dto.parentId||null,
      replyToId:dto.replyToId||dto.parentId||null,
      body:decodeTicketText(dto.body),
      createdMinutes:0,
      createdAt:dto.createdAt||null,
      updatedAt:dto.updatedAt||null,
      mentionedUserIds:dto.mentionedUserIds||[],
      attachments:dto.attachments||[],
      mentions:dto.mentions||[],
      removed:dto.removed
    };
  }

  function mentionSet(items=[]){
    return new Set(items
      .filter(item=>item&&item.id&&[2,3].includes(Number(item.type)))
      .map(item=>({
        id:String(item.id),
        type:Number(item.type),
        name:String(item.name||"")
      })));
  }

  function mentionsFromRecord(record={}){
    if(Array.isArray(record.mentions)&&record.mentions.length){
      return mentionSet(record.mentions);
    }
    return mentionSet((record.mentionedUserIds||[]).map(id=>({
      id,
      type:2,
      name:userById(id).name
    })));
  }

  function mentionUserIds(mentions){
    return [...mentions]
      .filter(item=>item?.type===2)
      .map(item=>item.id);
  }

  function hasMention(mentions,mention){
    return [...mentions].some(item=>item.id===mention.id&&item.type===mention.type);
  }

  function setButtonBusy(button,busy,label=""){
    if(!button)return;
    button.disabled=Boolean(busy);
    button.setAttribute("aria-busy",String(Boolean(busy)));
    const labelNode=button.querySelector(":scope>.wd-control-label");
    if(!labelNode)return;
    if(busy){
      if(!button.dataset.idleLabel)button.dataset.idleLabel=labelNode.textContent;
      labelNode.textContent=label||"Working…";
    }else if(button.dataset.idleLabel){
      labelNode.textContent=button.dataset.idleLabel;
    }
  }

  function requireMutation(result,message){
    if(!result)throw new Error(message||"The operation did not complete.");
    return result;
  }

  async function ensureTicketPlants(){
    if(!liveMode||state.ticketPlants.length)return state.ticketPlants;
    if(!ticketPlantsPromise){
      ticketPlantsPromise=repository.listServiceTicketPlants()
        .then(rows=>{
          state.ticketPlants=rows;
          return rows;
        })
        .catch(error=>{
          ticketPlantsPromise=null;
          throw error;
        });
    }
    return ticketPlantsPromise;
  }

  async function mentionOptions(plantId,type){
    const key=`${plantId}:${type}`;
    if(mentionCache.has(key))return mentionCache.get(key);
    if(!liveMode){
      if(type===3)return [];
      const users=usersWithPlantAccess(plantId)
        .filter(user=>user.id!==currentUser().id)
        .map(user=>({id:user.id,type:2,name:user.name}));
      return users;
    }
    const rows=type===3
      ? await repository.listServiceTicketMentionCompanies(plantId)
      : await repository.listServiceTicketMentionUsers(plantId);
    const options=(rows||[]).map(item=>({...item,type}));
    mentionCache.set(key,options);
    return options;
  }

  async function prepareAssociations(edit,plantId,plantNameValue="",{includePlant=true}={}){
    const plant=liveMode
      ? state.ticketPlants.find(item=>item.id===plantId)
      : plantById(plantId);
    const fallbackPlant=plantId===state.newTicketPlantId
      ?{name:state.newTicketPlantName}
      :null;
    const attachments=(edit.attachments||[]).slice();
    const pending=attachments.filter(item=>item.rawFile&&!item.url);
    if(liveMode&&pending.length){
      const urls=await repository.uploadServiceTicketFiles(
        pending.map(item=>item.rawFile),
      );
      pending.forEach((item,index)=>{
        item.url=urls[index]||"";
      });
    }
    const plantAssociation={
      associationId:String(plantId||""),
      associationType:0,
      originalContent:plant?.name||plant?.plantName||plantNameValue||fallbackPlant?.name||""
    };
    const attachmentAssociations=attachments
      .filter(item=>item.url)
      .map((item,index)=>({
        associationId:String(index),
        associationType:item.kind==="image"?5:6,
        originalContent:item.url,
        ...(item.kind==="file"?{fileName:item.name||"Attachment"}:{})
      }));
    const knownMentions=[...mentionCache.values()].flat();
    const mentionAssociations=[...(edit.mentions||[])].map(item=>{
      const known=knownMentions.find(option=>
        option.id===item.id&&option.type===item.type
      );
      return {
        associationId:String(item.id),
        associationType:item.type,
        originalContent:item.name||known?.name||""
      };
    });
    return [
      ...(includePlant?[plantAssociation]:[]),
      ...attachmentAssociations,
      ...mentionAssociations
    ];
  }

  async function ensureCurrentUser(){
    if(!liveMode||state.currentUserLoaded){
      return state.currentUser;
    }
    try{
      const user=await repository.getCurrentUser();
      if(user?.userId){
        state.currentUser={
          id:String(user.userId),
          name:user.name||user.email||"Current user",
          initials:initialsForName(user.name||user.email),
          avatar:user.avatar||"",
          role:"service"
        };
        try{
          const permissions=await repository.getServiceTicketPermissions(user.userId);
          state.permissions=new Set(permissions);
        }catch{
          // Write actions remain unavailable when the permission set is unknown.
        }
      }
    }catch{
      // Ticket records still carry the creator metadata needed for display.
    }finally{
      state.currentUserLoaded=true;
      state.permissionsLoaded=true;
    }
    return state.currentUser;
  }

  function destroyListSkeletons(){
    for(const controller of listSkeletonControllers)controller.destroy();
    listSkeletonControllers=[];
  }

  function destroyDetailSkeleton(){
    detailSkeletonController?.destroy();
    detailSkeletonController=null;
  }

  async function loadList({silent=false}={}){
    if(!liveMode)return;
    const requestId=++listRequestId;
    const keepCurrent=Boolean(silent&&state.listStatus!=="idle");
    if(!keepCurrent)state.listStatus="loading";
    state.listError=null;
    if(!keepCurrent)renderList();
    try{
      await ensureCurrentUser();
      const page=await repository.listServiceTicketPage({
        current:1,
        size:500,
        keyword:state.query.trim(),
        plantId:state.fixedPlantId,
        status:state.status==="ongoing"?0:state.status==="closed"?1:null,
        mentionedMe:state.scope==="mentioned",
        createdByMe:state.scope==="created"
      });
      if(requestId!==listRequestId)return;
      tickets.splice(0,tickets.length,...(page?.items||[]).map(pageTicketFromApi));
      state.listStatus="ready";
    }catch(error){
      if(requestId!==listRequestId)return;
      state.listStatus="error";
      state.listError=error?.message||"The service ticket data could not be loaded.";
    }
    renderList();
  }

  function scheduleListLoad(){
    // Invalidate any in-flight response immediately. A filter/search change must
    // not briefly render results for the previous query while the debounce waits.
    listRequestId+=1;
    clearTimeout(liveLoadTimer);
    liveLoadTimer=setTimeout(()=>loadList({silent:state.listStatus!=="idle"}),240);
  }

  async function loadTicket(ticketId,{silent=false}={}){
    if(!liveMode)return;
    const keepCurrent=silent&&Boolean(ticketFor(ticketId));
    const requestId=++detailRequestId;
    state.detailTicketId=ticketId;
    state.detailError=null;
    if(!keepCurrent){
      state.detailStatus="loading";
      renderDetail(ticketId);
    }
    try{
      const [,detail,replies]=await Promise.all([
        ensureCurrentUser(),
        repository.getServiceTicket(ticketId),
        repository.listServiceTicketReplies(ticketId,{orderByTimeAsc:true}).catch(()=>[])
      ]);
      if(requestId!==detailRequestId)return;
      if(!detail?.id)throw new Error("The test API returned no ticket information.");
      const ticket=pageTicketFromApi({
        ...detail,
        comments:(replies||[]).map(pageCommentFromApi)
      });
      if(
        state.fixedPlantId&&
        ticket.plantId&&
        ticket.plantId!==state.fixedPlantId
      ){
        throw new Error("This service ticket does not belong to the selected plant.");
      }
      const index=tickets.findIndex(item=>item.id===ticket.id);
      if(index>=0)tickets[index]=ticket;
      else tickets.unshift(ticket);
      state.detailStatus="ready";
      onTicketTitleChange?.();
    }catch(error){
      if(requestId!==detailRequestId)return;
      if(keepCurrent){
        toast(error?.message||"The service ticket could not be refreshed.");
        return;
      }
      state.detailStatus="error";
      state.detailError=error?.message||"The service ticket could not be loaded.";
      onTicketTitleChange?.();
    }
    renderDetail(ticketId,{keepScroll:keepCurrent});
  }

  function trackObjectUrl(url){
    if(url)objectUrls.add(url);
    return url;
  }

  function revokeObjectUrl(url){
    if(!url||!objectUrls.has(url))return;
    URL.revokeObjectURL(url);
    objectUrls.delete(url);
  }

  function standardButton(label,variant,className=""){
    const node=createStandardButton({
      label,
      variant,
      className,
      iconOnly:className.split(/\s+/).includes("wd-button--disc")
    });
    glass.addSurface({host:node,radius:18});
    dynamicSurfaces.add(node);
    return node;
  }

  function openConfirmation(options){
    activeConfirmation?.close({immediate:true,restoreFocus:false});
    activeConfirmation=createConfirmDialog({
      glass,
      ...options,
      onClose:()=>{
        activeConfirmation=null;
        options.onClose?.();
      }
    });
    return activeConfirmation;
  }

  function sweepDynamicSurfaces(){
    // The page constructor renders once before workspace.registerRouteView()
    // attaches the host to the document. Do not interpret that pre-mount state
    // as detached DOM and remove the freshly registered button material.
    if(!element.isConnected)return;
    for(const node of [...dynamicSurfaces]){
      if(node.isConnected)continue;
      glass.removeSurface(node);
      dynamicSurfaces.delete(node);
    }
    for(const record of [...replyScrollFeedbacks]){
      if(record.host.isConnected)continue;
      record.feedback.destroy();
      replyScrollFeedbacks.delete(record);
    }
  }

  function disposeCardEffects(){
    for(const cleanup of cardEffectCleanups)cleanup();
    cardEffectCleanups.clear();
  }

  function ticketFor(id){
    return tickets.find(ticket=>ticket.id===id)||null;
  }

  const element=text("section","service-view");
  element.id="service-view";
  element.hidden=true;
  element.classList.toggle("service-view--embedded",embedded);
  element.setAttribute("aria-label","Service tickets");

  const listView=text("div","service-inner");
  const {element:header,actions:headerActions}=createPageHeader({
    breadcrumb:[{label:"Service ticket"}],
    className:"service-header",
    headingClassName:"service-heading"
  });
  const newButton=createPageHeaderAction({
    label:"New ticket",
    icon:maskedPlus(),
    className:"service-new-ticket"
  });
  if(!embedded)headerActions.append(newButton);
  header.hidden=embedded;
  newButton.hidden=embedded;

  const toolbar=text("div","service-toolbar");
  const scopeBar=text("div","service-scope wd-scope-control");
  scopeBar.setAttribute("role","tablist");
  scopeBar.setAttribute("aria-label","Ticket scope");
  const scopeButtons=new Map();
  for(const option of SCOPE_OPTIONS){
    const node=text("button","service-scope-button wd-scope-button wd-control-state wd-press-scale");
    node.type="button";
    node.dataset.scope=option.id;
    node.setAttribute("role","tab");
    node.setAttribute("aria-selected",String(option.id===state.scope));
    node.append(text("span","wd-control-label",option.label,"Footnote/Medium"));
    node.addEventListener("click",()=>{
      state.scope=option.id;
      updateScopeButtons();
      if(liveMode)scheduleListLoad();
      else renderList();
    });
    scopeButtons.set(option.id,node);
    scopeBar.append(node);
  }

  const toolbarSpacer=text("div","service-toolbar-spacer");
  const searchField=createSearchField({
    glass,
    placeholder:"Search tickets, plants or NO.",
    label:"Search service tickets",
    className:"service-search",
    size:"compact",
    scalable:true
  });
  searchField.input.addEventListener("input",()=>{
    state.query=searchField.input.value;
    if(liveMode)scheduleListLoad();
    else renderList();
  });
  const embeddedNewButton=embedded
    ?standardButton("New ticket","neutral","service-modal-new-ticket wd-button--disc")
    :null;
  if(embeddedNewButton){
    for(const label of embeddedNewButton.querySelectorAll(":scope>.wd-control-label"))label.remove();
    embeddedNewButton.prepend(maskedPlus());
    embeddedNewButton.addEventListener("click",()=>{
      close(true);
      onOpenNewTicket?.({plantId:state.fixedPlantId});
    });
  }
  const statusTrigger=standardButton("All status","neutral","service-status-filter");
  statusTrigger.setAttribute("aria-haspopup","menu");
  const toolbarDivider=text("span","service-toolbar-divider");
  toolbarDivider.setAttribute("aria-hidden","true");
  toolbar.append(
    statusTrigger,
    toolbarDivider,
    scopeBar,
    toolbarSpacer,
    searchField.field,
    ...(embeddedNewButton?[embeddedNewButton]:[])
  );

  const board=text("div","service-board");
  const boardViewport=text("div","service-board-viewport");
  boardViewport.tabIndex=0;
  const boardContent=text("div","service-board-content");
  boardViewport.append(boardContent);
  board.append(boardViewport);
  const boardFeedback=createScrollFeedback({
    host:board,
    viewport:boardViewport,
    content:boardContent,
    railGutter:4,
    preserveBottomOnShrink:true,
    bottomInset:10
  });

  const empty=text("div","service-empty");
  empty.hidden=true;
  const emptyTitle=text("p","service-empty-title","No tickets match this view","Title3/Emphasized");
  const emptyBody=text("p","service-empty-body",undefined,"Footnote/Regular");
  const emptyAction=standardButton("Clear filters","neutral","service-empty-action");
  empty.append(emptyTitle,emptyBody,emptyAction);

  listView.append(...(embedded?[]:[header]),toolbar,board,empty);

  const detail=text("section","service-detail");
  detail.hidden=true;
  detail.setAttribute("aria-label","Service ticket detail");
  const detailHeaderHost=text("div","service-detail-header-host");
  const detailViewport=text("div","service-detail-viewport");
  detailViewport.tabIndex=0;
  const detailContent=text("div","service-detail-content");
  detailViewport.append(detailContent);
  detail.append(detailHeaderHost,detailViewport);
  const detailFeedback=createScrollFeedback({
    host:detail,
    viewport:detailViewport,
    content:detailContent,
    preserveBottomOnShrink:true,
    topInset:()=>detailHeaderHost.offsetHeight,
    bottomInset:10
  });

  element.append(listView,detail);

  function updateScopeButtons(){
    for(const [id,node] of scopeButtons){
      const selected=id===state.scope;
      node.setAttribute("aria-selected",String(selected));
      node.tabIndex=selected?0:-1;
      node.classList.toggle("is-selected",selected);
    }
  }

  function updateStatusTrigger(){
    const label=STATUS_FILTERS.find(option=>option.id===state.status)?.label||"All status";
    for(const existing of statusTrigger.querySelectorAll(":scope>.wd-control-label"))existing.remove();
    statusTrigger.append(text("span","service-status-filter-label wd-control-label",label,"Footnote/Medium"));
  }

  function openStatusMenu(){
    const panel=document.createElement("div");
    panel.className="popover popover--menu service-status-menu";
    const list=menuList();
    for(const option of STATUS_FILTERS){
      const row=menuRow(option.label,{checked:state.status===option.id});
      row.dataset.status=option.id;
      row.addEventListener("click",()=>{
        state.status=option.id;
        close(true);
        updateStatusTrigger();
        if(liveMode)scheduleListLoad();
        else renderList();
      });
      list.append(row);
    }
    mountMenu(panel,{label:"Status",children:[menuHeading("Status"),list]});
    registerPanel(panel,statusTrigger,{label:"Status",radius:30,width:200,align:"start"});
  }

  statusTrigger.addEventListener("click",()=>toggle(statusTrigger,openStatusMenu));

  function visibleTickets(){
    const query=state.query.trim().toLocaleLowerCase();
    const rows=liveMode?tickets.slice():tickets.filter(ticket=>{
      if(state.fixedPlantId&&ticket.plantId!==state.fixedPlantId)return false;
      if(state.scope==="mentioned"&&!mentionedBy(ticket,currentUser().id))return false;
      if(state.scope==="created"&&ticket.authorId!==currentUser().id)return false;
      if(state.status!=="all"&&ticket.status!==state.status)return false;
      if(!query)return true;
      return [
        ticket.number,
        ticket.title,
        ticket.body,
        plantName(ticket),
        ticketUser(ticket).name
      ].join(" ").toLocaleLowerCase().includes(query);
    });
    return rows.sort((left,right)=>sortTime(right)-sortTime(left));
  }

  function createCard(ticket){
    const author=ticketUser(ticket);
    const card=text("article","service-card");
    card.dataset.ticketId=ticket.id;
    card.dataset.status=ticket.status;
    card.tabIndex=0;
    card.setAttribute("role","button");
    card.setAttribute("aria-label",`Open ${ticket.number}: ${ticket.title}`);

    const top=text("div","service-card-top");
    top.append(
      ticketNumberPill(ticket.number),
      statusPill(ticket.status,{compact:true})
    );

    const title=text("h3","service-card-title",ticket.title,"14/14 medium");
    const summary=text("p","service-card-summary",excerpt(ticket.body,150),"Footnote/Regular");
    const divider=text("div","service-card-divider");

    const footer=text("footer","service-card-footer");
    const identity=text("div","service-card-author");
    identity.append(userAvatar(author,24),text("span","service-card-author-name",author.name,"Caption1/Regular"));
    const activity=text("div","service-card-activity");
    activity.append(ticketTime(ticket,"updated"));
    footer.append(identity,activity);
    card.append(top,title,summary,divider,footer);
    cardEffectCleanups.add(mountPixelCard(card,{
      colors:["#ffffff","#ffffff","#f8fafc"],
      lightColors:["var(--wd-label-secondary)"],
      glowColor:"#ffffff",
      gap:5,
      pixelSize:1,
      speed:35,
      revealDuration:600,
      spotlight:.72,
      glow:.58,
      opacity:.48,
      fade:.35
    }));
    cardEffectCleanups.add(mountFlipCardInteraction(card,{
      tiltMax:12,
      glareOpacity:.22,
      hoverScale:1.03,
      perspective:1100,
      stiffness:170,
      damping:20
    }));

    const open=()=>onOpenTicket?.(ticket);
    card.addEventListener("click",open);
    card.addEventListener("keydown",event=>{
      if(event.key!=="Enter"&&event.key!==" ")return;
      event.preventDefault();
      open();
    });
    return card;
  }

  function createAttachmentEditor(items,onChange,{label="Add image or file",compact=false}={}){
    const root=text("div","service-attachment-editor");
    const filesWrap=text("div","service-attachment-editor-list");
    const input=document.createElement("input");
    input.type="file";
    input.multiple=true;
    input.hidden=true;
    const add=compact
      ?standardButton(label,"neutral","service-reply-action service-attachment-trigger wd-button--disc")
      :text("button","service-text-button wd-control-state");
    if(compact){
      for(const item of add.querySelectorAll(":scope>.wd-control-label"))item.remove();
      add.prepend(maskedPaperclip());
    }else{
      add.type="button";
      add.setAttribute("aria-label",label);
      add.append(text("span","wd-control-label",label,"Footnote/Medium"));
    }
    add.addEventListener("click",()=>input.click());
    input.addEventListener("change",()=>{
      const additions=[...input.files||[]].map((file,index)=>{
        const attachment=makeAttachment(file,index);
        trackObjectUrl(attachment.previewUrl);
        return attachment;
      });
      const next=[...(root._attachments||[]),...additions];
      root._attachments=next;
      onChange(next);
      renderFiles();
      input.value="";
    });

    function renderFiles(){
      const attachments=root._attachments||[];
      filesWrap.replaceChildren();
      for(const attachment of attachments){
        const imageItems=attachments
          .filter(candidate=>attachmentActionFor(candidate)==="preview")
          .map(attachmentImage);
        const imageIndex=imageItems.findIndex(image=>image.id===String(attachment.id));
        const item=attachmentView(attachment,{compact:true,glass,imageItems,imageIndex,onNotify:toast});
        const remove=text("button","service-attachment-remove wd-control-state","Remove","Caption1/Regular");
        remove.type="button";
        remove.setAttribute("aria-label",`Remove ${attachment.name}`);
        remove.addEventListener("click",event=>{
          event.stopPropagation();
          revokeObjectUrl(attachment.previewUrl);
          const next=attachments.filter(item=>item.id!==attachment.id);
          root._attachments=next;
          onChange(next);
          renderFiles();
        });
        remove.addEventListener("keydown",event=>event.stopPropagation());
        item.append(remove);
        filesWrap.append(item);
      }
    }

    root._attachments=items.slice();
    root.triggerButton=add;
    if(compact)root.append(filesWrap,input);
    else root.append(filesWrap,add,text("span","service-editor-note","Files stay in this preview session until upload APIs are connected.","Caption1/Regular"),input);
    renderFiles();
    return root;
  }

  function readReplyEditor(editor){
    const blocks=[...editor.children].filter(node=>node.matches("div,p"));
    if(blocks.length){
      return blocks.map(block=>{
        const clone=block.cloneNode(true);
        clone.querySelectorAll("br").forEach(br=>br.replaceWith(document.createTextNode("\n")));
        return clone.textContent;
      }).join("\n\n").replace(/\n+$/,"");
    }
    return editor.innerText.replace(/\n+$/,"");
  }

  function writeReplyEditor(editor,value){
    const source=String(value||"").replace(/\r\n?/g,"\n");
    editor.replaceChildren();
    if(source){
      for(const paragraph of source.split(/\n{2,}/)){
        const block=document.createElement("div");
        const lines=paragraph.split("\n");
        lines.forEach((line,index)=>{
          if(index)block.append(document.createElement("br"));
          if(line)block.append(document.createTextNode(line));
        });
        editor.append(block);
      }
    }
    editor.dataset.empty=String(!source);
  }

  function insertParagraphAtCaret(editor){
    const selection=window.getSelection();
    if(!selection?.rangeCount)return;
    let range=selection.getRangeAt(0);
    const anchor=range.startContainer.nodeType===Node.ELEMENT_NODE
      ? range.startContainer
      : range.startContainer.parentElement;
    let block=anchor?.closest("div,p");
    if(block===editor||!block||!editor.contains(block)){
      block=document.createElement("div");
      while(editor.firstChild)block.append(editor.firstChild);
      editor.append(block);
      range=document.createRange();
      range.selectNodeContents(block);
      range.collapse(false);
    }
    const nextBlock=document.createElement("div");
    const tail=range.cloneRange();
    tail.selectNodeContents(block);
    tail.setStart(range.endContainer,range.endOffset);
    nextBlock.append(tail.extractContents());
    block.after(nextBlock);
    const caret=document.createRange();
    caret.selectNodeContents(nextBlock);
    caret.collapse(true);
    selection.removeAllRanges();
    selection.addRange(caret);
    editor.dispatchEvent(new InputEvent("input",{bubbles:true,inputType:"insertParagraph"}));
  }

  function insertPlainTextAtCaret(editor,value){
    const textValue=String(value||"").replace(/\r\n?/g,"\n").replace(/\u00a0/g," ").replace(/\u200b/g,"");
    if(!textValue)return;
    editor.focus();
    if(!readReplyEditor(editor).trim()){
      editor.replaceChildren();
      const emptyBlock=document.createElement("div");
      editor.append(emptyBlock);
      const emptyRange=document.createRange();
      emptyRange.selectNodeContents(emptyBlock);
      emptyRange.collapse(true);
      const emptySelection=window.getSelection();
      emptySelection.removeAllRanges();
      emptySelection.addRange(emptyRange);
    }
    const selection=window.getSelection();
    if(!selection?.rangeCount){
      editor.append(document.createTextNode(textValue));
      return;
    }
    let range=selection.getRangeAt(0);
    const anchor=range.startContainer.nodeType===Node.ELEMENT_NODE
      ? range.startContainer
      : range.startContainer.parentElement;
    let block=anchor?.closest("div,p");
    if(block===editor||!block||!editor.contains(block)){
      block=document.createElement("div");
      while(editor.firstChild)block.append(editor.firstChild);
      editor.append(block);
      range=document.createRange();
      range.selectNodeContents(block);
      range.collapse(false);
    }
    range.deleteContents();
    const paragraphs=textValue.split(/\n{2,}/);
    const insertLines=(target,paragraph)=>{
      const fragment=document.createDocumentFragment();
      paragraph.split("\n").forEach((line,index)=>{
        if(index)fragment.append(document.createElement("br"));
        if(line)fragment.append(document.createTextNode(line));
      });
      if(!fragment.childNodes.length)fragment.append(document.createElement("br"));
      const last=fragment.lastChild;
      target.insertNode(fragment);
      const after=document.createRange();
      after.setStartAfter(last);
      after.collapse(true);
      return after;
    };
    range=insertLines(range,paragraphs.shift()||"");
    for(const paragraph of paragraphs){
      const nextBlock=document.createElement("div");
      const nextRange=document.createRange();
      nextRange.selectNodeContents(nextBlock);
      const placed=insertLines(nextRange,paragraph);
      block.after(nextBlock);
      block=nextBlock;
      range=placed;
    }
    selection.removeAllRanges();
    selection.addRange(range);
    editor.dispatchEvent(new InputEvent("input",{bubbles:true,inputType:"insertFromPaste",data:textValue}));
  }

  function createReplyInput(value,{label,placeholder}){
    const input=document.createElement("div");
    input.className="service-reply-input";
    input.contentEditable="true";
    input.setAttribute("role","textbox");
    input.setAttribute("aria-label",label);
    input.setAttribute("aria-multiline","true");
    input.setAttribute("aria-placeholder",placeholder);
    input.spellcheck=true;
    input.dataset.placeholder=placeholder;
    applyTypeStyle(input,"Subheadline/Regular");
    Object.defineProperty(input,"value",{
      configurable:true,
      get:()=>readReplyEditor(input),
      set:next=>writeReplyEditor(input,next)
    });
    input.value=value;
    input.addEventListener("keydown",event=>{
      if(event.key!=="Enter"||event.shiftKey||event.metaKey||event.ctrlKey||event.altKey)return;
      event.preventDefault();
      insertParagraphAtCaret(input);
    });
    input.addEventListener("paste",event=>{
      const plain=event.clipboardData?.getData("text/plain")||"";
      const html=plain?"":event.clipboardData?.getData("text/html")||"";
      const fallback=html?new DOMParser().parseFromString(html,"text/html").body.textContent:"";
      event.preventDefault();
      insertPlainTextAtCaret(input,plain||fallback);
    });
    return input;
  }

  function removeTrailingMentionToken(editor){
    if(!editor.isContentEditable){
      if(/[@#]$/.test(editor.value)){
        editor.setRangeText("",editor.value.length-1,editor.value.length,"end");
      }
      return;
    }
    const walker=document.createTreeWalker(editor,NodeFilter.SHOW_TEXT);
    let node=walker.nextNode(),last=null;
    while(node){last=node;node=walker.nextNode();}
    if(last?.nodeValue&&/[@#]$/.test(last.nodeValue)){
      last.nodeValue=last.nodeValue.slice(0,-1);
    }
  }

  function mentionPicker(anchor,plantId,type,onPick){
    const panel=document.createElement("div");
    panel.className="popover popover--menu service-mention-menu";
    const list=menuList();
    const scrollHost=text("div","service-mention-scroll");
    scrollHost.append(list);
    const scrollFeedback=createScrollFeedback({
      host:scrollHost,
      viewport:scrollHost,
      content:list,
      elastic:false,
      bottomInset:4
    });
    const label=type===3?"Mention a company":"Mention someone";
    list.append(menuNote("Loading…"));
    mountMenu(panel,{label,children:[menuHeading(label),scrollHost]});
    registerPanel(panel,anchor,{label,radius:30,width:260,align:"start"});
    const previousClose=panel._onClose;
    panel._onClose=()=>{
      scrollFeedback.destroy();
      previousClose?.();
    };
    mentionOptions(plantId,type).then(options=>{
      if(!panel.isConnected)return;
      list.replaceChildren();
      const candidates=type===2
        ? options.filter(item=>item.id!==currentUser().id)
        : options;
      if(!candidates.length){
        list.append(menuNote(type===3?"No companies are available.":"No other users can access this plant."));
        scrollFeedback.sync();
        return;
      }
      for(const item of candidates){
        const row=menuRow(item.name);
        row.addEventListener("click",()=>{
          close(true);
          onPick(item);
        });
        list.append(row);
      }
      scrollFeedback.sync();
    }).catch(error=>{
      if(panel.isConnected)list.replaceChildren(
        menuNote(error?.message||"Mentions could not be loaded."),
      );
      scrollFeedback.sync();
    });
  }

  function insertMention(textarea,mention,mentions){
    if(!hasMention(mentions,mention))mentions.add(mention);
    const prefix=textarea.value&&!/\s$/.test(textarea.value)?" ":"";
    const token=mention.type===3?"#":"@";
    const value=`${prefix}${token}${mention.name} `;
    if(textarea.isContentEditable){
      textarea.focus();
      const selection=window.getSelection();
      const range=selection?.rangeCount?selection.getRangeAt(0):null;
      if(range){
        range.deleteContents();
        const node=document.createTextNode(value);
        range.insertNode(node);
        range.setStartAfter(node);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
      }else{
        textarea.append(document.createTextNode(value));
      }
      textarea.dispatchEvent(new InputEvent("input",{bubbles:true,inputType:"insertText"}));
      return;
    }
    const start=textarea.selectionStart??textarea.value.length;
    const end=textarea.selectionEnd??start;
    textarea.setRangeText(value,start,end,"end");
    textarea.dispatchEvent(new Event("input",{bubbles:true}));
    textarea.focus();
  }

  function updateTicketCreationAvailability(){
    const pending=liveMode&&!state.permissionsLoaded;
    const allowed=!liveMode||can("Add_service_ticket");
    const settleButton=button=>{
      if(!button)return;
      button.hidden=!pending&&!allowed;
      button.disabled=pending||!allowed;
      button.dataset.permissionState=pending
        ?"checking"
        :allowed?"allowed":"denied";
      button.setAttribute("aria-busy",String(pending));
      button.title=pending
        ?"Checking ticket permissions"
        :allowed?"New ticket":"You do not have permission to create a service ticket";
    };
    newButton.hidden=embedded||(!pending&&!allowed);
    newButton.disabled=pending||!allowed;
    newButton.dataset.permissionState=pending
      ?"checking"
      :allowed?"allowed":"denied";
    newButton.setAttribute("aria-busy",String(pending));
    newButton.title=pending
      ?"Checking ticket permissions"
      :allowed?"New ticket":"You do not have permission to create a service ticket";
    settleButton(embeddedNewButton);
  }

  function renderList(){
    const renderId=++listRenderId;
    sweepDynamicSurfaces();
    disposeCardEffects();
    destroyListSkeletons();
    updateScopeButtons();
    updateStatusTrigger();
    updateTicketCreationAvailability();
    const previousScroll=boardViewport.scrollTop;
    if(liveMode&&state.listStatus==="loading"){
      boardContent.replaceChildren();
      const grid=text("div","service-card-grid service-card-grid--loading");
      for(let index=0;index<6;index++){
        const placeholder=text("div","service-card service-card--loading");
        placeholder.setAttribute("aria-hidden","true");
        grid.append(placeholder);
      }
      boardContent.append(grid);
      board.hidden=false;
      empty.hidden=true;
      requestAnimationFrame(()=>{
        if(renderId!==listRenderId)return;
        listSkeletonControllers=[...grid.children].map(host=>createSkeleton({
          host,
          profile:"service-card",
          delay:0,
          order:0
        }));
        boardViewport.scrollTop=previousScroll;
        boardFeedback.sync();
      });
      return;
    }
    if(liveMode&&state.listStatus==="error"){
      board.hidden=true;
      empty.hidden=false;
      emptyTitle.textContent="Service tickets could not be loaded";
      emptyBody.textContent=state.listError||"Check the test connection and try again.";
      emptyAction.hidden=false;
      const label=emptyAction.querySelector(".wd-control-label");
      if(label)label.textContent="Retry";
      return;
    }
    const rows=visibleTickets();
    boardContent.replaceChildren();
    let total=rows.length;
    const grid=text("div","service-card-grid");
    for(const ticket of rows)grid.append(createCard(ticket));
    if(grid.childElementCount)boardContent.append(grid);

    const isEmpty=total===0;
    const defaultPlantStatus=Boolean(
      state.fixedPlantId&&
      initialStatus!=="all"&&
      state.status===initialStatus
    );
    const hasFilter=
      Boolean(state.query)||
      state.scope!=="all"||
      (state.status!=="all"&&!defaultPlantStatus);
    board.hidden=isEmpty;
    empty.hidden=!isEmpty;
    if(isEmpty){
      emptyTitle.textContent=hasFilter?"No tickets match this view":"No service tickets yet";
      emptyBody.textContent=hasFilter
        ?"Try another ticket number, plant, status or scope."
        :state.fixedPlantId
          ?"No service tickets are linked to this plant."
          :"Create a ticket to start a conversation with the service team.";
      emptyAction.hidden=!hasFilter;
      const label=emptyAction.querySelector(".wd-control-label");
      if(label)label.textContent="Clear filters";
    }
    requestAnimationFrame(()=>{
      boardViewport.scrollTop=previousScroll;
      boardFeedback.sync();
      detailFeedback.sync();
    });
  }

  emptyAction.addEventListener("click",()=>{
    if(liveMode&&state.listStatus==="error"){
      loadList();
      return;
    }
    state.query="";
    state.scope="all";
    state.status="all";
    searchField.input.value="";
    if(liveMode)loadList({silent:true});
    else renderList();
  });

  newButton.addEventListener("click",()=>{
    close(true);
    onOpenNewTicket?.();
  });

  function postAuthorLabel(ticket,authorId){
    const labels=[];
    if(authorId===ticket.authorId)labels.push("POSTER");
    if(authorId===currentUser().id)labels.push("YOU");
    return labels;
  }

  function commentDepthRoot(comment,ticket){
    if(!comment.parentId)return comment.id;
    const parent=ticket.comments.find(item=>item.id===comment.parentId);
    return parent?.parentId?commentDepthRoot(parent,ticket):comment.parentId;
  }

  function contentOffset(element){
    if(!element)return 0;
    return element.getBoundingClientRect().top-detailViewport.getBoundingClientRect().top+detailViewport.scrollTop;
  }

  function animateTicketEditEnter(threadOffset){
    const actions=detailContent.querySelector(".service-ticket-edit .service-inline-editor-actions");
    const thread=detailContent.querySelector(".service-thread");
    if(reducedMotion())return;
    const duration=motionDuration("--wd-motion-panel");
    const easing=motionEasing("--wd-ease-panel");
    if(thread){
      const baselineDelta=threadOffset-contentOffset(thread);
      if(Math.abs(baselineDelta)>1){
        thread.animate(
          [{transform:`translateY(${baselineDelta}px)`},{transform:"translateY(0)"}],
          {duration,easing}
        );
      }
    }
    [...(actions?.children||[])].forEach((button,index)=>{
      button.animate(
        [{opacity:0},{opacity:1}],
        {
          duration:motionDuration("--wd-motion-hover"),
          delay:index*motionDuration("--wd-motion-stagger"),
          easing:motionEasing("--wd-ease-hover"),
          fill:"backwards"
        }
      );
    });
  }

  async function animateTicketEditExit(editor,threadOffset){
    const actions=editor?.querySelector(".service-inline-editor-actions");
    const thread=detailContent.querySelector(".service-thread");
    if(!editor||reducedMotion())return;
    const animations=[];
    const actionItems=[...(actions?.children||[])].reverse();
    actionItems.forEach((button,index)=>{
      animations.push(button.animate(
        [{opacity:1},{opacity:0}],
        {
          duration:motionDuration("--wd-motion-hover-out"),
          delay:index*motionDuration("--wd-motion-stagger"),
          easing:motionEasing("--wd-ease-hover-out"),
          fill:"forwards"
        }
      ));
    });
    if(thread){
      const baselineDelta=threadOffset-contentOffset(thread);
      if(Math.abs(baselineDelta)>1){
        animations.push(thread.animate(
          [{transform:"translateY(0)"},{transform:`translateY(${baselineDelta}px)`}],
          {duration:motionDuration("--wd-motion-panel"),easing:motionEasing("--wd-ease-panel"),fill:"forwards"}
        ));
      }
    }
    await Promise.allSettled(animations.map(animation=>animation.finished));
  }

  function openPlantPicker(anchor,draft,onSelect){
    const panel=document.createElement("div");
    panel.className="popover plants-panel plants-filter-flyout service-plant-picker";
    panel.style.setProperty("--plants-filter-check-mask",`url("${assetURL("tickle.svg")}")`);
    const content=text("div","plants-filter-flyout-content wd-filter-menu");
    const header=text("header","plants-filter-secondary-header");
    const heading=menuHeading("Plant");
    heading.classList.add("plants-filter-secondary-title");
    const selectionCount=text(
      "span",
      "plants-filter-selection-count",
      draft.plantId?"1 selected":"",
      "Caption2/Regular"
    );
    selectionCount.setAttribute("role","status");
    header.append(heading,selectionCount);
    const field=createSearchField({
      glass,
      placeholder:"Search plants",
      label:"Search plants",
      className:"plants-filter-search-field",
      size:"compact",
      scalable:true
    });
    const body=text("div","plants-filter-options is-company service-plant-picker-options");
    body.setAttribute("role","group");
    body.setAttribute("aria-label","Plants");

    function choosePlant(plant){
      draft.plantId=plant.id;
      selectionCount.textContent="1 selected";
      onSelect?.();
      close();
      requestAnimationFrame(()=>anchor.focus({preventScroll:true}));
    }

    function renderOptions(){
      const query=field.input.value.trim().toLocaleLowerCase();
      if(liveMode&&!state.ticketPlants.length){
        body.replaceChildren(text("p","plants-filter-empty","Loading plants…","Footnote/Regular"));
        return;
      }
      const plants=liveMode?state.ticketPlants:PLANTS;
      const matches=plants.filter(plant=>
        !query||[plant.name||"?",plant.sn||plant.serialNumber||""]
          .join(" ").toLocaleLowerCase().includes(query)
      );
      body.replaceChildren(...matches.map(plant=>{
        const row=text("div","plants-filter-company-row service-plant-option");
        row.dataset.option=plant.id;
        const spacer=text("span","plants-filter-company-toggle-spacer");
        spacer.setAttribute("aria-hidden","true");
        const selection=text("input","plants-filter-checkbox service-plant-selection");
        selection.type="checkbox";
        selection.value=plant.id;
        selection.checked=draft.plantId===plant.id;
        selection.setAttribute("aria-label",plant.name||"?");
        selection.addEventListener("change",()=>choosePlant(plant));
        const choice=text("button","plants-filter-condition-choice plants-filter-company-choice wd-control-state");
        choice.type="button";
        choice.append(text("span","plants-filter-condition-label wd-control-label",plant.name||"?","Footnote/Medium"));
        choice.title=plant.sn?`${plant.name||"?"} · ${plant.sn}`:plant.name||"?";
        choice.addEventListener("click",()=>choosePlant(plant));
        row.append(spacer,selection,choice);
        return row;
      }));
      if(!matches.length)body.append(text("p","plants-filter-empty","No plants match this search.","Footnote/Regular"));
      scrollFeedback?.sync();
      reposition?.();
    }

    field.input.addEventListener("input",renderOptions);
    content.append(header,field.field,body);
    panel.append(content);
    panel._wdFade=content;
    let scrollFeedback=createScrollFeedback({
      host:content,
      viewport:body,
      content:body,
      topInset:()=>body.offsetTop+4,
      bottomInset:()=>content.clientHeight-body.offsetTop-body.clientHeight+4
    });
    const previousClose=panel._onClose;
    panel._onClose=()=>{
      try{previousClose?.();}
      finally{
        scrollFeedback?.destroy();
        scrollFeedback=null;
        glass.removeSurface(field.field);
      }
    };
    renderOptions();
    if(liveMode&&!state.ticketPlants.length){
      ensureTicketPlants()
        .then(renderOptions)
        .catch(error=>{
          body.replaceChildren(text(
            "p",
            "plants-filter-empty",
            error?.message||"Plants could not be loaded.",
            "Footnote/Regular"
          ));
        });
    }
    registerPanel(panel,anchor,{
      label:"Select a plant",
      radius:24,
      width:288,
      align:"end",
      id:"service-new-ticket-plant-options"
    });
    requestAnimationFrame(()=>field.input.focus({preventScroll:true}));
  }

  function createNewTicketProperties(draft){
    const aside=text("aside","service-properties wd-discussion-card service-new-ticket-properties");
    aside.setAttribute("aria-label","New ticket properties");
    aside.append(text("h2","service-properties-title","Properties","Footnote/Emphasized"));

    const statusRow=text("div","service-property-row service-property-row--status");
    statusRow.append(text("span","service-property-label","Status","Caption1/Regular"),statusPill("ongoing"));
    aside.append(statusRow);

    const plantTrigger=text("button","service-property-plant-trigger wd-control-state");
    plantTrigger.type="button";
    plantTrigger.setAttribute("aria-haspopup","dialog");
    const plantValue=text("span","service-meta-value service-property-plant-value",undefined,"Footnote/Regular");
    plantTrigger.append(plantValue,maskedPlantDisclosure());
    const syncPlant=()=>{
      plantTrigger.classList.remove("is-invalid");
      plantTrigger.setAttribute("aria-invalid","false");
      const plant=liveMode
        ? state.ticketPlants.find(item=>item.id===draft.plantId)
        : plantById(draft.plantId);
      const fallback=!plant&&draft.plantId===state.newTicketPlantId
        ?{name:state.newTicketPlantName}
        :null;
      const label=plant?.name||fallback?.name||"Select a plant";
      plantValue.textContent=label;
      plantValue.classList.toggle("is-placeholder",!plant);
      plantTrigger.title=plant?`${plant.name}${plant.sn?` · ${plant.sn}`:""}`: "Select a plant";
      plantTrigger.setAttribute("aria-label",plant?`Related plant: ${plant.name}`:"Select a related plant");
    };
    syncPlant();
    if(liveMode&&draft.plantId&&!state.ticketPlants.length){
      ensureTicketPlants()
        .then(()=>{
          if(plantTrigger.isConnected)syncPlant();
        })
        .catch(()=>{});
    }
    plantTrigger.addEventListener("click",()=>toggle(plantTrigger,()=>openPlantPicker(plantTrigger,draft,syncPlant)));
    const plantItem=text("div","service-meta-item service-meta-item--plant");
    plantItem.append(
      text("span","service-meta-label","Plant","Caption1/Regular"),
      plantTrigger
    );
    aside.append(plantItem);

    const authorValue=text("span","service-meta-author");
    authorValue.append(
      userAvatar(currentUser(),22),
      text("span","service-meta-value",currentUser().name,"Footnote/Regular")
    );
    aside.append(
      metadataItem("Author",authorValue,"service-meta-item--author"),
      metadataItem("Created",createTimeLabel(0,{ageMinutes:true,timeZone,className:"service-meta-value",typeStyle:"Footnote/Regular"})),
      metadataItem("Last activity",createTimeLabel(0,{ageMinutes:true,timeZone,className:"service-meta-value",typeStyle:"Footnote/Regular"})),
      metadataItem("Replies","0")
    );
    return {aside,plantTrigger,syncPlant};
  }

  function renderTicketEditor(ticket,{isNew=false,plantPicker=null}={}){
    const edit=state.ticketEdit;
    const wrap=text("div",`service-ticket-edit${isNew?" service-ticket-edit--new":""}`);
    const titleInput=document.createElement("textarea");
    titleInput.className="service-detail-title-input";
    titleInput.rows=1;
    titleInput.wrap="soft";
    titleInput.value=edit.title;
    titleInput.placeholder=isNew?"What needs attention?":"";
    titleInput.setAttribute("aria-label","Ticket title");
    titleInput.spellcheck=true;
    const resizeTitle=(animate=false)=>{
      const previousHeight=titleInput.getBoundingClientRect().height;
      titleInput.style.height="auto";
      animateContentHeight(titleInput,Math.max(25,titleInput.scrollHeight),{from:previousHeight,animate});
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
      edit.title=titleInput.value;
      titleInput.classList.remove("is-invalid");
      titleInput.setAttribute("aria-invalid","false");
      resizeTitle(true);
      setTimeout(()=>{
        if(titleInput.isConnected)resizeTitle(true);
      },32);
    });

    const body=document.createElement("textarea");
    body.className="service-ticket-body-input";
    body.value=edit.body;
    body.rows=1;
    applyTypeStyle(body,"Subheadline/Regular");
    body.placeholder=isNew?"Describe the issue and what you have already checked.":"";
    body.setAttribute("aria-label","Ticket description");
    const resizeBody=(animate=false)=>{
      const previousHeight=body.getBoundingClientRect().height;
      body.style.height="auto";
      animateContentHeight(body,Math.max(25,body.scrollHeight),{from:previousHeight,animate});
    };
    body.addEventListener("input",()=>{
      edit.body=body.value;
      body.classList.remove("is-invalid");
      body.setAttribute("aria-invalid","false");
      resizeBody(true);
      if(/[@#]$/.test(body.value)){
        const type=body.value.endsWith("#")?3:2;
        mentionPicker(body,isNew?edit.plantId:ticket.plantId,type,mention=>{
          removeTrailingMentionToken(body);
          insertMention(body,mention,edit.mentions);
        });
      }
    });
    const attachments=createAttachmentEditor(edit.attachments,next=>{edit.attachments=next;},{compact:true});
    const actions=text("div","service-inline-editor-actions");
    const cancel=standardButton("Cancel","neutral");
    const save=standardButton(isNew?"Publish ticket":"Save changes","primary");
    let exiting=false;
    async function finishEditing(commit){
      if(exiting)return;
      if(commit){
        edit.title=titleInput.value;
        edit.body=body.value;
        const invalidTitle=!edit.title.trim();
        const invalidBody=!edit.body.trim();
        const invalidPlant=isNew&&!edit.plantId;
        titleInput.classList.toggle("is-invalid",invalidTitle);
        titleInput.setAttribute("aria-invalid",String(invalidTitle));
        body.classList.toggle("is-invalid",invalidBody);
        body.setAttribute("aria-invalid",String(invalidBody));
        plantPicker?.plantTrigger?.classList.toggle("is-invalid",invalidPlant);
        plantPicker?.plantTrigger?.setAttribute("aria-invalid",String(invalidPlant));
        if(invalidTitle||invalidBody||invalidPlant){
          toast(isNew?"Add a title, description and related plant before publishing":"Title and description are required");
          if(!edit.title.trim())titleInput.focus();
          else if(!edit.body.trim())body.focus();
          else plantPicker?.plantTrigger?.focus();
          return;
        }
      }
      exiting=true;
      wrap.inert=true;
      if(isNew&&!commit){
        for(const attachment of edit.attachments)revokeObjectUrl(attachment.previewUrl);
        state.ticketEdit=null;
        state.newTicketDraft=null;
        onCancelNewTicket?.();
        return;
      }
      if(liveMode&&commit){
        setButtonBusy(save,true,isNew?"Publishing…":"Saving…");
        try{
          const associations=await prepareAssociations(
            edit,
            edit.plantId||ticket?.plantId,
            ticket?.plantName||""
          );
          if(isNew){
            const result=requireMutation(await repository.createServiceTicket({
              title:edit.title.trim(),
              content:edit.body.trim(),
              associationList:associations
            }),"Ticket could not be published.");
            let created=null;
            const resultId=result?.workOrderId||result?.id||(
              typeof result==="string"||typeof result==="number"?String(result):""
            );
            if(resultId&&!/^(true|false|1|0)$/i.test(resultId)){
              created=pageTicketFromApi(await repository.getServiceTicket(resultId));
            }else{
              const page=await repository.listServiceTicketPage({
                current:1,
                size:20,
                keyword:edit.title.trim()
              });
              created=(page?.items||[]).find(item=>item.title===edit.title.trim())||null;
            }
            state.ticketEdit=null;
            state.newTicketDraft=null;
            if(created){
              const index=tickets.findIndex(item=>item.id===created.id);
              if(index>=0)tickets[index]=created;
              else tickets.unshift(created);
              toast("Ticket published");
              onNewTicketPublished?.(created);
              await loadTicket(created.id);
            }else{
              toast("Ticket published");
              onBackToList?.();
              state.listStatus="idle";
              void loadList();
            }
            return;
          }
          requireMutation(await repository.updateServiceTicket({
            workOrderId:ticket.id,
            title:edit.title.trim(),
            content:edit.body.trim(),
            associationList:associations
          }),"Ticket could not be saved.");
        }catch(error){
          exiting=false;
          wrap.inert=false;
          setButtonBusy(save,false);
          toast(error?.message||"The ticket could not be saved.");
          return;
        }
      }
      if(isNew&&commit){
        if(liveMode)return;
        const created={
          id:`st-local-${Date.now()}-${nextLocalTicket++}`,
          number:`NO.${String(Date.now()).slice(-8)}`,
          title:edit.title.trim(),
          body:edit.body.trim(),
          status:"ongoing",
          plantId:edit.plantId,
          authorId:currentUser().id,
          createdMinutes:0,
          updatedMinutes:0,
          mentionedUserIds:mentionUserIds(edit.mentions),
          attachments:edit.attachments,
          comments:[]
        };
        tickets.unshift(created);
        state.ticketEdit=null;
        state.newTicketDraft=null;
        toast("Ticket published in this local preview");
        onNewTicketPublished?.(created);
        renderDetail(created.id);
        return;
      }
      await animateTicketEditExit(wrap,edit.threadOffset);
      if(commit&&liveMode){
        ticket.title=edit.title.trim();
        ticket.body=edit.body.trim();
        ticket.attachments=edit.attachments;
        ticket.mentions=[...edit.mentions];
        state.editingTicket=false;
        state.ticketEdit=null;
        renderDetail(ticket.id,{keepScroll:true});
        toast("Ticket updated");
        await loadTicket(ticket.id,{silent:true});
        return;
      }
      if(commit){
        ticket.title=edit.title.trim();
        ticket.body=edit.body.trim();
        ticket.attachments=edit.attachments;
        ticket.mentionedUserIds=mentionUserIds(edit.mentions);
        ticket.updatedMinutes=0;
      }
      state.editingTicket=false;
      state.ticketEdit=null;
      if(commit)toast("Ticket updated");
      renderDetail(ticket.id,{keepScroll:true});
    }
    cancel.addEventListener("click",()=>finishEditing(false));
    save.addEventListener("click",()=>finishEditing(true));
    actions.append(attachments.triggerButton,cancel,save);
    wrap.append(titleInput,body);
    wrap.append(attachments,actions);
    resizeTitle();
    resizeBody();
    setTimeout(()=>{
      if(!titleInput.isConnected)return;
      resizeTitle(true);
      resizeBody(true);
    },32);
    requestAnimationFrame(()=>{
      if(isNew)titleInput.focus({preventScroll:true});
    });
    return wrap;
  }

  function changeTicketStatus(ticket,nextStatus){
    const closing=nextStatus==="closed";
    openConfirmation({
      title:closing?"Mark ticket as closed?":"Reopen ticket?",
      description:closing
        ?"Closed tickets stop accepting new replies until they are reopened."
        :"Reopening allows new replies on this ticket.",
      confirmLabel:closing?"Mark as closed":"Reopen ticket",
      danger:false,
      onConfirm:async()=>{
        try{
          if(liveMode){
            requireMutation(
              await repository.setServiceTicketStatus(ticket.id,closing?1:0),
              `Ticket could not be ${closing?"closed":"reopened"}.`
            );
            toast(`Ticket ${closing?"closed":"reopened"}`);
            await loadTicket(ticket.id,{silent:true});
            return;
          }
          ticket.status=nextStatus;
          ticket.updatedMinutes=0;
          if(ticket.status==="closed"){
            state.replyTargetId=null;
            state.replyDraft=null;
            state.commentDraft=null;
          }
          state.editingCommentId=null;
          state.commentEdit=null;
          toast(`Ticket ${closing?"closed":"reopened"}`);
          renderDetail(ticket.id,{keepScroll:true});
        }catch(error){
          toast(error?.message||`Ticket could not be ${closing?"closed":"reopened"}.`);
        }
      }
    });
  }

  function renderMoreMenu(anchor,ticket){
    const panel=document.createElement("div");
    panel.className="popover popover--menu service-more-menu";
    const list=menuList();
    if(can("Edit_service_ticket_status")){
      const status=menuRow(ticket.status==="ongoing"?"Mark as closed":"Reopen ticket");
      status.addEventListener("click",()=>{
        close(true);
        changeTicketStatus(ticket,ticket.status==="ongoing"?"closed":"ongoing");
      });
      list.append(status);
    }
    const own=ticket.authorId===currentUser().id;
    if(own&&can("Edit_service_ticket")&&!state.editingTicket){
      const edit=menuRow("Edit ticket");
      edit.addEventListener("click",()=>{
        close(true);
        const threadOffset=contentOffset(detailContent.querySelector(".service-thread"));
        state.editingTicket=true;
        state.ticketEdit={
          title:ticket.title,
          body:ticket.body,
          attachments:ticket.attachments.slice(),
          mentions:mentionsFromRecord(ticket),
          threadOffset
        };
        renderDetail(ticket.id,{keepScroll:true,afterRender:()=>{
          const titleInput=detailContent.querySelector(".service-detail-title-input");
          titleInput?.focus({preventScroll:true});
          titleInput?.setSelectionRange(titleInput.value.length,titleInput.value.length);
          animateTicketEditEnter(threadOffset);
        }});
      });
      list.append(edit);
    }
    if(own&&can("Delete_service_ticket")&&!state.editingTicket){
      const remove=menuRow("Delete ticket");
      remove.addEventListener("click",()=>{
        close(true);
        openConfirmation({
          title:"Delete ticket?",
          description:"Delete this service ticket? This action cannot be undone.",
          confirmLabel:"Delete ticket",
          confirmClassName:"plants-device-danger-button",
          icon:createMaskedIcon(assetURL("plants/devices/actions/delete.svg"),"plants-device-action-icon"),
          onConfirm:async()=>{
            if(liveMode){
              try{
                requireMutation(
                  await repository.deleteServiceTicket(ticket.id),
                  "Ticket could not be deleted."
                );
                toast("Ticket deleted");
                state.listStatus="idle";
                onBackToList?.();
                void loadList();
              }catch(error){
                toast(error?.message||"Ticket could not be deleted.");
              }
              return;
            }
            const index=tickets.findIndex(item=>item.id===ticket.id);
            if(index>=0)tickets.splice(index,1);
            toast("Ticket deleted");
            onBackToList?.();
          }
        });
      });
      list.append(remove);
    }
    mountMenu(panel,{label:"Ticket actions",children:[list]});
    registerPanel(panel,anchor,{label:"Ticket actions",radius:30,width:200,align:"start"});
  }

  function renderCommentMoreMenu(anchor,ticket,comment,actions){
    const panel=document.createElement("div");
    panel.className="popover popover--menu service-comment-menu";
    const list=menuList();
    if(can("Reply_service_ticket")){
      const reply=menuRow("Reply");
      reply.addEventListener("click",()=>{
        close(true);
        const rootId=commentDepthRoot(comment,ticket);
        state.replyTargetId=comment.id;
        state.replyDraft={body:"",attachments:[],mentions:new Set()};
        renderDetail(ticket.id,{keepScroll:true,afterRender:()=>{
          detailContent.querySelector(
            `[data-reply-thread="${rootId}"] .service-reply-input`,
          )?.focus();
        }});
      });
      list.append(reply);
    }
    if(can("Edit_comment")){
      const edit=menuRow("Edit");
      edit.addEventListener("click",()=>{
        close(true);
        state.replyTargetId=null;
        state.replyDraft=null;
        state.editingCommentId=comment.id;
        state.commentEdit={
          body:comment.body,
          attachments:comment.attachments.slice(),
          mentions:mentionsFromRecord(comment)
        };
        renderDetail(ticket.id,{keepScroll:true,afterRender:()=>{
          detailContent.querySelector(`#${comment.id} .service-reply-input`)?.focus();
        }});
      });
      list.append(edit);
    }
    if(can("Delete_comment")){
      const remove=menuRow("Delete");
      remove.addEventListener("click",()=>{
        close(true);
        openConfirmation({
          title:"Delete reply?",
          description:"Delete this reply from the ticket thread?",
          confirmLabel:"Delete reply",
          confirmClassName:"plants-device-danger-button",
          icon:createMaskedIcon(assetURL("plants/devices/actions/delete.svg"),"plants-device-action-icon"),
          onConfirm:async()=>{
            if(liveMode){
              try{
                requireMutation(
                  await repository.deleteServiceTicketReply(comment.id),
                  "Reply could not be deleted."
                );
                toast("Reply deleted");
                await loadTicket(ticket.id,{silent:true});
              }catch(error){
                toast(error?.message||"Reply could not be deleted.");
              }
              return;
            }
            const index=ticket.comments.findIndex(item=>item.id===comment.id);
            if(index>=0)ticket.comments.splice(index,1);
            for(const item of ticket.comments){
              if(item.replyToId===comment.id)item.replyToId=null;
            }
            ticket.updatedMinutes=0;
            toast("Reply deleted");
            renderDetail(ticket.id,{keepScroll:true});
          }
        });
      });
      list.append(remove);
    }
    mountMenu(panel,{label:"Reply actions",children:[list]});
    const previousClose=panel._onClose;
    panel._onClose=()=>{
      actions.classList.remove("is-menu-open");
      previousClose?.();
    };
    actions.classList.add("is-menu-open");
    registerPanel(panel,anchor,{label:"Reply actions",radius:30,width:200,align:"start"});
  }

  function renderReplyEditor(ticket,{mode,targetId=null,commentId=null,threadId=null,initial=null,showAvatar=true,onCancel,onSubmit}){
    const edit=initial;
    const inline=Boolean(commentId||threadId);
    const row=text("div",`service-reply-editor ${inline?"service-reply-editor--inline":"service-reply-editor--standalone"}`);
    if(!inline)row.classList.add("wd-control-state","wd-discussion-card");
    if(commentId)row.id=commentId;
    if(threadId)row.dataset.replyThread=threadId;
    row.dataset.editor=mode==="edit"?"reply-edit":"reply-create";
    const compose=text("div","service-reply-editor-compose");
    const body=createReplyInput(edit.body,{
      label:mode==="edit"?"Edit reply":"Write a reply",
      placeholder:mode==="edit"?"Edit reply…":targetId?"Leave a reply…":"Leave a comment…"
    });
    const inputHost=text("div","service-reply-input-host");
    inputHost.append(body);
    const editorScrollFeedback=createScrollFeedback({
      host:inputHost,
      viewport:body,
      elastic:false
    });
    replyScrollFeedbacks.add({host:inputHost,feedback:editorScrollFeedback});
    const inlineBodyMin=mode==="edit"&&!showAvatar?20:28;
    const resizeBody=(animate=false)=>{
      const previousHeight=body.getBoundingClientRect().height;
      body.style.height="auto";
      animateContentHeight(
        body,
        Math.min(180,Math.max(inline?inlineBodyMin:32,body.scrollHeight)),
        {from:previousHeight,animate}
      );
      editorScrollFeedback.sync();
    };
    const attachments=createAttachmentEditor(edit.attachments,next=>{
      edit.attachments=next;
      syncActions();
    },{compact:true});
    const actions=text("div","service-editor-actions");
    actions.append(attachments.triggerButton);
    if(mode==="edit"&&inline&&onCancel){
      const cancel=standardButton("Cancel","neutral","service-reply-action service-reply-cancel wd-button--disc");
      for(const item of cancel.querySelectorAll(":scope>.wd-control-label"))item.remove();
      cancel.prepend(maskedCancel());
      cancel.addEventListener("click",onCancel);
      actions.append(cancel);
    }
    const submit=standardButton(mode==="edit"?"Save reply":"Send reply","neutral","service-reply-action service-reply-send wd-button--disc");
    for(const item of submit.querySelectorAll(":scope>.wd-control-label"))item.remove();
    submit.prepend(maskedSend());
    submit.addEventListener("click",async()=>{
      if(submit.dataset.busy==="true")return;
      edit.body=body.value;
      if(!edit.body.trim()&&!edit.attachments.length){
        toast("Write a reply or add an attachment");
        body.focus();
        return;
      }
      submit.dataset.busy="true";
      setButtonBusy(submit,true,"Sending…");
      try{
        await onSubmit(edit);
      }finally{
        delete submit.dataset.busy;
        if(submit.isConnected)setButtonBusy(submit,false);
      }
    });
    actions.append(submit);
    const editorBar=text("div","service-reply-editor-bar");
    editorBar.append(actions);
    compose.append(inputHost,attachments,editorBar);
    if(inline&&showAvatar)row.append(userAvatar(currentUser(),28),compose);
    else row.append(compose);
    if(inline&&!showAvatar)row.classList.add("service-reply-editor--body-only");

    function syncActions(){
      const hasContent=Boolean(body.value.trim()||edit.attachments.length);
      submit.disabled=!hasContent;
      submit.classList.toggle("wd-button--primary",hasContent);
      submit.classList.toggle("wd-button--neutral",!hasContent);
    }

    body.addEventListener("input",()=>{
      edit.body=body.value;
      body.dataset.empty=String(!edit.body.trim());
      resizeBody(true);
      syncActions();
      if(/[@#]$/.test(body.value)){
        const type=body.value.endsWith("#")?3:2;
        mentionPicker(body,ticket.plantId,type,mention=>{
          removeTrailingMentionToken(body);
          insertMention(body,mention,edit.mentions);
        });
      }
    });
    body.addEventListener("wheel",event=>{
      const maxScroll=Math.max(0,body.scrollHeight-body.clientHeight);
      if(maxScroll<=0)return;
      const atStart=body.scrollTop<=0;
      const atEnd=body.scrollTop>=maxScroll-1;
      if((event.deltaY<0&&atStart)||(event.deltaY>0&&atEnd))return;
      event.preventDefault();
      body.scrollTop+=event.deltaY;
      editorScrollFeedback.sync();
    },{passive:false});
    body.addEventListener("keydown",event=>{
      if(event.key==="Escape"&&onCancel){
        event.preventDefault();
        onCancel();
      }
      if((event.metaKey||event.ctrlKey)&&event.key==="Enter"&&!submit.disabled){
        event.preventDefault();
        submit.click();
      }
    });
    syncActions();
    resizeBody();
    requestAnimationFrame(()=>{
      if(inline)body.focus();
    });
    return row;
  }

  function renderComment(ticket,comment,{nested=false}={}){
    const editing=state.editingCommentId===comment.id&&state.commentEdit;
    const author=comment.author||normaliseUser(null,comment.authorId);
    const own=comment.authorId===currentUser().id;
    const node=text("article",`service-comment ${nested?"service-comment--nested":""} ${own?"service-comment--own":""}`.trim());
    node.id=comment.id;
    const head=text("header","service-comment-head");
    const who=text("div","service-comment-author");
    who.append(userAvatar(author,28),text("span","service-comment-name",author.name,"Footnote/Emphasized"));
    for(const label of postAuthorLabel(ticket,comment.authorId)){
      who.append(text("span",`service-user-badge service-user-badge--${label.toLowerCase()}`,label,"Caption2/Regular"));
    }
    if(comment.replyToId){
      const target=ticket.comments.find(item=>item.id===comment.replyToId);
      if(target){
        const reply=text("a","service-reply-context",`Replying to ${(target.author||normaliseUser(null,target.authorId)).name}`,"Caption1/Regular");
        reply.href=`#${target.id}`;
        who.append(reply);
      }
    }
    let actions=null;
    if(
      !editing&&(
        can("Reply_service_ticket")||
        (own&&(can("Edit_comment")||can("Delete_comment")))
      )
    ){
      node.classList.add("wd-hover-reveal-host");
      actions=text("div","service-comment-actions wd-hover-reveal");
      const more=standardButton("Reply actions","neutral","service-comment-more wd-button--disc");
      for(const item of more.querySelectorAll(":scope>.wd-control-label"))item.remove();
      more.prepend(maskedMore());
      more.setAttribute("aria-haspopup","menu");
      more.addEventListener("click",()=>toggle(more,()=>renderCommentMoreMenu(more,ticket,comment,actions)));
      actions.append(more);
    }
    const commentTimeNode=commentTime(comment);
    commentTimeNode.textContent+=comment.edited?" · Edited":"";
    head.append(who,commentTimeNode);
    if(actions)head.append(actions);
    node.append(head);
    if(editing){
      const editor=renderReplyEditor(ticket,{
        mode:"edit",
        targetId:comment.replyToId,
        threadId:comment.id,
        showAvatar:false,
        initial:state.commentEdit,
        onCancel:()=>{
          state.editingCommentId=null;
          state.commentEdit=null;
          renderDetail(ticket.id,{keepScroll:true});
        },
        onSubmit:async edit=>{
          if(!edit.body.trim()&&!edit.attachments.length)return;
          if(liveMode){
            try{
              const associationList=await prepareAssociations(
                edit,
                ticket.plantId,
                ticket.plantName,
                {includePlant:false}
              );
              requireMutation(await repository.updateServiceTicketReply({
                workOrderReplyId:comment.id,
                content:edit.body.trim(),
                associationList
              }),"Reply could not be updated.");
              state.editingCommentId=null;
              state.commentEdit=null;
              toast("Reply updated");
              await loadTicket(ticket.id,{silent:true});
            }catch(error){
              toast(error?.message||"Reply could not be updated.");
            }
            return;
          }
          comment.body=edit.body.trim();
          comment.attachments=edit.attachments;
          comment.mentionedUserIds=mentionUserIds(edit.mentions);
          comment.edited=true;
          state.editingCommentId=null;
          state.commentEdit=null;
          ticket.updatedMinutes=0;
          toast("Reply updated");
          renderDetail(ticket.id,{keepScroll:true});
        }
      });
      editor.classList.add("service-comment-edit");
      node.append(editor);
      return node;
    }
    node.append(paragraphBlock(comment.body,"service-comment-body"));
    const files=attachmentList(comment.attachments,{glass,onNotify:toast});
    if(files)node.append(files);
    return node;
  }

  function renderThread(ticket){
    const section=text("section","service-thread");
    section.setAttribute("aria-labelledby","service-activity-title");
    const head=text("header","service-thread-header");
    head.append(text("h2","service-thread-title","Activity","Title3/Emphasized"));
    head.querySelector("h2").id="service-activity-title";
    const sort=text("button","service-text-button service-sort-button wd-control-state");
    sort.type="button";
    sort.dataset.sort=state.replySort;
    sort.append(text("span","wd-control-label",state.replySort==="asc"?"Oldest first":"Newest first","Footnote/Medium"));
    sort.append(maskedSortArrow());
    sort.addEventListener("click",()=>{
      state.replySort=state.replySort==="asc"?"desc":"asc";
      renderDetail(ticket.id,{keepScroll:true});
    });
    head.append(sort);

    const comments=ticket.comments.slice();
    const roots=comments.filter(comment=>!comment.parentId)
      .sort((a,b)=>state.replySort==="asc"
        ?commentSortTime(a)-commentSortTime(b)
        :commentSortTime(b)-commentSortTime(a));
    const list=text("div","service-thread-list");
    for(const root of roots){
      const card=text("article","service-thread-card wd-discussion-card");
      card.dataset.threadId=root.id;
      card.append(renderComment(ticket,root));
      const replies=comments.filter(comment=>comment.parentId===root.id)
        .sort((a,b)=>commentSortTime(a)-commentSortTime(b));
      if(replies.length){
        const children=text("div","service-thread-replies");
        for(const comment of replies)children.append(renderComment(ticket,comment,{nested:true}));
        card.append(children);
      }
      if(ticket.status==="ongoing"&&can("Reply_service_ticket")){
        const target=state.replyTargetId?ticket.comments.find(comment=>comment.id===state.replyTargetId):null;
        const targetThread=target?commentDepthRoot(target,ticket):null;
        if(targetThread===root.id){
          if(!state.replyDraft)state.replyDraft={body:"",attachments:[],mentions:new Set()};
          card.append(renderReplyEditor(ticket,{
            mode:"create",
            targetId:target.id,
            threadId:root.id,
            initial:state.replyDraft,
            onCancel:()=>{
              state.replyTargetId=null;
              state.replyDraft=null;
              renderDetail(ticket.id,{keepScroll:true});
            },
            onSubmit:edit=>{
              if(!edit.body.trim()&&!edit.attachments.length)return;
              return addReply(ticket,{
                body:edit.body.trim(),
                attachments:edit.attachments,
                mentions:edit.mentions,
                targetId:target.id
              });
            }
          }));
        }else{
          const prompt=text("button","service-thread-reply-prompt wd-control-state");
          prompt.type="button";
          prompt.setAttribute("aria-label",`Reply to ${(root.author||normaliseUser(null,root.authorId)).name}`);
          prompt.append(userAvatar(currentUser(),28),text("span","service-thread-reply-prompt-label","Reply to this thread…","Subheadline/Regular"));
          prompt.addEventListener("click",()=>{
            state.replyTargetId=root.id;
            state.replyDraft={body:"",attachments:[],mentions:new Set()};
            renderDetail(ticket.id,{keepScroll:true,afterRender:()=>{
              detailContent.querySelector(`[data-reply-thread="${root.id}"] .service-reply-input`)?.focus();
            }});
          });
          card.append(prompt);
        }
      }
      list.append(card);
    }
    if(!roots.length)list.append(text(
      "p",
      "service-thread-empty",
      liveMode?"No replies yet.":"No replies yet. Start the conversation above.",
      "Footnote/Regular"
    ));
    let globalComposer=null;
    if(ticket.status==="ongoing"&&can("Comment_service_ticket")){
      if(!state.commentDraft)state.commentDraft={body:"",attachments:[],mentions:new Set()};
      globalComposer=renderReplyEditor(ticket,{
        mode:"create",
        targetId:null,
        initial:state.commentDraft,
        onCancel:()=>{
          state.commentDraft=null;
          renderDetail(ticket.id,{keepScroll:true});
        },
        onSubmit:edit=>{
          if(!edit.body.trim()&&!edit.attachments.length)return;
          return addReply(ticket,{
            body:edit.body.trim(),
            attachments:edit.attachments,
            mentions:edit.mentions,
            targetId:null
          });
        }
      });
    }
    if(globalComposer)section.append(globalComposer);
    section.append(head);
    section.append(list);
    if(ticket.status==="closed"){
      const closed=text("div","service-closed-note");
      closed.append(
        text("span","service-closed-title","This ticket is closed.","Footnote/Emphasized"),
        text("span","service-closed-copy","Reopen it to add another reply.","Footnote/Regular")
      );
      section.append(closed);
    }
    return section;
  }

  async function addReply(ticket,{body,attachments,mentions,targetId}){
    const target=ticket.comments.find(comment=>comment.id===targetId)||null;
    const parentId=target?commentDepthRoot(target,ticket):null;
    if(liveMode){
      try{
        const associationList=await prepareAssociations(
          {attachments,mentions},
          ticket.plantId,
          ticket.plantName,
          {includePlant:false}
        );
        const payload={workOrderId:ticket.id,content:body,associationList};
        if(target){
          payload.replyParentId=parentId;
          payload.replyUserId=target.authorId;
        }
        requireMutation(
          await repository.replyServiceTicket(payload),
          "Reply could not be sent."
        );
        state.replyDraft=null;
        state.replyTargetId=null;
        state.commentDraft=null;
        toast(target?"Reply added":"Comment added");
        await loadTicket(ticket.id,{silent:true});
      }catch(error){
        toast(error?.message||"Reply could not be sent.");
      }
      return;
    }
    const id=`c-local-${Date.now()}`;
    ticket.comments.push({
      id,
      authorId:currentUser().id,
      parentId,
      replyToId:target?.id||null,
      body,
      createdMinutes:0,
      mentionedUserIds:mentionUserIds(mentions),
      attachments
    });
    ticket.updatedMinutes=0;
    state.replyDraft=null;
    state.replyTargetId=null;
    state.commentDraft=null;
    renderDetail(ticket.id,{keepScroll:false,afterRender:()=>{
      requestAnimationFrame(()=>{
        detailViewport.scrollTo({top:detailViewport.scrollHeight,behavior:"auto"});
        document.getElementById(id)?.focus?.();
      });
    }});
    toast("Reply added");
  }

  function renderDetailHeader(ticket,{newTicket=false}={}){
    const {element:header,actions}=createPageHeader({
      breadcrumb:[
        {label:"Service ticket",onClick:()=>onBackToList?.()},
        {label:newTicket
          ?"New ticket"
          :ticket?.number||(liveMode&&state.detailStatus==="loading"?"Loading ticket…":"Ticket not found")}
      ],
      className:"service-detail-header",
      headingClassName:"service-detail-heading"
    });
    actions.hidden=!actions.childElementCount;
    detailHeaderHost.replaceChildren(header);
  }

  function renderDetail(ticketId,{keepScroll=false,afterRender=null}={}){
    const previousScroll=keepScroll?detailViewport.scrollTop:0;
    const newTicket=ticketId==="new";
    const ticket=newTicket?null:ticketFor(ticketId);
    detailAlignmentObserver?.disconnect();
    detailAlignmentObserver=null;
    const attachPropertiesRail=(main,aside)=>{
      detailContent.append(main,aside);
      const alignProperties=()=>{
        if(innerWidth<=980){
          aside.style.marginTop="0";
          aside.style.removeProperty("--service-properties-sticky-top");
          return;
        }
        const anchor=detailContent.querySelector(".service-detail-title,.service-detail-title-input")||main;
        aside.style.marginTop=`${Math.max(0,anchor.getBoundingClientRect().top-main.getBoundingClientRect().top)}px`;
        const viewportTop=detailViewport.getBoundingClientRect().top;
        const stickyTop=Math.max(0,anchor.getBoundingClientRect().top-viewportTop+detailViewport.scrollTop);
        aside.style.setProperty("--service-properties-sticky-top",`${stickyTop}px`);
      };
      detailAlignmentObserver=new ResizeObserver(()=>requestAnimationFrame(alignProperties));
      detailAlignmentObserver.observe(main);
      detailAlignmentObserver.observe(detailContent);
      requestAnimationFrame(alignProperties);
    };
    detail.classList.toggle("service-detail--new-ticket",newTicket);
    renderDetailHeader(ticket,{newTicket});
    detailContent.replaceChildren();
    sweepDynamicSurfaces();
    destroyDetailSkeleton();
    if(liveMode&&state.detailTicketId===ticketId&&state.detailStatus==="loading"){
      const loading=text("div","service-detail-loading");
      loading.setAttribute("aria-label","Loading service ticket");
      detailContent.append(loading);
      detailFeedback.sync();
      requestAnimationFrame(()=>{
        detailSkeletonController=createSkeleton({host:loading,profile:"text",delay:0});
      });
      return;
    }
    if(liveMode&&state.detailTicketId===ticketId&&state.detailStatus==="error"){
      const failed=text("div","service-detail-missing service-detail-error");
      failed.append(
        text("p","service-detail-kicker","Service ticket","Caption1/Emphasized"),
        text("h1","service-detail-missing-title","Ticket could not be loaded","Title2/Emphasized"),
        text("p","service-detail-missing-copy",state.detailError||"Check the test connection and try again.","Footnote/Regular")
      );
      const retry=standardButton("Retry","neutral","service-retry-button");
      retry.addEventListener("click",()=>loadTicket(ticketId));
      failed.append(retry);
      detailContent.append(failed);
      detailFeedback.sync();
      requestAnimationFrame(()=>detailViewport.scrollTop=0);
      return;
    }
    if(newTicket){
      if(!state.newTicketDraft){
        state.newTicketDraft={
          title:"",
          body:"",
          plantId:state.newTicketPlantId,
          attachments:[],
          mentions:new Set(),
          threadOffset:0
        };
      }
      state.ticketEdit=state.newTicketDraft;
      const properties=createNewTicketProperties(state.newTicketDraft);
      const main=text("main","service-detail-main service-new-ticket-main");
      main.append(renderTicketEditor(null,{isNew:true,plantPicker:properties}));
      attachPropertiesRail(main,properties.aside);
      detailFeedback.sync();
      requestAnimationFrame(()=>{
        detailViewport.scrollTop=previousScroll;
        afterRender?.();
        sweepDynamicSurfaces();
      });
      return;
    }
    if(!ticket){
      const missing=text("div","service-detail-missing");
      missing.append(
        text("p","service-detail-kicker","Service ticket","Caption1/Emphasized"),
        text("h1","service-detail-missing-title","Ticket not found","Title2/Emphasized"),
        text("p","service-detail-missing-copy","The ticket may have been removed or you may not have access to its plant.","Footnote/Regular")
      );
      detailContent.append(missing);
      detailFeedback.sync();
      requestAnimationFrame(()=>detailViewport.scrollTop=0);
      return;
    }

    const main=text("main","service-detail-main");

    if(state.editingTicket&&state.ticketEdit){
      main.append(renderTicketEditor(ticket));
    }else{
      const titleRow=text("div","service-detail-title-row");
      const title=text("h1","service-detail-title",ticket.title,"Title3/Emphasized");
      titleRow.append(title);
      const own=ticket.authorId===currentUser().id;
      if(
        can("Edit_service_ticket_status")||
        (own&&(can("Edit_service_ticket")||can("Delete_service_ticket")))
      ){
        const more=standardButton("Ticket actions","neutral","service-more-button wd-button--disc");
        for(const label of more.querySelectorAll(":scope>.wd-control-label"))label.remove();
        more.prepend(maskedMore());
        more.setAttribute("aria-haspopup","menu");
        more.addEventListener("click",()=>toggle(more,()=>renderMoreMenu(more,ticket)));
        titleRow.append(more);
      }
      main.append(titleRow);
      const paper=text("article","service-ticket-paper");
      paper.append(paragraphBlock(ticket.body));
      const files=attachmentList(ticket.attachments,{glass,onNotify:toast});
      if(files)paper.append(files);
      main.append(paper);
    }

    main.append(renderThread(ticket));

    const aside=text("aside","service-properties wd-discussion-card");
    aside.setAttribute("aria-label","Ticket properties");
    aside.append(text("h2","service-properties-title","Properties","Footnote/Emphasized"));
    const ticketIdRow=text("div","service-property-row service-property-row--ticket-id");
    ticketIdRow.append(
      text("span","service-property-label","Ticket ID","Caption1/Regular"),
      ticketNumberPill(ticket.number,{className:"service-properties-number"})
    );
    aside.append(ticketIdRow);
    const statusRow=text("div","service-property-row service-property-row--status");
    statusRow.append(text("span","service-property-label","Status","Caption1/Regular"),statusPill(ticket.status));
    aside.append(statusRow);
    const author=ticketUser(ticket);
    const authorValue=text("span","service-meta-author");
    authorValue.append(
      userAvatar(author,22),
      text("span","service-meta-value",author.name,"Footnote/Regular")
    );
    aside.append(
      metadataItem("Plant",plantName(ticket)),
      metadataItem("Author",authorValue,"service-meta-item--author"),
      metadataItem("Created",ticketTime(ticket,"created")),
      metadataItem("Last activity",ticketTime(ticket,"updated")),
      metadataItem("Replies",String(commentCount(ticket)))
    );
    if(can("Edit_service_ticket_status")&&!state.editingTicket){
      const toggle=standardButton(ticket.status==="ongoing"?"Mark as closed":"Reopen ticket","neutral","service-status-toggle");
      toggle.addEventListener("click",()=>{
        changeTicketStatus(ticket,ticket.status==="ongoing"?"closed":"ongoing");
      });
      aside.append(toggle);
    }

    attachPropertiesRail(main,aside);
    detailFeedback.sync();
    requestAnimationFrame(()=>{
      detailViewport.scrollTop=previousScroll;
      afterRender?.();
      sweepDynamicSurfaces();
    });
  }

  function show(params={}){
    element.hidden=false;
    close(true);
    if(params?.newTicket){
      state.newTicketPlantId=String(params.plantId||state.fixedPlantId||"").trim();
      state.newTicketPlantName=String(params.plantName||"").trim();
      if(liveMode&&!state.permissionsLoaded){
        listView.hidden=false;
        detail.hidden=true;
        void ensureCurrentUser().then(()=>show(params));
        return;
      }
      if(liveMode&&!can("Add_service_ticket")){
        toast("You do not have permission to create a service ticket.");
        listView.hidden=false;
        detail.hidden=true;
        if(state.listStatus==="idle"||state.listStatus==="error")void loadList();
        else renderList();
        onCancelNewTicket?.();
        return;
      }
      listView.hidden=true;
      detail.hidden=false;
      state.editingTicket=false;
      state.editingCommentId=null;
      state.commentEdit=null;
      state.replyTargetId=null;
      state.replyDraft=null;
      state.commentDraft=null;
      renderDetail("new");
      return;
    }
    const ticketId=params?.ticketId;
    if(ticketId){
      listView.hidden=true;
      detail.hidden=false;
      state.editingTicket=false;
      state.ticketEdit=null;
      state.editingCommentId=null;
      state.commentEdit=null;
      state.replyTargetId=null;
      state.replyDraft=null;
      state.commentDraft=null;
      if(liveMode){
        state.detailTicketId=ticketId;
        if(state.detailStatus==="ready"&&ticketFor(ticketId))renderDetail(ticketId);
        else void loadTicket(ticketId);
      }else{
        renderDetail(ticketId);
      }
      return;
    }
    detail.hidden=true;
    listView.hidden=false;
    if(liveMode&&(state.listStatus==="idle"||state.listStatus==="error")){
      void loadList();
    }else{
      renderList();
      if(initialListRefreshPending){
        initialListRefreshPending=false;
        void loadList({silent:true});
      }
    }
  }

  updateScopeButtons();
  updateStatusTrigger();
  renderList();
  requestAnimationFrame(()=>{
    boardFeedback.sync();
    detailFeedback.sync();
  });

  return {
    element,
    show,
    hasUnsavedChanges,
    discardChanges,
    snapshot(){
      return {
        listScrollTop:boardViewport.scrollTop,
        detailScrollTop:detailViewport.scrollTop
      };
    },
    restore(snapshot={}){
      const apply=()=>{
        boardViewport.scrollTop=snapshot.listScrollTop??0;
        detailViewport.scrollTop=snapshot.detailScrollTop??0;
        boardFeedback.sync();
        detailFeedback.sync();
      };
      apply();
      requestAnimationFrame(()=>requestAnimationFrame(apply));
    },
    hide(){
      close(true);
      activeConfirmation?.close({immediate:true,restoreFocus:false});
      activeConfirmation=null;
      destroyListSkeletons();
      destroyDetailSkeleton();
      detailAlignmentObserver?.disconnect();
      detailAlignmentObserver=null;
      element.hidden=true;
    },
    ticketTitle(id){
      const ticket=ticketFor(id);
      if(ticket?.title)return ticket.title;
      if(liveMode&&state.detailTicketId===id&&state.detailStatus==="error"){
        return "Ticket unavailable";
      }
      return "";
    }
  };
}
