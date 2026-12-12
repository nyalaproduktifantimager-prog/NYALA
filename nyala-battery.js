/* nyala-battery.js v3 — baterai semangat bilingual yang mengatur perilaku app */
(function(){
'use strict';
var KEY='nyala_battery_v1';
var applying=false;
function lang(){try{return localStorage.getItem('nyala_lang')==='en'?'en':'id';}catch(e){return 'id';}}
function L(o){return o[lang()]||o.id;}
var BANDS=[
  {max:20,label:{id:'Lampu merah — hadir dulu aja udah hebat',en:'Red light — just showing up is already great'},hype:{id:'Nggak perlu hebat hari ini — cukup mulai 2 menit.',en:'No need to be great today — just start with 2 minutes.'},mode:'kilat',modeLabel:{id:'⚡ Kilat 2',en:'⚡ Flash 2'}},
  {max:40,label:{id:'Hemat energi — satu langkah kecil cukup',en:'Energy saver — one small step is enough'},hype:{id:'Pelan-pelan aja; satu tugas kecil pun berarti.',en:'Take it slow; even one tiny task matters.'},mode:'kilat',modeLabel:{id:'⚡ Kilat 2',en:'⚡ Flash 2'}},
  {max:60,label:{id:'Stabil — ritme pelan tapi jalan',en:'Steady — slow rhythm but moving'},hype:{id:'Ritmemu pas. Gas satu tugas sedang.',en:'Your rhythm is right. Go for one medium task.'},mode:'fokus',modeLabel:{id:'🍅 Fokus 25',en:'🍅 Focus 25'}},
  {max:80,label:{id:'Cerah — waktu emas buat prioritas',en:'Bright — golden time for priorities'},hype:{id:'Energi bagus — kunci satu prioritas.',en:'Good energy — lock in one priority.'},mode:'fokus',modeLabel:{id:'🍅 Fokus 25',en:'🍅 Focus 25'}},
  {max:100,label:{id:'Turbo — sikat yang paling susah!',en:'Turbo — tackle the hardest one!'},hype:{id:'Mode turbo! Sikat tugas tersulit dulu.',en:'Turbo mode! Tackle the hardest task first.'},mode:'deep50',modeLabel:{id:'🔥 Deep 50',en:'🔥 Deep 50'}}
];
var TXT={
  adjust:{id:'✋ Sesuaikan',en:'✋ Adjust'},
  adjustAria:{id:'Geser untuk menyesuaikan persen baterai semangatmu',en:'Drag to adjust your spirit battery percentage'},
  recLabel:{id:'💡 Sesi pas buat energimu:',en:'💡 Session that fits your energy:'},
  recSuffix:{id:' dulu? Gas →',en:' first? Go →'}
};
function band(p){for(var i=0;i<BANDS.length;i++){if(p<=BANDS[i].max)return BANDS[i];}return BANDS[BANDS.length-1];}
function dayKey(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function loadOverride(){try{var o=JSON.parse(localStorage.getItem(KEY)||'null');return (o&&o.d===dayKey()&&typeof o.pct==='number')?o.pct:null;}catch(e){return null;}}
function saveOverride(p){try{localStorage.setItem(KEY,JSON.stringify({d:dayKey(),pct:p}));}catch(e){}}
function clearOverride(){try{localStorage.removeItem(KEY);}catch(e){}}
function moodNow(){try{var s=JSON.parse(localStorage.getItem('nyala_v1')||'{}');return (s.today&&typeof s.today.mood==='number')?s.today.mood:-1;}catch(e){return -1;}}
function els(){return {fill:document.getElementById('batFill'),txt:document.getElementById('batTxt'),box:document.querySelector('.battery')};}
function parseTxt(t){var m=(t||'').match(/^(\d+)%\s*·\s*(.*)$/);return m?{pct:parseInt(m[1],10),label:m[2]}:{pct:null,label:''};}
var slider=null,recBtn=null,uiLab=null,uiRl=null,curBand=BANDS[2],lastPct=null,lastMood=moodNow();
function syncSlider(p){if(slider)slider.value=String(p);}
function paint(pct){
  var e=els();if(!e.fill||!e.txt)return;
  lastPct=pct;curBand=band(pct);
  applying=true;
  e.fill.style.width=Math.max(0,Math.min(100,pct))+'%';
  e.txt.textContent=pct+'% · '+L(curBand.label);
  var hb=document.getElementById('hypeBubble');
  if(hb){hb.textContent='💬 '+L(curBand.hype);hb.classList.add('show');}
  if(recBtn)recBtn.textContent=L(curBand.modeLabel)+L(TXT.recSuffix);
  setTimeout(function(){applying=false;},0);
  try{window.dispatchEvent(new CustomEvent('nyala:battery',{detail:{pct:pct}}));}catch(err){}
}
function langRepaint(){
  if(uiLab)uiLab.textContent=L(TXT.adjust);
  if(slider)slider.setAttribute('aria-label',L(TXT.adjustAria));
  if(uiRl)uiRl.textContent=L(TXT.recLabel);
  if(lastPct!=null)paint(lastPct);
}
function buildUI(){
  var e=els();if(!e.box)return;
  var row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:8px;margin-top:8px';
  uiLab=document.createElement('span');uiLab.style.cssText='font-size:.68rem;font-weight:700;color:#8a6f74;white-space:nowrap';uiLab.textContent=L(TXT.adjust);
  slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='100';slider.step='5';slider.value='60';
  slider.setAttribute('aria-label',L(TXT.adjustAria));
  slider.style.cssText='flex:1;accent-color:#b76e79;cursor:pointer';
  slider.addEventListener('input',function(){var p=parseInt(slider.value,10);saveOverride(p);paint(p);});
  row.appendChild(uiLab);row.appendChild(slider);e.box.appendChild(row);
  var rec=document.createElement('div');rec.style.cssText='display:flex;align-items:center;gap:8px;margin-top:8px;flex-wrap:wrap';
  uiRl=document.createElement('span');uiRl.style.cssText='font-size:.7rem;font-weight:700;color:#8a6f74';uiRl.textContent=L(TXT.recLabel);
  recBtn=document.createElement('button');recBtn.type='button';recBtn.className='btn leafy small';recBtn.textContent=L(BANDS[2].modeLabel)+L(TXT.recSuffix);
  recBtn.addEventListener('click',function(){
    var chip=document.querySelector('.mode-chip[data-mode="'+curBand.mode+'"]');
    if(chip)chip.click();
    var f=document.getElementById('fokus');
    if(f)f.scrollIntoView({behavior:'smooth'});
  });
  rec.appendChild(uiRl);rec.appendChild(recBtn);e.box.appendChild(rec);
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
    document.addEventListener('change',function(e){if(e.target&&e.target.id==='nyalaLangSel')setTimeout(langRepaint,0);},true);
  window.addEventListener('storage',function(e){if(e.key==='nyala_lang')langRepaint();});
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',boot);}else{boot();}
})();
