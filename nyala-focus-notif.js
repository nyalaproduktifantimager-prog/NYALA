// nyala-focus-notif.js VERSION 15
// Hum pill DI DALAM kartu Fokus Timer (self-healing), suara konfeti app.js dihormati
// (alarm sintetik hanya cadangan), 100% ASCII, tahan-exception total.
// Privacy: hanya membaca DOM timer; key sendiri nyala_fn_*; tidak menyentuh nyala_v1.
(function(){
'use strict';
if(window.__nyalaFocusNotif)return;window.__nyalaFocusNotif=true;
if(window.top!==window)return;
window.NYALA_FOCUS_VERSION='15';

var LANG_KEY='nyala_lang',HUM_KEY='nyala_fn_hum',HUM_URL_KEY='nyala_fn_hum_url';
var TAG_LIVE='nyala-focus-live',TAG_DONE='nyala-focus-done';
var CACHE='nyala-audio-v1';
var HUM_DEFAULT='loswin23-forest-birds-and-river-585677.mp3';
var HUM_CANDIDATES=[HUM_DEFAULT,'hum-forest.mp3','assets/audio/hum-forest.mp3','audio/hum-forest.mp3',
  'https://raw.githubusercontent.com/nyalaproduktifantimager-prog/NYALA/main/loswin23-forest-birds-and-river-585677.mp3'];
var ABS_ICON=(function(){try{return new URL('icon.png',location.href).href;}catch(e){return 'icon.png';}})();
function abs(u){try{return new URL(u,location.href).href;}catch(e){return u;}}
function lang(){try{return localStorage.getItem(LANG_KEY)==='en'?'en':'id';}catch(e){return 'id';}}
function L(a,b){return lang()==='en'?b:a;}
function $(id){return document.getElementById(id);}
function qs(s){try{return document.querySelector(s);}catch(e){return null;}}
function fmt(s){s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2);}
function parseSec(t){var m=/(\d+):(\d{2})/.exec(t||'');return m?(+m[1])*60+(+m[2]):-1;}
function rawMode(){var m=$('modeLabel');return m?(m.textContent||''):'';}
function cleanMode(){return rawMode().replace(/[^\x20-\x7E]/g,' ').replace(/\s+/g,' ').trim();}
function startBtnLabel(){var b=$('startBtn');return b?(b.textContent||''):'';}
function humOn(){try{return localStorage.getItem(HUM_KEY)!=='off';}catch(e){return true;}}
function setHum(v){try{localStorage.setItem(HUM_KEY,v?'on':'off');}catch(e){}}
function getSaved(){try{return localStorage.getItem(HUM_URL_KEY)||'';}catch(e){return '';}}
function setSaved(u){try{if(u)localStorage.setItem(HUM_URL_KEY,u);}catch(e){}}
function safe(fn){return function(){try{return fn.apply(this,arguments);}catch(e){return undefined;}};}

var toasted=false;
function toastOnce(m){
  if(toasted)return;toasted=true;
  try{var b=$('toasts');if(!b)return;var t=document.createElement('div');t.className='toast';t.textContent=m;
    b.appendChild(t);setTimeout(function(){try{t.classList.add('go');}catch(e){}setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},320);},4200);}catch(e){}
}

// ---------- WAV alarm cadangan (chime lembut, fade-in) ----------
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
function alarmUrl(){
  var rate=22050,f=new Float32Array(Math.floor(rate*4.5));
  function note(t0,t1,hz,amp){var i0=Math.floor(t0*rate),i1=Math.floor(t1*rate);
    for(var i=i0;i<i1&&i<f.length;i++){var t=(i-i0)/Math.max(1,i1-i0);var gf=Math.min(1,(i/rate)/3.0);
      var env=t<0.05?t/0.05:Math.pow(1-(t-0.05)/0.95,2);var a=amp*env*gf;
      f[i]+=a*Math.sin(2*Math.PI*hz*i/rate)+a*0.4*Math.sin(4*Math.PI*hz*i/rate)+a*0.15*Math.sin(6*Math.PI*hz*i/rate);}}
  note(0,0.8,523.25,0.5);note(0.5,1.3,659.25,0.45);note(1,1.8,783.99,0.45);note(1.5,2.5,1046.5,0.5);
  note(2.2,3,783.99,0.4);note(2.7,3.5,659.25,0.4);note(3.2,4.2,523.25,0.45);
  return URL.createObjectURL(wavBlob(f,rate));
}

// ---------- deteksi perayaan bawaan app.js (konfeti/toast) ----------
function detectCelebration(){
  try{
    var c=qs('canvas.confetti, .confetti, [class*="confetti"], [id*="confetti"]');
    if(c&&c.offsetParent!==null)return true;
    var toasts=document.querySelectorAll('.toast, [class*="toast"]');
    for(var i=0;i<toasts.length;i++){var tx=(toasts[i].textContent||'');
      if(/beres|selesai|XP|tomat/i.test(tx))return true;}
  }catch(e){}
  return false;
}

// ---------- resolusi file hum (background) ----------
var humResolved=null,humCached=false;
window.NYALA_HUM_STATUS={resolved:null,tried:[]};
function applySrc(){var u=window.NYALA_HUM_STATUS.resolved||getSaved()||HUM_DEFAULT;if(amb.getAttribute('src')!==u)amb.src=u;}
function probeHum(cb){
  if(humResolved){if(cb)cb(humResolved);return;}
  function fromCache(done){if(!window.caches){done(null);return;}
    caches.open(CACHE).then(function(c){return c.keys();}).then(function(keys){
      for(var i=0;i<keys.length;i++)for(var j=0;j<HUM_CANDIDATES.length;j++)
        if(keys[i].url===abs(HUM_CANDIDATES[j])){done(keys[i].url);return;}
      done(null);}).catch(function(){done(null);});}
  function fromNetwork(done){var i=0;function next(){
      if(i>=HUM_CANDIDATES.length){window.NYALA_HUM_STATUS.tried=HUM_CANDIDATES.slice();done(null);return;}
      var u=HUM_CANDIDATES[i++];
      fetch(u,{method:'HEAD',cache:'no-store'}).then(function(r){if(r.ok){done(abs(u));return;}next();})
        .catch(function(){fetch(u,{cache:'no-store',headers:{Range:'bytes=0-1'}}).then(function(r2){
          if(r2.ok||r2.status===206){done(abs(u));}else next();}).catch(next);});}
    next();}
  fromCache(function(u){if(u){humResolved=u;window.NYALA_HUM_STATUS.resolved=u;setSaved(u);if(cb)cb(u);return;}
    fromNetwork(function(u2){humResolved=u2;window.NYALA_HUM_STATUS.resolved=u2;if(u2)setSaved(u2);if(cb)cb(u2);});});
}

// ---------- elemen audio ----------
var amb=new Audio();amb.loop=true;amb.preload='auto';amb.volume=0;amb.setAttribute('playsinline','');
var alarm=new Audio();alarm.preload='auto';alarm.src=alarmUrl();alarm.volume=0.7;alarm.setAttribute('playsinline','');
var ambLive=false,audioFailed=false,fadeTimer=0,alarmTimer=0,vibTimer=0;
function cacheHumOnce(){try{if(humCached||!humResolved||!window.caches)return;humCached=true;
  fetch(humResolved).then(function(r){return r.ok?r.blob():null;}).then(function(b){if(!b)return;
    return caches.open(CACHE).then(function(c){return c.put(humResolved,new Response(b,{headers:{'Content-Type':'audio/mpeg'}}));});}).catch(function(){});}catch(e){}}
amb.addEventListener('canplay',safe(cacheHumOnce),{once:true});
amb.addEventListener('error',safe(function(){audioFailed=true;paintHum();humResolved=null;
  probeHum(function(u){if(u){setSaved(u);applySrc();}else toastOnce(L('! File hum belum terjangkau. Tap Hum untuk coba lagi.','! Hum file unreachable. Tap Hum to retry.'));});}));
amb.addEventListener('playing',safe(function(){ambLive=true;audioFailed=false;paintHum();
  clearInterval(fadeTimer);var t0=Date.now();
  fadeTimer=setInterval(function(){var g=Math.min(1,(Date.now()-t0)/2500);amb.volume=0.5*g;if(g>=1)clearInterval(fadeTimer);},80);
  pushMeta(true);}));
amb.addEventListener('pause',safe(function(){ambLive=false;clearInterval(fadeTimer);}));
alarm.addEventListener('play',safe(function(){pushMeta(true);}));
alarm.addEventListener('pause',safe(function(){pushMeta(true);}));
function playAmbSync(){if(!humOn())return;applySrc();setMetaSync(currentSecForMeta());
  var p=amb.play();if(p&&p.catch)p.catch(function(){audioFailed=true;paintHum();humResolved=null;
    probeHum(function(u){if(u){setSaved(u);applySrc();}pushLiveForce();});});}
function stopAmb(){try{amb.pause();}catch(e){}ambLive=false;clearInterval(fadeTimer);}

// ---------- state ----------
var myState='idle',lastSec=-1,stable=0,deadline=0,expiredAt=0,origTitle=document.title;
var lastMetaKey='',lastPushSec=-1,keepTimer=0;
function currentSecForMeta(){var txt=$('timeText');var sec=txt?parseSec(txt.textContent):-1;return sec>0?sec:(lastSec>0?lastSec:0);}

// ---------- Media Session ----------
function metaNow(){
  if(myState==='running')return {t:fmt(lastSec>0?lastSec:currentSecForMeta()),a:'NYALA - Fokus '+cleanMode(),al:'muslimahwfh.id'};
  if(myState==='paused')return {t:'|| '+fmt(lastSec>0?lastSec:currentSecForMeta()),a:'NYALA - Fokus dijeda',al:'muslimahwfh.id'};
  if(myState==='done'){var el=Math.floor((Date.now()-expiredAt)/1000);return {t:'Fokus Selesai',a:'-'+fmt(el)+' - tap Stop',al:'NYALA'};}
  return null;
}
function setMetaSync(secVal){try{if(!('mediaSession' in navigator))return;
  navigator.mediaSession.metadata=new MediaMetadata({title:fmt(secVal>0?secVal:currentSecForMeta()),
    artist:'NYALA - Fokus '+cleanMode(),album:'muslimahwfh.id',
    artwork:[{src:ABS_ICON,sizes:'512x512',type:'image/png'},{src:ABS_ICON,sizes:'192x192',type:'image/png'}]});
  navigator.mediaSession.playbackState='playing';lastMetaKey='sync';}catch(e){}}
function alarmPlaying(){return !alarm.paused&&!alarm.ended;}
function pushMeta(force){try{if(!('mediaSession' in navigator))return;var m=metaNow();var key=m?(m.t+'|'+m.a):'none';
  if(!force&&key===lastMetaKey)return;lastMetaKey=key;
  if(m&&(ambLive||alarmPlaying()||myState==='done'||myState==='paused')){
    navigator.mediaSession.metadata=new MediaMetadata({title:m.t,artist:m.a,album:m.al,
      artwork:[{src:ABS_ICON,sizes:'512x512',type:'image/png'},{src:ABS_ICON,sizes:'192x192',type:'image/png'}]});
    navigator.mediaSession.playbackState=(myState==='paused'&&!ambLive&&!alarmPlaying())?'paused':'playing';
  }else{navigator.mediaSession.playbackState='none';try{navigator.mediaSession.metadata=null;}catch(e2){}}}catch(e){}}
function bindHandlers(){if(!('mediaSession' in navigator))return;try{
  var H=navigator.mediaSession.setActionHandler.bind(navigator.mediaSession);
  H('play',function(){if(myState==='paused'){var b=$('startBtn');if(b)b.click();}playAmbSync();});
  H('pause',function(){if(myState==='running'){var b=$('startBtn');if(b)b.click();}stopAmb();});
  H('stop',function(){stopAlarm();closeDone();var r=$('resetTimerBtn');if(r)r.click();});}catch(e){}}

// ---------- banner stop alarm ----------
function showAlarmBar(){try{if($('fnAlarmBar'))return;var d=document.createElement('div');d.id='fnAlarmBar';
  d.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:90px;z-index:9500;display:flex;gap:10px;align-items:center;background:linear-gradient(120deg,#b76e79,#9c5a66);color:#fff;border-radius:999px;padding:10px 16px;box-shadow:0 10px 26px rgba(0,0,0,.5);font:700 .82rem "Plus Jakarta Sans",sans-serif;';
  d.innerHTML='<span>'+L('Sesi fokus selesai','Focus session complete')+'</span><button type="button" style="border:none;background:#fff;color:#9c5a66;border-radius:999px;padding:7px 14px;font-weight:800;cursor:pointer;">'+L('Stop Alarm','Stop Alarm')+'</button>';
  d.querySelector('button').addEventListener('click',safe(function(){stopAlarm();closeDone();if(myState==='done')enterIdle(false);}));
  document.body.appendChild(d);}catch(e){}}
function hideAlarmBar(){var d=$('fnAlarmBar');if(d)d.remove();}

// ---------- HUM PILL DI DALAM KARTU (self-healing) ----------
var HUM_ID='fnHumPill';
function findControlsRow(){
  var mulai=$('startBtn');
  if(mulai&&mulai.parentElement)return mulai.parentElement;
  return qs('.timer-btns')||qs('.timer-controls')||null;
}
function makePill(){
  var b=document.createElement('button');b.id=HUM_ID;b.type='button';
  b.className='btn ghost small';
  b.style.cssText='margin-top:8px;width:100%;border:1px dashed rgba(212,165,165,.4);background:rgba(212,165,165,.06);color:#e8c4c8;border-radius:12px;padding:9px 12px;font-size:.78rem;font-weight:800;cursor:pointer;';
  b.addEventListener('click',safe(onHumTap));
  return b;
}
function injectHumPill(){
  try{
    var row=findControlsRow();
    if(row){
      var ex=$(HUM_ID);
      if(ex&&ex.parentElement===row){paintHum();return;}
      if(ex&&ex.parentElement!==row)ex.remove();
      var b=makePill();row.appendChild(b);paintHum();
      b.style.display=''; // pastikan terlihat di dalam kartu
      return;
    }
    // fallback mengambang bila kontainer belum ada
    if($('fnHumChip')){paintHum();return;}
    var c=document.createElement('button');c.id='fnHumChip';c.type='button';
    c.style.cssText='position:fixed;right:12px;bottom:96px;z-index:9450;width:48px;height:48px;border-radius:50%;border:1px solid rgba(229,199,134,.45);background:rgba(30,24,26,.92);color:#e5c786;font-size:.8rem;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 22px rgba(0,0,0,.5);cursor:pointer;';
    c.addEventListener('click',safe(onHumTap));document.body.appendChild(c);paintHum();
  }catch(e){}
}
function paintHum(){
  var b=$(HUM_ID)||$('fnHumChip');if(!b)return;
  b.textContent=audioFailed?L('Hum: gagal (tap)','Hum: failed (tap)'):(humOn()?L('Hum hutan: ON','Forest hum: ON'):L('Hum: OFF (senyap)','Hum: OFF (silent)'));
  var src=window.NYALA_HUM_STATUS.resolved||getSaved()||HUM_DEFAULT;
  b.title=(audioFailed?L('Tap untuk coba lagi','Tap to retry'):humOn()?L('Tap untuk matikan suara','Tap to mute'):L('Tap untuk nyalakan hum','Tap to enable hum'))+' | '+src;
  b.setAttribute('aria-label',b.title);
}
function onHumTap(){
  if(audioFailed){audioFailed=false;applySrc();if(myState==='running'||myState==='done')playAmbSync();paintHum();return;}
  var on=!humOn();setHum(on);paintHum();
  if(on){if(myState==='running'||myState==='done')playAmbSync();closeLive();}
  else{stopAmb();pushMeta(true);if(myState==='running'||myState==='paused')pushLiveForce();}
}
function healHum(){try{
  var row=findControlsRow();
  if(row){var ex=$(HUM_ID);if(!ex||ex.parentElement!==row)injectHumPill();}
  else{if(!$(HUM_ID)&&!$('fnHumChip'))injectHumPill();}
  paintHum();
}catch(e){}}

// ---------- notifikasi ----------
function fallbackActive(){return !ambLive&&(myState==='running'||myState==='paused');}
function pushLiveForce(){lastPushSec=-1;pushLive();}
function pushLive(){try{if(!fallbackActive())return;
  if(!('Notification' in window)||Notification.permission!=='granted')return;
  var sec=lastSec>0?lastSec:0;if(sec===lastPushSec)return;lastPushSec=sec;
  var title=(myState==='running'?'':'|| ')+fmt(sec)+' - Fokus NYALA';
  var body=L('Mode '+cleanMode()+' - '+(myState==='running'?'sedang berjalan':'dijeda')+'. Tap untuk kembali ke NYALA.','Mode '+cleanMode()+' - '+(myState==='running'?'running':'paused')+'. Tap to return to NYALA.');
  var actions=[{action:'toggle',title:myState==='running'?'Pause':'Resume'},{action:'stop',title:'Stop'}];
  if(navigator.serviceWorker&&navigator.serviceWorker.ready)
    navigator.serviceWorker.ready.then(function(reg){return reg.showNotification(title,{tag:TAG_LIVE,body:body,icon:ABS_ICON,badge:ABS_ICON,silent:true,data:{kind:'focus'},actions:actions});}).catch(function(){});
}catch(e){}}
function closeLive(){try{if(navigator.serviceWorker&&navigator.serviceWorker.ready)
  navigator.serviceWorker.ready.then(function(reg){return reg.getNotifications({tag:TAG_LIVE});}).then(function(l){l.forEach(function(n){n.close();});}).catch(function(){});}catch(e){}}
function alertDone(){closeDone();setTimeout(safe(function(){
  if(!('Notification' in window)||Notification.permission!=='granted')return;
  var opts={tag:TAG_DONE,icon:ABS_ICON,badge:ABS_ICON,silent:false,requireInteraction:true,
    body:L('Alhamdulillah, sesi fokus tuntas. Rehat sebentar. Tekan Stop Alarm untuk mematikan bunyi.','Well done, session complete. Take a break. Press Stop Alarm to silence.'),
    actions:[{action:'dismiss',title:'Stop Alarm'}],data:{kind:'focus-done'}};
  if(navigator.serviceWorker&&navigator.serviceWorker.ready)
    navigator.serviceWorker.ready.then(function(reg){return reg.showNotification('NYALA - Time up: sesi fokus selesai',opts);}).catch(function(){});
  else{try{new Notification('NYALA - Time up: sesi fokus selesai',opts);}catch(e){}}
}),80);}
function closeDone(){try{if(navigator.serviceWorker&&navigator.serviceWorker.ready)
  navigator.serviceWorker.ready.then(function(reg){return reg.getNotifications({tag:TAG_DONE});}).then(function(l){l.forEach(function(n){n.close();});}).catch(function(){});}catch(e){}}
function ringAlarmBackup(){
  try{alarm.currentTime=0;alarm.loop=true;}catch(e){}
  pushMeta(true);var p=alarm.play();if(p&&p.catch)p.catch(function(){});
  clearTimeout(alarmTimer);alarmTimer=setTimeout(safe(stopAlarm),60000);
  try{if(navigator.vibrate){navigator.vibrate([250,180,250]);clearInterval(vibTimer);
    vibTimer=setInterval(function(){try{if(navigator.vibrate)navigator.vibrate([250,180,250]);}catch(e){}},4200);
    setTimeout(function(){clearInterval(vibTimer);},60000);}}catch(e){}
  showAlarmBar();
}
function stopAlarm(){clearTimeout(alarmTimer);clearInterval(vibTimer);
  try{if(navigator.vibrate)navigator.vibrate(0);}catch(e){}
  alarm.loop=false;try{alarm.pause();}catch(e){}hideAlarmBar();pushMeta(true);}

// ---------- transisi ----------
function quietFrames(){try{var f=$('nyalaFrame'),d=f&&f.contentDocument;
  if(d)d.querySelectorAll('audio').forEach(function(a){try{a.pause();}catch(e){}});}catch(e){}}
function enterRunning(sec){myState='running';stable=0;lastSec=sec;deadline=Date.now()+sec*1000;quietFrames();
  pushMeta(true);if(fallbackActive())pushLiveForce();else closeLive();document.title='Fokus '+fmt(sec)+' - NYALA';}
function enterPaused(sec){myState='paused';lastSec=sec;deadline=0;pushMeta(true);
  if(fallbackActive())pushLiveForce();document.title='|| '+fmt(sec)+' - NYALA';}
function enterIdle(clearDone){myState='idle';stable=0;lastSec=-1;deadline=0;expiredAt=0;
  stopAlarm();stopAmb();closeLive();if(clearDone)closeDone();pushMeta(true);document.title=origTitle;}
function complete(){
  if(myState==='done')return;
  myState='done';expiredAt=Date.now();deadline=0;
  closeLive();pushMeta(true);alertDone();
  // hormati suara konfeti app.js: bila perayaan terdeteksi, jangan tabrak dengan alarmku.
  setTimeout(safe(function(){
    if(myState!=='done')return;
    if(!detectCelebration())ringAlarmBackup();   // hanya cadangan bila app.js tidak berbunyi
    else showAlarmBar();                          // tetap sediakan tombol Stop di layar
  }),180);
  document.title=origTitle;
  clearTimeout(keepTimer);
  keepTimer=setTimeout(safe(function(){if(myState==='done'){stopAmb();stopAlarm();pushMeta(true);}}),90000);
}

// ---------- pengamat ----------
var watchSafe=safe(function(){
  var txt=$('timeText');var sec=txt?parseSec(txt.textContent):-1;
  if(myState==='done'){pushMeta();return;}
  if(myState==='running'){
    if(sec===0||(deadline&&Date.now()>=deadline-150)){complete();return;}
    if(lastSec>=0&&sec>lastSec+2&&/Mulai|Start/i.test(startBtnLabel())){enterIdle(false);return;}
    if(sec===lastSec){stable++;if(stable>=5){enterPaused(sec);return;}}
    stable=0;lastSec=sec;pushMeta();document.title='Fokus '+fmt(sec)+' - NYALA';
    if(fallbackActive()&&sec%10===0)pushLive();return;}
  if(myState==='paused'){
    if(sec===0||(deadline&&Date.now()>=deadline-150)){complete();return;}
    if(lastSec>=0&&sec<lastSec){enterRunning(sec);return;}
    if(lastSec>=0&&sec>lastSec+2&&/Mulai|Start/i.test(startBtnLabel())){enterIdle(false);return;}
    lastSec=sec;if(fallbackActive()&&sec%10===0)pushLive();return;}
  if(sec>0){if(lastSec>=0&&sec<lastSec)enterRunning(sec);else lastSec=sec;}
});
setInterval(watchSafe,500);
setInterval(safe(function(){if(myState==='running'&&deadline&&Date.now()>=deadline-150)complete();}),1000);
setInterval(safe(healHum),1500);

// ---------- hook & SW ----------
function hook(){
  ['startBtn','adhanBtn','qaGas'].forEach(function(id){var b=$(id);if(!b)return;
    b.addEventListener('click',safe(function(){
      if(myState==='done'){stopAlarm();closeDone();}
      if('Notification' in window&&Notification.permission==='default'){try{Notification.requestPermission();}catch(e){}}
      playAmbSync();setTimeout(watchSafe,120);}),true);});
  var r=$('resetTimerBtn');if(r)r.addEventListener('click',safe(function(){enterIdle(true);}),true);
  if(navigator.serviceWorker)navigator.serviceWorker.addEventListener('message',safe(function(e){
    var d=e.data||{};if(d.type!=='NOTIF_ACTION')return;
    if(d.tag===TAG_DONE||d.action==='dismiss'){stopAlarm();closeDone();if(myState==='done')enterIdle(false);return;}
    if(d.tag===TAG_LIVE){if(d.action==='toggle'){var b=$('startBtn');if(b)b.click();}
      else if(d.action==='stop'){var rr=$('resetTimerBtn');if(rr)rr.click();}}
  }));
  try{'MutationObserver' in window&&new MutationObserver(safe(healHum)).observe(document.body,{childList:true,subtree:true});}catch(e){}
}

function init(){
  bindHandlers();hook();applySrc();injectHumPill();
  setInterval(safe(function(){if(myState==='done')pushMeta();}),1000);
  document.addEventListener('visibilitychange',safe(function(){if(!document.hidden)watchSafe();}));
  window.addEventListener('pagehide',safe(function(){enterIdle(false);}));
  probeHum(function(){});
  try{console.log('[NYALA] focus-notif VERSION 15 loaded');}catch(e){}
}
try{if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',safe(init));else safe(init)();}
catch(e){setTimeout(safe(init),1000);}
})();
