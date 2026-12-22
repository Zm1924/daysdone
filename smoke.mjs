import {_electron} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdtemp} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const dir=await mkdtemp(join(tmpdir(),'daysdone-'))
const app=await _electron.launch({args:['.', '--user-data-dir='+dir,'--disable-gpu'],timeout:15000})
try{
 const w=await app.firstWindow()
 w.setDefaultTimeout(5000)
 await w.click('#add')
 await w.fill('#name','阅读')
 await w.click('#newTask .primary')
 await w.click('.tick')
 await w.reload()
 await w.waitForSelector('.done')
 await w.click('article button:last-child')
 assert.match(await w.innerText('#scope'),/阅读/)
 await w.click('#prev')
 await w.click('#today')
 await w.setViewportSize({width:360,height:760})
 assert.ok(await w.evaluate(()=>document.documentElement.scrollWidth<=360))
 await w.click('.tick')
 assert.equal(await w.locator('.done').count(),0)
 console.log('Windows smoke passed')
}finally{await app.close()}
