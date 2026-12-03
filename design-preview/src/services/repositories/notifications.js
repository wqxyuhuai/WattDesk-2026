import {
 mapNotification,
 NOTIFICATION_RELATION_TYPES,
 relationTypesForFilter
} from "../adapters/notifications.js";

const NOW=Date.now();
const stubRows=[
 {
  id:"notification-1",
  messageTitle:"PCS low insulation resistance",
  messageContent:"Wuxi Lab / Inverter 1 needs review before the next scheduled run.",
  relationId:"notification-1",
  readStatus:false,
  relationType:NOTIFICATION_RELATION_TYPES.MENTIONED,
  workOrderId:"ST-1042",
  workOrderReplyCreatorName:"Mia Chen",
  createTime:NOW-4*60*1000
 },
 {
  id:"notification-2",
  messageTitle:"Firmware update completed",
  messageContent:"The inverter firmware update finished successfully.",
  relationId:"notification-2",
  readStatus:false,
  relationType:NOTIFICATION_RELATION_TYPES.UPDATE_SUCCESS,
  plantId:"p02",
  plantName:"Eastshore Power Plant",
  deviceName:"Inverter 1",
  createTime:NOW-38*60*1000
 },
 {
  id:"notification-3",
  messageTitle:"Reply to your service ticket",
  messageContent:"We have checked the battery communication logs.",
  relationId:"notification-3",
  readStatus:true,
  relationType:NOTIFICATION_RELATION_TYPES.REPLY_TICKET,
  workOrderId:"ST-1038",
  workOrderReplyCreatorName:"Carl Wang",
  createTime:NOW-3*60*60*1000
 },
 {
  id:"notification-4",
  messageTitle:"Firmware update failed",
  messageContent:"The device did not complete the update.",
  relationId:"notification-4",
  readStatus:true,
  relationType:NOTIFICATION_RELATION_TYPES.UPDATE_FAILURE,
  plantId:"p01",
  plantName:"Summit Energy Hub",
  deviceName:"Heater 2",
  createTime:NOW-26*60*60*1000
 }
].map(mapNotification);

function requireClient(client){
 if(!client)throw new Error("Notification API is unavailable.");
 return client;
}

export function createNotificationsRepository({client=null,live=false}={}){
 let localRows=stubRows.map(row=>({...row}));
 return Object.freeze({
  live,
  async getUnreadCount(){
   if(!live)return localRows.filter(row=>!row.read).length;
   return Number(await requireClient(client).get("/plant/messageCenter/unread")||0);
  },
  async list({filter="all"}={}){
   if(!live){
    const rows=filter==="all"?localRows:localRows.filter(row=>row.category===filter);
    return {notifications:rows.map(row=>({...row})),total:rows.length};
   }
   const relationTypes=relationTypesForFilter(filter);
   const data=await requireClient(client).post("/plant/messageCenter/page",{
    current:1,
    size:500,
    ...(relationTypes?{relationType:relationTypes}:{})
   });
   const records=Array.isArray(data?.records)?data.records:[];
   return {
    notifications:records.map(mapNotification).filter(row=>row.id),
    total:Number(data?.total||records.length)
   };
  },
  async markRead(ids=[]){
   const selected=[...ids].map(String);
   if(!live){
    localRows=localRows.map(row=>selected.length===0||selected.includes(row.id)?{...row,read:true}:row);
    return true;
   }
   return requireClient(client).put("/plant/messageCenter/read",selected);
  }
 });
}
