/* nyala-asma-deck.js - Asmaul Husna Interactive Card Deck (Self-Contained v2) */
(function(){
'use strict';

// Inject CSS langsung agar tidak bergantung styles.css eksternal
var css=document.createElement('style');
css.textContent=`
#asmaHusnaSection{margin-top:20px;padding-bottom:30px;opacity:1!important;}
#asmaHusnaSection .sec-head{text-align:center;margin-bottom:20px;}
#asmaHusnaSection .sec-head h2{color:#e5c786;font-size:1.5rem;margin:8px 0 4px;font-weight:800;}
#asmaHusnaSection .sec-head p{color:#c9aeb2;font-size:.85rem;}
.asma-deck-wrapper{max-width:360px;margin:0 auto;position:relative;}
.asma-deck-counter{text-align:center;color:#8a6f74;font-weight:700;font-size:.9rem;margin-bottom:12px;letter-spacing:1px;}
.asma-card-main{width:100%;height:420px;position:relative;perspective:1200px;cursor:pointer;transition:transform .3s cubic-bezier(.2,.7,.2,1);}
.asma-card-main.flipped{transform:rotateY(180deg);}
.asma-card-front,.asma-card-back{position:absolute;top:0;left:0;width:100%;height:100%;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:24px;padding:28px;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 10px 40px rgba(0,0,0,.5),0 0 0 1px rgba(212,165,165,.15);background:linear-gradient(145deg,#2a1f22 0%,#1a1214 100%);}
.asma-card-back{transform:rotateY(180deg);background:linear-gradient(145deg,#1f1a1c 0%,#151012 100%);}
.asma-arabic-large{font-family:'Amiri','Traditional Arabic',serif;font-size:3.2rem;color:#fff;text-align:center;line-height:1.3;margin-bottom:16px;direction:rtl;text-shadow:0 2px 10px rgba(229,199,134,.2);}
.asma-lat-name{color:#e5c786;font-weight:800;font-size:1.3rem;letter-spacing:1px;margin-bottom:8px;}
.asma-arti-label{color:#f2e4e6;font-size:1.05rem;font-weight:600;text-align:center;}
.asma-konteks-title{color:#d4a5a5;font-weight:700;font-size:.9rem;text-transform:uppercase;letter-spacing:2px;margin-bottom:16px;}
.asma-konteks-text{color:#c9aeb2;font-size:.95rem;line-height:1.7;text-align:center;flex:1;display:flex;align-items:center;justify-content:center;}
.asma-swipe-hint{color:#8a6f74;font-size:.75rem;margin-top:16px;opacity:.7;}
.asma-deck-controls{display:flex;justify-content:center;gap:16px;margin-top:20px;}
.asma-btn-prev,.asma-btn-next,.asma-btn-flip{width:48px;height:48px;border-radius:50%;border:1px solid rgba(212,165,165,.3);background:rgba(30,24,26,.8);color:#d4a5a5;font-size:1.4rem;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:all .2s ease;}
.asma-btn-prev:hover,.asma-btn-next:hover,.asma-btn-flip:hover{background:rgba(212,165,165,.15);border-color:#e5c786;color:#e5c786;transform:scale(1.05);}
.asma-progress-bar{width:100%;height:4px;background:rgba(212,165,165,.1);border-radius:2px;margin-top:16px;overflow:hidden;}
.asma-progress-fill{height:100%;background:linear-gradient(90deg,#b76e79,#e5c786);border-radius:2px;transition:width .3s ease;}
@media(max-width:400px){.asma-card-main{height:380px;}.asma-arabic-large{font-size:2.6rem;}.asma-lat-name{font-size:1.1rem;}.asma-deck-controls{gap:12px;}.asma-btn-prev,.asma-btn-next,.asma-btn-flip{width:44px;height:44px;font-size:1.2rem;}}
`;
document.head.appendChild(css);

var LS_ASMA='nyala_asma_deck_v2',LS_LANG='nyala_lang',LS_POS='nyala_asma_pos_v2';
var asmaList=[],currentIndex=0,totalCount=0,loaded=false;
var touchStartX=0,touchEndX=0,isSwiping=false;

function getLang(){try{return localStorage.getItem(LS_LANG)==='en'?'en':'id';}catch(e){return 'id';}}
function savePos(){try{localStorage.setItem(LS_POS,String(currentIndex));}catch(e){}}
function loadPos(){try{var p=localStorage.getItem(LS_POS);return p!==null?parseInt(p,10):0;}catch(e){return 0;}}

function loadData(cb){
  if(loaded&&asmaList.length===99){cb();return;}
  try{
    var cached=localStorage.getItem(LS_ASMA);
    if(cached){
      var parsed=JSON.parse(cached);
      if(parsed&&parsed.list&&parsed.list.length===99){
        asmaList=parsed.list;totalCount=99;loaded=true;
        currentIndex=Math.min(loadPos(),98);
        cb();return;
      }
    }
  }catch(e){}
  
  fetch('nyala-asma.json')
    .then(function(r){if(!r.ok)throw Error('net');return r.json();})
    .then(function(d){
      asmaList=(d&&d.list)||[];totalCount=asmaList.length;
      try{localStorage.setItem(LS_ASMA,JSON.stringify({list:asmaList}));}catch(e){}
      loaded=true;currentIndex=Math.min(loadPos(),totalCount-1);
      cb();
    })
    .catch(function(err){console.warn('[NYALA] Asma deck load fail:',err.message);cb();});
}

function getCurrentCard(){
  if(!asmaList.length)return null;
  return asmaList[currentIndex];
}

function renderCard(container){
  var card=getCurrentCard();
  if(!card||!container)return;
  var lang=getLang();
  var art=lang==='en'?card.en_arti:card.id_arti;
  var kontek=lang==='en'?card.konteks_en:card.konteks_id;
  
  container.innerHTML=''
    +'<div class="asma-deck-wrapper">'
      +'<div class="asma-deck-counter">'+card.no+' / '+totalCount+'</div>'
      +'<div class="asma-card-main" id="asmaCardMain">'
        +'<div class="asma-card-front">'
          +'<div class="asma-arabic-large">'+card.ar+'</div>'
          +'<div class="asma-lat-name">'+card.lat+'</div>'
          +'<div class="asma-arti-label">'+art+'</div>'
        +'</div>'
        +'<div class="asma-card-back">'
          +'<div class="asma-konteks-title">'+(lang==='en'?'Reflection':'Renungan')+'</div>'
          +'<p class="asma-konteks-text">'+kontek+'</p>'
          +'<div class="asma-swipe-hint">'+(lang==='en'?'Swipe left/right or tap to flip':'Geser kiri/kanan atau tap untuk balik')+'</div>'
        +'</div>'
      +'</div>'
      +'<div class="asma-deck-controls">'
        +'<button class="asma-btn-prev" aria-label="Previous">&#8592;</button>'
        +'<button class="asma-btn-flip" aria-label="Flip card">&#8635;</button>'
        +'<button class="asma-btn-next" aria-label="Next">&#8594;</button>'
      +'</div>'
      +'<div class="asma-progress-bar"><div class="asma-progress-fill" style="width:'+((card.no/totalCount)*100)+'%"></div></div>'
    +'</div>';
    
  bindEvents(container);
}

function navigate(dir){
  if(dir>0){
    currentIndex=(currentIndex+1)%totalCount;
  }else{
    currentIndex=(currentIndex-1+totalCount)%totalCount;
  }
  savePos();
  var container=document.getElementById('asmaDeckContainer');
  if(container)renderCard(container);
}

function flipCard(){
  var el=document.getElementById('asmaCardMain');
  if(el)el.classList.toggle('flipped');
}

function bindEvents(container){
  var prevBtn=container.querySelector('.asma-btn-prev');
  var nextBtn=container.querySelector('.asma-btn-next');
  var flipBtn=container.querySelector('.asma-btn-flip');
  var cardEl=container.querySelector('.asma-card-main');
  
  if(prevBtn)prevBtn.addEventListener('click',function(){navigate(-1);});
  if(nextBtn)nextBtn.addEventListener('click',function(){navigate(1);});
  if(flipBtn)flipBtn.addEventListener('click',function(){flipCard();});
  
  if(cardEl){
    cardEl.addEventListener('click',function(e){
      if(e.target.tagName==='BUTTON')return;
      flipCard();
    });
    
    cardEl.addEventListener('touchstart',function(e){
      touchStartX=e.changedTouches[0].screenX;
      isSwiping=true;
    },{passive:true});
    
    cardEl.addEventListener('touchend',function(e){
      if(!isSwiping)return;
      touchEndX=e.changedTouches[0].screenX;
      var diff=touchStartX-touchEndX;
      if(Math.abs(diff)>50){
        if(diff>0)navigate(1);
        else navigate(-1);
      }
      isSwiping=false;
    },{passive:true});
    
    var mouseDown=false,mouseStartX=0;
    cardEl.addEventListener('mousedown',function(e){
      mouseDown=true;mouseStartX=e.clientX;
      e.preventDefault();
    });
    document.addEventListener('mousemove',function(e){
      if(mouseDown)e.preventDefault();
    });
    document.addEventListener('mouseup',function(e){
      if(!mouseDown)return;
      var diff=mouseStartX-e.clientX;
      if(Math.abs(diff)>50){
        if(diff>0)navigate(1);else navigate(-1);
      }
      mouseDown=false;
    });
  }
  
  document.addEventListener('keydown',function(e){
    var deckVisible=document.getElementById('asmaDeckContainer');
    if(!deckVisible||!deckVisible.offsetParent)return;
    if(e.key==='ArrowRight'||e.key==='d')navigate(1);
    else if(e.key==='ArrowLeft'||e.key==='a')navigate(-1);
    else if(e.key==='f'||e.key===' ')flipCard();
  });
}

function mountDeckSection(){
  // Hapus section lama jika ada (dari render fallback app.js)
  var oldSec=document.getElementById('asmaHusnaSection');
  if(oldSec)oldSec.remove();
  
  var sec=document.createElement('section');
  sec.id='asmaHusnaSection';
  sec.className='container-fluid py-3 px-3 reveal in';
  sec.innerHTML='<div class="sec-head"><span class="badge pink">ASMAUL HUSNA</span><h2>99 Nama Indah Allah</h2><p>Kartu interaktif: geser atau tap untuk berpindah & merenung.</p></div><div id="asmaDeckContainer"></div>';
  
  // Sisipkan setelah Kebun atau sebelum footer
  var anchor=document.getElementById('kebun')||document.querySelector('#progressSection')||document.body.lastElementChild;
  if(anchor&&anchor.parentNode){
    anchor.parentNode.insertBefore(sec,anchor.nextSibling);
  }else{
    document.body.appendChild(sec);
  }
  
  loadData(function(){
    var container=document.getElementById('asmaDeckContainer');
    if(container)renderCard(container);
  });
  
  window.addEventListener('storage',function(e){
    if(e.key===LS_LANG){
      var container=document.getElementById('asmaDeckContainer');
      if(container)renderCard(container);
    }
  });
  document.addEventListener('change',function(e){
    if(e.target&&e.target.id==='nyalaLangSel'){
      setTimeout(function(){
        var container=document.getElementById('asmaDeckContainer');
        if(container)renderCard(container);
      },0);
    }
  });
}

// Mount paksa setelah init() selesai, dengan retry
function forceMount(){
  if(window.__nyalaBooted){
    setTimeout(mountDeckSection,100);
  }else{
    // Retry setiap 500ms sampai boot selesai
    var attempts=0;
    var interval=setInterval(function(){
      attempts++;
      if(window.__nyalaBooted||attempts>20){
        clearInterval(interval);
        mountDeckSection();
      }
    },500);
  }
}

// Jalankan segera saat script dimuat
forceMount();

})();
