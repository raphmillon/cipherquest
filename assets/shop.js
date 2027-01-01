/* Cipher Quest shop asset and catalogue helpers.
   Pure UI helpers; purchases and account state remain in the homepage for now. */
(function(){
 'use strict';
 function shopMessage(text,kind='success'){
  const el=document.getElementById('shopMessage');
  if(!el)return;
  if(!text){el.textContent='';el.className='shop-msg';return;}
  el.textContent=text;el.className='shop-msg visible '+kind;
 }
 function shopStats(state, isPurchasableCosmetic, isAvatarCosmetic, offers, bought, ready, pointsByPuzzle, getPuzzleMax, safeNumber){
  const items=(state.catalog||[]).filter(isPurchasableCosmetic);
  const avatars=items.filter(isAvatarCosmetic);
  const owned=list=>list.filter(c=>state.owned.has(c.id)).length;
  const offerIds=new Set((offers||[]).map(o=>String(o.puzzle_id||'')).filter(Boolean));
  // An offer is acquired if bought OR previously completed, never twice.
  const purchased=Array.from(offerIds).filter(id=>{
   if(bought&&bought.has(id))return true;
   const max=getPuzzleMax(id);
   return max>0&&safeNumber((pointsByPuzzle||{})[id],max)>=max;
  }).length;
  return {total:items.length+offerIds.size,owned:owned(items)+purchased,avatars:avatars.length,avatarsOwned:owned(avatars),ready:!!ready};
 }
 function collectionProgress(state,isPurchasable,isAvatar,isFrame,offers,bought,points,getMax,safeNumber){
  const items=(state.catalog||[]).filter(isPurchasable);
  const count=list=>({owned:list.filter(x=>state.owned.has(x.id)).length,total:list.length});
  const unique=new Set((offers||[]).map(o=>String(o.puzzle_id||'')).filter(Boolean));
  const puzzles={total:unique.size,owned:[...unique].filter(id=>(bought&&bought.has(id))||(getMax(id)>0&&safeNumber((points||{})[id],getMax(id))>=getMax(id))).length};
  const cosmetics=count(items);
  return {all:{total:cosmetics.total+puzzles.total,owned:cosmetics.owned+puzzles.owned},avatars:count(items.filter(isAvatar)),frames:count(items.filter(isFrame)),puzzles};
 }
 window.CipherQuestShop = {
  shopMessage,shopStats,collectionProgress,
  create({node}){
function isImageAssetRef(ref){
 if(!ref)return false;
 const s=String(ref).trim();
 return /^(https?:\/\/|data:image\/|blob:|\/|\.\.?\/)/i.test(s)||/\.(png|jpe?g|gif|webp|svg|avif)(\?.*)?$/i.test(s);
}
function framePreviewSvg(key){
 const palettes={
  'frame-brass':{bg:'#fef3c7',stroke:'#b45309',accent:'#f59e0b',dash:''},
  'frame-blueprint':{bg:'#e0f2fe',stroke:'#0284c7',accent:'#38bdf8',dash:'4 2'},
  'frame-dispatch':{bg:'#ffe4e6',stroke:'#9f1239',accent:'#fb7185',dash:''},
  'frame-gilded':{bg:'#fef9c3',stroke:'#d97706',accent:'#fde047',dash:''},
  'frame-aurora':{bg:'#f3e8ff',stroke:'#7c3aed',accent:'#06b6d4',dash:''},
  'frame-fire':{bg:'#450a0a',stroke:'#f97316',accent:'#fef08a',dash:''}
 };
 const p=palettes[key]||{bg:'#f8fafc',stroke:'#64748b',accent:'#94a3b8',dash:''};
 const dashAttr=p.dash?' stroke-dasharray="'+p.dash+'"':'';
 return 'data:image/svg+xml;utf8,'+encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44">'
  +'<rect x="2" y="2" width="40" height="40" rx="8" fill="'+p.bg+'" stroke="'+p.stroke+'" stroke-width="2.5"'+dashAttr+'/>'
  +'<rect x="8" y="9" width="28" height="26" rx="4" fill="#ffffff" stroke="'+p.accent+'" stroke-width="1.5"/>'
  +'<line x1="13" y1="16" x2="31" y2="16" stroke="'+p.stroke+'" stroke-width="2" stroke-linecap="round"/>'
  +'<line x1="13" y1="22" x2="26" y2="22" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>'
  +'</svg>'
 );
}
function makeAssetNode(ref,alt,cls,fallbackText='❔'){
 if(cls&&cls.includes('frame-swatch')){
  const key=String(ref||'').trim();
  const safeKey=/^frame-[a-z0-9-]+$/i.test(key)?key:'';
  const img=node('img','shop-icon frame-swatch'+(safeKey?' '+safeKey:''));
  img.src=framePreviewSvg(safeKey);
  img.alt=alt||'Frame preview';
  return img;
 }
 if(isImageAssetRef(ref)){
  const img=node('img',cls||'');
  img.src=ref;
  img.alt=alt||'';
  img.addEventListener('error',()=>{
   const span=node('span',cls||'');
   span.textContent=fallbackText;
   span.setAttribute('aria-label',alt||'');
   img.replaceWith(span);
  },{once:true});
  return img;
 }
 const span=node('span',cls||'');
 span.textContent=ref||fallbackText;
 span.setAttribute('aria-label',alt||'');
 return span;
}
function isAvatarCosmetic(item){
 const kind=String(item?.kind||'').toLowerCase();
 const id=String(item?.id||'').toLowerCase();
 return kind==='avatar'||id.startsWith('avatar_');
}
function isFrameCosmetic(item){
 const kind=String(item?.kind||'').toLowerCase();
 const id=String(item?.id||'').toLowerCase();
 const ref=String(item?.asset_ref||'').toLowerCase();
 return kind==='frame'||kind==='card_frame'||kind==='border'||id.startsWith('frame_')||id.startsWith('frame-')||ref.startsWith('frame-');
}
function isStickerCosmetic(item){
 const kind=String(item?.kind||'').toLowerCase();
 const id=String(item?.id||'').toLowerCase();
 return kind==='sticker'||id.startsWith('sticker_')||id.startsWith('sticker-');
}
function isPurchasableCosmetic(item){
 return isAvatarCosmetic(item)||isFrameCosmetic(item);
}

   return {isImageAssetRef,framePreviewSvg,makeAssetNode,isAvatarCosmetic,isFrameCosmetic,isStickerCosmetic,isPurchasableCosmetic};
  }
 };
})();
