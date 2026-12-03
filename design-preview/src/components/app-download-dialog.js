import {createTextElement as text} from "../foundations/dom.js";
import {createDialogTitleIcon,createModalDialog} from "./modal-dialog.js";
import {assetURL} from "./icons.js";

export function openAppDownloadDialog({glass}={}){
 const content=text("div","wd-app-download auth-app-download");
 const qr=document.createElement("img");
 qr.className="wd-app-download-qr auth-app-download-qr";
 qr.src=assetURL("auth/download-app-qr.svg");
 qr.alt="WattDesk App download QR code";
 const brandImage=document.createElement("img");
 brandImage.className="wd-app-download-logo auth-app-download-logo";
 brandImage.src=assetURL("logo.svg");
 brandImage.alt="";
 const brandRow=text("div","wd-app-download-brand auth-app-download-brand");
 brandRow.append(
  brandImage,
  text("span","wd-app-download-brand-word auth-app-download-brand-word","WattDesk","Subheadline/Emphasized")
 );
 content.append(
  qr,
  brandRow,
  text(
   "p",
   "wd-app-download-copy auth-app-download-copy",
   "Download the WattDesk App to manage and monitor your system.",
   "Footnote/Regular"
  )
 );
 return createModalDialog({
  glass,
  title:"Download WattDesk App",
  description:"Scan the QR code with your mobile device.",
  titleIcon:createDialogTitleIcon(assetURL("icons/account/download-app.svg")),
  className:"wd-app-download-modal",
  content
 });
}
