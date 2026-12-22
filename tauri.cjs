const {homedir}=require('node:os')
const {delimiter,join}=require('node:path')
const {spawnSync}=require('node:child_process')
const cargo=join(process.env.CARGO_HOME||join(homedir(),'.cargo'),'bin')
const cli=join(__dirname,'node_modules','@tauri-apps','cli','tauri.js')
const result=spawnSync(process.execPath,[cli,...process.argv.slice(2)],{
 stdio:'inherit',env:{...process.env,PATH:process.env.PATH+delimiter+cargo}
})
if(result.error)throw result.error
process.exitCode=result.status??1
