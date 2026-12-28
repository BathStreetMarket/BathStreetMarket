(function () {
  'use strict';
  var base = '../signage-assets/';
  var initial = {
    menuDuration: {tv1:60,tv2:60}, transitionMs:700,
    promotions: [{id:'drinks',name:'Coffee, Soft Drinks & Slurpee',file:'promotions/drinks-promo.png',screens:['tv1','tv2'],duration:8,enabled:true}]
  };
  function number(value, fallback, min, max) {
    var n = Number(value);
    return Number.isFinite(n) && Math.floor(n) === n && n >= min && n <= max ? n : fallback;
  }
  function normalize(value) {
    if (!value || !Array.isArray(value.promotions)) throw Error('Invalid playlist.');
    var times = value.menuDuration || {}, seen = {};
    return {menuDuration:{tv1:number(times.tv1,60,1,600),tv2:number(times.tv2,60,1,600)},
      transitionMs:number(value.transitionMs,700,0,2000),
      promotions:value.promotions.filter(function(p){
        if (!p || typeof p.id !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(p.id) || seen[p.id] || p.id==='menu' || !/^promotions\/[A-Za-z0-9_-]+\.(png|jpe?g|webp)$/i.test(p.file)) return false;
        seen[p.id]=true; return true;
      }).map(function(p){return {id:p.id,name:String(p.name||'Promotion').slice(0,100),file:p.file,
        screens:['tv1','tv2'].filter(function(s){return Array.isArray(p.screens)&&p.screens.indexOf(s)!==-1;}),
        duration:number(p.duration,8,1,600),enabled:p.enabled!==false};})};
  }
  function read() {
    return fetch(base+'playlist.json?check='+Date.now(),{cache:'no-store'}).then(function(r){
      if(!r.ok) throw Error('Playlist could not be downloaded (HTTP '+r.status+').');
      return r.json();
    }).then(normalize);
  }
  window.BSM = {base:base, defaults:initial, normalize:normalize, read:read};
})();
