import {defineConfig,loadEnv} from 'vite';
import react from '@vitejs/plugin-react';

// Serves /api/* from the api folder during `npm run dev` (Vercel does this in production)
const api=()=>({name:'local-api',configureServer(server){
  Object.assign(process.env,loadEnv('development',process.cwd(),''));
  server.middlewares.use(async(req,res,next)=>{
    if(!req.url.startsWith('/api/'))return next();
    const url=new URL(req.url,'http://x'),name=url.pathname.slice(5);
    if(!/^[a-z]+$/.test(name)||name==='_db')return next();
    try{
      let raw='';for await(const c of req)raw+=c;
      req.body=raw?JSON.parse(raw):{};req.query=Object.fromEntries(url.searchParams);
      res.status=c=>{res.statusCode=c;return res};
      res.json=o=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(o));return res};
      const m=await server.ssrLoadModule(`/api/${name}.js`);
      await m.default(req,res);
    }catch(e){console.error(e);res.statusCode=500;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({error:'Server error. Check the terminal and your .env file.'}))}
  });
}});
export default defineConfig({plugins:[react(),api()],server:{host:true}});
