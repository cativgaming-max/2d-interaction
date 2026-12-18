const assert=require('node:assert/strict');const test=require('node:test');const m=require('../dist/trial-state.js');
test('new game can go to both locations, and return independent of clue and completion',()=>{
 const start=m.fresh();for(const dest of ['bridge','shop']){const there=m.move(start,dest);assert.equal(there.scene,dest);assert.equal(m.move(there,'cross').scene,'cross')}
});
test('the bridge and shop clues can be collected in either order',()=>{
 for(const [first,second] of [[['bridge','receipt'],['shop','mark']],[['shop','mark'],['bridge','receipt']]]){
  let s=m.fresh();for(const [room,clue] of [first,second])s=m.move(m.collect(m.move(s,room),clue),'cross');
  assert.equal(s.receipt,true);assert.equal(s.mark,true);
 }
});
test('comparison actually enforces both relevant physical clues and both correct assignments',()=>{
 let s=m.move(m.fresh(),'bridge');assert.equal(m.compare(s,'alley','lin').result,'missing');
 assert.strictEqual(m.collect(s,'mark'),s);s=m.collect(s,'receipt');s=m.collect(m.move(m.move(s,'cross'),'shop'),'mark');
 assert.equal(m.compare(s,'alley','').result,'incomplete');assert.equal(m.compare(s,'lin','alley').result,'wrong');
 const a=m.compare(s,'alley','lin');assert.equal(a.result,'correct');assert.equal(a.state.solved,true);
 assert.deepEqual(m.parse(JSON.stringify(a.state)),a.state);
});
test('malformed saves recover safely',()=>{
 assert.deepEqual(m.parse('{'),m.fresh());assert.equal(m.parse('{"scene":"other","receipt":"true","solved":true}').solved,false);
});

test('all five locations and the reverse crossing are accessible before inspecting or solving anything',()=>{
 let s=m.fresh();
 for(const room of ['bridge','center','far','center','bridge','cross','shop','cross','bridge','center','far','cross']){
  s=m.move(s,room);assert.equal(s.scene,room);assert.equal(s.receipt,false);assert.equal(s.mark,false);assert.equal(s.solved,false);
 }
});
test('far-bank clue is optional, cannot be picked up remotely and persists separately',()=>{
 let s=m.fresh();assert.strictEqual(m.collect(s,'grave'),s);
 for(const next of ['bridge','center','far'])s=m.move(s,next);
 s=m.collect(s,'grave');assert.equal(s.grave,true);assert.equal(m.compare(s,'alley','lin').result,'missing');
 assert.equal(m.parse(JSON.stringify(s)).grave,true);assert.equal(m.move(s,'cross').scene,'cross');
});
test('legacy saves keep room and puzzle progress; new angle and far bank restore',()=>{
 const old=m.parse('{"scene":"shop","receipt":true,"mark":true,"solved":true,"ledger":"alley","tablet":"lin","sound":true}');
 assert.equal(old.scene,'shop');assert.equal(old.solved,true);assert.equal(old.sound,true);assert.equal(old.grave,false);assert.equal(old.yaw,180);
 const updated=m.parse(JSON.stringify({...old,scene:'center',yaw:733,grave:true}));
 assert.equal(updated.scene,'center');assert.equal(updated.yaw,13);assert.equal(updated.grave,true);assert.equal(updated.solved,true);
});
