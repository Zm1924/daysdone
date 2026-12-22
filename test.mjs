import test from 'node:test'
import assert from 'node:assert/strict'
import {sync,statistics,merge,deleteTask} from './core.mjs'
const day='2026-12-01'
const local={version:1,tasks:[{name:'阅读',id:crypto.randomUUID(),start:day,days:{[day]:{time:1,done:true}}}]}
test('新建远端文件',async()=>{
 await sync(local,async(method,h,data)=>{
  if(method==='GET')return {status:404,headers:{}}
  assert.equal(h['If-None-Match'],'*')
  assert.deepEqual(JSON.parse(data),local)
  return {status:201}
 })
})
test('并发更新后重读，保留其他日期和取消记录',async()=>{
 let writes=0
 const other=structuredClone(local)
 other.tasks[0].days[day]={time:2,done:false}
 other.tasks[0].days['2026-12-02']={time:3,done:true}
 const result=await sync(local,async(method,h)=>{
  if(method==='GET')return {status:200,headers:{ETag:String(writes)},data:writes?other:local}
  assert.equal(h['If-Match'],String(writes))
  return {status:writes++?204:412}
 })
 assert.deepEqual(result,other)
})
test('拒绝覆盖错误文件或无版本标记文件',async()=>{
 for(const data of [{},local])await assert.rejects(sync(local,async()=>({status:200,headers:{},data})))
})
test('跨闰日连续、撤销和空缺',()=>{
 const days=Object.fromEntries(['2024-02-28','2024-02-29','2024-03-01','2024-03-05'].map(d=>[d,{done:true}]))
 days['2024-03-03']={done:false}
 assert.deepEqual(statistics({days}),{first:'2024-02-28',last:'2024-03-05',count:4,longest:3,from:'2024-02-28',to:'2024-03-01',gap:3})
 assert.equal(statistics({days:{}}).longest,0)
 assert.equal(statistics(local.tasks[0]).gap,0)
})
test('分组、任务备注和当天备注独立合并，允许清空',()=>{
 const a=structuredClone(local), b=structuredClone(local)
 a.tasks[0].group={time:2,value:'学习'}
 b.tasks[0].note={time:3,value:'睡前'}
 b.tasks[0].days[day]={time:4,done:true,note:'第 5 章'}
 const merged=merge(a,b)
 assert.deepEqual(merged,merge(b,a))
 assert.equal(merged.tasks[0].group.value,'学习')
 assert.equal(merged.tasks[0].note.value,'睡前')
 assert.equal(merged.tasks[0].days[day].note,'第 5 章')
 a.tasks[0].group={time:5,value:''}
 assert.equal(merge(merged,a).tasks[0].group.value,'')
})
test('删除双向同步，旧副本不能恢复已删除任务，同名新任务保留',async()=>{
 const removed=deleteTask(local,local.tasks[0].id)
 assert.deepEqual(merge(local,removed),removed)
 assert.deepEqual(merge(removed,local),removed)
 const again=structuredClone(local)
 again.tasks[0].id=crypto.randomUUID()
 assert.deepEqual(merge(removed,again).tasks,again.tasks)
 assert.throws(()=>merge(local,{...removed,deletedIds:['bad']}))
 await sync(removed,async(method,h,data)=>{
  if(method==='GET')return {status:200,data:local,headers:{etag:'"1"'}}
  assert.deepEqual(JSON.parse(data),removed)
  return {status:204}
 })
})
test('新增主题主要文字对比度至少为 4.5:1',async()=>{
 const css=await (await import('node:fs/promises')).readFile('www/style.css','utf8')
 for(const theme of ['violet','rose','slate']){
  const block=css.split('[data-theme='+theme+']{')[1].split('}')[0]
  const colors=Object.fromEntries([...block.matchAll(/--(\w+):#([a-f0-9]{6})/g)].map(([,name,hex])=>{
   const [r,g,b]=hex.match(/../g).map(c=>parseInt(c,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
   return [name,.2126*r+.7152*g+.0722*b+.05]
  }))
  for(const pair of ['ink bg','ink surface','text soft','muted surface','muted bg','on accent','on deep','text hover','text press']){
   const [a,b]=pair.split(' ').map(k=>colors[k])
   assert.ok(Math.max(a,b)/Math.min(a,b)>=4.5,theme+' '+pair)
  }
 }
})
