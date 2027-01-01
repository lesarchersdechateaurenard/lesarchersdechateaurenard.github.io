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
 if(!hero.querySelector('img'))hero.insertAdjacentHTML('afterbegin',`<svg class="track" viewBox="0 0 1400 300" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs><pattern id="dots" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1" fill="#ffffff38"/></pattern></defs>
<path fill="url(#dots)" d="M0 0H415L250 300H0zM1150 0H1400V300H1000z"/>
<path fill="#f58216" d="M0 0H265L75 300H0z M285 0H303L113 300H95z M1310 0H1400V300H1120z"/>
<path fill="#fff" d="M0 230L146 0H157L0 248zM318 0H322L132 300H128z"/>
<g transform="translate(1280 160) skewX(-14)" stroke="#202123" stroke-width="12" fill="#f58216"><circle r="175"/><circle r="135"/><circle r="95"/><circle r="55"/><circle r="16" fill="#202123"/></g>
<g transform="translate(1280 160) rotate(23)"><path d="M0 0H-295" stroke="#181819" stroke-width="12"/><path d="M-5 0H-295" stroke="white" stroke-width="4"/><path fill="#fff" d="M-220 -5L-249 -23H-310L-290 -5z M-220 5L-249 23H-310L-290 5z"/></g></svg>`)
 const copy=add(hero,'div','container')
 if(page.eyebrow)add(copy,'strong','',page.eyebrow)
 const title=add(copy,'h1','',page.title)
 if(page.title==='Les Archers de Châteaurenard'){
  title.textContent='Les Archers '
  add(title,'em','','de Châteaurenard')
 }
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
   link.href=a.id?'actualites.html?id='+encodeURIComponent(a.id):'actualites.html#article-'+articles.indexOf(a)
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
 const icons=['M22 12a10 10 0 1 1-10-10 M18 12a6 6 0 1 1-6-6 M12 12l7-7 M17 7V4l4-3v3h3l-4 3z','M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M19 8v6 M16 11h6','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2','M2 5h20v14H2z M2 6l10 7L22 6']
 for(const c of cards){
  if(c.hidden||!/^([a-z0-9-]+)\.html$/.test(c.link_url))continue
  const link=add(links,'a');link.href=c.link_url
  const icon=icons[c===cards.at(-1)?3:c===cards.at(-2)?2:cards.indexOf(c)]||icons[0]
  link.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icon+'"/></svg>')
  const label=add(link,'div')
  add(label,'h3','',c.title)
  if(c.text)link.title=c.text.replaceAll('**','')
  if(c.text)add(link,'p','',c.text.replaceAll('**','').replace(/\n+/g,' '))
  add(label,'span','',(c.link_label||'Découvrir')+' →')
 }
 host.replaceChildren(root)
}
async function loadHome(){
 const read=async name=>(await fetch('content/'+name+'.json',{cache:'no-store'})).json()
 const [data,news]=await Promise.all([read('pages'),read('actualites').catch(()=>({actualites:[]}))])
 renderHome(document.getElementById('home'),data.pages.find(p=>p.slug==='index.html'),news.actualites)
}
loadHome().catch(()=>console.warn('Accueil indisponible'))
