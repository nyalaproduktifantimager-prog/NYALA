/* nyala-empathy.js — Tahap 3: Mode Pelan (Empathy Mode) + badge timer di ikon PWA */
(function(){
'use strict';
var DISMISS_KEY='nyala_empathy_dismiss';
function moodNow(){
  try{var s=JSON.parse(localStorage.getItem('nyala_v1')||'{}');return (s.today&&typeof s.today.mood==='number')?s.today.mood:-1;}catch(e){return -1;}
}
function dayKey(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function dismissedToday(){try{return localStorage.getItem(DISMISS_KEY)===dayKey();}catch(e){return false;}}
function dismissToday(){try{localStorage.setItem(DISMISS_KEY,dayKey());}catch(e){}}
var banner=null;
function removeBanner(){if(banner&&banner.parentNode)banner.parentNode.removeChild(banner);banner=null;}
function addViaDom(text){
  var inp=document.getElementById('taskInput');var btn=document.getElementById('addTaskBtn');
  if(inp&&btn){inp.value=text;btn.click();}
}
function buildBanner(){
  var card=document.createElement('div');
  card.className='card reveal in';
  card.style.cssText='margin:0 0 14px;padding:16px;border:1px dashed rgba(212,165,165,.4);background:rgba(183,110,121,.08);border-radius:16px';
  var h=document.createElement('h3');h.style.cssText='margin:0 0 6px;font-size:.95rem;color:#e8c4c8';h.textContent='🐢 Mode Pelan aktif';
  var p=document.createElement('p');p.style.cssText='margin:0 0 10px;font-size:.82rem;line-height:1.5;color:#caa0a6';p.textContent='Nggak apa-apa mulai pelan. Hari ini cukup satu langkah kecil — nggak perlu sempurna, nggak perlu banyak.';
  var row=document.createElement('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:8px';
  var gas=document.createElement('button');gas.className='btn hot small';gas.type='button';gas.textContent='⚡ Cukup 2 menit';
  gas.addEventListener('click',function(){var g=document.getElementById('qaGas');if(g)g.click();});
  row.appendChild(gas);
  ['💧 Minum segelas air','🧹 Rapikan meja 2 menit','🙆 Stretching ringan'].forEach(function(t){
    var b=document.createElement('button');b.className='btn ghost small';b.type='button';b.textContent=t;
    b.addEventListener('click',function(){addViaDom(t.replace(/^[^\s]+\s/,''));});
    row.appendChild(b);
  });
  var off=document.createElement('button');off.type='button';off.style.cssText='margin-top:10px;background:none;border:none;color:#8a6f74;font-size:.72rem;font-weight:700;text-decoration:underline;cursor:pointer';off.textContent='Sembunyikan mode pelan hari ini';
  off.addEventListener('click',function(){dismissToday();apply();});
  card.appendChild(h);card.appendChild(p);card.appendChild(row);card.appendChild(off);
  return card;
}
function apply(){
  var m=moodNow();
  var on=(m===0||m===1)&&!dismissedToday();
  document.body.classList.toggle('empathy-on',on);
  var host=document.getElementById('hari');
  if(on){
    if(!banner)banner=buildBanner();
    if(host&&banner.parentNode!==host)host.insertBefore(banner,host.firstChild);
  }else{removeBanner();}
}
function boot(){
  var st=document.createElement('style');
  st.textContent='body.empathy-on #roda,body.empathy-on #kebun{opacity:.45}body.empathy-on #roda .sec-sub,body.empathy-on #kebun .sec-sub{display:none}';
  document.head.appendChild(st);
  apply();
  document.addEventListener('click',function(e){
    var t=e.target;
    if(t&&t.closest&&t.closest('#moodRow .mood'))setTimeout(apply,0);
  },true);
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',boot);}else{boot();}
})();

/* Badge timer di ikon PWA (Chrome Android/desktop ter-install) */
(function(){
'use strict';
function paint(){
  try{
    if(!('setAppBadge' in navigator))return;
    if(/^\(/.test(document.title)){
      var m=document.title.match(/^\((\d+):/);
      navigator.setAppBadge(Math.max(1,m?parseInt(m[1],10):1));
    }else if(navigator.clearAppBadge){navigator.clearAppBadge();}
  }catch(e){}
}
var t=document.querySelector('title');
if(t&&window.MutationObserver)new MutationObserver(paint).observe(t,{childList:true,characterData:true,subtree:true});
setInterval(paint,5000);
paint();
})();
