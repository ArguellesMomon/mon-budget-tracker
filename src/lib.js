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
export const balance=(T,wid)=>{const A=wid==null?T:T.filter(x=>x.wallet_id===wid);return round2(sum(inc(A))-sum(exp(A)))};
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
