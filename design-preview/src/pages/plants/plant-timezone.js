export const TIMEZONE_BY_COUNTRY=Object.freeze({
 Germany:{timezone:"Europe/Berlin",area:"DE-LU",currency:"EUR",phone:+49},
 China:{timezone:"Asia/Shanghai",area:"CN",currency:"CNY",phone:+86},
 Sweden:{timezone:"Europe/Stockholm",area:"SE3",currency:"SEK",phone:+46},
 Netherlands:{timezone:"Europe/Amsterdam",area:"NL",currency:"EUR",phone:+31},
 Austria:{timezone:"Europe/Vienna",area:"AT",currency:"EUR",phone:+43}
});

export const COUNTRY_OPTIONS=Object.freeze(Object.keys(TIMEZONE_BY_COUNTRY));
export const TIMEZONE_OPTIONS=Object.freeze(
 Object.values(TIMEZONE_BY_COUNTRY).map(entry=>entry.timezone)
);

const COUNTRY_BY_AREA=Object.freeze(
 Object.fromEntries(
  Object.entries(TIMEZONE_BY_COUNTRY).map(([country,entry])=>[entry.area,country])
 )
);

function countryEntry(value){
 const normalized=String(value||"").trim().toLocaleLowerCase("en");
 if(!normalized)return null;
 const country=Object.keys(TIMEZONE_BY_COUNTRY).find(
  item=>item.toLocaleLowerCase("en")===normalized
 );
 if(country)return {country,...TIMEZONE_BY_COUNTRY[country]};
 const area=String(value||"").trim().toUpperCase();
 const areaCountry=COUNTRY_BY_AREA[area];
 return areaCountry?{country:areaCountry,...TIMEZONE_BY_COUNTRY[areaCountry]}:null;
}

function countryEntryFromLocation(location){
 const index=String(location||"").lastIndexOf(",");
 if(index<0)return null;
 return countryEntry(String(location).slice(index+1));
}

function validTimeZone(value){
 if(!value)return false;
 try{
  new Intl.DateTimeFormat("en",{timeZone:value}).format(0);
  return true;
 }catch{
  return false;
 }
}

export function countryFromLocation(location){
 const index=String(location||"").lastIndexOf(",");
 return index>=0?location.slice(index+1).trim():"Germany";
}

export function timeZoneForLocation(location,{fallback="UTC"}={}){
 return countryEntryFromLocation(location)?.timezone||fallback;
}

export function resolvePlantTimeZone({
 timezone,
 timeZone,
 address,
 region,
 regionName,
 location,
 fallback="UTC"
}={}){
 // The test API can return a generic/default runtime timezone that conflicts
 // with the plant's actual country. A known address or area is the stronger
 // input; an explicit timezone remains the fallback for unknown locations.
 const locationEntry=countryEntryFromLocation(location||address);
 const regionEntry=countryEntry(region)||countryEntry(regionName);
 const resolvedLocation=locationEntry||regionEntry;
 if(resolvedLocation?.timezone)return resolvedLocation.timezone;
 return [timezone,timeZone,fallback].find(validTimeZone)||"UTC";
}

export function timeZoneForPlant(plant,{location=""}={}){
 return resolvePlantTimeZone({
  timezone:plant?.timezone||plant?.info?.timezone,
  timeZone:plant?.timeZone,
  address:plant?.address||plant?.info?.address,
  region:plant?.region||plant?.info?.region,
  regionName:plant?.regionName||plant?.info?.regionName,
  location:location||plant?.locationLabel||plant?.address,
  fallback:plant?.runtime?.timezone||"UTC"
 });
}
