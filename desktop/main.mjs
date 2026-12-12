import {app,BrowserWindow,Menu,dialog,ipcMain,session} from 'electron';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {appendFileSync,mkdirSync} from 'node:fs';
import {GameServer,pythonCommand,lanOrigin,checkServer,allowsRequest} from './server-process.mjs';
const here=dirname(fileURLToPath(import.meta.url));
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
function newWindow(){
  window=new BrowserWindow({title:'Arena Afterglow',width:1366,height:768,minWidth:800,minHeight:600,show:false,autoHideMenuBar:true,backgroundColor:'#1b1816',webPreferences:{partition:'persist:afterglow',nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,allowRunningInsecureContent:false,devTools:!app.isPackaged}});
  window.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  window.webContents.on('will-frame-navigate',(event,details)=>{const target=details?.url||event.url; if(!origin||!allowsRequest(target,origin))event.preventDefault();});
  window.webContents.on('will-redirect',(event,url)=>{if(!origin||!allowsRequest(event.url||url,origin))event.preventDefault();});
  window.webContents.on('render-process-gone',(_,details)=>{if(!quitting)alert('Renderização interrompida',`Motivo: ${details.reason}. Reinicie o aplicativo.`);});
  window.on('closed',()=>{window=null;app.quit();});
  window.maximize();window.show();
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
      server=new GameServer({root,command,log,onUnexpectedExit:code=>{if(!quitting){currentMode=null;alert('Servidor encerrado',`Código ${code}. Use o menu Jogo para reiniciar.`);}}});
      const result=await server.start({lan:mode==='lan'});origin=result.origin;
    }
    if(quitting||!window)return false;
    await window.loadURL(origin+(mode==='local'?'/':'/lan.html'));currentMode=mode;
    window.setTitle('Arena Afterglow');return true;
  }catch(e){log(`${e.stack||e}\n`);alert('Não foi possível iniciar o jogo',e);return false;}
  finally{busy=false;}
}
function openConnect(){
  if(busy||!window)return;if(connectWindow){connectWindow.focus();return;}
  connectWindow=new BrowserWindow({parent:window,modal:true,width:460,height:270,resizable:false,title:'Conectar ao anfitrião',autoHideMenuBar:true,webPreferences:{preload:join(here,'connect-preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});
  connectWindow.setMenu(null);connectWindow.webContents.setWindowOpenHandler(()=>({action:'deny'}));connectWindow.webContents.on('will-navigate',e=>e.preventDefault());connectWindow.on('closed',()=>connectWindow=null);connectWindow.loadFile(join(here,'connect.html'));
}
function installMenu(){Menu.setApplicationMenu(Menu.buildFromTemplate([
  {label:'Jogo',submenu:[{label:'Solo / servidor local',click:()=>switchMode('local')},{label:'Hospedar LAN',click:()=>switchMode('lan')},{label:'Conectar a um anfitrião…',click:openConnect},{type:'separator'},{role:'quit',label:'Sair'}]},
  {label:'Janela',submenu:[{label:'Tela cheia',accelerator:'F11',click:()=>window?.setFullScreen(!window.isFullScreen())},{role:'minimize',label:'Minimizar'}]}
]));}
if(!app.requestSingleInstanceLock())app.quit();else{
  app.on('second-instance',()=>{if(window){if(window.isMinimized())window.restore();window.focus();}});
  app.whenReady().then(async()=>{security();installMenu();newWindow();ipcMain.handle('desktop:connect',async(event,value)=>{
    if(!connectWindow||event.sender!==connectWindow.webContents||event.senderFrame!==connectWindow.webContents.mainFrame)return {ok:false,error:'Origem inválida.'};
    try{const address=lanOrigin(value);const ok=await switchMode('remote',address);if(ok)connectWindow?.close();return {ok,error:ok?'':'Conexão não realizada.'};}catch(e){return {ok:false,error:e.message};}
  });await switchMode(process.argv.includes('--lan')?'lan':'local');}).catch(e=>{alert('Falha de inicialização',e);app.quit();});
  app.on('before-quit',event=>{if(allowQuit)return;event.preventDefault();if(quitting)return;quitting=true;Promise.resolve(server?.stop()).catch(e=>log(String(e))).finally(()=>{allowQuit=true;app.quit();});});
  app.on('window-all-closed',()=>app.quit());
}
