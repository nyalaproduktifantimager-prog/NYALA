/* nyala-local-stats.js v3 - pencatatan lokal anonim + MESIN NOTIFIKASI DEVELOPER (DEVPIP v13).
   File ini sudah dimuat index.html; menimpanya mengaktifkan notifikasi tanpa script tag baru.
   Pemicu otoritatif: jumlah kirim Suara Kawan di localStorage naik, dan state share statistik.
   Cadangan: intersepsi fetch/XHR + click-capture tingkat dokumen. Relay same-origin -> ntfy server.
   ASCII-murni (tanpa emoji/karakter non-ASCII) agar kebal korupsi pipeline upload. */
(function(){
"use strict";
var STORAGE_KEY = "nyala_usage_stats_v1";
function getStats() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : { visits: [], features: {}, lastVisit: null };
  } catch(e) { return { visits: [], features: {}, lastVisit: null }; }
}
function saveStats(stats) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(stats)); } catch(e){}
}
var stats = getStats();
var now = Date.now();
stats.visits.push(now);
stats.lastVisit = now;
var cutoff = now - (90 * 24 * 60 * 60 * 1000);
stats.visits = stats.visits.filter(function(t){ return t >= cutoff; });
saveStats(stats);
window.NYALA_TRACK_FEATURE = function(featureName) {
  try {
    var s = getStats();
    if (!s.features[featureName]) s.features[featureName] = 0;
    s.features[featureName]++;
    saveStats(s);
  } catch(e){}
};
})();

(function(){
'use strict';
if(window.__nyalaDevPing)return;window.__nyalaDevPing=true;
var VERSION='v13';
var RELAYS=[
  'devping_relay.php',
  '../analytics-nyala/devping_relay.php',
  'https://muslimahwfh.id/nyala/devping_relay.php',
  'https://muslimahwfh.id/analytics-nyala/devping_relay.php'
];
var QUEUE_KEY='nyala_devping_queue';
var LOG_KEY='nyala_devping_log';
var STATS_DAY_KEY='nyala_devping_stats_sent_day';
var FB_SEEN_KEY='nyala_devping_fb_seen';
var BOOT_KEY='nyala_devping_boot_'+VERSION;
var VIEW_FB='https://muslimahwfh.id/analytics-nyala/feedback-nyala/view.php';
var VIEW_DASH='https://muslimahwfh.id/analytics-nyala/dashboard.php';
var TYPES={id:['Masukan','Pertanyaan','Laporan Bug','Apresiasi'],en:['Suggestion','Question','Bug Report','Appreciation']};
var lastPing={},statsSentDay='',fbSeen=-1,lastFbMsg='',lastFbStatePing=0;
try{statsSentDay=localStorage.getItem(STATS_DAY_KEY)||'';}catch(e){}
try{var fs=localStorage.getItem(FB_SEEN_KEY);fbSeen=(fs===null||fs===undefined||fs==='')?-1:(parseInt(fs,10)||0);}catch(e){fbSeen=-1;}

function lang(){try{return localStorage.getItem('nyala_lang')==='en'?'en':'id';}catch(e){return 'id';}}
function nowIso(){try{return new Date().toISOString();}catch(e){return String(Date.now());}}
function dayKey(){return nowIso().slice(0,10);}
function fbTodayKey(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function safe(fn){return function(){try{return fn.apply(this,arguments);}catch(e){return undefined;}};}
function log(){try{console.log.apply(console,['[NYALA][devping]'].concat([].slice.call(arguments)));}catch(e){}}
function logAdd(s){
  try{
    var a=JSON.parse(localStorage.getItem(LOG_KEY)||'[]');
    a.push(nowIso().slice(11,19)+' '+s);
    if(a.length>40)a=a.slice(-40);
    localStorage.setItem(LOG_KEY,JSON.stringify(a));
  }catch(e){}
}
function logTail(n){try{return (JSON.parse(localStorage.getItem(LOG_KEY)||'[]')).slice(-(n||14));}catch(e){return [];}}
function queue(){try{return JSON.parse(localStorage.getItem(QUEUE_KEY))||[];}catch(e){return [];}}
function saveQueue(q){try{localStorage.setItem(QUEUE_KEY,JSON.stringify(q.slice(-20)));}catch(e){}}
function storeFbSeen(){try{localStorage.setItem(FB_SEEN_KEY,String(fbSeen));}catch(e){}}

function postRelay(url,p){
  return fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)})
    .then(function(r){if(!r.ok)throw new Error('http '+r.status);return r.json();});
}
function sendRelay(p){
  var i=0;
  function next(){
    if(i>=RELAYS.length)return Promise.reject(new Error('no-relay'));
    var u=RELAYS[i++];
    return postRelay(u,p).then(function(j){
      if(j&&j.status==='ok'){return {via:u,j:j};}
      return next();
    }).catch(function(){return next();});
  }
  return next();
}
function markStatsDay(){
  statsSentDay=dayKey();
  try{localStorage.setItem(STATS_DAY_KEY,statsSentDay);}catch(e){}
}
function flush(){
  var q=queue();if(!q.length)return;
  var p=q.shift();saveQueue(q);
  sendRelay(p).then(function(v){
    logAdd('flush ok '+p.kind+' ntfy='+v.j.ntfy);
    if(p.kind==='stats'&&v.j&&v.j.ntfy)markStatsDay();
  }).catch(function(e){
    logAdd('flush fail '+e.message);
    var r=queue();r.unshift(p);saveQueue(r);
  });
  if(q.length)setTimeout(flush,1500);
}
function ping(kind,extra){
  try{
    var t=Date.now();
    if(lastPing[kind]&&t-lastPing[kind]<5000)return;
    lastPing[kind]=t;
    var ex=extra||{};
    var lines=[];
    if(ex.typeLabel)lines.push('Jenis: '+ex.typeLabel);
    if(ex.excerpt)lines.push('"'+ex.excerpt+'"');
    lines.push('Buka: '+((kind==='feedback')?VIEW_FB:VIEW_DASH));
    lines.push('-- lang='+lang()+' | '+nowIso()+' | src='+(ex.source||'?'));
    var p={
      kind:kind,
      title:(kind==='feedback')?'[NYALA] Suara Kawan baru':'[NYALA] Statistik anonim masuk',
      body:lines.join('\n')
    };
    logAdd('ping '+kind+' src='+(ex.source||'?'));
    if(!navigator.onLine){var q=queue();q.push(p);saveQueue(q);logAdd('offline -> antre');return;}
    sendRelay(p).then(function(v){
      logAdd('relay ok '+kind+' via '+v.via+' ntfy='+v.j.ntfy);
      if(kind==='stats'&&v.j&&v.j.ntfy)markStatsDay();
    }).catch(function(e){
      logAdd('relay fail '+kind+' '+e.message);
      var q2=queue();q2.push(p);saveQueue(q2);
    });
  }catch(e){logAdd('ping error '+e.message);}
}

/* pemicu 1: jumlah kirim Suara Kawan di localStorage (ditulis modul feedback saat sukses) */
function fbSentCount(){
  try{
    var s=JSON.parse(localStorage.getItem('nyala_feedback_v1')||'null');
    if(!s||!s.sent)return 0;
    return s.sent[fbTodayKey()]||0;
  }catch(e){return 0;}
}
function checkFeedback(){
  try{
    var c=fbSentCount();
    if(fbSeen<0){fbSeen=c;storeFbSeen();return;}
    if(c>fbSeen){
      fbSeen=c;storeFbSeen();
      ping('feedback',{source:'localstore',excerpt:lastFbMsg.slice(0,200)});
    }else if(c<fbSeen){
      fbSeen=c;storeFbSeen();
    }
  }catch(e){}
}
/* pemicu 2: state share statistik (tombol disabled / teks Shared / status terima kasih) */
function statsShared(){
  var b=document.getElementById('btnShareStats');
  if(b&&(b.disabled||/Shared|Dibagikan/i.test(b.textContent||'')))return true;
  var s=document.getElementById('shareStatus');
  if(s&&s.style.display!=='none'&&/Thank you|Terima kasih/i.test(s.textContent||''))return true;
  return false;
}
function checkStats(){
  try{
    if(!statsShared())return;
    if(statsSentDay===dayKey())return;
    ping('stats',{source:'state'});
  }catch(e){}
}
function checkFbState(){
  try{
    var s=document.getElementById('fbStatus');
    if(!s||s.style.display==='none')return;
    if(!/sudah sampai|reached the developer|Terima kasih! Suaramu|Thank you! Your voice/i.test(s.textContent||''))return;
    var t=Date.now();
    if(t-lastFbStatePing<10000)return;
    lastFbStatePing=t;
    ping('feedback',{source:'state',excerpt:lastFbMsg.slice(0,200)});
  }catch(e){}
}
function runChecks(){checkFeedback();checkStats();checkFbState();}

/* cadangan: intersepsi jaringan */
function parseBody(s){
  var out={};
  try{
    if(!s)return out;
    var j=JSON.parse(s);
    if(j&&typeof j==='object'){
      if(typeof j.type==='number')out.typeLabel=(TYPES[lang()]||TYPES.id)[j.type]||'';
      if(typeof j.message==='string')out.excerpt=j.message.slice(0,200);
    }
  }catch(e){}
  return out;
}
function netPing(url,bodyStr){
  var kind=/feedback/i.test(url)?'feedback':'stats';
  var ex=parseBody(bodyStr);ex.source='network';
  ping(kind,ex);
}
function patchNetwork(){
  try{
    if(window.fetch&&!window.fetch.__dp){
      var of=window.fetch;
      window.fetch=function(inp,init){
        var url=typeof inp==='string'?inp:((inp&&inp.url)||'');
        var m=((init&&init.method)||(inp&&inp.method)||'GET');
        var body=(init&&init.body)||(inp&&inp.body)||'';
        var p=of.apply(this,arguments);
        try{
          if(/\/analytics-nyala\//i.test(url)&&/^post$/i.test(m)&&!/devping_relay/i.test(url)){
            p.then(function(r){
              if(!r||!r.ok)return;
              if(/feedback[\w\-\/\.]*upload/i.test(url)){
                r.clone().json().then(function(j){if(j&&j.status==='ok')netPing(url,body);}).catch(function(){netPing(url,body);});
              }else{
                netPing(url,body);
              }
            }).catch(function(){});
          }
        }catch(e){}
        return p;
      };
      window.fetch.__dp=1;
      logAdd('fetch patch ok');
    }
  }catch(e){logAdd('patch error '+e.message);}
  try{
    if(!XMLHttpRequest.prototype.open.__dp){
      var oo=XMLHttpRequest.prototype.open,os=XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open=function(m,u){this.__dpM=m;this.__dpU=u;return oo.apply(this,arguments);};
      XMLHttpRequest.prototype.send=function(body){
        var x=this;
        try{
          if(/\/analytics-nyala\//i.test(x.__dpU||'')&&/^post$/i.test(x.__dpM||'')&&!/devping_relay/i.test(x.__dpU||'')){
            x.addEventListener('load',function(){
              try{
                if(x.status>=200&&x.status<300){
                  var ok=true;
                  if(/feedback[\w\-\/\.]*upload/i.test(x.__dpU||'')){
                    try{var j=JSON.parse(x.responseText||'{}');ok=(j.status==='ok');}catch(e2){ok=true;}
                  }
                  if(ok)netPing(x.__dpU,typeof body==='string'?body:'');
                }
              }catch(e3){}
            });
          }
        }catch(e4){}
        return os.apply(this,arguments);
      };
      XMLHttpRequest.prototype.open.__dp=1;
    }
  }catch(e5){}
}
function hookClicks(){
  try{
    document.addEventListener('click',safe(function(e){
      var t=e.target;
      var b=(t&&t.closest)?t.closest('button'):null;
      var id=b?(b.id||''):'';
      if(id==='btnShareStats'||id==='fbSend'||id==='fbResend'){
        logAdd('click '+id);
        if(id==='fbSend'){
          var ta=document.getElementById('fbMsg');
          lastFbMsg=ta?String(ta.value||''):'';
        }
        setTimeout(safe(runChecks),1200);
        setTimeout(safe(runChecks),3500);
      }
    }),true);
  }catch(e){}
}

/* DIAG + kotak hitam */
function showDiag(lines,ok){
  try{
    var old=document.getElementById('dpDiag');if(old&&old.parentNode)old.parentNode.removeChild(old);
    var d=document.createElement('div');d.id='dpDiag';
    d.style.cssText='position:fixed;inset:12px;z-index:9999;background:#171314;color:#f2e4e6;border:1px solid '+(ok?'#9fd09f':'#e5c786')+';border-radius:16px;padding:16px;font:600 .74rem/1.55 monospace;overflow:auto;white-space:pre-wrap;';
    d.textContent='DIAG DEVPIP '+VERSION+' (nyala-local-stats.js)\n----------------\n'+lines.join('\n')+'\n---- LOG (14 terakhir) ----\n'+logTail(14).join('\n');
    var b=document.createElement('button');b.type='button';b.textContent='Tutup';
    b.style.cssText='display:inline-block;margin:12px 8px 0 0;border:none;border-radius:10px;padding:9px 16px;background:#b76e79;color:#fff;font-weight:800;cursor:pointer;';
    b.onclick=function(){if(d.parentNode)d.parentNode.removeChild(d);};
    var b2=document.createElement('button');b2.type='button';b2.textContent='Paksa ping stats';
    b2.style.cssText='display:inline-block;margin:12px 8px 0 0;border:none;border-radius:10px;padding:9px 16px;background:#e5c786;color:#241a0c;font-weight:800;cursor:pointer;';
    b2.onclick=function(){ping('stats',{source:'manual'});setTimeout(safe(diag),1800);};
    var b3=document.createElement('button');b3.type='button';b3.textContent='Paksa ping feedback';
    b3.style.cssText='display:inline-block;margin:12px 0 0;border:none;border-radius:10px;padding:9px 16px;background:#e5c786;color:#241a0c;font-weight:800;cursor:pointer;';
    b3.onclick=function(){ping('feedback',{source:'manual',excerpt:lastFbMsg.slice(0,200)});setTimeout(safe(diag),1800);};
    d.appendChild(b);d.appendChild(b2);d.appendChild(b3);
    document.body.appendChild(d);
  }catch(e){}
  log('diag',lines);
}
function diag(){
  var out=[];
  out.push('online  : '+navigator.onLine);
  out.push('patch   : '+!!(window.fetch&&window.fetch.__dp));
  out.push('antrean : '+queue().length);
  out.push('fbSent  : '+fbSentCount()+' | seen='+fbSeen);
  out.push('stats   : '+(statsShared()?'shared':'belum')+' | sentDay='+(statsSentDay||'-'));
  out.push('script  : DEVPIP '+VERSION+' in nyala-local-stats.js');
  return sendRelay({kind:'test',title:'[NYALA] DIAG '+VERSION,body:'uji relay '+nowIso()}).then(function(v){
    out.push('relay   : '+v.via);
    out.push('ntfy    : '+(v.j&&v.j.ntfy?'true':'false'));
    logAdd('diag relay ok ntfy='+v.j.ntfy);
    showDiag(out,!!(v.j&&v.j.ntfy));
    return !!(v.j&&v.j.ntfy);
  }).catch(function(e){
    out.push('relay   : GAGAL ('+e.message+')');
    logAdd('diag relay fail '+e.message);
    showDiag(out,false);
    return false;
  });
}
function status(){return {version:VERSION,relays:RELAYS,queued:queue().length,online:navigator.onLine,fbSent:fbSentCount(),fbSeen:fbSeen,statsShared:statsShared()};}
window.NYALA_DEVPING={ping:ping,flush:flush,diag:diag,test:diag,status:status};

function init(){
  logAdd('init '+VERSION);
  patchNetwork();
  hookClicks();
  setInterval(safe(runChecks),1500);
  window.addEventListener('online',safe(function(){flush();runChecks();}));
  document.addEventListener('visibilitychange',safe(function(){if(!document.hidden){flush();runChecks();}}));
  setInterval(safe(function(){if(queue().length&&navigator.onLine)flush();}),60000);
  flush();
  runChecks();
  try{
    if(!localStorage.getItem(BOOT_KEY)){
      localStorage.setItem(BOOT_KEY,'1');
      sendRelay({kind:'test',title:'[NYALA] DEVPIP '+VERSION+' aktif',body:'mesin notifikasi developer hidup di perangkat ini '+nowIso()})
        .then(function(v){logAdd('boot beacon ok ntfy='+v.j.ntfy);})
        .catch(function(e){logAdd('boot beacon fail '+e.message);});
    }
  }catch(e){}
  if(location.hash==='#devping')setTimeout(safe(diag),800);
  log('siap '+VERSION+'. status:',status());
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',safe(init));else safe(init)();
})();
