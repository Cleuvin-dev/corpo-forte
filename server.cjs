const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const files = new Map([
  ['/','text/html'], ['/index.html','text/html'], ['/app.js','text/javascript'],
  ['/plano.js','text/javascript'], ['/sw.js','text/javascript'], ['/style.css','text/css'], ['/sync.js','text/javascript'],
  ['/manifest.webmanifest','application/manifest+json'], ['/icons/icon-192.png','image/png'],
  ['/icons/icon-512.png','image/png']
]);
const port = Number(process.argv[2] || 8080);
http.createServer(async (request,response)=>{
  const pathname = new URL(request.url,'http://localhost').pathname;
  const type = files.get(pathname);
  if (!type || !['GET','HEAD'].includes(request.method)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const content = await fs.readFile(path.join(__dirname,pathname==='/'?'index.html':pathname.slice(1)));
    response.writeHead(200,{'Content-Type':type==='image/png'?type:type+'; charset=utf-8'});
    response.end(request.method==='HEAD'?undefined:content);
  } catch {
    response.writeHead(500).end();
  }
}).listen(port,'127.0.0.1',()=>console.log('Corpo Forte disponível em http://localhost:'+port));
