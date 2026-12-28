(function(){
  'use strict';
  var $=function(id){return document.getElementById(id);};
  var BSM=window.BSM,config,files={},selected=null,previewURL=null,dirty=false,busy=false,liveLoaded=false,baseline=null;
  var TOKEN='bsm_gh_token',memoryToken='',rejectedToken='',locked=[];
  var liveHost=location.origin==='https://bathstreetmarket.github.io'&&/^\/BathStreetMarket\/promotional(?:\/|\/index\.html)?$/.test(location.pathname);
  function currentToken(){var token=memoryToken;try{if(!token)token=localStorage.getItem(TOKEN)||'';}catch(e){}return token===rejectedToken?'':token;}
  function syncButtons(){
    $('export').disabled=busy||!liveLoaded;
    $('publish').disabled=busy||!liveLoaded||!dirty||!liveHost;
    $('change-token').hidden=!liveHost||!currentToken();$('change-token').disabled=busy||!liveLoaded||!dirty;
    $('connection-status').textContent=!liveHost?'Offline preview — direct publishing is only enabled on the hosted site.':currentToken()?'Saved GitHub access is available on this device.':'GitHub token required when you publish.';
  }
  function lock(){busy=true;locked=[];Array.prototype.forEach.call(document.querySelectorAll('main input, main select, main button'),function(el){locked.push([el,el.disabled]);el.disabled=true;});syncButtons();}
  function unlock(){busy=false;locked.forEach(function(pair){pair[0].disabled=pair[1];});locked=[];syncButtons();}
  function validDraft(){
    if(!config)throw Error('The playlist is not loaded.');
    var values=[config.menuDuration.tv1,config.menuDuration.tv2].concat(config.promotions.map(function(p){return p.duration;}));
    if(values.some(function(n){return !Number.isInteger(n)||n<1||n>600;}))throw Error('All display times must be 1–600 seconds.');
    if(config.promotions.some(function(p){return p.enabled&&!p.screens.length;}))throw Error('Choose a TV for every enabled promotion.');
    if(config.promotions.length>100)throw Error('Use at most 100 promotions.');
  }
  function newFiles(onlyUnpublished){var active=config.promotions.filter(function(p){return !!files[p.file]&&(!onlyUnpublished||!files[p.file].published);});if(active.reduce(function(total,p){return total+files[p.file].data.size;},0)>100*1024*1024)throw Error('Please publish images in smaller batches (100 MB maximum per update).');return active;}
  function notice(text,error){$('message').textContent=text;$('message').className='notice'+(error?' error':'');$('message').hidden=false;}
  function elem(tag,attributes,text){var e=document.createElement(tag);Object.keys(attributes||{}).forEach(function(k){if(k==='class')e.className=attributes[k];else e.setAttribute(k,attributes[k]);});if(text!==undefined)e.textContent=text;return e;}
  function button(text,cls,fn){var b=elem('button',{type:'button',class:cls},text);b.onclick=fn;return b;}
  function mark(){dirty=true;$('status').textContent='Unpublished draft';syncButtons();}
  function check(label,checked,onchange){var l=elem('label',{class:'check'}),i=elem('input',{type:'checkbox'});i.checked=checked;i.onchange=function(){onchange(i.checked);mark();};l.appendChild(i);l.appendChild(document.createTextNode(' '+label));return l;}
  function renderList(){
    var list=$('list');list.textContent='';$('count').textContent=config.promotions.length+' promotion'+(config.promotions.length===1?'':'s');
    if(!config.promotions.length){list.appendChild(elem('div',{class:'empty'},'No promotions. Both menus will remain on screen.'));return;}
    config.promotions.forEach(function(p,i){
      var row=elem('article',{class:'promo'}),image=elem('img',{src:files[p.file]?files[p.file].url:BSM.base+p.file,alt:p.name}),main=elem('div',{class:'promo-main'}),settings=elem('div',{class:'promo-settings'}),actions=elem('div',{class:'promo-actions'});
      var name=elem('input',{type:'text',maxlength:'100','aria-label':'Promotion name'});name.value=p.name;name.oninput=function(){p.name=name.value;mark();};main.appendChild(name);
      settings.appendChild(check('Enabled',p.enabled,function(v){p.enabled=v;}));
      ['tv1','tv2'].forEach(function(s,n){settings.appendChild(check('TV '+(n+1),p.screens.indexOf(s)!==-1,function(v){p.screens=v?p.screens.concat([s]):p.screens.filter(function(x){return x!==s;});}));});
      var duration=elem('input',{type:'number',min:'1',max:'600','aria-label':'Promotion seconds'});duration.value=p.duration;duration.oninput=function(){p.duration=Number(duration.value);mark();};settings.appendChild(duration);settings.appendChild(elem('span',{class:'muted'},'sec'));main.appendChild(settings);
      var up=button('↑','move',function(){var prev=config.promotions[i-1];config.promotions[i-1]=p;config.promotions[i]=prev;mark();renderList();});up.disabled=i===0;up.title='Move earlier';
      var down=button('↓','move',function(){var next=config.promotions[i+1];config.promotions[i+1]=p;config.promotions[i]=next;mark();renderList();});down.disabled=i===config.promotions.length-1;down.title='Move later';
      actions.appendChild(up);actions.appendChild(down);actions.appendChild(button('Remove','delete',function(){if(!confirm('Remove this promotion from the draft?'))return;config.promotions.splice(i,1);mark();renderList();}));
      row.appendChild(image);row.appendChild(main);row.appendChild(actions);list.appendChild(row);
    });
  }
  function render(){ $('menu-tv1').value=config.menuDuration.tv1;$('menu-tv2').value=config.menuDuration.tv2;
    if(!Array.prototype.some.call($('fade').options,function(o){return Number(o.value)===config.transitionMs;})) $('fade').appendChild(elem('option',{value:config.transitionMs},config.transitionMs+'ms'));
    $('fade').value=String(config.transitionMs);renderList();syncButtons(); }
  function readFile(file){return new Promise(function(resolve,reject){var r=new FileReader();r.onload=function(){resolve(new Uint8Array(r.result));};r.onerror=function(){reject(Error('Unable to read '+file.name));};r.readAsArrayBuffer(file);});}
  function resetSelected(){selected=null;$('add').disabled=true;$('preview').hidden=true;$('drop-label').hidden=false;$('details').textContent='';if(previewURL){URL.revokeObjectURL(previewURL);previewURL=null;}}
  $('file').onchange=function(){
    resetSelected();var f=this.files[0];if(!f)return;
    var extension=(f.name.match(/\.(png|jpe?g|webp)$/i)||[])[1];
    if(!extension||f.size>15*1024*1024){notice('Choose a PNG, JPG or WebP image smaller than 15 MB.',true);return;}
    var url=URL.createObjectURL(f),image=new Image();previewURL=url;
    image.onerror=function(){if(previewURL===url){resetSelected();notice('This image cannot be opened.',true);}};
    image.onload=function(){if(previewURL!==url)return;selected={file:f,ext:extension.toLowerCase()};$('preview').src=url;$('preview').hidden=false;$('drop-label').hidden=true;$('details').textContent=f.name+' · '+image.naturalWidth+' × '+image.naturalHeight+(Math.abs(image.naturalWidth/image.naturalHeight-16/3)>0.01?' · black margins if needed':'');if(!$('name').value)$('name').value=f.name.replace(/\.[^.]+$/,'').replace(/[_-]/g,' ');$('add').disabled=busy;};
    image.src=url;
  };
  $('form').onsubmit=function(e){e.preventDefault();if(!config||!selected||busy||!liveLoaded)return;
    var screens=['tv1','tv2'].filter(function(s){return $('on-'+s).checked;});var duration=Number($('duration').value);
    if(!screens.length||!Number.isInteger(duration)||duration<1||duration>600){notice('Choose at least one TV and enter 1–600 seconds.',true);return;}
    var id='promo-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),name=$('name').value.trim()||'Promotion',file='promotions/'+id+'.'+selected.ext;
    files[file]={data:selected.file,url:URL.createObjectURL(selected.file)};config.promotions.push({id:id,name:name,file:file,screens:screens,duration:duration,enabled:true});
    mark();renderList();$('form').reset();resetSelected();notice('Added to the draft. Click Publish to TVs when ready.');
  };
  ['tv1','tv2'].forEach(function(s){$('menu-'+s).oninput=function(){if(config){config.menuDuration[s]=Number(this.value);mark();}};});
  $('fade').onchange=function(){if(config){config.transitionMs=Number(this.value);mark();}};
  function hideToken(){ $('token-panel').hidden=true;$('token').value='';$('remember-token').checked=false; }
  function showToken(){if(!liveHost||busy||!liveLoaded||!dirty)return;$('token-panel').hidden=false;$('token').value='';$('remember-token').checked=false;$('token').focus();}
  $('cancel-token').onclick=hideToken;
  $('change-token').onclick=showToken;
  async function publishWithToken(token,remember){
    if(!liveHost||!liveLoaded||!dirty||busy)return;
    try{validDraft();newFiles(true);}catch(e){notice(e.message,true);return;}
    if(!confirm('Publish this promotional playlist to the Bath Street Market TVs? The changes will be committed to GitHub.'))return;
    hideToken();lock();$('status').textContent='Publishing…';
    try{
      var activeFiles=newFiles(true),assets=[];
      for(var i=0;i<activeFiles.length;i++){var p=activeFiles[i];assets.push({file:p.file,data:await readFile(files[p.file].data)});}
      var result=await window.BSMPublisher.publish(token,baseline,config,assets,function(m){notice(m);});
      baseline=JSON.parse(JSON.stringify(result.config));config=result.config;dirty=false;memoryToken=token;rejectedToken='';
      activeFiles.forEach(function(p){files[p.file].published=true;});
      var saveFailed=false;if(remember){try{localStorage.setItem(TOKEN,token);}catch(e){saveFailed=true;}}
      $('status').textContent='Committed to GitHub';
      notice('Published to GitHub successfully! Commit '+result.sha.slice(0,7)+'. The TVs will update after GitHub Pages deploys and their next playlist check.'+(saveFailed?' Your browser could not remember the token; it is available for this session.':''));
    }catch(e){
      if(e.status===401||e.status===403||e.status===404){rejectedToken=token;memoryToken='';}
      $('status').textContent='Unpublished draft';notice(e.message||'Unable to publish. Your draft is still here.',true);
    }finally{unlock();render();}
  }
  $('publish').onclick=function(){if(!liveHost||!dirty||busy||!liveLoaded)return;var token=currentToken();if(token)publishWithToken(token,false);else showToken();};
  $('token-form').onsubmit=function(e){e.preventDefault();var token=$('token').value.trim();if(token)publishWithToken(token,$('remember-token').checked);};
  $('export').onclick=async function(){
    if(!config||busy||!liveLoaded)return;
    try{
      validDraft();var activeFiles=newFiles(false);lock();
      var entries=[{name:'signage-assets/playlist.json',data:new TextEncoder().encode(JSON.stringify(config,null,2)+'\n')}];
      for(var i=0;i<activeFiles.length;i++){var p=activeFiles[i];entries.push({name:'signage-assets/'+p.file,data:await readFile(files[p.file].data)});}
      var blob=window.makeSignageZip(entries),url=URL.createObjectURL(blob),a=elem('a',{href:url,download:'BathStreetMarket_Promotion_Update.zip'});document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},1500);
      notice('Backup ZIP downloaded. Extract and commit only if you need the manual publishing method.');
    }catch(e){notice(e.message,true);}finally{if(busy)unlock();}
  };
  window.addEventListener('beforeunload',function(e){if(dirty){e.preventDefault();e.returnValue='';}});
  syncButtons();BSM.read().then(function(c){config=c;baseline=JSON.parse(JSON.stringify(c));liveLoaded=true;render();$('status').textContent='Published playlist loaded';}).catch(function(e){config=JSON.parse(JSON.stringify(BSM.defaults));render();$('status').textContent='Playlist offline';notice('Could not load the published playlist. Publishing is disabled to protect your existing changes. Open the deployed page and reload.',true);});
})();
