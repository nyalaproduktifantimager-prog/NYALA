/* nyala-badge.js — polesan: sisa menit timer tampil di badge ikon app (PWA) */
(function(){
'use strict';
function paint(){
  try{
    if(!('setAppBadge' in navigator))return;
    var m=document.title.match(/^\((\d+):/);
    if(m){navigator.setAppBadge(Math.max(1,parseInt(m[1],10)));}
    else if(navigator.clearAppBadge){navigator.clearAppBadge();}
  }catch(e){}
}
var t=document.querySelector('title');
if(t&&window.MutationObserver)new MutationObserver(paint).observe(t,{childList:true,characterData:true,subtree:true});
setInterval(paint,5000);
paint();
})();
