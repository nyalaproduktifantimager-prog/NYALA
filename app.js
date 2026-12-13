// app.js — versi bersih: jejak tanggal benar + logo rose-gold di gambar laporan (Kebun tetap mawar merah & bunga lain utuh)
// PATCH GLOBAL: jadwal adzan akurat lintas-negara (metode per-wilayah + mazhab Ashr + aturan lintang-tinggi), dengan fallback aman ke angka Kemenag lama.
// PATCH v2: (1) edit typo tugas via tap teks, (2) timer custom bebas kelipatan 1 + ketik angka, (3) grafik harian dalam persen (halaman & gambar 9:16).
// PATCH TAHAP 1: (4) validasi restore aman + sanitasi XSS, (5) handler analytics share sukarela.
// PATCH TAHAP 4: (6) kota Ukraina (Kyiv, Lviv, Kharkiv), (7) kotak pencarian kota.
// PATCH TAHAP 4B: (8) zona waktu kota via IANA (DST akurat), (9) countdown & catatan sholat sadar-bahasa.
// PATCH TAHAP 6: (10) retensi log dzikir 62 hari untuk laporan bulanan, (11) pesan share sadar-bahasa.
// PATCH TAHAP 6B: (12) nama default sadar-bahasa (Kawan/Friend) tanpa merusak welcome pertama kali.
// PATCH TAHAP 6C: (13) repaint placeholder cari kota, kartu kontribusi & placeholder feedback saat ganti bahasa.
// PATCH TAHAP 6D: (14) pulihkan emoji habit 🧹 & set tanaman kebun utuh + pengaman slot kosong saat render.
// PATCH TAHAP 7B: (15) kunci opacity penuh semua .reveal saat load — digantikan TAHAP 8 (animasi-aman + guard runtime).
// PATCH TAHAP 8: (16) guard anti-brik runtime + reveal animasi-aman (keterlihatan dijamin CSS, JS hanya pelengkap).
(function(){
'use strict';
/* === TAHAP 8A: GUARD ANTI-BRIK RUNTIME (harus paling awal) === */
window.__nyalaBooted=false;
function __nyalaForceShow(){
  try{
    var els=document.querySelectorAll('.reveal');
    for(var i=0;i<els.length;i++){
      els[i].classList.add('in');
      els[i].style.opacity='1';
      els[i].style.transform='none';
    }
  }catch(e){}
}
window.addEventListener('error',function(ev){
  /* hanya tangani error JS sungguhan; abaikan 404 gambar/skrip opsional */
  var isJs=ev&&(ev.error||(ev.message&&ev.target===window));
  if(!isJs)return;
  try{
    __nyalaForceShow();
    console.error('[NYALA] uncaught error:',ev.message||ev.error);
    var box=document.getElementById('toasts');
    if(box){
      var t=document.createElement('div');
      t.className='toast gold';
      t.textContent='\u26a0\ufe0f NYALA mendeteksi masalah internal. Tampilan dipulihkan paksa, silakan refresh.';
      box.appendChild(t);
      setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},6000);
    }
  }catch(e){}
},true);
setTimeout(function(){
  if(!window.__nyalaBooted){
    __nyalaForceShow();
    console.warn('[NYALA] boot timeout: reveal dipaksa tampil.');
  }
},4500);
/* === END TAHAP 8A === */
var deferredPrompt=null;
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();deferredPrompt=e;});
var KEY='nyala_v1';
function $(id){return document.getElementById(id);}
function todayKey(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function daysAgoKey(n){var d=new Date();d.setDate(d.getDate()-n);return todayKey(d);}
function pad2(n){return String(n).padStart(2,'0');}
function fmtTime(sec){return pad2(Math.floor(sec/60))+':'+pad2(sec%60);}
var DAY_NAMES=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
var DAY_SHORT=['Mg','Sn','Sl','Rb','Km','Jm','Sb'];
var MON_SHORT=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];

/* === TAHAP 1A: SECURITY UTILITIES (ADDED) === */
function sanitizeText(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
}
function showToastSafe(msg) {
  if (typeof toast === 'function') { toast(msg); }
  else { alert(msg); }
}
/* === END TAHAP 1A === */
/* === TAHAP 2A: FEATURE TRACKING (ADDED) === */
function track(name){
  try{ if(window.NYALA_TRACK_FEATURE) window.NYALA_TRACK_FEATURE(name); }catch(e){}
}
(function(){
  var MAP=[
    ['#tasbihBtn','tasbih'],
    ['#addTaskBtn','task_add'],
    ['.t-check','task_check'],
    ['#startBtn','timer_start'],
    ['.mode-chip','timer_mode'],
    ['#useCustom','timer_custom'],
    ['#spinBtn','roda'],
    ['#spinBtn2','roda'],
    ['#downloadBtn','report_download'],
    ['#shareBtn','report_share'],
    ['#moodRow .mood','mood_checkin'],
    ['.h-today-btn','habit_check'],
    ['#adhanBtn','focus_adhan'],
    ['#qaGas','quick_gas'],
    ['#backupBtn','backup'],
    ['#btnShareStats','stats_share']
  ];
  document.addEventListener('click',function(e){
    var t=e.target;
    if(!t||!t.closest)return;
    for(var i=0;i<MAP.length;i++){
      if(t.closest(MAP[i][0])){track(MAP[i][1]);return;}
    }
  },true);
  document.addEventListener('change',function(e){
    var t=e.target;
    if(t&&t.classList&&t.classList.contains('syukur-in'))track('syukur');
  },true);
})();
/* === END TAHAP 2A === */
function loadState(){try{var raw=localStorage.getItem(KEY);if(raw){var s=JSON.parse(raw);if(s&&typeof s==='object')return s;}}catch(e){}return null;}
var saved=loadState();
var state={name:'',xp:0,streak:{count:0,last:''},tasks:{},habits:[],totals:{done:0,focusMin:0},today:{key:'',mood:-1,hype:''},settings:{city:'Jakarta',offset:0,mode:'city',lat:0,lon:0,method:'',madhab:''},tasbih:{key:'',counts:{},done:{},log:{}},gratitude:{},consistency:{days:0,rewarded:{}}};

if(saved){
  state.name=typeof saved.name==='string'?saved.name:'';
  state.xp=typeof saved.xp==='number'?saved.xp:0;
  if(saved.streak&&typeof saved.streak==='object')state.streak={count:saved.streak.count||0,last:saved.streak.last||''};
  if(saved.tasks&&typeof saved.tasks==='object')state.tasks=saved.tasks;
  if(Array.isArray(saved.habits))state.habits=saved.habits;
  if(saved.totals&&typeof saved.totals==='object')state.totals={done:saved.totals.done||0,focusMin:saved.totals.focusMin||0};
  if(saved.today&&typeof saved.today==='object')state.today={key:saved.today.key||'',mood:saved.today.mood!=null?saved.today.mood:-1,hype:saved.today.hype||''};
  if(saved.settings&&typeof saved.settings==='object')state.settings={city:saved.settings.city||'Jakarta',offset:parseInt(saved.settings.offset,10)||0,mode:saved.settings.mode==='gps'?'gps':'city',lat:saved.settings.lat||0,lon:saved.settings.lon||0,method:saved.settings.method||'',madhab:saved.settings.madhab||''};
  if(saved.tasbih&&typeof saved.tasbih==='object')state.tasbih={key:saved.tasbih.key||'',counts:saved.tasbih.counts||{},done:saved.tasbih.done||{},log:saved.tasbih.log||{}};
  if(saved.gratitude&&typeof saved.gratitude==='object')state.gratitude=saved.gratitude;
  if(saved.consistency&&typeof saved.consistency==='object')state.consistency={days:saved.consistency.days||0,rewarded:saved.consistency.rewarded||{}};
}

function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}}
function ensureToday(){
  var k=todayKey();
  if(state.today.key!==k){state.today={key:k,mood:-1,hype:''};}
  if(!state.tasks[k]||!Array.isArray(state.tasks[k].items)){state.tasks[k]={items:[]};}
  if(!state.tasbih||state.tasbih.key!==k){state.tasbih={key:k,counts:{},done:{},log:state.tasbih&&state.tasbih.log?state.tasbih.log:{}};}
  if(state.streak.last!==k&&state.streak.last!==daysAgoKey(1)){if(state.streak.last!=='')state.streak.count=0;}
  save();
}
function touchStreak(){
  var k=todayKey();
  if(state.streak.last===k)return;
  state.streak.count=(state.streak.last===daysAgoKey(1))?state.streak.count+1:1;
  state.streak.last=k;save();
}

var LEVELS=[
  {min:0,name:'Kaum Rebahan 🛋️'},{min:80,name:'Mulai Geliat 🥱'},{min:200,name:'Pemanasan ☕'},
  {min:380,name:'Mode Gas ⚡'},{min:620,name:'Pejuang Fokus 🔥'},{min:950,name:'Pendekar Produktif ⚔️'},
  {min:1400,name:'Master Anti-Mager 👑'}
];
var GARDEN_SUBS=[
  'Masih benih nih — siram dengan satu tugas kecil 🌰','Kecambah pertama muncul! Jangan berhenti 🌱',
  'Akarmu menguat, lanjutkan ritmenya 🌿','Daunnya rimbun — fokusmu juga 🍃',
  'Mulai berbunga. Kamu keren! 🌷','Kebunmu hampir jadi hutan! 🌳','Legendaris. Kebunmu subur maksimal 🏆'
];
function levelOf(xp){var lv=0;for(var i=0;i<LEVELS.length;i++){if(xp>=LEVELS[i].min)lv=i;}return lv;}

var audioCtx=null;
function chime(){
  try{
    if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();
    if(audioCtx.state==='suspended')audioCtx.resume();
    var notes=[523.25,659.25,783.99],t0=audioCtx.currentTime;
    notes.forEach(function(f,i){
      var o=audioCtx.createOscillator(),g=audioCtx.createGain();
      o.type='sine';o.frequency.value=f;
      g.gain.setValueAtTime(0.0001,t0+i*0.11);
      g.gain.exponentialRampToValueAtTime(0.16,t0+i*0.11+0.02);
      g.gain.exponentialRampToValueAtTime(0.0001,t0+i*0.11+0.45);
      o.connect(g);g.connect(audioCtx.destination);
      o.start(t0+i*0.11);o.stop(t0+i*0.11+0.5);
    });
  }catch(e){}
}
function toast(msg,gold){
  var box=$('toasts');if(!box)return;
  var t=document.createElement('div');
  t.className='toast'+(gold?' gold':'');
  t.textContent=msg;
  box.appendChild(t);
  while(box.children.length>3)box.removeChild(box.firstChild);
  setTimeout(function(){
    t.classList.add('go');
    setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},320);
  },3000);
}

var cfx=$('cfx'),ctxC=null,parts=[],cfxRunning=false;
function sizeCanvas(){if(cfx){cfx.width=window.innerWidth;cfx.height=window.innerHeight;}}
window.addEventListener('resize',sizeCanvas);
var CONF_COLORS=['#d4a5a5','#e8c4c8','#e5c786','#b76e79','#f0dcdd','#c9a35c','#ffffff'];
function burst(n,x,y){
  if(!cfx)return;
  if(!ctxC)ctxC=cfx.getContext('2d');
  for(var i=0;i<n;i++){
    parts.push({
      x:x!=null?x:Math.random()*cfx.width,
      y:y!=null?y:Math.random()*cfx.height*0.3,
      vx:(Math.random()-0.5)*7,
      vy:Math.random()*-4-1,
      g:0.14,
      s:Math.random()*7+4,
      r:Math.random()*Math.PI,
      vr:(Math.random()-0.5)*0.25,
      c:CONF_COLORS[Math.floor(Math.random()*CONF_COLORS.length)],
      life:120+Math.random()*60
    });
  }
  if(!cfxRunning){cfxRunning=true;requestAnimationFrame(cfxLoop);}
}
function cfxLoop(){
  if(!ctxC){cfxRunning=false;return;}
  ctxC.clearRect(0,0,cfx.width,cfx.height);
  for(var i=parts.length-1;i>=0;i--){
    var p=parts[i];
    p.x+=p.vx;p.y+=p.vy;p.vy+=p.g;p.r+=p.vr;p.life--;
    if(p.life<=0||p.y>cfx.height+30){parts.splice(i,1);continue;}
    ctxC.save();
    ctxC.translate(p.x,p.y);
    ctxC.rotate(p.r);
    ctxC.globalAlpha=Math.min(1,p.life/40);
    ctxC.fillStyle=p.c;
    ctxC.fillRect(-p.s/2,-p.s/2,p.s,p.s*0.6);
    ctxC.restore();
  }
  if(parts.length>0){requestAnimationFrame(cfxLoop);}
  else{cfxRunning=false;ctxC.clearRect(0,0,cfx.width,cfx.height);}
}
function addXP(n,msg){
  var before=levelOf(state.xp);
  state.xp+=n;save();
  var after=levelOf(state.xp);
  toast('+'+n+' XP · '+(msg||'Mantap! ✨'));
  if(after>before){
    setTimeout(function(){
      burst(120);chime();
      toast('🎉 NAIK LEVEL! Sekarang: '+LEVELS[after].name,true);
    },450);
  }
  renderScore();renderGarden();renderReport();
}

/* ===== KONFIGURASI METODE & WILAYAH GLOBAL ===== */
var METHODS={
  kemenag:{fajr:20,isha:18,label:'Kemenag RI / MUIS SG / JAKIM MY'},
  mwl:{fajr:18,isha:17,label:'Muslim World League (Eropa/Afrika/Asia umum)'},
  isna:{fajr:15,isha:15,label:'ISNA (Amerika Utara)'},
  egypt:{fajr:19.5,isha:17.5,label:'Egyptian GA (Mesir/Sudan/Levant)'},
  ummqlura:{fajr:18,ishaInt:90,label:'Umm al-Qura (Arab Saudi)'},
  karachi:{fajr:18,isha:18,label:'Karachi (PK/BD/IN/AF)'},
  dubai:{fajr:18.2,isha:18.2,label:'Dubai (UEA)'},
  qatar:{fajr:18,ishaInt:90,label:'Qatar'},
  turkey:{fajr:18,isha:17,label:'Diyanet (Turki/Balkan/Rusia/Asia Tengah)'},
  tehran:{fajr:17.5,isha:17.5,label:'Tehran (Iran)'}
};
var REGIONS=[
  {t:function(l,o){return l>=-11&&l<=7&&o>=95&&o<=127;},m:'kemenag',d:'shafii'},
  {t:function(l,o){return l>=12&&l<=32&&o>=34&&o<=56;},m:'ummqlura',d:'shafii'},
  {t:function(l,o){return l>=22&&l<=27&&o>=51&&o<=57;},m:'dubai',d:'shafii'},
  {t:function(l,o){return l>=24&&l<=27&&o>=50&&o<=52;},m:'qatar',d:'shafii'},
  {t:function(l,o){return l>=25&&l<=40&&o>=44&&o<=64;},m:'tehran',d:'shafii'},
  {t:function(l,o){return l>=5&&l<=38&&o>=60&&o<=98;},m:'karachi',d:'hanafi'},
  {t:function(l,o){return l>=18&&l<=33&&o>=24&&o<=40;},m:'egypt',d:'shafii'},
  {t:function(l,o){return l>=35&&l<=55&&o>=19&&o<=80;},m:'turkey',d:'hanafi'},
  {t:function(l,o){return l>=10&&l<=72&&o>=-130&&o<=-55;},m:'isna',d:'shafii'},
  {t:function(l,o){return l>=36&&l<=70&&o>=-10&&o<=40;},m:'mwl',d:'shafii'},
  {t:function(l,o){return l>=-35&&l<=37&&o>=-18&&o<=51;},m:'mwl',d:'shafii'}
];
function regionFor(l,o){for(var i=0;i<REGIONS.length;i++){if(REGIONS[i].t(l,o))return{method:REGIONS[i].m,madhab:REGIONS[i].d};}return{method:'mwl',madhab:'shafii'};}
function resolveCfg(l,o){
  var auto=regionFor(l,o);
  var mk=(state.settings.method&&METHODS[state.settings.method])?state.settings.method:auto.method;
  var md=(state.settings.madhab==='hanafi'||state.settings.madhab==='shafii')?state.settings.madhab:auto.madhab;
  var def=METHODS[mk]||METHODS.mwl;
  return{key:mk,madhab:md,fajr:def.fajr,isha:def.isha,ishaInt:def.ishaInt};
}

var CITIES=[
  {n:'Banda Aceh',la:5.55,lo:95.32,tz:7},{n:'Medan',la:3.59,lo:98.67,tz:7},{n:'Padang',la:-0.95,lo:100.35,tz:7},
  {n:'Pekanbaru',la:0.51,lo:101.45,tz:7},{n:'Tanjung Pinang',la:0.92,lo:104.46,tz:7},{n:'Jambi',la:-1.61,lo:103.61,tz:7},
  {n:'Palembang',la:-2.99,lo:104.76,tz:7},{n:'Pangkal Pinang',la:-2.13,lo:106.12,tz:7},{n:'Bengkulu',la:-3.80,lo:102.27,tz:7},
  {n:'Bandar Lampung',la:-5.43,lo:105.26,tz:7},{n:'Serang',la:-6.12,lo:106.15,tz:7},{n:'Jakarta',la:-6.20,lo:106.82,tz:7},
  {n:'Bandung',la:-6.91,lo:107.61,tz:7},{n:'Semarang',la:-6.97,lo:110.42,tz:7},{n:'Yogyakarta',la:-7.80,lo:110.36,tz:7},
  {n:'Surabaya',la:-7.25,lo:112.75,tz:7},{n:'Pontianak',la:-0.03,lo:109.33,tz:7},{n:'Palangkaraya',la:-2.21,lo:113.92,tz:7},
  {n:'Denpasar',la:-8.65,lo:115.22,tz:8},{n:'Mataram',la:-8.65,lo:116.32,tz:8},{n:'Kupang',la:-10.18,lo:123.60,tz:8},
  {n:'Banjarmasin',la:-3.32,lo:114.59,tz:8},{n:'Samarinda',la:-0.50,lo:117.15,tz:8},{n:'Tanjung Selor',la:2.84,lo:117.36,tz:8},
  {n:'Manado',la:1.47,lo:124.84,tz:8},{n:'Gorontalo',la:0.54,lo:123.06,tz:8},{n:'Palu',la:-0.90,lo:119.85,tz:8},
  {n:'Mamuju',la:-2.68,lo:118.88,tz:8},{n:'Makassar',la:-5.15,lo:119.43,tz:8},{n:'Kendari',la:-3.97,lo:122.60,tz:8},
  {n:'Ambon',la:-3.70,lo:128.18,tz:9},{n:'Sofifi',la:0.73,lo:127.95,tz:9},{n:'Jayapura',la:-2.53,lo:140.72,tz:9},
  {n:'Manokwari',la:-0.86,lo:134.06,tz:9},{n:'Merauke',la:-8.47,lo:140.33,tz:9},{n:'Nabire',la:-3.36,lo:135.55,tz:9},
  {n:'Wamena',la:-4.10,lo:138.95,tz:9},{n:'Sorong',la:-0.88,lo:131.25,tz:9},
  {n:'Mekkah',la:21.42,lo:39.83,tz:null,cc:'SA'},{n:'Madinah',la:24.47,lo:39.61,tz:null,cc:'SA'},{n:'Riyadh',la:24.71,lo:46.68,tz:null,cc:'SA'},
  {n:'Jeddah',la:21.49,lo:39.19,tz:null,cc:'SA'},{n:'Dubai',la:25.20,lo:55.27,tz:null,cc:'AE'},{n:'Abu Dhabi',la:24.45,lo:54.38,tz:null,cc:'AE'},
  {n:'Doha',la:25.29,lo:51.53,tz:null,cc:'QA'},{n:'Kairo',la:30.04,lo:31.24,tz:null,cc:'EG'},{n:'Istanbul',la:41.01,lo:28.98,tz:null,cc:'TR'},
  {n:'Ankara',la:39.93,lo:32.86,tz:null,cc:'TR'},{n:'London',la:51.51,lo:-0.13,tz:null,cc:'GB'},{n:'Paris',la:48.86,lo:2.35,tz:null,cc:'FR'},
  {n:'Berlin',la:52.52,lo:13.40,tz:null,cc:'DE'},{n:'Amsterdam',la:52.37,lo:4.90,tz:null,cc:'NL'},{n:'Madrid',la:40.42,lo:-3.70,tz:null,cc:'ES'},
  {n:'Roma',la:41.90,lo:12.50,tz:null,cc:'IT'},{n:'Moskow',la:55.76,lo:37.62,tz:null,cc:'RU'},{n:'New York',la:40.71,lo:-74.01,tz:null,cc:'US'},
  {n:'Los Angeles',la:34.05,lo:-118.24,tz:null,cc:'US'},{n:'Chicago',la:41.88,lo:-87.63,tz:null,cc:'US'},{n:'Toronto',la:43.65,lo:-79.38,tz:null,cc:'CA'},
  {n:'Karachi',la:24.86,lo:67.01,tz:null,cc:'PK'},{n:'Lahore',la:31.52,lo:74.36,tz:null,cc:'PK'},{n:'Dhaka',la:23.81,lo:90.41,tz:null,cc:'BD'},
  {n:'Mumbai',la:19.08,lo:72.88,tz:null,cc:'IN'},{n:'Delhi',la:28.61,lo:77.21,tz:null,cc:'IN'},{n:'Hyderabad',la:17.39,lo:78.49,tz:null,cc:'IN'},
  {n:'Kuala Lumpur',la:3.14,lo:101.69,tz:null,cc:'MY'},{n:'Singapura',la:1.35,lo:103.82,tz:null,cc:'SG'},{n:'Bangkok',la:13.76,lo:100.50,tz:null,cc:'TH'},
  {n:'Tokyo',la:35.68,lo:139.69,tz:null,cc:'JP'},{n:'Beijing',la:39.90,lo:116.41,tz:null,cc:'CN'},{n:'Sydney',la:-33.87,lo:151.21,tz:null,cc:'AU'},
  {n:'Melbourne',la:-37.81,lo:144.96,tz:null,cc:'AU'},{n:'Auckland',la:-36.85,lo:174.76,tz:null,cc:'NZ'},{n:'Johannesburg',la:-26.20,lo:28.05,tz:null,cc:'ZA'},
  {n:'Lagos',la:6.52,lo:3.38,tz:null,cc:'NG'},{n:'Nairobi',la:-1.29,lo:36.82,tz:null,cc:'KE'},{n:'Casablanca',la:33.57,lo:-7.59,tz:null,cc:'MA'},
  {n:'Tunis',la:36.81,lo:10.18,tz:null,cc:'TN'},{n:'Aljir',la:36.75,lo:3.06,tz:null,cc:'DZ'},{n:'Teheran',la:35.69,lo:51.39,tz:null,cc:'IR'},
  {n:'Mashhad',la:36.30,lo:59.60,tz:null,cc:'IR'},{n:'Isfahan',la:32.65,lo:51.67,tz:null,cc:'IR'},{n:'Baku',la:40.41,lo:49.87,tz:null,cc:'AZ'},
  {n:'Tashkent',la:41.30,lo:69.24,tz:null,cc:'UZ'},{n:'Almaty',la:43.24,lo:76.89,tz:null,cc:'KZ'},{n:'Sarajevo',la:43.86,lo:18.41,tz:null,cc:'BA'},
  {n:'Skopje',la:42.00,lo:21.43,tz:null,cc:'MK'},{n:'Tirana',la:41.33,lo:19.82,tz:null,cc:'AL'},{n:'Sofia',la:42.70,lo:23.32,tz:null,cc:'BG'},
  {n:'Bucharest',la:44.43,lo:26.10,tz:null,cc:'RO'},{n:'Warsawa',la:52.23,lo:21.01,tz:null,cc:'PL'},{n:'Praha',la:50.08,lo:14.44,tz:null,cc:'CZ'},
  {n:'Wina',la:48.21,lo:16.37,tz:null,cc:'AT'},{n:'Stockholm',la:59.33,lo:18.07,tz:null,cc:'SE'},{n:'Oslo',la:59.91,lo:10.75,tz:null,cc:'NO'},
  {n:'Helsinki',la:60.17,lo:24.94,tz:null,cc:'FI'},{n:'Kopenhagen',la:55.68,lo:12.57,tz:null,cc:'DK'},{n:'Dublin',la:53.35,lo:-6.26,tz:null,cc:'IE'},
  {n:'Lisbon',la:38.72,lo:-9.14,tz:null,cc:'PT'},{n:'Jenewa',la:46.20,lo:6.14,tz:null,cc:'CH'},{n:'Zurich',la:47.38,lo:8.54,tz:null,cc:'CH'},
  {n:'Brussel',la:50.85,lo:4.35,tz:null,cc:'BE'},{n:'Budapest',la:47.50,lo:19.04,tz:null,cc:'HU'},{n:'Beograd',la:44.79,lo:20.47,tz:null,cc:'RS'},
  {n:'Athena',la:37.98,lo:23.73,tz:null,cc:'GR'},{n:'Nikosia',la:35.19,lo:33.38,tz:null,cc:'CY'},{n:'Amman',la:31.95,lo:35.93,tz:null,cc:'JO'},
  {n:'Yerusalem',la:31.77,lo:35.21,tz:null,cc:'PS'},{n:'Beirut',la:33.89,lo:35.50,tz:null,cc:'LB'},{n:'Damaskus',la:33.51,lo:36.29,tz:null,cc:'SY'},
  {n:'Baghdad',la:33.31,lo:44.37,tz:null,cc:'IQ'},{n:'Kota Kuwait',la:29.38,lo:47.99,tz:null,cc:'KW'},{n:'Manama',la:26.23,lo:50.59,tz:null,cc:'BH'},
  {n:'Muscat',la:23.59,lo:58.41,tz:null,cc:'OM'},{n:"Sana'a",la:15.37,lo:44.19,tz:null,cc:'YE'},{n:'Addis Ababa',la:9.03,lo:38.74,tz:null,cc:'ET'},
  {n:'Dar es Salaam',la:-6.79,lo:39.21,tz:null,cc:'TZ'},{n:'Kigali',la:-1.95,lo:30.06,tz:null,cc:'RW'},{n:'Kampala',la:0.35,lo:32.58,tz:null,cc:'UG'},
  {n:'Accra',la:5.60,lo:-0.19,tz:null,cc:'GH'},{n:'Dakar',la:14.72,lo:-17.47,tz:null,cc:'SN'},{n:'Bamako',la:12.64,lo:-8.00,tz:null,cc:'ML'},
  {n:'Tripoli',la:32.90,lo:13.19,tz:null,cc:'LY'},{n:'Alexandria',la:31.20,lo:29.92,tz:null,cc:'EG'},
  /* === TAHAP 4: KOTA UKRAINA (ADDED) === */
  {n:'Kyiv',la:50.45,lo:30.52,tz:null,cc:'UA'},{n:'Lviv',la:49.84,lo:24.03,tz:null,cc:'UA'},{n:'Kharkiv',la:49.99,lo:36.23,tz:null,cc:'UA'}
  /* === END TAHAP 4: KOTA UKRAINA === */
];
/* === TAHAP 4B: ZONA WAKTU KOTA (ADDED) === */
function tzOffsetFor(zn){
  try{
    var d=new Date();
    var utc=new Date(d.toLocaleString('en-US',{timeZone:'UTC'}));
    var loc=new Date(d.toLocaleString('en-US',{timeZone:zn}));
    return Math.round(((loc-utc)/3600000)*4)/4;
  }catch(e){return -(new Date().getTimezoneOffset())/60;}
}
var ZONES={'Mekkah':'Asia/Riyadh','Madinah':'Asia/Riyadh','Riyadh':'Asia/Riyadh','Jeddah':'Asia/Riyadh','Dubai':'Asia/Dubai','Abu Dhabi':'Asia/Dubai','Doha':'Asia/Qatar','Kairo':'Africa/Cairo','Alexandria':'Africa/Cairo','Istanbul':'Europe/Istanbul','Ankara':'Europe/Istanbul','London':'Europe/London','Paris':'Europe/Paris','Berlin':'Europe/Berlin','Amsterdam':'Europe/Amsterdam','Madrid':'Europe/Madrid','Roma':'Europe/Rome','Moskow':'Europe/Moscow','New York':'America/New_York','Los Angeles':'America/Los_Angeles','Chicago':'America/Chicago','Toronto':'America/Toronto','Karachi':'Asia/Karachi','Lahore':'Asia/Karachi','Dhaka':'Asia/Dhaka','Mumbai':'Asia/Kolkata','Delhi':'Asia/Kolkata','Hyderabad':'Asia/Kolkata','Kuala Lumpur':'Asia/Kuala_Lumpur','Singapura':'Asia/Singapore','Bangkok':'Asia/Bangkok','Tokyo':'Asia/Tokyo','Beijing':'Asia/Shanghai','Sydney':'Australia/Sydney','Melbourne':'Australia/Melbourne','Auckland':'Pacific/Auckland','Johannesburg':'Africa/Johannesburg','Lagos':'Africa/Lagos','Nairobi':'Africa/Nairobi','Casablanca':'Africa/Casablanca','Tunis':'Africa/Tunis','Aljir':'Africa/Algiers','Teheran':'Asia/Tehran','Mashhad':'Asia/Tehran','Isfahan':'Asia/Tehran','Baku':'Asia/Baku','Tashkent':'Asia/Tashkent','Almaty':'Asia/Almaty','Sarajevo':'Europe/Sarajevo','Skopje':'Europe/Skopje','Tirana':'Europe/Tirane','Sofia':'Europe/Sofia','Bucharest':'Europe/Bucharest','Warsawa':'Europe/Warsaw','Praha':'Europe/Prague','Wina':'Europe/Vienna','Stockholm':'Europe/Stockholm','Oslo':'Europe/Oslo','Helsinki':'Europe/Helsinki','Kopenhagen':'Europe/Copenhagen','Dublin':'Europe/Dublin','Lisbon':'Europe/Lisbon','Jenewa':'Europe/Zurich','Zurich':'Europe/Zurich','Brussel':'Europe/Brussels','Budapest':'Europe/Budapest','Beograd':'Europe/Belgrade','Athena':'Europe/Athens','Nikosia':'Asia/Nicosia','Amman':'Asia/Amman','Yerusalem':'Asia/Jerusalem','Beirut':'Asia/Beirut','Damaskus':'Asia/Damascus','Baghdad':'Asia/Baghdad','Kota Kuwait':'Asia/Kuwait','Manama':'Asia/Bahrain','Muscat':'Asia/Muscat',"Sana'a":'Asia/Aden','Addis Ababa':'Africa/Addis_Ababa','Dar es Salaam':'Africa/Dar_es_Salaam','Kigali':'Africa/Kigali','Kampala':'Africa/Kampala','Accra':'Africa/Accra','Dakar':'Africa/Dakar','Bamako':'Africa/Bamako','Tripoli':'Africa/Tripoli','Kyiv':'Europe/Kiev','Lviv':'Europe/Kiev','Kharkiv':'Europe/Kiev'};
/* === END TAHAP 4B === */
var PRAYER_KEYS=[['Fajr','Subuh'],['Dhuhr','Dzuhur'],['Asr','Ashr'],['Maghrib','Maghrib'],['Isha','Isya']];
var prayerTimes=null,prayerComputedKey='',customLabel='';
function rad(d){return d*Math.PI/180;}
function deg(r){return r*180/Math.PI;}
function fixA(a){a=a%360;return a<0?a+360:a;}
function fixH(h){h=h%24;return h<0?h+24:h;}
function julian(y,m,d){
  if(m<=2){y-=1;m+=12;}
  var A=Math.floor(y/100),B=2-A+Math.floor(A/4);
  return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5;
}
function sunPos(jd){
  var D=jd-2451545.0;
  var g=rad(fixA(357.529+0.98560028*D));
  var q=fixA(280.459+0.98564736*D);
  var L=rad(fixA(q+1.915*Math.sin(g)+0.020*Math.sin(2*g)));
  var e=rad(23.439-0.00000036*D);
  var decl=deg(Math.asin(Math.sin(e)*Math.sin(L)));
  var RA=fixH(deg(Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)))/15);
  var eqt=q/15-RA;
  return{decl:decl,eqt:eqt};
}
function hm(h){
  var mins=Math.round(fixH(h)*60)%1440;
  return pad2(Math.floor(mins/60))+':'+pad2(mins%60);
}
function calcTimes(date,la,lo,tz,cfg){
  if(!cfg)cfg={fajr:20,isha:18,madhab:'shafii'};
  var jd=julian(date.getFullYear(),date.getMonth()+1,date.getDate())-lo/(15*24);
  var sp=sunPos(jd+0.5);
  var decl=sp.decl;
  var dhuhr=fixH(12-sp.eqt-lo/15+tz);
  function hourAngle(alt){
    var c=(Math.sin(rad(alt))-Math.sin(rad(la))*Math.sin(rad(decl)))/(Math.cos(rad(la))*Math.cos(rad(decl)));
    if(c<-1||c>1)return null;
    return deg(Math.acos(c))/15;
  }
  var sH=hourAngle(-0.833);
  var ssH=hourAngle(-0.833);
  var dayLen=(ssH!=null)?2*ssH:24;
  var night=24-dayLen; if(night<0)night=0;
  var sunrise=(ssH!=null)?dhuhr-ssH:dhuhr;
  var sunset =(sH !=null)?dhuhr+sH :dhuhr;
  var fH=hourAngle(-cfg.fajr);
  var fajrAbs=(fH!=null)?(dhuhr-fH):(sunrise-night/7);
  var ishaAbs;
  if(cfg.ishaInt!=null){ishaAbs=sunset+cfg.ishaInt/60;}
  else{var iH=hourAngle(-cfg.isha);ishaAbs=(iH!=null)?(dhuhr+iH):(sunset+night/7);}
  var factor=(cfg.madhab==='hanafi')?2:1;
  var altAsr=deg(Math.atan(1/(factor+Math.tan(rad(Math.abs(la-decl))))));
  var aH=hourAngle(altAsr);
  var asrAbs=(aH!=null)?(dhuhr+aH):(dhuhr+(dayLen>0?dayLen/2:3));
  return{fajr:hm(fajrAbs),dhuhr:hm(dhuhr),asr:hm(asrAbs),maghrib:hm(sunset),isha:hm(ishaAbs),
         raw:{fajr:fajrAbs,dhuhr:dhuhr,asr:asrAbs,maghrib:sunset,isha:ishaAbs}};
}
function normAround(x,c){while(x<c-12)x+=24;while(x>=c+12)x-=24;return x;}
function saneOrder(t){
  if(!t||!t.raw)return false;
  var r=t.raw,c=r.dhuhr;
  var f=normAround(r.fajr,c),a=normAround(r.asr,c),m=normAround(r.maghrib,c),i=normAround(r.isha,c);
  if(![f,c,a,m,i].every(function(v){return isFinite(v);}))return false;
  return (f>=c-12&&f<=c&&a>=c&&a<=m&&m<=i&&i<=c+12);
}
function computePrayers(){
  var la,lo,tz,cfg,t,ok=false;
  try{
    if(state.settings.mode==='gps'&&state.settings.lat){
      la=+state.settings.lat;lo=+state.settings.lon;
      tz=-(new Date().getTimezoneOffset())/60;
    }else{
      var c=null;
      for(var i=0;i<CITIES.length;i++){if(CITIES[i].n===state.settings.city){c=CITIES[i];break;}}
      if(!c)c=CITIES[11];
      la=c.la;lo=c.lo;
      tz=(c.tz!=null)?c.tz:(ZONES[c.n]?tzOffsetFor(ZONES[c.n]):(-(new Date().getTimezoneOffset())/60));
    }
    cfg=resolveCfg(la,lo);
    t=calcTimes(new Date(),la,lo,tz,cfg);
    ok=saneOrder(t);
  }catch(e){ok=false;}
  if(!ok){
    try{
      la=-6.20;lo:106.82;tz=7;
      t=calcTimes(new Date(),la,lo,tz,null);
      cfg={key:'kemenag',madhab:'shafii'};
    }catch(e2){
      t={fajr:'04:30',dhuhr:'12:00',asr:'15:00',maghrib:'18:00',isha:'19:30'};
      cfg={key:'kemenag',madhab:'shafii'};
    }
  }
  prayerTimes={Fajr:t.fajr,Dhuhr:t.dhuhr,Asr:t.asr,Maghrib:t.maghrib,Isha:t.isha};
  prayerComputedKey=todayKey();
  window.__nyalaResolved={method:(cfg&&cfg.key)||'kemenag',madhab:(cfg&&cfg.madhab)||'shafii'};
  renderPrayers();updatePrayerCountdown();
}
function updateClock(){
  var el=$('clockChip');
  if(el){var d=new Date();el.textContent=pad2(d.getHours())+':'+pad2(d.getMinutes())+':'+pad2(d.getSeconds());}
  if(prayerComputedKey!==todayKey())computePrayers();
  updatePrayerCountdown();
}
setInterval(updateClock,1000);
function renderHijri(){
  var el=$('hijriDate');if(!el)return;
  var NAMES=["Muharam","Safar","Rabiulawal","Rabiulakhir","Jumadilawal","Jumadilakhir","Rajab","Sya'ban","Ramadan","Syawal","Zulkaidah","Zulhijah"];
  var locs=['id-u-ca-islamic-umalqura','id-u-ca-islamic'];
  for(var i=0;i<locs.length;i++){
    try{
      var fmt=new Intl.DateTimeFormat(locs[i],{day:'numeric',month:'numeric',year:'numeric'});
      var parts=fmt.formatToParts(new Date());
      var dd='',mm='',yy='';
      parts.forEach(function(p){if(p.type==='day')dd=p.value;else if(p.type==='month')mm=p.value;else if(p.type==='year')yy=p.value;});
      var mi=parseInt(mm,10);
      if(dd&&mi&&yy){el.textContent='🌙 '+dd+' '+NAMES[(mi-1+12)%12]+' '+yy+' H';return;}
    }catch(e){}
  }
  el.textContent='';
}
function prayerDates(){
  if(!prayerTimes)return[];
  var now=new Date();
  return PRAYER_KEYS.map(function(p){
    var hm2=prayerTimes[p[0]];if(!hm2)return null;
    var hh=parseInt(hm2.slice(0,2),10),mm=parseInt(hm2.slice(3,5),10);
    var d=new Date(now.getFullYear(),now.getMonth(),now.getDate(),hh,mm,0);
    d=new Date(d.getTime()+((state.settings.offset)||0)*60000);
    return{label:p[1],date:d};
  }).filter(Boolean);
}
function fmtHM(d){return pad2(d.getHours())+':'+pad2(d.getMinutes());}
function nextPrayer(){
  var list=prayerDates();if(!list.length)return null;
  var now=new Date();
  for(var i=0;i<list.length;i++){if(list[i].date>now)return{label:list[i].label,date:list[i].date,tomorrow:false,fmt:fmtHM(list[i].date)};}
  var f=list[0],d=new Date(f.date.getTime()+86400000);
  return{label:f.label,date:d,tomorrow:true,fmt:fmtHM(d)};
}
var PRAYER_EN={Subuh:'Fajr',Dzuhur:'Dhuhr',Ashr:'Asr',Maghrib:'Maghrib',Isya:'Isha'};
function langNow(){try{return localStorage.getItem('nyala_lang')==='en'?'en':'id';}catch(e){return 'id';}}
function defaultName(){return langNow()==='en'?'Friend':'Kawan';}
/* === TAHAP 6C: repaint sisa teks yang di-set sekali saat load === */
function paintLangLeftovers(){
  var en=(langNow()==='en');
  var cs=document.querySelector('.pr-city-row input[type="text"]');
  if(cs)cs.placeholder=en?'🔍 Search city…':'🔍 Cari kota…';
  var bs=document.getElementById('btnShareStats');
  if(bs){
    var card=bs.closest('.card');
    if(card){
      var h=card.querySelector('h3'),p=card.querySelector('p');
      if(h)h.textContent=en?'🤝 Help NYALA Grow':'🤝 Bantu NYALA Berkembang';
      if(p)p.textContent=en?'Your anonymous stats help me understand usage patterns without peeking at your task content. Fully voluntary.':'Statistik anonimmu membantu aku memahami pola pemakaian tanpa mengintip isi tugasmu. Sepenuhnya sukarela.';
    }
    if(!bs.disabled)bs.textContent=en?'📊 Share Anonymous Stats':'📊 Bagikan Statistik Anonim';
  }
  var fm=document.getElementById('fbMsg'),fc=document.getElementById('fbContact');
  if(fm)fm.placeholder=en?'Write here… (max 1000 chars)':'Tulis di sini… (maks 1000 karakter)';
  if(fc)fc.placeholder=en?'email / WA — leave blank to stay anonymous':'email / WA — kosongkan untuk anonim';
}
function updatePrayerCountdown(){
  var en=(langNow()==='en');
  var lab=$('nextLabel'),tm=$('nextTime'),ct=$('nextCount');
  if(!prayerTimes){if(lab)lab.textContent=en?'Calculating…':'Menghitung…';if(tm)tm.textContent='--:--';if(ct)ct.textContent='';return;}
  var np=nextPrayer();if(!np)return;
  var nm=en?(PRAYER_EN[np.label]||np.label):np.label;
  if(lab)lab.textContent=(en?'Adhan ':'Adzan ')+nm+(np.tomorrow?(en?' (tomorrow)':' (besok)'):'');
  if(tm)tm.textContent=np.fmt;
  var diff=Math.max(0,Math.floor((np.date-new Date())/1000));
  var h=Math.floor(diff/3600),m=Math.floor((diff%3600)/60),s=diff%60;
  if(ct)ct.textContent=(h>0?h+(en?' h ':' jam '):'')+m+(en?' min ':' mnt ')+s+(en?' s left':' dtk lagi');
}
function renderPrayers(){
  var box=$('prayerList');if(!box)return;box.innerHTML='';
  var np=nextPrayer();
  var list=prayerTimes?prayerDates():PRAYER_KEYS.map(function(p){return{label:p[1],date:null};});
  list.forEach(function(it){
    var cell=document.createElement('div');
    cell.className='pr-cell'+(np&&!np.tomorrow&&np.label===it.label?' next':'');
    var b=document.createElement('b');b.textContent=it.label;
    var s=document.createElement('span');s.textContent=it.date?fmtHM(it.date):'--:--';
    cell.appendChild(b);cell.appendChild(s);box.appendChild(cell);
  });
  var note=$('prayerNote');
  if(note){
    var r=window.__nyalaResolved||{method:'kemenag',madhab:'shafii'};
    var loc=state.settings.mode==='gps'?'📍 Lokasimu (GPS)':((state.settings&&state.settings.city)||'Jakarta');
    var ml=(METHODS[r.method]&&METHODS[r.method].label)||r.method;
    var en=(langNow()==='en');
    var md=(r.madhab==='hanafi')?'Hanafi':(en?'Majority (Jumhur)':'Jumhur');
    var loc2=en&&loc==='📍 Lokasimu (GPS)'?'📍 Your location (GPS)':loc;
    note.textContent=loc2+' · '+ml+' · '+(en?'Asr':'Ashr')+': '+md+' · '+(en?'correction ':'koreksi ')+((state.settings&&state.settings.offset)||0)+(en?' min via ⚙️':' mnt via ⚙️');
  }
}

var DHIKR=[
  {id:'subhan',t:'Subhanallah',tg:33},
  {id:'hamd',t:'Alhamdulillah',tg:33},
  {id:'akbar',t:'Allahu Akbar',tg:34},
  {id:'tahlil',t:'La ilaha illallah',tg:100},
  {id:'istighfar',t:'Astaghfirullah',tg:100}
];
var curDhikr='subhan';
function renderTasbih(){
  var chips=$('dhikrChips');
  if(chips){
    chips.innerHTML='';
    DHIKR.forEach(function(d){
      var b=document.createElement('button');
      b.className='d-chip'+(d.id===curDhikr?' on':'');
      b.textContent=d.t;
      b.addEventListener('click',function(){curDhikr=d.id;renderTasbih();});
      chips.appendChild(b);
    });
  }
  var d=DHIKR.filter(function(x){return x.id===curDhikr;})[0];
  var c=(state.tasbih.counts&&state.tasbih.counts[curDhikr])||0;
  var tc=$('tasCount');if(tc)tc.textContent=c;
  var tt=$('tasTarget');if(tt)tt.textContent='/ '+d.tg+((state.tasbih.done||{})[curDhikr]?' ✔':'');
  var tf=$('tasFill');if(tf)tf.style.width=Math.min(100,(c/d.tg)*100)+'%';
  var tot=0;Object.keys(state.tasbih.counts||{}).forEach(function(k){tot+=state.tasbih.counts[k];});
  var tsum=$('tasTotal');if(tsum)tsum.textContent='Total dzikir hari ini: '+tot;
}
function tapTasbih(){
  if(!state.tasbih.counts)state.tasbih.counts={};
  state.tasbih.counts[curDhikr]=(state.tasbih.counts[curDhikr]||0)+1;
  try{if(navigator.vibrate)navigator.vibrate(8);}catch(e){}
  if(!state.tasbih.log)state.tasbih.log={};
  var tot=0;Object.keys(state.tasbih.counts).forEach(function(k){tot+=state.tasbih.counts[k];});
  state.tasbih.log[todayKey()]=tot;
  var ks=Object.keys(state.tasbih.log);
  while(ks.length>62){ks.sort();delete state.tasbih.log[ks.shift()];}
  var btn=$('tasbihBtn');
  if(btn){btn.classList.remove('tap');void btn.offsetWidth;btn.classList.add('tap');}
  var d=DHIKR.filter(function(x){return x.id===curDhikr;})[0];
  if(state.tasbih.counts[curDhikr]===d.tg&&!(state.tasbih.done||{})[curDhikr]){
    if(!state.tasbih.done)state.tasbih.done={};
    state.tasbih.done[curDhikr]=true;
    chime();burst(60);touchStreak();save();
    addXP(10,'Target '+d.t+' tercapai! 📿');
  }
  save();renderTasbih();
}

var MOOD_META=[
  {e:'🫠',pct:25,label:'Mode mager terdeteksi'},
  {e:'😪',pct:40,label:'Mode hemat energi'},
  {e:'😌',pct:60,label:'Mode stabil'},
  {e:'😊',pct:80,label:'Mode cerah'},
  {e:'🤩',pct:95,label:'Mode turbo!'}
];
var MOOD_LINES=[
  ['Nggak apa-apa, kita curi start 2 menit aja — sisanya bonus 🐢','Rebahan boleh, tapi sambil nunggu timer kilat ya 😉','Gerak dikiiit aja dulu. Mood biasanya nyusul belakangan 🐌'],
  ['Mode hemat energi: pilih satu hal yang paling ringan 🪫','Kamu tetap keren walau pelan. Istirahat juga bagian dari progres 🤍','Rehat 5 menit dulu, lanjut kalau sudah siap 🌿'],
  ['Mulai dari yang 2 menit aja. Pelan tapi jalan 👌','Satu langkah kecil > seribu niat. Yuk mulai?','Pemanasan dulu: pilih satu tugas termudah ☕'],
  ['Mood bagus = waktu emas. Gas satu prioritas! ✨','Senyum dulu, lalu hajar satu tugas kecil 😄','Energi positifmu pas banget buat fokus sebentar 🌈'],
  ['Wah, energi penuh! Sikat tugas paling susah dulu 🔥','Gas sekarang mumpung lagi on fire! ⚡','Kamu lagi mode turbo — jangan lupa minum air ya 😄']
];
function pickMood(i){
  var first=(state.today.mood===-1);
  state.today.mood=i;
  var lines=MOOD_LINES[i],line=lines[Math.floor(Math.random()*lines.length)];
  state.today.hype=line;save();
  var btns=document.querySelectorAll('#moodRow .mood');
  btns.forEach(function(b,bi){b.classList.toggle('picked',bi===i);});
  var m=MOOD_META[i];
  var bf=$('batFill');if(bf)bf.style.width=m.pct+'%';
  var bt=$('batTxt');if(bt)bt.textContent=m.pct+'% · '+m.label;
  var hb=$('hypeBubble');if(hb){hb.textContent='💬 '+line;hb.classList.add('show');}
  if(first){touchStreak();addXP(5,'Check-in mood dulu ☺️');}
}

var SUGGESTIONS=['💧 Minum segelas air','🧹 Rapikan meja 2 menit','📖 Baca 1 halaman buku','💬 Balas 1 chat tertunda','🙆 Stretching ringan'];
function getTasks(){var k=todayKey();if(!state.tasks[k])state.tasks[k]={items:[]};return state.tasks[k].items;}
function addTask(text,pri){
  text=(text||'').trim();if(!text){toast('Tulis dulu tugasnya ya ✍️');return false;}
  getTasks().push({id:Date.now()+''+Math.floor(Math.random()*999),text:text,pri:!!pri,done:false});
  save();renderTasks();renderScore();renderReport();return true;
}
function renderTasks(){
  var list=$('taskList'),empty=$('emptyTasks');if(!list)return;
  var items=getTasks().slice().sort(function(a,b){return(b.pri?1:0)-(a.pri?1:0);});
  list.innerHTML='';
  if(empty)empty.style.display=items.length?'none':'block';
  items.forEach(function(t){
    var li=document.createElement('li');
    li.className='task-item'+(t.done?' done':'');
    li.setAttribute('data-id',t.id);
    var grip=document.createElement('button');
    grip.className='t-grip';grip.textContent='⠿';
    grip.title='Tahan & seret untuk menggeser urutan';
    grip.setAttribute('aria-label','Geser urutan tugas');
    li.appendChild(grip);
    var cb=document.createElement('button');
    cb.className='t-check';
    cb.setAttribute('aria-label',t.done?'Batalkan selesai':'Tandai selesai');
    cb.textContent=t.done?'✓':'';
    cb.addEventListener('click',function(){toggleTask(t,cb);});
    var sp=document.createElement('span');
    sp.className='t-text';sp.textContent=t.text;
    sp.title='Tap untuk memperbaiki typo / mengedit tugas ✏️';
    sp.addEventListener('click',function(e){e.stopPropagation();editTask(t);});
    li.appendChild(cb);li.appendChild(sp);
    var star=document.createElement('button');
    star.className='t-star'+(t.pri?' on':'');
    star.textContent=t.pri?'⭐':'☆';
    star.title=t.pri?'Hapus status prioritas':'Tandai sebagai prioritas';
    star.addEventListener('click',function(){
      t.pri=!t.pri;save();renderTasks();renderScore();
      toast(t.pri?'⭐ Ditandai prioritas — naik ke atas!':'Prioritas dilepas');
    });
    li.appendChild(star);
    var up=document.createElement('button');up.className='t-mv';up.textContent='▲';up.title='Geser naik';
    up.addEventListener('click',function(){moveTask(t,-1);});
    var dn=document.createElement('button');dn.className='t-mv';dn.textContent='▼';dn.title='Geser turun';
    dn.addEventListener('click',function(){moveTask(t,1);});
    li.appendChild(up);li.appendChild(dn);
    var del=document.createElement('button');
    del.className='t-del';del.textContent='✕';
    del.setAttribute('aria-label','Hapus tugas');
    del.addEventListener('click',function(){
      var arr=getTasks();
      var ix=arr.findIndex(function(x){return x.id===t.id;});
      if(ix>-1)arr.splice(ix,1);save();renderTasks();renderScore();
    });
    li.appendChild(del);list.appendChild(li);
    attachGrip(li,t);
  });
}
function editTask(t){
  var v=prompt('Edit tugas:',t.text);
  if(v===null)return;
  var nv=(v||'').trim();
  if(!nv){toast('Tugas tidak boleh kosong 😅');return;}
  if(nv===t.text)return;
  t.text=nv.slice(0,90);save();renderTasks();renderScore();renderReport();
  toast('✏️ Tugas diperbarui');
}
function moveTask(t,dir){
  var arr=getTasks();
  var display=arr.slice().sort(function(a,b){return(b.pri?1:0)-(a.pri?1:0);});
  var di=display.indexOf(t),ni=di+dir;
  if(ni<0||ni>=display.length)return;
  var other=display[ni];
  if((other.pri?1:0)!==(t.pri?1:0)){toast('⭐ Tugas prioritas selalu di kelompok atas');return;}
  var ai=arr.indexOf(t),ao=arr.indexOf(other);
  arr[ai]=other;arr[ao]=t;
  save();renderTasks();
}
function findTaskById(id){
  var arr=getTasks();
  for(var i=0;i<arr.length;i++){if(arr[i].id===id)return arr[i];}
  return null;
}
function commitDomOrder(){
  var list=$('taskList');if(!list)return;
  var ids=[];
  list.querySelectorAll('.task-item').forEach(function(li){ids.push(li.getAttribute('data-id'));});
  var arr=getTasks(),byId={},newArr=[];
  arr.forEach(function(x){byId[x.id]=x;});
  ids.forEach(function(id){if(byId[id]){newArr.push(byId[id]);delete byId[id];}});
  Object.keys(byId).forEach(function(k){newArr.push(byId[k]);});
  state.tasks[todayKey()].items=newArr;
  save();renderTasks();renderScore();
  toast('🔀 Urutan tugas diperbarui');
}
function attachGrip(li,t){
  var grip=li.querySelector('.t-grip');
  if(!grip)return;
  var pid=null,timer=null,startX=0,startY=0,dragging=false;
  grip.addEventListener('pointerdown',function(e){
    if(e.pointerType==='mouse'&&e.button!==0)return;
    pid=e.pointerId;startX=e.clientX;startY=e.clientY;dragging=false;
    try{grip.setPointerCapture(pid);}catch(err){}
    timer=setTimeout(function(){
      dragging=true;li.classList.add('dragging');
      try{if(navigator.vibrate)navigator.vibrate(10);}catch(err){}
    },280);
  });
  grip.addEventListener('pointermove',function(e){
    if(pid===null||e.pointerId!==pid)return;
    if(!dragging){
      if(Math.abs(e.clientX-startX)>8||Math.abs(e.clientY-startY)>8){if(timer){clearTimeout(timer);timer=null;}}
      return;
    }
    if(e.cancelable)e.preventDefault();
    var el=document.elementFromPoint(e.clientX,e.clientY);
    var target=(el&&el.closest)?el.closest('.task-item'):null;
    if(!target||target===li)return;
    var tg=findTaskById(target.getAttribute('data-id'));
    if(!tg||(tg.pri?1:0)!==(t.pri?1:0))return;
    var r=target.getBoundingClientRect();
    var before=(e.clientY<r.top+r.height/2);
    target.parentNode.insertBefore(li,before?target:target.nextSibling);
  });
  function end(e){
    if(timer){clearTimeout(timer);timer=null;}
    if(pid!==null&&e&&e.pointerId===pid){try{grip.releasePointerCapture(pid);}catch(err){}}
    pid=null;
    if(dragging){dragging=false;li.classList.remove('dragging');commitDomOrder();}
  }
  grip.addEventListener('pointerup',end);
  grip.addEventListener('pointercancel',end);
  grip.addEventListener('contextmenu',function(e){e.preventDefault();});
}
function toggleTask(t,btn){
  t.done=!t.done;save();
  if(t.done){
    chime();var r=btn.getBoundingClientRect();
    burst(36,r.left+r.width/2,r.top);
    touchStreak();state.totals.done++;save();
    addXP(t.pri?25:15,t.pri?'Prioritas beres! 🌟':'Satu tugas tumbang!');
  }
  renderTasks();renderScore();renderGarden();renderHistory();renderReport();
}
function dayCounts(){var items=getTasks(),done=0;items.forEach(function(t){if(t.done)done++;});return{done:done,total:items.length};}
function renderScore(){
  var c=dayCounts(),pct=c.total?Math.round(c.done/c.total*100):0;
  var ring=$('dayRing');if(ring)ring.style.strokeDashoffset=String(276.46*(1-pct/100));
  var pp=$('dayPct');if(pp)pp.textContent=pct+'%';
  var ts=$('taskSummary');if(ts)ts.textContent=c.done+' / '+c.total+' tugas · '+pct+'%';
  var k=todayKey(),dayT=state.tasks[k]||{},sess=dayT.sessions||0;
  var fs=$('focusSummary');if(fs)fs.textContent='🍅 '+sess+' sesi fokus · ⏱ '+(dayT.focusMin||0)+' menit';
  var lvl=levelOf(state.xp),cur=LEVELS[lvl],next=LEVELS[lvl+1];
  var ln=$('lvlName');if(ln)ln.textContent='Lv.'+(lvl+1)+' · '+cur.name;
  var xn=$('xpNum');if(xn)xn.textContent=state.xp+' XP';
  var xf=$('xpFill'),xnext=$('xpNext');
  if(next){
    var span=next.min-cur.min,p=Math.max(0,Math.min(1,(state.xp-cur.min)/span));
    if(xf)xf.style.width=(p*100)+'%';
    if(xnext)xnext.textContent=(next.min-state.xp)+' XP lagi ke Lv.'+(lvl+2);
  }else{if(xf)xf.style.width='100%';if(xnext)xnext.textContent='LEVEL MAKSIMAL! 👑';}
  var lc=$('lvlChip');if(lc)lc.textContent='Lv.'+(lvl+1)+' · '+state.xp+' XP';
  var sc=$('streakChip');if(sc)sc.textContent='🔥 '+state.streak.count+' hari';
  var td=$('totalDoneChip');if(td)td.textContent=state.totals.done;
  var ha=$('habitActiveChip');if(ha)ha.textContent=state.habits.length;
  var cc=$('consistChip');if(cc)cc.textContent=(state.consistency&&state.consistency.days)||0;
  var yn=$('yesterdayNote');
  if(yn){
    var yt=state.tasks[daysAgoKey(1)];
    if(yt&&Array.isArray(yt.items)){
      var yd=yt.items.filter(function(x){return x.done;}).length;
      yn.textContent=yd>0?'👏 Kemarin kamu beresin '+yd+' tugas. Keren!':'🌤️ Kemarin belum ada catatan — hari ini kita mulai!';
    }else{yn.textContent='🌤️ Hari baru, lembaran baru. Satu tugas kecil pun berarti!';}
    yn.style.display='block';
  }
}
function checkConsistency(){
  if(!state.consistency)state.consistency={days:0,rewarded:{}};
  var pk=daysAgoKey(1);
  var t=state.tasks[pk];
  if(!t||!Array.isArray(t.items)||t.items.length<3)return;
  var done=t.items.filter(function(x){return x.done;}).length;
  var pct=done/t.items.length;
  if(pct>=0.7&&!state.consistency.rewarded[pk]){
    state.consistency.rewarded[pk]=true;
    state.consistency.days=(state.consistency.days||0)+1;
    save();
    setTimeout(function(){addXP(25,'Hari konsisten: ≥70% tugas beres! 🔥');},1200);
  }
}
function renderHistory(){
  var strip=$('historyStrip');if(!strip)return;strip.innerHTML='';
  for(var i=13;i>=0;i--){
    var dk=daysAgoKey(i),d=new Date();d.setDate(d.getDate()-i);
    var dayT=state.tasks[dk],done=0;
    if(dayT&&Array.isArray(dayT.items))done=dayT.items.filter(function(x){return x.done;}).length;
    var cell=document.createElement('div');
    cell.className='h-cell'+(done>0?' done':'')+(i===0?' today':'');
    if(done>0)cell.style.opacity=String(Math.min(1,0.55+done*0.12));
    cell.title=DAY_NAMES[d.getDay()]+' '+d.getDate()+' '+MON_SHORT[d.getMonth()]+' · '+done+' tugas beres · tap untuk rincian';
    cell.setAttribute('data-dk',dk);
    cell.addEventListener('click',function(){showDay(this.getAttribute('data-dk'));});
    var s1=document.createElement('span');s1.textContent=DAY_SHORT[d.getDay()];
    var s2=document.createElement('span');s2.className='n';s2.textContent=done>0?done:d.getDate();
    cell.appendChild(s1);cell.appendChild(s2);strip.appendChild(cell);
  }
}
var dayOvKey='';
function showDay(dk){
  dayOvKey=dk;
  var ov=$('dayOverlay');if(!ov)return;
  var d=new Date(dk+'T00:00:00');
  var t=$('dayOvTitle');if(t)t.textContent='🗓️ '+DAY_NAMES[d.getDay()]+', '+d.getDate()+' '+MON_SHORT[d.getMonth()]+' '+d.getFullYear();
  var list=$('dayOvList');
  if(list){
    list.innerHTML='';
    var items=(state.tasks[dk]&&state.tasks[dk].items)||[];
    if(!items.length){list.innerHTML='<p style="color:#8a6f74;font-size:.85rem;font-weight:600">Tidak ada tugas tercatat hari itu.</p>';}
    items.forEach(function(it){
      var row=document.createElement('div');
      row.style.cssText='display:flex;gap:10px;align-items:center;padding:10px 12px;border:1px solid rgba(212,165,165,.2);border-radius:12px;background:rgba(0,0,0,.25);font-size:.88rem;font-weight:600;';
      var ic=document.createElement('span');ic.textContent=it.done?'✅':'⬜';
      var tx=document.createElement('span');tx.style.cssText='flex:1;'+(it.done?'text-decoration:line-through;color:#8a6f74;':'color:#f2e4e6;');tx.textContent=it.text;
      row.appendChild(ic);row.appendChild(tx);list.appendChild(row);
    });
  }
  var sy=$('dayOvSyukur');
  if(sy){
    var g=(state.gratitude&&state.gratitude[dk])||null;
    var filled=g?g.filter(function(s){return s&&s.trim();}):[];
    if(filled.length){sy.style.display='block';sy.innerHTML='🌸 Syukur hari itu:<br>• '+filled.map(function(s){return String(s).replace(/</g,'&lt;');}).join('<br>• ');}
    else{sy.style.display='none';}
  }
  var carry=$('dayOvCarry');
  if(carry){
    var undone=((state.tasks[dk]&&state.tasks[dk].items)||[]).filter(function(it){return !it.done;});
    carry.style.display=(undone.length&&dk!==todayKey())?'block':'none';
  }
  ov.style.display='flex';
}
function bindDayOverlay(){
  var cl=$('dayOvClose');if(cl)cl.onclick=function(){var ov=$('dayOverlay');if(ov)ov.style.display='none';};
  var cv=$('dayOvCarry');
  if(cv)cv.onclick=function(){
    var items=(state.tasks[dayOvKey]&&state.tasks[dayOvKey].items)||[];
    var undone=items.filter(function(it){return !it.done;});
    undone.forEach(function(it){
      getTasks().push({id:Date.now()+''+Math.floor(Math.random()*999)+Math.random().toString(36).slice(2,5),text:it.text,pri:!!it.pri,done:false});
    });
    save();renderTasks();renderScore();renderReport();
    var ov=$('dayOverlay');if(ov)ov.style.display='none';
    toast('📥 '+undone.length+' tugas dibawa ke hari ini. Semangat!');
  };
}
function renderSyukur(){
  var k=todayKey();
  if(!state.gratitude)state.gratitude={};
  var arr=state.gratitude[k]||['','',''];
  document.querySelectorAll('.syukur-in').forEach(function(inp){
    inp.value=arr[parseInt(inp.dataset.i,10)]||'';
  });
  updateSyukurNote();
}
function updateSyukurNote(){
  var k=todayKey();
  var arr=(state.gratitude&&state.gratitude[k])||['','',''];
  var filled=arr.filter(function(s){return s&&s.trim();}).length;
  var n=$('syukurNote');
  if(n)n.textContent=filled>=3?'🌸 MasyaAllah, syukur hari ini lengkap. Semoga jadi kebiasaan indah!':('Tulis 3 hal kecil yang kamu syukuri hari ini — tersimpan otomatis di HP-mu. 🤍 ('+filled+'/3)');
}
function saveSyukur(inp){
  var k=todayKey();
  if(!state.gratitude)state.gratitude={};
  if(!state.gratitude[k])state.gratitude[k]=['','',''];
  state.gratitude[k][parseInt(inp.dataset.i,10)]=inp.value;
  save();
  var filled=state.gratitude[k].filter(function(s){return s&&s.trim();}).length;
  if(filled===3&&!state.gratitude[k+'_done']){
    state.gratitude[k+'_done']=true;save();
    touchStreak();addXP(10,'Syukur hari ini lengkap 🌸');
  }
  updateSyukurNote();
}
function weekStats(){
  var days=[];for(var i=6;i>=0;i--){var d=new Date();d.setDate(d.getDate()-i);days.push(d);}
  var s={days:[],tasks:0,focus:0,sessions:0,habits:0,dhikr:0};
  days.forEach(function(d){
    var dk=todayKey(d);
    var t=state.tasks[dk],done=0,total=0,sess=0,fm=0;
    if(t&&Array.isArray(t.items)){total=t.items.length;done=t.items.filter(function(x){return x.done;}).length;sess=t.sessions||0;fm=t.focusMin||0;}
    var hb=0;state.habits.forEach(function(h){if(h.hist&&h.hist[dk])hb++;});
    var dz=(state.tasbih.log&&state.tasbih.log[dk])||0;
    s.days.push({d:d,done:done,total:total});
    s.tasks+=done;s.focus+=fm;s.sessions+=sess;s.habits+=hb;s.dhikr+=dz;
  });
  return s;
}
function repRangeText(){
  var a=new Date();a.setDate(a.getDate()-6);
  var b=new Date();
  return a.getDate()+' '+MON_SHORT[a.getMonth()]+' – '+b.getDate()+' '+MON_SHORT[b.getMonth()]+' '+b.getFullYear();
}
function renderReport(){
  var s=weekStats();
  var rg=$('repRange');if(rg)rg.textContent=repRangeText();
  var e1=$('repTasks');if(e1)e1.textContent=s.tasks;
  var e2=$('repFocus');if(e2)e2.textContent=s.focus;
  var e3=$('repHabits');if(e3)e3.textContent=s.habits;
  var e4=$('repDhikr');if(e4)e4.textContent=s.dhikr;
  var ch=$('repChart');
  if(ch){
    ch.innerHTML='';
    s.days.forEach(function(d){
      var pct=d.total?Math.round(d.done/d.total*100):0;
      var bar=document.createElement('div');bar.className='rep-bar';
      var val=document.createElement('span');val.className='val';val.textContent=pct+'%';
      var b=document.createElement('div');b.className='b';
      b.style.height=Math.max(6,pct)+'%';
      if(!d.total||!d.done)b.style.opacity='.3';
      var n=document.createElement('span');n.className='n';n.textContent=DAY_SHORT[d.d.getDay()];
      bar.appendChild(val);bar.appendChild(b);bar.appendChild(n);ch.appendChild(bar);
    });
  }
  var rq=$('repQuote');
  if(rq)rq.textContent=QUOTES[(lastQuote>=0?lastQuote:0)].q;
}
function rr(x,a,b,w,h,r){
  x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);
  x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();
}
function wrapText(x,text,cx,cy,maxW,lh){
  var words=text.split(' '),line='',lines=[];
  words.forEach(function(w){
    var t=line?line+' '+w:w;
    if(x.measureText(t).width>maxW&&line){lines.push(line);line=w;}else line=t;
  });
  if(line)lines.push(line);
  lines.forEach(function(l,i){x.fillText(l,cx,cy+i*lh);});
  return lines.length;
}
var MARK_FLAME='M256 452C170 452 116 392 116 322C116 268 146 236 168 206C176 232 190 244 206 250C186 200 200 130 252 60C266 120 300 148 322 186C334 168 336 150 334 132C372 176 396 240 396 318C396 392 342 452 256 452Z';
var MARK_SPIRAL='M310 302C310 280 292 264 268 264C240 264 220 286 220 312C220 344 246 368 276 368C310 368 338 340 338 300C338 254 302 220 258 220';
function drawMark(x,cx,cy,s){
  var k=s/512;
  x.save();
  x.translate(cx-s/2,cy-s/2);
  x.scale(k,k);
  var fg=x.createLinearGradient(0,0,512,512);
  fg.addColorStop(0,'#f4e6e7');fg.addColorStop(.5,'#d4a5a5');fg.addColorStop(1,'#8f4f5b');
  var gg=x.createLinearGradient(0,0,512,512);
  gg.addColorStop(0,'#f7e7b6');gg.addColorStop(1,'#c9a35c');
  x.lineJoin='round';x.lineCap='round';
  x.fillStyle=fg;x.strokeStyle=gg;x.lineWidth=26;
  var pf=new Path2D(MARK_FLAME);
  x.fill(pf);x.stroke(pf);
  x.strokeStyle=gg;x.lineWidth=26;
  x.stroke(new Path2D(MARK_SPIRAL));
  x.restore();
}
function drawReport(cb){
  var W=1080,H=1920,c=document.createElement('canvas');c.width=W;c.height=H;
  var x=c.getContext('2d');
  var g=x.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#0e0c0d');g.addColorStop(.55,'#1e181a');g.addColorStop(1,'#120f10');
  x.fillStyle=g;x.fillRect(0,0,W,H);
  var r1=x.createRadialGradient(W*0.85,H*0.06,0,W*0.85,H*0.06,720);
  r1.addColorStop(0,'rgba(183,110,121,.4)');r1.addColorStop(1,'rgba(183,110,121,0)');
  x.fillStyle=r1;x.fillRect(0,0,W,H);
  var r2=x.createRadialGradient(W*0.12,H*0.92,0,W*0.12,H*0.92,640);
  r2.addColorStop(0,'rgba(229,199,134,.22)');r2.addColorStop(1,'rgba(229,199,134,0)');
  x.fillStyle=r2;x.fillRect(0,0,W,H);
  x.strokeStyle='rgba(212,165,165,.45)';x.lineWidth=3;
  rr(x,44,44,W-88,H-88,40);x.stroke();
  x.textAlign='left';
  x.fillStyle='#e5c786';x.font='800 40px "Bricolage Grotesque", sans-serif';
  x.fillText('NYALA ✦ ANTI MAGER',84,150);
  x.fillStyle='#f2e4e6';x.font='800 96px "Bricolage Grotesque", sans-serif';
  x.fillText('Sepekan',84,268);
  x.fillText('Barakahku',84,372);
  x.fillStyle='#c9aeb2';x.font='600 38px "Plus Jakarta Sans", sans-serif';
  x.fillText(repRangeText(),84,442);
  var s=weekStats();
  var boxes=[['✅',s.tasks,'TUGAS BERES'],['⏱️',s.focus,'MENIT FOKUS'],['🌿',s.habits,'HABIT TERCEKLIS'],['📿',s.dhikr,'DZIKIR']];
  boxes.forEach(function(bx,i){
    var cx=84+(i%2)*468,cy=500+Math.floor(i/2)*250;
    x.fillStyle='rgba(212,165,165,.08)';x.strokeStyle='rgba(212,165,165,.35)';x.lineWidth=2;
    rr(x,cx,cy,444,220,28);x.fill();x.stroke();
    x.font='64px sans-serif';x.fillStyle='#fff';x.fillText(bx[0],cx+30,cy+92);
    x.fillStyle='#e5c786';x.font='800 84px "Bricolage Grotesque", sans-serif';
    x.fillText(String(bx[1]),cx+130,cy+104);
    x.fillStyle='#c9aeb2';x.font='700 30px "Plus Jakarta Sans", sans-serif';
    x.fillText(bx[2],cx+30,cy+176);
  });
  x.fillStyle='#e8c4c8';x.font='800 34px "Bricolage Grotesque", sans-serif';
  x.fillText('PROGRESS HARIAN (%)',84,1080);
  var bw=100,gap=28,x0=84,y0=1420,maxH=280;
  s.days.forEach(function(d,i){
    var pct=d.total?Math.round(d.done/d.total*100):0;
    var h=Math.max(10,Math.round(pct/100*maxH));
    var bx=x0+i*(bw+gap);
    var grad=x.createLinearGradient(0,y0-h,0,y0);
    grad.addColorStop(0,'#e5c786');grad.addColorStop(1,'#b76e79');
    x.fillStyle=(d.total&&d.done)?grad:'rgba(212,165,165,.2)';
    rr(x,bx,y0-h,bw,h,14);x.fill();
    x.textAlign='center';
    x.fillStyle='#f2e4e6';x.font='700 30px "Plus Jakarta Sans", sans-serif';
    x.fillText(pct+'%',bx+bw/2,y0-h-16);
    x.fillStyle='#c9aeb2';x.font='700 28px "Plus Jakarta Sans", sans-serif';
    x.fillText(DAY_SHORT[d.d.getDay()],bx+bw/2,y0+44);
    x.textAlign='left';
  });
  x.textAlign='center';
  x.fillStyle='#f0dcdd';x.font='600 52px "Caveat", cursive';
  var qi=(lastQuote>=0?lastQuote:0);
  var qsrc=QUOTES[qi].q;
  var lines=wrapText(x,qsrc,W/2,1560,860,70);
  x.fillStyle='#e5c786';x.font='700 30px "Plus Jakarta Sans", sans-serif';
  x.fillText('— '+QUOTES[qi].b,W/2,1560+lines*70+30);
  x.fillStyle='#8a6f74';x.font='700 32px "Plus Jakarta Sans", sans-serif';
  x.fillText(location.hostname||'NYALA',W/2,1806);
  var foot='Dibuat dengan NYALA — produktif pelan-pelan';
  x.font='700 32px "Plus Jakarta Sans", sans-serif';
  var fw=x.measureText(foot).width;
  var mx=W/2-fw/2-52;
  drawMark(x,mx+22,1852-11,44);
  x.fillStyle='#8a6f74';
  x.fillText(foot,W/2,1852);
  x.textAlign='left';
  cb(c);
}
function reportCanvas(cb){
  var done=function(){drawReport(cb);};
  if(document.fonts&&document.fonts.ready){document.fonts.ready.then(done).catch(done);}else done();
}
function downloadReport(){
  reportCanvas(function(c){
    c.toBlob(function(bl){
      if(!bl){toast('Gagal membuat gambar 😔');return;}
      var a=document.createElement('a');
      a.href=URL.createObjectURL(bl);
      a.download='nyala-sepekan-'+todayKey()+'.png';
      document.body.appendChild(a);a.click();document.body.removeChild(a);
      setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
      toast('Gambar tersimpan! Tinggal upload ke IG Story 📸');
    },'image/png');
  });
}
function shareReport(){
  reportCanvas(function(c){
    c.toBlob(function(bl){
      if(!bl){downloadReport();return;}
      try{
        var f=new File([bl],'nyala-sepekan.png',{type:'image/png'});
        if(navigator.canShare&&navigator.canShare({files:[f]})){
          navigator.share({files:[f],title:'NYALA — Sepekan Barakahku',text:'Laporan produktivitas pekan ini'}).catch(function(){});
          return;
        }
      }catch(e){}
      downloadReport();
    },'image/png');
  });
}

var MODES={fokus:1500,kilat:120,rehat:300,deep50:3000,deep90:5400};
var MODE_LABEL={fokus:'Fokus',kilat:'Kilat',rehat:'Rehat',deep50:'Deep 50',deep90:'Deep 90',custom:'Custom',adhan:'Adzan'};
var tMode='fokus',tTotal=1500,tRemain=1500,tTimer=null,tRunning=false,RING_C=678.58,customMin=25;
var timerStartReal=0,timerPausedReal=0,timerPausedTotal=0;
function renderTimer(){
  var tt=$('timeText');if(tt)tt.textContent=fmtTime(Math.max(0,tRemain));
  var fg=$('ringFg');if(fg)fg.style.strokeDashoffset=String(RING_C*(1-tRemain/tTotal));
  var ml=$('modeLabel');
  if(ml){
    var txt;
    if(tMode==='adhan'&&customLabel)txt='Menuju Adzan '+customLabel;
    else if(tMode==='custom')txt='Custom · '+Math.round(tTotal/60)+' mnt';
    else txt=MODE_LABEL[tMode]||'';
    ml.textContent=txt;
  }
  var lbl=MODE_LABEL[tMode]||'Fokus';
  document.title=tRunning?'('+fmtTime(Math.max(0,tRemain))+') '+lbl+' — NYALA':'NYALA ✦ Anti Mager — Produktif dengan Elegan';
}
function setMode(m){
  stopTimer();customLabel='';tMode=m;tTotal=MODES[m];tRemain=MODES[m];
  document.querySelectorAll('.mode-chip').forEach(function(b){b.classList.toggle('on',b.dataset.mode===m);});
  var cr=$('customRow');if(cr)cr.classList.remove('on');
  var sb=$('startBtn');if(sb)sb.textContent='▶ Mulai';renderTimer();
}
function setCustomMode(mins){
  stopTimer();customLabel='';tMode='custom';tTotal=mins*60;tRemain=mins*60;
  document.querySelectorAll('.mode-chip').forEach(function(b){b.classList.remove('on');});
  var cr=$('customRow');if(cr)cr.classList.add('on');
  var sb=$('startBtn');if(sb)sb.textContent='▶ Mulai';renderTimer();
}
function stopTimer(){if(tTimer){clearInterval(tTimer);tTimer=null;}tRunning=false;timerStartReal=0;timerPausedReal=0;timerPausedTotal=0;try{localStorage.removeItem('nyala_timer_v1');}catch(e){}}
function persistTimer(){
  try{
    if(tRunning&&timerStartReal>0){
      localStorage.setItem('nyala_timer_v1',JSON.stringify({start:timerStartReal,total:tTotal,mode:tMode,label:customLabel}));
    }else{
      localStorage.removeItem('nyala_timer_v1');
    }
  }catch(e){}
}
function restoreTimer(){
  try{
    var raw=localStorage.getItem('nyala_timer_v1');
    if(!raw)return;
    var o=JSON.parse(raw);
    if(!o||!o.start||!o.total)return;
    var remain=o.total-Math.floor((Date.now()-o.start)/1000);
    tMode=o.mode||'fokus';customLabel=o.label||'';tTotal=o.total;
    if(remain>0){
      tRemain=remain;tRunning=true;timerStartReal=o.start;timerPausedTotal=0;
      document.querySelectorAll('.mode-chip').forEach(function(b){b.classList.toggle('on',b.dataset.mode===tMode);});
      var sb2=$('startBtn');if(sb2)sb2.textContent='⏸ Jeda';
      tTimer=setInterval(tickTimer,1000);
      renderTimer();
      toast('⏱️ Timer-mu masih jalan dari tadi — semangat!');
    }else{
      localStorage.removeItem('nyala_timer_v1');
      tRemain=o.total;timerStartReal=o.start;
      finishTimer();
    }
  }catch(e){}
}
function tickTimer(){
  if(timerStartReal>0){
    var elapsed=Math.floor((Date.now()-timerStartReal-timerPausedTotal)/1000);
    tRemain=Math.max(0,tTotal-elapsed);
    if(tRemain<=0){finishTimer();return;}
  }else{
    tRemain--;
    if(tRemain<=0){finishTimer();return;}
  }
  renderTimer();
}
function startTimer(){
  if(tRunning){stopTimer();var sb=$('startBtn');if(sb)sb.textContent='▶ Lanjut';renderTimer();toast('Jeda dulu, tarik napas 🌬️');return;}
  if(tRemain<=0)tRemain=tTotal;
  tRunning=true;timerStartReal=Date.now();timerPausedReal=0;timerPausedTotal=0;
  var sb=$('startBtn');if(sb)sb.textContent='⏸ Jeda';chime();
  tTimer=setInterval(tickTimer,1000);renderTimer();persistTimer();
}
function finishTimer(){
  stopTimer();var finishedMode=tMode;var doneSecs=tTotal;tRemain=tTotal;
  var sb=$('startBtn');if(sb)sb.textContent='▶ Mulai';renderTimer();
  burst(90);chime();
  if(finishedMode==='rehat'){toast('🌿 Rehat selesai. Segar? Lanjut gas!');return;}
  var k=todayKey();ensureToday();var dayT=state.tasks[k];
  dayT.sessions=(dayT.sessions||0)+1;
  var mins=Math.round(doneSecs/60);dayT.focusMin=(dayT.focusMin||0)+mins;
  state.totals.focusMin+=mins;save();touchStreak();
  var msg,xp;
  if(finishedMode==='kilat'){msg='Mode kilat 2 menit beres! ⚡';xp=30;}
  else if(finishedMode==='adhan'){msg='Fokus sampai adzan tuntas! Waktunya sholat 🕌';xp=30;}
  else if(finishedMode==='deep50'){msg='Deep Focus 50 menit tuntas! Ambis! 🚀';xp=60;}
  else if(finishedMode==='deep90'){msg='Deep Focus 90 menit tuntas! LEGENDARIS! 🚀';xp=100;}
  else if(finishedMode==='custom'){msg='Fokus custom '+mins+' menit beres! 💪';xp=Math.min(120,Math.max(20,mins));}
  else{msg='Satu sesi fokus tuntas! 🍅';xp=30;}
  addXP(xp,msg);
  renderTomatoes();
}
function renderTomatoes(){
  var el=$('tomatoRow');if(!el)return;
  var k=todayKey(),dayT=state.tasks[k]||{},s=dayT.sessions||0;
  if(s===0){el.textContent='belum ada — ayo mulai!';return;}
  var str='';for(var i=0;i<Math.min(s,12);i++)str+='🍅';
  el.textContent=str+(s>12?' ×'+s:'')+' ('+s+' sesi)';
}

var HABIT_EMOJIS=['💧','📖','🧘','🧹','🍎','💤'],HABIT_PICK='💧';
function renderHabits(){
  var grid=$('habitGrid');if(!grid)return;grid.innerHTML='';
  var days=[];for(var i=6;i>=0;i--){var d=new Date();d.setDate(d.getDate()-i);days.push(d);}
  var tk=todayKey();
  state.habits.forEach(function(h){
    var card=document.createElement('div');card.className='card habit-card';
    var top=document.createElement('div');top.className='h-top';
    var em=document.createElement('span');em.className='h-emoji';em.textContent=h.emoji||'🌱';
    var nm=document.createElement('span');nm.className='h-name';nm.textContent=h.name;
    var del=document.createElement('button');del.className='h-del';del.textContent='🗑️';del.setAttribute('aria-label','Hapus kebiasaan');
    del.addEventListener('click',function(){
      if(confirm('Hapus kebiasaan "'+h.name+'"?')){state.habits=state.habits.filter(function(x){return x.id!==h.id;});save();renderHabits();renderScore();}
    });
    top.appendChild(em);top.appendChild(nm);top.appendChild(del);card.appendChild(top);
    var dots=document.createElement('div');dots.className='h-dots';
    days.forEach(function(d){
      var dk=todayKey(d);
      var dot=document.createElement('button');
      dot.className='h-dot'+(h.hist[dk]?' on':'')+(dk===tk?' today':'');
      dot.textContent=DAY_SHORT[d.getDay()].charAt(0);
      dot.title=DAY_NAMES[d.getDay()]+' '+d.getDate()+(h.hist[dk]?' · beres ✓':'');
      dot.addEventListener('click',function(){toggleHabitDay(h,dk,dk===tk);});
      dots.appendChild(dot);
    });
    card.appendChild(dots);
    var tb=document.createElement('button');
    var doneToday=!!h.hist[tk];
    tb.className='h-today-btn'+(doneToday?' is-done':'');
    tb.textContent=doneToday?'✔ Hari ini beres!':'Tandai Beres Hari Ini';
    tb.addEventListener('click',function(){toggleHabitDay(h,tk,true);});
    card.appendChild(tb);grid.appendChild(card);
  });
  var adder=document.createElement('div');adder.className='card add-habit';
  var lab=document.createElement('p');lab.style.fontWeight='800';lab.style.fontSize='.9rem';lab.textContent='➕ Kebiasaan baru:';
  var inp=document.createElement('input');inp.type='text';inp.maxLength=30;inp.placeholder='misal: Tilawah 1 halaman';
  var er=document.createElement('div');er.className='emoji-row';
  HABIT_EMOJIS.filter(Boolean).forEach(function(e){
    var b=document.createElement('button');b.textContent=e;b.className=(e===HABIT_PICK)?'sel':'';b.type='button';
    b.addEventListener('click',function(){HABIT_PICK=e;er.querySelectorAll('button').forEach(function(x){x.classList.toggle('sel',x.textContent===e);});});
    er.appendChild(b);
  });
  var ab=document.createElement('button');ab.className='btn leafy small';ab.textContent='Tambah Kebiasaan';
  ab.addEventListener('click',function(){addHabit(inp.value);});
  inp.addEventListener('keydown',function(ev){if(ev.key==='Enter')addHabit(inp.value);});
  adder.appendChild(lab);adder.appendChild(inp);adder.appendChild(er);adder.appendChild(ab);
  grid.appendChild(adder);
}
function addHabit(name){
  name=(name||'').trim();
  if(!name){toast('Isi dulu nama kebiasaannya ✍️');return;}
  state.habits.push({id:Date.now()+''+Math.floor(Math.random()*999),name:name,emoji:HABIT_PICK,hist:{}});
  save();renderHabits();renderScore();toast('Kebiasaan baru ditanam! 🌱');
}
function toggleHabitDay(h,dk,isToday){
  if(h.hist[dk]){delete h.hist[dk];save();renderHabits();return;}
  h.hist[dk]=true;save();
  if(isToday){chime();burst(28);touchStreak();addXP(10,'Habit "'+h.name+'" beres! 💪');renderHistory();renderReport();}
  else{renderHabits();}
}

var PLANTS=['🌱','🌿','🌸','🌺','🌻','🌷','🌹','🌳'];
function renderGarden(){
  var row=$('plantsRow');if(!row)return;row.innerHTML='';
  var PP=PLANTS.filter(Boolean);
  var count=Math.min(2+state.totals.done,10);
  for(var i=0;i<count;i++){
    var p=document.createElement('span');p.className='plant';p.textContent=PP[i%PP.length];
    p.style.animationDelay=(i*0.08)+'s';p.style.fontSize=(1.7+((state.totals.done+i)%3)*0.35)+'rem';
    row.appendChild(p);
  }
  var lvl=levelOf(state.xp);
  var gt=$('gardenTitle');if(gt)gt.textContent='Lv.'+(lvl+1)+' · '+LEVELS[lvl].name;
  var gs=$('gardenSub');if(gs)gs.textContent=GARDEN_SUBS[lvl];
  var gd=$('gDone');if(gd)gd.textContent=state.totals.done;
  var gf=$('gFocus');if(gf)gf.textContent=state.totals.focusMin;
  var gst=$('gStreak');if(gst)gst.textContent=state.streak.count;
}

var WHEEL_OPTS=[
  {e:'💧',t:'Minum segelas air',c:'#5a3a45'},
  {e:'💪',t:'Push-up / squat 5 kali',c:'#b76e79'},
  {e:'🧹',t:'Rapikan meja 2 menit',c:'#e5c786'},
  {e:'✍️',t:'Tulis 3 hal yang kamu syukuri',c:'#8f4f5b'},
  {e:'🧘',t:'Stretching leher & bahu 1 menit',c:'#d4a5a5'},
  {e:'📖',t:'Baca 1 halaman buku',c:'#c9a35c'},
  {e:'💌',t:'Kirim pesan semangat ke 1 teman',c:'#a05c68'},
  {e:'🌬️',t:'Napas 4-7-8 tiga putaran',c:'#e8c4c8'}
];
var wheelAngle=0,spinning=false;
function buildWheel(){
  var w=$('wheel');if(!w)return;
  var grad=WHEEL_OPTS.map(function(o,i){return o.c+' '+(i*12.5)+'% '+((i+1)*12.5)+'%';}).join(',');
  w.style.background='conic-gradient('+grad+')';
  WHEEL_OPTS.forEach(function(o,i){
    var l=document.createElement('span');l.className='wlabel';l.textContent=o.e;
    var a=i*45+22.5;l.style.transform='rotate('+a+'deg) translateY(-88px) rotate(-'+a+'deg)';
    w.appendChild(l);
  });
}
function spinWheel(){
  if(spinning)return;spinning=true;
  var sb=$('spinBtn');if(sb)sb.disabled=true;
  var res=$('wheelResult');if(res)res.classList.remove('show');
  wheelAngle+=1800+Math.random()*720;
  var w=$('wheel');if(w)w.style.transform='rotate('+wheelAngle+'deg)';
  chime();
  setTimeout(function(){
    var norm=((wheelAngle%360)+360)%360;
    var idx=Math.floor((((360-norm)%360))/45)%8;
    var o=WHEEL_OPTS[idx];
    if(res){
      res.innerHTML='';
      var big=document.createElement('div');big.style.fontSize='1.05rem';big.textContent=o.e+' '+o.t+'!';
      var sm=document.createElement('small');sm.textContent='Kerjakan sekarang, maksimal 2 menit ⏱️';
      var btn=document.createElement('button');btn.className='btn hot small';btn.style.marginTop='10px';btn.textContent='✅ Jadikan tugas';
      btn.addEventListener('click',function(){
        if(addTask(o.e+' '+o.t,false)){toast('Misi roda masuk ke papan! Gas! 🚀');
          var el=document.getElementById('tugas');if(el)el.scrollIntoView({behavior:'smooth'});}
      });
      res.appendChild(big);res.appendChild(sm);res.appendChild(btn);res.classList.add('show');
    }
    burst(50);spinning=false;if(sb)sb.disabled=false;
  },3950);
}

var QUOTES=[
  {q:'"Mulai aja dulu. Sempurnanya sambil jalan."',b:'MANTRA NYALA'},
  {q:'"Kamu nggak perlu hebat buat mulai, tapi perlu mulai buat jadi hebat."',b:'ZIG ZIGLAR'},
  {q:'"Sedikit demi sedikit, lama-lama jadi bukit."',b:'PERIBAHASA INDONESIA'},
  {q:'"Disiplin adalah memilih antara yang kamu mau sekarang dan yang kamu mau paling banyak."',b:'ABRAHAM LINCOLN'},
  {q:'"Rahasia untuk maju adalah memulai."',b:'MARK TWAIN'},
  {q:'"Hidup itu seperti bersepeda. Untuk menjaga keseimbangan, kamu harus terus bergerak."',b:'ALBERT EINSTEIN'},
  {q:'"Perjalanan seribu mil dimulai dari satu langkah."',b:'LAO TZU'},
  {q:'"Fokus pada progres, bukan kesempurnaan."',b:'BILL PHILLIPS'},
  {q:'"Mager itu wajar. Menyerah itu pilihan — dan kamu nggak harus milih itu."',b:'TIM NYALA'},
  {q:'"Orang produktif bukan yang selalu semangat, tapi yang tetap jalan walau nggak mood."',b:'TIM NYALA'},
  {q:'"Yang berat itu bukan pekerjaannya, tapi memulainya."',b:'TIM NYALA'}
];
var lastQuote=-1;
function shuffleQuote(){
  var i;do{i=Math.floor(Math.random()*QUOTES.length);}while(i===lastQuote&&QUOTES.length>1);
  lastQuote=i;
  var qt=$('quoteText'),qb=$('quoteBy');
  if(qt&&qb){
    qt.classList.add('faded');qb.classList.add('faded');
    setTimeout(function(){qt.textContent=QUOTES[i].q;qb.textContent='— '+QUOTES[i].b;
      qt.classList.remove('faded');qb.classList.remove('faded');renderReport();},300);
  }
}
/* === TAHAP 8B: REVEAL ANIMASI-AMAN (observer + fix; keterlihatan dijamin CSS) === */
function initReveal(){
  var els=document.querySelectorAll('.reveal');
  function mark(el){el.classList.add('in');}
  function fixMissed(){
    var vh=window.innerHeight||document.documentElement.clientHeight;
    document.querySelectorAll('.reveal:not(.in)').forEach(function(el){
      var r=el.getBoundingClientRect();
      if(r.top<vh*0.92&&r.bottom>0)mark(el);
    });
  }
  if('IntersectionObserver' in window){
    var obs=new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting){mark(en.target);obs.unobserve(en.target);}
      });
    },{threshold:0.08,rootMargin:'0px 0px -6% 0px'});
    els.forEach(function(e){obs.observe(e);});
    window.addEventListener('scroll',fixMissed,{passive:true});
    window.addEventListener('resize',fixMissed,{passive:true});
  }else{
    els.forEach(mark);
  }
  requestAnimationFrame(fixMissed);
  setTimeout(fixMissed,300);
  setTimeout(fixMissed,1200);
  window.addEventListener('load',fixMissed);
}
/* === END TAHAP 8B === */
function renderGreeting(){
  var d=new Date(),h=d.getHours(),k='';
  if(h>=4&&h<10)k='SELAMAT PAGI ☀️';else if(h>=10&&h<15)k='SELAMAT SIANG 🌤️';
  else if(h>=15&&h<18)k='SELAMAT SORE 🌇';else k='SELAMAT MALAM 🌙';
  var kick=$('kicker');if(kick)kick.textContent=k;
  var msgs=['Matahari udah start duluan. Yuk mulai pelan-pelan 🌅','Energi masih ada — gas tipis-tipis aja ☀️',
    'Sore gini enak buat beresin satu hal kecil 🍵','Malam bukan alasan mager. Satu langkah kecil cukup 🌙'];
  var idx=h>=4&&h<10?0:(h>=10&&h<15?1:(h>=15&&h<18?2:3));
  var dm=$('dayMsg');if(dm)dm.textContent=msgs[idx];
  var dc=$('dateChip');if(dc)dc.textContent=DAY_NAMES[d.getDay()]+', '+d.getDate()+' '+MON_SHORT[d.getMonth()];
  var nc=$('nameChip');if(nc)nc.textContent=state.name||defaultName();
}

/* === TAHAP 1B: SAFE RESTORE (REPLACES doRestore) === */
function safeRestoreBackup(file) {
  if (!file) return showToastSafe("Pilih file dulu ya.");
  if (file.size > 5 * 1024 * 1024) {
    return showToastSafe("❌ File terlalu besar (maks 5MB).");
  }
  var r = new FileReader();
  r.onload = function() {
    try {
      var o = JSON.parse(r.result);
      if (!o || o.app !== 'NYALA' || !o.data) {
        throw new Error("File cadangan tidak valid (bukan format NYALA).");
      }
      if (!confirm('Pulihkan data dari cadangan ' + (o.date ? new Date(o.date).toLocaleDateString('id-ID') : '') + '? Data saat ini akan ditimpa.')) return;
      
      /* Sanitasi konten sebelum apply */
      var data = o.data;
      Object.keys(data).forEach(function(k) {
        try {
          var parsed = JSON.parse(data[k]);
          if (parsed && typeof parsed === 'object') {
            /* Sanitasi tasks */
            if (parsed.tasks && typeof parsed.tasks === 'object') {
              Object.keys(parsed.tasks).forEach(function(dk) {
                if (parsed.tasks[dk] && Array.isArray(parsed.tasks[dk].items)) {
                  parsed.tasks[dk].items = parsed.tasks[dk].items.map(function(t) {
                    return Object.assign({}, t, {
                      text: sanitizeText(String(t.text || '').slice(0, 200)),
                      done: Boolean(t.done),
                      pri: Boolean(t.pri)
                    });
                  }).filter(function(t) { return t.text && t.text.trim().length > 0; });
                }
              });
            }
            /* Sanitasi habits */
            if (Array.isArray(parsed.habits)) {
              parsed.habits = parsed.habits.map(function(h) {
                return Object.assign({}, h, {
                  name: sanitizeText(String(h.name || '').slice(0, 100)),
                  emoji: String(h.emoji || '💧').slice(0, 10)
                });
              }).filter(function(h) { return h.name && h.name.trim().length > 0; });
            }
            /* Sanitasi nama user */
            if (typeof parsed.name === 'string') {
              parsed.name = sanitizeText(parsed.name.slice(0, 50));
            }
            data[k] = JSON.stringify(parsed);
          }
        } catch(e) { /* skip key yang tidak bisa diparse */ }
      });
      
      Object.keys(data).forEach(function(k) { localStorage.setItem(k, data[k]); });
      showToastSafe('✅ Data berhasil dipulihkan dengan aman! Memuat ulang…');
      setTimeout(function() { location.reload(); }, 900);
    } catch(e) {
      console.error("Restore Error:", e);
      showToastSafe('❌ Gagal memulihkan: ' + e.message);
    }
  };
  r.onerror = function() { showToastSafe('❌ Gagal membaca file.'); };
  r.readAsText(file);
}
/* === END TAHAP 1B === */

function doBackup(){
  try{
    var keys=['nyala_v1','nyala_quran_cache_v1','nyala_dzikir_pp_v1'];
    var out={app:'NYALA',version:1,date:new Date().toISOString(),data:{}};
    keys.forEach(function(k){var v=localStorage.getItem(k);if(v)out.data[k]=v;});
    var blob=new Blob([JSON.stringify(out,null,2)],{type:'application/json'});
    var a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download='nyala-backup-'+todayKey()+'.json';
    document.body.appendChild(a);a.click();document.body.removeChild(a);
    setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
    localStorage.setItem('nyala_last_backup',String(Date.now()));
    toast('Cadangan terunduh! Simpan file-nya di tempat aman 💾');
  }catch(e){toast('Gagal membuat cadangan 😔');}
}
function maybeReminder(){
  try{
    var lb=parseInt(localStorage.getItem('nyala_last_backup')||'0',10);
    var hasData=(state.xp>0||state.totals.done>0||state.habits.length>0);
    if(hasData&&(Date.now()-lb)>7*86400000){
      setTimeout(function(){toast('💾 Tips: cadangkan datamu lewat tombol di bawah halaman ya.');},2500);
    }
  }catch(e){}
}
function showWelcome(){
  var ov=$('welcomeOverlay');if(!ov)return;
  ov.style.display='flex';
  var inp=$('welcomeName');
  function done(skip){
    try{localStorage.setItem('nyala_welcomed','1');}catch(e){}
    ov.style.display='none';
    if(!skip){
      var n=((inp&&inp.value)||'').trim();
      if(n){state.name=n.slice(0,20);save();renderGreeting();toast('Halo, '+state.name+'! Ayo nyalakan harimu ✨');}
    }
    if(!state.name){state.name=defaultName();save();renderGreeting();}
  }
  var bs=$('welcomeSave');if(bs)bs.onclick=function(){done(false);};
  var bk=$('welcomeSkip');if(bk)bk.onclick=function(){done(true);};
  if(inp)inp.onkeydown=function(e){if(e.key==='Enter')done(false);};
}
function bind(){
  document.querySelectorAll('#moodRow .mood').forEach(function(b){b.addEventListener('click',function(){pickMood(parseInt(b.dataset.i,10));});});
  var ti=$('taskInput'),addBtn=$('addTaskBtn');
  if(addBtn)addBtn.addEventListener('click',function(){if(addTask(ti?ti.value:'',false)&&ti){ti.value='';ti.focus();}});
  if(ti)ti.addEventListener('keydown',function(e){if(e.key==='Enter'&&addTask(ti.value,false))ti.value='';});
  var priBtn=$('priBtn');
  if(priBtn)priBtn.addEventListener('click',function(){if(ti&&ti.value.trim()){if(addTask(ti.value,true))ti.value='';}else{toast('Tulis tugasnya dulu, lalu tandai ⭐');}});
  var sugBox=$('suggests');
  if(sugBox){SUGGESTIONS.forEach(function(s){
    var b=document.createElement('button');b.className='sug';b.textContent=s;
    b.addEventListener('click',function(){var plain=s.replace(/^[^\s]+\s/,'');if(addTask(plain,false))toast('Ditambahkan! Sekarang gas kerjakan 🚀');});
    sugBox.appendChild(b);
  });}
  var st=$('startBtn');if(st)st.addEventListener('click',startTimer);
  var rt=$('resetTimerBtn');if(rt)rt.addEventListener('click',function(){setMode(tMode==='custom'?'fokus':tMode);toast('Timer diulang ↺');});
  document.querySelectorAll('.mode-chip').forEach(function(b){b.addEventListener('click',function(){setMode(b.dataset.mode);});});
  var cv=$('customVal');
  function renderCustomVal(){if(cv)cv.textContent=customMin;}
  var mm2=$('minMinus');
  if(mm2)mm2.addEventListener('click',function(){customMin=Math.max(1,customMin-1);renderCustomVal();});
  var pp3=$('minPlus');
  if(pp3)pp3.addEventListener('click',function(){customMin=Math.min(180,customMin+1);renderCustomVal();});
  if(cv)cv.addEventListener('click',function(){
    var v=prompt('Berapa menit? (1–180, bebas — mis. 23)',String(customMin));
    if(v===null)return;var n=parseInt(v,10);if(isNaN(n))return;
    customMin=Math.min(180,Math.max(1,n));renderCustomVal();
    toast('Angka diset: '+customMin+' menit — tap "Pakai" untuk mulai ⏱️');
  });
  var uc=$('useCustom');
  if(uc)uc.addEventListener('click',function(){setCustomMode(customMin);toast('⏱️ Timer custom '+customMin+' menit siap. Gas!');});
  renderCustomVal();
  var sel=$('citySelect');
  if(sel){
    var g=document.createElement('option');g.value='__gps';g.textContent='📍 Otomatis (GPS saya)';sel.appendChild(g);
    var grpID=document.createElement('optgroup');grpID.label='Indonesia';
    var grpINT=document.createElement('optgroup');grpINT.label='Internasional';
    CITIES.forEach(function(c){
      var o=document.createElement('option');o.value=c.n;o.textContent=(c.tz==null&&c.cc)?(c.n+' · '+c.cc):c.n;
      (c.tz==null?grpINT:grpID).appendChild(o);
    });
    sel.appendChild(grpID);sel.appendChild(grpINT);
    /* === TAHAP 4: KOTAK PENCARIAN KOTA (ADDED) === */
    var searchWrap=document.createElement('div');
    searchWrap.style.cssText='display:flex;gap:6px;margin-bottom:6px';
    var sin=document.createElement('input');
    sin.type='text';sin.maxLength=40;
    sin.placeholder=(langNow()==='en')?'🔍 Search city…':'🔍 Cari kota…';
    sin.style.cssText='flex:1;border:1px solid var(--line-strong);border-radius:10px;padding:8px 10px;font-weight:600;font-size:.8rem;background:rgba(0,0,0,.3);color:var(--ink)';
    sin.addEventListener('input',function(){
      var q=sin.value.toLowerCase();
      Array.prototype.forEach.call(sel.querySelectorAll('option'),function(o){
        if(!o.value||o.value==='__gps')return;
        o.style.display=(!q||o.textContent.toLowerCase().indexOf(q)>-1)?'':'none';
      });
      Array.prototype.forEach.call(sel.querySelectorAll('optgroup'),function(g){
        var vis=Array.prototype.some.call(g.querySelectorAll('option'),function(o){return o.style.display!=='none';});
        g.style.display=vis?'':'none';
      });
    });
    searchWrap.appendChild(sin);
    sel.parentNode.insertBefore(searchWrap,sel);
    /* === END TAHAP 4: KOTAK PENCARIAN KOTA === */
    sel.value=(state.settings.mode==='gps')?'__gps':(state.settings.city||'Jakarta');
    sel.addEventListener('change',function(){
      if(sel.value==='__gps'){
        if(!navigator.geolocation){toast('GPS tidak didukung browser ini 😔');return;}
        toast('Mendeteksi lokasimu… 📍');
        navigator.geolocation.getCurrentPosition(function(pos){
          state.settings.mode='gps';
          state.settings.lat=pos.coords.latitude.toFixed(4);
          state.settings.lon=pos.coords.longitude.toFixed(4);
          save();computePrayers();syncMethodUI();toast('Lokasi terdeteksi! Jadwal & metode disesuaikan 📍');
        },function(){
          toast('GPS ditolak — pilih kota manual ya 🙏');
          sel.value=(state.settings.mode==='gps')?'__gps':(state.settings.city||'Jakarta');
        },{timeout:12000,maximumAge:300000});
      }else{
        state.settings.mode='city';state.settings.city=sel.value;save();computePrayers();syncMethodUI();
      }
    });
    var row=sel.parentNode;
    var ms=document.createElement('select');ms.className='city-select';ms.id='methodSel';ms.setAttribute('aria-label','Metode perhitungan');
    var mo=document.createElement('option');mo.value='';mo.textContent='🌐 Auto (dari lokasiku)';ms.appendChild(mo);
    Object.keys(METHODS).forEach(function(k){var o=document.createElement('option');o.value=k;o.textContent=METHODS[k].label;ms.appendChild(o);});
    ms.value=state.settings.method||'';
    ms.addEventListener('change',function(){state.settings.method=ms.value;save();computePrayers();});
    var ds=document.createElement('select');ds.className='city-select';ds.id='madhabSel';ds.setAttribute('aria-label','Mazhab Ashr');
    var d0=document.createElement('option');d0.value='';d0.textContent='🌐 Auto (dari lokasiku)';ds.appendChild(d0);
    var dj=document.createElement('option');dj.value='shafii';dj.textContent='Jumhur (Syafi‘i/Maliki/Hanbali)';ds.appendChild(dj);
    var dh=document.createElement('option');dh.value='hanafi';dh.textContent='Hanafi';ds.appendChild(dh);
    ds.value=state.settings.madhab||'';
    ds.addEventListener('change',function(){state.settings.madhab=ds.value;save();computePrayers();});
    if(row){row.appendChild(ms);row.appendChild(ds);}
    window.syncMethodUI=function(){var m=$('methodSel'),d=$('madhabSel');if(m)m.value=state.settings.method||'';if(d)d.value=state.settings.madhab||'';};
  }
  var rbt=$('retryBtn');
  if(rbt)rbt.addEventListener('click',function(){computePrayers();syncMethodUI();toast('Jadwal & metode dihitung ulang ✅');});
  var ob=$('offsetBtn');
  if(ob)ob.addEventListener('click',function(){
    var v=prompt('Koreksi jadwal adzan (menit). Contoh: -2 atau 3',String((state.settings.offset)||0));
    if(v===null)return;var n=parseInt(v,10);if(isNaN(n))n=0;
    state.settings.offset=n;save();renderPrayers();updatePrayerCountdown();
  });
  var adb=$('adhanBtn');
  if(adb)adb.addEventListener('click',function(){
    if(!prayerTimes)computePrayers();
    var np=nextPrayer();if(!np)return;
    var secs=Math.floor((np.date-new Date())/1000);
    if(secs<120){toast('Adzan '+np.label+' sebentar lagi — siap-siap sholat 🕌');return;}
    setCustomTimerAdhan(secs,np.label);
    var el=document.getElementById('fokus');if(el)el.scrollIntoView({behavior:'smooth'});
    toast('🕌 Timer diset sampai adzan '+np.label+'. Gas!');
  });
  function setCustomTimerAdhan(secs,label){
    stopTimer();tMode='adhan';customLabel=label;tTotal=secs;tRemain=secs;
    document.querySelectorAll('.mode-chip').forEach(function(b){b.classList.remove('on');});
    var cr=$('customRow');if(cr)cr.classList.remove('on');
    var sb=$('startBtn');if(sb)sb.textContent='▶ Mulai';renderTimer();
  }
  var tb=$('tasbihBtn');if(tb)tb.addEventListener('click',tapTasbih);
  document.querySelectorAll('.syukur-in').forEach(function(inp){
    inp.addEventListener('input',function(){saveSyukur(inp);});
  });
  var db=$('downloadBtn');if(db)db.addEventListener('click',downloadReport);
  var shb=$('shareBtn');if(shb)shb.addEventListener('click',shareReport);
  var sp1=$('spinBtn'),sp2=$('spinBtn2');
  if(sp1)sp1.addEventListener('click',spinWheel);
  if(sp2)sp2.addEventListener('click',spinWheel);
  var sq=$('shuffleQuote');if(sq)sq.addEventListener('click',function(){shuffleQuote();chime();});
  var qa1=$('qaGas');if(qa1)qa1.addEventListener('click',function(){
    setMode('kilat');startTimer();
    var el=document.getElementById('fokus');if(el)el.scrollIntoView({behavior:'smooth'});
    toast('⚡ Mode kilat nyala! 2 menit aja, janji.');
  });
  var qa2=$('qaRoda');if(qa2)qa2.addEventListener('click',function(){var el=document.getElementById('roda');if(el)el.scrollIntoView({behavior:'smooth'});});
  var qa3=$('qaKebun');if(qa3)qa3.addEventListener('click',function(){var el=document.getElementById('kebun');if(el)el.scrollIntoView({behavior:'smooth'});});
  var nc=$('nameChip');
  function editName(){
    var n=prompt('Siapa nama panggilanmu? 😊',state.name||'');
    if(n&&n.trim()){state.name=n.trim().slice(0,20);save();renderGreeting();toast('Siap, '+state.name+'! Kita nyala bareng 🔥');}
  }
  if(nc){nc.addEventListener('click',editName);nc.addEventListener('keydown',function(e){if(e.key==='Enter')editName();});}
  var bk=$('backupBtn');if(bk)bk.addEventListener('click',doBackup);
  var rs=$('restoreBtn');if(rs)rs.addEventListener('click',function(){var fi=$('restoreFile');if(fi)fi.click();});
  var rf=$('restoreFile');
  if(rf)rf.addEventListener('change',function(){
    if(rf.files&&rf.files[0]) safeRestoreBackup(rf.files[0]); /* TAHAP 1B: pakai safeRestoreBackup */
    rf.value='';
  });
  var rb=$('resetBtn');
  if(rb)rb.addEventListener('click',function(){
    if(confirm('Yakin mau menghapus SEMUA data NYALA di perangkat ini?')){
      if(confirm('Beneran yakin? Streak dan XP-mu akan hilang 😢')){
        try{localStorage.removeItem(KEY);}catch(e){}location.reload();
      }
    }
  });

    /* === TAHAP 1C: ANALYTICS SHARE HANDLER (ADDED) === */
  var btnShare = $('btnShareStats');
  if (btnShare) {
    btnShare.addEventListener('click', async function() {
      var statusDiv = $('shareStatus');
      if (btnShare.disabled) return;
      btnShare.disabled = true;
      var originalText = btnShare.textContent;
      btnShare.textContent = (langNow()==='en')?'Sending…':'Mengirim…';
      try {
        var statsRaw = localStorage.getItem('nyala_usage_stats_v1') || '{}';
        var stats = JSON.parse(statsRaw);
        var lang = localStorage.getItem('nyala_lang') || 'id';
        var payload = {
          visits: stats.visits || [],
          features: stats.features || {},
          lang: lang,
          version: '1.1.0',
          sharedAt: Date.now()
        };
        var res = await fetch('https://muslimahwfh.id/analytics-nyala/upload.php', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        if (statusDiv) {
          statusDiv.style.display = 'block';
          statusDiv.textContent = (langNow()==='en')?'✅ Thank you! Your anonymous contribution means a lot 🤍':'✅ Terima kasih! Kontribusi anonimmu sangat berarti 🤍';
        }
        btnShare.textContent = (langNow()==='en')?'Shared ✓':'Sudah Dibagikan ✓';
        btnShare.style.opacity = '.6';
      } catch(e) {
        var detail = (e && e.message) ? e.message : 'network';
        console.error('Share failed:', e);
        if (statusDiv) {
          statusDiv.style.display = 'block';
          statusDiv.textContent = (langNow()==='en')?('❌ Failed to send ('+detail+'). Try again later.'):('❌ Gagal mengirim ('+detail+'). Coba lagi nanti ya.');
        }
        btnShare.disabled = false;
        btnShare.textContent = originalText;
      }
    });
  }
  /* === END TAHAP 1C === */
  bindDayOverlay();
  document.addEventListener('pointerdown',function(){try{if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}},{once:true});
}
function init(){
  sizeCanvas();ensureToday();checkConsistency();
  if(!state.name&&!localStorage.getItem('nyala_welcomed')){
    setTimeout(function(){showWelcome();},600);
  }
  if(localStorage.getItem('nyala_welcomed')&&!state.name){state.name=defaultName();save();}
  renderGreeting();renderHijri();computePrayers();renderTasbih();renderSyukur();
  updateClock();
  renderTasks();renderScore();renderHistory();renderTimer();renderTomatoes();restoreTimer();
  renderHabits();renderGarden();buildWheel();renderReport();
  lastQuote=Math.floor(Math.random()*QUOTES.length);
  var qt=$('quoteText'),qb=$('quoteBy');
  if(qt)qt.textContent=QUOTES[lastQuote].q;
  if(qb)qb.textContent='— '+QUOTES[lastQuote].b;
  if(state.today.mood>=0){
    var btns=document.querySelectorAll('#moodRow .mood');
    btns.forEach(function(b,bi){b.classList.toggle('picked',bi===state.today.mood);});
    var m=MOOD_META[state.today.mood];
    var bf=$('batFill');if(bf)bf.style.width=m.pct+'%';
    var bt=$('batTxt');if(bt)bt.textContent=m.pct+'% · '+m.label;
    if(state.today.hype){var hb=$('hypeBubble');if(hb){hb.textContent='💬 '+state.today.hype;hb.classList.add('show');}}
  }
  bind();initReveal();maybeReminder();
  window.__nyalaBooted=true;
  document.addEventListener('change',function(e){
    if(e.target&&e.target.id==='nyalaLangSel')setTimeout(function(){
      if(state.name==='Kawan'||state.name==='Friend'){state.name=defaultName();save();}
      renderGreeting();
      paintLangLeftovers();
    },0);
  },true);
  window.addEventListener('storage',function(e){if(e.key==='nyala_lang')paintLangLeftovers();});
  document.addEventListener('DOMContentLoaded',paintLangLeftovers);
  setTimeout(paintLangLeftovers,400);
}
document.addEventListener('visibilitychange',function(){
  if(!document.hidden&&tRunning){tickTimer();}
});
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',init);}else{init();}
})();
/* === TAHAP 14: ASMAUL HUSNA FULL CARDS GRID === */
(function(){
'use strict';
var LS_ASMA='nyala_asma_v2',LS_LANG='nyala_lang';
var asmaData=null,asmaLoaded=false;

function loadAsma(cb){
  if(asmaLoaded&&asmaData){cb(asmaData);return;}
  try{
    var cached=localStorage.getItem(LS_ASMA);
    if(cached){
      var p=JSON.parse(cached);
      if(p&&p.list&&p.list.length===99){asmaData=p.list;asmaLoaded=true;cb(asmaData);return;}
    }
  }catch(e){}
  fetch('nyala-asma.json')
    .then(function(r){if(!r.ok)throw Error('net');return r.json();})
    .then(function(d){
      asmaData=(d&&d.list)||[];
      try{localStorage.setItem(LS_ASMA,JSON.stringify({list:asmaData}));}catch(e){}
      asmaLoaded=true;cb(asmaData);
    })
    .catch(function(err){console.warn('[NYALA] Asma fetch fail:',err.message);cb([]);});
}

function renderAsmaCards(container,list,lang){
  if(!container||!list||!list.length)return;
  container.innerHTML='';
  var frag=document.createDocumentFragment();
  list.forEach(function(a){
    var card=document.createElement('div');
    card.className='asma-card reveal in'; // class 'reveal in' = Tahap 8 logic
    card.setAttribute('data-no',a.no);
    card.innerHTML=''
      +'<div class="asma-card-top">'
        +'<span class="asma-num">'+a.no+'</span>'
        +'<span class="asma-lat">'+a.lat+'</span>'
      +'</div>'
      +'<div class="asma-arabic">'+a.ar+'</div>'
      +'<div class="asma-arti">'+(lang==='en'?a.en_arti:a.id_arti)+'</div>'
      +'<div class="asma-konteks">'+(lang==='en'?a.konteks_en:a.konteks_id)+'</div>';
    frag.appendChild(card);
  });
  container.appendChild(frag);
}

function mountAsmaSection(){
  // Buat section baru di DOM setelah Section Tasks (atau posisi manapun)
  var sec=document.createElement('section');
  sec.id='asmaHusnaSection';
  sec.className='container-fluid py-3 px-3';
  sec.innerHTML=''
    +'<div class="sec-head"><span class="badge pink">ASMAUL HUSNA</span><h2>99 Nama Indah Allah</h2></div>'
    +'<input type="text" id="asmaSearch" placeholder="Cari nama/arti..." style="width:100%;padding:10px;margin-bottom:15px;border-radius:10px;background:#1e181a;color:#f2e4e6;border:1px solid rgba(212,165,165,.3);font-size:.9rem;">'
    +'<div id="asmaGrid" class="asma-grid"></div>';
  
  // Sisipkan setelah elemen tertentu (misal #taskList parent)
  var anchor=document.getElementById('kebun')||document.querySelector('.card.habit-card')||document.body.lastElementChild;
  if(anchor&&anchor.parentNode){
    anchor.parentNode.insertBefore(sec,anchor.nextSibling);
  }else{
    document.body.appendChild(sec);
  }

  loadAsma(function(list){
    var lang=(typeof langNow==='function')?langNow():'id';
    var grid=document.getElementById('asmaGrid');
    renderAsmaCards(grid,list,lang);

    // Search filter
    var searchInput=document.getElementById('asmaSearch');
    if(searchInput){
      searchInput.addEventListener('input',function(){
        var q=this.value.toLowerCase().trim();
        var filtered=list.filter(function(a){
          return !q||a.lat.toLowerCase().includes(q)||(a.id_arti||'').toLowerCase().includes(q)||(a.en_arti||'').toLowerCase().includes(q);
        });
        renderAsmaCards(grid,filtered,lang);
      });
    }

    // Hook language change
    window.addEventListener('storage',function(e){
      if(e.key===LS_LANG){
        var nl=(typeof langNow==='function')?langNow():'id';
        renderAsmaCards(document.getElementById('asmaGrid'),list,nl);
      }
    });
    document.addEventListener('change',function(e){
      if(e.target&&e.target.id==='nyalaLangSel'){
        setTimeout(function(){
          var nl=(typeof langNow==='function')?langNow():'id';
          renderAsmaCards(document.getElementById('asmaGrid'),list,nl);
        },0);
      }
    });
  });
}

// Auto-mount setelah init utama selesai
window.addEventListener('load',function(){setTimeout(mountAsmaSection,800);});
})();
/* === END TAHAP 14 === */
