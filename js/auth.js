/* js/auth.js — Google + email/password test-account gate. Whitelist-driven roles. */
(function(){
const CFG=window.DRAMA_CFG||{};
const t=(k,v)=>window.I18N?I18N.t(k,v):k;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MARK='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h9v7a4.5 4.5 0 0 1-9 0V4z"/><path d="M5.5 7h.01M9.5 7h.01"/><path d="M5.5 9.5c.8.8 2.2.8 3 0"/><path d="M12 8h9v7a4.5 4.5 0 0 1-9 0V8z"/><path d="M14.5 11h.01M18.5 11h.01"/><path d="M14.5 14c.8-.8 2.2-.8 3 0"/></svg>';
const BAN='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg>';
const G='<svg width="16" height="16" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
let auth=null,db=null,user=null,profile=null,started=false,startFn=null,booting=false,state='signin',refs=[],wlKey='';
const gate=document.createElement('div');gate.id='gate';
function mount(){if(!gate.parentNode)document.body.appendChild(gate);}
if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount);
const emailKey=e=>String(e||'').toLowerCase().trim().replace(/\./g,',');
const nm=p=>[p.zhName,p.enName].filter(Boolean).join(' ')||p.email||'';
function screen(html){
  mount();
  gate.innerHTML='<div class="gc"><div class="top"><button class="lang-toggle" type="button" id="gLang">'+esc(t('c.lang'))+'</button></div>'+html+'</div>';
  gate.style.display='flex';
  document.getElementById('gLang').onclick=()=>I18N.set(I18N.lang==='zh'?'en':'zh');
}
const errText=x=>{const c=(x&&x.code)||'',k='au.e.'+c.replace(/^auth\//,''),m=t(k);return m===k?(t('c.fail')+': '+(c||(x&&x.message)||x)):m;};
async function doGoogle(){
  const b=document.getElementById('gB')||document.getElementById('gOther');if(b)b.disabled=true;
  const prov=new firebase.auth.GoogleAuthProvider();
  prov.setCustomParameters({prompt:'select_account'});
  try{await auth.signInWithPopup(prov);}
  catch(x){
    const c=x&&x.code;
    if(c==='auth/popup-blocked'||c==='auth/operation-not-supported-in-this-environment'){
      try{await auth.signInWithRedirect(prov);return;}catch(y){}
    }
    showSignin(errText(x));
  }
}
function showSignin(msg){
  state='signin';
  screen('<div class="mk">'+MARK+'</div><h2>'+esc(t('app.name'))+'</h2><p class="sub">'+esc(t('au.signInSub'))+'</p>'
  +'<button class="gbtn" id="gB" type="button">'+G+'<span>'+esc(t('au.google'))+'</span></button>'
  +'<p class="err">'+esc(msg||'')+'</p>'
  +'<div class="links"><button class="link" id="gTest" type="button">'+esc(t('au.test'))+'</button></div>'
  +'<div class="foot">'+esc(t('au.notice'))+'</div>');
  document.getElementById('gB').onclick=doGoogle;
  document.getElementById('gTest').onclick=()=>showTest();
}
function showTest(msg){
  state='test';
  screen('<div class="mk">'+MARK+'</div><h2>'+esc(t('au.test'))+'</h2><p class="sub">'+esc(t('au.testSub'))+'</p>'
  +'<label>'+esc(t('c.email'))+'</label><input id="gE" type="email" autocomplete="username" placeholder="test@school.edu.hk">'
  +'<label>'+esc(t('c.password'))+'</label><input id="gP" type="password" autocomplete="current-password">'
  +'<button class="btn" id="gB2" type="button" style="margin-top:14px">'+esc(t('c.signIn'))+'</button>'
  +'<p class="err">'+esc(msg||'')+'</p>'
  +'<div class="links"><button class="link" id="gBack" type="button">'+esc(t('au.back'))+'</button></div>'
  +'<div class="foot">'+esc(t('au.notice'))+'</div>');
  const go=async()=>{
    const e=document.getElementById('gE').value.trim(),p=document.getElementById('gP').value;
    if(!e||!p){const el=gate.querySelector('.err');if(el)el.textContent=t('au.needEP');return;}
    const b=document.getElementById('gB2');b.disabled=true;
    try{await auth.signInWithEmailAndPassword(e,p);}
    catch(x){b.disabled=false;const el=gate.querySelector('.err');if(el)el.textContent=errText(x);}
  };
  document.getElementById('gB2').onclick=go;
  document.getElementById('gBack').onclick=()=>showSignin();
  gate.onkeydown=e=>{if(e.key==='Enter')go();};
  setTimeout(()=>{const el=document.getElementById('gE');if(el)el.focus();},40);
}
function showDenied(u){
  state='denied';document.body.classList.add('auth-locked');
  screen('<div class="mk b">'+BAN+'</div><h2>'+esc(t('au.denied'))+'</h2><p class="sub">'+esc(t('au.deniedSub'))+'</p>'
  +'<div class="info"><b>'+esc(u.email||'')+'</b><br>'+esc(t('au.deniedInfo'))+'</div>'
  +'<button class="gbtn" id="gOther" type="button">'+G+'<span>'+esc(t('au.other'))+'</span></button>'
  +'<div class="links"><button class="link" id="gOut" type="button">'+esc(t('c.signOut'))+'</button></div>'
  +'<div class="foot">'+esc(t('au.notice'))+'</div>');
  document.getElementById('gOther').onclick=doGoogle;
  document.getElementById('gOut').onclick=()=>auth.signOut();
}
function showLoading(){state='loading';screen('<div class="mk">'+MARK+'</div><h2>'+esc(t('au.loading'))+'</h2><p class="sub">'+esc(t('au.loadingSub'))+'</p><button class="btn" disabled><span class="spin"></span>'+esc(t('au.wait'))+'</button>');}
function showFatal(m){state='fatal';screen('<div class="mk b">'+BAN+'</div><h2>'+esc(t('c.fail'))+'</h2><p class="sub">'+esc(m)+'</p>');}
async function loadProfile(u){
  wlKey=emailKey(u.email);
  const wl=(await db.ref('drama/whitelist/'+wlKey).once('value')).val();
  if(!wl)return null;
  const p={email:String(u.email||'').toLowerCase(),zhName:wl.zhName||'',enName:wl.enName||'',class:wl.class||'',classNo:wl.classNo||'',department:wl.department||'',role:wl.role};
  if(['admin','head','member'].indexOf(p.role)<0)return null;
  const uref=db.ref('drama/users/'+u.uid);
  const old=(await uref.once('value')).val()||{};
  await uref.update(Object.assign({},p,{createdAt:old.createdAt||Date.now(),lastLogin:Date.now(),revoked:false}));
  return p;
}
function bar(u,p){
  const tb=document.querySelector('.topbar .right')||document.querySelector('.topbar');
  if(!tb)return;
  let b=document.getElementById('authBar');
  if(!b){b=document.createElement('span');b.id='authBar';b.className='row';b.style.gap='8px';tb.appendChild(b);}
  b.innerHTML='<span class="role'+(p.role==='member'?' staff':'')+'">'+esc(t('role.'+p.role))+'</span><span class="mail" title="'+esc(u.email||'')+'">'+esc(u.email||'')+'</span><button class="iconbtn" id="abOut" type="button">'+esc(t('c.signOut'))+'</button>';
  document.getElementById('abOut').onclick=()=>{
    try{db.ref('drama/audit').push({at:Date.now(),by:u.uid,byName:nm(p),kind:'auth',action:'signout',target:u.uid,d:{email:p.email}}).then(()=>auth.signOut()).catch(()=>auth.signOut());}
    catch(e){auth.signOut();}
  };
}
function applyProfile(u,p){
  const wasLocked=document.body.classList.contains('auth-locked');
  user=u;profile=p;
  gate.style.display='none';document.body.classList.remove('auth-locked');bar(u,p);
  if(wasLocked){try{db.ref('drama/audit').push({at:Date.now(),by:u.uid,byName:nm(p),kind:'auth',action:'login',target:u.uid,d:{email:p.email,provider:(u.providerData&&u.providerData[0]&&u.providerData[0].providerId)||'password'}}).catch(()=>{});}catch(e){}}
  if(!started&&typeof startFn==='function'){started=true;try{startFn(u,p);}catch(e){console.error(e);}}
  try{document.dispatchEvent(new CustomEvent(wasLocked?'auth-ready':'auth-profile',{detail:{user:u,profile:p}}));}catch(e){}
}
function clearRefs(){refs.forEach(r=>{try{r.off();}catch(e){}});refs=[];}
function boot(){
  if(typeof firebase==='undefined'){document.body.classList.add('auth-locked');showFatal(t('au.sdk'));return;}
  try{if(!firebase.apps.length)firebase.initializeApp(CFG);auth=firebase.auth();db=firebase.database();}
  catch(e){document.body.classList.add('auth-locked');showFatal(e.message||String(e));return;}
  auth.getRedirectResult().catch(x=>{if(x&&x.code)showSignin(errText(x));});
  auth.onAuthStateChanged(async u=>{
    clearRefs();
    if(!u){user=null;profile=null;started=false;document.body.classList.add('auth-locked');
      const b=document.getElementById('authBar');if(b)b.remove();
      try{document.dispatchEvent(new CustomEvent('auth-signed-out'));}catch(e){}
      showSignin();return;}
    if(booting)return;booting=true;showLoading();
    try{
      const p=await loadProfile(u);
      if(!p){user=u;showDenied(u);}
      else{
        applyProfile(u,p);
        const r=db.ref('drama/whitelist/'+wlKey);refs.push(r);
        let first=true;
        r.on('value',async s=>{
          if(first){first=false;return;}
          if(booting)return;
          if(!s.exists()){showDenied(u);return;}
          try{const p2=await loadProfile(u);if(p2)applyProfile(u,p2);else showDenied(u);}
          catch(e){}
        },()=>{});
      }
    }catch(e){showSignin(t('au.readFail')+': '+(e.message||e));}
    booting=false;
  });
  document.addEventListener('langchange',()=>{
    if(gate.style.display==='none'){if(user&&profile)bar(user,profile);return;}
    if(state==='signin')showSignin();else if(state==='test')showTest();else if(state==='loading')showLoading();
    else if(state==='denied'&&user)showDenied(user);
  });
}
window.Auth={
  cfg:CFG,
  get auth(){return auth;},
  get db(){return db||firebase.database();},
  root:()=>(db||firebase.database()).ref('drama'),
  user:()=>user||(auth&&auth.currentUser),
  profile:()=>profile,
  role:()=>(profile&&profile.role)||'member',
  isAdmin:()=>!!profile&&profile.role==='admin',
  isHead:()=>!!profile&&profile.role==='head',
  canMark:()=>!!profile&&(profile.role==='admin'||profile.role==='head'),
  start(fn){startFn=fn;if(user&&profile&&!started){started=true;fn(user,profile);}},
  signOut:()=>auth&&auth.signOut()
};
if(document.body)boot();else document.addEventListener('DOMContentLoaded',boot);
})();
