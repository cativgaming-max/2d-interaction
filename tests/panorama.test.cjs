const assert=require('node:assert/strict');
const test=require('node:test');
const p=require('../dist/trial-panorama.js');
function approx(a,b,eps=1e-7){assert.ok(Math.abs(a-b)<eps,`${a} ~= ${b}`)}
test('full-circle input wraps in both directions and repeated swipes are not clamped',()=>{
 assert.equal(p.wrap(360),0);assert.equal(p.wrap(-1),359);assert.equal(p.wrap(893),173);
 approx(p.turn(180,-390,390),271);approx(p.turn(5,120,390),337);
 let yaw=180;for(let n=0;n<20;n++)yaw=p.wrap(yaw+18);assert.equal(yaw,180);
 let accumulated=180;const sample=[];
 for(let n=0;n<6;n++){accumulated=p.turn(accumulated,-390,390);sample.push(accumulated)}
 assert.ok(sample.includes(2));assert.ok(sample.includes(93));assert.equal(new Set(sample).size,6);
});
test('true seam is drawn from opposite sides without cropping the turn',()=>{
 const s=p.span(.991,1.01,2000);assert.equal(s.length,2);approx(s[0][0],1982);approx(s[0][1],18);approx(s[1][1],20);
 const image={naturalWidth:2000,naturalHeight:1000};
 for(const [w,h] of [[900,520],[390,844]]){
  const calls=[];assert.equal(p.paint({drawImage(...args){calls.push(args)}},image,359.5,7,w,h),true);
  assert.ok(calls.length>50&&calls.length<=250);assert.ok(calls.some(x=>x[1]<1));assert.ok(calls.some(x=>x[1]+x[3]>1999.99));
  for(const [,sx,sy,sw,sh,dx,dy,dw,dh] of calls){assert.ok(sx>=0&&sx+sw<=2000.00001&&sw>0);assert.ok(sy>=0&&sy+sh<=1000.00001&&sh>0);assert.ok(dx>=0&&dx+dw<=w+.027&&dh===h&&dy===0)}
 }
});
test('world pins follow yaw, disappear behind the camera and remain aligned at portrait sizes',()=>{
 assert.deepEqual(p.point(.50,.50,180,0,390,844),{x:195,y:422});
 assert.equal(p.point(.50,.50,0,0,390,844),null);
 const q=p.point(0,.50,350,0,800,480);assert.ok(q.x>400&&q.x<800);assert.equal(q.y,240);
 assert.equal(p.pitch(0,1000,390),-13);
});
