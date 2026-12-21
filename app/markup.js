import {lengthText,decimal,measureInput,readInput} from './units.js?v=69017ce6354b'
import {$,action,esc,field,notify} from './ui.js?v=69017ce6354b'
import {preview} from './store.js?v=69017ce6354b'

export const markLabel=m=>m.mm?(m.tool==='scale'?'Эталон ':'')+lengthText(m.mm):m.text
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function marked(f,src,waiting=[]){
  const k=Math.max(f.width,f.height)/760
  const dot=(p,color='#f5cb86')=>`<circle cx="${p.x}" cy="${p.y}" r="${6*k}" stroke="#231f1a" stroke-width="${2*k}" fill="${color}"/>`
  const placed=[]
  function label(p,t){
    if(!t)return ''
    const w=Math.min(f.width/2,(t.length*6+5)*k)
    const x=Math.min(f.width-w,Math.max(w,p.x))
    let y=p.y<36*k?p.y+29*k:p.y-12*k
    for(let i=0;i<8;i++){
      if(!placed.some(q=>Math.abs(x-q.x)<q.w+w&&Math.abs(y-q.y)<25*k))break
      y+=p.y<f.height/2?31*k:-31*k
      if(Math.abs(y-p.y)<20*k)y+=31*k
    }
    placed.push({x,y,w})
    return `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial" font-size="${20*k}" font-weight="600" stroke="#181911" stroke-width="${6*k}" stroke-linejoin="round" fill="white" paint-order="stroke">${esc(t)}</text>`
  }
  function mark(m,i){
    const points=m.pts.map(p=>[p.x,p.y].join(',')).join(' ')
    const color=m.tool==='scale'?'#65d8be':m.tool==='poly'?'#8ed0ff':'#ffce7e'
    const tag=m.tool==='poly'?'polygon':'polyline'
    const textPos=m.pts.length===2?{x:(m.pts[0].x+m.pts[1].x)/2,y:(m.pts[0].y+m.pts[1].y)/2}:m.pts[0]
    return `<g data-index="${i}"><${tag} points="${points}" stroke="#222" stroke-width="${5*k}" fill="none"/><${tag} points="${points}" fill="${tag==='polygon'?'#70bdee33':'none'}" stroke="${color}" stroke-width="${3*k}"/>${m.pts.map(p=>dot(p,color)).join('')}${label(textPos,markLabel(m))}</g>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f.width} ${f.height}" width="${f.width}" height="${f.height}"><image href="${src}" width="${f.width}" height="${f.height}"/><g class="ink">${f.marks.map(mark).join('')}${waiting.length?mark({pts:waiting,text:''},-1):''}</g></svg>`
}
function recalc(f){
  const ref=f.marks.find(m=>m.tool==='scale')
  f.ratio=ref?ref.mm/distance(...ref.pts):null
  for(const m of f.marks){
    if(m.tool==='line'&&f.isPlan){
      m.mm=f.ratio?Math.round(distance(...m.pts)*f.ratio):null
      m.text=m.mm?lengthText(m.mm):'Линия'
    }
    if(m.tool==='poly')m.text=f.ratio?'Контур':'Без масштаба'
  }
}
function normalize(pts,ratio){
  const minX=Math.min(...pts.map(p=>p.x)),minY=Math.min(...pts.map(p=>p.y))
  return pts.map(p=>({x:Math.round((p.x-minX)*ratio),y:Math.round((p.y-minY)*ratio)}))
}
export async function markup(el,ctx,index){
  const f=ctx.p.files[index]
  if(!f)return ctx.back()
  const src=await preview(f.id)
  if(!src)throw Error('Файл недоступен')
  const history=[]
  let tool='point',waiting=[],drag,zoom=1
  const tools={point:'Подпись',line:'Линия',known:'Размер',scale:'Масштаб',poly:'Контур',pan:'Обзор',move:'Перенести',remove:'Удалить'}
  const tips={point:'Введите подпись и отметьте место на снимке.',line:'Нажмите в начале и конце отрезка.',known:'Введите размер в метрах и укажите две точки.',scale:'Укажите известную длину и два конца одной стены.',poly:'Отметьте углы по порядку, затем замкните контур.',pan:'Прокручивайте увеличенный чертёж пальцем или мышью.',move:'Потяните за точку, чтобы переместить её.',remove:'Нажмите на отметку или её подпись.'}
  function snapshot(){history.push(structuredClone(f.marks));if(history.length>60)history.shift()}
  function changed(){recalc(f);ctx.save();paint()}
  function paint(){
    const board=$('.board',el)
    board.innerHTML=marked(f,src,waiting)
    const svg=$('svg',board)
    svg.style.width='min('+zoom*100+'%, '+65*zoom*f.width/f.height+'svh)'
    svg.style.touchAction=tool==='pan'?'auto':'none'
    svg.style.margin='0 auto'
    $('.scaleval',el).textContent=f.ratio?'1 пиксель = '+decimal(f.ratio/1000,6)+' м · измеряйте линии на плане':f.isPlan?'Задайте масштаб по известной стене.':'Для фото с перспективой указывайте размеры вручную.'
    $('[data-do=apply]',el).hidden=!(f.ratio&&f.marks.some(m=>m.tool==='poly'))
    $('[data-do=undo]',el).disabled=!history.length&&!waiting.length
    $('.marks',el).innerHTML=f.marks.map((m,i)=>`<button class="b" data-del="${i}">${esc(markLabel(m))}　×</button>`).join('')
  }
  function controls(){
    $('.toolset',el).innerHTML=Object.entries(tools).filter(([id])=>!['scale','poly'].includes(id)||f.isPlan).map(([id,t])=>action(t,id,tool===id?'active':'')).join('')
    $('.hint',el).textContent=tips[tool]
    $('.toolinput',el).innerHTML=tool==='point'?`<input aria-label="Подпись" list="labels" maxlength="40" placeholder="Например, вода"><datalist id="labels">${['Розетка','Вода','Слив','Вентиляция','Газ','Угол'].map(x=>'<option>'+x+'</option>').join('')}</datalist>`:tool==='poly'?action('Замкнуть контур','finish'):['scale','known'].includes(tool)?measureInput('mm','Длина, м',undefined,1,50000,'required'):''
    paint()
  }
  el.innerHTML=`<div class="row spread"><h1>Разметка</h1>${action('Готово','done','primary')}</div>
  <p>${esc(f.name)}${f.type==='pdf'?' · первая страница PDF':''}</p>
  <div class="row"><label class="check"><input id="flatplan" type="checkbox" ${f.isPlan?'checked':''}> Плоский план без перспективы</label>${action('Отменить','undo')+action('−','out')+action('+','in')}</div>
  <div class="toolset row"></div><div class="row"><div class="toolinput"></div><span class="hint"></span></div>
  <div class="board"></div><p class="scaleval"></p><div class="row">${action('Перенести контур в замер','apply','primary')}</div><div class="marks row"></div>`
  controls()
  $('#flatplan',el).onchange=e=>{
    f.isPlan=e.target.checked
    if(!f.isPlan){f.marks=f.marks.filter(m=>!['scale','poly'].includes(m.tool));history.length=0;f.marks.filter(m=>m.tool==='line').forEach(m=>{m.text='Линия';delete m.mm})}
    tool=f.isPlan?'scale':'point';waiting=[];changed();controls()
  }
  function remove(i){snapshot();f.marks.splice(i,1);changed()}
  el.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    const id=b.dataset.do
    if(b.dataset.del!==undefined)return remove(+b.dataset.del)
    if(id==='done')return ctx.back()
    if(id in tools){tool=id;waiting=[];controls()}
    if(id==='undo'){if(waiting.length)waiting.pop();else if(history.length)f.marks=history.pop();changed()}
    if(['in','out'].includes(id)){zoom=Math.min(5,Math.max(1,zoom+(id==='in'?.5:-.5)));paint()}
    if(id==='finish'){
      if(!f.ratio||waiting.length<3)return notify('Сначала задайте масштаб и отметьте хотя бы три угла.')
      snapshot()
      f.marks=f.marks.filter(m=>m.tool!=='poly')
      f.marks.push({tool:'poly',pts:waiting,text:'Контур'})
      waiting=[];changed()
    }
    if(id==='apply'){
      const points=normalize(f.marks.find(m=>m.tool==='poly').pts,f.ratio)
      const length=Math.max(...points.map(p=>p.x)),width=Math.max(...points.map(p=>p.y))
      if(!length||!width||Math.max(length,width)>50000||points.some((pt,i)=>distance(pt,points[(i+1)%points.length])<1))return notify('Проверьте контур и масштаб.')
      const r=ctx.p.room
      if(r.fixtures.length&&!confirm('Заменить план комнаты? Отметки на старых стенах будут удалены.'))return
      delete r.area
      Object.assign(r,{length,width,points,fixtures:[],sketch:false})
      if(ctx.p.models.kitchen)ctx.p.models.kitchen.needsReview=true
      ctx.save();ctx.showPlan();notify('Контур и габариты перенесены в план.')
    }
  }
  const board=$('.board',el)
  const locate=e=>{
    const s=$('svg',board)
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(s.getScreenCTM().inverse())
    return {x:Math.max(0,Math.min(f.width,p.x)),y:Math.max(0,Math.min(f.height,p.y))}
  }
  board.onpointerdown=e=>{
    if(tool==='pan'||e.button!==0||!e.isPrimary||!e.target.closest('svg'))return
    const p=locate(e)
    let min=22*f.width/$('svg',board).getBoundingClientRect().width,near
    f.marks.forEach((m,i)=>m.pts.forEach((a,j)=>{if(distance(p,a)<min){near={i,j};min=distance(p,a)}}))
    if(tool==='move'){
      if(!near)return
      snapshot();drag=near;board.setPointerCapture(e.pointerId);return
    }
    if(tool==='remove'){
      const i=near?.i??Number(e.target.closest('[data-index]')?.dataset.index)
      if(i>=0)remove(i)
      return
    }
    const input=$('.toolinput input',el)
    if(input?.name==='mm')readInput(input)
    if(input&&!input.reportValidity())return
    if(tool!=='point'&&waiting.length&&distance(p,waiting.at(-1))<2)return
    waiting.push(p)
    if(tool==='poly'||tool!=='point'&&waiting.length<2)return paint()
    const mm=['scale','known'].includes(tool)?readInput(input):null
    snapshot()
    if(tool==='scale')f.marks=f.marks.filter(m=>m.tool!=='scale')
    f.marks.push({tool,pts:waiting,mm,text:mm?(tool==='scale'?'Эталон ':'')+lengthText(mm):input?.value.trim()||(tool==='point'?'Точка':'Линия')})
    waiting=[];changed()
    if(tool==='scale'){tool='line';controls()}
  }
  board.onpointermove=e=>{
    if(!drag)return
    const m=f.marks[drag.i],p=locate(e)
    if(m.pts.some((other,i)=>i!==drag.j&&distance(p,other)<2))return
    m.pts[drag.j]=p;recalc(f);paint()
  }
  board.onpointerup=board.onpointercancel=()=>{if(drag){drag=null;changed()}}
}
