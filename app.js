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
 return true
}
function button(label,fn){
 const b=document.createElement('button')
 b.textContent=label
 b.onclick=fn
 return b
}
import {App} from '@capacitor/app'
import {Capacitor} from '@capacitor/core'
let page='home',timer,target
function notify(msg){
 clearTimeout(timer)
 $('toast').textContent=msg
 $('toast').hidden=false
 timer=setTimeout(()=>$('toast').hidden=true,3500)
}
function show(id){
 page=id
 $('home').hidden=id!=='home'
 $('sub').hidden=id==='home'
 for(const p of ['detail','options','prefs','settings'])$(p).hidden=p!==id
 $('title').textContent={options:'菜单',prefs:'设置',settings:'连接 WebDAV',detail:selected}[id]||''
 render()
 window.scrollTo(0,0)
}
function back(){
 if($('create').open)$('create').close()
 else if(page==='home')App.minimizeApp()
 else show(['prefs','settings'].includes(page)?'options':'home')
}
if(Capacitor.isNativePlatform())App.addListener('backButton',back)
$('back').onclick=back
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('create').open&&page!=='home')back()
})
$('menu').onclick=()=>show('options')
$('connect').onclick=()=>show('settings')
$('preferences').onclick=()=>show('prefs')
for(const el of document.querySelectorAll('select')){
 el.value=localStorage.getItem('pref.'+el.id)||el.value
 el.onchange=()=>localStorage.setItem('pref.'+el.id,el.value)
}
function render(){
 if(page==='detail'){
  const items=state.tasks.filter(t=>t.days[selected]?.done).sort((a,b)=>b.days[selected].time-a.days[selected].time)
  $('entries').replaceChildren()
  if(!items.length)$('entries').textContent='这天还没有记录。'
  for(const t of items){
   const row=document.createElement('article')
   const label=document.createElement('span')
   label.textContent=t.name
   row.append(label,button('撤销记录',()=>{
    const next=structuredClone(state)
    next.tasks.find(x=>x.id===t.id).days[selected]={done:false,time:Math.max(Date.now(),t.days[selected].time+1)}
    save(next)
   }))
   $('entries').append(row)
  }
  return
 }
 if(page!=='home')return
 const week=Number($('week').value)
 $('next').disabled=selected.slice(0,7)>=now().slice(0,7)
 const [y,m,d]=selected.split('-').map(Number)
 const focus=state.tasks.find(t=>t.id===focusId)
 const start=new Date(y,m-1,1)
 const count=new Date(y,m,0).getDate()
 $('month').textContent=y+' 年 '+m+' 月'
 $('scope').textContent=focus?'‹ 全部记录　/　'+focus.name:'全部记录'
 $('scope').disabled=!focus
 $('calendar').replaceChildren()
 for(const w of week?'一二三四五六日':'日一二三四五六'){
  const el=document.createElement('small')
  el.textContent=w
  $('calendar').append(el)
 }

 for(let i=1;i<=count;i++){
  const date=key(new Date(y,m-1,i))
  const n=(focus?[focus]:state.tasks).filter(t=>t.days[date]?.done).length
  const b=button(i,()=>{selected=date;show('detail')})
  if(i===1)b.style.gridColumnStart=(start.getDay()-week+7)%7+1
  b.disabled=date>now()
  b.setAttribute('aria-label',date+'，'+n+' 条记录')
  if(n&&$('marker').value!=='off'){
   b.dataset.mark=$('marker').value==='dot'?'':n
   b.className=$('marker').value
  }
  if(date===selected)b.classList.add('selected')
  if(date===now())b.classList.add('current')
  $('calendar').append(b)
 }
 const tasks=[...state.tasks]
 const latest=t=>Object.keys(t.days).filter(d=>t.days[d].done).sort().pop()||''
 if($('order').value==='recent')tasks.sort((a,b)=>latest(b).localeCompare(latest(a)))
 if($('order').value==='name')tasks.sort((a,b)=>a.name.localeCompare(b.name,'zh'))
 $('list').replaceChildren()
 if(!tasks.length)$('list').textContent='今天做了什么？记下第一件事吧。'
 for(const t of tasks){
  const row=document.createElement('article')
  const toggle=()=>{focusId=focusId===t.id?null:t.id;render();window.scrollTo(0,0)}
  if(focusId===t.id)row.className='focused'
  row.append(button(t.name,toggle),button(focusId===t.id?'全部记录':'查看日历 ›',toggle))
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
function openRecord(date){
 target=date
 $('from').textContent='记一件事 · '+date
 $('name').value=''
 $('choices').replaceChildren()
 for(const t of state.tasks.filter(t=>!t.days[date]?.done)){
  const choice=button(t.name,()=>{$('name').value=t.name;$('name').focus()})
  choice.type='button'
  $('choices').append(choice)
 }
 $('create').showModal()
}
$('add').onclick=()=>openRecord(now())
$('record').onclick=()=>openRecord(selected)
$('cancel').onclick=()=>$('create').close()
$('newTask').onsubmit=e=>{
 e.preventDefault()
 const name=$('name').value.trim()
 if(!name)return
 const next=structuredClone(state)
 let t=next.tasks.find(x=>x.name===name)
 if(!t){
  t={id:crypto.randomUUID(),name,start:target,days:{}}
  next.tasks.push(t)
 }
 $('create').close()
 const old=t.days[target]
 if(old?.done)return notify('这一天已经记录过了')
 if(t.start>target)t.start=target
 t.days[target]={done:true,time:Math.max(Date.now(),(old?.time||0)+1)}
 if(page==='home'){selected=target;focusId=null}
 if(save(next))notify('已记录 · '+name)
}
for(const id of ['url','user'])$(id).value=localStorage[id]||''
$('cloud').onclick=async()=>{
 const cloud=$('cloud')
 cloud.disabled=true
 const spin=cloud.querySelector('svg').animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{duration:550,easing:'ease-in-out'})
 const ready=$('sync').checkValidity()
 if(ready)$('sync').requestSubmit()
 await spin.finished
 cloud.disabled=false
 if(!ready&&page==='home')show('settings')
}
$('sync').onsubmit=async e=>{
 e.preventDefault()
 const submit=$('sync').querySelector('.primary')
 if(submit.disabled)return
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
  if(!save(merge(state,next)))throw Error('本地保存失败')
  $('status').textContent='同步成功 · '+new Date().toLocaleString()
 }catch(err){$('status').textContent='同步失败 · '+err.message}
 finally{submit.disabled=false;if(page!=='settings')notify($('status').textContent)}
}
render()
let lastDay=now()
function checkDate(){
 const today=now()
 if(lastDay===today)return
 if(page!=='detail'&&selected===lastDay)selected=today
 lastDay=today
 render()
}
setInterval(checkDate,30000)
document.addEventListener('visibilitychange',checkDate)
