(function(){
 'use strict';
 const model=window.LingfoTrial,pano=window.LingfoPanorama;
 const $=id=>document.getElementById(id);
 const game=$('game'),view=$('view'),art=$('sceneArt'),dialog=$('panel'),body=$('panelBody'),audio=$('rain');
 const canvas=$('panorama'),panoContext=canvas.getContext('2d',{alpha:false});
 const panoImage=new Image();panoImage.decoding='async';let panoState='idle',raf=0,tilt=0;
 const panoramaPins={near:.0,far:.50};
 const sceneData={
  cross:{name:'十字路口',tag:'一 · 雨夜分岔',desc:'左路过桥。右路往纸扎铺。',focus:.52,alt:'雨夜十字路口，左路沿溪过桥，右路通往河边的往生纸扎铺。',amb:.52},
  bridge:{name:'鬼桥',tag:'二 · 溪上迎亲',desc:'雨打在轿顶。桥上没人。',focus:.56,portrait:.86,alt:'雨中的石拱鬼桥。红色花轿停在湿亮的石桥上，右侧桥栏有迎亲帖。',amb:.70},
  center:{name:'鬼桥·桥心',tag:'二 · 桥下无声',desc:'拖动画面转身，也可以点左右箭头。',focus:.51,art:'bridge',alt:'鬼桥桥心的全周环景，两端通向旧街和对岸。',amb:.79},
  far:{name:'鬼桥·对岸',tag:'四 · 旧义庄前',desc:'雾里有些石碑，都朝着同一个方向。',focus:.57,portrait:.80,art:'far-bank',alt:'桥对岸荒草里的几块旧碑，雾中隐约有塌了半边屋檐的旧义庄。',amb:.48},
  shop:{name:'往生纸扎铺',tag:'三 · 红线未断',desc:'门缝漏出灯光。柜台后的纸人没有转头。',focus:.58,portrait:.85,alt:'雨夜纸扎铺的昏黄灯光照着旧柜台，后方有隐在暗处的纸人。',amb:.31},
 };
 let persisted='';try{persisted=localStorage.getItem(model.KEY)||''}catch{}
 let state=model.parse(persisted),vision=false,seen='',panX=0,panY=0,focusBefore=null,drag=null,successful=false;
 let playRequested=false,shortcuts=[];
 const status=s=>{$('status').textContent=s};
 function save(){
  try{localStorage.setItem(model.KEY,JSON.stringify(state));$('saveStatus').textContent='本机已存档'}catch{$('saveStatus').textContent='仅本次游玩'}
 }
 function soundState(){const active=!audio.paused;$('sound').setAttribute('aria-pressed',String(active));$('sound').setAttribute('aria-label',active?'关闭环境音':'打开环境音')}
 async function startSound(){
  if(playRequested||!audio.paused)return;
  playRequested=true;audio.volume=sceneData[state.scene].amb;
  try{await audio.play();state={...state,sound:true};save()}catch{state={...state,sound:false};save();status('环境音暂不可用。')}
  finally{playRequested=false;soundState()}
 }
 async function toggleSound(){
  if(!audio.paused||playRequested){audio.pause();state={...state,sound:false};save();soundState();return}
  await startSound()
 }
 function playIfSaved(e){if(state.sound&&e.target instanceof Element&&!e.target.closest('#sound'))void startSound()}
 game.addEventListener('pointerdown',playIfSaved,{once:true});
 function schedulePanorama(){
  if(raf||state.scene!=='center')return;
  raf=requestAnimationFrame(()=>{raf=0;
   if(state.scene!=='center'||panoState!=='ready')return;
   const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;
   const ratio=Math.min(window.devicePixelRatio||1,1.55,Math.sqrt(1080000/(w*h)));
   const cw=Math.max(1,Math.round(w*ratio)),ch=Math.max(1,Math.round(h*ratio));
   if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
   const ok=pano.paint(panoContext,panoImage,state.yaw,tilt,cw,ch);
   canvas.hidden=!ok;if(ok)art.classList.add('pano-underlay');
   locate();
  });
 }
 function loadPanorama(){
  if(panoState!=='idle')return;
  if(!panoContext){panoState='unavailable';locate();return}
  panoState='loading';
  panoImage.onload=()=>{
   panoState=panoImage.naturalWidth/panoImage.naturalHeight>=1.79&&panoImage.naturalWidth/panoImage.naturalHeight<=2.22?'ready':'unavailable';
   if(panoState==='ready')schedulePanorama();else locate();
  };
  panoImage.onerror=()=>{panoState='unavailable';locate()};panoImage.src='./art/pano-bridge.webp';
 }
 function look(degrees){
  if(state.scene!=='center'){pan(panX-degrees*1.65);return}
  if(panoState!=='ready')return;
  state={...state,yaw:pano.wrap(state.yaw+degrees)};schedulePanorama();save();
 }
 function pan(dx,dy=0){
  const maxX=Math.min(90,view.clientWidth*.053),maxY=Math.min(30,view.clientHeight*.036);
  panX=Math.max(-maxX,Math.min(maxX,dx));panY=Math.max(-maxY,Math.min(maxY,dy));
  view.style.setProperty('--pan-x',`${panX}px`);view.style.setProperty('--pan-y',`${panY}px`);
  if(state.scene==='far')locate();
 }
 const pins=new Map();
 function locate(){
  const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;
  if(state.scene==='center'){
   const ready=panoState==='ready',heading=$('heading');heading.hidden=!ready;$('panDot').hidden=ready;
   $('panLeft').disabled=$('panRight').disabled=!ready;
   $('lookHint').textContent=ready?'拖动全周转身 · 方向键也可转动':panoState==='unavailable'?'环景暂不可用，仍可往返':'正在展开桥心环景…';
   $('sceneDesc').textContent=ready?sceneData.center.desc:panoState==='unavailable'?'环景图没能载入，下方路线照常开放。':'桥心两条路都通。';
   if(ready){heading.textContent=`${Math.round(pano.wrap(state.yaw-pano.EAST))%360}° · 360`;view.dataset.yaw=state.yaw.toFixed(2);}
   else delete view.dataset.yaw;
   for(const [btn,data] of pins){
    const p=ready&&pano.point(data.u,data.v,state.yaw,tilt,w,h),foot=btn.offsetWidth*.5+8;
    // `visibility` preserves the accessible hit control's geometry in this calculation.
    if(!p||p.x<foot||p.x>w-foot||p.y<h*.30||p.y>h*.78){btn.classList.add('outside-look');continue}
    btn.classList.remove('outside-look');btn.style.setProperty('--pin-left',`${p.x}px`);btn.style.setProperty('--pin-top',`${p.y}px`);
   }
   return;
  }
  $('panLeft').disabled=$('panRight').disabled=false;$('heading').hidden=true;$('panDot').hidden=false;$('lookHint').textContent='拖动观察 · 点击调查';delete view.dataset.yaw;
  const iw=art.naturalWidth||1600,ih=art.naturalHeight||960,fullW=w*1.10,fullH=h*1.10;
  const scale=Math.max(fullW/iw,fullH/ih),fitW=iw*scale,fitH=ih*scale,info=sceneData[state.scene];
  const portrait=w<h&&info.portrait;
  const point=portrait&&fitW>fullW?Math.max(0,Math.min(1,(info.portrait*fitW-w*.57-w*.05)/(fitW-fullW))):info.focus;
  view.style.setProperty('--focus',`${point*100}%`);
  const x0=-w*.05+(fullW-fitW)*point,y0=-h*.05+(fullH-fitH)*.5;
  const deckHeight=document.querySelector('.deck').offsetHeight;
  for(const [btn,data] of pins){
   const foot=btn.offsetWidth*.5+8;
   let placeX=x0+fitW*data.u;
   if(w<h&&state.scene==='cross')placeX=w*(data.u<.5?.25:.74);
   btn.classList.toggle('outside-look',!!data.crop&&(placeX+panX<foot||placeX+panX>w-foot));
   btn.style.setProperty('--pin-left',`${Math.max(foot,Math.min(w-foot,placeX))}px`);
   btn.style.setProperty('--pin-top',`${Math.max(h*.27,Math.min(h-deckHeight-33,y0+fitH*data.v-17))}px`);
  }
 }
 function sceneButton(btn,data){
  if(!data){pins.delete(btn);btn.hidden=true;btn.onclick=null;return}
  btn.hidden=false;btn.classList.remove('outside-look');
  btn.querySelector('b').textContent=data.label;
  pins.set(btn,data);
  btn.onclick=data.fire;
 }
 function action(name,desc,glyph,fire,clue=false){
  const b=document.createElement('button');b.type='button';b.className='action'+(clue?' action-clue':'');
  const g=document.createElement('span');g.className='glyph';g.setAttribute('aria-hidden','true');g.textContent=glyph;
  const t=document.createElement('span'),strong=document.createElement('strong'),sub=document.createElement('small');strong.textContent=name;sub.textContent=desc;t.append(strong,sub);
  const arrow=document.createElement('span');arrow.className='arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='›';b.append(g,t,arrow);b.onclick=fire;return b;
 }
 function render(){
  const d=sceneData[state.scene];
  if(seen!==state.scene){
   seen=state.scene;art.alt=d.alt;
   const img=d.art||state.scene,next=`./art/${img}.webp`;
   if(state.scene==='center'){
    // Keep the last decoded scene visible while the full panorama opens.
    // The canvas covers it only after a successful first paint.
    loadPanorama();schedulePanorama();
   }else{canvas.hidden=true;art.classList.remove('pano-underlay');}
   if(state.scene==='bridge'&&panoState==='idle'){
    if('requestIdleCallback' in window)window.requestIdleCallback(loadPanorama,{timeout:420});else window.setTimeout(loadPanorama,220);
   }
   if(state.scene!=='center'&&!art.getAttribute('src').endsWith(`/${img}.webp`)){
    art.classList.add('waiting');
    art.onload=()=>{art.classList.remove('waiting');locate()};art.onerror=()=>{art.classList.remove('waiting');status('场景图未载入。下方路线仍可探索。')};
    art.src=next;
   }
   $('sceneName').textContent=d.name;$('sceneChapter').textContent=d.tag;$('sceneDesc').textContent=d.desc;
   audio.volume=d.amb;
  }
  game.dataset.scene=state.scene;game.classList.toggle('spirit',vision);$('vision').setAttribute('aria-pressed',String(vision));
  const found=Number(state.receipt)+Number(state.mark)+Number(state.grave);$('findCount').textContent=found;
  $('journal').setAttribute('aria-label',`手记，${found}条线索`);
  let buttons=[];
  if(state.scene==='cross'){
   const bridge=()=>go('bridge'),shop=()=>go('shop');
   sceneButton($('beacon'),{label:'走向鬼桥',u:.22,v:.52,fire:bridge});
   sceneButton($('secondBeacon'),{label:'去纸扎铺',u:.81,v:.52,fire:shop});
   buttons=[action('走向鬼桥','左路 · 沿水过桥','一',bridge),action('去纸扎铺','右路 · 河边灯下','二',shop)];
  }else if(state.scene==='bridge'){
   sceneButton($('secondBeacon'),{label:'往桥心走',u:.51,v:.58,fire:()=>go('center')});
   sceneButton($('beacon'),{label:state.receipt?'重读迎亲帖':'调查迎亲帖',u:.86,v:.83,fire:()=>receipt(true)});
   buttons=[action('返回十字路口','回头 · 两条路都还通着','↶',()=>go('cross')),action(state.receipt?'重读迎亲帖':'调查迎亲帖','石栏 · 湿痕','◇',()=>receipt(true),true),action('往桥心走','沿桥前行 · 全周观察','›',()=>go('center'))];
  }else if(state.scene==='center'){
   sceneButton($('beacon'),{label:'回近岸',u:panoramaPins.near,v:.54,fire:()=>go('bridge')});
   sceneButton($('secondBeacon'),{label:'继续到对岸',u:panoramaPins.far,v:.51,fire:()=>go('far')});
   buttons=[action('回近岸','原路返回 · 迎亲帖','↶',()=>go('bridge')),action('继续到对岸','穿过鬼桥 · 荒山','›',()=>go('far'))];
  }else if(state.scene==='far'){
   sceneButton($('secondBeacon'),{label:'回桥心',u:.18,v:.51,crop:true,fire:()=>go('center')});
   sceneButton($('beacon'),{label:state.grave?'重看义庄残碑':'调查义庄残碑',u:.80,v:.39,fire:()=>grave(true)});
   buttons=[action('回桥心','回头 · 可转身看看','↶',()=>go('center')),action(state.grave?'重看义庄残碑':'调查义庄残碑','荒草 · 石碑','◇',()=>grave(true),true),action('折返十字路口','沿原路折返回到两条路口','›',()=>go('cross'))];
  }else{
   sceneButton($('secondBeacon'),null);
   sceneButton($('beacon'),{label:state.mark?'重看纸扎旧印':'查看旧簿',u:.85,v:.65,fire:()=>mark(true)});
   buttons=[action('返回十字路口','回头 · 溪边小路','↶',()=>go('cross')),action(state.mark?'重看纸扎旧印':'查看旧簿','柜台 · 未收起的册页','◇',()=>mark(true),true),action(state.solved?'重读查证结果':'对照两条线索','纸扎铺 · 查证','≋',compare)];
  }
  shortcuts=buttons.map(b=>b.onclick);$('actions').replaceChildren(...buttons);soundState();locate();
 }
 function go(dest){
  const origin=state.scene,next=model.move(state,dest);if(next===state)return;
  state=next;tilt=0;if(dest==='center')state={...state,yaw:origin==='far'?pano.WEST:pano.EAST};
  pan(0,0);status(({cross:'十字路口。你可以走另一条路。',bridge:'桥对岸有一盏灯。',center:'水声在脚下。前后两端都走得通。',far:'你已经过桥。原路仍能走。',shop:'雨声被木门挡在外面。'})[dest]);
  save();render();view.focus({preventScroll:true});
 }
 function panel(kicker,title,content){
  if(!dialog.open)focusBefore=document.activeElement;
  $('panelKicker').textContent=kicker;$('panelTitle').textContent=title;body.replaceChildren();content(body);
  if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
 }
 function jump(name,fire,secondary=false){
  const b=document.createElement('button');b.type='button';b.className='sheet-action'+(secondary?' secondary':'');b.textContent=name;b.onclick=fire;return b;
 }
 function para(parent,text,cls){const p=document.createElement('p');p.textContent=text;if(cls)p.className=cls;parent.append(p);return p}
 function paper(parent,stamp,lines){
  const n=document.createElement('div');n.className='note';
  const seal=document.createElement('span');seal.className='paper-seal';seal.textContent=stamp;n.append(seal);
  for(const [i,line] of lines.entries()){const a=document.createElement(i===1?'p':'small');a.className=i===1?'rule':'';a.textContent=line;n.append(a)}
  parent.append(n);
 }
 function receipt(fromWorld){
  if(fromWorld){state=model.collect(state,'receipt');save();render()}
  panel('石栏下 · 线索一','被雨打湿的迎亲帖',el=>{
   paper(el,'雙 囍',['边角：往生纸扎铺旧印','名册在夹巷 ｜ 旧牌位在林宅','新娘的名字有刮擦痕。']);
   para(el,'桥上的红帖被雨水粘在石栏边。折角下那枚暗红的印，像柜台上落过的朱砂。');
   if(vision){const t='新娘的名字被刮掉了。湿纸底下，新写上的一笔一画都像我的笔迹。';para(el,t,'result')}
   el.append(jump(fromWorld?'合上迎亲帖':'返回手记',fromWorld?()=>dialog.close():journalView));
  });
 }
 function mark(fromWorld){
  if(fromWorld){state=model.collect(state,'mark');save();render()}
  panel('柜台上 · 线索二','往生纸扎铺的旧簿',el=>{
   paper(el,'往生紙紮',['旧章右下边缺了一角','随迎亲帖核对两件凭据：名册、旧牌位。','柜台条目：同印的红帖才作数。']);
   para(el,'旧簿旁挂着一截干透的红线。缺角的位置和桥上迎亲帖的印一样。这里只能确认送帖去处，拿不到那两件凭据。');
   el.append(jump(fromWorld?'对照线索':'返回手记',fromWorld?compare:journalView));
  });
 }
 function grave(fromWorld){
  if(fromWorld){state=model.collect(state,'grave');save();render()}
  panel('鬼桥对岸 · 荒郊勘察','雾中旧义庄残碑',el=>{
   paper(el,'義 莊',['石上积着泥水','旧碑齐齐朝向镇北古刹。','荒山乱葬岗 · 现场所见']);
   para(el,'半边飞檐塌在荒草里。离你最近的木牌没有姓名，只留下一道道很深的刀痕。');
   if(vision)para(el,'惨白的念气从土坟上缓缓升起，朝镇北古刹飘去。','result');
   el.append(jump(fromWorld?'离开残碑':'返回手记',fromWorld?()=>dialog.close():journalView));
  });
 }
 const locations=[['alley','夹巷'],['lin','林家老宅'],['school','学堂'],['pier','青雾渡口']];
 function compare(){
  panel('纸扎铺 · 查证','把送帖去处写进手记',el=>{
   if(!state.receipt||!state.mark){
    para(el,!state.receipt&&!state.mark?'你需要找到鬼桥上的迎亲帖，以及纸扎铺柜台上的旧印。':!state.receipt?'还缺鬼桥上的迎亲帖。两条路线都能走，出门原路返回十字路口。':'你有迎亲帖，还需查看眼前的旧簿，确认纸扎铺的印。');
    const b=!state.mark?jump('查看柜台的旧簿',()=>mark(true)):jump('先回到纸扎铺外',()=>dialog.close());el.append(b);return;
   }
   if(state.solved){result(el);return}
   para(el,'两枚印记都缺了同一角。按经核实的迎亲帖，把名册与旧牌位各自的去处写下来。');
   const reference=jump('重读迎亲帖',()=>{
    const shown=el.querySelector('.note');if(shown){shown.remove();return}
    const p=document.createElement('div');paper(p,'雙 囍',['旧印 · 往生纸扎铺','名册在夹巷 ｜ 旧牌位在林宅','请分开记录两条去处。']);
    el.insertBefore(p.firstChild,form);
   },true);el.append(reference);
   const form=document.createElement('form');form.noValidate=true;
   const g=document.createElement('div');g.className='grid';const fields={};
   for(const [id,name] of [['ledger','名册去处'],['tablet','旧牌位去处']]){
    const label=document.createElement('label'),select=document.createElement('select');select.className='selection';select.name=id;label.textContent=name;
    for(const [value,text] of [['','选择去处'],...locations]){const o=document.createElement('option');o.value=value;o.textContent=text;select.append(o)}
    select.value=state[id];fields[id]=select;label.append(select);g.append(label);
   }
   const submit=jump('核对去处',()=>{});submit.type='submit';const reply=document.createElement('p');reply.className='compare-status';reply.setAttribute('role','status');
   form.append(g,submit,reply);el.append(form);
   form.onsubmit=e=>{
    e.preventDefault();const out=model.compare(state,fields.ledger.value,fields.tablet.value);
    if(out.result==='incomplete'){reply.textContent='两处都要写。';return}
    state=out.state;save();render();
    if(out.result==='correct'){successful=true;status('你核对了迎亲帖的两处去向。');el.replaceChildren();result(el)}
    else reply.textContent='这两处和迎亲帖对不上。回看湿纸背面的两栏。';
   };
  });
 }
 function result(el){
  para(el,'名册在夹巷，旧牌位在林宅。','result');
  para(el,'两处去向已写入手记。夹巷与林家老宅不在这段试玩内。你仍可以回桥边，开灵视重读迎亲帖，或穿过鬼桥到对岸。');
  if(successful)para(el,'你合上旧簿时，柜台背后响了一下。再看，那只抬起的纸手已经垂下了。','quietline');
  el.append(jump('收好手记，继续探索',()=>dialog.close()));
 }
 function journalView(){
  panel('林小盏 · 雨夜记事','手记',el=>{
   if(!state.receipt&&!state.mark&&!state.grave)para(el,'手记还是空的。桥边和铺里都能先去，走哪边由你决定。');
   for(const [found,title,detail,fire] of [[state.receipt,'被雨打湿的迎亲帖','鬼桥 · 石栏附近',()=>receipt(false)],[state.mark,'往生纸扎铺的旧簿','纸扎铺 · 柜台',()=>mark(false)],[state.grave,'雾中旧义庄残碑','鬼桥对岸 · 荒草中',()=>grave(false)]]){
    const row=document.createElement('div');row.className='journal-row';
    if(found){const b=jump(title,fire,true);b.classList.add('link');row.append(b);para(row,detail,'quietline')}
    else para(row,`未调查 · ${detail}`,'quietline');el.append(row);
   }
   if(state.solved)para(el,'已查证：名册 → 夹巷；旧牌位 → 林家老宅。','result');
   else if(state.receipt&&state.mark)para(el,'两枚印一致。回纸扎铺的柜台，可以对照两条送帖去处。','quietline');
   const reset=jump('重开试玩…',()=>panel('本机存档','重新从十字路口出发？',p=>{
    para(p,'将删除这份独立试玩的本机线索，不影响原版游戏。');
    const g=document.createElement('div');g.className='grid';g.append(jump('取消',journalView,true),jump('重开试玩',()=>{state=model.fresh();vision=false;successful=false;tilt=0;audio.pause();seen='';pan(0);save();render();status('又回到最初的路口。');dialog.close()}));p.append(g);
   }));reset.className='reset';el.append(reset);
  });
 }
 function spirit(){vision=!vision;render();status(vision?(state.scene==='bridge'?'雨水底下，还有一层墨迹。':'灵视已开启。'):'雨的颜色复原了。')}
 $('sound').onclick=()=>void toggleSound();$('journal').onclick=journalView;$('vision').onclick=spirit;$('close').onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 dialog.addEventListener('close',()=>{if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true});else view.focus({preventScroll:true})});
 $('panLeft').onclick=()=>look(-18);$('panRight').onclick=()=>look(18);
 $('heading').onclick=()=>{if(state.scene!=='center')return;state={...state,yaw:pano.EAST};tilt=0;schedulePanorama();save()};
 view.addEventListener('pointerdown',e=>{
  if(drag||e.button!==0||e.target instanceof Element&&e.target.closest('button'))return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,px:panX,py:panY,yaw:state.yaw,tilt};view.classList.add('dragging');view.setPointerCapture(e.pointerId);
 });
 view.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(state.scene==='center'){
   if(panoState!=='ready')return;
   state={...state,yaw:pano.turn(drag.yaw,dx,view.clientWidth)};tilt=pano.pitch(drag.tilt,dy,view.clientHeight);schedulePanorama();
  }else pan(drag.px+dx*.46,drag.py+dy*.26);
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(type,e=>{if(drag?.id===e.pointerId){drag=null;view.classList.remove('dragging');if(state.scene==='center')save()}});
 art.addEventListener('load',locate);window.addEventListener('resize',()=>{locate();schedulePanorama()});
 window.addEventListener('keydown',e=>{
  if(dialog.open||e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLSelectElement)return;
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();look(e.code==='ArrowLeft'?-18:18);return}
  if(e.repeat)return;
  if(e.code==='KeyV')spirit();else if(e.code==='KeyJ')journalView();
  else if(/^Digit[123]$/.test(e.code))shortcuts[Number(e.code.slice(-1))-1]?.();
 });
 if(persisted)status('已接回上一次的本机存档。');
 render();save();
})();
