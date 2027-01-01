// Ce rendu est également utilisé dans la prévisualisation privée.
const ClubResults = (() => {
 const categories=['Salle 18 m','Spécial Jeunes','TAE National','TAE International','DR','DRA','Para-tir à l’arc','Autres compétitions']
 const season=date=>{
   if(!date)return ''
   const start=Number(date.slice(0,4))-(date.slice(5,7)<'09'?1:0)
   return start+'–'+(start+1)
 }
 const fmt=d=>d?d.slice(0,10).split('-').reverse().join('/'):''
 const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
 function draw(root,data,preview=false){
   const {settings={},resultats=[]}=data
   const rows=resultats.map(r=>({...r,saison:r.saison||season(r.date),docs:r.docs?.length?r.docs:r.fichier?[{titre:'Classement',url:r.fichier}]:[]}))
   rows.sort((a,b)=>(b.date||'').localeCompare(a.date||''))
   function add(parent,tag,text='',cls=''){
     const e=document.createElement(tag)
     e.textContent=text;e.className=cls;parent.append(e);return e
   }
   function media(raw){
     if(!raw)return ''
     if(preview&&raw.startsWith('blob:'))return raw
     try{
       const u=new URL(raw,location.href)
       return u.protocol==='https:'&&!u.username&&!u.password?u.href:''
     }catch{return ''}
   }
   root.replaceChildren()
   for(const name of ['accent','ink']){
     if(/^#[a-f0-9]{6}$/i.test(settings[name]))root.style.setProperty('--result-'+name,settings[name])
     else root.style.removeProperty('--result-'+name)
   }
   add(root,'h1',settings.title||'Résultats et archives','page-title')
   if(settings.message)add(root,'p',settings.message)
   if(!rows.length){
     add(root,'p',settings.empty||'Aucun résultat publié pour le moment.','result-card')
     return
   }
   const filters=add(root,'div','','result-filters')
   const query=add(add(filters,'label','Nom du concours'),'input')
   query.type='search';query.placeholder='Rechercher un concours'
   function filter(label,all,items){
     const sel=add(add(filters,'label',label),'select')
     sel.add(new Option(all,''))
     for(const v of new Set(items.filter(Boolean)))sel.add(new Option(v,v))
     return sel
   }
   const seasons=filter('Saison','Toutes les saisons',rows.map(r=>r.saison))
   const discipline=filter('Discipline','Toutes les disciplines',[...(settings.categories||categories),...rows.map(r=>r.discipline)])
   const list=add(root,'div')
   list.setAttribute('aria-live','polite')
   function card(parent,r,top){
     const article=add(parent,'article','','result-card')
     const image=media(r.image)
     if(image){
       const img=add(article,'img');img.alt='';img.onerror=()=>img.remove();img.src=image
     }
     add(article,'small',[top,r.discipline,r.saison].filter(Boolean).join(' · '))
     add(article,'h3',r.titre)
     add(article,'p',[fmt(r.date),r.lieu].filter(Boolean).join(' · '))
     if(r.description)add(article,'p',r.description)
     for(const doc of r.docs){
       const href=media(doc.url)
       if(!href)continue
       const line=add(article,'div','','result-doc')
       add(line,'strong',doc.titre||'Résultats')
       const open=add(line,'a','Voir le PDF')
       open.href=href;open.target='_blank';open.rel='noopener noreferrer'
       const download=add(line,'a','Télécharger')
       download.href=href;download.download=(doc.titre||'Resultats')+'.pdf'
     }
     if(r.published)add(article,'small','Publié le '+fmt(r.published))
   }
   function render(){
     list.replaceChildren()
     const matches=rows.filter(r=>(!seasons.value||seasons.value===r.saison)&&(!discipline.value||discipline.value===r.discipline)&&normalize(r.titre).includes(normalize(query.value)))
     if(!matches.length)return void add(list,'p','Aucun résultat pour cette recherche.','result-card')
     const current=season(new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'}))
     const recent=matches.filter(r=>!r.archive&&(!r.saison||r.saison===current))
     const first=recent.find(r=>r.featured)||recent[0]||matches[0]
     add(list,'h2',first.featured?'À la une':recent.length?'Dernier résultat':'Archives · '+(first.saison||'Sans saison'))
     card(list,first,'')
     const groups=new Map()
     for(const r of matches){
       if(r===first)continue
       const name=recent.includes(r)?'Cette saison':'Archives · '+(r.saison||'Sans saison')
       if(!groups.has(name)){
         add(list,'h2',name)
         groups.set(name,add(list,'div','','result-grid'))
       }
       card(groups.get(name),r,'')
     }
   }
   filters.addEventListener('input',render)
   render()
 }
 return {draw,season,categories}
})()
