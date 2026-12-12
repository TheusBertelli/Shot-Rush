// Isolated world only: do not expose Electron, IPC or filesystem APIs to game pages.
const {ipcRenderer}=require('electron');
const seen=new WeakSet();
function addControl(doc){
  const footer=doc?.querySelector('.ev-sidebar .version');
  if(!footer||footer.dataset.desktopControl==='true')return;
  const button=doc.createElement('button');button.type='button';button.className='version';
  button.dataset.desktopControl='true';button.textContent='CONEXÃO LAN · F10';
  button.title='Desktop 1.1.0 — escolher servidor';
  button.style.cssText='background:transparent;border:1px solid #76594b;border-radius:3px;color:#ffad84;padding:7px 5px;cursor:pointer;text-align:center;white-space:normal;';
  button.addEventListener('click',e=>{if(e.isTrusted)ipcRenderer.send('desktop:open-panel');});
  footer.replaceWith(button);
}
function bindFrame(frame){
  if(seen.has(frame))return;seen.add(frame);
  const update=()=>{try{if(frame.contentWindow.location.origin===location.origin)addControl(frame.contentDocument);}catch{}};
  frame.addEventListener('load',update);update();
}
window.addEventListener('DOMContentLoaded',()=>{
  const scan=()=>{addControl(document);for(const frame of document.querySelectorAll('iframe'))bindFrame(frame);};
  scan();const observer=new MutationObserver(scan);observer.observe(document.body,{childList:true});
  window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
},{once:true});
