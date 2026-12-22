import test from 'node:test'
import assert from 'node:assert/strict'
import {sync} from './core.mjs'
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
