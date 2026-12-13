/* nyala-journal.js — Tahap 7: Worksheet Jurnal Mingguan (client-side, bilingual) */
/* PATCH 7B: UI/UX rapi — satu tombol saat terlipat, semua tombol berlabel, status jujur, skip hanya saat kosong. */
(function(){
'use strict';
var KEY='nyala_journal_v1';
function lang(){try{return localStorage.getItem('nyala_lang')==='en'?'en':'id';}catch(e){return 'id';}}
function track(n){try{if(window.NYALA_TRACK_FEATURE)window.NYALA_TRACK_FEATURE(n);}catch(e){}}
function load(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch(e){return {};}}
function save(d){try{localStorage.setItem(KEY,JSON.stringify(d));}catch(e){}}
function pad2(n){return String(n).padStart(2,'0');}
function dkey(d){return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());}
function weekStart(d){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate());var off=(x.getDay()+6)%7;x.setDate(x.getDate()-off);return x;}
function weekKey(d){return dkey(weekStart(d));}
var MON_ID=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
var MON_EN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function weekLabel(k){
  var p=k.split('-');var s=new Date(+p[0],+p[1]-1,+p[2]);var e=new Date(s);e.setDate(e.getDate()+6);
  var M=(lang()==='en'?MON_EN:MON_ID);
  return s.getDate()+' '+M[s.getMonth()]+' – '+e.getDate()+' '+M[e.getMonth()]+' '+e.getFullYear();
}
var S={
  title:{id:'📓 Jurnal Mingguan',en:'📓 Weekly Journal'},
  teaser:{id:'Tiga pertanyaan singkat tiap pekan: apa yang berjalan, apa yang berat, dan satu langkah kecil minggu depan. Tersimpan di HP-mu, bisa dikirim ke mentor.',en:'Three short prompts each week: what worked, what was hard, and one small step for next week. Saved on your phone, shareable with a mentor.'},
  week:{id:'Pekan ini:',en:'This week:'},
  q1:{id:'1 · Apa yang berjalan baik pekan ini?',en:'1 · What went well this week?'},
  q2:{id:'2 · Apa yang terasa berat / menghambat?',en:'2 · What felt hard / got in the way?'},
  q3:{id:'3 · Satu langkah kecil minggu depan:',en:'3 · One small step for next week:'},
  ph1:{id:'mis. selesai 3 tugas prioritas, rutin dzikir pagi…',en:'e.g. finished 3 priority tasks, morning dhikr routine…'},
  ph2:{id:'mis. sering menunda sore, kurang tidur…',en:'e.g. procrastinated in the afternoon, poor sleep…'},
  ph3:{id:'mis. mulai hari dengan 2 menit fokus sebelum buka chat…',en:'e.g. start the day with 2 minutes of focus before opening chat…'},
  saved:{id:'✓ Tersimpan di perangkatmu',en:'✓ Saved on your device'},
  dl:{id:'📸 Unduh Gambar',en:'📸 Download Image'},
  cp:{id:'📋 Salin Teks',en:'📋 Copy Text'},
  copied:{id:'✓ Teks disalin — tempel ke chat mentor',en:'✓ Text copied — paste it to your mentor'},
  copyfail:{id:'❌ Gagal menyalin; coba unduh gambar',en:'❌ Copy failed; try downloading the image'},
  privacy:{id:'🔒 Jurnal tidak pernah dikirim ke server. Hanya kamu yang melihat, kecuali kamu membagikannya sendiri.',en:'🔒 The journal never leaves your device. Only you see it, unless you share it yourself.'},
  remind:{id:'📓 Jurnal pekan ini belum diisi. Luangkan 3 menit sebelum pekan ditutup 🤍',en:'📓 This week\'s journal is empty. Take 3 minutes before the week closes 🤍'},
  open:{id:'✍️ Isi jurnal pekan ini (±3 menit)',en:'✍️ Fill this week\'s journal (±3 min)'},
  close:{id:'🔽 Tutup',en:'🔽 Close'},
  draft:{id:'✨ Draft dari aktivitasku',en:'✨ Draft from my activity'},
  skip:{id:'😌 Lewati pekan ini',en:'😌 Skip this week'},
  skipped:{id:'Pekan ini dilewati — tidak apa-apa 🤍',en:'This week skipped — that\'s okay 🤍'},
  drafted:{id:'✓ Draft dibuat dari aktivitasmu; silakan sunting',en:'✓ Draft built from your activity; feel free to edit'},
  hasContent:{id:'Sudah ada isian pekan ini — tersimpan ✓',en:'This week already has entries — saved ✓'}
};
function T(k){var o=S[k];return o?(o[lang()]||o.id):k;}
var data=load(),cur=weekKey(new Date()),refs={},card=null,saveTimer=null;
function weeks(){
  var set={};Object.keys(data).forEach(function(k){set[k]=1;});set[cur]=1;
  return Object.keys(set).sort().reverse();
}
function entry(){return data[cur]||{a:'',b:'',c:''};}
function build(){
  var mo=document.getElementById('moCardTitle');
  var anchor=mo?mo.closest('.card'):document.querySelector('#laporan .report-card');
  if(!anchor)return;
  card=document.createElement('div');card.className='card';
  card.style.cssText='margin-top:15px;padding:16px;border:1px solid rgba(212,165,165,.25);border-radius:16px;opacity:1;transform:none';
  card.innerHTML=''
   +'<h3 id="jTitle" style="font-size:.95rem;font-weight:800;margin:0 0 6px;color:#e8c4c8"></h3>'
   +'<p id="jTeaser" style="font-size:.8rem;color:#caa0a6;line-height:1.5;margin:0 0 8px"></p>'
   +'<p id="jWeekLbl" style="font-size:.7rem;font-weight:700;color:#8a6f74;margin:0 0 10px"></p>'
   +'<button id="jToggle" type="button" class="btn hot" style="width:100%"></button>'
   +'<div id="jBody" style="display:none;margin-top:12px">'
   +'<select id="jWeek" style="width:100%;border:1px solid rgba(212,165,165,.34);border-radius:12px;padding:10px 12px;font-weight:700;background:rgba(0,0,0,.3);color:#f2e4e6;margin-bottom:12px"></select>'
   +'<label id="jL1" style="display:block;font-size:.72rem;font-weight:700;color:#c9aeb2;margin:0 0 4px"></label>'
   +'<textarea id="jA" maxlength="600" rows="3" style="width:100%;box-sizing:border-box;border:1px solid rgba(212,165,165,.34);border-radius:12px;padding:10px 12px;font-weight:600;font-size:.85rem;background:rgba(0,0,0,.3);color:#f2e4e6;resize:vertical;margin-bottom:10px"></textarea>'
   +'<label id="jL2" style="display:block;font-size:.72rem;font-weight:700;color:#c9aeb2;margin:0 0 4px"></label>'
   +'<textarea id="jB" maxlength="600" rows="3" style="width:100%;box-sizing:border-box;border:1px solid rgba(212,165,165,.34);border-radius:12px;padding:10px 12px;font-weight:600;font-size:.85rem;background:rgba(0,0,0,.3);color:#f2e4e6;resize:vertical;margin-bottom:10px"></textarea>'
   +'<label id="jL3" style="display:block;font-size:.72rem;font-weight:700;color:#c9aeb2;margin:0 0 4px"></label>'
   +'<textarea id="jC" maxlength="600" rows="2" style="width:100%;box-sizing:border-box;border:1px solid rgba(212,165,165,.34);border-radius:12px;padding:10px 12px;font-weight:600;font-size:.85rem;background:rgba(0,0,0,.3);color:#f2e4e6;resize:vertical;margin-bottom:10px"></textarea>'
   +'<p id="jStatus" style="font-size:.72rem;font-weight:700;color:#9fd09f;margin:0 0 10px;min-height:1em"></p>'
   +'<div style="display:flex;gap:8px;flex-wrap:wrap">'
   +'<button id="jDl" type="button" class="btn hot small" style="flex:1"></button>'
   +'<button id="jCp" type="button" class="btn sunny small" style="flex:1"></button>'
   +'</div>'
   +'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">'
   +'<button id="jDraft" type="button" class="btn ghost small" style="flex:1"></button>'
   +'<button id="jSkip" type="button" class="btn ghost small" style="flex:1"></button>'
   +'</div>'
   +'<p id="jPrivacy" style="font-size:.68rem;color:#8a6f74;font-weight:600;margin:10px 0 0"></p>'
   +'</div>';
  anchor.parentNode.insertBefore(card,anchor.nextSibling);
  refs={t:card.querySelector('#jTitle'),te:card.querySelector('#jTeaser'),wl:card.querySelector('#jWeekLbl'),tg:card.querySelector('#jToggle'),body:card.querySelector('#jBody'),wk:card.querySelector('#jWeek'),
    l1:card.querySelector('#jL1'),l2:card.querySelector('#jL2'),l3:card.querySelector('#jL3'),
    a:card.querySelector('#jA'),b:card.querySelector('#jB'),c:card.querySelector('#jC'),
    st:card.querySelector('#jStatus'),dl:card.querySelector('#jDl'),cp:card.querySelector('#jCp'),dr:card.querySelector('#jDraft'),sk:card.querySelector('#jSkip'),pv:card.querySelector('#jPrivacy')};
  refs.tg.addEventListener('click',function(){
    var open=refs.body.style.display==='none';
    setOpen(open);
    if(open){track('journal_open');try{refs.a.focus({preventScroll:true});}catch(e){}}
  });
  refs.wk.addEventListener('change',function(){cur=refs.wk.value;fill();});
  ['a','b','c'].forEach(function(k){
    refs[k].addEventListener('input',function(){
      if(saveTimer)clearTimeout(saveTimer);
      saveTimer=setTimeout(function(){
        var e=entry();e[k]=refs[k].value;delete e.skip;e.updated=Date.now();data[cur]=e;save(data);
        refs.st.textContent=T('saved');refs.st.style.color='#9fd09f';track('journal_save');
      },400);
    });
  });
  refs.dl.addEventListener('click',download);
  refs.cp.addEventListener('click',copy);
  refs.dr.addEventListener('click',draft);
  refs.sk.addEventListener('click',function(){
    var e=entry();
    if(e.a||e.b||e.c){refs.st.textContent=T('hasContent');refs.st.style.color='#9fd09f';return;}
    e.skip=true;e.updated=Date.now();data[cur]=e;save(data);fill();
    refs.st.textContent=T('skipped');refs.st.style.color='#c9aeb2';track('journal_skip');
  });
  paint();fill();setOpen(false);
}
function setOpen(o){
  refs.body.style.display=o?'block':'none';
  refs.tg.textContent=o?T('close'):T('open');
}
function draft(){
  var st;try{st=JSON.parse(localStorage.getItem('nyala_v1')||'null')||{};}catch(e){st={};}
  var p=cur.split('-');var s=new Date(+p[0],+p[1]-1,+p[2]);
  var done=0,fm=0,sess=0,hab=0,dz=0;
  for(var i=0;i<7;i++){
    var d=new Date(s);d.setDate(d.getDate()+i);var k=dkey(d);
    var t=st.tasks&&st.tasks[k];
    if(t&&t.items){done+=t.items.filter(function(x){return x.done;}).length;fm+=t.focusMin||0;sess+=t.sessions||0;}
    (st.habits||[]).forEach(function(h){if(h.hist&&h.hist[k])hab++;});
    dz+=((st.tasbih&&st.tasbih.log)||{})[k]||0;
  }
  var en=(lang()==='en');
  var line=en?('I completed '+done+' task(s), focused '+fm+' min across '+sess+' session(s), checked '+hab+' habit(s), and did '+dz+' dhikr this week.')
            :('Aku menyelesaikan '+done+' tugas, fokus '+fm+' menit dalam '+sess+' sesi, menceklis '+hab+' habit, dan berdzikir '+dz+' kali pekan ini.');
  var e=entry();delete e.skip;e.a=(e.a?e.a+'\n':'')+line;e.updated=Date.now();data[cur]=e;save(data);fill();
  refs.st.textContent=T('drafted');refs.st.style.color='#9fd09f';track('journal_draft');
}
function paint(){
  if(!card)return;
  refs.t.textContent=T('title');refs.te.textContent=T('teaser');
  refs.l1.textContent=T('q1');refs.l2.textContent=T('q2');refs.l3.textContent=T('q3');
  refs.a.placeholder=T('ph1');refs.b.placeholder=T('ph2');refs.c.placeholder=T('ph3');
  refs.dl.textContent=T('dl');refs.cp.textContent=T('cp');
  refs.dr.textContent=T('draft');refs.sk.textContent=T('skip');
  refs.pv.textContent=T('privacy');
  var old=cur;refs.wk.innerHTML='';
  weeks().forEach(function(k){var o=document.createElement('option');o.value=k;o.textContent=weekLabel(k);refs.wk.appendChild(o);});
  refs.wk.value=old;
  fill();
  refs.tg.textContent=(refs.body.style.display==='none')?T('open'):T('close');
}
function fill(){
  var e=entry();
  refs.a.value=e.a||'';refs.b.value=e.b||'';refs.c.value=e.c||'';
  refs.wl.textContent=T('week')+' '+weekLabel(cur);
  if(e.skip){refs.st.textContent=T('skipped');refs.st.style.color='#c9aeb2';}
  else if(e.a||e.b||e.c){refs.st.textContent=T('saved');refs.st.style.color='#9fd09f';}
  else{refs.st.textContent='';}
}
function plain(){
  var e=entry();
  return (lang()==='en'?'NYALA Weekly Journal — ':'NYALA Jurnal Mingguan — ')+weekLabel(cur)+'\n\n'
    +T('q1')+'\n'+(e.a||'—')+'\n\n'+T('q2')+'\n'+(e.b||'—')+'\n\n'+T('q3')+'\n'+(e.c||'—');
}
function copy(){
  var txt=plain();
  function ok(){refs.st.textContent=T('copied');refs.st.style.color='#9fd09f';track('journal_copy');}
  function bad(){refs.st.textContent=T('copyfail');refs.st.style.color='#e57373';}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(ok,bad);}
  else{try{var ta=document.createElement('textarea');ta.value=txt;document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);ok();}catch(e){bad();}}
}
var MARK='M256 452C170 452 116 392 116 322C116 268 146 236 168 206C176 232 190 244 206 250C186 200 200 130 252 60C266 120 300 148 322 186C334 168 336 150 334 132C372 176 396 240 396 318C396 392 342 452 256 452Z';
function wrap(x,t,cx,cy,mw,lh){var w=String(t).split(/\s+/),l='',L=[];w.forEach(function(s){var n=l?l+' '+s:s;if(x.measureText(n).width>mw&&l){L.push(l);l=s;}else l=n;});if(l)L.push(l);L.forEach(function(s,i){x.fillText(s,cx,cy+i*lh);});return L.length;}
function download(){
  var e=entry(),W=1080,H=1528,c=document.createElement('canvas');c.width=W;c.height=H;
  var x=c.getContext('2d');
  var g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0e0c0d');g.addColorStop(.55,'#1e181a');g.addColorStop(1,'#120f10');
  x.fillStyle=g;x.fillRect(0,0,W,H);
  x.strokeStyle='rgba(212,165,165,.45)';x.lineWidth=3;x.strokeRect(44,44,W-88,H-88);
  x.textAlign='left';
  x.fillStyle='#e5c786';x.font='800 40px "Bricolage Grotesque", sans-serif';x.fillText('NYALA ✦ ANTI MAGER',84,140);
  x.fillStyle='#f2e4e6';x.font='800 76px "Bricolage Grotesque", sans-serif';x.fillText(lang()==='en'?'Weekly Journal':'Jurnal Mingguan',84,240);
  x.fillStyle='#c9aeb2';x.font='600 36px "Plus Jakarta Sans", sans-serif';x.fillText(weekLabel(cur),84,300);
  var y=380;
  [[T('q1'),e.a],[T('q2'),e.b],[T('q3'),e.c]].forEach(function(bl){
    x.fillStyle='#e8c4c8';x.font='800 36px "Plus Jakarta Sans", sans-serif';x.fillText(bl[0],84,y);y+=56;
    x.fillStyle='#f0dcdd';x.font='500 34px "Plus Jakarta Sans", sans-serif';
    var n=wrap(x,bl[1]||'—',84,y,912,48);y+=n*48+50;
  });
  x.textAlign='center';x.fillStyle='#8a6f74';x.font='700 30px "Plus Jakarta Sans", sans-serif';
  x.fillText(location.hostname||'NYALA',W/2,H-90);
  x.textAlign='left';
  c.toBlob(function(bl){if(!bl)return;var a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download='nyala-jurnal-'+cur+'.png';document.body.appendChild(a);a.click();document.body.removeChild(a);setTimeout(function(){URL.revokeObjectURL(a.href);},4000);track('journal_download');},'image/png');
}
function reminder(){
  try{
    if(!('Notification' in window)||Notification.permission!=='granted')return;
    var now=new Date();
    if(now.getDay()!==5||now.getHours()<16)return;
    var e=data[cur];if(e&&(e.a||e.b||e.c||e.skip))return;
    var flag=localStorage.getItem('nyala_journal_notif');if(flag===cur)return;
    localStorage.setItem('nyala_journal_notif',cur);
    var body=T('remind');
    if(navigator.serviceWorker&&navigator.serviceWorker.ready){navigator.serviceWorker.ready.then(function(r){r.showNotification(lang()==='en'?'Weekly journal 📓':'Jurnal mingguan 📓',{body:body,icon:'icon.png',badge:'icon.png',tag:'nyala-journal'});});}
    else{new Notification(lang()==='en'?'Weekly journal 📓':'Jurnal mingguan 📓',{body:body,icon:'icon.png'});}
  }catch(e){}
}
function boot(){
  build();reminder();
  setInterval(reminder,3600000);
  document.addEventListener('change',function(ev){if(ev.target&&ev.target.id==='nyalaLangSel')setTimeout(paint,0);},true);
  window.addEventListener('storage',function(ev){if(ev.key==='nyala_lang')paint();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
