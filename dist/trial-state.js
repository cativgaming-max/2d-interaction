(function(root){
 'use strict';
 const KEY='lingfo-ghost-bridge-2d-v1', scenes=new Set(['cross','bridge','shop']);
 const route={cross:['bridge','shop'],bridge:['cross'],shop:['cross']};
 const fresh=()=>({scene:'cross',receipt:false,mark:false,solved:false,ledger:'',tablet:'',sound:false});
 function parse(raw){
  try{
   const src=JSON.parse(raw||'null');if(!src||typeof src!=='object')return fresh();
   const state=fresh();state.scene=scenes.has(src.scene)?src.scene:'cross';
   for(const k of ['receipt','mark','sound'])state[k]=src[k]===true;
   state.ledger=typeof src.ledger==='string'&&['alley','lin','pier','school'].includes(src.ledger)?src.ledger:'';
   state.tablet=typeof src.tablet==='string'&&['alley','lin','pier','school'].includes(src.tablet)?src.tablet:'';
   state.solved=src.solved===true&&state.receipt&&state.mark&&state.ledger==='alley'&&state.tablet==='lin';
   return state;
  }catch{return fresh()}
 }
 function move(s,dest){return route[s.scene]?.includes(dest)?{...s,scene:dest}:s}
 function collect(s,kind){return(kind==='receipt'&&s.scene==='bridge'||kind==='mark'&&s.scene==='shop')?{...s,[kind]:true}:s}
 function compare(s,ledger,tablet){
  if(!s.receipt||!s.mark)return {state:s,result:'missing'};
  if(!['alley','lin','pier','school'].includes(ledger)||!['alley','lin','pier','school'].includes(tablet))return {state:s,result:'incomplete'};
  const solved=ledger==='alley'&&tablet==='lin';
  if(s.solved&&!solved)return {state:s,result:'correct'};
  return {state:{...s,ledger,tablet,solved},result:solved?'correct':'wrong'};
 }
 root.LingfoTrial={KEY,fresh,parse,route,move,collect,compare};if(typeof module==='object')module.exports=root.LingfoTrial;
})(typeof globalThis==='object'?globalThis:this);
