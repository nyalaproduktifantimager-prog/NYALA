/* nyala-notify.js - mesin notifikasi lokal NYALA (bilingual, privat, tanpa backend). ASCII-only source. */
(function(){
'use strict';
if(window.__nyalaNotifyBooted)return;
window.__nyalaNotifyBooted=true;

var LS_STATE='nyala_v1',LS_LANG='nyala_lang',LS_CFG='nyala_notify_cfg',LS_FIRED='nyala_notify_fired',LS_RECAP='nyala_recap_done';
var DEFAULTS={enabled:true,dzikir:false,dzikirEveryMin:60,motivation:true,motivationEveryMin:90,motivationMaxPerDay:3,recap:true,nowPlaying:true};

function pad(n){return n<10?'0'+n:''+n;}
function dayKey(){var d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function lang(){try{return localStorage.getItem(LS_LANG)==='en'?'en':'id';}catch(e){return 'id';}}
function readCfg(){
  var base={};try{var s=localStorage.getItem(LS_CFG);if(s)base=JSON.parse(s)||{};}catch(e){}
  var g=(typeof window!=='undefined'&&window.NYALA_NOTIFY_CFG)?window.NYALA_NOTIFY_CFG:{};
  var c={},k;for(k in DEFAULTS){c[k]=(g[k]!==undefined)?g[k]:(base[k]!==undefined?base[k]:DEFAULTS[k]);}
  return c;
}

/* tabel string bilingual (benih i18n terpusat yang aman; modul lama tidak disentuh) */
var T={
  id:{
    dzikirTitle:'Waktu dzikir',
    dzikirBody:'\uD83D\uDCFF Tarik napas. Ucapkan Subhanallah / Alhamdulillah / Allahu Akbar. Satu menit saja.',
    motiv:['\u2728 Mulai aja dulu, sisanya menyusul.','\u2728 Satu tugas kecil hari ini > seribu rencana besok.','\u2728 Fokus 2 menit, yuk. Sisanya bonus.','\u2728 Kamu sudah lebih jauh dari kemarin. Lanjut pelan-pelan.','\u2728 Niatkan ibadah, kerjakan pelan, hasil datang.'],
    recapTitle:'\uD83C\uDF19 Rekap bulananmu',
    playTitle:'\uD83C\uDFA7 Sedang diputar'
  },
  en:{
    dzikirTitle:'Dhikr time',
    dzikirBody:'\uD83D\uDCFF Take a breath. Say Subhanallah / Alhamdulillah / Allahu Akbar. Just one minute.',
    motiv:['\u2728 Just start; the rest follows.','\u2728 One small task today beats a thousand plans tomorrow.','\u2728 Two minutes of focus, come on. The rest is bonus.','\u2728 You are further than yesterday. Keep going slowly.','\u2728 Make it worship, work slowly, results come.'],
    recapTitle:'\uD83C\uDF19 Your monthly recap',
    playTitle:'\uD83C\uDFA7 Now playing'
  }
};
function t(key){var L=lang();return (T[L]&&T[L][key])||(T.id[key])||'';}

function notify(title,body,tag){
  try{
    if(typeof Notification==='undefined')return false;
    if(Notification.permission!=='granted')return false;
    var data={type:'SHOW_NOTIFICATION',title:title,body:body,tag:tag||'nyala-nt'};
    if(navigator.serviceWorker&&navigator.serviceWorker.controller){
      navigator.serviceWorker.controller.postMessage(data);return true;
    }
    if(navigator.serviceWorker&&navigator.serviceWorker.ready){
      navigator.serviceWorker.ready.then(function(reg){
        try{reg.showNotification(title,{body:body,tag:tag,icon:'icon.png'});}catch(e){}
      }).catch(function(){});
      return true;
    }
  }catch(e){}
  return false;
}
function ensurePermission(){
  try{
    if(typeof Notification==='undefined')return;
    if(Notification.permission==='granted'||Notification.permission==='denied')return;
    var go=function(){try{Notification.requestPermission();}catch(e){}};
    window.addEventListener('pointerdown',go,{once:true});
    window.addEventListener('keydown',go,{once:true});
  }catch(e){}
}

function getFired(){try{var s=localStorage.getItem(LS_FIRED);return s?JSON.parse(s):{};}catch(e){return {};}}
function setFired(o){try{localStorage.setItem(LS_FIRED,JSON.stringify(o));}catch(e){}}
function canFire(kind,everyMin,maxPerDay){
  var f=getFired(),dk=dayKey(),rec=f[dk]||{last:0,count:0},now=Date.now();
  if(rec.count>=(maxPerDay||999))return false;
  if(now-rec.last<(everyMin*60000))return false;
  rec.last=now;rec.count=(rec.count||0)+1;f[dk]=rec;
  var keys=Object.keys(f);while(keys.length>7){keys.sort();delete f[keys.shift()];}
  setFired(f);return true;
}

function fireMotivation(cfg){
  if(!cfg.motivation)return;
  if(!canFire('motiv',cfg.motivationEveryMin,cfg.motivationMaxPerDay))return;
  var arr=(T[lang()]&&T[lang()].motiv)||T.id.motiv;
  notify('NYALA',arr[Math.floor(Math.random()*arr.length)],'nyala-nt-motiv');
}
function fireDzikir(cfg){
  if(!cfg.dzikir)return;
  if(!canFire('dzikir',cfg.dzikirEveryMin,999))return;
  notify(t('dzikirTitle'),t('dzikirBody'),'nyala-nt-dzikir');
}

function prevMonthPrefix(){var d=new Date();d.setDate(1);d.setMonth(d.getMonth()-1);return d.getFullYear()+'-'+pad(d.getMonth()+1);}
function computeRecap(){
  try{
    var raw=localStorage.getItem(LS_STATE);if(!raw)return null;
    var s=JSON.parse(raw);if(!s||typeof s!=='object')return null;
    var pref=prevMonthPrefix(),tasks=s.tasks||{},done=0,focus=0,keys=Object.keys(tasks),i,j;
    for(i=0;i<keys.length;i++){
      if(keys[i].indexOf(pref)===0){
        var day=tasks[keys[i]];
        if(day&&Array.isArray(day.items)){for(j=0;j<day.items.length;j++){if(day.items[j]&&day.items[j].done)done++;}}
        if(day&&day.focusMin)focus+=day.focusMin;
      }
    }
    var dhikr=0,log=(s.tasbih&&s.tasbih.log)||{},lk=Object.keys(log),k2;
    for(k2=0;k2<lk.length;k2++){if(lk[k2].indexOf(pref)===0)dhikr+=(log[lk[k2]]||0);}
    var habits=0,hs=s.habits||[],h,x,hist,hk;
    for(h=0;h<hs.length;h++){hist=hs[h]&&hs[h].hist;if(hist){hk=Object.keys(hist);for(x=0;x<hk.length;x++){if(hk[x].indexOf(pref)===0&&hist[hk[x]])habits++;}}}
    var streak=(s.streak&&s.streak.count)||0;
    return {done:done,focus:focus,dhikr:dhikr,habits:habits,streak:streak,month:pref};
  }catch(e){return null;}
}
function recapLine(r){
  var L=lang();if(!r)return '';
  if(L==='en'){
    var p=[];if(r.done)p.push(r.done+' tasks done');if(r.focus)p.push(r.focus+' focus minutes');if(r.dhikr)p.push(r.dhikr+' dhikr');if(r.habits)p.push(r.habits+' habit checks');
    var head=p.length?('Last month you logged '+p.join(', ')+'.'):'Last month had no logged activity yet.';
    var tail=r.done>=30?'Masha Allah, your garden is thriving.':(r.done>=10?'Steady progress, keep the rhythm.':(r.done>=1?'A start is a start. Continue gently.':'New month, fresh page. One small task counts.'));
    return head+' '+tail;
  }
  var q=[];if(r.done)q.push(r.done+' tugas beres');if(r.focus)q.push(r.focus+' menit fokus');if(r.dhikr)q.push(r.dhikr+' dzikir');if(r.habits)q.push(r.habits+' habit terceklis');
  var head2=q.length?('Bulan lalu kamu mencatat '+q.join(', ')+'.'):'Bulan lalu belum ada catatan aktivitas.';
  var tail2=r.done>=30?'MasyaAllah, kebunmu rimbun sekali.':(r.done>=10?'Progres stabil, jaga ritmenya.':(r.done>=1?'Awal tetap awal. Lanjut pelan-pelan.':'Bulan baru, lembaran baru. Satu tugas kecil pun berarti.'));
  return head2+' '+tail2;
}
function recapAlready(m){try{var s=localStorage.getItem(LS_RECAP);var a=s?JSON.parse(s):[];return a.indexOf(m)>-1;}catch(e){return false;}}
function markRecap(m){try{var s=localStorage.getItem(LS_RECAP);var a=s?JSON.parse(s):[];if(a.indexOf(m)<0){a.push(m);if(a.length>24)a=a.slice(a.length-24);localStorage.setItem(LS_RECAP,JSON.stringify(a));}}catch(e){}}
function maybeRecap(cfg){
  if(!cfg.recap)return;
  var pref=prevMonthPrefix();if(recapAlready(pref))return;
  var r=computeRecap();if(!r)return;
  if((r.done+r.focus+r.dhikr+r.habits)===0)return; /* jangan spam bulan kosong */
  notify(t('recapTitle'),recapLine(r),'nyala-nt-recap');
  markRecap(pref);
}

var lastPlay='',lastPlayTime=0;
function scanNowPlaying(cfg){
  if(!cfg.nowPlaying)return;
  try{
    var audios=document.getElementsByTagName('audio'),playing=null,i,a;
    for(i=0;i<audios.length;i++){a=audios[i];if(a&&!a.paused&&a.currentTime>0&&!a.ended){playing=a;break;}}
    if(!playing){lastPlay='';return;}
    var title='',cand=document.querySelector('#surahName, .surah-title, [data-surah], .quran-surah-name, h1.surah');
    if(cand&&cand.textContent)title=cand.textContent.trim();
    if(!title&&document.title)title=document.title.replace(/NYALA.*/i,'').trim();
    if(!title)title='Ayat';
    var now=Date.now();
    if(title===lastPlay&&now-lastPlayTime<15000)return;
    if(title!==lastPlay||now-lastPlayTime>=60000){lastPlay=title;lastPlayTime=now;notify(t('playTitle'),title,'nyala-nt-play');}
  }catch(e){}
}

var timers=[];
function stopTimers(){var i;for(i=0;i<timers.length;i++){clearInterval(timers[i]);}timers=[];}
function start(){
  var cfg=readCfg();ensurePermission();
  stopTimers();
  if(!cfg.enabled)return api(cfg);
  if(cfg.motivation)timers.push(setInterval(function(){fireMotivation(cfg);},60000));
  if(cfg.dzikir)timers.push(setInterval(function(){fireDzikir(cfg);},60000));
  if(cfg.nowPlaying)timers.push(setInterval(function(){scanNowPlaying(cfg);},8000));
  maybeRecap(cfg);
  return api(cfg);
}
function api(cfg){
  return {
    cfg:cfg,
    start:start,
    stop:function(){stopTimers();},
    notifyNowPlaying:function(title){notify(t('playTitle'),String(title||''),'nyala-nt-play');},
    buildRecap:function(){var r=computeRecap();return r?recapLine(r):'';}
  };
}
window.NYALA_NOTIFY=api(readCfg());
function boot(){try{start();}catch(e){try{console.warn('NYALA notify boot fail',e&&e.message);}catch(_){}}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
