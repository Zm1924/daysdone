export function statistics(task){
 const dates=Object.keys(task.days).filter(d=>task.days[d].done).sort()
 let streak=0,longest=0,gap=0,from='',to='',previous
 for(const [i,date] of dates.entries()){
  const day=Date.parse(date+'T00:00:00Z')/86400000
  const distance=day-previous
  gap=Math.max(gap,previous===undefined?0:distance-1)
  streak=distance===1?streak+1:1
  if(streak>longest){
   longest=streak
   from=dates[i-streak+1]
   to=date
  }
  previous=day
 }
 return {count:dates.length,first:dates[0],last:dates.at(-1),longest,from,to,gap}
}

export function deleteTask(state,id){
 if(!state.tasks.some(t=>t.id===id))return state
 return {...state,tasks:state.tasks.filter(t=>t.id!==id),deletedIds:[...(state.deletedIds||[]),id]}
}

export function merge(local,remote){
 const result=structuredClone(local)
 const date=/^\d{4}-\d{2}-\d{2}$/
 const check=ok=>{if(!ok)throw Error('远端数据格式异常，已停止同步')}
 check(remote?.version===1 && Array.isArray(remote.tasks))
 // Deletion wins over stale edits. Recreating a name generates a new ID.
 check(remote.deletedIds===undefined||Array.isArray(remote.deletedIds))
 const deleted=new Set([...(local.deletedIds||[]),...(remote.deletedIds||[])])
 for(const id of deleted)check(typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id))
 if(deleted.size){
  result.deletedIds=[...deleted].sort()
  result.tasks=result.tasks.filter(t=>!deleted.has(t.id))
 }
 for(const t of remote.tasks){
  if(deleted.has(t?.id))continue
  check(/^[a-f0-9-]{36}$/.test(t?.id)&&typeof t.name==='string'&&date.test(t.start)&&t.days&&typeof t.days==='object'&&!Array.isArray(t.days))
  let item=result.tasks.find(x=>x.id===t.id)
  if(!item){
   item={id:t.id,name:t.name,start:t.start,days:{}}
   result.tasks.push(item)
  }
  if(t.start<item.start)item.start=t.start
  for(const field of ['group','note']){
   if(t[field]===undefined)continue
   const value=t[field],old=item[field]
   check(Number.isSafeInteger(value?.time)&&typeof value.value==='string')
   if(!old||value.time>old.time||(value.time===old.time&&value.value>old.value))item[field]=value
  }
  for(const [day,v] of Object.entries(t.days)){
   check(date.test(day)&&Number.isSafeInteger(v?.time)&&typeof v.done==='boolean')
   check(v.note===undefined||typeof v.note==='string')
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
