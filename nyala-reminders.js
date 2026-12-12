/* nyala-reminders.js v2 — pengingat dzikir & sesi fokus, bilingual */
(function(){
'use strict';
var KEY='nyala_reminders_v1';
function lang(){try{return localStorage.getItem('nyala_lang')==='en'?'en':'id';}catch(e){return 'id';}}
function L(o){return o[lang()]||o.id;}
var WIN={
  pagi:{h:6,m:0,label:{id:'Dzikir pagi',en:'Morning dhikr'},body:{id:'Waktunya dzikir pagi — mulai dari 33x Subhanallah.',en:'Time for morning dhikr — start with 33x Subhanallah.'}},
  petang:{h:16,m:0,label:{id:'Dzikir petang',en:'Evening dhikr'},body:{id:'Waktunya dzikir petang — tutup hari dengan tenang.',en:'Time for evening dhikr — close the day in calm.'}}
};
var TXT={
  testTitle:{id:'Pengingat aktif ✅',en:'Reminders on ✅'},
  testBody:{id:'NYALA akan mengingatkan dzikir pagi & petang serta sesi fokus selesai.',en:'NYALA will remind you of morning & evening dhikr and finished focus sessions.'},
  focusTitle:{id:'Sesi fokus selesai 🍅',en:'Focus session done 🍅'},
  focusBody:{id:'Alhamdulillah, satu sesi tuntas. Rehat sebentar lalu lanjut?',en:'Alhamdulillah, one session done. Short break then continue?'},
  chipOn:{id:'🔔 Pengingat ON',en:'🔔 Reminders ON'},
  chipOff:{id:'🔕 Pengingat OFF',en:'🔕 Reminders OFF'},
  chipTitle:{id:'Pengingat dzikir & sesi fokus',en:'Dhikr & focus session reminders'},
  noNotif:{id:'Browser ini tidak mendukung notifikasi.',en:'This browser does not support notifications.'},
  denied:{id:'Izin notifikasi ditolak. Aktifkan lewat pengaturan situs bila berubah pikiran.',en:'Notification permission denied. Enable it via site settings if you change your mind.'}
};
function load(){try{var r=localStorage.getItem(KEY);return r?JSON.parse(r):null;}catch(e){return null;}}
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s));}catch(e){}}
var st=load()||{enabled:false,date:'',fired:{}};
function today(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function roll(){var t=today();if(st.date!==t){st.date=t;st.fired={};save(st);}}
function show(title,body,tag){
  try{
    if(!('Notification' in window)||Notification.permission!=='granted')return;
    if(navigator.serviceWorker&&navigator.serviceWorker.ready){
      navigator.serviceWorker.ready.then(function(reg){
        if(reg&&reg.showNotification){reg.showNotification(title,{body:body,icon:'icon.png',badge:'icon.png',tag:tag||'nyala'});}
        else{new Notification(title,{body:body,icon:'icon.png'});}
      }).catch(function(){try{new Notification(title,{body:body,icon:'icon.png'});}catch(e){}});
    }else{new Notification(title,{body:body,icon:'icon.png'});}
  }catch(e){}
}
function tick(){
  roll();
  if(!st.enabled)return;
  var d=new Date(),mins=d.getHours()*60+d.getMinutes();
  Object.keys(WIN).forEach(function(k){
    var w=WIN[k],at=w.h*60+w.m;
    if(mins>=at&&mins<at+60&&!st.fired[k]){st.fired[k]=true;save(st);show(L(w.label),L(w.body),'nyala-'+k);}
  });
}
var chip=null;
function paint(b){b.textContent=st.enabled?L(TXT.chipOn):L(TXT.chipOff);b.setAttribute('aria-pressed',st.enabled?'true':'false');b.title=L(TXT.chipTitle);}
function boot(){
  var host=document.querySelector('.chips');if(!host)return;
  chip=document.createElement('button');chip.type='button';chip.className='chip';chip.style.cursor='pointer';
  paint(chip);
  chip.addEventListener('click',function(){
    if(st.enabled){st.enabled=false;save(st);paint(chip);return;}
    if(!('Notification' in window)){alert(L(TXT.noNotif));return;}
    Notification.requestPermission().then(function(p){
      if(p==='granted'){st.enabled=true;save(st);paint(chip);show(L(TXT.testTitle),L(TXT.testBody),'nyala-test');}
      else{alert(L(TXT.denied));}
    });
  });
  host.appendChild(chip);
  roll();tick();setInterval(tick,30000);
  var tr=document.getElementById('tomatoRow');
  if(tr&&window.MutationObserver){
    new MutationObserver(function(){show(L(TXT.focusTitle),L(TXT.focusBody),'nyala-fokus');}).observe(tr,{childList:true,characterData:true,subtree:true});
  }
    document.addEventListener('change',function(e){if(e.target&&e.target.id==='nyalaLangSel')setTimeout(function(){if(chip)paint(chip);},0);},true);
  window.addEventListener('storage',function(e){if(e.key==='nyala_lang'&&chip)paint(chip);});
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',boot);}else{boot();}
})();
