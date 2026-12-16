import {defineConfig,loadEnv} from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

// Serves /api/* from the api folder during `npm run dev` (Vercel does this in production)
const api=()=>({name:'local-api',configureServer(server){
  Object.assign(process.env,loadEnv('development',process.cwd(),''));
  server.middlewares.use(async(req,res,next)=>{
    if(!req.url.startsWith('/api/'))return next();
    const url=new URL(req.url,'http://x'),name=url.pathname.slice(5);
    if(!/^[a-z]+$/.test(name))return next();
    const send=(c,o)=>{res.statusCode=c;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(o))};
    try{
      const file=path.resolve(process.cwd(),'api',name+'.js');
      if(!fs.existsSync(file))return send(404,{error:'Missing file: '+file});
      let raw='';for await(const c of req)raw+=c;
      req.body=raw?JSON.parse(raw):{};req.query=Object.fromEntries(url.searchParams);
      res.status=c=>{res.statusCode=c;return res};
      res.json=o=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(o));return res};
      const m=await import(pathToFileURL(file).href+'?v='+fs.statSync(file).mtimeMs);
      await m.default(req,res);
    }catch(e){console.error(e);if(!res.writableEnded)send(500,{error:'Server error. Check the terminal and your .env file.'})}
  });
}});
export default defineConfig({plugins:[react(),api()],server:{host:true}});