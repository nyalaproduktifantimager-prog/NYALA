// nyala-devping.js v4 — Notifikasi developer, tersinkron dengan devping_lib.php.
// TOPIK TUNGGAL: 'nyala-devping-mwf-7k2q9x' (sama persis dengan PHP di server).
// Sumber kebenaran: intersepsi POST ke /analytics-nyala/ (upload.php feedback & collect stats),
// diverifikasi status==='ok' dari respons JSON. Cadangan: klik tombol UI bila tidak ada POST.
// PRIVASI: ping hanya menyertai aksi kirim user; isi = kutipan pesan yang memang ditujukan ke developer.
(function(){
'use strict';
if(window.__nyalaDevPing)return;window.__nyalaDevPing=true;

var NTFY_TOPIC='nyala-devping-mwf-7k2q9x';   // HARUS sama dengan devping_lib.php
var WEB3FORMS_KEY='';                        // opsional: cadangan email
var VIEW_FB='https://muslimahwfh.id/analytics-nyala/feedback-nyala/view.php';
var VIEW_DASH='https://muslimahwfh.id/analytics-nyala/dashboard.php';
var QUEUE_KEY='nyala_devping_queue';
var TYPES={id:['Masukan','Pertanyaan','Laporan Bug','Apresiasi'],en:['Suggestion','Question','Bug Report','Appreciation']};
var lastPing={},lastNet={feedback:0,stats:0};

function lang(){try{return localStorage.getItem('nyala_lang')==='en'?'en':'id';}catch(e){return 'id';}}
function now(){try{return new Date().toISOString();}catch(e){return String(Date.now());}}
function safe(fn){return function(){try{return fn.apply(this,arguments);}catch(e){return undefined;}};}
function log(){try{console.log.apply(console,['[NYALA][devping]'].concat([].slice.call(arguments)));}catch(e){}}
function queue(){try{return JSON.parse(localStorage.getItem(QUEUE_KEY))||[];}catch(e){return [];}}
function saveQueue(q){try{localStorage.setItem(QUEUE_KEY,JSON.stringify(q.slice(-20)));}catch(e){}}

function sendViaNtfy(p){
  if(!NTFY_TOPIC)return Promise.reject(new Error('no-topic'));
  var h={'Title':p.title,'Tags':p.tags||'inbox','Priority':'default','Content-Type':'text/plain'};
  if(p.actionUrl)h['Actions']='view, '+p.actionLabel+', '+p.actionUrl;
  return fetch('https://ntfy.sh/'+encodeURIComponent(NTFY_TOPIC),{method:'POST',headers:h,body:p.body})
    .then(function(r){if(!r.ok)throw new Error('http '+r.status);});
}
function sendViaMail(p){
  if(!WEB3FORMS_KEY)return Promise.reject(new Error('no-key'));
  return fetch('https://api.web3forms.com/submit',{method:'POST',
    headers:{'Content-Type':'application/json','Accept':'application/json'},
    body:JSON.stringify({access_key:WEB3FORMS_KEY,subject:p.title,message:p.body,from_name:'NYALA DevPing'})})
    .then(function(r){if(!r.ok)throw new Error('http '+r.status);return r.json();})
    .then(function(j){if(j&&j.success===false)throw new Error('wf');});
}
function deliver(p){
  return sendViaNtfy(p).then(function(){log('terkirim via ntfy:',p.title);})
    .catch(function(e1){log('ntfy gagal ('+e1.message+')');
      return sendViaMail(p).catch(function(e2){log('email gagal ('+e2.message+'); antre');throw e2;});});
}
function flush(){
  var q=queue();if(!q.length)return;
  var p=q.shift();saveQueue(q);
  deliver(p).catch(function(){var r=queue();r.unshift(p);saveQueue(r);});
  if(q.length)setTimeout(flush,1500);
}
function ping(kind,extra){
  try{
    var t=Date.now();
    if(lastPing[kind]&&t-lastPing[kind]<5000)return;
    lastPing[kind]=t;
    var meta='lang='+lang()+' | '+now()+' | '+(navigator.onLine?'online':'offline');
    var p;
    if(kind==='feedback'){
      var ex=extra||{};
      var lines=[];
      if(ex.typeLabel)lines.push('Jenis: '+ex.typeLabel);
      if(ex.excerpt)lines.push('"'+ex.excerpt+'"');
      lines.push('Kontak balasan: '+(ex.hasContact?'ada':'anonim'));
      p={title:'[NYALA] Suara Kawan baru',tags:'speech,leftwards_writing_hand',
         body:lines.join('\n')+'\n\nTap "Buka Pesan" untuk membaca utuh.\n--\n'+meta,
         actionUrl:VIEW_FB,actionLabel:'Buka Pesan'};
    }else{
      p={title:'[NYALA] Statistik anonim masuk',tags:'bar_chart',
         body:'Seorang user membagikan statistik anonimnya.\nTap "Buka Dashboard" untuk melihat.\n--\n'+meta,
         actionUrl:VIEW_DASH,actionLabel:'Buka Dashboard'};
    }
    log('ping',kind,(extra&&extra.source)||'');
    if(!navigator.onLine){var q=queue();q.push(p);saveQueue(q);return;}
    deliver(p).catch(function(){var q2=queue();q2.push(p);saveQueue(q2);});
  }catch(e){log('ping error',e);}
}
function parseBody(bodyStr){
  var out={};
  try{
    if(!bodyStr)return out;
    var j=JSON.parse(bodyStr);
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
  var extra=parseBody(bodyStr);extra.source='network';extra.url=String(url).slice(0,120);
  ping(kind,extra);
}

/* ---------- sadap jaringan: sumber kebenaran ---------- */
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
          if(/\/analytics-nyala\//i.test(url)&&/^post$/i.test(m)){
            p.then(function(r){
              if(!r||!r.ok)return;
              if(/feedback[\w\-\/\.]*upload/i.test(url)){
                r.clone().json().then(function(j){if(j&&j.status==='ok')netPing(url,body);}).catch(function(){netPing(url,body);});
              }else netPing(url,body);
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
          if(/\/analytics-nyala\//i.test(x.__dpU||'')&&/^post$/i.test(x.__dpM||'')){
            x.addEventListener('load',function(){
              if(x.status>=200&&x.status<300){
                var ok=true;
                try{if(/feedback[\w\-\/\.]*upload/i.test(x.__dpU)){var j=JSON.parse(x.responseText||'{}');ok=(j.status==='ok');}}catch(e){}
                if(ok)netPing(x.__dpU,typeof body==='string'?body:'');
              }
            });
          }
        }catch(e){}
        return os.apply(this,arguments);
      };
      XMLHttpRequest.prototype.open.__dp=1;
    }
  }catch(e){}
}

/* ---------- cadangan UI (bila share stats tanpa POST, mis. clipboard/WA) ---------- */
function attachUI(){
  try{
    var bs=document.getElementById('btnShareStats');
    if(bs&&!bs.__dpBound){bs.__dpBound=1;bs.addEventListener('click',safe(function(){
      setTimeout(function(){if(Date.now()-(lastNet.stats||0)>6000)ping('stats',{source:'ui'});},4000);
    }),true);}
    var fs=document.getElementById('fbSend');
    if(fs&&!fs.__dpBound){fs.__dpBound=1;fs.addEventListener('click',safe(function(){
      var ta=document.getElementById('fbMsg');
      var msg=ta?String(ta.value||'').trim():'';
      if(!msg||!navigator.onLine)return; // offline => tunggu flush nyata, jangan ping prematur
      setTimeout(function(){if(Date.now()-(lastNet.feedback||0)>6000)ping('feedback',{source:'ui',excerpt:msg.slice(0,200)});},4000);
    }),true);}
    var fr=document.getElementById('fbResend');
    if(fr&&!fr.__dpBound){fr.__dpBound=1;fr.addEventListener('click',safe(function(){
      setTimeout(function(){if(Date.now()-(lastNet.feedback||0)>6000&&navigator.onLine)ping('feedback',{source:'ui-resend'});},4000);
    }),true);}
  }catch(e){}
}

function test(){
  var p={title:'[NYALA] TEST devping',tags:'test_tube',
    body:'Jika notifikasi ini muncul, kanal berfungsi.\n--\n'+now(),actionUrl:VIEW_DASH,actionLabel:'Buka Dashboard'};
  deliver(p).then(function(){log('test OK');}).catch(function(e){log('test GAGAL:',e.message);});
}
function status(){return {topic:NTFY_TOPIC,mail:!!WEB3FORMS_KEY,queued:queue().length,online:navigator.onLine};}
window.NYALA_DEVPING={ping:ping,flush:flush,test:test,status:status};

function init(){
  patchNetwork();
  attachUI();
  setInterval(safe(attachUI),4000);
  window.addEventListener('online',safe(flush));
  document.addEventListener('visibilitychange',safe(function(){if(!document.hidden)flush();}));
  setInterval(safe(function(){if(queue().length&&navigator.onLine)flush();}),60000);
  flush();
  log('siap. status:',status());
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',safe(init));else safe(init)();
})();
