/* nyala-focus-notif.js v6 — Timer Fokus NYALA dengan notifikasi yang benar.
   Perbaikan vs v5/v4:
   1) Selesai dideteksi via DEADLINE timestamp (bukan membaca "00:00" di DOM yang
      langsung di-reset app.js) => alarm + getar + notifikasi selesai SELALU muncul
      tepat waktu, walau aplikasi di latar / layar mati.
   2) Notifikasi berjalan (mode hum OFF) ter-refresh tiap ~5 detik, bukan 15+.
   3) Setelah selesai, notifikasi berjalan ditutup; tidak ada lagi status
      "⏸ 1:00 dijeda" palsu.
   4) Sesi media dibersihkan rapi (metadata null + playbackState none) sehingga
      notifikasi generik Chrome "Tap to copy the URL" tidak muncul.
   5) Hum ON => kartu media gelap beridentitas NYALA (ikon api, hitungan hidup,
      ⏸/✕); habis => kartu "🔥 Waktu Fokus Habis" + pencacah -MM:SS.
   Privacy: hanya membaca DOM timer; key sendiri nyala_fn_*; tidak menyentuh nyala_v1. */
(function(){
'use strict';
if(window.__nyalaFocusNotif)return;window.__nyalaFocusNotif=true;
if(window.top!==window)return;

var LANG_KEY='nyala_lang',HUM_KEY='nyala_fn_hum',TAG_LIVE='nyala-focus-live',TAG_DONE='nyala-focus-done';
var ABS_ICON=(function(){try{return new URL('icon.png',location.href).href;}catch(e){return 'icon.png';}})();
function lang(){try{return localStorage.getItem(LANG_KEY)==='en'?'en':'id';}catch(e){return 'id';}}
function L(a,b){return lang()==='en'?b:a;}
function $(id){return document.getElementById(id);}
function fmt(s){s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2);}
function parseSec(t){var m=/(\d+):(\d{2})/.exec(t||'');return m?(+m[1])*60+(+m[2]):-1;}
function modeLabel(){var m=$('modeLabel');return m?(m.textContent||''):'';}
function startBtnLabel(){var b=$('startBtn');return b?(b.textContent||''):'';}
function humOn(){try{return localStorage.getItem(HUM_KEY)!=='0';}catch(e){return true;}}
function setHum(v){try{localStorage.setItem(HUM_KEY,v?'1':'0');}catch(e){}}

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
function ambienceUrl(){
  var rate=22050,n=rate*4,f=new Float32Array(n),last=0;
  for(var i=0;i<n;i++){
    var white=Math.random()*2-1;
    last=(last+0.02*white)/1.02;
    var lfo=0.85+0.15*Math.sin(2*Math.PI*0.25*i/rate);
    f[i]=last*3.5*0.14*lfo;
  }
  var fade=rate/2;
  for(var k=0;k<fade;k++){var g=k/fade;f[k]*=g;f[n-1-k]*=g;}
  return URL.createObjectURL(wavBlob(f,rate));
}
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
var amb=new Audio();amb.loop=true;amb.preload='auto';amb.src=ambienceUrl();amb.volume=1;amb.muted=false;amb.setAttribute('playsinline','');
var alarm=new Audio();alarm.preload='auto';alarm.src=alarmUrl();alarm.setAttribute('playsinline','');
var alarmTimer=0,vibTimer=0,ambLive=false,humFailed=false,expiredKeepTimer=0;

/* ---------- state ---------- */
var myState='idle',lastSec=-1,stable=0,deadline=0,expiredAt=0,origTitle=document.title,tick=0,lastMetaKey='';

/* ---------- Media Session ---------- */
function metaNow(){
  if(myState==='running')return {t:fmt(lastSec>0?lastSec:0),a:'NYALA · '+L('Fokus ','Focus ')+modeLabel(),al:'muslimahwfh.id'};
  if(myState==='paused')return {t:'⏸ '+fmt(lastSec>0?lastSec:0),a:'NYALA · '+L('Fokus dijeda','Focus paused'),al:'muslimahwfh.id'};
  if(myState==='done'){
    var el=Math.floor((Date.now()-expiredAt)/1000);
    return {t:L('🔥 Waktu Fokus Habis','🔥 Focus Time Up'),a:'-'+fmt(el),al:'NYALA'};
  }
  return null;
}
function pushMeta(force){
  if(!('mediaSession' in navigator))return;
  var m=metaNow();
  var key=m?(m.t+'|'+m.a):'none';
  if(!force&&key===lastMetaKey)return;
  lastMetaKey=key;
  try{
    if(m&&(ambLive||alarmPlaying()||myState==='done'||myState==='paused')){
      navigator.mediaSession.metadata=new MediaMetadata({
        title:m.t,artist:m.a,album:m.al,
        artwork:[{src:ABS_ICON,sizes:'512x512',type:'image/png'},{src:ABS_ICON,sizes:'192x192',type:'image/png'}]
      });
      navigator.mediaSession.playbackState=(myState==='paused'&&!ambLive)?'paused':'playing';
    }else if(!m){
      navigator.mediaSession.playbackState='none';
      try{navigator.mediaSession.metadata=null;}catch(e2){}
    }
  }catch(e){}
}
function alarmPlaying(){return !alarm.paused&&!alarm.ended;}
function bindHandlers(){
  if(!('mediaSession' in navigator))return;
  try{
    var H=navigator.mediaSession.setActionHandler.bind(navigator.mediaSession);
    H('play',function(){
      if(myState==='paused'){var b=$('startBtn');if(b)b.click();}
      if(humOn()&&!humFailed){var p=amb.play();if(p&&p.catch)p.catch(function(){});}
    });
    H('pause',function(){
      if(myState==='running'){var b=$('startBtn');if(b)b.click();}
      try{amb.pause();}catch(e){}
    });
    H('stop',function(){
      var r=$('resetTimerBtn');if(r)r.click();
    });
  }catch(e){}
}
function startAmb(){
  if(!humOn()||humFailed)return;
  var p=amb.play();
  if(p&&p.catch)p.catch(function(){humFailed=true;useFallback(true);});
}
function stopAmb(){try{amb.pause();}catch(e){}ambLive=false;}
amb.addEventListener('playing',function(){ambLive=true;pushMeta(true);});
amb.addEventListener('pause',function(){ambLive=false;});
amb.addEventListener('error',function(){humFailed=true;useFallback(true);});
alarm.addEventListener('play',function(){pushMeta(true);});
alarm.addEventListener('pause',function(){pushMeta(true);});

function quietFrames(){
  try{
    var f=$('nyalaFrame');
    var d=f&&f.contentDocument;
    if(d){
      d.querySelectorAll('audio').forEach(function(a){try{a.pause();}catch(e){}});
      var b=d.getElementById('btnSendiri');if(b)b.click();
    }
  }catch(e){}
}
function gestureUnlock(){
  document.addEventListener('pointerdown',function(){
    if((myState==='running'||myState==='done')&&humOn()&&!humFailed&&!ambLive){
      var p=amb.play();if(p&&p.catch)p.catch(function(){});
    }
  },true);
}

/* ---------- notifikasi SW (fallback hum OFF) ---------- */
function fallbackActive(){return (!humOn()||humFailed)&&(myState==='running'||myState==='paused');}
function useFallback(announce){
  if(announce&&humFailed)toastOnce(L('ℹ️ Hum tidak bisa diputar; notifikasi hitung mundur dipakai.','ℹ️ Hum cannot play; countdown notification used instead.'));
  if(fallbackActive())pushLive();else closeLive();
}
function pushLive(){
  if(!('Notification' in window)||Notification.permission!=='granted')return;
  var sec=lastSec>0?lastSec:0;
  var title='🔥 '+(myState==='running'?'':'⏸ ')+fmt(sec)+' · '+L('Fokus NYALA','NYALA Focus');
  var body=L('Mode '+modeLabel()+' · '+(myState==='running'?'sedang berjalan':'dijeda')+'. Tap untuk kembali ke NYALA.','Mode '+modeLabel()+' · '+(myState==='running'?'running':'paused')+'. Tap to return to NYALA.');
  var actions=[{action:'pause',title:myState==='running'?L('⏸ Jeda','⏸ Pause'):L('▶ Lanjut','▶ Resume')},{action:'stop',title:L('✕ Batal','✕ Cancel')}];
  if(navigator.serviceWorker&&navigator.serviceWorker.ready){
    navigator.serviceWorker.ready.then(function(reg){
      return reg.showNotification(title,{tag:TAG_LIVE,body:body,icon:ABS_ICON,badge:ABS_ICON,silent:true,data:{kind:'focus'},actions:actions});
    }).catch(function(){});
  }
}
function closeLive(){
  if(navigator.serviceWorker&&navigator.serviceWorker.ready){
    navigator.serviceWorker.ready.then(function(reg){return reg.getNotifications({tag:TAG_LIVE});})
      .then(function(l){l.forEach(function(n){n.close();});}).catch(function(){});
  }
}
var toasted=false;
function toastOnce(m){
  if(toasted)return;toasted=true;
  var b=$('toasts');if(!b)return;
  var t=document.createElement('div');t.className='toast';t.textContent=m;
  b.appendChild(t);setTimeout(function(){t.classList.add('go');setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},320);},3200);
}

/* ---------- alarm & notifikasi selesai (SELALU baru) ---------- */
function ringAlarm(){
  try{alarm.currentTime=0;alarm.loop=true;}catch(e){}
  var p=alarm.play();if(p&&p.catch)p.catch(function(){});
  clearTimeout(alarmTimer);alarmTimer=setTimeout(stopAlarm,30000);
  if(navigator.vibrate){
    navigator.vibrate([500,250,500,250,800]);
    clearInterval(vibTimer);
    vibTimer=setInterval(function(){if(navigator.vibrate)navigator.vibrate([500,250,500]);},2600);
    setTimeout(function(){clearInterval(vibTimer);},30000);
  }
}
function stopAlarm(){
  clearTimeout(alarmTimer);clearInterval(vibTimer);
  if(navigator.vibrate)navigator.vibrate(0);
  alarm.loop=false;try{alarm.pause();}catch(e){}
  pushMeta(true);
}
function alertDone(){
  closeDone(); /* buang yang lama dulu agar yang muncul pasti baru */
  setTimeout(function(){
    if(!('Notification' in window)||Notification.permission!=='granted')return;
    var opts={tag:TAG_DONE,icon:ABS_ICON,badge:ABS_ICON,silent:false,
      body:L('Alhamdulillah, satu sesi tuntas. Rehat sebentar lalu lanjut? 🌿','Well done, session complete. Take a short break then continue? 🌿')};
    if(navigator.serviceWorker&&navigator.serviceWorker.ready){
      navigator.serviceWorker.ready.then(function(reg){
        return reg.showNotification(L('🔥 NYALA · Time’s up — sesi fokus selesai','🔥 NYALA · Time’s up — focus session done'),opts);
      }).catch(function(){});
    }else{
      try{new Notification(L('🔥 NYALA · Time’s up — sesi fokus selesai','🔥 NYALA · Time’s up — focus session done'),opts);}catch(e){}
    }
  },80);
}
function closeDone(){
  if(navigator.serviceWorker&&navigator.serviceWorker.ready){
    navigator.serviceWorker.ready.then(function(reg){return reg.getNotifications({tag:TAG_DONE});})
      .then(function(l){l.forEach(function(n){n.close();});}).catch(function(){});
  }
}

/* ---------- transisi state ---------- */
function enterRunning(sec){
  myState='running';stable=0;lastSec=sec;
  deadline=Date.now()+sec*1000;   /* <- sumber kebenaran selesai */
  quietFrames();startAmb();pushMeta(true);
  if(fallbackActive())pushLive();else closeLive();
  document.title='🔥 '+fmt(sec)+' · NYALA';
}
function enterPaused(sec){
  myState='paused';lastSec=sec;deadline=0;
  pushMeta(true);
  if(fallbackActive())pushLive();
  document.title='⏸ '+fmt(sec)+' · NYALA';
}
function enterIdle(clearDone){
  myState='idle';stable=0;lastSec=-1;deadline=0;expiredAt=0;
  stopAlarm();stopAmb();closeLive();
  if(clearDone)closeDone();
  pushMeta(true);
  document.title=origTitle;
}
function complete(){
  if(myState==='done')return;
  myState='done';expiredAt=Date.now();deadline=0;
  closeLive();                 /* notifikasi berjalan hilang seketika */
  pushMeta(true);
  alertDone();                 /* notifikasi selesai BARU + suara sistem */
  ringAlarm();                 /* alarm WAV + getar */
  document.title=origTitle;
  clearTimeout(expiredKeepTimer);
  expiredKeepTimer=setTimeout(function(){   /* setelah 60 dtk, matikan hum/kartu expired */
    if(myState==='done'){stopAmb();pushMeta(true);}
  },60000);
}

/* ---------- tombol hum ---------- */
function injectHumToggle(){
  if($('fnHum'))return;
  var row=document.querySelector('.timer-btns');
  if(!row)return;
  var b=document.createElement('button');
  b.id='fnHum';b.type='button';b.className='btn ghost small';
  row.appendChild(b);
  function paint(){
    b.textContent=humOn()?L('🎧 Hum fokus: ON','🎧 Focus hum: ON'):L('🔇 Hum fokus: OFF','🔇 Focus hum: OFF');
    b.title=L('Ambience lembut mengaktifkan kartu media gelap NYALA di shade','Gentle ambience enables the dark NYALA media card in the shade');
  }
  b.addEventListener('click',function(){
    setHum(!humOn());paint();
    if(humOn()){humFailed=false;startAmb();closeLive();}
    else{stopAmb();useFallback(false);}
    pushMeta(true);
  });
  paint();
}

/* ---------- pengamat DOM + deadline ---------- */
function watch(){
  var txt=$('timeText');
  var sec=txt?parseSec(txt.textContent):-1;

  if(myState==='done'){
    pushMeta(); /* pencacah -MM:SS di kartu media */
    return;
  }
  if(myState==='running'){
    /* selesai: deadline lewat ATAU teks menyentuh 0 */
    if(sec===0||(deadline&&Date.now()>=deadline-150)){complete();return;}
    /* user menekan Ulang / ganti mode: teks melompat naik & tombol kembali "Mulai" */
    if(lastSec>=0&&sec>lastSec+2&&/Mulai|Start/.test(startBtnLabel())){enterIdle(false);return;}
    if(sec===lastSec){stable++;if(stable>=4){enterPaused(sec);return;}}
    stable=0;lastSec=sec;
    pushMeta();
    document.title='🔥 '+fmt(sec)+' · NYALA';
    if(fallbackActive()&&(++tick%8===0))pushLive(); /* refresh ~5 dtk */
    return;
  }
  if(myState==='paused'){
    if(sec===0||(deadline&&Date.now()>=deadline-150)){complete();return;}
    if(lastSec>=0&&sec<lastSec)enterRunning(sec);
    else if(lastSec>=0&&sec>lastSec+2&&/Mulai|Start/.test(startBtnLabel()))enterIdle(false);
    else lastSec=sec;
    if(fallbackActive()&&(++tick%8===0))pushLive();
    return;
  }
  /* idle: deteksi mulai */
  if(sec>0){
    if(lastSec>=0&&sec<lastSec)enterRunning(sec);
    else lastSec=sec;
  }
}
/* penjaga deadline independen (tetap jalan walau watch terlambat) */
setInterval(function(){
  if(myState==='running'&&deadline&&Date.now()>=deadline-150)complete();
},1000);

/* ---------- hook ---------- */
function hook(){
  ['startBtn','adhanBtn','qaGas'].forEach(function(id){
    var b=$(id);
    if(!b)return;
    b.addEventListener('click',function(){
      if(myState==='done'){stopAlarm();closeDone();}
      if('Notification' in window&&Notification.permission==='default'){try{Notification.requestPermission();}catch(e){}}
      startAmb();
      setTimeout(watch,120);
    },true);
  });
  var r=$('resetTimerBtn');
  if(r)r.addEventListener('click',function(){enterIdle(true);},true);
  if(navigator.serviceWorker){
    navigator.serviceWorker.addEventListener('message',function(e){
      var d=e.data||{};
      if(d.type!=='NOTIF_ACTION')return;
      if(d.tag===TAG_DONE){stopAlarm();closeDone();if(myState==='done')enterIdle(false);return;}
      if(d.tag===TAG_LIVE){
        if(d.action==='pause'){var b=$('startBtn');if(b)b.click();}
        else if(d.action==='stop'){var rr=$('resetTimerBtn');if(rr)rr.click();}
      }
    });
  }
}

function init(){
  bindHandlers();
  hook();
  gestureUnlock();
  injectHumToggle();
  setInterval(watch,600);
  setInterval(function(){if(myState==='done')pushMeta();},1000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)watch();});
  window.addEventListener('pagehide',function(){enterIdle(false);});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
