import {createTextElement as text} from "../../foundations/dom.js";
import {formatAbsoluteTime} from "../../foundations/time.js";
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
import {
  createDialogTitleIcon,
  createModalDialog,
} from "../../components/modal-dialog.js";
import {createConfirmDialog} from "../../components/confirm-dialog.js";
import {menuList,mountMenu,menuRow} from "../../components/menu-popover.js";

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

function parseCountry(address){
  const values=String(address||"").split(",").map(value=>value.trim()).filter(Boolean);
  return values.at(-1)||"";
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

function createInfoMetric(label,value,{iconFile="",className="",onCopy=null,onOpen=null}={}){
  const metric=text("div",["organisation-metric",className].filter(Boolean).join(" "));
  if(iconFile){
    metric.append(createMaskedIcon(opaqueMaskURL(iconFile),"organisation-metric-icon"));
  }
  const copy=text("span","organisation-metric-copy");
  const displayValue=String(value??"").trim()||"--";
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
  copy.append(
    text("span","organisation-metric-label",label,"Caption1/Regular"),
    valueNode
  );
  metric.append(copy);
  return metric;
}

function statusPill(active){
  const pill=text("span","organisation-status-pill");
  pill.dataset.active=String(Boolean(active));
  pill.append(
    text("span","organisation-status-dot"),
    text("span","organisation-status-label",active?"Active":"Disabled","Caption1/Emphasized")
  );
  return pill;
}

function timeNode(value,className="organisation-time",typeStyle="Footnote/Regular"){
  if(!value)return text("span",className,"--",typeStyle);
  const node=text("time",className,companyCreatedLabel(value),typeStyle);
  node.dateTime=new Date(Number(value)).toISOString();
  node.title=companyCreatedLabel(value);
  return node;
}

function createDialogField({
  label,
  value="",
  type="text",
  maxLength=160,
  disabled=false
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
  input.autocomplete="off";
  input.setAttribute("aria-label",label);
  const error=text("span","plants-device-form-error organisation-dialog-field-error");
  error.hidden=true;
  surface.append(input);
  group.append(text("span","plants-device-field-label organisation-dialog-field-label",label,"Footnote/Regular"),surface,error);
  return {
    group,
    surface,
    input,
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
  const treePanel=text("aside","organisation-tree-panel wd-discussion-card");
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
    bottomInset:10
  });
  const pageScroll=createScrollFeedback({
    host:scrollHost,
    viewport,
    content,
    elastic:false,
    visibility:"always",
    bottomInset:10
  });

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
  let actionGlassObserver=null;
  const observedActionButtons=new Set();
  const mountedActionButtons=new Set();

  treePanel.classList.add("wd-discussion-card");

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

  function renderTreeSkeleton(message="Loading companies"){
    treeSkeleton?.settle?.(true);
    treeList.replaceChildren();
    treeList.setAttribute("aria-busy","true");
    const label=text("p","organisation-tree-loading",message,"Footnote/Regular");
    treeList.append(label);
    treeSkeleton=createSkeleton({host:treeList,profile:"text",delay:140});
  }

  function renderDetailSkeleton(message="Loading company"){
    detailSkeleton?.settle?.(true);
    detail.hidden=false;
    detail.setAttribute("aria-busy","true");
    const placeholder=text("div","organisation-detail-skeleton");
    placeholder.append(text("p","organisation-detail-loading",message,"Footnote/Regular"));
    detail.replaceChildren(placeholder);
    detailSkeleton=createSkeleton({host:placeholder,profile:"status",delay:140});
  }

  function settleLoadingStates(){
    treeSkeleton?.settle?.();
    detailSkeleton?.settle?.();
    treeSkeleton=null;
    detailSkeleton=null;
    treeList.removeAttribute("aria-busy");
    detail.removeAttribute("aria-busy");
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
    if(!id||id===selectedId&&company)return;
    selectedId=id;
    renderTree();
    setDetailVisible(true);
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

  function setDetailVisible(isVisible){
    detail.hidden=!isVisible;
    content.classList.toggle("is-unselected",!isVisible);
    treePanel.classList.toggle("is-detail-hidden",!isVisible);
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
    const name = createDialogField({
      label: "Company name",
      value: selectedCompany.name,
      maxLength: 128
    });
    const website = createDialogField({
      label: "Website",
      value: selectedCompany.website || "",
      maxLength: 200
    });
    const address = createDialogField({
      label: "Address",
      value: selectedCompany.address || "",
      maxLength: 300
    });
    const error = text("p", "organisation-dialog-error");
    error.hidden = true;
    error.setAttribute("role", "alert");
    const actions = text("div", "wd-dialog-actions organisation-dialog-actions");
    const cancel = createStandardButton({label: "Cancel"});
    const save = createStandardButton({label: "Save changes", variant: "primary"});
    save.type = "submit";
    actions.append(cancel, save);
    body.append(name.group, website.group, address.group, error);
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
    cancel.addEventListener("click", () => modal.close());
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const companyName = name.input.value.trim();
      const websiteValue = website.input.value.trim();
      const addressValue = address.input.value.trim();
      name.setError(companyName ? "" : "Company name is required.");
      website.setError("");
      address.setError(addressValue ? "" : "Address is required.");
      if (companyName === "" || addressValue === "") return;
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
          avatar: selectedCompany.avatar,
          longitude: selectedCompany.longitude,
          latitude: selectedCompany.latitude
        });
        company = Object.freeze({
          ...selectedCompany,
          name: companyName,
          website: websiteValue || null,
          address: addressValue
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
      maxLength: 32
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
          sex: user.raw?.sex ?? 1,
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
            mobile: mobile.input.value.trim() || null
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
        .then(() => setTimeout(()=>openPasswordResetSuccess(user),480))
        .catch(error => toast(error?.message || "Password could not be reset."))
    });
  }

  function openPasswordResetSuccess(user){
    const content=text("div","site-v2-account-credentials");
    const body=text("div","site-v2-account-credentials-body");
    const details=text("dl","site-v2-account-credentials-list");
    const rows=[
      ["Account",user.name||user.email],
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
      title:"Password reset successful",
      description:"Copy and share these sign-in details with the account user.",
      titleIcon:createDialogTitleIcon(assetURL("icons/account/modify-password.svg")),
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
            const icon=document.createElement("img");
            icon.className="site-v2-account-permission-icon";
            icon.src=row.icon;
            icon.alt="";
            icon.loading="lazy";
            icon.decoding="async";
            icon.setAttribute("aria-hidden","true");
            main.append(icon);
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
    if(access?.canManageAuthority){
      actions.push({
        label:"Manage access",
        icon:menuGlyph("icons/settings/operation-control.svg"),
        run:()=>openUserPermissions(user)
      });
    }
    if(access?.canResetPassword){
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

  function createMap(selectedCompany){
    if(!selectedCompany)return null;
    const address=selectedCompany.address||`${selectedCompany.regionName||""}`;
    const country=selectedCompany.regionName||parseCountry(address);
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
    if(address){
      const copy=text("div","site-v2-map-copy organisation-map-copy");
      const row=text("div","site-v2-map-address-row");
      row.append(createMaskedIcon(
        assetURL("plants/detail/location-solid.svg"),
        "site-v2-map-address-icon"
      ));
      const addressCopy=text("div","site-v2-map-address-copy");
      const addressButton=text(
        "button",
        "site-v2-map-address wd-control-state",
        address,
        "Footnote/Emphasized"
      );
      addressButton.type="button";
      addressButton.title=address;
      addressButton.addEventListener("click",()=>copyAddress(address,toast));
      addressCopy.append(
        text("span","site-v2-map-country",country||"Country not set","Caption1/Regular"),
        addressButton
      );
      row.append(addressCopy);
      copy.append(row);
      handle.element.querySelector(".site-v2-map-media")?.append(copy);
    }
    return handle;
  }

  function createHero(selectedCompany,map){
    const hero=text("section","organisation-hero wd-discussion-card");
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
    const leftMetrics=text("div","organisation-metric-column");
    const rightMetrics=text("div","organisation-metric-column");
    leftMetrics.append(
      createInfoMetric("Total plants",String(selectedCompany.plantCount)),
      createInfoMetric("End users",String(selectedCompany.ownerCount)),
      createInfoMetric("Country",selectedCompany.regionName||parseCountry(selectedCompany.address)||"--")
    );
    rightMetrics.append(
      createInfoMetric("Superior company",selectedCompany.parentName||"--",{
        onOpen:selectedCompany.parentId
          ?()=>openSuperiorCompany(selectedCompany.parentId)
          :null
      }),
      createInfoMetric("Website",selectedCompany.website||"--",{
        onCopy:value=>copyLabelledValue(value,"Company website",toast)
      }),
      createInfoMetric(
        "Created",
        companyCreatedLabel(selectedCompany.createdAt)
      )
    );
    metrics.append(leftMetrics,rightMetrics);
    intro.append(identity,metrics);
    hero.append(actions,intro);
    return hero;
  }

  let cardSequence=0;

  function createDataCard({title,count,summary,className="",content=[]}){
    const card=text("section",["organisation-data-card","wd-discussion-card",className].filter(Boolean).join(" "));
    const cardId=`organisation-card-${++cardSequence}`;
    const heading=text("button","organisation-card-heading wd-control-state");
    heading.type="button";
    heading.setAttribute("aria-expanded","true");
    heading.setAttribute("aria-controls",`${cardId}-content`);
    const copy=text("div","organisation-card-heading-copy");
    const headingTitle=text("span","organisation-card-title",title,"Headline/Regular");
    headingTitle.setAttribute("role","heading");
    headingTitle.setAttribute("aria-level","2");
    copy.append(
      headingTitle,
      text("span","organisation-card-subtitle",`${count} ${summary}`,"Footnote/Regular")
    );
    const disclosure=createMaskedIcon(
      opaqueMaskURL("asset-14.svg"),
      "organisation-card-disclosure wd-disclosure-icon"
    );
    heading.append(copy,disclosure);
    const body=text("div","organisation-card-body");
    body.id=`${cardId}-content`;
    body.append(...content);
    bindDisclosure(heading,body);
    card.append(heading,body);
    return card;
  }

  function createContactCopy(value,label){
    const normalized=String(value||"").trim();
    if(!normalized)return text("span","organisation-contact-line","--","Footnote/Regular");
    const copy=text("button","organisation-contact-line organisation-contact-copy",normalized,"Footnote/Regular");
    copy.type="button";
    copy.title=`Copy ${label}`;
    copy.addEventListener("click",()=>copyLabelledValue(normalized,label,toast));
    return copy;
  }

  function createTeamRow(user){
    const row=text("div","organisation-person-row organisation-team-row");
    row.dataset.status=user.active?"active":"disabled";
    row.setAttribute("role","listitem");
    const identity=text("div","organisation-person-identity");
    identity.append(createAvatar(initials(user.name),{size:40,src:user.avatar||""}));
    const identityCopy=text("div","organisation-person-copy");
    const name=text("strong","organisation-person-name",user.name,"Subheadline/Emphasized");
    const caption=text("span","organisation-person-caption");
    if(user.isAdmin)caption.append(text("span","organisation-admin-badge","ADMIN","Caption2/Emphasized"));
    caption.append(document.createTextNode(user.position||"Position not set"));
    identityCopy.append(name,caption);
    identity.append(identityCopy);
    const contact=text("div","organisation-contact");
    contact.append(createContactCopy(user.email,"Email"),createContactCopy(user.mobile,"Phone number"));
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
    row.append(identity,contact,timeNode(user.createdAt),statusPill(user.active));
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
      observeActionButton(options);
      options.addEventListener("click",()=>openUserActions(options,user));
      row.append(options);
    }else{
      row.append(text("span","organisation-person-options-spacer"));
    }
    return row;
  }

  function openPlantAccess(anchor,list){
    toggle(anchor,()=>{
      const panel=text("div","popover organisation-plant-access-popover");
      const heading=text("div","organisation-plant-access-heading","Plant access","Caption1/Emphasized");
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
      panel.append(heading,plants);
      return registerPanel(panel,anchor,{label:"Plant access",radius:18,width:260});
    });
  }

  function createVisitorRow(visitor){
    const row=text("div","organisation-person-row organisation-visitor-row");
    row.dataset.status=visitor.active?"active":"disabled";
    row.setAttribute("role","listitem");
    const identity=text("div","organisation-person-identity");
    identity.append(createAvatar(initials(visitor.name),{size:40}));
    const identityCopy=text("div","organisation-person-copy");
    identityCopy.append(
      text("strong","organisation-person-name",visitor.name,"Subheadline/Emphasized"),
      text("span","organisation-person-caption","Visitor access","Footnote/Regular")
    );
    identity.append(identityCopy);
    const contact=text("div","organisation-contact");
    contact.append(createContactCopy(visitor.email,"Email"),createContactCopy(visitor.mobile,"Phone number"));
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
      button.addEventListener("click",()=>openPlantAccess(button,visitor.plants));
      plantCell.append(button);
    }else{
      plantCell.append(text("span","organisation-plant-access-empty","No plant access","Footnote/Regular"));
    }
    row.append(
      identity,
      contact,
      plantCell,
      timeNode(visitor.createdAt),
      statusPill(visitor.active),
      text("span","organisation-person-options-spacer")
    );
    return row;
  }

  function createTeamCard(){
    if(!access?.canViewTeam)return null;
    if(teamError){
      const card=text("section","organisation-data-card wd-discussion-card organisation-team-card");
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
    const head=text("div","organisation-team-column-head");
    head.setAttribute("aria-hidden","true");
    head.append(
      text("span","","Member","Caption1/Regular"),
      text("span","","Contact","Caption1/Regular"),
      text("span","","Created","Caption1/Regular"),
      text("span","","Status","Caption1/Regular"),
      text("span","","","Caption1/Regular")
    );
    const list=text("div","organisation-person-list organisation-team-list");
    list.setAttribute("role","list");
    if(users.length)list.append(...users.map(createTeamRow));
    else list.append(text("p","organisation-card-empty","No team members yet.","Footnote/Regular"));
    return createDataCard({
      title:"Team management",
      count:users.length,
      summary:`${users.length===1?"person":"people"} with access`,
      className:"organisation-team-card",
      content:[head,list]
    });
  }

  function createVisitorCard(){
    if(!access?.canViewVisitors)return null;
    if(visitorError){
      const card=text("section","organisation-data-card wd-discussion-card organisation-visitor-card");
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
    const head=text("div","organisation-visitor-column-head");
    head.setAttribute("aria-hidden","true");
    head.append(
      text("span","","Visitor","Caption1/Regular"),
      text("span","","Contact","Caption1/Regular"),
      text("span","","Plant access","Caption1/Regular"),
      text("span","","Created","Caption1/Regular"),
      text("span","","Status","Caption1/Regular"),
      text("span","","","Caption1/Regular")
    );
    const list=text("div","organisation-person-list organisation-visitor-list");
    list.setAttribute("role","list");
    if(visitors.length)list.append(...visitors.map(createVisitorRow));
    else list.append(text("p","organisation-card-empty","No visitor accounts for this company.","Footnote/Regular"));
    return createDataCard({
      title:"Visitor management",
      count:visitors.length,
      summary:`${visitors.length===1?"visitor account":"visitor accounts"} with plant-scoped access`,
      className:"organisation-visitor-card",
      content:[head,list]
    });
  }

  function renderDetail(){
    resetActionSurfaces();
    mapHandle?.destroy?.();
    if(mapPin)glass.removeSurface(mapPin);
    mapHandle=null;
    mapPin=null;
    if(!company){
      detail.replaceChildren();
      setDetailVisible(false);
      return;
    }
    mapHandle=createMap(company);
    const nodes=[createHero(company,mapHandle)];
    const team=createTeamCard();
    const visitor=createVisitorCard();
    if(team)nodes.push(team);
    if(visitor)nodes.push(visitor);
    detail.replaceChildren(...nodes);
    detail.removeAttribute("aria-busy");
    requestAnimationFrame(()=>{
      pageScroll.sync();
      treeScroll.sync();
    });
  }

  async function loadCompanyDetails(id,{companyOverride=null}={}){
    if(!id)return;
    setDetailVisible(true);
    const generation=++selectionGeneration;
    detail.setAttribute("aria-busy","true");
    const [companyResult,usersResult,visitorsResult]=await Promise.allSettled([
      companyOverride?Promise.resolve(companyOverride):repository.getCompany(id),
      access?.canViewTeam?repository.listUsers(id):Promise.resolve([]),
      access?.canViewVisitors?repository.listVisitors(id):Promise.resolve([]),
    ]);
    if(destroyed||generation!==selectionGeneration||id!==selectedId)return;
    if(companyResult.status==="rejected"||!companyResult.value){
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
      detail.replaceChildren(error);
      detail.removeAttribute("aria-busy");
      return;
    }
    company=companyResult.value;
    users=usersResult.status==="fulfilled"?[...usersResult.value]:[];
    visitors=visitorsResult.status==="fulfilled"?[...visitorsResult.value]:[];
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
      users=[...rows];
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
      visitors=[...rows];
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
        detail.replaceChildren(restricted);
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
        detail.replaceChildren();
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
      detail.replaceChildren(state);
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
      scrollTop:viewport.scrollTop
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
      detail.replaceChildren();
      setDetailVisible(false);
    }
    requestAnimationFrame(()=>{
      viewport.scrollTop=pendingScrollTop;
      pageScroll.sync();
    });
  }

  function destroy(){
    destroyed=true;
    selectionGeneration++;
    mapHandle?.destroy?.();
    if(mapPin)glass.removeSurface(mapPin);
    pageScroll.destroy();
    treeScroll.destroy();
    treeSkeleton?.destroy?.();
    detailSkeleton?.destroy?.();
    resetActionSurfaces();
  }

  return {
    element,
    show,
    hide,
    snapshot,
    restore,
    destroy,
    get visible(){return visible;}
  };
}
