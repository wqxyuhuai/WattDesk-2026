const assert=require("node:assert/strict");
const path=require("node:path");
const {chromium,launchOptions,previewURL}=require("./runtime.cjs");

const origin=new URL(previewURL).origin;

(async()=>{
 const browser=await chromium.launch({...launchOptions,headless:true});
 try{
  const page=await browser.newPage({viewport:{width:760,height:360},deviceScaleFactor:1});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("console",message=>{
   if(message.type()==="error"&&!message.text().includes("Failed to load resource"))errors.push(message.text());
  });
  await page.goto(`${origin}/templates/page.html`,{waitUntil:"domcontentloaded"});
  await page.addStyleTag({url:`${origin}/src/pages/service-ticket/service-ticket.css`});
  await page.evaluate(async()=>{
   const {createSkeleton}=await import("/src/components/skeleton.js");
   const host=document.createElement("article");
   host.id="service-card-skeleton-fixture";
   host.className="service-card service-card--loading";
   host.style.cssText="width:367px;height:184px;margin:24px;pointer-events:none";
   document.body.append(host);
   window.__serviceCardSkeleton=createSkeleton({
    host,
    profile:"service-card",
    delay:0,
    order:0
   });
   await document.fonts.ready;
  });
  await page.waitForFunction(()=>document.querySelector("#service-card-skeleton-fixture")?.dataset.skeletonState==="pending");
  const parts=await page.locator("#service-card-skeleton-fixture .wd-skeleton-bar").evaluateAll(bars=>
   Object.fromEntries(bars.map(bar=>{
    const style=getComputedStyle(bar);
    return [bar.dataset.skeletonPart,{
     left:Math.round(parseFloat(style.left)),
     top:Math.round(parseFloat(style.top)),
     width:Math.round(parseFloat(style.width)),
     height:Math.round(parseFloat(style.height)),
     radius:style.borderRadius
    }];
   }))
  );
  assert.deepEqual(parts.number,{left:18,top:18,width:71,height:22,radius:"999px"},"ticket number skeleton aligns with the real 18px card inset");
  assert.deepEqual(parts["status-dot"],{left:290,top:25,width:6,height:6,radius:"50%"},"status skeleton aligns to the real right gutter");
  assert.deepEqual(parts.status,{left:301,top:25,width:48,height:5,radius:"5px"});
  assert.deepEqual(parts["title-1"],{left:18,top:58,width:218,height:6,radius:"6px"},"title skeleton starts at the real title top");
  assert.deepEqual(parts["summary-1"],{left:18,top:83,width:285,height:5,radius:"5px"},"summary skeleton follows the real vertical rhythm");
  assert.deepEqual(parts.divider,{left:0,top:133,width:367,height:1,radius:"0px"},"divider skeleton spans the real full card width");
  assert.deepEqual(parts.avatar,{left:18,top:144,width:24,height:24,radius:"50%"},"author avatar skeleton matches the real footer geometry");
  assert.deepEqual(parts.activity,{left:275,top:150,width:74,height:5,radius:"5px"},"activity skeleton anchors to the real right edge");
  await page.screenshot({path:path.join(__dirname,"output","service-card-skeleton-aligned.png")});
  await page.evaluate(()=>window.__serviceCardSkeleton.settle(true));
  assert.deepEqual(errors,[],"service card skeleton must load without page errors");
 }finally{
  await browser.close();
 }
})().catch(error=>{
 console.error(error);
 process.exitCode=1;
});

