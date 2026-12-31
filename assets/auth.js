/* Cipher Quest authentication session helpers (stage 8A).
   Login, password changes and Supabase auth remain in the homepage. */
(function(){'use strict';
async function fetchProfile(client,user){
 let username=user.user_metadata?.username||'User',role='user';
 try{
  const {data,error}=await client.from('profiles').select('username,role').eq('id',user.id).maybeSingle();
  if(error)throw error;
  if(data){username=data.username||username;role=data.role==='admin'?'admin':'user';}
 }catch(err){console.warn('Could not load profile:',err);}
 return {username,role};
}
async function fetchMustChange(client,user){
 try{
  const {data,error}=await client.from('profiles').select('must_change_password').eq('id',user.id).maybeSingle();
  if(error)throw error;
  return {mustChange:!!(data&&data.must_change_password),ok:true};
 }catch(err){
  console.warn('Could not check password status:',err);
  return {mustChange:false,ok:false};
 }
}

const ui={
 showForcePasswordView(){delete document.documentElement.dataset.prepaintAuth;document.getElementById('authView').style.display='none';document.getElementById('homeView').style.display='none';document.getElementById('forcePasswordView').style.display='block';document.getElementById('newPasswordInput').value='';document.getElementById('confirmNewPasswordInput').value='';document.getElementById('forcePasswordMessage').className='msg-box';document.getElementById('newPasswordInput').focus();},
 mode(value){document.getElementById('forcePasswordView').style.display='none';document.getElementById('loginForm').style.display=value==='signin'?'block':'none';document.getElementById('signupForm').style.display=value==='signup'?'block':'none';document.getElementById('tabSignIn').classList.toggle('active',value==='signin');document.getElementById('tabSignUp').classList.toggle('active',value==='signup');document.getElementById('authTitle').textContent=value==='signin'?'Sign In':'Create Account';document.getElementById('authSubtitle').textContent=value==='signin'?'Log in with your username and password.':'Choose a username and password to create your account.';document.getElementById('authMessage').className='msg-box';},
 message(text,kind='error'){const el=document.getElementById('authMessage');el.textContent=text;el.className='msg-box visible '+kind;},
 passwordMessage(text,kind='error'){const el=document.getElementById('forcePasswordMessage');el.textContent=text;el.className='msg-box visible '+kind;}
};

 function markInternalNav(navKey){try{sessionStorage.setItem(navKey,String(Date.now()));}catch(_){}}
 window.CipherQuestAuth={fetchProfile,fetchMustChange,ui,markInternalNav,create({TABS_KEY,TAB_ID,TAB_STALE_MS,NAV_KEY,USERNAME_EMAIL_DOMAIN,LOGOUT_SIGNAL_KEY,SCORE_KEY,OWNER_KEY,PUZZLE1_GUEST_KEY,EXTRA_GUEST_KEYS,PUZZLE1_BACKUP_PREFIX}){
function readTabs(){
 try{
  const raw=JSON.parse(localStorage.getItem(TABS_KEY)||'{}');
  const now=Date.now();
  const clean={};
  if(raw&&typeof raw==='object'){
   Object.keys(raw).forEach(k=>{
    if(Number(raw[k])&&now-Number(raw[k])<TAB_STALE_MS)clean[k]=Number(raw[k]);
   });
  }
  return clean;
 }catch(_){return {};}
}
function touchTab(){
 try{
  sessionStorage.removeItem(NAV_KEY);
  const tabs=readTabs();
  tabs[TAB_ID]=Date.now();
  localStorage.setItem(TABS_KEY,JSON.stringify(tabs));
 }catch(_){}
}
function removeTab(){
 try{
  const tabs=readTabs();
  delete tabs[TAB_ID];
  localStorage.setItem(TABS_KEY,JSON.stringify(tabs));
  return Object.keys(tabs).length;
 }catch(_){return 0;}
}
function asEmail(s){return s.trim().toLowerCase()+'@'+USERNAME_EMAIL_DOMAIN;}

function clearAllLocalSiteData(keepSupabaseSessionInTab=false){
 try{
  const keysToRemove=[];
  for(let i=0;i<localStorage.length;i++){
   const k=localStorage.key(i);
   if(!k||k===TABS_KEY||k===LOGOUT_SIGNAL_KEY)continue;
   if(
    k===SCORE_KEY||
    k===OWNER_KEY||
    k===PUZZLE1_GUEST_KEY||
    EXTRA_GUEST_KEYS.includes(k)||
    k.startsWith('puzzlehub_')||
    k.startsWith(PUZZLE1_BACKUP_PREFIX)||
    k.endsWith('_scored_answers_v1_guest')||
    k.endsWith('_scored_answers_v2_guest')||
    k.endsWith('_scored_answers_v6_guest')||
    k.endsWith('_scored_answers_v7_guest')||
    k.endsWith('_scored_answers_v8_guest')||
    k.endsWith('_answers_v1_guest')||
    k.endsWith('_answers_v2_guest')||
    k.endsWith('_answers_v5_guest')||
    (!keepSupabaseSessionInTab&&k.startsWith('sb-'))
   ){
    keysToRemove.push(k);
   }
  }
  keysToRemove.forEach(k=>localStorage.removeItem(k));
 }catch(_){}
 try{
  if(!keepSupabaseSessionInTab){
   const sKeys=[];
   for(let i=0;i<sessionStorage.length;i++){
    const k=sessionStorage.key(i);
    if(k&&(k.startsWith('sb-')||k.startsWith('puzzlehub_')))sKeys.push(k);
   }
   sKeys.forEach(k=>sessionStorage.removeItem(k));
  }
 }catch(_){}
}
function emitLogoutSignal(){
 try{localStorage.setItem(LOGOUT_SIGNAL_KEY,TAB_ID+':'+Date.now());}catch(_){}
}
function isRecentInternalNav(){try{const ts=Number(sessionStorage.getItem(NAV_KEY)||'0');return !!(ts&&Date.now()-ts<5000);}catch(_){return false;}}
return {readTabs,touchTab,removeTab,asEmail,clearAllLocalSiteData,emitLogoutSignal,isRecentInternalNav};
}};
})();
