(function(){
  'use strict';
  // Exact coordinates of each original price textbox, on a 3840 x 720 canvas.
  // Look up by section + block + item/row label, not by array position or image.
  var B='breakfast-sandwiches', C='chicken', H='hot-sandwiches', D='cold-cut-sandwiches', V='veggie-indian-style-sandwich';
  function item(s,t,n){return [s,'items',t,n];}
  function row(s,t,n){return [s,'rows',t,n];}
  function addons(s,n){return row(s,'Add-ons',n);}
  function cold(n){return row(D,'Add-on toppings',n);}
  function veggie(n){return addons(V,n);}
  function box(label,base,x,y,w,h,size,refs){return {label:label,base:base,x:x,y:y,w:w,h:h,size:size,refs:refs};}
  var boards={tv1:[],tv2:[]};
  function put(screen,label,base,x,y,w,h,size,refs){boards[screen].push(box(label,base,x,y,w,h,size,refs));}
  [
    ['Bacon, Egg & Cheese','Bacon, Egg & Cheese'],['Sausage, Egg & Cheese','Sausage, Egg & Cheese'],
    ['Pork Roll, Egg & Cheese','Pork Roll, Egg & Cheese'],['Turkey Bacon, Egg & Cheese','Turkey Bacon, Egg & Cheese'],
    ['Double Egg & Cheese','Double Egg and Cheese']
  ].forEach(function(p,i){put('tv1',p[0],'$4.00',652,190+96*i,140,64,46,[item(B,'',p[1])]);});
  [['Wings','Chicken Wings','$2.40'],['Tenders','Chicken Tenders','$3.00'],['Legs','Chicken Legs','$3.00']].forEach(function(p,i){put('tv1',p[0],p[2],1548,176+i*58,160,56,46,[item(C,'',p[1])]);});
  [['Small','$2.00'],['Medium','$3.00'],['Large','$5.00']].forEach(function(p,i){put('tv1','Fries '+p[0],p[1],1548,402+i*50,160,48,44,[row(C,'Chips and / or French Fries',p[0])]);});
  [['Cheeseburger','$5.50'],['Chicken Sandwich','$5.50'],['BLT Sandwich','$8.99']].forEach(function(p,i){put('tv1',p[0],p[1],2578,176+152*i,160,60,46,[item(H,'',p[0])]);});
  [
    ['Cheese / mayo','$0.50',[addons(H,'Cheese or mayo'),addons(B,'Extra cheese')]],
    ['Extra egg','$1.00',[addons(B,'Extra egg'),addons(H,'Egg')]],
    ['Extra meat / bacon','$2.00',[addons(B,'Extra Meat (Bacon, Sausage, Pork Roll, Turkey Bacon)'),addons(H,'Bacon')]],
    ['Mushroom','$1.00',[addons(H,'Mushroom')]],
    ['Jalapeños','$1.00',[addons(H,'Jalapeños')]],
    ['Pickles / peppers','$1.00',[addons(H,'Pickles, hot peppers, sweet peppers')]],
    ['Extra regular topping','$0.50',[addons(H,'Extra regular topping (each)')]]
  ].forEach(function(p,i){put('tv1',p[0],p[1],3628,176+48*i,160,46,38,p[2]);});
  [['Cheese Steak',188,64],['Chicken Cheese Steak',286,64],['Buffalo Chicken Cheese Steak',378,58]].forEach(function(p){put('tv2',p[0],'$8.99',650,p[1],140,p[2],46,[item(H,'',p[0])]);});
  [['Turkey & Cheese','On Hoagie Roll',224,'$8.99'],['Ham & Cheese','On Hoagie Roll',277,'$8.99'],['Italian','On Hoagie Roll',330,'$8.99'],['Turkey & Cheese','On Kaiser Roll',438,'$5.50'],['Ham & Cheese','On Kaiser Roll',491,'$5.50']].forEach(function(p){put('tv2',p[0]+' ('+p[1]+')',p[3],1576,p[2],150,50,44,[item(D,p[1],p[0])]);});
  [['Kheemo Sandwich','Kheemo sandwich'],['Spicy Omelette','Spicy omelette'],['Veggie Hoagie','Veggie hoagie']].forEach(function(p,i){put('tv2',p[0],'$8.99',2636,232+i*135,146,54,46,[item(V,'On Hoagie roll and/or white bread',p[1])]);});
  [
    ['Cheese / mayo','$0.50',176,[addons(H,'Cheese or mayo'),cold('Extra cheese or mayo')]],
    ['Extra egg','$1.00',219,[addons(H,'Egg'),veggie('Egg')]],
    ['Bacon','$2.00',262,[addons(H,'Bacon')]],
    ['Mushroom','$1.00',305,[addons(H,'Mushroom')]],
    ['Extra regular topping','$0.50',348,[addons(H,'Extra regular topping (each)'),cold('Extra regular topping (each)')]],
    ['Cheesesteak pickles / peppers / jalapeños','$1.00',434,[addons(H,'Pickles, hot peppers, sweet peppers'),addons(H,'Jalapeños')]],
    ['Cold cut / veggie pickles / peppers / jalapeños','$0.50',477,[cold('Pickles'),cold('Hot peppers'),cold('Sweet peppers'),cold('Jalapeños'),veggie('Pickle'),veggie('Hot paper'),veggie('Sweet paper'),veggie('Jalapeno')]],
    ['Capsicum (veggie)','$0.50',520,[veggie('Capsicum')]]
  ].forEach(function(p){put('tv2',p[0],p[1],3628,p[2],160,42,38,p[3]);});
  function key(s){return String(s==null?'':s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim();}
  function cents(value){
    if(typeof value!=='string'&&typeof value!=='number')return null;
    var str=String(value).trim().replace(/\s+/g,'');
    if(!/^\$?\d+(?:\.\d{1,2})?\$?$/.test(str))return null;
    var n=Number(str.replace(/\$/g,''));return Number.isFinite(n)&&n>=0&&n<=9999.99?Math.round(n*100):null;
  }
  function find(menu,ref){
    var sec=menu.sections.filter(function(s){return s&&s.id===ref[0];});if(sec.length!==1||!Array.isArray(sec[0].blocks))return null;
    var blocks=sec[0].blocks.filter(function(b){return b&&b.type===ref[1]&&key(b.title)===key(ref[2]);});if(blocks.length!==1)return null;
    var options=blocks[0][ref[1]],field=ref[1]==='items'?'name':'label';if(!Array.isArray(options))return null;
    var matches=options.filter(function(o){return o&&key(o[field])===key(ref[3]);});return matches.length===1?cents(matches[0].price):null;
  }
  function money(n){return '$'+(n/100).toFixed(2);}
  function resolve(menu,screen){
    if(!menu||!Array.isArray(menu.sections))throw Error('Missing menu sections.');
    return boards[screen].map(function(b){
      var vals=b.refs.map(function(r){return find(menu,r);});
      if(vals.some(function(v){return v===null;}))return 'Ask';
      var lo=Math.min.apply(null,vals),hi=Math.max.apply(null,vals);
      return lo===hi?money(lo):money(lo)+'–'+money(hi);
    });
  }
  function parse(source){
    // Existing admin publishes window.MENU = <JSON>; parse only the JSON, never eval.
    var m=String(source).replace(/^\uFEFF/,'').match(/^\s*window\.MENU\s*=\s*([\s\S]*?)\s*;?\s*$/);
    if(!m)throw Error('Unexpected menu.js format.');return JSON.parse(m[1]);
  }
  function paint(container,screen,values,warning){
    container.textContent='';
    boards[screen].forEach(function(b,i){
      var value=values[i];
      // Unchanged prices remain pixel-perfect on the approved artwork. Every changed
      // value covers the entire old price field before rendering the live text.
      if(!value||value===b.base)return;
      var e=document.createElement('div'),span=document.createElement('span');e.className='live-price';e.setAttribute('aria-label',b.label+': '+value);
      e.style.left=b.x+'px';e.style.top=b.y+'px';e.style.width=b.w+'px';e.style.height=b.h+'px';
      e.style.fontSize=(value.indexOf('–')!==-1?Math.min(29,b.size):b.size)+'px';span.textContent=value;e.appendChild(span);container.appendChild(e);
      // Fit exceptional prices or ranges within their original aligned box.
      function fit(){if(!e.isConnected)return;var size=parseFloat(e.style.fontSize);while(span.scrollWidth>b.w-2&&size>16){size--;e.style.fontSize=size+'px';}}
      fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);
    });
    if(warning){var note=document.createElement('div');note.className='price-warning';note.textContent=warning;container.appendChild(note);}
  }
  var cacheKey='bsm-live-menu-prices-v2',cached=null;
  try{cached=JSON.parse(localStorage.getItem(cacheKey)||'null');}catch(e){}
  function valid(screen,values){return Array.isArray(values)&&values.length===boards[screen].length&&values.every(function(v){return typeof v==='string'&&/^(?:Ask|\$\d{1,4}\.\d{2}(?:–\$\d{1,4}\.\d{2})?)$/.test(v);});}
  function start(screen,onupdate){
    var values=boards[screen].map(function(b){return b.base;}),hasGood=false,pending=false;
    if(cached&&valid(screen,cached[screen])){values=cached[screen];hasGood=true;}
    onupdate(values,hasGood?'':'Connecting to current prices…');
    function refresh(){
      if(pending)return;pending=true;
      var controller=typeof AbortController==='function'?new AbortController():null;
      var timeout=setTimeout(function(){if(controller)controller.abort();},15000);
      var options={cache:'no-store'};if(controller)options.signal=controller.signal;
      fetch('../menu.js?signagePrices='+Date.now(),options).then(function(r){if(!r.ok)throw Error('menu.js HTTP '+r.status);return r.text();}).then(function(source){
        var menu=parse(source),next={tv1:resolve(menu,'tv1'),tv2:resolve(menu,'tv2')};
        // Do not replace an entire working board with "Ask" if source schema changes.
        if(next[screen].every(function(v){return v==='Ask';}))throw Error('No matching menu prices.');
        values=next[screen];hasGood=true;cached=next;
        try{localStorage.setItem(cacheKey,JSON.stringify(next));}catch(e){}
        onupdate(values,'');
      }).catch(function(){onupdate(values,hasGood?'':'Prices may be outdated — please confirm with staff.');}).then(function(){clearTimeout(timeout);pending=false;});
    }
    if(location.protocol.indexOf('http')===0){refresh();setInterval(refresh,30000);}
    else onupdate(values,hasGood?'':'Prices may be outdated — please confirm with staff.');
  }
  window.BSMPrices={start:start,paint:paint,resolve:resolve,parse:parse,boards:boards};
})();
