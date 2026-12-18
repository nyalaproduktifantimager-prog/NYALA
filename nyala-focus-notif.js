// nyala-focus-notif.js v18 - UNGGAH MENIMPA file ini di folder /nyala/ hosting.
// Perbaikan v18: bunyi selesai sesi = "confetti bell" lembut tapi JELAS (puncak 0.95,
// fade-in 0.05 dtk, volume elemen 1), dan hum hutan otomatis BERHENTI saat sesi selesai
// supaya tidak menutupi bunyi selesai. Semua fitur v16 tetap: pill Hum di kartu Fokus,
// kartu media berdetak, notifikasi hitung mundur, notifikasi selesai + Stop Alarm 3 tempat.
(function(){
'use strict';
if(window.__nyalaFocusNotif)return;window.__nyalaFocusNotif=true;
if(window.top!==window)return;
window.NYALA_FOCUS_VERSION='18';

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

/* ---------- WAV ---------- */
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
/* v18: confetti-bell - timbre sine lembut, level jelas, fade-in sangat pendek */
function alarmUrl(){
  var rate=22050,dur=2.8,n=Math.floor(rate*dur),f=new Float32Array(n);
  function bell(t0,hz,amp,dec){
    var i0=Math.floor(t0*rate),len=Math.floor(rate*1.2);
    for(var i=0;i<len&&i0+i<n;i++){
      var t=i/rate,e=Math.exp(-t*dec);
      var s=Math.sin(2*Math.PI*hz*t)+0.4*Math.sin(2*Math.PI*hz*2*t)+0.2*Math.sin(2*Math.PI*hz*3*t);
      f[i0+i]+=amp*e*s;
    }
  }
  function sparkle(t0,amp){
    var i0=Math.floor(t0*rate),len=Math.floor(rate*0.06);
    for(var i=0;i<len&&i0+i<n;i++){
      var t=i/rate,e=Math.sin(Math.PI*t/0.06);
      f[i0+i]+=amp*e*((Math.random()*2-1)*0.5+Math.sin(2*Math.PI*5200*t)*0.5);
    }
  }
  bell(0.00,1046.5,0.55,3.6);sparkle(0.10,0.20);
  bell(0.16,1318.5,0.50,3.6);sparkle(0.26,0.18);
  bell(0.32,1568.0,0.50,3.6);sparkle(0.42,0.20);
  bell(0.48,2093.0,0.55,3.2);
  bell(0.72,1568.0,0.32,4.0);bell(0.92,2093.0,0.36,3.8);
  bell(1.20,523.25,0.34,2.8);
  bell(1.50,1318.5,0.44,3.6);sparkle(1.60,0.16);
  bell(1.66,1568.0,0.44,3.6);sparkle(1.76,0.16);
  bell(1.82,2093.0,0.50,3.2);
  bell(2.10,1568.0,0.30,4.0);bell(2.28,2093.0,0.34,3.8);
  bell(2.50,1046.5,0.38,3.0);
  sparkle(2.62,0.14);sparkle(2.68,0.14);
  var peak=0,i;
  for(i=0;i<n;i++){var a=Math.abs(f[i]);if(a>peak)peak=a;}
  var g=peak>0?0.95/peak:1;
  var fi=Math.floor(rate*0.05),fo=Math.floor(rate*0.18);
  for(i=0;i<n;i++){var v=f[i]*g;if(i<fi)v*=i/fi;if(i>n-fo)v*=(n-i)/fo;f[i]=v;}
  return URL.createObjectURL(wavBlob(f,rate));
}

/* ---------- deteksi perayaan bawaan app.js ---------- */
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

/* ---------- resolusi file hum ---------- */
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

/* ---------- elemen audio ---------- */
var amb=new Audio();amb.loop=true;amb.preload='auto';amb.volume=0;amb.setAttribute('playsinline','');
var alarm=new Audio();alarm.preload='auto';alarm.src=alarmUrl();alarm.volume=1;alarm.setAttribute('playsinline','');
var ambLive=false,audioFailed=false,fadeTimer=0,alarmTimer=0,vibTimer=0;
function cacheHumOnce(){try{if(humCached||!humResolved||!window.caches)return;humCached=true;
  fetch(humResolved).then(function(r){return r.ok?r.blob():null;}).then(function(b){if(!b)return;
    return caches.open(CACHE).then(function(c){return c.put(humResolved,new Response(b,{headers:{'Content-Type':'audio/mpeg'}}));});}).catch(function(){});}catch(e){}}
function armAmb(cb){
  probeHum(function(url){
    if(!url){audioFailed=true;paintHum();
      toastOnce(L('! File hum belum terjangkau. Tap Hum untuk coba lagi.','! Hum file unreachable. Tap Hum to retry.'));
      if(cb)cb(false);return;}
    audioFailed=false;
    if(amb.getAttribute('src')!==url)amb.src=url;
    paintHum();if(cb)cb(true);
  });
}
amb.addEventListener('canplay',safe(cacheHumOnce),{once:true});
amb.addEventListener('error',safe(function(){audioFailed=true;paintHum();humResolved=null;
  probeHum(function(u){if(u){setSaved(u);applySrc();}else toastOnce(L('! File hum belum terjangkau.','! Hum file unreachable.'));});}));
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

/* ---------- state ---------- */
var myState='idle',lastSec=-1,stable=0,deadline=0,expiredAt=0,origTitle=document.title;
var lastMetaKey='',lastPushSec=-1,keepTimer=0;
function currentSecForMeta(){var txt=$('timeText');var sec=txt?parseSec(txt.textContent):-1;return sec>0?sec:(lastSec>0?lastSec:0);}

/* ---------- Media Session ---------- */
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

/* ---------- banner stop alarm ---------- */
function showAlarmBar(){try{if($('fnAlarmBar'))return;var d=document.createElement('div');d.id='fnAlarmBar';
  d.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:90px;z-index:9500;display:flex;gap:10px;align-items:center;background:linear-gradient(120deg,#b76e79,#9c5a66);color:#fff;border-radius:999px;padding:10px 16px;box-shadow:0 10px 26px rgba(0,0,0,.5);font:700 .82rem "Plus Jakarta Sans",sans-serif;';
  d.innerHTML='<span>'+L('Sesi fokus selesai','Focus session complete')+'</span><button type="button" style="border:none;background:#fff;color:#9c5a66;border-radius:999px;padding:7px 14px;font-weight:800;cursor:pointer;">'+L('Stop Alarm','Stop Alarm')+'</button>';
  d.querySelector('button').addEventListener('click',safe(function(){stopAlarm();closeDone();if(myState==='done')enterIdle(false);}));
  document.body.appendChild(d);}catch(e){}}
function hideAlarmBar(){var d=$('fnAlarmBar');if(d)d.remove();}

/* ---------- HUM pill di kartu Fokus ---------- */
var HUM_ROW_ID='fnHumRow',HUM_BTN_ID='fnHum';
var SVG_HP='<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.6"/><rect x="17" y="14" width="4" height="6" rx="1.6"/></svg>';
var SVG_WARN='<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 20h20z"/><line x1="12" y1="10" x2="12" y2="14"/><line x1="12" y1="17" x2="12" y2="17.01"/></svg>';
function injectHumStyle(){try{if($('fnHumStyle'))return;var s=document.createElement('style');s.id='fnHumStyle';
  s.textContent='#fnHumRow{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px;padding:10px 12px;border-radius:14px;background:rgba(212,165,165,.05);border:1px dashed rgba(212,165,165,.28);}'
   +'#fnHumRow .hr-label{display:inline-flex;align-items:center;gap:7px;font:700 .82rem/1.2 "Plus Jakarta Sans",sans-serif;color:#caa0a6;}'
   +'#fnHumRow .hr-label svg{color:#d4a5a5;flex:0 0 auto;}'
   +'#fnHumRow .hum-toggle{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:98px;padding:8px 14px;border-radius:999px;font:800 .78rem/1 "Plus Jakarta Sans",sans-serif;cursor:pointer;border:1px solid transparent;outline:none;transition:transform .12s ease,background .2s ease,color .2s ease;}'
   +'#fnHumRow .hum-toggle:active{transform:scale(.96);}'
   +'#fnHumRow .hum-toggle[data-state="on"]{background:linear-gradient(120deg,#b76e79,#9c5a66);color:#fff;box-shadow:0 3px 0 #6f3f49;}'
   +'#fnHumRow .hum-toggle[data-state="off"]{background:rgba(0,0,0,.25);color:#b79aa0;border-color:rgba(212,165,165,.3);}'
   +'#fnHumRow .hum-toggle[data-state="err"]{background:rgba(229,199,134,.14);color:#e5c786;border-color:rgba(229,199,134,.4);}'
   +'#fnHumRow .hum-dot{width:8px;height:8px;border-radius:50%;flex:0 0 auto;}'
   +'#fnHumRow .hum-dot.on{background:#e5c786;box-shadow:0 0 0 0 rgba(229,199,134,.55);animation:fnHumPulse 1.8s ease-out infinite;}'
   +'#fnHumRow .hum-dot.off{background:#6b5659;}'
   +'@keyframes fnHumPulse{0%{box-shadow:0 0 0 0 rgba(229,199,134,.55)}70%{box-shadow:0 0 0 7px rgba(229,199,134,0)}100%{box-shadow:0 0 0 0 rgba(229,199,134,0)}}';
  (document.head||document.documentElement).appendChild(s);}catch(e){}}
function cleanupOldHum(){try{
  ['fnHumChip','fnHumPill'].forEach(function(id){var e=$(id);if(e&&e.parentNode)e.parentNode.removeChild(e);});
  var old=$(HUM_BTN_ID);if(old&&(!old.parentElement||old.parentElement.id!==HUM_ROW_ID)&&old.parentNode)old.parentNode.removeChild(old);
  var rows=document.querySelectorAll('#'+HUM_ROW_ID);for(var i=1;i<rows.length;i++){if(rows[i].parentNode)rows[i].parentNode.removeChild(rows[i]);}
}catch(e){}}
function mountHum(){
  try{
    var side=qs('#fokus .focus-side')||qs('.focus-side');
    if(!side)return false;
    cleanupOldHum();
    var row=$(HUM_ROW_ID);
    if(row&&row.parentElement===side){paintHum();return true;}
    if(row&&row.parentNode)row.parentNode.removeChild(row);
    row=document.createElement('div');row.id=HUM_ROW_ID;
    var lab=document.createElement('span');lab.className='hr-label';lab.innerHTML=SVG_HP+'<span>'+L('Suasana fokus','Focus ambience')+'</span>';
    var btn=document.createElement('button');btn.id=HUM_BTN_ID;btn.type='button';btn.className='hum-toggle';btn.setAttribute('data-state','off');
    btn.addEventListener('click',safe(onHumTap));
    row.appendChild(lab);row.appendChild(btn);
    var tomato=side.querySelector('.tomato-row');
    if(tomato)side.insertBefore(row,tomato);else side.appendChild(row);
    paintHum();return true;
  }catch(e){return false;}
}
function paintHum(){
  var b=$(HUM_BTN_ID);if(!b)return;
  var src=window.NYALA_HUM_STATUS.resolved||getSaved()||HUM_DEFAULT;
  var st,txt,al;
  if(audioFailed){st='err';txt=SVG_WARN+'<span>'+L('Coba lagi','Retry')+'</span>';al=L('Audio gagal dimuat - tap untuk coba lagi','Audio failed - tap to retry');}
  else if(humOn()){st='on';txt='<span class="hum-dot on"></span><span>'+L('Hutan','Forest')+'</span>';al=L('Suasana hutan aktif - tap untuk senyap','Forest ambience on - tap to mute');}
  else{st='off';txt='<span class="hum-dot off"></span><span>'+L('Senyap','Silent')+'</span>';al=L('Senyap - tap untuk nyalakan suasana hutan','Silent - tap to enable forest ambience');}
  b.setAttribute('data-state',st);b.innerHTML=txt;b.setAttribute('aria-pressed',st==='on'?'true':'false');
  b.title=al+' | '+src;b.setAttribute('aria-label',al);
}
function onHumTap(){
  if(audioFailed){audioFailed=false;applySrc();if(myState==='running'||myState==='done')playAmbSync();paintHum();return;}
  var on=!humOn();setHum(on);paintHum();
  if(on){if(myState==='running'||myState==='done')playAmbSync();closeLive();}
  else{stopAmb();pushMeta(true);if(myState==='running'||myState==='paused')pushLiveForce();}
}
var healQueued=false;
function healHum(){try{
  cleanupOldHum();
  var row=$(HUM_ROW_ID),btn=$(HUM_BTN_ID);
  if(!row||row.parentElement!==(qs('#fokus .focus-side')||qs('.focus-side'))||!btn)mountHum();
  else paintHum();
}catch(e){}}
function queueHeal(){if(healQueued)return;healQueued=true;setTimeout(function(){healQueued=false;healHum();},0);}

/* ---------- notifikasi ---------- */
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
function ringAlarm(){
  try{alarm.currentTime=0;alarm.loop=true;alarm.volume=1;}catch(e){}
  pushMeta(true);
  var p=alarm.play();if(p&&p.catch)p.catch(function(){});
  clearTimeout(alarmTimer);alarmTimer=setTimeout(safe(stopAlarm),60000);
  try{if(navigator.vibrate){navigator.vibrate([250,180,250]);clearInterval(vibTimer);
    vibTimer=setInterval(function(){try{if(navigator.vibrate)navigator.vibrate([250,180,250]);}catch(e){}},4200);
    setTimeout(function(){clearInterval(vibTimer);},60000);}}catch(e){}
  showAlarmBar();
}
function stopAlarm(){clearTimeout(alarmTimer);clearInterval(vibTimer);
  try{if(navigator.vibrate)navigator.vibrate(0);}catch(e){}
  alarm.loop=false;try{alarm.pause();}catch(e){}hideAlarmBar();pushMeta(true);}

/* ---------- transisi ---------- */
function quietFrames(){try{var f=$('nyalaFrame'),d=f&&f.contentDocument;
  if(d)d.querySelectorAll('audio').forEach(function(a){try{a.pause();}catch(e){}});}catch(e){}}
function enterRunning(sec){myState='running';stable=0;lastSec=sec;deadline=Date.now()+sec*1000;quietFrames();
  if(humOn())playAmbSync();
  pushMeta(true);if(fallbackActive())pushLiveForce();else closeLive();document.title='Fokus '+fmt(sec)+' - NYALA';}
function enterPaused(sec){myState='paused';lastSec=sec;deadline=0;pushMeta(true);
  if(fallbackActive())pushLiveForce();document.title='|| '+fmt(sec)+' - NYALA';}
function enterIdle(clearDone){myState='idle';stable=0;lastSec=-1;deadline=0;expiredAt=0;
  stopAlarm();stopAmb();closeLive();if(clearDone)closeDone();pushMeta(true);document.title=origTitle;}
function complete(){
  if(myState==='done')return;
  myState='done';expiredAt=Date.now();deadline=0;
  stopAmb(); /* v18: hum berhenti agar confetti-bell terdengar jelas */
  closeLive();pushMeta(true);alertDone();
  setTimeout(safe(function(){
    if(myState!=='done')return;
    if(!detectCelebration())ringAlarm();else showAlarmBar();
  }),180);
  document.title=origTitle;
  clearTimeout(keepTimer);
  keepTimer=setTimeout(safe(function(){if(myState==='done'){stopAmb();stopAlarm();pushMeta(true);}}),90000);
}

/* ---------- pengamat ---------- */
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

/* ---------- hook & SW ---------- */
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
  try{var tgt=qs('#fokus')||document.body;
    if('MutationObserver' in window)new MutationObserver(safe(queueHeal)).observe(tgt,{childList:true,subtree:true});}catch(e){}
}

function init(){
  bindHandlers();hook();applySrc();injectHumStyle();mountHum();
  setInterval(safe(function(){if(myState==='done')pushMeta();}),1000);
  document.addEventListener('visibilitychange',safe(function(){if(!document.hidden)watchSafe();}));
  window.addEventListener('pagehide',safe(function(){enterIdle(false);}));
  probeHum(function(){paintHum();});
  try{console.log('[NYALA] focus-notif v18 loaded');}catch(e){}
}
try{if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',safe(init));else safe(init)();}
catch(e){setTimeout(safe(init),1000);}
})();
