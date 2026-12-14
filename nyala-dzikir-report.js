/* nyala-dzikir-report.js — kartu rekap kebiasaan dzikir pagi/petang di halaman utama.
   Membaca nyala_dzikir_log_v2; bilingual; offline; tanpa mengubah modul lain. */
(function(){
'use strict';
if(window.__nyalaDzReport)return;
window.__nyalaDzReport=true;
var LOG='nyala_dzikir_log_v2';
function $(id){return document.getElementById(id);}
function lang(){try{return localStorage.getItem('nyala_lang')==='en'?'en':'id';}catch(e){return 'id';}}
function L(a,b){return lang()==='en'?b:a;}
function pad(n){return n<10?'0'+n:''+n;}
function dkey(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function today(){return dkey(new Date());}
function addD(ds,n){var d=new Date(ds+'T00:00:00');d.setDate(d.getDate()+n);return dkey(d);}
function loadLog(){try{var o=JSON.parse(localStorage.getItem(LOG));return (o&&o.days)?o:{days:{}};}catch(e){return {days:{}};}}
function streak(sess){
  var days=loadLog().days,n=0,d=today();
  if(!(days[d]&&days[d][sess]&&days[d][sess].done))d=addD(d,-1);
  while(days[d]&&days[d][sess]&&days[d][sess].done){n++;d=addD(d,-1);}
  return n;
}
function month(){
  var days=loadLog().days,pref=today().slice(0,7),p=0,e=0;
  for(var k in days){if(k.indexOf(pref)===0){if(days[k].p&&days[k].p.done)p++;if(days[k].e&&days[k].e.done)e++;}}
  return {p:p,e:e};
}
var css=document.createElement('style');
css.textContent=''
+'#dzRepCard{margin-top:15px;border:1px dashed rgba(212,165,165,.3);padding:14px;border-radius:12px}'
+'#dzRepCard h3{font-size:.9rem;color:#d4a5a5;margin:0 0 8px}'
+'#dzRepCard .dzr-sub{font-size:.76rem;color:#caa0a6;font-weight:600;margin:0 0 10px;line-height:1.5}'
+'#dzRepCard .dzr-hm{display:grid;grid-template-columns:repeat(15,1fr);gap:4px;margin-bottom:10px}'
+'#dzRepCard .dzr-day{aspect-ratio:1;border-radius:5px;border:1px solid rgba(212,165,165,.16);background:rgba(0,0,0,.28);display:flex;align-items:center;justify-content:center;gap:2px}'
+'#dzRepCard .dzr-day.today{border-color:#e5c786}'
+'#dzRepCard .dzr-dot{width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,.10)}'
+'#dzRepCard .dzr-dot.p.on{background:#e5c786}'
+'#dzRepCard .dzr-dot.e.on{background:#b76e79}'
+'#dzRepCard .dzr-stats{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}'
+'#dzRepCard .dzr-stat{flex:1;min-width:80px;border:1px solid rgba(212,165,165,.16);border-radius:10px;padding:8px;background:rgba(0,0,0,.22);text-align:center}'
+'#dzRepCard .dzr-stat .v{font-size:1.05rem;font-weight:800;color:#e5c786}'
+'#dzRepCard .dzr-stat .k{font-size:.6rem;font-weight:700;color:#8a6f74;letter-spacing:.5px}'
+'#dzRepCard .dzr-leg{display:flex;gap:12px;flex-wrap:wrap;font-size:.66rem;color:#8a6f74;font-weight:700;margin-bottom:10px}'
+'#dzRepCard .dzr-leg i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px}'
+'#dzRepCard a.dzr-open{display:inline-block;border:1px solid rgba(229,199,134,.4);background:rgba(229,199,134,.08);color:#e5c786;border-radius:999px;padding:8px 14px;font-size:.74rem;font-weight:800;text-decoration:none;transition:.18s}'
+'#dzRepCard a.dzr-open:hover{background:rgba(229,199,134,.16);transform:translateY(-1px)}';
document.head.appendChild(css);

function render(){
  var host=document.querySelector('#laporan .report-card');
  if(!host)return;
  var card=$('dzRepCard');
  if(!card){
    card=document.createElement('div');card.id='dzRepCard';card.className='card reveal in';
    host.parentNode.insertBefore(card,host.nextSibling);
  }
  var ms=month(),days=loadLog().days;
  var d=new Date();
  var mName=d.toLocaleDateString(lang()==='en'?'en-GB':'id-ID',{month:'long',year:'numeric'});
  var h='<h3>📿 '+L('Kebiasaan Dzikir Pagi & Petang','Morning & Evening Dhikr Habit')+'</h3>'
    +'<p class="dzr-sub">'+mName+' · '+L('30 hari terakhir. Selesaikan satu sesi dzikir di halaman Dzikir untuk mengisi titik hari ini.','Last 30 days. Complete a dhikr session on the Dhikr page to fill today’s dots.')+'</p>'
    +'<div class="dzr-hm">';
  var start=addD(today(),-29);
  for(var i=0;i<30;i++){
    var k=addD(start,i),rec=days[k]||{};
    h+='<div class="dzr-day'+(k===today()?' today':'')+'" title="'+k+' · '+L('pagi','morning')+': '+(rec.p&&rec.p.done?'✓':'—')+' · '+L('petang','evening')+': '+(rec.e&&rec.e.done?'✓':'—')+'">'
      +'<span class="dzr-dot p'+(rec.p&&rec.p.done?' on':'')+'"></span><span class="dzr-dot e'+(rec.e&&rec.e.done?' on':'')+'"></span></div>';
  }
  h+='</div>'
    +'<div class="dzr-stats">'
    +'<div class="dzr-stat"><div class="v">'+ms.p+'</div><div class="k">'+L('PAGI BULAN INI','MORNINGS THIS MONTH')+'</div></div>'
    +'<div class="dzr-stat"><div class="v">'+ms.e+'</div><div class="k">'+L('PETANG BULAN INI','EVENINGS THIS MONTH')+'</div></div>'
    +'<div class="dzr-stat"><div class="v">'+streak('p')+'</div><div class="k">'+L('STREAK PAGI','MORNING STREAK')+'</div></div>'
    +'<div class="dzr-stat"><div class="v">'+streak('e')+'</div><div class="k">'+L('STREAK PETANG','EVENING STREAK')+'</div></div>'
    +'</div>'
    +'<div class="dzr-leg"><span><i style="background:#e5c786"></i>'+L('Pagi selesai','Morning done')+'</span><span><i style="background:#b76e79"></i>'+L('Petang selesai','Evening done')+'</span><span><i style="background:rgba(255,255,255,.10)"></i>'+L('Belum','Not yet')+'</span></div>'
    +'<a class="dzr-open" href="dzikir.html">📿 '+L('Buka Dzikir Pagi & Petang','Open Morning & Evening Dhikr')+'</a>';
  card.innerHTML=h;
  card.style.opacity='1';card.style.transform='none';card.classList.add('in');
}
function boot(){render();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
window.addEventListener('load',render);
window.addEventListener('storage',function(e){if(e.key===LOG||e.key==='nyala_lang')render();});
document.addEventListener('change',function(e){
  var t=e.target;
  if(t&&t.tagName==='SELECT'&&(t.value==='id'||t.value==='en'))setTimeout(render,60);
},true);
setInterval(function(){
  var sig=JSON.stringify(loadLog().days[today()]||{})+lang();
  if(sig!==window.__dzRepSig){window.__dzRepSig=sig;render();}
},2500);
})();
