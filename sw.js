/* sw.js — NYALA service worker v1.4.4
   v1.4.3 + notificationclick meneruskan aksi (pause/stop) ke klien. */
var VERSION = 'nyala-v1.4.4';
var AUDIO_CACHE = 'nyala-audio-v1';

var SHELL = [
  "./",
  "./index.html",
  "./app.js",
  "./styles.css",
  "./nyala-announce.js",
  "./announce.json",
  "./changelog.json"
];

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
      if(k===VERSION||k===AUDIO_CACHE)return null;
      if(k.indexOf("nyala-")===0)return caches.delete(k);
      return null;
    }));
  }).then(function(){return self.clients.claim();}));
});
self.addEventListener("message",function(e){
  if(e.data&&e.data.type==="SKIP_WAITING")self.skipWaiting();
  if(e.data&&e.data.type==="SHOW_NOTIFICATION"){
    self.registration.showNotification(e.data.title||"NYALA",{body:e.data.body||"",icon:"icon.png",badge:"icon.png",tag:e.data.tag||"nyala"});
  }
});
self.addEventListener("notificationclick",function(e){
  var n=e.notification,action=e.action||'',tag=(n&&n.tag)||'';
  n.close();
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(function(cs){
    for(var i=0;i<cs.length;i++){
      try{cs[i].postMessage({type:"NOTIF_ACTION",action:action,tag:tag});}catch(err){}
    }
    for(var j=0;j<cs.length;j++){if("focus" in cs[j])return cs[j].focus();}
    if(clients.openWindow)return clients.openWindow("./");
  }));
});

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

self.addEventListener("fetch",function(e){
  var req=e.request;
  if(req.method!=="GET")return;
  var url=new URL(req.url);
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
