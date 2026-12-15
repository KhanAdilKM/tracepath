// The curriculum also works as a file. This optional server gives it a stable local origin.
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const {spawn} = require('node:child_process')
const port = 4178
const address = 'http://localhost:' + port
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.woff2':'font/woff2','.png':'image/png','.txt':'text/plain; charset=utf-8'}
const files = new Map()
for(const folder of ['', 'assets']){
  for(const name of fs.readdirSync(path.join(__dirname,folder))){
    const type=types[path.extname(name)]
    if(type)files.set('/'+(folder ? folder+'/' : '')+name, {type,file:path.join(__dirname,folder,name)})
  }
}
const server = http.createServer((req,res)=>{
  const url=req.url.split('?')[0]
  const item=files.get(url==='/'?'/index.html':url)
  if(!['localhost:'+port,'127.0.0.1:'+port].includes(req.headers.host)||!item||!['GET','HEAD'].includes(req.method)){
    res.writeHead(404)
    return res.end()
  }
  fs.readFile(item.file,(err,bytes)=>{
    if(err){res.writeHead(404);return res.end()}
    res.writeHead(200,{'Content-Type':item.type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','X-Tracepath':'local'})
    res.end(bytes)
  })
})
function openBrowser(){
  if (!process.argv.includes('--open'))return
  const tool=process.platform==='win32'?'explorer.exe':process.platform==='darwin'?'open':'xdg-open'
  spawn(tool,[address],{stdio:'ignore',windowsHide:true}).on('error',()=>console.log('Open '+address+' in your browser.')).unref()
}
server.on('error',error=>{
  if(error.code!=='EADDRINUSE')throw error
  const req=http.get(address,{timeout:2000},res=>{
    res.resume()
    if(res.headers['x-tracepath']==='local'){console.log('Already running at '+address);openBrowser()}
    else console.error('Port '+port+' is busy. You can open index.html directly.')
  })
  req.on('timeout',()=>req.destroy())
  req.on('error',()=>console.error('Port unavailable. You can open index.html directly.'))
})
server.listen(port,'127.0.0.1',()=>{
  console.log('Tracepath is running at '+address+'\nPress Ctrl+C to stop the server.')
  openBrowser()
})
