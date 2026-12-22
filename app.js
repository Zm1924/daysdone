import {CapacitorHttp} from '@capacitor/core'
import {sync,merge} from './core.mjs'
const $=id=>document.getElementById(id)
const pad=n=>String(n).padStart(2,'0')
const key=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
const now=()=>key(new Date())
let selected=now(),focusId=null,state=JSON.parse(localStorage.daysdone||'{"version":1,"tasks":[]}')
function save(next){
 try{localStorage.daysdone=JSON.stringify(next)}
 catch{alert('本地保存失败，请检查可用空间');return}
 state=next
 render()
}
function button(label,fn){
 const b=document.createElement('button')
 b.textContent=label
 b.onclick=fn
 return b
}
function render(){
 const [y,m,d]=selected.split('-').map(Number)
 const focus=state.tasks.find(t=>t.id===focusId)
 const start=new Date(y,m-1,1)
 const count=new Date(y,m,0).getDate()
 $('month').textContent=y+' 年 '+m+' 月'
 $('scope').textContent=focus?'‹ 所有任务　/　'+focus.name:'所有任务'
 $('scope').disabled=!focus
 $('calendar').replaceChildren()
 for(const w of '一二三四五六日'){
  const el=document.createElement('small')
  el.textContent=w
  $('calendar').append(el)
 }
 let total=0,finished=0
 for(let i=1;i<=count;i++){
  const date=key(new Date(y,m-1,i))
  const tasks=(focus?[focus]:state.tasks).filter(t=>t.start<=date)
  const done=tasks.filter(t=>t.days[date]?.done).length
  const b=button(i,()=>{selected=date;render()})
  if(i===1)b.style.gridColumnStart=(start.getDay()+6)%7+1
  if(date>now())b.disabled=true
  else if(tasks.length){
   total++
   if(done===tasks.length)finished++
   b.className=done===tasks.length?'full':done?'part':'none'
   b.title=done+' / '+tasks.length
  }
  if(date===selected)b.classList.add('selected')
  if(date===now())b.classList.add('current')
  $('calendar').append(b)
 }
 $('summary').textContent='本月完成 '+finished+' / '+total+' 天'
 const active=state.tasks.filter(t=>t.start<=selected)
 $('day').textContent=(selected===now()?'今天 · ':'')+m+' 月 '+d+' 日　'+active.filter(t=>t.days[selected]?.done).length+'/'+active.length
 $('list').replaceChildren()
 if(!active.length)$('list').textContent='这一天还没有任务，点击「新建任务」开始记录。'
 for(const t of active){
  const row=document.createElement('article')
  const old=t.days[selected]
  const tick=button(old?.done?'✓':'',()=>{
   const next=structuredClone(state)
   next.tasks.find(x=>x.id===t.id).days[selected]={done:!old?.done,time:Math.max(Date.now(),(old?.time||0)+1)}
   save(next)
  })
  tick.className='tick'
  tick.setAttribute('aria-label','完成 '+t.name)
  tick.setAttribute('aria-pressed',!!old?.done)
  const toggle=()=>{focusId=focusId===t.id?null:t.id;render()}
  row.className=(old?.done?'done ':'')+(focusId===t.id?'focused':'')
  row.append(tick,button(t.name,toggle),button(focusId===t.id?'退出筛选':'查看日历 ›',toggle))
  $('list').append(row)
 }
}
for(const [id,delta] of [['prev',-1],['next',1]])$(id).onclick=()=>{
 const [y,m]=selected.split('-').map(Number)
 selected=key(new Date(y,m-1+delta,1))
 if(selected>now())selected=now()
 render()
}
$('today').onclick=()=>{selected=now();render()}
$('scope').onclick=()=>{focusId=null;render()}
$('add').onclick=()=>{
 $('from').textContent='从 '+selected+' 起，每天重复'
 $('name').value=''
 $('create').showModal()
}
$('newTask').onsubmit=e=>{
 e.preventDefault()
 const name=$('name').value.trim()
 if(!name)return
 save({...state,tasks:[...state.tasks,{name,start:selected,id:crypto.randomUUID(),days:{}}]})
 $('create').close()
}
for(const b of document.querySelectorAll('[type=button]'))b.onclick=()=>b.closest('dialog').close()
for(const id of ['url','user'])$(id).value=localStorage[id]||''
$('cloud').onclick=()=>$('settings').showModal()
$('sync').onsubmit=async e=>{
 e.preventDefault()
 const submit=$('sync').querySelector('.primary')
 submit.disabled=true
 $('status').textContent='正在同步…'
 try{
  const dir=new URL($('url').value)
  if(dir.protocol!=='https:'||dir.username||dir.password||dir.search||dir.hash)throw Error('请输入 HTTPS 目录地址')
  localStorage.url=dir.href
  localStorage.user=$('user').value
  const url=dir.href.replace(/\/?$/,'/')+'daysdone-v1.json'
  const auth='Basic '+btoa(String.fromCharCode(...new TextEncoder().encode(localStorage.user+':'+$('pass').value)))
  const next=await sync(state,(method,headers,data)=>{
   const opts={url,method,data,headers:{Authorization:auth,'Content-Type':'text/plain; charset=utf-8',...headers},responseType:'text',disableRedirects:true,connectTimeout:15000,readTimeout:20000}
   return window.dav?window.dav(opts):CapacitorHttp.request(opts)
  })
  save(merge(state,next))
  $('status').textContent='同步成功 · '+new Date().toLocaleString()
 }catch(err){$('status').textContent='同步失败 · '+err.message}
 finally{submit.disabled=false}
}
render()
let lastDay=now()
function checkDate(){
 const today=now()
 if(lastDay===today)return
 if(selected===lastDay)selected=today
 lastDay=today
 render()
}
setInterval(checkDate,30000)
document.addEventListener('visibilitychange',checkDate)
