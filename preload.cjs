const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('dav',opts=>ipcRenderer.invoke('dav',opts))
if(process.platform==='win32'){
 window.addEventListener('DOMContentLoaded',()=>{
  const dialog=document.getElementById('create')
  dialog.addEventListener('beforetoggle',event=>{
   if(event.newState!=='open')return
   dialog.closedBy=document.getElementById('groupLabel').hidden?'closerequest':'any'
   dialog.classList.toggle('task-motion',dialog.closedBy==='any')
  })
 })
}
