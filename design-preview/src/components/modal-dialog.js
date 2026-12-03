import {createTextElement as text} from "../foundations/dom.js";
import {
 modalOverlayEnterDuration,
 modalOverlayExitDuration,
 motionDuration,
 motionEasing,
 reducedMotion
} from "../foundations/motion.js";
import {createStandardButton} from "./controls.js";
import {assetURL,createMaskedIcon,opaqueMaskURL} from "./icons.js";

const activeDialogs=[];

export function createDialogTitleIcon(source,{danger=false,className="",glyphClassName="plants-device-dialog-title-glyph"}={}){
 const host=text("span",[
  "plants-device-dialog-title-icon",
  danger?"is-danger":"",
  className
 ].filter(Boolean).join(" "));
 const glyph=typeof source==="string"
  ?createMaskedIcon(source,glyphClassName)
  :source;
 if(glyph)host.append(glyph);
 return host;
}

export function closeActiveDialog({immediate=true,restoreFocus=false}={}){
 for(const modal of [...activeDialogs].reverse()){
  modal.close({immediate,restoreFocus:false});
 }
}

export function createModalDialog({
 glass,
 title,
 description="",
 className="",
 titleIcon=null,
 showHeader=true,
 showClose=true,
 closeIcon=null,
 closeOnBackdrop=true,
 closeOnEscape=true,
  autoFocus=true,
 panelMaterial=true,
 content,
  animateHeight=true,
 restoreFocus=true,
 onBeforeClose=null,
 onClose=null
}){
 const parentDialog=activeDialogs.at(-1);
 if(parentDialog?.dialog)parentDialog.dialog.inert=true;
 const previousFocus=document.activeElement;
 const layer=text("div","plants-device-modal wd-modal-fullscreen");
 const backdrop=text("div","wd-modal-backdrop");
 backdrop.setAttribute("aria-hidden","true");
 const dialog=text("section",[
  "plants-device-dialog",
  "wd-modal-panel",
  panelMaterial?"wd-glass--surface wd-glass-popup":"",
  className
 ].filter(Boolean).join(" "));
 const frame=text("div","plants-device-dialog-frame wd-modal-panel-frame");
 dialog._wdFade=frame;
 dialog.setAttribute("role","dialog");
 dialog.setAttribute("aria-modal","true");
 dialog.setAttribute("aria-label",title);
 const headingId=`modal-dialog-${Math.random().toString(36).slice(2)}`;
 dialog.setAttribute("aria-labelledby",headingId);
 const titleNode=text("h2","plants-device-dialog-title",title,"Subheadline/Emphasized");
 titleNode.id=headingId;
 let closeButton=null;
 if(showHeader){
  const head=text("header","plants-device-dialog-head");
  const titleRow=text("div","plants-device-dialog-title-row");
  const headingCopy=text("div","plants-device-dialog-heading");
  headingCopy.append(titleNode);
  if(description)headingCopy.append(text("p","plants-device-dialog-description",description,"Footnote/Regular"));
  titleRow.append(titleIcon||createDialogTitleIcon(opaqueMaskURL("plants/detail/info2.svg")));
  titleRow.append(headingCopy);
  if(showClose){
   closeButton=createStandardButton({
    label:"Close",
    iconOnly:true,
    className:"plants-device-dialog-close",
    icon:closeIcon||createMaskedIcon(assetURL("tab-close.svg"),"plants-device-action-icon")
   });
  }
  head.append(titleRow,...(closeButton?[closeButton]:[]));
  frame.append(head,content);
 }else{
  dialog.removeAttribute("aria-labelledby");
  frame.append(content);
 }
 dialog.append(frame);
 layer.append(backdrop,dialog);
 document.body.append(layer);
 if(panelMaterial)glass?.addSurface({host:dialog,radius:30});
 if(closeButton)glass?.addSurface({host:closeButton,radius:18});

 let resizeObserver=null;
 let heightAnimation=null;
 let lastFrameHeight=0;
 let heightMotionDestroyed=false;
 if(animateHeight&&typeof ResizeObserver!=="undefined"){
  resizeObserver=new ResizeObserver(entries=>{
   if(heightMotionDestroyed||closed)return;
   const entry=entries.at(-1);
   const nextHeight=entry?.contentRect?.height??frame.offsetHeight;
   if(!lastFrameHeight){
    lastFrameHeight=nextHeight;
    return;
   }
   if(Math.abs(nextHeight-lastFrameHeight)<.5)return;
   const frameDelta=nextHeight-lastFrameHeight;
   const continuing=Boolean(heightAnimation);
   const targetHeight=continuing?nextHeight:dialog.offsetHeight;
   const previousHeight=continuing
    ?dialog.getBoundingClientRect().height
    :Math.max(0,targetHeight-frameDelta);
   lastFrameHeight=nextHeight;
   if(reducedMotion()||layer.dataset.closing)return;
   heightAnimation?.cancel();
   heightAnimation=null;
   dialog.style.height=`${targetHeight}px`;
   dialog.style.overflow="hidden";
   dialog.style.willChange="height";
   dialog.dataset.heightAnimating="true";
   const animation=dialog.animate(
    [{height:`${previousHeight}px`},{height:`${targetHeight}px`}],
    {
     duration:motionDuration("--wd-motion-content-grow"),
     easing:motionEasing("--wd-ease-content-grow")
    }
   );
   heightAnimation=animation;
   animation.finished.catch(()=>{}).finally(()=>{
    if(heightAnimation!==animation||heightMotionDestroyed)return;
    heightAnimation=null;
    dialog.style.removeProperty("height");
    dialog.style.removeProperty("overflow");
    dialog.style.removeProperty("will-change");
    dialog.removeAttribute("data-height-animating");
   });
  });
  resizeObserver.observe(frame);
  lastFrameHeight=frame.offsetHeight;
 }
 function destroyHeightMotion(){
  heightMotionDestroyed=true;
  resizeObserver?.disconnect();
  heightAnimation?.cancel();
  heightAnimation=null;
  dialog.style.removeProperty("height");
  dialog.style.removeProperty("overflow");
  dialog.style.removeProperty("will-change");
  dialog.removeAttribute("data-height-animating");
 }

 let closed=false;
 let closing=false;
 const surfaceHosts=[...(panelMaterial?[dialog]:[]),...(closeButton?[closeButton]:[])];
 function registerSurface(host,radius=18,options={}){
  if(!host)return;
  glass?.addSurface({host,radius,...options});
  surfaceHosts.push(host);
 }
 function release(){
  if(closed)return;
  closed=true;
  const index=activeDialogs.findIndex(item=>item.layer===layer);
  if(index>=0)activeDialogs.splice(index,1);
  if(parentDialog?.dialog?.isConnected)parentDialog.dialog.inert=false;
  try{onClose?.();}catch{}
  document.removeEventListener("keydown",handleDocumentEscape,true);
  destroyHeightMotion();
  for(const host of surfaceHosts)glass?.removeSurface(host);
  layer.remove();
  if(restoreFocus&&previousFocus instanceof HTMLElement&&previousFocus.isConnected)previousFocus.focus({preventScroll:true});
 }
 function close({immediate=false,restoreFocus:shouldRestore=restoreFocus,force=false}={}){
  if(closed||(closing&&!immediate))return;
  if(!force&&onBeforeClose?.()===false)return false;
  closing=true;
  layer.inert=true;
  if(immediate||reducedMotion()){
   if(!shouldRestore)restoreFocus=false;
   release();
   return;
  }
  if(!shouldRestore)restoreFocus=false;
  layer.removeAttribute("data-entering");
  layer.dataset.closing="true";
  setTimeout(release,modalOverlayExitDuration());
 }
 closeButton?.addEventListener("click",()=>close());
 function hasVisiblePopover(){
  return [...document.querySelectorAll("#overlays .popover")].some(node=>{
   if(node.hidden||!node.getClientRects().length)return false;
   const style=getComputedStyle(node);
   return style.display!=="none"&&style.visibility!=="hidden"&&Number(style.opacity)!==0;
  });
 }
 layer.addEventListener("pointerdown",event=>{
  const dismissTarget=event.target.closest?.("[data-modal-dismiss]");
  if((event.target===layer||event.target===backdrop||dismissTarget)&&closeOnBackdrop)close();
 });
 layer.addEventListener("keydown",event=>{
  if(event.key==="Escape"){
   if(!closeOnEscape)return;
   if(hasVisiblePopover())return;
   event.preventDefault();
   event.stopPropagation();
   close();
   return;
  }
  if(event.key!=="Tab")return;
  const focusable=[...dialog.querySelectorAll("button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex='0']")]
   .filter(element=>element.getClientRects().length);
  if(!focusable.length)return;
  const first=focusable[0],last=focusable[focusable.length-1];
  if(event.shiftKey&&document.activeElement===first){
   event.preventDefault();
   last.focus();
  }else if(!event.shiftKey&&document.activeElement===last){
   event.preventDefault();
   first.focus();
  }
 });
 function handleDocumentEscape(event){
  if(event.key!=="Escape"||!closeOnEscape||closed||closing)return;
  if(activeDialogs.at(-1)?.layer!==layer)return;
  if(hasVisiblePopover())return;
  event.preventDefault();
  event.stopPropagation();
  close();
 }
 document.addEventListener("keydown",handleDocumentEscape,true);
 if(!reducedMotion()){
  layer.dataset.entering="";
  setTimeout(()=>{
   if(layer.isConnected&&!layer.dataset.closing)layer.dataset.entered="";
  },modalOverlayEnterDuration());
 }
 if(autoFocus){
  requestAnimationFrame(()=>{
   const firstTarget=[...dialog.querySelectorAll(
    "[autofocus],input:not(:disabled),button:not(.plants-device-dialog-close)"
   )].find(element=>element.getClientRects().length>0);
   firstTarget?.focus({preventScroll:true});
  });
 }
 const controller={layer,dialog,close,registerSurface};
 activeDialogs.push(controller);
 return controller;
}
