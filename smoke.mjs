import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdtemp,readFile} from 'node:fs/promises'
import {spawn} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
const dir=await mkdtemp(join(tmpdir(),'daysdone-'))
const exe=process.env.DAYSDONE_TEST_EXE||resolve('src-tauri/target/release/daysdone.exe')
const started=performance.now()
const processApp=spawn(exe,[],{windowsHide:true,env:{...process.env,
 WEBVIEW2_USER_DATA_FOLDER:dir,WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS:'--remote-debugging-port=0'
}})
let browser
try{
 let port
 for(let i=0;i<150&&!port;i++){
  if(processApp.exitCode!==null)throw Error('Tauri exited before starting the test profile')
  await delay(150)
  for(const subdir of ['','EBWebView']){
   try{port=parseInt(await readFile(join(dir,subdir,'DevToolsActivePort'),'utf8'));break}catch{}
  }
 }
 assert.ok(port,'WebView2 test profile unavailable')
 browser=await chromium.connectOverCDP('http://127.0.0.1:'+port)
 const ctx=browser.contexts()[0]
 const w=ctx.pages()[0]||await ctx.waitForEvent('page',{timeout:8000})
 await w.waitForSelector('#calendar button',{timeout:10000})
 console.log('Launch to calendar (including CDP connection):',Math.round(performance.now()-started),'ms')
 assert.ok(await w.evaluate(()=>!!window.__TAURI__))
 assert.ok(await w.evaluate(async()=>{
  const raw=await window.__TAURI__.core.invoke('legacy_data')
  if(!raw)return true
  const data=JSON.parse(raw)
  return localStorage.legacyImported==='1'&&['theme','taskView','pref.marker'].every(k=>!(k in data)||localStorage[k]===data[k])
 }),'legacy settings imported in the isolated profile')
 assert.ok(await w.evaluate(async()=>{
  try{await window.__TAURI__.core.invoke('dav',{opts:{url:'http://invalid.invalid',method:'GET'}})}
  catch(e){return String(e).includes('HTTPS')}
  return false
 }))
 await w.evaluate(()=>{localStorage.clear();localStorage.legacyImported='1'})
 await w.reload()
 w.setDefaultTimeout(5000)
 await w.click('#add')
 await w.fill('#name','临时任务')
 const dialog=w.locator('#create')
 await dialog.click({position:{x:10,y:32}})
 assert.ok(await dialog.isVisible())
 await w.waitForFunction(()=>document.querySelector('#create').getAnimations().length===0)
 assert.ok(await dialog.evaluate(el=>el.classList.contains('task-motion')))
 await dialog.evaluate(el=>{
  el.addEventListener('transitionrun',e=>{
   if(e.target!==el||el.open||e.propertyName!=='opacity'||e.pseudoElement)return
   function sample(){
    const style=getComputedStyle(el)
    if(style.display==='none')return
    if(+style.opacity>0&&+style.opacity<1)window.taskFaded=true
    else requestAnimationFrame(sample)
   }
   sample()
  })
 })
 await w.mouse.click(5,5)
 await dialog.waitFor({state:'hidden'})
 if(await w.evaluate(()=>matchMedia('(prefers-reduced-motion:no-preference)').matches)){
  await w.waitForFunction(()=>window.taskFaded)
 }
 for(const cancel of [()=>w.keyboard.press('Escape'),()=>w.click('#cancel')]){
  await w.click('#add')
  await cancel()
  await dialog.waitFor({state:'hidden'})
 }
 assert.equal(await w.locator('#list article').count(),0)
 await w.click('#add')
 await w.fill('#name','阅读')
 await w.fill('#group','学习')
 await w.fill('#note','睡前看书')
 await w.fill('#daily','第 5 章')
 await w.click('#newTask .primary')
 await w.reload()
 await w.click('#calendar .current.dot')
 assert.match(await w.innerText('#entries span'),/阅读[\s\S]*睡前看书[\s\S]*第 5 章/)
 await w.click('#entries button:first-of-type')
 await w.mouse.click(5,5)
 assert.ok(await dialog.isVisible())
 await w.fill('#daily','第 6 章')
 await w.click('#submitRecord')
 assert.equal(await w.innerText('#entries p'),'第 6 章')
 await w.click('#back')
 await w.click('#groups')
 await w.click('.groupTitle')
 assert.equal(await w.locator('#list article').count(),0)
 await w.click('.groupTitle')
 await w.click('#list article button:nth-child(2)')
 await w.fill('#note','未保存的修改')
 await w.mouse.click(5,5)
 await dialog.waitFor({state:'hidden'})
 await w.click('#list article button:nth-child(2)')
 assert.equal(await w.inputValue('#note'),'睡前看书')
 await w.click('#toggleGroup')
 await w.click('[role=option]:first-child')
 assert.equal(await w.inputValue('#group'),'')
 await w.press('#group','ArrowDown')
 await w.press('#group','ArrowDown')
 await w.press('#group','Enter')
 assert.equal(await w.inputValue('#group'),'学习')
 await w.fill('#group','爱好')
 await w.click('#submitRecord')
 assert.match(await w.innerText('.groupTitle'),/爱好/)
 await w.click('#tasks')
 await w.click('#list article button:last-child')
 assert.match(await w.innerText('#scope'),/阅读/)
 await w.click('#prev')
 await w.click('#calendar button')
 assert.equal(await w.locator('#entries article').count(),0)
 await w.click('#record')
 await w.click('#choices button')
 await w.click('#newTask .primary')
 await w.click('#entries button:last-child')
 await w.click('#back')
 await w.click('#today')
 await w.setViewportSize({width:360,height:760})
 assert.ok(await w.evaluate(()=>document.documentElement.scrollWidth<=360))
 assert.deepEqual(await w.locator('.float').evaluateAll(xs=>xs.map(x=>[x.offsetWidth,x.offsetHeight,x.innerText])),[[46,46,''],[46,46,'']])
 const before=await w.locator('#menu svg').boundingBox()
 await w.hover('#menu')
 await w.waitForFunction(()=>getComputedStyle(document.getElementById('menu')).backgroundColor==='rgb(212, 234, 222)')
 assert.deepEqual(await w.locator('#menu svg').boundingBox(),before)
 await w.mouse.down()
 await w.waitForFunction(()=>getComputedStyle(document.getElementById('menu')).transform.startsWith('matrix(0.985'))
 await w.mouse.up()
 assert.equal(await w.getAttribute('#github','href'),'https://github.com/Zm1924/daysdone')
 await w.click('#themeMenu')
 for(const palette of ['yellow','green','violet','rose','slate','blue']){
  await w.click('[data-palette='+palette+']')
  assert.equal(await w.getAttribute('html','data-theme'),palette)
 }
 await w.click('#back')
 await w.click('#statistics')
 await w.waitForSelector('#stats dd')
 assert.equal(await w.innerText('#stats dd'),'1 次')
 assert.ok(await w.evaluate(()=>document.documentElement.scrollWidth<=360))
 await w.click('#back')
 await w.click('#preferences')
 await w.selectOption('#marker','count')
 await w.selectOption('#week','0')
 await w.reload()
 await w.waitForSelector('.current.count')
 assert.equal(await w.getAttribute('html','data-theme'),'blue')
 await w.click('#add')
 await w.click('#toggleGroup')
 await w.click('[role=option]:last-child')
 assert.equal(await w.inputValue('#group'),'爱好')
 await w.click('#cancel')
 assert.equal(await w.innerText('#calendar small:first-child'),'日')
 await w.click('#list article button:nth-child(2)')
 await w.click('#deleteTask')
 assert.match(await w.innerText('#deleteWarning'),/阅读.*1 条/)
 await w.click('#keepTask')
 assert.equal(await w.locator('#list article').count(),1)
 await w.click('#deleteTask')
 await w.click('#removeTask')
 await w.reload()
 await w.waitForSelector('.current')
 assert.equal(await w.locator('#list article,.current.count').count(),0)
 await w.click('#cloud')
 assert.equal(await w.evaluate(()=>document.querySelector('#cloud svg').getAnimations().length),1)
 await w.waitForSelector('#settings')
 await w.click('#back')
 await w.click('#connect')
 await w.waitForSelector('#url')
 console.log('Windows smoke passed')
}finally{
 await browser?.close()
 if(processApp.exitCode===null)processApp.kill()
}
