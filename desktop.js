import {merge} from './core.mjs'

const invoke=window.__TAURI__?.core.invoke
if(invoke){
 const dialog=document.getElementById('create')
 dialog.addEventListener('beforetoggle',event=>{
  if(event.newState!=='open')return
  dialog.closedBy=document.getElementById('groupLabel').hidden?'closerequest':'any'
  dialog.classList.toggle('task-motion',dialog.closedBy==='any')
 })
 window.dav=opts=>invoke('dav',{opts}).catch(error=>{throw new Error(String(error))})
 document.getElementById('github').onclick=event=>{
  event.preventDefault()
  invoke('open_project').catch(()=>alert('无法打开项目仓库'))
 }
}

async function start(){
 if(invoke&&!localStorage.getItem('legacyImported')){
  try{
   const raw=await invoke('legacy_data')
   if(raw){
    const old=JSON.parse(raw)
    if(old.daysdone){
     const data=merge(JSON.parse(localStorage.daysdone||'{"version":1,"tasks":[]}'),JSON.parse(old.daysdone))
     localStorage.daysdone=JSON.stringify(data)
    }
    for(const key of ['theme','taskView','pref.week','pref.order','pref.marker','url','user']){
     if(typeof old[key]==='string'&&localStorage.getItem(key)===null)localStorage.setItem(key,old[key])
    }
    localStorage.legacyImported='1'
   }
  }catch{alert('旧版数据导入失败。旧版数据仍保留，请检查迁移文件。')}
 }
 await import('./app.js')
}
start()
