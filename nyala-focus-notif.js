/* nyala-focus-notif.js v2 — Notifikasi berjalan + alarm Timer Fokus NYALA.
   - Notifikasi ongoing via Service Worker (tag replace tiap 15s) dengan aksi ⏸/✕.
   - Sesi media sunyi di-prime pada gestur klik => kontrol lock-screen aktif.
   - Selesai => alarm WAV loop + getar + notifikasi selesai (offline-safe).
   - Privacy: hanya membaca DOM timer; tidak menulis key data user. */
(function(){
'use strict';
if(window.__nyalaFocusNotif)return;window.__nyalaFocusNotif=true;
if(window.top!==window)return;

var LANG_KEY='nyala_lang',TAG_LIVE='nyala-focus-live',TAG_DONE='nyala-focus-done';
var ABS_ICON=(function(){try{return new URL('icon.png',location.href).href;}catch(e){return 'icon.png';}})();
function lang(){try{return localStorage.getItem(LANG_KEY)==='en'?'en':'id';}catch(e){return 'id';}}
function L(a,b){return lang()==='en'?b:a;}
function $(id){return document.getElementById(id);}
function fmt(s){s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2);}
function parseSec(t){var m=/(\d+):(\d{2})/.exec(t||'');return m?(+m[1])*60+(+m[2]):-1;}
function modeLabel(){var m=$('modeLabel');return m?(m.textContent||''):'';}

/* ---------- WAV in-memory ---------- */
function wavBlob(f,rate){
  var n=f.length,buf=new ArrayBuffer(44+n*2),v=new DataView(buf);
  function ws(o,s){for(var i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));}
  ws(0,'RIFF');v.setUint32(4,36+n*2,true);ws(8,'WAVE');ws(12,'fmt ');
  v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);
  ws(36,'data');v.setUint32(40,n*2,true);
  for(var i=0;i<n;i++){var s=Math.max(-1,Math.min(1,f[i]));v.setInt16(44+i*2,s<0?s*0x8000:s*0x7FFF,true);}
  return new Blob([buf],{type:'audio/wav'});
}
function silentUrl(){return URL.createObjectURL(wavBlob(new Float32Array(8000),8000));}
function alarmUrl(){
  var rate=22050,f=new Float32Array(Math.floor(rate*1.8));
  function beep(t0,t1,hz,amp){
    var i0=Math.floor(t0*rate),i1=Math.floor(t1*rate);
    for(var i=i0;i<i1&&i<f.length;i++){
      var t=(i-i0)/rate,env=Math.min(1,t/0.01)*Math.min(1,(t1-t0-t)/0.02+0.15);
      f[i]=amp*env*(Math.sin(2*Math.PI*hz*i/rate)+0.4*Math.sin(4*Math.PI*hz*i/rate));
    }
  }
  beep(0,0.28,1046,0.9);beep(0.34,0.62,1046,0.9);beep(0.68,0.96,1318,0.9);
  beep(1.06,1.34,1046,0.9);beep(1.40,1.74,1568,0.95);
  return URL.createObjectURL(wavBlob(f,rate));
}
var silent=new Audio();silent.loop=true;silent.preload='auto';silent.src=silentUrl();silent.setAttribute('playsinline','');
var alarm=new Audio();alarm.preload='auto';alarm.src=alarmUrl();alarm.setAttribute('playsinline','');
var alarmTimer=0,vibTimer=0;

/* ---------- state ---------- */
var myState='idle',lastSec=-1,stable=0,lastTitle='',origTitle=document.title,notifTick=0;

/* ---------- notifikasi SW (ongoing + aksi) ---------- */
function swReady(){return (navigator.serviceWorker&&navigator.serviceWorker.ready)?navigator.serviceWorker.ready:null;}
function notifTitle(sec){
  if(myState==='done')return L('⏰ Fokus selesai!','⏰ Focus complete!');
  return (myState==='running'?'⏳ ':'⏸ ')+fmt(sec)+' · '+L('Fokus NYALA','NYALA Focus');
}
function notifBody(sec){
  if(myState==='done')return L('Sesi '+modeLabel()+' tuntas. Regangkan badan, minum air, lalu pilih langkah kecil berikutnya 🌿','Your '+modeLabel()+' session is done. Stretch, drink water, then pick the next small step 🌿');
  return L('Mode '+modeLabel()+' · '+(myState==='running'?'sedang berjalan':'dijeda')+'. Tap untuk kembali ke NYALA.','Mode '+modeLabel()+' · '+(myState==='running'?'running':'paused')+'. Tap to return to NYALA.');
}
function notifActions(){
  return [
    {action:'pause',title:myState==='running'?L('⏸ Jeda','⏸ Pause'):L('▶ Lanjut','▶ Resume')},
    {action:'stop',title:L('✕ Batal','✕ Cancel')}
  ];
}
function pushNotif(){
  if(!('Notification' in window)||Notification.permission!=='granted')return;
  var r=swReady();
  var sec=lastSec>0?lastSec:0;
  if(r){
    r.then(function(reg){
      return reg.showNotification(notifTitle(sec),{
        tag:TAG_LIVE,body:notifBody(sec),icon:ABS_ICON,badge:ABS_ICON,silent:true,
        data:{kind:'focus'},actions:notifActions()
      });
    }).catch(function(){});
  }else{
    try{new Notification(notifTitle(sec),{tag:TAG_LIVE,body:notifBody(sec),icon:ABS_ICON,silent:true});}catch(e){}
  }
}
function closeLive(){
  var r=swReady();
  if(r){r.then(function(reg){return reg.getNotifications({tag:TAG_LIVE});}).then(function(list){list.forEach(function(n){n.close();});}).catch(function(){});}
}
function pushDone(){
  if(!('Notification' in window)||Notification.permission!=='granted')return;
  var r=swReady();
  if(r){
    r.then(function(reg){
      return reg.showNotification(notifTitle(0),{tag:TAG_DONE,body:notifBody(0),icon:ABS_ICON,badge:ABS_ICON,silent:true,data:{kind:'focus-done'}});
    }).catch(function(){});
  }else{
    try{new Notification(notifTitle(0),{tag:TAG_DONE,body:notifBody(0),icon:ABS_ICON,silent:true});}catch(e){}
  }
}

/* ---------- media session (lock-screen) ---------- */
function pushMeta(sec){
  if(!('mediaSession' in navigator))return;
  var t=notifTitle(sec);
  if(t===lastTitle&&myState!=='done')return;
  lastTitle=t;
  try{
    navigator.mediaSession.metadata=new MediaMetadata({
      title:t,artist:modeLabel()||L('Timer Fokus','Focus Timer'),album:'NYALA',
      artwork:[{src:ABS_ICON,sizes:'512x512',type:'image/png'}]
    });
    navigator.mediaSession.playbackState=(myState==='running')?'playing':(myState==='idle'?'none':'paused');
    var H=navigator.mediaSession.setActionHandler.bind(navigator.mediaSession);
    H('play',function(){if(myState==='paused'){var b=$('startBtn');if(b)b.click();}});
    H('pause',function(){if(myState==='running'){var b=$('startBtn');if(b)b.click();}});
    H('stop',function(){var r=$('resetTimerBtn');if(r)r.click();});
  }catch(e){}
}
function primeSilent(){ /* dipanggil DALAM gestur klik agar sesi media sah */
  var p=silent.play();
  if(p&&p.catch)p.catch(function(){});
}
function syncSilent(){
  if(myState==='running'||myState==='paused'){var p=silent.play();if(p&&p.catch)p.catch(function(){});}
  else{try{silent.pause();}catch(e){}}
}

/* ---------- alarm ---------- */
function ringAlarm(){
  try{alarm.currentTime=0;alarm.loop=true;}catch(e){}
  var p=alarm.play();if(p&&p.catch)p.catch(function(){});
  clearTimeout(alarmTimer);alarmTimer=setTimeout(stopAlarm,20000);
  if(navigator.vibrate){
    navigator.vibrate([500,250,500,250,800]);
    clearInterval(vibTimer);
    vibTimer=setInterval(function(){if(navigator.vibrate)navigator.vibrate([500,250,500]);},2600);
    setTimeout(function(){clearInterval(vibTimer);},20000);
  }
}
function stopAlarm(){
  clearTimeout(alarmTimer);clearInterval(vibTimer);
  if(navigator.vibrate)navigator.vibrate(0);
  alarm.loop=false;try{alarm.pause();}catch(e){}
}

/* ---------- transisi state ---------- */
function enterRunning(sec){myState='running';stable=0;syncSilent();pushMeta(sec);pushNotif();document.title='⏳ '+fmt(sec)+' · NYALA';}
function enterPaused(sec){myState='paused';syncSilent();pushMeta(sec);pushNotif();document.title='⏸ '+fmt(sec)+' · NYALA';}
function enterIdle(){
  myState='idle';stable=0;lastSec=-1;
  syncSilent();closeLive();stopAlarm();
  document.title=origTitle;
  if('mediaSession' in navigator){try{navigator.mediaSession.playbackState='none';}catch(e){}}
}
function complete(){
  myState='done';
  syncSilent();closeLive();pushMeta(0);pushDone();ringAlarm();
  document.title=origTitle;
  setTimeout(function(){if(myState==='done')enterIdle();},21000);
}

/* ---------- pengamat DOM ---------- */
function watch(){
  var txt=$('timeText');
  var sec=txt?parseSec(txt.textContent):-1;
  if(sec<0)return;
  if(myState==='running'){
    if(sec===0){complete();lastSec=sec;return;}
    if(sec===lastSec){stable++;if(stable>=4)enterPaused(sec);}
    else stable=0;
    lastSec=sec;pushMeta(sec);
    document.title='⏳ '+fmt(sec)+' · NYALA';
    if(++notifTick%25===0)pushNotif(); /* refresh ~15s */
  }else if(myState==='paused'){
    if(sec===0){complete();lastSec=sec;return;}
    if(lastSec>=0&&sec<lastSec)enterRunning(sec);
    lastSec=sec;pushMeta(sec);
    if(++notifTick%25===0)pushNotif();
  }else{
    if(lastSec>=0&&sec>0&&sec<lastSec){if(myState==='done')stopAlarm();enterRunning(sec);}
    lastSec=sec;
  }
}

/* ---------- hook & pesan SW ---------- */
function hook(){
  ['startBtn','adhanBtn','qaGas'].forEach(function(id){
    var b=$(id);
    if(!b)return;
    b.addEventListener('click',function(){
      if(myState==='done')stopAlarm();
      if('Notification' in window&&Notification.permission==='default'){try{Notification.requestPermission();}catch(e){}}
      primeSilent();
      setTimeout(watch,120);
    },true);
  });
  var r=$('resetTimerBtn');
  if(r)r.addEventListener('click',function(){enterIdle();},true);
  if(navigator.serviceWorker){
    navigator.serviceWorker.addEventListener('message',function(e){
      var d=e.data||{};
      if(d.type!=='NOTIF_ACTION')return;
      if((d.tag||'').indexOf('nyala-focus')!==0)return;
      if(d.tag===TAG_DONE){stopAlarm();return;}
      if(d.action==='pause'){var b=$('startBtn');if(b)b.click();}
      else if(d.action==='stop'){var rr=$('resetTimerBtn');if(rr)rr.click();}
    });
  }
}
function init(){
  hook();
  setInterval(watch,600);
  silent.addEventListener('timeupdate',function(){if(myState==='running'||myState==='paused')pushMeta(lastSec>0?lastSec:0);});
  document.addEventListener('visibilitychange',function(){if(!document.hidden)watch();});
  window.addEventListener('pagehide',function(){enterIdle();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
