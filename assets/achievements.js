/* Cipher Quest achievement catalogue and progress calculations.
   Loaded before the homepage's main script; no DOM or Supabase calls here. */
(function(){
 'use strict';
 window.CipherQuestAchievements = {
  create({PUZZLES,CATEGORY_TOTALS,DIFFICULTY_TOTALS}){
   const STICKER_BASE='./cosmetics/';
const half=n=>Math.ceil(n/2);
/* "All" and "half" goals stay locked while there is nothing to count. */
const reached=(have,need)=>need>0&&have>=need;
const eachCategory=(s,n)=>Object.keys(CATEGORY_TOTALS).every(c=>s.byCategory[c]>=n);
function ach(id,file,fallback,name,desc,check){return{id,sticker:STICKER_BASE+'achievement'+file+'.png',fallback,name,desc,check};}
const ACHIEVEMENTS=[
 ach('first_steps',1,'🧩','First Steps','Solve your first puzzle',s=>s.solvedCount>=1),
 ach('getting_started',2,'🚀','Getting Started','Solve 3 puzzles',s=>s.solvedCount>=3),
 ach('clue_collector',3,'🔎','Clue Collector','Solve 5 puzzles',s=>s.solvedCount>=5),
 ach('polyglot_trio',4,'🌐','Polyglot Trio','Solve 1 puzzle from each category',s=>eachCategory(s,1)),
 ach('polyglot_explorer',5,'🧭','Polyglot Explorer','Solve 2 puzzles from each category',s=>eachCategory(s,2)),
 ach('momentum_starter',6,'⚡','Momentum Starter','Score 200+ points',s=>s.totalPoints>=200),
 ach('thousand_point_club',11,'💯','Thousand-Point Club','Score 1000+ points',s=>s.totalPoints>=1000),
 ach('score_hunter',7,'🎯','Score Hunter','Score 3000+ points',s=>s.totalPoints>=3000),
 ach('shopaholic',28,'🛍️','Shopaholic','Buy every item in the shop',s=>s.shop.ready&&s.shop.total>0&&reached(s.shop.owned,s.shop.total)),
 ach('double_digits',8,'🔟','Double Digits','Solve 10 puzzles',s=>s.solvedCount>=10),
 ach('polyglot_ambassador',9,'🤝','Polyglot Ambassador','Solve 3 puzzles from each category',s=>eachCategory(s,3)),
 ach('polyglot_master',10,'🌍','Polyglot Master','Solve 5 puzzles from each category',s=>eachCategory(s,5)),
 ach('culture_master',29,'🏛️','Culture Master','Solve all Culture puzzles',s=>reached(s.byCategory.culture,CATEGORY_TOTALS.culture)),
 ach('culture_explorer',20,'🎭','Culture Explorer','Solve half of the Culture puzzles',s=>reached(s.byCategory.culture,half(CATEGORY_TOTALS.culture))),
 ach('language_explorer',21,'🔤','Language Explorer','Solve half of the Languages puzzles',s=>reached(s.byCategory.languages,half(CATEGORY_TOTALS.languages))),
 ach('language_master',30,'📚','Language Master','Solve all Languages puzzles',s=>reached(s.byCategory.languages,CATEGORY_TOTALS.languages)),
 ach('cipher_explorer',22,'🔐','Script and Cipher Explorer','Solve half of the Scripts & Codes puzzles',s=>reached(s.byCategory.codes,half(CATEGORY_TOTALS.codes))),
 ach('cipher_master',31,'🗝️','Script and Cipher Master','Solve all Scripts & Codes puzzles',s=>reached(s.byCategory.codes,CATEGORY_TOTALS.codes)),
 ach('halfway_hero',23,'💎','Halfway Hero','Solve half of all puzzles',s=>reached(s.solvedCount,half(PUZZLES.length))),
 ach('puzzle_master',36,'👑','Puzzle Master','Solve all puzzles',s=>reached(s.solvedCount,PUZZLES.length)),
 ach('perfect_solver',37,'⭐','Perfect Solver','Solve all puzzles without using any hints',s=>s.noHints&&reached(s.solvedCount,PUZZLES.length))
];
[
 ['medium',[['stepping_up','Stepping Up',12],['steady_climber','Steady Climber',13],['medium_trailblazer','Medium Trailblazer',24],['medium_conqueror','Medium Conqueror',34]]],
 ['hard',[['into_the_deep','Into the Deep',14],['hardened_solver','Hardened Solver',25],['hard_trailblazer','Hard Trailblazer',32],['hard_conqueror','Hard Conqueror',35]]],
 ['extreme',[['edge_of_madness','Edge of Madness',15],['beyond_limits','Beyond Limits',26],['extreme_trailblazer','Extreme Trailblazer',33],['extreme_conqueror','Extreme Conqueror',36]]]
].forEach(([level,[first,three,most,all]])=>{
 const total=DIFFICULTY_TOTALS[level],done=s=>s.byDifficulty[level];
 ACHIEVEMENTS.push(
  ach(first[0],first[2],'🥉',first[1],'Solve your first '+level+' puzzle',s=>done(s)>=1),
  ach(three[0],three[2],'🥈',three[1],'Solve 3 '+level+' puzzles',s=>done(s)>=3),
  ach(most[0],most[2],'🥇',most[1],'Solve half of the '+level+' puzzles',s=>reached(done(s),half(total))),
  ach(all[0],all[2],'🏆',all[1],'Solve all '+level+' puzzles',s=>reached(done(s),total))
 );
});
ACHIEVEMENTS.push(
 ach('first_purchase',17,'🪙','First Purchase','Buy your first item from the shop',s=>s.shop.owned>=1),
 ach('window_shopper',18,'🪟','Window Shopper','Buy half of the items in the shop',s=>reached(s.shop.owned,half(s.shop.total))),
 ach('animal_lover',16,'🐾','Animal lover','Buy every avatar in the shop',s=>reached(s.shop.avatarsOwned,s.shop.avatars)),
 ach('perfectionist',37,'🏅','Perfectionist','Unlock every other achievement',s=>ACHIEVEMENTS.every(a=>a.id==='perfectionist'||a.check(s)))
);

function achievementProgress(a,s){
   const id=a.id,shop=s.shop||{total:0,owned:0,avatars:0,avatarsOwned:0};
   const metric=(have,need)=>({have:Math.max(0,Number(have)||0),need:Math.max(0,Number(need)||0)});
   const solvedGoals={first_steps:1,getting_started:3,clue_collector:5,double_digits:10,halfway_hero:half(PUZZLES.length),puzzle_master:PUZZLES.length,perfect_solver:PUZZLES.length};
   if(Object.hasOwn(solvedGoals,id)){
    if(id==='perfect_solver'&&!s.noHints)return {have:s.solvedCount,need:PUZZLES.length,note:'Hints used: no-hint condition not met'};
    return metric(s.solvedCount,solvedGoals[id]);
   }
   const pointGoals={momentum_starter:200,score_hunter:500,thousand_point_club:1000};
   if(Object.hasOwn(pointGoals,id))return metric(s.totalPoints,pointGoals[id]);
   const categoryGoals={culture_explorer:['culture',half(CATEGORY_TOTALS.culture)],culture_master:['culture',CATEGORY_TOTALS.culture],language_explorer:['languages',half(CATEGORY_TOTALS.languages)],language_master:['languages',CATEGORY_TOTALS.languages],cipher_explorer:['codes',half(CATEGORY_TOTALS.codes)],cipher_master:['codes',CATEGORY_TOTALS.codes]};
   if(categoryGoals[id]){const [cat,need]=categoryGoals[id];return metric(s.byCategory[cat],need);}
   const eachGoals={polyglot_trio:1,polyglot_explorer:2,polyglot_ambassador:3,polyglot_master:5};
   if(Object.hasOwn(eachGoals,id)){
    const n=eachGoals[id];return metric(Object.keys(CATEGORY_TOTALS).reduce((sum,c)=>sum+Math.min(n,s.byCategory[c]),0),n*Object.keys(CATEGORY_TOTALS).length);
   }
   if(id==='first_purchase')return metric(shop.owned,1);
   if(id==='window_shopper')return metric(shop.owned,half(shop.total));
   if(id==='shopaholic')return shop.ready&&shop.total>0?metric(shop.owned,shop.total):{have:0,need:0,note:'Shop catalogue loading'};
   if(id==='animal_lover')return metric(shop.avatarsOwned,shop.avatars);
   if(id==='perfectionist')return metric(ACHIEVEMENTS.filter(x=>x.id!=='perfectionist'&&x.check(s)).length,ACHIEVEMENTS.length-1);
   for(const level of ['medium','hard','extreme']){
    const names={medium:['stepping_up','steady_climber','medium_trailblazer','medium_conqueror'],hard:['into_the_deep','hardened_solver','hard_trailblazer','hard_conqueror'],extreme:['edge_of_madness','beyond_limits','extreme_trailblazer','extreme_conqueror']};
    const index=names[level].indexOf(id);
    if(index!==-1){const need=[1,3,half(DIFFICULTY_TOTALS[level]),DIFFICULTY_TOTALS[level]][index];return metric(s.byDifficulty[level],need);}
   }
   return null;
  }
  
   return {ACHIEVEMENTS,achievementProgress};
  }
 };
})();
