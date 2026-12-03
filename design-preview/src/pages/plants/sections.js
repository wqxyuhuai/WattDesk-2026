export const PLANT_SECTIONS=Object.freeze({
 faults:{label:"Fault & warning",description:"Fault and warning history across every connected system."},
 logs:{label:"System log",description:"System activity, device events and manual service notes for this plant."},
 tickets:{label:"Service tickets",description:"Service ticket list and detail for this plant."}
});

const PLANT_TAB_SECTIONS=new Set(["devices"]);

export function isPlantSection(value){
 return Object.prototype.hasOwnProperty.call(PLANT_SECTIONS,value)||PLANT_TAB_SECTIONS.has(value);
}

export function isPlantTab(value){
 return value==="site"||value==="site-v2";
}
