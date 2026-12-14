/* nyala-hafalan-ayat.js — Hafalan per ayat + Murojaah terjadwal (spaced repetition).
   Menempel ke quran.html tanpa mengubah file lama. Bilingual ID/EN, offline, lokal. */
(function(){
'use strict';
if(window.__nyalaAyahHaf)return;
window.__nyalaAyahHaf=true;

var KEY='nyala_v1';
var INTERVALS=[1,3,7,14,30,60];
var META_N=[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,6];
var NAMES=["Al-Faatihah","Al-Baqarah","Aali Imraan","An-Nisaa","Al-Maa-idah","Al-An-aam","Al-A-raaf","Al-Anfaal","At-Tawbah","Yuunus","Huud","Yuusuf","Ar-Ra-d","Ibraahiim","Al-Hijr","An-Nahl","Al-Israa","Al-Kahf","Maryam","Taa Haa","Al-Anbiyaa","Al-Hajj","Al-Mu-minuun","An-Nuur","Al-Furqaan","Asy-Syu-araa","An-Naml","Al-Qashash","Al-Ankabuut","Ar-Ruum","Luqman","As-Sajdah","Al-Ahzaab","Saba","Faathir","Yaa Siin","Ash-Shaaffaat","Shaad","Az-Zumar","Ghaafir","Fushshilat","Asy-Syuura","Az-Zukhruf","Ad-Dukhaan","Al-Jaatsiyah","Al-Ahqaaf","Muhammad","Al-Fath","Al-Hujuraat","Qaaf","Adz-Dzaariyaat","Ath-Thuur","An-Najm","Al-Qamar","Ar-Rahmaan","Al-Waaqi-ah","Al-Hadiid","Al-Mujaadilah","Al-Hasyr","Al-Mumtahanah","Ash-Shaff","Al-Jumu-ah","Al-Munaafiquun","At-Taghaabun","Ath-Thalaaq","At-Tahriim","Al-Mulk","Al-Qalam","Al-Haaqqah","Al-Ma-aarij","Nuuh","Al-Jinn","Al-Muzzammil","Al-Muddatstsir","Al-Qiyaamah","Al-Insaan","Al-Mursalaat","An-Naba","An-Naazi-aat","Abasa","At-Takwiir","Al-Infithaar","Al-Muthaffifiin","Al-Insyiqaaq","Al-Buruuj","Ath-Thaariq","Al-A-laa","Al-Ghaasyiyah","Al-Fajr","Al-Balad","Asy-Syams","Al-Lail","Adh-Dhuhaa","Al-Insyiraah","At-Tiin","Al-Alaq","Al-Qadr","Al-Bayyinah","Az-Zalzalah","Al-Aadiyaat","Al-Qaari-ah","At-Takaatsur","Al-Ashr","Al-Humazah","Al-Fiil","Quraisy","Al-Maa-uun","Al-Kautsar","Al-Kaafiruun","An-Nashr","Al-Lahab","Al-Ikhlaash","Al-Falaq","An-Naas"];

function $(id){return document.getElementById(id);}
function load(){try{var s=JSON.parse(localStorage.getItem(KEY));return (s&&typeof s==='object')?s:{};}catch(e){return {};}}
function write(mut){try{var s=load();if(!s.quran||typeof s.quran!=='object')s.quran={};mut(s);localStorage.setItem(KEY,JSON.stringify(s));}catch(e){}}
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

function toast(m,g){
  var b=$('toasts');if(!b)return;
  var t=document.createElement('div');t.className='toast'+(g?' gold':'');t.textContent=m;
  b.appendChild(t);while(b.children.length>3)b.removeChild(b.firstChild);
  setTimeout(function(){t.classList.add('go');setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},320);},3000);
}
function xp(n){write(function(s){s.xp=(s.xp||0)+n;});var c=$('qXP');if(c)c.textContent=load().xp+' XP';}

/* ---------- versi & sinkronisasi ---------- */
var ver=0,lastVer=-1;
function bump(){ver++;}

/* ---------- gaya ---------- */
var css=document.createElement('style');
css.textContent=''
+'.ayah-haf{margin-left:6px;border-radius:999px;padding:3px 10px;font-size:.66rem;font-weight:800;cursor:pointer;border:1px dashed rgba(212,165,165,.45);background:transparent;color:#8a6f74;transition:.18s;white-space:nowrap}'
+'.ayah-haf.st1{border:1px solid #d4a5a5;color:#e8c4c8;background:rgba(212,165,165,.12)}'
+'.ayah-haf.st2{border:1px solid #e5c786;color:#241a0c;background:linear-gradient(120deg,#e5c786,#c9a35c)}'
+'.ayah-haf:hover{transform:translateY(-1px)}'
+'.haf-mini{display:block;height:3px;border-radius:2px;background:rgba(0,0,0,.35);margin:4px 6px 0;overflow:hidden}'
+'.haf-mini i{display:block;height:100%;background:linear-gradient(90deg,#b76e79,#e5c786);border-radius:2px}'
+'#mjPanel{margin-top:18px;border-top:1px dashed rgba(212,165,165,.34);padding-top:14px}'
+'#mjPanel h4{font-family:"Bricolage Grotesque",sans-serif;font-size:.95rem;color:#e8c4c8;margin:0 0 4px}'
+'#mjPanel .mj-sub{font-size:.76rem;color:#8a6f74;font-weight:600;margin:0 0 10px}'
+'.mj-chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}'
+'.mj-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(229,199,134,.4);background:rgba(229,199,134,.07);color:#e5c786;border-radius:999px;padding:7px 12px;font-size:.74rem;font-weight:800;cursor:pointer;transition:.18s}'
+'.mj-chip:hover{transform:translateY(-2px);background:rgba(229,199,134,.14)}'
+'.mj-chip .mj-ok{border:none;background:rgba(229,199,134,.18);color:#e5c786;border-radius:999px;width:20px;height:20px;line-height:1;cursor:pointer;font-size:.7rem}'
+'.mj-chip.late{border-color:#b76e79;color:#e8c4c8;background:rgba(183,110,121,.12)}'
+'.mj-empty{font-size:.78rem;color:#8a6f74;font-weight:600;padding:6px 0}'
+'.mj-hist{margin-top:10px;font-size:.72rem;color:#8a6f74;font-weight:600;display:flex;flex-direction:column;gap:3px}'
+'.mj-hist b{color:#c9aeb2}'
+'#mjNow{margin-top:4px}';
document.head.appendChild(css);

/* ---------- label status ---------- */
function stLabel(v){
  if(v===2)return L('Hafal','Memorized');
  if(v===1)return L('Proses','Learning');
  return L('Belum','Not yet');
}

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
  b.className='ayah-haf';b.type='button';
  b.title=L('Tap untuk ubah status hafalan ayat ini','Tap to cycle memorization status of this ayah');
  b.addEventListener('click',function(ev){
    ev.stopPropagation();
    cycleAyah(s,a);
  });
  top.appendChild(b);
  paintChip(b,st(s,a));
}
function paintChip(b,v){
  b.className='ayah-haf st'+v;
  b.textContent=(v===2?'★ ':v===1?'◐ ':'○ ')+stLabel(v);
}
function cycleAyah(s,a){
  var old=st(s,a),nx=(old+1)%3;
  write(function(stt){stt.quran.ayah[key(s,a)]=nx;});
  if(nx===2&&old!==2){xp(2);toast('+2 XP · '+L('Ayat','Ayah')+' '+s+':'+a+' '+L('hafal!','memorized!')+' 🌱');}
  var total=META_N[s-1],hc=hafalCount(s);
  if(hc===total){
    var was=q().hafal[s]||0;
    if(was!==2){write(function(stt){stt.quran.hafal[s]=2;});xp(25);toast('+25 XP · '+NAMES[s-1]+' '+L('HAFAL penuh!','fully MEMORIZED!')+' 🏆');}
  }else{
    var cur=q().hafal[s]||0;
    if(cur===2&&hc<total){write(function(stt){stt.quran.hafal[s]=1;});}
    else if(cur===0&&hc>0){write(function(stt){stt.quran.hafal[s]=1;});}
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
  var cells=g.children;
  for(var i=0;i<cells.length;i++){
    var c=cells[i],s=i+1;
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

/* ---------- murojaah ---------- */
function dueList(){
  var qq=q(),out=[],t=today();
  for(var s=1;s<=114;s++){
    var mem=(qq.hafal[s]===2)||anyAyah(s);
    if(!mem)continue;
    var r=qq.rev[s];
    var stage=r?Math.min(r.stage||0,INTERVALS.length-1):0;
    var due=r?addDays(r.last,INTERVALS[stage]):t;
    if(dayDiff(due,t)>=0)out.push({s:s,due:due,late:dayDiff(due,t)});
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
  xp(10);
  toast('+10 XP · '+L('Murojaah','Review')+' '+NAMES[s-1]+' '+L('tercatat!','logged!')+' 🌹');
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
  var h='<h4>🔁 '+L('Murojaah Terjadwal','Scheduled Review')+'</h4>'
    +'<p class="mj-sub">'+L('Surah hafalan yang jatuh tempo untuk diulang. Jeda pengulangan makin panjang tiap kali selesai (1→3→7→14→30→60 hari).','Memorized surahs due for repetition. Intervals grow after each completed review (1→3→7→14→30→60 days).')+'</p>';
  if(!due.length){
    h+='<div class="mj-empty">'+L('Belum ada yang jatuh tempo. Tandai ayat atau surah hafal dulu, lalu murojaah akan terjadwal otomatis.','Nothing due yet. Mark ayahs or surahs as memorized and reviews will schedule themselves.')+'</div>';
  }else{
    h+='<div class="mj-chips">';
    for(var i=0;i<due.length&&i<12;i++){
      var d=due[i];
      var lbl=d.late>0?(L('telat ','overdue ')+d.late+'h'):L('hari ini','today');
      h+='<span class="mj-chip'+(d.late>0?' late':'')+'" data-s="'+d.s+'">▶ '+d.s+'. '+NAMES[d.s-1]+' · '+lbl
        +'<button class="mj-ok" data-ok="'+d.s+'" title="'+L('Tandai murojaah selesai tanpa audio','Mark review done without audio')+'">✓</button></span>';
    }
    h+='</div>';
    h+='<button class="btn hot" id="mjNow">▶ '+L('Murojaah sekarang','Review now')+'</button>';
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
    (function(b){
      b.addEventListener('click',function(e){e.stopPropagation();recordReview(+b.getAttribute('data-ok'));});
    })(oks[m]);
  }
  var now=$('mjNow');
  if(now)now.addEventListener('click',function(){var d=dueList();if(d.length)startMurojaah(d[0].s);});
}

function syncAll(){syncChips();syncGrid();syncInfo();renderMJ();}

/* ---------- pengamat ---------- */
function watch(){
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
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch);
else watch();
})();
