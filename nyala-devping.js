// nyala-devping.js v1 — Notifikasi ke developer saat user mengirim Suara Kawan
// atau membagikan statistik anonim. Kanal: ntfy.sh (push instan) + Web3Forms (email, opsional).
// PRIVASI: tidak ada pengiriman otomatis/diam-diam. Ping hanya pada aksi eksplisit user.
// Isi ping = pesan user (Suara Kawan) atau penanda+meta ringan (statistik). Offline => antre.
(function(){
'use strict';
if(window.__nyalaDevPing)return;window.__nyalaDevPing=true;

/* ============ ISI DUA BARIS INI SEKALI SAAT SETUP ============ */
var NTFY_TOPIC='';            // mis. 'nyala-dev-q7w3e9r2' (buat acak, lihat langkah setup)
var WEB3FORMS_KEY='';         // opsional: access key web3forms.com untuk cadangan email
/* ============================================================= */

var QUEUE_KEY='nyala_devping_queue', APP_V='nyala-web';
var lastPing={};

function $(s){try{return document.querySelector(s);}catch(e){return null;}}
function lang(){try{return localStorage.getItem('nyala_lang')==='en'?'en':'id';}catch(e){return 'id';}}
function now(){try{return new Date().toISOString();}catch(e){return String(Date.now());}}
function safe(fn){return function(){try{return fn.apply(this,arguments);}catch(e){return undefined;}};}

function queue(){try{return JSON.parse(localStorage.getItem(QUEUE_KEY))||[];}catch(e){return [];}}
function saveQueue(q){try{localStorage.setItem(QUEUE_KEY,JSON.stringify(q.slice(-20)));}catch(e){}}

function sendViaNtfy(p){
  if(!NTFY_TOPIC)return Promise.reject(new Error('no-topic'));
  return fetch('https://ntfy.sh/'+encodeURIComponent(NTFY_TOPIC),{
    method:'POST',
    headers:{'Title':p.title,'Tags':p.tags||'inbox','Priority':'default','Content-Type':'text/plain'},
    body:p.body
  }).then(function(r){if(!r.ok)throw new Error('http '+r.status);});
}
function sendViaMail(p){
  if(!WEB3FORMS_KEY)return Promise.reject(new Error('no-key'));
  return fetch('https://api.web3forms.com/submit',{
    method:'POST',
    headers:{'Content-Type':'application/json','Accept':'application/json'},
    body:JSON.stringify({access_key:WEB3FORMS_KEY,subject:p.title,message:p.body,from_name:'NYALA DevPing'})
  }).then(function(r){if(!r.ok)throw new Error('http '+r.status);return r.json();}).then(function(j){if(j&&j.success===false)throw new Error('wf');});
}
function deliver(p){
  return sendViaNtfy(p).catch(function(){return sendViaMail(p);});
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
    if(lastPing[kind]&&t-lastPing[kind]<5000)return; // dedupe klik ganda
    lastPing[kind]=t;
    var meta='v='+APP_V+' | lang='+lang()+' | '+now()+' | '+(navigator.onLine?'online':'offline');
    var p;
    if(kind==='feedback'){
      var msg=String((extra&&extra.message)||'').slice(0,2000);
      p={title:'[NYALA] Suara Kawan baru',tags:'speech,leftwards_writing_hand',
         body:'Pesan user:\n"'+msg+'"\n\n--\n'+meta};
    }else if(kind==='stats'){
      p={title:'[NYALA] Statistik anonim dibagikan',tags:'bar_chart',
         body:'User menekan "Bagikan Statistik Anonim". Payload statistik berjalan lewat kanal share yang sudah ada.\n\n--\n'+meta};
    }else{
      p={title:'[NYALA] '+kind,tags:'bell',body:JSON.stringify(extra||{}).slice(0,1500)+'\n\n--\n'+meta};
    }
    if(!navigator.onLine){var q=queue();q.push(p);saveQueue(q);return;}
    deliver(p).catch(function(){var q2=queue();q2.push(p);saveQueue(q2);});
  }catch(e){}
}
window.NYALA_DEVPING={ping:ping,flush:flush};

/* ---------- tempel otomatis ke UI yang sudah ada ---------- */
function findFeedbackCard(){
  try{
    var nodes=document.querySelectorAll('.card, section, div');
    for(var i=0;i<nodes.length;i++){
      var el=nodes[i];
      var head=el.querySelector?el.querySelector('h2,h3,h4'):null;
      var txt=((head&&head.textContent)||el.textContent||'').slice(0,200);
      if(/suara kawan|friend voice/i.test(txt))return el;
    }
  }catch(e){}
  return null;
}
function attach(){
  // 1) Statistik anonim (id stabil dari index.html)
  var bs=document.getElementById('btnShareStats');
  if(bs&&!bs.__dpBound){bs.__dpBound=1;bs.addEventListener('click',safe(function(){ping('stats');}),true);}
  // 2) Suara Kawan: tombol kirim di dalam kartunya
  var card=findFeedbackCard();
  if(card&&!card.__dpBound){
    card.__dpBound=1;
    card.addEventListener('click',safe(function(e){
      var b=e.target&&e.target.closest?e.target.closest('button'):null;
      if(!b)return;
      if(!/kirim|send|submit|✔|✓/i.test((b.textContent||'')+(b.type||'')))return;
      var ta=card.querySelector('textarea')||card.querySelector('input[type="text"]');
      var msg=ta?(ta.value||'').trim():'';
      if(!msg)return;                 // jangan ping bila pesan kosong (validasi gagal)
      ping('feedback',{message:msg});
    }),true);
    card.addEventListener('submit',safe(function(e){
      var ta=card.querySelector('textarea')||card.querySelector('input[type="text"]');
      var msg=ta?(ta.value||'').trim():'';
      if(msg)ping('feedback',{message:msg});
    }),true);
    // catatan transparansi untuk user
    if(!card.querySelector('.dp-note')){
      var n=document.createElement('p');n.className='dp-note';
      n.style.cssText='font-size:.7rem;color:#8a6f74;font-weight:600;margin-top:8px;';
      n.textContent=lang()==='en'
        ?'When you press send, this message is delivered to the NYALA developer. Nothing else is sent, ever.'
        :'Saat kamu menekan kirim, pesan ini terkirim ke developer NYALA. Tidak ada data lain yang ikut terkirim, kapan pun.';
      card.appendChild(n);
    }
  }
  // 3) Kanal eksplisit untuk modul lain bila ingin melapor langsung
  document.addEventListener('nyala:devping',safe(function(e){
    var d=e.detail||{};ping(d.kind||'event',d);
  }));
}

function init(){
  attach();
  setInterval(safe(attach),4000);          // jaga-jaga bila kartu dirender lambat/direbuild
  window.addEventListener('online',safe(flush));
  document.addEventListener('visibilitychange',safe(function(){if(!document.hidden)flush();}));
  setInterval(safe(function(){if(queue().length&&navigator.onLine)flush();}),60000);
  flush();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',safe(init));else safe(init)();
})();
