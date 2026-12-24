import {useState,useEffect,useMemo,useRef,useCallback,createContext,useContext} from 'react';
import {createPortal} from 'react-dom';
import {Utensils,Bus,BookOpen,ShoppingBag,Receipt,Gamepad2,Wallet,CirclePlus,HeartPulse,House,Gift,Coffee,Car,Shirt,Smartphone,PiggyBank,Tag,Banknote,CreditCard,Plus,X,Search,ChevronLeft,ChevronRight,Eye,EyeOff,Sun,Moon,LogOut,PieChart,List,Settings,Trash2,Loader2,TrendingDown,TrendingUp,CalendarDays,CalendarCheck,Gauge,Palette,Flame,ArrowUpRight,ArrowDownLeft,ArrowUp,Download,Pencil,RotateCw,ArrowLeftRight,Info,TriangleAlert,Check,Undo2,Sparkles,Percent,Repeat} from 'lucide-react';
import {ymd,pd,TODAY,addD,rng,shift,nDays,round2,sum,exp,inc,balance,cleanAmt,fmtAmt,stats,weekdayAvg,buckets,kbMetrics,revealDelta,KB_MIN,quickDates,THEMES,resolveTheme,asideOf,homeStats} from './lib.js';

const IC={utensils:Utensils,bus:Bus,'book-open':BookOpen,'shopping-bag':ShoppingBag,receipt:Receipt,'gamepad-2':Gamepad2,wallet:Wallet,'circle-plus':CirclePlus,'heart-pulse':HeartPulse,house:House,gift:Gift,coffee:Coffee,car:Car,shirt:Shirt,smartphone:Smartphone,'piggy-bank':PiggyBank,banknote:Banknote,'credit-card':CreditCard,tag:Tag};
const WICONS=['wallet','piggy-bank','smartphone','banknote','credit-card'];
const Ic=({n,size=20})=>{const C=IC[n]||Tag;return <C size={size} strokeWidth={2}/>};
const COLORS=['#2cff8a','#00d4ff','#ffd60a','#ff6b9d','#b388ff','#ff9f43','#5eead4','#94a3b8'];
const LIM=9999999.99,DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

const api=async(url,body)=>{const r=await fetch(url,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:undefined,body:body&&JSON.stringify(body),credentials:'same-origin'});const j=await r.json().catch(()=>null);if(!j)throw Object.assign(new Error('API not reachable. Run "npm run dev" or use the deployed site.'),{status:r.status===200?0:r.status});if(!r.ok)throw Object.assign(new Error(j.error||'Request failed'),{status:r.status});return j};
const fd=(s,o={month:'short',day:'numeric'})=>pd(s).toLocaleDateString('en-PH',o);
const label=(k,f,t,ref)=>k==='day'?(ref===TODAY()?'Today':fd(f,{weekday:'short',month:'short',day:'numeric'})):k==='week'?`${fd(f)} – ${fd(t)}`:k==='month'?fd(f,{month:'long',year:'numeric'}):k==='year'?f.slice(0,4):'All time';
const dayName=s=>s===TODAY()?'Today':s===addD(TODAY(),-1)?'Yesterday':fd(s,{weekday:'short',month:'short',day:'numeric'});
const nf=new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP',minimumFractionDigits:0,maximumFractionDigits:2});
const peso=n=>nf.format(n);
const cf=new Intl.NumberFormat('en-PH',{notation:'compact',maximumFractionDigits:1});
const group=a=>{const m=[];a.forEach(x=>{const g=m[m.length-1];g&&g[0]===x.date?g[1].push(x):m.push([x.date,[x]])});return m};
const niceMax=v=>{const p=10**Math.floor(Math.log10(v))/2;return Math.ceil(v/p)*p};

// Keyboard handling for iOS Safari.
// iOS never resizes the layout viewport for the keyboard: only the visual viewport shrinks, and iOS also
// pans the page to reveal the field. So we (1) measure the covered area from visualViewport, (2) expose it as
// CSS variables (--kb, --vvh) that sheets and the chat panel use, (3) zero the home-indicator padding while the
// keyboard is up (env(safe-area-inset-bottom) does not drop by itself), and (4) scroll only the field's own
// container, never the page. Values are read only while a text field is focused (iOS 26 reports a stale
// visualViewport offset after the keyboard closes).
const isText=el=>!!el&&/^(INPUT|TEXTAREA)$/.test(el.tagName);
function useViewport(){
  useEffect(()=>{
    const root=document.documentElement,vv=window.visualViewport;let timers=[],last='',prev=0,kt,streak=0,lastChange=-1e9;
    const band=()=>{const m=kbMetrics(innerHeight,vv);return m?{top:m.top,bottom:m.top+m.height}:{top:0,bottom:innerHeight}};
    const sync=()=>{
      const m=isText(document.activeElement)?kbMetrics(innerHeight,vv):null,open=!!m&&m.inset>KB_MIN;
      const inset=open?m.inset:0;
      if(inset!==prev){   // glide when the size jumps in ONE step (iOS); track instantly when it streams every frame
        const now=performance.now();streak=now-lastChange<100?streak+1:0;lastChange=now;
        if(streak>=2){root.classList.remove('kbj')}
        else if(Math.abs(inset-prev)>60&&streak===0){root.classList.add('kbj');clearTimeout(kt);kt=setTimeout(()=>root.classList.remove('kbj'),460)}
      }
      prev=inset;
      root.classList.toggle('kb',open);
      for(const [k,v] of [['--kb',open&&m.inset],['--vvh',open&&m.height],['--vvt',open&&m.top]])v===false?root.style.removeProperty(k):root.style.setProperty(k,v+'px');
      if(open&&(scrollY||scrollX))scrollTo(0,0);
      const key=open?m.inset+'/'+m.height:'';if(key!==last){last=key;dispatchEvent(new Event('kbchange'))}
    };
    const reveal=()=>{
      const el=document.activeElement;if(!isText(el)||!root.classList.contains('kb'))return;
      const sc=el.closest('.sh-b,.scr,.login');if(!sc)return;
      const d=revealDelta((el.closest('.field,.pw,.amtw')||el).getBoundingClientRect(),sc.getBoundingClientRect(),band());
      if(d)sc.scrollTop+=d;
    };
    let rt;const revealSoon=()=>{clearTimeout(rt);rt=setTimeout(reveal,320)};   // once, after the keyboard has settled
    const run=()=>{sync();revealSoon()};
    const burst=ds=>{timers.forEach(clearTimeout);timers=ds.map(d=>setTimeout(sync,d));revealSoon()};
    // A tap on empty space closes the keyboard. 'click' only fires for taps, never for swipes, so scrolling a
    // sheet, the chat or a page keeps the keyboard open.
    const onTap=e=>{const a=document.activeElement;if(isText(a)&&!e.target.closest('input,textarea,select,button,label,a,.amtw'))a.blur()};
    const onIn=()=>burst([0,60,160,320,520]);
    const onOut=()=>burst([60,260,500]);
    const onScroll=()=>{if(root.classList.contains('kb')&&(scrollY||scrollX))scrollTo(0,0)};
    // iOS Safari ignores user-scalable=no, so block pinch / double-tap zoom explicitly.
    const noZoom=e=>e.preventDefault(),multi=e=>{if(e.touches.length>1)e.preventDefault()},wheel=e=>{if(e.ctrlKey)e.preventDefault()};
    ['gesturestart','gesturechange','gestureend'].forEach(t=>document.addEventListener(t,noZoom));
    document.addEventListener('touchmove',multi,{passive:false});document.addEventListener('wheel',wheel,{passive:false});
    addEventListener('focusin',onIn);addEventListener('focusout',onOut);addEventListener('click',onTap);addEventListener('scroll',onScroll,{passive:true});
    vv?.addEventListener('resize',run);vv?.addEventListener('scroll',sync);
    return()=>{['gesturestart','gesturechange','gestureend'].forEach(t=>document.removeEventListener(t,noZoom));document.removeEventListener('touchmove',multi);document.removeEventListener('wheel',wheel);timers.forEach(clearTimeout);clearTimeout(rt);clearTimeout(kt);removeEventListener('click',onTap);removeEventListener('focusin',onIn);removeEventListener('focusout',onOut);removeEventListener('scroll',onScroll);vv?.removeEventListener('resize',run);vv?.removeEventListener('scroll',sync)};
  },[]);
}
function useSwipe(left,right){const s=useRef(null);return{
  onTouchStart:e=>{const t=e.touches[0];s.current=e.target.closest('.hs,.chips,.swc,.sheet,.nosw')?null:{x:t.clientX,y:t.clientY}},
  onTouchEnd:e=>{const a=s.current;if(!a)return;s.current=null;const t=e.changedTouches[0],dx=t.clientX-a.x,dy=t.clientY-a.y;if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.6)dx<0?left():right()}}}

function Num({v}){
  const [d,setD]=useState(v),r=useRef(v);
  useEffect(()=>{let raf;const a=r.current,t0=performance.now();
    const st=t=>{const p=Math.min((t-t0)/800,1),e=1-Math.pow(1-p,4);r.current=a+(v-a)*e;setD(r.current);if(p<1)raf=requestAnimationFrame(st)};
    raf=requestAnimationFrame(st);return()=>cancelAnimationFrame(raf)},[v]);
  return peso(round2(d));
}
const Seg=({opts,val,on})=><div className="seg" style={{'--n':opts.length,'--i':Math.max(0,opts.findIndex(o=>o[0]===val))}}><i/>{opts.map(o=><button type="button" key={o[0]} className={val===o[0]?'on':''} onClick={()=>on(o[0])}>{o[2]&&(I=><I size={16}/>)(o[2])}{o[1]}</button>)}</div>;

export default function App(){
  const [user,setUser]=useState(undefined);
  const [theme,setTheme]=useState(()=>{try{return localStorage.theme||'auto'}catch{return'auto'}});
  useViewport();
  useEffect(()=>{api('/api/auth').then(u=>setUser(u&&u.id?u:null)).catch(()=>setUser(null))},[]);
  useEffect(()=>{
    const mq=matchMedia('(prefers-color-scheme: dark)');
    const ap=()=>{const d=theme==='dark'||theme==='auto'&&mq.matches;document.documentElement.dataset.theme=d?'dark':'light';document.getElementById('tc').content=d?'#000000':'#f2f7f4'};
    ap();try{localStorage.theme=theme}catch{}
    mq.addEventListener('change',ap);return()=>mq.removeEventListener('change',ap)},[theme]);
  if(user===undefined)return <div className="login"><Loader2 className="spin" style={{margin:'auto',color:'var(--pri)'}}/></div>;
  if(!user)return <Login onIn={setUser}/>;
  return <Main key={user.id} onOut={()=>setUser(null)} theme={theme} setTheme={setTheme}/>;
}

function Login({onIn}){
  const [mode,setMode]=useState('login'),[u,setU]=useState(''),[p,setP]=useState(''),[show,setShow]=useState(false),[err,setErr]=useState(''),[busy,setBusy]=useState(false);
  const reg=mode==='register',uOk=/^[a-z0-9_]{3,20}$/i.test(u.trim()),pOk=p.length>=6;
  const go=async e=>{e.preventDefault();if(!uOk||!pOk)return;setErr('');setBusy(true);
    try{onIn(await api('/api/auth',{action:mode,username:u,password:p}))}catch(x){setErr(x.message);setBusy(false)}};
  return <div className="login"><form onSubmit={go} noValidate>
    <div className="logo"><Wallet size={36}/></div>
    <Seg opts={[['login','Sign in'],['register','Create account']]} val={mode} on={m=>{setMode(m);setErr('')}}/>
    <input className={'inp'+(reg&&u&&!uOk?' bad':'')} placeholder="Username" value={u} onChange={e=>setU(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" maxLength={20}/>
    {reg&&u&&!uOk&&<div className="fh bad">3-20 letters, numbers or underscores</div>}
    <div className="pw"><input className={'inp'+(reg&&p&&!pOk?' bad':'')} placeholder="Password" type={show?'text':'password'} value={p} onChange={e=>setP(e.target.value)} autoComplete={reg?'new-password':'current-password'} enterKeyHint="go"/>
      <button type="button" className="ib" aria-label="Toggle password" onClick={()=>setShow(!show)}>{show?<EyeOff size={20}/>:<Eye size={20}/>}</button></div>
    {reg&&p&&!pOk&&<div className="fh bad">At least 6 characters</div>}
    {err&&<div className="err" role="alert">{err}</div>}
    <button className="btn" disabled={busy||!uOk||!pOk}>{busy?<Loader2 className="spin" size={20}/>:reg?'Create account':'Sign in'}</button>
  </form></div>;
}

function Main({onOut,theme,setTheme}){
  const [D,setD]=useState(null),[fresh,setFresh]=useState(null),[tab,setTab]=useState('home'),[sh,setSh]=useState(null),[err,setErr]=useState(''),[toast,setToast]=useState(null),[chatOpen,setChatOpen]=useState(false);
  const load=useCallback(()=>api('/api/data?today='+TODAY()).then(d=>setD({...d,categories:d.categories.filter(c=>c.kind==='expense')})).catch(e=>e.status===401?onOut():setErr(e.message)),[]);
  useEffect(()=>{load();const v=()=>document.visibilityState==='visible'&&load();document.addEventListener('visibilitychange',v);return()=>document.removeEventListener('visibilitychange',v)},[]);
  const say=(msg,undo)=>{const id=Date.now();setToast({msg,undo,id});setTimeout(()=>setToast(t=>t&&t.id===id?null:t),5000)};
  const op=async(t,a,row)=>{const r=await api('/api/data',{t,a,row});
    if(t==='transactions'&&a==='ins'){setFresh(r.id);setTimeout(()=>setFresh(null),2200)}
    if(t==='transactions'&&!(row.kind==='transfer'&&+row.fee>0))setD(d=>({...d,transactions:a==='ins'?[...d.transactions,r]:a==='upd'?d.transactions.map(x=>x.id===r.id?r:x):d.transactions.filter(x=>x.id!==row.id)}));
    else await load()};
  const del=async x=>{try{await op('transactions','del',x);say('Deleted',async()=>{try{await op('transactions','ins',x);say('Restored')}catch(e){say(e.message)}})}catch(e){say(e.message);load()}};
  const logout=async()=>{await api('/api/auth',{action:'logout'}).catch(()=>{});onOut()};
  const S=useMemo(()=>D&&{...D,transactions:[...D.transactions].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id),cm:Object.fromEntries(D.categories.map(c=>[c.id,c])),wm:Object.fromEntries(D.wallets.map(w=>[w.id,w]))},[D]);
  if(!S)return <div className="login">{err?<div className="err" style={{margin:'auto'}}>{err}</div>:<div style={{margin:'auto',width:'100%',maxWidth:560,display:'flex',flexDirection:'column',gap:14}}><div className="sk" style={{height:150}}/><div className="sk" style={{height:60}}/><div className="sk" style={{height:200}}/></div>}</div>;
  const open=(type,row,preset)=>setSh({type,row,preset});
  const goTab=t=>{const o=['home','activity','insights','settings'];document.documentElement.dataset.dir=o.indexOf(t)>=o.indexOf(tab)?'f':'b';setTab(t)};
  const tabs=[['home','Home',House],['activity','Activity',List],null,['insights','Insights',PieChart],['settings','Settings',Settings]];
  return <AskCtx.Provider value={()=>setChatOpen(true)}><Fresh.Provider value={fresh}>
    {tab==='home'&&<Home S={S} open={open} go={goTab} del={del} op={op}/>}
    {tab==='activity'&&<Activity S={S} open={open} del={del}/>}
    {tab==='insights'&&<Insights S={S}/>}
    {tab==='settings'&&<SettingsTab S={S} open={open} op={op} theme={theme} setTheme={setTheme} logout={logout}/>}
    <nav className="tabs">{tabs.map(t=>t?<button key={t[0]} className={'tab'+(tab===t[0]?' on':'')} onClick={()=>goTab(t[0])} aria-label={t[1]}>{(I=><I size={24}/>)(t[2])}{t[1]}</button>:<button key="add" className="add" onClick={()=>open('tx')} aria-label="Add transaction"><Plus size={28} strokeWidth={2.8}/></button>)}</nav>
    {toast&&<div className="toast" key={toast.id} role="status"><Check size={18}/>{toast.msg}{toast.undo&&<button onClick={()=>{toast.undo();setToast(null)}}><Undo2 size={16} style={{display:'inline',verticalAlign:'-3px'}}/> Undo</button>}</div>}
    <div id="modals"/>
    {sh&&<SheetFor sh={sh} S={S} op={op} say={say} close={()=>setSh(null)}/>}
    <Companion S={S} tab={tab} open={chatOpen} setOpen={setChatOpen}/>
  </Fresh.Provider></AskCtx.Provider>;
}

const SUGGEST=['Magkano pa ang natitira ko?','Saan ako pinakamaraming gumastos?','Paano ako makakatipid this week?'];
function Companion({S,tab,open,setOpen}){
  const [chat,setChat]=useState([]),[chatBusy,setChatBusy]=useState(false),[question,setQuestion]=useState(''),[dy,setDy]=useState(0),[dg,setDg]=useState(false),[out,setOut]=useState(false);
  const msgs=useRef(null),y0=useRef(0);
  const toBottom=useCallback((smooth=true)=>{const el=msgs.current;if(el)el.scrollTo({top:el.scrollHeight,behavior:smooth?'smooth':'auto'})},[]);
  useEffect(()=>{toBottom()},[chat,chatBusy,open]);
  useEffect(()=>{const f=()=>setTimeout(()=>toBottom(false),30);addEventListener('kbchange',f);return()=>removeEventListener('kbchange',f)},[toBottom]);
  const ask=async(text)=>{const q=String(text??question).trim();if(!q||chatBusy)return;const prior=chat.slice(-8);setQuestion('');setChat(c=>[...c,{role:'user',text:q}]);setChatBusy(true);try{const now=TODAY(),H=homeStats(S.transactions,S.user,now),periodStart=addD(now,-6),recent=S.transactions.filter(x=>x.date>=periodStart&&x.date<=now),byCategory=S.categories.map(c=>({name:c.name,total:sum(recent.filter(x=>x.category_id===c.id&&x.kind==='expense'))})).filter(c=>c.total>0).sort((a,b)=>b.total-a.total).slice(0,8);const response=await api('/api/ai',{period:`current ${tab} view; last 7 days ${periodStart} to ${now}`,question:q,history:prior,summary:{activeScreen:tab,windowStart:periodStart,windowEnd:now,recentSpent:sum(exp(recent)),recentReceived:sum(inc(recent)),leftToSpend:H.left,safeToday:H.safeToday,daysLeftThisPeriod:H.dl,setAside:H.aside,totalInWallets:H.wallets,spentThisPeriod:H.spentCycle,usualAllowance:S.user.allowance,note:'leftToSpend is the main number. Transfers between wallets are neither spending nor income.',categoryTotals:byCategory,walletBalances:S.wallets.map(w=>({name:w.name,balance:balance(S.transactions,w.id)})),transactionCount:recent.length,visibleCharts:tab==='insights'?{series:'see Insights; summary values and category totals attached'}:'No chart currently visible'}});setChat(c=>[...c,{role:'model',text:response.analysis}])}catch(e){setChat(c=>[...c,{role:'model',text:e.message}])}finally{setChatBusy(false)}};
  const shut=()=>{setOut(true);setTimeout(()=>{setOpen(false);setOut(false);setDy(0)},220)};
  if(!open)return null;
  const can=question.trim()&&!chatBusy;
  return <div className={'companion-wrap'+(out?' out':'')} onClick={shut}><section className={'companion'+(dg?' drag':'')} style={dy?{transform:`translateY(${dy}px)`}:null} role="dialog" aria-label="Bogart AI assistant" onClick={e=>e.stopPropagation()}>
    <header className="shtop" onTouchStart={e=>{y0.current=e.touches[0].clientY;setDg(true)}} onTouchMove={e=>setDy(Math.max(0,e.touches[0].clientY-y0.current))} onTouchEnd={()=>{setDg(false);dy>110?shut():setDy(0)}}>
      <div className="grab"/><div className="companion-head"><span className="companion-mark"><Sparkles size={18}/></span><div className="grow"><b>Bogart</b><small>Kuripot friend</small></div><button className="ib" onClick={shut} aria-label="Close assistant"><X size={20}/></button></div></header>
    <div className="companion-messages" ref={msgs}>
      {!chat.length&&<><p className="bubble model">Uy, ako si Bogart. Kwentuhan tayo tungkol sa budget mo. Tanong ka lang, tutulungan kitang bantayan ang gastos.</p><div className="sugg">{SUGGEST.map(x=><button key={x} className="chip" onClick={()=>ask(x)}>{x}</button>)}</div></>}
      {chat.map((m,i)=><p key={i} className={'bubble '+m.role}>{m.text}</p>)}
      {chatBusy&&<p className="bubble model typing" aria-label="Bogart is typing"><i/><i/><i/></p>}</div>
    <form className="companion-form" onSubmit={e=>{e.preventDefault();ask()}}>
      <input className="inp" value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Tanong kay Bogart…" maxLength={1000} enterKeyHint="send" autoComplete="off" autoCapitalize="sentences" aria-label="Message Bogart"/>
      <button className="btn send" disabled={!can} aria-label="Send"><ArrowUp size={20}/></button></form>
    <small className="companion-note">Budget summaries are sent to Google Gemini.</small>
  </section></div>;
}

function SwipeRow({children,onDel}){
  const [x,setX]=useState(0),[drag,setDrag]=useState(false),[gone,setGone]=useState(false),st=useRef({});
  const start=e=>{const t=e.touches[0];st.current={x:t.clientX,y:t.clientY,b:x,l:null}};
  const move=e=>{const s=st.current,t=e.touches[0],dx=t.clientX-s.x,dy=t.clientY-s.y;
    if(!s.l&&(Math.abs(dx)>8||Math.abs(dy)>8))s.l=Math.abs(dx)>Math.abs(dy)?'h':'v';
    if(s.l==='h'){setDrag(true);setX(Math.max(-220,Math.min(0,s.b+dx)))}};
  const fire=()=>{setX(-600);setGone(true);setTimeout(onDel,280)};
  const end=()=>{if(st.current.l!=='h')return;setDrag(false);x<-180?fire():setX(x<-48?-96:0)};
  return <div className="sw" style={gone?{maxHeight:0,opacity:0}:{maxHeight:90}}>
    <button className="swd" style={{opacity:x<0?1:0}} onClick={fire} aria-label="Delete"><Trash2 size={22} style={{transform:`scale(${Math.min(1,.45+(-x)/110)})`,transition:drag?'none':'transform .3s var(--spring)'}}/></button>
    <div className="swc" onTouchStart={start} onTouchMove={move} onTouchEnd={end} onTouchCancel={end} onClickCapture={e=>{if(x!==0){e.stopPropagation();setX(0)}}} style={{transform:`translateX(${x}px)`,transition:drag?'none':'transform .35s var(--ease)'}}>{children}</div></div>;
}
const Fresh=createContext(null),AskCtx=createContext(()=>{});
const AskBtn=()=>{const ask=useContext(AskCtx);return <button className="ib ask" onClick={ask} aria-label="Ask Bogart"><Sparkles size={20}/></button>};
function Row({x,S,onClick,i,del}){
  const fresh=useContext(Fresh),c=S.cm[x.category_id],isI=x.kind==='income',isA=x.kind==='aside',isT=x.kind==='transfer',w=S.wallets.length>1&&S.wm[x.wallet_id]?.name;
  const col=isT?'#00d4ff':isI||isA?'#2cff8a':c?.color||'#8e8e93';
  const title=isT?`${S.wm[x.wallet_id]?.name||'Wallet'} → ${S.wm[x.to_wallet_id]?.name||'Wallet'}`:x.note||(isI?'Allowance':isA?'Set aside':c?.name||'Uncategorized');
  const sub=isT?(x.note||'Transfer'):[isA&&x.note&&'Set aside',!isI&&!isA&&x.note&&c?.name,w].filter(Boolean).join(' · ');
  const icon=isT?<ArrowLeftRight size={20}/>:isA?<PiggyBank size={20}/>:isI?<ArrowDownLeft size={20}/>:<Ic n={c?.icon}/>;
  return <div className="stg" style={{'--d':Math.min(i,10)}}><SwipeRow onDel={()=>del(x)}><button className={'row'+(fresh===x.id?' fresh':'')} onClick={onClick}>
    <span className="bub" style={{background:col+'24',color:isI||isA?'var(--pri)':col}}>{icon}</span>
    <span className="grow"><b style={{fontWeight:600}}>{title}</b>{sub&&<span className="lbl">{sub}</span>}</span>
    <span className={'amt'+(isI||isA?' inc':isT?' mut':'')}>{isI||isA?'+':''}{peso(x.amount)}</span></button></SwipeRow></div>;
}
const Groups=({list,S,open,del})=>{let i=0;return group(list).map(([d,a])=>{const e=sum(exp(a));return <div key={d}><div className="day"><span>{dayName(d)}</span>{e>0&&<span>{peso(e)}</span>}</div><div className="card" style={{padding:'0 16px',overflow:'hidden'}}>{a.map(x=><Row key={x.id} x={x} S={S} i={i++} del={del} onClick={()=>open('tx',x)}/>)}</div></div>})};
const Empty=({icon:I,text,children})=><div className="empty"><span><I size={28}/></span>{text}{children}</div>;
const Nav=({onPrev,onNext,nextOff})=><div style={{display:'flex',gap:8}}><button className="ib" onClick={onPrev} aria-label="Previous"><ChevronLeft size={20}/></button><button className="ib" onClick={onNext} disabled={nextOff} style={nextOff?{opacity:.35}:null} aria-label="Next"><ChevronRight size={20}/></button></div>;
const Kpi=({icon:I,color,label,children,d=0})=><div className="kpi stg" style={{'--d':d}}><span className="kic" style={{background:color+'24',color}}><I size={18}/></span><span className="lbl">{label}</span><b>{children}</b></div>;

// ---- Wallet cards ----
const CardChip=()=><svg className="wc-chip" width="44" height="34" viewBox="0 0 44 34" aria-hidden="true"><defs><linearGradient id="chipg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f6d27a"/><stop offset=".5" stopColor="#e2b04a"/><stop offset="1" stopColor="#c58f2a"/></linearGradient></defs><rect x=".5" y=".5" width="43" height="33" rx="7" fill="url(#chipg)"/><path d="M.5 12h14M.5 22h14M29.5 12h14M29.5 22h14M15 .5v33M29 .5v33" stroke="#7a5200" strokeOpacity=".45" fill="none"/><rect x="15" y="9" width="14" height="16" rx="3.5" fill="none" stroke="#7a5200" strokeOpacity=".45"/></svg>;
const Contactless=()=><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M8.5 8.5a5 5 0 0 1 0 7"/><path d="M12 6a8.5 8.5 0 0 1 0 12"/><path d="M15.5 3.5a12 12 0 0 1 0 17"/></svg>;
function WalletCard({w,S,open,on,i}){
  const [flip,setFlip]=useState(false),{user,transactions:T}=S,[f,t]=rng(user.period,TODAY(),user.week_start);
  useEffect(()=>{if(!on&&flip){const id=setTimeout(()=>setFlip(false),250);return()=>clearTimeout(id)}},[on,flip]);
  const th=resolveTheme(w),TH=THEMES[th],P=T.filter(x=>x.wallet_id===w.id&&x.date>=f&&x.date<=t);
  const bal=balance(T,w.id),spent=sum(exp(P)),got=sum(inc(P)),go=(e,fn)=>{e.stopPropagation();fn()};
  const toggle=()=>setFlip(v=>!v);
  return <div className={'wcard'+(flip?' flip':'')} data-t={th} style={{'--g':TH.g,'--ac':TH.ac}} role="button" tabIndex={0} aria-pressed={flip} aria-label={`${w.name} card, balance ${peso(bal)}. Tap to flip.`} onClick={toggle} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}}}>
    <div className="wc-in">
      <div className="wc-face front"><div className="wc-deco"/>
        <div className="wc-top"><span className="wc-name">{w.name}</span><span className="wc-cir" aria-hidden="true"><i/><i/></span></div>
        <div className="wc-mid"><CardChip/><Contactless/></div>
        <div className="wc-bot"><span className="wc-lbl">Balance</span><b className={'wc-bal'+(bal<0?' neg':'')}><Num v={bal}/></b></div>
        <RotateCw className="wc-flip" size={16} aria-hidden="true"/></div>
      <div className="wc-face back" aria-hidden={!flip}><div className="wc-deco"/><div className="wc-mag"/>
        <div className="wc-stats"><div><span>Spent</span><b><Num v={spent}/></b></div><div><span>Received</span><b><Num v={got}/></b></div></div>
        <span className="wc-cyc">This {user.period==='week'?'week':'month'}</span>
        <div className="wc-acts"><button tabIndex={flip?0:-1} onClick={e=>go(e,()=>open('tx',null,{kind:'expense',wallet_id:w.id}))}><ArrowUpRight size={16}/>Expense</button><button tabIndex={flip?0:-1} onClick={e=>go(e,()=>open('tx',null,{kind:'income',wallet_id:w.id}))}><ArrowDownLeft size={16}/>Allowance</button><button className="sq" tabIndex={flip?0:-1} aria-label="Transfer money" onClick={e=>go(e,()=>open('tx',null,{kind:'transfer',wallet_id:w.id}))}><ArrowLeftRight size={16}/></button><button className="sq" tabIndex={flip?0:-1} aria-label="Edit wallet" onClick={e=>go(e,()=>open('wallet',w))}><Pencil size={16}/></button></div></div>
    </div></div>;
}
function CardDeck({S,open}){
  const W=S.wallets,ref=useRef(null),[act,setAct]=useState(0),raf=useRef(0);
  const sync=()=>{cancelAnimationFrame(raf.current);raf.current=requestAnimationFrame(()=>{const el=ref.current;if(!el)return;const mid=el.scrollLeft+el.clientWidth/2;let best=0,bd=1e9;[...el.children].forEach((c,i)=>{const d=Math.abs(c.offsetLeft+c.offsetWidth/2-mid);if(d<bd){bd=d;best=i}});setAct(best)})};
  const to=i=>{const el=ref.current,c=el?.children[i];if(c)el.scrollTo({left:c.offsetLeft+c.offsetWidth/2-el.clientWidth/2,behavior:'smooth'})};
  useEffect(()=>()=>cancelAnimationFrame(raf.current),[]);
  const cur=W[Math.min(act,W.length-1)];
  return <><div className="deck" ref={ref} onScroll={sync} aria-label="Wallet cards">
      {W.map((w,i)=><div className={'wslot'+(i===act?' on':'')} key={w.id} style={{'--i':i}}><WalletCard w={w} S={S} open={open} on={i===act}/></div>)}
      <div className={'wslot'+(act>=W.length?' on':'')} style={{'--i':W.length}}><button className="wcard wadd" onClick={()=>open('wallet')} aria-label="Add wallet"><Plus size={28}/><span>New wallet</span></button></div></div>
    <div className="dots" style={{'--ac':cur?THEMES[resolveTheme(cur)].ac:undefined}}>{[...W,{id:'add',name:'New wallet'}].map((w,i)=><button key={w.id} className={i===act?'on':''} onClick={()=>to(i)} aria-label={'Go to '+w.name}/>)}</div></>;
}

function WhySheet({H,word,close}){
  const R=({l,v,strong,tone})=><div className={'why-r'+(strong?' strong':'')}><span>{l}</span><b className={tone}>{v}</b></div>;
  return <FormSheet title="How these numbers work" fields={[]} init={{}} close={close} saveLabel="Got it" onSave={async()=>{}} body={<div className="why">
    <R l="Allowance received" v={peso(H.received)}/><R l="Spent" v={'− '+peso(H.spent)}/><R strong l="Left to spend" v={peso(H.left)} tone={H.left<0?'neg':''}/>
    <div className="why-sep"/><R l={`Days left this ${word}`} v={H.dl}/><R strong l="Safe today" v={peso(H.safeToday)}/>
    <p className="why-n">Safe today is what's left, shared across the days that remain. Spend less today and tomorrow's amount grows. Moving money between your wallets is never counted as spending.{H.aside>0?' Money you set aside is not included.':''}</p></div>}/>;
}
function AllowanceSheet({user,op,close}){
  return <FormSheet title="Your allowance" close={close} saveLabel="Save"
    init={{allowance:user.allowance?String(user.allowance):'',period:user.period,week_start:user.week_start}}
    fields={[{k:'period',type:'seg',opts:[['week','Weekly'],['month','Monthly']]},
      {k:'week_start',label:'Week starts on',type:'chips',show:v=>v.period==='week',opts:()=>[1,2,3,4,5,6,0].map(d=>({id:d,name:DAYS[d].slice(0,3),color:'#2cff8a'}))},
      {k:'allowance',label:v=>`Usual allowance per ${v.period}`,type:'money',ph:'0',check:(v,x)=>+x>LIM?'Amount is too large.':null}]}
    body={<p className="why-n">This sets your pace bar on Home and the Usual shortcut when you add an allowance. It doesn't add money. Use Allowance for that.</p>}
    onSave={async v=>{await op('settings','upd',{allowance:+v.allowance||0,period:v.period,week_start:v.week_start})}}/>;
}
function Home({S,open,go,del,op}){
  const {user,transactions:T,categories:C}=S,td=TODAY(),H=homeStats(T,user,td),word=user.period==='week'?'week':'month',usual=user.allowance;
  const P=T.filter(x=>x.date>=H.from&&x.date<=H.to),bud=C.filter(c=>c.budget>0),used=usual>0?H.spentCycle/usual:0;
  const [m,setM]=useState(false),[why,setWhy]=useState(false),[setup,setSetup]=useState(false);
  useEffect(()=>{const t=requestAnimationFrame(()=>setM(true));return()=>cancelAnimationFrame(t)},[]);
  const stat={start:{c:'',t:'Add your allowance to begin',f:()=>open('tx',null,'income')},over:{c:'bad',t:`Spent ${peso(-H.left)} more than you received`},empty:{c:'warn',t:'All spent for now'},
    short:{c:'warn',t:`At this pace it lasts about ${Math.max(0,Math.floor(H.runway||0))} days`},ok:{c:'',t:`On track · ${H.dl} ${H.dl===1?'day':'days'} left`}}[H.status];
  return <div className="scr"><div className="col">
    <div className="top"><div><h1>This {word}</h1><span className="lbl">{label(user.period,H.from,H.to,td)}</span></div><div className="tbtns"><AskBtn/><button className="ib" onClick={()=>setWhy(true)} aria-label="How these numbers work"><Info size={20}/></button></div></div>
    <div className="hero solo"><div className="lbl">{H.left<0?'Over budget':'Left to spend'}</div><div className="big"><Num v={Math.abs(H.left)}/></div>
      <button className={'pill '+stat.c} onClick={stat.f||(()=>setWhy(true))}>{stat.c==='bad'||stat.c==='warn'?<TriangleAlert size={15}/>:<Sparkles size={15}/>}{stat.t}</button>
      {usual>0?<button className="wk wk-btn" onClick={()=>setSetup(true)} aria-label="Edit your allowance"><span className="wk-t"><span>Spent this {word}</span><b>{peso(H.spentCycle)} of {peso(usual)}<Pencil size={13}/></b></span><span className="wk-bar"><i style={{width:m?Math.min(used,1)*100+'%':'0%',background:used>1?'#ff6b7d':undefined}}/></span></button>
        :<button className="wk-set" onClick={()=>setSetup(true)}><CalendarDays size={18}/><span>Set your {word==='week'?'weekly':'monthly'} allowance</span><ChevronRight size={18}/></button>}
      <div className="wline"><span>In wallets <b>{peso(H.wallets)}</b></span>{H.aside>0&&<span>Set aside <b>{peso(H.aside)}</b></span>}</div></div>
    <CardDeck S={S} open={open}/>
    <div className="qas"><button className="qa p" onClick={()=>open('tx')}><ArrowUpRight size={20}/>Expense</button><button className="qa" onClick={()=>open('tx',null,'income')}><ArrowDownLeft size={20}/>Allowance</button><button className="qa" onClick={()=>open('tx',null,'transfer')}><ArrowLeftRight size={20}/>Transfer</button></div>
    <div className="grid">
      <Kpi d={1} icon={Gauge} color="#2cff8a" label="Safe today"><Num v={Math.round(H.safeToday)}/></Kpi>
      <Kpi d={2} icon={CalendarDays} color="#00d4ff" label="Spent today"><Num v={H.spentToday}/></Kpi>
      <Kpi d={3} icon={TrendingDown} color="#ffb020" label={'This '+word}><Num v={H.spentCycle}/></Kpi></div>
    {bud.length>0&&<><div className="sec">Budgets</div><div className="card" style={{display:'flex',flexDirection:'column',gap:16}}>{bud.map(c=>{const s=sum(exp(P).filter(x=>x.category_id===c.id)),r=s/c.budget;
      return <div key={c.id} style={{display:'flex',flexDirection:'column',gap:8}}><div style={{display:'flex',alignItems:'center',gap:10}}><span className="bub" style={{width:32,height:32,borderRadius:10,background:c.color+'24',color:c.color}}><Ic n={c.icon} size={16}/></span><span className="grow" style={{fontWeight:600}}>{c.name}</span><span className="lbl">{peso(s)} / {peso(c.budget)}</span></div>
      <div className="bar"><i style={{width:m?Math.min(r,1)*100+'%':'0%',background:r>1?'var(--bad)':r>.8?'var(--warn)':c.color}}/></div></div>})}</div></>}
    <div className="sec">Recent<button className="link" onClick={()=>go('activity')}>See all</button></div>
    {T.length?<Groups list={T.slice(0,12)} S={S} open={open} del={del}/>:<Empty icon={Banknote} text="Nothing yet. Add your allowance to begin."/>}
    {why&&<WhySheet H={H} word={word} close={()=>setWhy(false)}/>}
    {setup&&<AllowanceSheet user={user} op={op} close={()=>setSetup(false)}/>}
  </div></div>;
}

function Activity({S,open,del}){
  const [q,setQ]=useState(''),[n,setN]=useState(50),[kind,setKind]=useState('all'),[w,setW]=useState(null);
  const l=q.trim().toLowerCase();
  const L=S.transactions.filter(x=>(kind==='all'||(kind==='income'?x.kind==='income'||x.kind==='aside':x.kind===kind))&&(w===null||x.wallet_id===w||x.to_wallet_id===w)&&(!l||(x.note+' '+(S.cm[x.category_id]?.name||'')).toLowerCase().includes(l)));
  return <div className="scr"><div className="col">
    <div className="top"><h1>Activity</h1><AskBtn/></div>
    <div style={{position:'relative'}}><span style={{position:'absolute',left:14,top:14,color:'var(--mut)'}}><Search size={20}/></span><input className="inp" style={{paddingLeft:44}} type="search" placeholder="Search" value={q} onChange={e=>{setQ(e.target.value);setN(50)}} enterKeyHint="search" autoCapitalize="none" autoCorrect="off"/></div>
    <Seg opts={[['all','All'],['expense','Spent'],['income','Money in'],['transfer','Moved']]} val={kind} on={setKind}/>
    {S.wallets.length>1&&<div className="chips"><button className={'chip'+(w===null?' on':'')} onClick={()=>setW(null)}>All wallets</button>{S.wallets.map(x=><button key={x.id} className={'chip'+(w===x.id?' on':'')} onClick={()=>setW(w===x.id?null:x.id)}><Ic n={x.icon} size={16}/>{x.name}</button>)}</div>}
    {L.length?<><Groups list={L.slice(0,n)} S={S} open={open} del={del}/>{L.length>n&&<button className="btn soft" onClick={()=>setN(n+50)}>Show more</button>}</>:<Empty icon={Search} text="Nothing found"/>}
  </div></div>;
}

const RANGES=[['day','Day'],['week','Week'],['month','Month'],['year','Year'],['all','All time']];
function Insights({S}){
  const {user,transactions:T0,categories:C,wallets:W}=S,[k,setK]=useState('week'),[off,setOff]=useState(0),[w,setW]=useState('all'),[dir,setDir]=useState(''),[sb,setSb]=useState(null),[sl,setSl]=useState(null);
  useEffect(()=>{if(sl===null)return;const t=setTimeout(()=>setSl(null),3500);return()=>clearTimeout(t)},[sl]);
  const T=w==='all'?T0:T0.filter(x=>x.wallet_id==w),td=TODAY(),ref=shift(k,td,off),[f,t]=rng(k,ref,user.week_start);
  const L=T.filter(x=>x.date>=f&&x.date<=t),E=exp(L);
  const from=k==='all'?(L.length?L[L.length-1].date:td):f,to=k==='all'||t>td?td:t,st=stats(L,from,to,td);
  const [pf,pt]=k==='all'?['','']:rng(k,shift(k,td,off-1),user.week_start),pv=k==='all'?0:sum(exp(T.filter(x=>x.date>=pf&&x.date<=pt))),delta=pv?(st.spent-pv)/pv:null;
  const cats=C.map(c=>({c,v:sum(E.filter(x=>x.category_id===c.id))})).concat([{c:{id:0,name:'Other',icon:'tag',color:'#94a3b8'},v:sum(E.filter(x=>!S.cm[x.category_id]))}]).filter(a=>a.v>0).sort((a,b)=>b.v-a.v),top=cats[0];
  const monthly=k==='year'||k==='all',B=buckets(k,f,t,from,to,L),Bl=B.filter(b=>monthly||b.key<=td);
  let ce=0,ci=0;const cs=Bl.map(b=>({e:(ce+=b.e),i:(ci+=b.i)}));
  const mx=niceMax(Math.max(1,...B.map(b=>b.e))),X0=36,Wd=316-X0,bw=Wd/Math.max(B.length,1),u=Math.min(bw*.62,20),H=100;
  const ml=niceMax(Math.max(1,ce,ci)),xs=i=>X0+(Bl.length>1?i/(Bl.length-1):0)*Wd,ys=v=>H-v/ml*H+4;
  const path=key=>cs.map((p,i)=>`${i?'L':'M'}${xs(i).toFixed(1)} ${ys(p[key]).toFixed(1)}`).join('');
  const wd=st.elapsed>=7&&st.spent>0?weekdayAvg(L,from,to,user.week_start):null,wmax=wd&&Math.max(...wd.map(x=>x.avg)),wtop=wd&&wd.find(x=>x.avg===wmax);
  const R=2*Math.PI*38;let acc=0;const sbk=B[sb],pt2=cs[sl];
  const tips=[top&&{i:PieChart,t:`${top.c.name} is ${Math.round(top.v/st.spent*100)}% of your spending`},wtop&&{i:CalendarDays,t:`You spend the most on ${DAYS[wtop.d]}s`},st.rate!==null&&{i:PiggyBank,t:st.rate>=0?`You kept ${Math.round(st.rate*100)}% of your allowance`:`You spent ${peso(-st.saved)} more than you received`}].filter(Boolean);
  const move=e=>{const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*320;setSl(Math.max(0,Math.min(Bl.length-1,Math.round((x-X0)/Wd*(Bl.length-1)))))};
  const go=n=>{if(k==='all'||off+n>0)return;setDir(n>0?'dl':'dr');setOff(off+n);setSb(null);setSl(null)};
  const sw=useSwipe(()=>go(1),()=>go(-1));
  return <div className="scr" {...sw}><div className={'col '+dir} key={k+off+w}>
    <div className="top"><h1>Insights</h1><div className="tbtns">{k!=='all'&&<Nav onPrev={()=>go(-1)} onNext={()=>go(1)} nextOff={off>=0}/>}<AskBtn/></div></div>
    <div style={{display:'flex',gap:10}}>
      <select className="inp" value={k} onChange={e=>{setK(e.target.value);setOff(0);setSb(null);setSl(null)}} aria-label="Period">{RANGES.map(r=><option key={r[0]} value={r[0]}>{r[1]}</option>)}</select>
      {W.length>1&&<select className="inp" value={w} onChange={e=>setW(e.target.value)} aria-label="Wallet"><option value="all">All wallets</option>{W.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select>}</div>
    <div className="hero"><div style={{minWidth:0}}><div className="lbl">{label(k,f,t,ref)} · Spent</div><div className="big"><Num v={st.spent}/></div>
      <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>{delta!==null&&<span className={'pill '+(delta>0?'warn':'')}>{delta>0?<TrendingUp size={15}/>:<TrendingDown size={15}/>}{Math.abs(Math.round(delta*100))}% vs previous</span>}
      {st.received>0&&<span className="pill"><PiggyBank size={15}/>Saved {peso(st.saved)}</span>}</div></div>
      {B.length>1&&<svg width="104" height="64" viewBox="0 0 104 64" style={{flex:'none',alignSelf:'flex-end'}} aria-hidden="true">{B.map((b,i)=>{const w=104/B.length,h=Math.max(b.e/Math.max(1,...B.map(x=>x.e))*58,b.e?3:1.5);return <rect key={b.key} className="gb" x={i*w+w*.16} y={62-h} width={w*.68} height={h} rx="2.5" fill="var(--rg,#fff)" opacity={b.e?.9:.25} style={{animationDelay:i*22+'ms'}}/>})}</svg>}</div>
    <div className="grid">
      <Kpi d={1} icon={ArrowDownLeft} color="#2cff8a" label="Received"><Num v={st.received}/></Kpi>
      <Kpi d={2} icon={PiggyBank} color={st.saved<0?'#ff4d6a':'#00d4ff'} label="Saved"><Num v={st.saved}/></Kpi>
      <Kpi d={3} icon={Percent} color="#b388ff" label="Savings rate">{st.rate===null?'–':Math.round(st.rate*100)+'%'}</Kpi>
      <Kpi d={4} icon={TrendingDown} color="#ffb020" label="Daily avg"><Num v={Math.round(st.avg)}/></Kpi>
      <Kpi d={5} icon={CalendarCheck} color="#5eead4" label="No-spend">{st.noSpend}</Kpi>
      <Kpi d={6} icon={Flame} color="#ff6b9d" label="Largest"><Num v={st.largest}/></Kpi></div>
    {!L.length?<Empty icon={PieChart} text="No activity in this period"/>:<>
    {tips.length>0&&<div className="card stg" style={{padding:'6px 16px'}}>{tips.map((x,i)=><div className="ins" key={i}><span className="kic" style={{background:'color-mix(in srgb,var(--pri) 16%,transparent)',color:'var(--pri)',margin:0}}><x.i size={18}/></span>{x.t}</div>)}</div>}
    {Bl.length>1&&st.received>0&&<div className="card stg"><div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',marginBottom:10,gap:8}}><span className="lbl">{pt2?Bl[sl].full:'Spent vs received'}</span>{pt2?<span style={{fontWeight:700,fontSize:14}}><span className="neg">{peso(pt2.e)}</span> · <span className="inc">{peso(pt2.i)}</span></span>:<span className="lbl" style={{display:'flex',gap:10}}><span><span className="neg">●</span> Spent</span><span><span className="inc">●</span> Received</span></span>}</div>
      <svg className="nosw" viewBox="0 0 320 128" width="100%" style={{touchAction:'pan-y'}} onPointerDown={move} onPointerMove={e=>e.buttons||e.pointerType==='touch'?move(e):null} role="img" aria-label="Cumulative spent and received">
        <defs><linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--bad)" stopOpacity=".28"/><stop offset="1" stopColor="var(--bad)" stopOpacity="0"/></linearGradient></defs>
        {[0,.5,1].map(g=><g key={g}><line x1={X0} x2="316" y1={H-g*H+4} y2={H-g*H+4} stroke="var(--line)" strokeDasharray={g?'3 4':''}/><text x={X0-6} y={H-g*H+7} textAnchor="end" fontSize="9" fill="var(--mut)">{cf.format(ml*g)}</text></g>)}
        <path className="fadein" d={path('e')+`L${xs(cs.length-1)} ${H+4}L${xs(0)} ${H+4}Z`} fill="url(#ar)"/>
        <path className="fadein" d={path('i')} fill="none" stroke="var(--pri)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="5 5"/>
        <path className="ln" pathLength="1" d={path('e')} fill="none" stroke="var(--bad)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/>
        {pt2&&<g><line x1={xs(sl)} x2={xs(sl)} y1="4" y2={H+4} stroke="var(--mut)" strokeDasharray="2 3"/><circle cx={xs(sl)} cy={ys(pt2.e)} r="4.5" fill="var(--bad)"/><circle cx={xs(sl)} cy={ys(pt2.i)} r="4.5" fill="var(--pri)"/></g>}
        {Bl.map((b,i)=>(Bl.length<=12||i%5===0)&&<text key={b.key} x={xs(i)} y="124" textAnchor="middle" fontSize="9" fill="var(--mut)">{b.l}</text>)}</svg></div>}
    {B.length>1&&<div className="card stg" style={{'--d':1}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',marginBottom:10}}><span className="lbl">{sbk?sbk.full:k==='week'||k==='month'?'Daily spending':'Monthly spending'}</span><b style={{fontSize:18,letterSpacing:-.4}}>{peso(sbk?sbk.e:st.spent)}</b></div>
      <svg viewBox="0 0 320 128" width="100%" role="img" aria-label="Spending chart">
        <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--pri)"/><stop offset="1" stopColor="var(--pri2)" stopOpacity=".55"/></linearGradient></defs>
        {[0,.5,1].map(g=><g key={g}><line x1={X0} x2="316" y1={H-g*H+4} y2={H-g*H+4} stroke="var(--line)" strokeDasharray={g?'3 4':''}/><text x={X0-6} y={H-g*H+7} textAnchor="end" fontSize="9" fill="var(--mut)">{cf.format(mx*g)}</text></g>)}
        {B.map((b,i)=>{const x=X0+i*bw,h=b.e/mx*H;return <g key={b.key} onClick={()=>setSb(sb===i?null:i)}>
          <rect x={x} y="0" width={bw} height="116" fill="transparent"/>
          <rect className="gb" x={x+(bw-u)/2} y={H-h+4} width={u} height={Math.max(h,b.e?3:0)} rx={Math.min(u/2,6)} fill="url(#bg)" opacity={sb===null||sb===i?1:.3} style={{animationDelay:i*18+'ms',transition:'opacity .25s'}}/>
          {(B.length<=12||i%5===0)&&<text x={x+bw/2} y="124" textAnchor="middle" fontSize="9" fill={sb===i?'var(--tx)':'var(--mut)'} fontWeight={sb===i?700:500}>{b.l}</text>}</g>})}</svg></div>}
    {wd&&<div className="card stg" style={{'--d':2}}><div className="lbl" style={{marginBottom:12}}>Average by weekday</div>
      <div style={{display:'flex',gap:8,alignItems:'flex-end',height:110}}>{wd.map((x,i)=><div key={x.d} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',gap:6,height:'100%',justifyContent:'flex-end'}}>
        <div className="gb" style={{width:'100%',height:Math.max(x.avg/wmax*80,x.avg?4:2)+'px',borderRadius:8,background:x.avg===wmax?'var(--pri)':'var(--fill)',boxShadow:x.avg===wmax?'0 0 18px -4px var(--glow)':'none',animationDelay:i*40+'ms'}}/><span className="lbl" style={{fontWeight:x.avg===wmax?700:500,color:x.avg===wmax?'var(--pri)':undefined}}>{DAYS[x.d][0]}</span></div>)}</div></div>}
    {cats.length>0&&<div className="card stg" style={{'--d':3}}><div className="lbl" style={{marginBottom:6}}>By category</div>
      <div style={{display:'flex',justifyContent:'center'}}><svg width="190" height="190" viewBox="0 0 100 100"><g style={{transform:'rotate(-90deg)',transformOrigin:'50% 50%'}}><circle cx="50" cy="50" r="38" fill="none" stroke="var(--fill)" strokeWidth="11"/>{cats.map(a=>{const len=a.v/st.spent*R,o=-acc;acc+=len;return <circle className="draw" key={a.c.id} cx="50" cy="50" r="38" fill="none" stroke={a.c.color} strokeWidth="11" strokeDasharray={`${Math.max(len-1,0)} ${R}`} strokeDashoffset={o}/>})}</g>
        <text x="50" y="49" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--tx)">{'₱'+cf.format(st.spent)}</text><text x="50" y="59" textAnchor="middle" fontSize="5" fill="var(--mut)">{st.count} expenses</text></svg></div>
      {cats.map(a=><div className="leg" key={a.c.id}><div><span className="bub" style={{width:34,height:34,borderRadius:11,background:a.c.color+'24',color:a.c.color}}><Ic n={a.c.icon} size={17}/></span><span className="grow" style={{fontWeight:600}}>{a.c.name}</span><span className="amt">{peso(a.v)}</span><span className="lbl" style={{width:38,textAlign:'right'}}>{Math.round(a.v/st.spent*100)}%</span></div>
        <div className="bar" style={{height:6}}><i style={{width:a.v/cats[0].v*100+'%',background:a.c.color}}/></div></div>)}</div>}</>}
  </div></div>;
}

function SettingsTab({S,open,op,theme,setTheme,logout}){
  const {user,wallets:W,categories:C,recurring:Rc,transactions:T}=S,[a,setA]=useState(user.allowance?String(user.allowance):''),[msg,setMsg]=useState('');
  const save=async p=>{setMsg('');try{await op('settings','upd',{allowance:+a||0,period:user.period,week_start:user.week_start,...p})}catch(e){setMsg(e.message)}};
  const Item=({icon,name,sub,onClick,color,I,g})=><button className="row" onClick={onClick}><span className="bub" style={g?{background:g,color:'#fff'}:{background:(color||'#8e8e93')+'24',color:color||'var(--mut)'}}>{I?<I size={20}/>:<Ic n={icon}/>}</span><span className="grow"><b style={{fontWeight:600}}>{name}</b>{sub&&<span className="lbl">{sub}</span>}</span><ChevronRight size={18} color="var(--mut)"/></button>;
  const Add=({onClick,text})=><button className="row" onClick={onClick} style={{color:'var(--pri)',fontWeight:600}}><span className="bub" style={{background:'var(--fill)'}}><Plus size={20}/></span>{text}</button>;
  const exportCsv=()=>{
    const q=v=>{let t=String(v??'');if(/^[=+\-@\t\r]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"'};
    const rows=[['Date','Type','Wallet','To wallet','Category','Amount','Note'],...[...T].sort((x,y)=>x.date.localeCompare(y.date)).map(x=>[x.date,({income:'Allowance',aside:'Set aside',transfer:'Transfer'}[x.kind]||'Expense'),S.wm[x.wallet_id]?.name,S.wm[x.to_wallet_id]?.name,S.cm[x.category_id]?.name,x.amount,x.note])];
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv'}));
    a.download='budget-'+TODAY()+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};
  const L={padding:'0 16px',overflow:'hidden'};
  return <div className="scr"><div className="col">
    <div className="top"><h1>Settings</h1><AskBtn/></div>
    <div className="sec">Allowance cycle</div>
    <div className="card" style={{display:'flex',flexDirection:'column',gap:14}}>
      <Seg opts={[['week','Weekly'],['month','Monthly']]} val={user.period} on={p=>save({period:p})}/>
      {user.period==='week'&&<select className="inp" value={user.week_start} onChange={e=>save({week_start:+e.target.value})} aria-label="Week starts on">{DAYS.map((d,i)=><option key={d} value={i}>Week starts {d}</option>)}</select>}
      <div className="field"><span className="lbl">Your usual allowance (shown as your pace on Home)</span>
        <input className={'inp'+(msg?' bad':'')} inputMode="decimal" placeholder="0" value={fmtAmt(a)} onChange={e=>setA(cleanAmt(e.target.value))} onBlur={()=>+a!==user.allowance&&save()} enterKeyHint="done" onKeyDown={e=>e.key==='Enter'&&e.target.blur()} aria-label="Usual allowance"/>{msg&&<div className="err">{msg}</div>}</div>
    </div>
    <div className="sec">Wallets</div><div className="card" style={L}>{W.map(w=><Item key={w.id} icon={w.icon} g={THEMES[resolveTheme(w)].g} name={w.name} sub={peso(balance(T,w.id))} onClick={()=>open('wallet',w)}/>)}<Add text="Add wallet" onClick={()=>open('wallet')}/></div>
    <div className="sec">Categories</div><div className="card" style={L}>{C.map(c=><Item key={c.id} icon={c.icon} color={c.color} name={c.name} sub={c.budget?peso(c.budget)+' budget':'No budget'} onClick={()=>open('cat',c)}/>)}<Add text="Add category" onClick={()=>open('cat')}/></div>
    <div className="sec">Recurring</div><div className="card" style={L}>{Rc.map(r=><Item key={r.id} I={r.kind==='income'?ArrowDownLeft:null} icon={S.cm[r.category_id]?.icon} color={r.kind==='income'?'#2cff8a':S.cm[r.category_id]?.color} name={(r.note||(r.kind==='income'?'Allowance':S.cm[r.category_id]?.name)||'Recurring')+' · '+peso(r.amount)} sub={`${r.freq}, next ${fd(r.next_date)}`} onClick={()=>open('rec',r)}/>)}<Add text="Add recurring" onClick={()=>open('rec')}/></div>
    <div className="sec">Data</div><div className="card" style={L}><Item I={Download} color="#00d4ff" name="Export to CSV" sub={T.length+' transactions'} onClick={exportCsv}/></div>
    <div className="sec">Appearance</div>
    <Seg opts={[['light','Light',Sun],['dark','Dark',Moon],['auto','Auto',Palette]]} val={theme} on={setTheme}/>
    <div className="lbl" style={{textAlign:'center',marginTop:6}}>Signed in as {S.user.username}</div>
    <button className="btn red" onClick={logout}><LogOut size={20}/>Sign out</button>
    <span style={{height:8}}/>
  </div></div>;
}

function Field({f,v,set}){
  const val=v[f.k];
  if(f.type==='amount')return <div className="field"><div className="amtw"><span>₱</span><input inputMode="decimal" placeholder="0" value={fmtAmt(val)} style={{width:Math.max(fmtAmt(val).length,1)+.6+'ch'}} onChange={e=>{const el=e.target;el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump');set(f.k,cleanAmt(el.value))}} autoFocus={f.auto} enterKeyHint="next" aria-label="Amount"/></div>
    {f.quick&&<div className="qk">{f.quick(v).map(([l,fn])=><button type="button" key={l} onClick={()=>set(f.k,cleanAmt(String(round2(+fn(val||'0')))))}>{l}</button>)}</div>}</div>;
  if(f.type==='hint'){const t=f.text(v);return t?<div className="hint"><TriangleAlert size={18}/>{t}</div>:null}
  if(f.type==='switch')return <button type="button" role="switch" aria-checked={!!val} className={'swt'+(val?' on':'')} onClick={()=>set(f.k,!val)}><span className="swt-t"><b>{f.label}</b><small>{f.sub}</small></span><span className="swt-k"><i/></span></button>;
  const body=(()=>{switch(f.type){
    case'seg':return <Seg opts={f.opts} val={val} on={x=>set(f.k,x)}/>;
    case'chips':return <div className="chips">{f.opts(v).map(c=><button type="button" key={c.id} className={'chip'+(val===c.id?' on':'')} style={{'--c':c.color}} onClick={()=>set(f.k,c.id)}>{c.icon&&<span style={{color:val===c.id?'#06130b':c.color}}><Ic n={c.icon} size={16}/></span>}{c.name}</button>)}</div>;
    case'icons':return <div className="igrid">{(f.set||Object.keys(IC)).map(n=><button type="button" key={n} className={'ig'+(val===n?' on':'')} onClick={()=>set(f.k,n)} aria-label={n}><Ic n={n}/></button>)}</div>;
    case'themes':return <div className="igrid">{['auto',...Object.keys(THEMES)].map(k=><button type="button" key={k} className={'thm'+(val===k?' on':'')} style={k==='auto'?null:{background:THEMES[k].g}} onClick={()=>set(f.k,k)} aria-label={k==='auto'?'Automatic color':THEMES[k].n}>{k==='auto'?<span>Auto</span>:val===k&&<Check size={18}/>}</button>)}</div>;
    case'colors':return <div className="igrid">{COLORS.map(c=><button type="button" key={c} className={'sww'+(val===c?' on':'')} style={{background:c}} onClick={()=>set(f.k,c)} aria-label={c}/>)}</div>;
    case'date':return <div style={{display:'flex',flexDirection:'column',gap:8}}>{f.quick&&<div className="chips tight">{quickDates(TODAY()).map(q=><button type="button" key={q.d} className={'chip'+(val===q.d?' on':'')} onClick={()=>set(f.k,q.d)}>{q.label}</button>)}</div>}<input className="inp" type="date" value={val} max={f.quick?TODAY():undefined} onChange={e=>set(f.k,e.target.value)} style={{minWidth:0}}/></div>;
    case'money':return <input className="inp" inputMode="decimal" placeholder={f.ph||'0'} value={fmtAmt(val??'')} onChange={e=>set(f.k,cleanAmt(e.target.value))} enterKeyHint="done"/>;
    default:return <input className="inp" placeholder={f.ph} value={val??''} onChange={e=>set(f.k,e.target.value)} enterKeyHint="done" autoCapitalize="sentences" maxLength={f.max||80}/>}})();
  return <div className="field"><span className="lbl">{typeof f.label==='function'?f.label(v):f.label}</span>{body}</div>;
}

function FormSheet({title,fields,init,onSave,onDelete,warn,close,derive,body,saveLabel}){
  const [v,setV]=useState(init),[err,setErr]=useState(''),[busy,setBusy]=useState(false),[ask,setAsk]=useState(false),[out,setOut]=useState(false),[shake,setShake]=useState(false),[dy,setDy]=useState(0),[dg,setDg]=useState(false),y0=useRef(0);
  const set=(k,x)=>{setErr('');setV(o=>({...o,[k]:x,...(derive?derive(o,k,x):{})}))};
  const shut=()=>{setOut(true);setTimeout(close,260)};
  const fail=m=>{setErr(m);setShake(true);setTimeout(()=>setShake(false),420)};
  const run=async fn=>{setErr('');setBusy(true);try{await fn();shut()}catch(e){fail(e.message);setBusy(false)}};
  const submit=()=>{for(const f of fields){if((f.show&&!f.show(v))||!f.check)continue;const m=f.check(v,v[f.k]);if(m)return fail(m)}run(()=>onSave(v))};
  return createPortal(<div className={'scrim'+(out?' out':'')} onClick={shut}><div className={'sheet'+(dg?' drag':'')} style={dy?{transform:`translateY(${dy}px)`}:null} role="dialog" aria-label={title} onClick={e=>e.stopPropagation()}>
    <div className="shtop" onTouchStart={e=>{y0.current=e.touches[0].clientY;setDg(true)}} onTouchMove={e=>setDy(Math.max(0,e.touches[0].clientY-y0.current))} onTouchEnd={()=>{setDg(false);dy>110?shut():setDy(0)}}>
      <div className="grab"/><div className="sh-h"><b>{title}</b><button className="ib" onClick={shut} aria-label="Close"><X size={20}/></button></div></div>
    <div className={'sh-b'+(shake?' shake':'')} onKeyDown={e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();submit()}}}>
      {fields.filter(f=>!f.show||f.show(v)).map(f=><Field key={f.k} f={f} v={v} set={set}/>)}{body}{err&&<div className="err" role="alert">{err}</div>}</div>
    <div className="sh-f"><button className="btn" onClick={submit} disabled={busy}>{busy?<Loader2 className="spin" size={20}/>:(saveLabel||'Save')}</button>
      {onDelete&&(ask?<><div className="hint">{warn||'This cannot be undone.'}</div><button className="btn red" disabled={busy} onClick={()=>run(onDelete)}><Trash2 size={18}/>Confirm delete</button></>:<button className="btn red" onClick={()=>setAsk(true)}><Trash2 size={18}/>Delete</button>)}</div>
  </div></div>,document.getElementById('modals')||document.getElementById('root'));
}

function SheetFor({sh,S,op,say,close}){
  const {type,row,preset}=sh,{categories:C,wallets:W,transactions:T,user}=S,n=row?.id,first=C[0]?.id??null;
  const lw=(()=>{try{const i=+localStorage.lw;return W.some(w=>w.id===i)?i:W[0].id}catch{return W[0].id}})();
  const kinds=[['expense','Expense',ArrowUpRight],['income','Allowance',ArrowDownLeft],['transfer','Transfer',ArrowLeftRight]];
  const catF={k:'category_id',label:'Category',type:'chips',opts:()=>C,show:v=>v.kind==='expense',check:(v,x)=>C.length&&!x?'Pick a category.':null};
  const wopts=f=>v=>W.filter(w=>f(w,v)).map(w=>({id:w.id,name:w.name,icon:w.icon,color:THEMES[resolveTheme(w)].ac}));
  const walF={k:'wallet_id',label:v=>v.kind==='transfer'?'From':'Wallet',type:'chips',opts:wopts(()=>true),show:()=>W.length>1};
  const toF={k:'to_wallet_id',label:'To',type:'chips',opts:wopts((w,v)=>w.id!==v.wallet_id),show:v=>v.kind==='transfer',check:(v,x)=>v.kind==='transfer'&&(!x||x===v.wallet_id)?'Choose where the money goes.':null};
  const needTwo={k:'_nt',type:'hint',text:v=>v.kind==='transfer'&&W.length<2?'Add a second wallet in Settings to move money between wallets.':null};
  const amtChk=(v,x)=>!(+x>0)?'Enter an amount.':+x>LIM?'Amount is too large.':null;
  const nameChk=(list,self)=>(v,x)=>{const s=x.trim();return!s?'Name is required.':s.length>24?'Max 24 characters.':list.some(o=>o.id!==self&&o.name.toLowerCase()===s.toLowerCase())?'That name already exists.':null};
  const sv=async(t,x)=>{await op(t,n?'upd':'ins',x);say(n?'Updated':'Saved')},del=(t,m)=>n?async()=>{await op(t,'del',{id:n});say(m)}:null;
  const prep=v=>{const k=v.kind==='income'&&v.aside?'aside':v.kind;return{...v,kind:k,category_id:k==='expense'?v.category_id:null,to_wallet_id:k==='transfer'?v.to_wallet_id:null,fee:k==='transfer'?(+v.fee||0):0,amount:+v.amount,note:(v.note||'').trim()}};
  const other=id=>(W.find(w=>w.id!==id)||{}).id??null;
  const derive=(o,k,x)=>{
    if(k==='kind'&&x==='transfer'&&(!o.to_wallet_id||o.to_wallet_id===o.wallet_id))return{to_wallet_id:other(o.wallet_id)};
    if(k==='wallet_id'&&o.kind==='transfer'&&o.to_wallet_id===x)return{to_wallet_id:other(x)};return{}};
  const over=v=>{const a=+v.amount,w=W.find(x=>x.id===v.wallet_id);if(!(v.kind==='expense'||v.kind==='transfer')||!(a>0)||!w)return null;
    const back=row&&row.wallet_id===w.id&&(row.kind==='expense'||row.kind==='transfer')?row.amount:0,b=Math.max(0,balance(T,w.id)+back);return a>b?`${w.name} has ${peso(b)}. This goes ${peso(a-b)} over.`:null};
  const quick=v=>v.kind==='expense'?[20,50,100,200].map(x=>['+'+x,c=>+c+x]):[...(v.kind==='income'&&user.allowance>0?[['Usual '+peso(user.allowance),()=>String(user.allowance)]]:[]),...(v.kind==='income'?[500,1000,2000]:[100,500,1000]).map(x=>['+'+x,c=>+c+x])];
  if(type==='tx'){
    const rk=row?(row.kind==='aside'?'income':row.kind):null,k0=(preset&&preset.kind)||preset||'expense';
    const w0=preset&&preset.wallet_id&&W.some(x=>x.id===preset.wallet_id)?preset.wallet_id:lw;
    return <FormSheet title={n?({expense:'Edit expense',income:'Edit allowance',transfer:'Edit transfer'}[rk]):'New entry'} close={close} derive={derive} onDelete={del('transactions','Deleted')}
      init={row?{...row,kind:rk,aside:row.kind==='aside',amount:String(row.amount),fee:'',to_wallet_id:row.to_wallet_id??null}:{kind:k0,amount:'',category_id:first,wallet_id:w0,to_wallet_id:k0==='transfer'?other(w0):null,aside:false,fee:'',date:TODAY(),note:''}}
      fields={[{k:'kind',type:'seg',opts:kinds},{k:'amount',type:'amount',auto:!n,quick,check:amtChk},{k:'_o',type:'hint',text:over},catF,walF,toF,needTwo,
        {k:'fee',label:'Fee (optional)',type:'money',ph:'0',show:v=>v.kind==='transfer'&&!n,check:(v,x)=>+x>LIM?'Fee is too large.':null},
        {k:'aside',type:'switch',label:'Set aside',sub:'Not part of your allowance, like savings or gifts',show:v=>v.kind==='income'},
        {k:'date',label:'Date',type:'date',quick:1,check:(v,x)=>!x||isNaN(Date.parse(x))?'Enter a valid date.':x>TODAY()?'Date cannot be in the future.':null},{k:'note',label:'Note',ph:'Optional'}]}
      onSave={v=>{try{localStorage.lw=v.wallet_id}catch{}return sv('transactions',prep(v))}}/>;
  }
  if(type==='wallet')return <FormSheet title={n?'Edit wallet':'New wallet'} close={close} onDelete={W.length>1?del('wallets','Wallet deleted'):null} warn="Its transactions and transfers will be deleted too."
    init={row?{...row,theme:row.theme||'auto'}:{name:'',icon:'wallet',theme:'auto'}}
    fields={[{k:'name',label:'Name',ph:'e.g. GCash',max:24,check:nameChk(W,n)},{k:'theme',label:'Card color',type:'themes'},{k:'icon',label:'Icon',type:'icons',set:WICONS}]}
    onSave={v=>sv('wallets',{...v,name:v.name.trim()})}/>;
  if(type==='cat')return <FormSheet title={n?'Edit category':'New category'} close={close} onDelete={del('categories','Category deleted')} warn="Past expenses keep their amounts but lose the category."
    init={row?{...row,budget:row.budget?String(row.budget):''}:{name:'',kind:'expense',icon:'tag',color:COLORS[0],budget:''}}
    fields={[{k:'name',label:'Name',max:24,check:nameChk(C,n)},{k:'budget',label:'Budget per cycle (optional)',type:'money',check:(v,x)=>+x>LIM?'Budget is too large.':null},{k:'icon',label:'Icon',type:'icons'},{k:'color',label:'Color',type:'colors'}]}
    onSave={v=>sv('categories',{...v,name:v.name.trim(),kind:'expense',budget:+v.budget>0?+v.budget:null})}/>;
  return <FormSheet title={n?'Edit recurring':'New recurring'} close={close} onDelete={del('recurring','Recurring deleted')}
    init={row?{...row,amount:String(row.amount)}:{kind:'expense',amount:'',category_id:first,wallet_id:lw,freq:'weekly',next_date:TODAY(),note:'',active:true}}
    fields={[{k:'kind',type:'seg',opts:kinds.slice(0,2)},{k:'amount',type:'amount',check:amtChk},catF,walF,{k:'freq',label:'Repeats',type:'seg',opts:[['daily','Daily'],['weekly','Weekly'],['monthly','Monthly']]},{k:'next_date',label:'Next date',type:'date',check:(v,x)=>!x||isNaN(Date.parse(x))?'Enter a valid date.':null},{k:'note',label:'Note',ph:'Optional'}]}
    onSave={v=>sv('recurring',prep(v))}/>;
}
