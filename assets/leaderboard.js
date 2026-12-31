/* Cipher Quest leaderboard: presentation and read-only cloud retrieval. */
(function(){
 'use strict';
 window.CipherQuestLeaderboard={
  create({$,node,rankIndex,RANKS,getState,setLastFetch,syncMessage}){
function showLeaderboardMessage(text){$('lbList').replaceChildren();$('lbMessage').textContent=text;$('lbMessage').style.display='block';}
function renderLeaderboard(rows){const list=$('lbList');list.replaceChildren();if(!rows.length){showLeaderboardMessage('Nobody is on the board yet. Solve a puzzle to be the first!');return;}$('lbMessage').style.display='none';rows.forEach((r,i)=>{const place=Number(r.place)||i+1;if(r.is_me&&i===rows.length-1&&place>10)list.appendChild(node('li','lb-gap','⋯'));const li=node('li','lb-row'+(r.is_me?' me':''));li.appendChild(node('span','lb-place',({1:'🥇',2:'🥈',3:'🥉'})[place]||'#'+place));const who=node('div');who.appendChild(node('span','lb-name',String(r.username||'Player')+(r.is_me?' (you)':'')));const ix=rankIndex(Number(r.total_points)||0);if(ix>=0)who.appendChild(node('span','lb-rank-title',RANKS[ix][1]+' '+RANKS[ix][0]));li.appendChild(who);li.appendChild(node('span','lb-pts',(Number(r.total_points)||0)+' pts'));list.appendChild(li);});}
async function refreshLeaderboard(force=false){const {client,currentUserId,mustChangePassword,lastFetch,requestVersion}=getState();if(!client||!currentUserId||mustChangePassword)return;if(!force&&Date.now()-lastFetch<20000)return;const id=currentUserId,version=requestVersion;try{const {data,error}=await client.rpc('get_leaderboard',{max_rows:10});if(id!==getState().currentUserId||version!==getState().requestVersion||getState().mustChangePassword)return;if(error)throw error;setLastFetch(Date.now());renderLeaderboard(data||[]);}catch(err){if(id!==getState().currentUserId||version!==getState().requestVersion||getState().mustChangePassword)return;console.warn('Leaderboard error:',err);showLeaderboardMessage('The leaderboard is unavailable right now. Please try again later.');syncMessage('The leaderboard could not be loaded right now. Your scores are safe.','error');}}
   return {showLeaderboardMessage,renderLeaderboard,refreshLeaderboard};
  }
 };
})();
