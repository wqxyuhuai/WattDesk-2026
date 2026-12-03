import {formatYearMonth} from "../../foundations/time.js";

const EVENT_TEMPLATES=Object.freeze([
 {
  code:"8596",
  title:"Grid connection fault",
  summary:"Wrong phase sequence",
  type:"fault",
  status:"ongoing",
  systemId:"inverter",
  startedAt:"2026-11-26T10:31:20+08:00",
  endedAt:null,
  explanation:"The inverter detected an abnormal phase sequence while synchronising with the grid. Grid connection is blocked until the phase order has been checked.",
  correctiveMeasures:[
   "Switch off the AC isolator before inspecting the grid wiring.",
   "Verify that L1, L2, L3 and N are connected in the order required by the installation.",
   "Restart the inverter after the wiring has been corrected and confirm that the grid voltage and phase sequence are stable."
  ]
 },
 {
  code:"1855",
  title:"Address conflict warning",
  summary:"Two heater controllers are using the same address",
  type:"warning",
  status:"ongoing",
  systemId:"heater",
  startedAt:"2026-11-25T16:45:08+08:00",
  endedAt:null,
  explanation:"The heating system reported more than one controller with the same communication address. Some heater commands may reach the wrong controller.",
  correctiveMeasures:[
   "Open each heater controller and confirm its current communication address.",
   "Assign a unique address to every controller on the same bus.",
   "Power-cycle the heater controllers and verify that no address conflict is reported again."
  ]
 },
 {
  code:"3172",
  title:"DC link voltage warning",
  summary:"DC link voltage approached the upper operating band",
  type:"warning",
  status:"ongoing",
  systemId:"inverter",
  startedAt:"2026-11-26T09:48:12+08:00",
  endedAt:null,
  explanation:"The inverter detected a sustained rise in DC link voltage while solar input remained available. Power tracking was limited to keep the DC bus inside its operating range.",
  correctiveMeasures:[
   "Confirm that the PV input voltage remains within the inverter specification.",
   "Inspect the DC wiring and connector seating for intermittent contact.",
   "Monitor the DC link voltage after restarting the inverter."
  ]
 },
 {
  code:"6241",
  title:"Battery charge current fault",
  summary:"Battery charge current exceeded the configured limit",
  type:"fault",
  status:"ongoing",
  systemId:"inverter",
  startedAt:"2026-11-25T22:10:04+08:00",
  endedAt:null,
  explanation:"Battery charge current exceeded the configured protection threshold. The inverter has paused charging until the current returns to a safe range.",
  correctiveMeasures:[
   "Verify the configured battery charge current limit.",
   "Inspect the battery communication values for incorrect scaling.",
   "Restart charging only after the measured current is stable."
  ]
 },
 {
  code:"7732",
  title:"Heater over-temperature fault",
  summary:"Heater outlet temperature exceeded the protection limit",
  type:"fault",
  status:"ongoing",
  systemId:"heater",
  startedAt:"2026-11-24T07:14:50+08:00",
  endedAt:null,
  explanation:"The heater outlet temperature exceeded its protection threshold and the heating cycle was stopped.",
  correctiveMeasures:[
   "Confirm that water flow through the heater is unobstructed.",
   "Inspect the outlet temperature sensor connection.",
   "Restart the heater only after the outlet temperature has cooled."
  ]
 },
 {
  code:"4805",
  title:"Address conflict fault",
  summary:"Battery address could not be resolved",
  type:"fault",
  status:"closed",
  systemId:"bms",
  startedAt:"2026-11-20T08:14:32+08:00",
  endedAt:"2026-11-20T09:02:17+08:00",
  explanation:"The inverter could not resolve a unique address for the battery system, so battery charge and discharge commands were paused.",
  correctiveMeasures:[
   "Check the communication cable between the inverter and battery.",
   "Confirm that the configured battery address matches the address stored in the battery.",
   "Restart the battery and verify that the inverter discovers one controller at the expected address."
  ]
 },
 {
  code:"1964",
  title:"Ambient temperature warning",
  summary:"DC internal ambient temperature is high",
  type:"warning",
  status:"closed",
  systemId:"inverter",
  startedAt:"2026-11-04T13:22:46+08:00",
  endedAt:"2026-11-04T14:18:03+08:00",
  explanation:"The inverter reduced power because the internal ambient temperature exceeded the configured operating range.",
  correctiveMeasures:[
   "Ensure that the airflow around the inverter is free of dust and obstructions.",
   "Confirm that the ambient temperature does not exceed the maximum permitted operating temperature.",
   "If the warning appears again after the system has cooled down, contact the service provider."
  ]
 },
 {
  code:"2188",
  title:"Battery communication warning",
  summary:"BMS heartbeat was interrupted",
  type:"warning",
  status:"closed",
  systemId:"bms",
  startedAt:"2026-10-18T07:51:09+08:00",
  endedAt:"2026-10-18T07:53:44+08:00",
  explanation:"The battery management system stopped sending heartbeat packets for longer than the allowed interval.",
  correctiveMeasures:[
   "Inspect the CAN cable and connectors between the inverter and battery.",
   "Verify that the battery firmware is compatible with the inverter firmware.",
   "Restart the battery management system if the communication warning repeats."
  ]
 },
 {
  code:"3490",
  title:"Battery cell imbalance fault",
  summary:"Cell voltage difference exceeded the protection limit",
  type:"fault",
  status:"closed",
  systemId:"bms",
  startedAt:"2026-09-09T18:06:25+08:00",
  endedAt:"2026-09-10T06:12:51+08:00",
  explanation:"The highest and lowest battery cell voltages differed by more than the configured protection threshold. Charging was limited while the battery rebalanced.",
  correctiveMeasures:[
   "Allow the battery to complete a full balancing cycle.",
   "Review the cell voltage history for any cell that remains below the rest of the pack.",
   "Contact the service provider if the imbalance returns or one cell remains consistently different."
  ]
 },
 {
  code:"5007",
  title:"Heater relay response warning",
  summary:"Relay feedback arrived later than expected",
  type:"warning",
  status:"closed",
  systemId:"heater",
  startedAt:"2026-08-22T11:40:11+08:00",
  endedAt:"2026-08-22T11:44:29+08:00",
  explanation:"The heater controller switched the relay, but the expected feedback arrived later than the allowed response window.",
  correctiveMeasures:[
   "Confirm that the heater supply is stable.",
   "Inspect the relay wiring and connector for a loose connection.",
   "Schedule a service inspection if the response delay repeats."
  ]
 }
]);

export const FAULT_TYPE_META=Object.freeze({
 fault:{label:"Fault",tone:"red"},
 warning:{label:"Warning",tone:"orange"}
});

export const FAULT_STATUS_META=Object.freeze({
 ongoing:{label:"Ongoing"},
 closed:{label:"Closed"}
});

export const FAULT_SYSTEM_META=Object.freeze({
 inverter:{name:"iHybrid",kind:"Inverter"},
 bms:{name:"iStorage-G3",kind:"Battery"},
 heater:{name:"iHeater",kind:"Heater"}
});

function deviceSerial(plant,systemId){
 const base=String(plant.sn||"WSAUTSM000000000000").replace(/\s+/g,"");
 const suffix=systemId==="inverter"?"INV":systemId==="bms"?"BMS":"HTR";
 return `${base.slice(0,14)}${suffix}`;
}

function sortFaultEvents(events){
 return events.slice().sort((left,right)=>{
  if(left.status!==right.status)return left.status==="ongoing"?-1:1;
  return new Date(right.startedAt).getTime()-new Date(left.startedAt).getTime();
 });
}

// Preview response shaped like the future fault-history API. Replace this
// function with the backend fetcher without changing the page-facing DTO.
export function faultEventsForPlant(plant,{timeZone=plant?.timezone||"UTC"}={}){
 const systems=new Set(plant?.devices||[]);
 const hasOngoingFixture=plant?.id==="p25";
 return sortFaultEvents(EVENT_TEMPLATES
  .filter(event=>systems.has(event.systemId))
  .filter(event=>hasOngoingFixture||event.status==="closed")
  .map(event=>{
   const system=FAULT_SYSTEM_META[event.systemId];
   return Object.freeze({
    ...event,
    eventId:`${plant.id}-${event.code}-${event.startedAt.slice(0,10).replaceAll("-","")}`,
    plantId:plant.id,
    monthKey:formatYearMonth(event.startedAt,{timeZone}),
    systemId:event.systemId,
    systemName:system.name,
    systemKind:system.kind,
    deviceSerial:deviceSerial(plant,event.systemId),
    correctiveMeasures:Object.freeze([...event.correctiveMeasures])
   });
  }));
}

export function ongoingFaultEventsForPlant(plant,options){
 return faultEventsForPlant(plant,options).filter(event=>event.status==="ongoing");
}

export function eventMonthKey(event,{timeZone}={}){
 if(/^\d{4}-\d{2}$/.test(event.monthKey||""))return event.monthKey;
 return formatYearMonth(event.startedAt,{timeZone});
}

export function groupClosedFaultEvents(events,{timeZone}={}){
 const groups=new Map();
 for(const event of events){
  if(event.status!=="closed")continue;
  const key=eventMonthKey(event,{timeZone});
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(event);
  }
 return [...groups.entries()]
  .sort(([left],[right])=>right.localeCompare(left))
  .map(([key,items])=>({key,items}));
}
