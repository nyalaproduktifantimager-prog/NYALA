/* nyala-local-stats.js — Pencatatan lokal anonim (Developer View Only).
   Data TIDAK dikirim otomatis; hanya tersimpan di device sampai user menekan tombol share. */
(function(){
"use strict";

var STORAGE_KEY = "nyala_usage_stats_v1";

function getStats() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : { visits: [], features: {}, lastVisit: null };
  } catch(e) { return { visits: [], features: {}, lastVisit: null }; }
}

function saveStats(stats) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(stats)); } catch(e){}
}

var stats = getStats();
var now = Date.now();
stats.visits.push(now);
stats.lastVisit = now;

var cutoff = now - (90 * 24 * 60 * 60 * 1000);
stats.visits = stats.visits.filter(function(t){ return t >= cutoff; });
saveStats(stats);

window.NYALA_TRACK_FEATURE = function(featureName) {
  try {
    var s = getStats();
    if (!s.features[featureName]) s.features[featureName] = 0;
    s.features[featureName]++;
    saveStats(s);
  } catch(e){}
};

})();
