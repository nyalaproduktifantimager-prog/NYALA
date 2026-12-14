/* nyala-hafalan-ayat.js — Hafalan per ayat + Murojaah terjadwal + Panduan in-app.
   Menempel ke quran.html tanpa mengubah file lama. Bilingual ID/EN, offline, lokal. */
(function(){
'use strict';
if(window.__nyalaAyahHaf)return;
window.__nyalaAyahHaf=true;

var KEY='nyala_v1';
var SEEN='nyala_hafalan_guide_seen';
var INTERVALS=[1,3,7,14,30,60];
var META_N=[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,6];
var NAMES=["Al-Faatihah","Al-Baqarah","Aali Imraan","An-Nisaa","Al-Maa-idah","Al-An-aam","Al-A-raaf","Al-Anfaal","At-Tawbah","Yuunus","Huud","Yuusuf","Ar-Ra-d","Ibraahiim","Al-Hijr","An-Nahl","Al-Israa","Al-Kahf","Maryam","Taa Haa","Al-Anbiyaa","Al-Hajj","Al-Mu-minuun","An-Nuur","Al-Furqaan","Asy-Syu-araa","An-Naml","Al-Qashash","Al-Ankabuut","Ar-Ruum","Luqman","As-Sajdah","Al-Ahzaab","Saba","Faathir","Yaa Siin","Ash-Shaaffaat","Shaad","Az-Zumar","Ghaafir","Fushshilat","Asy-Syuura","Az-Zukhruf","Ad-Dukhaan","Al-Jaatsiyah","Al-Ahqaaf","Muhammad","Al-Fath","Al-Hujuraat","Qaaf","Adz-Dzaariyaat","Ath-Thuur","An-Najm","Al-Qamar","Ar-Rahmaan","Al-Waaqi-ah","Al-Hadiid","Al-Mujaadilah","Al-Hasyr","Al-Mumtahanah","Ash-Shaff","Al-Jumu-ah","Al-Munaafiquun","At-Taghaabun","Ath-Thalaaq","At-Tahriim","Al-Mulk","Al-Qalam","Al-Haaqqah","Al-Ma-aarij","Nuuh","Al-Jinn","Al-Muzzammil","Al-Muddatstsir","Al-Qiyaamah","Al-Insaan","Al-Mursalaat","An-Naba","An-Naazi-aat","Abasa","At-Takwiir","Al-Infithaar","Al-Muthaffifiin","Al-Insyiqaaq","Al-Buruuj","Ath-Thaariq","Al-A-laa","Al-Ghaasyiyah","Al-Fajr","Al-Balad","Asy-Syams","Al-Lail","Adh-Dhuhaa","Al-Insyiraah","At-Tiin","Al-Alaq","Al-Qadr","Al-Bayyinah","Az-Zalzalah","Al-Aadiyaat","Al-Qaari-ah","At-Takaatsur","Al-Ashr","Al-Humazah","Al-Fiil","Quraisy","Al-Maa-uun","Al-Kautsar","Al-Kaafiruun","An-Nashr","Al-Lahab","Al-Ikhlaash","Al-Falaq","An-Naas"];

function $(id){return document.getElementById(id);}
function load(){try{var s=JSON.parse(localStorage.getItem(KEY));return (s&&typeof s==='object')?s:{};}catch(e){return {};}}
function write(mut){
  try{
    var s=load();
    if(!s.quran||typeof s.quran!=='object')s.quran={};
    if(!s.quran.ayah||typeof s.quran.ayah!=='object')s.quran.ayah={};
    if(!s.quran.hafal||typeof s.quran.hafal!=='object')s.quran.hafal={};
    if(!s.quran.rev||typeof s.quran.rev!=='object')s.quran.rev={};
    if(!Array.isArray(s.quran.revLog))s.quran.revLog=[];
    mut(s);
    localStorage.setItem(KEY,JSON.stringify(s));
  }catch(e){}
}
function q(){var s=load().quran||{};if(!s.ayah)s.ayah={};if(!s.hafal)s.hafal={};if(!s.rev)s.rev={};if(!s.revLog)s.revLog=[];return s;}
function lang(){try{return localStorage.getItem('nyala_lang')==='en'?'en':'id';}catch(e){return 'id';}}
function L(id,en){return lang()==='en'?en:id;}
function pad(n){return n<10?'0'+n:''+n;}
function today(){var d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function addDays(ds,n){var d=new Date(ds+'T00:00:00');d.setDate(d.getDate()+n);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function dayDiff(a,b){return Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/86400000);}
function key(s,a){return s+':'+a;}
function st(s,a){return q().ayah[key(s,a)]||0;}
function hafalCount(s){var m=q().ayah,n=0;for(var a=1;a<=META_N[s-1];a++){if(m[key(s,a)]===2)n++;}return n;}
function anyAyah(s){var m=q().ayah;for(var a=1;a<=META_N[s-1];a++){if(m[key(s,a)])return true;}return false;}
function say(m){var lv=$('hgLive');if(lv)lv.textContent=m;}

function toast(m,g){
  var b=$('toasts');if(!b)return;
  var t=document.createElement('div');t.className='toast'+(g?' gold':'');t.textContent=m;
  b.appendChild(t);while(b.children.length>3)b.removeChild(b.firstChild);
  setTimeout(function(){t.classList.add('go');setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},320);},3000);
}
function xp(n){write(function(s){s.xp=(s.xp||0)+n;});var c=$('qXP');if(c)c.textContent=load().xp+' XP';}
function pulse(el){if(!el)return;el.classList.remove('hg-pulse');void el.offsetWidth;el.classList.add('hg-pulse');}

var ver=0,lastVer=-1;
function bump(){ver++;}

/* ---------- gaya ---------- */
var css=document.createElement('style');
css.textContent=''
+'html{scrollbar-color:#b76e79 #171314;scrollbar-width:thin}'
+'::-webkit-scrollbar{width:9px;height:9px}'
+'::-webkit-scrollbar-track{background:#171314}'
+'::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#b76e79,#8f4f5b);border-radius:999px;border:2px solid #171314}'
+'::-webkit-scrollbar-thumb:hover{background:#d4a5a5}'
+'.ayah-haf{margin-left:6px;border-radius:999px;padding:3px 10px;font-size:.66rem;font-weight:800;cursor:pointer;border:1px dashed rgba(212,165,165,.45);background:transparent;color:#8a6f74;transition:.18s;white-space:nowrap}'
+'.ayah-haf.st1{border:1px solid #d4a5a5;color:#e8c4c8;background:rgba(212,165,165,.12)}'
+'.ayah-haf.st2{border:1px solid #e5c786;color:#241a0c;background:linear-gradient(120deg,#e5c786,#c9a35c)}'
+'.ayah-haf:hover{transform:translateY(-1px)}'
+'.ayah-haf:focus-visible{outline:2px solid #e5c786;outline-offset:2px}'
+'.hg-pulse{animation:hgPulse .45s ease}'
+'@keyframes hgPulse{0%{transform:scale(1)}35%{transform:scale(1.18)}100%{transform:scale(1)}}'
+'.haf-mini{display:block;height:3px;border-radius:2px;background:rgba(0,0,0,.35);margin:4px 6px 0;overflow:hidden}'
+'.haf-mini i{display:block;height:100%;background:linear-gradient(90deg,#b76e79,#e5c786);border-radius:2px}'
+'.mj-hintrow{display:flex;align-items:center;gap:10px;justify-content:space-between;margin:0 0 12px;padding:10px 12px;border:1px dashed rgba(229,199,134,.35);border-radius:14px;background:rgba(229,199,134,.05)}'
+'.mj-hintrow p{margin:0;font-size:.74rem;font-weight:600;color:#c9aeb2;line-height:1.5}'
+'.mj-helpbtn{flex:0 0 auto;border:1px solid rgba(229,199,134,.45);background:rgba(229,199,134,.1);color:#e5c786;border-radius:999px;padding:7px 12px;font-size:.72rem;font-weight:800;cursor:pointer;transition:.18s;white-space:nowrap}'
+'.mj-helpbtn:hover{background:rgba(229,199,134,.2);transform:translateY(-1px)}'
+'#mjPanel{margin-top:18px;border-top:1px dashed rgba(212,165,165,.34);padding-top:14px}'
+'#mjPanel .mj-head{display:flex;align-items:center;justify-content:space-between;gap:8px}'
+'#mjPanel h4{font-family:"Bricolage Grotesque",sans-serif;font-size:.95rem;color:#e8c4c8;margin:0 0 4px}'
+'#mjPanel .mj-sub{font-size:.76rem;color:#8a6f74;font-weight:600;margin:0 0 10px;line-height:1.55}'
+'.mj-chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}'
+'.mj-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(229,199,134,.4);background:rgba(229,199,134,.07);color:#e5c786;border-radius:999px;padding:7px 12px;font-size:.74rem;font-weight:800;cursor:pointer;transition:.18s}'
+'.mj-chip:hover{transform:translateY(-2px);background:rgba(229,199,134,.14)}'
+'.mj-chip .mj-ok{border:none;background:rgba(229,199,134,.18);color:#e5c786;border-radius:999px;width:20px;height:20px;line-height:1;cursor:pointer;font-size:.7rem}'
+'.mj-chip.late{border-color:#b76e79;color:#e8c4c8;background:rgba(183,110,121,.12)}'
+'.mj-chip small{font-weight:700;opacity:.75;font-size:.66rem}'
+'.mj-empty{font-size:.78rem;color:#8a6f74;font-weight:600;padding:6px 0;line-height:1.6}'
+'.mj-hist{margin-top:10px;font-size:.72rem;color:#8a6f74;font-weight:600;display:flex;flex-direction:column;gap:3px}'
+'.mj-hist b{color:#c9aeb2}'
+'#mjNow{margin-top:4px}'
+'#hgOverlay{position:fixed;inset:0;z-index:9600;display:none;align-items:center;justify-content:center;padding:18px;background:rgba(14,12,13,.86);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}'
+'.hg-card{width:100%;max-width:440px;max-height:86vh;display:flex;flex-direction:column;background:linear-gradient(160deg,#1e181a,#241c1f);border:1px solid rgba(212,165,165,.34);border-radius:20px;box-shadow:0 18px 44px -18px rgba(0,0,0,.7);overflow:hidden}'
+'.hg-top{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid rgba(212,165,165,.2)}'
+'.hg-top h3{margin:0;font-family:"Bricolage Grotesque",sans-serif;font-size:1.02rem;color:#e8c4c8}'
+'.hg-x{border:none;background:none;color:#8a6f74;font-size:1.1rem;font-weight:800;cursor:pointer;padding:4px 8px}'
+'.hg-body{padding:16px;overflow-y:auto;scrollbar-color:#b76e79 #171314;scrollbar-width:thin}'
+'.hg-body::-webkit-scrollbar{width:8px}'
+'.hg-body::-webkit-scrollbar-track{background:#171314}'
+'.hg-body::-webkit-scrollbar-thumb{background:#b76e79;border-radius:999px}'
+'.hg-body h5{margin:14px 0 6px;font-size:.82rem;color:#e5c786;font-weight:800}'
+'.hg-body h5:first-child{margin-top:0}'
+'.hg-body p{margin:0 0 8px;font-size:.78rem;line-height:1.65;color:#c9aeb2;font-weight:600}'
+'.hg-steps{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:6px 0 10px}'
+'.hg-step{border-radius:999px;padding:5px 11px;font-size:.7rem;font-weight:800}'
+'.hg-step.s0{border:1px dashed rgba(212,165,165,.45);color:#8a6f74}'
+'.hg-step.s1{border:1px solid #d4a5a5;color:#e8c4c8;background:rgba(212,165,165,.12)}'
+'.hg-step.s2{border:1px solid #e5c786;color:#241a0c;background:linear-gradient(120deg,#e5c786,#c9a35c)}'
+'.hg-arrow{color:#8a6f74;font-weight:800}'
+'.hg-ladder{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin:6px 0 10px}'
+'.hg-day{border:1px solid rgba(229,199,134,.4);background:rgba(229,199,134,.08);color:#e5c786;border-radius:10px;padding:5px 9px;font-size:.7rem;font-weight:800}'
+'.hg-note{border:1px dashed rgba(212,165,165,.3);border-radius:12px;padding:10px 12px;background:rgba(0,0,0,.22);font-size:.74rem;color:#c9aeb2;font-weight:600;line-height:1.6}'
+'.hg-foot{padding:12px 16px;border-top:1px solid rgba(212,165,165,.2)}'
+'.hg-ok{width:100%;border:none;border-radius:13px;padding:12px;font-weight:800;font-size:.88rem;background:linear-gradient(120deg,#b76e79,#9c5a66);color:#fff;box-shadow:0 4px 0 #6f3f49;cursor:pointer}'
+'.hg-ok:active{transform:translateY(2px);box-shadow:0 1px 0 #6f3f49}'
+'.hg-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}';
document.head.appendChild(css);

var live=document.createElement('div');live.id='hgLive';live.className='hg-sr';live.setAttribute('aria-live','polite');
document.body.appendChild(live);

/* ---------- label status ---------- */
function stLabel(v){
  if(v===2)return L('Hafal','Memorized');
  if(v===1)return L('Proses','Learning');
  return L('Belum','Not yet');
}
function stTitle(){return L('Tap untuk ubah: belum → proses → hafal','Tap to cycle: not yet → learning → memorized');}

/* ---------- dekorasi kartu ayat ---------- */
function decorateAyah(card){
  if(card.getAttribute('data-ayat-deco'))return;
  var badge=card.querySelector('.ayah-badge');if(!badge)return;
  var parts=(badge.textContent||'').split(':');
  var s=parseInt(parts[0],10),a=parseInt(parts[1],10);
  if(!s||!a)return;
  card.setAttribute('data-ayat-deco','1');
  card.setAttribute('data-s',s);card.setAttribute('data-a',a);
  var top=card.querySelector('.ayah-top');if(!top)return;
  var b=document.createElement('button');
  b.className='ayah-haf';b.type='button';b.title=stTitle();
  b.addEventListener('click',function(ev){ev.stopPropagation();cycleAyah(s,a,b);});
  top.appendChild(b);
  paintChip(b,st(s,a));
}
function paintChip(b,v){
  b.className='ayah-haf st'+v;
  b.title=stTitle();
  b.setAttribute('aria-label',stTitle()+'. '+L('Status sekarang: ','Current status: ')+stLabel(v));
  b.textContent=(v===2?'★ ':v===1?'◐ ':'○ ')+stLabel(v);
}
function cycleAyah(s,a,btn){
  var old=st(s,a),nx=(old+1)%3;
  write(function(stt){stt.quran.ayah[key(s,a)]=nx;});
  if(btn){paintChip(btn,nx);pulse(btn);}
  say(L('Ayat ','Ayah ')+s+':'+a+' → '+stLabel(nx));
  if(nx===2&&old!==2){xp(2);toast('+2 XP · '+L('Ayat','Ayah')+' '+s+':'+a+' '+L('hafal!','memorized!')+' 🌱',true);}
  var total=META_N[s-1],hc=hafalCount(s);
  if(hc===total){
    var was=q().hafal[s]||0;
    if(was!==2){
      write(function(stt){stt.quran.hafal[s]=2;});
      xp(25);toast('+25 XP · '+NAMES[s-1]+' '+L('HAFAL penuh!','fully MEMORIZED!')+' 🏆',true);
      var cell=($('hafGrid')||{children:[]}).children[s-1];pulse(cell);
    }
  }else{
    var cur=q().hafal[s]||0;
    if(cur===2&&hc<total)write(function(stt){stt.quran.hafal[s]=1;});
    else if(cur===0&&hc>0)write(function(stt){stt.quran.hafal[s]=1;});
  }
  bump();
}

/* ---------- sinkronisasi tampilan ---------- */
function syncChips(){
  var list=$('ayahList');if(!list)return;
  var cards=list.querySelectorAll('.ayah[data-ayat-deco]');
  for(var i=0;i<cards.length;i++){
    var c=cards[i],s=+c.getAttribute('data-s'),a=+c.getAttribute('data-a');
    var b=c.querySelector('.ayah-haf');if(b)paintChip(b,st(s,a));
  }
}
function syncGrid(){
  var g=$('hafGrid');if(!g)return;
  var qq=q(),cells=g.children;
  for(var i=0;i<cells.length;i++){
    var c=cells[i],s=i+1;
    var want='haf-cell st'+(qq.hafal[s]||0);
    if(c.className!==want&&c.className.indexOf('hg-pulse')<0)c.className=want;
    var bar=c.querySelector('.haf-mini');
    if(!bar){bar=document.createElement('span');bar.className='haf-mini';bar.innerHTML='<i></i>';c.appendChild(bar);}
    var pct=Math.round(hafalCount(s)/META_N[s-1]*100);
    bar.firstChild.style.width=pct+'%';
    c.title=NAMES[s-1]+' · '+hafalCount(s)+'/'+META_N[s-1]+' '+L('ayat hafal','ayah memorized');
  }
}
function syncInfo(){
  var info=$('surahInfo');if(!info)return;
  var sel=$('surahSelect');if(!sel)return;
  var s=parseInt(sel.value,10)||1;
  var old=info.querySelector('.meta-haf');if(old)old.remove();
  var m=document.createElement('span');m.className='meta meta-haf';
  m.textContent='· '+hafalCount(s)+'/'+META_N[s-1]+' '+L('ayat hafal','ayah memorized');
  info.appendChild(m);
}
function syncHint(){
  var h=$('mjHint');
  if(h)h.textContent=L('Tap chip di tiap ayat (○→◐→★) untuk menandai hafal per ayat; tap sel surah di grid untuk status seluruh surah. Emas = hafal.','Tap the chip on each ayah (○→◐→★) to mark per-ayah memorization; tap a grid cell for whole-surah status. Gold = memorized.');
  var hb=$('mjHelpBtn');
  if(hb)hb.textContent=L('❓ Cara pakai','❓ How it works');
}

/* ---------- murojaah ---------- */
function dueList(){
  var qq=q(),out=[],t=today();
  for(var s=1;s<=114;s++){
    var mem=(qq.hafal[s]===2)||anyAyah(s);
    if(!mem)continue;
    var r=qq.rev[s];
    var stage=r?Math.min(r.stage||0,INTERVALS.length-1):0;
    var due=r?addDays(r.last,INTERVALS[stage]):t;
    if(dayDiff(due,t)>=0)out.push({s:s,due:due,late:dayDiff(due,t),gap:INTERVALS[stage]});
  }
  out.sort(function(a,b){return a.due<b.due?-1:1;});
  return out;
}
function recordReview(s){
  write(function(stt){
    var r=stt.quran.rev[s]||{last:today(),stage:0};
    r.last=today();r.stage=Math.min((r.stage||0)+1,INTERVALS.length-1);
    stt.quran.rev[s]=r;
    stt.quran.revLog.unshift({d:today(),s:s});
    if(stt.quran.revLog.length>60)stt.quran.revLog.length=60;
  });
  var gap=INTERVALS[Math.min(q().rev[s].stage,INTERVALS.length-1)];
  xp(10);
  toast('+10 XP · '+L('Murojaah','Review')+' '+NAMES[s-1]+' '+L('tercatat! Jeda berikutnya: ','logged! Next gap: ')+gap+L(' hari.',' days.')+' 🌹',true);
  say(L('Murojaah tercatat. Jeda berikutnya ','Review logged. Next gap ')+gap+L(' hari.',' days.'));
  bump();
}
var pendingMJ=null;
function startMurojaah(s){
  var sel=$('surahSelect');if(!sel)return;
  pendingMJ=s;
  sel.value=String(s);
  sel.dispatchEvent(new Event('change'));
  var mb=$('modeBareng');if(mb)mb.click();
  setTimeout(function(){var bs=$('seqStart');if(bs)bs.click();},60);
  toast(L('Murojaah dimulai: ','Review starting: ')+NAMES[s-1]+' 🎧');
}
function renderMJ(){
  var g=$('hafGrid');if(!g)return;
  var card=g.closest('.card');if(!card)return;
  var p=$('mjPanel');
  if(!p){p=document.createElement('div');p.id='mjPanel';card.appendChild(p);}
  var due=dueList(),qq=q();
  var h='<div class="mj-head"><h4>🔁 '+L('Murojaah Terjadwal','Scheduled Review')+'</h4>'
    +'<button class="mj-helpbtn" id="mjHelp2" type="button">'+L('❓ Apa ini?','❓ What is this?')+'</button></div>'
    +'<p class="mj-sub">'+L('Murojaah = mengulang hafalan agar tidak lupa. Aplikasi menjadwalkan pengulangan otomatis: makin sering kamu selesai mengulang, makin panjang jeda ke pengulangan berikutnya (1→3→7→14→30→60 hari). Chip di bawah = surah yang sudah waktunya diulang hari ini.','Murojaah = repeating memorization so it sticks. Reviews are scheduled automatically: each completed review lengthens the gap to the next one (1→3→7→14→30→60 days). Chips below = surahs due for repetition today.')+'</p>';
  if(!due.length){
    h+='<div class="mj-empty">'+L('Belum ada yang jatuh tempo. Mulai dengan menandai ayat hafal (chip ○→◐→★) atau membuat sel surah jadi emas — jadwal murojaah akan muncul di sini otomatis.','Nothing due yet. Start by marking ayahs memorized (chip ○→◐→★) or turning a grid cell gold — the review schedule will appear here automatically.')+'</div>';
  }else{
    h+='<div class="mj-chips">';
    for(var i=0;i<due.length&&i<12;i++){
      var d=due[i];
      var lbl=d.late>0?(L('telat ','overdue ')+d.late+'h'):L('hari ini','today');
      h+='<span class="mj-chip'+(d.late>0?' late':'')+'" data-s="'+d.s+'" title="'+L('Tap untuk mulai murojaah surah ini','Tap to start reviewing this surah')+'">▶ '+d.s+'. '+NAMES[d.s-1]+' · '+lbl
        +' <small>'+L('jeda ','gap ')+d.gap+'h</small>'
        +'<button class="mj-ok" data-ok="'+d.s+'" title="'+L('Tandai murojaah selesai tanpa audio','Mark review done without audio')+'">✓</button></span>';
    }
    h+='</div>';
    h+='<button class="btn hot" id="mjNow" type="button">▶ '+L('Murojaah sekarang','Review now')+'</button>';
  }
  var log=qq.revLog||[];
  if(log.length){
    h+='<div class="mj-hist"><b>'+L('Riwayat murojaah','Review history')+'</b>';
    for(var j=0;j<Math.min(log.length,8);j++){
      h+='<span>'+log[j].d+' · '+log[j].s+'. '+NAMES[log[j].s-1]+'</span>';
    }
    h+='</div>';
  }
  p.innerHTML=h;
  var chips=p.querySelectorAll('.mj-chip');
  for(var k=0;k<chips.length;k++){
    (function(ch){
      ch.addEventListener('click',function(e){
        if(e.target.classList.contains('mj-ok'))return;
        startMurojaah(+ch.getAttribute('data-s'));
      });
    })(chips[k]);
  }
  var oks=p.querySelectorAll('.mj-ok');
  for(var m=0;m<oks.length;m++){
    (function(b){b.addEventListener('click',function(e){e.stopPropagation();recordReview(+b.getAttribute('data-ok'));});})(oks[m]);
  }
  var now=$('mjNow');
  if(now)now.addEventListener('click',function(){var d=dueList();if(d.length)startMurojaah(d[0].s);});
  var h2=$('mjHelp2');
  if(h2)h2.addEventListener('click',function(){openGuide();});
}

/* ---------- baris petunjuk + tombol bantuan ---------- */
function ensureHintRow(){
  var g=$('hafGrid');if(!g)return;
  var card=g.closest('.card');if(!card)return;
  if($('mjHintRow'))return;
  var row=document.createElement('div');row.className='mj-hintrow';row.id='mjHintRow';
  row.innerHTML='<p id="mjHint"></p><button class="mj-helpbtn" id="mjHelpBtn" type="button"></button>';
  card.insertBefore(row,card.firstChild);
  $('mjHelpBtn').addEventListener('click',function(){openGuide();});
  syncHint();
}

/* ---------- panduan in-app ---------- */
var overlay=null,guideOpen=false,lastFocus=null;
function guideHTML(){
  var ladder='';
  for(var i=0;i<INTERVALS.length;i++){
    ladder+='<span class="hg-day">'+INTERVALS[i]+L(' hari','d')+'</span>'+(i<INTERVALS.length-1?'<span class="hg-arrow">→</span>':'');
  }
  return ''
  +'<h5>🌱 '+L('Apa yang baru?','What is new?')+'</h5>'
  +'<p>'+L('Sekarang kamu bisa menandai hafalan <b>per ayat</b>, bukan hanya per surah. Dan hafalan yang sudah ditandai akan diingatkan untuk diulang (murojaah) pada jadwal yang makin renggang — teknik pengulangan berjarak agar hafalan menempel lama.','You can now mark memorization <b>per ayah</b>, not only per surah. Anything marked memorized gets scheduled for repetition (murojaah) with growing gaps — spaced repetition so it sticks long-term.')+'</p>'
  +'<h5>✍️ '+L('Cara menandai hafalan','How to mark memorization')+'</h5>'
  +'<div class="hg-steps"><span class="hg-step s0">○ '+L('Belum','Not yet')+'</span><span class="hg-arrow">→</span><span class="hg-step s1">◐ '+L('Proses','Learning')+'</span><span class="hg-arrow">→</span><span class="hg-step s2">★ '+L('Hafal','Memorized')+'</span></div>'
  +'<p>'+L('Tap chip kecil di kanan atas tiap kartu ayat: sekali = proses, dua kali = hafal (+2 XP), tiga kali = kembali ke belum. Bila <b>semua ayat</b> satu surah hafal, surah otomatis jadi emas di tracker (+25 XP). Tap sel surah di grid juga tetap bisa untuk mengubah status seluruh surah.','Tap the small chip at the top-right of each ayah card: once = learning, twice = memorized (+2 XP), third = back to not yet. When <b>every ayah</b> of a surah is memorized, the surah turns gold in the tracker automatically (+25 XP). Tapping a grid cell still works for whole-surah status.')+'</p>'
  +'<h5>🔁 '+L('Apa itu murojaah terjadwal?','What is scheduled murojaah?')+'</h5>'
  +'<p>'+L('Murojaah artinya mengulang hafalan. Setelah kamu menandai hafal, aplikasi menghitung kapan sebaiknya diulang. Setiap kali kamu selesai murojaah (lewat Baca Bareng atau tombol ✓), jeda ke pengulangan berikutnya memanjang:','Murojaah means repeating your memorization. Once marked memorized, the app computes when to repeat it. Each completed review (via Recite Along or the ✓ button) lengthens the gap to the next one:')+'</p>'
  +'<div class="hg-ladder">'+ladder+'</div>'
  +'<p>'+L('Contoh: tandai Al-Ikhlas hafal hari ini → besok muncul chip "hari ini". Tap chip itu → Baca Bareng memutar surahnya → selesai → tercatat +10 XP dan pengulangan berikutnya dijadwalkan 3 hari lagi, lalu 7, 14, 30, 60 hari. Chip yang lewat tanggal ditandai "telat N hari" warna rose.','Example: mark Al-Ikhlas memorized today → tomorrow a "today" chip appears. Tap it → Recite Along plays the surah → finish → +10 XP logged and the next review is scheduled 3 days later, then 7, 14, 30, 60. Overdue chips show "overdue Nd" in rose.')+'</p>'
  +'<h5>💾 '+L('XP & penyimpanan','XP & storage')+'</h5>'
  +'<div class="hg-note">'+L('+2 XP per ayat hafal · +25 XP per surah hafal penuh · +10 XP per murojaah selesai. Semua progres tersimpan di HP-mu (ikut cadangan data), tetap jalan offline, dan mengikuti pilihan bahasa Indonesia/English.','+2 XP per memorized ayah · +25 XP per fully memorized surah · +10 XP per completed review. All progress is stored on your phone (included in backups), works offline, and follows your Indonesian/English language choice.')+'</div>';
}
function buildOverlay(){
  if(overlay)return;
  overlay=document.createElement('div');overlay.id='hgOverlay';
  overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');
  overlay.innerHTML='<div class="hg-card"><div class="hg-top"><h3>📖 '+L('Panduan Hafalan & Murojaah','Memorization & Review Guide')+'</h3><button class="hg-x" type="button" aria-label="'+L('Tutup','Close')+'">✕</button></div><div class="hg-body" id="hgBody"></div><div class="hg-foot"><button class="hg-ok" id="hgOk" type="button">'+L('Mengerti, mulai 🌱','Got it, let us start 🌱')+'</button></div></div>';
  document.body.appendChild(overlay);
  overlay.addEventListener('click',function(e){if(e.target===overlay)closeGuide();});
  overlay.querySelector('.hg-x').addEventListener('click',closeGuide);
  $('hgOk').addEventListener('click',closeGuide);
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&guideOpen)closeGuide();});
}
function openGuide(){
  buildOverlay();
  lastFocus=document.activeElement;
  $('hgBody').innerHTML=guideHTML();
  overlay.querySelector('.hg-top h3').textContent='📖 '+L('Panduan Hafalan & Murojaah','Memorization & Review Guide');
  $('hgOk').textContent=L('Mengerti, mulai 🌱','Got it, let us start 🌱');
  overlay.style.display='flex';guideOpen=true;
  $('hgOk').focus();
}
function closeGuide(){
  if(!overlay)return;
  overlay.style.display='none';guideOpen=false;
  try{localStorage.setItem(SEEN,'1');}catch(e){}
  if(lastFocus&&lastFocus.focus)lastFocus.focus();
}

function syncAll(){syncChips();syncGrid();syncInfo();syncHint();renderMJ();if(guideOpen)$('hgBody').innerHTML=guideHTML();}

/* ---------- pengamat ---------- */
function watch(){
  ensureHintRow();
  var list=$('ayahList');
  if(list&&'MutationObserver' in window){
    new MutationObserver(function(muts){
      for(var i=0;i<muts.length;i++){
        var added=muts[i].addedNodes;
        for(var j=0;j<added.length;j++){
          var n=added[j];
          if(n.nodeType===1&&n.classList&&n.classList.contains('ayah'))decorateAyah(n);
        }
      }
      bump();
    }).observe(list,{childList:true});
    var cards=list.querySelectorAll('.ayah');
    for(var c=0;c<cards.length;c++)decorateAyah(cards[c]);
  }
  var g=$('hafGrid');
  if(g&&'MutationObserver' in window){
    new MutationObserver(function(){bump();}).observe(g,{attributes:true,attributeFilter:['class'],subtree:true,childList:true});
  }
  var tt=$('toasts');
  if(tt&&'MutationObserver' in window){
    new MutationObserver(function(muts){
      for(var i=0;i<muts.length;i++){
        var added=muts[i].addedNodes;
        for(var j=0;j<added.length;j++){
          var n=added[j];
          if(n.nodeType===1&&n.textContent&&n.textContent.indexOf("Muroja'ah selesai")>=0){
            var s=pendingMJ||parseInt(($('surahSelect')||{}).value,10)||1;
            pendingMJ=null;
            recordReview(s);
          }
        }
      }
    }).observe(tt,{childList:true});
  }
  var sel=$('surahSelect');
  if(sel)sel.addEventListener('change',function(){pendingMJ=null;bump();});
  document.addEventListener('change',function(e){
    var t=e.target;
    if(t&&t.tagName==='SELECT'&&(t.value==='id'||t.value==='en'))bump();
  },true);
  window.addEventListener('storage',function(e){if(e.key==='nyala_lang'||e.key===KEY)bump();});
  window.addEventListener('load',bump);
  setInterval(function(){if(ver!==lastVer){lastVer=ver;syncAll();}},800);
  bump();
  var seen=false;try{seen=localStorage.getItem(SEEN)==='1';}catch(e){}
  if(!seen)setTimeout(openGuide,900);
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch);
else watch();
})();
