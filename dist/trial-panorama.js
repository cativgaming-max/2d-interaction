(function(root){
 'use strict';
 const RAD=Math.PI/180, WEST=0,EAST=180;
 const wrap=(n,period=360)=>(((Number.isFinite(n)?n:0)%period)+period)%period;
 const delta=(to,from)=>wrap(to-from+180)-180;
 const turn=(origin,dx,width)=>wrap(origin-(dx*91)/Math.max(240,width||0));
 const pitch=(origin,dy,height)=>Math.max(-13,Math.min(13,origin-dy*34/Math.max(250,height||0)));
 function lens(width,height){
  // Stable horizontal 78° in landscape; cap portrait vertical FOV so the
  // picture doesn't stretch and falsely suggest independent 3D motion.
  return Math.max(width*.5/Math.tan(39*RAD),height*.5/Math.tan(47*RAD));
 }
 function point(u,v,yaw,tilt,width,height){
  const f=lens(width,height),a=delta(360*u,yaw)*RAD;
  if(Math.abs(a)>=Math.PI*.5)return null;
  const latitude=(.5-v)*Math.PI+tilt*RAD;
  const x=width*.5+f*Math.tan(a),len=Math.hypot(f,x-width*.5),y=height*.5-len*Math.tan(latitude);
  return x>=0&&x<=width&&y>=0&&y<=height?{x,y}:null;
 }
 function span(u0,u1,width){
  const length=(u1-u0)*width;if(!(length>0))return [];
  const start=wrap(u0,1)*width,first=Math.min(length,width-start);
  return first<length-1e-7?[[start,first],[0,length-first]]:[[start,length]];
 }
 function paint(ctx,image,yaw,tilt,width,height){
  if(!ctx||!(image?.naturalWidth>0)||!width||!height)return false;
  const sw=image.naturalWidth,sh=image.naturalHeight,f=lens(width,height);
  // Canvas2D strip reprojection. Longitude wraps, so a frame that straddles
  // zero still samples both edges of the same panorama.
  const tile=Math.max(2,Math.ceil(width/248));
  for(let x=0;x<width;x+=tile){
   const next=Math.min(width,x+tile),mid=(x+next)*.5-width*.5;
   const u0=(yaw+Math.atan((x-width*.5)/f)/RAD)/360;
   const u1=(yaw+Math.atan((next-width*.5)/f)/RAD)/360;
   const yAngle=Math.atan2(height*.5,Math.hypot(mid,f));
   const size=sh*2*yAngle/Math.PI,sy=Math.max(0,Math.min(sh-size,(.5+tilt/180)*sh-size*.5));
   const portions=span(u0,u1,sw);let dx=x;
   for(const [sx,count] of portions){
    const dw=(next-x)*count/((u1-u0)*sw);
    if(count>0)ctx.drawImage(image,Math.max(0,Math.min(sw-1e-6,sx)),sy,Math.min(count,sw-sx),size,dx,0,dw+.025,height);
    dx+=dw;
   }
  }
  return true;
 }
 root.LingfoPanorama={WEST,EAST,wrap,delta,turn,pitch,lens,point,span,paint};if(typeof module==='object')module.exports=root.LingfoPanorama;
})(typeof globalThis==='object'?globalThis:this);
