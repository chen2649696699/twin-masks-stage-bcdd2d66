// Offline static host. No packages, no file writes, no network bind beyond loopback.
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { readFile,realpath } from 'node:fs/promises'
import { fileURLToPath,pathToFileURL } from 'node:url'
import { extname,resolve,sep } from 'node:path'

const root=fileURLToPath(new URL('./',import.meta.url))
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript',
  '.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'}
export async function listen(port=0,starter=false,receive=null) {
  const base=await realpath(root)
  const server=createServer(async (req,res)=>{
    const fail=(status=404)=>{ res.writeHead(status);res.end() }
    if(!['GET','HEAD'].includes(req.method)) return fail(405)
    try {
      const url=new URL(req.url,'http://127.0.0.1')
      let path=decodeURIComponent(url.pathname)
      if (receive && path==='/tests/finished' && req.url.length<4096) {
        const report=url.searchParams.get('report')||''
        res.writeHead(204);res.end();receive(report);return
      }
      if(path==='/') {
        res.writeHead(302,{Location:starter?'/starter/':'/final/'});res.end();return
      }
      if(path.endsWith('/')) path+='index.html'
      const [folder,...parts]=path.slice(1).split('/')
      if (!['art','vendor','starter',...(starter?[]:['final','tests','fixtures','evidence'])].includes(folder) ||
          !parts.length || !parts.every(s=>/^[0-9A-Za-z_-][0-9A-Za-z._-]*$/.test(s))) return fail()
      const file=await realpath(resolve(base,folder,...parts))
      const type=types[extname(file)]
      if (!file.startsWith(base+sep+folder+sep) || !type) return fail()
      const data=await readFile(file)
      res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Content-Length':data.length,
        'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
        'Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'"})
      res.end(req.method==='HEAD'?undefined:data)
    } catch {fail()}
  })
  await new Promise((yes,no)=>{server.once('error',no);server.listen(port,'127.0.0.1',yes)})
  return {origin:'http://127.0.0.1:'+server.address().port,close:()=>new Promise(yes=>{server.close(yes);server.closeAllConnections()})}
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const args=process.argv.slice(2),starter=args.includes('--starter')||!existsSync(new URL('./final/index.html',import.meta.url))
  const port=Number(args.find(s=>s.startsWith('--port='))?.slice(7)??'6093')
  if(!Number.isInteger(port)||port<0||port>65535) throw Error('use --port=6093 or --port=0')
  const host=await listen(port,starter)
  console.log((starter?'起始工程  ':'参考成品  ')+host.origin+(starter?'/starter/':'/final/'))
  if(!starter) console.log('起始工程  '+host.origin+'/starter/')
  console.log('按 Ctrl+C 关闭本地服务')
}
