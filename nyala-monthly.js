/* nyala-monthly.js — Tahap 6: Laporan Bulanan (100% client-side, bilingual) */
(function(){
'use strict';
function lang(){try{return localStorage.getItem('nyala_lang')==='en'?'en':'id';}catch(e){return 'id';}}
function track(n){try{if(window.NYALA_TRACK_FEATURE)window.NYALA_TRACK_FEATURE(n);}catch(e){}}
function lsGet(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
function pad2(n){return String(n).padStart(2,'0');}
function dkey(y,m,d){return y+'-'+pad2(m+1)+'-'+pad2(d);}
function todayKey(){var d=new Date();return dkey(d.getFullYear(),d.getMonth(),d.getDate());}
var MON_ID=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
var MON_EN=['January','February','March','April','May','June','July','August','September','October','November','December'];
var DOW_ID=['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
var DOW_EN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
var S={
  title:{id:'🌙 Bulan Barakahku',en:'🌙 My Blessed Month'},
  teaser:{id:'Rekap sebulan penuh — heatmap aktivitas, streak terpanjang, dan rata-rata energimu.',en:'A full-month recap — activity heatmap, longest streak, and your average energy.'},
  open:{id:'Lihat Laporan Bulan Ini',en:'View This Month\'s Report'},
  mActive:{id:'HARI AKTIF',en:'ACTIVE DAYS'},
  mTasks:{id:'TUGAS BERES',en:'TASKS DONE'},
  mFocus:{id:'MENIT FOKUS',en:'FOCUS MIN'},
  mSess:{id:'SESI FOKUS',en:'SESSIONS'},
  mHabit:{id:'HABIT TERCEKLIS',en:'HABITS CHECKED'},
  mDzikir:{id:'DZIKIR',en:'DHIKR'},
  mStreak:{id:'STREAK TERPANJANG',en:'LONGEST STREAK'},
  mSyukur:{id:'SYUKUR LENGKAP',en:'FULL GRATITUDE'},
  mEnergy:{id:'RATA-RATA ENERGI',en:'AVERAGE ENERGY'},
  mBest:{id:'HARI TERBAIK',en:'BEST DAY'},
  dl:{id:'📸 Unduh Gambar',en:'📸 Download Image'},
  sh:{id:'📤 Share ke Story',en:'📤 Share to Story'},
  none:{id:'Belum ada aktivitas tercatat bulan ini. Tidak apa-apa — bulan depan kita mulai pelan-pelan. 🌱',en:'No activity recorded this month yet. That\'s okay — next month we start slowly. 🌱'}
};
function T(k){var o=S[k];return o?(o[lang()]||o.id):k;}
function monLabel(ym){var p=ym.split('-');return (lang()==='en'?MON_EN[+p[1]-1]:MON_ID[+p[1]-1])+' '+p[0];}
function closingLine(a){
  var en=lang()==='en';
  if(a===0)return T('none');
  if(a<8)return en?'Slow embers still glow. '+a+' active days — keep the flame fed.':'Bara pelan tetap menyala. '+a+' hari aktif — jaga apinya tetap hidup.';
  if(a<16)return en?'Steady rhythm! '+a+' active days this month.':'Ritme yang stabil! '+a+' hari aktif bulan ini.';
  return en?'On fire! '+a+' active days — this month truly glowed. 🔥':'Menyala! '+a+' hari aktif — bulan ini benar-benar bercahaya. 🔥';
}
function snapshot(){
  var k=todayKey();
  var log=lsGet('nyala_daily_log_v1')||{};
  var st=lsGet('nyala_v1')||{};
  var bat=lsGet('nyala_battery_v1');
  log[k]={mood:(st.today&&typeof st.today.mood==='number')?st.today.mood:null,bat:(bat&&bat.d===k&&typeof bat.pct==='number')?bat.pct:null};
  try{localStorage.setItem('nyala_daily_log_v1',JSON.stringify(log));}catch(e){}
}
function monthKeys(){
  var st=lsGet('nyala_v1')||{},set={};
  function add(k){if(k&&/^\d{4}-\d{2}-\d{2}$/.test(k))set[k.slice(0,7)]=1;}
  Object.keys(st.tasks||{}).forEach(add);
  Object.keys((st.tasbih&&st.tasbih.log)||{}).forEach(add);
  (st.habits||[]).forEach(function(h){Object.keys(h.hist||{}).forEach(add);});
  Object.keys(st.gratitude||{}).forEach(function(k){if(k.slice(-5)!=='_done')add(k);});
  add(todayKey());
  return Object.keys(set).sort().reverse();
}
function compute(ym){
  var st=lsGet('nyala_v1')||{},log=lsGet('nyala_daily_log_v1')||{};
  var p=ym.split('-'),y=+p[0],m=+p[1]-1,dim=new Date(y,m+1,0).getDate();
  var r={days:[],active:0,tasks:0,focus:0,sess:0,habit:0,dzikir:0,syukur:0,streak:0,best:null,bestScore:0,eSum:0,eN:0};
  var cur=0;
  for(var d=1;d<=dim;d++){
    var k=dkey(y,m,d);
    var t=st.tasks[k]||{},items=Array.isArray(t.items)?t.items:[];
    var done=items.filter(function(x){return x.done;}).length;
    var sess=t.sessions||0,fm=t.focusMin||0;
    var hab=0;(st.habits||[]).forEach(function(h){if(h.hist&&h.hist[k])hab++;});
    var dz=((st.tasbih&&st.tasbih.log)||{})[k]||0;
    var g=st.gratitude?st.gratitude[k]:null;
    var gF=!!(g&&g.filter(function(s){return s&&s.trim();}).length===3);
    var sc=done*2+sess+hab+(dz>0?1:0)+(gF?1:0);
    var act=sc>0;
    cur=act?cur+1:0;
    if(cur>r.streak)r.streak=cur;
    if(act)r.active++;
    if(sc>r.bestScore){r.bestScore=sc;r.best=d;}
    r.tasks+=done;r.focus+=fm;r.sess+=sess;r.habit+=hab;r.dzikir+=dz;r.syukur+=gF?1:0;
    var lg=log[k];
    if(lg&&typeof lg.bat==='number'){r.eSum+=lg.bat;r.eN++;}
    r.days.push({d:d,score:sc});
  }
  r.energy=r.eN?Math.round(r.eSum/r.eN):null;
  return r;
}
var ov=null,sel=null,curYM=null;
function alpha(sc){return sc<=0?0.06:0.15+Math.min(sc,10)/10*0.75;}
function buildOverlay(){
  ov=document.createElement('div');ov.id='monthlyOverlay';
  ov.style.cssText='display:none;position:fixed;inset:0;z-index:9650;background:rgba(14,12,13,.9);backdrop-filter:blur(6px);align-items:center;justify-content:center;padding:20px;overflow-y:auto';
  var card=document.createElement('div');
  card.style.cssText='max-width:480px;width:100%;margin:auto;background:linear-gradient(160deg,#1e181a,#241c1f);border:1px solid rgba(212,165,165,.34);border-radius:20px;padding:20px 18px';
  var head=document.createElement('div');head.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px';
  var h=document.createElement('h3');h.id='moTitle';h.style.cssText='font-family:"Bricolage Grotesque",sans-serif;font-weight:800;font-size:1.05rem;color:#f2e4e6;margin:0';
  var x=document.createElement('button');x.type='button';x.style.cssText='border:none;background:none;color:#8a6f74;font-size:1.1rem;font-weight:800;cursor:pointer';x.textContent='✕';
  x.addEventListener('click',function(){ov.style.display='none';});
  head.appendChild(h);head.appendChild(x);
  sel=document.createElement('select');
  sel.style.cssText='width:100%;border:1px solid rgba(212,165,165,.34);border-radius:12px;padding:10px 12px;font-weight:700;background:rgba(0,0,0,.3);color:#f2e4e6;margin-bottom:14px';
  sel.addEventListener('change',function(){curYM=sel.value;render();});
  var dow=document.createElement('div');dow.id='moDow';dow.style.cssText='display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-bottom:4px';
  var heat=document.createElement('div');heat.id='moHeat';heat.style.cssText='display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-bottom:14px';
  var grid=document.createElement('div');grid.id='moStats';grid.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px';
  var extra=document.createElement('p');extra.id='moExtra';extra.style.cssText='font-size:.74rem;color:#c9aeb2;font-weight:600;line-height:1.5;margin:0 0 12px';
  var cl=document.createElement('p');cl.id='moClose';cl.style.cssText='font-family:"Caveat",cursive;font-size:1.15rem;color:#e5c786;line-height:1.4;margin:0 0 14px';
  var acts=document.createElement('div');acts.style.cssText='display:flex;gap:8px';
  var b1=document.createElement('button');b1.type='button';b1.className='btn hot small';b1.style.flex='1';b1.id='moDl';b1.addEventListener('click',download);
  var b2=document.createElement('button');b2.type='button';b2.className='btn sunny small';b2.style.flex='1';b2.id='moSh';b2.addEventListener('click',share);
  acts.appendChild(b1);acts.appendChild(b2);
  [head,sel,dow,heat,grid,extra,cl,acts].forEach(function(el){card.appendChild(el);});
  ov.appendChild(card);document.body.appendChild(ov);
}
function box(k,v){
  var b=document.createElement('div');
  b.style.cssText='border:1px solid rgba(212,165,165,.25);border-radius:12px;padding:10px 12px;background:rgba(212,165,165,.05)';
  b.innerHTML='<div style="font-size:1.15rem;font-weight:800;color:#e5c786">'+v+'</div><div style="font-size:.6rem;font-weight:700;letter-spacing:.06em;color:#c9aeb2">'+T(k)+'</div>';
  return b;
}
function render(){
  if(!ov)return;
  var r=compute(curYM);
  document.getElementById('moTitle').textContent=T('title')+' · '+monLabel(curYM);
  var dow=document.getElementById('moDow');dow.innerHTML='';
  (lang()==='en'?DOW_EN:DOW_ID).forEach(function(w){var c=document.createElement('div');c.style.cssText='text-align:center;font-size:.6rem;font-weight:700;color:#8a6f74';c.textContent=w;dow.appendChild(c);});
  var heat=document.getElementById('moHeat');heat.innerHTML='';
  var y=+curYM.split('-')[0],m=+curYM.split('-')[1]-1,off=new Date(y,m,1).getDay();
  for(var i=0;i<off;i++)heat.appendChild(document.createElement('div'));
  r.days.forEach(function(dd){
    var c=document.createElement('div');
    c.style.cssText='aspect-ratio:1;border-radius:6px;background:rgba(212,165,165,'+alpha(dd.score)+');'+(dd.d===r.best&&dd.score>0?'outline:2px solid #e5c786;':'');
    c.title=dd.d+' '+monLabel(curYM)+' · skor '+dd.score;
    heat.appendChild(c);
  });
  var grid=document.getElementById('moStats');grid.innerHTML='';
  [['mActive',r.active],['mTasks',r.tasks],['mFocus',r.focus],['mSess',r.sess],['mHabit',r.habit],['mDzikir',r.dzikir]].forEach(function(p){grid.appendChild(box(p[0],p[1]));});
  var bestTxt=r.best?(r.best+' '+(lang()==='en'?MON_EN[m]:MON_ID[m])):'—';
  document.getElementById('moExtra').textContent=T('mStreak')+': '+r.streak+' · '+T('mSyukur')+': '+r.syukur+' · '+T('mEnergy')+': '+(r.energy==null?'—':r.energy+'%')+' · '+T('mBest')+': '+bestTxt;
  document.getElementById('moClose').textContent=closingLine(r.active);
  document.getElementById('moDl').textContent=T('dl');
  document.getElementById('moSh').textContent=T('sh');
}
function open(){
  if(!ov)buildOverlay();
  var keys=monthKeys();
  sel.innerHTML='';
  keys.forEach(function(k){var o=document.createElement('option');o.value=k;o.textContent=monLabel(k);sel.appendChild(o);});
  if(!curYM||keys.indexOf(curYM)<0)curYM=keys[0];
  sel.value=curYM;
  render();
  ov.style.display='flex';
  track('report_monthly_open');
}
var MARK='M256 452C170 452 116 392 116 322C116 268 146 236 168 206C176 232 190 244 206 250C186 200 200 130 252 60C266 120 300 148 322 186C334 168 336 150 334 132C372 176 396 240 396 318C396 392 342 452 256 452Z';
function wrap(x,t,cx,cy,mw,lh){var w=t.split(' '),l='',L=[];w.forEach(function(s){var n=l?l+' '+s:s;if(x.measureText(n).width>mw&&l){L.push(l);l=s;}else l=n;});if(l)L.push(l);L.forEach(function(s,i){x.fillText(s,cx,cy+i*lh);});return L.length;}
function draw(cb){
  var r=compute(curYM),W=1080,H=1920,c=document.createElement('canvas');c.width=W;c.height=H;
  var x=c.getContext('2d');
  var g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0e0c0d');g.addColorStop(.55,'#1e181a');g.addColorStop(1,'#120f10');
  x.fillStyle=g;x.fillRect(0,0,W,H);
  x.strokeStyle='rgba(212,165,165,.45)';x.lineWidth=3;x.strokeRect(44,44,W-88,H-88);
  x.textAlign='left';
  x.fillStyle='#e5c786';x.font='800 40px "Bricolage Grotesque", sans-serif';x.fillText('NYALA ✦ ANTI MAGER',84,150);
  x.fillStyle='#f2e4e6';x.font='800 84px "Bricolage Grotesque", sans-serif';x.fillText(monLabel(curYM),84,262);
  x.fillStyle='#c9aeb2';x.font='600 34px "Plus Jakarta Sans", sans-serif';x.fillText(T('title').replace('🌙 ',''),84,324);
  var cell=116,gap=12,x0=(W-(7*cell+6*gap))/2,y0=420;
  var dw=(lang()==='en'?DOW_EN:DOW_ID);
  x.textAlign='center';x.fillStyle='#8a6f74';x.font='700 26px "Plus Jakarta Sans", sans-serif';
  for(var i=0;i<7;i++)x.fillText(dw[i],x0+i*(cell+gap)+cell/2,y0-16);
  var y=+curYM.split('-')[0],m=+curYM.split('-')[1]-1,off=new Date(y,m,1).getDay();
  r.days.forEach(function(dd,idx){
    var pos=idx+off,cx=x0+(pos%7)*(cell+gap),cy=y0+Math.floor(pos/7)*(cell+gap);
    x.fillStyle='rgba(212,165,165,'+alpha(dd.score)+')';x.fillRect(cx,cy,cell,cell);
    if(dd.d===r.best&&dd.score>0){x.strokeStyle='#e5c786';x.lineWidth=4;x.strokeRect(cx,cy,cell,cell);}
  });
  var rows=Math.ceil((r.days.length+off)/7),sy=y0+rows*(cell+gap)+40;
  [[r.active,T('mActive')],[r.tasks,T('mTasks')],[r.focus,T('mFocus')],[r.sess,T('mSess')],[r.habit,T('mHabit')],[r.dzikir,T('mDzikir')]].forEach(function(bx,i){
    var cx=84+(i%2)*468,cy=sy+Math.floor(i/2)*136;
    x.fillStyle='rgba(212,165,165,.08)';x.strokeStyle='rgba(212,165,165,.35)';x.lineWidth=2;x.fillRect(cx,cy,444,120);x.strokeRect(cx,cy,444,120);
    x.textAlign='left';
    x.fillStyle='#e5c786';x.font='800 60px "Bricolage Grotesque", sans-serif';x.fillText(String(bx[0]),cx+30,cy+74);
    x.fillStyle='#c9aeb2';x.font='700 26px "Plus Jakarta Sans", sans-serif';x.fillText(bx[1],cx+30,cy+104);
  });
  x.textAlign='center';x.fillStyle='#f0dcdd';x.font='600 46px "Caveat", cursive';
  wrap(x,closingLine(r.active),W/2,sy+3*136+40,860,60);
  x.fillStyle='#8a6f74';x.font='700 30px "Plus Jakarta Sans", sans-serif';x.fillText(location.hostname||'NYALA',W/2,1852);
  x.textAlign='left';
  cb(c);
}
function download(){
  draw(function(c){c.toBlob(function(bl){if(!bl)return;var a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download='nyala-bulanan-'+curYM+'.png';document.body.appendChild(a);a.click();document.body.removeChild(a);setTimeout(function(){URL.revokeObjectURL(a.href);},4000);track('report_monthly_download');},'image/png');});
}
function share(){
  draw(function(c){c.toBlob(function(bl){if(!bl){download();return;}try{var f=new File([bl],'nyala-bulanan.png',{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f],title:'NYALA — '+monLabel(curYM),text:'Laporan bulananku'}).catch(function(){});track('report_monthly_share');return;}}catch(e){}download();},'image/png');});
}
function buildCard(){
  var anchor=document.querySelector('#laporan .report-card');if(!anchor)return;
  var card=document.createElement('div');
  card.className='card';
  card.style.cssText='margin-top:15px;padding:16px;border:1px solid rgba(212,165,165,.25);border-radius:16px;opacity:1;transform:none';
  var h=document.createElement('h3');h.id='moCardTitle';h.style.cssText='font-size:.95rem;font-weight:800;margin:0 0 6px;color:#e8c4c8';
  var p=document.createElement('p');p.id='moCardTeaser';p.style.cssText='font-size:.8rem;color:#caa0a6;line-height:1.5;margin:0 0 12px';
  var b=document.createElement('button');b.type='button';b.className='btn hot';b.style.width='100%';b.id='moCardBtn';
  b.addEventListener('click',open);
  card.appendChild(h);card.appendChild(p);card.appendChild(b);
  anchor.parentNode.insertBefore(card,anchor.nextSibling);
  paintCard();
}
function paintCard(){
  var h=document.getElementById('moCardTitle'),p=document.getElementById('moCardTeaser'),b=document.getElementById('moCardBtn');
  if(h)h.textContent=T('title');
  if(p)p.textContent=T('teaser');
  if(b)b.textContent=T('open');
}
function monthlyReminder(){
  try{
    if(!('Notification' in window)||Notification.permission!=='granted')return;
    var now=new Date();if(now.getDate()>3)return;
    var prev=new Date(now.getFullYear(),now.getMonth()-1,1);
    var pym=prev.getFullYear()+'-'+pad2(prev.getMonth()+1);
    if(monthKeys().indexOf(pym)<0)return;
    var flag=lsGet('nyala_monthly_notif')||{},tk=todayKey().slice(0,7);
    if(flag[tk])return;
    flag[tk]=1;localStorage.setItem('nyala_monthly_notif',JSON.stringify(flag));
    var en=lang()==='en';
    var body=en?('Your '+monLabel(pym)+' report is ready 🌙 Tap to view.'):('Laporan '+monLabel(pym)+' kamu siap 🌙 Tap untuk melihat.');
    if(navigator.serviceWorker&&navigator.serviceWorker.ready){navigator.serviceWorker.ready.then(function(reg){reg.showNotification(en?'Monthly report ready 🌙':'Laporan bulanan siap 🌙',{body:body,icon:'icon.png',badge:'icon.png',tag:'nyala-monthly'});});}
    else{new Notification(en?'Monthly report ready 🌙':'Laporan bulanan siap 🌙',{body:body,icon:'icon.png'});}
  }catch(e){}
}
function boot(){
  snapshot();buildCard();monthlyReminder();
    document.addEventListener('change',function(e){if(e.target&&e.target.id==='nyalaLangSel')setTimeout(function(){paintCard();if(ov&&ov.style.display==='flex')render();},0);},true);
  window.addEventListener('storage',function(e){if(e.key==='nyala_lang'){paintCard();if(ov&&ov.style.display==='flex')render();}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
