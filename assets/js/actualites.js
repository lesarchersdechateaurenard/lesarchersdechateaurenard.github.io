function journalNode(parent,tag,cls,text){
 const e=document.createElement(tag);e.className=cls||'';e.textContent=text||'';parent.append(e);return e
}
function journalPhoto(parent,path,alt='',preview=false){
 if(!/^\/?assets\/img\/[\w.-]+\.(jpg|jpeg|webp|png)$/i.test(path)&&!(preview&&/^data:image\/jpeg;base64,/.test(path)))return
 const img=journalNode(parent,'img');img.src=path;img.alt=alt;img.onerror=()=>img.remove()
}
function journalMeta(parent,a,categories){
 const line=journalNode(parent,'div','jmeta')
 const cat=categories.find(c=>c.id===a.category)
 if(cat)journalNode(line,'span','',cat.name)
 if(a.date&&/^\d{4}-\d\d-\d\d$/.test(a.date))journalNode(line,'time','',new Date(a.date+'T12:00:00').toLocaleDateString('fr-FR',{dateStyle:'long'}))
}
function journalArticle(root,a,categories,preview=false){
 const el=journalNode(root,'article','jarticle')
 journalMeta(el,a,categories)
 journalNode(el,'h1','page-title',a.titre)
 journalPhoto(el,a.image,a.titre,preview)
 if(a.summary)journalNode(el,'p','jintro',a.summary)
 if(a.texte)el.append(window.renderCmsText(a.texte))
 const gallery=journalNode(el,'div','jgallery')
 for(const [i,src] of (a.photos||[]).entries()){
  if(a.texte?.includes(']('+src+')')||preview&&a.texte?.includes('](https://preview.invalid/'+i+')'))continue
  journalPhoto(gallery,src,'',preview)
 }
 for(const doc of a.documents||[]){
  if(!/^\/?assets\/docs\/[\w.-]+\.pdf$/i.test(doc.url)&&!(preview&&/^data:application\/pdf;base64,/.test(doc.url)))continue
  const link=journalNode(el,'a','jpdf','PDF · '+doc.name)
  link.href=doc.url;link.download=doc.name
 }
}
function journal(root,data){
 const archive=root.dataset.view==='archives',params=new URLSearchParams(location.search)
 const categories=data.categories||[]
 const list=data.actualites.filter(a=>(a.status==null||a.status==='published')&&a.published!==false&&!a.deletedAt)
 .sort((a,b)=>(b.date||'').localeCompare(a.date||''))
 root.replaceChildren()
 const legacy=location.hash.match(/^#article-(\d+)$/)
 const back=archive?'archives.html':'actualites.html'
 if(params.has('id')||legacy){
  const a=list.find(v=>legacy?v.legacyIndex===Number(legacy[1]):v.id===params.get('id'))
  params.delete('id')
  journalNode(root,'a','jback',archive?'← Retour aux archives':'← Retour aux actualités').href=back+'?'+params
  if(a){journalArticle(root,a,categories);document.title=a.titre+' · Les Archers de Châteaurenard'}
  else journalNode(root,'p','notice','Cette publication est indisponible.')
  return
 }
 const head=journalNode(root,'div','jhead')
 journalNode(head,'h1','page-title',archive?'Archives':'Actualités')
 journalNode(head,'a','jback',archive?'← Actualités':'Voir les archives →').href=archive?'actualites.html':'archives.html'
 const filters=journalNode(root,'div','jfilters')
 function control(tag,name,label){
  const input=journalNode(filters,tag)
  input.setAttribute('aria-label',label)
  if(tag==='select')input.add(new Option(label,''))
  else {input.type='search';input.placeholder=label}
  input.oninput=()=>{input.value?params.set(name,input.value):params.delete(name);show()}
  return input
 }
 const q=control('input','q','Rechercher un article…');q.value=params.get('q')||''
 const cat=control('select','cat','Toutes les catégories')
 for(const c of categories)if(c.active!==false)cat.add(new Option(c.name,c.id))
 cat.value=params.get('cat')||'';if(cat.selectedIndex<0)cat.selectedIndex=0
 let year
 if(archive){
  year=control('select','year','Toutes les années')
  for(const y of new Set(list.map(a=>a.date?.slice(0,4)).filter(Boolean)))year.add(new Option(y,y))
  year.value=params.get('year')||'';if(year.selectedIndex<0)year.selectedIndex=0
 }
 const out=journalNode(root,'div','jgrid')
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 function show(){
  out.replaceChildren()
  const matches=list.filter(a=>(!cat.value||cat.value===a.category)&&(!year?.value||a.date?.startsWith(year.value))&&norm([a.titre,a.texte,a.summary].join(' ')).includes(norm(q.value.trim())))
  const lead=matches.find(a=>a.featured)||matches[0]
  if(!matches.length)return journalNode(out,'p','notice','Aucun article trouvé.')
  const searching=archive||q.value||cat.value
  const items=searching?matches:[lead,...matches.filter(a=>a!==lead)]
  function draw(a,hero){
   const card=journalNode(out,'a','jcard'+(hero?' jhero':''))
   const url=new URLSearchParams(params);url.set('id',a.id)
   card.href=back+'?'+url
   journalPhoto(card,a.image)
   const box=journalNode(card,'div','jcopy')
   if(a.featured)journalNode(box,'b','jtag','À la une')
   journalMeta(box,a,categories)
   journalNode(box,'h2','',a.titre)
   const intro=a.summary||a.texte
   if(intro)journalNode(box,'p','',intro.replace(/!\[[^\]]*\]\([^)]+\)/g,'').replace(/[*_#]/g,''))
   journalNode(box,'span','jmore','Lire la suite →')
  }
  const count=searching?items.length:Math.max(1,Number(data.limit)||6)
  items.slice(0,count).forEach((a,i)=>draw(a,!searching&&!i))
  if(items.length>count){
   const more=journalNode(out,'button','button','Afficher les autres articles')
   more.onclick=()=>{more.remove();items.slice(count).forEach(a=>draw(a,false))}
  }
 }
 show()
}
const journalRoot=document.getElementById('journal')
if(journalRoot)fetch('content/actualites.json',{cache:'no-store'}).then(r=>r.json()).then(data=>journal(journalRoot,data)).catch(()=>journalRoot.textContent='Les articles sont momentanément indisponibles.')
