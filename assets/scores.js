/* Cipher Quest score calculations and local score reads. */
(function(){'use strict';
 function syncMessage(text,kind='info'){const el=document.getElementById('syncStatus');el.textContent=text;document.getElementById('syncPanel').className='sync-status '+kind;document.getElementById('retrySyncBtn').style.display=kind==='error'?'inline-flex':'none';document.getElementById('syncPanel').style.display=kind==='error'?'block':'none';}
 window.CipherQuestScores={syncMessage,create({PUZZLES,PUZZLE_MAX,DEFAULT_MAX_POINTS,SCORE_KEY,PUZZLE1_GUEST_KEY,SYNC_MARK_PREFIX,OWNER_KEY,PUZZLE1_BACKUP_PREFIX,getState,setFallbackAllowed}){
function reconcileLocalWithServer(userId,nextServerPoints){
 try{
  const marks=readSyncMarks(userId);
  const wiped=[];
  for(const [id] of PUZZLES){
   const serverPts=safeNumber(nextServerPoints[id],getPuzzleMax(id));
   if(serverPts<safeNumber(marks[id],getPuzzleMax(id)))wiped.push(id);
   marks[id]=serverPts;
  }
  writeSyncMarks(userId,marks);
  if(!wiped.length)return;
  const raw=localStorage.getItem(SCORE_KEY);
  const saved=raw?JSON.parse(raw):{};
  const nextSaved=saved&&typeof saved==='object'&&!Array.isArray(saved)?{...saved}:{};
  for(const id of wiped){
   const serverPts=safeNumber(nextServerPoints[id],getPuzzleMax(id));
   if(serverPts===0)delete nextSaved[id];
   else nextSaved[id]={...(nextSaved[id]||{}),points:serverPts,q:{}};
  }
  localStorage.setItem(SCORE_KEY,JSON.stringify(nextSaved));
  if(userId)localStorage.setItem('puzzlehub_scores_backup_'+userId,JSON.stringify(nextSaved));
  if(wiped.includes('rats')&&safeNumber(nextServerPoints.rats,getPuzzleMax('rats'))===0){
   try{
    const p1Raw=localStorage.getItem(PUZZLE1_GUEST_KEY);
    if(p1Raw){
     const p1=JSON.parse(p1Raw);
     if(p1&&p1.scores&&(Number(p1.scores.q1)||Number(p1.scores.q2)||Number(p1.scores.q3))){
      p1.scores={q1:0,q2:0,q3:0};
      localStorage.setItem(PUZZLE1_GUEST_KEY,JSON.stringify(p1));
     }
    }
    if(userId)localStorage.removeItem(PUZZLE1_BACKUP_PREFIX+userId);
   }catch(_){}
  }
 }catch(e){console.warn('Could not reconcile local scores with server:',e);}
}
function claimLocalScores(id){
 try{
  const owner=localStorage.getItem(OWNER_KEY);
  setFallbackAllowed(!owner||owner===id);
  if(owner&&owner!==id){
   const current=localStorage.getItem(SCORE_KEY);
   if(current)localStorage.setItem('puzzlehub_scores_backup_'+owner,current);
   const savedForUser=localStorage.getItem('puzzlehub_scores_backup_'+id);
   if(savedForUser)localStorage.setItem(SCORE_KEY,savedForUser);
   else localStorage.removeItem(SCORE_KEY);

   const p1Current=localStorage.getItem(PUZZLE1_GUEST_KEY);
   if(p1Current)localStorage.setItem(PUZZLE1_BACKUP_PREFIX+owner,p1Current);
   const p1ForUser=localStorage.getItem(PUZZLE1_BACKUP_PREFIX+id);
   if(p1ForUser)localStorage.setItem(PUZZLE1_GUEST_KEY,p1ForUser);
   else localStorage.removeItem(PUZZLE1_GUEST_KEY);
  }
  localStorage.setItem(OWNER_KEY,id);
 }catch(e){syncMessage('Browser storage unavailable. Progress may not be saved.','error');}
}
function getPuzzleMax(id,entry){const savedMax=Number(entry&&entry.max);if(Number.isFinite(savedMax)&&savedMax>0)return savedMax;return PUZZLE_MAX[id]||DEFAULT_MAX_POINTS;}
function safeNumber(v,max=DEFAULT_MAX_POINTS){const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.min(max,n)):0;}
function readLocalPoints(){
 const {currentUserId,fallbackAllowed}=getState();
 let saved={};
 try{const v=localStorage.getItem(SCORE_KEY);saved=v?JSON.parse(v):{};if(!saved||typeof saved!=='object'||Array.isArray(saved))saved={};}catch(e){console.warn('Invalid shared score data:',e);}
 const result={};
 for(const [id] of PUZZLES){
  const entry=saved[id]||{};
  const maxPts=getPuzzleMax(id,entry);
  let points=safeNumber(entry.points,maxPts);
  if(entry.q&&typeof entry.q==='object'){
   const fromQuestions=Object.values(entry.q).reduce((sum,n)=>sum+(Number.isFinite(Number(n))?Math.max(0,Number(n)):0),0);
   points=Math.max(points,safeNumber(fromQuestions,maxPts));
  }
  result[id]=points;
 }
 try{
  if(currentUserId&&!fallbackAllowed)return result;
  const progress=JSON.parse(localStorage.getItem(PUZZLE1_GUEST_KEY)||'null');
  if(progress&&progress.scores){
   const q=progress.scores;
   const fromPuzzle1=Math.min(10,Math.max(0,Number(q.q1)||0))+Math.min(10,Math.max(0,Number(q.q2)||0))+Math.min(20,Math.max(0,Number(q.q3)||0));
   result.rats=Math.max(result.rats,safeNumber(fromPuzzle1,getPuzzleMax('rats',saved.rats)));
  }
 }catch(e){console.warn('Puzzle 1 backup progress could not be read:',e);}
 return result;
}

function readSyncMarks(userId){try{const v=JSON.parse(localStorage.getItem(SYNC_MARK_PREFIX+userId)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch(_){return {};}}
function writeSyncMarks(userId,marks){try{localStorage.setItem(SYNC_MARK_PREFIX+userId,JSON.stringify(marks));}catch(_){}}
async function fetchCloudScores(client,userId,getPuzzleMax,safeNumber){
 const {data,error}=await client.from('puzzle_scores').select('puzzle_id,points').eq('user_id',userId);
 if(error)throw error;
 const hints=await client.from('puzzle_hint_uses').select('puzzle_id,cost').eq('user_id',userId);
 const points={};
 (data||[]).forEach(r=>{points[r.puzzle_id]=safeNumber(r.points,getPuzzleMax(r.puzzle_id));});
 let hintData=null;
 if(hints.error)console.warn('Could not load hint costs:',hints.error);
 else{
  let spent=0;const counts={},costs={};
  (hints.data||[]).forEach(r=>{const c=Number(r.cost)||0;spent+=c;counts[r.puzzle_id]=(counts[r.puzzle_id]||0)+1;costs[r.puzzle_id]=(costs[r.puzzle_id]||0)+c;});
  hintData={spent,counts,costs};
 }
 return {points,hintData};
}

 async function loadCloudScoreState(client,userId,{isCurrent,apply,onError}){
  try{
   const result=await fetchCloudScores(client,userId,getPuzzleMax,safeNumber);
   if(!isCurrent())return;
   apply(result);
  }catch(err){onError(err);}
 }
 async function runScoreRefresh({loadScores,refreshCosmeticsUI,refreshLeaderboard}){
  await loadScores();
  await refreshCosmeticsUI();
  await refreshLeaderboard(true);
 }
 return {getPuzzleMax,safeNumber,readLocalPoints,readSyncMarks,writeSyncMarks,fetchCloudScores,reconcileLocalWithServer,claimLocalScores,loadCloudScoreState,runScoreRefresh};
 }};
})();
