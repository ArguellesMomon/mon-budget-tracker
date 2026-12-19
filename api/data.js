import {sql,uid} from './_db.js';
import {clean} from './_validate.js';
const COLS={transactions:['wallet_id','category_id','kind','amount','note','date'],wallets:['name','icon','theme'],categories:['name','icon','color','kind','budget'],recurring:['wallet_id','category_id','kind','amount','note','freq','next_date','active']};
const next=(d,f)=>{const x=new Date(d+'T00:00:00Z');f==='daily'?x.setUTCDate(x.getUTCDate()+1):f==='weekly'?x.setUTCDate(x.getUTCDate()+7):x.setUTCMonth(x.getUTCMonth()+1);return x.toISOString().slice(0,10)};
const D="to_char(date,'YYYY-MM-DD') as date";
const bad=(res,m,c=400)=>res.status(c).json({error:m});
export default async function handler(req,res){
  const id=uid(req);if(!id)return bad(res,'Signed out',401);
  try{
    if(req.method==='POST'){
      const {t,a,row={}}=req.body||{},now=new Date().toISOString().slice(0,10);
      if(t==='settings'){
        const v=clean('settings',row,now);if(v.error)return bad(res,v.error);
        await sql`update users set allowance=${v.row.allowance},period=${v.row.period},week_start=${v.row.week_start} where id=${id}`;
        return res.json({ok:1});
      }
      const c=COLS[t];if(!c)return bad(res,'Bad request');
      const own=async(tbl,x)=>x==null||(await sql.query(`select 1 from ${tbl} where id=$1 and user_id=$2`,[x,id])).length>0;
      let q;
      if(a==='del'){
        if(t==='wallets'&&(await sql`select 1 from wallets where user_id=${id} and id<>${+row.id}`).length===0)return bad(res,'Keep at least one wallet.');
        q=await sql.query(`delete from ${t} where id=$1 and user_id=$2 returning id`,[row.id,id]);
      }else if(a==='ins'||a==='upd'){
        const v=clean(t,row,now);if(v.error)return bad(res,v.error);
        if(!(await own('wallets',v.row.wallet_id))||!(await own('categories',v.row.category_id)))return bad(res,'Not found',404);
        const write=async cols=>{const vals=cols.map(k=>v.row[k]??null);
          return a==='ins'?sql.query(`insert into ${t}(user_id,${cols.join(',')}) values($1,${cols.map((_,i)=>'$'+(i+2)).join(',')}) returning *`,[id,...vals])
            :sql.query(`update ${t} set ${cols.map((k,i)=>`${k}=$${i+3}`).join(',')} where id=$1 and user_id=$2 returning *`,[row.id,id,...vals])};
        // Until migration-cards.sql is run the theme column does not exist: save everything else and carry on.
        try{q=await write(c)}catch(e){if(t==='wallets'&&/theme/.test(String(e.message)))q=await write(c.filter(k=>k!=='theme'));else throw e}
      }else return bad(res,'Bad request');
      const r=q[0];if(!r)return bad(res,'Not found',404);
      if(r.date instanceof Date)r.date=new Date(r.date.getTime()-r.date.getTimezoneOffset()*6e4).toISOString().slice(0,10);
      if(r.amount!=null)r.amount=+r.amount;
      return res.json(r);
    }
    const today=/^\d{4}-\d{2}-\d{2}$/.test(req.query.today||'')?req.query.today:new Date().toISOString().slice(0,10);
    const due=await sql`select id,wallet_id,category_id,kind,amount::float,note,freq,to_char(next_date,'YYYY-MM-DD') as next_date from recurring where user_id=${id} and active and next_date<=${today}`;
    for(const r of due){
      let d=r.next_date,n=0;
      while(d<=today&&n++<400){
        await sql`insert into transactions(user_id,wallet_id,category_id,kind,amount,note,date) values(${id},${r.wallet_id},${r.category_id},${r.kind},${r.amount},${r.note},${d})`;
        d=next(d,r.freq);
      }
      await sql`update recurring set next_date=${d} where id=${r.id}`;
    }
    if(!(await sql`select 1 from wallets where user_id=${id} limit 1`).length)await sql`insert into wallets(user_id,name,icon) values(${id},'Cash','wallet')`;
    const [[user],wallets,categories,transactions,recurring]=await Promise.all([
      sql`select username,allowance::float,period,week_start from users where id=${id}`,
      sql`select id,name,icon,theme from wallets where user_id=${id} order by id`.catch(()=>sql`select id,name,icon from wallets where user_id=${id} order by id`),
      sql`select id,name,icon,color,kind,budget::float from categories where user_id=${id} order by id`,
      sql.query(`select id,wallet_id,category_id,kind,amount::float,note,${D} from transactions where user_id=$1`,[id]),
      sql.query(`select id,wallet_id,category_id,kind,amount::float,note,freq,active,to_char(next_date,'YYYY-MM-DD') as next_date from recurring where user_id=$1 order by id`,[id])]);
    res.json({user,wallets,categories,transactions,recurring});
  }catch(e){console.error(e);res.status(500).json({error:'Server error. Try again.'})}
}