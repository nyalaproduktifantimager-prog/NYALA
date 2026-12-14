// nyala-splash-fast.js v1
// Memastikan layar splash NYALA hilang cepat (<= ~2.2s) tanpa menunggu window.load /
// jaringan, sehingga pengguna langsung masuk aplikasi. Idempoten, tahan-exception,
// tidak menyentuh data user. ASCII-only.
(function(){
'use strict';
if(window.__nyalaSplashFast)return;window.__nyalaSplashFast=true;

var CAP=2200, GRACE=200, TICK=120;
var done=false, collected=false, refs=[], t0=Date.now();

function vw(){return window.innerWidth||document.documentElement.clientWidth||0;}
function vh(){return window.innerHeight||document.documentElement.clientHeight||0;}
function num(el,prop){try{return parseInt(getComputedStyle(el)[prop],10);}catch(e){return 0;}}
function vis(el){
  try{
    if(!el)return false;
    var cs=getComputedStyle(el);
    if(cs.display==='none'||cs.visibility==='hidden')return false;
    if(parseFloat(cs.opacity)<0.06)return false;
    var r=el.getBoundingClientRect();
    return r.width>0&&r.height>0;
  }catch(e){return false;}
}
function isOverlay(el){
  try{
    var cs=getComputedStyle(el),pos=cs.position,r=el.getBoundingClientRect();
    var big=r.width>=vw()*0.9&&r.height>=vh()*0.9;
    var z=num(el,'zIndex');
    var direct=(el.parentElement===document.body||el.parentElement===document.documentElement);
    return big&&((pos==='fixed'||pos==='absolute'||pos==='sticky'&&z>=50)||(direct&&z>=0));
  }catch(e){return false;}
}
function collect(){
  collected=true;refs=[];
  try{
    var re=/splash|loader|preload|preloader|boot|booting|loading|intro|launch|startup/i;
    var nodes=document.querySelectorAll('[id],[class]');
    var regexHits=[],overlays=[];
    for(var i=0;i<nodes.length;i++){
      var el=nodes[i];
      var id=el.id||'';
      var cl=(el.getAttribute&&el.getAttribute('class'))||'';
      if(re.test(id+' '+cl)){if(vis(el))regexHits.push(el);continue;}
      if(vis(el)&&isOverlay(el))overlays.push(el);
    }
    refs=regexHits.length?regexHits:overlays;
  }catch(e){refs=[];}
}
function hide(){
  if(done)return;done=true;
  try{
    for(var i=0;i<refs.length;i++){
      var el=refs[i];if(!el)continue;
      try{el.style.transition='opacity .3s ease';el.style.opacity='0';}catch(e){}
      (function(node){
        setTimeout(function(){
          try{
            node.style.display='none';node.style.visibility='hidden';
            node.style.pointerEvents='none';node.setAttribute('aria-hidden','true');
          }catch(e){}
        },340);
      })(el);
    }
  }catch(e){}
  try{document.dispatchEvent(new CustomEvent('nyala:splash-hidden'));}catch(e){}
}
function tick(){
  if(done)return;
  if(!collected||refs.length===0)collect();
  else{
    var allGone=true;
    for(var i=0;i<refs.length;i++){if(vis(refs[i])){allGone=false;break;}}
    if(allGone){done=true;return;} // splash sudah hilang sendiri oleh app.js
  }
  if(Date.now()-t0>=CAP)hide();
}
function accelerate(){
  if(done)return;
  collect();
  setTimeout(function(){if(!done)hide();},GRACE);
}

// Akselerator: hide sedini mungkin saat DOM siap atau saat app memberi tanda.
try{document.addEventListener('nyala:ready',function(){collect();hide();});}catch(e){}
try{window.addEventListener('nyala:ready',function(){collect();hide();});}catch(e){}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',accelerate);
else accelerate();

// Polling mandiri: menyelamatkan kasus DCL tertunda oleh script yang menunggu network,
// selama main thread tidak blocked (konsisten dengan logo splash yang sudah terlihat).
var iv=setInterval(function(){
  try{tick();}catch(e){}
  if(done)clearInterval(iv);
},TICK);
// Hentikan polling paling lambat sesaat setelah cap + margin.
setTimeout(function(){try{clearInterval(iv);}catch(e){}},CAP+1500);
})();
