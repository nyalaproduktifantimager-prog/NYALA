/* sw.js v130 — SHELL diperluas ke seluruh halaman/modul/JSON inti sehingga NYALA
   berfungsi offline setelah sekali kunjungan online. Logika fetch/Range/CACHE_AUDIO
   sama persis v129. */
var VERSION="nyala-v130";
var AUDIO_CACHE="nyala-audio-v1";
var SHELL=[
"./","./index.html","./app.js","./styles.css",
"./quran.html","./dzikir.html","./asma.html","./privacy.html",
"./manifest.webmanifest","./icon.png","./logo-wfh.svg","./logo-wfh.png",
"./nyala-i18n.js","./nyala-nav.js","./nyala-reminders.js","./nyala-empathy.js",
"./nyala-battery.js","./nyala-monthly.js","./nyala-badge.js","./nyala-feedback.js",
"./nyala-journal.js","./nyala-local-stats.js","./nyala-dzikir-report.js",
"./nyala-announce.js","./nyala-murottal-bg.js","./nyala-focus-notif.js",
"./nyala-splash-fast.js","./nyala-hafalan.js","./nyala-hafalan-ayat.js",
"./nyala-verses-en.js","./nyala-en-content.js","./nyala-content-en.js",
"./nyala-asma-deck.js","./nyala-asma.json",
"./quran-uthmani.json","./id.indonesian.json","./en.pickthall.json",
"./announce.json","./changelog.json"
];

self.addEventListener("install",function(e){
  e.waitUntil(caches.open(VERSION).then(function(c){
    return Promise.all(SHELL.map(function(u){return c.add(new Request(u,{cache:"reload"})).catch(function(){return null;});}));
  }).then(function(){return self.skipWaiting();}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.map(function(k){if(k===VERSION||k===AUDIO_CACHE)return null;if(k.indexOf("nyala-")===0)return caches.delete(k);return null;}));
  }).then(function(){return self.clients.claim();}));
});
self.addEventListener("message",function(e){
  var d=e.data||{};
  if(d.type==="SKIP_WAITING")self.skipWaiting();
  if(d.type==="SHOW_NOTIFICATION"){
    self.registration.showNotification(d.title||"NYALA",{body:d.body||"",icon:"icon.png",badge:"icon.png",tag:d.tag||"nyala"});
  }
  if(d.type==="CACHE_AUDIO"){
    var url=d.url,id=d.id||url,client=e.source;
    function post(p){try{if(client&&client.postMessage)client.postMessage({type:"CACHE_PROGRESS",id:id,p:p});}catch(err){}}
    e.waitUntil((async function(){
      try{
        var c=await caches.open(AUDIO_CACHE);
        var existing=await c.match(url);
        if(existing){post(100);return;}
        var res=null;
        try{res=await fetch(url,{cache:"no-store"});}catch(err){res=null;}
        if(res&&res.ok&&res.type==="cors"){
          var total=parseInt(res.headers.get("Content-Length")||"0",10)||0;
          var reader=(res.body&&res.body.getReader)?res.body.getReader():null;
          if(reader){
            var chunks=[],got=0;
            for(;;){var st=await reader.read();if(st.done)break;chunks.push(st.value);got+=st.value.length;if(total)post(Math.min(99,Math.round(got/total*100)));}
            var blob=new Blob(chunks,{type:res.headers.get("Content-Type")||"audio/mpeg"});
            await c.put(url,new Response(blob,{headers:{"Content-Type":blob.type,"Content-Length":String(blob.size),"Accept-Ranges":"bytes"}}));
          }else{
            var buf=await res.arrayBuffer();
            await c.put(url,new Response(buf,{headers:{"Content-Type":res.headers.get("Content-Type")||"audio/mpeg","Accept-Ranges":"bytes"}}));
          }
          post(100);return;
        }
        var op=await fetch(url,{mode:"no-cors",cache:"no-store"});
        if(!op||op.type!=="opaque")throw new Error("opaque-fail");
        await c.put(url,op);
        post(100);
      }catch(err){post(-1);}
    })());
  }
});
self.addEventListener("notificationclick",function(e){
  var n=e.notification,action=e.action||'',tag=(n&&n.tag)||'';
  n.close();
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(function(cs){
    for(var i=0;i<cs.length;i++){try{cs[i].postMessage({type:"NOTIF_ACTION",action:action,tag:tag});}catch(err){}}
    for(var j=0;j<cs.length;j++){if("focus" in cs[j])return cs[j].focus();}
    if(clients.openWindow)return clients.openWindow("./");
  }));
});

function isManifest(u){return u.pathname.endsWith("manifest.webmanifest");}
function isIcon(u){return /\.(png|jpg|jpeg|webp|ico|svg)$/i.test(u.pathname);}
function isMedia(u){return /\.(mp3|ogg|m4a|wav|opus)$/i.test(u.pathname);}
function isData(u){return /\.json$/i.test(u.pathname)&&!isManifest(u);}
function keep(req,r){if(r&&r.ok&&!r.redirected){var cp=r.clone();caches.open(VERSION).then(function(c){c.put(req,cp);}).catch(function(){});}return r;}
function isAudioCDN(u){var h=u.hostname||'';return /cdn\.islamic\.network$/.test(h)||/mp3quran\.net$/.test(h)||/everyayah\.com$/.test(h)||/cdn\.equran\.id$/.test(h);}
function deliverCached(resp,req){
  var range=req.headers.get("range");
  if(!range){var h=new Headers(resp.headers);h.set("Accept-Ranges","bytes");return new Response(resp.body,{status:200,statusText:"OK",headers:h});}
  return resp.arrayBuffer().then(function(buf){
    var total=buf.byteLength,m=/bytes=(\d+)?-(\d+)?/.exec(range);
    var start=m&&m[1]?parseInt(m[1],10):0,end=m&&m[2]?parseInt(m[2],10):total-1;
    if(isNaN(start)||start<0)start=0;if(isNaN(end)||end>=total)end=total-1;
    if(start>end)return new Response("",{status:416,statusText:"Range Not Satisfiable",headers:{"Content-Range":"bytes */"+total}});
    var slice=buf.slice(start,end+1);
    return new Response(slice,{status:206,statusText:"Partial Content",headers:{"Content-Type":resp.headers.get("Content-Type")||"audio/mpeg","Content-Range":"bytes "+start+"-"+end+"/"+total,"Content-Length":String(slice.byteLength),"Accept-Ranges":"bytes"}});
  });
}
function serveAudio(req){
  var key=req.url.split("#")[0];
  return caches.open(AUDIO_CACHE).then(function(cache){
    return cache.match(key).then(function(cached){
      if(cached){
        if(cached.type==="opaque")return cached;
        return deliverCached(cached,req);
      }
      return fetch(key).then(function(netRes){
        if(!netRes||!netRes.ok)return netRes;
        if(netRes.type==="cors"){var copy=netRes.clone();cache.put(key,copy).catch(function(){});}
        return netRes;
      }).catch(function(){return new Response("",{status:503,statusText:"Offline"});});
    });
  });
}
self.addEventListener("fetch",function(e){
  var req=e.request;if(req.method!=="GET")return;var url=new URL(req.url);
  if(isAudioCDN(url)){e.respondWith(serveAudio(req));return;}
  if(url.origin!==self.location.origin)return;
  if(isMedia(url))return;
  if(req.headers.has("range"))return;
  if(isManifest(url)||isIcon(url)){e.respondWith(fetch(req,{cache:"reload"}).then(function(r){return keep(req,r);}).catch(function(){return caches.match(req,{ignoreSearch:true}).then(function(h){return h||caches.match("icon.png").then(function(h2){return h2||Response.error();});});}));return;}
  if(isData(url)){e.respondWith(fetch(req,{cache:"no-store"}).then(function(r){return keep(req,r);}).catch(function(){return caches.match(req,{ignoreSearch:true}).then(function(h){return h||Response.error();});}));return;}
  if(req.mode==="navigate"){e.respondWith(fetch(req,{cache:"no-store"}).then(function(r){return keep(req,r);}).catch(function(){return caches.match(req,{ignoreSearch:true}).then(function(h){return h||caches.match("./index.html");});}));return;}
  e.respondWith(fetch(req,{cache:"no-store"}).then(function(r){return keep(req,r);}).catch(function(){return caches.match(req,{ignoreSearch:true}).then(function(h){return h||Response.error();});}));
});
