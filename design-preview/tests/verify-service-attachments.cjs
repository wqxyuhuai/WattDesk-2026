const assert=require("node:assert/strict");
const {chromium,launchOptions,previewURL}=require("./runtime.cjs");

const origin=new URL(previewURL).origin;

(async()=>{
 const browser=await chromium.launch({...launchOptions,headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1100},deviceScaleFactor:1});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("console",message=>{
   if(message.type()==="error"&&!message.text().includes("Failed to load resource"))errors.push(message.text());
  });
  page.on("response",response=>{
   if(response.status()<400)return;
   const url=response.url();
   if(url.endsWith("/favicon.ico")||url.endsWith("/templates/undefined"))return;
   errors.push(`${response.status()} ${url}`);
  });
  await page.goto(`${origin}/templates/page.html`,{waitUntil:"domcontentloaded"});
  await page.addStyleTag({url:`${origin}/src/pages/service-ticket/service-ticket.css`});
  await page.evaluate(async()=>{
   const [{createGlassMaterial},data,{createServiceTicketPage}]=await Promise.all([
    import("/src/components/glass-material.js"),
    import("/src/pages/service-ticket/data.js"),
    import("/src/pages/service-ticket/index.js")
   ]);
   const imageOne="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420"><rect width="640" height="420" fill="#9fc5d8"/></svg>'
   );
   const imageTwo="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="420" height="620"><rect width="420" height="620" fill="#d7b29a"/></svg>'
   );
   const ticket=data.SERVICE_TICKETS[0];
   ticket.attachments=[
    {id:"image-one",kind:"image",name:"first.png",url:imageOne,previewUrl:imageOne},
    {id:"image-two",kind:"image",name:"second.png",url:imageTwo,previewUrl:imageTwo},
    {id:"pdf-one",kind:"file",name:"service-report.pdf",url:`${location.origin}/fixtures/service-report.pdf`},
    {id:"text-one",kind:"file",name:"device-events.txt",url:`${location.origin}/fixtures/device-events.txt`},
    {id:"zip-one",kind:"file",name:"diagnostics.zip",url:`${location.origin}/fixtures/diagnostics.zip`},
    {id:"docx-one",kind:"file",name:"service-report.docx",url:`${location.origin}/fixtures/service-report.docx`}
   ];
   const host=document.createElement("div");
   host.id="service-attachment-fixture";
   host.style.cssText="width:1380px;height:1040px";
   document.body.append(host);
   const glass=createGlassMaterial({surfaces:[]});
   const controller=createServiceTicketPage({
    glass,
    repository:null,
    registerPanel(panel){document.body.append(panel);return panel;},
    reposition(){},
    close(){document.querySelectorAll(".popover").forEach(panel=>panel.remove());},
    toggle(_anchor,open){document.querySelectorAll(".popover").forEach(panel=>panel.remove());open();},
    toast(message){window.__attachmentToast=message;},
    onOpenTicket(){},
    onOpenNewTicket(){},
    onNewTicketPublished(){},
    onCancelNewTicket(){},
    onBackToList(){},
    onTicketTitleChange(){}
   });
   host.append(controller.element);
   controller.show({ticketId:ticket.id});
   window.__serviceAttachmentFixture={controller,glass,ticketId:ticket.id};
   await document.fonts.ready;
  });
  await page.waitForFunction(()=>document.querySelectorAll(".service-ticket-paper .service-attachment").length===6);

  const rules=await page.evaluate(async()=>{
   const {attachmentActionFor,isImageAttachment}=await import("/src/pages/service-ticket/index.js");
   return {
    imageByKind:attachmentActionFor({id:"1",kind:"image",name:"photo.bin",url:"https://files.test/photo"}),
    imageByMime:attachmentActionFor({id:"2",kind:"file",name:"photo.bin",mimeType:"image/webp",url:"https://files.test/photo"}),
    imageByExtension:attachmentActionFor({id:"3",kind:"file",name:"photo.JPG",url:"https://files.test/photo"}),
    pdf:attachmentActionFor({id:"4",kind:"file",name:"report.pdf",url:"https://files.test/report"}),
    text:attachmentActionFor({id:"5",kind:"file",name:"events.log",url:"https://files.test/events"}),
    json:attachmentActionFor({id:"6",kind:"file",name:"data.bin",mimeType:"application/json",url:"https://files.test/data"}),
    office:attachmentActionFor({id:"7",kind:"file",name:"report.docx",url:"https://files.test/report"}),
    archive:attachmentActionFor({id:"8",kind:"file",name:"package.zip",url:"https://files.test/package"}),
    html:attachmentActionFor({id:"9",kind:"file",name:"page.html",url:"https://files.test/page"}),
    missing:attachmentActionFor({id:"10",kind:"file",name:"report.pdf"}),
    extensionIsImage:isImageAttachment({id:"11",kind:"file",name:"preview.webp"})
   };
  });
  assert.deepEqual(rules,{
   imageByKind:"preview",
   imageByMime:"preview",
   imageByExtension:"preview",
   pdf:"open",
   text:"open",
   json:"open",
   office:"download",
   archive:"download",
   html:"download",
   missing:"unavailable",
   extensionIsImage:true
  },"attachment actions follow preview, browser-open and download rules");

  const imageItems=page.locator(".service-ticket-paper .service-attachment.is-preview");
  assert.equal(await imageItems.count(),2,"both image attachments expose the preview action");
  assert.equal(await imageItems.first().getAttribute("aria-label"),"Preview image first.png");
  assert.equal(await imageItems.first().getAttribute("aria-haspopup"),"dialog");
  assert.equal(await imageItems.first().evaluate(element=>getComputedStyle(element).cursor),"zoom-in");
  await imageItems.nth(1).click();

  const preview=page.getByRole("dialog",{name:"Attachment preview"});
  await preview.waitFor({state:"visible"});
  assert.equal(await preview.locator(".plants-device-dialog-head").count(),0,"image attachments use the same chrome-free viewer as Plant picture");
  assert.equal(await preview.locator(".wd-image-preview-slide").count(),2,"the image viewer retains two crossfade layers");
  assert.equal((await preview.getByRole("button").allTextContents()).filter(Boolean).length,0,"viewer navigation is icon-only");
  await page.waitForFunction(()=>document.querySelector(".wd-image-preview-slide.is-active img")?.dataset.pictureIndex==="1");
  assert.equal(
   await preview.locator(".wd-image-preview-slide.is-active img").getAttribute("data-picture-index"),
   "1",
   "clicking the second thumbnail opens the matching image"
  );
  await page.keyboard.press("ArrowDown");
  await page.waitForFunction(()=>document.querySelector(".wd-image-preview-slide.is-active img")?.dataset.pictureIndex==="0");
  assert.equal(
   await preview.locator(".wd-image-preview-slide.is-active img").getAttribute("data-picture-index"),
   "0",
   "ArrowDown advances with wrap-around while focus remains on the attachment"
  );
  await page.keyboard.press("ArrowUp");
  await page.waitForFunction(()=>document.querySelector(".wd-image-preview-slide.is-active img")?.dataset.pictureIndex==="1");
  assert.equal(
   await preview.locator(".wd-image-preview-slide.is-active img").getAttribute("data-picture-index"),
   "1",
   "ArrowUp returns to the previous image outside the dialog focus scope"
  );
  await preview.locator(".wd-image-preview-slide.is-active img").click();
  assert.equal(await preview.isVisible(),true,"clicking the image itself does not dismiss the viewer");
  await page.keyboard.press("Escape");
  await preview.waitFor({state:"hidden"});

  await page.evaluate(()=>{
   window.__openedAttachments=[];
   window.open=(url,target)=>{
    window.__openedAttachments.push({url:String(url),target});
    return null;
   };
   window.__downloadedAttachments=[];
   const nativeClick=HTMLAnchorElement.prototype.click;
   HTMLAnchorElement.prototype.click=function(){
    if(this.download){
     window.__downloadedAttachments.push({href:this.href,name:this.download,target:this.target});
     return;
    }
    return nativeClick.call(this);
   };
  });
  await page.getByRole("button",{name:"Open service-report.pdf in a new page"}).click();
  await page.getByRole("button",{name:"Open device-events.txt in a new page"}).click();
  assert.deepEqual(
   (await page.evaluate(()=>window.__openedAttachments)).map(item=>new URL(item.url).pathname),
   ["/fixtures/service-report.pdf","/fixtures/device-events.txt"],
   "PDF and text attachments open in a new page"
  );
  assert.ok(
   (await page.evaluate(()=>window.__openedAttachments)).every(item=>item.target==="_blank"),
   "browser-viewable files never replace the current ticket page"
  );
  await page.getByRole("button",{name:"Download diagnostics.zip"}).click();
  await page.getByRole("button",{name:"Download service-report.docx"}).click();
  assert.deepEqual(
   await page.evaluate(()=>window.__downloadedAttachments.map(item=>item.name)),
   ["diagnostics.zip","service-report.docx"],
   "archives and Office files use a direct download"
  );
  assert.equal(
   await page.evaluate(()=>window.__attachmentToast),
   "Downloading service-report.docx",
   "the last direct download gives immediate feedback"
  );
  assert.deepEqual(errors,[],"attachment tests must not produce page or console errors");
 }finally{
  await browser.close();
 }
})().catch(error=>{
 console.error(error);
 process.exitCode=1;
});

