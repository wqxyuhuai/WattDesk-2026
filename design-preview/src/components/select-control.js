import {createMaskedIcon,opaqueMaskURL} from "./icons.js";
import {menuList,menuRow,mountMenu} from "./menu-popover.js";
import {menuEndAlign} from "./popover.js";
import {createScrollFeedback} from "./scroll-feedback.js";

const SELECT_VARIANTS=new Set(["default","form","compact","table","adaptive"]);

function normalizeOption(option){
 if(option&&typeof option==="object"){
  return {
   value:option.value,
   label:option.label??String(option.value),
   description:String(option.description??""),
   disabled:Boolean(option.disabled),
   depth:Number(option.depth||0),
   parentId:option.parentId??null,
   hasChildren:Boolean(option.hasChildren),
   icon:option.icon??null
  };
 }
 return {value:option,label:String(option),description:"",disabled:false};
}

export function createSelectControl({
 label,
 value,
 options=[],
 onChange=()=>{},
 className="",
 valueClassName="",
 placeholder="",
 placeholderClassName="",
 menuClassName="",
 optionClassName="",
 variant="default",
 registerPanel,
 close,
 toggle,
 radius=30,
 align="start",
 alignOffset=radius,
 menuWidth,
 matchTriggerWidth=false,
  reserveIconSpace=false,
 chooseLabel=`Choose ${label}`,
 panelBuilder=null,
 searchable=false,
  chevronIcon=null,
  chevronClassName="",
  chevronRotate=true,
 ariaLabel,
 id="",
 name="",
 panelId=""
}={}){
 const controller=new AbortController();
 let normalized=options.map(normalizeOption);
 if(value!==undefined&&value!==null&&value!==""&&!normalized.some(option=>Object.is(option.value,value)))normalized.unshift(normalizeOption(value));

 const field=document.createElement(searchable?"div":"button");
 if(!searchable)field.type="button";
 const safeVariant=SELECT_VARIANTS.has(variant)?variant:"default";
 field.className=[
  "wd-select-trigger",
  `wd-select--${safeVariant}`,
  searchable?"wd-select-trigger--searchable":"",
  "wd-control-state",
  "wd-edit-field",
  className
 ].filter(Boolean).join(" ");
 field.setAttribute("aria-haspopup","listbox");
 field.setAttribute("aria-expanded","false");
 if(id)field.id=id;
 if(name)field.name=name;

 const valueNode=searchable?document.createElement("input"):document.createElement("span");
 valueNode.className=["wd-select-value",valueClassName].filter(Boolean).join(" ");
 if(searchable){
  valueNode.type="text";
  valueNode.classList.add("wd-select-input");
  valueNode.autocomplete="off";
  valueNode.spellcheck=false;
  valueNode.setAttribute("role","combobox");
  valueNode.setAttribute("aria-autocomplete","list");
  valueNode.setAttribute("aria-expanded","false");
 }else{
  valueNode.setAttribute("aria-hidden","true");
 }
 const chevron=createMaskedIcon(
  chevronIcon||opaqueMaskURL("asset-14.svg"),
  ["wd-select-chevron",chevronClassName].filter(Boolean).join(" "),
 );
 if(!chevronRotate)chevron.style.transform="none";
 field.append(valueNode,chevron);

 let selectedValue=value;
 let activePanel=null;
 let activeRows=[];
 let activeEmpty=null;
 const collapsedParents=new Set();
 let typeahead="";
 let typeaheadTimer=0;
 let scrollFeedback=null;
 let searchQuery="";

 const findOption=next=>normalized.find(option=>Object.is(option.value,next));
 const sync=()=>{
  const current=findOption(selectedValue);
  const isPlaceholder=!current||current.label==="";
  const currentLabel=isPlaceholder?(placeholder||current?.label||String(selectedValue??"")):current.label;
  if(searchable){
   const displayValue=searchQuery||(isPlaceholder?"":currentLabel);
   valueNode.value=displayValue;
   valueNode.placeholder=isPlaceholder&&document.activeElement!==valueNode?(placeholder||""):"";
   valueNode.setAttribute("aria-label",label||chooseLabel);
  }else{
   valueNode.textContent=currentLabel;
   if(placeholderClassName)valueNode.classList.toggle(placeholderClassName,isPlaceholder);
  }
  field.dataset.value=String(selectedValue??"");
  const accessibleName=typeof ariaLabel==="function"
   ?ariaLabel(currentLabel)
   :ariaLabel??`${label?`${label}: `:""}${currentLabel}`;
  field.setAttribute("aria-label",accessibleName);
 };
 sync();

 const setValue=(next,{notify=false}={})=>{
  searchQuery="";
  if(Object.is(selectedValue,next)){
   sync();
   return;
  }
  selectedValue=next;
  sync();
  if(notify)onChange(next);
 };

 const clearTypeahead=()=>{
  clearTimeout(typeaheadTimer);
  typeaheadTimer=0;
  typeahead="";
 };

 const enabledRows=()=>activeRows.filter(row=>!row.hidden&&!row.disabled&&row.getAttribute("aria-disabled")!=="true");
 const focusOption=row=>row?.focus({preventScroll:true});

 const disposeScrollFeedback=()=>{
  scrollFeedback?.destroy();
  scrollFeedback=null;
 };

 const closeActivePanel=()=>{
  const panel=activePanel;
  activePanel=null;
  activeRows=[];
  clearTypeahead();
  disposeScrollFeedback();
  activeEmpty=null;
  if(searchable&&searchQuery){
   searchQuery="";
   sync();
  }
  valueNode.setAttribute?.("aria-expanded","false");
  if(!panel)return;
  if(close){
   close(true);
   return;
  }
  panel._onClose?.();
  panel.remove();
 };

 const moveFocus=step=>{
  const rows=enabledRows();
  if(!rows.length)return;
  const current=rows.indexOf(document.activeElement);
  const next=current<0?(step>0?0:rows.length-1):(current+step+rows.length)%rows.length;
  focusOption(rows[next]);
 };

 const focusInitial=preferred=>{
  const rows=enabledRows();
  if(!rows.length)return;
  if(preferred==="first"){
   focusOption(rows[0]);
   return;
  }
  if(preferred==="last"){
   focusOption(rows[rows.length-1]);
   return;
  }
  const selected=rows.find(row=>row.getAttribute("aria-selected")==="true");
  focusOption(selected||(preferred==="selected-last"?rows[rows.length-1]:rows[0]));
 };

 const filterActiveRows=query=>{
  const normalizedQuery=String(query||"").trim().toLocaleLowerCase();
  let visible=0;
  for(let index=0;index<activeRows.length;index+=1){
   const option=normalized[index];
   const match=!normalizedQuery||`${option.label} ${option.description}`.toLocaleLowerCase().includes(normalizedQuery);
   let collapsed=false;
   let parent=option.parentId;
   while(!normalizedQuery&&parent){
    if(collapsedParents.has(parent)){
     collapsed=true;
     break;
    }
    parent=normalized.find(candidate=>Object.is(candidate.value,parent))?.parentId??null;
   }
   const rowVisible=match&&!collapsed;
   activeRows[index].hidden=!rowVisible;
   activeRows[index].setAttribute("aria-hidden",String(!rowVisible));
   const toggle=activeRows[index].querySelector(".wd-select-tree-toggle");
   if(toggle)toggle.classList.toggle("is-expanded",!collapsedParents.has(option.value));
   if(rowVisible)visible+=1;
  }
  if(activeEmpty)activeEmpty.hidden=visible>0;
  scrollFeedback?.sync();
 };

 const openPanel=preferred=>{
  if(!registerPanel)return;
  const start=()=>{
   if(panelBuilder){
    const mounted=panelBuilder({field,selectedValue});
    if(!mounted)return;
    activePanel=mounted;
    activeRows=[];
    const previousClose=mounted._onClose;
    mounted._onClose=()=>{
     if(activePanel===mounted){
      activePanel=null;
      activeRows=[];
      clearTypeahead();
     }
     previousClose?.();
    };
    return mounted;
   }
   const panel=document.createElement("div");
   panel.className=["popover","popover--menu","wd-select-popover",menuClassName].filter(Boolean).join(" ");
   if(searchable)panel.classList.add("wd-select-popover--searchable");
   const list=menuList();
   list.setAttribute("role","listbox");
   list.setAttribute("aria-label",chooseLabel);
   list.setAttribute("aria-orientation","vertical");
   const rows=[];
   for(const option of normalized){
    const row=menuRow(option.label,{
      checked:false,
      showCheck:false,
      description:option.description,
      iconNode:option.icon||(reserveIconSpace?document.createElement("span"):null)
    });
    row.classList.add("wd-select-option");
    if(option.description)row.classList.add("has-description");
    if(optionClassName)row.classList.add(optionClassName);
    if(option.depth)row.style.paddingLeft=`${14+option.depth*16}px`;
    if(option.parentId)row.dataset.parentId=String(option.parentId);
    if(option.depth)row.dataset.depth=String(option.depth);
    row.setAttribute("role","option");
    row.setAttribute("aria-selected",String(Object.is(option.value,selectedValue)));
    row.setAttribute("aria-disabled",String(option.disabled));
    row.dataset.value=String(option.value);
    row.tabIndex=-1;
    row.disabled=option.disabled;
    const check=document.createElement("span");
    check.className="wd-select-check";
    check.setAttribute("aria-hidden","true");
    row.append(check);
    if(option.hasChildren){
     const toggle=document.createElement("span");
     toggle.className="wd-select-tree-toggle";
     toggle.setAttribute("role","button");
     toggle.setAttribute("tabindex","0");
     toggle.setAttribute("aria-label",`Toggle ${option.label}`);
     toggle.classList.add("is-expanded");
     const toggleTree=event=>{
      event.preventDefault();
      event.stopPropagation();
      if(collapsedParents.has(option.value))collapsedParents.delete(option.value);
      else collapsedParents.add(option.value);
      filterActiveRows(searchQuery);
     };
     toggle.addEventListener("click",toggleTree);
     toggle.addEventListener("keydown",event=>{
      if(event.key==="Enter"||event.key===" "){
       event.stopPropagation();
       toggleTree(event);
      }
     });
     row.prepend(toggle);
    }
    row.addEventListener("click",()=>{
     if(option.disabled)return;
     const changed=!Object.is(selectedValue,option.value);
     searchQuery="";
     setValue(option.value);
     close?.(true);
     requestAnimationFrame(()=>{
      const target=searchable?valueNode:field;
      if(target.isConnected)target.focus({preventScroll:true});
     });
     if(changed)onChange(option.value);
    });
    list.append(row);
    rows.push(row);
   }
   let optionsHost=null;
   let optionsViewport=null;
   let empty=null;
   if(searchable){
    optionsHost=document.createElement("div");
    optionsHost.className="wd-select-options-host";
    optionsViewport=document.createElement("div");
    optionsViewport.className="wd-select-options";
    optionsViewport.append(list);
    empty=document.createElement("p");
    empty.className="wd-select-empty";
    empty.textContent="No matching options";
    empty.hidden=true;
    optionsViewport.append(empty);
    optionsHost.append(optionsViewport);
   }
   list.addEventListener("keydown",event=>{
    if(event.key==="ArrowDown"||event.key==="ArrowUp"){
     event.preventDefault();
     moveFocus(event.key==="ArrowDown"?1:-1);
     return;
    }
    if(event.key==="Home"||event.key==="End"){
     event.preventDefault();
     const options=enabledRows();
     focusOption(event.key==="Home"?options[0]:options[options.length-1]);
     return;
    }
    if(event.key==="Escape"||event.key==="Tab"){
     event.preventDefault();
     event.stopPropagation();
     closeActivePanel();
     field.focus({preventScroll:true});
     return;
    }
    if(event.key.length===1&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&/\S/.test(event.key)){
     event.preventDefault();
     clearTimeout(typeaheadTimer);
     typeahead+=event.key.toLocaleLowerCase();
     typeaheadTimer=setTimeout(clearTypeahead,600);
     const options=enabledRows();
     if(!options.length)return;
     const current=options.indexOf(document.activeElement);
     for(let offset=1;offset<=options.length;offset+=1){
      const row=options[(Math.max(0,current)+offset)%options.length];
      if(row.textContent.trim().toLocaleLowerCase().startsWith(typeahead)){
       focusOption(row);
       break;
      }
     }
    }
   });
   mountMenu(panel,{label:chooseLabel,children:searchable?[optionsHost]:[list]});
   const resolvedWidth=matchTriggerWidth&&menuWidth===undefined
    ?field.offsetWidth
    :menuWidth;
   const width=typeof resolvedWidth==="function"?resolvedWidth(field):resolvedWidth;
   const panelOptions={label:chooseLabel,radius,align};
   if(width!==undefined)panelOptions.width=width;
   if(panelId)panelOptions.id=panelId;
   if(align==="end"&&Number.isFinite(alignOffset)){
    panelOptions.alignRight=menuEndAlign(field,alignOffset);
   }
   const mounted=registerPanel(panel,field,panelOptions);
   if(searchable){
    scrollFeedback=createScrollFeedback({
     host:optionsHost,
     viewport:optionsViewport,
     elastic:false,
     visibility:"always",
     topInset:0,
     bottomInset:0
    });
   }
   activePanel=mounted;
   activeRows=rows;
   activeEmpty=empty;
   if(searchable){
    valueNode.setAttribute("aria-expanded","true");
    filterActiveRows(searchQuery);
   }
   const previousClose=mounted._onClose;
   mounted._onClose=()=>{
    if(activePanel===mounted){
     activePanel=null;
     activeRows=[];
     activeEmpty=null;
     clearTypeahead();
     disposeScrollFeedback();
     if(searchable){
      searchQuery="";
      sync();
      valueNode.setAttribute("aria-expanded","false");
     }
    }
    previousClose?.();
   };
   requestAnimationFrame(()=>{
    if(activePanel!==mounted)return;
    if(searchable)valueNode.focus({preventScroll:true});
    else focusInitial(preferred);
    scrollFeedback?.sync();
   });
   return mounted;
  };
  if(toggle)toggle(field,start);
  else start();
 };

 field.addEventListener("click",event=>{
  if(searchable&&activePanel&&event.target===valueNode)return;
  if(searchable&&!activePanel&&event.target===valueNode)valueNode.select?.();
  openPanel("selected-first");
 },{signal:controller.signal});
 field.addEventListener("keydown",event=>{
  if(!["ArrowDown","ArrowUp","Home","End"].includes(event.key))return;
  event.preventDefault();
  if(searchable&&activePanel){
   if(event.key==="ArrowDown")focusOption(enabledRows()[0]);
   if(event.key==="ArrowUp"){
    const rows=enabledRows();
    focusOption(rows[rows.length-1]);
   }
   if(event.key==="Home")focusOption(enabledRows()[0]);
   if(event.key==="End"){
    const rows=enabledRows();
    focusOption(rows[rows.length-1]);
   }
   return;
  }
  const preferred=event.key==="ArrowUp"?"selected-last":event.key==="End"?"last":event.key==="Home"?"first":"selected-first";
  openPanel(preferred);
 },{signal:controller.signal});
 if(searchable){
  valueNode.addEventListener("focus",()=>{
   valueNode.placeholder="";
   const current=findOption(selectedValue);
   if(!current||current.label===""){
    searchQuery="";
    valueNode.value="";
   }
  },{signal:controller.signal});
  valueNode.addEventListener("blur",()=>{
   if(!activePanel)sync();
  },{signal:controller.signal});
  valueNode.addEventListener("input",()=>{
   searchQuery=valueNode.value;
   sync();
   if(activePanel)filterActiveRows(searchQuery);
   else openPanel("selected-first");
  },{signal:controller.signal});
  valueNode.addEventListener("keydown",event=>{
   if(event.key==="Enter"&&activePanel){
    const first=enabledRows()[0];
    if(first){event.preventDefault();first.click();}
    return;
   }
   if((event.key==="Escape"||event.key==="Tab")&&activePanel){
    event.preventDefault();
    event.stopPropagation();
    closeActivePanel();
   }
  },{signal:controller.signal});
 }

 const setOptions=(nextOptions,{value:nextValue=selectedValue,notify=false}={})=>{
  closeActivePanel();
  const previous=selectedValue;
  normalized=(Array.isArray(nextOptions)?nextOptions:[]).map(normalizeOption);
  selectedValue=nextValue;
  sync();
  if(notify&&!Object.is(previous,nextValue))onChange(nextValue);
 };

 const updateOption=(currentValue,patch,{notify=false}={})=>{
  const index=normalized.findIndex(option=>Object.is(option.value,currentValue));
  if(index<0||!patch||typeof patch!=="object")return false;
  closeActivePanel();
  const previousOption=normalized[index];
  const nextOption=normalizeOption({...previousOption,...patch});
  normalized[index]=nextOption;
  const wasSelected=Object.is(selectedValue,currentValue);
  if(wasSelected)selectedValue=nextOption.value;
  sync();
  if(notify&&wasSelected&&!Object.is(currentValue,nextOption.value))onChange(nextOption.value);
  return true;
 };

 return {
  element:field,
  valueElement:valueNode,
  getValue:()=>selectedValue,
  getOptions:()=>normalized.map(({description,...option})=>description?{...option,description}:option),
  setValue:next=>setValue(next),
  setOptions,
  updateOption,
  destroy:()=>{
   closeActivePanel();
   clearTypeahead();
   controller.abort();
  }
 };
}
