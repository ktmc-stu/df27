/* js/app.js — Drama Portal: Schedule (calendar) · Attendance · N/A submissions · Members · Settings */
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
const TABS={schedule:['admin','head','member'],attendance:['admin','head','member'],na:['admin','head','member'],members:['admin','head'],settings:['admin'],profile:['head','member']};
const DEFAULT_DEPTS={acting:{zh:'演員',en:'Acting'},backstage:{zh:'後台',en:'Backstage'},lighting:{zh:'燈光',en:'Lighting'},sound:{zh:'音響',en:'Sound'},props:{zh:'道具',en:'Props'},costume:{zh:'服裝',en:'Costume'},makeup:{zh:'化妝',en:'Makeup'},publicity:{zh:'宣傳',en:'Publicity'}};
const S={users:{},wl:{},events:{},att:{},na:{},depts:{},tab:'schedule',calY:0,calM:0,sel:today(),attEvent:'',attDept:'all',naFilter:'all',naSel:'',memQ:'',ready:false};
let evEdit=null,mbEdit=null,rvId=null,rvAction='approved',wlRef=null,toastTimer=null,attached=false,bound=false;

/* ---------- helpers ---------- */
function toast(m){const el=$('toast');el.textContent=m;el.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('on'),2600);}
function fail(x){const m=String((x&&x.message)||x);toast(/permission/i.test(m)?t('c.denied'):t('c.fail')+': '+m);}
function fmtD(s){return new Date(s+'T00:00:00').toLocaleDateString(LOC(),{month:'short',day:'numeric',weekday:'short'});}
function fmtFull(s){return new Date(s+'T00:00:00').toLocaleDateString(LOC(),{year:'numeric',month:'long',day:'numeric',weekday:'long'});}
function fmtTs(ts){if(!ts)return'—';const d=new Date(ts);return d.toLocaleDateString(LOC(),{month:'short',day:'numeric'})+' '+pad(d.getHours())+':'+pad(d.getMinutes());}
function nameU(u){return u?([u.zhName,u.enName].filter(Boolean).join(' ')||u.email||'—'):'—';}
function nameOf(uid){return S.users[uid]?nameU(S.users[uid]):uid;}
function deptName(id){const d=S.depts[id];return d?(I18N.lang==='zh'?d.zh:d.en):(id||t('pf.notSet'));}
function targets(ev,dept){return !!ev&&(ev.departments==='all'||!!(ev.departments&&dept&&ev.departments[dept]));}
function evDeptsText(ev){return ev.departments==='all'?t('sc.allDepts'):Object.keys(ev.departments||{}).map(deptName).join(I18N.lang==='zh'?'、':', ');}
function evKey(ev){return (ev&&ev.date||'')+'T'+(ev&&ev.start||'00:00');}
function evLabel(ev){return ev.date+' · '+(ev.start?ev.start+' ':'')+ev.title;}
function sortedEvents(desc){return Object.entries(S.events).sort((a,b)=>desc?evKey(b[1]).localeCompare(evKey(a[1])):evKey(a[1]).localeCompare(evKey(b[1])));}
function cmpUser(a,b){const di=Object.keys(S.depts);const x=di.indexOf(a[1].department),y=di.indexOf(b[1].department);if(x!==y)return x-y;const c=String(a[1].class||'').localeCompare(String(b[1].class||''));if(c)return c;return(parseInt(a[1].classNo,10)||0)-(parseInt(b[1].classNo,10)||0);}
const emailKey=e=>String(e||'').toLowerCase().trim().replace(/\./g,',');
function uidByEmail(email){return Object.keys(S.users).find(uid=>String(S.users[uid].email||'').toLowerCase()===String(email||'').toLowerCase());}
function myNA(eid){return Object.values(S.na).find(n=>n.uid===me().uid&&n.eventId===eid&&n.status!=='rejected');}
function naApprovedFor(eid,uid){return Object.values(S.na).some(n=>n.uid===uid&&n.eventId===eid&&n.status==='approved');}
function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
function openModal(id){$(id).classList.add('on');}
function closeModals(){document.querySelectorAll('.scrim').forEach(s=>s.classList.remove('on'));}
function emptyRow(cols,key){return '<tr><td colspan="'+cols+'" class="muted" style="text-align:center;padding:26px">'+esc(t(key))+'</td></tr>';}
function sumHtml(cnt,total){return '<span class="ab">'+esc(t('c.total'))+' <i>'+total+'</i></span><span class="ab p">'+esc(t('c.present'))+' <i>'+cnt.present+'</i></span><span class="ab l">'+esc(t('c.late'))+' <i>'+cnt.late+'</i></span><span class="ab a">'+esc(t('c.absent'))+' <i>'+cnt.absent+'</i></span><span class="ab e">'+esc(t('c.excused'))+' <i>'+cnt.excused+'</i></span><span class="ab">'+esc(t('c.unmarked'))+' <i>'+cnt.unmarked+'</i></span>';}
function countStatus(list,get){const cnt={present:0,late:0,absent:0,excused:0,unmarked:0};list.forEach(x=>{const s=get(x);cnt[s&&cnt[s]!==undefined?s:'unmarked']++;});return cnt;}
function statusPill(s){return s?'<span class="ust '+esc(s)+'">'+esc(t('c.'+s))+'</span>':'<span class="ab">'+esc(t('c.unmarked'))+'</span>';}

/* ---------- data listeners ---------- */
function attach(){
  if(attached)return;attached=true;
  R().child('settings/departments').on('value',s=>{
    if(!s.exists()&&role()==='admin'){R().child('settings/departments').set(DEFAULT_DEPTS).catch(()=>{});return;}
    S.depts=s.val()||{};refresh();
  },()=>{});
  R().child('users').on('value',s=>{S.users=s.val()||{};refresh();},()=>{});
  R().child('events').on('value',s=>{S.events=s.val()||{};refresh();},()=>{});
  R().child('attendance').on('value',s=>{S.att=s.val()||{};refresh();},()=>{});
  R().child('na').on('value',s=>{S.na=s.val()||{};refresh();},()=>{});
}
function detach(){
  if(!attached)return;attached=false;
  ['settings/departments','users','events','attendance','na'].forEach(p=>{try{R().child(p).off();}catch(e){}});
  if(wlRef){try{wlRef.off();}catch(e){}wlRef=null;}
  S.ready=false;
}
function syncWl(){
  if(role()==='admin'&&!wlRef){wlRef=R().child('whitelist');wlRef.on('value',s=>{S.wl=s.val()||{};refresh();},()=>{});}
  else if(role()!=='admin'&&wlRef){try{wlRef.off();}catch(e){}wlRef=null;S.wl={};}
}

/* ---------- tabs & role UI ---------- */
function showTab(name){S.tab=name;document.querySelectorAll('.tabnav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===name));document.querySelectorAll('.tabpanel').forEach(p=>p.classList.toggle('on',p.id==='tab-'+name));refresh();}
function applyRoleUI(){
  const r=role();
  document.querySelectorAll('.tabnav button').forEach(b=>{b.hidden=TABS[b.dataset.tab].indexOf(r)<0;});
  $('attManage').hidden=r==='member';
  $('attMy').hidden=r!=='member';
  $('naSubmitCard').hidden=r!=='member';
  $('btnAddEvent').hidden=r!=='admin';
  $('btnAddMember').hidden=r!=='admin';
  $('naFilterWrap').hidden=r==='member';
  $('attDeptWrap').hidden=r!=='admin';
  $('memFoot').hidden=r!=='admin';
  $('attHeadNote').hidden=r!=='head';
  if(r==='head')$('attHeadNote').textContent=t('at.headNote',{dept:deptName(prof().department)});
  S.naFilter=r==='admin'?'pending':'all';$('naFilter').value=S.naFilter;
  if(TABS[S.tab].indexOf(r)<0)S.tab='schedule';
  syncWl();
  showTab(S.tab);
}
function refresh(){
  if(!S.ready)return;
  if(S.tab==='schedule')renderSchedule();
  else if(S.tab==='attendance')renderAttendance();
  else if(S.tab==='na')renderNA();
  else if(S.tab==='members')renderMembers();
  else if(S.tab==='settings')renderSettings();
  else if(S.tab==='profile')renderProfile();
}

/* ---------- schedule (calendar) ---------- */
function renderSchedule(){
  $('calTitle').textContent=new Date(S.calY,S.calM,1).toLocaleDateString(LOC(),{year:'numeric',month:'long'});
  const byDate={};Object.entries(S.events).forEach(([id,ev])=>{(byDate[ev.date]=byDate[ev.date]||[]).push([id,ev]);});
  Object.keys(byDate).forEach(k=>byDate[k].sort((a,b)=>String(a[1].start||'').localeCompare(String(b[1].start||''))));
  const dows=t('sc.dow').split(',');
  let html=dows.map(d=>'<div class="dow">'+esc(d)+'</div>').join('');
  const offset=(new Date(S.calY,S.calM,1).getDay()+6)%7,td=today();
  for(let i=0;i<42;i++){
    const d=new Date(S.calY,S.calM,i-offset+1),key=ymd(d),evs=byDate[key]||[];
    const cls='cell'+(d.getMonth()!==S.calM?' out':'')+(key===td?' today':'')+(key===S.sel?' sel':'');
    html+='<div class="'+cls+'" data-date="'+key+'"><span class="d">'+d.getDate()+'</span>'
      +evs.slice(0,3).map(([id,ev])=>'<span class="ev '+esc(ev.type||'rehearsal')+'" title="'+esc(ev.title)+'">'+esc((ev.start?ev.start+' ':'')+ev.title)+'</span>').join('')
      +(evs.length>3?'<span class="more">+'+(evs.length-3)+'</span>':'')+'</div>';
  }
  $('calGrid').innerHTML=html;
  $('dayTitle').textContent=fmtFull(S.sel);
  const list=(byDate[S.sel]||[]);
  $('dayList').innerHTML=list.map(([id,ev])=>{
    const r=role(),mine=targets(ev,prof().department);
    let acts='';
    if(r==='admin')acts+='<button class="btn ghost mini" data-act="edit" data-id="'+id+'">'+esc(t('c.edit'))+'</button><button class="btn bad mini" data-act="del" data-id="'+id+'">'+esc(t('c.delete'))+'</button>';
    if(r==='admin'||(r==='head'&&mine))acts+='<button class="btn mini" data-act="attend" data-id="'+id+'">'+esc(t('sc.attend'))+'</button>';
    if(r==='member'&&mine&&ev.date>=today()&&!myNA(id))acts+='<button class="btn ghost mini" data-act="na" data-id="'+id+'">'+esc(t('sc.requestNA'))+'</button>';
    return '<div class="day-item"><div class="top"><b>'+esc(ev.title)+'</b><span class="chip">'+esc(t('sc.type.'+(ev.type||'rehearsal')))+'</span>'
      +(ev.start?'<span class="mono muted small">'+esc(ev.start)+(ev.end?'–'+esc(ev.end):'')+'</span>':'')+'</div>'
      +'<div class="meta">'+(ev.location?'<span class="chip">'+esc(ev.location)+'</span>':'')+'<span class="chip">'+esc(evDeptsText(ev))+'</span></div>'
      +(ev.notes?'<p class="muted" style="margin-top:8px">'+esc(ev.notes)+'</p>':'')
      +(acts?'<div class="acts">'+acts+'</div>':'')+'</div>';
  }).join('')||'<p class="muted" style="padding:10px 0">'+esc(t('sc.none'))+'</p>';
}
function openEventModal(id){
  evEdit=id;const ev=id?S.events[id]:null;
  $('evModalTitle').textContent=t(ev?'sc.edit':'sc.add');
  $('evTitle').value=ev?ev.title:'';$('evType').value=ev?(ev.type||'rehearsal'):'rehearsal';
  $('evDate').value=ev?ev.date:S.sel;$('evStart').value=ev?(ev.start||''):'';$('evEnd').value=ev?(ev.end||''):'';
  $('evLoc').value=ev?(ev.location||''):'';$('evNotes').value=ev?(ev.notes||''):'';
  const all=!ev||ev.departments==='all';
  $('evAll').checked=all;
  $('evDepts').innerHTML=Object.entries(S.depts).map(([d,v])=>'<label class="check"><input type="checkbox" value="'+esc(d)+'"'+(!all&&ev.departments[d]?' checked':'')+(all?' disabled':'')+'><span>'+esc(I18N.lang==='zh'?v.zh:v.en)+'</span></label>').join('');
  $('evErr').textContent='';openModal('eventModal');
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
    if(evEdit)await R().child('events/'+evEdit).update(data);else await R().child('events').push(data);
    toast(t('c.saved'));closeModals();S.sel=date;refresh();
  }catch(x){fail(x);}
}
async function deleteEvent(id){
  if(!confirm(t('sc.delQ')))return;
  const upd={};upd['events/'+id]=null;upd['attendance/'+id]=null;
  Object.entries(S.na).forEach(([nid,n])=>{if(n.eventId===id)upd['na/'+nid]=null;});
  try{await R().update(upd);toast(t('c.deleted'));}catch(x){fail(x);}
}

/* ---------- attendance ---------- */
function pickEvent(){
  if(S.attEvent&&S.events[S.attEvent])return;
  let list=sortedEvents(false);
  if(role()==='head')list=list.filter(([id,e])=>targets(e,prof().department));
  const td=today();
  const hit=list.find(([id,e])=>e.date===td)||list.find(([id,e])=>e.date>=td)||list[list.length-1];
  S.attEvent=hit?hit[0]:'';
}
function attRoster(){
  const ev=S.events[S.attEvent];if(!ev)return[];
  const dept=role()==='head'?prof().department:S.attDept;
  return Object.entries(S.users).filter(([uid,u])=>u.role!=='admin'&&targets(ev,u.department)&&(dept==='all'||u.department===dept)).sort(cmpUser);
}
function renderAttendance(){
  if(role()==='member'){renderMyAttendance();return;}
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
    const a=marks[uid]||{};
    return '<tr><td><b>'+esc(u.zhName||'')+'</b> <span class="muted">'+esc(u.enName||'')+'</span>'+(uid===me().uid?' <span class="chip">'+esc(t('c.you'))+'</span>':'')+'</td>'
    +'<td class="mono">'+esc(u.class||'')+' '+esc(u.classNo||'')+'</td>'
    +'<td><span class="chip">'+esc(deptName(u.department))+'</span></td>'
    +'<td><div class="seg mini">'+STATS.map(st=>'<button type="button" data-uid="'+esc(uid)+'" data-st="'+st+'" class="'+(a.status===st?'on '+st:'')+'">'+esc(t('c.'+st))+'</button>').join('')+'</div></td>'
    +'<td>'+(a.at?'<span class="muted small">'+esc(a.byName||'')+' · '+esc(fmtTs(a.at))+'</span>':'<span class="ab">'+esc(t('c.unmarked'))+'</span>')
    +(naApprovedFor(S.attEvent,uid)?' <span class="ab e">'+esc(t('at.naApproved'))+'</span>':'')+'</td></tr>';
  }).join('')||emptyRow(5,ev?'at.noMembers':'at.noEvent');
}
function renderMyAttendance(){
  const uid=me().uid;
  const list=Object.entries(S.att).filter(([eid,m])=>m[uid]).map(([eid,m])=>({eid,ev:S.events[eid],a:m[uid]})).sort((x,y)=>evKey(y.ev).localeCompare(evKey(x.ev)));
  $('attMySum').innerHTML=sumHtml(countStatus(list,x=>x.a.status),list.length);
  $('attMyHead').innerHTML='<tr><th>'+esc(t('c.date'))+'</th><th>'+esc(t('at.event'))+'</th><th>'+esc(t('c.status'))+'</th><th>'+esc(t('at.by'))+'</th></tr>';
  $('attMyBody').innerHTML=list.map(x=>'<tr><td class="mono">'+esc(x.ev?fmtD(x.ev.date):'—')+'</td><td>'+(x.ev?'<b>'+esc(x.ev.title)+'</b>'+(x.ev.start?' <span class="mono muted small">'+esc(x.ev.start)+'</span>':''):esc(t('na.eventDeleted')))+'</td><td>'+statusPill(x.a.status)+'</td><td class="muted small">'+esc(x.a.byName||'')+' · '+esc(fmtTs(x.a.at))+'</td></tr>').join('')||emptyRow(4,'c.noData');
}
function mark(uid,st){
  R().child('attendance/'+S.attEvent+'/'+uid).set({status:st,by:me().uid,byName:nameU(prof()),at:Date.now()}).then(()=>toast(t('at.ok'))).catch(fail);
}
function bulk(st,onlyUnmarked){
  const rows=attRoster(),marks=S.att[S.attEvent]||{};
  const hit=rows.filter(([uid])=>onlyUnmarked?!marks[uid]:(marks[uid]||{}).status!==st);
  if(!hit.length){toast(t('c.noData'));return;}
  if(!confirm(t(st==='present'?'at.allQ':'at.absQ',{n:hit.length})))return;
  const upd={};hit.forEach(([uid])=>{upd[uid]={status:st,by:me().uid,byName:nameU(prof()),at:Date.now()};});
  R().child('attendance/'+S.attEvent).update(upd).then(()=>toast(t('c.updated'))).catch(fail);
}
function exportCsv(){
  const ev=S.events[S.attEvent];if(!ev)return;
  const rows=[['Class','Class No','Chinese Name','English Name','Department','Status','Marked By','Marked At']];
  attRoster().forEach(([uid,u])=>{const a=(S.att[S.attEvent]||{})[uid]||{};
    rows.push([u.class||'',u.classNo||'',u.zhName||'',u.enName||'',deptName(u.department),a.status?t('c.'+a.status):t('c.unmarked'),a.byName||'',a.at?fmtTs(a.at):'']);});
  const csv='\uFEFF'+rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\r\n');
  dl(new Blob([csv],{type:'text/csv;charset=utf-8'}),'attendance_'+ev.date+'.csv');
}

/* ---------- N/A submissions ---------- */
function renderNA(){
  const r=role();
  $('naListTitle').textContent=t(r==='member'?'na.myTitle':r==='head'?'na.deptTitle':'na.allTitle');
  if(r==='member'){
    const list=sortedEvents(false).filter(([id,ev])=>ev.date>=today()&&targets(ev,prof().department)&&!myNA(id));
    $('naEvent').innerHTML=list.map(([id,ev])=>'<option value="'+esc(id)+'">'+esc(evLabel(ev))+'</option>').join('')||'<option value="">'+esc(t('na.noUpcoming'))+'</option>';
    if(S.naSel&&list.some(([id])=>id===S.naSel))$('naEvent').value=S.naSel;else S.naSel=$('naEvent').value;
  }
  let list=Object.entries(S.na);
  if(r==='member')list=list.filter(([id,n])=>n.uid===me().uid);
  else if(r==='head')list=list.filter(([id,n])=>{const u=S.users[n.uid];return u&&u.department===prof().department;});
  if(r!=='member'&&S.naFilter!=='all')list=list.filter(([id,n])=>n.status===S.naFilter);
  list.sort((a,b)=>(b[1].at||0)-(a[1].at||0));
  const cols=r==='member'?['na.event','c.reason','c.status','c.submittedAt','c.actions']:['c.member','na.event','c.reason','c.status','c.submittedAt','c.reviewedBy'].concat(r==='admin'?['c.actions']:[]);
  $('naHead').innerHTML='<tr>'+cols.map(k=>'<th>'+esc(t(k))+'</th>').join('')+'</tr>';
  $('naBody').innerHTML=list.map(([id,n])=>{
    const ev=S.events[n.eventId],u=S.users[n.uid];
    const evCell=ev?'<b>'+esc(ev.title)+'</b><div class="muted small mono">'+esc(ev.date)+(ev.start?' '+esc(ev.start):'')+'</div>':esc(t('na.eventDeleted'));
    const stCell=statusPill(n.status);
    let acts='';
    if(r==='member'&&n.status==='pending')acts='<button class="btn bad mini" data-act="withdraw" data-id="'+esc(id)+'">'+esc(t('c.withdraw'))+'</button>';
    if(r==='admin'){
      if(n.status==='pending')acts='<button class="btn ok mini" data-act="approve" data-id="'+esc(id)+'">'+esc(t('c.approve'))+'</button> <button class="btn bad mini" data-act="reject" data-id="'+esc(id)+'">'+esc(t('c.reject'))+'</button> ';
      acts+='<button class="btn ghost mini" data-act="del" data-id="'+esc(id)+'">'+esc(t('c.delete'))+'</button>';
    }
    if(r==='member')return '<tr><td>'+evCell+'</td><td>'+esc(n.reason||'')+'</td><td>'+stCell+'</td><td class="muted small">'+esc(fmtTs(n.at))+'</td><td>'+acts+'</td></tr>';
    const rev=n.reviewedByName?esc(n.reviewedByName)+' · '+esc(fmtTs(n.reviewedAt))+(n.reviewNote?'<div class="muted small">'+esc(n.reviewNote)+'</div>':''):'—';
    return '<tr><td><b>'+esc(nameOf(n.uid))+'</b>'+(u?'<div class="muted small mono">'+esc(u.class||'')+' '+esc(u.classNo||'')+'</div>':'')+'</td><td>'+evCell+'</td><td>'+esc(n.reason||'')+'</td><td>'+stCell+'</td><td class="muted small">'+esc(fmtTs(n.at))+'</td><td class="muted small">'+rev+'</td>'+(r==='admin'?'<td>'+acts+'</td>':'')+'</tr>';
  }).join('')||emptyRow(cols.length,'na.none');
}
async function submitNA(){
  const eid=$('naEvent').value,reason=$('naReason').value.trim();
  if(!eid||!S.events[eid]){toast(t('na.needEvent'));return;}
  if(!reason){toast(t('na.needReason'));return;}
  if(myNA(eid)){toast(t('na.dup'));return;}
  try{
    await R().child('na').push({uid:me().uid,eventId:eid,reason,status:'pending',at:Date.now()});
    $('naReason').value='';S.naSel='';toast(t('na.submitted'));
  }catch(x){fail(x);}
}
function openReview(id,action){
  const n=S.na[id];if(!n)return;
  rvId=id;rvAction=action;
  const ev=S.events[n.eventId],u=S.users[n.uid];
  $('rvInfo').innerHTML='<div><span>'+esc(t('c.member'))+'</span><b>'+esc(nameOf(n.uid))+(u?' ('+esc(u.class||'')+' '+esc(u.classNo||'')+')':'')+'</b></div>'
    +'<div><span>'+esc(t('na.event'))+'</span><b>'+(ev?esc(evLabel(ev)):esc(t('na.eventDeleted')))+'</b></div>'
    +'<div><span>'+esc(t('c.reason'))+'</span><b>'+esc(n.reason||'')+'</b></div>'
    +'<div><span>'+esc(t('c.submittedAt'))+'</span><b>'+esc(fmtTs(n.at))+'</b></div>';
  $('rvNote').value='';
  const b=$('rvConfirm');b.textContent=t(action==='approved'?'c.approve':'c.reject');b.className='btn'+(action==='approved'?'':' bad solid');
  openModal('reviewModal');
}
async function confirmReview(){
  const n=S.na[rvId];if(!n){closeModals();return;}
  const upd={},base='na/'+rvId+'/';
  upd[base+'status']=rvAction;upd[base+'reviewedBy']=me().uid;upd[base+'reviewedByName']=nameU(prof());upd[base+'reviewedAt']=Date.now();upd[base+'reviewNote']=$('rvNote').value.trim();
  if(rvAction==='approved'){
    const cur=(S.att[n.eventId]||{})[n.uid];
    if(!cur||cur.status==='absent'||cur.status==='excused')upd['attendance/'+n.eventId+'/'+n.uid]={status:'excused',by:me().uid,byName:nameU(prof()),at:Date.now(),note:'N/A'};
  }
  try{await R().update(upd);toast(t('na.done'));closeModals();}catch(x){fail(x);}
}

/* ---------- members ---------- */
function renderMembers(){
  const r=role();
  $('memTitle').textContent=t(r==='admin'?'tab.members':'mb.headTitle');
  let list;
  if(r==='admin')list=Object.entries(S.wl).map(([k,w])=>[k,w]);
  else list=Object.entries(S.users).filter(([uid,u])=>u.department===prof().department).map(([uid,u])=>[emailKey(u.email),u]);
  const q=S.memQ.toLowerCase();
  if(q)list=list.filter(([k,w])=>[w.zhName,w.enName,w.email,w.class,w.classNo,deptName(w.department)].join(' ').toLowerCase().indexOf(q)>=0);
  list.sort(cmpUser);
  $('memCount').textContent=t('mb.count',{n:list.length});
  const cols=['c.name','c.class','c.dept','c.role','c.email','c.status'].concat(r==='admin'?['c.actions']:[]);
  $('memHead').innerHTML='<tr>'+cols.map(k=>'<th>'+esc(t(k))+'</th>').join('')+'</tr>';
  $('memBody').innerHTML=list.map(([k,w])=>{
    const uid=uidByEmail(w.email),u=uid?S.users[uid]:null,self=String(w.email||'').toLowerCase()===String(me().email||'').toLowerCase();
    const st=u?'<span class="pill"><span class="dot on"></span>'+esc(t('mb.activated'))+'</span><div class="muted small">'+esc(t('mb.lastLogin'))+': '+esc(fmtTs(u.lastLogin))+'</div>':'<span class="pill off"><span class="dot"></span>'+esc(t('mb.notYet'))+'</span>';
    const acts=r==='admin'?'<button class="btn ghost mini" data-medit="'+esc(k)+'"'+(self?' disabled':'')+'>'+esc(t('c.edit'))+'</button> <button class="btn bad mini" data-mdel="'+esc(k)+'"'+(self?' disabled':'')+'>'+esc(t('c.delete'))+'</button>':'';
    return '<tr><td><b>'+esc(w.zhName||'')+'</b> <span class="muted">'+esc(w.enName||'')+'</span>'+(self?' <span class="chip">'+esc(t('c.you'))+'</span>':'')+'</td>'
    +'<td class="mono">'+esc(w.class||'')+' '+esc(w.classNo||'')+'</td>'
    +'<td><span class="chip">'+esc(w.department?deptName(w.department):t('mb.noDept'))+'</span></td>'
    +'<td><span class="role'+(w.role==='member'?' staff':'')+'">'+esc(t('role.'+(w.role||'member')))+'</span></td>'
    +'<td class="mono small">'+esc(w.email||'')+'</td><td>'+st+'</td>'+(r==='admin'?'<td>'+acts+'</td>':'')+'</tr>';
  }).join('')||emptyRow(cols.length,'c.noData');
}
function openMemberModal(key){
  const w=key?S.wl[key]:null;
  if(w&&String(w.email||'').toLowerCase()===String(me().email||'').toLowerCase()){toast(t('mb.noSelf'));return;}
  mbEdit=key;
  $('mbModalTitle').textContent=t(w?'mb.edit':'mb.add');
  $('mbEmail').value=w?(w.email||''):'';$('mbEmail').disabled=!!w;
  $('mbZh').value=w?(w.zhName||''):'';$('mbEn').value=w?(w.enName||''):'';
  $('mbClass').value=w?(w.class||''):'';$('mbNo').value=w?(w.classNo||''):'';
  $('mbDept').innerHTML='<option value="">'+esc(t('mb.noDept'))+'</option>'+Object.entries(S.depts).map(([d,v])=>'<option value="'+esc(d)+'">'+esc(I18N.lang==='zh'?v.zh:v.en)+'</option>').join('');
  $('mbDept').value=w?(w.department||''):'';
  $('mbRole').value=w?(w.role||'member'):'member';
  $('mbErr').textContent='';openModal('memberModal');
}
async function saveMember(){
  const email=$('mbEmail').value.trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){$('mbErr').textContent=t('mb.needEmail');return;}
  const key=emailKey(email);
  if(!mbEdit&&S.wl[key]){$('mbErr').textContent=t('mb.dup');return;}
  const old=mbEdit?S.wl[mbEdit]:null;
  const data={email,zhName:$('mbZh').value.trim(),enName:$('mbEn').value.trim(),class:$('mbClass').value.trim(),classNo:$('mbNo').value.trim(),department:$('mbDept').value,role:$('mbRole').value,addedBy:me().uid,addedAt:(old&&old.addedAt)||Date.now()};
  try{
    await R().child('whitelist/'+key).update(data);
    const uid=uidByEmail(email);
    if(uid)await R().child('users/'+uid).update({email:data.email,zhName:data.zhName,enName:data.enName,class:data.class,classNo:data.classNo,department:data.department,role:data.role});
    toast(t('c.saved'));closeModals();
  }catch(x){fail(x);}
}
async function deleteMember(key){
  const w=S.wl[key];if(!w)return;
  if(String(w.email||'').toLowerCase()===String(me().email||'').toLowerCase()){toast(t('mb.noSelf'));return;}
  if(!confirm(t('mb.delQ')))return;
  const upd={};upd['whitelist/'+key]=null;
  const uid=uidByEmail(w.email);if(uid)upd['users/'+uid]=null;
  try{await R().update(upd);toast(t('c.deleted'));}catch(x){fail(x);}
}

/* ---------- settings & profile ---------- */
function renderSettings(){
  $('deptList').innerHTML=Object.entries(S.depts).map(([d,v])=>'<div class="hit"><b>'+esc(v.zh)+'</b><span class="muted">'+esc(v.en)+'</span><span class="chip">'+esc(d)+'</span><span class="spacer"></span><button class="btn bad mini" data-ddel="'+esc(d)+'">'+esc(t('c.delete'))+'</button></div>').join('')||'<p class="muted">'+esc(t('c.noData'))+'</p>';
  const p=prof()||{};
  $('accBox').innerHTML='<div><span>'+esc(t('c.email'))+'</span><b>'+esc(me().email||'')+'</b></div><div><span>'+esc(t('se.uid'))+'</span><b>'+esc(me().uid)+'</b></div><div><span>'+esc(t('c.role'))+'</span><b>'+esc(t('role.'+role()))+'</b></div><div><span>'+esc(t('c.dept'))+'</span><b>'+esc(p.department?deptName(p.department):t('mb.noDept'))+'</b></div>';
}
function renderProfile(){
  const u=S.users[me().uid]||prof()||{};
  const row=(k,v)=>'<div><span>'+esc(t(k))+'</span><b>'+esc(v||t('pf.notSet'))+'</b></div>';
  $('profBox').innerHTML=row('c.zh',u.zhName)+row('c.en',u.enName)+row('c.class',u.class)+row('c.no',u.classNo)+row('c.email',u.email)+row('c.dept',u.department?deptName(u.department):'')+row('c.role',t('role.'+(u.role||'member')));
}

/* ---------- UI binding ---------- */
function bindUI(){
  if(bound)return;bound=true;
  $('tabnav').addEventListener('click',e=>{const b=e.target.closest('button[data-tab]');if(b)showTab(b.dataset.tab);});
  $('calPrev').onclick=()=>{S.calM--;if(S.calM<0){S.calM=11;S.calY--;}renderSchedule();};
  $('calNext').onclick=()=>{S.calM++;if(S.calM>11){S.calM=0;S.calY++;}renderSchedule();};
  $('calToday').onclick=()=>{const n=new Date();S.calY=n.getFullYear();S.calM=n.getMonth();S.sel=today();renderSchedule();};
  $('calGrid').addEventListener('click',e=>{const c=e.target.closest('.cell');if(!c)return;S.sel=c.dataset.date;const d=new Date(S.sel+'T00:00:00');S.calY=d.getFullYear();S.calM=d.getMonth();renderSchedule();});
  $('btnAddEvent').onclick=()=>openEventModal(null);
  $('dayList').addEventListener('click',e=>{
    const b=e.target.closest('button[data-act]');if(!b)return;
    const id=b.dataset.id,act=b.dataset.act;
    if(act==='edit')openEventModal(id);
    else if(act==='del')deleteEvent(id);
    else if(act==='attend'){S.attEvent=id;S.attDept='all';showTab('attendance');}
    else if(act==='na'){S.naSel=id;showTab('na');}
  });
  $('evAll').onchange=()=>{$('evDepts').querySelectorAll('input').forEach(c=>{c.disabled=$('evAll').checked;});};
  $('evSave').onclick=saveEvent;
  $('attEvent').onchange=()=>{S.attEvent=$('attEvent').value;S.attDept='all';renderAttendance();};
  $('attDept').onchange=()=>{S.attDept=$('attDept').value;renderAttendance();};
  $('rosterBody').addEventListener('click',e=>{const b=e.target.closest('button[data-st]');if(b)mark(b.dataset.uid,b.dataset.st);});
  $('btnAllPresent').onclick=()=>bulk('present',false);
  $('btnAbsAll').onclick=()=>bulk('absent',true);
  $('btnCsv').onclick=exportCsv;
  $('btnNaSubmit').onclick=submitNA;
  $('naEvent').onchange=()=>{S.naSel=$('naEvent').value;};
  $('naFilter').onchange=()=>{S.naFilter=$('naFilter').value;renderNA();};
  $('naBody').addEventListener('click',e=>{
    const b=e.target.closest('button[data-act]');if(!b)return;
    const id=b.dataset.id,act=b.dataset.act;
    if(act==='withdraw'){if(confirm(t('na.withdrawQ')))R().child('na/'+id).remove().then(()=>toast(t('na.withdrawn'))).catch(fail);}
    else if(act==='approve')openReview(id,'approved');
    else if(act==='reject')openReview(id,'rejected');
    else if(act==='del'){if(confirm(t('na.delQ')))R().child('na/'+id).remove().then(()=>toast(t('c.deleted'))).catch(fail);}
  });
  $('rvConfirm').onclick=confirmReview;
  $('btnAddMember').onclick=()=>openMemberModal(null);
  $('memSearch').addEventListener('input',()=>{S.memQ=$('memSearch').value.trim();renderMembers();});
  $('memBody').addEventListener('click',e=>{
    const ed=e.target.closest('button[data-medit]'),del=e.target.closest('button[data-mdel]');
    if(ed)openMemberModal(ed.dataset.medit);else if(del)deleteMember(del.dataset.mdel);
  });
  $('mbSave').onclick=saveMember;
  $('btnAddDept').onclick=async()=>{
    const zh=$('deptZh').value.trim(),en=$('deptEn').value.trim();
    if(!zh||!en){toast(t('se.deptNeed'));return;}
    try{await R().child('settings/departments').push({zh,en});$('deptZh').value='';$('deptEn').value='';toast(t('c.saved'));}catch(x){fail(x);}
  };
  $('deptList').addEventListener('click',e=>{
    const b=e.target.closest('button[data-ddel]');if(!b)return;
    if(confirm(t('se.deptDelQ')))R().child('settings/departments/'+b.dataset.ddel).remove().then(()=>toast(t('c.deleted'))).catch(fail);
  });
  $('btnBackup').onclick=()=>{R().once('value').then(s=>{dl(new Blob([JSON.stringify(s.val(),null,2)],{type:'application/json'}),'drama-backup-'+today()+'.json');toast(t('se.backupOk'));}).catch(fail);};
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-close]')){closeModals();return;}
    if(e.target.classList&&e.target.classList.contains('scrim'))closeModals();
  });
  document.addEventListener('langchange',()=>{
    if(role()==='head')$('attHeadNote').textContent=t('at.headNote',{dept:deptName(prof().department)});
    refresh();
  });
  document.addEventListener('auth-ready',()=>{S.ready=true;attach();applyRoleUI();});
  document.addEventListener('auth-profile',()=>{applyRoleUI();});
  document.addEventListener('auth-signed-out',()=>{detach();closeModals();});
}

/* ---------- boot ---------- */
setInterval(()=>{const el=$('clock');if(el)el.textContent=new Date().toLocaleTimeString('en-GB');},1000);
Auth.start(()=>{
  const n=new Date();S.calY=n.getFullYear();S.calM=n.getMonth();S.sel=today();
  bindUI();S.ready=true;attach();applyRoleUI();
});
})();
