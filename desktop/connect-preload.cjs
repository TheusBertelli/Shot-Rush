const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('afterglowConnect',{connect:address=>ipcRenderer.invoke('desktop:connect',address)});
