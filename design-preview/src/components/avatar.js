import {applyTypeStyle} from "../foundations/typography.js";
export function createAvatar(initials,{size=36,className="",src=""}={}){
 const element=document.createElement("span");element.className=`wd-avatar ${className}`.trim();
 const numericSize=Number(size);
 const profile=numericSize<=24?"compact":numericSize<=32?"small":"regular";
 element.dataset.avatarSize=profile;
 const label=document.createElement("span");
 label.className="wd-avatar-label";
 element.append(label);element.style.width=element.style.height=`${size}px`;
 applyTypeStyle(element,profile==="regular"?"14/14 medium":"Caption2/Regular");
 updateAvatar(element,initials,{src});
 return element;
}

export function updateAvatar(element,initials,{src=""}={}){
 if(!element)return;
 const label=element.querySelector(":scope>.wd-avatar-label");
 if(label){
  label.textContent=initials;
 }
 const source=String(src||"").trim();
 const currentImage=element.querySelector(":scope>.wd-avatar-image");
 const currentVisible=Boolean(currentImage&&element.dataset.avatarImage==="");
 if(source&&source===element._wdAvatarSource&&currentImage){
  if(label)label.hidden=true;
  currentImage.hidden=!currentVisible;
  return;
 }
 const request=(element._wdAvatarRequest||0)+1;
 element._wdAvatarRequest=request;
 element._wdAvatarSource=source;
 element.style.removeProperty("background-image");
 if(!source){
  currentImage?.remove();
  delete element.dataset.avatarImage;
  if(label)label.hidden=false;
  return;
 }
 // Suppress initials while an image is pending. When replacing an already
 // painted avatar, retain that image until the new source is ready.
 if(label)label.hidden=true;
 if(!currentVisible){
  delete element.dataset.avatarImage;
  currentImage?.remove();
 }
 const image=document.createElement("img");
 image.className="wd-avatar-image";
 image.alt="";
 image.decoding="async";
 image.hidden=true;
 image.onload=()=>{
  if(element._wdAvatarRequest!==request)return;
  element.dataset.avatarImage="";
  image.hidden=false;
  if(label)label.hidden=true;
  if(currentImage&&currentImage!==image)currentImage.remove();
 };
 image.onerror=()=>{
  if(element._wdAvatarRequest!==request)return;
  image.remove();
  if(currentVisible&&currentImage?.isConnected){
   element.dataset.avatarImage="";
   if(label)label.hidden=true;
  }else{
   delete element.dataset.avatarImage;
   if(label)label.hidden=false;
  }
 };
 image.src=source;
 element.append(image);
}
