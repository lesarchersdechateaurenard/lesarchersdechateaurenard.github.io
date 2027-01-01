function calendarExports(container,rows,labels){
 container.replaceChildren()
 if(!rows.length)return
 const events=rows.map(e=>{
  const discipline=e.discipline||labels[e.sport]||''
  const ids=(e.fftaIds||[e.ffta]).filter(id=>/^\d+$/.test(id))
  const urls=ids.map(id=>'https://www.ffta.fr/epreuve/'+id)
  const title=e.officialTitles.join(' / ')||e.title||discipline||e.city
  const state={cancelled:'Annulé',postponed:'Reporté',archived:'Archivé'}[e.status]||(e.archived?'Archivé':'Publié')
  return {...e,title,discipline,urls,state,place:[e.city,e.dep&&String(e.dep).padStart(2,'0')].filter(Boolean).join(' · ')}
 })
 const date=s=>s.split('-').reverse().join('/')
 const start=events.map(e=>e.start).sort()[0],end=events.map(e=>e.end).sort().at(-1)
 const name='Concours-'+start+'_'+end
 const note=document.createElement('span')
 note.setAttribute('role','status')
 async function library(file,key){
  if(window[key])return window[key]
  await new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src=new URL(file+'.min.js',calendarExports.base).href
   script.onload=resolve;script.onerror=reject;document.head.append(script)
  })
  return window[key]
 }
 async function excel(){
  const X=await library('exceljs','ExcelJS')
  const book=new X.Workbook()
  const sheet=book.addWorksheet('Concours',{views:[{state:'frozen',ySplit:1}]})
  const headers=['Début','Fin','Concours','Lieu · dép.','Discipline','Club organisateur','Statut','Informations','Mandat',...Array.from({length:Math.max(1,...events.map(e=>e.urls.length))},(_,i)=>'Fiche FFTA '+(i+1))]
  sheet.columns=headers.map((header,i)=>({header,width:[15,15,46,26,26,34,16,45,20][i]||19}))
  const link=(url,text)=>url?{text,hyperlink:url}:''
  for(const e of events){
   const row=sheet.addRow([new Date(e.start),new Date(e.end),e.title,e.place,e.discipline,e.club,e.state,e.info,link(e.mandate,'Voir le mandat'),...e.urls.map(url=>link(url,url.split('/').pop()))])
   row.height=Math.min(405,Math.max(42,16*(1+Math.ceil(Math.max(e.title.length/38,(e.info||'').length/36,(e.club||'').length/26)))))
   for(const i of [1,2])row.getCell(i).numFmt='dd/mm/yyyy'
  }
  sheet.eachRow((row,n)=>{
   row.eachCell({includeEmpty:true},(cell,i)=>{
    const bg=n===1?'1B1C1D':i===1?'FFDBB8':n%2?'F2F4F5':'FFFFFF'
    cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+bg}}
    cell.font={name:'Calibri',size:11,bold:n===1||i===1,color:{argb:n===1?'FFFFFFFF':cell.hyperlink?'FF16518A':'FF1B1C1D'},underline:!!cell.hyperlink}
    cell.alignment={wrapText:true,vertical:'middle',indent:1}
   })
  })
  sheet.getRow(1).height=29
  sheet.autoFilter={from:{row:1,column:1},to:{row:1,column:headers.length}}
  return book.xlsx.writeBuffer()
 }
 async function pdf(){
  const P=await library('pdf-lib','PDFLib')
  const doc=await P.PDFDocument.create()
  doc.setTitle('Calendrier des concours · Les Archers de Châteaurenard')
  const regular=await doc.embedFont(P.StandardFonts.Helvetica),bold=await doc.embedFont(P.StandardFonts.HelveticaBold)
  const supported=new Set(regular.getCharacterSet())
  const clean=s=>Array.from(String(s||'').normalize('NFC').replace(/\s+/g,' '),c=>supported.has(c.codePointAt(0))?c:'?').join('')
  const ink=P.rgb(.106,.11,.114),white=P.rgb(1,1,1),orange=P.rgb(.96,.51,.086)
  let page,y
  const text=(s,x,y,size=10,font=regular,color=ink)=>page.drawText(clean(s),{x,y,size,font,color})
  const rect=(x,y,width,height,color)=>page.drawRectangle({x,y,width,height,color})
  function begin(){
   page=doc.addPage([595,842])
   rect(0,766,595,76,ink);rect(0,762,595,4,orange)
   text('LES ARCHERS DE CHÂTEAURENARD',28,816,10,bold,orange)
   text('Calendrier des concours',28,783,23,bold,white)
   text(events.length+' concours',460,812,12,bold,white)
   text(date(start)+' – '+date(end),448,786,10,regular,white)
   text('Sélection régionale  /  Vérifiez les horaires sur les fiches officielles.',28,22,9)
   text('Page '+doc.getPageCount(),520,22,9,bold)
   y=744
  }
  function lines(s,width,font=regular,size=10){
   const result=[]
   let line=''
   for(const word of clean(s).split(' ')){
    if(line&&font.widthOfTextAtSize(line+' '+word,size)>width){result.push(line);line=''}
    if(line)line+=' '
    for(const c of word){
     if(font.widthOfTextAtSize(line+c,size)>width){result.push(line);line=''}
     line+=c
    }
   }
   if(line)result.push(line)
   return result
  }
  begin()
  for(const e of events){
   const title=lines(e.title,420,bold,12)
   const details=[e.place,[e.club,e.discipline].filter(Boolean).join(' · '),e.info].flatMap(s=>lines(s,415))
   const links=[...e.urls,...(e.mandate?[e.mandate]:[])]
   const height=Math.max(70,23+title.length*15+details.length*13+Math.ceil(links.length/4)*16)
   if(y-height<42)begin()
   rect(28,y-height,539,height,P.rgb(.955,.96,.965));rect(28,y-height,4,height,orange)
   text(date(e.start),41,y-19,11,bold)
   if(e.end!==e.start)text('au '+date(e.end),41,y-34)
   text(e.state,41,y-53,10,bold)
   let pos=y-19
   for(const line of title){text(line,135,pos,12,bold);pos-=15}
   for(const line of details){text(line,135,pos);pos-=13}
   links.forEach((url,i)=>{
    const x=135+(i%4)*105,baseline=pos-4-Math.floor(i/4)*16
    text(i===e.urls.length?'Mandat':'FFTA '+url.split('/').pop(),x,baseline,9,bold,P.rgb(.57,.22,0))
    const annotation=doc.context.obj({Type:'Annot',Subtype:'Link',Rect:[x,baseline-3,x+99,baseline+10],Border:[0,0,0],A:{S:'URI',URI:P.PDFHexString.fromText(url)}})
    page.node.addAnnot(doc.context.register(annotation))
   })
   y-=height+9
  }
  return doc.save()
 }
 async function ics(){
  const enc=new TextEncoder()
  const escape=s=>String(s).replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,'\\$&')
  const compact=s=>s.replaceAll('-','')
  const now=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
  const out=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Archers de Chateaurenard//Concours//FR','CALSCALE:GREGORIAN']
  for(const e of events){
   const key=e.key||JSON.stringify([e.start,e.end,e.city,e.title,e.club,e.sport])
   const uid=Array.from(enc.encode(key),b=>b.toString(16).padStart(2,'0')).join('')
   const next=new Date(Date.parse(e.end)+86400000).toISOString().slice(0,10)
   const desc=[e.club,e.discipline,e.info,...e.urls,e.mandate].filter(Boolean).join('\n')
   const status=e.status==='cancelled'?'CANCELLED':e.status==='postponed'?'TENTATIVE':'CONFIRMED'
   out.push('BEGIN:VEVENT','UID:'+uid+'@lesarchersdechateaurenard.github.io','DTSTAMP:'+now,
    'DTSTART;VALUE=DATE:'+compact(e.start),'DTEND;VALUE=DATE:'+compact(next),
    'SUMMARY:'+escape((status==='CONFIRMED'?'':e.state+' · ')+e.title),
    'LOCATION:'+escape(e.place),'DESCRIPTION:'+escape(desc),'STATUS:'+status)
   if(e.urls.length)out.push('URL:'+e.urls[0])
   out.push('END:VEVENT')
  }
  out.push('END:VCALENDAR')
  return out.map(line=>{
   let bytes=0,folded=''
   for(const c of line){
    const n=enc.encode(c).length
    if(bytes+n>75){folded+='\r\n ';bytes=1}
    folded+=c;bytes+=n
   }
   return folded
  }).join('\r\n')+'\r\n'
 }
 container.append('Exporter la sélection')
 for(const [label,ext,type,make] of [['Excel','xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',excel],['PDF','pdf','application/pdf',pdf],['Agenda (.ics)','ics','text/calendar;charset=utf-8',ics]]){
  const button=document.createElement('button')
  button.type='button';button.textContent=label
  button.onclick=async()=>{
   button.disabled=true;note.textContent='Préparation…'
   try{
    const blob=new Blob([await make()],{type})
    const link=document.createElement('a')
    link.href=URL.createObjectURL(blob);link.download=name+'.'+ext
    container.append(link);link.click();link.remove()
    setTimeout(()=>URL.revokeObjectURL(link.href),60000)
    note.textContent=''
   }catch{note.textContent='Export impossible. Recharge la page et réessaie.'}
   finally{button.disabled=false}
  }
  container.append(button)
 }
 container.append(note)
}
calendarExports.base=document.currentScript.src
