function teamNode(parent,tag,cls,text){
 const e=document.createElement(tag);e.className=cls||'';e.textContent=text||'';parent.append(e);return e
}
function portrait(parent,src,style){
 const frame=teamNode(parent,'span','portrait')
 frame.setAttribute('aria-hidden','true')
 frame.innerHTML='<svg viewBox="0 0 100 100"><circle cx="50" cy="36" r="18"/><path d="M17 92Q17 60 50 60T83 92Z"/></svg>'
 const fallback=style.standard==='logo'?'assets/img/logo-club.ico':style.standard==='custom'?style.custom:''
 function attempt(url,next){
  if(!url||!(url==='assets/img/logo-club.ico'||/^data:image\/jpeg;base64,/.test(url))){if(next)attempt(next);return}
  const img=new Image()
  img.alt=''
  img.onload=()=>frame.replaceChildren(img)
  img.onerror=()=>{if(next)attempt(next)}
  img.src=url
 }
 attempt(src,fallback)
 return frame
}
function renderTeam(root,data){
 root.replaceChildren()
 const s=data.style
 for(const [k,v] of Object.entries({ink:s.ink||'var(--navy)',accent:s.accent||'var(--orange)',paper:s.paper||'#ffffff',size:s.avatar+'px',width:s.width+'px'}))root.style.setProperty('--team-'+k,v)
 teamNode(root,'h1','page-title',data.title)
 if(data.lead)teamNode(root,'p','lead',data.lead)
 for(const group of data.groups){
  const area=teamNode(root,'section','team-group')
  teamNode(area,'h2','',group.name)
  for(const level of data.levels.filter(l=>l.group===group.id)){
   const members=data.people.filter(p=>p.level===level.id&&!p.deleted&&p.visible!==false)
   if(!members.length)continue
   const tier=teamNode(area,'section','team-tier')
   if(level.name!==group.name&&!(members.length===1&&level.name===members[0].role))teamNode(tier,'h3','tier-name',level.name)
   else tier.setAttribute('aria-label',level.name)
   const row=teamNode(tier,'div','team-row')
   for(const p of members){
    const card=teamNode(row,'article','team-card')
    portrait(card,p.photo,s)
    const info=teamNode(card,'div')
    teamNode(info,'strong','',p.role)
    teamNode(info,'span','team-name',[p.first,p.name].filter(Boolean).join(' '))
   }
  }
  if(area.children.length===1)area.remove()
 }
 if(!root.querySelector('.team-group'))teamNode(root,'p','notice','Aucune fiche à afficher.')
}
const teamRoot=document.getElementById('team')
if(teamRoot)fetch('content/dirigeants.json',{cache:'no-store'}).then(r=>r.json()).then(data=>renderTeam(teamRoot,data)).catch(()=>teamRoot.textContent='Organigramme momentanément indisponible.')
