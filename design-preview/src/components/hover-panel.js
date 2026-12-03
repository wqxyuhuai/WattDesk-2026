import {createTextElement as text} from "../foundations/dom.js";

/**
 * Shared hover/focus information panel used by Inverter settings. The caller
 * owns panel registration and cleanup; this helper owns the open/leave intent
 * delay and optional copy activation.
 */
export function createHoverPanelBinder({registerPanel,closePanels,addDisposer=()=>{}}={}){
 return function bindHoverPanel(
  anchor,
  message,
  label,
  width=null,
  {align="start",onActivate=null,renderContent=null,panelClassName="",registerOptions={}}={}
 ){
  if(!registerPanel)return ()=>{};
  let panel=null;
  let closeTimer=0;
  let disposed=false;
  const close=()=>{
   clearTimeout(closeTimer);
   closeTimer=0;
   const active=panel;
   panel=null;
   anchor.removeAttribute("aria-describedby");
   if(active?.isConnected){
    active._onClose?.();
    active.remove();
   }
  };
  const scheduleClose=()=>{
   clearTimeout(closeTimer);
   closeTimer=setTimeout(close,120);
  };
  const cancelClose=()=>{
   clearTimeout(closeTimer);
   closeTimer=0;
  };
  const open=()=>{
   if(disposed)return;
   cancelClose();
   closePanels?.(true);
   panel=text("div",`popover isw-hover-popover${panelClassName?` ${panelClassName}`:""}`);
   if(typeof renderContent==="function"){
    const content=renderContent({close});
    if(content?.nodeType===1){
     panel.append(content);
     panel._wdFade=content;
    }
    else if(typeof content==="string")panel.append(text("span",undefined,content,"Footnote/Medium"));
   }else if(onActivate){
    const body=text("button","isw-hover-copy",message,"Footnote/Medium");
    body.type="button";
    body.setAttribute("aria-label",`Copy ${message}`);
    body.addEventListener("click",()=>void onActivate());
    panel.append(body);
   }else{
    panel.append(text("span",undefined,message,"Footnote/Medium"));
   }
   panel.style.width=width?`${width}px`:"max-content";
   panel.style.maxWidth="min(280px,calc(100vw - 24px))";
   panel.addEventListener("pointerenter",cancelClose);
   panel.addEventListener("pointerleave",scheduleClose);
   panel.addEventListener("focusin",cancelClose);
   panel.addEventListener("focusout",event=>{
    if(!panel?.contains(event.relatedTarget))scheduleClose();
   });
   panel=registerPanel(panel,anchor,{radius:18,...registerOptions,label,width,align});
   anchor.setAttribute("aria-describedby",panel.id);
  };
  anchor.addEventListener("pointerenter",open);
  anchor.addEventListener("pointerleave",scheduleClose);
  anchor.addEventListener("focus",open);
  anchor.addEventListener("blur",scheduleClose);
  addDisposer(()=>{
   disposed=true;
   close();
   anchor.removeAttribute("aria-describedby");
  });
  return close;
 };
}
