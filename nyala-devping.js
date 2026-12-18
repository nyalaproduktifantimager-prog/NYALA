// nyala-devping.js v9 - kanal developer-only via relay same-origin.
// Relay dicoba berurutan di beberapa lokasi (root /nyala/ dulu, lalu /analytics-nyala/).
// Tidak ada fetch langsung ke ntfy dari klien (diblokir di perangkat ini).
// ASCII-only agar kebal korupsi encoding/spasi. Tanpa UI/toast untuk user.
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
var VIEW_FB='https://muslimahwfh.id/analytics-nyala/feedback-nyala/view.php';
var VIEW_DASH='https://muslimahwfh.id/analytics-nyala/dashboard.php';
var TYPES={id:['Masukan','Pertanyaan','Laporan Bug','Apresiasi'],en:['Suggestion','Question','Bug Report','Appreciation']};
var lastPing={},lastNet={feedback:0,stats:0};

function lang(){try{return localStorage.getItem('nyala_lang')==='en'?'en':'id';}catch(e){return 'id';}}
function now(){try{return new Date().toISOString();}catch(e){return String(Date.now());}}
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
    lines.push('-- lang='+lang()+' | '+now());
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
function attachUI(){
  try{
    var bs=document.getElementById('btnShareStats');
    if(bs&&!bs.__dpBound){
      bs.__dpBound=1;
      bs.addEventListener('click',safe(function(){
        setTimeout(function(){if(Date.now()-(lastNet.stats||0)>6000)ping('stats',{source:'ui'});},4000);
      }),true);
    }
  }catch(e){}
}
function showDiag(lines,ok){
  try{
    var old=document.getElementById('dpDiag');if(old&&old.parentNode)old.parentNode.removeChild(old);
    var d=document.createElement('div');d.id='dpDiag';
    d.style.cssText='position:fixed;inset:12px;z-index:9999;background:#171314;color:#f2e4e6;border:1px solid '+(ok?'#9fd09f':'#e5c786')+';border-radius:16px;padding:16px;font:600 .78rem/1.6 monospace;overflow:auto;white-space:pre-wrap;';
    d.textContent='DIAG DEVPIP v9\n----------------\n'+lines.join('\n')+'\n----------------\n'+(ok?'Relay hidup dan meneruskan. HP developer seharusnya bergetar.':'Tidak ada relay yang menjawab; lihat baris di atas.');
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
  out.push('script  : nyala-devping.js v9');
  return sendRelay({kind:'test',title:'[NYALA] DIAG v9',body:'uji relay '+now()}).then(function(v){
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
function status(){return {relays:RELAYS,queued:queue().length,online:navigator.onLine};}
window.NYALA_DEVPING={ping:ping,flush:flush,diag:diag,test:diag,status:status};

function init(){
  patchNetwork();
  attachUI();
  setInterval(safe(attachUI),4000);
  window.addEventListener('online',safe(flush));
  document.addEventListener('visibilitychange',safe(function(){if(!document.hidden)flush();}));
  setInterval(safe(function(){if(queue().length&&navigator.onLine)flush();}),60000);
  flush();
  if(location.hash==='#devping')setTimeout(safe(diag),800);
  log('siap v9. status:',status());
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',safe(init));else safe(init)();
})();
