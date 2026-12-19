import test from 'node:test';import assert from 'node:assert/strict';
import {kbMetrics,revealDelta,KB_MIN,quickDates,THEMES,THEME_KEYS,resolveTheme} from '../src/lib.js';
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
