export const THEMES=['orange','royal','navy','green','black','pink','purple','teal'];
const LIM=9999999.99,DT=/^\d{4}-\d{2}-\d{2}$/;
const amt=(v,min)=>{const n=Number(v);return v!==''&&v!=null&&Number.isFinite(n)&&n>=min&&n<=LIM?Math.round(n*100)/100:null};
const date=s=>{if(typeof s!=='string'||!DT.test(s))return false;const t=Date.parse(s+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s&&s>='2000-01-01'&&s<='2100-12-31'};
const text=(v,max,min=0)=>{const s=String(v??'').trim();return s.length>=min&&s.length<=max?s:null};
const id=v=>Number.isInteger(+v)&&+v>0?+v:null;
const err=error=>({error});
const plus1=t=>new Date(Date.parse(t+'T00:00:00Z')+864e5).toISOString().slice(0,10);
export function clean(t,r,today){
  if(t==='settings'){
    const a=r.allowance===''||r.allowance==null?0:amt(r.allowance,0);
    if(a==null)return err('Allowance must be between 0 and 9,999,999.99.');
    if(!['week','month'].includes(r.period))return err('Cycle must be weekly or monthly.');
    if(!Number.isInteger(+r.week_start)||+r.week_start<0||+r.week_start>6)return err('Invalid week start.');
    return{row:{allowance:a,period:r.period,week_start:+r.week_start}};
  }
  if(t==='wallets'){
    const name=text(r.name,24,1);if(!name)return err('Wallet name must be 1-24 characters.');
    const theme=r.theme==null||r.theme===''?'auto':r.theme;
    if(theme!=='auto'&&!THEMES.includes(theme))return err('Invalid card color.');
    return{row:{name,icon:text(r.icon,20,1)||'wallet',theme}};
  }
  if(t==='categories'){
    const name=text(r.name,24,1);if(!name)return err('Category name must be 1-24 characters.');
    if(!/^#[0-9a-f]{6}$/i.test(r.color||''))return err('Invalid color.');
    const b=r.budget===''||r.budget==null||+r.budget===0?null:amt(r.budget,0.01);
    if(r.budget!==''&&r.budget!=null&&+r.budget!==0&&b==null)return err('Budget must be between 0.01 and 9,999,999.99.');
    return{row:{name,icon:text(r.icon,20,1)||'tag',color:r.color,kind:'expense',budget:b}};
  }
  if(t==='transactions'||t==='recurring'){
    const kinds=t==='transactions'?['expense','income','aside','transfer']:['expense','income'];
    if(!kinds.includes(r.kind))return err('Invalid type.');
    const a=amt(r.amount,0.01);if(a==null)return err('Amount must be between 0.01 and 9,999,999.99.');
    const w=id(r.wallet_id);if(!w)return err('Pick a wallet.');
    const note=text(r.note,80);if(note==null)return err('Note is too long (80 max).');
    const c=r.kind!=='expense'?null:r.category_id==null||r.category_id===''?null:id(r.category_id);
    if(r.kind==='expense'&&r.category_id!=null&&r.category_id!==''&&!c)return err('Invalid category.');
    const row={wallet_id:w,category_id:c,kind:r.kind,amount:a,note};
    if(t==='transactions'){
      if(r.kind==='transfer'){
        const to=id(r.to_wallet_id);if(!to)return err('Choose where the money goes.');
        if(to===w)return err('Choose two different wallets.');
        const fee=r.fee==null||r.fee===''||+r.fee===0?0:amt(r.fee,0.01);if(fee==null)return err('Fee must be between 0.01 and 9,999,999.99.');
        row.to_wallet_id=to;row.fee=fee;
      }else row.to_wallet_id=null;
      if(!date(r.date))return err('Enter a valid date.');
      if(r.date>plus1(today))return err('Date cannot be in the future.');
      row.date=r.date;
    }else{
      if(!['daily','weekly','monthly'].includes(r.freq))return err('Invalid repeat option.');
      if(!date(r.next_date))return err('Enter a valid next date.');
      row.freq=r.freq;row.next_date=r.next_date;row.active=r.active!==false;
    }
    return{row};
  }
  return err('Bad request.');
}