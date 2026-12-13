/* sw.js - NYALA service worker v125 (offline-robust: stale-while-revalidate + precache dilaporkan) */
var VERSION="nyala-v125";
var SHELL=["./","./index.html","./quran.html","./dzikir.html","./app.js","./nyala-i18n.js","./nyala-local-stats.js","./nyala-reminders.js","./nyala-empathy.js","./nyala-battery.js","./nyala-nav.js","./nyala-monthly.js","./nyala-badge.js","./nyala-feedback.js","./nyala-notify.js","./nyala-hafalan.js","./nyala-verses-en.js","./nyala-en-content.js","./styles.css?v=19","./manifest.webmanifest?v=9","./icon.png","./quran-uthmani.json","./id.indonesian.json","./en.pickthall.json"];

self.addEventListener("install",function(e){
  e.waitUntil(caches.open(VERSION).then(function(c){
    return Promise.all(SHELL.map(function(u){
      return c.add(new Request(u,{cache:"reload"}))
        .then(function(){return u;})
        .catch(function(err){console.warn("[NYALA SW] precache GAGAL:",u,err&&err.message);return null;});
    }));
  }).then(function(list){
    var bad=0,i;for(i=0;i<list.length;i++){if(list[i]===null)bad++;}
    if(bad)console.warn("[NYALA SW] "+bad+" aset tidak ter-precache. Runtime cache akan menambalnya saat online pertama kali.");
    return self.skipWaiting();
  }));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.map(function(k){if(k!==VERSION&&k.indexOf("nyala-")===0)return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});
self.addEventListener("message",function(e){
  if(e.data&&e.data.type==="SKIP_WAITING")self.skipWaiting();
  if(e.data&&e.data.type==="SHOW_NOTIFICATION"){
    self.registration.showNotification(e.data.title||"NYALA",{body:e.data.body||"",icon:"icon.png",badge:"icon.png",tag:e.data.tag||"nyala"});
  }
});
self.addEventListener("notificationclick",function(e){
  e.notification.close();
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(function(cs){
    for(var i=0;i<cs.length;i++){if("focus" in cs[i])return cs[i].focus();}
    if(clients.openWindow)return clients.openWindow("./");
  }));
});

function isMedia(u){return /\.(mp3|ogg|m4a|wav|opus)$/i.test(u.pathname);}
function isPhp(u){return /\.php($|\?)/i.test(u.pathname);}
/* stale-while-revalidate: offline -> cache; online -> cache instan + update latar. Aset redirect IKUT di-cache. */
function swr(req,fallback){
  return caches.match(req,{ignoreSearch:true}).then(function(cached){
    var net=fetch(req).then(function(r){
      if(r&&r.ok){var cp=r.clone();caches.open(VERSION).then(function(c){c.put(req,cp);}).catch(function(){});}
      return r;
    }).catch(function(){return null;});
    if(cached)return cached;
    return net.then(function(r){
      if(r)return r;
      if(fallback)return caches.match(fallback,{ignoreSearch:true});
      return null;
    });
  });
}

self.addEventListener("fetch",function(e){
  var req=e.request;
  if(req.method!=="GET")return;
  var url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  if(isMedia(url))return;            /* audio streaming: biarkan browser (range) */
  if(isPhp(url))return;             /* endpoint dinamis/ber-auth: jangan di-cache */
  if(req.headers.has("range"))return;
  if(req.mode==="navigate"){e.respondWith(swr(req,"./index.html"));return;}
  e.respondWith(swr(req));
});
