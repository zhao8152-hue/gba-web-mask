import './build.mjs';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';

const port=Number(process.argv[2]||8996);
const pages=new Set(['index.html','gba-mask.js','demo/demo.js','demo/scenes.js',
  'examples/starter.html','tests/browser.html']);
createServer(async(req,res)=>{
  const path=req.url.split('?')[0].slice(1)||'index.html';
  if(!pages.has(path)){res.writeHead(404).end();return;}
  try{
    const file=await readFile(path);
    res.writeHead(200,{'Content-Type':(path.endsWith('.html')?'text/html':'text/javascript')+'; charset=utf-8','Cache-Control':'no-store'});
    res.end(file);
  }catch{res.writeHead(404).end();}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port));
