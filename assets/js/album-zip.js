async function albumZip(album,progress){
 const enc=new TextEncoder()
 const chunks=[],directory=[]
 const stamp=new Date(),date=(stamp.getFullYear()-1980)<<9|(stamp.getMonth()+1)<<5|stamp.getDate()
 const time=stamp.getHours()<<11|stamp.getMinutes()<<5|stamp.getSeconds()>>1
 const crcTable=Array.from({length:256},(_,x)=>{
   for(let i=0;i<8;i++)x=x&1?0xedb88320^(x>>>1):x>>>1
   return x
 })
 let offset=0
 function add(path,bytes){
   if(offset+bytes.length>300000000)throw Error('Archive trop volumineuse sur cet appareil.')
   let crc=-1
   for(const b of bytes)crc=crcTable[(crc^b)&255]^(crc>>>8)
   const name=enc.encode(path),header=new Uint8Array(30),v=new DataView(header.buffer)
   v.setUint32(0,0x04034b50,true)
   for(const [k,n] of [[4,20],[6,2048],[10,time],[12,date],[26,name.length]])v.setUint16(k,n,true)
   for(const [k,n] of [[14,~crc],[18,bytes.length],[22,bytes.length]])v.setUint32(k,n,true)
   chunks.push(header,name,bytes)
   const entry=new Uint8Array(46),d=new DataView(entry.buffer)
   d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true)
   entry.set(header.subarray(4),6);d.setUint32(42,offset,true)
   directory.push(entry,name)
   offset+=30+name.length+bytes.length
 }
 for(const [i,p] of album.photos.entries()){
   const source=new URL(p.image,document.baseURI)
   if(source.origin!==location.origin&&source.origin!=='https://lesarchersdechateaurenard.github.io'&&!/^data:image\/jpeg;base64,/.test(p.image))throw Error('Source non autorisée.')
   const response=await fetch(source,{credentials:'omit'})
   if(!response.ok)throw Error('Photo indisponible.')
   const blob=await response.blob()
   const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif','image/gif':'gif'}[blob.type]
   if(!ext)throw Error('Format d’image non reconnu.')
   const name=(p.name||'photo').replace(/[^a-zA-Z0-9éèàç_-]/g,'-').slice(0,90)
   add(String(i+1).padStart(3,'0')+'-'+name+'.'+ext,new Uint8Array(await blob.arrayBuffer()))
   progress(i+1,album.photos.length)
 }
 const end=new Uint8Array(22),d=new DataView(end.buffer)
 d.setUint32(0,0x06054b50,true)
 for(const i of [8,10])d.setUint16(i,directory.length/2,true)
 d.setUint32(12,directory.reduce((n,a)=>n+a.length,0),true);d.setUint32(16,offset,true)
 return new Blob([...chunks,...directory,end],{type:'application/zip'})
}
