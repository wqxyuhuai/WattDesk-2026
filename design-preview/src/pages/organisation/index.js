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

function createInfoMetric(label,value,{iconFile="",className=""}={}){
  const metric=text("div",["organisation-metric",className].filter(Boolean).join(" "));
  if(iconFile){
    metric.append(createMaskedIcon(opaqueMaskURL(iconFile),"organisation-metric-icon"));
  }
  const copy=text("span","organisation-metric-copy");
  copy.append(
    text("span","organisation-metric-label",label,"Caption1/Regular"),
    text("strong","organisation-metric-value",value||"--","Subheadline/Emphasized")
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

export function createOrganisationPage({
  glass,
  repository,
  mode="teams",
  toast=()=>{},
  registerPanel=()=>{},
  toggle=()=>{},
  onOpenPlant=()=>{},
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
    visibility:"always",
    railGutter:4,
    preserveBottomOnShrink:true,
    bottomInset:10
  });
  const pageScroll=createScrollFeedback({
    host:scrollHost,
    viewport,
    content,
    visibility:"always",
    preserveBottomOnShrink:true,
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
  let mapHandle=null;
  let mapPin=null;
  let treeSkeleton=null;
  let detailSkeleton=null;
  let pendingScrollTop=0;

  treePanel.classList.add("wd-discussion-card");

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
    const identity=text("div","organisation-hero-identity");
    const copy=text("div","organisation-hero-title-copy");
    copy.append(
      text("h1","organisation-title",selectedCompany.name,"Title2/Emphasized"),
      text(
        "span",
        "organisation-code",
        selectedCompany.code?`Company ID · ${selectedCompany.code}`:"Company ID not set",
        "Footnote/Regular"
      )
    );
    identity.append(companyMark(selectedCompany,{size:64}),copy);
    const metrics=text("div","organisation-metrics");
    metrics.append(
      createInfoMetric("Total plants",String(selectedCompany.plantCount)),
      createInfoMetric("End users",String(selectedCompany.ownerCount)),
      createInfoMetric("Superior company",selectedCompany.parentName||"--"),
      createInfoMetric("Country",selectedCompany.regionName||parseCountry(selectedCompany.address)||"--")
    );
    const footer=text("div","organisation-hero-footer");
    const website=selectedCompany.website
      ?text("a","organisation-website",selectedCompany.website,"Footnote/Regular")
      :text("span","organisation-website is-empty","Website not set","Footnote/Regular");
    if(selectedCompany.website){
      website.href=/^https?:\/\//i.test(selectedCompany.website)
        ?selectedCompany.website
        :`https://${selectedCompany.website}`;
      website.target="_blank";
      website.rel="noopener noreferrer";
      website.title="Open company website";
      website.append(createMaskedIcon(
        opaqueMaskURL("asset-14.svg"),
        "organisation-website-arrow"
      ));
    }
    footer.append(
      text(
        "span",
        "organisation-created",
        `Created ${companyCreatedLabel(selectedCompany.createdAt)}`,
        "Footnote/Regular"
      ),
      website
    );
    intro.append(identity,metrics,footer);
    hero.append(intro);
    return hero;
  }

  function cardHeading(title,count,subtitle=""){
    const heading=text("header","organisation-card-heading");
    const copy=text("div","organisation-card-heading-copy");
    copy.append(text("h2","organisation-card-title",title,"Headline/Regular"));
    if(subtitle)copy.append(text("p","organisation-card-subtitle",subtitle,"Footnote/Regular"));
    heading.append(copy,text("span","organisation-card-count",String(count),"Footnote/Emphasized"));
    return heading;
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
    contact.append(
      text("span","organisation-contact-line",user.email||"--","Footnote/Regular"),
      text("span","organisation-contact-line",user.mobile||"--","Footnote/Regular")
    );
    row.append(
      identity,
      contact,
      timeNode(user.createdAt),
      statusPill(user.active)
    );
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
    contact.append(
      text("span","organisation-contact-line",visitor.email||"--","Footnote/Regular"),
      text("span","organisation-contact-line",visitor.mobile||"--","Footnote/Regular")
    );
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
      statusPill(visitor.active)
    );
    return row;
  }

  function createTeamCard(){
    if(!access?.canViewTeam)return null;
    const card=text("section","organisation-data-card wd-discussion-card");
    card.append(cardHeading("Team management",users.length,"People with access to this company"));
    if(teamError){
      const error=text("div","organisation-card-error");
      error.append(text("p","","Team members could not be loaded.","Footnote/Regular"));
      const retry=createStandardButton({label:"Retry",className:"organisation-card-retry"});
      glass.addSurface({host:retry,radius:18});
      retry.addEventListener("click",()=>void loadTeam(selectedId));
      error.append(retry);
      card.append(error);
      return card;
    }
    if(!users.length){
      card.append(text("p","organisation-card-empty","No team members yet.","Footnote/Regular"));
      return card;
    }
    const head=text("div","organisation-team-column-head");
    head.setAttribute("aria-hidden","true");
    head.append(
      text("span","","Member","Caption1/Regular"),
      text("span","","Contact","Caption1/Regular"),
      text("span","","Created","Caption1/Regular"),
      text("span","","Status","Caption1/Regular")
    );
    const list=text("div","organisation-person-list organisation-team-list");
    list.setAttribute("role","list");
    list.append(...users.map(createTeamRow));
    card.append(head,list);
    return card;
  }

  function createVisitorCard(){
    if(!access?.canViewVisitors)return null;
    const card=text("section","organisation-data-card wd-discussion-card");
    card.append(cardHeading("Visitor management",visitors.length,"Accounts with plant-scoped access"));
    if(visitorError){
      const error=text("div","organisation-card-error");
      error.append(text("p","","Visitors could not be loaded.","Footnote/Regular"));
      const retry=createStandardButton({label:"Retry",className:"organisation-card-retry"});
      glass.addSurface({host:retry,radius:18});
      retry.addEventListener("click",()=>void loadVisitors(selectedId));
      error.append(retry);
      card.append(error);
      return card;
    }
    if(!visitors.length){
      card.append(text("p","organisation-card-empty","No visitor accounts for this company.","Footnote/Regular"));
      return card;
    }
    const head=text("div","organisation-visitor-column-head");
    head.setAttribute("aria-hidden","true");
    head.append(
      text("span","","Visitor","Caption1/Regular"),
      text("span","","Contact","Caption1/Regular"),
      text("span","","Plant access","Caption1/Regular"),
      text("span","","Created","Caption1/Regular"),
      text("span","","Status","Caption1/Regular")
    );
    const list=text("div","organisation-person-list organisation-visitor-list");
    list.setAttribute("role","list");
    list.append(...visitors.map(createVisitorRow));
    card.append(head,list);
    return card;
  }

  function renderDetail(){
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

  function show(){
    visible=true;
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
