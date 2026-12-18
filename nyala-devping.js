// nyala-devping.js v10 - kanal developer-only via relay same-origin.
// v10: deteksi STATISTIK berbasis STATE DOM (kebal stopImmediatePropagation / share tanpa network),
// deteksi FEEDBACK ganda: intersepsi POST upload.php + state #fbStatus sukses.
// ASCII-only. Tanpa UI/toast untuk user. Relay dicoba berurutan di beberapa lokasi.
(function(){
'use strict';
if(window.__nyalaDevPing)return;window.__nyalaDevPing=true;
var RELAYS=[
  'devping_relay.php',
  '../analytics-nyala/devping_relay.php',
  'https://muslimahwfh.id/nyala/devping_relay.php',
  'https://muslimahwfh.id/analytics-nyala/devping_relay.php'
];
var QUEUE_KEY='nyala_devping_queue';
var STATS_DAY_KEY='nyala_devping_stats_day';
var VIEW_FB='https://muslimahwfh.id/analytics-nyala/feedback-nyala/view.php';
var VIEW_DASH='https://muslimahwfh.id/analytics-nyala/dashboard.php';
var TYPES={id:['Masukan','Pertanyaan','Laporan Bug','Apresiasi'],en:['Suggestion','Question','Bug Report','Appreciation']};
var lastPing={},lastNet={feedback:0,stats:0};
var lastStatsDay='',lastFbMsg='',lastFbStatePing=0;
try{lastStatsDay=localStorage.getItem(STATS_DAY_KEY)||'';}catch(e){}

function lang(){try{return localStorage.getItem('nyala_lang')==='en'?'en':'id';}catch(e){return 'id';}}
function now(){try{return new Date().toISOString();}catch(e){return String(Date.now());}}
function dayKey(){return now().slice(0,10);}
function safe(fn){return function(){try{return fn.apply(this,arguments);}catch(e){return undefined;}};}
function log(){try{console.log.apply(console,['[NYALA][devping]'].concat([].slice.call(arguments)));}catch(e){}}
function queue(){try{return JSON.parse(localStorage.getItem(QUEUE_KEY))||[];}catch(e){return [];}}
function saveQueue(q){try{localStorage.setItem(QUEUE_KEY,JSON.stringify(q.slice(-20)));}catch(e){}}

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
function flush(){
  var q=queue();if(!q.length)return;
  var p=q.shift();saveQueue(q);
  sendRelay(p).catch(function(){var r=queue();r.unshift(p);saveQueue(r);});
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
    lines.push('-- lang='+lang()+' | '+now()+' | src='+(ex.source||'?'));
    var p={
      kind:kind,
      title:(kind==='feedback')?'[NYALA] Suara Kawan baru':'[NYALA] Statistik anonim masuk',
      body:lines.join('\n')
    };
    log('ping',kind,ex.source||'');
    if(!navigator.onLine){var q=queue();q.push(p);saveQueue(q);return;}
    sendRelay(p).then(function(v){log('terkirim via',v.via,'ntfy:',v.j.ntfy);})
      .catch(function(e){log('relay gagal semua',e.message);var q2=queue();q2.push(p);saveQueue(q2);});
  }catch(e){log('ping error',e);}
}

/* ---------- STATE: statistik (kebal event suppression) ---------- */
function statsShared(){
  var b=document.getElementById('btnShareStats');
  if(!b)return false;
  var txt=(b.textContent||'');
  return !!b.disabled||/Shared|Dibagikan/i.test(txt);
}
function checkStats(){
  try{
    if(!statsShared())return;
    var d=dayKey();
    if(lastStatsDay===d)return;
    lastStatsDay=d;
    try{localStorage.setItem(STATS_DAY_KEY,d);}catch(e){}
    ping('stats',{source:'state'});
  }catch(e){}
}

/* ---------- STATE: feedback sukses (cadangan bila intersepsi meleset) ---------- */
function checkFbState(){
  try{
    var s=document.getElementById('fbStatus');
    if(!s||s.style.display==='none')return;
    var txt=(s.textContent||'');
    if(!/sudah sampai|reached the developer|Terima kasih! Suaramu|Thank you! Your voice/i.test(txt))return;
    var t=Date.now();
    if(t-lastFbStatePing<10000)return;
    lastFbStatePing=t;
    ping('feedback',{source:'state',excerpt:lastFbMsg.slice(0,200)});
  }catch(e){}
}
function watchStates(){
  try{
    if(!('MutationObserver' in window))return;
    var targets=[document.getElementById('btnShareStats'),document.getElementById('shareStatus'),document.getElementById('fbStatus')];
    var mo=new MutationObserver(safe(function(){checkStats();checkFbState();}));
    targets.forEach(function(el){
      if(el)mo.observe(el,{childList:true,subtree:true,characterData:true,attributes:true});
    });
  }catch(e){}
}

/* ---------- intersepsi jaringan (sumber utama feedback) ---------- */
function parseBody(s){
  var out={};
  try{
    if(!s)return out;
    var j=JSON.parse(s);
    if(j&&typeof j==='object'){
      if(typeof j.type==='number')out.typeLabel=(TYPES[lang()]||TYPES.id)[j.type]||'';
      if(typeof j.message==='string')out.excerpt=j.message.slice(0,200);
      out.hasContact=!!(j.contact&&String(j.contact).trim());
    }
  }catch(e){}
  return out;
}
function netPing(url,bodyStr){
  var kind=/feedback/i.test(url)?'feedback':'stats';
  lastNet[kind]=Date.now();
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
    }
  }catch(e){}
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
function captureFbMsg(){
  try{
    var b=document.getElementById('fbSend');
    if(b&&!b.__dpCap){
      b.__dpCap=1;
      b.addEventListener('click',safe(function(){
        var ta=document.getElementById('fbMsg');
        lastFbMsg=ta?String(ta.value||''):'';
      }),true);
    }
  }catch(e){}
}

/* ---------- DIAG ---------- */
function showDiag(lines,ok){
  try{
    var old=document.getElementById('dpDiag');if(old&&old.parentNode)old.parentNode.removeChild(old);
    var d=document.createElement('div');d.id='dpDiag';
    d.style.cssText='position:fixed;inset:12px;z-index:9999;background:#171314;color:#f2e4e6;border:1px solid '+(ok?'#9fd09f':'#e5c786')+';border-radius:16px;padding:16px;font:600 .78rem/1.6 monospace;overflow:auto;white-space:pre-wrap;';
    d.textContent='DIAG DEVPIP v10\n----------------\n'+lines.join('\n')+'\n----------------\n'+(ok?'Relay hidup dan meneruskan. HP developer seharusnya bergetar.':'Tidak ada relay yang menjawab; lihat baris di atas.');
    var b=document.createElement('button');b.type='button';b.textContent='Tutup';
    b.style.cssText='display:block;margin-top:12px;border:none;border-radius:10px;padding:9px 16px;background:#b76e79;color:#fff;font-weight:800;cursor:pointer;';
    b.onclick=function(){if(d.parentNode)d.parentNode.removeChild(d);};
    d.appendChild(b);
    document.body.appendChild(d);
  }catch(e){}
  log('diag',lines);
}
function diag(){
  var out=[];
  out.push('online  : '+navigator.onLine);
  out.push('patch   : '+!!(window.fetch&&window.fetch.__dp));
  out.push('antrean : '+queue().length);
  out.push('stats   : '+(statsShared()?'shared-hari-ini':'belum'));
  out.push('script  : nyala-devping.js v10');
  return sendRelay({kind:'test',title:'[NYALA] DIAG v10',body:'uji relay '+now()}).then(function(v){
    out.push('relay   : '+v.via);
    out.push('ntfy    : '+(v.j&&v.j.ntfy?'true (server meneruskan)':'false (server gagal ke ntfy)'));
    showDiag(out,!!(v.j&&v.j.ntfy));
    return !!(v.j&&v.j.ntfy);
  }).catch(function(e){
    out.push('relay   : GAGAL ('+e.message+')');
    showDiag(out,false);
    return false;
  });
}
function status(){return {relays:RELAYS,queued:queue().length,online:navigator.onLine,statsShared:statsShared()};}
window.NYALA_DEVPING={ping:ping,flush:flush,diag:diag,test:diag,status:status};

function init(){
  patchNetwork();
  captureFbMsg();
  watchStates();
  setInterval(safe(function(){captureFbMsg();checkStats();checkFbState();}),2000);
  window.addEventListener('online',safe(flush));
  document.addEventListener('visibilitychange',safe(function(){if(!document.hidden){flush();checkStats();checkFbState();}}));
  setInterval(safe(function(){if(queue().length&&navigator.onLine)flush();}),60000);
  flush();
  checkStats();
  if(location.hash==='#devping')setTimeout(safe(diag),800);
  log('siap v10. status:',status());
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',safe(init));else safe(init)();
})();
