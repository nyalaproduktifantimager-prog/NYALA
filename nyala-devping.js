// nyala-devping.js v3 — Notifikasi developer via intersepsi jaringan same-origin.
// Setiap POST SUKSES ke /analytics-nyala/ (Suara Kawan maupun statistik anonim)
// memicu ping ntfy ke HP developer, dengan aksi "Buka" ke view.php / dashboard.php.
// Cadangan: UI-attach (klik tombol) bila submission tidak lewat fetch/XHR, dan antrean offline.
// PRIVASI: tidak ada pengiriman diam-diam; ping hanya menyertai aksi kirim user yang sudah ada.
(function(){
'use strict';
if(window.__nyalaDevPing)return;window.__nyalaDevPing=true;

/* Subscribe HP developer (aplikasi ntfy) ke topik persis ini — sekali saja: */
var NTFY_TOPIC='nyala-devping-mwf-7k2q9x';
var WEB3FORMS_KEY=''; // opsional: cadangan email via web3forms.com
var VIEW_FB='https://muslimahwfh.id/analytics-nyala/feedback-nyala/view.php';
var VIEW_DASH='https://muslimahwfh.id/analytics-nyala/dashboard.php';
var QUEUE_KEY='nyala_devping_queue';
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
      p={title:'[NYALA] Suara Kawan baru',tags:'speech,leftwards_writing_hand',
         body:'Ada pesan baru dari user NYALA. Tap "Buka Pesan" untuk membaca.\n--\n'+meta,
         actionUrl:VIEW_FB,actionLabel:'Buka Pesan'};
    }else if(kind==='stats'){
      p={title:'[NYALA] Statistik anonim masuk',tags:'bar_chart',
         body:'Seorang user membagikan statistik anonimnya. Tap "Buka Dashboard" untuk melihat.\n--\n'+meta,
         actionUrl:VIEW_DASH,actionLabel:'Buka Dashboard'};
    }else{
      p={title:'[NYALA] '+kind,tags:'bell',body:JSON.stringify(extra||{}).slice(0,1200)+'\n--\n'+meta};
    }
    log('ping',kind,(extra&&extra.source)||'');
    if(!navigator.onLine){var q=queue();q.push(p);saveQueue(q);return;}
    deliver(p).catch(function(){var q2=queue();q2.push(p);saveQueue(q2);});
  }catch(e){log('ping error',e);}
}
function netPing(url){
  var kind=/feedback/i.test(url)?'feedback':'stats';
  lastNet[kind]=Date.now();
  ping(kind,{source:'network',url:String(url).slice(0,120)});
}

/* ---------- INTERSEPSI JARINGAN (sumber kebenaran submission) ---------- */
function patchNetwork(){
  try{
    if(window.fetch&&!window.fetch.__dp){
      var of=window.fetch;
      window.fetch=function(inp,init){
        var url=typeof inp==='string'?inp:((inp&&inp.url)||'');
        var m=((init&&init.method)||(inp&&inp.method)||'GET');
        var p=of.apply(this,arguments);
        try{
          if(/\/analytics-nyala\//i.test(url)&&/^post$/i.test(m)){
            p.then(function(r){if(r&&r.ok)netPing(url);}).catch(function(){});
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
      XMLHttpRequest.prototype.send=function(){
        var x=this;
        try{
          if(/\/analytics-nyala\//i.test(x.__dpU||'')&&/^post$/i.test(x.__dpM||'')){
            x.addEventListener('load',function(){if(x.status>=200&&x.status<300)netPing(x.__dpU);});
          }
        }catch(e){}
        return os.apply(this,arguments);
      };
      XMLHttpRequest.prototype.open.__dp=1;
    }
  }catch(e){}
}

/* ---------- Cadangan UI: bila submission tidak lewat fetch/XHR (mailto/clipboard dll) ---------- */
function feedbackCard(el){
  try{
    var c=el.closest?el.closest('.card,section'):null;
    while(c){
      if(/suara kawan|friend voice/i.test((c.textContent||'').slice(0,400)))return c;
      c=c.parentElement?c.parentElement.closest('.card,section'):null;
    }
  }catch(e){}
  return null;
}
function attachUI(){
  try{
    document.addEventListener('click',safe(function(e){
      var b=e.target&&e.target.closest?e.target.closest('button'):null;
      if(!b)return;
      var kind=null;
      if(b.id==='btnShareStats')kind='stats';
      else{var card=feedbackCard(b);if(card)kind='feedback';}
      if(!kind)return;
      setTimeout(function(){ // beri kesempatan jalur jaringan; ping UI hanya bila jaringan sunyi
        if(Date.now()-(lastNet[kind]||0)>6000)ping(kind,{source:'ui'});
      },4000);
    }),true);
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
  window.addEventListener('online',safe(flush));
  document.addEventListener('visibilitychange',safe(function(){if(!document.hidden)flush();}));
  setInterval(safe(function(){if(queue().length&&navigator.onLine)flush();}),60000);
  flush();
  log('siap. status:',status());
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',safe(init));else safe(init)();
})();
