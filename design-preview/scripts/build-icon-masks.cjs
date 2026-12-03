const fs=require("fs");
const path=require("path");
// Neutral icons ship with label alpha. Generate opaque copies used only by state masks.
const files=["cell-balance.svg","module-balance.svg","device-track.svg","organisation.svg","teams.svg","user.svg","settings.svg","asset-14.svg","asset-27.svg","asset-32.svg","asset-35.svg","asset-52.svg","asset-64.svg","asset-70.svg","tickle.svg","disclosure.svg","icons/settings/check-circle.svg","icons/settings/operation-log.svg","light/imgBoldEssentionalUiDanger.svg","light/imgBoldTimeCalendar.svg","plants/detail/info2.svg","plants/icons/device.svg","plants/icons/status.svg","plants/system-log/running.svg"];
const root=path.join(__dirname,"..","home-assets");
const out=path.join(root,"masks");
fs.mkdirSync(out,{recursive:true});
for(const file of files){
 const source=fs.readFileSync(path.join(root,file),"utf8");
 const opaque=source.replace(/(fill-opacity|stroke-opacity)="[^"]+"/g,'$1="1"');
 const target=path.join(out,file);
 fs.mkdirSync(path.dirname(target),{recursive:true});
 const existing=fs.existsSync(target)?fs.readFileSync(target,"utf8"):"";
 const ending=existing.match(/\n*$/)?.[0]||"\n";
 fs.writeFileSync(target,opaque.trimEnd()+ending);
}
console.log("Generated "+files.length+" opaque icon masks.");
