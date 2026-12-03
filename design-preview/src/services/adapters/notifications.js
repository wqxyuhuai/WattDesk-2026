export const NOTIFICATION_RELATION_TYPES=Object.freeze({
 MENTIONED:0,
 REPLY_TICKET:1,
 REPLY_COMMENT:2,
 UPDATE_SUCCESS:3,
 UPDATE_FAILURE:4,
 PUBLISH_TICKET:5
});

const TICKET_TYPES=new Set([
 NOTIFICATION_RELATION_TYPES.MENTIONED,
 NOTIFICATION_RELATION_TYPES.REPLY_TICKET,
 NOTIFICATION_RELATION_TYPES.REPLY_COMMENT,
 NOTIFICATION_RELATION_TYPES.PUBLISH_TICKET
]);
const UPDATE_TYPES=new Set([
 NOTIFICATION_RELATION_TYPES.UPDATE_SUCCESS,
 NOTIFICATION_RELATION_TYPES.UPDATE_FAILURE
]);

export function notificationCategory(relationType){
 const type=Number(relationType);
 if(TICKET_TYPES.has(type))return "ticket";
 if(UPDATE_TYPES.has(type))return "firmware";
 return "all";
}

export function relationTypesForFilter(filter){
 if(filter==="ticket")return [...TICKET_TYPES];
 if(filter==="firmware")return [...UPDATE_TYPES];
 return null;
}

export function mapNotification(record={}){
 const relationType=Number(record.relationType??-1);
 return Object.freeze({
  id:String(record.id||""),
  title:String(record.messageTitle||"Notification"),
  content:String(record.messageContent||""),
  relationId:String(record.relationId||""),
  relationType,
  category:notificationCategory(relationType),
  read:Boolean(record.readStatus),
  ticketId:String(record.workOrderId||""),
  plantId:String(record.plantId||""),
  plantName:String(record.plantName||""),
  deviceName:String(record.deviceName||""),
  creatorId:String(record.workOrderReplyCreatorId||""),
  creatorName:String(record.workOrderReplyCreatorName||""),
  creatorAvatar:String(record.workOrderReplyCreatorAvatar||""),
  createdAt:Number(record.createTime||0)
 });
}
