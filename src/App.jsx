import {useState,useEffect,useMemo,useRef,useCallback} from 'react';
import {Utensils,Bus,BookOpen,ShoppingBag,Receipt,Gamepad2,Wallet,CirclePlus,HeartPulse,House,Gift,Coffee,Car,Shirt,Smartphone,PiggyBank,Tag,Plus,X,Search,ChevronLeft,ChevronRight,Eye,EyeOff,Sun,Moon,LogOut,PieChart,List,Settings,Repeat,Trash2,Loader2,TrendingDown,TrendingUp,CalendarDays,Gauge,Palette,Banknote,ArrowUpRight,Flame} from 'lucide-react';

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

function Num({v}){
  const [d,setD]=useState(v),r=useRef(v);
  useEffect(()=>{let raf;const a=r.current,t0=performance.now();
    const st=t=>{const p=Math.min((t-t0)/700,1),e=1-Math.pow(1-p,4);r.current=a+(v-a)*e;setD(r.current);if(p<1)raf=requestAnimationFrame(st)};
    raf=requestAnimationFrame(st);return()=>cancelAnimationFrame(raf)},[v]);
  return peso(Math.round(d*100)/100);
}
const Seg=({opts,val,on})=><div className="seg" style={{'--n':opts.length,'--i':Math.max(0,opts.findIndex(o=>o[0]===val))}}><i/>{opts.map(o=><button type="button" key={o[0]} className={val===o[0]?'on':''} onClick={()=>on(o[0])}>{o[2]&&(I=><I size={16}/>)(o[2])}{o[1]}</button>)}</div>;

export default function App(){
  const [user,setUser]=useState(undefined);
  const [theme,setTheme]=useState(()=>{try{return localStorage.theme||'auto'}catch{return'auto'}});
  useViewport();
  useEffect(()=>{api('/api/auth').then(u=>setUser(u&&u.id?u:null)).catch(()=>setUser(null))},[]);
  useEffect(()=>{
    const mq=matchMedia('(prefers-color-scheme: dark)');
    const ap=()=>{const d=theme==='dark'||theme==='auto'&&mq.matches;document.documentElement.dataset.theme=d?'dark':'light';document.getElementById('tc').content=d?'#000000':'#f4f5f9'};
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
    <div className="logo"><Wallet size={34}/></div>
    <Seg opts={[['login','Sign in'],['register','Create account']]} val={mode} on={m=>{setMode(m);setErr('')}}/>
    <input className="inp" placeholder="Username" value={u} onChange={e=>setU(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" required/>
    <div className="pw"><input className="inp" placeholder="Password" type={show?'text':'password'} value={p} onChange={e=>setP(e.target.value)} autoComplete={reg?'new-password':'current-password'} enterKeyHint="go" required/>
      <button type="button" className="ib" aria-label="Toggle password" onClick={()=>setShow(!show)}>{show?<EyeOff size={20}/>:<Eye size={20}/>}</button></div>
    {err&&<div className="err" role="alert">{err}</div>}
    <button className="btn" disabled={busy||!u||!p}>{busy?<Loader2 className="spin" size={20}/>:reg?'Create account':'Sign in'}</button>
  </form></div>;
}

function Main({onOut,theme,setTheme}){
  const [D,setD]=useState(null),[tab,setTab]=useState('home'),[sh,setSh]=useState(null),[err,setErr]=useState('');
  const load=useCallback(()=>api('/api/data?today='+TODAY()).then(d=>setD({...d,categories:d.categories.filter(c=>c.kind==='expense'),transactions:d.transactions.filter(x=>x.kind==='expense'),recurring:d.recurring.filter(x=>x.kind==='expense')})).catch(e=>e.status===401?onOut():setErr(e.message)),[]);
  useEffect(()=>{load()},[]);
  const op=async(t,a,row)=>{const r=await api('/api/data',{t,a,row});
    if(t==='transactions')setD(d=>({...d,transactions:a==='ins'?[...d.transactions,r]:a==='upd'?d.transactions.map(x=>x.id===r.id?r:x):d.transactions.filter(x=>x.id!==row.id)}));
    else await load()};
  const logout=async()=>{await api('/api/auth',{action:'logout'}).catch(()=>{});onOut()};
  const S=useMemo(()=>D&&{...D,transactions:[...D.transactions].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id),cm:Object.fromEntries(D.categories.map(c=>[c.id,c]))},[D]);
  if(!S)return <div className="login">{err?<div className="err" style={{margin:'auto'}}>{err}</div>:<Loader2 className="spin" style={{margin:'auto',color:'var(--mut)'}}/>}</div>;
  const open=(type,row)=>setSh({type,row});
  const tabs=[['home','Home',House],['activity','Activity',List],null,['insights','Insights',PieChart],['settings','Settings',Settings]];
  return <>
    {tab==='home'&&<Home S={S} open={open} go={setTab}/>}
    {tab==='activity'&&<Activity S={S} open={open}/>}
    {tab==='insights'&&<Insights S={S}/>}
    {tab==='settings'&&<SettingsTab S={S} open={open} op={op} theme={theme} setTheme={setTheme} logout={logout}/>}
    <nav className="tabs">{tabs.map(t=>t?<button key={t[0]} className={'tab'+(tab===t[0]?' on':'')} onClick={()=>setTab(t[0])} aria-label={t[1]}>{(I=><I size={24}/>)(t[2])}{t[1]}</button>:<button key="add" className="add" onClick={()=>open('tx')} aria-label="Add expense"><Plus size={28} strokeWidth={2.6}/></button>)}</nav>
    {sh&&<SheetFor sh={sh} S={S} op={op} close={()=>setSh(null)}/>}
  </>;
}

function Row({x,S,onClick,i}){
  const c=S.cm[x.category_id];
  return <button className="row stg" style={{'--d':Math.min(i,10)}} onClick={onClick}>
    <span className="bub" style={{background:(c?.color||'#8e8e93')+'24',color:c?.color||'#8e8e93'}}><Ic n={c?.icon}/></span>
    <span className="grow"><b style={{fontWeight:600}}>{x.note||c?.name||'Uncategorized'}</b>{x.note&&c&&<span className="lbl">{c.name}</span>}</span>
    <span className="amt">{peso(x.amount)}</span></button>;
}
const Groups=({list,S,open})=>{let i=0;return group(list).map(([d,a])=><div key={d}><div className="day">{dayName(d)}</div><div className="card" style={{padding:'0 16px'}}>{a.map(x=><Row key={x.id} x={x} S={S} i={i++} onClick={()=>open('tx',x)}/>)}</div></div>)};
const Empty=({icon:I,text})=><div className="empty"><span><I size={28}/></span>{text}</div>;
const Nav=({onPrev,onNext,nextOff})=><div style={{display:'flex',gap:8}}><button className="ib" onClick={onPrev} aria-label="Previous"><ChevronLeft size={20}/></button><button className="ib" onClick={onNext} disabled={nextOff} style={nextOff?{opacity:.35}:null} aria-label="Next"><ChevronRight size={20}/></button></div>;
const Kpi=({icon:I,color,label,children})=><div className="kpi stg"><span className="kic" style={{background:color+'24',color}}><I size={18}/></span><span className="lbl">{label}</span><b>{children}</b></div>;

function Home({S,open,go}){
  const {user,transactions:T,categories:C}=S,per=user.period,[off,setOff]=useState(0);
  const ref=shift(per,TODAY(),off),[f,t]=rng(per,ref,user.week_start),td=TODAY(),cur=off===0;
  const P=T.filter(x=>x.date>=f&&x.date<=t);
  const spent=sum(P),al=user.allowance,left=al-spent,pct=al?Math.min(spent/al,1):0;
  const col=!al?'#fff':spent>al?'#ff6961':pct>.8?'#ffd60a':'#fff';
  const dl=cur?nDays(td,t):0,perDay=cur&&left>0&&dl?left/dl:0;
  const today=sum(T.filter(x=>x.date===td)),avg=spent/nDays(f,cur?td:t);
  const R=2*Math.PI*46,bud=C.filter(c=>c.budget>0);
  return <div className="scr"><div className="col">
    <div className="top"><h1>{label(per,f,t,ref)}</h1><Nav onPrev={()=>setOff(off-1)} onNext={()=>setOff(off+1)} nextOff={cur}/></div>
    <div className="hero"><div style={{minWidth:0}}><div className="lbl">{left<0?'Over budget':'Remaining'}</div><div className="big"><Num v={Math.abs(left)}/></div>
      <button className="pill" onClick={()=>go('settings')}>{al?<>{peso(al)} {per==='week'?'weekly':'monthly'}{cur&&dl>0&&<> · {dl}d left</>}</>:'Set your allowance'}</button></div>
      <div style={{position:'relative',flex:'none'}}><svg className="ring" width="96" height="96" viewBox="0 0 100 100"><circle className="tr" cx="50" cy="50" r="46"/><circle className="pr" cx="50" cy="50" r="46" stroke={col} strokeDasharray={R} strokeDashoffset={R*(1-pct)}/></svg><div className="rc">{al?Math.round(spent/al*100)+'%':'–'}</div></div></div>
    <div className="grid">
      <Kpi icon={Gauge} color="#0a84ff" label="Per day left">{cur?peso(Math.round(perDay)):'–'}</Kpi>
      <Kpi icon={CalendarDays} color="#bf5af2" label="Today">{peso(today)}</Kpi>
      <Kpi icon={TrendingDown} color="#ff9f0a" label="Daily avg">{peso(Math.round(avg))}</Kpi></div>
    {bud.length>0&&<><div className="sec">Budgets</div><div className="card" style={{display:'flex',flexDirection:'column',gap:16}}>{bud.map(c=>{const s=sum(P.filter(x=>x.category_id===c.id)),r=s/c.budget;
      return <div key={c.id} style={{display:'flex',flexDirection:'column',gap:8}}><div style={{display:'flex',alignItems:'center',gap:10}}><span className="bub" style={{width:32,height:32,borderRadius:10,background:c.color+'24',color:c.color}}><Ic n={c.icon} size={16}/></span><span className="grow" style={{fontWeight:600}}>{c.name}</span><span className="lbl">{peso(s)} / {peso(c.budget)}</span></div>
      <div className="bar"><i style={{width:Math.min(r,1)*100+'%',background:r>1?'var(--bad)':r>.8?'var(--warn)':c.color}}/></div></div>})}</div></>}
    <div className="sec">Transactions<button className="link" onClick={()=>go('activity')}>See all</button></div>
    {P.length?<Groups list={P.slice(0,15)} S={S} open={open}/>:<Empty icon={Banknote} text="No expenses yet"/>}
  </div></div>;
}

function Activity({S,open}){
  const [q,setQ]=useState(''),[n,setN]=useState(50);
  const l=q.trim().toLowerCase(),L=l?S.transactions.filter(x=>(x.note+' '+(S.cm[x.category_id]?.name||'')).toLowerCase().includes(l)):S.transactions;
  return <div className="scr"><div className="col">
    <div className="top"><h1>Activity</h1></div>
    <div style={{position:'relative'}}><span style={{position:'absolute',left:14,top:14,color:'var(--mut)'}}><Search size={20}/></span><input className="inp" style={{paddingLeft:44}} type="search" placeholder="Search" value={q} onChange={e=>{setQ(e.target.value);setN(50)}} enterKeyHint="search" autoCapitalize="none" autoCorrect="off"/></div>
    {L.length?<><Groups list={L.slice(0,n)} S={S} open={open}/>{L.length>n&&<button className="btn soft" onClick={()=>setN(n+50)}>Show more</button>}</>:<Empty icon={Search} text="Nothing found"/>}
  </div></div>;
}

const RANGES=[['day','Day'],['week','Week'],['month','Month'],['year','Year'],['all','All time']];
const niceMax=v=>{const p=10**Math.floor(Math.log10(v))/2;return Math.ceil(v/p)*p};
function Insights({S}){
  const {user,transactions:T,categories:C}=S,[k,setK]=useState('week'),[off,setOff]=useState(0),[sel,setSel]=useState(null);
  const ref=shift(k,TODAY(),off),[f,t]=rng(k,ref,user.week_start),td=TODAY();
  const L=T.filter(x=>x.date>=f&&x.date<=t),ex=sum(L);
  const [pf,pt]=k==='all'?['','']:rng(k,shift(k,TODAY(),off-1),user.week_start),pv=k==='all'?0:sum(T.filter(x=>x.date>=pf&&x.date<=pt));
  const first=L.length?L[L.length-1].date:td,from=k==='all'?first:f,to=k==='all'||t>td?td:t;
  const avg=ex/nDays(from,to<from?from:to),delta=pv?(ex-pv)/pv:null;
  const cats=C.map(c=>({c,v:sum(L.filter(x=>x.category_id===c.id))})).concat([{c:{id:0,name:'Other',icon:'tag',color:'#8e8e93'},v:sum(L.filter(x=>!S.cm[x.category_id]))}]).filter(a=>a.v>0).sort((a,b)=>b.v-a.v);
  const monthly=k==='year'||k==='all';let B=[];
  if(k!=='day'){
    if(monthly){const a=new Date(pd(from).getFullYear(),pd(from).getMonth(),1),z=pd(to);for(let d=a;d<=z;d=new Date(d.getFullYear(),d.getMonth()+1,1))B.push({key:ymd(d).slice(0,7),l:d.toLocaleDateString('en-PH',{month:'narrow'}),full:d.toLocaleDateString('en-PH',{month:'long',year:'numeric'})});B=B.slice(-12)}
    else for(let d=f;d<=t;d=addD(d,1))B.push({key:d,l:k==='week'?fd(d,{weekday:'narrow'}):+d.slice(8),full:fd(d,{weekday:'short',month:'short',day:'numeric'})});
    B.forEach(b=>{b.e=sum(L.filter(x=>monthly?x.date.startsWith(b.key):x.date===b.key))});
  }
  const mx=niceMax(Math.max(1,...B.map(b=>b.e))),X0=36,W=316-X0,bw=W/Math.max(B.length,1),u=Math.min(bw*.62,20),H=100;
  const R=2*Math.PI*38;let acc=0;const top=cats[0],s=B[sel];
  return <div className="scr" key={k+off}><div className="col">
    <div className="top"><h1>Insights</h1>{k!=='all'&&<Nav onPrev={()=>setOff(off-1)} onNext={()=>setOff(off+1)} nextOff={off>=0}/>}</div>
    <select className="inp" value={k} onChange={e=>{setK(e.target.value);setOff(0);setSel(null)}} aria-label="Period">{RANGES.map(r=><option key={r[0]} value={r[0]}>{r[1]}</option>)}</select>
    <div className="hero"><div style={{minWidth:0}}><div className="lbl">{label(k,f,t,ref)}</div><div className="big"><Num v={ex}/></div>
      {delta!==null&&<span className="pill">{delta>0?<TrendingUp size={15}/>:<TrendingDown size={15}/>}{Math.abs(Math.round(delta*100))}% vs previous</span>}</div></div>
    <div className="grid">
      <Kpi icon={TrendingDown} color="#ff9f0a" label="Daily avg">{peso(Math.round(avg))}</Kpi>
      <Kpi icon={Receipt} color="#0a84ff" label="Count">{L.length}</Kpi>
      <Kpi icon={Flame} color="#ff375f" label="Largest">{peso(Math.max(0,...L.map(x=>x.amount)))}</Kpi></div>
    {!L.length?<Empty icon={PieChart} text="No expenses in this period"/>:<>
    {B.length>1&&<div className="card stg"><div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',marginBottom:10}}><span className="lbl">{s?s.full:'Spending'}</span><b style={{fontSize:18,letterSpacing:-.4}}>{peso(s?s.e:ex)}</b></div>
      <svg viewBox="0 0 320 128" width="100%" role="img" aria-label="Spending chart">
        <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5e5ce6"/><stop offset="1" stopColor="#0a84ff"/></linearGradient></defs>
        {[0,.5,1].map(g=><g key={g}><line x1={X0} x2="316" y1={H-g*H+4} y2={H-g*H+4} stroke="var(--line)" strokeDasharray={g?'3 4':''}/><text x={X0-6} y={H-g*H+7} textAnchor="end" fontSize="9" fill="var(--mut)">{cf.format(mx*g)}</text></g>)}
        {B.map((b,i)=>{const x=X0+i*bw,h=b.e/mx*H;return <g key={b.key} onClick={()=>setSel(sel===i?null:i)}>
          <rect x={x} y="0" width={bw} height="116" fill="transparent"/>
          <rect className="gb" x={x+(bw-u)/2} y={H-h+4} width={u} height={Math.max(h,b.e?3:0)} rx={Math.min(u/2,6)} fill="url(#bg)" opacity={sel===null||sel===i?1:.35} style={{animationDelay:i*18+'ms',transition:'opacity .25s'}}/>
          {(B.length<=12||i%5===0)&&<text x={x+bw/2} y="124" textAnchor="middle" fontSize="9" fill={sel===i?'var(--tx)':'var(--mut)'} fontWeight={sel===i?700:500}>{b.l}</text>}</g>})}</svg></div>}
    <div className="card stg" style={{'--d':2}}><div className="lbl" style={{marginBottom:6}}>By category</div>
      <div style={{display:'flex',justifyContent:'center'}}><svg width="190" height="190" viewBox="0 0 100 100"><g style={{transform:'rotate(-90deg)',transformOrigin:'50% 50%'}}><circle cx="50" cy="50" r="38" fill="none" stroke="var(--fill)" strokeWidth="11"/>{cats.map(a=>{const len=a.v/ex*R,o=-acc;acc+=len;return <circle className="draw" key={a.c.id} cx="50" cy="50" r="38" fill="none" stroke={a.c.color} strokeWidth="11" strokeDasharray={`${Math.max(len-1,0)} ${R}`} strokeDashoffset={o}/>})}</g>
        <text x="50" y="49" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--tx)">{'₱'+cf.format(ex)}</text><text x="50" y="59" textAnchor="middle" fontSize="5" fill="var(--mut)">{cats.length} categories</text></svg></div>
      {cats.map(a=><div className="leg" key={a.c.id}><div><span className="bub" style={{width:34,height:34,borderRadius:11,background:a.c.color+'24',color:a.c.color}}><Ic n={a.c.icon} size={17}/></span><span className="grow" style={{fontWeight:600}}>{a.c.name}</span><span className="amt">{peso(a.v)}</span><span className="lbl" style={{width:38,textAlign:'right'}}>{Math.round(a.v/ex*100)}%</span></div>
        <div className="bar" style={{height:6}}><i style={{width:a.v/cats[0].v*100+'%',background:a.c.color}}/></div></div>)}</div></>}
  </div></div>;
}

function SettingsTab({S,open,op,theme,setTheme,logout}){
  const {user,categories:C,recurring:Rc}=S,[a,setA]=useState(String(user.allowance||'')),[sv,setSv]=useState(false);
  const save=async p=>{setSv(true);try{await op('settings','upd',{allowance:+a||0,period:user.period,week_start:user.week_start,...p})}finally{setSv(false)}};
  const Item=({icon,name,sub,onClick,color})=><button className="row" onClick={onClick}><span className="bub" style={{background:(color||'#8e8e93')+'24',color:color||'var(--mut)'}}><Ic n={icon}/></span><span className="grow"><b style={{fontWeight:600}}>{name}</b>{sub&&<span className="lbl">{sub}</span>}</span><ChevronRight size={18} color="var(--mut)"/></button>;
  const Add=({onClick,text})=><button className="row" onClick={onClick} style={{color:'var(--pri)',fontWeight:600}}><span className="bub" style={{background:'var(--fill)'}}><Plus size={20}/></span>{text}</button>;
  return <div className="scr"><div className="col">
    <div className="top"><h1>Settings</h1></div>
    <div className="sec">Allowance</div>
    <div className="card" style={{display:'flex',flexDirection:'column',gap:14}}>
      <Seg opts={[['week','Weekly'],['month','Monthly']]} val={user.period} on={p=>save({period:p})}/>
      <div className="amtw" style={{padding:0}}><span style={{fontSize:26}}>₱</span><input inputMode="decimal" placeholder="0" value={a} style={{width:Math.max(a.length,1)+'ch',fontSize:40}} onChange={e=>/^\d*\.?\d{0,2}$/.test(e.target.value)&&setA(e.target.value)} onBlur={()=>+a!==user.allowance&&save()} enterKeyHint="done" onKeyDown={e=>e.key==='Enter'&&e.target.blur()} aria-label="Allowance amount"/></div>
      {user.period==='week'&&<select className="inp" value={user.week_start} onChange={e=>save({week_start:+e.target.value})} aria-label="Week starts on">{['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map((d,i)=><option key={d} value={i}>Week starts {d}</option>)}</select>}
    </div>
    <div className="sec">Categories</div><div className="card" style={{padding:'0 16px'}}>{C.map(c=><Item key={c.id} icon={c.icon} color={c.color} name={c.name} sub={c.budget?peso(c.budget)+' budget':'No budget'} onClick={()=>open('cat',c)}/>)}<Add text="Add category" onClick={()=>open('cat')}/></div>
    <div className="sec">Recurring</div><div className="card" style={{padding:'0 16px'}}>{Rc.map(r=><Item key={r.id} icon={S.cm[r.category_id]?.icon||'tag'} color={S.cm[r.category_id]?.color} name={(r.note||S.cm[r.category_id]?.name||'Recurring')+' · '+peso(r.amount)} sub={`${r.freq}, next ${fd(r.next_date)}`} onClick={()=>open('rec',r)}/>)}<Add text="Add recurring" onClick={()=>open('rec')}/></div>
    <div className="sec">Appearance</div>
    <Seg opts={[['light','Light',Sun],['dark','Dark',Moon],['auto','Auto',Palette]]} val={theme} on={setTheme}/>
    <button className="btn red" onClick={logout}><LogOut size={20}/>Sign out</button>
    <span style={{height:8}}/>
  </div></div>;
}

function Field({f,v,set}){
  const val=v[f.k];
  if(f.type==='amount')return <div className="amtw"><span>₱</span><input inputMode="decimal" placeholder="0" value={val} style={{width:Math.max(String(val).length,1)+'ch'}} onChange={e=>/^\d*\.?\d{0,2}$/.test(e.target.value)&&set(f.k,e.target.value)} autoFocus={f.auto} enterKeyHint="next" aria-label="Amount"/></div>;
  const body=(()=>{switch(f.type){
    case'seg':return <Seg opts={f.opts} val={val} on={x=>set(f.k,x)}/>;
    case'chips':return <div className="chips">{f.opts(v).map(c=><button type="button" key={c.id} className={'chip'+(val===c.id?' on':'')} style={{'--c':c.color}} onClick={()=>set(f.k,c.id)}><span style={{color:val===c.id?'#fff':c.color}}><Ic n={c.icon} size={16}/></span>{c.name}</button>)}</div>;
    case'icons':return <div className="igrid">{Object.keys(IC).map(n=><button type="button" key={n} className={'ig'+(val===n?' on':'')} onClick={()=>set(f.k,n)} aria-label={n}><Ic n={n}/></button>)}</div>;
    case'colors':return <div className="igrid">{COLORS.map(c=><button type="button" key={c} className={'sw'+(val===c?' on':'')} style={{background:c}} onClick={()=>set(f.k,c)} aria-label={c}/>)}</div>;
    case'date':return <div style={{display:'flex',flexDirection:'column',gap:8}}>{f.quick&&<div className="chips" style={{margin:0,padding:0}}>{[['Today',TODAY()],['Yesterday',addD(TODAY(),-1)]].map(([l,d])=><button type="button" key={l} className={'chip'+(val===d?' on':'')} onClick={()=>set(f.k,d)}>{l}</button>)}</div>}<input className="inp" type="date" value={val} onChange={e=>set(f.k,e.target.value)} style={{minWidth:0}}/></div>;
    case'money':return <input className="inp" inputMode="decimal" placeholder={f.ph||'0'} value={val??''} onChange={e=>/^\d*\.?\d{0,2}$/.test(e.target.value)&&set(f.k,e.target.value)} enterKeyHint="done"/>;
    default:return <input className="inp" placeholder={f.ph} value={val??''} onChange={e=>set(f.k,e.target.value)} enterKeyHint="done" autoCapitalize="sentences" maxLength={80}/>}})();
  return <div className="field"><span className="lbl">{f.label}</span>{body}</div>;
}

function FormSheet({title,fields,init,onSave,onDelete,close}){
  const [v,setV]=useState(init),[err,setErr]=useState(''),[busy,setBusy]=useState(false),[ask,setAsk]=useState(false),[out,setOut]=useState(false);
  const set=(k,x)=>setV(o=>({...o,[k]:x}));
  const shut=()=>{setOut(true);setTimeout(close,240)};
  const run=async fn=>{setErr('');setBusy(true);try{await fn();shut()}catch(e){setErr(e.message);setBusy(false)}};
  const submit=()=>{const m=fields.find(f=>(!f.show||f.show(v))&&f.req&&!(['amount','money'].includes(f.type)?+v[f.k]>0:v[f.k]));
    if(m)return setErr(m.type==='amount'?'Enter an amount.':`${m.label} is required.`);run(()=>onSave(v))};
  return <div className={'scrim'+(out?' out':'')} onClick={shut}><div className="sheet" role="dialog" aria-label={title} onClick={e=>e.stopPropagation()}>
    <div className="grab"/><div className="sh-h"><b>{title}</b><button className="ib" onClick={shut} aria-label="Close"><X size={20}/></button></div>
    <div className="sh-b" onFocusCapture={e=>{const t=e.target;t.tagName!=='BUTTON'&&setTimeout(()=>t.scrollIntoView({block:'center',behavior:'smooth'}),350)}} onKeyDown={e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();submit()}}}>
      {fields.filter(f=>!f.show||f.show(v)).map(f=><Field key={f.k} f={f} v={v} set={set}/>)}{err&&<div className="err" role="alert">{err}</div>}</div>
    <div className="sh-f"><button className="btn" onClick={submit} disabled={busy}>{busy?<Loader2 className="spin" size={20}/>:'Save'}</button>
      {onDelete&&(ask?<button className="btn red" disabled={busy} onClick={()=>run(onDelete)}><Trash2 size={18}/>Confirm delete</button>:<button className="btn red" onClick={()=>setAsk(true)}><Trash2 size={18}/>Delete</button>)}</div>
  </div></div>;
}

function SheetFor({sh,S,op,close}){
  const {type,row}=sh,C=S.categories,n=row?.id,first=C[0]?.id??null;
  const catF={k:'category_id',label:'Category',type:'chips',opts:()=>C};
  const num=v=>({...v,kind:'expense',amount:+v.amount}),sv=(t,x)=>op(t,n?'upd':'ins',x),del=t=>n?()=>op(t,'del',{id:n}):null;
  if(type==='tx')return <FormSheet title={n?'Edit expense':'New expense'} close={close} onDelete={del('transactions')}
    init={row?{...row,amount:String(row.amount)}:{kind:'expense',amount:'',category_id:first,date:TODAY(),note:''}}
    fields={[{k:'amount',type:'amount',req:1,auto:!n},catF,{k:'date',label:'Date',type:'date',req:1,quick:1},{k:'note',label:'Note',ph:'Optional'}]}
    onSave={v=>sv('transactions',num(v))}/>;
  if(type==='cat')return <FormSheet title={n?'Edit category':'New category'} close={close} onDelete={del('categories')}
    init={row?{...row,budget:row.budget?String(row.budget):''}:{name:'',kind:'expense',icon:'tag',color:COLORS[1],budget:''}}
    fields={[{k:'name',label:'Name',req:1},{k:'budget',label:'Budget per allowance period',type:'money'},{k:'icon',label:'Icon',type:'icons'},{k:'color',label:'Color',type:'colors'}]}
    onSave={v=>sv('categories',{...v,kind:'expense',budget:+v.budget>0?+v.budget:null})}/>;
  return <FormSheet title={n?'Edit recurring':'New recurring'} close={close} onDelete={del('recurring')}
    init={row?{...row,amount:String(row.amount)}:{kind:'expense',amount:'',category_id:first,freq:'weekly',next_date:TODAY(),note:'',active:true}}
    fields={[{k:'amount',type:'amount',req:1},catF,{k:'freq',label:'Repeats',type:'seg',opts:[['daily','Daily'],['weekly','Weekly'],['monthly','Monthly']]},{k:'next_date',label:'Next date',type:'date',req:1},{k:'note',label:'Note',ph:'Optional'}]}
    onSave={v=>sv('recurring',num(v))}/>;
}
