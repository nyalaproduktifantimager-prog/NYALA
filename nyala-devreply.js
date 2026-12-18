// nyala-devreply.js v4 - UNGGAH MENIMPA di root repo; index.html memuatnya.
// v4: saat feedback sukses, perangkat MENDAFTARKAN ticket-nya ke devreply.php (action=register)
// sehingga inbox admin terisi tanpa bergantung format penyimpanan upload.php.
// Pull balasan personal (ticket milik perangkat ini) + siaran announce; render Kotak Developer.
(function(){
'use strict';
if(window.__nyalaDevReply)return;window.__nyalaDevReply=true;
var API='devreply.php';
var K_TICK='nyala_devreply_tickets',K_READ='nyala_devreply_read',K_ITEMS='nyala_devreply_items';
var LANG_KEY='nyala_lang';
function lang(){try{return localStorage.getItem(LANG_KEY)==='en'?'en':'id';}catch(e){return 'id';}}
function L(a,b){return lang()==='en'?b:a;}
function $(id){return document.getElementById(id);}
function safe(fn){return function(){try{return fn.apply(this,arguments);}catch(e){return undefined;}};}
function readJSON(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}}
function writeJSON(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
var tickets=readJSON(K_TICK,[]);
var read=readJSON(K_READ,{});
var items=readJSON(K_ITEMS,[]);
function addTicket(ts){
  var t=String(ts);
  if(tickets.indexOf(t)<0){tickets.push(t);if(tickets.length>80)tickets=tickets.slice(-80);writeJSON(K_TICK,tickets);}
}
function registerTicket(payload){
  try{
    addTicket(payload.ts);
    fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
      action:'register',ts:String(payload.ts),type:payload.type||0,
      excerpt:String(payload.message||'').slice(0,240),contact:String(payload.contact||'').slice(0,100),
      lang:payload.lang||lang(),version:payload.version||''
    })}).catch(function(){});
  }catch(e){}
}
function patchNetwork(){
  try{
    if(window.fetch&&!window.fetch.__dr){
      var of=window.fetch;
      window.fetch=function(inp,init){
        var url=typeof inp==='string'?inp:((inp&&inp.url)||'');
        var m=((init&&init.method)||(inp&&inp.method)||'GET');
        var body=(init&&init.body)||(inp&&inp.body)||'';
        var p=of.apply(this,arguments);
        try{
          if(/feedback[\w\-\/\.]*upload/i.test(url)&&/^post$/i.test(m)){
            p.then(function(r){
              if(!r||!r.ok)return;
              r.clone().json().then(function(j){
                if(j&&j.status==='ok'){try{var b=JSON.parse(body);if(b&&b.ts)registerTicket(b);}catch(e){}}
              }).catch(function(){});
            }).catch(function(){});
          }
        }catch(e){}
        return p;
      };
      window.fetch.__dr=1;
    }
  }catch(e){}
  try{
    if(!XMLHttpRequest.prototype.open.__dr){
      var oo=XMLHttpRequest.prototype.open,os=XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open=function(m,u){this.__drM=m;this.__drU=u;return oo.apply(this,arguments);};
      XMLHttpRequest.prototype.send=function(body){
        var x=this;
        try{
          if(/feedback[\w\-\/\.]*upload/i.test(x.__drU||'')&&/^post$/i.test(x.__drM||'')){
            x.addEventListener('load',function(){
              try{
                if(x.status>=200&&x.status<300){
                  var ok=true;try{var j=JSON.parse(x.responseText||'{}');ok=(j.status==='ok');}catch(e2){}
                  if(ok&&typeof body==='string'){var b=JSON.parse(body);if(b&&b.ts)registerTicket(b);}
                }
              }catch(e3){}
            });
          }
        }catch(e4){}
        return os.apply(this,arguments);
      };
      XMLHttpRequest.prototype.open.__dr=1;
    }
  }catch(e5){}
}
function isAnnounce(e){return e&&e.ticket==='*'&&e.kind==='announce';}
function kindLabel(k){
  if(k==='announce')return L('Info developer','Developer announcement');
  return k==='reply'?L('Balasan developer','Developer reply'):(k==='progress'?L('Progres perbaikan','Fix progress'):L('Perbaruan','Update'));
}
function statusLabel(s){
  var m={open:L('Diterima','Received'),investigating:L('Diselidiki','Investigating'),'in-progress':L('Diperbaiki','In progress'),fixed:L('Selesai diperbaiki','Fixed'),released:L('Sudah dirilis','Released')};
  return m[s]||s||'';
}
function toast(m){
  try{var b=$('toasts');if(!b)return;var t=document.createElement('div');t.className='toast gold';t.textContent=m;
    b.appendChild(t);while(b.children.length>3)b.removeChild(b.firstChild);
    setTimeout(function(){t.classList.add('go');setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},320);},4200);}catch(e){}
}
function notifyUser(e){
  toast(isAnnounce(e)?L('Pemberitahuan developer: ','Developer announcement: '):L('Balasan developer untuk pesanmu: ','Developer reply to your message: ')+(e.title||''));
  try{
    if(navigator.serviceWorker&&navigator.serviceWorker.ready&&('Notification' in window)&&Notification.permission==='granted'){
      navigator.serviceWorker.ready.then(function(reg){
        return reg.showNotification('[NYALA] '+kindLabel(e.kind),{
          tag:'nyala-devreply-'+e.id,
          body:(e.title?e.title+'\n':'')+(e.body||'').slice(0,180),
          icon:'icon.png',badge:'icon.png',
          data:{url:location.href}
        });
      }).catch(function(){});
    }
  }catch(e2){}
}
function render(){
  var card=$('drCard');if(!card)return;
  var list=$('drList');if(!list)return;
  var unread=items.filter(function(e){return !read[e.id];}).length;
  var badge=$('drBadge');if(badge){badge.textContent=String(unread);badge.style.display=unread?'inline-flex':'none';}
  list.innerHTML='';
  if(!items.length){
    var em=document.createElement('div');em.className='dr-empty';
    em.textContent=L('Belum ada balasan atau info. Balasan developer untuk pesan yang KAMU kirim dan pemberitahuan umum akan muncul di sini.','No replies or announcements yet. Developer replies to messages YOU sent and general announcements will appear here.');
    list.appendChild(em);return;
  }
  items.slice().sort(function(a,b){return b.ts-a.ts;}).slice(0,40).forEach(function(e){
    var ann=isAnnounce(e);
    var d=document.createElement('div');d.className='dr-item'+(read[e.id]?'':' unread')+(ann?' announce':'');
    var top=document.createElement('div');top.className='dr-top';
    var tm=document.createElement('span');tm.className='dr-time';tm.textContent=new Date(e.ts).toLocaleString(lang()==='en'?'en-US':'id-ID');
    var tg=document.createElement('span');tg.className='dr-tag '+e.kind;tg.textContent=kindLabel(e.kind);
    var st=document.createElement('span');st.className='dr-tag st';st.textContent=ann?L('Untuk semua user','For all users'):statusLabel(e.status);
    top.appendChild(tm);top.appendChild(tg);top.appendChild(st);
    var h=document.createElement('h4');h.textContent=e.title||'(tanpa judul)';
    var pre=document.createElement('pre');pre.textContent=e.body||'';
    var acts=document.createElement('div');acts.className='dr-acts';
    var rd=document.createElement('button');rd.type='button';rd.className='dr-btn';rd.textContent=read[e.id]?L('Dibaca','Read'):L('Tandai dibaca','Mark read');
    rd.addEventListener('click',function(){read[e.id]=!read[e.id];writeJSON(K_READ,read);render();});
    acts.appendChild(rd);
    d.appendChild(top);d.appendChild(h);d.appendChild(pre);d.appendChild(acts);
    list.appendChild(d);
  });
}
function mount(){
  if($('drCard'))return;
  var foot=document.querySelector('footer');if(!foot)return;
  var card=document.createElement('div');card.id='drCard';card.className='card';
  card.style.cssText='max-width:720px;margin:26px auto 0;padding:18px;border:1px dashed rgba(229,199,134,.4);border-radius:16px;opacity:1;transform:none';
  card.innerHTML=''
    +'<div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">'
    +'<h3 style="font-size:.98rem;font-weight:800;margin:0;color:#e5c786">'+L('Kotak Developer','Developer Inbox')+'</h3>'
    +'<span id="drBadge" style="display:none;align-items:center;justify-content:center;min-width:22px;height:22px;border-radius:99px;background:#b76e79;color:#fff;font-size:.7rem;font-weight:800;padding:0 7px"></span>'
    +'</div>'
    +'<p style="font-size:.78rem;color:#caa0a6;margin:0 0 12px">'+L('Balasan untuk pesan yang KAMU kirim (hanya di perangkatmu) plus info/pemberitahuan umum dari developer.','Replies to messages YOU sent (only on your device) plus general info/announcements from the developer.')+'</p>'
    +'<div id="drList" style="display:flex;flex-direction:column;gap:10px;max-height:420px;overflow-y:auto"></div>';
  foot.parentNode.insertBefore(card,foot);
  var st=document.createElement('style');
  st.textContent='#drList .dr-empty{padding:22px;text-align:center;color:#8a6f74;font-size:.78rem;border:1px dashed rgba(212,165,165,.3);border-radius:12px}'
    +'#drList .dr-item{border:1px solid rgba(212,165,165,.26);border-radius:12px;padding:12px 14px;background:rgba(0,0,0,.2)}'
    +'#drList .dr-item.unread{border-color:rgba(229,199,134,.55);box-shadow:inset 3px 0 0 #e5c786}'
    +'#drList .dr-item.announce{border-color:rgba(229,199,134,.4);background:rgba(229,199,134,.05)}'
    +'#drList .dr-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:5px}'
    +'#drList .dr-time{font-size:.64rem;color:#8a6f74;font-weight:700}'
    +'#drList .dr-tag{font-size:.58rem;font-weight:800;padding:2px 8px;border-radius:99px;border:1px solid currentColor}'
    +'#drList .dr-tag.reply{color:#d4a5a5}#drList .dr-tag.progress{color:#8fc3d0}#drList .dr-tag.update{color:#e5c786}#drList .dr-tag.announce{color:#e5c786}#drList .dr-tag.st{color:#9fd09f}'
    +'#drList h4{font-size:.84rem;font-weight:800;color:#f2e4e6}'
    +'#drList pre{font:600 .7rem/1.5 ui-monospace,Menlo,Consolas,monospace;color:#caa0a6;white-space:pre-wrap;word-break:break-word;margin-top:5px}'
    +'#drList .dr-acts{margin-top:8px}'
    +'#drList .dr-btn{border:1px solid rgba(212,165,165,.45);background:rgba(212,165,165,.08);color:#caa0a6;border-radius:9px;padding:6px 10px;font-size:.66rem;font-weight:800;cursor:pointer}';
  (document.head||document.documentElement).appendChild(st);
  render();
}
var polling=false;
function poll(){
  if(polling)return;polling=true;
  var url=API+'?action=pull&tickets='+encodeURIComponent(tickets.join(','))+'&since=0';
  fetch(url,{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error('http '+r.status);return r.json();}).then(function(j){
    if(!j||j.status!=='ok')return;
    var fresh=[];
    (j.items||[]).forEach(function(e){
      if(!e)return;
      var ann=isAnnounce(e);
      if(!ann&&tickets.indexOf(String(e.ticket))<0)return;
      var exists=items.some(function(x){return x.id===e.id;});
      if(!exists){items.push(e);fresh.push(e);}
    });
    if(fresh.length){
      if(items.length>120)items=items.slice(-120);
      writeJSON(K_ITEMS,items);
      fresh.forEach(notifyUser);
      render();
    }
  }).catch(function(){}).then(function(){polling=false;});
}
function init(){
  patchNetwork();
  mount();
  setInterval(safe(mount),4000);
  setInterval(safe(poll),60000);
  window.addEventListener('online',safe(poll));
  document.addEventListener('visibilitychange',safe(function(){if(!document.hidden)poll();}));
  poll();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',safe(init));else safe(init)();
})();
