import {CapacitorHttp} from '@capacitor/core'
import {sync,merge,statistics,deleteTask} from './core.mjs'
const $=id=>document.getElementById(id)
const pad=n=>String(n).padStart(2,'0')
const key=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
const now=()=>key(new Date())
let selected=now(),focusId=null,state=JSON.parse(localStorage.daysdone||'{"version":1,"tasks":[]}')
function save(next){
 try{localStorage.daysdone=JSON.stringify(next)}
 catch{alert('本地保存失败，请检查可用空间');return}
 state=next
 if(focusId&&!state.tasks.some(t=>t.id===focusId))focusId=null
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
if(Capacitor.getPlatform()==='android')document.documentElement.classList.add('android')
let page='home',timer,target
function notify(msg){
 clearTimeout(timer)
 $('toast').textContent=msg
 $('toast').hidden=false
 timer=setTimeout(()=>$('toast').hidden=true,3500)
}
function show(id,reverse=false){
 page=id
 $('home').hidden=id!=='home'
 $('sub').hidden=id==='home'
 for(const p of ['themes','stats','detail','options','prefs','settings'])$(p).hidden=p!==id
 $('title').textContent={themes:'主题',stats:'统计',options:'菜单',prefs:'设置',settings:'连接 WebDAV',detail:selected}[id]||''
 render()
 enter($(id==='home'?'home':'sub'),reverse?-18:18)
 window.scrollTo(0,0)
}
function back(){
 if($('confirmDelete').open)$('confirmDelete').close()
 else if(!$('knownGroups').hidden)closeGroups()
 else if($('create').open)$('create').close()
 else if(page==='home')App.minimizeApp()
 else show(['themes','stats','prefs','settings'].includes(page)?'options':'home',true)
}
if(Capacitor.isNativePlatform())App.addListener('backButton',back)
$('back').onclick=back
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('create').open&&page!=='home')back()
})
$('themeMenu').onclick=()=>show('themes')
const palettes=document.querySelectorAll('[data-palette]')
function applyTheme(name){
 document.documentElement.dataset.theme=name
 for(const option of palettes)option.setAttribute('aria-pressed',option.dataset.palette===name)
}
applyTheme(localStorage.theme||'green')
for(const option of palettes)option.onclick=()=>{
 localStorage.theme=option.dataset.palette
 applyTheme(localStorage.theme)
}
$('statistics').onclick=()=>show('stats')
$('menu').onclick=()=>show('options')
$('connect').onclick=()=>show('settings')
$('preferences').onclick=()=>show('prefs')
for(const el of document.querySelectorAll('select')){
 el.value=localStorage.getItem('pref.'+el.id)||el.value
 el.onchange=()=>localStorage.setItem('pref.'+el.id,el.value)
}
let view=localStorage.taskView==='groups'?'groups':'tasks'
const folded=new Set()
function element(tag,text){
 const el=document.createElement(tag)
 el.textContent=text
 return el
}
function enter(el,x=16){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 if(window.innerWidth<=520)x=Math.sign(x)*10
 el.getAnimations().forEach(a=>a.cancel())
 el.animate([{opacity:.35,transform:'translateX('+x+'px)'},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'})
}
function renderStats(){
 const root=$('stats')
 root.replaceChildren(element('p',state.tasks.length?'按实际记录日期统计。最长空缺只计算两次记录之间的空白天数。':'记下第一件事后，这里会显示任务统计。'))
 for(const t of state.tasks){
  const s=statistics(t)
  const card=document.createElement('section')
  const heading=document.createElement('div')
  heading.className='line'
  heading.append(element('strong',t.name),element('small',t.group?.value||'未分组'))
  card.append(heading)
  const grid=document.createElement('dl')
  for(const [label,value] of [['完成次数',s.count+' 次'],['最长连续',s.longest+' 天'],['最长空缺',s.gap+' 天'],['首次记录',s.first||'—'],['最后记录',s.last||'—']]){
   const cell=document.createElement('div')
   cell.append(element('dt',label),element('dd',value))
   grid.append(cell)
  }
  card.append(grid)
  if(s.longest)card.append(element('p','最长连续日期　'+s.from+(s.from===s.to?'':' 至 '+s.to)))
  root.append(card)
 }
}
for(const id of ['groups','tasks'])$(id).onclick=()=>{
 view=id
 localStorage.taskView=id
 render()
 enter($('list'),id==='groups'?-12:12)
}
function renderTasks(tasks){
 for(const id of ['groups','tasks'])$(id).setAttribute('aria-pressed',view===id)
 const list=$('list')
 list.replaceChildren()
 if(!tasks.length)list.textContent='今天做了什么？记下第一件事吧。'
 const groups=new Map()
 for(const t of tasks){
  const group=t.group?.value||'未分组'
  if(!groups.has(group))groups.set(group,[])
  groups.get(group).push(t)
 }
 function addRow(t){
  const row=document.createElement('article')
  const toggle=()=>{focusId=focusId===t.id?null:t.id;render();enter($('calendar'));window.scrollTo(0,0)}
  if(focusId===t.id)row.className='focused'
  const name=button(t.name,toggle)
  if(view==='tasks'&&t.group?.value)name.append(element('small',t.group.value))
  if(t.note?.value)name.append(element('p',t.note.value))
  row.append(name,button('编辑',()=>openRecord(null,t)),button(focusId===t.id?'全部记录':'查看日历 ›',toggle))
  list.append(row)
 }
 if(view==='tasks')return tasks.forEach(addRow)
 for(const [name,members] of groups){
  const header=button((folded.has(name)?'▸  ':'▾  ')+name+'　'+members.length,()=>{
   if(folded.has(name))folded.delete(name)
   else folded.add(name)
   renderTasks(tasks)
  })
  header.className='groupTitle'
  header.setAttribute('aria-expanded',!folded.has(name))
  list.append(header)
  if(!folded.has(name))members.forEach(addRow)
 }
}
function render(){
 if(page==='stats')return renderStats()
 if(page==='detail'){
  const items=state.tasks.filter(t=>t.days[selected]?.done).sort((a,b)=>b.days[selected].time-a.days[selected].time)
  $('entries').replaceChildren()
  if(!items.length)$('entries').textContent='这天还没有记录。'
  for(const t of items){
   const row=document.createElement('article')
   const label=document.createElement('span')
   label.textContent=t.name
   if(t.note?.value)label.append(element('small',t.note.value))
   if(t.days[selected].note)label.append(element('p',t.days[selected].note))
   row.append(label,button('备注',()=>openRecord(selected,t)),button('撤销记录',()=>{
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
 const [y,m]=selected.split('-').map(Number)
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
 renderTasks(tasks)
}
for(const [id,delta] of [['prev',-1],['next',1]])$(id).onclick=()=>{
 const [y,m]=selected.split('-').map(Number)
 selected=key(new Date(y,m-1+delta,1))
 if(selected>now())selected=now()
 render()
 enter($('calendar'),delta*15)
}
$('today').onclick=()=>{selected=now();render()}
$('scope').onclick=()=>{focusId=null;render()}
let editing,initial
const groupInput=$('group'), groupList=$('knownGroups')
let activeGroup=-1
function closeGroups(){
 groupList.hidden=true
 groupInput.setAttribute('aria-expanded','false')
 groupInput.removeAttribute('aria-activedescendant')
 activeGroup=-1
}
function highlightGroup(index){
 activeGroup=index
 const el=groupList.children[index]
 for(const option of groupList.children)option.classList.toggle('highlight',option===el)
 groupInput.setAttribute('aria-activedescendant',el.id)
 el.scrollIntoView({block:'nearest'})
}
function openGroups(filter=''){
 closeGroups()
 groupList.replaceChildren()
 const names=new Set(state.tasks.map(t=>t.group?.value).filter(Boolean))
 for(const name of ['',...names]){
  if(filter&&!name.toLowerCase().includes(filter.toLowerCase()))continue
  const option=element('div',name||'未分组')
  option.id='group-option-'+groupList.childElementCount
  option.setAttribute('role','option')
  option.setAttribute('aria-selected',name===groupInput.value)
  option.onclick=()=>{
   groupInput.value=name
   closeGroups()
   groupInput.focus()
  }
  groupList.append(option)
 }
 if(!groupList.childElementCount)return
 groupList.hidden=false
 groupInput.setAttribute('aria-expanded','true')
 groupList.scrollIntoView({block:'nearest'})
}
$('toggleGroup').onclick=()=>{
 groupInput.focus()
 if(groupList.hidden)openGroups()
 else closeGroups()
}
groupInput.onclick=()=>openGroups()
groupInput.oninput=()=>openGroups(groupInput.value.trim())
groupInput.onkeydown=e=>{
 if(e.key==='Escape'&&!groupList.hidden){e.preventDefault();closeGroups()}
 if(e.isComposing)return
 if(['ArrowDown','ArrowUp'].includes(e.key)){
  e.preventDefault()
  if(groupList.hidden)openGroups()
  const n=groupList.childElementCount
  highlightGroup(e.key==='ArrowDown'?(activeGroup+1)%n:activeGroup<=0?n-1:activeGroup-1)
 }
 if(e.key==='Enter'&&activeGroup>=0){
  e.preventDefault()
  groupList.children[activeGroup].click()
 }
 if(e.key==='Tab')closeGroups()
}
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('.picker'))closeGroups()
})
$('create').addEventListener('close',closeGroups)
function fillTask(t){
 closeGroups()
 $('group').value=t?.group?.value||''
 $('note').value=t?.note?.value||''
 initial={group:$('group').value,note:$('note').value}
}
function openRecord(date,t=null){
 $('name').setCustomValidity('')
 target=date
 editing=t?.id
 $('deleteTask').hidden=!editing||!!date
 $('from').textContent=t?(date?'编辑当天备注 · '+date:'编辑任务'):'记一件事 · '+date
 $('submitRecord').textContent=t?'保存修改':'保存记录'
 $('name').value=t?.name||''
 $('name').readOnly=!!t
 $('choices').replaceChildren()
 closeGroups()
 $('groupLabel').hidden=$('noteLabel').hidden=!!(date&&t)
 $('dailyLabel').hidden=!date
 $('daily').value=t?.days[date]?.note||''
 fillTask(t)
 if(!t)for(const x of state.tasks.filter(x=>!x.days[date]?.done)){
  const choice=button(x.name,()=>{$('name').value=x.name;fillTask(x);$('daily').focus()})
  choice.type='button'
  $('choices').append(choice)
 }
 $('create').showModal()
 if(t)$(date?'daily':'group').focus()
}
$('name').oninput=()=>{
 const name=$('name').value.trim()
 $('name').setCustomValidity('')
 const t=state.tasks.find(x=>x.name===name)
 if(t||initial.group||initial.note)fillTask(t)
}
$('add').onclick=()=>openRecord(now())
$('record').onclick=()=>openRecord(selected)
$('cancel').onclick=()=>$('create').close()
$('deleteTask').onclick=()=>{
 const t=state.tasks.find(x=>x.id===editing)
 if(!t||target)return
 $('deleteWarning').textContent='将删除「'+t.name+'」及其全部 '+statistics(t).count+' 条记录和备注。'
 $('confirmDelete').showModal()
}
$('keepTask').onclick=()=>$('confirmDelete').close()
$('removeTask').onclick=()=>{
 if(!editing||target)return
 if(save(deleteTask(state,editing))){
  $('confirmDelete').close()
  $('create').close()
  notify('任务已删除')
 }
}
$('newTask').onsubmit=e=>{
 e.preventDefault()
 const name=$('name').value.trim()
 const next=structuredClone(state)
 let t=next.tasks.find(x=>editing?x.id===editing:x.name===name)
 if(editing&&!t){$('create').close();notify('该任务已在其他设备删除');return}
 if(!name||(!editing&&t?.days[target]?.done)){
  $('name').setCustomValidity(name?'这一天已经记录过了，请在日期详情中编辑。':'请输入任务名')
  $('name').reportValidity()
  return
 }
 if(!t){
  t={id:crypto.randomUUID(),name,start:target,days:{}}
  next.tasks.push(t)
 }
 if(!editing||!target)for(const field of ['group','note']){
  const value=$(field).value.trim()
  if(value!==initial[field])t[field]={value,time:Math.max(Date.now(),(t[field]?.time||0)+1)}
 }
 if(target){
  const old=t.days[target]
  if(editing&&!old?.done){$('create').close();notify('记录已撤销');return}
  if(t.start>target)t.start=target
  t.days[target]={done:true,note:$('daily').value.trim(),time:Math.max(Date.now(),(old?.time||0)+1)}
  if(page==='home'){selected=target;focusId=null}
 }
 if(save(next)){
  $('create').close()
  notify((editing?'已更新 · ':'已记录 · ')+name)
 }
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
