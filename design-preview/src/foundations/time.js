const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
export const RELATIVE_TIME_WINDOW = 7 * DAY;
const formatterCache=new Map();

function asDate(value){
  const date=value instanceof Date?new Date(value.getTime()):new Date(value);
  if(Number.isNaN(date.getTime()))throw new Error(`Invalid timestamp: ${String(value)}`);
  return date;
}

function plural(value,unit){
  return `${value} ${unit}${value===1?"":"s"} ago`;
}

function dateParts(value,timeZone){
  const date=asDate(value);
  const cacheKey=String(timeZone||"");
  let formatter=formatterCache.get(cacheKey);
  if(!formatter){
  const options={
    year:"numeric",month:"2-digit",day:"2-digit",
    hour:"2-digit",minute:"2-digit",second:"2-digit",
    hourCycle:"h23"
  };
  if(timeZone)options.timeZone=timeZone;
  try{
    formatter=new Intl.DateTimeFormat("en-GB",options);
  }catch{
    delete options.timeZone;
    formatter=new Intl.DateTimeFormat("en-GB",options);
  }
   formatterCache.set(cacheKey,formatter);
  }
  return Object.fromEntries(
    formatter.formatToParts(date)
      .filter(part=>part.type!=="literal")
      .map(part=>[part.type,part.value])
  );
}

export function formatAbsoluteTime(value,{timeZone}={}){
  const date=asDate(value);
  const parts=dateParts(date,timeZone);
  const pad=part=>String(part).padStart(2,"0");
  return `${parts.year}/${parts.month}/${parts.day} ${parts.hour}:${parts.minute}`;
}

export function formatAbsoluteDate(value,{timeZone}={}){
  const date=asDate(value);
  const parts=dateParts(date,timeZone);
  return `${parts.year}/${parts.month}/${parts.day}`;
}

export function formatClockTime(value,{seconds=true,timeZone}={}){
  const date=asDate(value);
  const parts=dateParts(date,timeZone);
  const clock=`${parts.hour}:${parts.minute}`;
  return seconds?`${clock}:${parts.second}`:clock;
}

export function formatYearMonth(value,{timeZone}={}){
  const parts=dateParts(value,timeZone);
  return `${parts.year}-${parts.month}`;
}

export function zonedStartOfDay(value,{timeZone}={}){
  const match=String(value||"").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if(!match)return null;
  const year=Number(match[1]),month=Number(match[2]),day=Number(match[3]);
  const desired=Date.UTC(year,month-1,day);
  if(!timeZone)return new Date(year,month-1,day).getTime();
  let timestamp=desired;
  for(let index=0;index<4;index+=1){
    const parts=dateParts(new Date(timestamp),timeZone);
    const actual=Date.UTC(
      Number(parts.year),
      Number(parts.month)-1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second)
    );
    const correction=desired-actual;
    timestamp+=correction;
    if(correction===0)break;
  }
  return timestamp;
}

export function dateFromAgeMinutes(minutes,{now=Date.now()}={}){
  const value=Number(minutes);
  return new Date(Number(now)-(Number.isFinite(value)?Math.max(0,value):0)*MINUTE);
}

export function formatTimestamp(value,{
  now=Date.now(),
  absoluteAfter=RELATIVE_TIME_WINDOW,
  timeZone
}={}){
  const date=asDate(value);
  const elapsed=Math.max(0,Number(now)-date.getTime());
  if(elapsed<10*SECOND)return "Just now";
  if(elapsed<MINUTE)return plural(Math.floor(elapsed/SECOND),"second");
  if(elapsed<HOUR)return plural(Math.floor(elapsed/MINUTE),"minute");
  if(elapsed<DAY)return plural(Math.floor(elapsed/HOUR),"hour");
  if(elapsed<absoluteAfter)return plural(Math.floor(elapsed/DAY),"day");
  return formatAbsoluteTime(date,{timeZone});
}

export function formatRelativeTime(value,{now=Date.now()}={}){
  const date=asDate(value);
  const elapsed=Math.max(0,Number(now)-date.getTime());
  if(elapsed<10*SECOND)return "Just now";
  if(elapsed<MINUTE)return plural(Math.floor(elapsed/SECOND),"second");
  if(elapsed<HOUR)return plural(Math.floor(elapsed/MINUTE),"minute");
  if(elapsed<DAY)return plural(Math.floor(elapsed/HOUR),"hour");
  if(elapsed<30*DAY)return plural(Math.floor(elapsed/DAY),"day");
  if(elapsed<365*DAY){
    const months=Math.max(1,Math.floor(elapsed/(30.4375*DAY)));
    return plural(months,"month");
  }
  return plural(Math.max(1,Math.floor(elapsed/(365*DAY))),"year");
}

export function formatAgeMinutes(minutes,{now=Date.now(),absoluteAfter=RELATIVE_TIME_WINDOW,timeZone}={}){
  return formatTimestamp(dateFromAgeMinutes(minutes,{now}),{now,absoluteAfter,timeZone});
}
