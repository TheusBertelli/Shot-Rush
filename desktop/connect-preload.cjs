const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('afterglowConnect',{
  choose:(mode,address='')=>ipcRenderer.invoke('desktop:choose',mode,address),
  cancel:()=>ipcRenderer.send('desktop:cancel')
});
