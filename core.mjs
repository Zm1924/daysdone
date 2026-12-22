export function merge(local,remote){
 const result=structuredClone(local)
 const date=/^\d{4}-\d{2}-\d{2}$/
 const check=ok=>{if(!ok)throw Error('远端数据格式异常，已停止同步')}
 check(remote?.version===1 && Array.isArray(remote.tasks))
 for(const t of remote.tasks){
  check(/^[a-f0-9-]{36}$/.test(t?.id)&&typeof t.name==='string'&&date.test(t.start)&&t.days&&typeof t.days==='object'&&!Array.isArray(t.days))
  let item=result.tasks.find(x=>x.id===t.id)
  if(!item){
   item={id:t.id,name:t.name,start:t.start,days:{}}
   result.tasks.push(item)
  }
  for(const [day,v] of Object.entries(t.days)){
   check(date.test(day)&&Number.isSafeInteger(v?.time)&&typeof v.done==='boolean')
   const old=item.days[day]
   if(!old||v.time>old.time||(v.time===old.time&&!v.done))item.days[day]=v
  }
 }
 return result
}
export async function sync(local,send){
 for(let i=0;i<3;i++){
  const r=await send('GET',{})
  if(![200,404].includes(r.status))throw Error('读取失败 HTTP '+r.status)
  const fresh=r.status===404
  const next=fresh?local:merge(local,typeof r.data==='string'?JSON.parse(r.data):r.data)
  const tag=Object.entries(r.headers).find(([k])=>k.toLowerCase()==='etag')?.[1]
  if(!fresh&&(!tag||tag.startsWith('W/')))throw Error('服务器未提供强 ETag，已暂停写入')
  const put=await send('PUT',fresh?{'If-None-Match':'*'}:{'If-Match':tag},JSON.stringify(next))
  if([200,201,204].includes(put.status))return next
  if(put.status!==412)throw Error('写入失败 HTTP '+put.status)
 }
 throw Error('另一台设备正在更新，请重试')
}
