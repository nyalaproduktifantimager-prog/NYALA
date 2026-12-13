/* nyala-asma-deck.js - Asmaul Husna Interactive Card Deck (FINAL BULLETPROOF v3) */
(function(){
'use strict';

// --- A. INJEKSI CSS OTOMATIS (Anti-Lupa Tempel CSS Manual) ---
var styleId='nyala-asma-css-v3';
if(!document.getElementById(styleId)){
  var css=document.createElement('style');
  css.id=styleId;
  css.textContent=`
    /* Container Utama */
    #asmaDeckRoot{margin-top:20px;padding-bottom:30px;width:100%;max-width:400px;margin-left:auto;margin-right:auto;}
    .asma-header{text-align:center;margin-bottom:15px;}
    .asma-title{color:#e5c786;font-size:1.4rem;font-weight:800;display:block;}
    .asma-subtitle{color:#c9aeb2;font-size:.8rem;display:block;margin-top:4px;}
    
    /* Kartu Deck */
    .asma-card-stage{position:relative;width:100%;height:420px;perspective:1000px;cursor:pointer;}
    .asma-card-inner{position:absolute;top:0;left:0;width:100%;height:100%;transition:transform .6s cubic-bezier(.4,.2,.2,1);transform-style:preserve-3d;}
    .asma-card-inner.flipped{transform:rotateY(180deg);}
    
    /* Sisi Depan & Belakang */
    .asma-face{position:absolute;width:100%;height:100%;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:20px;padding:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 10px 30px rgba(0,0,0,.5), inset 0 0 0 1px rgba(212,165,165,.15);}
    .asma-front{background:linear-gradient(160deg,#2a1f22,#151012);}
    .asma-back{background:linear-gradient(160deg,#1f1a1c,#100d0f);transform:rotateY(180deg);}
    
    /* Konten Teks */
    .asma-arabic{font-family:'Amiri','Traditional Arabic',serif;font-size:3rem;color:#fff;line-height:1.4;text-align:center;margin-bottom:15px;text-shadow:0 2px 8px rgba(229,199,134,.15);}
    .asma-latin{color:#e5c786;font-weight:800;font-size:1.2rem;letter-spacing:.5px;margin-bottom:8px;text-transform:capitalize;}
    .asma-meaning{color:#f2e4e6;font-size:1rem;font-weight:600;text-align:center;margin-bottom:auto;}
    .asma-reflection{color:#d4a5a5;font-size:.95rem;line-height:1.6;text-align:center;padding:10px;background:rgba(255,255,255,.03);border-radius:12px;width:100%;}
    .asma-hint{color:#8a6f74;font-size:.7rem;margin-top:15px;opacity:.8;text-align:center;}
    
    /* Kontrol Navigasi */
    .asma-controls{display:flex;justify-content:space-between;align-items:center;margin-top:15px;padding:0 10px;}
    .asma-btn{width:44px;height:44px;border-radius:50%;border:none;background:rgba(212,165,165,.1);color:#d4a5a5;font-size:1.2rem;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:all .2s;}
    .asma-btn:hover{background:rgba(212,165,165,.2);color:#e5c786;transform:scale(1.05);}
    .asma-counter{color:#8a6f74;font-size:.85rem;font-weight:700;}
    
    /* Progress Bar Tipis */
    .asma-progress{height:3px;background:rgba(255,255,255,.05);border-radius:2px;margin-top:10px;overflow:hidden;}
    .asma-fill{height:100%;background:linear-gradient(90deg,#b76e79,#e5c786);transition:width .3s ease;}
    
    @media(max-width:360px){.asma-card-stage{height:380px;}.asma-arabic{font-size:2.4rem;}}
  `;
  document.head.appendChild(css);
}

// --- B. LOGIKA DATA & STATE ---
var LS_DATA='nyala_asma_v3_data', LS_IDX='nyala_asma_v3_idx', LS_LANG='nyala_lang';
var asmaList=[], idx=0, totalCount=0, isLoaded=false;

function getLang(){try{return localStorage.getItem(LS_LANG)==='en'?'en':'id';}catch(e){return 'id';}}
function saveIdx(){try{localStorage.setItem(LS_IDX,String(idx));}catch(e){}}
function loadIdx(){try{var i=parseInt(localStorage.getItem(LS_IDX),10);return isNaN(i)?0:i;}catch(e){return 0;}}

function initData(cb){
  if(isLoaded&&asmaList.length>0){cb();return;}
  
  // 1. Cek Cache LocalStorage dulu (Instan & Offline Ready)
  try{
    var cached=localStorage.getItem(LS_DATA);
    if(cached){
      var parsed=JSON.parse(cached);
      if(parsed&&parsed.list&&parsed.list.length===99){
        asmaList=parsed.list;totalCount=99;idx=Math.min(loadIdx(),98);isLoaded=true;
        cb();return;
      }
    }
  }catch(e){console.warn('[Asma] Cache parse fail:',e);}

  // 2. Fetch dari Server (Jika cache kosong/rusak)
  fetch('nyala-asma.json')
    .then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();})
    .then(d=>{
      if(d&&d.list&&d.list.length===99){
        asmaList=d.list;totalCount=99;idx=Math.min(loadIdx(),98);
        try{localStorage.setItem(LS_DATA,JSON.stringify({list:asmaList}));}catch(e){}
        isLoaded=true;cb();
      }else{throw Error('Invalid JSON structure');}
    })
    .catch(err=>{
      console.error('[Asma] Load Fail:',err.message);
      // Fallback darurat: Render placeholder agar UI tidak crash total
      asmaList=[{no:1,lat:"Loading...",ar:"...",id_arti:"Tunggu sebentar",en_arti:"Wait a moment",konteks_id:"",konteks_en:""}];
      totalCount=1;isLoaded=true;cb();
    });
}

// --- C. RENDERING DECK ---
function renderDeck(container){
  if(!container)return;
  if(!asmaList.length){container.innerHTML='<div class="asma-header"><span class="asma-title">Asmaul Husna</span><p>Gagal memuat data.</p></div>';return;}
  
  var card=asmaList[idx];
  var lang=getLang();
  var art=lang==='en'?card.en_arti:card.id_arti;
  var ref=lang==='en'?card.konteks_en:card.konteks_id;
  var hintTxt=lang==='en'?'Tap to flip • Swipe left/right':'Tap untuk balik • Geser kiri/kanan';
  
  container.innerHTML=`
    <div id="asmaDeckRoot">
      <div class="asma-header">
        <span class="asma-title">${lang==='en'?'99 Names of Allah':'99 Nama Indah Allah'}</span>
        <span class="asma-subtitle">${lang==='en'?'Interactive Reflection':'Renungan Interaktif'}</span>
      </div>
      
      <div class="asma-card-stage" id="asmaStage">
        <div class="asma-card-inner" id="asmaInner">
          <!-- FRONT -->
          <div class="asma-face asma-front">
            <div class="asma-arabic">${card.ar}</div>
            <div class="asma-latin">${card.lat}</div>
            <div class="asma-meaning">${art}</div>
            <div class="asma-hint">${hintTxt}</div>
          </div>
          <!-- BACK -->
          <div class="asma-face asma-back">
            <div class="asma-reflection">${ref}</div>
            <div class="asma-hint">${lang==='en'?'Swipe to next name':'Geser untuk nama berikutnya'}</div>
          </div>
        </div>
      </div>
      
      <div class="asma-controls">
        <button class="asma-btn" onclick="__asmaNav(-1)" aria-label="Prev">&#8592;</button>
        <span class="asma-counter">${card.no} / ${totalCount}</span>
        <button class="asma-btn" onclick="__asmaNav(1)" aria-label="Next">&#8594;</button>
      </div>
      <div class="asma-progress"><div class="asma-fill" style="width:${(card.no/totalCount)*100}%"></div></div>
    </div>
  `;
  
  bindGestures();
}

// Fungsi Global untuk Tombol HTML Inline (Agar tidak perlu querySelector ulang tiap render)
window.__asmaNav=function(dir){
  if(dir>0)idx=(idx+1)%totalCount;
  else idx=(idx-1+totalCount)%totalCount;
  saveIdx();
  var cont=document.getElementById('asmaDeckContainer');
  if(cont)renderDeck(cont);
};

// --- D. GESTURES (SWIPE & FLIP) ---
function bindGestures(){
  var stage=document.getElementById('asmaStage');
  var inner=document.getElementById('asmaInner');
  if(!stage||!inner)return;
  
  // Click/Tap to Flip
  stage.addEventListener('click',function(e){
    // Jangan flip kalau klik tombol kontrol
    if(e.target.closest('.asma-btn'))return;
    inner.classList.toggle('flipped');
  });
  
  // Touch Swipe Logic
  let startX=0, startY=0, isDragging=false;
  
  stage.addEventListener('touchstart',function(e){
    startX=e.touches[0].clientX;
    startY=e.touches[0].clientY;
    isDragging=true;
  },{passive:true});
  
  stage.addEventListener('touchmove',function(e){
    if(!isDragging)return;
    e.preventDefault(); // Cegah scroll halaman saat swipe kartu
  },{passive:false});
  
  stage.addEventListener('touchend',function(e){
    if(!isDragging)return;
    isDragging=false;
    let endX=e.changedTouches[0].clientX;
    let diff=startX-endX;
    
    if(Math.abs(diff)>50){ // Threshold geser 50px
      if(diff>0) window.__asmaNav(1); // Swipe Left -> Next
      else window.__asmaNav(-1);     // Swipe Right -> Prev
    }
  },{passive:true});
}

// --- E. MOUNT SECTION KE DOM ---
function mountToDOM(){
  // Hapus section lama jika ada (dari app.js atau percobaan sebelumnya)
  var oldSec=document.getElementById('asmaHusnaSection');
  if(oldSec)oldSec.remove();
  
  // Buat Section Baru
  var sec=document.createElement('section');
  sec.id='asmaHusnaSection';
  sec.className='reveal in'; // Pastikan terlihat (Tahap 8 logic)
  sec.style.padding='20px 16px';
  
  // Container Target untuk Rendering
  var containerDiv=document.createElement('div');
  containerDiv.id='asmaDeckContainer';
  sec.appendChild(containerDiv);
  
  // Sisipkan setelah Kebun (atau sebelum Footer)
  var anchor=document.getElementById('kebun') || document.querySelector('#progressSection') || document.body.lastElementChild;
  if(anchor && anchor.parentNode){
    anchor.parentNode.insertBefore(sec, anchor.nextSibling);
  }else{
    document.body.appendChild(sec);
  }
  
  // Mulai Proses Data & Render
  initData(function(){
    renderDeck(containerDiv);
    
    // Hook Perubahan Bahasa Real-time
    window.addEventListener('storage',function(e){
      if(e.key===LS_LANG){
        var c=document.getElementById('asmaDeckContainer');
        if(c)renderDeck(c);
      }
    });
    // Tambahan listener untuk select dropdown bahasa di app utama
    document.addEventListener('change',function(e){
      if(e.target && (e.target.id==='nyalaLangSel' || e.target.name==='lang')){
         setTimeout(function(){
           var c=document.getElementById('asmaDeckContainer');
           if(c)renderDeck(c);
         },50);
      }
    });
  });
}

// Eksekusi Mount
if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',mountToDOM);
}else{
  mountToDOM();
}

})();
