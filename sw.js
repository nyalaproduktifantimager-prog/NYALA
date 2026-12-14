/* sw.js — NYALA service worker v1.4.2
   Perubahan vs v1.4.1:
   + AUDIO_CACHE terpisah untuk murottal CDN (islam.network, mp3quran, everyayah, equran)
   + Dukungan Range request (HTTP 206) agar seek bekerja saat offline
   + Audio CDN ditangani SEBELUM cek origin/range agar tidak terskip
   (semua handler shell/JSON/icon/navigate/notification TIDAK diubah) */

var VERSION = 'nyala-v1.4.2';
var AUDIO_CACHE = 'nyala-audio-v1';

var SHELL = [
  "./",
  "./index.html",
  "./app.js",
  "./styles.css",
  "./nyala-announce.js",
  "./announce.json",
  "./changelog.json"
  /* Tambahkan file lain sesuai kebutuhan precache shell */
];

/* ---------- INSTALL / ACTIVATE (tidak berubah, hanya AUDIO_CACHE dilindungi dari penghapusan) ---------- */
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(VERSION).then(function(c){
    return Promise.all(SHELL.map(function(u){
      return c.add(new Request(u,{cache:"reload"})).catch(function(){return null;});
    }));
  }).then(function(){return self.skipWaiting();}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.map(function(k){
      /* Jangan hapus cache shell aktif DAN cache audio (hidup lintas versi) */
      if(k===VERSION||k===AUDIO_CACHE)return null;
      if(k.indexOf("nyala-")===0)return caches.delete(k);
      return null;
    }));
  }).then(function(){return self.clients.claim();}));
});

/* ---------- MESSAGE (tidak berubah) ---------- */
self.addEventListener("message",function(e){
  if(e.data&&e.data.type==="SKIP_WAITING")self.skipWaiting();
  if(e.data&&e.data.type==="SHOW_NOTIFICATION"){
    self.registration.showNotification(e.data.title||"NYALA",{
      body:e.data.body||"",icon:"icon.png",badge:"icon.png",tag:e.data.tag||"nyala"
    });
  }
});
self.addEventListener("notificationclick",function(e){
  e.notification.close();
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(function(cs){
    for(var i=0;i<cs.length;i++){if("focus" in cs[i])return cs[i].focus();}
    if(clients.openWindow)return clients.openWindow("./");
  }));
});

/* ---------- HELPERS (asli, tidak berubah) ---------- */
function isManifest(u){return u.pathname.endsWith("manifest.webmanifest");}
function isIcon(u){return /\.(png|jpg|jpeg|webp|ico|svg)$/i.test(u.pathname);}
function isMedia(u){return /\.(mp3|ogg|m4a|wav|opus)$/i.test(u.pathname);}
function isData(u){return /\.json$/i.test(u.pathname)&&!isManifest(u);}
function keep(req,r){
  if(r&&r.ok&&!r.redirected){
    var cp=r.clone();
    caches.open(VERSION).then(function(c){c.put(req,cp);}).catch(function(){});
  }
  return r;
}

/* ---------- TAMBAHAN BARU: deteksi & pelayanan audio murottal CDN ---------- */
function isAudioCDN(u){
  var h=u.hostname||'';
  return (
    /cdn\.islamic\.network$/.test(h)||
    /mp3quran\.net$/.test(h)||
    /everyayah\.com$/.test(h)||
    /cdn\.equran\.id$/.test(h)
  );
}
function serveAudio(req){
  /* Strategi: cache-first, simpan hasil network ke cache, dukung Range request
     (HTTP 206) untuk seek saat offline. Key cache = URL tanpa fragment/query. */
  var key=(req.url.split("?")[0]).split("#")[0];
  return caches.open(AUDIO_CACHE).then(function(cache){
    return cache.match(key).then(function(cached){
      if(cached)return deliverCached(cached,req);
      return fetch(req,{mode:"cors"}).then(function(netRes){
        if(!netRes||!netRes.ok){
          /* Fallback: jika fetch gagal dan ada cache parsial, pakai cache */
          return cache.match(key).then(function(h){
            return h?deliverCached(h,req):netRes;
          });
        }
        var copy=netRes.clone();
        cache.put(key,copy).catch(function(){});
        return deliverCached(netRes,req);
      }).catch(function(){
        return cache.match(key).then(function(h){
          return h?deliverCached(h,req):new Response("",{status:503,statusText:"Offline"});
        });
      });
    });
  });
}
function deliverCached(resp,req){
  var range=req.headers.get("range");
  if(!range){
    /* Tidak ada Range: kirim utuh. Pastikan Accept-Ranges terpasang agar
       browser mau melakukan seek request berikutnya. */
    var h=new Headers(resp.headers);
    h.set("Accept-Ranges","bytes");
    return new Response(resp.body,{status:200,statusText:"OK",headers:h});
  }
  /* Ada Range: slice body dari cache ke ArrayBuffer, kembalikan 206. */
  return resp.arrayBuffer().then(function(buf){
    var total=buf.byteLength;
    var m=/bytes=(\d+)?-(\d+)?/.exec(range);
    var start=m&&m[1]?parseInt(m[1],10):0;
    var end=m&&m[2]?parseInt(m[2],10):total-1;
    if(isNaN(start)||start<0)start=0;
    if(isNaN(end)||end>=total)end=total-1;
    if(start>end){
      return new Response("",{status:416,statusText:"Range Not Satisfiable",
        headers:{"Content-Range":"bytes */"+total}});
    }
    var slice=buf.slice(start,end+1);
    return new Response(slice,{status:206,statusText:"Partial Content",headers:{
      "Content-Type":resp.headers.get("Content-Type")||"audio/mpeg",
      "Content-Range":"bytes "+start+"-"+end+"/"+total,
      "Content-Length":String(slice.byteLength),
      "Accept-Ranges":"bytes"
    }});
  });
}

/* ---------- FETCH (audio CDN ditangani paling dulu, sisanya tidak berubah) ---------- */
self.addEventListener("fetch",function(e){
  var req=e.request;
  if(req.method!=="GET")return;
  var url=new URL(req.url);

  /* [BARU] Audio murottal CDN: tangani sebelum cek origin & Range */
  if(isAudioCDN(url)){
    e.respondWith(serveAudio(req));
    return;
  }

  if(url.origin!==self.location.origin)return;
  if(isMedia(url))return;
  if(req.headers.has("range"))return;

  if(isManifest(url)||isIcon(url)){
    e.respondWith(fetch(req,{cache:"reload"}).then(function(r){return keep(req,r);}).catch(function(){
      return caches.match(req,{ignoreSearch:true}).then(function(h){
        return h||caches.match("icon.png").then(function(h2){return h2||Response.error();});
      });
    }));
    return;
  }
  if(isData(url)){
    e.respondWith(fetch(req,{cache:"no-store"}).then(function(r){return keep(req,r);}).catch(function(){
      return caches.match(req,{ignoreSearch:true}).then(function(h){return h||Response.error();});
    }));
    return;
  }
  if(req.mode==="navigate"){
    e.respondWith(fetch(req,{cache:"no-store"}).then(function(r){return keep(req,r);}).catch(function(){
      return caches.match(req,{ignoreSearch:true}).then(function(h){return h||caches.match("./index.html");});
    }));
    return;
  }
  e.respondWith(fetch(req,{cache:"no-store"}).then(function(r){return keep(req,r);}).catch(function(){
    return caches.match(req,{ignoreSearch:true}).then(function(h){return h||Response.error();});
  }));
});
