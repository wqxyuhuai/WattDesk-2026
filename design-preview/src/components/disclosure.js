import {reducedMotion,motionDuration,motionEasing} from "../foundations/motion.js";
export function bindDisclosure(heading,content,{animateHeight=true}={}){
  let disclosureAnimation;
  const setDirection=expand=>{
   heading.classList.toggle("is-expanding",expand);
   heading.classList.toggle("is-collapsing",!expand);
  };
  const clearDirection=()=>{
   heading.classList.remove("is-expanding","is-collapsing");
  };
  const toggle=()=>{
   const expand=heading.getAttribute("aria-expanded")!=="true";
   if(!animateHeight){
    disclosureAnimation?.cancel();
    setDirection(expand);
    heading.setAttribute("aria-expanded",String(expand));
    content.hidden=false;
    content.inert=!expand;
    content.classList.add("wd-disclosure-content","is-disclosing");
    if(reducedMotion()){
     content.hidden=!expand;
     content.classList.remove("is-disclosing");
     clearDirection();
     return;
    }
    if(!expand){
     const fromHeight=content.getBoundingClientRect().height;
     const borderTopWidth=getComputedStyle(content).borderTopWidth;
     const animation=content.animate(
      [
       {
        height:`${fromHeight}px`,
        opacity:1,
        transform:"translateY(0)",
        borderTopWidth,
        offset:0,
        easing:motionEasing("--wd-ease-disclosure-compact")
       },
       {
        height:`${fromHeight*.55}px`,
        opacity:.82,
        transform:"translateY(-1px)",
        borderTopWidth,
        offset:.45,
        easing:motionEasing("--wd-ease-disclosure-compact")
       },
       {
        height:"0px",
        opacity:0,
        transform:"translateY(-4px)",
        borderTopWidth:"0px",
        offset:1
       }
      ],
      {
       duration:motionDuration("--wd-motion-disclosure-compact"),
       easing:motionEasing("--wd-ease-disclosure-compact"),
       fill:"both"
      }
     );
     disclosureAnimation=animation;
     animation.finished.then(()=>{
      if(disclosureAnimation!==animation)return;
      content.hidden=true;
      content.inert=true;
      content.classList.remove("is-disclosing");
      clearDirection();
      disclosureAnimation=null;
      animation.cancel();
     }).catch(()=>{});
     return;
    }
    const animation=content.animate(
     [
      {opacity:expand?0:1,transform:`translateY(${expand?-4:0}px)`},
      {opacity:expand?1:0,transform:`translateY(${expand?0:-4}px)`}
     ],
     {
      duration:motionDuration("--wd-motion-disclosure-compact"),
      easing:motionEasing("--wd-ease-disclosure-compact"),
      fill:"both"
     }
    );
    disclosureAnimation=animation;
    animation.finished.then(()=>{
     if(disclosureAnimation!==animation)return;
     content.hidden=!expand;
     content.inert=!expand;
     content.classList.remove("is-disclosing");
     clearDirection();
     disclosureAnimation=null;
     animation.cancel();
    }).catch(()=>{});
    return;
   }
   const fromHeight=content.getBoundingClientRect().height;
   const fromOpacity=content.hidden?0:Number(getComputedStyle(content).opacity);
   const style=getComputedStyle(content);
   const spacing=style.marginTop,paddingTop=style.paddingTop,paddingBottom=style.paddingBottom;
   disclosureAnimation?.cancel();setDirection(expand);content.hidden=false;content.inert=!expand;
   content.classList.add("wd-disclosure-content","is-disclosing");
   heading.setAttribute("aria-expanded",String(expand));
   const finish=()=>{
    content.hidden=!expand;
    content.inert=!expand;
    content.classList.remove("is-disclosing");
    clearDirection();
   };
   if(reducedMotion()){finish();return;}
   const animation=content.animate([
    {
     height:`${fromHeight}px`,opacity:fromOpacity,marginTop:fromHeight?spacing:"0px",
     paddingTop:fromHeight?paddingTop:"0px",paddingBottom:fromHeight?paddingBottom:"0px"
    },
    {
     height:`${expand?content.scrollHeight:0}px`,opacity:expand?1:0,marginTop:expand?spacing:"0px",
     paddingTop:expand?paddingTop:"0px",paddingBottom:expand?paddingBottom:"0px"
    }
   ],{duration:motionDuration("--wd-motion-disclosure"),easing:motionEasing("--wd-ease-disclosure"),fill:"both"});
   disclosureAnimation=animation;
   animation.finished.then(()=>{if(disclosureAnimation===animation){finish();animation.cancel();disclosureAnimation=null;}}).catch(()=>{});
  };
  heading.addEventListener("click",toggle);
  return ()=>{disclosureAnimation?.cancel();clearDirection();heading.removeEventListener("click",toggle)};
}
