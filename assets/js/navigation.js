/* Le lien et sa commande d’ouverture restent deux contrôles indépendants. */
function clubHeader(host, config) {
  const page = location.pathname.split('/').pop() || 'index.html'
  const make = (tag, cls, label) => {
    const node = document.createElement(tag)
    if (cls) node.className = cls
    if (label) node.textContent = label
    return node
  }
  const head = make('div','container head')
  const brand = make('a','brand')
  brand.href = 'index.html'
  const mark = make('img','club-logo')
  mark.src = host.querySelector('.club-logo')?.src || 'assets/img/logo-club.ico'
  mark.alt = ''
  const name = make('span','brand-name','Les Archers')
  name.append(make('span','','de Châteaurenard'))
  brand.append(mark,name)
  const nav = make('nav')
  nav.id = 'main-navigation'
  nav.setAttribute('aria-label','Navigation principale')
  let uid=0
  function control(label, panel, cls) {
    const btn=make('button',cls)
    btn.type='button'
    if(!panel.id) panel.id='sous-menu-'+(++uid)
    btn.setAttribute('aria-controls',panel.id)
    btn.setAttribute('aria-label',label)
    btn.setAttribute('aria-expanded','false')
    btn.onclick=()=>{
      const open=btn.getAttribute('aria-expanded')!=='true'
      close(btn.closest('ul') || head)
      if(open){
        btn.setAttribute('aria-expanded','true')
        panel.classList.add('open')
        if(panel!==nav && !head.classList.contains('compact')){
          panel.classList.remove('reverse')
          if(panel.getBoundingClientRect().right>innerWidth-8)panel.classList.add('reverse')
        }
      }
    }
    return btn
  }
  function close(root){
    root.querySelectorAll('[aria-expanded=true]').forEach(btn=>btn.setAttribute('aria-expanded','false'))
    root.querySelectorAll('.open').forEach(el=>el.classList.remove('open'))
  }
  function list(items,depth){
    const ul=make('ul',depth?'dropdown':'main-menu')
    for(const entry of items){
      if(entry.hidden===true)continue
      if(!/^[a-z0-9][a-z0-9-]*\.html$/.test(entry.url))continue
      const li=make('li'), line=make('div','nav-line'), a=make('a','',entry.label)
      a.href=entry.url
      if(page===entry.url)a.setAttribute('aria-current','page')
      line.append(a);li.append(line)
      if(depth<2&&entry.children?.some(child=>child.hidden!==true)){
        const sub=list(entry.children,depth+1)
        line.append(control('Sous-menu '+entry.label,sub,'disclosure'))
        li.append(sub)
      }
      if(li.querySelector('[aria-current]'))line.classList.add('selected')
      ul.append(li)
    }
    return ul
  }
  nav.append(list(config.items,0))
  const toggle=control('Menu principal',nav,'menu-toggle')
  toggle.textContent='Menu'
  head.append(brand,toggle,nav)
  host.replaceChildren(head)
  function size(){
    const mobile=innerWidth<901
    head.classList.toggle('compact',mobile)
    if(!mobile && head.scrollWidth>head.clientWidth+1)head.classList.add('compact')
    const style=document.documentElement.style, pad=host.offsetHeight+12+'px'
    if(style.scrollPaddingTop!==pad)style.scrollPaddingTop=pad
  }
  new ResizeObserver(size).observe(head)
  new MutationObserver(size).observe(document.documentElement,{attributes:true,attributeFilter:['style']})
  size()
  document.addEventListener('click',e=>{if(!host.contains(e.target))close(head)})
  host.addEventListener('focusout',e=>{if(e.relatedTarget&&!host.contains(e.relatedTarget))close(head)})
  host.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return
    const panel=e.target.closest('li')?.querySelector(':scope > .open')||e.target.closest('.open')
    if(!panel)return
    const button=head.querySelector('[aria-controls="'+panel.id+'"]')
    close(panel.parentElement)
    button.focus()
  })
}
const clubHost=document.querySelector('header.site-header')
if(clubHost)fetch('content/navigation.json',{cache:'no-store'}).then(r=>r.json()).then(data=>{
  if(data.items?.length)clubHeader(clubHost,data)
}).catch(()=>{/* Les liens de secours restent utilisables. */})
