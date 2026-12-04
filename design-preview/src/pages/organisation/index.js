import {createTextElement as text} from "../../foundations/dom.js";
import {formatAbsoluteTime,formatRelativeTime} from "../../foundations/time.js";
import {createPageHeader} from "../../components/page-header.js";
import {createStandardButton} from "../../components/controls.js";
import {
  assetURL,
  createMaskedIcon,
  opaqueMaskURL,
} from "../../components/icons.js";
import {createSearchField} from "../../components/search-surface.js";
import {createScrollFeedback} from "../../components/scroll-feedback.js";
import {createAvatar} from "../../components/avatar.js";
import {createSkeleton} from "../../components/skeleton.js";
import {createMapboxStaticMap} from "../../components/mapbox-static-map.js";
import {bindDisclosure} from "../../components/disclosure.js";
import {createSelectControl} from "../../components/select-control.js";
import {
  createDialogTitleIcon,
  createModalDialog,
} from "../../components/modal-dialog.js";
import {createConfirmDialog} from "../../components/confirm-dialog.js";
import {menuList,mountMenu,menuRow} from "../../components/menu-popover.js";
import {motionDuration,motionEasing,reducedMotion} from "../../foundations/motion.js";
import {
  animateSettingsPageEnter,
  animateSettingsPageTransition,
} from "../../components/settings-page-transition.js";

const GENDERS=Object.freeze([
  {value:"1",label:"Mr."},
  {value:"2",label:"Mrs."},
  {value:"0",label:"Mx."},
]);

function genderPrefix(value){
  return GENDERS.find(option=>option.value===String(value??""))?.label||"";
}

function displayPersonName(person){
  const name=String(person?.name||"").trim();
  if(/^(?:mr|mrs|ms|mx)\.?\s/i.test(name))return name;
  const prefix=genderPrefix(person?.gender);
  return prefix?`${prefix} ${name}`:name;
}

function sortByAccountPriority(rows,currentUserId){
  const rank=person=>{
    if(Array.isArray(person?.roleNames)&&person.roleNames.includes("ADMIN"))return 0;
    if(String(person?.id||"")===String(currentUserId||""))return 1;
    return person?.active?2:3;
  };
  return [...rows].sort((left,right)=>rank(left)-rank(right));
}

export function mergeCurrentUserRow(rows,updated){
  const userId=String(updated?.userId||updated?.id||"");
  if(!userId)return rows;
  return rows.map(row=>{
    if(String(row?.id||"")!==userId)return row;
    const next={
      ...row,
      name:updated.name??row.name,
      gender:updated.sex??updated.gender??row.gender,
      avatar:updated.avatar??row.avatar,
    };
    if(Object.hasOwn(updated,"position")){
      next.position=String(updated.position||"").trim()||null;
    }
    if(Object.hasOwn(updated,"mobile")){
      next.mobile=String(updated.mobile||"").trim()||null;
    }
    return Object.freeze(next);
  });
}

function initials(value,length=2){
  return String(value||"?")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0,length)
    .map(part=>part[0])
    .join("")
    .toUpperCase()||"?";
}

function normalizeSearch(value){
  return String(value||"").trim().replace(/\s+/g," ").toLocaleLowerCase("en");
}

function countCompanies(node){
  if(!node)return 0;
  return 1+node.children.reduce((total,child)=>total+countCompanies(child),0);
}

function findCompanyNode(node,id){
  if(!node)return null;
  if(node.id===id)return node;
  for(const child of node.children){
    const match=findCompanyNode(child,id);
    if(match)return match;
  }
  return null;
}

function filterCompanyTree(node,query){
  if(!node)return null;
  if(node.name.toLocaleLowerCase("en").includes(query)){
    return node;
  }
  const children=node.children
    .map(child=>filterCompanyTree(child,query))
    .filter(Boolean);
  return children.length?{...node,children}:null;
}

function companyCreatedLabel(value){
  if(!value)return "--";
  return formatAbsoluteTime(Number(value));
}

function companyCreatedRelativeLabel(value){
  if(!value)return "--";
  return `Created ${formatRelativeTime(Number(value))}`;
}

function companyWebsiteError(value){
  const normalized=String(value||"").trim();
  if(!normalized)return "";
  if(/\s/.test(normalized))return "Enter a valid website URL.";
  if(/^[a-z][a-z\d+.-]*:/i.test(normalized)&&!/^https?:\/\//i.test(normalized)){
    return "Enter a valid website URL.";
  }
  try{
    const parsed=new URL(/^https?:\/\//i.test(normalized)?normalized:`https://${normalized}`);
    const validProtocol=parsed.protocol==="http:"||parsed.protocol==="https:";
    const validHost=parsed.hostname==="localhost"||parsed.hostname.includes(".");
    return validProtocol&&validHost&&!parsed.username&&!parsed.password
      ?""
      :"Enter a valid website URL.";
  }catch{
    return "Enter a valid website URL.";
  }
}

function copyAddress(address,toast){
  if(!address){
    toast?.("No company address is available.");
    return;
  }
  const finish=(copied)=>{
    toast?.(copied?"Company address copied":"Could not copy company address");
  };
  if(navigator.clipboard?.writeText){
    navigator.clipboard.writeText(address).then(()=>finish(true),()=>fallbackCopy(address,finish));
    return;
  }
  fallbackCopy(address,finish);
}

function fallbackCopy(value,callback){
  const field=document.createElement("textarea");
  field.value=value;
  field.setAttribute("readonly","");
  field.style.cssText="position:fixed;left:-9999px;top:0;opacity:0";
  document.body.append(field);
  field.select();
  let copied=false;
  try{
    copied=document.execCommand("copy");
  }catch{
    copied=false;
  }
  field.remove();
  callback(copied);
}

async function copyPlainText(value){
  try{
    if(navigator.clipboard?.writeText){
      await navigator.clipboard.writeText(value);
      return true;
    }
  }catch{}
  return new Promise(resolve=>fallbackCopy(value,resolve));
}

async function copyLabelledValue(value,label,toast){
  const normalized=String(value||"").trim();
  if(!normalized){
    toast?.(`No ${label.toLocaleLowerCase("en")} is available.`);
    return;
  }
  const copied=await copyPlainText(normalized);
  toast?.(copied?`${label} copied`:`Could not copy ${label.toLocaleLowerCase("en")}`);
}

function companyMark(company,{size=56,className=""}={}){
  const mark=text("span",["organisation-company-mark",className].filter(Boolean).join(" "));
  mark.style.setProperty("--organisation-mark-size",`${size}px`);
  const fallback=text("span","organisation-company-mark-fallback",initials(company?.name||company?.companyName||"?"));
  mark.append(fallback);
  if(company?.avatar){
    const image=document.createElement("img");
    image.className="organisation-company-mark-image";
    image.alt="";
    image.decoding="async";
    image.onload=()=>mark.dataset.hasImage="";
    image.onerror=()=>image.remove();
    image.src=company.avatar;
    mark.append(image);
  }
  return mark;
}

function highlightName(name,query){
  const copy=text("span","organisation-tree-name");
  const source=String(name||"");
  const normalizedQuery=normalizeSearch(query);
  if(!normalizedQuery){
    copy.textContent=source;
    return copy;
  }
  const lower=source.toLocaleLowerCase("en");
  let cursor=0;
  let found=lower.indexOf(normalizedQuery,cursor);
  while(found>=0){
    if(found>cursor)copy.append(document.createTextNode(source.slice(cursor,found)));
    const match=text("mark","",source.slice(found,found+normalizedQuery.length));
    copy.append(match);
    cursor=found+normalizedQuery.length;
    found=lower.indexOf(normalizedQuery,cursor);
  }
  if(cursor<source.length)copy.append(document.createTextNode(source.slice(cursor)));
  return copy;
}

function createInfoMetric(label,value,{iconFile="",iconURL="",className="",onCopy=null,onOpen=null,title=""}={}){
  const metric=text("div",["organisation-metric",className].filter(Boolean).join(" "));
  const displayValue=String(value??"").trim()||"--";
  metric.setAttribute("aria-label",`${label}: ${displayValue}`);
  const resolvedIconURL=iconURL||(iconFile?opaqueMaskURL(iconFile):"");
  if(resolvedIconURL){
    metric.append(createMaskedIcon(resolvedIconURL,"organisation-metric-icon"));
  }
  const copy=text("span","organisation-metric-copy");
  const actionable=onCopy||onOpen;
  const valueNode=actionable&&displayValue!=="--"
    ?text(
      "button",
      [
        "organisation-metric-value",
        "organisation-metric-action",
        onCopy?"is-copy":"is-link"
      ].join(" "),
      displayValue,
      "Subheadline/Emphasized"
    )
    :text("strong","organisation-metric-value",value||"--","Subheadline/Emphasized");
  if(onCopy&&displayValue!=="--"){
    valueNode.type="button";
    valueNode.title=`Copy ${label.toLocaleLowerCase("en")}`;
    valueNode.addEventListener("click",()=>onCopy(displayValue));
  }else if(onOpen&&displayValue!=="--"){
    valueNode.type="button";
    valueNode.title=`Open ${label.toLocaleLowerCase("en")}`;
    valueNode.addEventListener("click",()=>onOpen(displayValue));
  }
  if(title)valueNode.title=title;
  copy.append(valueNode);
  metric.append(copy);
  return metric;
}

function createDialogField({
  label,
  value="",
  type="text",
  maxLength=160,
  disabled=false,
  required=false
}={}){
  const group=text("label","plants-device-field organisation-dialog-field");
  const surface=text("span","plants-device-field-control wd-edit-field wd-edit-field--adaptive organisation-dialog-field-surface");
  const input=document.createElement("input");
  input.type=type;
  input.className="plants-device-input";
  input.value=String(value??"");
  input.placeholder=label;
  input.maxLength=maxLength;
  input.disabled=disabled;
  input.required=required;
  input.autocomplete="off";
  input.setAttribute("aria-label",label);
  if(required)input.setAttribute("aria-required","true");
  const error=text("span","plants-device-form-error organisation-dialog-field-error");
  error.hidden=true;
  surface.append(input);
  const labelNode=text("span","plants-device-field-label organisation-dialog-field-label",label,"Footnote/Regular");
  if(required){
    const requiredMark=text("span","organisation-required-mark","*","Footnote/Regular");
    requiredMark.setAttribute("aria-hidden","true");
    labelNode.append(requiredMark);
  }
  group.append(labelNode,surface,error);
  return {
    group,
    surface,
    input,
    error,
    setError(message=""){
      const invalid=Boolean(message);
      surface.classList.toggle("is-invalid",invalid);
      input.setAttribute("aria-invalid",String(invalid));
      error.textContent=message;
      error.hidden=!invalid;
    }
  };
}

export function createOrganisationPage({
  glass,
  repository,
  mode="teams",
  close=()=>{},
  onEditCurrentUser=null,
  toast=()=>{},
  registerPanel=()=>{},
  toggle=()=>{},
  onOpenPlant=()=>{},
  onOpenCompany=()=>{},
  onAccessChange=()=>{},
  onModifyCurrentPassword=null,
}){
  const ownCompanyView=mode==="current"||mode==="own";
  const pageLabel=ownCompanyView?"Wattsonic Technology":"Your teams";
  const element=text("section","organisation-view");
  element.classList.toggle("is-own-company",ownCompanyView);
  element.id=ownCompanyView?"own-company-view":"organisation-view";
  const inner=text("div","organisation-inner");
  const header=createPageHeader({
    breadcrumb:[{label:pageLabel,current:true}],
    className:"organisation-header"
  });
  const scrollHost=text("div","organisation-scroll-host");
  const viewport=text("div","organisation-scroll");
  const content=text("div","organisation-content");
  const treePanel=text("aside","organisation-tree-panel");
  const treeTop=text("div","organisation-tree-top");
  const treeHeading=text("div","organisation-tree-heading");
  const treeHeadingCopy=text("span","organisation-tree-heading-copy");
  treeHeadingCopy.append(
    text("strong","organisation-tree-heading-title","Companies","Footnote/Emphasized"),
    text("span","organisation-tree-heading-count","Loading…","Caption1/Regular")
  );
  treeHeading.append(treeHeadingCopy);
  const search=createSearchField({
    glass,
    size:"compact",
    scalable:true,
    role:"searchbox",
    placeholder:"Search companies",
    label:"Search companies",
    className:"organisation-company-search"
  });
  const treeScrollHost=text("div","organisation-tree-scroll-host");
  const treeViewport=text("div","organisation-tree-scroll");
  const treeList=text("div","organisation-tree-list");
  treeList.setAttribute("role","tree");
  treeList.setAttribute("aria-label","Team company hierarchy");
  treeViewport.append(treeList);
  treeScrollHost.append(treeViewport);
  treeTop.append(treeHeading,search.field);
  treePanel.append(treeTop,treeScrollHost);
  const detail=text("main","organisation-detail");
  detail.setAttribute("aria-label","Organisation details");
  detail.hidden=!ownCompanyView;
  const detailScrollHost=text("div","organisation-detail-scroll-host");
  const detailViewport=text("div","organisation-detail-scroll");
  detailScrollHost.append(detailViewport);
  detail.append(detailScrollHost);
  treePanel.hidden=ownCompanyView;
  content.classList.toggle("is-unselected",!ownCompanyView);
  content.classList.toggle("is-own-company",ownCompanyView);
  content.append(treePanel,detail);
  viewport.append(content);
  scrollHost.append(viewport);
  inner.append(header.element,scrollHost);
  element.append(inner);

  const treeScroll=createScrollFeedback({
    host:treeScrollHost,
    viewport:treeViewport,
    content:treeList,
    elastic:false,
    visibility:"always",
    railGutter:4,
    topFade:24,
    bottomInset:0
  });
  const pageScroll=createScrollFeedback({
    host:scrollHost,
    viewport,
    content,
    elastic:false,
    visibility:"always",
    bottomInset:10
  });
  const detailScroll=ownCompanyView
    ?{sync(){},destroy(){}}
    :createScrollFeedback({
      host:scrollHost,
      viewport:detailViewport,
      elastic:false,
      visibility:"always",
      bottomInset:10
    });
  detailScroll.element?.classList.add("organisation-detail-scroll-feedback");

  let loaded=false;
  let loading=false;
  let visible=false;
  let destroyed=false;
  let tree=null;
  let selectedId="";
  let query="";
  let expandedIds=new Set();
  let company=null;
  let users=[];
  let visitors=[];
  let teamError=null;
  let visitorError=null;
  let access=null;
  let selectionGeneration=0;
  let pendingRestore=null;
  let pendingRouteCompanyId="";
  let mapHandle=null;
  let mapPin=null;
  let treeSkeleton=null;
  let detailSkeleton=null;
  let pendingScrollTop=0;
  let detailViewTransition=null;
  let detailViewTransitionGeneration=0;
  let actionGlassObserver=null;
  const observedActionButtons=new Set();
  const mountedActionButtons=new Set();

  function resetActionSurfaces(){
    actionGlassObserver?.disconnect();
    actionGlassObserver=null;
    for(const button of mountedActionButtons)glass.removeSurface(button);
    mountedActionButtons.clear();
    observedActionButtons.clear();
  }

  function observeActionButton(button){
    if(!glass)return;
    observedActionButtons.add(button);
    if(typeof IntersectionObserver!=="function"){
      glass.addSurface({host:button,radius:18});
      mountedActionButtons.add(button);
      return;
    }
    if(!actionGlassObserver){
      actionGlassObserver=new IntersectionObserver(entries=>{
        for(const entry of entries){
          const target=entry.target;
          if(entry.isIntersecting&&!mountedActionButtons.has(target)){
            glass.addSurface({host:target,radius:18});
            mountedActionButtons.add(target);
          }else if(!entry.isIntersecting&&mountedActionButtons.has(target)){
            glass.removeSurface(target);
            mountedActionButtons.delete(target);
          }
        }
      },{root:viewport,rootMargin:"120px 0px"});
    }
    actionGlassObserver.observe(button);
  }

  function bindRowActionGlass(row,button){
    if(!glass)return;
    const mount=()=>{
      if(mountedActionButtons.has(button))return;
      glass.addSurface({host:button,radius:18});
      mountedActionButtons.add(button);
    };
    const unmount=()=>{
      if(row.matches(":focus-within"))return;
      if(!mountedActionButtons.has(button))return;
      glass.removeSurface(button);
      mountedActionButtons.delete(button);
    };
    row.addEventListener("pointerenter",mount);
    row.addEventListener("pointerleave",unmount);
    row.addEventListener("focusin",mount);
    row.addEventListener("focusout",event=>{
      if(!row.contains(event.relatedTarget))unmount();
    });
  }

  function renderTreeSkeleton(message="Loading companies"){
    treeSkeleton?.settle?.(true);
    treeList.replaceChildren();
    treeList.setAttribute("aria-busy","true");
    const label=text("p","organisation-tree-loading",message,"Footnote/Regular");
    treeList.append(label);
    treeSkeleton=createSkeleton({host:treeList,profile:"organisation-tree",delay:140});
  }

  function renderDetailSkeleton(message="Loading company"){
    detailSkeleton?.settle?.(true);
    detail.hidden=false;
    detail.setAttribute("aria-busy","true");
    const placeholder=text("div","organisation-detail-skeleton");
    placeholder.append(text("p","organisation-detail-loading",message,"Footnote/Regular"));
    detailViewport.replaceChildren(placeholder);
    detailSkeleton=createSkeleton({host:placeholder,profile:"organisation",delay:140});
  }

  function settleLoadingStates(){
    treeSkeleton?.settle?.();
    detailSkeleton?.settle?.();
    treeSkeleton=null;
    detailSkeleton=null;
    treeList.removeAttribute("aria-busy");
    detail.removeAttribute("aria-busy");
  }

  function cancelDetailViewTransition(){
    detailViewTransitionGeneration++;
    const pending=detailViewTransition;
    pending?.finish?.();
    pending?.cleanup?.();
    detailViewTransition=null;
  }

  function animateDetailEnter(page){
    cancelDetailViewTransition();
    const generation=detailViewTransitionGeneration;
    const transition=animateSettingsPageEnter(page);
    if(!transition)return;
    detailViewTransition=transition;
    transition.animation.finished.catch(()=>{}).finally(()=>{
      if(generation!==detailViewTransitionGeneration)return;
      transition.finish();
      if(detailViewTransition===transition)detailViewTransition=null;
    });
  }

  function animateDetailSwitch(page,outgoingPage,cleanup=()=>{}){
    cancelDetailViewTransition();
    const generation=detailViewTransitionGeneration;
    const transition=animateSettingsPageTransition({
      page,
      outgoingPage,
      titleLayer:null,
      incomingTitle:null,
      outgoingTitle:null
    });
    if(!transition){
      outgoingPage.remove();
      page.style.removeProperty("opacity");
      page.style.removeProperty("will-change");
      cleanup();
      return;
    }
    detailViewTransition=transition;
    detailViewTransition.cleanup=cleanup;
    Promise.all(
      transition.animations.map(animation=>animation.finished.catch(()=>{}))
    ).then(()=>{
      if(generation!==detailViewTransitionGeneration)return;
      transition.finish();
      cleanup();
      if(detailViewTransition===transition)detailViewTransition=null;
    });
  }

  function visibleForest(){
    if(!tree)return null;
    const normalized=normalizeSearch(query);
    const companies=tree.children||[];
    if(!normalized)return companies;
    return companies
      .map(node=>filterCompanyTree(node,normalized))
      .filter(Boolean);
  }

  function flattenTree(node,level=1,result=[]){
    if(!node)return result;
    result.push({node,level});
    const searching=Boolean(normalizeSearch(query));
    if(node.children.length&&(searching||expandedIds.has(node.id))){
      for(const child of node.children)flattenTree(child,level+1,result);
    }
    return result;
  }

  function selectCompany(id,{focus=false}={}){
    if(!id)return;
    const selectedNode=findCompanyNode(tree,id);
    const shouldExpand=Boolean(selectedNode?.children?.length&&!expandedIds.has(id));
    if(id===selectedId&&company){
      if(shouldExpand){
        expandedIds.add(id);
        renderTree();
        if(focus){
          treeList.querySelector(`.organisation-tree-row[data-company-id="${CSS.escape(id)}"]`)?.focus();
        }
      }
      return;
    }
    selectedId=id;
    if(shouldExpand)expandedIds.add(id);
    renderTree();
    setDetailVisible(true,{animate:true});
    void loadCompanyDetails(id).then(()=>{
      if(focus)treeList.querySelector(`.organisation-tree-row[data-company-id="${CSS.escape(id)}"]`)?.focus();
    });
  }

  function expandCompanyPath(node,id){
    if(!node)return false;
    if(node.id===id)return true;
    for(const child of node.children||[]){
      if(!expandCompanyPath(child,id))continue;
      if(node.id!==tree?.id)expandedIds.add(node.id);
      return true;
    }
    return false;
  }

  function openSuperiorCompany(companyId){
    if(!companyId)return;
    if(ownCompanyView)onOpenCompany(companyId);
    else selectCompany(companyId);
  }

  function toggleCompany(id){
    if(!id)return;
    if(expandedIds.has(id))expandedIds.delete(id);
    else expandedIds.add(id);
    renderTree();
  }

  function renderTree(){
    const filtered=visibleForest();
    if(!filtered){
      treeList.replaceChildren(text("p","organisation-tree-empty","No companies available.","Footnote/Regular"));
      return;
    }
    const total=(tree?.children||[]).reduce(
      (sum,node)=>sum+countCompanies(node),
      0
    );
    if(!filtered.length){
      treeList.replaceChildren(text("p","organisation-tree-empty","No companies found.","Footnote/Regular"));
      treeHeading.querySelector(".organisation-tree-heading-count").textContent=`0 of ${total}`;
      return;
    }
    const rows=filtered.flatMap(node=>flattenTree(node));
    const normalizedQuery=normalizeSearch(query);
    treeHeading.querySelector(".organisation-tree-heading-count").textContent=
      normalizedQuery
        ?`${rows.filter(row=>row.node.name.toLocaleLowerCase("en").includes(normalizedQuery)).length} of ${total}`
        :String(total);
    const nodes=rows.map(({node,level},index)=>{
      const row=text("div","organisation-tree-row");
      row.dataset.companyId=node.id;
      row.dataset.level=String(level);
      row.style.setProperty("--organisation-tree-level",String(level));
      row.dataset.selected=String(node.id===selectedId);
      row.title=node.name;
      row.setAttribute("role","treeitem");
      row.setAttribute("aria-level",String(level));
      row.setAttribute("aria-selected",String(node.id===selectedId));
      row.tabIndex=node.id===selectedId||(!selectedId&&index===0)?0:-1;
      if(node.children.length){
        row.setAttribute("aria-expanded",String(
          Boolean(normalizeSearch(query))||expandedIds.has(node.id)
        ));
      }
      const toggleButton=text("button","organisation-tree-toggle wd-control-state");
      toggleButton.type="button";
      toggleButton.tabIndex=-1;
      toggleButton.setAttribute(
        "aria-label",
        `${expandedIds.has(node.id)?"Collapse":"Expand"} ${node.name}`
      );
      if(node.children.length){
        toggleButton.append(createMaskedIcon(
          opaqueMaskURL("asset-14.svg"),
          "organisation-tree-chevron"
        ));
      }
      const identity=text("span","organisation-tree-identity");
      identity.append(
        companyMark(node,{size:24,className:"is-tree"}),
        highlightName(node.name,query)
      );
      row.append(toggleButton,identity);
      return row;
    });
    treeList.replaceChildren(...nodes);
    treeScroll.sync();
  }

  function focusRelativeTreeRow(row,delta){
    const rows=[...treeList.querySelectorAll(".organisation-tree-row")];
    const index=rows.indexOf(row);
    const next=rows[Math.max(0,Math.min(rows.length-1,index+delta))];
    if(!next)return;
    for(const item of rows)item.tabIndex=item===next?0:-1;
    next.focus({preventScroll:true});
    next.scrollIntoView({block:"nearest"});
  }

  treeList.addEventListener("click",event=>{
    const row=event.target.closest(".organisation-tree-row");
    if(!row)return;
    const id=row.dataset.companyId;
    if(event.target.closest(".organisation-tree-toggle")){
      event.preventDefault();
      toggleCompany(id);
      return;
    }
    selectCompany(id);
  });

  treeList.addEventListener("keydown",event=>{
    const row=event.target.closest(".organisation-tree-row");
    if(!row)return;
    const id=row.dataset.companyId;
    if(event.key==="ArrowDown"){
      event.preventDefault();
      focusRelativeTreeRow(row,1);
    }else if(event.key==="ArrowUp"){
      event.preventDefault();
      focusRelativeTreeRow(row,-1);
    }else if(event.key==="ArrowRight"){
      event.preventDefault();
      if(!expandedIds.has(id)){
        expandedIds.add(id);
        renderTree();
        treeList.querySelector(`.organisation-tree-row[data-company-id="${CSS.escape(id)}"]`)?.focus();
      }else{
        focusRelativeTreeRow(row,1);
      }
    }else if(event.key==="ArrowLeft"){
      event.preventDefault();
      if(expandedIds.has(id)){
        expandedIds.delete(id);
        renderTree();
        treeList.querySelector(`.organisation-tree-row[data-company-id="${CSS.escape(id)}"]`)?.focus();
      }else{
        const level=Number(row.dataset.level)||1;
        const rows=[...treeList.querySelectorAll(".organisation-tree-row")];
        const parent=[...rows.slice(0,rows.indexOf(row))]
          .reverse()
          .find(item=>Number(item.dataset.level)===level-1);
        parent?.focus();
      }
    }else if(event.key==="Enter"||event.key===" "){
      event.preventDefault();
      selectCompany(id,{focus:true});
    }
  });

  search.input.addEventListener("input",()=>{
    query=search.input.value;
    renderTree();
  });

  function setDetailVisible(isVisible,{animate=false}={}){
    if(ownCompanyView){
      detail.hidden=!isVisible;
      return;
    }
    const wasVisible=!detail.hidden;
    const previousRect=content.getBoundingClientRect();
    detail.hidden=!isVisible;
    content.classList.toggle("is-unselected",!isVisible);
    content.classList.toggle("is-detail-visible",isVisible);
    element.classList.toggle("is-showing-detail",isVisible);
    treePanel.classList.toggle("is-detail-hidden",!isVisible);
    if(
      !animate||
      !isVisible||
      wasVisible||
      window.innerWidth<1360||
      reducedMotion()
    )return;
    const nextRect=content.getBoundingClientRect();
    const width=nextRect.width;
    const treeWidth=Math.min(width,treePanel.getBoundingClientRect().width);
    const detailWidth=Math.min(800,Math.max(0,width-treeWidth));
    const gapWidth=Math.max(0,width-treeWidth-detailWidth)/2;
    const shift=previousRect.left-nextRect.left;
    content.style.gridTemplateColumns=`${previousRect.width}px 0px 0px 0px`;
    content.style.transform=`translate3d(${shift}px,0,0)`;
    content.style.transformOrigin="top left";
    const animation=content.animate(
      [
        {
          gridTemplateColumns:`${previousRect.width}px 0px 0px 0px`,
          transform:`translate3d(${shift}px,0,0)`
        },
        {
          gridTemplateColumns:`${treeWidth}px ${gapWidth}px ${detailWidth}px ${gapWidth}px`,
          transform:"translate3d(0,0,0)"
        }
      ],
      {
        duration:motionDuration("--wd-motion-view-switch"),
        easing:motionEasing("--wd-ease-view-switch")
      }
    );
    animation.finished.catch(()=>{}).finally(()=>{
      content.style.removeProperty("grid-template-columns");
      content.style.removeProperty("transform");
      content.style.removeProperty("transform-origin");
      pageScroll.sync();
      treeScroll.sync();
      detailScroll.sync();
    });
  }

  async function refreshSelectedCompany() {
    const latest = ownCompanyView
      ? await repository.getCurrentCompany()
      : await repository.getCompany(selectedId);
    if (!latest?.id || latest.id !== selectedId) return null;
    company = latest;
    renderDetail();
    return latest;
  }

  function openCompanyEditDialog(selectedCompany) {
    const content = text("div", "organisation-dialog");
    const form = text("form", "plants-device-dialog-form organisation-dialog-form");
    form.noValidate = true;
    const body = text("div", "plants-device-dialog-body organisation-dialog-body");
    let avatarValue = selectedCompany.avatar || "";
    const logoRow = text("div", "organisation-dialog-logo-row");
    const logoMount = text("div", "organisation-dialog-logo-mount");
    const logoCopy = text("div", "organisation-dialog-logo-copy");
    const uploadInput = document.createElement("input");
    uploadInput.type = "file";
    uploadInput.accept = "image/jpeg,image/png";
    uploadInput.hidden = true;
    const upload = createStandardButton({
      label: avatarValue ? "Change logo" : "Upload logo"
    });
    upload.type = "button";
    const renderLogo = companyName => {
      logoMount.replaceChildren(companyMark(
        {
          name: String(companyName || selectedCompany.name || ""),
          avatar: avatarValue
        },
        {size:72, className:"organisation-dialog-logo"}
      ));
    };
    renderLogo(selectedCompany.name);
    logoCopy.append(
      upload,
      uploadInput
    );
    logoRow.append(logoMount,logoCopy);
    const name = createDialogField({
      label: "Company name",
      value: selectedCompany.name,
      maxLength: 128,
      required: true
    });
    const website = createDialogField({
      label: "Website",
      value: selectedCompany.website || "",
      maxLength: 200
    });
    const address = createDialogField({
      label: "Address",
      value: selectedCompany.address || "",
      maxLength: 300,
      required: true
    });
    const error = text("p", "organisation-dialog-error");
    error.hidden = true;
    error.setAttribute("role", "alert");
    const actions = text("div", "wd-dialog-actions organisation-dialog-actions");
    const cancel = createStandardButton({label: "Cancel"});
    const save = createStandardButton({label: "Save changes", variant: "primary"});
    save.type = "submit";
    actions.append(cancel, save);
    body.append(logoRow,name.group, website.group, address.group, error);
    form.append(body, actions);
    content.append(form);
    const modal = createModalDialog({
      glass,
      title: "Edit company information",
      titleIcon: createDialogTitleIcon(opaqueMaskURL("organisation.svg")),
      content,
      className: "organisation-company-edit-dialog plants-device-dialog--form",
      closeOnBackdrop: false
    });
    modal.registerSurface(cancel, 18);
    modal.registerSurface(save, 18);
    modal.registerSurface(upload,18);
    cancel.addEventListener("click", () => modal.close());
    upload.addEventListener("click",()=>uploadInput.click());
    name.input.addEventListener("input",()=>{
      if(!avatarValue)renderLogo(name.input.value);
    });
    const validateWebsite=()=>{
      const message=companyWebsiteError(website.input.value);
      website.setError(message);
      return !message;
    };
    website.input.addEventListener("blur",validateWebsite);
    website.input.addEventListener("input",validateWebsite);
    uploadInput.addEventListener("change",async()=>{
      const file=uploadInput.files?.[0];
      if(!file)return;
      error.hidden=true;
      upload.disabled=true;
      const label=upload.querySelector(".wd-control-label");
      upload.setAttribute("aria-label","Uploading…");
      upload.title="Uploading…";
      if(label)label.textContent="Uploading…";
      try{
        if(typeof repository.uploadAvatar!=="function"){
          throw new Error("Company logo upload is not available.");
        }
        const url=await repository.uploadAvatar(file);
        if(!url)throw new Error("Company logo upload returned no image URL.");
        avatarValue=url;
        renderLogo(name.input.value);
        if(label)label.textContent="Change logo";
        upload.setAttribute("aria-label","Change logo");
        upload.title="Change logo";
        toast("Company logo uploaded.");
      }catch(uploadError){
        error.textContent=uploadError?.message||"Company logo could not be uploaded.";
        error.hidden=false;
      }finally{
        uploadInput.value="";
        upload.disabled=false;
        if(label&&label.textContent==="Uploading…"){
          label.textContent=avatarValue?"Change logo":"Upload logo";
          upload.setAttribute("aria-label",label.textContent);
          upload.title=label.textContent;
        }
      }
    });
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const companyName = name.input.value.trim();
      const websiteValue = website.input.value.trim();
      const addressValue = address.input.value.trim();
      name.setError(companyName ? "" : "Company name is required.");
      const websiteValid=validateWebsite();
      address.setError(addressValue ? "" : "Address is required.");
      if (companyName === "" || addressValue === "" || !websiteValid) return;
      save.disabled = true;
      error.hidden = true;
      try {
        await repository.updateCompany({
          companyId: selectedCompany.id,
          companyName,
          website: websiteValue,
          address: addressValue,
          region: selectedCompany.region,
          regionName: selectedCompany.regionName,
          avatar: avatarValue,
          longitude: selectedCompany.longitude,
          latitude: selectedCompany.latitude
        });
        company = Object.freeze({
          ...selectedCompany,
          name: companyName,
          website: websiteValue || null,
          address: addressValue,
          avatar: avatarValue
        });
        renderDetail();
        modal.close();
        toast("Company information updated.");
        void refreshSelectedCompany().catch(() => {});
      } catch (updateError) {
        error.textContent = updateError?.message || "Company information could not be updated.";
        error.hidden = false;
      } finally {
        save.disabled = false;
      }
    });
  }

  function canEditCompany(selectedCompany){
    if(!access?.canEditCompany||!selectedCompany)return false;
    const roles=new Set(access.roleNames||[]);
    return roles.has("ADMIN")||
      roles.has("MOREACTION")||
      String(access.companyId||"")!==String(selectedCompany.id||"");
  }

  function openUserEditDialog(user) {
    const content = text("div", "organisation-dialog");
    const form = text("form", "plants-device-dialog-form organisation-dialog-form");
    form.noValidate = true;
    const body = text("div", "plants-device-dialog-body organisation-dialog-body");
    const name = createDialogField({
      label: "Name",
      value: user.name,
      maxLength: 32,
      required: true
    });
    const email = createDialogField({
      label: "Email",
      value: user.email || "",
      maxLength: 64,
      type: "email",
      disabled: true
    });
    const position = createDialogField({
      label: "Position",
      value: user.position || "",
      maxLength: 40
    });
    const mobile = createDialogField({
      label: "Mobile",
      value: user.mobile || "",
      maxLength: 16,
      type: "tel"
    });
    const error = text("p", "organisation-dialog-error");
    error.hidden = true;
    error.setAttribute("role", "alert");
    const actions = text("div", "wd-dialog-actions organisation-dialog-actions");
    const cancel = createStandardButton({label: "Cancel"});
    const save = createStandardButton({label: "Save changes", variant: "primary"});
    save.type = "submit";
    actions.append(cancel, save);
    body.append(name.group, email.group, position.group, mobile.group, error);
    form.append(body, actions);
    content.append(form);
    const modal = createModalDialog({
      glass,
      title: "Edit account information",
      titleIcon: createDialogTitleIcon(opaqueMaskURL("user.svg")),
      content,
      className: "organisation-user-edit-dialog plants-device-dialog--form",
      closeOnBackdrop: false
    });
    modal.registerSurface(cancel, 18);
    modal.registerSurface(save, 18);
    cancel.addEventListener("click", () => modal.close());
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const nameValue = name.input.value.trim();
      name.setError(nameValue ? "" : "Name is required.");
      if (!nameValue) return;
      save.disabled = true;
      error.hidden = true;
      try {
        await repository.updateUser(user.id, {
          sex: user.gender ?? user.raw?.sex ?? 1,
          name: nameValue,
          email: user.email || "",
          position: position.input.value.trim(),
          mobile: mobile.input.value.trim()
        }, {current: user.id === access?.userId});
        users = users.map(item => item.id === user.id
          ? Object.freeze({
            ...item,
            name: nameValue,
            position: position.input.value.trim() || null,
            mobile: mobile.input.value.trim() || null,
            gender: user.gender
          })
          : item
        );
        if (user.id === access?.userId) onEditCurrentUser?.({
          ...user,
          name: nameValue,
          position: position.input.value.trim(),
          mobile: mobile.input.value.trim()
        });
        renderDetail();
        modal.close();
        toast("Account information updated.");
      } catch (updateError) {
        error.textContent = updateError?.message || "Account information could not be updated.";
        error.hidden = false;
      } finally {
        save.disabled = false;
      }
    });
  }

  function confirmPasswordReset(user) {
    createConfirmDialog({
      glass,
      title: "Reset password?",
      description: `${user.name || user.email}'s password will be reset to Watt4freedom!.`,
      confirmLabel: "Reset password",
      confirmVariant: "danger-solid",
      danger: true,
      icon: createMaskedIcon(
        assetURL("icons/account/modify-password.svg"),
        "plants-device-action-icon"
      ),
      onConfirm: () => void repository.resetUserPassword(user.id)
        .then(() => setTimeout(()=>openAccountCredentials(user),480))
        .catch(error => toast(error?.message || "Password could not be reset."))
    });
  }

  function openAccountCreatedSuccess(user){
    openAccountCredentials(user,{
      title:"Account created",
      description:"Copy and share these sign-in details with the new team member.",
      iconURL:assetURL("icons/account/add-user.svg")
    });
  }

  function openVisitorCreatedSuccess(user){
    openAccountCredentials(user,{
      title:"Visitor created",
      description:"Copy and share these sign-in details with the new visitor.",
      iconURL:opaqueMaskURL("user.svg")
    });
  }

  function openVisitorPasswordResetSuccess(user){
    openAccountCredentials(user,{
      title:"Visitor password reset",
      description:"Copy and share these sign-in details with the visitor.",
      iconURL:assetURL("icons/account/modify-password.svg")
    });
  }

  function openAccountCredentials(user,{
    title="Password reset successful",
    description="Copy and share these sign-in details with the account user.",
    iconURL=assetURL("icons/account/modify-password.svg")
  }={}){
    const content=text("div","site-v2-account-credentials");
    const body=text("div","site-v2-account-credentials-body");
    const details=text("dl","site-v2-account-credentials-list");
    const rows=[
      ["Account",displayPersonName(user)||user.email],
      ["Email",user.email||"--"],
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
      titleIcon:createDialogTitleIcon(iconURL),
      content,
      className:"site-v2-account-dialog site-v2-account-credentials-dialog",
      closeOnBackdrop:false
    });
    modal.registerSurface(copy,18);
    modal.registerSurface(done,18);
    copy.addEventListener("click",async()=>{
      const copied=await copyPlainText(rows.map(([label,value])=>`${label}: ${value}`).join("\n"));
      toast(copied?"Account details copied":"Could not copy account details");
    });
    done.addEventListener("click",()=>modal.close());
  }

  function confirmUserStatusChange(user) {
    const nextStatus = user.active ? 0 : 1;
    createConfirmDialog({
      glass,
      title: user.active ? "Disable account?" : "Recover account?",
      description: user.active
        ? `${user.name || user.email} will no longer be able to sign in.`
        : `${user.name || user.email} will regain access to this company.`,
      confirmLabel: user.active ? "Disable" : "Recover",
      confirmVariant: user.active ? "danger-solid" : "primary",
      danger: user.active,
      icon: createMaskedIcon(
        assetURL("icons/settings/reset-recovery.svg"),
        "plants-device-action-icon"
      ),
      onConfirm: () => void repository.setUserStatus(user.id, nextStatus)
        .then(async () => {
          await loadTeam(selectedId);
          toast(user.active ? "Account disabled." : "Account recovered.");
        })
        .catch(error => toast(error?.message || "Account status could not be updated."))
    });
  }

  function openUserPermissions(user){
    const content=text("div","site-v2-account-permissions organisation-permissions-dialog");
    const listHost=text("div","organisation-permission-scroll-host");
    const listViewport=text("div","organisation-permission-scroll");
    const list=text("div","site-v2-account-permission-list organisation-permission-list");
    listViewport.append(list);
    listHost.append(listViewport);
    const error=text("p","organisation-dialog-error");
    error.hidden=true;
    error.setAttribute("role","alert");
    const actions=text("div","wd-dialog-actions organisation-dialog-actions");
    const cancel=createStandardButton({label:"Cancel"});
    const save=createStandardButton({label:"Save access",variant:"primary"});
    save.disabled=true;
    actions.append(cancel,save);
    content.append(listHost,error,actions);
    const permissionScroll=createScrollFeedback({
      host:listHost,
      viewport:listViewport,
      content:list,
      railGutter:4,
      visibility:"always",
      bottomInset:8
    });
    const modal=createModalDialog({
      glass,
      title:"Manage access",
      titleIcon:createDialogTitleIcon(assetURL("inverter-settings/lock.svg")),
      content,
      className:"site-v2-account-dialog organisation-permissions-modal",
      closeOnBackdrop:false,
      onClose:()=>permissionScroll.destroy()
    });
    modal.registerSurface(cancel,18);
    modal.registerSurface(save,18);
    cancel.addEventListener("click",()=>modal.close());
    let rows=[];
    repository.getUserPermissions(user.id)
      .then(result=>{
        rows=(Array.isArray(result)?result:[]).map(row=>({...row}));
        list.replaceChildren(...rows.map(row=>{
          const button=text("button","site-v2-account-permission-row wd-control-state");
          button.type="button";
          button.setAttribute("aria-pressed",row.displayStatus===1?"true":"false");
          button.classList.toggle("is-granted",row.displayStatus===1);
          const main=text("span","site-v2-account-permission-main");
          if(row.icon){
            main.append(createMaskedIcon(
              row.icon,
              "site-v2-account-permission-icon organisation-permission-icon"
            ));
          }
          main.append(text("span","site-v2-account-permission-name",row.permitGroupName||"Access group","Footnote/Medium"));
          button.append(main,text("span","site-v2-account-permission-check"));
          button.addEventListener("click",()=>{
            row.displayStatus=row.displayStatus===1?0:1;
            button.setAttribute("aria-pressed",row.displayStatus===1?"true":"false");
            button.classList.toggle("is-granted",row.displayStatus===1);
          });
          return button;
        }));
        if(!rows.length)list.append(text("p","organisation-card-empty","No permission groups are available.","Footnote/Regular"));
        save.disabled=!rows.length;
        requestAnimationFrame(()=>permissionScroll.sync());
      })
      .catch(loadError=>{
        error.textContent=loadError?.message||"Access permissions could not be loaded.";
        error.hidden=false;
      });
    save.addEventListener("click",async()=>{
      save.disabled=true;
      error.hidden=true;
      try{
        await repository.updateUserPermissions(rows.map(row=>({
          userId:user.id,
          permitGroupId:row.permitGroupId,
          displayStatus:row.displayStatus
        })));
        modal.close();
        toast("Access permissions updated.");
      }catch(updateError){
        error.textContent=updateError?.message||"Access permissions could not be updated.";
        error.hidden=false;
        save.disabled=false;
      }
    });
  }

  function menuGlyph(file,className="organisation-account-menu-glyph"){
    return createMaskedIcon(assetURL(file),className);
  }

  function openUserActions(anchor,user){
    const isSelf=user.id===access?.userId;
    const actions=[];
    if(isSelf||access?.canEditUser){
      actions.push({
        label:isSelf?"Edit profile":"Edit account",
        icon:menuGlyph("icons/account/edit-profile.svg"),
        run:()=>isSelf&&onEditCurrentUser?onEditCurrentUser():openUserEditDialog(user)
      });
    }
    if(isSelf&&onModifyCurrentPassword){
      actions.push({
        label:"Modify password",
        icon:menuGlyph("icons/account/modify-password.svg"),
        run:onModifyCurrentPassword
      });
    }
    if(!isSelf&&access?.canManageAuthority){
      actions.push({
        label:"Manage access",
        icon:menuGlyph("icons/settings/operation-control.svg"),
        run:()=>openUserPermissions(user)
      });
    }
    if(!isSelf&&access?.canResetPassword){
      actions.push({
        label:"Reset password",
        icon:menuGlyph("icons/account/modify-password.svg"),
        run:()=>confirmPasswordReset(user)
      });
    }
    if(!isSelf&&access?.canControlUser){
      actions.push({
        label:user.active?"Disable account":"Recover account",
        icon:menuGlyph("icons/settings/reset-recovery.svg"),
        run:()=>confirmUserStatusChange(user)
      });
    }
    if(!actions.length)return;
    toggle(anchor,()=>{
      const panel=text("div","popover popover--menu organisation-account-menu");
      const list=menuList();
      for(const action of actions){
        const row=menuRow(action.label,{iconNode:action.icon,showCheck:false});
        row.addEventListener("click",()=>{
          close(true);
          action.run();
        });
        list.append(row);
      }
      mountMenu(panel,{label:`Actions for ${user.name}`,children:[list]});
      return registerPanel(panel,anchor,{
        label:`Actions for ${user.name}`,
        radius:24,
        width:210,
        align:"end"
      });
    });
  }

  function confirmVisitorPasswordReset(visitor){
    createConfirmDialog({
      glass,
      title:"Reset visitor password?",
      description:`${visitor.name||visitor.email}'s password will be reset to Watt4freedom!.`,
      confirmLabel:"Reset password",
      confirmVariant:"danger-solid",
      danger:true,
      icon:createMaskedIcon(
        assetURL("icons/account/modify-password.svg"),
        "plants-device-action-icon"
      ),
      onConfirm:()=>void repository.resetVisitorPassword(visitor.id)
        .then(()=>setTimeout(()=>openVisitorPasswordResetSuccess(visitor),480))
        .catch(error=>toast(error?.message||"Visitor password could not be reset."))
    });
  }

  function confirmVisitorStatusChange(visitor){
    const nextStatus=visitor.active?0:1;
    createConfirmDialog({
      glass,
      title:visitor.active?"Disable visitor?":"Recover visitor?",
      description:visitor.active
        ? `${visitor.name||visitor.email} will no longer be able to sign in.`
        : `${visitor.name||visitor.email} will regain access to assigned plants.`,
      confirmLabel:visitor.active?"Disable":"Recover",
      confirmVariant:visitor.active?"danger-solid":"primary",
      danger:visitor.active,
      icon:createMaskedIcon(
        assetURL("icons/settings/reset-recovery.svg"),
        "plants-device-action-icon"
      ),
      onConfirm:()=>void repository.setVisitorStatus(visitor.id,nextStatus)
        .then(async()=>{
          await loadVisitors(selectedId);
          toast(visitor.active?"Visitor disabled.":"Visitor recovered.");
        })
        .catch(error=>toast(error?.message||"Visitor status could not be updated."))
    });
  }

  function confirmVisitorDelete(visitor){
    createConfirmDialog({
      glass,
      title:"Delete visitor?",
      description:`${visitor.name||visitor.email} will be removed from this company.`,
      confirmLabel:"Delete visitor",
      confirmVariant:"danger-solid",
      danger:true,
      icon:createMaskedIcon(
        assetURL("plants/devices/actions/delete.svg"),
        "plants-device-action-icon"
      ),
      onConfirm:()=>void repository.deleteVisitor(visitor.id)
        .then(async()=>{
          await loadVisitors(selectedId);
          toast("Visitor deleted.");
        })
        .catch(error=>toast(error?.message||"Visitor could not be deleted."))
    });
  }

  function openVisitorActions(anchor,visitor){
    const actions=[];
    if(access?.canEditVisitor){
      actions.push({
        label:"Edit visitor",
        icon:menuGlyph("icons/account/edit-profile.svg"),
        run:()=>openEditVisitorDialog(visitor)
      });
    }
    if(access?.canResetVisitorPassword){
      actions.push({
        label:"Reset password",
        icon:menuGlyph("icons/account/modify-password.svg"),
        run:()=>confirmVisitorPasswordReset(visitor)
      });
    }
    if(access?.canControlVisitor){
      actions.push({
        label:visitor.active?"Disable visitor":"Recover visitor",
        icon:menuGlyph("icons/settings/reset-recovery.svg"),
        run:()=>confirmVisitorStatusChange(visitor)
      });
    }
    if(access?.canDeleteVisitor){
      actions.push({
        label:"Delete visitor",
        icon:menuGlyph("plants/devices/actions/delete.svg"),
        run:()=>confirmVisitorDelete(visitor)
      });
    }
    if(!actions.length)return;
    toggle(anchor,()=>{
      const panel=text("div","popover popover--menu organisation-account-menu");
      const list=menuList();
      for(const action of actions){
        const row=menuRow(action.label,{iconNode:action.icon,showCheck:false});
        if(action.label==="Delete visitor")row.classList.add("is-danger");
        row.addEventListener("click",()=>{
          close(true);
          action.run();
        });
        list.append(row);
      }
      mountMenu(panel,{label:`Actions for ${visitor.name}`,children:[list]});
      return registerPanel(panel,anchor,{
        label:`Actions for ${visitor.name}`,
        radius:24,
        width:210,
        align:"end"
      });
    });
  }

  function createMap(selectedCompany){
    if(!selectedCompany)return null;
    const address=selectedCompany.address||`${selectedCompany.regionName||""}`;
    mapPin=createStandardButton({
      label:`${selectedCompany.name} location`,
      iconOnly:true,
      className:"site-v2-map-pin"
    });
    const visual=text("span","site-v2-map-location-visual");
    visual.append(
      text("span","site-v2-map-ripple site-v2-map-ripple--one"),
      text("span","site-v2-map-ripple site-v2-map-ripple--two"),
      text("span","site-v2-map-pin-core")
    );
    mapPin.append(visual);
    mapPin.addEventListener("click",()=>copyAddress(address||selectedCompany.name,toast));
    glass.addSurface({host:mapPin,radius:18});
    const handle=createMapboxStaticMap({
      location:address,
      latitude:selectedCompany.latitude,
      longitude:selectedCompany.longitude,
      zoom:selectedCompany.longitude===null?5.8:11.4,
      showLocation:false,
      locationControl:mapPin,
      entityLabel:selectedCompany.name
    });
    return handle;
  }

  function createHero(selectedCompany,map){
    const hero=text("section","organisation-hero");
    hero.append(map.element);
    const intro=text("div","organisation-hero-copy");
    const actions=text("div","organisation-hero-actions");
    if(canEditCompany(selectedCompany)){
      const edit=createStandardButton({
        label:"Edit",
        className:"organisation-edit-button"
      });
      observeActionButton(edit);
      edit.addEventListener("click",()=>openCompanyEditDialog(selectedCompany));
      actions.append(edit);
    }
    const identity=text("div","organisation-hero-identity");
    const copy=text("div","organisation-hero-title-copy");
    const codeValue=String(selectedCompany.code||"").trim();
    const code=text(
      "button",
      "organisation-code wd-control-state",
      codeValue?`Company ID · ${codeValue}`:"Company ID not set",
      "Footnote/Regular"
    );
    code.type="button";
    code.disabled=!codeValue;
    if(codeValue){
      code.title="Copy Company ID";
      code.addEventListener("click",()=>copyLabelledValue(codeValue,"Company ID",toast));
    }
    copy.append(
      text("h1","organisation-title",selectedCompany.name,"Title2/Emphasized"),
      code
    );
    identity.append(companyMark(selectedCompany,{size:64}),copy);
    const metrics=text("div","organisation-metrics");
    metrics.append(
      createInfoMetric(
        "Total plants",
        `${selectedCompany.plantCount} ${selectedCompany.plantCount===1?"plant":"plants"}`,
        {
          iconURL:assetURL("asset-6.svg")
        }
      ),
      createInfoMetric("Superior company",selectedCompany.parentName||"--",{
        iconFile:"organisation.svg",
        onOpen:selectedCompany.parentId
          ?()=>openSuperiorCompany(selectedCompany.parentId)
          :null
      }),
      createInfoMetric(
        "End users",
        `${selectedCompany.ownerCount} ${selectedCompany.ownerCount===1?"end user":"end users"}`,
        {
          iconFile:"user.svg"
        }
      ),
      createInfoMetric("Website",selectedCompany.website||"--",{
        iconURL:assetURL("icons/settings/networking.svg"),
        onCopy:value=>copyLabelledValue(value,"Company website",toast)
      }),
      createInfoMetric(
        "Created",
        companyCreatedRelativeLabel(selectedCompany.createdAt),
        {
          iconFile:"imgBoldTimeCalendar.svg",
          title:companyCreatedLabel(selectedCompany.createdAt)
        }
      ),
      createInfoMetric(
        "Company address",
        selectedCompany.address||selectedCompany.regionName||"--",
        {
          iconURL:assetURL("plants/detail/location-solid.svg"),
          onCopy:value=>copyLabelledValue(value,"Company address",toast)
        }
      )
    );
    intro.append(identity,metrics);
    hero.append(actions,intro);
    return hero;
  }

  let cardSequence=0;

  function createDataCard({title,count,summary,className="",content=[],action=null}){
    const card=text("section",["organisation-data-card",className].filter(Boolean).join(" "));
    const cardId=`organisation-card-${++cardSequence}`;
    const heading=text("button","organisation-card-heading wd-control-state");
    heading.type="button";
    heading.setAttribute("aria-expanded","true");
    heading.setAttribute("aria-controls",`${cardId}-content`);
    const copy=text("div","organisation-card-heading-copy");
    const titleRow=text("span","organisation-card-title-row");
    const headingTitle=text("span","organisation-card-title",title,"Headline/Regular");
    headingTitle.setAttribute("role","heading");
    headingTitle.setAttribute("aria-level","2");
    const disclosure=createMaskedIcon(
      opaqueMaskURL("asset-14.svg"),
      "organisation-card-disclosure wd-disclosure-icon wd-disclosure-glyph"
    );
    titleRow.append(headingTitle,disclosure);
    copy.append(
      titleRow,
      text("span","organisation-card-subtitle",`${count} ${summary}`,"Footnote/Regular")
    );
    heading.append(copy);
    const body=text("div","organisation-card-body");
    body.id=`${cardId}-content`;
    body.append(...content);
    bindDisclosure(heading,body);
    card.append(heading);
    if(action)card.append(action);
    card.append(body);
    return card;
  }

  function createContactCopy(value,label,{hideWhenEmpty=false}={}){
    const normalized=String(value||"").trim();
    if(!normalized){
      return hideWhenEmpty
        ?null
        :text("span","organisation-contact-line","--","Footnote/Regular");
    }
    const copy=text("button","organisation-contact-line organisation-contact-copy",normalized,"Footnote/Regular");
    copy.type="button";
    copy.title=normalized;
    copy.setAttribute("aria-label",`Copy ${label}: ${normalized}`);
    copy.addEventListener("click",()=>copyLabelledValue(normalized,label,toast));
    return copy;
  }

  function createContact(value,mobile){
    const contact=text("div","organisation-contact");
    const email=createContactCopy(value,"Email");
    const phone=createContactCopy(mobile,"Phone number",{hideWhenEmpty:true});
    if(phone)contact.append(email,phone);
    else{
      contact.classList.add("is-single");
      contact.append(email);
    }
    return contact;
  }

  function bindTruncatedNameTooltip(nameNode){
    let panel=null;
    const closeTooltip=()=>{
      if(!panel)return;
      toggle(nameNode,()=>null);
      panel=null;
    };
    const openTooltip=()=>{
      if(panel?.isConnected)return;
      if(nameNode.scrollWidth<=nameNode.clientWidth)return;
      const tooltip=text(
        "div",
        "popover organisation-person-name-popover",
        nameNode.textContent,
        nameNode.dataset.typeStyle||"Subheadline/Regular"
      );
      const nameStyle=getComputedStyle(nameNode);
      for(const property of [
        "font-family","font-size","font-weight","font-style","font-stretch",
        "line-height","letter-spacing","font-variation-settings","font-optical-sizing"
      ]){
        tooltip.style.setProperty(property,nameStyle.getPropertyValue(property));
      }
      panel=toggle(nameNode,()=>registerPanel(tooltip,nameNode,{
        label:"Full name",
        radius:12,
        align:"start"
      }));
    };
    nameNode.addEventListener("pointerenter",openTooltip);
    nameNode.addEventListener("pointerleave",closeTooltip);
  }

  function createTeamRow(user){
    const row=text("div","organisation-person-row organisation-team-row");
    row.dataset.status=user.active?"active":"disabled";
    row.setAttribute("role","listitem");
    const identity=text("div","organisation-person-identity");
    identity.append(createAvatar(initials(user.name),{size:32,src:user.avatar||""}));
    const identityCopy=text("div","organisation-person-copy");
    const nameGroup=text("span","organisation-person-name-group");
    const displayName=displayPersonName(user);
    const name=text("strong","organisation-person-name",displayName,"Subheadline/Regular");
    name.title=displayName;
    bindTruncatedNameTooltip(name);
    nameGroup.append(name);
    if(user.isAdmin||(Array.isArray(user.roleNames)&&user.roleNames.includes("ADMIN"))){
      nameGroup.append(text("span","organisation-admin-badge","ADMIN","Caption2/Emphasized"));
    }
    identityCopy.append(nameGroup);
    const positionValue=String(user.position||"").trim();
    if(positionValue){
      identityCopy.append(
        text("span","organisation-person-position",positionValue,"Footnote/Regular")
      );
    }
    identity.append(identityCopy);
    const contact=createContact(user.email,user.mobile);
    const roles=new Set(access?.roleNames||[]);
    const isSelf=user.id===access?.userId;
    const canManage=isSelf||
      roles.has("ADMIN")||
      roles.has("MOREACTION")||
      (roles.has("MANAGER")&&String(user.companyId||"")!==String(access?.companyId||""));
    const hasActions=canManage&&Boolean(
      isSelf||
      access?.canEditUser||
      access?.canManageAuthority||
      access?.canResetPassword||
      access?.canControlUser
    );
    row.append(identity,contact);
    if(hasActions){
      const options=createStandardButton({
        label:`Actions for ${user.name}`,
        iconOnly:true,
        className:"organisation-person-options",
        icon:createMaskedIcon(
          opaqueMaskURL("asset-70.svg"),
          "organisation-person-options-icon"
        )
      });
      bindRowActionGlass(row,options);
      options.addEventListener("click",()=>openUserActions(options,user));
      row.append(options);
    }else{
      row.append(text("span","organisation-person-options-spacer"));
    }
    return row;
  }

  function bindPlantAccessHover(anchor,list){
    let panel=null;
    let closeTimer=0;
    const cancelClose=()=>{
      if(!closeTimer)return;
      clearTimeout(closeTimer);
      closeTimer=0;
    };
    const closePanel=()=>{
      cancelClose();
      if(!panel?.isConnected){
        panel=null;
        return;
      }
      toggle(anchor,()=>null);
      panel=null;
    };
    const scheduleClose=()=>{
      cancelClose();
      closeTimer=setTimeout(closePanel,120);
    };
    const openPanel=()=>{
      cancelClose();
      if(panel?.isConnected)return;
      panel=toggle(anchor,()=>{
      const panel=text("div","popover organisation-plant-access-popover");
      const plants=text("div","organisation-plant-access-list");
      for(const plant of list){
        const button=text("button","organisation-plant-access-row wd-control-state");
        button.type="button";
        button.append(
          text("span","organisation-plant-access-name",plant.name,"Footnote/Medium"),
          createMaskedIcon(opaqueMaskURL("asset-14.svg"),"organisation-plant-access-arrow")
        );
        button.addEventListener("click",()=>{
          toggle(anchor,()=>null);
          onOpenPlant(plant.id);
        });
        plants.append(button);
      }
      panel.append(plants);
      panel.addEventListener("pointerenter",cancelClose);
      panel.addEventListener("pointerleave",scheduleClose);
      panel.addEventListener("focusin",cancelClose);
      panel.addEventListener("focusout",event=>{
        if(panel.contains(event.relatedTarget)||event.relatedTarget===anchor)return;
        scheduleClose();
      });
      return registerPanel(panel,anchor,{label:"Plant access",radius:18,width:260});
      });
    };
    anchor.addEventListener("pointerenter",openPanel);
    anchor.addEventListener("pointerleave",scheduleClose);
    anchor.addEventListener("focus",openPanel);
    anchor.addEventListener("blur",event=>{
      if(panel?.contains(event.relatedTarget))return;
      scheduleClose();
    });
    anchor.addEventListener("click",event=>{
      event.preventDefault();
      openPanel();
    });
  }

  function createVisitorRow(visitor){
    const row=text("div","organisation-person-row organisation-visitor-row");
    row.dataset.status=visitor.active?"active":"disabled";
    row.setAttribute("role","listitem");
    const identity=text("div","organisation-person-identity");
    identity.append(createAvatar(initials(visitor.name),{size:32}));
    const identityCopy=text("div","organisation-person-copy");
    const visitorName=displayPersonName(visitor);
    const name=text("strong","organisation-person-name",visitorName,"Subheadline/Regular");
    name.title=visitorName;
    bindTruncatedNameTooltip(name);
    identityCopy.append(
      (()=>{
        const group=text("span","organisation-person-name-group");
        group.append(name);
        return group;
      })(),
      text("span","organisation-person-position","Visitor access","Footnote/Regular")
    );
    identity.append(identityCopy);
    const contact=createContact(visitor.email,visitor.mobile);
    const plantCell=text("div","organisation-plant-access");
    if(visitor.plants.length){
      const button=text(
        "button",
        "organisation-plant-access-button wd-control-state",
        `${visitor.plants.length} ${visitor.plants.length===1?"plant":"plants"}`,
        "Footnote/Medium"
      );
      button.type="button";
      button.title=visitor.plants.map(plant=>plant.name).join(", ");
      bindPlantAccessHover(button,visitor.plants);
      plantCell.append(button);
    }else{
      plantCell.append(text("span","organisation-plant-access-empty","--","Footnote/Regular"));
    }
    row.append(
      identity,
      contact,
      plantCell
    );
    const hasActions=Boolean(
      access?.canEditVisitor||
      access?.canResetVisitorPassword||
      access?.canControlVisitor||
      access?.canDeleteVisitor
    );
    if(hasActions){
      const options=createStandardButton({
        label:`Actions for ${visitor.name}`,
        iconOnly:true,
        className:"organisation-person-options",
        icon:createMaskedIcon(
          opaqueMaskURL("asset-70.svg"),
          "organisation-person-options-icon"
        )
      });
      bindRowActionGlass(row,options);
      options.addEventListener("click",()=>openVisitorActions(options,visitor));
      row.append(options);
    }else{
      row.append(text("span","organisation-person-options-spacer"));
    }
    return row;
  }

  function canAddTeamMember(){
    if(!access?.canAddUser||!company)return false;
    const roles=new Set(access.roleNames||[]);
    return roles.has("ADMIN")||
      roles.has("MOREACTION")||
      String(access.companyId||"")!==String(company.id||"");
  }

  function openAddTeamMemberDialog(){
    if(!company)return;
    let gender="1";
    const content=text("div","organisation-dialog");
    const form=text("form","plants-device-dialog-form organisation-dialog-form");
    form.noValidate=true;
    const body=text("div","plants-device-dialog-body organisation-dialog-body");
    const nameRow=text("div","organisation-dialog-name-row");
    const genderField=text("div","organisation-dialog-field organisation-dialog-gender-field");
    const genderLabel=text(
      "span",
      "organisation-dialog-field-label",
      "Gender",
      "Footnote/Regular"
    );
    const genderSelect=createSelectControl({
      label:"Gender",
      value:gender,
      options:GENDERS,
      variant:"adaptive",
      className:"organisation-dialog-select",
      chooseLabel:"Choose gender",
      registerPanel,
      close,
      toggle,
      onChange:value=>{gender=String(value);}
    });
    const requiredMark=text("span","organisation-required-mark","*","Footnote/Regular");
    requiredMark.setAttribute("aria-hidden","true");
    genderLabel.append(requiredMark);
    genderSelect.element.setAttribute("aria-required","true");
    genderField.append(genderLabel,genderSelect.element);
    const name=createDialogField({
      label:"Name",
      value:"",
      maxLength:32,
      required:true
    });
    nameRow.append(genderField,name.group);
    const email=createDialogField({
      label:"Email",
      value:"",
      maxLength:64,
      type:"email",
      required:true
    });
    const position=createDialogField({
      label:"Position",
      value:"",
      maxLength:40
    });
    const mobile=createDialogField({
      label:"Mobile",
      value:"",
      maxLength:16,
      type:"tel"
    });
    const note=text(
      "p",
      "organisation-dialog-password-note",
      "Default password: Watt4freedom!",
      "Footnote/Regular"
    );
    const error=text("p","organisation-dialog-error");
    error.hidden=true;
    error.setAttribute("role","alert");
    const actions=text("div","wd-dialog-actions organisation-dialog-actions");
    const cancel=createStandardButton({label:"Cancel"});
    const save=createStandardButton({label:"Add member",variant:"primary"});
    save.type="submit";
    actions.append(cancel,save);
    body.append(nameRow,email.group,position.group,mobile.group,note,error);
    form.append(body,actions);
    content.append(form);
    const modal=createModalDialog({
      glass,
      title:"Add team member",
      titleIcon:createDialogTitleIcon(assetURL("icons/account/add-user.svg")),
      content,
      className:"organisation-user-edit-dialog plants-device-dialog--form",
      closeOnBackdrop:false,
      onClose:()=>genderSelect.destroy()
    });
    modal.registerSurface(cancel,18);
    modal.registerSurface(save,18);
    const validate=()=>{
      const nameValue=name.input.value.trim();
      const emailValue=email.input.value.trim();
      name.setError(nameValue?"":"Name is required.");
      email.setError(
        !emailValue
          ?"Email is required."
          :/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)
            ?""
            :"Enter a valid email address."
      );
      position.setError(
        position.input.value.trim().length>40
          ?"Position must be 40 characters or fewer."
          :""
      );
      mobile.setError(
        mobile.input.value.trim().length>16
          ?"Mobile must be 16 characters or fewer."
          :""
      );
      return !name.error.hidden||!email.error.hidden||!position.error.hidden||!mobile.error.hidden
        ?null
        :{
          name:nameValue,
          email:emailValue,
          position:position.input.value.trim(),
          mobile:mobile.input.value.trim()
        };
    };
    const sync=()=>{
      save.disabled=!name.input.value.trim()||!email.input.value.trim();
    };
    save.disabled=true;
    for(const input of [name.input,email.input,position.input,mobile.input]){
      input.addEventListener("input",()=>{
        sync();
        error.hidden=true;
      });
    }
    cancel.addEventListener("click",()=>modal.close());
    save.addEventListener("click",event=>{
      event.preventDefault();
      form.requestSubmit();
    });
    form.addEventListener("submit",async event=>{
      event.preventDefault();
      const draft=validate();
      if(!draft)return;
      save.disabled=true;
      error.hidden=true;
      try{
        const created=await repository.createUser({
          companyId:company.id,
          sex:Number(gender),
          name:draft.name,
          email:draft.email,
          position:draft.position,
          mobile:draft.mobile
        });
        await loadTeam(selectedId);
        modal.close();
        toast("Team member added.");
        openAccountCreatedSuccess({
          ...draft,
          id:created?.id||created?.userId||"",
          gender:Number(gender)
        });
      }catch(createError){
        error.textContent=createError?.message||"The team member could not be added.";
        error.hidden=false;
        save.disabled=false;
      }
    });
  }

  function canAddVisitor(){
    return Boolean(access?.canAddVisitor&&company);
  }

  function openVisitorDialog(visitor=null){
    if(!company)return;
    const isEdit=Boolean(visitor?.id);
    let gender=String(visitor?.gender??1);
    const selectedPlants=new Set((visitor?.plants||[]).map(plant=>String(plant.id)));
    let plantOptions=[];
    const content=text("div","organisation-dialog");
    const form=text("form","plants-device-dialog-form organisation-dialog-form");
    form.noValidate=true;
    const body=text("div","plants-device-dialog-body organisation-dialog-body");
    const nameRow=text("div","organisation-dialog-name-row");
    const genderField=text("div","organisation-dialog-field organisation-dialog-gender-field");
    const genderLabel=text(
      "span",
      "organisation-dialog-field-label",
      "Gender",
      "Footnote/Regular"
    );
    const genderMark=text("span","organisation-required-mark","*","Footnote/Regular");
    genderMark.setAttribute("aria-hidden","true");
    genderLabel.append(genderMark);
    const genderSelect=createSelectControl({
      label:"Gender",
      value:gender,
      options:GENDERS,
      variant:"adaptive",
      className:"organisation-dialog-select",
      chooseLabel:"Choose gender",
      registerPanel,
      close,
      toggle,
      onChange:value=>{gender=String(value);}
    });
    genderSelect.element.setAttribute("aria-required","true");
    genderField.append(genderLabel,genderSelect.element);
    const name=createDialogField({
      label:"Name",
      value:visitor?.name||"",
      maxLength:32,
      required:true
    });
    nameRow.append(genderField,name.group);
    const email=createDialogField({
      label:"Email",
      value:visitor?.email||"",
      maxLength:64,
      type:"email",
      required:true,
      disabled:isEdit
    });
    const mobile=createDialogField({
      label:"Mobile",
      value:visitor?.mobile||"",
      maxLength:16,
      type:"tel"
    });
    const plantSection=text("section","organisation-visitor-plant-section");
    const plantHeading=text("div","organisation-visitor-plant-heading");
    plantHeading.append(
      text("span","","Plant access","Footnote/Emphasized"),
      text("span","organisation-visitor-plant-count","0 selected","Caption1/Regular")
    );
    const plantSearch=text("label","organisation-visitor-plant-search wd-edit-field wd-edit-field--adaptive");
    const plantSearchInput=document.createElement("input");
    plantSearchInput.type="search";
    plantSearchInput.placeholder="Search plants";
    plantSearchInput.autocomplete="off";
    plantSearchInput.setAttribute("aria-label","Search plants");
    plantSearch.append(plantSearchInput);
    const plantPicker=text("div","organisation-visitor-plant-picker");
    const plantScrollHost=text("div","organisation-visitor-plant-scroll-host");
    const plantScrollViewport=text("div","organisation-visitor-plant-scroll");
    const plantList=text("div","organisation-visitor-plant-list");
    plantScrollViewport.append(plantList);
    plantScrollHost.append(plantScrollViewport);
    plantPicker.append(plantScrollHost);
    const plantStatus=text("p","organisation-visitor-plant-status","Loading plants…","Footnote/Regular");
    const plantRetry=createStandardButton({
      label:"Retry",
      className:"organisation-visitor-plant-retry"
    });
    plantRetry.hidden=true;
    glass?.addSurface?.({host:plantRetry,radius:18});
    const plantStatusWrap=text("div","organisation-visitor-plant-status-wrap");
    plantStatusWrap.setAttribute("aria-live","polite");
    plantStatusWrap.append(plantStatus,plantRetry);
    plantPicker.append(plantStatusWrap);
    plantSection.append(plantHeading,plantSearch,plantPicker);
    const note=text(
      "p",
      "organisation-dialog-password-note",
      "Default password: Watt4freedom!",
      "Footnote/Regular"
    );
    const error=text("p","organisation-dialog-error");
    error.hidden=true;
    error.setAttribute("role","alert");
    const actions=text("div","wd-dialog-actions organisation-dialog-actions");
    const cancel=createStandardButton({label:"Cancel"});
    const save=createStandardButton({
      label:isEdit?"Save changes":"Add visitor",
      variant:"primary"
    });
    save.type="submit";
    actions.append(cancel,save);
    body.append(nameRow,email.group,mobile.group,plantSection,note,error);
    plantSection.hidden=isEdit;
    note.hidden=isEdit;
    form.append(body,actions);
    content.append(form);
    const plantScroll=createScrollFeedback({
      host:plantScrollHost,
      viewport:plantScrollViewport,
      content:plantList,
      railGutter:4,
      visibility:"hover",
      bottomInset:8
    });
    const modal=createModalDialog({
      glass,
      title:isEdit?"Edit visitor":"Add visitor",
      titleIcon:createDialogTitleIcon(opaqueMaskURL("user.svg")),
      content,
      className:"organisation-visitor-edit-dialog plants-device-dialog--form",
      closeOnBackdrop:false,
      onClose:()=>{
        genderSelect.destroy();
        plantScroll.destroy();
      }
    });
    modal.registerSurface(cancel,18);
    modal.registerSurface(save,18);
    const syncCount=()=>{
      plantHeading.querySelector(".organisation-visitor-plant-count").textContent=
        `${selectedPlants.size} selected`;
    };
    const showStatus=(message,showRetry=false)=>{
      plantStatus.textContent=message;
      plantStatus.hidden=!message;
      plantRetry.hidden=!showRetry;
      plantStatusWrap.hidden=!message;
    };
    const renderPlants=()=>{
      const query=normalizeSearch(plantSearchInput.value);
      const rows=plantOptions.filter(plant=>
        !query||normalizeSearch(plant.name).includes(query)
      );
      if(!rows.length){
        plantList.replaceChildren();
        showStatus(plantOptions.length?"No matching plants":"No plants are available");
        return;
      }
      showStatus("");
      plantList.replaceChildren(...rows.map(plant=>{
        const row=text("button","organisation-visitor-plant-option wd-control-state");
        row.type="button";
        row.setAttribute("role","checkbox");
        const selected=selectedPlants.has(plant.id);
        row.setAttribute("aria-checked",String(selected));
        row.classList.toggle("is-selected",selected);
        const check=text("span","organisation-visitor-plant-check");
        row.append(check,text("span","organisation-visitor-plant-name",plant.name,"Footnote/Regular"));
        row.addEventListener("click",()=>{
          const next=!selectedPlants.has(plant.id);
          if(next)selectedPlants.add(plant.id);
          else selectedPlants.delete(plant.id);
          row.setAttribute("aria-checked",String(next));
          row.classList.toggle("is-selected",next);
          syncCount();
        });
        return row;
      }));
      plantScroll.sync();
    };
    const loadPlants=async()=>{
      showStatus("Loading plants…");
      try{
        plantOptions=[...await repository.listVisitorPlants(company.id)];
        renderPlants();
      }catch(loadError){
        showStatus(loadError?.message||"Plants could not be loaded.",true);
      }
    };
    const validate=()=>{
      const nameValue=name.input.value.trim();
      const emailValue=email.input.value.trim();
      name.setError(nameValue?"":"Name is required.");
      email.setError(
        !emailValue
          ?"Email is required."
          :/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)
            ?""
            :"Enter a valid email address."
      );
      mobile.setError(
        mobile.input.value.trim().length>16
          ?"Mobile must be 16 characters or fewer."
          :""
      );
      return !name.error.hidden||!email.error.hidden||!mobile.error.hidden
        ?null
        :{
          name:nameValue,
          email:emailValue,
          mobile:mobile.input.value.trim()
        };
    };
    const sync=()=>{
      save.disabled=!name.input.value.trim()||!email.input.value.trim();
    };
    save.disabled=true;
    for(const input of [name.input,email.input,mobile.input]){
      input.addEventListener("input",()=>{
        sync();
        error.hidden=true;
      });
    }
    plantSearchInput.addEventListener("input",renderPlants);
    plantRetry.addEventListener("click",()=>void loadPlants());
    cancel.addEventListener("click",()=>modal.close());
    save.addEventListener("click",event=>{
      event.preventDefault();
      form.requestSubmit();
    });
    form.addEventListener("submit",async event=>{
      event.preventDefault();
      const draft=validate();
      if(!draft)return;
      save.disabled=true;
      error.hidden=true;
      try{
        const created=isEdit
          ? await repository.updateVisitor(visitor.id,{
            sex:Number(gender),
            name:draft.name,
            mobile:draft.mobile
          })
          : await repository.createVisitor({
            companyId:company.id,
            gender:Number(gender),
            name:draft.name,
            email:draft.email,
            mobile:draft.mobile,
            plantIds:[...selectedPlants]
          });
        await loadVisitors(selectedId);
        modal.close();
        if(isEdit){
          toast("Visitor updated.");
        }else{
          toast("Visitor added.");
          openVisitorCreatedSuccess({
            ...draft,
            id:created?.id||created?.visitorId||"",
            gender:Number(gender)
          });
        }
      }catch(createError){
        error.textContent=createError?.message||"The visitor could not be added.";
        error.hidden=false;
        save.disabled=false;
      }
    });
    syncCount();
    if(!isEdit)void loadPlants();
  }

  function openAddVisitorDialog(){
    openVisitorDialog();
  }

  function openEditVisitorDialog(visitor){
    openVisitorDialog(visitor);
  }

  function createTeamCard(){
    if(!access?.canViewTeam)return null;
    if(teamError){
      const card=text("section","organisation-data-card organisation-team-card");
      const heading=text("header","organisation-card-heading is-static");
      const copy=text("div","organisation-card-heading-copy");
      copy.append(
        text("h2","organisation-card-title","Team management","Headline/Regular"),
        text("p","organisation-card-subtitle","Team members are unavailable","Footnote/Regular")
      );
      heading.append(copy);
      card.append(heading);
      const error=text("div","organisation-card-error");
      error.append(text("p","","Team members could not be loaded.","Footnote/Regular"));
      const retry=createStandardButton({label:"Retry",className:"organisation-card-retry"});
      glass.addSurface({host:retry,radius:18});
      retry.addEventListener("click",()=>void loadTeam(selectedId));
      error.append(retry);
      card.append(error);
      return card;
    }
    const list=text("div","organisation-person-list organisation-team-list");
    list.setAttribute("role","list");
    if(users.length)list.append(...users.map(createTeamRow));
    else list.append(text("p","organisation-card-empty","No team members yet.","Footnote/Regular"));
    let addMember=null;
    if(canAddTeamMember()){
      addMember=createStandardButton({
        label:"Add team member",
        iconOnly:true,
        className:"organisation-card-add",
        icon:createMaskedIcon(
          assetURL("plants/plus.svg"),
          "organisation-card-add-icon"
        )
      });
      glass?.addSurface?.({host:addMember,radius:18});
      addMember.addEventListener("click",openAddTeamMemberDialog);
    }
    return createDataCard({
      title:"Team management",
      count:users.length,
      summary:`${users.length===1?"person":"people"} with access`,
      className:"organisation-team-card",
      content:[list],
      action:addMember
    });
  }

  function createVisitorCard(){
    if(!access?.canViewVisitors)return null;
    if(visitorError){
      const card=text("section","organisation-data-card organisation-visitor-card");
      const heading=text("header","organisation-card-heading is-static");
      const copy=text("div","organisation-card-heading-copy");
      copy.append(
        text("h2","organisation-card-title","Visitor management","Headline/Regular"),
        text("p","organisation-card-subtitle","Visitors are unavailable","Footnote/Regular")
      );
      heading.append(copy);
      card.append(heading);
      const error=text("div","organisation-card-error");
      error.append(text("p","","Visitors could not be loaded.","Footnote/Regular"));
      const retry=createStandardButton({label:"Retry",className:"organisation-card-retry"});
      glass.addSurface({host:retry,radius:18});
      retry.addEventListener("click",()=>void loadVisitors(selectedId));
      error.append(retry);
      card.append(error);
      return card;
    }
    const list=text("div","organisation-person-list organisation-visitor-list");
    list.setAttribute("role","list");
    if(visitors.length)list.append(...visitors.map(createVisitorRow));
    let addVisitor=null;
    if(canAddVisitor()){
      addVisitor=createStandardButton({
        label:"Add visitor",
        iconOnly:true,
        className:"organisation-card-add",
        icon:createMaskedIcon(
          assetURL("plants/plus.svg"),
          "organisation-card-add-icon"
        )
      });
      glass?.addSurface?.({host:addVisitor,radius:18});
      addVisitor.addEventListener("click",openAddVisitorDialog);
    }
    return createDataCard({
      title:"Visitor management",
      count:visitors.length,
      summary:`${visitors.length===1?"visitor account":"visitor accounts"} with plant-scoped access`,
      className:"organisation-visitor-card",
      content:[list],
      action:addVisitor
    });
  }

  function renderDetail(){
    resetActionSurfaces();
    const previousCompanyId=detail.dataset.companyId||"";
    cancelDetailViewTransition();
    const previousMapHandle=mapHandle;
    const previousMapPin=mapPin;
    const disposePreviousMap=()=>{
      previousMapHandle?.destroy?.();
      if(previousMapPin)glass.removeSurface(previousMapPin);
    };
    mapHandle=null;
    mapPin=null;
    if(!company){
      disposePreviousMap();
      detailViewport.replaceChildren();
      detail.dataset.companyId="";
      setDetailVisible(false);
      return;
    }
    mapHandle=createMap(company);
    const nodes=[createHero(company,mapHandle)];
    const team=createTeamCard();
    const visitor=createVisitorCard();
    const sections=text("div","organisation-sections");
    if(team)sections.append(team);
    if(visitor)sections.append(visitor);
    if(sections.childElementCount)nodes.push(sections);
    const page=text("div","organisation-detail-page");
    page.append(...nodes);
    const outgoingPage=detailViewport.querySelector(":scope > .organisation-detail-page");
    const switchingCompany=Boolean(
      outgoingPage&&
      previousCompanyId&&
      previousCompanyId!==company.id&&
      !detail.hidden
    );
    detail.dataset.companyId=company.id;
    if(switchingCompany){
      outgoingPage.classList.add("is-leaving");
      outgoingPage.inert=true;
      outgoingPage.setAttribute("aria-hidden","true");
      detailViewport.scrollTop=0;
      detailViewport.append(page);
      animateDetailSwitch(page,outgoingPage,disposePreviousMap);
    }else{
      if(!previousCompanyId)detailViewport.scrollTop=0;
      detailViewport.replaceChildren(page);
      disposePreviousMap();
      if(!previousCompanyId)animateDetailEnter(page);
    }
    detail.removeAttribute("aria-busy");
    requestAnimationFrame(()=>{
      pageScroll.sync();
      treeScroll.sync();
      detailScroll.sync();
    });
  }

  function syncCurrentUser(updated){
    if(!updated||!users.length)return;
    const latest={
      ...updated,
      userId:updated.userId||updated.id||access?.userId||"",
    };
    users=sortByAccountPriority(
      mergeCurrentUserRow(users,latest),
      access?.userId
    );
    teamError=null;
    renderDetail();
  }

  async function loadCompanyDetails(id,{companyOverride=null}={}){
    if(!id)return;
    setDetailVisible(true,{animate:!detailViewport.querySelector(".organisation-detail-page")});
    if(!detailViewport.querySelector(".organisation-detail-page, .organisation-detail-skeleton")){
      renderDetailSkeleton();
    }
    const generation=++selectionGeneration;
    detail.setAttribute("aria-busy","true");
    const [companyResult,usersResult,visitorsResult]=await Promise.allSettled([
      companyOverride?Promise.resolve(companyOverride):repository.getCompany(id),
      access?.canViewTeam?repository.listUsers(id):Promise.resolve([]),
      access?.canViewVisitors?repository.listVisitors(id):Promise.resolve([]),
    ]);
    if(destroyed||generation!==selectionGeneration||id!==selectedId)return;
    if(companyResult.status==="rejected"||!companyResult.value){
      cancelDetailViewTransition();
      company=null;
      users=[];
      visitors=[];
      teamError=null;
      visitorError=null;
      mapHandle?.destroy?.();
      mapHandle=null;
      if(mapPin)glass.removeSurface(mapPin);
      mapPin=null;
      const error=text("div","organisation-detail-state");
      error.append(
        text("h2","organisation-state-title","Organisation details unavailable","Headline/Regular"),
        text(
          "p",
          "organisation-state-copy",
          companyResult.reason?.message||"Check the connection and try again.",
          "Footnote/Regular"
        )
      );
      const retry=createStandardButton({label:"Retry",variant:"primary"});
      glass.addSurface({host:retry,radius:18});
      retry.addEventListener("click",()=>void loadCompanyDetails(id));
      error.append(retry);
      detailViewport.replaceChildren(error);
      detail.dataset.companyId="";
      detail.removeAttribute("aria-busy");
      return;
    }
    company=companyResult.value;
    users=usersResult.status==="fulfilled"
      ?sortByAccountPriority(usersResult.value,access?.userId)
      :[];
    visitors=visitorsResult.status==="fulfilled"
      ?sortByAccountPriority(visitorsResult.value,access?.userId)
      :[];
    teamError=usersResult.status==="rejected"?usersResult.reason:null;
    visitorError=visitorsResult.status==="rejected"?visitorsResult.reason:null;
    renderDetail();
  }

  async function loadTeam(id){
    if(!id||!access?.canViewTeam)return;
    const generation=selectionGeneration;
    try{
      const rows=await repository.listUsers(id);
      if(generation!==selectionGeneration||id!==selectedId)return;
      users=sortByAccountPriority(rows,access?.userId);
      teamError=null;
    }catch(error){
      if(generation!==selectionGeneration||id!==selectedId)return;
      teamError=error;
    }
    renderDetail();
  }

  async function loadVisitors(id){
    if(!id||!access?.canViewVisitors)return;
    const generation=selectionGeneration;
    try{
      const rows=await repository.listVisitors(id);
      if(generation!==selectionGeneration||id!==selectedId)return;
      visitors=sortByAccountPriority(rows,access?.userId);
      visitorError=null;
    }catch(error){
      if(generation!==selectionGeneration||id!==selectedId)return;
      visitorError=error;
    }
    renderDetail();
  }

  async function loadOrganisation(){
    if(loaded||loading)return;
    loading=true;
    if(ownCompanyView)renderDetailSkeleton();
    else renderTreeSkeleton();
    try{
      access=await repository.getAccess();
      onAccessChange(access);
      if(!access.canView){
        const restricted=text("div","organisation-detail-state");
        restricted.append(
          createMaskedIcon(opaqueMaskURL("organisation.svg"),"organisation-state-icon"),
          text("h2","organisation-state-title","Access restricted","Headline/Regular"),
          text(
            "p",
            "organisation-state-copy",
            "Your account does not have permission to view organisation management.",
            "Footnote/Regular"
          )
        );
        treeList.replaceChildren();
        detailViewport.replaceChildren(restricted);
        setDetailVisible(true);
        settleLoadingStates();
        loaded=true;
        return;
      }
      if(ownCompanyView){
        const currentCompany=await repository.getCurrentCompany();
        if(!currentCompany?.id)throw new Error("Your company details are not available.");
        selectedId=currentCompany.id;
        await loadCompanyDetails(currentCompany.id,{companyOverride:currentCompany});
        settleLoadingStates();
        loaded=true;
        return;
      }
      tree=await repository.listTree();
      if(!tree?.id)throw new Error("No company hierarchy is available.");
      expandedIds=new Set();
      selectedId="";
      company=null;
      users=[];
      visitors=[];
      settleLoadingStates();
      if(pendingRestore)applyRestoreState(pendingRestore);
      if(pendingRouteCompanyId){
        const requestedId=pendingRouteCompanyId;
        pendingRouteCompanyId="";
        if(findCompanyNode(tree,requestedId)){
          selectedId=requestedId;
          expandCompanyPath(tree,requestedId);
        }
      }
      renderTree();
      if(selectedId)await loadCompanyDetails(selectedId);
      else{
        detailViewport.replaceChildren();
        setDetailVisible(false);
      }
      pendingRestore=null;
      loaded=true;
    }catch(error){
      settleLoadingStates();
      treeList.replaceChildren();
      const retry=createStandardButton({label:"Retry",variant:"primary"});
      glass.addSurface({host:retry,radius:18});
      retry.addEventListener("click",()=>{
        loaded=false;
        void loadOrganisation();
      });
      const state=text("div","organisation-detail-state");
      state.append(
        text("h2","organisation-state-title","Organisation unavailable","Headline/Regular"),
        text(
          "p",
          "organisation-state-copy",
          error?.message||"Check the connection and try again.",
          "Footnote/Regular"
        ),
        retry
      );
      detailViewport.replaceChildren(state);
      setDetailVisible(true);
    }finally{
      loading=false;
    }
  }

  function show(params={}){
    visible=true;
    const requestedCompanyId=ownCompanyView?"":String(params?.companyId||"").trim();
    if(requestedCompanyId){
      if(loaded&&tree){
        if(findCompanyNode(tree,requestedCompanyId)){
          expandCompanyPath(tree,requestedCompanyId);
          renderTree();
          selectCompany(requestedCompanyId);
        }
      }else{
        pendingRouteCompanyId=requestedCompanyId;
      }
    }
    if(!loaded)void loadOrganisation();
    requestAnimationFrame(()=>{
      if(pendingScrollTop)viewport.scrollTop=pendingScrollTop;
      pageScroll.sync();
      treeScroll.sync();
      detailScroll.sync();
    });
  }

  function hide(){
    visible=false;
  }

  function snapshot(){
    return {
      selectedId:ownCompanyView?"":selectedId,
      query,
      expandedIds:[...expandedIds],
      scrollTop:content.classList.contains("is-detail-visible")
        ?detailViewport.scrollTop
        :viewport.scrollTop
    };
  }

  function applyRestoreState(state){
    if(ownCompanyView)return;
    query=String(state.query||"");
    search.input.value=query;
    expandedIds=new Set(Array.isArray(state.expandedIds)?state.expandedIds:[tree?.id].filter(Boolean));
    expandedIds.delete(tree?.id);
    selectedId=state.selectedId&&state.selectedId!==tree?.id
      ?findCompanyNode(tree,state.selectedId)?.id||""
      :"";
    search.input.dispatchEvent(new Event("input",{bubbles:true}));
    pendingScrollTop=Number(state.scrollTop)||0;
  }

  function restore(state){
    if(!state)return;
    pendingRestore=state;
    pendingScrollTop=Number(state.scrollTop)||0;
    if(!loaded)return;
    applyRestoreState(state);
    pendingRestore=null;
    if(selectedId&&selectedId!==company?.id)void loadCompanyDetails(selectedId);
    else if(!selectedId){
      company=null;
      users=[];
      visitors=[];
      detailViewport.replaceChildren();
      setDetailVisible(false);
    }
    requestAnimationFrame(()=>{
      if(selectedId)detailViewport.scrollTop=pendingScrollTop;
      else viewport.scrollTop=pendingScrollTop;
      pageScroll.sync();
      detailScroll.sync();
    });
  }

  function destroy(){
    destroyed=true;
    selectionGeneration++;
    cancelDetailViewTransition();
    mapHandle?.destroy?.();
    if(mapPin)glass.removeSurface(mapPin);
    pageScroll.destroy();
    treeScroll.destroy();
    detailScroll.destroy();
    treeSkeleton?.destroy?.();
    detailSkeleton?.destroy?.();
    resetActionSurfaces();
  }

  return {
    element,
    show,
    hide,
    syncCurrentUser,
    snapshot,
    restore,
    destroy,
    get visible(){return visible;}
  };
}
