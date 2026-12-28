/* Publish only the playlist and new promotion images as one fast-forward commit.
   No GitHub credential is embedded here. The caller supplies a user's token. */
(function(){
  'use strict';
  var API='https://api.github.com/repos/BathStreetMarket/BathStreetMarket', BRANCH='main', PLAYLIST='signage-assets/playlist.json';
  function fail(message,code){var e=new Error(message);if(code)e.status=code;return e;}
  function checkSha(s){if(typeof s!=='string'||!/^[a-f0-9]{40}$/i.test(s))throw fail('Unexpected GitHub response. No branch update attempted.');return s;}
  function equal(a,b){return JSON.stringify(window.BSM.normalize(a))===JSON.stringify(window.BSM.normalize(b));}
  function toBase64(bytes){
    var chunks=[],size=24576; // a multiple of 3; avoids call-stack overflow for large images
    for(var i=0;i<bytes.length;i+=size)chunks.push(btoa(String.fromCharCode.apply(null,bytes.subarray(i,i+size))));
    return chunks.join('');
  }
  function fromBase64(s){var raw=atob(s.replace(/\s/g,'')),bytes=new Uint8Array(raw.length);for(var i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);return new TextDecoder('utf-8').decode(bytes);}
  function makeClient(token){
    return async function(path,method,payload){
      var options={method:method||'GET',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2026-03-10'},cache:'no-store',redirect:'error'};
      if(payload!==undefined){options.headers['Content-Type']='application/json';options.body=JSON.stringify(payload);}
      var r=await fetch(API+path,options);
      if(!r.ok){
        var reason=r.status===401?'GitHub rejected the token. Use a valid access token.':r.status===403?'GitHub denied access. Check repository Contents: read and write permissions, rate limits, and branch protection.':r.status===404?'GitHub could not access the requested repository or file. Check token access to BathStreetMarket.':r.status===409||r.status===422?'GitHub reported a conflict or rejected the branch update. Check the latest repository changes and branch protection.':'GitHub request failed (HTTP '+r.status+').';
        throw fail(reason,r.status);
      }
      return r.json();
    };
  }
  async function publish(token,baseline,config,assets,progress){
    if(!token||!String(token).trim())throw fail('Enter your GitHub access token.');
    if(!baseline)throw fail('Load the current playlist before publishing.');
    var client=makeClient(String(token).trim()), report=progress||function(){}, normalized=window.BSM.normalize(config);
    var pending=assets||[], knownPaths=new Set(normalized.promotions.map(function(p){return p.file;})),used=new Set();
    pending.forEach(function(f){if(!f||!/^promotions\/[A-Za-z0-9_-]+\.(png|jpe?g|webp)$/i.test(f.file)||!knownPaths.has(f.file)||used.has(f.file)||!(f.data instanceof Uint8Array)||!f.data.length||f.data.length>15*1024*1024)throw fail('Invalid promotional image in the draft.');used.add(f.file);});
    if(pending.reduce(function(n,f){return n+f.data.length;},0)>100*1024*1024)throw fail('Publish images in smaller batches (100 MB maximum).');
    report('Checking the latest playlist…');
    var ref=await client('/git/ref/heads/'+BRANCH), head=checkSha(ref.object&&ref.object.sha);
    var commit=await client('/git/commits/'+head), tree=checkSha(commit.tree&&commit.tree.sha);
    var remote=await client('/contents/'+PLAYLIST+'?ref='+head);
    if(remote.encoding!=='base64'||typeof remote.content!=='string')throw fail('Unable to read the current playlist safely.');
    var remoteConfig=JSON.parse(fromBase64(remote.content));
    if(!equal(remoteConfig,baseline))throw fail('The playlist changed on GitHub since you opened this page. Your draft has not been published. Wait for deployment, reload the latest playlist, and reapply your changes.',409);
    // Check each new filename against the immutable parent tree. Never replace an existing image.
    var rootTree=await client('/git/trees/'+tree), signage=(rootTree.tree||[]).find(function(e){return e.path==='signage-assets'&&e.type==='tree';});
    if(!signage)throw fail('The signage-assets folder was not found.');
    if(pending.length){
      var signageTree=await client('/git/trees/'+checkSha(signage.sha)), promo=(signageTree.tree||[]).find(function(e){return e.path==='promotions'&&e.type==='tree';});
      if(promo){var promoTree=await client('/git/trees/'+checkSha(promo.sha));var existing=new Set((promoTree.tree||[]).map(function(e){return 'promotions/'+e.path;}));if(promoTree.truncated||pending.some(function(f){return existing.has(f.file);}))throw fail('A promotion filename already exists on GitHub. Add the image again to create a new name.');}
      else if(signageTree.truncated)throw fail('The promotion directory could not be verified.');
    }
    var changes=[];
    for(var i=0;i<pending.length;i++){
      var f=pending[i];report('Uploading image '+(i+1)+' of '+pending.length+'…');
      var blob=await client('/git/blobs','POST',{content:toBase64(f.data),encoding:'base64'});
      changes.push({path:'signage-assets/'+f.file,mode:'100644',type:'blob',sha:checkSha(blob.sha)});
    }
    report('Preparing playlist commit…');
    changes.push({path:PLAYLIST,mode:'100644',type:'blob',content:JSON.stringify(normalized,null,2)+'\n'});
    var nextTree=await client('/git/trees','POST',{base_tree:tree,tree:changes});
    var nextCommit=await client('/git/commits','POST',{message:'Update TV promotions and display timing',tree:checkSha(nextTree.sha),parents:[head]});
    var target=checkSha(nextCommit.sha);report('Publishing to GitHub…');
    try{
      var updated=await client('/git/refs/heads/'+BRANCH,'PATCH',{sha:target,force:false});
      if(!updated.object||updated.object.sha!==target)throw fail('GitHub did not confirm the expected branch update.');
    }catch(e){
      // If the response disappeared after the PATCH, verify the commit rather than retrying a write.
      if(e.status===401||e.status===403||e.status===404||e.status===409||e.status===422)throw e;
      try{var actual=await client('/git/ref/heads/'+BRANCH);if(actual.object&&actual.object.sha===target)return {sha:target,config:normalized};}catch(ignore){}
      throw fail('Could not confirm the branch update. Check GitHub Actions and the repository before publishing again.');
    }
    return {sha:target,config:normalized};
  }
  window.BSMPublisher={publish:publish,toBase64:toBase64};
})();
