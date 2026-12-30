function renderHome(host,page,articles,media=path=>path){
 const root=document.createDocumentFragment()
 function add(parent,tag,cls,text){
  const el=document.createElement(tag)
  if(cls)el.className=cls
  if(text)el.textContent=text
  parent.append(el)
  return el
 }
 const picture=(parent,path)=>{
  if(!/^(?:\/?assets\/img\/[\w.-]+\.(?:png|jpe?g|webp|gif)|data:image\/jpeg;base64,[a-z0-9+/]+=*)$/i.test(path))return
  const img=add(parent,'img')
  img.alt='';img.onerror=()=>img.remove();img.src=media(path)
 }
 const hero=add(root,'section','club-cover')
 if(page.banner?.image){
  picture(hero,page.banner.image)
  hero.style.setProperty('--veil',Math.max(0,Math.min(100,page.opacity??50))/100)
 }
 const copy=add(hero,'div','container')
 if(page.eyebrow)add(copy,'strong','',page.eyebrow)
 add(copy,'h1','',page.title)
 if(page.lead)add(copy,'p','',page.lead)
 const main=add(root,'main','container')
 const heading=add(main,'div','home-heading')
 add(heading,'h2','',page.newsHeading||'Actualités du club')
 add(heading,'a','',page.newsLink||'Voir toutes les actualités →').href='actualites.html'
 const pool=articles.filter(a=>(a.status==null||a.status==='published')&&a.published!==false&&a.home!==false&&!a.deletedAt)
 .sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))
 const lead=pool.find(a=>a.featured===true)||pool[0]
 if(!lead)add(main,'p','home-empty','Aucune actualité à afficher.')
 else{
  const feed=add(main,'div','club-feed')
  const recent=pool.filter(a=>a!==lead).slice(0,page.recentCount??3)
  function card(parent,a,first){
   const link=add(parent,'a',first?'feature':'recent')
   link.href='actualites.html#article-'+articles.indexOf(a)
   if(a.image)picture(link,a.image)
   const box=add(link,'div')
   const date=new Date(a.date+'T12:00:00')
   if(first)add(box,'b','',a.featured?'À la une':'Dernière publication')
   if(!isNaN(date))add(box,'time','',date.toLocaleDateString('fr-FR',{dateStyle:'long'}))
   add(box,'h3','',a.titre||'Actualité du club')
   if(a.summary||a.texte)add(box,'p','',a.summary||a.texte)
   add(box,'span','','Lire la suite →')
  }
  card(feed,lead,true)
  if(recent.length){
   const side=add(feed,'div','club-side')
   recent.forEach(a=>card(side,a,false))
  }
 }
 const links=add(main,'div','club-links')
 const section=t=>page.sections.find(s=>s.type===t)||{}
 const info=section('homeinfo'),notice=section('notice')
 const cards=[...(section('cards').cards||[]),{title:info.heading,text:info.body,link_url:info.url,link_label:info.label,hidden:info.hidden},
 {title:notice.heading||'Contact',text:notice.body,link_url:notice.url||'contact.html',link_label:notice.label||'Contacter le club',hidden:notice.hidden}]
 for(const c of cards){
  if(c.hidden||!/^([a-z0-9-]+)\.html$/.test(c.link_url))continue
  const link=add(links,'a');link.href=c.link_url
  add(link,'h3','',c.title)
  if(c.text)add(link,'p','',c.text.replaceAll('**','').replace(/\n+/g,' '))
  add(link,'span','',(c.link_label||'Découvrir')+' →')
 }
 host.replaceChildren(root)
}
async function loadHome(){
 const read=async name=>(await fetch('content/'+name+'.json',{cache:'no-store'})).json()
 const [data,news]=await Promise.all([read('pages'),read('actualites').catch(()=>({actualites:[]}))])
 renderHome(document.getElementById('home'),data.pages.find(p=>p.slug==='index.html'),news.actualites)
}
loadHome().catch(()=>console.warn('Accueil indisponible'))
