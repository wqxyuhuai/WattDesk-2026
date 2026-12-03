import {createTextElement as text} from "../foundations/dom.js";
import {createStandardButton} from "./controls.js";
import {createMaskedIcon,opaqueMaskURL} from "./icons.js";
import {createModalDialog} from "./modal-dialog.js";

function joinedClass(...values){
 return values.filter(Boolean).join(" ");
}

function inheritedClass(legacyPrefix,suffix){
 return legacyPrefix?`${legacyPrefix}-${suffix}`:"";
}

function normalizeImages(images){
 return (Array.isArray(images)?images:[])
  .map((image,index)=>{
   if(typeof image==="string"){
    return {url:image,name:`Image ${index+1}`,alt:`Image ${index+1}`};
   }
   const url=String(image?.url||image?.previewUrl||"");
   if(!url)return null;
   const name=String(image?.name||image?.alt||`Image ${index+1}`);
   return {...image,url,name,alt:String(image?.alt||name)};
  })
  .filter(Boolean);
}

export function createImagePreview({
 glass,
 title="Image preview",
 images=[],
 startIndex=0,
 className="",
 legacyClassPrefix="",
 previousLabel="Previous image",
 nextLabel="Next image",
 fallbackLabel="Image unavailable",
 ariaLabel=(index,total)=>`Image ${index+1} of ${total}`,
 onClose=null
}={}){
 const normalized=normalizeImages(images);
 if(!normalized.length)return null;
 let currentIndex=Math.max(0,Math.min(normalized.length-1,Number(startIndex)||0));
 const preview=text("div",joinedClass(
  "wd-image-preview",
  legacyClassPrefix,
  normalized.length<2?"is-single-picture":""
 ));
 const dismiss=text("div",joinedClass("wd-image-preview-dismiss",inheritedClass(legacyClassPrefix,"dismiss")));
 dismiss.setAttribute("aria-hidden","true");
 dismiss.dataset.modalDismiss="";
 const stage=text("figure",joinedClass("wd-image-preview-stage",inheritedClass(legacyClassPrefix,"stage")));
 stage.tabIndex=0;
 const frame=text("div",joinedClass("wd-image-preview-frame",inheritedClass(legacyClassPrefix,"frame")));
 const slides=[0,1].map(()=>{
  const slide=text("div",joinedClass(
   "wd-image-preview-slide",
   "wd-crossfade-layer",
   inheritedClass(legacyClassPrefix,"slide")
  ));
  const image=document.createElement("img");
  image.className=joinedClass("wd-image-preview-image",inheritedClass(legacyClassPrefix,"image"));
  image.alt="";
  image.decoding="async";
  image.draggable=false;
  slide.append(image);
  return {slide,image};
 });
 frame.append(...slides.map(layer=>layer.slide));
 const fallback=text(
  "span",
  joinedClass("wd-image-preview-fallback",inheritedClass(legacyClassPrefix,"fallback")),
  fallbackLabel
 );
 fallback.hidden=true;
 stage.append(frame,fallback);
 let navigationListener=null;
 const modal=createModalDialog({
  glass,
  title,
  className:joinedClass(
   "wd-image-preview-dialog",
   inheritedClass(legacyClassPrefix,"dialog"),
   className
  ),
  showHeader:false,
  showClose:false,
  panelMaterial:false,
  animateHeight:false,
  content:preview,
  onClose(){
   if(navigationListener){
    document.removeEventListener("keydown",navigationListener,true);
    navigationListener=null;
   }
   onClose?.();
  }
 });
 modal.layer.style.overflow="hidden";
 modal.layer.scrollTop=0;
 dismiss.onclick=()=>modal.close();
 preview.append(dismiss,stage);

 const actions=text("div",joinedClass("wd-image-preview-actions",inheritedClass(legacyClassPrefix,"actions")));
 const previous=createStandardButton({
  label:previousLabel,
  iconOnly:true,
  className:joinedClass("wd-image-preview-nav is-previous",inheritedClass(legacyClassPrefix,"nav")),
  icon:createMaskedIcon(
   opaqueMaskURL("asset-14.svg"),
   joinedClass("wd-image-preview-arrow",inheritedClass(legacyClassPrefix,"arrow"))
  )
 });
 const next=createStandardButton({
  label:nextLabel,
  iconOnly:true,
  className:joinedClass("wd-image-preview-nav is-next",inheritedClass(legacyClassPrefix,"nav")),
  icon:createMaskedIcon(
   opaqueMaskURL("asset-14.svg"),
   joinedClass("wd-image-preview-arrow",inheritedClass(legacyClassPrefix,"arrow"))
  )
 });
 actions.append(previous,next);
 if(normalized.length>1)preview.append(actions);
 previous.disabled=normalized.length<2;
 next.disabled=normalized.length<2;

 for(const image of normalized){
  const preload=new Image();
  preload.decoding="async";
  preload.src=image.url;
 }
 let activeLayer=-1;
 let renderToken=0;
 const loadSlide=(layer,image,index)=>new Promise(resolve=>{
  const target=layer.image;
  const settle=loaded=>{
   target.removeEventListener("load",onLoad);
   target.removeEventListener("error",onError);
   resolve(loaded);
  };
  const onLoad=()=>settle(target.naturalWidth>0);
  const onError=()=>settle(false);
  target.addEventListener("load",onLoad,{once:true});
  target.addEventListener("error",onError,{once:true});
  target.alt=image.alt;
  target.dataset.pictureIndex=String(index);
  target.src=image.url;
  if(target.complete)queueMicrotask(()=>{
   if(target.naturalWidth)onLoad();
   else onError();
  });
 });
 const renderPreview=async nextIndex=>{
  currentIndex=Math.max(0,Math.min(normalized.length-1,nextIndex));
  const token=++renderToken;
  const image=normalized[currentIndex];
  const nextLayerIndex=activeLayer===0?1:0;
  const nextLayer=slides[nextLayerIndex];
  nextLayer.slide.classList.remove("is-active");
  const loaded=await loadSlide(nextLayer,image,currentIndex);
  if(token!==renderToken)return;
  if(!loaded){
   if(activeLayer<0)fallback.hidden=false;
   return;
  }
  await new Promise(resolve=>requestAnimationFrame(()=>resolve()));
  if(token!==renderToken)return;
  fallback.hidden=true;
  slides.forEach((layer,index)=>layer.slide.classList.toggle("is-active",index===nextLayerIndex));
  activeLayer=nextLayerIndex;
  stage.setAttribute("aria-label",ariaLabel(currentIndex,normalized.length));
 };

 if(normalized.length<2)stage.focus({preventScroll:true});
 void renderPreview(currentIndex);
 if(normalized.length>1){
  modal.registerSurface(previous,18);
  modal.registerSurface(next,18);
  previous.addEventListener("click",()=>{
   currentIndex=(currentIndex-1+normalized.length)%normalized.length;
   void renderPreview(currentIndex);
  });
  next.addEventListener("click",()=>{
   currentIndex=(currentIndex+1)%normalized.length;
   void renderPreview(currentIndex);
  });
  navigationListener=event=>{
   if(event.key==="Escape"){
    event.preventDefault();
    event.stopPropagation();
    modal.close();
    return;
   }
   const previousKey=event.key==="ArrowLeft"||event.key==="ArrowUp";
   const nextKey=event.key==="ArrowRight"||event.key==="ArrowDown";
   if(!previousKey&&!nextKey)return;
   event.preventDefault();
   currentIndex=(currentIndex+(nextKey?1:-1)+normalized.length)%normalized.length;
   void renderPreview(currentIndex);
  };
  document.addEventListener("keydown",navigationListener,true);
 }
 return modal;
}

