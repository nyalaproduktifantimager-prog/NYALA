/* nyala-reminders.js — pengingat dzikir & sesi fokus (mandiri, tanpa menyentuh app.js) */
(function(){
'use strict';
var KEY='nyala_reminders_v1';
var WIN={
  pagi:{h:6,m:0,label:'Dzikir pagi',body:'Waktunya dzikir pagi — mulai dari 33x Subhanallah.'},
  petang:{h:16,m:0,label:'Dzikir petang',body:'Waktunya dzikir petang — tutup hari dengan tenang.'}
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
    if(mins>=at&&mins<at+60&&!st.fired[k]){st.fired[k]=true;save(st);show(w.label,w.body,'nyala-'+k);}
  });
}
function paint(btn){btn.textContent=st.enabled?'🔔 Pengingat ON':'🔕 Pengingat OFF';btn.setAttribute('aria-pressed',st.enabled?'true':'false');}
function boot(){
  var host=document.querySelector('.chips');if(!host)return;
  var btn=document.createElement('button');btn.type='button';btn.className='chip';btn.style.cursor='pointer';btn.title='Pengingat dzikir & sesi fokus';
  paint(btn);
  btn.addEventListener('click',function(){
    if(st.enabled){st.enabled=false;save(st);paint(btn);return;}
    if(!('Notification' in window)){alert('Browser ini tidak mendukung notifikasi.');return;}
    Notification.requestPermission().then(function(p){
      if(p==='granted'){st.enabled=true;save(st);paint(btn);show('Pengingat aktif ✅','NYALA akan mengingatkan dzikir pagi & petang serta sesi fokus selesai.','nyala-test');}
      else{alert('Izin notifikasi ditolak. Aktifkan lewat pengaturan situs bila berubah pikiran.');}
    });
  });
  host.appendChild(btn);
  roll();tick();setInterval(tick,30000);
  var tr=document.getElementById('tomatoRow');
  if(tr&&window.MutationObserver){
    new MutationObserver(function(){
      show('Sesi fokus selesai 🍅','Alhamdulillah, satu sesi tuntas. Rehat sebentar lalu lanjut?','nyala-fokus');
    }).observe(tr,{childList:true,characterData:true,subtree:true});
  }
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',boot);}else{boot();}
})();
