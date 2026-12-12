/* nyala-feedback.js — Suara Kawan: masukan/pertanyaan/bug langsung ke developer */
(function(){
'use strict';
var EP_REL='../analytics-nyala/feedback-nyala/upload.php';
var EP_ABS='https://muslimahwfh.id/analytics-nyala/feedback-nyala/upload.php';
var KEY='nyala_feedback_v1';
var VER='1.2.1';
function lang(){try{return localStorage.getItem('nyala_lang')==='en'?'en':'id';}catch(e){return 'id';}}
function track(n){try{if(window.NYALA_TRACK_FEATURE)window.NYALA_TRACK_FEATURE(n);}catch(e){}}
function dayKey(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function load(){try{return JSON.parse(localStorage.getItem(KEY)||'null')||{sent:{},pending:[]};}catch(e){return {sent:{},pending:[]};}}
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s));}catch(e){}}
var S={
  title:{id:'💬 Suara Kawan',en:'💬 Friend\'s Voice'},
  sub:{id:'Punya masukan, pertanyaan, atau menemukan sesuatu yang aneh? Kirim langsung ke developer. Tanpa akun, tanpa ribet.',en:'Have a suggestion, a question, or found something odd? Send it straight to the developer. No account, no fuss.'},
  type:{id:'Jenis',en:'Type'},
  types:{id:['💡 Masukan','❓ Pertanyaan','🐞 Laporan Bug','🤍 Apresiasi'],en:['💡 Suggestion','❓ Question','🐞 Bug Report','🤍 Appreciation']},
  msg:{id:'Tulis di sini… (maks 1000 karakter)',en:'Write here… (max 1000 chars)'},
  contact:{id:'Kontak balasan (opsional)',en:'Reply contact (optional)'},
  contactPh:{id:'email / WA — kosongkan untuk anonim',en:'email / WA — leave blank to stay anonymous'},
  send:{id:'Kirim ke Developer',en:'Send to Developer'},
  sending:{id:'Mengirim…',en:'Sending…'},
  ok:{id:'✅ Terima kasih! Suaramu sudah sampai ke developer.',en:'✅ Thank you! Your voice reached the developer.'},
  fail:{id:'❌ Gagal mengirim. Pesan disimpan dan bisa dikirim ulang.',en:'❌ Failed to send. Saved locally; you can resend.'},
  offline:{id:'❌ Kamu offline. Pesan disimpan untuk dikirim ulang.',en:'❌ You are offline. Saved for resend.'},
  limit:{id:'⏳ Batas harian tercapai. Coba lagi besok ya.',en:'⏳ Daily limit reached. Try again tomorrow.'},
  empty:{id:'Tulis dulu pesannya ya 🤍',en:'Please write your message first 🤍'},
  privacy:{id:'🔒 Hanya masuk inbox developer. Isi tugas/jurnalmu tidak ikut terkirim.',en:'🔒 Goes only to the developer inbox. Your tasks/journal are not included.'},
  resend:{id:'📤 Kirim ulang tertunda',en:'📤 Resend pending'}
};
function T(k){var o=S[k];return o?(o[lang()]||o.id):k;}
var st=load(),refs={},card=null;
function sentCount(){var d=dayKey();return (st.sent&&st.sent[d])||0;}
function paint(){
  if(!card)return;
  refs.title.textContent=T('title');
  refs.sub.textContent=T('sub');
  refs.typeLab.textContent=T('type');
  refs.typeSel.innerHTML='';
  S.types[lang()].forEach(function(t,i){var o=document.createElement('option');o.value=String(i);o.textContent=t;refs.typeSel.appendChild(o);});
  refs.msg.setAttribute('placeholder',T('msg'));
  refs.contactLab.textContent=T('contact');
  refs.contact.setAttribute('placeholder',T('contactPh'));
  refs.send.textContent=T('send');
  refs.privacy.textContent=T('privacy');
  paintPending();
}
function paintPending(){
  var n=(st.pending||[]).length;
  refs.resend.style.display=n?'inline-block':'none';
  refs.resend.textContent=T('resend')+' ('+n+')';
}
function status(msg,color){refs.status.textContent=msg;refs.status.style.color=color||'#b76e79';refs.status.style.display='block';}
function pushPending(p){st.pending=st.pending||[];st.pending.push(p);save(st);paintPending();}
function post(url,p){
  return fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)})
  .then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
  .then(function(j){if(!j||j.status!=='ok')throw new Error('bad_response');return j;});
}
function sendPayload(p,cb){
  post(EP_REL,p).then(function(){cb(true,'');})
  .catch(function(){
    post(EP_ABS,p).then(function(){cb(true,'');})
    .catch(function(e2){cb(false,(e2&&e2.message)?e2.message:'network');});
  });
}
function flushPending(){
  if(!st.pending||!st.pending.length)return;
  var list=st.pending.slice();st.pending=[];save(st);paintPending();
  var left=list.length,failed=0;
  list.forEach(function(p){
    sendPayload(p,function(ok){
      if(!ok){failed++;pushPending(p);}
      left--;
      if(left===0){
        if(failed===0)status(T('ok'),'#9fd09f');
        else status(T('fail')+' ('+failed+')');
      }
    });
  });
}
function submit(){
  var msg=(refs.msg.value||'').trim();
  if(!msg){status(T('empty'));return;}
  if(sentCount()>=5){status(T('limit'));return;}
  var p={type:parseInt(refs.typeSel.value,10)||0,message:msg.slice(0,1000),contact:(refs.contact.value||'').trim().slice(0,100),lang:lang(),version:VER,ts:Date.now()};
  if(!navigator.onLine){pushPending(p);refs.msg.value='';status(T('offline'));return;}
  refs.send.disabled=true;refs.send.textContent=T('sending');
  sendPayload(p,function(ok,detail){
    refs.send.disabled=false;refs.send.textContent=T('send');
    if(ok){
      st.sent=st.sent||{};st.sent[dayKey()]=(st.sent[dayKey()]||0)+1;save(st);
      refs.msg.value='';refs.contact.value='';
      status(T('ok'),'#9fd09f');track('feedback_sent');
    }else{pushPending(p);status(T('fail')+' ['+detail+']');}
  });
}
function build(){
  var foot=document.querySelector('footer');if(!foot)return;
  card=document.createElement('div');
  card.className='card';
  card.style.cssText='max-width:720px;margin:26px auto 0;padding:18px;border:1px dashed rgba(212,165,165,.35);border-radius:16px;opacity:1;transform:none';
  card.innerHTML=''
   +'<h3 id="fbTitle" style="font-size:.98rem;font-weight:800;margin:0 0 6px;color:#e8c4c8"></h3>'
   +'<p id="fbSub" style="font-size:.8rem;color:#caa0a6;line-height:1.5;margin:0 0 12px"></p>'
   +'<label id="fbTypeLab" style="font-size:.7rem;font-weight:700;color:#8a6f74"></label>'
   +'<select id="fbType" style="width:100%;margin:4px 0 10px;border:1px solid rgba(212,165,165,.34);border-radius:12px;padding:10px 12px;font-weight:700;background:rgba(0,0,0,.3);color:#f2e4e6"></select>'
   +'<textarea id="fbMsg" maxlength="1000" rows="4" style="width:100%;box-sizing:border-box;border:1px solid rgba(212,165,165,.34);border-radius:12px;padding:12px 14px;font-weight:600;font-size:.88rem;background:rgba(0,0,0,.3);color:#f2e4e6;resize:vertical"></textarea>'
   +'<label id="fbContactLab" style="display:block;font-size:.7rem;font-weight:700;color:#8a6f74;margin:10px 0 4px"></label>'
   +'<input id="fbContact" maxlength="100" style="width:100%;box-sizing:border-box;border:1px solid rgba(212,165,165,.34);border-radius:12px;padding:10px 12px;font-weight:600;font-size:.85rem;background:rgba(0,0,0,.3);color:#f2e4e6">'
   +'<div style="display:flex;gap:8px;align-items:center;margin-top:12px;flex-wrap:wrap">'
   +'<button id="fbSend" type="button" class="btn hot" style="flex:1"></button>'
   +'<button id="fbResend" type="button" class="btn ghost small" style="display:none"></button>'
   +'</div>'
   +'<p id="fbStatus" style="display:none;font-size:.76rem;font-weight:700;margin:10px 0 0"></p>'
   +'<p id="fbPrivacy" style="font-size:.68rem;color:#8a6f74;font-weight:600;margin:8px 0 0"></p>';
  foot.parentNode.insertBefore(card,foot);
  refs={title:card.querySelector('#fbTitle'),sub:card.querySelector('#fbSub'),typeLab:card.querySelector('#fbTypeLab'),typeSel:card.querySelector('#fbType'),msg:card.querySelector('#fbMsg'),contactLab:card.querySelector('#fbContactLab'),contact:card.querySelector('#fbContact'),send:card.querySelector('#fbSend'),resend:card.querySelector('#fbResend'),status:card.querySelector('#fbStatus'),privacy:card.querySelector('#fbPrivacy')};
  refs.send.addEventListener('click',submit);
  refs.resend.addEventListener('click',flushPending);
  paint();
}
function boot(){
  build();
  document.addEventListener('change',function(e){if(e.target&&e.target.id==='nyalaLangSel')setTimeout(paint,0);},true);
  window.addEventListener('storage',function(e){if(e.key==='nyala_lang')paint();});
  window.addEventListener('online',function(){if(st.pending&&st.pending.length)flushPending();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
