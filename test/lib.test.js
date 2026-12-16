import test from 'node:test';import assert from 'node:assert/strict';
import {rng,shift,addD,nDays,balance,cleanAmt,fmtAmt,stats,weekdayAvg,buckets} from '../src/lib.js';
test('week range honours week start',()=>{
  assert.deepEqual(rng('week','2026-12-16',1),['2026-12-14','2026-12-20']);
  assert.deepEqual(rng('week','2026-12-20',0),['2026-12-20','2026-12-26']);
  assert.deepEqual(rng('week','2026-12-20',1),['2026-12-14','2026-12-20']);
});
test('month and year ranges',()=>{
  assert.deepEqual(rng('month','2024-02-10',1),['2024-02-01','2024-02-29']);
  assert.deepEqual(rng('year','2026-06-01',1),['2026-01-01','2026-12-31']);
});
test('shift and day maths across month/year ends',()=>{
  assert.equal(shift('month','2026-01-31',1),'2026-02-01');
  assert.equal(shift('month','2026-01-15',-1),'2025-12-01');
  assert.equal(addD('2026-12-31',1),'2027-01-01');
  assert.equal(nDays('2026-12-14','2026-12-20'),7);
});
const T=[{wallet_id:1,kind:'income',amount:1000,date:'2026-12-14'},{wallet_id:1,kind:'expense',amount:250.5,date:'2026-12-14',category_id:1},{wallet_id:2,kind:'income',amount:300,date:'2026-12-15'},{wallet_id:1,kind:'expense',amount:100,date:'2026-12-16',category_id:2}];
test('wallet balances',()=>{assert.equal(balance(T,1),649.5);assert.equal(balance(T,2),300);assert.equal(balance(T),949.5)});
test('amount input cleaning',()=>{
  assert.equal(cleanAmt('1,234.567'),'1234.56');assert.equal(cleanAmt('00012'),'12');
  assert.equal(cleanAmt('12345678'),'1234567');assert.equal(cleanAmt('1.2.3'),'1.23');
  assert.equal(cleanAmt('abc'),'');assert.equal(cleanAmt('.5'),'.5');
  assert.equal(fmtAmt('1234567.8'),'1,234,567.8');assert.equal(fmtAmt('999'),'999');assert.equal(fmtAmt('12.'),'12.');
});
test('stats: spent, saved, rate, no-spend days',()=>{
  const s=stats(T,'2026-12-14','2026-12-20','2026-12-16');
  assert.equal(s.spent,350.5);assert.equal(s.received,1300);assert.equal(s.saved,949.5);
  assert.equal(s.elapsed,3);assert.equal(s.noSpend,1);assert.equal(s.largest,250.5);
  assert.ok(Math.abs(s.rate-949.5/1300)<1e-9);assert.ok(Math.abs(s.avg-350.5/3)<1e-9);
});
test('stats: empty range is safe',()=>{
  const s=stats([],'2026-12-14','2026-12-20','2026-12-16');
  assert.equal(s.spent,0);assert.equal(s.rate,null);assert.equal(s.largest,0);assert.equal(s.avg,0);
});
test('buckets and weekday averages',()=>{
  const B=buckets('week','2026-12-14','2026-12-20','2026-12-14','2026-12-20',T);
  assert.equal(B.length,7);assert.equal(B[0].e,250.5);assert.equal(B[0].i,1000);assert.equal(B[2].e,100);
  const w=weekdayAvg(T,'2026-12-14','2026-12-20',1);
  assert.equal(w[0].d,1);assert.equal(w[0].avg,250.5);assert.equal(w.length,7);
  assert.equal(buckets('day','a','b','a','b',T).length,0);
});
