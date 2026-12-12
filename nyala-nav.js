/* nyala-nav.js v2 — "Tombol Nyala": bottom nav ber-ikon brand + flame FAB speed-dial */
(function(){
'use strict';
function lang(){try{return localStorage.getItem('nyala_lang')==='en'?'en':'id';}catch(e){return 'id';}}
function track(n){try{if(window.NYALA_TRACK_FEATURE)window.NYALA_TRACK_FEATURE(n);}catch(e){}}
var LBL={
  hari:{id:'Hari Ini',en:'Today'},
  tugas:{id:'Tugas',en:'Tasks'},
  spiritual:{id:'Spiritual',en:'Spiritual'},
  progres:{id:'Progres',en:'Progress'},
  fab:{id:'Gas!',en:'Go!'}
};
var SVG={
  hari:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18h16"/><path d="M7.5 18a4.5 4.5 0 0 1 9 0"/><path d="M12 5.5v3"/><path d="M6 9l1.8 1.8"/><path d="M18 9l-1.8 1.8"/></svg>',
  tugas:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="m9 12.2 2.2 2.2 4.3-4.6"/></svg>',
  spiritual:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15.8 4.2a8 8 0 1 0 4 10.9 6.6 6.6 0 0 1-4-10.9Z"/><path d="m17.6 8.2.55 1.25 1.25.55-1.25.55-.55 1.25-.55-1.25-1.25-.55 1.25-.55Z"/></svg>',
  progres:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20v-7.5"/><path d="M12 12.5C12 9 9.6 6.6 6.2 6.6c0 3.4 2.4 5.9 5.8 5.9Z"/><path d="M12 10.2c0-2.9 2.1-4.8 5.3-4.8 0 2.9-2.1 4.8-5.3 4.8Z"/><path d="M8.5 20h7"/></svg>',
  flame:'<svg viewBox="0 0 24 24"><path fill="url(#nyalaNavGrad)" d="M12 22c-4.1 0-7-2.9-7-6.6 0-2.6 1.4-4.2 2.7-5.8.4 1.3 1 1.9 1.9 2.2-1-2.5-.3-5.8 2.2-9.2.7 2.9 2.2 4.2 3.2 6 .6-.9.7-1.8.6-2.7 1.8 2.2 2.4 5 2.4 7.5 0 3.7-2.9 6.6-6 6.6Z"/></svg>'
};
var DIAL=[
  {k:'gas',ic:'⚡',t:{id:'Gas 2 Menit',en:'2-Minute Spark'}},
  {k:'f25',ic:'🍅',t:{id:'Fokus 25',en:'Focus 25'}},
  {k:'d50',ic:'🔥',t:{id:'Deep 50',en:'Deep 50'}},
  {k:'adzan',ic:'🕌',t:{id:'Fokus Sampai Adzan',en:'Focus Until Adhan'}},
  {k:'open',ic:'⏱️',t:{id:'Buka Timer',en:'Open Timer'}}
];
var ORDER=['hari','tugas','fab','spiritual','progres'];
var GROUP_FIRST={hari:'hari',tugas:'tugas',spiritual:'spiritual',progres:'kebun'};
var SECTION_GROUP={hari:'hari',kebiasaan:'hari',tugas:'tugas',roda:'tugas',fokus:'fab',spiritual:'spiritual',kebun:'progres',laporan:'progres'};
var bar=null,tabs={},fab=null,dial=null,scrim=null,suppress=0,dialOpen=false;
function headerH(){var h=document.querySelector('header.top');return h?h.offsetHeight:0;}
function playerH(){var p=document.getElementById('nyalaPlayer');return p&&!p.hidden?p.offsetHeight:0;}
function placeBar(){if(bar)bar.style.bottom=playerH()+'px';if(dialOpen)placeDial();}
function placeDial(){if(dial)dial.style.bottom=(playerH()+92)+'px';}
function setActive(g){
  ORDER.forEach(function(k){
    var b=tabs[k];if(!b)return;
    var on=(k===g);
    b.classList.toggle('on',on);
    if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  });
  if(fab)fab.classList.toggle('glow',g==='fab');
}
function paintLang(){
  ORDER.forEach(function(k){
    var b=tabs[k];if(!b)return;
    var nl=b.querySelector('.nl');if(nl)nl.textContent=LBL[k][lang()]||LBL[k].id;
  });
  if(dial)dial.querySelectorAll('.ndial').forEach(function(btn){
    var d=null;DIAL.forEach(function(x){if(x.k===btn.dataset.k)d=x;});
    if(d){var s=btn.querySelector('span');if(s)s.textContent=d.t[lang()]||d.t.id;}
  });
  var pd=document.getElementById('nyalaPillDzikir'),pq=document.getElementById('nyalaPillQuran');
  if(pd)pd.textContent=lang()==='en'?'📿 Dhikr':'📿 Dzikir';
  if(pq)pq.textContent='🕌 Qur\'an';
}
function scrollToSec(id){
  var el=document.getElementById(id);if(!el)return;
  var y=el.getBoundingClientRect().top+window.scrollY-(headerH()+10);
  window.scrollTo({top:Math.max(0,y),behavior:'smooth'});
}
function goTo(g){
  suppress=Date.now()+700;
  setActive(g);
  scrollToSec(GROUP_FIRST[g]);
  track('nav_'+g);
}
function closeDial(){dialOpen=false;if(dial)dial.classList.remove('open');if(scrim)scrim.classList.remove('open');if(fab)fab.setAttribute('aria-expanded','false');}
function openDial(){dialOpen=true;if(dial)dial.classList.add('open');if(scrim)scrim.classList.add('open');if(fab)fab.setAttribute('aria-expanded','true');placeDial();}
function chipStart(m){
  var c=document.querySelector('.mode-chip[data-mode="'+m+'"]');if(c)c.click();
  var s=document.getElementById('startBtn');
  if(s&&s.textContent.indexOf('▶')===0)s.click();
}
function dialAction(k){
  closeDial();
  track('nav_fab_'+k);
  if(k==='gas'){var q=document.getElementById('qaGas');if(q)q.click();}
  else if(k==='f25'){chipStart('fokus');}
  else if(k==='d50'){chipStart('deep50');}
  else if(k==='adzan'){var a=document.getElementById('adhanBtn');if(a)a.click();}
  else if(k==='open'){suppress=Date.now()+700;setActive('fab');scrollToSec('fokus');}
}
function buildBar(){
  var defs=document.createElement('div');
  defs.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
  defs.innerHTML='<svg aria-hidden="true"><defs><linearGradient id="nyalaNavGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7e7b6"/><stop offset=".5" stop-color="#e5c786"/><stop offset="1" stop-color="#b76e79"/></linearGradient></defs></svg>';
  document.body.appendChild(defs);

  scrim=document.createElement('div');scrim.id='nyalaScrim';
  scrim.addEventListener('click',closeDial);
  document.body.appendChild(scrim);

  dial=document.createElement('div');dial.id='nyalaDial';
  DIAL.slice().reverse().forEach(function(d,i){
    var b=document.createElement('button');
    b.type='button';b.className='ndial';b.dataset.k=d.k;
    b.style.transitionDelay=(i*0.03)+'s';
    var ic=document.createElement('i');ic.textContent=d.ic;ic.setAttribute('aria-hidden','true');
    var sp=document.createElement('span');sp.textContent=d.t[lang()]||d.t.id;
    b.appendChild(ic);b.appendChild(sp);
    b.addEventListener('click',function(){dialAction(d.k);});
    dial.appendChild(b);
  });
  document.body.appendChild(dial);

  bar=document.createElement('nav');
  bar.id='nyalaTabBar';
  bar.setAttribute('aria-label','Navigasi bawah');
  ORDER.forEach(function(g){
    if(g==='fab'){
      fab=document.createElement('button');
      fab.type='button';fab.id='nyalaFab';fab.className='ntab fab';
      fab.setAttribute('aria-label','Tombol Nyala: mulai fokus cepat');
      fab.setAttribute('aria-expanded','false');
      fab.innerHTML=SVG.flame+'<span class="nl">'+(LBL.fab[lang()]||LBL.fab.id)+'</span>';
      fab.addEventListener('click',function(){if(dialOpen)closeDial();else openDial();track('nav_fab_open');});
      tabs.fab=fab;bar.appendChild(fab);
      return;
    }
    var b=document.createElement('button');
    b.type='button';b.className='ntab';b.dataset.g=g;
    b.innerHTML=SVG[g]+'<span class="nl">'+(LBL[g][lang()]||LBL[g].id)+'</span><span class="dot" aria-hidden="true"></span>';
    b.addEventListener('click',function(){closeDial();goTo(g);});
    tabs[g]=b;bar.appendChild(b);
  });
  document.body.appendChild(bar);
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeDial();});
}
function buildPills(){
  var sec=document.getElementById('spiritual');
  if(!sec)return;
  var head=sec.querySelector('.sec-head');
  if(!head)return;
  var wrap=document.createElement('div');
  wrap.id='nyalaSpiritPills';
  function mk(id,href,key){
    var b=document.createElement('button');b.type='button';b.className='btn ghost small';b.id=id;
    b.addEventListener('click',function(){
      var a=document.querySelector('header.top a[href="'+href+'"]');
      if(a)a.click();
      track('nav_'+key);
    });
    return b;
  }
  wrap.appendChild(mk('nyalaPillDzikir','dzikir.html','dzikir'));
  wrap.appendChild(mk('nyalaPillQuran','quran.html','quran'));
  head.parentNode.insertBefore(wrap,head.nextSibling);
}
function spy(){
  var els=Object.keys(SECTION_GROUP).map(function(i){return document.getElementById(i);}).filter(Boolean);
  if(!els.length||!('IntersectionObserver' in window))return;
  var obs=new IntersectionObserver(function(es){
    if(Date.now()<suppress)return;
    es.forEach(function(en){
      if(en.isIntersecting){var g=SECTION_GROUP[en.target.id];if(g)setActive(g);}
    });
  },{rootMargin:'-40% 0px -55% 0px',threshold:0});
  els.forEach(function(e){obs.observe(e);});
}
function watchOverlays(){
  var o1=document.getElementById('welcomeOverlay'),o2=document.getElementById('dayOverlay');
  function upd(){
    var open=(o1&&o1.style.display==='flex')||(o2&&o2.style.display==='flex');
    if(open)closeDial();
    if(bar)bar.style.display=open?'none':'';
  }
  if(o1)new MutationObserver(upd).observe(o1,{attributes:true,attributeFilter:['style']});
  if(o2)new MutationObserver(upd).observe(o2,{attributes:true,attributeFilter:['style']});
  upd();
}
function injectCSS(){
  var s=document.createElement('style');
  s.textContent=''
   +'#nyalaTabBar{position:fixed;left:0;right:0;bottom:0;z-index:9600;display:flex;align-items:flex-end;gap:2px;background:rgba(23,19,20,.94);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border-top:1px solid rgba(212,165,165,.22);box-shadow:0 -8px 24px -14px rgba(0,0,0,.8);padding:6px 6px calc(6px + env(safe-area-inset-bottom));}'
   +'.ntab{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;border:none;background:none;color:#8a6f74;font-size:.6rem;font-weight:700;letter-spacing:.02em;padding:5px 0 3px;cursor:pointer;border-radius:12px;transition:color .2s,background .2s;}'
   +'.ntab svg{width:22px;height:22px;}'
   +'.ntab.on{color:#e8c4c8;background:rgba(212,165,165,.08);}'
   +'.ntab .dot{width:5px;height:5px;border-radius:50%;background:linear-gradient(180deg,#e5c786,#b76e79);opacity:0;transition:opacity .2s;}'
   +'.ntab.on .dot{opacity:1;animation:nvFlick 1.6s ease-in-out infinite;}'
   +'@keyframes nvFlick{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.3);opacity:.7}}'
   +'.ntab.fab{flex:0 0 auto;width:64px;margin:-26px 2px 0;padding:0 0 2px;}'
   +'#nyalaFab{position:relative;width:64px;height:64px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#2a2023,#171314 70%);border:1px solid rgba(229,199,134,.45);box-shadow:0 5px 0 #6f3f49,0 10px 24px -8px rgba(0,0,0,.7);color:#e5c786;}'
   +'#nyalaFab svg{width:30px;height:30px;filter:drop-shadow(0 0 6px rgba(229,199,134,.35));}'
   +'#nyalaFab .nl{color:#e5c786;font-size:.62rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;}'
   +'#nyalaFab.glow{box-shadow:0 5px 0 #6f3f49,0 0 22px rgba(229,199,134,.5);}'
   +'#nyalaDial{position:fixed;left:50%;transform:translateX(-50%);bottom:100px;z-index:9590;display:flex;flex-direction:column;gap:8px;align-items:stretch;width:min(240px,72vw);pointer-events:none;}'
   +'.ndial{display:flex;align-items:center;gap:10px;border:1px solid rgba(212,165,165,.3);background:rgba(30,24,26,.96);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#f2e4e6;font-size:.82rem;font-weight:700;padding:11px 14px;border-radius:999px;cursor:pointer;opacity:0;transform:translateY(10px) scale(.95);transition:opacity .22s,transform .22s;box-shadow:0 8px 20px -10px rgba(0,0,0,.7);}'
   +'.ndial i{font-style:normal;font-size:1rem;}'
   +'#nyalaDial.open{pointer-events:auto;}'
   +'#nyalaDial.open .ndial{opacity:1;transform:none;}'
   +'#nyalaScrim{position:fixed;inset:0;z-index:9580;background:rgba(14,12,13,.55);opacity:0;pointer-events:none;transition:opacity .25s;}'
   +'#nyalaScrim.open{opacity:1;pointer-events:auto;}'
   +'#nyalaSpiritPills{display:none;gap:8px;margin:0 0 12px;}'
   +'#nyalaSpiritPills .btn{flex:1;}'
   +'#nyalaNavSpacer{height:70px;}'
   +'@media (max-width:899px){header.top .links{display:none;}#nyalaSpiritPills{display:flex;}}'
   +'@media (min-width:900px){#nyalaTabBar,#nyalaDial,#nyalaScrim,#nyalaNavSpacer{display:none;}}';
  document.head.appendChild(s);
}
function boot(){
  injectCSS();
  buildBar();
  buildPills();
  var spacer=document.createElement('div');spacer.id='nyalaNavSpacer';document.body.appendChild(spacer);
  setActive('hari');
  paintLang();
  spy();
  watchOverlays();
  var p=document.getElementById('nyalaPlayer');
  if(p)new MutationObserver(function(){placeBar();}).observe(p,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('resize',placeBar);
  placeBar();
    document.addEventListener('change',function(e){if(e.target&&e.target.id==='nyalaLangSel')setTimeout(paintLang,0);},true);
  window.addEventListener('storage',function(e){if(e.key==='nyala_lang')paintLang();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
