/* nyala-asma-deck.js - Asmaul Husna Interactive Card Deck */
(function(){
'use strict';
var LS_ASMA='nyala_asma_deck_v1',LS_LANG='nyala_lang',LS_POS='nyala_asma_pos';
var asmaList=[],currentIndex=0,totalCount=0,loaded=false;
var touchStartX=0,touchEndX=0,isSwiping=false;

function pad(n){return n<10?'0'+n:''+n;}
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
  
  // Tap to flip (on card itself)
  if(cardEl){
    cardEl.addEventListener('click',function(e){
      // Ignore clicks on buttons inside card
      if(e.target.tagName==='BUTTON')return;
      flipCard();
    });
    
    // Touch/Swipe support
    cardEl.addEventListener('touchstart',function(e){
      touchStartX=e.changedTouches[0].screenX;
      isSwiping=true;
    },{passive:true});
    
    cardEl.addEventListener('touchend',function(e){
      if(!isSwiping)return;
      touchEndX=e.changedTouches[0].screenX;
      var diff=touchStartX-touchEndX;
      if(Math.abs(diff)>50){ // Minimum swipe distance
        if(diff>0)navigate(1); // Swipe left -> next
        else navigate(-1);     // Swipe right -> prev
      }
      isSwiping=false;
    },{passive:true});
    
    // Mouse drag support (desktop)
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
  
  // Keyboard navigation
  document.addEventListener('keydown',function(e){
    var deckVisible=document.getElementById('asmaDeckContainer');
    if(!deckVisible||!deckVisible.offsetParent)return; // Check if visible
    
    if(e.key==='ArrowRight'||e.key==='d')navigate(1);
    else if(e.key==='ArrowLeft'||e.key==='a')navigate(-1);
    else if(e.key==='f'||e.key===' ')flipCard();
  });
}

function mountDeckSection(){
  // Create section placeholder if not exists
  var sec=document.getElementById('asmaHusnaSection');
  if(!sec){
    sec=document.createElement('section');
    sec.id='asmaHusnaSection';
    sec.className='container-fluid py-3 px-3 reveal in';
    sec.innerHTML='<div class="sec-head"><span class="badge pink">ASMAUL HUSNA</span><h2>99 Nama Indah Allah</h2><p>Kartu interaktif: geser atau tap untuk berpindah & merenung.</p></div><div id="asmaDeckContainer"></div>';
    
    // Insert after Kebun section or before footer
    var anchor=document.getElementById('kebun')||document.querySelector('#progressSection')||document.body.lastElementChild;
    if(anchor&&anchor.parentNode){
      anchor.parentNode.insertBefore(sec,anchor.nextSibling);
    }else{
      document.body.appendChild(sec);
    }
  }
  
  loadData(function(){
    var container=document.getElementById('asmaDeckContainer');
    if(container)renderCard(container);
  });
  
  // Language change hook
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

// Auto-mount on load
window.addEventListener('load',function(){setTimeout(mountDeckSection,600);});

})();
