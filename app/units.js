// UI uses metres. Persist lengths as integer millimetres for existing plans and CAD.
export const decimal=(value,places=3)=>Number(value.toFixed(places)).toString().replace('.',',')
export const metres=mm=>mm==null?'':decimal(mm/1000)
export const lengthText=mm=>metres(mm)+' м'
export const surfaceText=a=>decimal(a,2)+' м²'
export function areaOf(r){
  if(r.points?.length>2){
    let twice=0
    r.points.forEach((a,i)=>{
      const b=r.points[(i+1)%r.points.length]
      twice+=a.x*b.y-a.y*b.x
    })
    return Math.abs(twice)/2e6
  }
  return r.area||r.length*r.width/1e6||0
}
export function parseNumber(value,area=false){
  const s=value.trim().replace(',','.')
  if(!s)return value===''?undefined:NaN
  const pattern=area?/^(?:\d+|\d*\.\d{1,2})$/:/^(?:\d+|\d*\.\d{1,3})$/
  if(!pattern.test(s))return NaN
  return area?Number(s):Math.round(Number(s)*1000)
}
export function readInput(el){
  const area=el.name==='area',n=parseNumber(el.value,area)
  const {min,max}=el.dataset
  const fmt=area?surfaceText:lengthText
  const error=n===undefined?'':!Number.isFinite(n)?'Введите число, например '+(area?'12,5':'2,75'):
    n<+min||n>+max?'Допустимо от '+fmt(+min)+' до '+fmt(+max):''
  el.setCustomValidity(error)
  return error?NaN:n
}
// A floor area does not determine the wall lengths. Start near a 4:3 rectangle.
export function estimate(area){
  const inRange=area>=2.88&&area<=63.75
  const square=Math.round(area*1e6)
  const min=inRange?Math.max(1800,Math.ceil(square/7500)):Math.ceil(square/50000)
  const max=inRange?Math.min(8500,Math.floor(square/1600)):50000
  const target=Math.sqrt(area*4/3)*1000
  const rounded=Math.round(target/100)*100
  let length=Math.min(max,rounded)
  // Prefer a pair of simple decimal lengths for common room sizes.
  for(let offset=0;offset<=target*.12;offset+=100){
    const nice=[rounded+offset,rounded-offset].find(n=>n>=min&&n<=max&&square%(n*100)===0)
    if(nice){length=nice;break}
  }
  return {area,length,width:Math.round(square/length)}
}
export function modelDimensions(c,kind=c.kind){
  const wardrobe=kind==='wardrobe'
  const values=wardrobe?[c.width,c.height,c.depth]:[c.length,c.width,c.height]
  const text=values.map(metres).join(' × ')+' м'
  return wardrobe?{'Габариты Ш × В × Г':text}:
    {'Площадь':surfaceText(areaOf(c)),'Помещение Д × Ш × В':(c.area?'≈ ':'')+text}
}
export function roomSummary(room,byArea=false){
  const a=areaOf(room)
  if(byArea&&!a)return 'Укажите площадь, и мы рассчитаем примерные стороны.'
  if(byArea&&!room.area)return 'Стороны комнаты · '+metres(room.length)+' × '+lengthText(room.width)
  if(!a)return 'Укажите длину и ширину, чтобы узнать площадь.'
  return room.points?.length?'Площадь по контуру · '+surfaceText(a):
    room.area?'Примерные стороны · '+metres(room.length)+' × '+lengthText(room.width):
      'Площадь комнаты · '+surfaceText(a)
}
export function measureInput(key,label,value,min=1,max=50000,extra=''){
  return `<label>${label}<input inputmode="decimal" autocomplete="off" name="${key}" data-min="${min}" data-max="${max}" value="${metres(value)}" placeholder="${key==='height'&&!extra?'По желанию':'—'}" ${extra}></label>`
}
export function roomEntry(r,mode,planner=false){
  const contour=!!r.points?.length
  const byArea=!contour&&(mode?mode==='area':!!r.area||(!r.length&&!r.width))
  const dim=(key,title,id,min,max)=>measureInput(key,title+', м',r[key],planner?min:1,planner?max:50000,planner?'required data-field="'+id+'"':'')
  const a=areaOf(r)
  return `<div class="room-entry" data-entry="${byArea?'area':'sides'}">
    ${contour?'':`<div class="room-switch" role="group" aria-label="Способ ввода размеров">
      <button type="button" data-size-mode="area" aria-pressed="${byArea}">По площади</button>
      <button type="button" data-size-mode="sides" aria-pressed="${!byArea}">По сторонам</button>
    </div>`}
    <div class="room-numbers ${byArea?'from-area':''}">
    ${byArea?`<label>Площадь, м²<input name="area" inputmode="decimal" autocomplete="off" data-min="${planner?2.88:0.01}" data-max="${planner?63.75:2500}" placeholder="Например, 12" value="${a?decimal(a,2):''}" ${planner?'required data-field="area"':''}></label>`:
      dim('length','Длина','w',1800,8500)+dim('width','Ширина','d',1600,7500)}
    ${dim('height','Высота','h',2300,4200)}
    </div>
    ${byArea?`<div class="room-presets">${[8,10,12,15].map(n=>`<button type="button" data-area="${n}" aria-pressed="${r.area===n}">${n} м²</button>`).join('')}</div>`:''}
    <div class="room-result" aria-live="polite">${roomSummary(r,byArea)}</div>
  </div>`
}