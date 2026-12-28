import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import achievements from '../api/achievements.js';import auth from '../api/auth.js';import workspace from '../api/workspace.js';import news from '../api/news.js';
const root=fileURLToPath(new URL('../public/',import.meta.url)),routes={'/api/auth':auth,'/api/workspace':workspace,'/api/news':news,'/api/achievements':achievements};
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml'};
http.createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost');if(routes[url.pathname])return routes[url.pathname](req,res);const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));if(!file.startsWith(root+path.sep)&&!file.startsWith(root))throw Error();if(!['GET','HEAD'].includes(req.method))throw Error();const info=await stat(file);if(!info.isFile())throw Error();res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.setHeader('X-Content-Type-Options','nosniff');res.end(req.method==='HEAD'?undefined:await readFile(file))}catch{res.statusCode=404;res.end('Not found')}}).listen(Number(process.env.PORT||8000),'127.0.0.1',()=>console.log('BECOME running at http://localhost:'+ (process.env.PORT||8000)));
