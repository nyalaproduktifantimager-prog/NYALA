/* nyala-battery.js — Baterai semangat yang bisa digeser user (override harian atas default mood) */
(function(){
'use strict';
var KEY='nyala_battery_v1';
var applying=false;
function dayKey(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function loadOverride(){
  try{var o=JSON.parse(localStorage.getItem(KEY)||'null');return (o&&o.d===dayKey()&&typeof o.pct==='number')?o.pct:null;}catch(e){return null;}
}
function saveOverride(pct){try{localStorage.setItem(KEY,JSON.stringify({d:dayKey(),pct:pct}));}catch(e){}}
function clearOverride(){try{localStorage.removeItem(KEY);}catch(e){}}
function moodNow(){try{var s=JSON.parse(localStorage.getItem('nyala_v1')||'{}');return (s.today&&typeof s.today.mood==='number')?s.today.mood:-1;}catch(e){return -1;}}
function els(){return {fill:document.getElementById('batFill'),txt:document.getElementById('batTxt'),box:document.querySelector('.battery')};}
function parseTxt(t){var m=(t||'').match(/^(\d+)%\s*·\s*(.*)$/);return m?{pct:parseInt(m[1],10),label:m[2]}:{pct:null,label:''};}
function paint(pct,label){
  var e=els();if(!e.fill||!e.txt)return;
  applying=true;
  e.fill.style.width=Math.max(0,Math.min(100,pct))+'%';
  e.txt.textContent=pct+'% · '+label;
  setTimeout(function(){applying=false;},0);
  try{window.dispatchEvent(new CustomEvent('nyala:battery',{detail:{pct:pct}}));}catch(err){}
}
var slider=null,lastMood=moodNow();
function syncSlider(pct){if(slider)slider.value=String(pct);}
function buildSlider(){
  var e=els();if(!e.box)return;
  var wrap=document.createElement('div');
  wrap.style.cssText='display:flex;align-items:center;gap:8px;margin-top:8px';
  var lab=document.createElement('span');lab.style.cssText='font-size:.68rem;font-weight:700;color:#8a6f74;white-space:nowrap';lab.textContent='✋ Sesuaikan';
  slider=document.createElement('input');
  slider.type='range';slider.min='0';slider.max='100';slider.step='5';slider.value='60';
  slider.setAttribute('aria-label','Geser untuk menyesuaikan persen baterai semangatmu');
  slider.style.cssText='flex:1;accent-color:#b76e79;cursor:pointer';
  slider.addEventListener('input',function(){
    var pct=parseInt(slider.value,10);
    var cur=parseTxt((els().txt||{}).textContent);
    paint(pct,cur.label||'Energi manual');
    saveOverride(pct);
  });
  wrap.appendChild(lab);wrap.appendChild(slider);
  e.box.appendChild(wrap);
}
function applyOverrideIfAny(){
  var o=loadOverride();
  if(o==null)return false;
  var cur=parseTxt((els().txt||{}).textContent);
  paint(o,cur.label||'Energi manual');
  syncSlider(o);
  return true;
}
function boot(){
  buildSlider();
  var txtEl=els().txt;
  if(txtEl&&window.MutationObserver){
    new MutationObserver(function(){
      if(applying)return;
      var m=moodNow();
      if(m!==lastMood){
        lastMood=m;clearOverride();
        var c=parseTxt(txtEl.textContent);
        syncSlider(c.pct!=null?c.pct:60);
        return;
      }
      applyOverrideIfAny();
    }).observe(txtEl,{childList:true,characterData:true,subtree:true});
  }
  lastMood=moodNow();
  if(!applyOverrideIfAny()){
    var c=parseTxt((els().txt||{}).textContent);
    syncSlider(c.pct!=null?c.pct:60);
  }
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',boot);}else{boot();}
})();
