/* nyala-announce.js - Sistem Pengumuman & Changelog (Privacy-Safe)
   TIDAK PERNAH membaca/menulis key data user (nyala_v1, dll).
   Hanya fetch JSON statis dan simpan ID pengumuman terakhir di key terpisah. */
(function(){
'use strict';
if(window.__nyalaAnnounceBooted)return;
window.__nyalaAnnounceBooted=true;

var LS_SEEN='nyala_announce_seen_v1';
var LS_LANG='nyala_lang';

function getLang(){try{return localStorage.getItem(LS_LANG)==='en'?'en':'id';}catch(e){return 'id';}}
function L(id,en){return getLang()==='en'?en:id;}

/* --- CSS INJECTION --- */
var css=document.createElement('style');
css.textContent=`
/* Banner Styles */
#ny-banner{position:fixed;bottom:80px;left:50%;transform:translateX(-50%) translateY(120%);width:calc(100% - 32px);max-width:480px;background:linear-gradient(160deg,#2a1f22,#1a1214);border:1px solid rgba(229,199,134,.4);border-radius:16px;padding:16px;box-shadow:0 10px 30px rgba(0,0,0,.6);z-index:9800;transition:transform .4s cubic-bezier(.2,.8,.2,1);display:flex;gap:12px;align-items:flex-start;}
#ny-banner.show{transform:translateX(-50%) translateY(0);}
#ny-banner .nb-icon{font-size:1.5rem;flex-shrink:0;}
#ny-banner .nb-content{flex:1;}
#ny-banner .nb-title{color:#e5c786;font-weight:800;font-size:.9rem;margin-bottom:4px;display:block;}
#ny-banner .nb-body{color:#c9aeb2;font-size:.8rem;line-height:1.5;margin-bottom:10px;display:block;}
#ny-banner .nb-actions{display:flex;gap:8px;justify-content:flex-end;}
#ny-banner button{border:none;background:none;font-family:inherit;font-weight:700;font-size:.8rem;cursor:pointer;padding:6px 12px;border-radius:8px;transition:.2s;}
#ny-banner .nb-close{color:#8a6f74;}
#ny-banner .nb-close:hover{color:#c9aeb2;background:rgba(255,255,255,.05);}
#ny-banner .nb-link{background:rgba(229,199,134,.15);color:#e5c786;border:1px solid rgba(229,199,134,.3);}
#ny-banner .nb-link:hover{background:rgba(229,199,134,.25);}

/* Changelog Page Styles */
#ny-changelog-overlay{position:fixed;inset:0;z-index:9900;background:rgba(14,12,13,.95);backdrop-filter:blur(8px);display:none;flex-direction:column;overflow-y:auto;padding:20px 16px 40px;}
#ny-changelog-overlay.open{display:flex;}
.nycl-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:24px;max-width:600px;width:100%;margin-left:auto;margin-right:auto;}
.nycl-title{font-family:'Bricolage Grotesque',sans-serif;font-size:1.4rem;color:#e5c786;font-weight:800;}
.nycl-close{background:none;border:1px solid rgba(212,165,165,.3);color:#d4a5a5;width:36px;height:36px;border-radius:50%;font-size:1.2rem;cursor:pointer;display:flex;align-items:center;justify-content:center;}
.nycl-list{max-width:600px;width:100%;margin:0 auto;display:flex;flex-direction:column;gap:20px;}
.nycl-item{background:linear-gradient(160deg,#1e181a,#151012);border:1px solid rgba(212,165,165,.15);border-radius:16px;padding:20px;}
.nycl-item-head{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px;border-bottom:1px dashed rgba(212,165,165,.2);padding-bottom:8px;}
.nycl-ver{color:#e5c786;font-weight:800;font-size:1.1rem;}
.nycl-date{color:#8a6f74;font-size:.75rem;font-weight:600;}
.nycl-item-title{color:#f2e4e6;font-weight:700;font-size:.95rem;margin-bottom:10px;}
.nycl-points{list-style:none;padding:0;margin:0;}
.nycl-points li{position:relative;padding-left:20px;margin-bottom:8px;color:#c9aeb2;font-size:.85rem;line-height:1.6;}
.nycl-points li::before{content:"✦";position:absolute;left:0;color:#b76e79;font-size:.8rem;top:2px;}
`;
document.head.appendChild(css);

/* --- LOGIC BANNER (OPSI 1) --- */
function checkBanner(){
  fetch('announce.json?t='+Date.now(), {cache:'no-store'})
    .then(r=>r.ok?r.json():null)
    .then(data=>{
      if(!data||!data.id)return;
      var seenId=null;
      try{seenId=localStorage.getItem(LS_SEEN);}catch(e){}
      
      // Jika sudah dilihat, jangan tampilkan lagi
      if(seenId===data.id)return;

      showBanner(data);
    })
    .catch(e=>console.warn('[NYALA] Announce fetch failed (offline?)',e));
}

function showBanner(data){
  // Hapus banner lama jika ada
  var old=document.getElementById('ny-banner');
  if(old)old.remove();

  var lang=getLang();
  var title=data['title_'+lang]||data.title_id;
  var body=data['body_'+lang]||data.body_id;
  var linkLabel=data['link_label_'+lang]||data.link_label_id;

  var el=document.createElement('div');
  el.id='ny-banner';
  el.innerHTML=`
    <div class="nb-icon">✨</div>
    <div class="nb-content">
      <span class="nb-title">${title}</span>
      <span class="nb-body">${body}</span>
      <div class="nb-actions">
        <button class="nb-close" id="nbClose">${L('Nanti','Later')}</button>
        ${data.link?`<button class="nb-link" id="nbLink">${linkLabel}</button>`:''}
      </div>
    </div>
  `;
  document.body.appendChild(el);

  // Animasi masuk
  setTimeout(()=>el.classList.add('show'),100);

  // Handlers
  var closeBtn=document.getElementById('nbClose');
  var linkBtn=document.getElementById('nbLink');

  function dismiss(){
    el.classList.remove('show');
    setTimeout(()=>el.remove(),400);
    try{localStorage.setItem(LS_SEEN,data.id);}catch(e){}
  }

  if(closeBtn)closeBtn.onclick=dismiss;
  if(linkBtn)linkBtn.onclick=function(){
    dismiss();
    // Navigasi internal jika di dalam iframe, atau location.href biasa
    if(window.parent&&window.parent!==window){
       // Coba trigger navigasi parent jika ada fungsi showFrame
       try{window.parent.showFrame(data.link, true);}catch(e){window.location.href=data.link;}
    }else{
       window.location.href=data.link;
    }
  };
}

/* --- LOGIC CHANGELOG (OPSI 2) --- */
function initChangelogTrigger(){
  // Cari tempat untuk menaruh tombol "Apa yang Baru"
  // Kita taruh di footer index.html atau di section laporan
  // Karena kita tidak ingin mengubah HTML index.html secara invasif,
  // kita akan inject tombol kecil di sebelah tombol "Kocok semangat lagi" atau di footer.
  
  // Strategi: Inject di footer jika ada, atau buat floating button kecil?
  // Mari kita inject link teks sederhana di footer element jika ada.
  var footer=document.querySelector('footer');
  if(footer && !document.getElementById('ny-changelog-btn')){
     var btn=document.createElement('button');
     btn.id='ny-changelog-btn';
     btn.textContent=L('📋 Apa yang Baru?','📋 What\'s New?');
     btn.style.cssText='background:none;border:none;color:var(--gold);text-decoration:underline;font-size:.76rem;font-weight:700;margin-top:9px;cursor:pointer;display:block;margin-left:auto;margin-right:auto;';
     btn.onclick=openChangelog;
     
     // Insert sebelum tombol backup/restore jika ada, atau append
     var backupBtn=document.getElementById('backupBtn');
     if(backupBtn){
       backupBtn.parentNode.insertBefore(btn, backupBtn);
       // Rapikan sedikit
       btn.style.display='inline-block';
       btn.style.marginRight='10px';
     }else{
       footer.appendChild(btn);
     }
  }
}

function openChangelog(){
  var overlay=document.getElementById('ny-changelog-overlay');
  if(!overlay){
    overlay=document.createElement('div');
    overlay.id='ny-changelog-overlay';
    overlay.innerHTML=`
      <div class="nycl-header">
        <span class="nycl-title">${L('Riwayat Pembaruan','Update History')}</span>
        <button class="nycl-close" id="nyclClose">✕</button>
      </div>
      <div class="nycl-list" id="nyclList">
        <div style="text-align:center;color:#8a6f74;padding:40px;">${L('Memuat...','Loading...')}</div>
      </div>
    `;
    document.body.appendChild(overlay);
    document.getElementById('nyclClose').onclick=closeChangelog;
  }
  
  overlay.classList.add('open');
  document.body.style.overflow='hidden'; // Lock scroll background
  
  // Fetch data
  var listEl=document.getElementById('nyclList');
  fetch('changelog.json?t='+Date.now(), {cache:'no-store'})
    .then(r=>r.ok?r.json():null)
    .then(data=>{
      if(!data||!data.history){
        listEl.innerHTML=`<div style="text-align:center;color:#8a6f74;">${L('Tidak ada data.','No data.')}</div>`;
        return;
      }
      renderChangelogList(data.history, listEl);
    })
    .catch(e=>{
      listEl.innerHTML=`<div style="text-align:center;color:#e08585;">${L('Gagal memuat riwayat.','Failed to load history.')}</div>`;
    });
}

function closeChangelog(){
  var overlay=document.getElementById('ny-changelog-overlay');
  if(overlay){
    overlay.classList.remove('open');
    document.body.style.overflow='';
  }
}

function renderChangelogList(history, container){
  var lang=getLang();
  var html='';
  history.forEach(function(item){
    var title=item['title_'+lang]||item.title_id;
    var points=item['points_'+lang]||item.points_id;
    var pointsHtml=points.map(p=>`<li>${p}</li>`).join('');
    
    html+=`
      <div class="nycl-item">
        <div class="nycl-item-head">
          <span class="nycl-ver">v${item.version}</span>
          <span class="nycl-date">${item.date}</span>
        </div>
        <div class="nycl-item-title">${title}</div>
        <ul class="nycl-points">${pointsHtml}</ul>
      </div>
    `;
  });
  container.innerHTML=html;
}

/* --- INIT --- */
function boot(){
  // Delay sedikit agar tidak bentrok dengan init utama app.js
  setTimeout(function(){
    checkBanner();
    initChangelogTrigger();
  }, 1500);
  
  // Re-render bahasa jika berubah
  window.addEventListener('storage',function(e){
    if(e.key===LS_LANG){
       // Update teks tombol changelog jika ada
       var btn=document.getElementById('ny-changelog-btn');
       if(btn)btn.textContent=L('📋 Apa yang Baru?','📋 What\'s New?');
       
       // Jika changelog sedang terbuka, refresh isinya
       var overlay=document.getElementById('ny-changelog-overlay');
       if(overlay&&overlay.classList.contains('open')){
         openChangelog(); // Re-fetch & render
       }
    }
  });
}

if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',boot);
}else{
  boot();
}

})();
