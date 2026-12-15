import {neon} from '@neondatabase/serverless';
import jwt from 'jsonwebtoken';
export const sql=neon(process.env.DATABASE_URL);
export const sign=id=>jwt.sign({id},process.env.JWT_SECRET,{expiresIn:'90d'});
export const uid=req=>{const m=/(?:^|; )t=([^;]+)/.exec(req.headers.cookie||'');if(!m)return null;try{return jwt.verify(m[1],process.env.JWT_SECRET).id}catch{return null}};
export const cookie=(res,v,age)=>res.setHeader('Set-Cookie',`t=${v}; HttpOnly${process.env.NODE_ENV==='production'?'; Secure':''}; SameSite=Lax; Path=/; Max-Age=${age}`);
