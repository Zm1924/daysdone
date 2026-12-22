const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('dav',opts=>ipcRenderer.invoke('dav',opts))
