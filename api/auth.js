import bcrypt from 'bcryptjs';
import {sql,sign,uid,cookie} from './_db.js';
const CATS=[['Food','utensils','#ff9f0a','expense'],['Transport','bus','#0a84ff','expense'],['School','book-open','#bf5af2','expense'],['Shopping','shopping-bag','#ff375f','expense'],['Bills','receipt','#64d2ff','expense'],['Fun','gamepad-2','#30d158','expense'],['Allowance','wallet','#30d158','income'],['Other','circle-plus','#8e8e93','income']];
export default async function handler(req,res){
  try{
    if(req.method==='GET'){
      const id=uid(req);if(!id)return res.status(401).json({});
      const [u]=await sql`select id,username from users where id=${id}`;
      return u?res.json(u):res.status(401).json({});
    }
    const {action,username,password}=req.body||{};
    if(action==='logout'){cookie(res,'',0);return res.json({ok:1})}
    const name=String(username||'').trim().toLowerCase(),pw=String(password||'');
    if(!/^[a-z0-9_]{3,20}$/.test(name)||pw.length<6)return res.status(400).json({error:'Username: 3-20 letters, numbers or _. Password: 6+ characters.'});
    if(action==='register'){
      const [ex]=await sql`select 1 from users where username=${name}`;
      if(ex)return res.status(409).json({error:'Username is taken.'});
      const [u]=await sql`insert into users(username,hash) values(${name},${await bcrypt.hash(pw,10)}) returning id,username`;
      await sql.transaction([sql`insert into wallets(user_id,name,icon) values(${u.id},'Cash','wallet')`,
        ...CATS.map(c=>sql`insert into categories(user_id,name,icon,color,kind) values(${u.id},${c[0]},${c[1]},${c[2]},${c[3]})`)]);
      cookie(res,sign(u.id),7776000);return res.json(u);
    }
    const [u]=await sql`select id,username,hash from users where username=${name}`;
    if(!u||!(await bcrypt.compare(pw,u.hash)))return res.status(401).json({error:'Wrong username or password.'});
    cookie(res,sign(u.id),7776000);res.json({id:u.id,username:u.username});
  }catch(e){console.error(e);res.status(500).json({error:'Server error. Try again.'})}
}
