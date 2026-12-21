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
export const sizes=s=>Object.entries(sizeNames).filter(([k])=>s[k]).map(([k,t])=>t+' '+s[k]+' мм').join(', ')
export const sizeFields=(obj,keys=['length','width','height'])=>`<div class="sizes">${keys.map(k=>field(sizeNames[k]+', мм',k,obj[k],'inputmode="numeric" type="number" min="1" max="50000" step="1" placeholder="—"')).join('')}</div>`
export const roomSize=room=>sizes(room)
export function setDimension(obj,key,n){
  if(obj[key]===n)return
  if(obj.points?.length&&['length','width'].includes(key)){
    const axis=key==='length'?'x':'y'
    const old=Math.max(...obj.points.map(pt=>pt[axis]))
    if(n&&old)obj.points.forEach(pt=>{pt[axis]=pt[axis]*n/old})
  }
  obj[key]=n
  if(obj.points)delete obj.sketch
}
export const modelFor=p=>p.models[p.category]
export const missing=p=>[!p.category&&'Тип мебели',!sizes(p.size)&&!roomSize(p.room)&&!modelFor(p)&&'Размеры',p.room.sketch&&'Фактические размеры комнаты',!p.files.length&&'Фото помещения или план',!p.contact.budget&&'Бюджет',!p.contact.note&&!p.work&&!Object.keys(p.answers).length&&!modelFor(p)&&'Пожелания'].filter(Boolean)
export function details(p){
  return {'Номер':p.id,'Дата':p.created&&new Date(p.created).toLocaleString('ru-RU'),'Телефон':p.contact.phone,'Имя':p.contact.name,'Мебель':cats[p.category]||'Уточнить','Пример':p.work?.title,'Размеры мебели':sizes(p.size),'Помещение':roomSize(p.room)+(p.room.sketch?' · по эскизу 3D':''),'Бюджет':p.contact.budget,'Пожелания':p.contact.note,'Особенности':p.room.note,'Помощь с замером':p.contact.help?'Да':'','Уточнить':missing(p).join(', ')}
}
