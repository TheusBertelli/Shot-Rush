// Isolated world only: do not expose Electron, IPC or filesystem APIs to game pages.
const {ipcRenderer}=require('electron');
const seen=new WeakSet();let diagnostics=null;const vsyncBound=new WeakSet();let changingVsync=false;
function bindVsync(doc){
 const input=doc?.getElementById('desktop-vsync'),status=doc?.getElementById('vsync-status');if(!input||!status)return;
 const available=typeof diagnostics?.unlockedRequested==='boolean';
 input.disabled=!available||changingVsync;input.checked=available?!diagnostics.unlockedRequested:true;
 status.textContent=available?(diagnostics.unlockedRequested?'VSync desligado: experimental, até 120 FPS. Use 60 para comparar; volte ao VSync se houver stuttering.':'VSync ligado (recomendado). Desmarcar exige reiniciar e pode causar stuttering.'):'VSync: controlado pelo navegador/sistema.';
 if(vsyncBound.has(input))return;vsyncBound.add(input);
 input.addEventListener('click',async e=>{const enabled=input.checked;e.preventDefault();if(!e.isTrusted||changingVsync||typeof diagnostics?.unlockedRequested!=='boolean')return;changingVsync=true;input.disabled=true;try{await ipcRenderer.invoke('desktop:set-vsync',enabled);}catch{}finally{changingVsync=false;bindVsync(doc);}});
}
function setDiagnostics(doc){if(!doc)return;const root=doc.documentElement;if(!root)return;if(diagnostics){root.dataset.agDesktopDiagnostics=JSON.stringify(diagnostics);root.dataset.agFrameUnlocked=String(diagnostics.unlockedRequested===true);root.dataset.agDisplayHz=String(diagnostics.displayHz??'');}else{delete root.dataset.agDesktopDiagnostics;delete root.dataset.agFrameUnlocked;delete root.dataset.agDisplayHz;}bindVsync(doc);}
async function refreshDiagnostics(){try{diagnostics=location.hostname==='127.0.0.1'?await ipcRenderer.invoke('desktop:diagnostics'):null;if(!diagnostics)diagnostics=await ipcRenderer.invoke('desktop:frame-status');setDiagnostics(document);for(const frame of document.querySelectorAll('iframe'))try{if(frame.contentWindow.location.origin===location.origin)setDiagnostics(frame.contentDocument);}catch{}}catch{}}

function addControl(doc){
  const footer=doc?.querySelector('.ev-sidebar .version');
  if(!footer||footer.dataset.desktopControl==='true')return;
  const button=doc.createElement('button');button.type='button';button.className='version';
  button.dataset.desktopControl='true';button.textContent='CONEXÃO LAN · F10';
  button.title='Desktop 1.3.10 — escolher servidor';
  button.style.cssText='background:transparent;border:1px solid #76594b;border-radius:3px;color:#ffad84;padding:7px 5px;cursor:pointer;text-align:center;white-space:normal;';
  button.addEventListener('click',e=>{if(e.isTrusted)ipcRenderer.send('desktop:open-panel');});
  footer.replaceWith(button);
}
function bindFrame(frame){
  if(seen.has(frame))return;seen.add(frame);
  const update=()=>{try{if(frame.contentWindow.location.origin===location.origin){addControl(frame.contentDocument);setDiagnostics(frame.contentDocument);}}catch{}};
  frame.addEventListener('load',update);update();
}
window.addEventListener('DOMContentLoaded',()=>{
  const scan=()=>{addControl(document);bindVsync(document);for(const frame of document.querySelectorAll('iframe'))bindFrame(frame);};
  scan();refreshDiagnostics();const timer=setInterval(refreshDiagnostics,5000);const observer=new MutationObserver(scan);observer.observe(document.body,{childList:true});
  window.addEventListener('pagehide',()=>{observer.disconnect();clearInterval(timer);},{once:true});
},{once:true});
