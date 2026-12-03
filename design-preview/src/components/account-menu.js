import {createTextElement as text} from "../foundations/dom.js";
import {createAvatar,updateAvatar} from "./avatar.js";
import {menuList,menuRow,mountMenu} from "./menu-popover.js";

function initialsFor(name){
 const words=String(name||"").trim().split(/\s+/).filter(Boolean);
 if(!words.length)return "CW";
 return words.slice(0,2).map(word=>word[0]).join("").toUpperCase();
}

export function resolveAccountUser(value={}){
 const name=String(value?.name||"").trim()||"Carl Wang";
 const email=String(value?.email||"").trim()||"carl.wang@wattsonic.com";
 const roles=Array.isArray(value?.roleNameList)
  ?value.roleNameList.map(role=>String(role||"").trim()).filter(Boolean)
  :[];
 const position=String(value?.position||"").trim();
 const title=position||roles[0]||String(value?.role||"").trim()||"Organisation admin";
 const avatar=String(value?.avatar||"").trim();
 return Object.freeze({
  name,
  email,
  title,
  avatar,
  initials:initialsFor(name),
  mobile:String(value?.mobile||""),
  sex:value?.sex??0,
  userId:String(value?.userId||""),
  companyId:String(value?.companyId||""),
  roleNameList:roles
 });
}

export function updateAccountMenu(panel,value){
 const resolved=resolveAccountUser(value);
 const avatar=panel?.querySelector(".wd-account-menu-avatar");
 const name=panel?.querySelector(".wd-account-menu-name");
 const email=panel?.querySelector(".wd-account-menu-email");
 updateAvatar(avatar,resolved.initials,{src:resolved.avatar});
 if(name){
  name.textContent=resolved.name;
  name.title=resolved.name;
 }
 if(email){
  email.textContent=resolved.email;
  email.title=resolved.email;
 }
 return resolved;
}

export function createAccountMenu({
 user,
 onEditProfile,
 onDownloadApp,
 onModifyPassword,
 onLogout
}={}){
 const resolved=resolveAccountUser(user);
 const panel=text("div","popover popover--menu popover--account");
 const list=menuList();
 list.classList.add("wd-account-menu-actions");

 const identity=text("header","wd-account-identity");
 const avatar=createAvatar(resolved.initials,{
  size:48,
  className:"wd-account-menu-avatar wd-avatar--elevated",
  src:resolved.avatar
 });
 const copy=text("div","wd-account-menu-copy");
 const name=text("strong","wd-account-menu-name",resolved.name,"Headline/Regular");
 const email=text("span","wd-account-menu-email",resolved.email,"Footnote/Regular");
 name.title=resolved.name;
 email.title=resolved.email;
 copy.append(name,email);
 identity.append(avatar,copy);

 const separator=text("div","wd-account-menu-separator");
 separator.setAttribute("role","separator");
 const actions=[
  ["edit-profile","Edit Profile","icons/account/edit-profile.svg",onEditProfile],
  ["download-app","Download APP","icons/account/download-app.svg",onDownloadApp],
  ["modify-password","Modify Password","icons/account/modify-password.svg",onModifyPassword]
 ];
 for(const [key,label,iconFile,onSelect] of actions){
  const row=menuRow(label,{iconFile,showCheck:false,onSelect});
  row.dataset.accountMenuRow=key;
  list.append(row);
 }
 const logout=menuRow("Logout",{
  iconFile:"icons/account/logout.svg",
  showCheck:false,
  onSelect:onLogout
 });
 logout.dataset.accountMenuRow="logout";
 logout.classList.add("is-danger");
 list.append(logout);

 const content=mountMenu(panel,{label:"Account menu",children:[identity,separator,list]});
 content.classList.add("wd-menu--account");
 updateAccountMenu(panel,resolved);
 return panel;
}
