/* Small, dependency-free ZIP writer. All entries are stored without compression. */
(function(){
  'use strict';
  var table=new Uint32Array(256);
  for(var i=0;i<256;i++){var c=i;for(var j=0;j<8;j++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);table[i]=c>>>0;}
  function crc(data){var value=0xffffffff;for(var i=0;i<data.length;i++)value=table[(value^data[i])&255]^(value>>>8);return (value^0xffffffff)>>>0;}
  function header(size){var bytes=new Uint8Array(size);return {bytes:bytes,view:new DataView(bytes.buffer)};}
  function u16(v,at,n){v.setUint16(at,n,true);}function u32(v,at,n){v.setUint32(at,n,true);}
  window.makeSignageZip=function(entries){
    var encoder=new TextEncoder(),local=[],central=[],offset=0,centralSize=0;
    entries.forEach(function(entry){
      var name=encoder.encode(entry.name),data=entry.data instanceof Uint8Array?entry.data:new Uint8Array(entry.data),sum=crc(data);
      var a=header(30),b=header(46),v=a.view,w=b.view;
      u32(v,0,0x04034b50);u16(v,4,20);u16(v,6,0x800);u16(v,12,33);u32(v,14,sum);u32(v,18,data.length);u32(v,22,data.length);u16(v,26,name.length);
      u32(w,0,0x02014b50);u16(w,4,20);u16(w,6,20);u16(w,8,0x800);u16(w,14,33);u32(w,16,sum);u32(w,20,data.length);u32(w,24,data.length);u16(w,28,name.length);u32(w,42,offset);
      local.push(a.bytes,name,data);central.push(b.bytes,name);offset+=a.bytes.length+name.length+data.length;centralSize+=b.bytes.length+name.length;
    });
    var end=header(22),v=end.view;u32(v,0,0x06054b50);u16(v,8,entries.length);u16(v,10,entries.length);u32(v,12,centralSize);u32(v,16,offset);
    return new Blob(local.concat(central,[end.bytes]),{type:'application/zip'});
  };
})();
