const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('afterglowConnect',{
  discover:()=>ipcRenderer.invoke('desktop:discover'),
  choose:(mode,address='')=>ipcRenderer.invoke('desktop:choose',mode,address),
  cancel:()=>ipcRenderer.send('desktop:cancel')
});
