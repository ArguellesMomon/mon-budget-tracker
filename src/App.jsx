import {useState,useEffect,useMemo,useRef,useCallback} from 'react';
import {Utensils,Bus,BookOpen,ShoppingBag,Receipt,Gamepad2,Wallet,CirclePlus,HeartPulse,House,Gift,Coffee,Car,Shirt,Smartphone,PiggyBank,Tag,Plus,X,Search,ChevronLeft,ChevronRight,Eye,EyeOff,Sun,Moon,LogOut,PieChart,List,Settings,Repeat,Trash2,Loader2,TrendingDown,CalendarDays,Gauge,Palette,Banknote} from 'lucide-react';

const IC={utensils:Utensils,bus:Bus,'book-open':BookOpen,'shopping-bag':ShoppingBag,receipt:Receipt,'gamepad-2':Gamepad2,wallet:Wallet,'circle-plus':CirclePlus,'heart-pulse':HeartPulse,house:House,gift:Gift,coffee:Coffee,car:Car,shirt:Shirt,smartphone:Smartphone,'piggy-bank':PiggyBank,tag:Tag};
const Ic=({n,size=20})=>{const C=IC[n]||Tag;return <C size={size} strokeWidth={2}/>};
const COLORS=['#ff9f0a','#0a84ff','#bf5af2','#ff375f','#30d158','#64d2ff','#ffd60a','#8e8e93'];

const api=async(url,body)=>{const r=await fetch(url,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:undefined,body:body&&JSON.stringify(body),credentials:'same-origin'});const j=await r.json().catch(()=>null);if(!j)throw Object.assign(new Error('API not reachable. Run with "vercel dev" (not "vite") or use the deployed site.'),{status:r.status===200?0:r.status});if(!r.ok)throw Object.assign(new Error(j.error||'Request failed'),{status:r.status});return j};

const p2=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const pd=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const TODAY=()=>ymd(new Date());
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
const rng=(k,ref,ws)=>{const d=pd(ref);
  if(k==='day')return[ref,ref];
  if(k==='week'){const f=addD(ref,-((d.getDay()-ws+7)%7));return[f,addD(f,6)]}
  if(k==='month')return[ymd(new Date(d.getFullYear(),d.getMonth(),1)),ymd(new Date(d.getFullYear(),d.getMonth()+1,0))];
  if(k==='year')return[`${d.getFullYear()}-01-01`,`${d.getFullYear()}-12-31`];
  return['0000-01-01','9999-12-31']};
const shift=(k,ref,n)=>{const d=pd(ref);
  if(k==='day')return addD(ref,n);if(k==='week')return addD(ref,7*n);
  if(k==='month')return ymd(new Date(d.getFullYear(),d.getMonth()+n,1));
  if(k==='year')return ymd(new Date(d.getFullYear()+n,0,1));return ref};
const nDays=(a,b)=>Math.max(1,Math.round((pd(b)-pd(a))/864e5)+1);
const fd=(s,o={month:'short',day:'numeric'})=>pd(s).toLocaleDateString('en-PH',o);
const label=(k,f,t,ref)=>k==='day'?(ref===TODAY()?'Today':fd(f,{weekday:'short',month:'short',day:'numeric'})):k==='week'?`${fd(f)} – ${fd(t)}`:k==='month'?fd(f,{month:'long',year:'numeric'}):k==='year'?f.slice(0,4):'All time';
const dayName=s=>s===TODAY()?'Today':s===addD(TODAY(),-1)?'Yesterday':fd(s,{weekday:'short',month:'short',day:'numeric'});
const nf=new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP',minimumFractionDigits:0,maximumFractionDigits:2});
const peso=n=>nf.format(n);
const cf=new Intl.NumberFormat('en-PH',{notation:'compact',maximumFractionDigits:1});
const sum=a=>a.reduce((s,x)=>s+x.amount,0);
const group=a=>{const m=[];a.forEach(x=>{const g=m[m.length-1];g&&g[0]===x.date?g[1].push(x):m.push([x.date,[x]])});return m};

/* viewport: only track visualViewport while a field is focused (avoids the iOS 26 offset bug after the keyboard closes) */
function useViewport(){
  useEffect(()=>{
    const r=document.getElementById('root'),vv=window.visualViewport;
    const field=()=>/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName);
    const sync=()=>{const k=field();r.classList.toggle('kb',k);
      if(k&&vv){r.style.height=vv.height+'px';r.style.top=vv.offsetTop+'px'}else{r.style.height='';r.style.top=''}};
    const out=()=>setTimeout(()=>{sync();if(!field())window.scrollTo(0,0)},60);
    addEventListener('focusin',sync);addEventListener('focusout',out);
    vv?.addEventListener('resize',sync);vv?.addEventListener('scroll',sync);
    return()=>{removeEventListener('focusin',sync);removeEventListener('focusout',out);vv?.removeEventListener('resize',sync);vv?.removeEventListener('scroll',sync)};
  },[]);
}

export default function App(){
  const [user,setUser]=useState(undefined);
  const [theme,setTheme]=useState(()=>{try{return localStorage.theme||'auto'}catch{return'auto'}});
  useViewport();
  useEffect(()=>{api('/api/auth').then(u=>setUser(u&&u.id?u:null)).catch(()=>setUser(null))},[]);
  useEffect(()=>{
    const mq=matchMedia('(prefers-color-scheme: dark)');
    const ap=()=>{const d=theme==='dark'||theme==='auto'&&mq.matches;document.documentElement.dataset.theme=d?'dark':'light';document.getElementById('tc').content=d?'#000000':'#f2f2f7'};
    ap();try{localStorage.theme=theme}catch{}
    mq.addEventListener('change',ap);return()=>mq.removeEventListener('change',ap)},[theme]);
  if(user===undefined)return <div className="login"><Loader2 className="spin" style={{margin:'auto',color:'var(--mut)'}}/></div>;
  if(!user)return <Login onIn={setUser}/>;
  return <Main key={user.id} onOut={()=>setUser(null)} theme={theme} setTheme={setTheme}/>;
}

function Login({onIn}){
  const [mode,setMode]=useState('login'),[u,setU]=useState(''),[p,setP]=useState(''),[show,setShow]=useState(false),[err,setErr]=useState(''),[busy,setBusy]=useState(false);
  const reg=mode==='register';
  const go=async e=>{e.preventDefault();setErr('');setBusy(true);
    try{onIn(await api('/api/auth',{action:mode,username:u,password:p}))}catch(x){setErr(x.message);setBusy(false)}};
  return <div className="login"><form onSubmit={go}>
    <div className="logo"><Wallet size={32}/></div>
    <div className="seg"><button type="button" className={!reg?'on':''} onClick={()=>{setMode('login');setErr('')}}>Sign in</button><button type="button" className={reg?'on':''} onClick={()=>{setMode('register');setErr('')}}>Create account</button></div>
    <input className="inp" placeholder="Username" value={u} onChange={e=>setU(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" required/>
    <div className="pw"><input className="inp" placeholder="Password" type={show?'text':'password'} value={p} onChange={e=>setP(e.target.value)} autoComplete={reg?'new-password':'current-password'} enterKeyHint="go" required/>
      <button type="button" className="ib" aria-label="Toggle password" onClick={()=>setShow(!show)}>{show?<EyeOff size={20}/>:<Eye size={20}/>}</button></div>
    {err&&<div className="err" role="alert">{err}</div>}
    <button className="btn" disabled={busy||!u||!p}>{busy?<Loader2 className="spin" size={20}/>:reg?'Create account':'Sign in'}</button>
  </form></div>;
}

function Main({onOut,theme,setTheme}){
  const [D,setD]=useState(null),[tab,setTab]=useState('home'),[sh,setSh]=useState(null),[err,setErr]=useState('');
  const load=useCallback(()=>api('/api/data?today='+TODAY()).then(setD).catch(e=>e.status===401?onOut():setErr(e.message)),[]);
  useEffect(()=>{load()},[]);
  const op=async(t,a,row)=>{const r=await api('/api/data',{t,a,row});
    if(t==='transactions')setD(d=>({...d,transactions:a==='ins'?[...d.transactions,r]:a==='upd'?d.transactions.map(x=>x.id===r.id?r:x):d.transactions.filter(x=>x.id!==row.id)}));
    else await load()};
  const logout=async()=>{await api('/api/auth',{action:'logout'}).catch(()=>{});onOut()};
  const S=useMemo(()=>D&&{...D,transactions:[...D.transactions].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id),cm:Object.fromEntries(D.categories.map(c=>[c.id,c])),wm:Object.fromEntries(D.wallets.map(w=>[w.id,w]))},[D]);
  if(!S)return <div className="login">{err?<div className="err" style={{margin:'auto'}}>{err}</div>:<Loader2 className="spin" style={{margin:'auto',color:'var(--mut)'}}/>}</div>;
  const open=(type,row)=>setSh({type,row});
  const tabs=[['home','Home',House],['activity','Activity',List],null,['insights','Insights',PieChart],['settings','Settings',Settings]];
  return <>
    {tab==='home'&&<Home S={S} open={open} go={setTab}/>}
    {tab==='activity'&&<Activity S={S} open={open}/>}
    {tab==='insights'&&<Insights S={S}/>}
    {tab==='settings'&&<SettingsTab S={S} open={open} op={op} theme={theme} setTheme={setTheme} logout={logout}/>}
    <nav className="tabs">{tabs.map((t)=>t?<button key={t[0]} className={'tab'+(tab===t[0]?' on':'')} onClick={()=>setTab(t[0])} aria-label={t[1]}>{(I=>I&&<I size={24}/>)(t[2])}{t[1]}</button>:<button key="add" className="add" onClick={()=>open('tx')} aria-label="Add transaction"><Plus size={28}/></button>)}</nav>
    {sh&&<SheetFor sh={sh} S={S} op={op} close={()=>setSh(null)}/>}
  </>;
}

function Row({x,S,onClick}){
  const c=S.cm[x.category_id],inc=x.kind==='income';
  return <button className="row" onClick={onClick}>
    <span className="bub" style={{background:(c?.color||'#8e8e93')+'26',color:c?.color||'#8e8e93'}}><Ic n={c?.icon}/></span>
    <span className="grow"><b style={{fontWeight:500}}>{x.note||c?.name||'Uncategorized'}</b><span className="lbl">{[x.note&&c?.name,S.wm[x.wallet_id]?.name].filter(Boolean).join(' · ')}</span></span>
    <span className={'amt '+(inc?'inc':'')}>{inc?'+':'−'}{peso(x.amount)}</span></button>;
}
const Groups=({list,S,open})=>group(list).map(([d,a])=><div key={d}><div className="day">{dayName(d)}</div><div className="card" style={{padding:'0 14px'}}>{a.map(x=><Row key={x.id} x={x} S={S} onClick={()=>open('tx',x)}/>)}</div></div>);
const Empty=({icon:I,text})=><div className="empty"><I size={32}/>{text}</div>;
const Nav=({label,onPrev,onNext,nextOff})=><div style={{display:'flex',alignItems:'center',gap:6}}><button className="ib" onClick={onPrev} aria-label="Previous"><ChevronLeft size={20}/></button><span style={{fontWeight:600,minWidth:0,textAlign:'center'}}>{label}</span><button className="ib" onClick={onNext} disabled={nextOff} style={nextOff?{opacity:.35}:null} aria-label="Next"><ChevronRight size={20}/></button></div>;

function Home({S,open,go}){
  const {user,transactions:T,categories:C,wallets:W}=S,per=user.period,[off,setOff]=useState(0);
  const ref=shift(per,TODAY(),off),[f,t]=rng(per,ref,user.week_start),td=TODAY(),cur=off===0;
  const P=T.filter(x=>x.date>=f&&x.date<=t),E=P.filter(x=>x.kind==='expense');
  const spent=sum(E),al=user.allowance,left=al-spent,pct=al?Math.min(spent/al,1):0;
  const col=!al?'var(--mut)':spent>al?'var(--bad)':pct>.8?'var(--warn)':'var(--ok)';
  const dl=cur?nDays(td,t):0,perDay=cur&&left>0&&dl?left/dl:0;
  const today=sum(T.filter(x=>x.date===td&&x.kind==='expense')),avg=spent/nDays(f,cur?td:t);
  const R=2*Math.PI*46;
  const bud=C.filter(c=>c.kind==='expense'&&c.budget>0);
  return <div className="scr"><div className="col">
    <div className="top"><h1>{label(per,f,t,ref)}</h1><Nav label="" onPrev={()=>setOff(off-1)} onNext={()=>setOff(off+1)} nextOff={cur}/></div>
    <div className="card hero"><div><div className="lbl">{left<0?'Over budget':'Remaining'}</div><div className="big" style={{color:left<0?'var(--bad)':undefined}}>{peso(Math.abs(left))}</div>
      <button className="lbl" style={{padding:'4px 0'}} onClick={()=>go('settings')}>{al?`${peso(spent)} of ${peso(al)}`:'Set your allowance'}</button></div>
      <svg className="ring" width="92" height="92" viewBox="0 0 100 100"><circle className="tr" cx="50" cy="50" r="46"/><circle className="pr" cx="50" cy="50" r="46" stroke={col} strokeDasharray={R} strokeDashoffset={R*(1-pct)}/></svg></div>
    <div className="grid">
      <div className="kpi"><Gauge size={18}/><span className="lbl">Per day left</span><b>{cur?peso(Math.round(perDay)):'–'}</b></div>
      <div className="kpi"><CalendarDays size={18}/><span className="lbl">Today</span><b>{peso(today)}</b></div>
      <div className="kpi"><TrendingDown size={18}/><span className="lbl">Daily avg</span><b>{peso(Math.round(avg))}</b></div></div>
    {bud.length>0&&<><div className="sec"><b>Budgets</b></div><div className="card" style={{display:'flex',flexDirection:'column',gap:14}}>{bud.map(c=>{const s=sum(E.filter(x=>x.category_id===c.id)),r=s/c.budget;
      return <div key={c.id} style={{display:'flex',flexDirection:'column',gap:6}}><div style={{display:'flex',justifyContent:'space-between'}}><span style={{display:'flex',gap:8,alignItems:'center'}}><span style={{color:c.color}}><Ic n={c.icon} size={18}/></span>{c.name}</span><span className="lbl">{peso(s)} / {peso(c.budget)}</span></div>
      <div className="bar"><i style={{width:Math.min(r,1)*100+'%',background:r>1?'var(--bad)':r>.8?'var(--warn)':c.color}}/></div></div>})}</div></>}
    <div className="sec"><b>Wallets</b></div>
    <div className="hs">{W.map(w=>{const b=w.opening+sum(T.filter(x=>x.wallet_id===w.id&&x.kind==='income'))-sum(T.filter(x=>x.wallet_id===w.id&&x.kind==='expense'));
      return <div className="wc" key={w.id}><span style={{color:'var(--mut)'}}><Ic n={w.icon}/></span><span className="lbl">{w.name}</span><b style={{fontSize:18}}>{peso(b)}</b></div>})}</div>
    <div className="sec"><b>Transactions</b><button className="link" onClick={()=>go('activity')}>See all</button></div>
    {P.length?<Groups list={P.slice(0,15)} S={S} open={open}/>:<Empty icon={Banknote} text="No transactions"/>}
  </div></div>;
}

function Activity({S,open}){
  const [q,setQ]=useState(''),[n,setN]=useState(50);
  const l=q.trim().toLowerCase(),L=l?S.transactions.filter(x=>(x.note+' '+(S.cm[x.category_id]?.name||'')+' '+(S.wm[x.wallet_id]?.name||'')).toLowerCase().includes(l)):S.transactions;
  return <div className="scr"><div className="col">
    <div className="top"><h1>Activity</h1></div>
    <div style={{position:'relative'}}><span style={{position:'absolute',left:12,top:13,color:'var(--mut)'}}><Search size={20}/></span><input className="inp" style={{paddingLeft:40}} type="search" placeholder="Search" value={q} onChange={e=>{setQ(e.target.value);setN(50)}} enterKeyHint="search" autoCapitalize="none" autoCorrect="off"/></div>
    {L.length?<><Groups list={L.slice(0,n)} S={S} open={open}/>{L.length>n&&<button className="btn red" style={{color:'var(--pri)'}} onClick={()=>setN(n+50)}>Show more</button>}</>:<Empty icon={Search} text="Nothing found"/>}
  </div></div>;
}

const RANGES=[['day','Day'],['week','Week'],['month','Month'],['year','Year'],['all','All time']];
function Insights({S}){
  const {user,transactions:T,categories:C,wallets:W}=S,[k,setK]=useState('week'),[off,setOff]=useState(0),[w,setW]=useState('all');
  const ref=shift(k,TODAY(),off),[f,t]=rng(k,ref,user.week_start),td=TODAY();
  const L=T.filter(x=>x.date>=f&&x.date<=t&&(w==='all'||x.wallet_id==w));
  const E=L.filter(x=>x.kind==='expense'),I=L.filter(x=>x.kind==='income'),ex=sum(E),inc=sum(I);
  const first=L.length?L[L.length-1].date:td,from=k==='all'?first:f,to=k==='all'||t>td?td:t;
  const avg=ex/nDays(from,to<from?from:to);
  const cats=C.map(c=>({c,v:sum(E.filter(x=>x.category_id===c.id))})).concat([{c:{id:0,name:'Uncategorized',color:'#8e8e93'},v:sum(E.filter(x=>!S.cm[x.category_id]))}]).filter(a=>a.v>0).sort((a,b)=>b.v-a.v);
  const R=2*Math.PI*40;let acc=0;
  const monthly=k==='year'||k==='all'||k==='month'&&false;
  let B=[];
  if(k!=='day'){
    if(monthly){const a=new Date(pd(from).getFullYear(),pd(from).getMonth(),1),z=pd(to);for(let d=a;d<=z;d=new Date(d.getFullYear(),d.getMonth()+1,1))B.push({key:ymd(d).slice(0,7),l:d.toLocaleDateString('en-PH',{month:'narrow'})});B=B.slice(-12)}
    else for(let d=f;d<=t;d=addD(d,1))B.push({key:d,l:k==='week'?fd(d,{weekday:'narrow'}):+d.slice(8)});
    B.forEach(b=>{const m=x=>monthly?x.date.startsWith(b.key):x.date===b.key;b.e=sum(E.filter(m));b.i=sum(I.filter(m))});
  }
  const mx=Math.max(1,...B.map(b=>Math.max(b.e,b.i))),bw=300/B.length;
  const top=cats[0];
  return <div className="scr"><div className="col">
    <div className="top"><h1>Insights</h1></div>
    <div style={{display:'flex',gap:10}}>
      <select className="inp" value={k} onChange={e=>{setK(e.target.value);setOff(0)}} aria-label="Period">{RANGES.map(r=><option key={r[0]} value={r[0]}>{r[1]}</option>)}</select>
      <select className="inp" value={w} onChange={e=>setW(e.target.value)} aria-label="Wallet"><option value="all">All wallets</option>{W.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
    {k!=='all'&&<div style={{display:'flex',justifyContent:'center'}}><Nav label={label(k,f,t,ref)} onPrev={()=>setOff(off-1)} onNext={()=>setOff(off+1)} nextOff={off>=0}/></div>}
    <div className="grid">
      <div className="kpi"><span className="lbl">Spent</span><b className="neg">{peso(ex)}</b></div>
      <div className="kpi"><span className="lbl">Income</span><b className="inc">{peso(inc)}</b></div>
      <div className="kpi"><span className="lbl">Net</span><b>{peso(inc-ex)}</b></div>
      <div className="kpi"><span className="lbl">Daily avg</span><b>{peso(Math.round(avg))}</b></div>
      <div className="kpi"><span className="lbl">Transactions</span><b>{L.length}</b></div>
      <div className="kpi"><span className="lbl">Top</span><b>{top?top.c.name:'–'}</b></div></div>
    {!L.length?<Empty icon={PieChart} text="No data"/>:<>
    {B.length>1&&<div className="card"><div className="lbl" style={{marginBottom:8}}>Spent vs income</div>
      <svg viewBox="0 0 300 130" width="100%" role="img" aria-label="Trend chart">{B.map((b,i)=>{const x=i*bw,u=Math.min(bw*.4,10),h=v=>v/mx*100;
        return <g key={b.key}><rect className="gb" x={x+bw/2-u-1} y={100-h(b.e)} width={u} height={Math.max(h(b.e),b.e?2:0)} rx="2" fill="var(--bad)" style={{animationDelay:i*15+'ms'}}/><rect className="gb" x={x+bw/2+1} y={100-h(b.i)} width={u} height={Math.max(h(b.i),b.i?2:0)} rx="2" fill="var(--ok)" style={{animationDelay:i*15+'ms'}}/>
        {(B.length<=12||i%5===0)&&<text x={x+bw/2} y="118" textAnchor="middle" fontSize="9" fill="var(--mut)">{b.l}</text>}</g>})}</svg></div>}
    {cats.length>0&&<div className="card"><div className="lbl" style={{marginBottom:8}}>By category</div>
      <div style={{display:'flex',justifyContent:'center'}}><svg width="170" height="170" viewBox="0 0 100 100" style={{transform:'rotate(-90deg)'}}>{cats.map(a=>{const len=a.v/ex*R,o=-acc;acc+=len;return <circle key={a.c.id} cx="50" cy="50" r="40" fill="none" stroke={a.c.color} strokeWidth="14" strokeDasharray={`${Math.max(len-.8,0)} ${R}`} strokeDashoffset={o}/>})}</svg></div>
      {cats.map(a=><div className="leg" key={a.c.id}><span className="dot" style={{background:a.c.color}}/><span className="grow">{a.c.name}</span><span className="amt">{peso(a.v)}</span><span className="lbl" style={{width:44,textAlign:'right'}}>{Math.round(a.v/ex*100)}%</span></div>)}</div>}</>}
  </div></div>;
}

function SettingsTab({S,open,op,theme,setTheme,logout}){
  const {user,wallets:W,categories:C,recurring:Rc}=S,[a,setA]=useState(String(user.allowance||'')),[sv,setSv]=useState(false);
  const save=async p=>{setSv(true);try{await op('settings','upd',{allowance:+a||0,period:user.period,week_start:user.week_start,...p})}finally{setSv(false)}};
  const Item=({icon,name,sub,onClick,color})=><button className="row" onClick={onClick}><span className="bub" style={{background:(color||'#8e8e93')+'26',color:color||'var(--mut)'}}><Ic n={icon}/></span><span className="grow"><b style={{fontWeight:500}}>{name}</b>{sub&&<span className="lbl">{sub}</span>}</span><ChevronRight size={18} color="var(--mut)"/></button>;
  const Add=({onClick,text})=><button className="row" onClick={onClick} style={{color:'var(--pri)',fontWeight:500}}><span className="bub" style={{background:'var(--fill)'}}><Plus size={20}/></span>{text}</button>;
  return <div className="scr"><div className="col">
    <div className="top"><h1>Settings</h1></div>
    <div className="sec"><b>Allowance</b></div>
    <div className="card" style={{display:'flex',flexDirection:'column',gap:12}}>
      <div className="seg">{[['week','Weekly'],['month','Monthly']].map(p=><button key={p[0]} className={user.period===p[0]?'on':''} onClick={()=>save({period:p[0]})}>{p[1]}</button>)}</div>
      <input className="inp" inputMode="decimal" placeholder="Amount" value={a} onChange={e=>/^\d*\.?\d{0,2}$/.test(e.target.value)&&setA(e.target.value)} onBlur={()=>+a!==user.allowance&&save()} enterKeyHint="done" onKeyDown={e=>e.key==='Enter'&&e.target.blur()} aria-label="Allowance amount"/>
      {user.period==='week'&&<select className="inp" value={user.week_start} onChange={e=>save({week_start:+e.target.value})} aria-label="Week starts on">{['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map((d,i)=><option key={d} value={i}>Week starts {d}</option>)}</select>}
    </div>
    <div className="sec"><b>Wallets</b></div><div className="card" style={{padding:'0 14px'}}>{W.map(w=><Item key={w.id} icon={w.icon} name={w.name} sub={peso(w.opening)+' opening'} onClick={()=>open('wallet',w)}/>)}<Add text="Add wallet" onClick={()=>open('wallet')}/></div>
    <div className="sec"><b>Categories</b></div><div className="card" style={{padding:'0 14px'}}>{C.map(c=><Item key={c.id} icon={c.icon} color={c.color} name={c.name} sub={c.kind==='income'?'Income':c.budget?peso(c.budget)+' budget':'Expense'} onClick={()=>open('cat',c)}/>)}<Add text="Add category" onClick={()=>open('cat')}/></div>
    <div className="sec"><b>Recurring</b></div><div className="card" style={{padding:'0 14px'}}>{Rc.map(r=><Item key={r.id} icon="tag" name={(r.note||S.cm[r.category_id]?.name||'Recurring')+' · '+peso(r.amount)} sub={`${r.freq}, next ${fd(r.next_date)}`} onClick={()=>open('rec',r)}/>)}<Add text="Add recurring" onClick={()=>open('rec')}/></div>
    <div className="sec"><b>Appearance</b></div>
    <div className="seg">{[['light','Light',Sun],['dark','Dark',Moon],['auto','Auto',Palette]].map(([v,l,I])=><button key={v} className={theme===v?'on':''} onClick={()=>setTheme(v)} style={{display:'flex',gap:6,justifyContent:'center',alignItems:'center'}}><I size={18}/>{l}</button>)}</div>
    <button className="btn red" onClick={logout}><LogOut size={20}/>Sign out</button>
    <span style={{height:8}}/>
  </div></div>;
}

function Field({f,v,set,S}){
  const val=v[f.k];
  if(f.type==='amount')return <input className="amtin" inputMode="decimal" placeholder="₱0" value={val} onChange={e=>/^\d*\.?\d{0,2}$/.test(e.target.value)&&set(f.k,e.target.value)} autoFocus={f.auto} enterKeyHint="next" aria-label="Amount"/>;
  const body=(()=>{switch(f.type){
    case'seg':return <div className="seg">{f.opts.map(o=><button type="button" key={o[0]} className={val===o[0]?'on':''} onClick={()=>set(f.k,o[0])}>{o[1]}</button>)}</div>;
    case'chips':return <div className="chips">{f.opts(v).map(c=><button type="button" key={c.id} className={'chip'+(val===c.id?' on':'')} onClick={()=>set(f.k,c.id)}><Ic n={c.icon} size={16}/>{c.name}</button>)}</div>;
    case'select':return <select className="inp" value={val??''} onChange={e=>set(f.k,f.num?+e.target.value:e.target.value)}>{f.opts.map(o=><option key={o[0]} value={o[0]}>{o[1]}</option>)}</select>;
    case'icons':return <div className="igrid">{Object.keys(IC).map(n=><button type="button" key={n} className={'ig'+(val===n?' on':'')} onClick={()=>set(f.k,n)} aria-label={n}><Ic n={n}/></button>)}</div>;
    case'colors':return <div className="igrid">{COLORS.map(c=><button type="button" key={c} className={'sw'+(val===c?' on':'')} style={{background:c}} onClick={()=>set(f.k,c)} aria-label={c}/>)}</div>;
    case'date':return <input className="inp" type="date" value={val} onChange={e=>set(f.k,e.target.value)} style={{minWidth:0}}/>;
    case'money':return <input className="inp" inputMode="decimal" placeholder={f.ph||'0'} value={val??''} onChange={e=>/^\d*\.?\d{0,2}$/.test(e.target.value)&&set(f.k,e.target.value)} enterKeyHint="done"/>;
    default:return <input className="inp" placeholder={f.ph} value={val??''} onChange={e=>set(f.k,e.target.value)} enterKeyHint="done" autoCapitalize="sentences" maxLength={80}/>}})();
  return <div className="field"><span className="lbl">{f.label}</span>{body}</div>;
}

function FormSheet({title,fields,init,derive,onSave,onDelete,close}){
  const [v,setV]=useState(init),[err,setErr]=useState(''),[busy,setBusy]=useState(false),[ask,setAsk]=useState(false),[out,setOut]=useState(false),S=null;
  const set=(k,x)=>setV(o=>({...o,[k]:x,...(derive?derive(o,k,x):{})}));
  const shut=()=>{setOut(true);setTimeout(close,180)};
  const run=async fn=>{setErr('');setBusy(true);try{await fn();shut()}catch(e){setErr(e.message);setBusy(false)}};
  const submit=()=>{const m=fields.find(f=>(!f.show||f.show(v))&&f.req&&!(+v[f.k]>0||f.type!=='amount'&&f.type!=='money'&&v[f.k]));
    if(m)return setErr(m.type==='amount'?'Enter an amount.':`${m.label} is required.`);run(()=>onSave(v))};
  return <div className={'scrim'+(out?' out':'')} onClick={shut}><div className="sheet" role="dialog" aria-label={title} onClick={e=>e.stopPropagation()}>
    <div className="sh-h"><b>{title}</b><button className="ib" onClick={shut} aria-label="Close"><X size={20}/></button></div>
    <div className="sh-b" onFocusCapture={e=>{const t=e.target;t.tagName!=='BUTTON'&&setTimeout(()=>t.scrollIntoView({block:'center',behavior:'smooth'}),350)}} onKeyDown={e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();submit()}}}>
      {fields.filter(f=>!f.show||f.show(v)).map(f=><Field key={f.k} f={f} v={v} set={set}/>)}{err&&<div className="err" role="alert">{err}</div>}</div>
    <div className="sh-f"><button className="btn" onClick={submit} disabled={busy}>{busy?<Loader2 className="spin" size={20}/>:'Save'}</button>
      {onDelete&&(ask?<button className="btn red" disabled={busy} onClick={()=>run(onDelete)}><Trash2 size={18}/>Confirm delete</button>:<button className="btn red" onClick={()=>setAsk(true)}><Trash2 size={18}/>Delete</button>)}</div>
  </div></div>;
}

function SheetFor({sh,S,op,close}){
  const {type,row}=sh,W=S.wallets,C=S.categories,n=row?.id;
  const kinds=[['expense','Expense'],['income','Income']],catOpts=v=>C.filter(c=>c.kind===v.kind);
  const derive=(o,k,x)=>k==='kind'?{category_id:C.find(c=>c.kind===x)?.id??null}:{};
  const num=v=>({...v,amount:+v.amount}),sv=(t,x)=>op(t,n?'upd':'ins',x),del=t=>n?()=>op(t,'del',{id:n}):null;
  const lw=(()=>{try{const i=+localStorage.lw;return W.some(w=>w.id===i)?i:W[0].id}catch{return W[0].id}})();
  const wal={k:'wallet_id',label:'Wallet',type:'select',num:1,opts:W.map(w=>[w.id,w.name])};
  if(type==='tx')return <FormSheet title={n?'Edit transaction':'New transaction'} close={close} derive={derive} onDelete={del('transactions')}
    init={row?{...row,amount:String(row.amount)}:{kind:'expense',amount:'',category_id:C.find(c=>c.kind==='expense')?.id??null,wallet_id:lw,date:TODAY(),note:''}}
    fields={[{k:'kind',type:'seg',opts:kinds},{k:'amount',type:'amount',req:1,auto:!n},{k:'category_id',label:'Category',type:'chips',opts:catOpts},...(W.length>1?[wal]:[]),{k:'date',label:'Date',type:'date',req:1},{k:'note',label:'Note',ph:'Optional'}]}
    onSave={v=>{try{localStorage.lw=v.wallet_id}catch{}return sv('transactions',num(v))}}/>;
  if(type==='wallet')return <FormSheet title={n?'Edit wallet':'New wallet'} close={close} onDelete={W.length>1?del('wallets'):null}
    init={row?{...row,opening:String(row.opening)}:{name:'',opening:'',icon:'wallet'}}
    fields={[{k:'name',label:'Name',req:1,ph:'e.g. GCash'},{k:'opening',label:'Opening balance',type:'money'},{k:'icon',label:'Icon',type:'icons'}]}
    onSave={v=>sv('wallets',{...v,opening:+v.opening||0})}/>;
  if(type==='cat')return <FormSheet title={n?'Edit category':'New category'} close={close} onDelete={del('categories')}
    init={row?{...row,budget:row.budget?String(row.budget):''}:{name:'',kind:'expense',icon:'tag',color:COLORS[1],budget:''}}
    fields={[{k:'name',label:'Name',req:1},...(n?[]:[{k:'kind',type:'seg',opts:kinds}]),{k:'budget',label:'Budget per allowance period',type:'money',show:v=>v.kind==='expense'},{k:'icon',label:'Icon',type:'icons'},{k:'color',label:'Color',type:'colors'}]}
    onSave={v=>sv('categories',{...v,budget:v.kind==='expense'&&+v.budget>0?+v.budget:null})}/>;
  return <FormSheet title={n?'Edit recurring':'New recurring'} close={close} derive={derive} onDelete={del('recurring')}
    init={row?{...row,amount:String(row.amount)}:{kind:'expense',amount:'',category_id:C.find(c=>c.kind==='expense')?.id??null,wallet_id:lw,freq:'weekly',next_date:TODAY(),note:'',active:true}}
    fields={[{k:'kind',type:'seg',opts:kinds},{k:'amount',type:'amount',req:1},{k:'category_id',label:'Category',type:'chips',opts:catOpts},...(W.length>1?[wal]:[]),{k:'freq',label:'Repeats',type:'select',opts:[['daily','Daily'],['weekly','Weekly'],['monthly','Monthly']]},{k:'next_date',label:'Next date',type:'date',req:1},{k:'note',label:'Note',ph:'Optional'}]}
    onSave={v=>sv('recurring',num(v))}/>;
}
