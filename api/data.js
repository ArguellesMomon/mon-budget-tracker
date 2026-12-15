import {sql,uid} from './_db.js';
const COLS={transactions:['wallet_id','category_id','kind','amount','note','date'],wallets:['name','opening','icon'],categories:['name','icon','color','kind','budget'],recurring:['wallet_id','category_id','kind','amount','note','freq','next_date','active']};
const next=(d,f)=>{const x=new Date(d+'T00:00:00Z');f==='daily'?x.setUTCDate(x.getUTCDate()+1):f==='weekly'?x.setUTCDate(x.getUTCDate()+7):x.setUTCMonth(x.getUTCMonth()+1);return x.toISOString().slice(0,10)};
const D="to_char(date,'YYYY-MM-DD') as date";
export default async function handler(req,res){
  const id=uid(req);if(!id)return res.status(401).json({error:'Signed out'});
  try{
    if(req.method==='POST'){
      const {t,a,row={}}=req.body||{};
      if(t==='settings'){
        const p=['week','month'].includes(row.period)?row.period:'week';
        await sql`update users set allowance=${Math.max(0,+row.allowance||0)},period=${p},week_start=${Math.min(6,Math.max(0,+row.week_start||0))} where id=${id}`;
        return res.json({ok:1});
      }
      const c=COLS[t];if(!c)return res.status(400).json({error:'Bad request'});
      const val=k=>row[k]===''||row[k]===undefined?null:row[k];
      let q;
      if(a==='ins')q=await sql.query(`insert into ${t}(user_id,${c.join(',')}) values($1,${c.map((_,i)=>'$'+(i+2)).join(',')}) returning *`,[id,...c.map(val)]);
      else if(a==='upd')q=await sql.query(`update ${t} set ${c.map((k,i)=>`${k}=$${i+3}`).join(',')} where id=$1 and user_id=$2 returning *`,[row.id,id,...c.map(val)]);
      else if(a==='del')q=await sql.query(`delete from ${t} where id=$1 and user_id=$2 returning id`,[row.id,id]);
      else return res.status(400).json({error:'Bad request'});
      const r=q[0]||{};
      if(r.date)r.date=String(r.date).length>10?new Date(r.date.getTime()-r.date.getTimezoneOffset()*6e4).toISOString().slice(0,10):r.date;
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
    const [[user],wallets,categories,transactions,recurring]=await Promise.all([
      sql`select username,allowance::float,period,week_start from users where id=${id}`,
      sql`select id,name,opening::float,icon from wallets where user_id=${id} order by id`,
      sql`select id,name,icon,color,kind,budget::float from categories where user_id=${id} order by id`,
      sql.query(`select id,wallet_id,category_id,kind,amount::float,note,${D} from transactions where user_id=$1`,[id]),
      sql.query(`select id,wallet_id,category_id,kind,amount::float,note,freq,active,to_char(next_date,'YYYY-MM-DD') as next_date from recurring where user_id=$1 order by id`,[id])]);
    res.json({user,wallets,categories,transactions,recurring});
  }catch(e){console.error(e);res.status(500).json({error:'Server error. Try again.'})}
}
