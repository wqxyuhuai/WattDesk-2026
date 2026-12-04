import {createTextElement as text} from "../foundations/dom.js";
import {button,createStandardButton} from "./controls.js";
import {createDialogTitleIcon} from "./modal-dialog.js";
import {createAvatar,updateAvatar} from "./avatar.js";
import {assetURL,createMaskedIcon} from "./icons.js";
import {createSelectControl} from "./select-control.js";
import {createModalDialog} from "./modal-dialog.js";
import {apiUserMessage} from "../services/api-errors.js";

const GENDERS=Object.freeze([
 {value:"1",label:"Mr."},
 {value:"2",label:"Ms."},
 {value:"0",label:"Mx."}
]);

function createField({
 label,
 value="",
 type="text",
 maxLength=120,
 disabled=false,
 autocomplete="off"
}={}){
 const group=text("label","account-dialog-field");
 const surface=text("div","wd-edit-field wd-edit-field--adaptive account-dialog-input");
 const input=document.createElement("input");
 input.type=type;
 input.value=String(value??"");
 input.placeholder=label;
 input.maxLength=maxLength;
 input.disabled=disabled;
 input.autocomplete=autocomplete;
 input.setAttribute("aria-label",label);
 const error=text("span","account-dialog-field-error");
 error.hidden=true;
 surface.append(input);
 group.append(surface,error);
 return {
  group,
  surface,
  input,
  error,
  setError(message=""){
   const invalid=Boolean(message);
   surface.classList.toggle("is-invalid",invalid);
   surface.setAttribute("aria-invalid",String(invalid));
   input.setAttribute("aria-invalid",String(invalid));
   error.textContent=message;
   error.hidden=!invalid;
  }
 };
}

function createPasswordField(label,autocomplete){
 const field=createField({label,type:"password",maxLength:120,autocomplete});
 field.surface.classList.add("account-password-field");
 const toggle=button("Show password","account-password-toggle");
 toggle.append(createMaskedIcon(assetURL("plants/icons/eye.svg"),"account-password-icon"));
 toggle.setAttribute("aria-pressed","false");
 toggle.setAttribute("aria-label",`Show ${label.toLowerCase()}`);
 field.surface.append(toggle);
 toggle.addEventListener("click",()=>{
  const visible=field.input.type==="password";
  field.input.type=visible?"text":"password";
  toggle.setAttribute("aria-pressed",String(visible));
  toggle.setAttribute("aria-label",`${visible?"Hide":"Show"} ${label.toLowerCase()}`);
  const next=toggle.querySelector(".account-password-icon");
  next.style.setProperty(
   "--icon-mask",
   `url("${assetURL(visible?"plants/icons/eye-closed.svg":"plants/icons/eye.svg")}")`
  );
 });
 return field;
}

function setBusy(action,busy,label){
 action.disabled=busy;
 action.setAttribute("aria-label",busy?`${label}…`:label);
 action.title=busy?`${label}…`:label;
 const textNode=action.querySelector(".wd-control-label");
 if(textNode)textNode.textContent=busy?`${label}…`:label;
}

function createActions(submitLabel="Save changes"){
 const actions=text("div","wd-dialog-actions account-dialog-actions");
 const cancel=createStandardButton({label:"Cancel"});
 const submit=createStandardButton({label:submitLabel,variant:"primary"});
 submit.type="submit";
 actions.append(cancel,submit);
 return {actions,cancel,submit};
}

export function openAccountProfileDialog({
 glass,
 user,
 repository,
 registerPanel,
 close,
 toggle,
 toast,
 onUpdated
}={}){
 const initial={
  avatar:String(user?.avatar||""),
  sex:String(user?.sex??"0"),
  name:String(user?.name||""),
  email:String(user?.email||""),
  mobile:String(user?.mobile||""),
  position:String(user?.position||user?.title||"")
 };
 const content=text("div","account-dialog");
 const form=text("form","account-dialog-form account-profile-form");
 form.noValidate=true;
 const hero=text("div","account-profile-hero");
 const avatar=createAvatar(user?.initials||"",{
  size:100,
  className:"account-profile-avatar",
  src:initial.avatar
 });
 const avatarCopy=text("div","account-profile-avatar-copy");
 const upload=createStandardButton({label:"Change photo"});
 upload.type="button";
 const uploadInput=document.createElement("input");
 uploadInput.type="file";
 uploadInput.accept="image/jpeg,image/png";
 uploadInput.hidden=true;
 avatarCopy.append(upload,uploadInput);
 hero.append(avatar,avatarCopy);

 const row=text("div","account-profile-name-row");
 const sexControl=createSelectControl({
  label:"Gender",
  value:initial.sex,
  options:GENDERS,
  variant:"adaptive",
  className:"account-dialog-select",
  chooseLabel:"Choose gender",
  registerPanel,
  close,
  toggle,
  onChange:value=>{initial.sex=value;}
 });
 const nameField=createField({label:"Name",value:initial.name,maxLength:120,autocomplete:"name"});
 row.append(sexControl.element,nameField.group);
 const positionField=createField({label:"Position",value:initial.position,maxLength:40});
 const emailField=createField({label:"Email",value:initial.email,maxLength:120,disabled:true,autocomplete:"email"});
 const mobileField=createField({label:"Mobile",value:initial.mobile,maxLength:16,type:"tel",autocomplete:"tel"});
 const error=text("p","account-dialog-error");
 error.hidden=true;
 error.setAttribute("role","alert");
 const {actions,cancel,submit}=createActions();
 form.append(hero,row,positionField.group,emailField.group,mobileField.group,error,actions);
 content.append(form);

 const modal=createModalDialog({
  glass,
  title:"Edit account information",
  titleIcon:createDialogTitleIcon(assetURL("icons/account/edit-profile.svg")),
  className:"account-profile-modal wd-modal-panel--narrow",
  closeOnBackdrop:false,
  content,
  onClose:()=>{
   sexControl.destroy();
   close();
  }
 });
 modal.registerSurface(cancel,18);
 modal.registerSurface(submit,18);
 modal.registerSurface(upload,18);
 cancel.addEventListener("click",()=>modal.close());
 upload.addEventListener("click",()=>uploadInput.click());
 uploadInput.addEventListener("change",async()=>{
  const file=uploadInput.files?.[0];
  if(!file)return;
  error.hidden=true;
  setBusy(upload,true,"Uploading");
  try{
   if(typeof repository.uploadAvatar!=="function"){
    throw new Error("Avatar upload is not available.");
   }
   const url=await repository.uploadAvatar(file);
   if(!url)throw new Error("Avatar upload returned no image URL.");
   initial.avatar=url;
   updateAvatar(avatar,user?.initials||"",{src:url});
  }catch(uploadError){
   error.textContent=apiUserMessage(uploadError);
   error.hidden=false;
  }finally{
   uploadInput.value="";
   setBusy(upload,false,"Change photo");
   if(error.hidden)toast?.("Photo uploaded.");
  }
 });

 function validate(){
  const cleanName=nameField.input.value.trim();
  const cleanPosition=positionField.input.value.trim();
  const cleanMobile=mobileField.input.value.trim();
  nameField.setError(cleanName?"":"Name is required.");
  positionField.setError(cleanPosition.length>40?"Position must be 40 characters or fewer.":"");
  mobileField.setError(cleanMobile.length>16?"Mobile must be 16 characters or fewer.":"");
  return !nameField.error.hidden||!positionField.error.hidden||!mobileField.error.hidden
   ?null
   :{avatar:initial.avatar,sex:Number(initial.sex),name:cleanName,position:cleanPosition,email:initial.email,mobile:cleanMobile};
 }

 form.addEventListener("submit",async event=>{
  event.preventDefault();
  const draft=validate();
  if(!draft)return;
  error.hidden=true;
  setBusy(submit,true,"Saving");
  try{
   await repository.updateCurrentUser({
    ...draft,
    userId:String(user?.userId||""),
    companyId:String(user?.companyId||"")
   });
   const latest=await repository.getCurrentUser();
   modal.close();
   onUpdated?.(latest);
   toast("Account information updated.");
  }catch(apiError){
   error.textContent=apiUserMessage(apiError);
   error.hidden=false;
  }finally{
   setBusy(submit,false,"Save changes");
  }
 });
 return modal;
}

function passwordError(value,confirmation){
 if(!value)return "New password is required.";
 if(value.length<6)return "Password must be at least 6 characters.";
 if(!/[a-z]/.test(value)||!/[A-Z]/.test(value)||!/\d/.test(value)){
  return "Password must include uppercase, lowercase, and a number.";
 }
 if(value!==confirmation)return "Passwords do not match.";
 return "";
}

export function openAccountPasswordDialog({
 glass,
 repository,
 toast,
 onPasswordChanged
}={}){
 const content=text("div","account-dialog");
 const form=text("form","account-dialog-form account-password-form");
 form.noValidate=true;
 const oldPassword=createPasswordField("Current password","current-password");
 const newPassword=createPasswordField("New password","new-password");
 const confirmPassword=createPasswordField("Confirm password","new-password");
 const error=text("p","account-dialog-error");
 error.hidden=true;
 error.setAttribute("role","alert");
 const {actions,cancel,submit}=createActions("Update password");
 form.append(oldPassword.group,newPassword.group,confirmPassword.group,error,actions);
 content.append(form);
 const modal=createModalDialog({
  glass,
  title:"Modify password",
  titleIcon:createDialogTitleIcon(assetURL("icons/account/modify-password.svg")),
  className:"account-password-modal wd-modal-panel--narrow",
  closeOnBackdrop:false,
  content
 });
 modal.registerSurface(cancel,18);
 modal.registerSurface(submit,18);
 cancel.addEventListener("click",()=>modal.close());
 for(const field of [oldPassword,newPassword,confirmPassword]){
  field.input.addEventListener("input",()=>{
   field.setError("");
   error.hidden=true;
  });
 }
 form.addEventListener("submit",async event=>{
  event.preventDefault();
  const oldValue=oldPassword.input.value;
  const newValue=newPassword.input.value;
  const confirmValue=confirmPassword.input.value;
  oldPassword.setError(oldValue?"":"Current password is required.");
  const newError=passwordError(newValue,confirmValue);
  newPassword.setError(!newValue?newError:newError==="Passwords do not match."?"":newError);
  confirmPassword.setError(!confirmValue?"Confirm password is required.":newError);
  error.hidden=true;
  if(!oldValue||newError||!confirmValue)return;
  setBusy(submit,true,"Updating");
  try{
   await repository.updatePassword({oldPassword:oldValue,newPassword:newValue});
   modal.close();
   onPasswordChanged?.();
  }catch(apiError){
   error.textContent=apiUserMessage(apiError);
   error.hidden=false;
  }finally{
   setBusy(submit,false,"Update password");
  }
 });
 requestAnimationFrame(()=>oldPassword.input.focus({preventScroll:true}));
 return modal;
}
