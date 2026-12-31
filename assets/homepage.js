/* Cipher Quest homepage interface helpers. */
(function(){'use strict';
// Deterministic selection: unfinished first, then underexplored categories.
// Only unlocked and unsolved puzzles can be recommended.
function selectNextQuest(pointsById,{PUZZLES,lockedIds,safeNumber,getPuzzleMax,DIFFICULTY_BY_ID,UNLOCK_RULES}){
 const available=PUZZLES.map((row,index)=>{
  const [id,,,,category]=row;
  const max=getPuzzleMax(id);
  const points=safeNumber(pointsById[id],max);
  return {row,index,id,category,max,points,difficulty:DIFFICULTY_BY_ID[id]||'easy'};
 }).filter(p=>p.max>0&&p.points<p.max&&!lockedIds.has(p.id));
 if(!available.length)return null;
 // Keep the same partly completed puzzle until it is finished or inaccessible.
 const started=available.filter(p=>p.points>0);
 if(started.length)return started[0].row;
 const totals={},solved={};
 PUZZLES.forEach(([id,,,,category])=>{
  totals[category]=(totals[category]||0)+1;
  if(safeNumber(pointsById[id],getPuzzleMax(id))>=getPuzzleMax(id))solved[category]=(solved[category]||0)+1;
 });
 // When Hard completion is needed for Extreme, prefer accessible Hard puzzles
 // within otherwise equally underexplored categories.
 const hardSolved=PUZZLES.filter(([id])=>DIFFICULTY_BY_ID[id]==='hard'&&safeNumber(pointsById[id],getPuzzleMax(id))>=getPuzzleMax(id)).length;
 const needsHard=!!UNLOCK_RULES?.extreme?.hard&&hardSolved<UNLOCK_RULES.extreme.hard;
 available.sort((a,b)=>{
  const exploration=(solved[a.category]||0)/totals[a.category]-(solved[b.category]||0)/totals[b.category];
  if(exploration)return exploration;
  if(needsHard&&a.difficulty!==b.difficulty){
   if(a.difficulty==='hard')return -1;
   if(b.difficulty==='hard')return 1;
  }
  return a.index-b.index;
 });
 return available[0].row;
}
function updateNextQuest(pointsById,{PUZZLES,lockedIds,safeNumber,getPuzzleMax,PUZZLE_COUNT,LABELS,DIFFICULTY_BY_ID,UNLOCK_RULES}){
 const el=id=>document.getElementById(id);
 const title=el('continueQuestTitle'),desc=el('continueQuestDescription'),link=el('continueQuestLink');
 const details=el('continueQuestDetails'),reason=el('continueQuestReason');
 if(!title||!desc||!link)return;
 const next=selectNextQuest(pointsById,{PUZZLES,lockedIds,safeNumber,getPuzzleMax,DIFFICULTY_BY_ID,UNLOCK_RULES});
 if(details)details.hidden=true;
 if(reason)reason.hidden=true;
 if(!next){
  const remaining=PUZZLES.some(([id])=>safeNumber(pointsById[id],getPuzzleMax(id))<getPuzzleMax(id));
  title.textContent=remaining?'More puzzles are waiting':'Quest Complete! 🎉';
  desc.textContent=remaining?'Solve more puzzles to unlock the next ones.':'Congratulations! You have solved all '+PUZZLE_COUNT+' puzzles.';
  link.style.display='none';link.removeAttribute('href');return;
 }
 const [id,name,file,,category]=next;
 const max=getPuzzleMax(id),pts=safeNumber(pointsById[id],max),started=pts>0;
 const difficulty=DIFFICULTY_BY_ID[id]||'easy';
 title.textContent=started?'Pick up where you left off':'Ready for your next puzzle?';
 desc.textContent=name;
 if(details){
  el('continueQuestDifficulty').textContent=difficulty.charAt(0).toUpperCase()+difficulty.slice(1);
  el('continueQuestCategory').textContent=LABELS[category]||category;
  el('continueQuestProgress').textContent=started?pts+' / '+max+' points':'Not started';
  details.hidden=false;
 }
 if(reason){
  reason.textContent=started?'You have already made progress on this puzzle. Finish what you started!':
   'A chance to explore '+(LABELS[category]||category)+' and broaden your quest.';
  reason.hidden=false;
 }
 link.textContent=(started?'Continue ':'Start ')+name+' →';
 link.href='./puzzles/'+encodeURIComponent(file);
 link.style.display='inline-flex';
}

  function updateNextMission(stats,{UNLOCK_RULES,DIFFICULTY_NAMES,ACHIEVEMENTS,achievementProgress,cosmeticsLoadedFor,currentUserId,unlocksLoadedFor,CATEGORY_TOTALS,LABELS,node}){
   const title=document.getElementById('nextMissionTitle'),desc=document.getElementById('missionDescription'),progress=document.getElementById('missionProgressText'),percent=document.getElementById('missionProgressPercent'),fill=document.getElementById('missionProgressFill'),track=document.getElementById('missionProgressTrack'),secondary=document.getElementById('missionSecondary');
   if(!title||!secondary)return;
   const make=(kind,name,detail,have,need)=>({kind,name,detail,have:Math.max(0,have),need:Math.max(1,need)});
   const solved=stats.solvedCount;
   const difficulties=['medium','hard','extreme'];
   const pending=difficulties.map(level=>{
    const rule=UNLOCK_RULES[level];
    if(!rule)return null;
    const countRemaining=Math.max(0,rule.solved-solved);
    const hardRemaining=Math.max(0,(rule.hard||0)-stats.byDifficulty.hard);
    if(!countRemaining&&!hardRemaining)return null;
    const requirement=rule.solved+(rule.hard||0);
    const attained=Math.min(solved,rule.solved)+Math.min(stats.byDifficulty.hard,rule.hard||0);
    const pieces=[];
    if(countRemaining)pieces.push('solve '+countRemaining+' more puzzle'+(countRemaining===1?'':'s'));
    if(hardRemaining)pieces.push('solve '+hardRemaining+' Hard puzzle'+(hardRemaining===1?'':'s'));
    return make('unlock','🔓 Unlock '+DIFFICULTY_NAMES[level]+' Difficulty',pieces.join(' and ')+'.',attained,requirement);
   }).filter(Boolean);
   const achCandidates=ACHIEVEMENTS.filter(a=>!a.check(stats)).map(a=>{
    const p=achievementProgress(a,stats);
    if(!p||!p.need||p.note)return null;
    // Skip objectives that depend on shop data until it has loaded.
    if(['first_purchase','window_shopper','shopaholic','animal_lover'].includes(a.id)&&(cosmeticsLoadedFor!==currentUserId||(a.id==='shopaholic'&&unlocksLoadedFor!==currentUserId)))return null;
    return {...make('achievement','🏅 '+a.name,'Earn the '+a.name+' badge.',Math.min(p.have,p.need),p.need),remaining:p.need-p.have};
   }).filter(a=>a&&a.remaining>0).sort((a,b)=>(a.remaining/a.need-b.remaining/b.need)||(a.remaining-b.remaining));
   // Encourage exploration of the least-completed puzzle category.
   // Use proportions, not raw counts, because categories have different sizes.
   const categories=Object.keys(CATEGORY_TOTALS).filter(c=>CATEGORY_TOTALS[c]>0&&stats.byCategory[c]<CATEGORY_TOTALS[c]);
   categories.sort((a,b)=>stats.byCategory[a]/CATEGORY_TOTALS[a]-stats.byCategory[b]/CATEGORY_TOTALS[b]);
   const category=categories.length?make('category','🧭 Explore '+LABELS[categories[0]],'Discover more puzzles in '+LABELS[categories[0]]+'.',stats.byCategory[categories[0]],CATEGORY_TOTALS[categories[0]]):null;
   const primary=pending[0]||achCandidates[0]||category||make('complete','🎉 Quest Complete!','You have reached every available milestone.',1,1);
   title.textContent=primary.name;desc.textContent=primary.detail;
   const ratio=Math.max(0,Math.min(1,primary.have/primary.need));
   progress.textContent=primary.have+' / '+primary.need+' completed';
   percent.textContent=Math.round(ratio*100)+'%';fill.style.width=Math.round(ratio*100)+'%';track.setAttribute('aria-valuenow',String(Math.round(ratio*100)));
   const extras=[];
   if(primary.kind!=='achievement'&&achCandidates[0])extras.push(achCandidates[0]);
   if(primary.kind==='achievement'&&achCandidates[1])extras.push(achCandidates[1]);
   if(primary.kind!=='category'&&category)extras.push(category);
   if(extras.length<2&&pending[1])extras.push(pending[1]);
   secondary.replaceChildren();
   extras.slice(0,2).forEach(m=>{
    const card=node('div','mission-mini');card.appendChild(node('div','mission-mini-title',m.name));
    card.appendChild(node('div','mission-mini-detail',m.have+' / '+m.need+' completed'));
    secondary.appendChild(card);
   });
  }
function countSolvedByDifficulty(PUZZLES,DIFFICULTY_BY_ID,pointsById,getPuzzleMax,safeNumber,getPuzzleStatus,DIFFICULTY_NAMES){
 const counts=Object.fromEntries(Object.keys(DIFFICULTY_NAMES).map(level=>[level,0]));
 PUZZLES.forEach(([id])=>{
  const max=getPuzzleMax(id);
  if(getPuzzleStatus(id,safeNumber(pointsById[id],max),max)==='completed'){
   const level=DIFFICULTY_BY_ID[id];
   if(Object.hasOwn(counts,level))counts[level]++;
  }
 });
 return counts;
}
window.CipherQuestHomepage={selectNextQuest,updateNextQuest,updateNextMission,countSolvedByDifficulty,create({KEY,names}){
function bindDetailsToggle(detailsEl,summaryEl,showText,hideText){
 if(!detailsEl||!summaryEl)return;
 const sync=()=>{summaryEl.textContent=detailsEl.open?hideText:showText;};
 detailsEl.addEventListener('toggle',sync);
 sync();
}
function restoreDifficultyTab(){
 try{
  const saved=sessionStorage.getItem(KEY);
  return Object.hasOwn(names,saved)?saved:'easy';
 }catch(_){return 'easy';}
}
function rememberDifficultyTab(level){
 try{sessionStorage.setItem(KEY,level);}catch(_){}
}

function matchesFilter(filter,category,status){
 if(filter==='all')return true;
 if(filter==='not_started'||filter==='in_progress'||filter==='completed')return status===filter;
 return category===filter;
}
function comparePuzzleCards(a,b,sort,countsLoaded){
  if(sort==='alpha')return a.title.localeCompare(b.title,undefined,{sensitivity:'base'})||a.index-b.index;
  if(sort==='popular'){
   if(!countsLoaded)return a.index-b.index;
   return (b.solvers-a.solvers)||a.index-b.index;
  }
  if(sort==='least_solved'){
   if(!countsLoaded)return a.index-b.index;
   return (a.solvers-b.solvers)||a.index-b.index;
  }
  return a.index-b.index;
}
function updateTrackerToggle(tierTracker,toggleTrackerBtn,collapsed){
 if(tierTracker)tierTracker.classList.toggle('collapsed',collapsed);
 if(toggleTrackerBtn){
  toggleTrackerBtn.setAttribute('aria-expanded',String(!collapsed));
  toggleTrackerBtn.textContent=collapsed?'Show slots':'Hide slots';
 }
}
function updateFilterButtons(filterPills,activeFilter){
 filterPills.querySelectorAll('.filter-btn').forEach(btn=>{
  const isActive=btn.dataset.filter===activeFilter;
  btn.classList.toggle('active',isActive);
  btn.setAttribute('aria-pressed',String(isActive));
 });
}
return {bindDetailsToggle,restoreDifficultyTab,rememberDifficultyTab,matchesFilter,comparePuzzleCards,updateTrackerToggle,updateFilterButtons};
}};
})();
