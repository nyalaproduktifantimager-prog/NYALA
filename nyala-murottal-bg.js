/* nyala-murottal-bg.js v3 — Murottal latar belakang + notifikasi media sistem.
   Bar pemutar HANYA tampil di menu Taman Qur'an; di menu lain ia sembunyi
   tetapi audio tetap hidup sampai surah selesai (owner audio = window TOP).
   Privacy: hanya menulis key nyala_mb_*; tidak menyentuh nyala_v1 dll. */
(function(){
'use strict';
if(window.__nyalaMB)return;window.__nyalaMB=true;
var IS_TOP=(window.top===window);
var CH=(typeof BroadcastChannel!=='undefined')?new BroadcastChannel('nyala-murottal-v1'):null;
var LS='nyala_mb_state',AUDIO_CACHE='nyala-audio-v1';
var NAMES=["Al-Faatihah","Al-Baqarah","Aali Imraan","An-Nisaa","Al-Maa-idah","Al-An-aam","Al-A-raaf","Al-Anfaal","At-Tawbah","Yuunus","Huud","Yuusuf","Ar-Ra'd","Ibraahiim","Al-Hijr","An-Nahl","Al-Israa","Al-Kahf","Maryam","Taa Haa","Al-Anbiyaa","Al-Hajj","Al-Mu-minuun","An-Nuur","Al-Furqaan","Asy-Syu-araa","An-Naml","Al-Qashash","Al-Ankabuut","Ar-Ruum","Luqman","As-Sajdah","Al-Ahzaab","Saba","Faathir","Yaa Siin","Ash-Shaaffaat","Shaad","Az-Zumar","Ghaafir","Fushshilat","Asy-Syuura","Az-Zukhruf","Ad-Dukhaan","Al-Jaatsiyah","Al-Ahqaaf","Muhammad","Al-Fath","Al-Hujuraat","Qaaf","Adz-Dzaariyaat","Ath-Thuur","An-Najm","Al-Qamar","Ar-Rahmaan","Al-Waaqi-ah","Al-Hadiid","Al-Mujaadilah","Al-Hasyr","Al-Mumtahanah","Ash-Shaff","Al-Jumu-ah","Al-Munaafiquun","At-Taghaabun","Ath-Thalaaq","At-Tahriim","Al-Mulk","Al-Qalam","Al-Haaqqah","Al-Ma-aarij","Nuuh","Al-Jinn","Al-Muzzammil","Al-Muddatstsir","Al-Qiyaamah","Al-Insaan","Al-Mursalaat","An-Naba","An-Naazi-aat","Abasa","At-Takwiir","Al-Infithaar","Al-Muthaffifiin","Al-Insyiqaaq","Al-Buruuj","Ath-Thaariq","Al-A-laa","Al-Ghaasyiyah","Al-Fajr","Al-Balad","Asy-Syams","Al-Lail","Adh-Dhuhaa","Al-Insyiraah","At-Tiin","Al-Alaq","Al-Qadr","Al-Bayyinah","Az-Zalzalah","Al-Aadiyaat","Al-Qaari-ah","At-Takaatsur","Al-Ashr","Al-Humazah","Al-Fiil","Quraisy","Al-Maa-uun","Al-Kautsar","Al-Kaafiruun","An-Nashr","Al-Lahab","Al-Ikhlaash","Al-Falaq","An-Naas"];
var COUNTS=[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,6];
var QARI={
 '05':{name:'Misyari Al-Afasi',ed:'ar.alafasy',ev:'Alafasy_128kbps',mp:'https://server8.mp3quran.net/afs/'},
 '10':{name:'Mahmoud Al-Husary',ed:'ar.husary',ev:'Husary_128kbps',mp:'https://server13.mp3quran.net/husr/'},
 '12':{name:'Ahmed Al-Ajamy',ed:'ar.ahmedajamy',ev:'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net',mp:'https://server10.mp3quran.net/ajm/'},
 '13':{name:'Muhammad Ayyoub',ed:'ar.muhammadayyoub',ev:'Muhammad_Ayyoub_128kbps',mp:'https://server8.mp3quran.net/ayyub/'},
 '14':{name:'Maher Al-Muaiqly',ed:'ar.mahermuaiqly',ev:'MaherAlMuaiqly128kbps',mp:'https://server12.mp3quran.net/maher/'},
 '01':{name:'Abdullah Al-Juhany',ed:'',ev:'Abdullaah_3awwaad_Al-Juhaynee_128kbps',mp:'https://server13.mp3quran.net/jhn/'},
 '02':{name:'Abdul Muhsin Al-Qasim',ed:'',ev:'Muhsin_Al_Qasim_192kbps',mp:'https://server8.mp3quran.net/qasm/'},
 '04':{name:'Ibrahim Al-Dossari',ed:'',ev:'',mp:'https://server10.mp3quran.net/dosari/'},
 '06':{name:'Yasser Al-Dosari',ed:'',ev:'Yasser_Ad-Dussary_128kbps',mp:'https://server11.mp3quran.net/yasser/'}
};
function pad3(n){return ('00'+n).slice(-3);}
function q(k){return QARI[k]||QARI['05'];}
function cacheKey(s,k){var e=q(k).ed;return e?('https://cdn.islamic.network/quran/audio-surah/128/'+e+'/'+s+'.mp3'):('https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/'+s+'.mp3#q'+k);}
function fullSources(s,k){
  var e=q(k).ed,u=[];
  if(e)u.push('https://cdn.islamic.network/quran/audio-surah/128/'+e+'/'+s+'.mp3');
  if(e)u.push('https://cdn.islamic.network/quran/audio-surah/64/'+e+'/'+s+'.mp3');
  u.push(q(k).mp+pad3(s)+'.mp3');
  if(!e)u.push('https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/'+s+'.mp3');
  return u;
}
function ayahSources(s,a,g,k){
  var e=q(k).ed,u=[];
  if(e)u.push('https://cdn.islamic.network/quran/audio/128/'+e+'/'+g+'.mp3');
  u.push('https://everyayah.com/data/'+(q(k).ev||'Alafasy_128kbps')+'/'+pad3(s)+pad3(a)+'.mp3');
  u.push('https://everyayah.com/data/Alafasy_128kbps/'+pad3(s)+pad3(a)+'.mp3');
  return u;
}
function load(){try{var s=JSON.parse(localStorage.getItem(LS));return s&&typeof s==='object'?s:{};}catch(e){return {};}}
function save(p){try{var s=load();for(var k in p)s[k]=p[k];localStorage.setItem(LS,JSON.stringify(s));}catch(e){}}
var st=load();
var S={surah:st.surah||1,qari:st.qari||'05',vol:st.vol!=null?st.vol:1,muted:!!st.muted,repeat:!!st.repeat,autoNext:!!st.autoNext};
var audio=null,mode='idle',playing=false,dur=0,blobUrl=null,cacheReady=false;
var Q=null,Qi=0,loadToken=0,watchdog=0;
var quranViewOn=false,barWasVisible=false;

function fmt(t){t=Math.max(0,Math.floor(t||0));return Math.floor(t/60)+':'+('0'+(t%60)).slice(-2);}
function post(m){if(CH)try{CH.postMessage(m);}catch(e){}}
function toast(m){
  var b=document.getElementById('toasts');if(!b)return;
  var t=document.createElement('div');t.className='toast gold';t.textContent=m;
  b.appendChild(t);while(b.children.length>3)b.removeChild(b.firstChild);
  setTimeout(function(){t.classList.add('go');setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},320);},2600);
}

var css=document.createElement('style');
css.textContent=''
+'#nyalaPlayer{display:none!important}'
+'#mbBar{position:fixed;left:50%;transform:translateX(-50%);width:min(560px,calc(100% - 20px));bottom:12px;z-index:9400;background:linear-gradient(160deg,#241c1f,#171314);border:1px solid rgba(229,199,134,.35);border-radius:18px;padding:12px 14px;box-shadow:0 18px 44px -18px rgba(0,0,0,.85),0 0 40px -20px rgba(183,110,121,.6);font-family:"Plus Jakarta Sans",system-ui,sans-serif;color:#f2e4e6}'
+'body.mb-hasnav #mbBar{bottom:82px}'
+'#mbBar .r1{display:flex;align-items:center;gap:10px}'
+'#mbBar .art{width:44px;height:44px;border-radius:12px;background:linear-gradient(140deg,#b76e79,#8f4f5b);display:flex;align-items:center;justify-content:center;font-size:1.2rem;flex:0 0 auto}'
+'#mbBar .tt{flex:1;min-width:0}'
+'#mbBar .t1{font-weight:800;font-size:.85rem;color:#e8c4c8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
+'#mbBar .t2{font-size:.7rem;color:#8a6f74;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
+'#mbBar .mode{font-size:.6rem;font-weight:800;letter-spacing:.6px;border-radius:999px;padding:3px 8px;border:1px solid currentColor;flex:0 0 auto}'
+'#mbBar .mode.off{color:#9fd08f}#mbBar .mode.stream{color:#8fc3d0}#mbBar .mode.fb{color:#e5c786}#mbBar .mode.idle{color:#8a6f74}'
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
+'#mbStatus{font-size:.68rem;color:#9fd08f;font-weight:700;margin-left:8px}';
document.head.appendChild(css);

/* ---------- visibilitas bar: hanya di Taman Qur'an ---------- */
function barShouldShow(){
  if(!IS_TOP)return false;
  var p=location.pathname||'';
  if(/quran\.html$/i.test(p))return true;          /* quran berdiri sendiri */
  if(/(dzikir|asma)\.html$/i.test(p))return false;  /* halaman spiritual lain */
  return quranViewOn;                               /* index: hanya saat frame Qur'an aktif */
}
function syncBar(){
  var bar=document.getElementById('mbBar');if(!bar)return;
  var show=barShouldShow();
  bar.style.display=show?'':'none';
  bar.setAttribute('aria-hidden',show?'false':'true');
  if(barWasVisible&&!show&&playing){
    toast('🎧 Murottal tetap mengalun di latar belakang.');
  }
  if(!barWasVisible&&show&&playing){
    toast('🕌 Murottal dilanjutkan: QS '+S.surah+' · '+NAMES[S.surah-1]);
  }
  barWasVisible=show;
}
function trackView(){
  if(!IS_TOP)return;
  function read(){var h=(location.hash||'').replace('#','');quranViewOn=(h==='quran');syncBar();}
  quranViewOn=((location.hash||'').replace('#','')==='quran');
  window.addEventListener('hashchange',read);
  window.addEventListener('popstate',read);
}

/* ---------- Media Session (notifikasi sistem + kontrol lock-screen) ---------- */
function setMeta(){
  if(!('mediaSession' in navigator))return;
  try{
    navigator.mediaSession.metadata=new MediaMetadata({
      title:'QS '+S.surah+' · '+NAMES[S.surah-1],
      artist:q(S.qari).name,
      album:'NYALA · Murottal',
      artwork:[{src:'icon.png',sizes:'512x512',type:'image/png'},{src:'icon.png',sizes:'192x192',type:'image/png'}]
    });
  }catch(e){}
}
function setState(){
  if(!('mediaSession' in navigator))return;
  try{
    navigator.mediaSession.playbackState=playing?'playing':'paused';
    var ms=navigator.mediaSession,H=ms.setActionHandler.bind(ms);
    H('play',function(){play();});
    H('pause',function(){pause();});
    H('stop',function(){pause();if(audio)audio.currentTime=0;});
    H('previoustrack',function(){start(Math.max(1,S.surah-1),S.qari);});
    H('nexttrack',function(){start(Math.min(114,S.surah+1),S.qari);});
    H('seekbackward',function(ev){if(audio)audio.currentTime=Math.max(0,(audio.currentTime||0)-(ev.seekOffset||10));});
    H('seekforward',function(ev){if(audio)audio.currentTime=Math.min(dur||0,(audio.currentTime||0)+(ev.seekOffset||10));});
    H('seekto',function(ev){if(audio&&ev.seekTime!=null)audio.currentTime=ev.seekTime;});
    if(ms.setPositionState&&dur){ms.setPositionState({duration:dur,playbackRate:1,position:Math.min(audio.currentTime||0,dur)});}
  }catch(e){}
}

/* ---------- mesin pemutar ---------- */
function ensureAudio(){
  if(audio)return audio;
  audio=new Audio();
  audio.preload='auto';
  audio.setAttribute('playsinline','');
  audio.volume=S.vol;audio.muted=S.muted;
  audio.addEventListener('playing',function(){clearTimeout(watchdog);});
  audio.addEventListener('timeupdate',function(){
    dur=audio.duration||dur;
    var cur=audio.currentTime||0;
    var sk=document.getElementById('mbSeek');if(sk&&document.activeElement!==sk)sk.value=dur?cur:0;
    var c=document.getElementById('mbCur');if(c)c.textContent=fmt(cur);
    var d=document.getElementById('mbDur');if(d)d.textContent=fmt(dur);
    setState();
    post({t:'state',surah:S.surah,qari:S.qari,playing:playing,cur:cur,dur:dur,mode:mode});
  });
  audio.addEventListener('loadedmetadata',function(){dur=audio.duration||0;var sk=document.getElementById('mbSeek');if(sk)sk.max=dur||100;var d=document.getElementById('mbDur');if(d)d.textContent=fmt(dur);});
  audio.addEventListener('play',function(){playing=true;setState();paint();post({t:'state',surah:S.surah,qari:S.qari,playing:true,cur:audio.currentTime,dur:dur,mode:mode});});
  audio.addEventListener('pause',function(){playing=false;setState();paint();post({t:'state',surah:S.surah,qari:S.qari,playing:false,cur:audio.currentTime,dur:dur,mode:mode});});
  audio.addEventListener('ended',function(){
    if(mode==='fb'){Qi++;playItem();return;}
    if(S.repeat){audio.currentTime=0;play();return;}
    if(S.autoNext&&S.surah<114){start(S.surah+1,S.qari);return;}
    playing=false;setState();paint();
    toast('✅ '+NAMES[S.surah-1]+' selesai dibacakan.');
    post({t:'state',surah:S.surah,qari:S.qari,playing:false,cur:0,dur:dur,mode:'idle'});
  });
  return audio;
}
function tryUrls(urls,onFail){
  var my=++loadToken,i=0;
  function attempt(){
    if(my!==loadToken)return;
    if(i>=urls.length){onFail();return;}
    var u=urls[i++];
    audio.src=u;
    clearTimeout(watchdog);
    watchdog=setTimeout(function(){
      if(my===loadToken&&!playing&&(audio.readyState||0)<3){attempt();}
    },9000);
    var p=audio.play();
    if(p&&p.catch)p.catch(function(){if(my===loadToken)attempt();});
  }
  audio.onerror=function(){if(my===loadToken){clearTimeout(watchdog);attempt();}};
  attempt();
}
function playItem(){
  if(!Q||Qi>=Q.length){
    if(mode==='fb'){mode='idle';playing=false;setState();paint();}
    return;
  }
  var item=Q[Qi];
  tryUrls(item.urls,function(){Qi++;playItem();});
}
function start(surah,qari){
  ensureAudio();
  S.surah=surah;S.qari=qari;save({surah:surah,qari:qari});
  loadToken++;clearTimeout(watchdog);
  if(blobUrl){URL.revokeObjectURL(blobUrl);blobUrl=null;}
  setMeta();
  var key=cacheKey(surah,qari);
  function goNetwork(){
    mode='stream';Q=[{urls:fullSources(surah,qari)}];Qi=0;
    playItem();paint();setState();
    post({t:'stop-legacy'});
  }
  if(window.caches){
    caches.open(AUDIO_CACHE).then(function(c){return c.match(key);}).then(function(hit){
      if(hit)return hit.blob().then(function(b){
        blobUrl=URL.createObjectURL(b);mode='off';
        audio.src=blobUrl;
        var p=audio.play();if(p&&p.catch)p.catch(function(){});
        paint();setState();post({t:'stop-legacy'});
      });
      goNetwork();
    }).catch(goNetwork);
  }else goNetwork();
  checkCache();
}
function play(){ensureAudio();var p=audio.play();if(p&&p.catch)p.catch(function(){toast('⚠️ Gagal memutar. Coba sumber lain atau unduh offline.');});}
function pause(){ensureAudio();audio.pause();}
function toggle(){ensureAudio();if(playing)pause();else play();}
function checkCache(){
  cacheReady=false;
  if(!window.caches){paint();return;}
  caches.open(AUDIO_CACHE).then(function(c){return c.match(cacheKey(S.surah,S.qari));}).then(function(h){cacheReady=!!h;paint();}).catch(function(){paint();});
}
function download(){
  var e=q(S.qari).ed;
  if(!e){toast('ℹ️ Qori ini belum mendukung unduh offline. Pilih Al-Afasi/Husary/Ajamy/Ayyoub/Muaiqly.');return;}
  var url='https://cdn.islamic.network/quran/audio-surah/128/'+e+'/'+S.surah+'.mp3';
  var btn=document.getElementById('mbDl');if(btn)btn.dataset.busy='1';
  fetch(url,{mode:'cors'}).then(function(r){
    if(!r.ok)throw 0;
    var total=+(r.headers.get('Content-Length')||0),got=0,chunks=[];
    var reader=r.body.getReader();
    function pump(){
      return reader.read().then(function(res){
        if(res.done){
          var blob=new Blob(chunks,{type:'audio/mpeg'});
          return caches.open(AUDIO_CACHE).then(function(c){
            return c.put(cacheKey(S.surah,S.qari),new Response(blob,{headers:{'Content-Type':'audio/mpeg','Content-Length':String(blob.size)}}));
          }).then(function(){cacheReady=true;toast('✅ '+NAMES[S.surah-1]+' tersimpan untuk offline.');paint();});
        }
        chunks.push(res.value);got+=res.value.length;
        if(btn){var p=btn.querySelector('.p');if(p)p.style.width=(total?Math.round(got/total*100):50)+'%';var s=btn.querySelector('span');if(s)s.textContent='⬇ '+(got/1048576).toFixed(1)+'MB';}
        return pump();
      });
    }
    return pump();
  }).catch(function(){toast('⚠️ Gagal mengunduh. Pastikan online.');}).then(function(){if(btn)delete btn.dataset.busy;paint();});
}

/* ---------- UI bar ---------- */
function buildBar(){
  if(document.getElementById('mbBar'))return;
  if(document.getElementById('nyalaFrameWrap'))document.body.classList.add('mb-hasnav');
  var bar=document.createElement('div');bar.id='mbBar';
  bar.innerHTML=''
  +'<div class="r1"><div class="art">🕌</div><div class="tt"><div class="t1" id="mbT1"></div><div class="t2" id="mbT2"></div></div><span class="mode idle" id="mbMode">SIAP</span></div>'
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
  sk.addEventListener('input',function(){if(audio&&dur)audio.currentTime=(+this.value/dur)*dur;});
  paint();
  syncBar();
}
function paint(){
  var bar=document.getElementById('mbBar');if(!bar)return;
  var ss=document.getElementById('mbSurah'),qq=document.getElementById('mbQari');
  if(ss)ss.value=String(S.surah);if(qq)qq.value=S.qari;
  document.getElementById('mbT1').textContent='QS '+S.surah+' · '+NAMES[S.surah-1];
  document.getElementById('mbT2').textContent=q(S.qari).name+(cacheReady?' · siap offline':'');
  var m=document.getElementById('mbMode');
  m.className='mode '+(mode==='off'?'off':mode==='fb'?'fb':mode==='stream'?'stream':'idle');
  m.textContent=mode==='off'?'OFFLINE':mode==='fb'?'PER-AYAT':mode==='stream'?'STREAM':'SIAP';
  document.getElementById('mbPlay').textContent=playing?'⏸':'▶';
  document.getElementById('mbRepeat').classList.toggle('on',S.repeat);
  document.getElementById('mbAuto').classList.toggle('on',S.autoNext);
  document.getElementById('mbMute').textContent=S.muted?'🔕':'🔔';
  var dl=document.getElementById('mbDl');
  if(dl&&!dl.dataset.busy){
    dl.querySelector('.p').style.width=cacheReady?'100%':'0%';
    dl.querySelector('span:last-child').textContent=cacheReady?'✅ Offline':'⬇ Offline';
  }
  document.getElementById('mbVol').value=S.vol;
}

/* ---------- koordinasi iframe & player lama ---------- */
function stopLegacy(){
  document.querySelectorAll('audio').forEach(function(a){if(a!==audio){try{a.pause();}catch(e){}}});
  var s=document.getElementById('seqStop');if(s)s.click();
  var b=document.getElementById('btnSendiri');if(b)b.click();
}
function wireRemote(){
  post({t:'view-on'});
  var ps=document.getElementById('playSurahBtn');
  if(ps){
    ps.addEventListener('click',function(e){
      e.stopImmediatePropagation();e.preventDefault();
      var ss=document.getElementById('surahSelect'),qq=document.getElementById('qariSelect');
      post({t:'play',surah:ss?+ss.value:1,qari:qq?qq.value:'05'});
    },true);
    var stt=document.createElement('span');stt.id='mbStatus';ps.parentNode.insertBefore(stt,ps.nextSibling);
  }
  document.addEventListener('play',function(e){
    if(e.target&&e.target.tagName==='AUDIO'&&e.target!==audio)post({t:'pause'});
  },true);
}
if(CH){
  CH.onmessage=function(e){
    var m=e.data||{};
    if(IS_TOP){
      if(m.t==='play'){quranViewOn=true;syncBar();start(m.surah||1,m.qari||'05');}
      else if(m.t==='view-on'){quranViewOn=true;syncBar();}
      else if(m.t==='pause')pause();
      else if(m.t==='toggle')toggle();
    }else{
      if(m.t==='state'){
        var s=document.getElementById('mbStatus');
        if(s)s.textContent=m.playing?('● Latar belakang: '+fmt(m.cur)+' / '+fmt(m.dur)):'';
      }else if(m.t==='stop-legacy')stopLegacy();
    }
  };
}

function init(){
  if(IS_TOP){
    trackView();
    buildBar();
    ensureAudio();setMeta();setState();checkCache();
  }else{
    wireRemote();
  }
  window.addEventListener('storage',function(e){if(e.key===LS){var n=load();S.surah=n.surah||S.surah;S.qari=n.qari||S.qari;S.repeat=!!n.repeat;S.autoNext=!!n.autoNext;S.muted=!!n.muted;S.vol=n.vol!=null?n.vol:S.vol;paint();}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
