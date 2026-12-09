/* js/app.js — Drama Portal v4.1 · name-label style rail (.grp/.lbl/.bdg) + live badges. */
(function(){
const t=(k,v)=>window.I18N?I18N.t(k,v):k;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const R=()=>Auth.root();
const me=()=>Auth.user();
const prof=()=>Auth.profile();
const role=()=>Auth.role();
const LOC=()=>I18N.lang==='zh'?'zh-Hant-HK':'en-GB';
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>ymd(new Date());
const STATS=['present','late','absent','excused'];
const TABS={schedule:['admin','head','member'],events:['admin','head','member'],days:['admin'],presets:['admin'],attendance:['admin','head','member'],na:['admin','head','member'],members:['admin','head'],departments:['admin'],audit:['admin'],system:['admin'],profile:['admin','head','member']};
const CATS={events:['schedule','events','days','presets'],att:['attendance','na'],people:['members','departments'],sys:['audit','system'],me:['profile']};
const DEFAULT_DEPTS={acting:{zh:'演員',en:'Acting',short:'ACT'},backstage:{zh:'後台',en:'Backstage',short:'BS'},lighting:{zh:'燈光',en:'Lighting',short:'LGT'},sound:{zh:'音響',en:'Sound',short:'SND'},props:{zh:'道具',en:'Props',short:'PRP'},costume:{zh:'服裝',en:'Costume',short:'CST'},makeup:{zh:'化妝',en:'Makeup',short:'MKU'},publicity:{zh:'宣傳',en:'Publicity',short:'PUB'}};
const HK={
'2026-01-01':{zh:'元旦',en:'New Year\u2019s Day'},'2026-02-17':{zh:'農曆年初一',en:'Lunar New Year\u2019s Day'},'2026-02-18':{zh:'農曆年初二',en:'Second day of LNY'},'2026-02-19':{zh:'農曆年初三',en:'Third day of LNY'},'2026-04-03':{zh:'耶穌受難節',en:'Good Friday'},'2026-04-04':{zh:'耶穌受難節翌日',en:'Day after Good Friday'},'2026-04-06':{zh:'復活節星期一',en:'Easter Monday'},'2026-04-07':{zh:'清明節翌日（補假）',en:'Ching Ming in lieu'},'2026-05-01':{zh:'勞動節',en:'Labour Day'},'2026-05-25':{zh:'佛誕翌日',en:'Day after Buddha\u2019s Birthday'},'2026-06-19':{zh:'端午節',en:'Tuen Ng Festival'},'2026-07-01':{zh:'特區成立紀念日',en:'HKSAR Establishment Day'},'2026-09-26':{zh:'中秋節翌日',en:'Day after Mid-Autumn'},'2026-10-01':{zh:'國慶日',en:'National Day'},'2026-10-19':{zh:'重陽節翌日',en:'Day after Chung Yeung'},'2026-12-25':{zh:'聖誕節',en:'Christmas Day'},'2026-12-26':{zh:'聖誕節翌日',en:'Boxing Day'},
'2027-01-01':{zh:'元旦',en:'New Year\u2019s Day'},'2027-02-06':{zh:'農曆年初一',en:'Lunar New Year\u2019s Day'},'2027-02-08':{zh:'農曆年初三',en:'Third day of LNY'},'2027-02-09':{zh:'農曆新年補假',en:'LNY in lieu'},'2027-03-26':{zh:'耶穌受難節',en:'Good Friday'},'2027-03-27':{zh:'耶穌受難節翌日',en:'Day after Good Friday'},'2027-03-29':{zh:'復活節星期一',en:'Easter Monday'},'2027-04-05':{zh:'清明節',en:'Ching Ming Festival'},'2027-05-01':{zh:'勞動節',en:'Labour Day'},'2027-05-13':{zh:'佛誕',en:'Buddha\u2019s Birthday'},'2027-06-09':{zh:'端午節',en:'Tuen Ng Festival'},'2027-07-01':{zh:'特區成立紀念日',en:'HKSAR Establishment Day'},'2027-09-16':{zh:'中秋節翌日',en:'Day after Mid-Autumn'},'2027-10-01':{zh:'國慶日',en:'National Day'},'2027-10-08':{zh:'重陽節',en:'Chung Yeung Festival'},'2027-12-25':{zh:'聖誕節',en:'Christmas Day'},'2027-12-27':{zh:'聖誕節翌日補假',en:'Boxing Day in lieu'}
};
const COLMAP={
email:['email','emailaddress','googleemail','電郵','電子郵件','邮箱','电邮'],
zhName:['chinesename','中文姓名','中文名'],
enName:['englishname','英文姓名','英文名'],
class:['class','班別','班級','班级'],
classNo:['classno','classnumber','班號','班号','學號','学号'],
department:['department','dept','組別','组别','部門','部门'],
role:['role','角色','權限','权限']
};
const S={users:{},wl:{},events:{},att:{},na:{},naLog:{},audit:{},depts:{},days:{},presets:{},tab:'schedule',calY:0,calM:0,sel:today(),daySel:today(),attEvent:'',attDept:'all',attView:'manage',naView:'all',naFilter:'all',naSel:'',memQ:'',evQ:'',evType:'all',evDept:'all',evStatus:'active',auditKind:'all',auditQ:'',compact:false,ready:false,hkSeeded:false};
let evEdit=null,evPresetSel='',psEdit=null,mbEdit=null,mbSelf=false,rvId=null,rvAction='approved',rsId=null,naKind='absent',rsKind='absent',impRows=[],wlRef=null,auditRef=null,toastTimer=null,attached=false,bound=false;
const ENV={};

const mq=window.matchMedia('(max-width:1024px)');
S.compact=mq.matches;
const onMq=()=>{S.compact=mq.matches;if(S.tab==='schedule')renderSchedule();};
if(mq.addEventListener)mq.addEventListener('change',onMq);else if(mq.addListener)mq.addListener(onMq);

function collectEnv(){
  const n=navigator;
  ENV.ua=n.userAgent||'';ENV.platform=n.platform||'';ENV.lang=n.language||'';ENV.langs=(n.languages||[]).join(',');
  try{ENV.tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch(e){ENV.tz='';}
  ENV.screen=screen.width+'x'+screen.height;ENV.viewport=innerWidth+'x'+innerHeight;ENV.dpr=devicePixelRatio||1;ENV.depth=screen.colorDepth||'';
  ENV.touch=n.maxTouchPoints||0;ENV.cores=n.hardwareConcurrency||'';ENV.mem=n.deviceMemory||'';
  ENV.scheme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
  ENV.motion=matchMedia('(prefers-reduced-motion: reduce)').matches?'reduce':'no-preference';
  ENV.online=n.onLine;ENV.referrer=document.referrer||'';ENV.cookies=n.cookieEnabled;
  ENV.conn=(n.connection&&n.connection.effectiveType)||'';
  fetch('https://ipwho.is/').then(r=>r.json()).then(j=>{
    if(j&&j.ip){ENV.ip=j.ip;ENV.geo=[j.city,j.country].filter(Boolean).join(', ');pushIp();}
  }).catch(()=>fetch('https://api.ipify.org?format=json').then(r=>r.json()).then(j=>{ENV.ip=j.ip;pushIp();}).catch(()=>{}));
}
function pushIp(){try{if(ENV.ip&&me())R().child('users/'+me().uid+'/lastIp').set(ENV.ip).catch(()=>{});}catch(e){}}

function toast(m){const el=$('toast');el.textContent=m;el.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('on'),2600);}
function fail(x){const m=String((x&&x.message)||x);toast(/permission/i.test(m)?t('c.denied'):t('c.fail')+': '+m);log('system','denied','',{error:m});}
function fmtD(s){return new Date(s+'T00:00:00').toLocaleDateString(LOC(),{month:'short',day:'numeric',weekday:'short'});}
function fmtFull(s){return new Date(s+'T00:00:00').toLocaleDateString(LOC(),{year:'numeric',month:'long',day:'numeric',weekday:'long'});}
function fmtTs(ts){if(!ts)return'—';const d=new Date(ts);return d.toLocaleDateString(LOC(),{month:'short',day:'numeric'})+' '+pad(d.getHours())+':'+pad(d.getMinutes());}
function nameU(u){return u?([u.zhName,u.enName].filter(Boolean).join(' ')||u.email||'—'):'—';}
function nameOf(uid){return S.users[uid]?nameU(S.users[uid]):uid;}
function deptName(id){const d=S.depts[id];return d?(I18N.lang==='zh'?d.zh:d.en):(id||t('pf.notSet'));}
function deptShort(id){const d=S.depts[id];if(!d)return id||'?';return d.short||String(d.en||id).replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase()||id;}
function targets(ev,dept){return !!ev&&(ev.departments==='all'||!!(ev.departments&&dept&&ev.departments[dept]));}
function evDeptShort(ev){if(ev.departments==='all')return t('sc.allDpt');const ks=Object.keys(ev.departments||{});return ks.slice(0,2).map(deptShort).join('+')+(ks.length>2?'+'+(ks.length-2):'');}
function evTime(ev){return ev.start?(ev.start+(ev.end?'–'+ev.end:'')):'';}
function evKey(ev){return (ev&&ev.date||'')+'T'+(ev&&ev.start||'00:00');}
function evLabel(ev){return ev.date+' · '+(ev.start?ev.start+' ':'')+ev.title;}
function activeEvents(){return Object.entries(S.events).filter(([id,e])=>!e.archived);}
function sortedEvents(desc){return activeEvents().sort((a,b)=>desc?evKey(b[1]).localeCompare(evKey(a[1])):evKey(a[1]).localeCompare(evKey(b[1])));}
function cmpUser(a,b){const di=Object.keys(S.depts);const x=di.indexOf(a[1].department),y=di.indexOf(b[1].department);if(x!==y)return x-y;const c=String(a[1].class||'').localeCompare(String(b[1].class||''));if(c)return c;return(parseInt(a[1].classNo,10)||0)-(parseInt(b[1].classNo,10)||0);}
const emailKey=e=>String(e||'').toLowerCase().trim().replace(/\./g,',');
function uidByEmail(email){return Object.keys(S.users).find(uid=>String(S.users[uid].email||'').toLowerCase()===String(email||'').toLowerCase());}
function myNA(eid){return Object.values(S.na).find(n=>n.uid===me().uid&&n.eventId===eid&&(n.status==='pending'||n.status==='approved'));}
function approvedNA(eid,uid){return Object.values(S.na).find(n=>n.uid===uid&&n.eventId===eid&&n.status==='approved');}
function kindOf(n){return (n&&n.kind)||'absent';}
function kindChip(n){const k=kindOf(n);return '<span class="chip k-'+k+'">'+esc(t('na.kind.'+k))+(n.time?' '+esc(n.time):'')+'</span>';}
function setKindUI(segId,kind,wrapId,labelId,inputId){
  $(segId).querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.kind===kind));
  $(wrapId).hidden=kind==='absent';
  const key=kind==='early'?'na.time.leave':'na.time.arrive';
  $(labelId).setAttribute('data-i18n',key);
  $(labelId).textContent=t(key);
  if(kind==='absent')$(inputId).value='';
}
function canReview(n){const u=S.users[n.uid];return role()==='admin'||(role()==='head'&&n.uid!==me().uid&&u&&u.department===prof().department);}
function dayMarkName(m){if(!m)return'';return m.label||(I18N.lang==='zh'?m.zh:m.en)||'';}
function dayTypeLabel(m){return m.type==='hk'?t('sc.legendHk'):m.type==='school'?t('sc.legendSchool'):t('sc.legendHoliday');}
function log(kind,action,target,d){try{R().child('audit').push({at:Date.now(),by:me().uid,byName:nameU(prof()),kind,action,target:target||'',d:d||{},env:Object.assign({},ENV)}).catch(()=>{});}catch(e){}}
function nlog(nid,action,d){try{R().child('naLog/'+nid).push({at:Date.now(),by:me().uid,byName:nameU(prof()),action,d:d||{},env:Object.assign({},ENV)}).catch(()=>{});}catch(e){}}
function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
function openModal(id){$(id).classList.add('on');}
function closeModal(id){$(id).classList.remove('on');}
function closeModals(){document.querySelectorAll('.scrim').forEach(s=>s.classList.remove('on'));}
function closeRail(){$('rail').classList.remove('open');$('railScrim').classList.remove('on');}
function emptyRow(cols,key){return '<tr><td colspan="'+cols+'" class="muted" style="text-align:center;padding:26px">'+esc(t(key))+'</td></tr>';}
function sumHtml(cnt,total){return '<span class="ab">'+esc(t('c.total'))+' <i>'+total+'</i></span><span class="ab p">'+esc(t('c.present'))+' <i>'+cnt.present+'</i></span><span class="ab l">'+esc(t('c.late'))+' <i>'+cnt.late+'</i></span><span class="ab a">'+esc(t('c.absent'))+' <i>'+cnt.absent+'</i></span><span class="ab e">'+esc(t('c.excused'))+' <i>'+cnt.excused+'</i></span><span class="ab">'+esc(t('c.unmarked'))+' <i>'+cnt.unmarked+'</i></span>';}
function countStatus(list,get){const cnt={present:0,late:0,absent:0,excused:0,unmarked:0};list.forEach(x=>{const s=get(x);cnt[s&&cnt[s]!==undefined?s:'unmarked']++;});return cnt;}
function statusPill(s){return s?'<span class="ust '+esc(s)+'">'+esc(t('c.'+s))+'</span>':'<span class="ab">'+esc(t('c.unmarked'))+'</span>';}
function deptChecks(container,departments,all){
  $(container).innerHTML=Object.entries(S.depts).map(([d,v])=>'<label class="check"><input type="checkbox" value="'+esc(d)+'"'+(!all&&departments&&departments[d]?' checked':'')+(all?' disabled':'')+'><span>'+esc(I18N.lang==='zh'?v.zh:v.en)+'</span></label>').join('');
}
function updateBadges(){
  try{
    const r=role(),td=today();
    const nEv=activeEvents().filter(([id,e])=>e.date===td).length;
    const eb=$('evBdg');if(eb){eb.hidden=!nEv;eb.textContent=nEv;}
    let nNa=0;
    if(r==='admin')nNa=Object.values(S.na).filter(n=>n.status==='pending').length;
    else if(r==='head')nNa=Object.values(S.na).filter(n=>{const u=S.users[n.uid];return n.status==='pending'&&n.uid!==me().uid&&u&&u.department===prof().department;}).length;
    else nNa=Object.values(S.na).filter(n=>n.uid===me().uid&&n.status==='rejected').length;
    const nb=$('naBdg');if(nb){nb.hidden=!nNa;nb.textContent=nNa>99?'99+':nNa;}
  }catch(e){}
}

function attach(){
  if(attached)return;attached=true;
  R().child('settings/departments').on('value',s=>{
    if(!s.exists()&&role()==='admin'){R().child('settings/departments').set(DEFAULT_DEPTS).catch(()=>{});return;}
    S.depts=s.val()||{};refresh();
  },()=>{});
  R().child('settings/days').on('value',s=>{S.days=s.val()||{};refresh();},()=>{});
  R().child('settings/presets').on('value',s=>{S.presets=s.val()||{};refresh();},()=>{});
  R().child('users').on('value',s=>{S.users=s.val()||{};refresh();},()=>{});
  R().child('events').on('value',s=>{S.events=s.val()||{};refresh();},()=>{});
  R().child('attendance').on('value',s=>{S.att=s.val()||{};refresh();},()=>{});
  R().child('na').on('value',s=>{S.na=s.val()||{};refresh();},()=>{});
  R().child('naLog').on('value',s=>{S.naLog=s.val()||{};refresh();},()=>{});
}
function detach(){
  if(!attached)return;attached=false;
  ['settings/departments','settings/days','settings/presets','users','events','attendance','na','naLog'].forEach(p=>{try{R().child(p).off();}catch(e){}});
  if(wlRef){try{wlRef.off();}catch(e){}wlRef=null;}
  if(auditRef){try{auditRef.off();}catch(e){}auditRef=null;}
  S.ready=false;S.hkSeeded=false;
}
async function seedHK(force){
  const snap=await R().child('settings/days').once('value');
  const days=snap.val()||{};
  const upd={};
  Object.entries(HK).forEach(([d,v])=>{
    const cur=days[d];
    if(!cur||cur.auto||force)upd['settings/days/'+d]={type:'hk',zh:v.zh,en:v.en,auto:true};
  });
  upd['settings/hkAuto']=Date.now();
  await R().update(upd);
}
function syncAdmin(){
  if(role()==='admin'){
    if(!wlRef){wlRef=R().child('whitelist');wlRef.on('value',s=>{S.wl=s.val()||{};refresh();},()=>{});}
    if(!auditRef){auditRef=R().child('audit').limitToLast(500);auditRef.on('value',s=>{S.audit=s.val()||{};refresh();},()=>{});}
    if(!S.hkSeeded){S.hkSeeded=true;seedHK(false).catch(()=>{});}
  }else{
    if(wlRef){try{wlRef.off();}catch(e){}wlRef=null;S.wl={};}
    if(auditRef){try{auditRef.off();}catch(e){}auditRef=null;S.audit={};}
  }
}

function showTab(name){S.tab=name;document.querySelectorAll('.rail button[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===name));document.querySelectorAll('.tabpanel').forEach(p=>p.classList.toggle('on',p.id==='tab-'+name));refresh();}
function syncAttView(){
  const r=role();
  $('attView').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.view===S.attView));
  $('attManage').hidden=!(r!=='member'&&S.attView==='manage');
  $('attMy').hidden=!(r==='member'||S.attView==='my');
}
function syncNaView(){
  const r=role();
  $('naView').querySelectorAll('button').forEach(b=>{
    const v=b.dataset.view;
    b.hidden=(v==='dept'&&r!=='head')||(v==='all'&&r!=='admin');
    b.classList.toggle('on',v===S.naView);
  });
}
function applyRoleUI(){
  const r=role();
  document.querySelectorAll('.rail button[data-tab]').forEach(b=>{b.hidden=TABS[b.dataset.tab].indexOf(r)<0;});
  document.querySelectorAll('.rail .grp').forEach(c=>{const items=CATS[c.dataset.cat]||[];c.hidden=items.every(k=>TABS[k].indexOf(r)<0);});
  if(r==='member'){S.attView='my';S.naView='my';}
  else{
    if(S.attView!=='manage'&&S.attView!=='my')S.attView='manage';
    if(r==='head'&&S.naView==='all')S.naView='dept';
    if(r==='admin'&&S.naView==='dept')S.naView='all';
    if(S.naView!=='my'&&S.naView!=='dept'&&S.naView!=='all')S.naView=r==='admin'?'all':'dept';
  }
  $('attViewWrap').hidden=r==='member';
  $('naViewWrap').hidden=r==='member';
  $('btnAddEvent').hidden=r!=='admin';
  $('btnAddEvent2').hidden=r!=='admin';
  $('btnAddMember').hidden=r!=='admin';
  $('btnImport').hidden=r!=='admin';
  $('btnExportXlsx').hidden=r!=='admin';
  $('naFilterWrap').hidden=r==='member';
  $('attDeptWrap').hidden=r!=='admin';
  $('memFoot').hidden=r!=='admin';
  $('attHeadNote').hidden=r!=='head';
  $('dayManageBtn').hidden=r!=='admin';
  if(r==='head')$('attHeadNote').textContent=t('at.headNote',{dept:deptName(prof().department)});
  S.naFilter=r==='admin'?'pending':'all';$('naFilter').value=S.naFilter;
  if(TABS[S.tab].indexOf(r)<0)S.tab='schedule';
  syncAttView();syncNaView();syncAdmin();
  showTab(S.tab);
}
function refresh(){
  if(!S.ready)return;
  updateBadges();
  if(S.tab==='schedule')renderSchedule();
  else if(S.tab==='events')renderEvents();
  else if(S.tab==='days')renderDays();
  else if(S.tab==='presets')renderPresets();
  else if(S.tab==='attendance')renderAttendance();
  else if(S.tab==='na')renderNA();
  else if(S.tab==='members')renderMembers();
  else if(S.tab==='departments')renderDepartments();
  else if(S.tab==='audit')renderAudit();
  else if(S.tab==='system')renderSystem();
  else if(S.tab==='profile')renderProfile();
}

function renderSchedule(){
  $('calTitle').textContent=new Date(S.calY,S.calM,1).toLocaleDateString(LOC(),{year:'numeric',month:'long'});
  const byDate={};activeEvents().forEach(([id,ev])=>{(byDate[ev.date]=byDate[ev.date]||[]).push([id,ev]);});
  Object.keys(byDate).forEach(k=>byDate[k].sort((a,b)=>String(a[1].start||'').localeCompare(String(b[1].start||''))));
  const dows=t('sc.dow').split(',');
  let html=dows.map((d,i)=>'<div class="dow'+(i===0?' sun':'')+'">'+esc(d)+'</div>').join('');
  const offset=new Date(S.calY,S.calM,1).getDay(),td=today();
  for(let i=0;i<42;i++){
    const d=new Date(S.calY,S.calM,i-offset+1),key=ymd(d),evs=byDate[key]||[],mk=S.days[key];
    let cls='cell'+(d.getMonth()!==S.calM?' out':'')+(d.getDay()===0?' sun':'')+(key===td?' today':'')+(key===S.sel?' sel':'')+(mk?' d-'+mk.type:'');
    let inner='<span class="d">'+d.getDate()+'</span>';
    if(S.compact){
      if(evs.length)inner+='<span class="dots">'+evs.slice(0,4).map(([id,ev])=>'<i class="'+esc(ev.type||'rehearsal')+'"></i>').join('')+'</span>'+(evs.length>4?'<span class="more">+'+(evs.length-4)+'</span>':'');
    }else{
      inner+=evs.slice(0,2).map(([id,ev])=>'<div class="ev2 '+esc(ev.type||'rehearsal')+'"><b>'+esc(ev.title)+'</b><span>'+esc(evDeptShort(ev))+'</span>'+(evTime(ev)?'<span class="mono">'+esc(evTime(ev))+'</span>':'')+(ev.location?'<span>'+esc(ev.location)+'</span>':'')+'</div>').join('');
      if(evs.length>2)inner+='<span class="more">'+esc(t('sc.more',{n:evs.length-2}))+'</span>';
    }
    html+='<div class="'+cls+'" data-date="'+key+'">'+inner+'</div>';
  }
  $('calGrid').innerHTML=html;
  $('dayTitle').textContent=fmtFull(S.sel);
  const mk=S.days[S.sel];
  const chip=$('dayMarkChip');
  if(mk){chip.hidden=false;chip.textContent=dayTypeLabel(mk)+(dayMarkName(mk)?' · '+dayMarkName(mk):'');}
  else chip.hidden=true;
  const list=(byDate[S.sel]||[]);
  $('dayList').innerHTML=list.map(([id,ev])=>{
    const r=role(),mine=targets(ev,prof().department);
    let acts='';
    if(r==='admin')acts+='<button class="btn ghost mini" data-act="edit" data-id="'+id+'">'+esc(t('c.edit'))+'</button><button class="btn warn mini" data-act="arch" data-id="'+id+'">'+esc(t('sc.archive'))+'</button>';
    if(r==='admin'||(r==='head'&&mine))acts+='<button class="btn mini" data-act="attend" data-id="'+id+'">'+esc(t('sc.attend'))+'</button>';
    if(mine&&ev.date>=today()&&!myNA(id))acts+='<button class="btn ghost mini" data-act="na" data-id="'+id+'">'+esc(t('sc.requestNA'))+'</button>';
    return '<div class="day-item"><div class="top"><b>'+esc(ev.title)+'</b><span class="chip">'+esc(t('sc.type.'+(ev.type||'rehearsal')))+'</span>'
      +(evTime(ev)?'<span class="mono muted small">'+esc(evTime(ev))+'</span>':'')+'</div>'
      +'<div class="meta"><span class="chip">'+esc(evDeptShort(ev))+'</span>'+(ev.location?'<span class="chip">'+esc(ev.location)+'</span>':'')+'</div>'
      +(ev.notes?'<p class="muted" style="margin-top:8px">'+esc(ev.notes)+'</p>':'')
      +(acts?'<div class="acts">'+acts+'</div>':'')+'</div>';
  }).join('')||'<p class="muted" style="padding:10px 0">'+esc(t('sc.none'))+'</p>';
}

function renderEvents(){
  const r=role();
  $('evDeptF').innerHTML='<option value="all">'+esc(t('ev.deptAll'))+'</option>'+Object.entries(S.depts).map(([d,v])=>'<option value="'+esc(d)+'">'+esc(I18N.lang==='zh'?v.zh:v.en)+'</option>').join('');
  $('evDeptF').value=S.evDept;
  let list=Object.entries(S.events);
  if(S.evStatus==='active')list=list.filter(([id,e])=>!e.archived);
  else if(S.evStatus==='archived')list=list.filter(([id,e])=>e.archived);
  if(S.evType!=='all')list=list.filter(([id,e])=>(e.type||'rehearsal')===S.evType);
  if(S.evDept!=='all')list=list.filter(([id,e])=>e.departments==='all'||(e.departments&&e.departments[S.evDept]));
  const q=S.evQ.toLowerCase();
  if(q)list=list.filter(([id,e])=>[e.title,e.location,e.notes].join(' ').toLowerCase().indexOf(q)>=0);
  list.sort((a,b)=>evKey(b[1]).localeCompare(evKey(a[1])));
  const cols=['c.date','c.title','c.type','c.time','c.location','c.dept','c.status'].concat(r==='admin'?['c.actions']:[]);
  $('eventsHead').innerHTML='<tr>'+cols.map(k=>'<th>'+esc(t(k))+'</th>').join('')+'</tr>';
  $('eventsBody').innerHTML=list.map(([id,e])=>{
    const acts=r==='admin'?'<button class="btn ghost mini" data-eedit="'+esc(id)+'">'+esc(t('c.edit'))+'</button> '+(e.archived?'<button class="btn ok mini" data-erestore="'+esc(id)+'">'+esc(t('sc.restore'))+'</button>':'<button class="btn warn mini" data-earch="'+esc(id)+'">'+esc(t('sc.archive'))+'</button>'):'';
    return '<tr><td class="mono">'+esc(e.date)+'</td><td><b>'+esc(e.title)+'</b></td><td><span class="chip">'+esc(t('sc.type.'+(e.type||'rehearsal')))+'</span></td><td class="mono">'+esc(evTime(e)||'—')+'</td><td>'+esc(e.location||'—')+'</td><td><span class="chip">'+esc(evDeptShort(e))+'</span></td><td>'+(e.archived?'<span class="ust">'+esc(t('sc.archived'))+'</span>':'<span class="ust approved">'+esc(t('ev.statusActive'))+'</span>')+'</td>'+(r==='admin'?'<td>'+acts+'</td>':'')+'</tr>';
  }).join('')||emptyRow(cols.length,'ev.none');
}

function renderDays(){
  $('dayDate').value=S.daySel;
  const mk=S.days[S.daySel];
  $('dayType').value=mk?mk.type:'none';
  $('dayLabel').value=mk?(mk.label||''):'';
  $('dayHkRestore').hidden=!(HK[S.daySel]&&(!mk||mk.type!=='hk'));
  $('hkCount').textContent=t('sc.hkCount',{n:Object.values(S.days).filter(m=>m&&m.type==='hk').length});
  const marks=Object.entries(S.days).filter(([d,m])=>m&&m.type).sort((a,b)=>a[0].localeCompare(b[0]));
  $('marksList').innerHTML=marks.map(([d,m])=>'<div class="hit"><span class="chip mono">'+esc(d)+'</span><span class="chip">'+esc(dayTypeLabel(m))+'</span><b>'+esc(dayMarkName(m)||'—')+'</b><span class="spacer"></span><button class="btn ghost mini" data-medit="'+esc(d)+'">'+esc(t('c.edit'))+'</button><button class="btn bad mini" data-mdel="'+esc(d)+'">'+esc(t('c.delete'))+'</button></div>').join('')||'<p class="muted">'+esc(t('dy.none'))+'</p>';
}

function presetSorted(){return Object.entries(S.presets).sort((a,b)=>((b[1].def?1:0)-(a[1].def?1:0))||((b[1].use||0)-(a[1].use||0))||String(a[1].name||'').localeCompare(String(b[1].name||'')));}
function renderPresets(){
  $('presetList').innerHTML=presetSorted().map(([id,p])=>{
    const chips='<span class="chip">'+esc(t('sc.type.'+(p.type||'rehearsal')))+'</span>'
      +(p.start?'<span class="chip mono">'+esc(p.start+(p.end?'–'+p.end:''))+'</span>':'')
      +'<span class="chip">'+esc(p.departments==='all'?t('sc.allDpt'):Object.keys(p.departments||{}).map(deptShort).join('+'))+'</span>'
      +(p.location?'<span class="chip">'+esc(p.location)+'</span>':'')
      +'<span class="chip">'+esc(t('ev.psUse',{n:p.use||0}))+'</span>';
    return '<div class="hit ps-row"><button class="ps-star'+(p.def?' on':'')+'" data-psdef="'+esc(id)+'" title="'+esc(t(p.def?'ev.psUnstar':'ev.psStar'))+'">'+(p.def?'★':'☆')+'</button><b>'+esc(p.name||'')+'</b><span class="chips">'+chips+'</span><span class="spacer"></span><button class="btn ghost mini" data-psedit="'+esc(id)+'">'+esc(t('c.edit'))+'</button><button class="btn bad mini" data-psdel="'+esc(id)+'">'+esc(t('c.delete'))+'</button></div>';
  }).join('')||'<p class="muted">'+esc(t('ev.psNone'))+'</p>';
}
function renderPresetOptions(){
  $('evPreset').innerHTML='<option value="">'+esc(t('ev.blank'))+'</option>'+presetSorted().map(([id,p])=>'<option value="'+esc(id)+'">'+(p.def?'★ ':'')+esc(p.name||'')+'</option>').join('');
  $('evPreset').value=evPresetSel&&S.presets[evPresetSel]?evPresetSel:'';
}
function applyPreset(id){
  const p=S.presets[id];if(!p)return;
  $('evTitle').value=p.title||'';$('evType').value=p.type||'rehearsal';
  $('evStart').value=p.start||'';$('evEnd').value=p.end||'';
  $('evLoc').value=p.location||'';$('evNotes').value=p.notes||'';
  const all=p.departments==='all';
  $('evAll').checked=all;
  deptChecks('evDepts',p.departments,all);
  $('evErr').textContent='';
}
function readEventForm(){
  let departments;
  if($('evAll').checked)departments='all';
  else{departments={};$('evDepts').querySelectorAll('input:checked').forEach(c=>{departments[c.value]=true;});}
  return {title:$('evTitle').value.trim(),type:$('evType').value,start:$('evStart').value||'',end:$('evEnd').value||'',location:$('evLoc').value.trim(),departments,notes:$('evNotes').value.trim()};
}
function openPresetModal(id,fromForm){
  psEdit=id||null;
  const p=id?S.presets[id]:null;
  const src=fromForm?readEventForm():p;
  $('psModalTitle').textContent=t(id?'ev.psEdit':'ev.psAdd');
  $('psName').value=p?(p.name||''):(fromForm?($('evTitle').value.trim()||''):'');
  $('psDef').checked=p?!!p.def:false;
  $('psTitle').value=src?(src.title||''):'';
  $('psType').value=src?(src.type||'rehearsal'):'rehearsal';
  $('psStart').value=src?(src.start||''):'';$('psEnd').value=src?(src.end||''):'';
  $('psLoc').value=src?(src.location||''):'';$('psNotes').value=src?(src.notes||''):'';
  const all=!src||!src.departments||src.departments==='all';
  $('psAll').checked=all;
  deptChecks('psDepts',src&&src.departments,all);
  $('psDelete').hidden=!id;
  $('psErr').textContent='';
  openModal('presetModal');
}
async function savePreset(){
  const name=$('psName').value.trim();
  if(!name){$('psErr').textContent=t('ev.psNeedName');return;}
  let departments;
  if($('psAll').checked)departments='all';
  else{departments={};$('psDepts').querySelectorAll('input:checked').forEach(c=>{departments[c.value]=true;});
    if(!Object.keys(departments).length){$('psErr').textContent=t('sc.needDept');return;}}
  const old=psEdit?S.presets[psEdit]:null;
  const data={name,title:$('psTitle').value.trim(),type:$('psType').value,start:$('psStart').value||'',end:$('psEnd').value||'',location:$('psLoc').value.trim(),departments,notes:$('psNotes').value.trim(),def:$('psDef').checked,use:(old&&old.use)||0,at:(old&&old.at)||Date.now(),by:me().uid};
  try{
    const clear={};
    if(data.def)Object.entries(S.presets).forEach(([pid,p])=>{if(p.def&&pid!==psEdit)clear['settings/presets/'+pid+'/def']=false;});
    let id=psEdit;
    if(id){clear['settings/presets/'+id]=data;await R().update(clear);}
    else{const ref=await R().child('settings/presets').push(data);id=ref.key;if(Object.keys(clear).length)await R().update(clear);}
    log('event',psEdit?'preset-edit':'preset-add',id,{name});
    toast(t('ev.psSaved'));
    closeModal('presetModal');
    if($('eventModal').classList.contains('on')){evPresetSel=id;renderPresetOptions();const h=$('evPresetHint');h.hidden=false;h.textContent=t('ev.applied',{name});}
  }catch(x){fail(x);}
}
async function deletePreset(id){
  const p=S.presets[id];if(!p)return;
  if(!confirm(t('ev.psDelQ')))return;
  try{
    await R().child('settings/presets/'+id).remove();
    log('event','preset-remove',id,{name:p.name});
    toast(t('ev.psDeleted'));
    closeModal('presetModal');
    if(evPresetSel===id){evPresetSel='';if($('eventModal').classList.contains('on')){renderPresetOptions();$('evPresetHint').hidden=true;}}
  }catch(x){fail(x);}
}
async function toggleDefaultPreset(id){
  const p=S.presets[id];if(!p)return;
  const upd={};
  if(p.def)upd['settings/presets/'+id+'/def']=false;
  else{Object.entries(S.presets).forEach(([pid,q])=>{if(q.def)upd['settings/presets/'+pid+'/def']=false;});upd['settings/presets/'+id+'/def']=true;}
  try{await R().update(upd);log('event','preset-default',id,{name:p.name,def:!p.def});toast(t('ev.psDefault'));}catch(x){fail(x);}
}

function openEventModal(id){
  evEdit=id;const ev=id?S.events[id]:null;
  $('evModalTitle').textContent=t(ev?'sc.edit':'sc.add');
  $('evTitle').value=ev?ev.title:'';$('evType').value=ev?(ev.type||'rehearsal'):'rehearsal';
  $('evDate').value=ev?ev.date:S.sel;$('evStart').value=ev?(ev.start||''):'';$('evEnd').value=ev?(ev.end||''):'';
  $('evLoc').value=ev?(ev.location||''):'';$('evNotes').value=ev?(ev.notes||''):'';
  const all=!ev||ev.departments==='all';
  $('evAll').checked=all;
  deptChecks('evDepts',ev&&ev.departments,all);
  $('evErr').textContent='';
  renderPresetOptions();
  const hint=$('evPresetHint');
  if(!id){
    const def=Object.entries(S.presets).find(([pid,p])=>p.def);
    let last=null;try{last=localStorage.getItem('dramaLastPreset');}catch(e){}
    const pick=def?def[0]:(last&&S.presets[last]?last:null);
    if(pick){evPresetSel=pick;$('evPreset').value=pick;applyPreset(pick);hint.hidden=false;hint.textContent=t('ev.applied',{name:S.presets[pick].name});}
    else{evPresetSel='';$('evPreset').value='';hint.hidden=true;}
  }else{evPresetSel='';$('evPreset').value='';hint.hidden=true;}
  openModal('eventModal');
}
async function saveEvent(){
  const title=$('evTitle').value.trim(),date=$('evDate').value;
  if(!title||!date){$('evErr').textContent=t('sc.needTitle');return;}
  let departments;
  if($('evAll').checked)departments='all';
  else{departments={};$('evDepts').querySelectorAll('input:checked').forEach(c=>{departments[c.value]=true;});
    if(!Object.keys(departments).length){$('evErr').textContent=t('sc.needDept');return;}}
  const old=evEdit?S.events[evEdit]:null;
  const data={title,date,start:$('evStart').value||'',end:$('evEnd').value||'',type:$('evType').value,location:$('evLoc').value.trim(),departments,notes:$('evNotes').value.trim(),createdBy:me().uid,createdAt:(old&&old.createdAt)||Date.now()};
  try{
    if(evEdit){await R().child('events/'+evEdit).update(data);log('event','event-edit',evEdit,{title,date});}
    else{const ref=await R().child('events').push(data);log('event','event-add',ref.key,{title,date});}
    if(evPresetSel&&S.presets[evPresetSel]){
      try{localStorage.setItem('dramaLastPreset',evPresetSel);}catch(e){}
      R().child('settings/presets/'+evPresetSel+'/use').set((S.presets[evPresetSel].use||0)+1).catch(()=>{});
    }
    toast(t('c.saved'));closeModals();S.sel=date;refresh();
  }catch(x){fail(x);}
}
async function archiveEvent(id){
  const ev=S.events[id];if(!ev)return;
  if(!confirm(t('sc.archiveQ')))return;
  try{await R().child('events/'+id).update({archived:true});log('event','event-archive',id,{title:ev.title,date:ev.date});toast(t('c.saved'));}catch(x){fail(x);}
}
async function restoreEvent(id){
  const ev=S.events[id];if(!ev)return;
  try{await R().child('events/'+id).update({archived:false});log('event','event-restore',id,{title:ev.title,date:ev.date});toast(t('c.saved'));}catch(x){fail(x);}
}

function pickEvent(){
  if(S.attEvent&&S.events[S.attEvent]&&!S.events[S.attEvent].archived)return;
  let list=sortedEvents(false);
  if(role()==='head')list=list.filter(([id,e])=>targets(e,prof().department));
  const td=today();
  const hit=list.find(([id,e])=>e.date===td)||list.find(([id,e])=>e.date>=td)||list[list.length-1];
  S.attEvent=hit?hit[0]:'';
}
function attRoster(){
  const ev=S.events[S.attEvent];if(!ev)return[];
  const dept=role()==='head'?prof().department:S.attDept;
  return Object.entries(S.users).filter(([uid,u])=>!u.revoked&&targets(ev,u.department)&&(dept==='all'||u.department===dept)).sort(cmpUser);
}
function renderAttendance(){
  if(role()==='member'||S.attView==='my'){renderMyAttendance();return;}
  pickEvent();
  const sel=$('attEvent'),list=sortedEvents(true);
  sel.innerHTML=list.map(([id,e])=>'<option value="'+esc(id)+'">'+esc(evLabel(e))+'</option>').join('')||'<option value="">'+esc(t('at.noEvent'))+'</option>';
  sel.value=S.attEvent;
  const ev=S.events[S.attEvent],dsel=$('attDept');
  const dids=ev?(ev.departments==='all'?Object.keys(S.depts):Object.keys(ev.departments||{})):[];
  if(S.attDept!=='all'&&dids.indexOf(S.attDept)<0)S.attDept='all';
  dsel.innerHTML='<option value="all">'+esc(t('c.all'))+'</option>'+dids.map(d=>'<option value="'+esc(d)+'">'+esc(deptName(d))+'</option>').join('');
  dsel.value=S.attDept;
  const rows=attRoster(),marks=S.att[S.attEvent]||{};
  $('attSum').innerHTML=sumHtml(countStatus(rows,([uid])=>(marks[uid]||{}).status),rows.length);
  $('btnAllPresent').disabled=$('btnAbsAll').disabled=$('btnCsv').disabled=!rows.length;
  $('rosterHead').innerHTML='<tr><th>'+esc(t('c.name'))+'</th><th>'+esc(t('c.class'))+'</th><th>'+esc(t('c.dept'))+'</th><th>'+esc(t('c.status'))+'</th><th>'+esc(t('at.by'))+'</th></tr>';
  $('rosterBody').innerHTML=rows.map(([uid,u])=>{
    const a=marks[uid]||{},an=approvedNA(S.attEvent,uid);
    return '<tr><td><b>'+esc(u.zhName||'')+'</b> <span class="muted">'+esc(u.enName||'')+'</span>'+(uid===me().uid?' <span class="chip">'+esc(t('c.you'))+'</span>':'')+'</td>'
    +'<td class="mono">'+esc(u.class||'')+' '+esc(u.classNo||'')+'</td>'
    +'<td><span class="chip">'+esc(deptName(u.department))+'</span></td>'
    +'<td><div class="seg mini">'+STATS.map(st=>'<button type="button" data-uid="'+esc(uid)+'" data-st="'+st+'" class="'+(a.status===st?'on '+st:'')+'">'+esc(t('c.'+st))+'</button>').join('')+'</div></td>'
    +'<td>'+(a.at?'<span class="muted small">'+esc(a.byName||'')+' · '+esc(fmtTs(a.at))+'</span>':'<span class="ab">'+esc(t('c.unmarked'))+'</span>')
    +(a.time?' <span class="chip">'+esc(a.time)+'</span>':'')
    +(an?' <span class="ab e">'+esc(t(kindOf(an)==='late'?'at.naLate':kindOf(an)==='early'?'at.naEarly':'at.naApproved'))+(an.time?' '+esc(an.time):'')+'</span>':'')+'</td></tr>';
  }).join('')||emptyRow(5,ev?'at.noMembers':'at.noEvent');
}
function renderMyAttendance(){
  const uid=me().uid;
  const list=Object.entries(S.att).filter(([eid,m])=>m[uid]).map(([eid,m])=>({eid,ev:S.events[eid],a:m[uid]})).sort((x,y)=>evKey(y.ev).localeCompare(evKey(x.ev)));
  $('attMySum').innerHTML=sumHtml(countStatus(list,x=>x.a.status),list.length);
  $('attMyHead').innerHTML='<tr><th>'+esc(t('c.date'))+'</th><th>'+esc(t('at.event'))+'</th><th>'+esc(t('c.status'))+'</th><th>'+esc(t('at.by'))+'</th></tr>';
  $('attMyBody').innerHTML=list.map(x=>'<tr><td class="mono">'+esc(x.ev?fmtD(x.ev.date):'—')+'</td><td>'+(x.ev?'<b>'+esc(x.ev.title)+'</b>'+(x.ev.start?' <span class="mono muted small">'+esc(x.ev.start)+'</span>':''):esc(t('na.eventDeleted')))+'</td><td>'+statusPill(x.a.status)+'</td><td class="muted small">'+esc(x.a.byName||'')+' · '+esc(fmtTs(x.a.at))+(x.a.time?' · '+esc(x.a.time):'')+'</td></tr>').join('')||emptyRow(4,'c.noData');
}
function mark(uid,st){
  R().child('attendance/'+S.attEvent+'/'+uid).set({status:st,by:me().uid,byName:nameU(prof()),at:Date.now()})
    .then(()=>{log('attendance','mark',S.attEvent,{name:nameOf(uid),status:st});toast(t('at.ok'));}).catch(fail);
}
function bulk(st,onlyUnmarked){
  const rows=attRoster(),marks=S.att[S.attEvent]||{};
  const hit=rows.filter(([uid])=>onlyUnmarked?!marks[uid]:(marks[uid]||{}).status!==st);
  if(!hit.length){toast(t('c.noData'));return;}
  if(!confirm(t(st==='present'?'at.allQ':'at.absQ',{n:hit.length})))return;
  const upd={};hit.forEach(([uid])=>{upd[uid]={status:st,by:me().uid,byName:nameU(prof()),at:Date.now()};});
  R().child('attendance/'+S.attEvent).update(upd).then(()=>{log('attendance','bulk-mark',S.attEvent,{status:st,n:hit.length});toast(t('c.updated'));}).catch(fail);
}
function exportCsv(){
  const ev=S.events[S.attEvent];if(!ev)return;
  const rows=[['Class','Class No','Chinese Name','English Name','Department','Status','Expected Time','Marked By','Marked At']];
  attRoster().forEach(([uid,u])=>{const a=(S.att[S.attEvent]||{})[uid]||{};
    rows.push([u.class||'',u.classNo||'',u.zhName||'',u.enName||'',deptName(u.department),a.status?t('c.'+a.status):t('c.unmarked'),a.time||'',a.byName||'',a.at?fmtTs(a.at):'']);});
  const csv='\uFEFF'+rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\r\n');
  dl(new Blob([csv],{type:'text/csv;charset=utf-8'}),'attendance_'+ev.date+'.csv');
  log('system','export',S.attEvent,{event:ev.title});
}

function renderNA(){
  const r=role(),view=S.naView;
  $('naListTitle').textContent=t(view==='my'?'na.myTitle':view==='dept'?'na.deptTitle':'na.allTitle');
  const evList=sortedEvents(false).filter(([id,ev])=>ev.date>=today()&&targets(ev,prof().department)&&!myNA(id));
  $('naEvent').innerHTML=evList.map(([id,ev])=>'<option value="'+esc(id)+'">'+esc(evLabel(ev))+'</option>').join('')||'<option value="">'+esc(t('na.noUpcoming'))+'</option>';
  if(S.naSel&&evList.some(([id])=>id===S.naSel))$('naEvent').value=S.naSel;else S.naSel=$('naEvent').value;
  let list=Object.entries(S.na);
  if(view==='my')list=list.filter(([id,n])=>n.uid===me().uid);
  else if(view==='dept')list=list.filter(([id,n])=>{const u=S.users[n.uid];return u&&u.department===prof().department;});
  if(r!=='member'&&S.naFilter!=='all')list=list.filter(([id,n])=>n.status===S.naFilter);
  list.sort((a,b)=>(b[1].at||0)-(a[1].at||0));
  const mineView=view==='my';
  const cols=mineView?['na.event','na.kind','c.reason','c.status','c.submittedAt','c.actions']:['c.member','na.event','na.kind','c.reason','c.status','c.submittedAt','c.reviewedBy','c.actions'];
  $('naHead').innerHTML='<tr>'+cols.map(k=>'<th>'+esc(t(k))+'</th>').join('')+'</tr>';
  $('naBody').innerHTML=list.map(([id,n])=>{
    const ev=S.events[n.eventId],u=S.users[n.uid],canR=canReview(n),mine=n.uid===me().uid;
    const evCell=ev?'<b>'+esc(ev.title)+'</b><div class="muted small mono">'+esc(ev.date)+(ev.start?' '+esc(ev.start):'')+'</div>':esc(t('na.eventDeleted'));
    let acts='';
    if(mine){
      if(n.status==='pending'||n.status==='approved')acts+='<button class="btn bad mini" data-act="withdraw" data-id="'+esc(id)+'">'+esc(t('c.withdraw'))+'</button> ';
      if(n.status==='rejected')acts+='<button class="btn mini" data-act="resubmit" data-id="'+esc(id)+'">'+esc(t('na.resubmit'))+'</button> ';
    }
    if(canR){
      if(n.status==='pending')acts+='<button class="btn ok mini" data-act="approve" data-id="'+esc(id)+'">'+esc(t('c.approve'))+'</button> <button class="btn bad mini" data-act="reject" data-id="'+esc(id)+'">'+esc(t('c.reject'))+'</button> ';
      else if(n.status==='approved')acts+='<button class="btn bad mini" data-act="reject" data-id="'+esc(id)+'">'+esc(t('c.reject'))+'</button> <button class="btn warn mini" data-act="reopen" data-id="'+esc(id)+'">'+esc(t('na.reopen'))+'</button> ';
      else if(n.status==='rejected')acts+='<button class="btn ok mini" data-act="approve" data-id="'+esc(id)+'">'+esc(t('c.approve'))+'</button> <button class="btn warn mini" data-act="reopen" data-id="'+esc(id)+'">'+esc(t('na.reopen'))+'</button> ';
      else if(n.status==='withdrawn')acts+='<button class="btn warn mini" data-act="reopen" data-id="'+esc(id)+'">'+esc(t('na.reopen'))+'</button> ';
    }
    acts+='<button class="btn ghost mini" data-act="hist" data-id="'+esc(id)+'">'+esc(t('na.history'))+'</button>';
    if(mineView)return '<tr><td>'+evCell+'</td><td>'+kindChip(n)+'</td><td>'+esc(n.reason||'')+'</td><td>'+statusPill(n.status)+'</td><td class="muted small">'+esc(fmtTs(n.at))+'</td><td>'+acts+'</td></tr>';
    const rev=n.reviewedByName?esc(n.reviewedByName)+' · '+esc(fmtTs(n.reviewedAt))+(n.reviewNote?'<div class="muted small">'+esc(n.reviewNote)+'</div>':''):'—';
    return '<tr><td><b>'+esc(nameOf(n.uid))+'</b>'+(u?'<div class="muted small mono">'+esc(u.class||'')+' '+esc(u.classNo||'')+'</div>':'')+'</td><td>'+evCell+'</td><td>'+kindChip(n)+'</td><td>'+esc(n.reason||'')+'</td><td>'+statusPill(n.status)+'</td><td class="muted small">'+esc(fmtTs(n.at))+'</td><td class="muted small">'+rev+'</td><td>'+acts+'</td></tr>';
  }).join('')||emptyRow(cols.length,'na.none');
}
async function submitNA(){
  const eid=$('naEvent').value,reason=$('naReason').value.trim(),time=$('naTime').value;
  if(!eid||!S.events[eid]){toast(t('na.needEvent'));return;}
  if(naKind!=='absent'&&!time){toast(t('na.needTime'));return;}
  if(!reason){toast(t('na.needReason'));return;}
  if(myNA(eid)){toast(t('na.dup'));return;}
  try{
    const data={uid:me().uid,eventId:eid,reason,status:'pending',at:Date.now(),kind:naKind};
    if(naKind!=='absent')data.time=time;
    const ref=await R().child('na').push(data);
    nlog(ref.key,'submit',{kind:naKind,time:naKind!=='absent'?time:'',reason});
    $('naReason').value='';S.naSel='';
    naKind='absent';setKindUI('naKind','absent','naTimeWrap','naTimeLabel','naTime');
    toast(t('na.submitted'));
  }catch(x){fail(x);}
}
function openResubmit(id){
  const n=S.na[id];if(!n)return;
  rsId=id;rsKind=kindOf(n);
  const ev=S.events[n.eventId];
  $('rsInfo').innerHTML='<div><span>'+esc(t('na.event'))+'</span><b>'+(ev?esc(evLabel(ev)):esc(t('na.eventDeleted')))+'</b></div><div><span>'+esc(t('na.oldReason'))+'</span><b>'+esc(n.reason||'')+'</b></div>';
  $('rsReason').value=n.reason||'';
  $('rsTime').value=n.time||'';
  setKindUI('rsKind',rsKind,'rsTimeWrap','rsTimeLabel','rsTime');
  openModal('rsModal');
}
async function saveResubmit(){
  const n=S.na[rsId];if(!n){closeModals();return;}
  const reason=$('rsReason').value.trim(),time=$('rsTime').value;
  if(rsKind!=='absent'&&!time){toast(t('na.needTime'));return;}
  if(!reason){toast(t('na.needReason'));return;}
  try{
    await R().child('na/'+rsId).update({reason,status:'pending',updatedAt:Date.now(),kind:rsKind,time:rsKind!=='absent'?time:null,reviewedBy:null,reviewedByName:null,reviewedAt:null,reviewNote:null});
    nlog(rsId,'resubmit',{kind:rsKind,time:rsKind!=='absent'?time:'',oldReason:n.reason||'',newReason:reason});
    toast(t('na.submitted'));closeModals();
  }catch(x){fail(x);}
}
async function naSideEffect(id,n,newStatus){
  const cur=(S.att[n.eventId]||{})[n.uid];
  try{
    if(newStatus==='approved'){
      const k=kindOf(n),st=k==='late'?'late':k==='early'?'present':'excused';
      if(!cur||cur.status==='absent'||cur.status==='excused'||!!cur.naId){
        const mk={status:st,by:me().uid,byName:nameU(prof()),at:Date.now(),naId:id};
        if(k!=='absent'&&n.time)mk.time=n.time;
        await R().child('attendance/'+n.eventId+'/'+n.uid).set(mk);
        nlog(id,'auto-excuse',{kind:k,time:n.time||'',status:st});
      }
    }else if(cur&&cur.naId===id){
      await R().child('attendance/'+n.eventId+'/'+n.uid).remove();
      nlog(id,'auto-unexcuse',{});
    }
  }catch(x){fail(x);}
}
async function withdrawNA(id){
  const n=S.na[id];if(!n)return;
  if(!confirm(t('na.withdrawQ')+'\n'+t('na.withdrawHint')))return;
  try{
    await R().child('na/'+id).update({status:'withdrawn',updatedAt:Date.now()});
    nlog(id,'withdraw',{});
    await naSideEffect(id,n,'withdrawn');
    toast(t('na.withdrawn'));
  }catch(x){fail(x);}
}
function openReview(id,action){
  const n=S.na[id];if(!n)return;
  rvId=id;rvAction=action;
  const ev=S.events[n.eventId],u=S.users[n.uid];
  $('rvInfo').innerHTML='<div><span>'+esc(t('c.member'))+'</span><b>'+esc(nameOf(n.uid))+(u?' ('+esc(u.class||'')+' '+esc(u.classNo||'')+')':'')+'</b></div>'
    +'<div><span>'+esc(t('na.event'))+'</span><b>'+(ev?esc(evLabel(ev)):esc(t('na.eventDeleted')))+'</b></div>'
    +'<div><span>'+esc(t('na.kind'))+'</span><b>'+esc(t('na.kind.'+kindOf(n)))+(n.time?' '+esc(n.time):'')+'</b></div>'
    +'<div><span>'+esc(t('c.reason'))+'</span><b>'+esc(n.reason||'')+'</b></div>'
    +'<div><span>'+esc(t('c.submittedAt'))+'</span><b>'+esc(fmtTs(n.at))+'</b></div>';
  $('rvNote').value='';
  const b=$('rvConfirm');
  b.textContent=t(action==='approved'?'c.approve':action==='rejected'?'c.reject':'na.reopen');
  b.className='btn'+(action==='rejected'?' bad solid':action==='pending'?' warn':'');
  openModal('reviewModal');
}
async function confirmReview(){
  const n=S.na[rvId];if(!n){closeModals();return;}
  const note=$('rvNote').value.trim();
  const upd={},base='na/'+rvId+'/';
  upd[base+'status']=rvAction;upd[base+'reviewedBy']=me().uid;upd[base+'reviewedByName']=nameU(prof());upd[base+'reviewedAt']=Date.now();upd[base+'reviewNote']=note;
  try{
    await R().update(upd);
    nlog(rvId,rvAction==='approved'?'approve':rvAction==='rejected'?'reject':'reopen',{note});
    await naSideEffect(rvId,n,rvAction);
    toast(t('na.done'));closeModals();
  }catch(x){fail(x);}
}
function openHistory(id){
  const entries=Object.values(S.naLog[id]||{}).sort((a,b)=>(a.at||0)-(b.at||0));
  $('histBody').innerHTML=entries.map(e=>{
    let extra='';
    if(e.d){
      const kp=e.d.kind?t('na.kind.'+e.d.kind)+(e.d.time?' '+e.d.time:''):'';
      if(e.d.reason)extra=(kp?esc(kp)+' · ':'')+esc(e.d.reason);
      else if(e.d.oldReason!==undefined&&e.d.newReason!==undefined)extra=(kp?esc(kp)+' · ':'')+esc(e.d.oldReason)+' → '+esc(e.d.newReason);
      else if(e.d.note)extra=esc(e.d.note);
      else if(kp)extra=esc(kp);
    }
    return '<div class="ti"><span class="tm">'+esc(fmtTs(e.at))+'</span><span class="tb"><b>'+esc(e.byName||'')+'</b> '+esc(t('log.'+e.action))+(extra?'<div class="td">'+extra+'</div>':'')+'</span></div>';
  }).join('')||'<p class="muted">'+esc(t('na.noHistory'))+'</p>';
  openModal('histModal');
}

function renderMembers(){
  const r=role();
  $('memTitle').textContent=t(r==='admin'?'tab.members':'mb.headTitle');
  let list;
  if(r==='admin')list=Object.entries(S.wl).map(([k,w])=>[k,w]);
  else list=Object.entries(S.users).filter(([uid,u])=>u.department===prof().department&&!u.revoked).map(([uid,u])=>[emailKey(u.email),u]);
  const q=S.memQ.toLowerCase();
  if(q)list=list.filter(([k,w])=>[w.zhName,w.enName,w.email,w.class,w.classNo,deptName(w.department)].join(' ').toLowerCase().indexOf(q)>=0);
  list.sort(cmpUser);
  $('memCount').textContent=t('mb.count',{n:list.length});
  const cols=['c.name','c.class','c.dept','c.role','c.email','c.status'].concat(r==='admin'?['c.actions']:[]);
  $('memHead').innerHTML='<tr>'+cols.map(k=>'<th>'+esc(t(k))+'</th>').join('')+'</tr>';
  $('memBody').innerHTML=list.map(([k,w])=>{
    const uid=uidByEmail(w.email),u=uid?S.users[uid]:null,self=String(w.email||'').toLowerCase()===String(me().email||'').toLowerCase();
    const st=u?'<span class="pill"><span class="dot on"></span>'+esc(t('mb.activated'))+'</span><div class="muted small">'+esc(t('mb.lastLogin'))+': '+esc(fmtTs(u.lastLogin))+(u.lastIp?' · IP '+esc(u.lastIp):'')+'</div>':'<span class="pill off"><span class="dot"></span>'+esc(t('mb.notYet'))+'</span>';
    const acts=r==='admin'?'<button class="btn ghost mini" data-medit="'+esc(k)+'">'+esc(t('c.edit'))+'</button> <button class="btn bad mini" data-mdel="'+esc(k)+'"'+(self?' disabled':'')+'>'+esc(t('c.delete'))+'</button>':'';
    return '<tr><td><b>'+esc(w.zhName||'')+'</b> <span class="muted">'+esc(w.enName||'')+'</span>'+(self?' <span class="chip">'+esc(t('c.you'))+'</span>':'')+'</td>'
    +'<td class="mono">'+esc(w.class||'')+' '+esc(w.classNo||'')+'</td>'
    +'<td><span class="chip">'+esc(w.department?deptName(w.department):t('mb.noDept'))+'</span></td>'
    +'<td><span class="role'+(w.role==='member'?' staff':'')+'">'+esc(t('role.'+(w.role||'member')))+'</span></td>'
    +'<td class="mono small">'+esc(w.email||'')+'</td><td>'+st+'</td>'+(r==='admin'?'<td>'+acts+'</td>':'')+'</tr>';
  }).join('')||emptyRow(cols.length,'c.noData');
}
function openMemberModal(key){
  const w=key?S.wl[key]:null;
  mbSelf=!!w&&String(w.email||'').toLowerCase()===String(me().email||'').toLowerCase();
  mbEdit=key;
  $('mbModalTitle').textContent=t(w?'mb.edit':'mb.add');
  $('mbSelfHint').hidden=!mbSelf;
  $('mbEmail').value=w?(w.email||''):'';$('mbEmail').disabled=!!w;
  $('mbZh').value=w?(w.zhName||''):'';$('mbEn').value=w?(w.enName||''):'';
  $('mbClass').value=w?(w.class||''):'';$('mbNo').value=w?(w.classNo||''):'';
  $('mbDept').innerHTML='<option value="">'+esc(t('mb.noDept'))+'</option>'+Object.entries(S.depts).map(([d,v])=>'<option value="'+esc(d)+'">'+esc(I18N.lang==='zh'?v.zh:v.en)+'</option>').join('');
  $('mbDept').value=w?(w.department||''):'';
  $('mbRole').value=w?(w.role||'member'):'member';
  $('mbRole').disabled=mbSelf;
  $('mbTest').checked=false;$('mbPass').value='';$('mbTestWrap').hidden=true;
  $('mbErr').textContent='';openModal('memberModal');
}
async function ensureTestAccount(email,pass){
  let app2;
  try{app2=firebase.app('test-acct');}catch(e){app2=firebase.initializeApp(Auth.cfg,'test-acct');}
  const a2=app2.auth();
  try{
    await a2.createUserWithEmailAndPassword(email,pass);
    await a2.signOut().catch(()=>{});
    return 'created';
  }catch(x){
    if(x&&x.code==='auth/email-already-in-use'){await a2.signOut().catch(()=>{});return 'exists';}
    throw x;
  }
}
async function saveMember(){
  const email=$('mbEmail').value.trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){$('mbErr').textContent=t('mb.needEmail');return;}
  const key=emailKey(email);
  if(!mbEdit&&S.wl[key]){$('mbErr').textContent=t('mb.dup');return;}
  const wantTest=$('mbTest').checked,pass=$('mbPass').value;
  if(wantTest&&pass.length<6){$('mbErr').textContent=t('mb.testNeedPass');return;}
  const old=mbEdit?S.wl[mbEdit]:null;
  const data={email,zhName:$('mbZh').value.trim(),enName:$('mbEn').value.trim(),class:$('mbClass').value.trim(),classNo:$('mbNo').value.trim(),department:$('mbDept').value,role:$('mbRole').value,addedBy:me().uid,addedAt:(old&&old.addedAt)||Date.now()};
  try{
    if(wantTest){
      const r=await ensureTestAccount(email,pass);
      if(r==='created'){log('member','test-create',key,{email});toast(t('mb.testCreated'));}
      else toast(t('mb.testExists'));
    }
    await R().child('whitelist/'+key).update(data);
    const uid=uidByEmail(email);
    if(uid)await R().child('users/'+uid).update({email:data.email,zhName:data.zhName,enName:data.enName,class:data.class,classNo:data.classNo,department:data.department,role:data.role,revoked:false});
    log('member',mbEdit?'member-edit':'member-add',key,{email,role:data.role,department:data.department});
    toast(t('c.saved'));closeModals();
  }catch(x){fail(x);}
}
async function deleteMember(key){
  const w=S.wl[key];if(!w)return;
  if(String(w.email||'').toLowerCase()===String(me().email||'').toLowerCase()){toast(t('mb.noSelf'));return;}
  if(!confirm(t('mb.delQ')))return;
  const uid=uidByEmail(w.email);
  try{
    if(uid)await R().child('users/'+uid).update({revoked:true});
    await R().child('whitelist/'+key).remove();
    log('member','member-remove',key,{email:w.email,uid:uid||'',zhName:w.zhName,enName:w.enName,role:w.role,department:w.department});
    toast(t('c.deleted'));
  }catch(x){fail(x);}
}

const normKey=s=>String(s||'').trim().toLowerCase().replace(/[\s_\-\.]/g,'');
function parseRole(v){
  const s=String(v||'').trim().toLowerCase();
  if(!s)return 'member';
  if(['admin','管理員','管理员'].indexOf(s)>=0)return 'admin';
  if(['head','dept head','department head','組長','组长'].indexOf(s)>=0)return 'head';
  if(['member','組員','组员','staff'].indexOf(s)>=0)return 'member';
  return null;
}
function resolveDept(v){
  const s=String(v||'').trim();if(!s)return '';
  const low=s.toLowerCase();
  const entries=Object.entries(S.depts);
  for(let i=0;i<entries.length;i++){
    const id=entries[i][0],d=entries[i][1];
    if(id.toLowerCase()===low||String(d.en||'').toLowerCase()===low||String(d.zh||'')===s||String(d.short||'').toLowerCase()===low)return id;
  }
  return null;
}
function openImportModal(){
  impRows=[];
  $('impFile').value='';$('impErr').textContent='';
  renderImport();
  openModal('importModal');
}
function renderImport(){
  const valid=impRows.filter(r=>r.status==='new'||r.status==='update');
  const nNew=impRows.filter(r=>r.status==='new').length;
  const nUpd=impRows.filter(r=>r.status==='update').length;
  const nSkip=impRows.filter(r=>r.status==='skip').length;
  const nErr=impRows.filter(r=>r.status==='error').length;
  $('impSum').innerHTML=impRows.length
    ?'<span class="ab">'+esc(t('mb.totalRows'))+' <i>'+impRows.length+'</i></span><span class="ab p">'+esc(t('mb.new'))+' <i>'+nNew+'</i></span><span class="ab e">'+esc(t('mb.update'))+' <i>'+nUpd+'</i></span><span class="ab">'+esc(t('mb.skip'))+' <i>'+nSkip+'</i></span><span class="ab a">'+esc(t('mb.error'))+' <i>'+nErr+'</i></span>'
    :'';
  $('impTableWrap').hidden=!impRows.length;
  $('impHead').innerHTML='<tr><th>#</th><th>'+esc(t('c.status'))+'</th><th>'+esc(t('c.email'))+'</th><th>'+esc(t('c.name'))+'</th><th>'+esc(t('c.class'))+'</th><th>'+esc(t('c.dept'))+'</th><th>'+esc(t('c.role'))+'</th><th>'+esc(t('lg.details'))+'</th></tr>';
  $('impBody').innerHTML=impRows.map(r=>{
    const chip=r.status==='new'?'<span class="ust approved">'+esc(t('mb.new'))+'</span>'
      :r.status==='update'?'<span class="ab e">'+esc(t('mb.update'))+'</span>'
      :r.status==='skip'?'<span class="ab">'+esc(t('mb.skip'))+'</span>'
      :'<span class="ust rejected">'+esc(t('mb.error'))+'</span>';
    return '<tr><td class="mono small">'+r.row+'</td><td>'+chip+'</td><td class="mono small">'+esc(r.email||'—')+'</td>'
      +'<td><b>'+esc(r.zhName||'')+'</b> <span class="muted">'+esc(r.enName||'')+'</span></td>'
      +'<td class="mono">'+esc(r.class||'')+' '+esc(r.classNo||'')+'</td>'
      +'<td><span class="chip">'+esc(r.department?deptName(r.department):(r.status==='error'?'—':t('mb.noDept')))+'</span></td>'
      +'<td><span class="role'+(r.role==='member'?' staff':'')+'">'+esc(t('role.'+(r.role||'member')))+'</span></td>'
      +'<td class="muted small">'+esc(r.reason||'')+'</td></tr>';
  }).join('');
  const b=$('btnImpCommit');
  b.disabled=!valid.length;
  b.textContent=t('mb.doImport',{n:valid.length});
}
function buildPreview(raw){
  impRows=[];
  const seen={};
  raw.forEach((row,i)=>{
    const rec={email:'',zhName:'',enName:'',class:'',classNo:'',department:'',role:''};
    Object.keys(row).forEach(h=>{
      const nk=normKey(h);
      Object.keys(COLMAP).forEach(f=>{
        if(COLMAP[f].indexOf(nk)>=0&&rec[f]==='')rec[f]=String(row[h]==null?'':row[h]).trim();
      });
    });
    const email=rec.email.toLowerCase();
    let status='new',reason='';
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){status='error';reason=t('mb.needEmail');}
    else if(email===String(me().email||'').toLowerCase()){status='skip';reason=t('mb.noSelf');}
    else{
      const pr=parseRole(rec.role);
      if(pr===null){status='error';reason=t('mb.badRole')+': '+rec.role;}
      else{
        rec.role=pr;
        const dp=resolveDept(rec.department);
        if(dp===null){status='error';reason=t('mb.badDept')+': '+rec.department;}
        else{
          rec.department=dp;rec.email=email;
          const key=emailKey(email);
          if(seen[key]!==undefined){impRows[seen[key]].status='skip';impRows[seen[key]].reason=t('mb.dupFile');}
          seen[key]=impRows.length;
          status=S.wl[key]?'update':'new';
        }
      }
    }
    impRows.push(Object.assign({},rec,{key:emailKey(email),status,reason,row:i+2}));
  });
  $('impErr').textContent=impRows.length?'':t('mb.noRows');
  renderImport();
}
function handleImportFile(file){
  if(!file)return;
  if(typeof XLSX==='undefined'){toast(t('mb.xlsMissing'));return;}
  const reader=new FileReader();
  reader.onload=e=>{
    try{
      const wb=XLSX.read(new Uint8Array(e.target.result),{type:'array'});
      const ws=wb.Sheets[wb.SheetNames[0]];
      const raw=XLSX.utils.sheet_to_json(ws,{defval:'',raw:false});
      buildPreview(raw);
    }catch(x){impRows=[];renderImport();$('impErr').textContent=t('mb.parseFail')+': '+((x&&x.message)||x);}
  };
  reader.onerror=()=>{$('impErr').textContent=t('mb.parseFail');};
  reader.readAsArrayBuffer(file);
}
async function commitImport(){
  const valid=impRows.filter(r=>r.status==='new'||r.status==='update');
  if(!valid.length)return;
  const b=$('btnImpCommit');b.disabled=true;
  const add=valid.filter(r=>r.status==='new').length,upd=valid.length-add;
  try{
    const wu={};
    valid.forEach(r=>{
      wu['whitelist/'+r.key]={email:r.email,zhName:r.zhName,enName:r.enName,class:r.class,classNo:r.classNo,department:r.department,role:r.role,addedBy:me().uid,addedAt:(S.wl[r.key]&&S.wl[r.key].addedAt)||Date.now()};
    });
    await R().update(wu);
    const uu={};
    valid.forEach(r=>{
      const uid=uidByEmail(r.email);
      if(uid){
        ['email','zhName','enName','class','classNo','department','role'].forEach(f=>{uu['users/'+uid+'/'+f]=r[f];});
        uu['users/'+uid+'/revoked']=false;
      }
    });
    if(Object.keys(uu).length)await R().update(uu);
    log('member','import','',{added:add,updated:upd,skipped:impRows.length-valid.length});
    toast(t('mb.imported',{add:add,upd:upd}));
    closeModals();
  }catch(x){fail(x);b.disabled=false;}
}
function downloadTemplate(){
  if(typeof XLSX==='undefined'){toast(t('mb.xlsMissing'));return;}
  const aoa=[['Email','Chinese Name','English Name','Class','Class No','Department','Role'],
    ['chan.tai.man@example.com','陳大文','Chan Tai Man','3A','15','Acting','member'],
    ['lee.siu.ming@example.com','李小明','Lee Siu Ming','4B','8','Lighting','head'],
    ['wong.mei.ling@example.com','黃美玲','Wong Mei Ling','2C','22','Costume','member']];
  const ws=XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols']=[{wch:30},{wch:14},{wch:20},{wch:8},{wch:10},{wch:14},{wch:10}];
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,ws,'Members');
  XLSX.writeFile(wb,'drama-members-template.xlsx');
  log('system','template','',{ });
}
function exportMembers(){
  if(typeof XLSX==='undefined'){toast(t('mb.xlsMissing'));return;}
  const rows=[['Email','Chinese Name','English Name','Class','Class No','Department','Role']];
  Object.values(S.wl).sort(cmpUser).forEach(w=>rows.push([w.email||'',w.zhName||'',w.enName||'',w.class||'',w.classNo||'',w.department?deptName(w.department):'',w.role||'member']));
  const ws=XLSX.utils.aoa_to_sheet(rows);
  ws['!cols']=[{wch:30},{wch:14},{wch:20},{wch:8},{wch:10},{wch:14},{wch:10}];
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,ws,'Members');
  XLSX.writeFile(wb,'drama-members-'+today()+'.xlsx');
  log('system','export-members','',{n:rows.length-1});
}

function renderDepartments(){
  $('deptList').innerHTML=Object.entries(S.depts).map(([d,v])=>'<div class="hit"><b>'+esc(v.zh)+'</b><span class="muted">'+esc(v.en)+'</span><span class="chip">'+esc(d)+'</span><span class="spacer"></span><button class="btn bad mini" data-ddel="'+esc(d)+'">'+esc(t('c.delete'))+'</button></div>').join('')||'<p class="muted">'+esc(t('c.noData'))+'</p>';
}
function renderAudit(){
  let list=Object.entries(S.audit).sort((a,b)=>(b[1].at||0)-(a[1].at||0));
  if(S.auditKind!=='all')list=list.filter(([id,e])=>e.kind===S.auditKind);
  const q=S.auditQ.toLowerCase();
  if(q)list=list.filter(([id,e])=>[e.byName,e.action,e.kind,JSON.stringify(e.d||{}),JSON.stringify(e.env||{})].join(' ').toLowerCase().indexOf(q)>=0);
  $('auditHead').innerHTML='<tr><th>'+esc(t('lg.time'))+'</th><th>'+esc(t('lg.actor'))+'</th><th>'+esc(t('lg.kind'))+'</th><th>'+esc(t('lg.action'))+'</th><th>'+esc(t('lg.details'))+'</th><th></th></tr>';
  $('auditBody').innerHTML=list.map(([id,e])=>{
    const det=Object.entries(e.d||{}).map(([k,v])=>k+': '+(typeof v==='object'?JSON.stringify(v):v)).join(' · ');
    const ip=e.env&&e.env.ip?('IP '+e.env.ip):'';
    return '<tr><td class="mono small">'+esc(fmtTs(e.at))+'</td><td>'+esc(e.byName||'')+'</td><td><span class="chip">'+esc(t('kind.'+e.kind))+'</span></td><td>'+esc(t('log.'+e.action))+'</td><td class="muted small">'+esc((det+(ip?' · '+ip:'')).slice(0,140))+'</td><td><button class="btn ghost mini" data-adetail="'+esc(id)+'">'+esc(t('lg.details'))+'</button></td></tr>';
  }).join('')||emptyRow(6,'lg.none');
}
function renderSystem(){
  const p=prof()||{};
  $('accBox').innerHTML='<div><span>'+esc(t('c.email'))+'</span><b>'+esc(me().email||'')+'</b></div><div><span>'+esc(t('se.uid'))+'</span><b>'+esc(me().uid)+'</b></div><div><span>'+esc(t('c.role'))+'</span><b>'+esc(t('role.'+role()))+'</b></div><div><span>'+esc(t('c.dept'))+'</span><b>'+esc(p.department?deptName(p.department):t('mb.noDept'))+'</b></div>';
}
function renderProfile(){
  const u=S.users[me().uid]||prof()||{};
  const row=(k,v)=>'<div><span>'+esc(t(k))+'</span><b>'+esc(v||t('pf.notSet'))+'</b></div>';
  $('profBox').innerHTML=row('c.zh',u.zhName)+row('c.en',u.enName)+row('c.class',u.class)+row('c.no',u.classNo)+row('c.email',u.email)+row('c.dept',u.department?deptName(u.department):'')+row('c.role',t('role.'+(u.role||'member')));
}

function bindUI(){
  if(bound)return;bound=true;
  $('rail').addEventListener('click',e=>{const b=e.target.closest('button[data-tab]');if(!b||b.hidden)return;showTab(b.dataset.tab);log('system','view',b.dataset.tab,{tab:b.dataset.tab});closeRail();});
  $('menuBtn').onclick=()=>{const open=$('rail').classList.toggle('open');$('railScrim').classList.toggle('on',open);};
  $('railScrim').onclick=closeRail;
  $('calPrev').onclick=()=>{S.calM--;if(S.calM<0){S.calM=11;S.calY--;}renderSchedule();};
  $('calNext').onclick=()=>{S.calM++;if(S.calM>11){S.calM=0;S.calY++;}renderSchedule();};
  $('calToday').onclick=()=>{const n=new Date();S.calY=n.getFullYear();S.calM=n.getMonth();S.sel=today();renderSchedule();};
  $('calGrid').addEventListener('click',e=>{const c=e.target.closest('.cell');if(!c)return;S.sel=c.dataset.date;const d=new Date(S.sel+'T00:00:00');S.calY=d.getFullYear();S.calM=d.getMonth();renderSchedule();});
  $('btnAddEvent').onclick=()=>openEventModal(null);
  $('btnAddEvent2').onclick=()=>openEventModal(null);
  $('dayManageBtn').onclick=()=>{S.daySel=S.sel;showTab('days');};
  $('dayList').addEventListener('click',e=>{
    const b=e.target.closest('button[data-act]');if(!b)return;
    const id=b.dataset.id,act=b.dataset.act;
    if(act==='edit')openEventModal(id);
    else if(act==='arch')archiveEvent(id);
    else if(act==='attend'){S.attEvent=id;S.attDept='all';S.attView='manage';syncAttView();showTab('attendance');}
    else if(act==='na'){S.naSel=id;showTab('na');}
  });
  $('evSearch').addEventListener('input',()=>{S.evQ=$('evSearch').value.trim();renderEvents();});
  $('evTypeF').onchange=()=>{S.evType=$('evTypeF').value;renderEvents();};
  $('evDeptF').onchange=()=>{S.evDept=$('evDeptF').value;renderEvents();};
  $('evStatusF').onchange=()=>{S.evStatus=$('evStatusF').value;renderEvents();};
  $('eventsBody').addEventListener('click',e=>{
    const ed=e.target.closest('button[data-eedit]'),ar=e.target.closest('button[data-earch]'),re=e.target.closest('button[data-erestore]');
    if(ed)openEventModal(ed.dataset.eedit);
    else if(ar)archiveEvent(ar.dataset.earch);
    else if(re)restoreEvent(re.dataset.erestore);
  });
  $('dayDate').onchange=()=>{S.daySel=$('dayDate').value||today();renderDays();};
  $('daySave').onclick=async()=>{
    const type=$('dayType').value,label=$('dayLabel').value.trim();
    const path='settings/days/'+S.daySel;
    try{
      if(type==='none')await R().child(path).remove();
      else if(type==='hk'){
        const h=HK[S.daySel];const data={type:'hk'};
        if(label)data.label=label;
        if(h){data.zh=h.zh;data.en=h.en;data.auto=!label;}
        await R().child(path).set(data);
      }
      else await R().child(path).set({type,label});
      log('event','day-mark',S.daySel,{type,label});
      toast(t('c.saved'));
    }catch(x){fail(x);}
  };
  $('dayHkRestore').onclick=async()=>{
    const h=HK[S.daySel];if(!h)return;
    try{
      await R().child('settings/days/'+S.daySel).set({type:'hk',zh:h.zh,en:h.en,auto:true});
      log('event','day-mark',S.daySel,{type:'hk',restore:true});
      toast(t('sc.dayHkRestored'));
    }catch(x){fail(x);}
  };
  $('marksList').addEventListener('click',e=>{
    const ed=e.target.closest('button[data-medit]'),del=e.target.closest('button[data-mdel]');
    if(ed){S.daySel=ed.dataset.medit;renderDays();}
    else if(del){const d=del.dataset.mdel;R().child('settings/days/'+d).remove().then(()=>{log('event','day-mark',d,{type:'none'});toast(t('c.deleted'));}).catch(fail);}
  });
  $('btnHkSeed').onclick=()=>{seedHK(true).then(()=>{log('event','hk-seed','',{n:Object.keys(HK).length});toast(t('sc.dayHkRestored'));}).catch(fail);};
  $('evAll').onchange=()=>{$('evDepts').querySelectorAll('input').forEach(c=>{c.disabled=$('evAll').checked;});};
  $('evSave').onclick=saveEvent;
  $('evPreset').onchange=()=>{
    const id=$('evPreset').value;evPresetSel=id;
    const hint=$('evPresetHint');
    if(id&&S.presets[id]){applyPreset(id);hint.hidden=false;hint.textContent=t('ev.applied',{name:S.presets[id].name});}
    else{
      $('evTitle').value='';$('evType').value='rehearsal';$('evStart').value='';$('evEnd').value='';$('evLoc').value='';$('evNotes').value='';
      $('evAll').checked=true;$('evDepts').querySelectorAll('input').forEach(c=>{c.checked=false;c.disabled=true;});
      hint.hidden=true;
    }
  };
  $('evPresetSave').onclick=()=>openPresetModal(null,true);
  $('evPresetManage').onclick=()=>{closeModals();showTab('presets');};
  $('btnAddPreset').onclick=()=>openPresetModal(null,false);
  $('psAll').onchange=()=>{$('psDepts').querySelectorAll('input').forEach(c=>{c.disabled=$('psAll').checked;});};
  $('psSave').onclick=savePreset;
  $('psDelete').onclick=()=>{if(psEdit)deletePreset(psEdit);};
  $('presetList').addEventListener('click',e=>{
    const st=e.target.closest('button[data-psdef]'),ed=e.target.closest('button[data-psedit]'),del=e.target.closest('button[data-psdel]');
    if(st)toggleDefaultPreset(st.dataset.psdef);
    else if(ed)openPresetModal(ed.dataset.psedit,false);
    else if(del)deletePreset(del.dataset.psdel);
  });
  $('attView').addEventListener('click',e=>{const b=e.target.closest('button[data-view]');if(!b)return;S.attView=b.dataset.view;syncAttView();renderAttendance();});
  $('attEvent').onchange=()=>{S.attEvent=$('attEvent').value;S.attDept='all';renderAttendance();};
  $('attDept').onchange=()=>{S.attDept=$('attDept').value;renderAttendance();};
  $('rosterBody').addEventListener('click',e=>{const b=e.target.closest('button[data-st]');if(b)mark(b.dataset.uid,b.dataset.st);});
  $('btnAllPresent').onclick=()=>bulk('present',false);
  $('btnAbsAll').onclick=()=>bulk('absent',true);
  $('btnCsv').onclick=exportCsv;
  $('naKind').addEventListener('click',e=>{const b=e.target.closest('button[data-kind]');if(!b)return;naKind=b.dataset.kind;setKindUI('naKind',naKind,'naTimeWrap','naTimeLabel','naTime');});
  $('rsKind').addEventListener('click',e=>{const b=e.target.closest('button[data-kind]');if(!b)return;rsKind=b.dataset.kind;setKindUI('rsKind',rsKind,'rsTimeWrap','rsTimeLabel','rsTime');});
  $('naView').addEventListener('click',e=>{const b=e.target.closest('button[data-view]');if(!b||b.hidden)return;S.naView=b.dataset.view;syncNaView();renderNA();});
  $('btnNaSubmit').onclick=submitNA;
  $('naEvent').onchange=()=>{S.naSel=$('naEvent').value;};
  $('naFilter').onchange=()=>{S.naFilter=$('naFilter').value;renderNA();};
  $('naBody').addEventListener('click',e=>{
    const b=e.target.closest('button[data-act]');if(!b)return;
    const id=b.dataset.id,act=b.dataset.act;
    if(act==='withdraw')withdrawNA(id);
    else if(act==='resubmit')openResubmit(id);
    else if(act==='approve')openReview(id,'approved');
    else if(act==='reject')openReview(id,'rejected');
    else if(act==='reopen')openReview(id,'pending');
    else if(act==='hist')openHistory(id);
  });
  $('rvConfirm').onclick=confirmReview;
  $('rsSave').onclick=saveResubmit;
  $('btnAddMember').onclick=()=>openMemberModal(null);
  $('btnImport').onclick=openImportModal;
  $('btnTemplate').onclick=downloadTemplate;
  $('btnExportXlsx').onclick=exportMembers;
  $('impFile').onchange=()=>{const f=$('impFile').files&&$('impFile').files[0];handleImportFile(f);};
  $('btnImpCommit').onclick=commitImport;
  $('memSearch').addEventListener('input',()=>{S.memQ=$('memSearch').value.trim();renderMembers();});
  $('memBody').addEventListener('click',e=>{
    const ed=e.target.closest('button[data-medit]'),del=e.target.closest('button[data-mdel]');
    if(ed)openMemberModal(ed.dataset.medit);else if(del)deleteMember(del.dataset.mdel);
  });
  $('mbTest').onchange=()=>{$('mbTestWrap').hidden=!$('mbTest').checked;};
  $('mbSave').onclick=saveMember;
  $('auditKind').onchange=()=>{S.auditKind=$('auditKind').value;renderAudit();};
  $('auditSearch').addEventListener('input',()=>{S.auditQ=$('auditSearch').value.trim();renderAudit();});
  $('auditBody').addEventListener('click',e=>{
    const b=e.target.closest('button[data-adetail]');if(!b)return;
    const entry=S.audit[b.dataset.adetail];if(!entry)return;
    $('auditDetail').textContent=JSON.stringify(entry,null,2);
    openModal('auditModal');
  });
  $('btnAddDept').onclick=async()=>{
    const zh=$('deptZh').value.trim(),en=$('deptEn').value.trim();
    if(!zh||!en){toast(t('se.deptNeed'));return;}
    try{const ref=await R().child('settings/departments').push({zh,en});log('dept','dept-add',ref.key,{zh,en});$('deptZh').value='';$('deptEn').value='';toast(t('c.saved'));}catch(x){fail(x);}
  };
  $('deptList').addEventListener('click',e=>{
    const b=e.target.closest('button[data-ddel]');if(!b)return;
    const id=b.dataset.ddel,d=S.depts[id];
    if(confirm(t('se.deptDelQ')))R().child('settings/departments/'+id).remove().then(()=>{log('dept','dept-remove',id,{zh:d&&d.zh,en:d&&d.en});toast(t('c.deleted'));}).catch(fail);
  });
  $('btnBackup').onclick=()=>{R().once('value').then(s=>{dl(new Blob([JSON.stringify(s.val(),null,2)],{type:'application/json'}),'drama-backup-'+today()+'.json');log('system','backup','',{ });toast(t('se.backupOk'));}).catch(fail);};
  document.addEventListener('click',e=>{
    const c=e.target.closest('[data-close]');
    if(c){const sc=c.closest('.scrim');if(sc)sc.classList.remove('on');else closeModals();return;}
    if(e.target.classList&&e.target.classList.contains('scrim'))e.target.classList.remove('on');
  });
  document.addEventListener('langchange',()=>{
    if(role()==='head')$('attHeadNote').textContent=t('at.headNote',{dept:deptName(prof().department)});
    if(S.ready)log('system','lang','',{lang:I18N.lang});
    if($('importModal').classList.contains('on'))renderImport();
    if($('eventModal').classList.contains('on'))renderPresetOptions();
    refresh();
  });
  document.addEventListener('auth-ready',()=>{S.ready=true;collectEnv();attach();applyRoleUI();});
  document.addEventListener('auth-profile',()=>{applyRoleUI();});
  document.addEventListener('auth-signed-out',()=>{detach();closeModals();closeRail();});
}

setInterval(()=>{const el=$('clock');if(el)el.textContent=new Date().toLocaleTimeString('en-GB');},1000);
Auth.start(()=>{
  const n=new Date();S.calY=n.getFullYear();S.calM=n.getMonth();S.sel=today();S.daySel=today();
  bindUI();S.ready=true;collectEnv();attach();applyRoleUI();
});
})();
