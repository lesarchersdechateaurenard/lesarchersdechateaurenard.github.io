(async()=>{
 const main=document.querySelector('main')
 function make(parent,tag,text,cls){
 const node=document.createElement(tag)
 if(text)node.textContent=text
 if(cls)node.className=cls
 parent.append(node);return node
 }
 function picture(parent,p,title){
 const u=new URL(p.image,document.baseURI)
 if(!['https:','http:'].includes(u.protocol))return
 const img=make(parent,'img');img.src=u.href;img.alt=p.caption||title;img.loading='lazy'
 }
 try{
 const r=await fetch('content/pages.json',{cache:'no-store'})
 const page=(await r.json()).pages.find(p=>p.slug==='galerie.html')
 const albums=page.sections.filter(a=>a.type==='gallery'&&!a.hidden&&a.photos?.length)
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
 function show(n){
 const photos=album.photos
 i=(n+photos.length)%photos.length
 frame.replaceChildren();picture(frame,photos[i],album.heading)
 make(frame,'figcaption',photos[i].caption||album.heading)
 counter.textContent=(i+1)+' / '+photos.length
 back.disabled=next.disabled=photos.length===1
 }
 back.onclick=()=>show(i-1);next.onclick=()=>show(i+1)
 dialog.onkeydown=e=>{if(e.key==='ArrowRight')next.click();if(e.key==='ArrowLeft')back.click()}
 frame.ontouchstart=e=>x=e.touches[0].clientX
 frame.ontouchend=e=>{const d=e.changedTouches[0].clientX-x;if(Math.abs(d)>45)show(i+(d<0?1:-1))}
 let count=0
 for(const c of page.categories||[]){
 const group=albums.filter(a=>a.category===c.id)
 if(!group.length)continue
 count++
 make(main,'h2',c.name)
 const grid=make(main,'div',null,'grid')
 for(const a of group){
 const card=make(grid,'button',null,'card album-tile')
 picture(card,a.photos[a.cover]||a.photos[0],a.heading)
 make(card,'strong',a.heading)
 make(card,'small',(a.date?a.date.split('-').reverse().join('/')+' · ':'')+a.photos.length+(a.photos.length===1?' photo':' photos'))
 if(a.description)make(card,'span',a.description)
 card.onclick=()=>{album=a;show(0);dialog.showModal()}
 }
 }
 if(!count)make(main,'p','Les premiers albums seront bientôt disponibles.','notice')
 }catch{make(main,'p','Impossible de charger les albums. Réessaie dans un instant.')}
})()