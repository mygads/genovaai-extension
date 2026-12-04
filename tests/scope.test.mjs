import test from 'node:test';
import assert from 'node:assert/strict';
import {sameScope,assertScope,assertDraft,captureQuery,safeStoredScope} from '../src/shared/scope.ts';
const current={accountId:'a',base:'https://genova.example',sessionId:'s1'};
test('account, endpoint and session must all match',()=>{assert.ok(sameScope(current,{...current}));for(const patch of [{accountId:'b'},{base:'https://other.example'},{sessionId:'s2'}])assert.throws(()=>assertScope(current,{...current,...patch}),/SESSION_CHANGED/);});
test('only the exact previewed draft can be submitted',()=>{const draft={id:'draft1',accountId:'a',sessionId:'s1',imageData:'synthetic'};assert.equal(assertDraft(draft,'draft1',current),'synthetic');assert.throws(()=>assertDraft(draft,'draft2',current),/DRAFT_CHANGED/);assert.throws(()=>assertDraft(draft,'draft1',{...current,sessionId:'s2'}),/DRAFT_CHANGED/);assert.throws(()=>assertDraft({...draft,accountId:'b'},'draft1',current),/DRAFT_CHANGED/);});

test('capture query selects the exact command window without excluding the current window',()=>{assert.deepEqual(captureQuery(42),{active:true,windowId:42});assert.deepEqual(captureQuery(),{active:true,currentWindow:true});});

test('store update drops a scope belonging to a removed development endpoint',()=>{const allowed=['https://genova.genfity.my.id'];const old={base:'http://localhost:8090',auth:{synthetic:true},sessionId:'local',draft:{synthetic:true},pending:{synthetic:true}};assert.deepEqual(safeStoredScope(old,allowed),{base:allowed[0]});const good={...old,base:allowed[0]};assert.deepEqual(safeStoredScope(good,allowed),good);});
