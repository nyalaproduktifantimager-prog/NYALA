/* nyala-empathy.js v3 — Spark Overlay: percik atau istirahat sengaja saat energi terendah */
(function(){
'use strict';
var SPARK_KEY='nyala_spark_v1';
var REST_KEY='nyala_rest_v1';
var BATTERY_KEY='nyala_battery_v1';
var DISMISS_KEY='nyala_empathy_dismiss';
var MOOD_PCT=[25,40,60,80,95];
function dayKey(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function dismissedToday(){try{return localStorage.getItem(DISMISS_KEY)===dayKey();}catch(e){return false;}}
function dismissToday(){try{localStorage.setItem(DISMISS_KEY,dayKey());}catch(e){}}
function rec(){try{var o=JSON.parse(localStorage.getItem(SPARK_KEY)||'null');return (o&&o.d===dayKey())?o:null;}catch(e){return null;}}
function setRec(choice){try{localStorage.setItem(SPARK_KEY,JSON.stringify({d:dayKey(),shown:true,choice:choice||null}));}catch(e){}}
function restRec(){try{var o=JSON.parse(localStorage.getItem(REST_KEY)||'null');return (o&&o.d===dayKey())?o:null;}catch(e){return null;}}
function setRest(o){try{o.d=dayKey();localStorage.setItem(REST_KEY,JSON.stringify(o));}catch(e){}}
function moodNow(){try{var s=JSON.parse(localStorage.getItem('nyala_v1')||'{}');return (s.today&&typeof s.today.mood==='number')?s.today.mood:-1;}catch(e){return -1;}}
function pctNow(){try{var o=JSON.parse(localStorage.getItem(BATTERY_KEY)||'null');return (o&&o.d===dayKey()&&typeof o.pct==='number')?o.pct:null;}catch(e){return null;}}
function curPct(){var p=pctNow();if(p!=null)return p;var m=moodNow();return (m>=0&&m<5)?MOOD_PCT[m]:null;}
function track(n){try{if(window.NYALA_TRACK_FEATURE)window.NYALA_TRACK_FEATURE(n);}catch(e){}}
function words(p){
  if(p<=20)return 'Mager itu sinyal, bukan vonis. Api kecil tetap api — kita butuh satu percikan, bukan kobaran.';
  if(p<=40)return 'Energi tipis bukan nol. Satu langkah kecil sekarang bisa narik mood naik bareng.';
  if(p<=60)return 'Ritmemu stabil. Cukup dijaga, bukan dipaksa.';
  return 'Energi kamu lagi bagus — saatnya arahin ke yang paling berarti.';
}
function triggered(){var m=moodNow();var p=pctNow();return (m===0)||(p!=null&&p<=20);}
function emojiFor(p){return p<=20?'🫠':p<=40?'😪':p<=60?'😌':p<=80?'😊':'🤩';}
var CARD_CSS='max-width:420px;width:100%;margin:auto;position:relative;background:linear-gradient(160deg,#1e181a,#241c1f);border:1px solid rgba(212,165,165,.34);border-radius:20px;padding:24px 20px;text-align:center;box-shadow:0 18px 44px -18px rgba(0,0,0,.7);';
var IN_CSS='width:100%;box-sizing:border-box;border:1px solid rgba(212,165,165,.34);border-radius:13px;padding:12px 14px;font-weight:600;background:rgba(0,0,0,.3);color:#f2e4e6;margin-top:9px;';

function ignite(){
  var g=document.getElementById('qaGas');
  if(g)g.click();
  var hb=document.getElementById('hypeBubble');
  if(hb){hb.textContent='💬 Percikan dinyalakan: 2 menit aja. Boleh berhenti setelahnya tanpa dosa — tapi biasanya malah nggak mau berhenti 😉';hb.classList.add('show');}
}

function showRestForm(card){
  card.innerHTML='';
  var h=document.createElement('h2');h.style.cssText='font-family:"Bricolage Grotesque",sans-serif;font-weight:800;font-size:1.2rem;margin:4px 0 6px;color:#f2e4e6';h.textContent='🌙 Istirahat Dulu Hari Ini';
  var p=document.createElement('p');p.style.cssText='color:#c9aeb2;font-size:.85rem;font-weight:600;line-height:1.5';p.textContent='Istirahat bukan menyerah — itu isi ulang. Ceritin sedikit biar pulihnya sengaja, bukan lolos begitu aja.';
  var i1=document.createElement('input');i1.maxLength=20;i1.placeholder='Satu kata untuk hari ini… (misal: tenang)';i1.style.cssText=IN_CSS;
  var i2=document.createElement('input');i2.maxLength=60;i2.placeholder='Apa yang mau kamu lakukan saat istirahat?';i2.style.cssText=IN_CSS;
  var i3=document.createElement('input');i3.maxLength=90;i3.placeholder='Kenapa itu penting buat kamu?';i3.style.cssText=IN_CSS;
  var save=document.createElement('button');save.style.cssText='margin-top:12px;width:100%;border:none;border-radius:13px;padding:13px;font-weight:800;background:linear-gradient(120deg,#b76e79,#9c5a66);color:#fff;box-shadow:0 4px 0 #6f3f49;cursor:pointer';save.textContent='🤍 Simpan & Peluk Hari Ini';
  save.addEventListener('click',function(){
    var w=(i1.value||'').trim(),a=(i2.value||'').trim(),y=(i3.value||'').trim();
    if(!w||!a){alert('Isi dulu satu kata dan rencana istirahatmu ya 🤍');return;}
    setRec('rest');setRest({word:w,what:a,why:y});track('spark_rest');
    showClosing(card,w,a,y);
  });
  card.appendChild(h);card.appendChild(p);card.appendChild(i1);card.appendChild(i2);card.appendChild(i3);card.appendChild(save);
}

function showClosing(card,w,a,y){
  card.innerHTML='';
  var big=document.createElement('div');big.style.cssText='font-family:"Caveat",cursive;font-size:2.4rem;color:#e5c786;margin:6px 0 2px';big.textContent='"'+w+'"';
  var p=document.createElement('p');p.style.cssText='color:#c9aeb2;font-size:.86rem;font-weight:600;line-height:1.55';
  p.textContent='Hari ini kamu pilih pulih: '+a+(y?' karena '+y:'')+'. Tersimpan aman di HP-mu. Besok kita nyala lagi — pelan tapi pasti. 🤍';
  var ok=document.createElement('button');ok.style.cssText='margin-top:14px;width:100%;border:none;border-radius:13px;padding:13px;font-weight:800;background:linear-gradient(120deg,#b76e79,#9c5a66);color:#fff;box-shadow:0 4px 0 #6f3f49;cursor:pointer';ok.textContent='Tutup & Peluk Hari Ini';
  ok.addEventListener('click',function(){closeOverlay();apply();});
  card.appendChild(big);card.appendChild(p);card.appendChild(ok);
}

function closeOverlay(){var ov=document.getElementById('sparkOverlay');if(ov&&ov.parentNode)ov.parentNode.removeChild(ov);}

function showOverlay(){
  if(document.getElementById('sparkOverlay'))return;
  var p=curPct();if(p==null)p=25;
  var ov=document.createElement('div');ov.id='sparkOverlay';
  ov.style.cssText='position:fixed;inset:0;z-index:99;background:rgba(14,12,13,.88);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:20px;overflow-y:auto';
  var card=document.createElement('div');card.style.cssText=CARD_CSS;
  var em=document.createElement('div');em.style.cssText='font-size:3.4rem;line-height:1';em.textContent=emojiFor(p);
  var track=document.createElement('div');track.style.cssText='height:10px;border-radius:999px;background:rgba(212,165,165,.15);margin:14px auto 6px;max-width:260px;overflow:hidden';
  var fill=document.createElement('div');fill.style.cssText='height:100%;width:'+Math.max(4,p)+'%;border-radius:999px;background:linear-gradient(90deg,#b76e79,#e5c786)';
  track.appendChild(fill);
  var h=document.createElement('h2');h.style.cssText='font-family:"Bricolage Grotesque",sans-serif;font-weight:800;font-size:1.3rem;margin:6px 0 4px;color:#f2e4e6';h.textContent='Energi kamu lagi di '+p+'%';
  var w=document.createElement('p');w.style.cssText='color:#c9aeb2;font-size:.87rem;font-weight:600;line-height:1.55;margin:0 0 16px';w.textContent=words(p);
  var b1=document.createElement('button');b1.style.cssText='width:100%;border:none;border-radius:13px;padding:13px;font-weight:800;background:linear-gradient(120deg,#b76e79,#9c5a66);color:#fff;box-shadow:0 4px 0 #6f3f49;cursor:pointer';b1.textContent='🔥 Percik Sekarang';
  var b2=document.createElement('button');b2.style.cssText='margin-top:9px;width:100%;border:none;border-radius:13px;padding:13px;font-weight:700;background:rgba(212,165,165,.1);border:1px solid rgba(212,165,165,.3);color:#f2e4e6;cursor:pointer';b2.textContent='🌙 Istirahat Dulu Hari Ini';
  var b3=document.createElement('button');b3.style.cssText='margin-top:10px;background:none;border:none;color:#8a6f74;font-size:.75rem;font-weight:700;text-decoration:underline;cursor:pointer';b3.textContent='Nanti dulu';
  b1.addEventListener('click',function(){setRec('continue');track('spark_continue');closeOverlay();ignite();apply();});
  b2.addEventListener('click',function(){showRestForm(card);});
  b3.addEventListener('click',function(){setRec('later');track('spark_later');closeOverlay();apply();});
  card.appendChild(em);card.appendChild(track);card.appendChild(h);card.appendChild(w);card.appendChild(b1);card.appendChild(b2);card.appendChild(b3);
  ov.appendChild(card);
  document.body.appendChild(ov);
}

var banner=null;
function removeBanner(){if(banner&&banner.parentNode)banner.parentNode.removeChild(banner);banner=null;}
function buildBanner(mode){
  var rest=restRec();
  var card=document.createElement('div');
  card.className='card reveal in';
  card.style.cssText='margin:0 0 14px;padding:16px;border:1px dashed rgba(212,165,165,.4);background:rgba(183,110,121,.08);border-radius:16px';
  var h=document.createElement('h3');h.style.cssText='margin:0 0 6px;font-size:.95rem;color:#e8c4c8';
  var p=document.createElement('p');p.style.cssText='margin:0 0 10px;font-size:.82rem;line-height:1.5;color:#caa0a6';
  if(mode==='rest'){
    h.textContent='🌙 Mode Istirahat aktif';
    p.textContent='Hari ini kamu pilih pulih dengan kata "'+(rest?rest.word:'tenang')+'". Tidak ada target — kehadiranmu sudah cukup.';
    card.appendChild(h);card.appendChild(p);
  }else{
    h.textContent='🐢 Mode Pelan aktif';
    p.textContent='Nggak apa-apa mulai pelan. Hari ini cukup satu langkah kecil — nggak perlu sempurna, nggak perlu banyak.';
    var row=document.createElement('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:8px';
    var gas=document.createElement('button');gas.className='btn hot small';gas.type='button';gas.textContent='⚡ Cukup 2 menit';
    gas.addEventListener('click',function(){var g=document.getElementById('qaGas');if(g)g.click();});
    row.appendChild(gas);
    ['💧 Minum segelas air','🧹 Rapikan meja 2 menit','🙆 Stretching ringan'].forEach(function(t){
      var b=document.createElement('button');b.className='btn ghost small';b.type='button';b.textContent=t;
      b.addEventListener('click',function(){
        var inp=document.getElementById('taskInput'),btn=document.getElementById('addTaskBtn');
        if(inp&&btn){inp.value=t.replace(/^[^\s]+\s/,'');btn.click();}
      });
      row.appendChild(b);
    });
    card.appendChild(h);card.appendChild(p);card.appendChild(row);
  }
  var off=document.createElement('button');off.type='button';off.style.cssText='margin-top:10px;background:none;border:none;color:#8a6f74;font-size:.72rem;font-weight:700;text-decoration:underline;cursor:pointer';off.textContent='Sembunyikan hari ini';
  off.addEventListener('click',function(){dismissToday();apply();});
  card.appendChild(off);
  return card;
}

function apply(){
  var r=rec(),rest=restRec();
  var mode='none';
  if(rest)mode='rest';
  else if(r&&r.choice==='continue')mode='none';
  else if(triggered()||(r&&r.choice==='later'))mode='slow';
  if(dismissedToday())mode='none';
  document.body.classList.toggle('empathy-on',mode!=='none');
  var host=document.getElementById('hari');
  if(mode==='none'){removeBanner();return;}
  if(!banner||banner.getAttribute('data-mode')!==mode){
    removeBanner();
    banner=buildBanner(mode);
    banner.setAttribute('data-mode',mode);
  }
  if(host&&banner.parentNode!==host)host.insertBefore(banner,host.firstChild);
}

function maybeShow(){
  if(rec())return;
  if(!triggered())return;
  var wel=document.getElementById('welcomeOverlay');
  if(wel&&getComputedStyle(wel).display!=='none'){setTimeout(maybeShow,1500);return;}
  setTimeout(showOverlay,600);
}

function boot(){
  var st=document.createElement('style');
  st.textContent='body.empathy-on #roda,body.empathy-on #kebun{opacity:.45}body.empathy-on #roda .sec-sub,body.empathy-on #kebun .sec-sub{display:none}';
  document.head.appendChild(st);
  apply();
  maybeShow();
  document.addEventListener('click',function(e){
    var t=e.target;
    if(t&&t.closest&&t.closest('#moodRow .mood'))setTimeout(function(){apply();maybeShow();},0);
  },true);
  window.addEventListener('nyala:battery',function(){apply();maybeShow();});
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',boot);}else{boot();}
})();
