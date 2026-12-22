import test from 'node:test';import assert from 'node:assert/strict';
import {kbMetrics,revealDelta,KB_MIN,quickDates,THEMES,THEME_KEYS,resolveTheme,balance,homeStats,stats} from '../src/lib.js';
import {THEMES as SERVER_THEMES,clean} from '../api/_validate.js';
test('keyboard inset from visualViewport',()=>{
  assert.deepEqual(kbMetrics(800,{height:480,offsetTop:0,scale:1}),{height:480,top:0,inset:320});
  // iOS panned the visual viewport down 40px to reveal the field: the covered part shrinks by 40
  assert.equal(kbMetrics(800,{height:480,offsetTop:40,scale:1}).inset,280);
  assert.equal(kbMetrics(800,{height:800,offsetTop:0,scale:1}).inset,0);
});
test('ignores pinch zoom and missing visualViewport',()=>{
  assert.equal(kbMetrics(800,{height:300,offsetTop:0,scale:2}),null);
  assert.equal(kbMetrics(800,null),null);
});
test('stale iOS 26 offset after dismissal stays below the open threshold',()=>{
  assert.ok(kbMetrics(800,{height:776,offsetTop:0,scale:1}).inset<KB_MIN);
});
test('reveal: field above the band scrolls up, below scrolls down, visible does nothing',()=>{
  const box={top:100,bottom:500},band={top:0,bottom:420};
  assert.equal(revealDelta({top:60,bottom:120},box,band),-52);   // under the top edge
  assert.equal(revealDelta({top:300,bottom:360},box,band),0);     // already visible
  assert.equal(revealDelta({top:380,bottom:440},box,band),32);    // peeking under keyboard (bottom 420)
});
test('reveal: tall block never pushes its own top out of view',()=>{
  const d=revealDelta({top:150,bottom:700},{top:100,bottom:500},{top:0,bottom:420});
  assert.equal(d,38);  // aligns top with padding instead of chasing the bottom
});
test('reveal respects a panned visual viewport (band starts below 0)',()=>{
  assert.equal(revealDelta({top:90,bottom:150},{top:60,bottom:500},{top:100,bottom:420}),-22);
});

test('quick dates: today, yesterday, then weekday + day number',()=>{
  const q=quickDates('2026-12-17');
  assert.equal(q.length,7);assert.deepEqual(q.slice(0,2).map(x=>x.label),['Today','Yesterday']);
  assert.equal(q[2].label,'Tue 15');assert.equal(q[2].d,'2026-12-15');assert.equal(q[6].d,'2026-12-11');
  assert.equal(quickDates('2027-01-02')[3].d,'2026-12-30');   // crosses the year end
});

test('wallet themes: names map to the right brand colours',()=>{
  assert.equal(resolveTheme({id:1,name:'MariBank'}),'orange');assert.equal(resolveTheme({id:2,name:'GCash'}),'royal');
  assert.equal(resolveTheme({id:3,name:'GoTyme'}),'navy');assert.equal(resolveTheme({id:4,name:'Cash'}),'green');
  assert.equal(resolveTheme({id:5,name:'Mari Bank'}),'orange');assert.equal(resolveTheme({id:6,name:'G-Cash'}),'royal');
});
test('wallet themes: saved colour wins, unknown names get a stable colour',()=>{
  assert.equal(resolveTheme({id:1,name:'GCash',theme:'pink'}),'pink');assert.equal(resolveTheme({id:1,name:'GCash',theme:'auto'}),'royal');
  assert.equal(resolveTheme({id:1,name:'GCash',theme:'nope'}),'royal');
  const a=resolveTheme({id:7,name:'Savings'});assert.ok(THEME_KEYS.includes(a));assert.equal(a,resolveTheme({id:7,name:'Savings'}));
});
test('client and server agree on the theme list',()=>{assert.deepEqual([...THEME_KEYS].sort(),[...SERVER_THEMES].sort());assert.ok(THEME_KEYS.every(k=>THEMES[k].g&&THEMES[k].ac))});
test('server accepts valid wallet themes and rejects junk',()=>{
  assert.equal(clean('wallets',{name:'GCash',theme:'royal'},'2026-12-17').row.theme,'royal');
  assert.equal(clean('wallets',{name:'GCash'},'2026-12-17').row.theme,'auto');
  assert.equal(clean('wallets',{name:'GCash',theme:'auto'},'2026-12-17').row.theme,'auto');
  assert.match(clean('wallets',{name:'GCash',theme:'red;drop'},'2026-12-17').error,/color/);
});

// ---- Left to spend / transfers / set-aside ----
const U={period:'week',week_start:1},TD='2026-12-23';   // Wednesday; week = Mon 21 - Sun 27
const rows=[
  {id:1,wallet_id:1,kind:'income',amount:500,date:'2026-12-18'},
  {id:2,wallet_id:1,kind:'income',amount:1000,date:'2026-12-21'},
  {id:3,wallet_id:1,to_wallet_id:2,kind:'transfer',amount:400,date:'2026-12-21'},
  {id:4,wallet_id:1,kind:'expense',amount:100,date:'2026-12-22',category_id:1},
  {id:5,wallet_id:2,kind:'expense',amount:50,date:'2026-12-23',category_id:1},
  {id:6,wallet_id:1,kind:'aside',amount:300,date:'2026-12-20'},
];
test('transfers move money between wallets but never change the total',()=>{
  assert.equal(balance(rows,1),1300);assert.equal(balance(rows,2),350);
  assert.equal(balance(rows,1)+balance(rows,2),balance(rows));assert.equal(balance(rows),1650);
});
test('transfers are not spending and not income',()=>{
  const s=stats(rows.filter(r=>r.date>='2026-12-21'&&r.date<='2026-12-27'),'2026-12-21','2026-12-27',TD);
  assert.equal(s.spent,150);assert.equal(s.received,1000);assert.equal(s.count,2);
});
test('Left to spend: allowance received - spent, set-aside and transfers excluded',()=>{
  const h=homeStats(rows,U,TD);
  assert.equal(h.received,1500);assert.equal(h.spent,150);assert.equal(h.left,1350);
  assert.equal(h.aside,300);assert.equal(h.wallets,1650);assert.equal(h.left+h.aside,h.wallets);
});
test('Safe today splits what is left over the days remaining',()=>{
  const h=homeStats(rows,U,TD);   // 5 days left incl. today; (1350+50)/5 - 50 spent today
  assert.equal(h.dl,5);assert.equal(h.spentToday,50);assert.equal(h.safeToday,230);assert.equal(h.status,'ok');
  assert.equal(h.spentCycle,150);assert.equal(h.from,'2026-12-21');assert.equal(h.to,'2026-12-27');
});
test('spending today lowers safe-today but not tomorrow\'s daily share',()=>{
  const before=homeStats(rows.filter(r=>r.id!==5),U,TD),after=homeStats(rows,U,TD);
  assert.equal(before.safeToday,(1400/5));assert.ok(after.safeToday<before.safeToday);
  assert.equal(Math.round((after.left)/(after.dl-1)),Math.round(1350/4));   // tomorrow
});
test('status: start, over, empty, short, ok',()=>{
  assert.equal(homeStats([],U,TD).status,'start');
  assert.equal(homeStats([{wallet_id:1,kind:'expense',amount:10,date:TD},{wallet_id:1,kind:'income',amount:5,date:TD}],U,TD).status,'over');
  assert.equal(homeStats([{wallet_id:1,kind:'income',amount:100,date:TD},{wallet_id:1,kind:'expense',amount:100,date:TD}],U,TD).status,'empty');
  const short=homeStats([{wallet_id:1,kind:'income',amount:600,date:'2026-12-21'},{wallet_id:1,kind:'expense',amount:500,date:'2026-12-22'}],U,TD);
  assert.equal(short.left,100);assert.equal(short.status,'short');assert.ok(short.runway<short.dl);
});
test('over budget shows zero safe-today, never negative',()=>{
  const h=homeStats([{wallet_id:1,kind:'income',amount:5,date:TD},{wallet_id:1,kind:'expense',amount:10,date:TD}],U,TD);
  assert.equal(h.left,-5);assert.equal(h.safeToday,0);
});
test('server: transfers, set-aside and fees validate',()=>{
  const base={kind:'transfer',amount:'500',wallet_id:1,to_wallet_id:2,note:'cash in',date:'2026-12-17',fee:'15'};
  const ok=clean('transactions',base,'2026-12-17').row;assert.equal(ok.to_wallet_id,2);assert.equal(ok.fee,15);assert.equal(ok.category_id,null);
  assert.match(clean('transactions',{...base,to_wallet_id:1},'2026-12-17').error,/different/);
  assert.match(clean('transactions',{...base,to_wallet_id:null},'2026-12-17').error,/where/);
  assert.match(clean('transactions',{...base,fee:'-3'},'2026-12-17').error,/Fee/);
  assert.equal(clean('transactions',{...base,fee:''},'2026-12-17').row.fee,0);
  const aside=clean('transactions',{kind:'aside',amount:'300',wallet_id:1,note:'',date:'2026-12-17',category_id:4,to_wallet_id:2},'2026-12-17').row;
  assert.equal(aside.category_id,null);assert.equal(aside.to_wallet_id,null);
  assert.equal(clean('transactions',{kind:'expense',amount:'5',wallet_id:1,note:'',date:'2026-12-17',to_wallet_id:2},'2026-12-17').row.to_wallet_id,null);
  assert.match(clean('recurring',{...base,freq:'weekly',next_date:'2026-12-20'},'2026-12-17').error,/type/i);
});
