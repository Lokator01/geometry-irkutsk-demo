import {details,modelFor} from './ui.js?v=69017ce6354b'
import {canvasJPEG,decode,preview,download} from './store.js?v=69017ce6354b'
import {plan,walls,fixtureText} from './measure.js?v=69017ce6354b'
import {marked,markLabel} from './markup.js?v=69017ce6354b'

function dxf(r){
  const data=['0','SECTION','2','HEADER','9','$ACADVER','1','AC1009','9','$MEASUREMENT','70',1,'0','ENDSEC','0','SECTION','2','ENTITIES']
  const line=(a,b,layer)=>data.push(0,'LINE',8,layer,10,a.x,20,-a.y,30,0,11,b.x,21,-b.y,31,0)
  const edges=walls(r)
  edges.forEach(w=>line(w.a,w.b,'WALLS'))
  r.fixtures.forEach(f=>{
    const w=edges[f.wall]
    if(w)line(w.at(f.offset),w.at(f.offset+f.width),f.type==='Окно'?'WINDOW':f.type==='Дверь'?'DOOR':'NOTES')
  })
  data.push(0,'ENDSEC',0,'EOF','')
  return new Blob([data.join('\r\n')],{type:'application/dxf'})
}
async function jpeg(svg){
  const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}))
  try{return canvasJPEG(await decode(url))}finally{URL.revokeObjectURL(url)}
}
const load=src=>new Promise((resolve,reject)=>{
  const s=document.createElement('script')
  s.src=src;s.onload=resolve;s.onerror=()=>reject(Error('Проверьте загрузку модулей PDF.'));document.head.append(s)
})
export async function sheet(p){
  if(!window.PDFLib)await load('./vendor/pdf-lib.min.js?v=69017ce6354b')
  if(!window.fontkit)await load('./vendor/fontkit.min.js?v=69017ce6354b')
  const {PDFDocument,rgb}=window.PDFLib
  const doc=await PDFDocument.create()
  doc.registerFontkit(window.fontkit)
  const font=await doc.embedFont(await (await fetch('./vendor/DejaVu.ttf')).arrayBuffer())
  const chars=new Set(font.getCharacterSet())
  const clean=s=>Array.from(String(s)).map(c=>chars.has(c.codePointAt(0))?c:' ').join('')
  let page,y
  const dark=rgb(.13,.14,.12),warm=rgb(.49,.34,.18)
  function start(){
    page=doc.addPage([595,842]);y=756
    page.drawText(clean('Геометрия   /   '+p.id),{x:42,y:796,font,size:12,color:warm})
    page.drawText(clean('Предварительные данные. Нужен контрольный замер.     '+doc.getPageCount()),{x:42,y:28,font,size:9,color:warm})
  }
  function line(text,size=11,color=dark){
    let s=''
    for(const ch of clean(text)){
      if(font.widthOfTextAtSize(s+ch,size)>506){
        const i=s.lastIndexOf(' ')
        put(i>0?s.slice(0,i):s)
        s=i>0?s.slice(i+1):''
      }
      s+=ch
    }
    if(s)put(s)
    function put(t){
      if(y-size<50)start()
      page.drawText(t,{x:42,y,font,size,color});y-=size+6
    }
  }
  const rows=obj=>Object.entries(obj).forEach(([k,v])=>{if(v)line(k+'  ·  '+(Array.isArray(v)?v.join(', '):v))})
  async function picture(src,max=325){
    const img=await doc.embedJpg(src)
    const k=Math.min(510/img.width,max/img.height),height=img.height*k
    if(y-height<50)start()
    page.drawImage(img,{x:42,y:y-height,width:img.width*k,height})
    y-=height+20
  }
  start();line('Замерный лист',23);y-=12
  rows(details(p));y-=10
  if(p.room.length&&p.room.width){
    await picture(await jpeg(plan(p.room)),275)
    p.room.fixtures.forEach((f,i)=>line(i+1+'. '+fixtureText(f)))
  }
  const model=modelFor(p)
  if(model||Object.keys(p.answers).length){
    if(y<140)start();else y-=14;line('Параметры мебели',16,warm)
    rows(p.answers);rows(model?.description||{})
    if(model?.preview)await picture(canvasJPEG(await decode(model.preview)))
  }
  for(const f of p.files){
    start();line(f.name,15);y-=10
    if(f.type==='pdf')line('Показана первая страница PDF')
    const src=await preview(f.id)
    if(src)await picture(await jpeg(marked(f,src)),490)
    f.marks.forEach(m=>line(markLabel(m)))
  }
  return new Blob([await doc.save()],{type:'application/pdf'})
}
export async function output(p,format){
  const file=format==='pdf'?await sheet(p):format==='dxf'?dxf(p.room):new Blob([JSON.stringify(p,null,2)],{type:'application/json'})
  download(file,p.id+'.'+format)
}
