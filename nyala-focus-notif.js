/* nyala-focus-notif.js — Notifikasi berjalan + alarm untuk Timer Fokus NYALA.
   - Notifikasi ongoing (hitung mundur hidup, tombol pause/stop) via Media Session + audio sunyi.
   - Timer tetap jalan saat pindah tab / layar mati (media playback exempt dari throttling).
   - Selesai => alarm WAV loop + getar + notifikasi, berfungsi offline (WAV digenerasi lokal).
   - Privacy: hanya MEMBACA DOM timer (#timeText dll); tidak menulis key data user apa pun. */
(function(){
'use strict';
if(window.__nyalaFocusNotif)return;window.__nyalaFocusNotif=true;
if(window.top!==window)return; /* hanya di window utama */

var LANG_KEY='nyala_lang';
function lang(){try{return localStorage.getItem(LANG_KEY)==='en'?'en':'id';}catch(e){return 'id';}}
function L(a,b){return lang()==='en'?b:a;}
function $(id){return document.getElementById(id);}
function fmt(s){s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2);}
function parseSec(t){
  var m=/(\d+):(\d{2})/.exec(t||'');
  if(!m)return -1;
  return (+m[1])*60+(+m[2]);
}

/* ---------- pembuat WAV di memori (tanpa jaringan) ---------- */
function wavBlob(floats,rate){
  var n=floats.length,buf=new ArrayBuffer(44+n*2),v=new DataView(buf);
  function ws(o,s){for(var i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));}
  ws(0,'RIFF');v.setUint32(4,36+n*2,true);ws(8,'WAVE');ws(12,'fmt ');
  v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);
  ws(36,'data');v.setUint32(40,n*2,true);
  for(var i=0;i<n;i++){var s=Math.max(-1,Math.min(1,floats[i]));v.setInt16(44+i*2,s<0?s*0x8000:s*0x7FFF,true);}
  return new Blob([buf],{type:'audio/wav'});
}
function silentUrl(){
  var rate=8000,f=new Float32Array(rate); /* 1 detik hening */
  return URL.createObjectURL(wavBlob(f,rate));
}
function alarmUrl(){
  var rate=22050,dur=1.8,f=new Float32Array(Math.floor(rate*dur));
  function beep(t0,t1,freq,amp){
    var i0=Math.floor(t0*rate),i1=Math.floor(t1*rate);
    for(var i=i0;i<i1&&i<f.length;i++){
      var t=(i-i0)/rate,env=Math.min(1,t/0.01)*Math.min(1,(t1-t0-(i-i0)/rate)/0.02+0.15);
      f[i]=amp*env*(Math.sin(2*Math.PI*freq*(i/rate))+0.4*Math.sin(4*Math.PI*freq*(i/rate)));
    }
  }
  beep(0.00,0.28,1046,0.9);beep(0.34,0.62,1046,0.9);beep(0.68,0.96,1318,0.9);
  beep(1.06,1.34,1046,0.9);beep(1.40,1.74,1568,0.95);
  return URL.createObjectURL(wavBlob(f,rate));
}

/* ---------- elemen audio ---------- */
var silent=new Audio();silent.loop=true;silent.preload='auto';silent.src=silentUrl();silent.setAttribute('playsinline','');
var alarm=new Audio();alarm.preload='auto';alarm.src=alarmUrl();alarm.setAttribute('playsinline','');
var alarmTimer=0,vibTimer=0;

/* ---------- state ---------- */
var myState='idle';   /* idle | running | paused | done */
var lastSec=-1,stable=0,lastTitle='';

function modeLabel(){var m=$('modeLabel');return m?m.textContent:'';}
function metaTitle(sec){
  if(myState==='done')return L('✅ Fokus selesai — istirahat dulu','✅ Focus done — take a break');
  return (myState==='running'?'⏳ ':'⏸ ')+fmt(sec)+' · '+L('Fokus NYALA','NYALA Focus');
}
function pushMeta(sec){
  if(!('mediaSession' in navigator))return;
  var t=metaTitle(sec);
  if(t===lastTitle)return;
  lastTitle=t;
  try{
    navigator.mediaSession.metadata=new MediaMetadata({
      title:t,
      artist:modeLabel()||L('Timer Fokus','Focus Timer'),
      album:'NYALA · '+L('Sesi berjalan','Session running'),
      artwork:[{src:'icon.png',sizes:'512x512',type:'image/png'}]
    });
    navigator.mediaSession.playbackState=(myState==='running')?'playing':(myState==='done'?'paused':'paused');
  }catch(e){}
}
function bindSessionHandlers(){
  if(!('mediaSession' in navigator))return;
  try{
    var H=navigator.mediaSession.setActionHandler.bind(navigator.mediaSession);
    H('play',function(){if(myState==='paused'){var b=$('startBtn');if(b)b.click();}});
    H('pause',function(){if(myState==='running'){var b=$('startBtn');if(b)b.click();}});
    H('stop',function(){stopAll();var r=$('resetTimerBtn');if(r)r.click();});
  }catch(e){}
}
function startSilent(){
  var p=silent.play();
  if(p&&p.catch)p.catch(function(){});
}
function stopSilent(){try{silent.pause();}catch(e){}}
function syncSession(sec){
  if(myState==='running'||myState==='paused')startSilent();
  pushMeta(sec!=null?sec:lastSec>0?lastSec:0);
}

/* ---------- alarm selesai ---------- */
function ringAlarm(){
  try{alarm.currentTime=0;}catch(e){}
  var p=alarm.play();if(p&&p.catch)p.catch(function(){});
  alarm.loop=true;
  clearTimeout(alarmTimer);
  alarmTimer=setTimeout(stopAlarm,20000);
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
  alarm.loop=false;
  try{alarm.pause();}catch(e){}
}
function notifyDone(secLabel){
  if(!('Notification' in window))return;
  if(Notification.permission==='granted'){
    try{
      var n=new Notification(L('⏰ Fokus selesai!','⏰ Focus complete!'),{
        tag:'nyala-focus-done',
        body:L('Sesi '+modeLabel()+' tuntas. Regangkan badan, minum air, lalu pilih langkah kecil berikutnya 🌿','Your '+modeLabel()+' session is done. Stretch, drink water, then pick the next small step 🌿'),
        icon:'icon.png',badge:'icon.png'
      });
      n.onclick=function(){window.focus();stopAlarm();n.close();};
    }catch(e){}
  }
}
function complete(){
  myState='done';
  stopSilent();
  pushMeta(0);
  ringAlarm();
  notifyDone();
  setTimeout(function(){if(myState==='done'){myState='idle';stopAlarm();pushMeta(0);}},21000);
}
function stopAll(){
  myState='idle';stable=0;lastSec=-1;
  stopSilent();stopAlarm();
  if('mediaSession' in navigator){try{navigator.mediaSession.playbackState='none';}catch(e){}}
}

/* ---------- pengamat DOM timer ---------- */
function watch(){
  var txt=$('timeText');
  var sec=txt?parseSec(txt.textContent):(-1);
  if(sec<0){return;}
  if(myState==='running'){
    if(sec===0){complete();lastSec=sec;return;}
    if(sec===lastSec){stable++;if(stable>=4){myState='paused';syncSession(sec);}}
    else stable=0;
    lastSec=sec;pushMeta(sec);
  }else if(myState==='paused'){
    if(sec===0){complete();lastSec=sec;return;}
    if(lastSec>=0&&sec<lastSec){myState='running';stable=0;syncSession(sec);}
    lastSec=sec;pushMeta(sec);
  }else{ /* idle / done */
    if(lastSec>=0&&sec>0&&sec<lastSec){
      if(myState==='done')stopAlarm();
      myState='running';stable=0;syncSession(sec);
    }
    lastSec=sec;
    if(myState==='running')pushMeta(sec);
  }
}

/* ---------- hook tombol & izin ---------- */
function hook(){
  ['startBtn','adhanBtn','qaGas'].forEach(function(id){
    var b=$(id);
    if(b)b.addEventListener('click',function(){
      if(myState==='done')stopAlarm();
      if('Notification' in window&&Notification.permission==='default'){
        try{Notification.requestPermission();}catch(e){}
      }
    },true);
  });
  var r=$('resetTimerBtn');
  if(r)r.addEventListener('click',function(){stopAll();},true);
  document.addEventListener('click',function(e){
    var t=e.target&&e.target.closest?e.target.closest('button'):null;
    if(t&&(t.id==='startBtn'||t.id==='adhanBtn'||t.id==='qaGas')){
      setTimeout(watch,120);
    }
  },true);
}

function init(){
  bindSessionHandlers();
  hook();
  setInterval(watch,600);
  silent.addEventListener('timeupdate',function(){if(myState==='running'||myState==='paused')pushMeta(lastSec>0?lastSec:0);});
  document.addEventListener('visibilitychange',function(){if(!document.hidden)watch();});
  window.addEventListener('pagehide',stopAll);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
