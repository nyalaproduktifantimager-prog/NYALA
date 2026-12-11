/* nyala-battery.js v2 — baterai semangat yang benar-benar mengatur perilaku app */
(function(){
'use strict';
var KEY='nyala_battery_v1';
var applying=false;
var BANDS=[
  {max:20,label:'Lampu merah — hadir dulu aja udah hebat',hype:'Nggak perlu hebat hari ini — cukup mulai 2 menit.',mode:'kilat',modeLabel:'⚡ Kilat 2'},
  {max:40,label:'Hemat energi — satu langkah kecil cukup',hype:'Pelan-pelan aja; satu tugas kecil pun berarti.',mode:'kilat',modeLabel:'⚡ Kilat 2'},
  {max:60,label:'Stabil — ritme pelan tapi jalan',hype:'Ritmemu pas. Gas satu tugas sedang.',mode:'fokus',modeLabel:'🍅 Fokus 25'},
  {max:80,label:'Cerah — waktu emas buat prioritas',hype:'Energi bagus — kunci satu prioritas.',mode:'fokus',modeLabel:'🍅 Fokus 25'},
  {max:100,label:'Turbo — sikat yang paling susah!',hype:'Mode turbo! Sikat tugas tersulit dulu.',mode:'deep50',modeLabel:'🔥 Deep 50'}
];
function band(p){for(var i=0;i<BANDS.length;i++){if(p<=BANDS[i].max)return BANDS[i];}return BANDS[BANDS.length-1];}
function dayKey(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function loadOverride(){try{var o=JSON.parse(localStorage.getItem(KEY)||'null');return (o&&o.d===dayKey()&&typeof o.pct==='number')?o.pct:null;}catch(e){return null;}}
function saveOverride(p){try{localStorage.setItem(KEY,JSON.stringify({d:dayKey(),pct:p}));}catch(e){}}
function clearOverride(){try{localStorage.removeItem(KEY);}catch(e){}}
function moodNow(){try{var s=JSON.parse(localStorage.getItem('nyala_v1')||'{}');return (s.today&&typeof s.today.mood==='number')?s.today.mood:-1;}catch(e){return -1;}}
function els(){return {fill:document.getElementById('batFill'),txt:document.getElementById('batTxt'),box:document.querySelector('.battery')};}
function parseTxt(t){var m=(t||'').match(/^(\d+)%\s*·\s*(.*)$/);return m?{pct:parseInt(m[1],10),label:m[2]}:{pct:null,label:''};}
var slider=null,recBtn=null,curBand=BANDS[2],lastMood=moodNow();
function syncSlider(p){if(slider)slider.value=String(p);}
function paint(pct){
  var e=els();if(!e.fill||!e.txt)return;
  curBand=band(pct);
  applying=true;
  e.fill.style.width=Math.max(0,Math.min(100,pct))+'%';
  e.txt.textContent=pct+'% · '+curBand.label;
  var hb=document.getElementById('hypeBubble');
  if(hb){hb.textContent='💬 '+curBand.hype;hb.classList.add('show');}
  if(recBtn)recBtn.textContent=curBand.modeLabel+' dulu? Gas →';
  setTimeout(function(){applying=false;},0);
  try{window.dispatchEvent(new CustomEvent('nyala:battery',{detail:{pct:pct}}));}catch(err){}
}
function buildUI(){
  var e=els();if(!e.box)return;
  var row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:8px;margin-top:8px';
  var lab=document.createElement('span');lab.style.cssText='font-size:.68rem;font-weight:700;color:#8a6f74;white-space:nowrap';lab.textContent='✋ Sesuaikan';
  slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='100';slider.step='5';slider.value='60';
  slider.setAttribute('aria-label','Geser untuk menyesuaikan persen baterai semangatmu');
  slider.style.cssText='flex:1;accent-color:#b76e79;cursor:pointer';
  slider.addEventListener('input',function(){var p=parseInt(slider.value,10);saveOverride(p);paint(p);});
  row.appendChild(lab);row.appendChild(slider);e.box.appendChild(row);
  var rec=document.createElement('div');rec.style.cssText='display:flex;align-items:center;gap:8px;margin-top:8px;flex-wrap:wrap';
  var rl=document.createElement('span');rl.style.cssText='font-size:.7rem;font-weight:700;color:#8a6f74';rl.textContent='💡 Sesi pas buat energimu:';
  recBtn=document.createElement('button');recBtn.type='button';recBtn.className='btn leafy small';recBtn.textContent='🍅 Fokus 25 dulu? Gas →';
  recBtn.addEventListener('click',function(){
    var chip=document.querySelector('.mode-chip[data-mode="'+curBand.mode+'"]');
    if(chip)chip.click();
    var f=document.getElementById('fokus');
    if(f)f.scrollIntoView({behavior:'smooth'});
  });
  rec.appendChild(rl);rec.appendChild(recBtn);e.box.appendChild(rec);
}
function boot(){
  buildUI();
  var txtEl=els().txt;
  if(txtEl&&window.MutationObserver){
    new MutationObserver(function(){
      if(applying)return;
      var m=moodNow();
      var c=parseTxt(txtEl.textContent);
      if(m!==lastMood){
        lastMood=m;clearOverride();
        if(c.pct!=null){syncSlider(c.pct);paint(c.pct);}
        return;
      }
      var o=loadOverride();
      if(o!=null){paint(o);syncSlider(o);}
      else if(c.pct!=null){paint(c.pct);syncSlider(c.pct);}
    }).observe(txtEl,{childList:true,characterData:true,subtree:true});
  }
  lastMood=moodNow();
  var o=loadOverride();
  var c=parseTxt((els().txt||{}).textContent);
  var p=o!=null?o:(c.pct!=null?c.pct:null);
  if(p!=null){syncSlider(p);paint(p);}
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',boot);}else{boot();}
})();
