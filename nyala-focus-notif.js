/* nyala-focus-notif.js v8 — Audio hum = file asli hum-forest.mp3 (burung & sungai),
   alarm lembut tidak mengejutkan, kontrol stop jelas di 3 tempat, hitungan mundur
   hidup di notifikasi, dan kebersihan Media Session (tanpa notifikasi generik Chrome).
   Privacy: hanya membaca DOM timer; key sendiri nyala_fn_*; tidak menyentuh nyala_v1. */
(function(){
'use strict';
if(window.__nyalaFocusNotif)return;window.__nyalaFocusNotif=true;
if(window.top!==window)return;

var LANG_KEY='nyala_lang',HUM_KEY='nyala_fn_hum',TAG_LIVE='nyala-focus-live',TAG_DONE='nyala-focus-done';
var CACHE='nyala-audio-v1',HUM_FILE='hum-forest.mp3';
var ABS_ICON=(function(){try{return new URL('icon.png',location.href).href;}catch(e){return 'icon.png';}})();
var ABS_HUM=(function(){try{return new URL(HUM_FILE,location.href).href;}catch(e){return HUM_FILE;}})();
function lang(){try{return localStorage.getItem(LANG_KEY)==='en'?'en':'id';}catch(e){return 'id';}}
function L(a,b){return lang()==='en'?b:a;}
function $(id){return document.getElementById(id);}
function fmt(s){s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2);}
function parseSec(t){var m=/(\d+):(\d{2})/.exec(t||'');return m?(+m[1])*60+(+m[2]):-1;}
function modeLabel(){var m=$('modeLabel');return m?(m.textContent||''):'';}
function startBtnLabel(){var b=$('startBtn');return b?(b.textContent||''):'';}
function humOn(){try{return localStorage.getItem(HUM_KEY)!=='off';}catch(e){return true;}}
function setHum(v){try{localStorage.setItem(HUM_KEY,v?'on':'off');}catch(e){}}

/* ---------- WAV sintetis (hanya cadangan bila hum-forest.mp3 tidak ada) ---------- */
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
function synthNatureUrl(){
  var rate=22050,n=rate*8,f=new Float32Array(n),last=0;
  for(var i=0;i<n;i++){var w=(Math.random()*2-1)*0.015;last=(last+w)/1.01;f[i]=last*0.8;}
  function chirp(h0,h1,t0,t1,amp){
    var i0=Math.floor(t0*rate),i1=Math.floor(t1*rate);
    for(var i=i0;i<i1&&i<n;i++){
      var p=(i-i0)/Math.max(1,i1-i0),hz=h0+(h1-h0)*p,e=Math.sin(Math.PI*p);e*=e;
      f[i]+=amp*e*Math.sin(2*Math.PI*hz*(i-i0)/rate);
    }
  }
  chirp(2800,3600,0.3,0.45,0.12);chirp(3200,2900,0.5,0.62,0.10);chirp(2700,3400,1.8,1.95,0.11);
  chirp(1800,2200,0.8,1.0,0.08);chirp(900,1100,1.5,1.8,0.04);chirp(2900,3500,4.5,4.7,0.12);
  chirp(1900,2300,3.0,3.2,0.08);chirp(1050,850,4.0,4.3,0.04);chirp(2800,3600,6.2,6.4,0.11);
  var fade=Math.floor(rate*0.4);
  for(var k=0;k<fade;k++){var g=k/fade;f[k]*=g;f[n-1-k]*=g;}
  return URL.createObjectURL(wavBlob(f,rate));
}
function alarmUrl(){ /* chime lembut, fade-in 3 dtk, tidak mengejutkan */
  var rate=22050,f=new Float32Array(Math.floor(rate*4.5));
  function note(t0,t1,hz,amp){
    var i0=Math.floor(t0*rate),i1=Math.floor(t1*rate);
    for(var i=i0;i<i1&&i<f.length;i++){
      var t=(i-i0)/Math.max(1,i1-i0);
      var gf=Math.min(1,(i/rate)/3.0);
      var env=t<0.05?t/0.05:Math.pow(1-(t-0.05)/0.95,2);
      var a=amp*env*gf;
      f[i]+=a*Math.sin(2*Math.PI*hz*i/rate)+a*0.4*Math.sin(4*Math.PI*hz*i/rate)+a*0.15*Math.sin(6*Math.PI*hz*i/rate);
    }
  }
  note(0,0.8,523.25,0.5);note(0.5,1.3,659.25,0.45);note(1,1.8,783.99,0.45);note(1.5,2.5,1046.5,0.5);
  note(2.2,3,783.99,0.4);note(2.7,3.5,659.25,0.4);note(3.2,4.2,523.25,0.45);
  return URL.createObjectURL(wavBlob(f,rate));
}

/* ---------- elemen audio ---------- */
var amb=new Audio();amb.loop=true;amb.preload='auto';amb.volume=0;amb.setAttribute('playsinline','');
var alarm=new Audio();alarm.preload='auto';alarm.src=alarmUrl();alarm.volume=0.7;alarm.setAttribute('playsinline','');
var ambLive=false,audioFailed=false,ambArmed=false,humCached=false,fadeTimer=0;
var alarmTimer=0,vibTimer=0;

function armAmb(){
  if(ambArmed)return;ambArmed=true;
  amb.src=HUM_FILE; /* file asli yang kamu kirim */
}
function cacheHumOnce(){
  if(humCached||!window.caches)return;humCached=true;
  fetch(HUM_FILE).then(function(r){return r.ok?r.blob():null;}).then(function(b){
    if(!b)return;
    return caches.open(CACHE).then(function(c){return c.put(ABS_HUM,new Response(b,{headers:{'Content-Type':'audio/mpeg'}}));});
  }).catch(function(){});
}
function ambFallback(){
  if(amb.dataset.fb==='1'){audioFailed=true;pushLiveForce();return;}
  amb.dataset.fb='1';
  if(window.caches){
    caches.open(CACHE).then(function(c){return c.match(ABS_HUM);}).then(function(h){
      if(h)return h.blob().then(function(b){amb.src=URL.createObjectURL(b);retryAmb();});
      amb.src=synthNatureUrl();retryAmb();
    }).catch(function(){amb.src=synthNatureUrl();retryAmb();});
  }else{amb.src=synthNatureUrl();retryAmb();}
}
function retryAmb(){var p=amb.play();if(p&&p.catch)p.catch(function(){audioFailed=true;pushLiveForce();});}
amb.addEventListener('error',ambFallback);
amb.addEventListener('canplay',cacheHumOnce,{once:true});
amb.addEventListener('playing',function(){
  ambLive=true;
  clearInterval(fadeTimer);
  var t0=Date.now();
  fadeTimer=setInterval(function(){ /* fade-in 2,5 dtk agar tidak mendadak */
    var g=Math.min(1,(Date.now()-t0)/2500);
    amb.volume=0.5*g;
    if(g>=1)clearInterval(fadeTimer);
  },100);
  pushMeta(true);
});
amb.addEventListener('pause',function(){ambLive=false;clearInterval(fadeTimer);});
alarm.addEventListener('play',function(){pushMeta(true);});
alarm.addEventListener('pause',function(){pushMeta(true);});

/* ---------- state ---------- */
var myState='idle',lastSec=-1,stable=0,deadline=0,expiredAt=0,origTitle=document.title;
var lastMetaKey='',lastPushSec=-1,keepTimer=0;

/* ---------- Media Session ---------- */
function metaNow(){
  if(myState==='running')return {t:fmt(lastSec>0?lastSec:0),a:'NYALA · '+L('Fokus ','Focus ')+modeLabel(),al:'muslimahwfh.id'};
  if(myState==='paused')return {t:'⏸ '+fmt(lastSec>0?lastSec:0),a:'NYALA · '+L('Fokus dijeda','Focus paused'),al:'muslimahwfh.id'};
  if(myState==='done'){
    var el=Math.floor((Date.now()-expiredAt)/1000);
    return {t:L('🔥 Waktu Fokus Habis','🔥 Focus Time Up'),a:'-'+fmt(el)+' · '+L('tap ⏹ untuk stop alarm','tap ⏹ to stop alarm'),al:'NYALA'};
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
      navigator.mediaSession.playbackState=(myState==='paused'&&!ambLive&&!alarmPlaying())?'paused':'playing';
    }else if(!m||(!ambLive&&!alarmPlaying())){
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
      if(humOn()&&!audioFailed){armAmb();var p=amb.play();if(p&&p.catch)p.catch(function(){});}
    });
    H('pause',function(){
      if(myState==='running'){var b=$('startBtn');if(b)b.click();}
      try{amb.pause();}catch(e){}
    });
    H('stop',function(){ stopAlarm();closeDone();var r=$('resetTimerBtn');if(r)r.click(); });
  }catch(e){}
}
function startAmb(){
  if(!humOn()||audioFailed)return;
  armAmb();
  pushMeta(true); /* metadata dulu, baru play => tidak ada sesi tanpa identitas */
  var p=amb.play();
  if(p&&p.catch)p.catch(function(){audioFailed=true;pushLiveForce();});
}
function stopAmb(){try{amb.pause();}catch(e){}ambLive=false;clearInterval(fadeTimer);}

/* ---------- banner stop alarm di dalam aplikasi ---------- */
function showAlarmBar(){
  if($('fnAlarmBar'))return;
  var d=document.createElement('div');d.id='fnAlarmBar';
  d.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:90px;z-index:9500;display:flex;gap:10px;align-items:center;background:linear-gradient(120deg,#b76e79,#9c5a66);color:#fff;border-radius:999px;padding:10px 16px;box-shadow:0 10px 26px rgba(0,0,0,.5);font:700 .82rem "Plus Jakarta Sans",sans-serif;';
  d.innerHTML='<span>'+L('⏰ Sesi fokus selesai','⏰ Focus session complete')+'</span><button type="button" style="border:none;background:#fff;color:#9c5a66;border-radius:999px;padding:7px 14px;font-weight:800;cursor:pointer;">'+L('🔕 Stop Alarm','🔕 Stop Alarm')+'</button>';
  d.querySelector('button').addEventListener('click',function(){stopAlarm();closeDone();if(myState==='done')enterIdle(false);});
  document.body.appendChild(d);
}
function hideAlarmBar(){var d=$('fnAlarmBar');if(d)d.remove();}

/* ---------- notifikasi berjalan (hitungan mundur) ---------- */
function fallbackActive(){return !ambLive&&(myState==='running'||myState==='paused');}
function pushLiveForce(){lastPushSec=-1;pushLive();}
function pushLive(){
  if(!fallbackActive())return;
  if(!('Notification' in window)||Notification.permission!=='granted')return;
  var sec=lastSec>0?lastSec:0;
  if(sec===lastPushSec)return;
  lastPushSec=sec;
  var title='🔥 '+(myState==='running'?'':'⏸ ')+fmt(sec)+' · '+L('Fokus NYALA','NYALA Focus');
  var body=L('Mode '+modeLabel()+' · '+(myState==='running'?'sedang berjalan':'dijeda')+'. Tap untuk kembali ke NYALA.','Mode '+modeLabel()+' · '+(myState==='running'?'running':'paused')+'. Tap to return to NYALA.');
  var actions=[{action:'toggle',title:myState==='running'?L('⏸ Jeda','⏸ Pause'):L('▶ Lanjut','▶ Resume')},{action:'stop',title:L('✕ Stop','✕ Stop')}];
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

/* ---------- selesai: notifikasi baru + alarm lembut + stop jelas ---------- */
function ringAlarm(){
  try{alarm.currentTime=0;alarm.loop=true;}catch(e){}
  pushMeta(true);
  var p=alarm.play();if(p&&p.catch)p.catch(function(){});
  clearTimeout(alarmTimer);alarmTimer=setTimeout(function(){stopAlarm();},60000);
  if(navigator.vibrate){
    navigator.vibrate([250,180,250]);
    clearInterval(vibTimer);
    vibTimer=setInterval(function(){if(navigator.vibrate)navigator.vibrate([250,180,250]);},4200);
    setTimeout(function(){clearInterval(vibTimer);},60000);
  }
  showAlarmBar();
}
function stopAlarm(){
  clearTimeout(alarmTimer);clearInterval(vibTimer);
  if(navigator.vibrate)navigator.vibrate(0);
  alarm.loop=false;try{alarm.pause();}catch(e){}
  hideAlarmBar();pushMeta(true);
}
function alertDone(){
  closeDone();
  setTimeout(function(){
    if(!('Notification' in window)||Notification.permission!=='granted')return;
    var opts={tag:TAG_DONE,icon:ABS_ICON,badge:ABS_ICON,silent:false,requireInteraction:true,
      body:L('Alhamdulillah, sesi fokus tuntas. Rehat sebentar 🌿 Tekan "✕ Stop Alarm" untuk mematikan bunyi.','Well done, session complete. Take a break 🌿 Press "✕ Stop Alarm" to silence the sound.'),
      actions:[{action:'dismiss',title:L('✕ Stop Alarm','✕ Stop Alarm')}],
      data:{kind:'focus-done'}};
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

var toasted=false;
function toastOnce(m){
  if(toasted)return;toasted=true;
  var b=$('toasts');if(!b)return;
  var t=document.createElement('div');t.className='toast';t.textContent=m;
  b.appendChild(t);setTimeout(function(){t.classList.add('go');setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},320);},3200);
}
function quietFrames(){
  try{
    var f=$('nyalaFrame'),d=f&&f.contentDocument;
    if(d){d.querySelectorAll('audio').forEach(function(a){try{a.pause();}catch(e){}});}
  }catch(e){}
}

/* ---------- transisi ---------- */
function enterRunning(sec){
  myState='running';stable=0;lastSec=sec;
  deadline=Date.now()+sec*1000;
  quietFrames();
  if(humOn())startAmb();
  pushMeta(true);
  if(fallbackActive())pushLiveForce();else closeLive();
  document.title='🔥 '+fmt(sec)+' · NYALA';
}
function enterPaused(sec){
  myState='paused';lastSec=sec;deadline=0;
  pushMeta(true);
  if(fallbackActive())pushLiveForce();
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
  closeLive();
  pushMeta(true);
  alertDone();
  ringAlarm();
  document.title=origTitle;
  clearTimeout(keepTimer);
  keepTimer=setTimeout(function(){
    if(myState==='done'){stopAmb();stopAlarm();pushMeta(true);}
  },90000);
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
    b.textContent=humOn()?L('🎧 Hum Hutan: ON','🎧 Forest Hum: ON'):L('🔇 No Sound','🔇 No Sound');
    b.title=L('Suara hutan (burung & sungai) dari file hum-forest.mp3','Forest sound (birds & river) from hum-forest.mp3');
  }
  b.addEventListener('click',function(){
    var on=!humOn();
    setHum(on);paint();
    if(on){audioFailed=false;armAmb();if(myState==='running'||myState==='done')startAmb();closeLive();}
    else{stopAmb();pushMeta(true);if(myState==='running'||myState==='paused')pushLiveForce();}
  });
  paint();
}

/* ---------- pengamat ---------- */
function watch(){
  var txt=$('timeText');
  var sec=txt?parseSec(txt.textContent):-1;
  if(myState==='done'){pushMeta();return;}
  if(myState==='running'){
    if(sec===0||(deadline&&Date.now()>=deadline-150)){complete();return;}
    if(lastSec>=0&&sec>lastSec+2&&/Mulai|Start/i.test(startBtnLabel())){enterIdle(false);return;}
    if(sec===lastSec){stable++;if(stable>=5){enterPaused(sec);return;}}
    stable=0;lastSec=sec;
    pushMeta();
    document.title='🔥 '+fmt(sec)+' · NYALA';
    if(fallbackActive()&&(sec%15===0||sec!==lastPushSec&&Math.abs(sec-lastPushSec)>=15))pushLive();
    return;
  }
  if(myState==='paused'){
    if(sec===0||(deadline&&Date.now()>=deadline-150)){complete();return;}
    if(lastSec>=0&&sec<lastSec){enterRunning(sec);return;}
    if(lastSec>=0&&sec>lastSec+2&&/Mulai|Start/i.test(startBtnLabel())){enterIdle(false);return;}
    lastSec=sec;
    if(fallbackActive()&&sec%15===0)pushLive();
    return;
  }
  if(sec>0){
    if(lastSec>=0&&sec<lastSec)enterRunning(sec);
    else lastSec=sec;
  }
}
setInterval(function(){
  if(myState==='running'&&deadline&&Date.now()>=deadline-150)complete();
},1000);

/* ---------- hook & SW ---------- */
function hook(){
  ['startBtn','adhanBtn','qaGas'].forEach(function(id){
    var b=$(id);
    if(!b)return;
    b.addEventListener('click',function(){
      if(myState==='done'){stopAlarm();closeDone();}
      if('Notification' in window&&Notification.permission==='default'){try{Notification.requestPermission();}catch(e){}}
      if(humOn()){armAmb();pushMeta(true);var p=amb.play();if(p&&p.catch)p.catch(function(){});}
      setTimeout(watch,120);
    },true);
  });
  var r=$('resetTimerBtn');
  if(r)r.addEventListener('click',function(){enterIdle(true);},true);
  if(navigator.serviceWorker){
    navigator.serviceWorker.addEventListener('message',function(e){
      var d=e.data||{};
      if(d.type!=='NOTIF_ACTION')return;
      if(d.tag===TAG_DONE||d.action==='dismiss'){stopAlarm();closeDone();if(myState==='done')enterIdle(false);return;}
      if(d.tag===TAG_LIVE){
        if(d.action==='toggle'){var b=$('startBtn');if(b)b.click();}
        else if(d.action==='stop'){var rr=$('resetTimerBtn');if(rr)rr.click();}
      }
    });
  }
  document.addEventListener('pointerdown',function(){
    if((myState==='running'||myState==='done')&&humOn()&&!audioFailed&&!ambLive){armAmb();var p=amb.play();if(p&&p.catch)p.catch(function(){});}
  },true);
}

function init(){
  bindHandlers();
  hook();
  injectHumToggle();
  setInterval(watch,500);
  setInterval(function(){if(myState==='done')pushMeta();},1000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)watch();});
  window.addEventListener('pagehide',function(){enterIdle(false);});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
