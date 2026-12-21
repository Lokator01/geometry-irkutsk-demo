import {modelDimensions,areaOf,lengthText,metres,surfaceText,readInput,roomEntry,roomSummary,estimate,measureInput} from './units.js?v=69017ce6354b'
export const $=(s,root=document)=>root.querySelector(s)
export const esc=x=>String(x??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))
export const cats={kitchen:'Кухня',wardrobe:'Шкаф или гардеробная',bath:'Мебель для ванной',living:'Гостиная или ТВ-зона',kids:'Детская мебель',other:'Другая мебель'}
export const options=(obj,selected)=>Object.entries(obj).map(([v,t])=>`<option value="${esc(v)}" ${v===String(selected)?'selected':''}>${esc(t)}</option>`).join('')
export const btn=(title,to,style='')=>`<button type="button" class="b ${style}" data-go="${to}">${title}</button>`
export const action=(title,id,style='')=>`<button type="button" class="b ${style}" data-do="${id}">${title}</button>`
export const field=(title,key,value='',attrs='')=>`<label>${title}<input name="${key}" value="${esc(value)}" ${attrs}></label>`
export const pairs=obj=>`<dl>${Object.entries(obj).filter(([,v])=>v!==undefined&&v!==''&&v!==null).map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(Array.isArray(v)?v.join(', '):v)}</dd></div>`).join('')}</dl>`
let timer
export function notify(msg){
  const n=$('#notice')
  n.hidden=false;n.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>n.hidden=true,5000)
}
export function modal(body){
  const pop=$('#pop')
  pop.innerHTML=`<button type="button" class="close" aria-label="Закрыть" data-do="close">×</button>${body}`
  if(!pop.open)pop.showModal()
  pop.onclick=e=>{
    const {left,right,top,bottom}=pop.getBoundingClientRect()
    if(e.target.closest('[data-do="close"]')||e.target===pop&&(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom))pop.close()
  }
  return pop
}
export const sizeNames={length:'Длина',width:'Ширина',height:'Высота',depth:'Глубина'}
export function sizes(s){
  const area=areaOf(s)
  const dims=Object.entries(sizeNames).filter(([k])=>s[k]&&(!s.area||k==='height')).map(([k,t])=>t+' '+lengthText(s[k]))
  if(s.area)dims.unshift('стороны ≈ '+metres(s.length)+' × '+lengthText(s.width))
  if(area)dims.unshift(surfaceText(area))
  return dims.join(' · ')
}
export const sizeFields=(obj,keys=['length','width','height'])=>`<div class="sizes">${keys.map(k=>measureInput(k,sizeNames[k]+', м',obj[k])).join('')}</div>`
export const roomSize=room=>sizes(room)
export function bindSizes(root,obj,onChange){
  const box=root.querySelector('.room-entry, .sizes')
  if(!box)return
  const update=el=>{
    const n=readInput(el)
    if(Number.isNaN(n)){
      const out=box.querySelector('.room-result')
      if(out)out.textContent=el.validationMessage
      return
    }
    if(el.name==='area'){
      if(n)Object.assign(obj,estimate(n))
      else if(obj.area){delete obj.area;delete obj.length;delete obj.width}
      for(const b of box.querySelectorAll('[data-area]'))b.setAttribute('aria-pressed',String(+b.dataset.area===n))
    }else setDimension(obj,el.name,n)
    const out=box.querySelector('.room-result')
    if(out)out.textContent=roomSummary(obj,box.dataset.entry==='area')
    onChange?.()
  }
  box.oninput=e=>{e.stopPropagation();update(e.target)}
  box.onchange=e=>{if(e.target.value&&!e.target.reportValidity())return}
  box.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.dataset.sizeMode){
      if(b.dataset.sizeMode===box.dataset.entry||box.querySelector('input:invalid')?.reportValidity()===false)return
      box.outerHTML=roomEntry(obj,b.dataset.sizeMode)
      bindSizes(root,obj,onChange)
    }else if(b.dataset.area){
      const input=$('[name=area]',box)
      input.value=b.dataset.area;update(input)
    }
  }
}
export function setDimension(obj,key,n){
  if(obj[key]===n)return
  if(obj.points?.length&&['length','width'].includes(key)){
    const axis=key==='length'?'x':'y'
    const old=Math.max(...obj.points.map(pt=>pt[axis]))
    if(n&&old)obj.points.forEach(pt=>{pt[axis]=pt[axis]*n/old})
  }
  if(key==='length'||key==='width')delete obj.area
  obj[key]=n
  if(obj.points)delete obj.sketch
}
export function modelFor(p){
  const model=p.models[p.category]
  if(!model?.config||!model.description)return model
  // Refresh dimensions cached by earlier versions without changing the stored draft.
  return {...model,description:{...model.description,...modelDimensions(model.config,p.category)}}
}
export const missing=p=>[!p.category&&'Тип мебели',!sizes(p.size)&&!roomSize(p.room)&&!modelFor(p)&&'Размеры',(p.room.sketch||p.room.area)&&'Фактические размеры комнаты',!p.files.length&&'Фото помещения или план',!p.contact.budget&&'Бюджет',!p.contact.note&&!p.work&&!Object.keys(p.answers).length&&!modelFor(p)&&'Пожелания'].filter(Boolean)
export function details(p){
  return {'Номер':p.id,'Дата':p.created&&new Date(p.created).toLocaleString('ru-RU'),'Телефон':p.contact.phone,'Имя':p.contact.name,'Мебель':cats[p.category]||'Уточнить','Пример':p.work?.title,'Размеры мебели':sizes(p.size),'Помещение':roomSize(p.room)+(p.room.sketch?' · по эскизу 3D':''),'Бюджет':p.contact.budget,'Пожелания':p.contact.note,'Особенности':p.room.note,'Помощь с замером':p.contact.help?'Да':'','Уточнить':missing(p).join(', ')}
}
