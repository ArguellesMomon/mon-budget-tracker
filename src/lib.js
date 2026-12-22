const p2=n=>String(n).padStart(2,'0');
export const ymd=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
export const pd=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
export const TODAY=()=>ymd(new Date());
export const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
export const rng=(k,ref,ws)=>{const d=pd(ref);
  if(k==='day')return[ref,ref];
  if(k==='week'){const f=addD(ref,-((d.getDay()-ws+7)%7));return[f,addD(f,6)]}
  if(k==='month')return[ymd(new Date(d.getFullYear(),d.getMonth(),1)),ymd(new Date(d.getFullYear(),d.getMonth()+1,0))];
  if(k==='year')return[`${d.getFullYear()}-01-01`,`${d.getFullYear()}-12-31`];
  return['0000-01-01','9999-12-31']};
export const shift=(k,ref,n)=>{const d=pd(ref);
  if(k==='day')return addD(ref,n);if(k==='week')return addD(ref,7*n);
  if(k==='month')return ymd(new Date(d.getFullYear(),d.getMonth()+n,1));
  if(k==='year')return ymd(new Date(d.getFullYear()+n,0,1));return ref};
export const nDays=(a,b)=>Math.max(1,Math.round((pd(b)-pd(a))/864e5)+1);
export const round2=n=>Math.round(n*100)/100;
export const sum=a=>a.reduce((s,x)=>s+x.amount,0);
export const exp=a=>a.filter(x=>x.kind==='expense');
export const inc=a=>a.filter(x=>x.kind==='income');
// Entry kinds: expense (spent) | income (weekly allowance received) | aside (money kept aside, not part of the allowance)
// | transfer (between your own wallets: moves money, is never spending or income).
export const asideOf=a=>a.filter(x=>x.kind==='aside');
export const balance=(T,wid)=>{
  if(wid==null)return round2(sum(inc(T))+sum(asideOf(T))-sum(exp(T)));   // transfers cancel out
  let b=0;
  for(const x of T){
    if(x.kind==='transfer'){if(x.wallet_id===wid)b-=x.amount;if(x.to_wallet_id===wid)b+=x.amount}
    else if(x.wallet_id===wid)b+=x.kind==='expense'?-x.amount:x.amount;
  }
  return round2(b);
};
export const cleanAmt=raw=>{const [i,...r]=String(raw).replace(/[^\d.]/g,'').split('.');const n=i.replace(/^0+(?=\d)/,'').slice(0,7);return r.length?n+'.'+r.join('').slice(0,2):n};
export const fmtAmt=s=>{const [i,d]=String(s).split('.');return i.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(d!==undefined?'.'+d:'')};
export const stats=(L,from,to,today)=>{
  const E=exp(L),spent=round2(sum(E)),received=round2(sum(inc(L))),end=to>today?today:to,elapsed=end<from?1:nDays(from,end);
  const days=new Set(E.map(x=>x.date)).size;
  return{spent,received,saved:round2(received-spent),rate:received>0?(received-spent)/received:null,count:E.length,elapsed,avg:spent/elapsed,noSpend:Math.max(0,elapsed-days),largest:Math.max(0,...E.map(x=>x.amount))}};
export const weekdayAvg=(L,from,end,ws)=>{
  const tot=Array(7).fill(0),occ=Array(7).fill(0);
  for(let d=from;d<=end;d=addD(d,1))occ[pd(d).getDay()]++;
  exp(L).forEach(x=>{tot[pd(x.date).getDay()]+=x.amount});
  return Array.from({length:7},(_,i)=>{const d=(ws+i)%7;return{d,avg:occ[d]?tot[d]/occ[d]:0}})};
export const buckets=(k,f,t,from,to,L)=>{
  if(k==='day')return[];const out=[],monthly=k==='year'||k==='all';
  if(monthly){const z=pd(to),a=pd(from);for(let d=new Date(a.getFullYear(),a.getMonth(),1);d<=z;d=new Date(d.getFullYear(),d.getMonth()+1,1))out.push({key:ymd(d).slice(0,7),l:d.toLocaleDateString('en-PH',{month:'narrow'}),full:d.toLocaleDateString('en-PH',{month:'long',year:'numeric'})})}
  else for(let d=f;d<=t;d=addD(d,1))out.push({key:d,l:k==='week'?pd(d).toLocaleDateString('en-PH',{weekday:'narrow'}):+d.slice(8),full:pd(d).toLocaleDateString('en-PH',{weekday:'short',month:'short',day:'numeric'})});
  const B=monthly?out.slice(-12):out;
  B.forEach(b=>{const m=x=>monthly?x.date.startsWith(b.key):x.date===b.key,A=L.filter(m);b.e=round2(sum(exp(A)));b.i=round2(sum(inc(A)))});
  return B};

// ---- iOS keyboard geometry (pure, so it can be unit tested) ----
// Keyboard height = part of the layout viewport that sits below the visual viewport.
// Returns null while pinch-zoomed (visualViewport maths is meaningless then).
export const kbMetrics=(innerH,vv)=>{
  if(!vv||(vv.scale&&Math.abs(vv.scale-1)>.01))return null;
  const height=Math.round(vv.height),top=Math.round(vv.offsetTop||0);
  return{height,top,inset:Math.max(0,Math.round(innerH-height-top))};
};
// How far a scroll container must scroll so `el` is fully inside the visible band
// (the part of the container that is not under the keyboard). All values are viewport rects {top,bottom}.
export const revealDelta=(el,box,band,pad=12)=>{
  const top=Math.max(box.top,band.top),bottom=Math.min(box.bottom,band.bottom);
  if(el.top<top+pad)return Math.round(el.top-top-pad);
  if(el.bottom>bottom-pad)return Math.round(Math.min(el.bottom-bottom+pad,el.top-top-pad));
  return 0;
};
// Keyboard counts as open only when a text field is focused and a real chunk of the screen is covered
// (ignores the stale ~24px offset iOS 26 reports after the keyboard closes, and hardware keyboards).
export const KB_MIN=40;

// Quick date picks for back-filling entries: Today, Yesterday, then "Mon 15", ...
export const quickDates=(today,n=7)=>Array.from({length:n},(_,i)=>{const d=addD(today,-i),dt=pd(d);
  return{d,label:i===0?'Today':i===1?'Yesterday':['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][dt.getDay()]+' '+dt.getDate()}});

// ---- Wallet card themes ----
export const THEMES={
  orange:{n:'Orange',g:'linear-gradient(135deg,#ff6a00 0%,#ff8a1f 52%,#ffb347 100%)',ac:'#ff8a2b'},
  royal:{n:'Royal blue',g:'linear-gradient(135deg,#0634b8 0%,#1768ff 55%,#4a95ff 100%)',ac:'#4da3ff'},
  navy:{n:'Navy',g:'linear-gradient(135deg,#050f22 0%,#0a2447 58%,#0e3a6a 100%)',ac:'#27d3df'},
  green:{n:'Neon green',g:'linear-gradient(135deg,#02210e 0%,#08653a 58%,#14c06e 100%)',ac:'#2cff8a'},
  black:{n:'Black',g:'linear-gradient(135deg,#0b0b0c 0%,#232325 60%,#343437 100%)',ac:'#a1a1aa'},
  pink:{n:'Pink',g:'linear-gradient(135deg,#ff4f7f 0%,#ff7aa2 60%,#ffa3bd 100%)',ac:'#ff7aa2'},
  purple:{n:'Purple',g:'linear-gradient(135deg,#3b21c9 0%,#7c4dff 58%,#a98bff 100%)',ac:'#a78bfa'},
  teal:{n:'Teal',g:'linear-gradient(135deg,#035c5c 0%,#0b9a9a 58%,#22d3cf 100%)',ac:'#22d3cf'},
};
export const THEME_KEYS=Object.keys(THEMES);
// A wallet's saved theme wins; otherwise guess from its name (MariBank, GCash, GoTyme, Cash), else a stable colour per wallet.
export const resolveTheme=w=>{
  if(w&&w.theme&&THEMES[w.theme])return w.theme;
  const n=String(w?.name||'').toLowerCase().replace(/[^a-z]/g,'');
  if(/mari/.test(n))return'orange';if(/gcash/.test(n))return'royal';if(/tyme/.test(n))return'navy';if(/^cash$|^wallet$/.test(n))return'green';
  return THEME_KEYS[Math.abs(+w?.id||0)%THEME_KEYS.length];
};

// The numbers on Home. One rule: everything you spend comes out of one running "Left to spend".
//   left = allowance received - spent (all time). Unspent money simply stays.
//   safeToday = what you can still spend today so the rest lasts to the end of the week/month.
export const homeStats=(T,user,today)=>{
  const [from,to]=rng(user.period,today,user.week_start);
  const received=round2(sum(inc(T))),spent=round2(sum(exp(T))),left=round2(received-spent);
  const aside=round2(sum(asideOf(T))),spentToday=round2(sum(exp(T.filter(x=>x.date===today))));
  const spentCycle=round2(sum(exp(T.filter(x=>x.date>=from&&x.date<=to))));
  const dl=nDays(today,to),avg=spentCycle/nDays(from,today),runway=avg>0&&left>0?left/avg:null;
  const safeToday=left>0?Math.max(0,round2((left+spentToday)/dl-spentToday)):0;
  const status=!T.some(x=>x.kind==='income')?'start':left<0?'over':left===0?'empty':runway!==null&&runway<dl?'short':'ok';
  return{from,to,received,spent,left,aside,wallets:balance(T),spentToday,spentCycle,dl,avg,runway,safeToday,status};
};
