/* nyala-murottal-bg.js — Murottal latar belakang: satu file surah utuh, Media Session
   (kontrol lock-screen), tahan layar-mati & pindah-tab, unduh offline + putar dari cache.
   Tidak membaca/menulis key data user (nyala_v1 dll); state sendiri di nyala_mb_*. */
(function(){
'use strict';
if(window.__nyalaMB)return;window.__nyalaMB=true;
var IS_TOP=(window.top===window);
var CH=(typeof BroadcastChannel!=='undefined')?new BroadcastChannel('nyala-murottal-v1'):null;
var LS='nyala_mb_state',AUDIO_CACHE='nyala-audio-v1';
var NAMES=["Al-Faatihah","Al-Baqarah","Aali Imraan","An-Nisaa","Al-Maa-idah","Al-An-aam","Al-A-raaf","Al-Anfaal","At-Tawbah","Yuunus","Huud","Yuusuf","Ar-Ra'd","Ibraahiim","Al-Hijr","An-Nahl","Al-Israa","Al-Kahf","Maryam","Taa Haa","Al-Anbiyaa","Al-Hajj","Al-Mu-minuun","An-Nuur","Al-Furqaan","Asy-Syu-araa","An-Naml","Al-Qashash","Al-Ankabuut","Ar-Ruum","Luqman","As-Sajdah","Al-Ahzaab","Saba","Faathir","Yaa Siin","Ash-Shaaffaat","Shaad","Az-Zumar","Ghaafir","Fushshilat","Asy-Syuura","Az-Zukhruf","Ad-Dukhaan","Al-Jaatsiyah","Al-Ahqaaf","Muhammad","Al-Fath","Al-Hujuraat","Qaaf","Adz-Dzaariyaat","Ath-Thuur","An-Najm","Al-Qamar","Ar-Rahmaan","Al-Waaqi-ah","Al-Hadiid","Al-Mujaadilah","Al-Hasyr","Al-Mumtahanah","Ash-Shaff","Al-Jumu-ah","Al-Munaafiquun","At-Taghaabun","Ath-Thalaaq","At-Tahriim","Al-Mulk","Al-Qalam","Al-Haaqqah","Al-Ma-aarij","Nuuh","Al-Jinn","Al-Muzzammil","Al-Muddatstsir","Al-Qiyaamah","Al-Insaan","Al-Mursalaat","An-Naba","An-Naazi-aat","Abasa","At-Takwiir","Al-Infithaar","Al-Muthaffifiin","Al-Insyiqaaq","Al-Buruuj","Ath-Thaariq","Al-A-laa","Al-Ghaasyiyah","Al-Fajr","Al-Balad","Asy-Syams","Al-Lail","Adh-Dhuhaa","Al-Insyiraah","At-Tiin","Al-Alaq","Al-Qadr","Al-Bayyinah","Az-Zalzalah","Al-Aadiyaat","Al-Qaari-ah","At-Takaatsur","Al-Ashr","Al-Humazah","Al-Fiil","Quraisy","Al-Maa-uun","Al-Kautsar","Al-Kaafiruun","An-Nashr","Al-Lahab","Al-Ikhlaash","Al-Falaq","An-Naas"];
var COUNTS=[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,6];
var QARI={
 '05':{name:'Misyari Al-Afasi',ed:'ar.alafasy',mp:'https://server8.mp3quran.net/afs/'},
 '10':{name:'Mahmoud Al-Husary',ed:'ar.husary',mp:'https://server13.mp3quran.net/husr/'},
 '12':{name:'Ahmed Al-Ajamy',ed:'ar.ahmedajamy',mp:'https://server10.mp3quran.net/ajm/'},
 '13':{name:'Muhammad Ayyoub',ed:'ar.muhammadayyoub',mp:'https://server8.mp3quran.net/ayyub/'},
 '14':{name:'Maher Al-Muaiqly',ed:'ar.mahermuaiqly',mp:'https://server12.mp3quran.net/maher/'},
 '01':{name:'Abdullah Al-Juhany',ed:'',mp:'https://server13.mp3quran.net/jhn/'},
 '02':{name:'Abdul Muhsin Al-Qasim',ed:'',mp:'https://server8.mp3quran.net/qasm/'},
 '04':{name:'Ibrahim Al-Dossari',ed:'',mp:'https://server10.mp3quran.net/dosari/'},
 '06':{name:'Yasser Al-Dosari',ed:'',mp:'https://server11.mp3quran.net/yasser/'}
};
function pad3(n){return ('00'+n).slice(-3);}
function sources(surah,qk){
  var q=QARI[qk]||QARI['05'],u=[];
  if(q.ed)u.push('https://cdn.islamic.network/quran/audio-surah/128/'+q.ed+'/'+surah+'.mp3');
  u.push(q.mp+pad3(surah)+'.mp3');
  return u;
}
function ayahSources(g,qk){
  var q=QARI[qk]||QARI['05'],u=[];
  if(q.ed)u.push('https://cdn.islamic.network/quran/audio/128/'+q.ed+'/'+g+'.mp3');
  u.push('https://everyayah.com/data/Alafasy_128kbps/'+pad3(Math.floor(g/1000))+pad3(g%1000)+'.mp3');
  return u;
}
function load(){try{var s=JSON.parse(localStorage.getItem(LS));return s&&typeof s==='object'?s:{};}catch(e){return {};}}
function save(p){try{var s=load();for(var k in p)s[k]=p[k];localStorage.setItem(LS,JSON.stringify(s));}catch(e){}}
var st=load();
var S={surah:st.surah||1,qari:st.qari||'05',vol:st.vol!=null?st.vol:1,muted:!!st.muted,repeat:!!st.repeat,autoNext:!!st.autoNext};
var audio=null,mode='stream',srcIdx=0,fbList=null,fbIdx=0,blobUrl=null,playing=false,dur=0,cacheReady=false;

function fmt(t){t=Math.max(0,Math.floor(t||0));return Math.floor(t/60)+':'+('0'+(t%60)).slice(-2);}
function post(m){if(CH)try{CH.postMessage(m);}catch(e){}}
function toast(m){
  var b=document.getElementById('toasts');if(!b)return;
  var t=document.createElement('div');t.className='toast gold';t.textContent=m;
  b.appendChild(t);while(b.children.length>3)b.removeChild(b.firstChild);
  setTimeout(function(){t.classList.add('go');setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},320);},2600);
}

/* ---------- CSS ---------- */
var css=document.createElement('style');
css.textContent=''
+'#nyalaPlayer{display:none!important}'
+'#mbBar{position:fixed;left:50%;transform:translateX(-50%);width:min(560px,calc(100% - 20px));bottom:12px;z-index:9400;background:linear-gradient(160deg,#241c1f,#171314);border:1px solid rgba(229,199,134,.35);border-radius:18px;padding:12px 14px;box-shadow:0 18px 44px -18px rgba(0,0,0,.85),0 0 40px -20px rgba(183,110,121,.6);font-family:"Plus Jakarta Sans",system-ui,sans-serif;color:#f2e4e6}'
+'body.mb-hasnav #mbBar{bottom:82px}'
+'#mbBar .r1{display:flex;align-items:center;gap:10px}'
+'#mbBar .art{width:44px;height:44px;border-radius:12px;background:linear-gradient(140deg,#b76e79,#8f4f5b);display:flex;align-items:center;justify-content:center;font-size:1.2rem;flex:0 0 auto;box-shadow:inset 0 0 0 1px rgba(255,255,255,.15)}'
+'#mbBar .tt{flex:1;min-width:0}'
+'#mbBar .t1{font-weight:800;font-size:.85rem;color:#e8c4c8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
+'#mbBar .t2{font-size:.7rem;color:#8a6f74;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
+'#mbBar .mode{font-size:.6rem;font-weight:800;letter-spacing:.6px;border-radius:999px;padding:3px 8px;border:1px solid currentColor;flex:0 0 auto}'
+'#mbBar .mode.off{color:#9fd08f}#mbBar .mode.stream{color:#8fc3d0}#mbBar .mode.fb{color:#e5c786}'
+'#mbBar .seek{width:100%;margin:8px 0 2px;accent-color:#b76e79;height:4px}'
+'#mbBar .times{display:flex;justify-content:space-between;font-size:.66rem;color:#8a6f74;font-weight:700}'
+'#mbBar .r2{display:flex;align-items:center;gap:6px;margin-top:8px;flex-wrap:wrap}'
+'#mbBar button{border:1px solid rgba(212,165,165,.3);background:rgba(212,165,165,.08);color:#e8c4c8;border-radius:10px;padding:7px 10px;font-size:.78rem;font-weight:800;cursor:pointer;transition:.15s}'
+'#mbBar button:hover{border-color:#e5c786;color:#e5c786}'
+'#mbBar button.on{background:linear-gradient(120deg,#b76e79,#8f4f5b);color:#fff;border-color:#d4a5a5}'
+'#mbBar button.play{background:linear-gradient(120deg,#e5c786,#c9a35c);color:#241a0c;border-color:transparent;min-width:44px}'
+'#mbBar select{background:rgba(0,0,0,.35);color:#f2e4e6;border:1px solid rgba(212,165,165,.3);border-radius:10px;padding:6px 8px;font-size:.72rem;font-weight:700;max-width:130px}'
+'#mbBar select option{background:#1e181a}'
+'#mbBar .vol{width:70px;accent-color:#e5c786}'
+'#mbBar .dl{position:relative;overflow:hidden}'
+'#mbBar .dl .p{position:absolute;left:0;top:0;bottom:0;background:rgba(159,208,143,.25);width:0%}'
+'#mbBar .dl span{position:relative}'
+'#mbBar ::-webkit-scrollbar{height:6px;width:6px}'
+'#mbBar ::-webkit-scrollbar-thumb{background:#b76e79;border-radius:999px}'
+'#mbHead{display:inline-flex;align-items:center;gap:5px}'
+'#mbStatus{font-size:.68rem;color:#9fd08f;font-weight:700;margin-left:8px}';
document.head.appendChild(css);

/* ---------- owner (top window) ---------- */
function ensureAudio(){
  if(audio)return audio;
  audio=new Audio();
  audio.preload='auto';
  audio.setAttribute('playsinline','');
  audio.volume=S.vol;audio.muted=S.muted;
  audio.addEventListener('timeupdate',function(){
    dur=audio.duration||dur;
    var cur=audio.currentTime||0;
    var sk=document.getElementById('mbSeek');if(sk&&!sk.matches(':active'))sk.value=cur;
    var c=document.getElementById('mbCur');if(c)c.textContent=fmt(cur);
    var d=document.getElementById('mbDur');if(d)d.textContent=fmt(dur);
    if('mediaSession' in navigator&&navigator.mediaSession.setPositionState&&dur){
      try{navigator.mediaSession.setPositionState({duration:dur,playbackRate:audio.playbackRate||1,position:Math.min(cur,dur)});}catch(e){}
    }
    post({t:'state',surah:S.surah,qari:S.qari,playing:playing,cur:cur,dur:dur,mode:mode});
  });
  audio.addEventListener('loadedmetadata',function(){dur=audio.duration||0;var d=document.getElementById('mbDur');if(d)d.textContent=fmt(dur);});
  audio.addEventListener('ended',function(){
    if(mode==='fb'){fbIdx++;if(fbIdx<fbList.length){playFb();return;}}
    if(S.repeat){audio.currentTime=0;audio.play().catch(function(){});return;}
    if(S.autoNext&&S.surah<114){start(S.surah+1,S.qari);return;}
    playing=false;setMS();paint();post({t:'state',surah:S.surah,qari:S.qari,playing:false,cur:0,dur:dur,mode:mode});
  });
  audio.addEventListener('error',function(){
    if(mode==='fb'){fbIdx++;if(fbIdx<fbList.length){playFb();return;}playing=false;paint();return;}
    srcIdx++;
    var list=sources(S.surah,S.qari);
    if(srcIdx<list.length){audio.src=list[srcIdx];audio.play().catch(function(){});}
    else{startFallback();}
  });
  audio.addEventListener('play',function(){playing=true;setMS();paint();post({t:'state',surah:S.surah,qari:S.qari,playing:true,cur:audio.currentTime,dur:dur,mode:mode});});
  audio.addEventListener('pause',function(){playing=false;setMS();paint();post({t:'state',surah:S.surah,qari:S.qari,playing:false,cur:audio.currentTime,dur:dur,mode:mode});});
  return audio;
}
function setMS(){
  if(!('mediaSession' in navigator))return;
  try{
    navigator.mediaSession.metadata=new MediaMetadata({
      title:'QS '+S.surah+' · '+NAMES[S.surah-1],
      artist:(QARI[S.qari]||QARI['05']).name,
      album:'NYALA · Murottal Latar Belakang',
      artwork:[{src:'icon.png',sizes:'512x512',type:'image/png'}]
    });
    navigator.mediaSession.playbackState=playing?'playing':'paused';
    var h=navigator.mediaSession.setActionHandler.bind(navigator.mediaSession);
    h('play',function(){ensureAudio().play().catch(function(){});});
    h('pause',function(){ensureAudio().pause();});
    h('stop',function(){ensureAudio().pause();ensureAudio().currentTime=0;});
    h('previoustrack',function(){start(Math.max(1,S.surah-1),S.qari);});
    h('nexttrack',function(){start(Math.min(114,S.surah+1),S.qari);});
    h('seekbackward',function(e){ensureAudio().currentTime=Math.max(0,(audio.currentTime||0)-(e.seekOffset||10));});
    h('seekforward',function(e){ensureAudio().currentTime=Math.min(dur||0,(audio.currentTime||0)+(e.seekOffset||10));});
    h('seekto',function(e){if(e.seekTime!=null)ensureAudio().currentTime=e.seekTime;});
  }catch(e){}
}
function startFallback(){
  mode='fb';fbIdx=0;fbList=[];
  var base=0;for(var i=0;i<S.surah-1;i++)base+=COUNTS[i];
  for(var a=1;a<=COUNTS[S.surah-1];a++)fbList.push(ayahSources(base+a,S.qari));
  playFb();
}
function playFb(){
  var list=fbList[fbIdx],k=0;
  function next(){
    if(k>=list.length){fbIdx++;if(fbIdx<fbList.length)playFb();else audio.dispatchEvent(new Event('ended'));return;}
    audio.src=list[k];k++;
    audio.play().catch(function(){next();});
  }
  audio.onerror=function(){next();};
  next();
  paint();
}
function start(surah,qari){
  S.surah=surah;S.qari=qari;save({surah:surah,qari:qari});
  ensureAudio();
  if(blobUrl){URL.revokeObjectURL(blobUrl);blobUrl=null;}
  srcIdx=0;mode='stream';
  var url=sources(surah,qari)[0];
  if(window.caches){
    caches.open(AUDIO_CACHE).then(function(c){return c.match(url);}).then(function(hit){
      if(hit){return hit.blob().then(function(b){blobUrl=URL.createObjectURL(b);mode='off';audio.src=blobUrl;audio.play().catch(function(){});paint();});}
      audio.src=url;audio.play().catch(function(){});paint();
    }).catch(function(){audio.src=url;audio.play().catch(function(){});paint();});
  }else{audio.src=url;audio.play().catch(function(){});paint();}
  setMS();
  post({t:'stop-legacy'});
  checkCache();
}
function toggle(){ensureAudio();if(playing)audio.pause();else audio.play().catch(function(){});}
function checkCache(){
  cacheReady=false;
  if(!window.caches){paint();return;}
  var url=sources(S.surah,S.qari)[0];
  caches.open(AUDIO_CACHE).then(function(c){return c.match(url);}).then(function(hit){cacheReady=!!hit;paint();}).catch(function(){paint();});
}
function download(){
  var url=sources(S.surah,S.qari)[0];
  var btn=document.getElementById('mbDl');
  fetch(url).then(function(r){
    if(!r.ok)throw 0;
    var total=+(r.headers.get('Content-Length')||0),got=0,chunks=[];
    var reader=r.body.getReader();
    function pump(){
      return reader.read().then(function(res){
        if(res.done){
          var blob=new Blob(chunks,{type:'audio/mpeg'});
          return caches.open(AUDIO_CACHE).then(function(c){return c.put(url,new Response(blob,{headers:{'Content-Type':'audio/mpeg','Content-Length':String(blob.size)}}));}).then(function(){cacheReady=true;toast('✅ Surah tersimpan untuk offline.');paint();});
        }
        chunks.push(res.value);got+=res.value.length;
        if(btn){var p=btn.querySelector('.p');if(p)p.style.width=(total?Math.round(got/total*100):50)+'%';var s=btn.querySelector('span');if(s)s.textContent='⬇ '+Math.round(got/1048576)+'MB';}
        return pump();
      });
    }
    return pump();
  }).catch(function(){toast('⚠️ Gagal mengunduh. Coba saat online.');paint();});
}

/* ---------- UI bar (top only) ---------- */
function buildBar(){
  if(document.getElementById('mbBar'))return;
  if(document.getElementById('nyalaFrameWrap'))document.body.classList.add('mb-hasnav');
  var bar=document.createElement('div');bar.id='mbBar';
  bar.innerHTML=''
  +'<div class="r1"><div class="art">🕌</div><div class="tt"><div class="t1" id="mbT1"></div><div class="t2" id="mbT2"></div></div><span class="mode stream" id="mbMode">STREAM</span></div>'
  +'<input class="seek" id="mbSeek" type="range" min="0" max="100" value="0" step="0.1" aria-label="Posisi">'
  +'<div class="times"><span id="mbCur">0:00</span><span id="mbDur">0:00</span></div>'
  +'<div class="r2">'
  +'<button id="mbPrev" type="button" aria-label="Surah sebelumnya">⏮</button>'
  +'<button class="play" id="mbPlay" type="button" aria-label="Putar/Jeda">▶</button>'
  +'<button id="mbNext" type="button" aria-label="Surah berikutnya">⏭</button>'
  +'<select id="mbSurah" aria-label="Surah"></select>'
  +'<select id="mbQari" aria-label="Qori"></select>'
  +'<button id="mbRepeat" type="button" title="Ulang surah">🔁</button>'
  +'<button id="mbAuto" type="button" title="Lanjut surah berikutnya">⏭️</button>'
  +'<button class="dl" id="mbDl" type="button"><span class="p"></span><span>⬇ Offline</span></button>'
  +'<input class="vol" id="mbVol" type="range" min="0" max="1" step="0.05" aria-label="Volume">'
  +'<button id="mbMute" type="button" aria-label="Bisukan">🔔</button>'
  +'</div>';
  document.body.appendChild(bar);
  var ss=document.getElementById('mbSurah');
  for(var i=1;i<=114;i++){var o=document.createElement('option');o.value=i;o.textContent=i+'. '+NAMES[i-1];ss.appendChild(o);}
  var qq=document.getElementById('mbQari');
  for(var k in QARI){var o2=document.createElement('option');o2.value=k;o2.textContent=QARI[k].name;qq.appendChild(o2);}
  ss.value=S.surah;qq.value=S.qari;
  document.getElementById('mbVol').value=S.vol;
  ss.addEventListener('change',function(){start(+this.value,S.qari);});
  qq.addEventListener('change',function(){start(S.surah,this.value);});
  document.getElementById('mbPlay').addEventListener('click',toggle);
  document.getElementById('mbPrev').addEventListener('click',function(){start(Math.max(1,S.surah-1),S.qari);});
  document.getElementById('mbNext').addEventListener('click',function(){start(Math.min(114,S.surah+1),S.qari);});
  document.getElementById('mbRepeat').addEventListener('click',function(){S.repeat=!S.repeat;save({repeat:S.repeat});paint();});
  document.getElementById('mbAuto').addEventListener('click',function(){S.autoNext=!S.autoNext;save({autoNext:S.autoNext});paint();});
  document.getElementById('mbDl').addEventListener('click',download);
  document.getElementById('mbVol').addEventListener('input',function(){S.vol=+this.value;save({vol:S.vol});if(audio){audio.volume=S.vol;audio.muted=false;S.muted=false;save({muted:false});}paint();});
  document.getElementById('mbMute').addEventListener('click',function(){S.muted=!S.muted;save({muted:S.muted});if(audio)audio.muted=S.muted;paint();});
  var sk=document.getElementById('mbSeek');
  sk.addEventListener('input',function(){if(audio&&dur){audio.currentTime=(+this.value/100)*dur;}});
  paint();
}
function paint(){
  var bar=document.getElementById('mbBar');if(!bar)return;
  document.getElementById('mbT1').textContent='QS '+S.surah+' · '+NAMES[S.surah-1];
  document.getElementById('mbT2').textContent=(QARI[S.qari]||QARI['05']).name+(cacheReady?' · siap offline':'');
  var m=document.getElementById('mbMode');
  m.className='mode '+(mode==='off'?'off':mode==='fb'?'fb':'stream');
  m.textContent=mode==='off'?'OFFLINE':mode==='fb'?'PER-AYAT':'STREAM';
  document.getElementById('mbPlay').textContent=playing?'⏸':'▶';
  document.getElementById('mbRepeat').classList.toggle('on',S.repeat);
  document.getElementById('mbAuto').classList.toggle('on',S.autoNext);
  document.getElementById('mbMute').textContent=S.muted?'🔕':'';
  var sk=document.getElementById('mbSeek');if(dur)sk.max=dur;
  var dl=document.getElementById('mbDl');
  if(cacheReady){dl.querySelector('span:last-child').textContent='✅ Offline';dl.querySelector('.p').style.width='100%';}
  else if(!dl.dataset.busy){dl.querySelector('span:last-child').textContent='⬇ Offline';}
}

/* ---------- remote (iframe) & legacy coordination ---------- */
function wireRemote(){
  var ps=document.getElementById('playSurahBtn');
  if(ps){
    ps.addEventListener('click',function(e){
      e.stopImmediatePropagation();e.preventDefault();
      var ss=document.getElementById('surahSelect'),qq=document.getElementById('qariSelect');
      post({t:'play',surah:ss?+ss.value:1,qari:qq?qq.value:'05'});
    },true);
    var st=document.createElement('span');st.id='mbStatus';ps.parentNode.insertBefore(st,ps.nextSibling);
  }
  document.addEventListener('play',function(e){
    if(e.target&&e.target.tagName==='AUDIO'&&e.target!==audio){post({t:'pause'});}
  },true);
}
function stopLegacy(){
  document.querySelectorAll('audio').forEach(function(a){if(a!==audio){try{a.pause();}catch(e){}}});
  var s=document.getElementById('seqStop');if(s)s.click();
  var b=document.getElementById('btnSendiri');if(b)b.click();
}
if(CH){
  CH.onmessage=function(e){
    var m=e.data||{};
    if(IS_TOP){
      if(m.t==='play')start(m.surah||1,m.qari||'05');
      else if(m.t==='pause'){if(audio)audio.pause();}
      else if(m.t==='toggle')toggle();
      else if(m.t==='stop-legacy')stopLegacy();
    }else{
      if(m.t==='state'){
        var s=document.getElementById('mbStatus');
        if(s)s.textContent=m.playing?('● Latar belakang: '+fmt(m.cur)+' / '+fmt(m.dur)):'';
      }
      else if(m.t==='stop-legacy')stopLegacy();
    }
  };
}

/* ---------- init ---------- */
function init(){
  if(IS_TOP){buildBar();ensureAudio();setMS();checkCache();}
  else{wireRemote();}
  window.addEventListener('storage',function(e){if(e.key===LS){var n=load();S.surah=n.surah||S.surah;S.qari=n.qari||S.qari;S.repeat=!!n.repeat;S.autoNext=!!n.autoNext;S.muted=!!n.muted;S.vol=n.vol!=null?n.vol:S.vol;paint();}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
