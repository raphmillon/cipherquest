/* Cipher Quest progression helpers. No database writes or UI side effects. */
(function(){
 'use strict';
 function rankThreshold(i,totalMax,rankCount){return Math.ceil(totalMax*(i+1)/rankCount);}
function getPuzzleStatus(id,points,maxPts){
 const done=maxPts>0&&points>=maxPts;
 if(done)return 'completed';
 if(points>0)return 'in_progress';
 return 'not_started';
}
function lockReason(id,points,solved,hardSolved,{UNLOCK_RULES,DIFFICULTY_BY_ID,puzzleUnlocks}){
 const rule=UNLOCK_RULES[DIFFICULTY_BY_ID[id]];
 /* never lock a puzzle the player has bought or already scored on */
 if(points>0||puzzleUnlocks.bought.has(id))return '';
 /* any puzzle for sale in the shop stays locked until bought, whatever its difficulty */
 const offer=puzzleUnlocks.offers.find(o=>o.puzzle_id===id);
 if(offer)return 'Buy it in the shop for '+offer.price+' coins to unlock';
 if(!rule)return '';
 const more=Math.max(0,rule.solved-solved),needHard=Math.max(0,(rule.hard||0)-hardSolved);
 const parts=[];
 if(more)parts.push(more+' more puzzle'+(more===1?'':'s'));
 if(needHard)parts.push((more?'including ':'')+needHard+' Hard puzzle'+(needHard===1?'':'s'));
 return parts.length?'Solve '+parts.join(', ')+' to unlock':'';
}
 window.CipherQuestProgression={rankThreshold,getPuzzleStatus,lockReason};
})();
