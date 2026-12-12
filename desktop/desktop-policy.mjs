export function isPanelSender(event,contents,url){
  return !!contents&&event.sender===contents&&!!event.senderFrame&&event.senderFrame===contents.mainFrame&&event.senderFrame.url===url;
}
export function shouldChooseLan(mode,target,origin){
  if(mode!=='local'||!origin)return false;
  try{const u=new URL(target);return u.origin===new URL(origin).origin&&u.pathname==='/lan.html';}catch{return false;}
}
