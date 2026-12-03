import {motionDuration,motionEasing,reducedMotion} from "../foundations/motion.js";

export function menuEndAlign(anchor,radius=0){
 return()=>{
  const rect=anchor.getBoundingClientRect();
  const layoutWidth=anchor.offsetWidth||rect.width;
  return rect.left+(rect.width+layoutWidth)/2+radius;
 };
}

export function createPopoverController({overlays,toastElement,motion,glass}){
 let toastHideTimer;
 let toastEnterAnimation;
 let toastExitAnimation;
 let toastTextAnimation;
 let toastToken=0;
 let toastAnchor=null;
 let repositionFrame=0;
 // Only panels registered here follow their anchor. Search and other
 // full-surface overlays manage their own placement.
 const openPanels=new Set();
 // Every floating surface shares the reviewed Glass Surface branch. A panel
 // that already mounted its own material (date picker, history, search) is left
 // alone, so opening it cannot stack a second backdrop or ResizeObserver.
 function ensureSurface(panel,{radius=18,interactive=false}={}){
  if(!glass||!panel)return null;
  if(panel.classList.contains("wd-glass")||panel.querySelector(":scope>.wd-glass-material"))return null;
  panel.classList.add("wd-glass--surface","wd-glass-popup");
  glass.addSurface({host:panel,radius,interactive});
  return panel;
 }
 function releaseSurface(panel){
  if(!glass||!panel)return;
  if(!panel.classList.contains("wd-glass"))return;
  glass.removeSurface(panel);
 }
 // Tooltips and toasts are display-only: they keep the material and the pointer
 // optics, but must not inherit a click/lift affordance from the shared host.
 function prepareStaticSurface(el,radius){
  if(!el)return;
  el.classList.add("wd-glass--surface","wd-glass-popup");
  ensureSurface(el,{radius});
 }
 // Mount the material before the first toast. Creating the backdrop layer in
 // the same frame that it becomes visible can expose one frame without blur.
 prepareStaticSurface(toastElement,24);
 if(toastElement)toastElement.style.opacity="1";
 function hideToast(token){
  if(token!==toastToken)return;
  toastEnterAnimation?.cancel();
  toastTextAnimation?.cancel();
  toastEnterAnimation=null;
  toastTextAnimation=null;
  if(reducedMotion()){
   toastElement.hidden=true;
   return;
  }
  const currentTranslate=getComputedStyle(toastElement).translate;
  const translate=currentTranslate&&currentTranslate!=="none"?currentTranslate:"0 0";
  // Entry keeps the pre-mounted glass fully opaque. On exit, fade the complete
  // toast together so text and material leave on one timeline.
  const animation=toastElement.animate(
   [{opacity:1,translate},{opacity:0,translate:"0 -4px"}],
   {duration:motionDuration("--wd-motion-panel-exit"),easing:motionEasing("--wd-ease-hover-out"),fill:"forwards"}
  );
  toastExitAnimation=animation;
  animation.finished.then(()=>{
   if(token!==toastToken)return;
   toastElement.hidden=true;
   animation.cancel();
   toastExitAnimation=null;
  }).catch(()=>{
   if(token===toastToken){
    toastExitAnimation=null;
   }
  });
 }
 function positionToast(){
  const pageTitle=[...document.querySelectorAll(".wd-page-breadcrumb-current")]
   .find(title=>title.getClientRects().length&&title.getBoundingClientRect().height>0);
  if(pageTitle){
   const rect=pageTitle.getBoundingClientRect();
   toastElement.style.top=`${rect.top+rect.height/2-toastElement.getBoundingClientRect().height/2}px`;
  }else{
   toastElement.style.removeProperty("top");
  }
  if(toastAnchor?.isConnected){
   const rect=toastAnchor.getBoundingClientRect();
   toastElement.style.left=`${rect.left+rect.width/2}px`;
   toastElement.dataset.toastScope="content";
   return;
  }
  toastElement.style.removeProperty("left");
  delete toastElement.dataset.toastScope;
 }
 function toast(message,{centerWithin=null}={}){
  const el=toastElement;prepareStaticSurface(el,24);
  // The material is a child; replacing textContent would delete it. Keep the
  // message in its own node so repeated toasts reuse the mounted surface.
  let text=el.querySelector(":scope>.wd-toast-text");
  if(!text){
   text=document.createElement("span");
   text.className="wd-toast-text";
   text.dataset.typeStyle="Footnote/Medium";
   el.append(text);
  }
  const token=++toastToken;
  const wasHidden=el.hidden;
  const textStyle=getComputedStyle(text);
  const currentTextOpacity=wasHidden?0:Number.parseFloat(textStyle.opacity)||0;
  const computedTranslate=wasHidden?"0 -4px":getComputedStyle(el).translate;
  const currentTranslate=computedTranslate&&computedTranslate!=="none"?computedTranslate:"0 0";
  clearTimeout(toastHideTimer);
  toastEnterAnimation?.cancel();
  toastExitAnimation?.cancel();
  toastTextAnimation?.cancel();
  toastEnterAnimation=null;
  toastExitAnimation=null;
  toastTextAnimation=null;
  text.textContent=message;
  toastAnchor=centerWithin instanceof Element?centerWithin:null;
  el.hidden=false;
  el.style.opacity="1";
  positionToast();
  if(!reducedMotion()){
   const animation=el.animate(
    [{translate:currentTranslate},{translate:"0 0"}],
    {duration:motionDuration("--wd-motion-panel"),easing:motionEasing("--wd-ease-panel")}
   );
   toastEnterAnimation=animation;
   const textAnimation=text.animate(
    [{opacity:currentTextOpacity},{opacity:1}],
    {duration:motionDuration("--wd-motion-panel"),easing:motionEasing("--wd-ease-panel")}
   );
   toastTextAnimation=textAnimation;
   Promise.all([animation.finished,textAnimation.finished]).catch(()=>{}).finally(()=>{
    if(toastEnterAnimation===animation)toastEnterAnimation=null;
    if(toastTextAnimation===textAnimation)toastTextAnimation=null;
   });
  }
  toastHideTimer=setTimeout(()=>hideToast(token),2400);
 }
 function close(immediate=false){
  for(const panel of [...overlays.children]){
   openPanels.delete(panel);
   if(panel.contains(document.activeElement))panel._anchor?.focus({preventScroll:true});
   panel._anchor?.setAttribute("aria-expanded","false");motion.closePanel(panel,immediate);
  }
  if(!openPanels.size&&repositionFrame){cancelAnimationFrame(repositionFrame);repositionFrame=0;}
 }
 // A trigger owns one panel. Reusing the active trigger closes it instead of
 // rebuilding the same panel, which otherwise makes the required second click
 // look like a no-op. Other triggers continue through `open` and inherit the
 // controller's normal single-panel replacement behaviour.
 function toggle(anchor,open){
  if([...openPanels].some(panel=>panel.isConnected&&panel._anchor===anchor)){
   close();
   return null;
  }
  return open();
 }
 // A glass trigger scales around its physical centre. Use its layout box for
 // placement so moving the pointer into the panel cannot shift the open panel
 // when the trigger returns from its 1.07 hover scale to 1.
 function layoutRect(element){
  const visual=element.getBoundingClientRect();
  const width=element.offsetWidth||visual.width,height=element.offsetHeight||visual.height;
  const left=visual.left+(visual.width-width)/2;
  const top=visual.top+(visual.height-height)/2;
  return {left,top,right:left+width,bottom:top+height,width,height};
 }
 // The viewport-fixed layer must be re-measured, not cached: a nested scroll
 // container changes the anchor's viewport rect while its own event does not
 // bubble. The same placement contract is used on open and on every update.
 function placePanel(panel){
  const anchor=panel._anchor;
  if(!anchor?.isConnected||!panel.isConnected)return false;
  // A page may align a panel to a sibling action (for example, making the
  // filter menu share the visibility menu's right edge) while retaining the
  // actual trigger as the accessible anchor.
  const alignAnchor=panel._alignAnchor?.isConnected?panel._alignAnchor:anchor;
  const rect=layoutRect(alignAnchor);
  const visibilityRect=layoutRect(anchor);
  // Use laid-out size, not the current visual rect: the open/close animation
  // scales the host and must not make the flip point drift by a few pixels.
  const width=panel.offsetWidth,height=panel.offsetHeight;
  const gap=8,edge=12;
  let left=panel._align==="end"?rect.right-width:panel._align==="center"?rect.left+rect.width/2-width/2:rect.left;
  left+=panel._offsetX||0;
  if(panel._autoOutside&&panel._placement!=="side"&&width>rect.width+.5){
   const radius=parseFloat(getComputedStyle(panel).borderTopLeftRadius)||panel._radius||18;
   if(panel._align==="end")left+=radius;
   else if(panel._align==="start")left-=radius;
  }
  let top=panel._placement==="above"
   ? rect.top-height-gap
   : rect.bottom+gap+height>innerHeight-edge&&rect.top-height-gap>edge
    ? rect.top-height-gap
    : rect.bottom+gap;
  if(panel._placement==="side"){
   // Secondary menus attach to the row they describe. Prefer the side with
   // more space so a filter panel at the right edge opens left, as in the
   // reference, while the same component still works on the left half.
   const ownerElement=anchor.closest(".popover");
   const owner=ownerElement?layoutRect(ownerElement):rect;
   const ahead=owner.left+owner.width/2>innerWidth/2;
   // Side panels overlap the primary surface's inner padding without covering
   // the category icons, so the two layers read as one attached flyout.
   const sideOverlap=12;
   left=ahead?owner.left-width+sideOverlap:owner.right-sideOverlap;
   const sideTopOffset=typeof panel._sideTopOffset==="function"?panel._sideTopOffset():panel._sideTopOffset||0;
   top=rect.top-sideTopOffset;
  }
  const alignRight=typeof panel._alignRight==="function"?panel._alignRight():panel._alignRight;
  if(panel._placement!=="side"&&Number.isFinite(alignRight))left=alignRight-width;
  if(!panel._pinPosition||!panel._hasPosition){
   panel.style.left=Math.max(edge,Math.min(left,innerWidth-width-edge))+"px";
   panel.style.top=Math.max(edge,Math.min(top,innerHeight-height-edge))+"px";
   panel._hasPosition=true;
  }
  // Scrolling the trigger out of view ends the popover's context. Require most
  // of the trigger to remain visible: a few clipped pixels are not a usable
  // anchor, and following them would clamp an orphaned panel to the viewport
  // edge. Dismiss once it is mostly outside; keep following while usable.
  const visibleWidth=Math.min(visibilityRect.right,innerWidth)-Math.max(visibilityRect.left,0);
  const visibleHeight=Math.min(visibilityRect.bottom,innerHeight)-Math.max(visibilityRect.top,0);
  const visibleArea=Math.max(0,visibleWidth)*Math.max(0,visibleHeight);
  return visibilityRect.width>0&&visibilityRect.height>0&&
   visibleArea>=visibilityRect.width*visibilityRect.height*.5&&
   visibilityRect.bottom>0&&visibilityRect.top<innerHeight;
 }
 function reposition(){
  if(repositionFrame||!openPanels.size)return;
  repositionFrame=requestAnimationFrame(()=>{
   repositionFrame=0;
   for(const panel of [...openPanels]){
    if(!panel.isConnected||!placePanel(panel)){
     openPanels.delete(panel);
     panel._anchor?.setAttribute("aria-expanded","false");
     if(panel.isConnected)motion.closePanel(panel);
    }
   }
  });
 }
 function registerPanel(panel,anchor,{width,label,align="start",offsetX=null,alignAnchor=null,alignRight=null,radius=18,placement="vertical",keepOpen=false,pinPosition=false,sideTopOffset=0,id="home-active-popover"}={}){
  if(!keepOpen)close(true);
  ensureSurface(panel,{radius});
  const previousClose=panel._onClose;
  panel._onClose=()=>{openPanels.delete(panel);try{previousClose?.();}finally{releaseSurface(panel);panel._anchor?.setAttribute("aria-expanded","false");}};
  if(width)panel.style.width=width+"px";
  panel._anchor=anchor;panel._align=align;panel._offsetX=Number.isFinite(offsetX)?offsetX:0;panel._alignAnchor=alignAnchor;panel._alignRight=alignRight;panel._radius=radius;panel._placement=placement;panel._pinPosition=pinPosition;panel._sideTopOffset=sideTopOffset;panel._autoOutside=!Number.isFinite(offsetX)&&alignRight===null&&!alignAnchor&&(align==="start"||align==="end");openPanels.add(panel);
  anchor.setAttribute("aria-expanded","true");anchor.setAttribute("aria-controls",id);panel.id=id;
  panel.setAttribute("role","dialog");panel.setAttribute("aria-label",label||panel.querySelector("h2")?.textContent||"Options");
  panel.style.visibility="hidden";overlays.append(panel);
  placePanel(panel);
  panel.style.visibility="";
  motion.openPanel(panel,anchor);return panel;
 }
 function popover(anchor,content,width=288){
  const panel=document.createElement("div");panel.className="popover";panel.innerHTML=content;
  return registerPanel(panel,anchor,{width,label:panel.querySelector("h2")?.textContent});
 }


 // Any pointer press outside an open panel dismisses it, including sidebar
 // rows and other shell controls. Those controls keep their own action; the
 // dismiss is not a nested state that should survive a route change.
 const pointer=e=>{
  // A trigger owns its open/closed decision on click. Let that click handler
  // close its own panel instead of dismissing on pointerdown and immediately
  // reopening it when the click arrives.
  const belongsToOpenAnchor=[...openPanels].some(panel=>panel._anchor===e.target||panel._anchor?.contains(e.target));
   if(overlays.children.length&&!belongsToOpenAnchor&&!e.target.closest(".popover,.wd-date-picker,.wd-history-popover,.wd-search-panel,.wd-search-fullscreen,.plant-statistics-period-picker"))close();
 };
  const key=e=>{
    if(e.key!=="Escape")return;
    if(!overlays.children.length)return;
    close();
    // Escape belongs to the open popover. Document-level fullscreen and dialog
    // handlers check defaultPrevented so the same key cannot also close a layer
    // underneath it after this listener has already dismissed the panel.
    e.preventDefault();
  };
 const onViewportChange=()=>{reposition();positionToast();};
 const scrollOptions={capture:true,passive:true};
 document.addEventListener("pointerdown",pointer);document.addEventListener("keydown",key);
 // Scroll events from nested work areas do not bubble; capture is required so
 // every open menu, date chooser and history panel tracks its own trigger.
 document.addEventListener("scroll",onViewportChange,scrollOptions);
 addEventListener("resize",onViewportChange);
 visualViewport?.addEventListener("resize",onViewportChange);
 visualViewport?.addEventListener("scroll",onViewportChange);
 return {toast,close,toggle,popover,registerPanel,prepareStaticSurface,reposition,
  destroy(){close(true);cancelAnimationFrame(repositionFrame);repositionFrame=0;clearTimeout(toastHideTimer);toastEnterAnimation?.cancel();toastExitAnimation?.cancel();openPanels.clear();
   document.removeEventListener("pointerdown",pointer);document.removeEventListener("keydown",key);
   document.removeEventListener("scroll",onViewportChange,scrollOptions);removeEventListener("resize",onViewportChange);
  visualViewport?.removeEventListener("resize",onViewportChange);visualViewport?.removeEventListener("scroll",onViewportChange)}};
}
