/* nyala-devping.js v3 — Notifikasi developer via ntfy.sh saat user mengirim
   Suara Kawan atau membagikan statistik anonim. POST langsung dari browser
   user ke topik ntfy yang sudah di-subscribe developer.
   PRIVASI: tidak ada pengiriman diam-diam; ping hanya pada aksi eksplisit user. */
(function(){
'use strict';
if(window.__nyalaDevPing)return;window.__nyalaDevPing=true;

/* TOPIK NTFY: developer subscribe ke topik ini di aplikasi ntfy.
   Buat topik acak yang sulit ditebak, mis: nyala-dev-7k2q9x-mwf */
var NTFY_TOPIC='nyala-dev-7k2q9x-mwf';
var NTFY_URL='https://ntfy.sh/'+encodeURIComponent(NTFY_TOPIC);
var QUEUE_KEY='nyala_devping_queue';

function lang(){try{return localStorage.getItem('nyala_lang')==='en'?'en':'id';}catch(e){return 'id';}}
function now(){try{return new Date().toISOString();}catch(e){return String(Date.now());}}
function safe(fn){return function(){try{return fn.apply(this,arguments);}catch(e){return undefined;}};}
function log(){try{console.log.apply(console,['[NYALA][devping]'].concat([].slice.call(arguments)));}catch(e){}}
function queue(){try{return JSON.parse(localStorage.getItem(QUEUE_KEY))||[];}catch(e){return [];}}
function saveQueue(q){try{localStorage.setItem(QUEUE_KEY,JSON.stringify(q.slice(-20)));}catch(e){}}

function sendPing(payload){
  return fetch(NTFY_URL,{
    method:'POST',
    headers:{'Content-Type':'text/plain','Title':payload.title||'[NYALA]','Tags':'inbox'},
    body:payload.body||''
  }).then(function(r){
    if(!r.ok)throw new Error('http '+r.status);
    return r;
  });
}

function flush(){
  var q=queue();if(!q.length)return;
  var p=q.shift();saveQueue(q);
  sendPing(p).catch(function(e){log('flush gagal:',e.message);var r=queue();r.unshift(p);saveQueue(r);});
  if(q.length)setTimeout(flush,1500);
}

function ping(kind,extra){
  try{
    var l=lang();
    var meta='lang='+l+' | '+now()+' | '+(navigator.onLine?'online':'offline');
    var p;
    if(kind==='feedback'){
      var msg=String((extra&&extra.message)||'').slice(0,2000);
      p={title:'[NYALA] Suara Kawan baru',body:'Pesan user:\n"'+msg+'"\n\n--\n'+meta};
    }else if(kind==='stats'){
      p={title:'[NYALA] Statistik anonim dibagikan',body:'User membagikan statistik anonim.\n\n--\n'+meta};
    }else{
      p={title:'[NYALA] '+kind,body:JSON.stringify(extra||{}).slice(0,1500)+'\n\n--\n'+meta};
    }
    log('ping',kind);
    if(!navigator.onLine){var q=queue();q.push(p);saveQueue(q);log('offline -> antrean');return;}
    sendPing(p).catch(function(e){log('kirim gagal ('+e.message+'); antrean');var q2=queue();q2.push(p);saveQueue(q2);});
  }catch(e){log('ping error',e);}
}

/* Auto-attach ke tombol yang relevan */
function attach(){
  try{
    /* Tombol Bagikan Statistik Anonim */
    var bs=document.getElementById('btnShareStats');
    if(bs&&!bs.__dpBound){bs.__dpBound=1;bs.addEventListener('click',safe(function(){ping('stats');}),true);}
    
    /* Form Suara Kawan: cari textarea + tombol kirim di sekitarnya */
    var cards=document.querySelectorAll('.card,section');
    for(var i=0;i<cards.length;i++){
      var c=cards[i];
      if(/suara kawan|friend voice/i.test((c.textContent||'').slice(0,400))){
        if(!c.__dpBound){
          c.__dpBound=1;
          c.addEventListener('click',safe(function(e){
            var b=e.target&&e.target.closest?e.target.closest('button'):null;
            if(!b)return;
            var card=e.target.closest('.card,section');
            if(!card)return;
            var ta=card.querySelector('textarea');
            var msg=ta?String(ta.value||'').trim():'';
            if(msg)ping('feedback',{message:msg});
          }),true);
        }
        break;
      }
    }
    
    document.addEventListener('nyala:devping',safe(function(e){
      var d=e.detail||{};ping(d.kind||'event',d);
    }));
  }catch(e){log('attach error',e);}
}

function init(){
  attach();
  setInterval(safe(attach),4000);
  window.addEventListener('online',safe(flush));
  document.addEventListener('visibilitychange',safe(function(){if(!document.hidden)flush();}));
  setInterval(safe(function(){if(queue().length&&navigator.onLine)flush();}),60000);
  flush();
  log('siap. topik: '+NTFY_TOPIC);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',safe(init));else safe(init()());
})();
