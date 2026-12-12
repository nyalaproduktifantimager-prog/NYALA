/* nyala-empathy.js v4 — Spark Overlay bilingual: percik atau istirahat sengaja */
(function(){
'use strict';
var SPARK_KEY='nyala_spark_v1';
var REST_KEY='nyala_rest_v1';
var BATTERY_KEY='nyala_battery_v1';
var DISMISS_KEY='nyala_empathy_dismiss';
var MOOD_PCT=[25,40,60,80,95];
function lang(){try{return localStorage.getItem('nyala_lang')==='en'?'en':'id';}catch(e){return 'id';}}
var D={
  words20:{id:'Mager itu sinyal, bukan vonis. Api kecil tetap api — kita butuh satu percikan, bukan kobaran.',en:'Being lazy is a signal, not a verdict. A small flame is still a flame — we need one spark, not a blaze.'},
  words40:{id:'Energi tipis bukan nol. Satu langkah kecil sekarang bisa narik mood naik bareng.',en:'Low energy is not zero. One tiny step now can pull your mood up with it.'},
  words60:{id:'Ritmemu stabil. Cukup dijaga, bukan dipaksa.',en:'Your rhythm is steady. Keep it, don\'t force it.'},
  words100:{id:'Energi kamu lagi bagus — saatnya arahin ke yang paling berarti.',en:'Your energy is good — point it at what matters most.'},
  head:{id:'Energi kamu lagi di {p}%',en:'Your energy is at {p}%'},
  btnSpark:{id:'🔥 Percik Sekarang',en:'🔥 Spark It Now'},
  btnRest:{id:'🌙 Istirahat Dulu Hari Ini',en:'🌙 Rest For Today'},
  btnLater:{id:'Nanti dulu',en:'Maybe later'},
  hypeSpark:{id:'💬 Percikan dinyalakan: 2 menit aja. Boleh berhenti setelahnya tanpa dosa — tapi biasanya malah nggak mau berhenti 😉',en:'💬 Spark lit: just 2 minutes. You may stop guilt-free afterwards — but usually you won\'t want to 😉'},
  restHead:{id:'🌙 Istirahat Dulu Hari Ini',en:'🌙 Rest For Today'},
  restSub:{id:'Istirahat bukan menyerah — itu isi ulang. Ceritin sedikit biar pulihnya sengaja, bukan lolos begitu aja.',en:'Rest is not giving up — it\'s recharging. Tell us a little so your recovery is intentional, not just slipping away.'},
  ph1:{id:'Satu kata untuk hari ini… (misal: tenang)',en:'One word for today… (e.g.: calm)'},
  ph2:{id:'Apa yang mau kamu lakukan saat istirahat?',en:'What will you do while resting?'},
  ph3:{id:'Kenapa itu penting buat kamu?',en:'Why does that matter to you?'},
  btnSave:{id:'🤍 Simpan & Peluk Hari Ini',en:'🤍 Save & Hold Today'},
  alertFill:{id:'Isi dulu satu kata dan rencana istirahatmu ya 🤍',en:'Please fill in your one word and rest plan first 🤍'},
  closePara:{id:'Hari ini kamu pilih pulih: {what}{why}. Tersimpan aman di HP-mu. Besok kita nyala lagi — pelan tapi pasti. 🤍',en:'Today you chose to recover: {what}{why}. Saved safely on your device. Tomorrow we glow again — slowly but surely. 🤍'},
  closeBtn:{id:'Tutup & Peluk Hari Ini',en:'Close & Hold Today'},
  banRestHead:{id:'🌙 Mode Istirahat aktif',en:'🌙 Rest Mode on'},
  banRestText:{id:'Hari ini kamu pilih pulih dengan kata "{word}". Tidak ada target — kehadiranmu sudah cukup.',en:'Today you chose to recover with the word "{word}". No targets — your presence is enough.'},
  banSlowHead:{id:'🐢 Mode Pelan aktif',en:'🐢 Slow Mode on'},
  banSlowSub:{id:'Nggak apa-apa mulai pelan. Hari ini cukup satu langkah kecil — nggak perlu sempurna, nggak perlu banyak.',en:'It\'s okay to start slow. One small step is enough today — no perfection, no plenty.'},
  btnGas2:{id:'⚡ Cukup 2 menit',en:'⚡ Just 2 minutes'},
  task1:{id:'💧 Minum segelas air',en:'💧 Drink a glass of water'},
  task2:{id:'🧹 Rapikan meja 2 menit',en:'🧹 Tidy the desk for 2 minutes'},
  task3:{id:'🙆 Stretching ringan',en:'🙆 Light stretching'},
  hide:{id:'Sembunyikan hari ini',en:'Hide for today'}
};
function T(k){var o=D[k];return o?(o[lang()]||o.id):k;}
function fill(s,map){var r=s;for(var k in map){r=r.split('{'+k+'}').join(map[k]);}return r;}
function wordsKey(p){return p<=20?'words20':p<=40?'words40':p<=60?'words60':'words100';}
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
function triggered(){var m=moodNow();var p=pctNow();return (m===0)||(p!=null&&p<=20);}
function emojiFor(p){return p<=20?'🫠':p<=40?'😪':p<=60?'😌':p<=80?'😊':'🤩';}
var CARD_CSS='max-width:420px;width:100%;margin:auto;position:relative;background:linear-gradient(160deg,#1e181a,#241c1f);border:1px solid rgba(212,165,165,.34);border-radius:20px;padding:24px 20px;text-align:center;box-shadow:0 18px 44px -18px rgba(0,0,0,.7);';
var IN_CSS='width:100%;box-sizing:border-box;border:1px solid rgba(212,165,165,.34);border-radius:13px;padding:12px 14px;font-weight:600;background:rgba(0,0,0,.3);color:#f2e4e6;margin-top:9px;';
var BTN_HOT='width:100%;border:none;border-radius:13px;padding:13px;font-weight:800;background:linear-gradient(120deg,#b76e79,#9c5a66);color:#fff;box-shadow:0 4px 0 #6f3f49;cursor:pointer';
var ui={step:'main',ov:null,refs:{},data:{}};

function ignite(){
  var g=document.getElementById('qaGas');
  if(g)g.click();
  var hb=document.getElementById('hypeBubble');
  if(hb){hb.textContent=T('hypeSpark');hb.classList.add('show');}
}
function langPaintOverlay(){
  if(!ui.ov)return;
  var r=ui.refs;
  if(ui.step==='main'){
    r.h.textContent=fill(T('head'),{p:ui.data.pct});
    r.w.textContent=T(wordsKey(ui.data.pct));
    r.b1.textContent=T('btnSpark');
    r.b2.textContent=T('btnRest');
    r.b3.textContent=T('btnLater');
  }else if(ui.step==='rest'){
    r.h.textContent=T('restHead');
    r.w.textContent=T('restSub');
    r.i1.placeholder=T('ph1');r.i2.placeholder=T('ph2');r.i3.placeholder=T('ph3');
    r.save.textContent=T('btnSave');
  }else if(ui.step==='close'){
    var conn=lang()==='en'?' because ':' karena ';
    r.w.textContent=fill(T('closePara'),{what:ui.data.what,why:ui.data.whyRaw?(conn+ui.data.whyRaw):''});
    r.save.textContent=T('closeBtn');
  }
}
function closeOverlay(){var ov=document.getElementById('sparkOverlay');if(ov&&ov.parentNode)ov.parentNode.removeChild(ov);ui.ov=null;ui.refs={};}
function showClosing(card,w,a,y){
  card.innerHTML='';ui.step='close';ui.data.what=a;ui.data.whyRaw=y;
  var big=document.createElement('div');big.style.cssText='font-family:"Caveat",cursive;font-size:2.4rem;color:#e5c786;margin:6px 0 2px';big.textContent='"'+w+'"';
  var p=document.createElement('p');p.style.cssText='color:#c9aeb2;font-size:.86rem;font-weight:600;line-height:1.55';
  var ok=document.createElement('button');ok.style.cssText='margin-top:14px;'+BTN_HOT;
  ok.addEventListener('click',function(){closeOverlay();apply();});
  ui.refs={w:p,save:ok};
  card.appendChild(big);card.appendChild(p);card.appendChild(ok);
  langPaintOverlay();
}
function showRestForm(card){
  card.innerHTML='';ui.step='rest';
  var h=document.createElement('h2');h.style.cssText='font-family:"Bricolage Grotesque",sans-serif;font-weight:800;font-size:1.2rem;margin:4px 0 6px;color:#f2e4e6';
  var p=document.createElement('p');p.style.cssText='color:#c9aeb2;font-size:.85rem;font-weight:600;line-height:1.5';
  var i1=document.createElement('input');i1.maxLength=20;i1.style.cssText=IN_CSS;
  var i2=document.createElement('input');i2.maxLength=60;i2.style.cssText=IN_CSS;
  var i3=document.createElement('input');i3.maxLength=90;i3.style.cssText=IN_CSS;
  var save=document.createElement('button');save.style.cssText='margin-top:12px;'+BTN_HOT;
  save.addEventListener('click',function(){
    var w=(i1.value||'').trim(),a=(i2.value||'').trim(),y=(i3.value||'').trim();
    if(!w||!a){alert(T('alertFill'));return;}
    setRec('rest');setRest({word:w,what:a,why:y});track('spark_rest');
    showClosing(card,w,a,y);
  });
  ui.refs={h:h,w:p,i1:i1,i2:i2,i3:i3,save:save};
  card.appendChild(h);card.appendChild(p);card.appendChild(i1);card.appendChild(i2);card.appendChild(i3);card.appendChild(save);
  langPaintOverlay();
}
function showOverlay(){
  if(document.getElementById('sparkOverlay'))return;
  var p=curPct();if(p==null)p=25;
  ui.data.pct=p;ui.step='main';
  var ov=document.createElement('div');ov.id='sparkOverlay';
  ov.style.cssText='position:fixed;inset:0;z-index:99;background:rgba(14,12,13,.88);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:20px;overflow-y:auto';
  var card=document.createElement('div');card.style.cssText=CARD_CSS;
  var em=document.createElement('div');em.style.cssText='font-size:3.4rem;line-height:1';em.textContent=emojiFor(p);
  var tr=document.createElement('div');tr.style.cssText='height:10px;border-radius:999px;background:rgba(212,165,165,.15);margin:14px auto 6px;max-width:260px;overflow:hidden';
  var fl=document.createElement('div');fl.style.cssText='height:100%;width:'+Math.max(4,p)+'%;border-radius:999px;background:linear-gradient(90deg,#b76e79,#e5c786)';
  tr.appendChild(fl);
  var h=document.createElement('h2');h.style.cssText='font-family:"Bricolage Grotesque",sans-serif;font-weight:800;font-size:1.3rem;margin:6px 0 4px;color:#f2e4e6';
  var w=document.createElement('p');w.style.cssText='color:#c9aeb2;font-size:.87rem;font-weight:600;line-height:1.55;margin:0 0 16px';
  var b1=document.createElement('button');b1.style.cssText=BTN_HOT;
  var b2=document.createElement('button');b2.style.cssText='margin-top:9px;width:100%;border:none;border-radius:13px;padding:13px;font-weight:700;background:rgba(212,165,165,.1);border:1px solid rgba(212,165,165,.3);color:#f2e4e6;cursor:pointer';
  var b3=document.createElement('button');b3.style.cssText='margin-top:10px;background:none;border:none;color:#8a6f74;font-size:.75rem;font-weight:700;text-decoration:underline;cursor:pointer';
  b1.addEventListener('click',function(){setRec('continue');track('spark_continue');closeOverlay();ignite();apply();});
  b2.addEventListener('click',function(){showRestForm(card);});
  b3.addEventListener('click',function(){setRec('later');track('spark_later');closeOverlay();apply();});
  ui.refs={h:h,w:w,b1:b1,b2:b2,b3:b3};
  card.appendChild(em);card.appendChild(tr);card.appendChild(h);card.appendChild(w);card.appendChild(b1);card.appendChild(b2);card.appendChild(b3);
  ov.appendChild(card);
  document.body.appendChild(ov);
  ui.ov=ov;
  langPaintOverlay();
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
    h.textContent=T('banRestHead');
    p.textContent=fill(T('banRestText'),{word:rest?rest.word:'tenang'});
    card.appendChild(h);card.appendChild(p);
  }else{
    h.textContent=T('banSlowHead');
    p.textContent=T('banSlowSub');
    var row=document.createElement('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:8px';
    var gas=document.createElement('button');gas.className='btn hot small';gas.type='button';gas.textContent=T('btnGas2');
    gas.addEventListener('click',function(){var g=document.getElementById('qaGas');if(g)g.click();});
    row.appendChild(gas);
    ['task1','task2','task3'].forEach(function(k){
      var b=document.createElement('button');b.className='btn ghost small';b.type='button';b.textContent=T(k);
      b.addEventListener('click',function(){
        var inp=document.getElementById('taskInput'),btn=document.getElementById('addTaskBtn');
        if(inp&&btn){inp.value=T(k).replace(/^[^\s]+\s/,'');btn.click();}
      });
      row.appendChild(b);
    });
    card.appendChild(h);card.appendChild(p);card.appendChild(row);
  }
  var off=document.createElement('button');off.type='button';off.style.cssText='margin-top:10px;background:none;border:none;color:#8a6f74;font-size:.72rem;font-weight:700;text-decoration:underline;cursor:pointer';off.textContent=T('hide');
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
  if(!banner||banner.getAttribute('data-mode')!==mode||banner.getAttribute('data-lang')!==lang()){
    removeBanner();
    banner=buildBanner(mode);
    banner.setAttribute('data-mode',mode);
    banner.setAttribute('data-lang',lang());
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
    document.addEventListener('change',function(e){if(e.target&&e.target.id==='nyalaLangSel')setTimeout(function(){apply();langPaintOverlay();},0);},true);
  window.addEventListener('storage',function(e){if(e.key==='nyala_lang'){apply();langPaintOverlay();}});
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',boot);}else{boot();}
})();
