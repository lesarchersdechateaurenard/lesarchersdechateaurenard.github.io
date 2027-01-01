(async()=>{
 const main=document.querySelector('main')
 function make(parent,tag,text,cls){
 const node=document.createElement(tag)
 if(text)node.textContent=text
 if(cls)node.className=cls
 parent.append(node);return node
 }
 function picture(parent,p,title){
 function missing(){make(parent,'span','Photo indisponible','album-missing')}
 if(!p.image)return missing()
 let u
 try{u=new URL(p.image,document.baseURI)}catch{return missing()}
 if(!['https:','http:'].includes(u.protocol)&&!/^data:image\/jpeg;base64,/.test(p.image))return missing()
 const img=make(parent,'img');img.onerror=()=>{img.remove();missing()};img.src=u.href;img.alt=p.caption||title;img.loading='lazy'
 }
 try{
 const r=await fetch('content/pages.json',{cache:'no-store'})
 const page=(await r.json()).pages.find(p=>p.slug==='galerie.html')
 const albums=page.sections.filter(a=>a.type==='gallery'&&!a.hidden&&!a.deleted&&!a.draft&&a.photos?.length).sort((a,b)=>(b.date||'').localeCompare(a.date||''))
 main.replaceChildren()
 make(main,'h1',page.title,'page-title')
 make(main,'p',page.lead,'lead')
 const dialog=make(document.body,'dialog',null,'album-view')
 dialog.setAttribute('aria-label','Visionneuse photo')
 const close=make(dialog,'button','Fermer');close.onclick=()=>dialog.close()
 const frame=make(dialog,'figure')
 const bar=make(dialog,'div')
 const back=make(bar,'button','‹ Précédente'),counter=make(bar,'span'),next=make(bar,'button','Suivante ›')
 counter.setAttribute('aria-live','polite')
 let album,i,x
 const actions=make(dialog,'div',null,'album-actions')
 const download=make(actions,'a','Télécharger la photo')
 const zip=make(actions,'button','Album ZIP')
 const share=make(actions,'button','Partager')
 const hint=make(dialog,'small')
 hint.setAttribute('role','status')
 const preview=location.protocol==='about:'
 zip.onclick=async()=>{
   zip.disabled=true
   try{
    const blob=await albumZip(album,(n,count)=>hint.textContent='Préparation · '+n+' / '+count)
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob);a.download='album.zip';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),60000)
    hint.textContent='Archive prête.'
   }catch{hint.textContent='Téléchargement impossible. Vérifie la connexion et les photos.'}
   finally{zip.disabled=false}
 }
 share.onclick=async()=>{
   const url=new URL(location.href)
   url.hash=album.id?'album-'+album.id:''
   try{
     if(navigator.share)await navigator.share({title:album.heading,url:url.href})
     else {await navigator.clipboard.writeText(url.href);hint.textContent='Lien de l’album copié.'}
   }catch(e){if(e.name!=='AbortError')hint.textContent='Partage indisponible sur cet appareil.'}
 }
 function show(n){
 const photos=album.photos
 i=(n+photos.length)%photos.length
 frame.replaceChildren();picture(frame,photos[i],album.heading)
 hint.textContent=''
 const src=frame.querySelector('img')?.src
 download.hidden=!src||!album.download||preview
 if(src){download.href=src;download.download=photos[i].name||'photo'}
 zip.hidden=!album.zip||preview
 share.hidden=!album.share||preview
 make(frame,'figcaption',photos[i].caption||album.heading)
 counter.textContent=(i+1)+' / '+photos.length
 back.disabled=next.disabled=photos.length===1
 }
 back.onclick=()=>show(i-1);next.onclick=()=>show(i+1)
 dialog.onkeydown=e=>{if(e.key==='ArrowRight')next.click();if(e.key==='ArrowLeft')back.click()}
 frame.ontouchstart=e=>x=e.touches[0].clientX
 frame.ontouchend=e=>{const d=e.changedTouches[0].clientX-x;if(Math.abs(d)>45)show(i+(d<0?1:-1))}
 const panel=make(main,'div',null,'album-filters')
 const year=make(make(panel,'label','Année','album-filter'),'select')
 const filter=make(make(panel,'label','Catégorie','album-filter'),'select')
 const current=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'}).slice(0,4)
 const yearOf=a=>a.date?.slice(0,4)||'undated'
 const years=[...new Set([current,...albums.map(yearOf)])].sort().reverse()
 year.add(new Option('Toutes les années',''))
 for(const y of years)year.add(new Option(y==='undated'?'Sans date':y===current?y+' · année en cours':y,y))
 year.value=current
 filter.add(new Option('Toutes les catégories',''))
 for(const c of page.categories||[])if(albums.some(a=>a.category===c.id))filter.add(new Option(c.name,c.id))
 const holder=make(main,'div')
 function draw(){
  holder.replaceChildren()
  const visible=albums.filter(a=>(!year.value||yearOf(a)===year.value)&&(!filter.value||a.category===filter.value))
  const grid=make(holder,'div',null,'album-grid')
  for(const a of visible){
   const card=make(grid,'button',null,'card album-tile')
   picture(card,a.photos[a.cover]||a.photos[0],a.heading)
   make(card,'strong',a.heading)
   const cat=page.categories?.find(c=>c.id===a.category)
   make(card,'small',[cat?.name,a.date?.split('-').reverse().join('/'),a.photos.length+(a.photos.length===1?' photo':' photos')].filter(Boolean).join(' · '))
   if(a.description)make(card,'span',a.description)
   card.onclick=()=>{album=a;show(0);dialog.showModal()}
  }
  if(!visible.length){
    make(holder,'p',albums.length?'Aucun album pour cette sélection.':'Les premiers albums seront bientôt disponibles.','notice')
    if(albums.length)make(holder,'button','Voir toutes les archives','button').onclick=()=>{filter.value='';year.value='';draw()}
  }
 }
 year.onchange=filter.onchange=draw
 draw()
 function follow(){
  const target=albums.find(a=>a.id&&location.hash==='#album-'+a.id)
  if(!target)return
  year.value=yearOf(target);filter.value='';draw()
  album=target;show(0);if(!dialog.open)dialog.showModal()
 }
 window.addEventListener('hashchange',follow)
 follow()
 }catch{make(main,'p','Impossible de charger les albums. Réessaie dans un instant.')}
})()