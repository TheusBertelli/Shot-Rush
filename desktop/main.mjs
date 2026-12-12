import {app,BrowserWindow,Menu,dialog,ipcMain,session,nativeTheme} from 'electron';
import {dirname,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {appendFileSync,mkdirSync} from 'node:fs';
import {GameServer,pythonCommand,lanOrigin,checkServer,allowsRequest} from './server-process.mjs';
import {isPanelSender,shouldChooseLan} from './desktop-policy.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const icon=join(here,'assets','icon.png');
const panelURL=pathToFileURL(join(here,'connect.html')).href;
let splash;
const lifetime=new AbortController();
let window,connectWindow,server,origin=null,busy=false,quitting=false,allowQuit=false,currentMode=null;
const root=app.isPackaged?join(process.resourcesPath,'game'):join(here,'..');
const gameSession=()=>session.fromPartition('persist:afterglow');
const log=text=>{try{mkdirSync(app.getPath('logs'),{recursive:true});appendFileSync(join(app.getPath('logs'),'desktop.log'),`${new Date().toISOString()} ${text}`);}catch{}};
const alert=(title,e)=>dialog.showErrorBox(title,String(e?.message||e));
function security(){
  const s=gameSession();
  s.webRequest.onBeforeRequest((details,cb)=>cb({cancel:!origin||!allowsRequest(details.url,origin)}));
  const permitted=(permission,url)=>['pointerLock','fullscreen','clipboard-sanitized-write'].includes(permission)&&!!origin&&allowsRequest(url,origin);
  s.setPermissionRequestHandler((wc,p,cb,details)=>cb(wc===window?.webContents&&permitted(p,details.requestingUrl||wc.getURL())));
  s.setPermissionCheckHandler((wc,p,requestingOrigin)=>wc===window?.webContents&&permitted(p,requestingOrigin));
}
function showSplash(){
  splash=new BrowserWindow({width:480,height:320,frame:false,show:false,resizable:false,skipTaskbar:true,backgroundColor:'#1b1816',icon,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}});
  splash.setMenu(null);splash.webContents.setWindowOpenHandler(()=>({action:'deny'}));splash.webContents.on('will-navigate',e=>e.preventDefault());splash.webContents.on('will-redirect',e=>e.preventDefault());
  const w=splash;w.once('ready-to-show',()=>{if(!quitting&&!w.isDestroyed())w.show();});w.on('closed',()=>{if(splash===w)splash=null;});w.loadFile(join(here,'splash.html')).catch(e=>log(String(e)));
}
function revealGame(){if(splash&&!splash.isDestroyed())splash.destroy();if(window&&!window.isVisible()){window.maximize();window.show();}}
function newWindow(){
  window=new BrowserWindow({title:'Arena Afterglow',width:1366,height:768,minWidth:800,minHeight:600,show:false,autoHideMenuBar:true,backgroundColor:'#1b1816',icon,webPreferences:{preload:join(here,'game-preload.cjs'),partition:'persist:afterglow',nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,allowRunningInsecureContent:false,devTools:!app.isPackaged}});
  window.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  window.webContents.on('will-frame-navigate',(event,details)=>{const target=details?.url||event.url; if(!origin||!allowsRequest(target,origin)){event.preventDefault();return;}if(shouldChooseLan(currentMode,target,origin)){event.preventDefault();openConnect();}});
  window.webContents.on('will-redirect',(event,url)=>{if(!origin||!allowsRequest(event.url||url,origin))event.preventDefault();});
  window.webContents.on('render-process-gone',(_,details)=>{if(!quitting)alert('Renderização interrompida',`Motivo: ${details.reason}. Reinicie o aplicativo.`);});
  window.on('closed',()=>{window=null;app.quit();});
}
async function confirmSwitch(){
  if(!currentMode)return true;
  const result=await dialog.showMessageBox(connectWindow||window,{type:'warning',buttons:['Cancelar','Continuar'],defaultId:0,cancelId:0,title:'Trocar modo',message:'Trocar de servidor encerra sua sessão atual e qualquer sala hospedada. Continuar?'});
  return result.response===1;
}
async function switchMode(mode,remote){
  if(busy||quitting)return false;busy=true;
  try{
    if(!await confirmSwitch()||quitting)return false;
    // Validate a remote host before discarding an existing local session.
    if(mode==='remote')await checkServer(remote);
    if(server)await server.stop();server=null;currentMode=null;origin=null;if(quitting)return false;
    if(mode==='remote')origin=remote;
    else{
      const command=pythonCommand(app.isPackaged,process.resourcesPath);
      server=new GameServer({root,command,log,onUnexpectedExit:code=>{if(!quitting){currentMode=null;origin=null;alert('Servidor encerrado',`Código ${code}. Abra Conexão LAN (F10) para reiniciar.`);openConnect();}}});
      const result=await server.startAvailable({lan:mode==='lan',signal:lifetime.signal});origin=result.origin;
      log(`Servidor ${mode} iniciado em ${origin}\n`);
    }
    if(quitting||!window)return false;
    await window.loadURL(origin+(mode==='local'?'/':'/lan.html'));currentMode=mode;
    window.setTitle('Arena Afterglow');revealGame();return true;
  }catch(e){log(`${e.stack||e}\n`);if(!currentMode){try{await server?.stop();server=null;}catch(stopError){log(String(stopError));}origin=null;}if(!quitting){revealGame();alert('Não foi possível iniciar o jogo',e);}return false;}
  finally{busy=false;}
}
function openConnect(){
  if(busy||!window)return;if(connectWindow){connectWindow.focus();return;}
  connectWindow=new BrowserWindow({parent:window,modal:true,width:520,height:470,useContentSize:true,resizable:false,show:false,title:'Arena Afterglow — Conexão LAN',icon,backgroundColor:'#1b1816',autoHideMenuBar:true,webPreferences:{preload:join(here,'connect-preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});
  connectWindow.setMenu(null);connectWindow.webContents.setWindowOpenHandler(()=>({action:'deny'}));connectWindow.webContents.on('will-navigate',e=>e.preventDefault());connectWindow.webContents.on('will-redirect',e=>e.preventDefault());connectWindow.once('ready-to-show',()=>connectWindow?.show());connectWindow.on('close',e=>{if(busy&&!quitting)e.preventDefault();});connectWindow.on('closed',()=>connectWindow=null);connectWindow.loadFile(join(here,'connect.html')).catch(e=>{log(String(e));connectWindow?.destroy();});
}
function installMenu(){Menu.setApplicationMenu(Menu.buildFromTemplate([
  {label:'Jogo',submenu:[{label:'Solo / servidor local',click:()=>switchMode('local')},{label:'Hospedar LAN',click:()=>switchMode('lan')},{label:'Conexão LAN…',accelerator:'F10',click:openConnect},{type:'separator'},{role:'quit',label:'Sair'}]},
  {label:'Janela',submenu:[{label:'Tela cheia',accelerator:'F11',click:()=>window?.setFullScreen(!window.isFullScreen())},{role:'minimize',label:'Minimizar'}]}
]));}
if(!app.requestSingleInstanceLock())app.quit();else{
  app.on('second-instance',()=>{if(connectWindow){connectWindow.focus();return;}if(splash){splash.focus();return;}if(window){if(window.isMinimized())window.restore();window.focus();}});
  app.whenReady().then(async()=>{
    if(process.platform==='win32')app.setAppUserModelId('com.arenaafterglow.desktop');nativeTheme.themeSource='dark';
    app.on('gpu-info-update',()=>{try{log(`GPU features: ${JSON.stringify(app.getGPUFeatureStatus())}\n`);}catch{}});
    security();installMenu();newWindow();showSplash();
    ipcMain.on('desktop:open-panel',event=>{if(window&&event.sender===window.webContents&&event.senderFrame===window.webContents.mainFrame&&origin&&allowsRequest(event.senderFrame.url,origin))openConnect();});
    const valid=event=>isPanelSender(event,connectWindow?.webContents,panelURL);
    ipcMain.on('desktop:cancel',event=>{if(valid(event)&&!busy)connectWindow?.close();});
    ipcMain.handle('desktop:choose',async(event,mode,value)=>{
      if(!valid(event))return {ok:false,error:'Origem inválida.'};
      if(!['local','local-lan','lan','remote'].includes(mode))return {ok:false,error:'Modo inválido.'};
      try{const address=mode==='remote'?lanOrigin(value):undefined;const ok=await switchMode(mode,address);if(ok)connectWindow?.close();return {ok,error:ok?'':'Conexão não realizada ou cancelada.'};}catch(e){return {ok:false,error:e.message};}
    });
    const ok=await switchMode(process.argv.includes('--lan')?'lan':'local');if(!ok&&!quitting){revealGame();openConnect();}
  }).catch(e=>{alert('Falha de inicialização',e);app.quit();});
  app.on('before-quit',event=>{if(allowQuit)return;event.preventDefault();if(quitting)return;quitting=true;lifetime.abort();Promise.resolve(server?.stop()).catch(e=>log(String(e))).finally(()=>{allowQuit=true;app.quit();});});
  app.on('window-all-closed',()=>app.quit());
}
