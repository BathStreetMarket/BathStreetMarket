(function(){
  'use strict';
  var screen=document.body.dataset.screen, BSM=window.BSM, prices=window.BSMPrices;
  var canvas=document.getElementById('canvas');
  var layers=Array.prototype.slice.call(canvas.querySelectorAll('.slide'));
  var config=BSM.defaults,front=0,active={id:'menu',file:'menu-'+screen+'.png'},
      started=Date.now(),timer,busy=false,failures={},currentPrices=null,priceWarning='';
  var preview=/(?:\?|&)preview=1(?:&|$)/.test(location.search);
  layers[0].dataset.kind='menu';
  function resize(){var scale=Math.min(window.innerWidth/3840,window.innerHeight/720);canvas.style.transform='translate(-50%,-50%) scale('+scale+')';}
  resize();window.addEventListener('resize',resize);
  function paintLayer(layer){
    var overlay=layer.querySelector('.prices');
    if(layer.dataset.kind==='menu'&&currentPrices)prices.paint(overlay,screen,currentPrices,priceWarning);
    else overlay.textContent='';
  }
  prices.start(screen,function(values,warning){
    currentPrices=values;priceWarning=warning;layers.forEach(paintLayer);
  });
  // Promotional manager previews show the live menu continuously (no slideshow).
  if(preview)return;
  function playlist(){return [{id:'menu',file:'menu-'+screen+'.png',duration:config.menuDuration[screen]}]
    .concat(config.promotions.filter(function(p){return p.enabled&&p.screens.indexOf(screen)!==-1;}));}
  function same(a,b){return a.id===b.id&&a.file===b.file;}
  function schedule(ms){clearTimeout(timer);timer=setTimeout(next,Math.max(120,ms));}
  function reschedule(){var p=playlist().find(function(x){return same(x,active);});schedule(p?p.duration*1000-(Date.now()-started):120);}
  function next(){
    if(busy){schedule(200);return;}
    var list=playlist(),i=list.findIndex(function(p){return same(p,active);}),target=null;
    for(var j=1;j<=list.length;j++){
      var p=list[(i+j+list.length)%list.length];
      if(!failures[p.file]||Date.now()-failures[p.file]>60000){target=p;break;}
    }
    if(!target){schedule(5000);return;}
    if(same(target,active)){started=Date.now();reschedule();return;}
    busy=true;
    var incoming=layers[1-front],outgoing=layers[front],img=incoming.querySelector('img'),done=false,deadline;
    incoming.dataset.kind=target.id==='menu'?'menu':'promotion';paintLayer(incoming);
    function cleanup(){clearTimeout(deadline);img.onload=null;img.onerror=null;}
    function fail(){if(done)return;done=true;cleanup();failures[target.file]=Date.now();busy=false;schedule(300);}
    function loaded(){
      if(done)return;done=true;cleanup();delete failures[target.file];
      var fade=config.transitionMs;
      incoming.style.zIndex='2';outgoing.style.zIndex='1';incoming.style.transitionDuration=fade+'ms';
      requestAnimationFrame(function(){
        incoming.classList.add('visible');
        setTimeout(function(){outgoing.style.transitionDuration='0ms';outgoing.classList.remove('visible');front=1-front;active=target;started=Date.now();busy=false;reschedule();},fade+60);
      });
    }
    img.onload=loaded;img.onerror=fail;deadline=setTimeout(fail,12000);
    img.alt=target.id==='menu'?'Bath Street Market TV menu':target.name||'Promotion';
    img.src=BSM.base+target.file;
    if(img.complete&&img.naturalWidth>0)loaded();
  }
  function refresh(){
    BSM.read().then(function(updated){
      if(JSON.stringify(updated)===JSON.stringify(config))return;
      config=updated;failures={};if(!busy)reschedule();
    }).catch(function(){/* Continue the last successfully loaded playlist. */});
  }
  function fullScreen(){
    if(document.fullscreenElement||document.webkitFullscreenElement)return;
    var root=document.documentElement,action=root.requestFullscreen||root.webkitRequestFullscreen;
    if(action){try{var result=action.call(root);if(result&&result.catch)result.catch(function(){});}catch(e){}}
  }
  document.addEventListener('click',fullScreen);
  document.addEventListener('keydown',function(e){if(e.key==='f'||e.key==='F'||e.key==='Enter')fullScreen();});
  reschedule();
  if(location.protocol.indexOf('http')===0){refresh();setInterval(refresh,30000);}
})();
