import {roomEntry,lengthText,measureInput,readInput,metres,surfaceText,areaOf} from './units.js?v=69017ce6354b'
import {$,esc,action,btn,options,field,bindSizes,notify} from './ui.js?v=69017ce6354b'
import {bindFiles,uploads} from './attachments.js?v=69017ce6354b'

export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function walls(r){
  const L=r.length||4000,W=r.width||3000
  const pts=r.points?.length&&r.length&&r.width?r.points:[{x:0,y:0},{x:L,y:0},{x:L,y:W},{x:0,y:W}]
  return pts.map((a,i)=>{
    const b=pts[(i+1)%pts.length],len=Math.max(.001,distance(a,b))
    return {a,b,len,at:d=>({x:a.x+(b.x-a.x)*d/len,y:a.y+(b.y-a.y)*d/len})}
  })
}
export const types=['Окно','Дверь','Ниша','Выступ','Вода','Канализация','Розетка','Вентиляция','Радиатор','Примечание']
const colors=['#5aa6d2','#bc754d','#966457','#966457','#3199b1','#2a8c82','#d39437','#8d7e9c','#ce6354','#575952']
export function plan(r){
  const L=r.length||4000,W=r.width||3000
  const k=Math.min(580/L,340/W),dx=(780-L*k)/2,dy=(510-W*k)/2
  const pos=p=>[dx+p.x*k,dy+p.y*k]
  const edges=walls(r)
  return `<svg class="floorplan" xmlns="http://www.w3.org/2000/svg" width="780" height="510" viewBox="0 0 780 510">
    <defs><pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#dedbd1"/></pattern></defs>
    <rect width="780" height="510" fill="#f3f1ea"/><rect width="780" height="510" fill="url(#grid)"/>
    <polygon points="${edges.map(w=>pos(w.a).join(',')).join(' ')}" fill="#fffdf8" stroke="#393a35" stroke-width="9" stroke-linejoin="round"/>
    <g font-size="18" font-family="Arial" text-anchor="middle" fill="#363831">
    ${edges.map(({len,at,a,b},i)=>{
      const [x,y]=pos(at(len/2)),ang=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI
      const flip=ang>90||ang<=-90
      return `<g transform="translate(${x},${y}) rotate(${ang})"><path d="M${-len*k/2} -14v-14v7h${len*k}v7v-14" stroke="#84795c" fill="none"/>
      <text transform="translate(0,-39) rotate(${flip?180:0})" y="6">${i+1} · ${lengthText(len)}</text></g>`
    }).join('')}
    ${areaOf(r)&&!r.points?.length?`<text x="390" y="255" text-anchor="middle" font-size="32" font-weight="600">${surfaceText(areaOf(r))}</text>${r.area?'<text x="390" y="287" text-anchor="middle" fill="#736b5e" font-size="16">Примерные стороны</text>':''}`:''}
    ${r.fixtures.map((f,i)=>{
      const wall=edges[f.wall]
      if(!wall)return ''
      const [x,y]=pos(wall.at(f.offset)),[u,v]=pos(wall.at(f.offset+f.width))
      const c=colors[types.indexOf(f.type)]
      return `<g data-fixture="${i}" style="cursor:pointer"><path d="M${x} ${y}L${u} ${v}" stroke="${c}" stroke-width="14"/><circle cx="${(x+u)/2}" cy="${(y+v)/2}" r="15" fill="${c}"/><text fill="white" x="${(x+u)/2}" y="${(y+v)/2+6}">${i+1}</text></g>`
    }).join('')}</g></svg>`
}
export const fixtureText=f=>`${f.type}, стена ${f.wall+1}, отступ ${lengthText(f.offset)}, ширина ${lengthText(f.width)}${f.height?', высота '+lengthText(f.height):''}${f.note?' · '+f.note:''}`
export function measure(el,ctx,startPlan=false){
  const {p,save}=ctx,r=p.room
  let selected=-1
  const end=ctx.staff?action('Вернуться в карточку','back','primary'):btn('К заявке','order','primary')+(!p.category||['kitchen','wardrobe'].includes(p.category)?btn('Создать в 3D',p.category||'create'):'')
  function persist(){
    delete r.sketch
    if(p.models.kitchen)p.models.kitchen.needsReview=true
    save()
  }
  function show(advanced){
    el.innerHTML=`<div class="row spread"><h1>Предварительный замер</h1>${action('Назад','back','quiet')}</div>
    ${r.sketch?'<p>Сейчас показаны размеры из 3D-эскиза. Проверьте их на месте.</p>':''}
    <p>Достаточно площади в м². Если знаете длину и ширину, укажите их в метрах.</p>
    <div class="row">${action('Размеры и фото','simple',advanced?'':'active')+action('План помещения','advanced',advanced?'active':'')}</div>
    <div class="split ${advanced?'wide':''}"><div>
    ${advanced?`<div class="plan"></div><small>Стены идут по порядку от первого угла. Отступ отсчитывается от начала стены.</small><div class="fixtures"></div>`:`<div class="panel"><h2>Помещение</h2>${roomEntry(r)}
    <label>Особенности и пожелания<textarea name="note" maxlength="1600" placeholder="Например, у окна стоит радиатор">${esc(r.note)}</textarea></label>
    <label class="check"><input name="help" type="checkbox" ${p.contact.help?'checked':''}> Нужна помощь с замером</label></div>`}
    </div><div class="panel">${advanced?`<h2>Размеры комнаты</h2>${roomEntry(r)}<div class="edit"></div>`:`<h2>Фото и планы</h2><p>Снимите стену целиком, углы, окна, двери, трубы и розетки. Подойдёт даже одно фото.</p>${uploads(true)}`}</div></div>
    <div class="row">${end}</div>`
    if(!advanced)bindFiles(el,ctx)
    else {redraw();edit()}
    bindSizes(el,r,()=>{
      persist()
      if(advanced){redraw();edit()}
    })
    el.oninput=e=>{
      const t=e.target
      if(t.name==='note'){r.note=t.value;save()}
      else if(t.name==='help'){p.contact.help=t.checked;save()}
    }
  }
  function redraw(){
    $('.plan',el).innerHTML=plan(r)
    $('.fixtures',el).innerHTML=(!r.length||!r.width?'<p>Пример 4 × 3 м. Введите свои размеры для точного плана.</p>':'')+r.fixtures.map((f,i)=>`<button class="b option" data-fixture="${i}">${i+1}. ${esc(fixtureText(f))}${f.width+f.offset>walls(r)[f.wall]?.len?' · выходит за стену':''}</button>`).join('')
  }
  function edit(){
    const f=r.fixtures[selected]||{type:'Окно',wall:0,offset:0,width:1200,height:1400}
    const edgeOptions=walls(r).map((w,i)=>`Стена ${i+1} · ${lengthText(w.len)}`)
    $('.edit',el).innerHTML=`<form class="fixture"><h2>${selected<0?'Добавить на план':'Изменить отметку'}</h2>
      <div class="duo"><label>Элемент<select name="type">${options(Object.fromEntries(types.map(t=>[t,t])),f.type)}</select></label>
      <label>Расположение<select name="wall">${options(edgeOptions,f.wall)}</select></label></div>
      <div class="sizes">${measureInput('offset','Отступ, м',f.offset,0,50000,'required')+measureInput('span','Ширина, м',f.width,1,50000,'required')+measureInput('rise','Высота, м',f.height,0)}</div>
      ${field('Примечание','remark',f.note,'maxlength="240"')}
      <div class="row"><button class="b primary">${selected<0?'Добавить':'Сохранить'}</button>${selected>=0?action('Удалить','del')+action('Отмена','cancel','quiet'):''}</div></form>`
    const form=$('form',el)
    form.elements.type.onchange=e=>{
      const index=types.indexOf(e.target.value)
      form.elements.span.value=metres([1200,850,600,300,50,80,80,180,850,20][index])
      form.elements.rise.value=metres([1400,2100,0,0,0,0,0,0,600,0][index])
      for(const el of form.querySelectorAll('[data-min]'))readInput(el)
    }
    form.oninput=e=>{if(e.target.hasAttribute('data-min'))readInput(e.target)}
    form.onsubmit=e=>{
      e.preventDefault()
      const a=Object.fromEntries(new FormData(form))
      for(const el of form.querySelectorAll('[data-min]')){a[el.name]=readInput(el)??0;if(!el.reportValidity())return}
      if(!r.length||!r.width)return notify('Укажите площадь или стороны комнаты.')
      if(+a.offset + +a.span>walls(r)[a.wall].len)return notify('Элемент выходит за границы стены. Уточните отступ и ширину.')
      if(+a.rise>r.height)return notify('Высота больше высоты помещения.')
      r.fixtures.splice(selected<0?r.fixtures.length:selected,selected<0?0:1,{type:a.type,wall:+a.wall,offset:+a.offset,width:+a.span,height:+a.rise,note:a.remark})
      selected=-1;persist();redraw();edit()
    }
  }
  el.addEventListener('click',e=>{
    if(!e.target.closest('[data-go],[data-do=simple],[data-do=advanced],.fixture .primary'))return
    const invalid=$('.room-entry input:invalid',el)
    if(invalid){e.preventDefault();e.stopImmediatePropagation();invalid.reportValidity()}
  },true)
  el.onclick=e=>{
    const f=e.target.closest('[data-fixture]')
    if(f){selected=+f.dataset.fixture;edit();$('.edit',el).scrollIntoView({block:'nearest'});return}
    const id=e.target.closest('[data-do]')?.dataset.do
    if(id==='back')ctx.back()
    if(id==='simple'||id==='advanced')show(id==='advanced')
    if(id==='del'||id==='cancel'){
      if(id==='del'){r.fixtures.splice(selected,1);persist()}
      selected=-1;redraw();edit()
    }
  }
  show(startPlan)
}
