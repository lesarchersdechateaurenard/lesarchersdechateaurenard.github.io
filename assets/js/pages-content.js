/* Pages du club : contenus éditables depuis Pages CMS.
   Le HTML d'origine sert de solution de secours si le JSON est indisponible. */
(() => {
  const el = (tag, cls, value) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value !== undefined) node.textContent = value;
    return node;
  };
  const array = value => Array.isArray(value) ? value.filter(v => v && typeof v === "object") : [];
  function safeUrl(value, image = false) {
    if (!value) return "";
    try {
      const url = new URL(String(value).trim(), document.baseURI);
      return (image ? ["http:", "https:"] : ["http:", "https:", "mailto:", "tel:"]).includes(url.protocol)
        ? url.href : "";
    } catch { return ""; }
  }
  function asset(value) {
    return safeUrl(value, true);
  }
  function inline(parent, value) {
    // Crée des nœuds DOM plutôt que d'insérer du HTML issu du CMS.
    const re = /(!?)\[([^\]]*)\]\(([^)]+)\)|\*\*([^*]+)\*\*|__([^_]+)__|\*([^*]+)\*|_([^_]+)_|`([^`]+)`/g;
    const source = String(value || "");
    let last = 0;
    for (const m of source.matchAll(re)) {
      parent.append(document.createTextNode(source.slice(last, m.index)));
      if (m[3] !== undefined) {
        const url = m[1] ? asset(m[3]) : safeUrl(m[3]);
        if (url && m[1]) {
          const img = el("img");
          img.src = url; img.alt = m[2]; img.loading = "lazy";
          img.style.cssText = "max-width:100%;height:auto;border-radius:10px";
          parent.append(img);
        } else if (url) {
          const a = el("a", "", m[2]);
          a.href = url; parent.append(a);
        } else parent.append(document.createTextNode(m[2]));
      } else {
        const strong = m[4] ?? m[5], emphasis = m[6] ?? m[7];
        parent.append(el(strong !== undefined ? "strong" : emphasis !== undefined ? "em" : "code",
          "", strong ?? emphasis ?? m[8]));
      }
      last = m.index + m[0].length;
    }
    parent.append(document.createTextNode(source.slice(last)));
  }
  function markdown(value) {
    const box = el("div", "cms-text");
    let list = null;
    String(value || "").split(/\r?\n/).forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) { list = null; return; }
      const item = trimmed.match(/^([-*+] |\d+\. )(.+)$/);
      if (item) {
        const type = /^\d/.test(item[1]) ? "OL" : "UL";
        if (!list || list.tagName !== type) {
          list = el(type.toLowerCase()); box.append(list);
        }
        const li = el("li"); inline(li, item[2]); list.append(li);
      } else {
        list = null;
        const heading = trimmed.match(/^(#{1,3})\s+(.+)$/);
        const block = el(heading ? (heading[1].length === 1 ? "h2" : "h3") : "p");
        inline(block, heading ? heading[2] : trimmed); box.append(block);
      }
    });
    return box;
  }
  window.renderCmsText = markdown;
  function link(label, url) {
    const a = el("a", "button", label || "En savoir plus");
    const href = safeUrl(url);
    if (href) a.href = href;
    return a;
  }
  function photo(value, alt) {
    const src = asset(value);
    if (!src) return null;
    const img = el("img");
    img.src = src; img.alt = alt; img.loading = "lazy";
    img.style.cssText = "width:100%;height:auto;border-radius:10px";
    return img;
  }
  function renderSection(parent, s) {
    if (s.heading || s.anchor) {
      const h = el("h2", "", s.heading || "");
      if (s.anchor) h.id = String(s.anchor).replace(/^#/, "");
      parent.append(h);
    }
    if (s.type === "notice") {
      const n = el("div", "notice"); n.append(markdown(s.body)); parent.append(n);
    } else if (s.type === "text") {
      parent.append(markdown(s.body));
    } else if (s.type === "button") {
      parent.append(link(s.label, s.url));
    } else if (s.type === "table") {
      const wrap = el("div", "table-wrap"), table = el("table"), thead = el("thead"), tr = el("tr");
      [s.col1_label || "Fonction", s.col2_label || "Nom"].forEach(t => tr.append(el("th", "", t)));
      thead.append(tr); table.append(thead);
      const tbody = el("tbody");
      array(s.rows).forEach(r => {
        const row = el("tr"); row.append(el("td", "", r.col1 || ""), el("td", "", r.col2 || ""));
        tbody.append(row);
      });
      table.append(tbody); wrap.append(table); parent.append(wrap);
    } else if (s.type === "cards") {
      const grid = el("div", "grid");
      array(s.cards).forEach(c => {
        const card = el("article", "card"), img = photo(c.image, c.title || "Photo du club");
        if (img) card.append(img);
        if (c.title) card.append(el("h3", "", c.title));
        if (c.text) card.append(markdown(c.text));
        if (c.link_label && c.link_url) card.append(link(c.link_label, c.link_url));
        grid.append(card);
      });
      parent.append(grid);
    } else if (s.type === "gallery") {
      const grid = el("div", "grid");
      array(s.photos).forEach(p => {
        const img = photo(p.image, p.caption || "Photo des Archers de Châteaurenard");
        if (!img) return;
        const card = el("figure", "card");
        card.append(img);
        if (p.caption) card.append(el("figcaption", "", p.caption));
        grid.append(card);
      });
      if (!grid.children.length) grid.append(el("div", "placeholder", "Les photos seront publiées prochainement."));
      parent.append(grid);
    } else if (s.body) {
      parent.append(markdown(s.body));
    }
  }
  function setText(node, value) {
    if (node && typeof value === "string") node.textContent = value;
  }
  function renderClub(main,page,preview=false){
    const wrapper=el('div','club-profile')
    const sections=array(page.sections)
    const find=type=>sections.find(s=>s.type===type)||{}
    const order=['presentation','gallery','history','disciplines']
    const keys=[...new Set([...(page.layout||'').split(',').filter(k=>order.includes(k)),...order])]
    const head=el('h1','page-title',page.title)
    for(const key of keys){
      const section=find(key)
      if(section.hidden)continue
      const box=el('section','profile-'+key)
      if(key==='presentation'){
        const text=el('div','profile-copy')
        text.append(el('div','profile-kicker',section.heading||'Les Archers de Châteaurenard'),markdown(page.lead))
        for(const extra of sections.filter(s=>!order.includes(s.type)&&s.type!=='cards'&&!s.hidden))renderSection(text,extra)
        const logo=el('img','profile-logo')
        logo.src='assets/img/logo-club.ico';logo.alt=''
        box.append(text,logo)
      }
      if(key==='gallery'){
        for(const g of sections.filter(s=>s.type==='gallery')){
          for(const pic of array(g.photos)){
            if(!pic.image)continue
            const figure=el('figure')
            const img=el('img')
            if(preview&&/^data:image\/jpeg;base64,/.test(pic.image))img.src=pic.image
            else if(asset(pic.image))img.src=asset(pic.image)
            else continue
            img.alt=pic.caption||''
            img.style.objectPosition='50% '+(Number.isFinite(section.focus)?section.focus:50)+'%'
            if(section.fit==='contain')img.style.objectFit='contain'
            figure.append(img)
            if(pic.caption)figure.append(el('figcaption','',pic.caption))
            box.append(figure)
          }
        }
      }
      if(key==='history'&&section.body?.trim()){
        box.append(el('h2','',section.heading||'Histoire du club'),markdown(section.body))
      }
      if(key==='disciplines'&&section.body?.trim()){
        const ul=el('ul')
        for(const name of section.body.split('\n').map(s=>s.trim()).filter(Boolean))ul.append(el('li','',name))
        box.append(el('h2','',section.heading||'Disciplines pratiquées'),ul)
      }
      if(box.children.length)wrapper.append(box)
    }
    const links=el('div','profile-links')
    for(const c of array(find('cards').cards)){
      const a=el('a')
      const url=safeUrl(c.link_url)
      if(url)a.href=url
      a.append(el('h2','',c.title),markdown(c.text),el('span','',c.link_label+' →'))
      links.append(a)
    }
    if(links.children.length)wrapper.append(links)
    main.replaceChildren(head,wrapper)
  }
  function renderVenues(main,page,preview=false){
    const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'})
    const active=x=>x&&!x.hidden&&!x.deleted
    const format=d=>d?d.split('-').reverse().join('/'):''
    function period(start,end){
      if(start&&start===end)return 'Le '+format(start)
      return [start?'Du '+format(start):'',end?'au '+format(end):''].filter(Boolean).join(' ')
    }
    function availability(box,x){
      const label=[x.season,period(x.start,x.end)].filter(Boolean).join(' · ')
      if(label)box.append(el('small','venue-season',label))
      if(!x.closed||x.until&&today>x.until)return
      const title=x.from&&today<x.from?'Fermeture prévue':'Indisponible'
      box.append(el('div','venue-closed',[title,period(x.from,x.until),x.message].filter(Boolean).join(' · ')))
    }
    function picture(box,card){
      const holder=el('div','venue-photo')
      box.append(holder)
      const fallback=()=>{holder.classList.add('venue-placeholder');holder.replaceChildren(el('span','','◎'));holder.setAttribute('aria-hidden','true')}
      const local=/^\/?assets\/img\/[\w.%-]+\.(?:png|jpe?g|gif|webp|avif)$/i.test(card.image)
      if(!local&&!(preview&&/^data:image\/jpeg;base64,/.test(card.image)))return fallback()
      const photo=el('img')
      photo.alt=card.caption||'';photo.onerror=fallback;photo.src=card.image
      holder.append(photo)
    }
    main.replaceChildren(el('h1','page-title',page.title),el('p','lead',page.lead))
    for(const section of array(page.sections)){
      if(section.type==='cards'){
        const grid=el('div','venues')
        for(const card of array(section.cards).filter(active)){
          const slots=array(card.slots).filter(s=>active(s)&&(s.day||s.hours||s.archers||s.closed||array(s.groups).some(active)))
          const text=(card.text||'').replace(slots.length?/Jours et horaires : à compléter\./g:/$/,'').trim()
          if(!card.title&&!text&&!slots.length&&!card.address)continue
          const box=el('article')
          picture(box,card)
          if(card.title)box.append(el('h2','',card.title))
          availability(box,card)
          if(card.address)box.append(el('p','venue-address',card.address))
          if(text)box.append(el('p','',text))
          const maps=card.route||(card.address?'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(card.address):'')
          if(maps)try{
            const url=new URL(maps)
            if(url.protocol==='https:'&&!url.username&&!url.password){
              const a=el('a','venue-route','Itinéraire ↗')
              a.href=url.href;a.rel='noopener noreferrer';a.target='_blank';box.append(a)
            }
          }catch{}
          if(slots.length){
            const list=el('ul')
            for(const slot of slots){
              const row=el('li')
              if(slot.day)row.append(el('strong','',slot.day))
              if(slot.hours)row.append(el('span','',slot.hours))
              const groups=[slot.archers,...array(slot.groups).filter(active).map(g=>g.name)].filter(Boolean)
              if(groups.length)row.append(el('span','venue-group',groups.join(' · ')))
              availability(row,slot)
              if(slot.info)row.append(el('span','venue-group',slot.info))
              list.append(row)
            }
            box.append(list)
          }
          grid.append(box)
        }
        main.append(grid.children.length?grid:el('p','venue-info','Aucun lieu publié pour le moment.'))
      }else if(section.type==='text'&&(section.heading||section.body)){
        const note=el('aside','venue-info')
        if(section.heading)note.append(el('h2','',section.heading))
        if(section.body)note.append(el('p','',section.body))
        main.append(note)
      }else renderSection(main,section)
    }
  }
  async function init() {
    if(document.getElementById("journal"))return;
    try {
      const response = await fetch("content/pages.json", {cache: "no-store"});
      if (!response.ok) return;
      const data = await response.json();
      const last = location.pathname.split("/").filter(Boolean).pop() || "index.html";
      const slug = last.endsWith(".html") ? last : last + ".html";
      const page = array(data.pages).find(p => p.slug === slug)
        || (location.pathname.endsWith("/") ? array(data.pages).find(p => p.slug === "index.html") : null);
      const main = document.querySelector("main");
      if (!page || !main) return;
      if (slug==='horaires.html') return renderVenues(main,page);
      if (slug==='club.html') return renderClub(main,page);
      const sections = array(page.sections);
      const isHome = page.slug === "index.html";
      const isSpecial = ["mandats.html", "departs.html", "resultats.html", "inscriptions.html"].includes(page.slug);
      if (isHome) {
        sections.filter(s => s.type === "gallery").forEach(s => renderSection(main, s));
        const hero = document.querySelector(".hero");
        if (hero) {
          setText(hero.querySelector(".eyebrow"), page.eyebrow);
          setText(hero.querySelector("h1"), page.title);
          setText(hero.querySelector("p"), page.lead);
        }
        const cards = sections.find(s => s.type === "cards");
        const oldGrid = document.querySelector(".portal > div > .grid");
        if (cards && oldGrid) {
          const holder = document.createDocumentFragment();
          renderSection(holder, cards); oldGrid.replaceWith(holder);
        }
        const info = sections.find(s => s.type === "homeinfo");
        const aside = document.querySelector(".portal > aside");
        if (info && aside) {
          setText(aside.querySelector(".section-head"), info.heading || "Infos pratiques");
          const body = aside.querySelector(".section-body");
          if (body) {
            body.replaceChildren(markdown(info.body));
            if (info.label && info.url) body.append(link(info.label, info.url));
          }
        }
        const notice = sections.find(s => s.type === "notice");
        const oldNotice = aside?.querySelector(".notice");
        if (notice && oldNotice) oldNotice.replaceChildren(markdown(notice.body));
      } else if (isSpecial || page.mode === "intro") {
        // Préserve systématiquement les listes de documents et le formulaire.
        setText(main.querySelector("h1"), page.title);
        setText(main.querySelector(".lead"), page.lead);
      } else {
        const fragment = document.createDocumentFragment();
        fragment.append(el("h1", "page-title", page.title || main.querySelector("h1")?.textContent.trim() || ""));
        if (page.lead) fragment.append(el("p", "lead", page.lead));
        sections.forEach(s => renderSection(fragment, s));
        main.replaceChildren(fragment);
        if (location.hash) {
          try { document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView(); } catch {}
        }
      }
      if (page.title) document.title = isHome ? page.title : page.title + " — Les Archers de Châteaurenard";
    } catch (error) {
      console.warn("Contenu CMS momentanément indisponible.", error);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
