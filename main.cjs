const {app,BrowserWindow,ipcMain,shell}=require('electron')
const path=require('path')
ipcMain.handle('dav',async (_, {url,method,headers,data})=>{
 if(new URL(url).protocol!=='https:' || !['GET','PUT'].includes(method)) throw Error('需要 HTTPS')
 const r=await fetch(url,{method,headers,body:data,redirect:'error',signal:AbortSignal.timeout(20000)})
 return {status:r.status,headers:Object.fromEntries(r.headers),data:await r.text()}
})
if(!app.requestSingleInstanceLock()) app.quit()
else app.whenReady().then(()=>{
 const w=new BrowserWindow({width:850,height:910,minWidth:360,autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs')}})
 w.webContents.setWindowOpenHandler(({url})=>{
  if(url==='https://github.com/Zm1924/daysdone')shell.openExternal(url)
  return {action:'deny'}
 })
 w.webContents.on('will-navigate',e=>e.preventDefault())
 w.loadFile('www/index.html')
 app.on('second-instance',()=>{w.restore();w.focus()})
})
app.on('window-all-closed',()=>app.quit())
