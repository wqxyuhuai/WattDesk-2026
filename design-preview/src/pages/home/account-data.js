import {enhanceControl} from "../../components/controls.js";

const SITES_ONLINE_VALUE = "I14537:4416;14536:3823";
const SITES_ONLINE_NOTE = "I14537:4416;14536:3824";
const ATTENTION_VALUE = "I14537:3925;14536:3823";
const ATTENTION_NOTE = "I14537:3925;14536:3824";
const CONNECTED_VALUE = "I14537:3891;14536:3823";
const CONNECTED_NOTE = "I14537:3891;14536:3824";
const SELF_VALUE = "I14537:3908;14536:3823";
const SELF_NOTE = "I14537:3908;14536:3824";

const FOLLOWING_ROWS = Object.freeze([
  {row:"14613:1250",label:"I14613:1250;14612:7804"},
  {row:"14613:1270",label:"I14613:1270;14612:7804"},
  {row:"14613:1290",label:"I14613:1290;14612:7804"},
  {row:"14613:1310",label:"I14613:1310;14612:7804"},
  {row:"14613:1330",label:"I14613:1330;14612:7804"}
]);

function setSceneText(element,value){
  if(!element)return;
  const spans=element.querySelectorAll(":scope > span");
  if(spans.length){
   spans[0].textContent=value;
   for(let index=1;index<spans.length;index+=1)spans[index].remove();
  }else{
   element.textContent=value;
  }
  element.dataset.liveValue=value;
}

function setName(element,value){
  if(!element)return;
  element.dataset.name=value;
}

function formatAvailability(counts){
  if(counts.availabilityPercent===null)return "Availability unavailable";
  return `${counts.availabilityPercent.toFixed(1)}% availability`;
}

export function createHomeAccountData({
  repository,
  get,
  openPlant,
  openAllFollowing,
}){
  let loadPromise=null;
  const followingPlantByRow=new Map();
  for(const definition of FOLLOWING_ROWS){
    const row=get(definition.row);
    if(!row)continue;
    row.classList.add("shortcut-link");
    enhanceControl(row,{
      label:"Open followed plant",
      onActivate(){
        const plant=followingPlantByRow.get(definition.row);
        if(plant)openPlant?.(plant);
        else openAllFollowing?.();
      }
    });
  }

  function syncStubFollowingLabels(){
    for(const definition of FOLLOWING_ROWS){
      const row=get(definition.row);
      const label=get(definition.label);
      const title=String(label?.textContent||"").trim();
      if(row&&title&&title!=="No followed plants"){
        row.setAttribute("aria-label",`Open followed plant ${title}`);
      }
    }
  }

  function setMetric(valueId,noteId,value,note){
    setName(get(valueId),value);
    setName(get(noteId),note);
    setSceneText(get(valueId),value);
    setSceneText(get(noteId),note);
  }

  function renderFavorites(plants){
    const favorites=(Array.isArray(plants)?plants:[])
      .slice()
      .sort((left,right)=>(left.updatedMinutes??Number.MAX_SAFE_INTEGER)-(right.updatedMinutes??Number.MAX_SAFE_INTEGER));
    FOLLOWING_ROWS.forEach((definition,index)=>{
      const row=get(definition.row);
      const label=get(definition.label);
      const plant=favorites[index];
      if(index===0&&!plant){
        followingPlantByRow.delete(definition.row);
        if(row)row.hidden=false;
        setSceneText(label,"No followed plants");
        if(row)row.setAttribute("aria-label","Open Plants");
        return;
      }
      if(!plant){
        followingPlantByRow.delete(definition.row);
        if(row)row.hidden=true;
        return;
      }
      followingPlantByRow.set(definition.row,plant);
      if(row)row.hidden=false;
      const title=plant.name||"?";
      setSceneText(label,title);
      if(row)row.setAttribute("aria-label",`Open followed plant ${title}`);
    });
  }

  async function loadData(){
    if(!repository||repository.source==="stub"){
      document.documentElement.dataset.homeApi="stub";
      syncStubFollowingLabels();
      return;
    }
    document.documentElement.dataset.homeApi="loading";
    try{
      const [counts,focused]=await Promise.all([
        repository.getStatusCounts(),
        repository.listFocused({size:2000})
      ]);
      const total=counts?.total;
      const online=counts?.online;
      const attention=counts?.attention;
      setMetric(
        SITES_ONLINE_VALUE,
        SITES_ONLINE_NOTE,
        online===null||online===undefined||total===null||total===undefined?"--":`${online} / ${total}`,
        formatAvailability(counts||{})
      );
      setMetric(
        ATTENTION_VALUE,
        ATTENTION_NOTE,
        attention===null||attention===undefined?"--":`${attention} sites`,
        "Running status attention"
      );
      setMetric(CONNECTED_VALUE,CONNECTED_NOTE,"--","Data source pending");
      setMetric(SELF_VALUE,SELF_NOTE,"--","Data source pending");
      renderFavorites(focused);
      document.documentElement.dataset.homeApi="ready";
    }catch(error){
      document.documentElement.dataset.homeApi=error?.kind==="auth"?"signed-out":"error";
      const note=error?.kind==="auth"?"Sign in to load data":"Home data unavailable";
      setMetric(SITES_ONLINE_VALUE,SITES_ONLINE_NOTE,"--",note);
      setMetric(ATTENTION_VALUE,ATTENTION_NOTE,"--",note);
      setMetric(CONNECTED_VALUE,CONNECTED_NOTE,"--",note);
      setMetric(SELF_VALUE,SELF_NOTE,"--",note);
      renderFavorites([]);
    }
  }

  function load(){
   if(!loadPromise)loadPromise=loadData();
   return loadPromise;
  }

  return Object.freeze({load});
}
