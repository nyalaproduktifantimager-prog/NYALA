/* nyala-focus-notif.js v7 — Suara alam, no-sound option, alarm gentle, countdown live di notif. */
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

/* Mode: 'nature' | 'off' (no sound at all) */
function humMode(){try{return localStorage.getItem(HUM_KEY)||'nature';}catch(e){return 'nature';}}
function setHumMode(v){try{localStorage.setItem(HUM_KEY,v);}catch(e){}}
function hasAudio(){return humMode()==='nature';}

/* ---------- WAV generator: birdsong + breeze ---------- */
function wavBlob(samples,rate){
  var n=samples.length,buf=new ArrayBuffer(44+n*2),v=new DataView(buf);
  function ws(o,s){for(var i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));}
  ws(0,'RIFF');v.setUint32(4,36+n*2,true);ws(8,'WAVE');ws(12,'fmt ');
  v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);
  ws(36,'data');v.setUint32(40,n*2,true);
  for(var i=0;i<n;i++){var s=Math.max(-1,Math.min(1,samples[i]));v.setInt16(44+i*2,s<0?s*0x8000:s*0x7FFF,true);}
  return new Blob([buf],{type:'audio/wav'});
}

/* Generate 8-second nature loop: layered bird chirps + soft wind/breeze */
function natureUrl(){
  var rate=22050,dur=8,n=Math.floor(rate*dur),f=new Float32Array(n);
  /* Base: very soft pink noise (wind/breeze feel) */
  var last=0;
  for(var i=0;i<n;i++){
    var w=(Math.random()*2-1)*0.015;
    last=(last+w)/1.01;
    f[i]=last*0.8;
  }
  /* Bird chirp helper: short frequency sweep with envelope */
  function chirp(startHz,endHz,t0,t1,amp){
    var i0=Math.floor(t0*rate),i1=Math.floor(t1*rate),len=i1-i0;
    if(len<=0)return;
    for(var i=i0;i<i1&&i<n;i++){
      var p=(i-i0)/len;
      var hz=startHz+(endHz-startHz)*p;
      var env=Math.sin(Math.PI*p); /* bell curve envelope */
      env*=env; /* sharper attack/decay */
      f[i]+=amp*env*Math.sin(2*Math.PI*hz*(i-i0)/rate);
      /* Add slight harmonic for realism */
      f[i]+=amp*0.3*env*Math.sin(4*Math.PI*hz*(i-i0)/rate);
    }
  }
  /* Multiple birds at different positions in the stereo field (mono here but varied timing/pitch) */
  /* Bird A: high-pitched quick trills */
  chirp(2800,3600,0.3,0.45,0.12);
  chirp(3200,2900,0.5,0.62,0.10);
  chirp(2700,3400,1.8,1.95,0.11);
  chirp(3100,2800,2.1,2.25,0.09);
  chirp(2900,3500,4.5,4.7,0.12);
  chirp(3300,3000,4.9,5.05,0.10);
  chirp(2800,3600,6.2,6.4,0.11);
  chirp(3100,2700,6.6,6.75,0.09);
  /* Bird B: mid-range two-note calls */
  chirp(1800,2200,0.8,1.0,0.08);
  chirp(2100,1700,1.1,1.25,0.07);
  chirp(1900,2300,3.0,3.2,0.08);
  chirp(2200,1800,3.3,3.45,0.07);
  chirp(1800,2100,5.5,5.7,0.08);
  chirp(2000,1750,5.8,5.95,0.07);
  /* Bird C: distant low cooing */
  chirp(900,1100,1.5,1.8,0.04);
  chirp(1050,850,4.0,4.3,0.04);
  chirp(950,1150,6.8,7.1,0.035);
  /* Gentle amplitude modulation (like leaves rustling) */
  for(var i=0;i<n;i++){
    var mod=0.85+0.15*Math.sin(2*Math.PI*0.15*i/rate);
    f[i]*=mod;
  }
  /* Cross-fade for seamless loop */
  var fade=Math.floor(rate*0.4);
  for(var k=0;k<fade;k++){
    var g=k/fade;
    f[k]*=g;
    f[n-1-k]*=g;
    /* Blend tail into head for smoothness */
    f[k]+=f[n-fade+k]*(1-g)*0.5;
  }
  return URL.createObjectURL(wavBlob(f,rate));
}

/* Alarm: gentle chime sequence (piano-like tones, NOT harsh beeps) */
function alarmUrl(){
  var rate=22050,dur=4.5,f=new Float32Array(Math.floor(rate*dur));
  /* Fade-in over first 3 seconds so it doesn't startle */
  function note(t0,t1,hz,peakAmp){
    var i0=Math.floor(t0*rate),i1=Math.floor(t1*rate);
    for(var i=i0;i<i1&&i<f.length;i++){
      var t=(i-i0)/(i1-i0);
      /* Global fade-in: ramp from 0 to full over first 3s of total duration */
      var globalFade=Math.min(1,(i/rate)/3.0);
      /* Note envelope: quick attack, slow release */
      var env=t<0.05?t/0.05:Math.pow(1-(t-0.05)/0.95,2);
      var amp=peakAmp*env*globalFade;
      /* Fundamental + 2nd & 3rd harmonic for warmth */
      f[i]+=amp*Math.sin(2*Math.PI*hz*i/rate);
      f[i]+=amp*0.4*Math.sin(4*Math.PI*hz*i/rate);
      f[i]+=amp*0.15*Math.sin(6*Math.PI*hz*i/rate);
    }
  }
  /* C major arpeggio: C5-E5-G5-C6, spaced gently */
  note(0.0,0.8,523.25,0.55);   /* C5 */
  note(0.5,1.3,659.25,0.50);   /* E5 */
  note(1.0,1.8,783.99,0.50);   /* G5 */
  note(1.5,2.5,1046.5,0.55);   /* C6 */
  /* Second phrase: descending */
  note(2.2,3.0,783.99,0.45);   /* G5 */
  note(2.7,3.5,659.25,0.45);   /* E5 */
  note(3.2,4.2,523.25,0.50);   /* C5 */
  return URL.createObjectURL(wavBlob(f,rate));
}

/* Audio elements */
var amb=new Audio();amb.loop=true;amb.preload='auto';amb.volume=0.35;amb.muted=false;amb.setAttribute('playsinline','');
var alarm=new Audio();alarm.preload='auto';alarm.volume=0.7;alarm.setAttribute('playsinline','');
var alarmTimer=0,vibTimer=0,ambLive=false,audioFailed=false;

/* Lazy-init sources only when needed */
var _ambReady=false,_alarmReady=false;
function ensureAmbSrc(){if(!_ambReady){amb.src=natureUrl();_ambReady=true;}}
function ensureAlarmSrc(){if(!_alarmReady){alarm.src=alarmUrl();_alarmReady=true;}}

/* ---------- State machine ---------- */
var myState='idle',lastSec=-1,stable=0,deadline=0,expiredAt=0,origTitle=document.title,tick=0,lastMetaKey='',notifUpdateCounter=0;

/* ---------- Media Session (only active in 'nature' mode) ---------- */
function metaNow(){
  if(!hasAudio())return null;
  if(myState==='running')return {t:fmt(lastSec>0?lastSec:0),a:'NYALA · '+L('Fokus ','Focus ')+modeLabel(),al:'muslimahwfh.id'};
  if(myState==='paused')return {t:'⏸ '+fmt(lastSec>0?lastSec:0),a:'NYALA · '+L('Fokus dijeda','Focus paused'),al:'muslimahwfh.id'};
  if(myState==='done'){
    var el=Math.floor((Date.now()-expiredAt)/1000);
    return {t:L('🔥 Waktu Fokus Habis','🔥 Focus Time Up'),a:'-'+fmt(el)+' · '+L('Tap ⏹ untuk stop','Tap ⏹ to stop'),al:'NYALA'};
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
    if(m&&(ambLive||myState==='done'||myState==='paused')){
      navigator.mediaSession.metadata=new MediaMetadata({
        title:m.t,artist:m.a,album:m.al,
        artwork:[{src:ABS_ICON,sizes:'512x512',type:'image/png'},{src:ABS_ICON,sizes:'192x192',type:'image/png'}]
      });
      navigator.mediaSession.playbackState=(myState==='paused'&&!ambLive)?'paused':'playing';
    }else{
      navigator.mediaSession.playbackState='none';
      try{navigator.mediaSession.metadata=null;}catch(e2){}
    }
  }catch(e){}
}
function bindHandlers(){
  if(!('mediaSession' in navigator))return;
  try{
    var H=navigator.mediaSession.setActionHandler.bind(navigator.mediaSession);
    H('play',function(){
      if(myState==='paused'){var b=$('startBtn');if(b)b.click();}
      if(hasAudio()&&!audioFailed){ensureAmbSrc();var p=amb.play();if(p&&p.catch)p.catch(function(){});}
    });
    H('pause',function(){
      if(myState==='running'){var b=$('startBtn');if(b)b.click();}
      try{amb.pause();}catch(e){}
    });
    H('stop',function(){
      /* STOP from media card: dismiss alarm + reset timer */
      stopAlarm();closeDone();
      var r=$('resetTimerBtn');if(r)r.click();
    });
  }catch(e){}
}
function startAmb(){
  if(!hasAudio()||audioFailed)return;
  ensureAmbSrc();
  var p=amb.play();
  if(p&&p.catch)p.catch(function(){audioFailed=true;toastOnce(L('ℹ️ Audio gagal diputar.','ℹ️ Audio playback failed.'));});
}
function stopAmb(){try{amb.pause();}catch(e){}ambLive=false;}
amb.addEventListener('playing',function(){ambLive=true;pushMeta(true);});
amb.addEventListener('pause',function(){ambLive=false;});
amb.addEventListener('error',function(){audioFailed=true;});

/* ---------- Notifications (always show countdown, regardless of audio mode) ---------- */
function pushLive(){
  if(!('Notification' in window)||Notification.permission!=='granted')return;
  var sec=lastSec>0?lastSec:0;
  var icon='🔥';
  var status=myState==='running'?L('berjalan','running'):L('dijeda','paused');
  var title=icon+' '+fmt(sec)+' · '+L('Fokus NYALA','NYALA Focus');
  var body=L('Mode "'+modeLabel()+'" · '+status+'. Tap untuk kembali ke NYALA.','Mode "'+modeLabel()+'" · '+status+'. Tap to return to NYALA.');
  var actions=[
    {action:'toggle',title:myState==='running'?L('⏸ Jeda','⏸ Pause'):L('▶ Lanjut','▶ Resume')},
    {action:'stop',title:L('✕ Stop','✕ Stop')}
  ];
  if(navigator.serviceWorker&&navigator.serviceWorker.ready){
    navigator.serviceWorker.ready.then(function(reg){
      return reg.showNotification(title,{tag:TAG_LIVE,body:body,icon:ABS_ICON,badge:ABS_ICON,silent:true,data:{kind:'focus'},actions:actions,rename:true});
    }).catch(function(){});
  }
}
function closeLive(){
  if(navigator.serviceWorker&&navigator.serviceWorker.ready){
    navigator.serviceWorker.ready.then(function(reg){return reg.getNotifications({tag:TAG_LIVE});})
      .then(function(l){l.forEach(function(n){n.close();});}).catch(function(){});
  }
}

/* ---------- Done notification + gentle alarm ---------- */
function alertDone(){
  closeDone();
  setTimeout(function(){
    if(!('Notification' in window)||Notification.permission!=='granted')return;
    var opts={tag:TAG_DONE,icon:ABS_ICON,badge:ABS_ICON,silent:false,requireInteraction:true,
      body:L('Alhamdulillah, sesi fokus selesai. Rehat sebentar 🌿\n\nTekan ✕ Stop untuk menghentikan alarm.','Well done, focus session complete. Take a break 🌿\n\nPress ✕ Stop to silence the alarm.'),
      actions:[{action:'dismiss',title:L('✕ Stop Alarm','✕ Stop Alarm')}]};
    if(navigator.serviceWorker&&navigator.serviceWorker.ready){
      navigator.serviceWorker.ready.then(function(reg){
        return reg.showNotification(L('🔥 NYALA · Sesi Selesai!','🔥 NYALA · Session Complete!'),opts);
      }).catch(function(){});
    }else{
      try{new Notification(L('🔥 NYALA · Sesi Selesai!','🔥 NYALA · Session Complete!'),opts);}catch(e){}
    }
  },80);
}
function closeDone(){
  if(navigator.serviceWorker&&navigator.serviceWorker.ready){
    navigator.serviceWorker.ready.then(function(reg){return reg.getNotifications({tag:TAG_DONE});})
      .then(function(l){l.forEach(function(n){n.close();});}).catch(function(){});
  }
}
function ringAlarm(){
  ensureAlarmSrc();
  try{alarm.currentTime=0;alarm.loop=true;}catch(e){}
  var p=alarm.play();if(p&&p.catch)p.catch(function(){});
  clearTimeout(alarmTimer);alarmTimer=setTimeout(stopAlarm,60000); /* max 60s auto-stop */
  if(navigator.vibrate){
    navigator.vibrate([300,200,300]);
    clearInterval(vibTimer);
    vibTimer=setInterval(function(){if(navigator.vibrate)navigator.vibrate([300,200,300]);},4000);
    setTimeout(function(){clearInterval(vibTimer);},60000);
  }
}
function stopAlarm(){
  clearTimeout(alarmTimer);clearInterval(vibTimer);
  if(navigator.vibrate)navigator.vibrate(0);
  alarm.loop=false;try{alarm.pause();}catch(e){}
  pushMeta(true);
}

/* ---------- Toast ---------- */
var toasted=false;
function toastOnce(m){
  if(toasted)return;toasted=true;
  var b=$('toasts');if(!b)return;
  var t=document.createElement('div');t.className='toast';t.textContent=m;
  b.appendChild(t);setTimeout(function(){t.classList.add('go');setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},320);},3200);
}

/* ---------- Quiet other frames ---------- */
function quietFrames(){
  try{
    var f=$('nyalaFrame');
    var d=f&&f.contentDocument;
    if(d){d.querySelectorAll('audio').forEach(function(a){try{a.pause();}catch(e){}});}
  }catch(e){}
}

/* ---------- State transitions ---------- */
function enterRunning(sec){
  myState='running';stable=0;lastSec=sec;
  deadline=Date.now()+sec*1000;
  quietFrames();
  if(hasAudio())startAmb();
  pushMeta(true);
  pushLive(); /* Always show countdown notification */
  document.title='🔥 '+fmt(sec)+' · NYALA';
}
function enterPaused(sec){
  myState='paused';lastSec=sec;deadline=0;
  pushMeta(true);
  pushLive();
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
  /* Auto-clear expired card after 90s if user hasn't interacted */
  clearTimeout(complete._keepTimer);
  complete._keepTimer=setTimeout(function(){
    if(myState==='done'){stopAmb();stopAlarm();closeDone();pushMeta(true);}
  },90000);
}

/* ---------- Hum toggle button (3 modes: Nature / Off) ---------- */
function injectHumToggle(){
  if($('fnHum'))return;
  var row=document.querySelector('.timer-btns');
  if(!row)return;
  var b=document.createElement('button');
  b.id='fnHum';b.type='button';b.className='btn ghost small';
  row.appendChild(b);
  function paint(){
    var mode=humMode();
    if(mode==='nature')b.textContent=L('🎧 Alam: ON','🎧 Nature: ON');
    else b.textContent=L('🔇 No Sound','🔇 No Sound');
    b.title=L('Suara burung & angin menemani fokus. Klik untuk ganti.','Birdsong & breeze accompany your focus. Click to toggle.');
  }
  b.addEventListener('click',function(){
    var cur=humMode();
    if(cur==='nature'){setHumMode('off');stopAmb();closeLive();}
    else{setHumMode('nature');audioFailed=false;if(myState==='running')startAmb();}
    paint();pushMeta(true);
    if(myState==='running'||myState==='paused')pushLive();
  });
  paint();
}

/* ---------- Watch DOM + deadline ---------- */
function watch(){
  var txt=$('timeText');
  var sec=txt?parseSec(txt.textContent):-1;

  if(myState==='done'){pushMeta();return;}
  if(myState==='running'){
    if(sec===0||(deadline&&Date.now()>=deadline-200)){complete();return;}
    if(lastSec>=0&&sec>lastSec+2&&/Mulai|Start/i.test(startBtnLabel())){enterIdle(false);return;}
    if(sec===lastSec){stable++;if(stable>=5){enterPaused(sec);return;}}
    stable=0;lastSec=sec;
    pushMeta();
    document.title='🔥 '+fmt(sec)+' · NYALA';
    /* Update notification every ~5 seconds */
    if(++notifUpdateCounter>=8){notifUpdateCounter=0;pushLive();}
    return;
  }
  if(myState==='paused'){
    if(sec===0||(deadline&&Date.now()>=deadline-200)){complete();return;}
    if(lastSec>=0&&sec<lastSec)enterRunning(sec);
    else if(lastSec>=0&&sec>lastSec+2&&/Mulai|Start/i.test(startBtnLabel()))enterIdle(false);
    else lastSec=sec;
    if(++notifUpdateCounter>=8){notifUpdateCounter=0;pushLive();}
    return;
  }
  /* idle */
  if(sec>0){
    if(lastSec>=0&&sec<lastSec)enterRunning(sec);
    else lastSec=sec;
  }
}

/* Independent deadline guard */
setInterval(function(){
  if(myState==='running'&&deadline&&Date.now()>=deadline-200)complete();
},1000);

/* ---------- Service Worker message handler ---------- */
function hookSW(){
  if(!navigator.serviceWorker)return;
  navigator.serviceWorker.addEventListener('message',function(e){
    var d=e.data||{};
    if(d.type!=='NOTIF_ACTION')return;
    if(d.tag===TAG_DONE){
      stopAlarm();closeDone();
      if(myState==='done')enterIdle(false);
      return;
    }
    if(d.tag===TAG_LIVE){
      if(d.action==='toggle'){var b=$('startBtn');if(b)b.click();}
      else if(d.action==='stop'){var r=$('resetTimerBtn');if(r)r.click();}
    }
  });
}

/* ---------- Hook buttons ---------- */
function hook(){
  ['startBtn','adhanBtn','qaGas'].forEach(function(id){
    var b=$(id);
    if(!b)return;
    b.addEventListener('click',function(){
      if(myState==='done'){stopAlarm();closeDone();}
      if('Notification' in window&&Notification.permission==='default'){try{Notification.requestPermission();}catch(e){}}
      if(hasAudio()){ensureAmbSrc();var p=amb.play();if(p&&p.catch)p.catch(function(){});}
      setTimeout(watch,120);
    },true);
  });
  var r=$('resetTimerBtn');
  if(r)r.addEventListener('click',function(){enterIdle(true);},true);
  hookSW();
}

/* ---------- Gesture unlock for autoplay policy ---------- */
function gestureUnlock(){
  document.addEventListener('pointerdown',function(){
    if((myState==='running'||myState==='done')&&hasAudio()&&!audioFailed&&!ambLive){
      ensureAmbSrc();var p=amb.play();if(p&&p.catch)p.catch(function(){});
    }
  },{once:false,capture:true});
}

/* ---------- Init ---------- */
function init(){
  bindHandlers();
  hook();
  gestureUnlock();
  injectHumToggle();
  setInterval(watch,500);
  setInterval(function(){if(myState==='done')pushMeta();},1000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)watch();});
  window.addEventListener('pagehide',function(){enterIdle(false);});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
