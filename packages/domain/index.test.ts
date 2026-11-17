import {test} from 'node:test';
import assert from 'node:assert/strict';
import {money,balance,availableSeats,canTransitionContent,canApproveAdjustment} from './index.ts';
test('balances preserve refunds and reject mixed currencies',()=>{assert.equal(balance(money(10000),money(8000),money(1000)).minor,3000);assert.throws(()=>balance(money(100),money(100,'USD'),money(0)));assert.throws(()=>money(1.5))});
test('expired holds release capacity, active holds consume it',()=>{assert.equal(availableSeats(12,8,[{seats:2,expiresAt:'2026-11-11T00:00:00Z'},{seats:2,expiresAt:'2026-11-09T00:00:00Z'}],new Date('2026-11-10T00:00:00Z')),2)});
test('publishing requires publisher and review',()=>{assert.equal(canTransitionContent('draft','published',true),false);assert.equal(canTransitionContent('review','published',false),false);assert.equal(canTransitionContent('review','published',true),true)});
test('finance cannot approve their own correction',()=>{assert.equal(canApproveAdjustment('a','a','finance'),false);assert.equal(canApproveAdjustment('a','b','sales'),false);assert.equal(canApproveAdjustment('a','b','finance'),true)});

test('quote acceptance rejects expiry, superseded versions and overselling',async()=>{
 const {quoteAcceptanceError}=await import('./index.ts');
 const q={id:'q1',customer:'Demo',kind:'tour',version:1,expires:'2027-01-01T00:00:00Z',seats:2};
 const now=new Date('2026-11-10T00:00:00Z');
 assert.equal(quoteAcceptanceError(q,[q],2,now),null);
 assert.match(quoteAcceptanceError(q,[q],1,now)!,/Only 1/);
 assert.match(quoteAcceptanceError(q,[q,{...q,id:'q2',version:2}],12,now)!,/newer quote/);
 assert.match(quoteAcceptanceError({...q,expires:'2026-01-01T00:00:00Z'},[q],12,now)!,/expired/);
});
