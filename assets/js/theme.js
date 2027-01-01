function clubSettings(){
 const name='Les Archers de Châteaurenard'
 const card=(kind,title,icon,button)=>({kind,title,icon,button,value:'',description:'',enabled:true,color:'#f58216'})
 const defaults={
  contact:{title:'Contact',lead:'Pour toute question sur le club, les entraînements ou les concours, contactez les responsables.',cards:[
   card('email','E-mail','✉','Envoyer un e-mail'),card('phone','Téléphone','☎','Appeler'),
   card('address','Adresse','⌖','Itinéraire'),card('facebook','Facebook','f','Voir la page')]},
  legal:{manager:'',legal:'Hébergement : GitHub Pages.',privacy:"Les informations personnelles collectées via le formulaire d'inscription aux concours sont utilisées uniquement pour gérer les inscriptions, sous réserve de la configuration et de la politique de conservation définies par le club.",privacyEmail:''},
  footer:{name,slogan:'Tir à l’arc, une passion à partager',showSlogan:true,showLogo:true,logo:'',logoSize:48,
   background:'#1b1c1d',border:'#f58216',thickness:4,text:'#ffffff',icons:'#f58216',iconSize:22,emailIcon:'✉',socialIcon:'f',showEmail:true,showFacebook:true,padding:14,gap:12,height:64,copyright:name,
   links:[{title:'Contact',value:'contact.html',enabled:true},{title:'Mentions légales',value:'contact.html#mentions-legales',enabled:true},{title:'Confidentialité',value:'contact.html#confidentialite',enabled:true}]},
  theme:{navy:'#1b1c1d',orange:'#f58216',bg:'#ffdab5',brandSize:68,menuSize:17,contentWidth:1250,headerHeight:79,radius:17,logo:'assets/img/logo-club.ico',favicon:'',font:'Système',fontSize:16,margin:15}
 }
 const limits={brandSize:[36,80],menuSize:[14,20],contentWidth:[900,1600],headerHeight:[64,96],radius:[0,32],fontSize:[14,21],margin:[8,32],logoSize:[28,86],thickness:[0,10],iconSize:[16,34],padding:[6,32],gap:[4,28],height:[40,140]}
 function destination({kind,value}){
  if(!value)return ''
  if(kind==='email')return /^[^\s@?&#:]+@[^\s@?&#:]+\.[a-z]{2,}$/i.test(value)&&!value.includes('%')?'mailto:'+value:''
  if(kind==='phone')return /^\+?[0-9 .()-]{6,24}$/.test(value)?'tel:'+value.replace(/[^+0-9]/g,''):''
  if(kind==='address')return 'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(value)
  if(!kind&&/^[a-z0-9-]+\.html(#[a-z0-9-]+)?$/.test(value))return value
  try{
   const url=new URL(value)
   if(url.protocol!=='https:'||url.username||url.password||/(^|\.)instagram\.com$/i.test(url.hostname))return ''
   if(kind==='facebook'&&!/(^|\.)facebook\.com$/i.test(url.hostname))return ''
   return url.href
  }catch{return ''}
 }
 function clean(scope,input){
   const check=(test,key)=>{if(!test)throw Error('Valeur à vérifier · '+key)}
   const str=(s,k,n=200)=>{check(typeof s==='string'&&s.length<=n,k);return s.trim()}
   const color=(s,k)=>{check(/^#[a-f0-9]{6}$/i.test(s),k);return s}
   check(Object.hasOwn(defaults,scope),scope)
   const result={}
   for(const [key,d] of Object.entries(defaults[scope])){
    const v=input[key]??d
    if(Array.isArray(d)){
     check(Array.isArray(v)&&v.length<=60,key)
     result[key]=v.map(x=>{
       const item={title:str(x.title,'titre'),value:str(x.value,'coordonnée ou lien',1024),enabled:x.enabled===true}
       if(key==='cards'){
         check(['email','phone','address','facebook','link'].includes(x.kind),'carte')
         Object.assign(item,{kind:x.kind,button:str(x.button,'bouton'),description:str(x.description,'description',800),icon:str(x.icon,'icône',12),color:color(x.color,'couleur')})
       }
       if(item.value)check(destination(item),item.title||'lien')
       return item
     })
    }else if(typeof d==='boolean')result[key]=v===true
    else if(typeof d==='number'){
     const [lo,hi]=limits[key]
     check(Number.isInteger(v)&&v>=lo&&v<=hi,key+' ('+lo+'–'+hi+')');result[key]=v
    }else if(d.startsWith('#'))result[key]=color(v,key)
    else result[key]=str(v,key,scope==='legal'?12000:800)
   }
   for(const k of ['logo','favicon'])if(result[k])check(/^assets\/img\/[\w.-]+\.(jpg|jpeg|png|ico|webp)$/i.test(result[k]),k)
   if(result.font)check(['Système','Arial','Georgia','Verdana'].includes(result.font),'police')
   if(result.privacyEmail)check(destination({kind:'email',value:result.privacyEmail}),'adresse RGPD')
   if(scope==='footer')for(const required of defaults.footer.links.slice(1))check(result.links.some(l=>l.enabled&&l.title&&l.value===required.value),'lien obligatoire '+required.title)
   return result
 }
 return {defaults,limits,clean,destination,card}
}
function renderClubSite(doc,settings,page,base=''){
 const {defaults,destination}=clubSettings()
 const theme={...defaults.theme,...settings},foot={...defaults.footer,...settings.footer}
 const contact={...defaults.contact,...page?.contact},legal={...defaults.legal,...page?.legal}
 const root=doc.documentElement
 function el(p,t,text='',cls=''){
  const e=doc.createElement(t);e.textContent=text;e.className=cls;p.append(e);return e
 }
 function link(p,text,target){
  const a=el(p,'a',text);a.href=target;a.rel='noopener noreferrer';return a
 }
 const css=(e,obj)=>Object.entries(obj).forEach(([k,v])=>e.style.setProperty('--'+k,v))
 const px=n=>Number(n)+'px'
 css(root,{navy:theme.navy,orange:theme.orange,bg:theme.bg,'brand-size':px(theme.brandSize),'menu-size':px(theme.menuSize),'content-width':px(theme.contentWidth),'header-height':px(theme.headerHeight),'card-radius':px(theme.radius)})
 if(settings.fontSize)doc.body.style.fontSize=px(theme.fontSize)
 doc.body.style.fontFamily=theme.font==='Système'?'':theme.font+',sans-serif'
 if(settings.margin)root.style.setProperty('--club-margin',px(theme.margin))
 if(theme.favicon){
   const icon=doc.querySelector('link[rel="icon"]')||el(doc.head,'link')
   icon.rel='icon';icon.href=base+theme.favicon
 }
 for(const logo of doc.querySelectorAll('.brand img.club-logo'))if(theme.logo)logo.src=base+theme.logo
 const cards=contact.cards.filter(c=>c.enabled&&destination(c))
 const main=doc.querySelector('#club-contact')
 if(main&&page){
   main.replaceChildren()
   el(main,'h1',contact.title||'Contact','page-title')
   if(cards.length&&contact.lead)el(main,'p',contact.lead,'club-intro')
   if(!cards.length)el(main,'p','Les coordonnées du club ne sont pas encore publiées.','club-intro')
   const grid=el(main,'div','','club-contacts')
   for(const c of cards){
     const box=el(grid,'article')
     css(box,{accent:c.color})
     const icon=el(box,'span',c.icon);icon.setAttribute('aria-hidden','true')
     el(box,'h2',c.title)
     if(c.description)el(box,'p',c.description)
     if(!['facebook','link'].includes(c.kind))el(box,'p',c.value)
     link(box,c.button||c.title||'Ouvrir',destination(c))
   }
   const info=el(main,'section','','club-info')
   el(info,'h2','Mentions légales').id='mentions-legales'
   if(legal.manager)el(info,'p','Responsable de publication · '+legal.manager)
   el(info,'p',legal.legal)
   el(info,'h2','Confidentialité').id='confidentialite'
   el(info,'p',legal.privacy)
   if(legal.privacyEmail)link(info,legal.privacyEmail,destination({kind:'email',value:legal.privacyEmail}))
   if(doc.location.hash)doc.getElementById(doc.location.hash.slice(1))?.scrollIntoView()
 }
 const footer=doc.querySelector('.site-footer')
 if(!footer)return
 footer.replaceChildren();footer.classList.add('club-foot')
 css(footer,{base:foot.background,edge:foot.border,lineSize:px(foot.thickness),copy:foot.text,icons:foot.icons,iconSize:px(foot.iconSize),pad:px(foot.padding),gap:px(foot.gap),minHeight:px(foot.height)})
 const wrap=el(footer,'div','','container club-strip')
 if(foot.showLogo&&(foot.logo||theme.logo)){
   const img=el(wrap,'img');img.alt='';img.width=foot.logoSize;img.height=foot.logoSize;img.src=base+(foot.logo||theme.logo);img.onerror=()=>img.remove()
 }
 const brand=el(wrap,'div','','club-sign')
 el(brand,'strong',foot.name)
 if(foot.showSlogan&&foot.slogan)el(brand,'em',foot.slogan)
 const nav=el(wrap,'nav');nav.setAttribute('aria-label','Liens du club')
 for(const [kind,show,icon] of [['email',foot.showEmail,foot.emailIcon],['facebook',foot.showFacebook,foot.socialIcon]]){
   const card=cards.find(c=>c.kind===kind)
   if(show&&icon&&card){
     const a=link(nav,icon,destination(card));a.className='club-social';a.setAttribute('aria-label',card.title||kind)
   }
 }
 for(const l of foot.links)if(l.enabled&&l.title&&destination(l))link(nav,l.title,destination(l))
 if(foot.copyright)el(wrap,'small','© '+new Date().getFullYear()+' '+foot.copyright)
}
;(()=>{
 const read=path=>fetch('content/'+path+'.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null)
 Promise.all([read('theme-settings'),read('pages')]).then(([theme,pages])=>{
   const page=pages?.pages?.find(p=>p.slug==='contact.html')
   renderClubSite(document,theme||{},page)
 })
})()
