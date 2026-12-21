const glyph={
 hob:'<circle cx="27" cy="27" r="13"/><circle cx="73" cy="27" r="15"/><circle cx="27" cy="73" r="16"/><circle cx="73" cy="73" r="12"/>',
 sink:'<rect x="14" y="20" width="72" height="65" rx="8"/><circle cx="50" cy="57" r="5"/><path d="M50 10v25"/>',
 fridge:'<path d="M50 25v50M29 38l42 24M29 62l42-24M43 32l7 7 7-7m-14 36 7-7 7 7M20 91h60"/>',
 dishwasher:'<path d="M17 85h66M28 34q12-9 22 0t22 0M28 48q12-9 22 0t22 0M28 62q12-9 22 0t22 0"/>',
 drawers:'<path d="M30 88h40M30 80h40M30 72h40"/>',base:'<path d="M31 91h38"/>',
 tall:'<rect x="17" y="26" width="66" height="48"/><path d="M65 26v48"/>',
 upperCorner:'<path d="M0 0V100H100M0 46H54V100"/>',upper:'<path d="M0 0l50 100L100 0"/>',corner:'<path d="M0 0V100H100M0 46H54V100"/>',
 chair:'<path d="M5 14h90M8 25v60h84V25"/>',lamp:'<circle cx="50" cy="50" r="37"/><path d="M22 22l56 56M78 22L22 78"/>',
 stool:'<circle cx="50" cy="50" r="35"/>',island:'<rect x="5" y="8" width="90" height="84"/>',
 bar:'<path d="M12 0v100M88 0v100"/>',table:'<rect x="5" y="7" width="90" height="86" rx="6"/>',
 window:'<path d="M0 50h100M50 0v100"/>',door:'<path d="M0 50h100"/>'
}
import {lengthText,surfaceText,areaOf} from '../app/units.js?v=69017ce6354b'
import {Kitchen as K,mm} from './model.js?v=69017ce6354b'
function drawing(i,p,layer){
  const open=K.opening(i), selected=i.id===p.selected
  const w=i.w,d=i.d
  const upper=K.wall(i),dim=layer==='upper'&&!upper&&!open
  const fill=open?'#fffdf8':selected?'#d6af79':upper?'#d8c2ab':['table','bar','chair','stool','island'].includes(i.type)?'#dcb893':'#eadccb'
  return `<g data-id="${i.id}" transform="translate(${i.x} ${i.y}) rotate(${i.rot}) translate(${-w/2} ${-d/2})" opacity="${dim?.42:1}">
    <title>${K.catalog[i.type][0]} · ${lengthText(mm(w))}</title>
    ${i.type==='door'?`<path d="M0 5v${w}a${w} ${w} 0 0 0 ${w} ${-w}" fill="#8c7e7012" stroke="#8c7e70"/>`:''}
    ${open?`<rect width="${w}" height="28" y="-9" fill="transparent"/>`:""}<rect width="${w}" height="${d}" rx="${i.type==='lamp'||i.type==='stool'?w/2:0}" fill="${fill}" stroke="${selected?'#996839':'#6d6154'}" stroke-width="${selected?3:1.1}" vector-effect="non-scaling-stroke"/>
    <g transform="scale(${w/100} ${d/100})" fill="none" stroke="#51463c" stroke-width="2">${i.type==='sink'&&i.round?'<circle cx="50" cy="52" r="34"/><path d="M50 10v24"/>':glyph[i.type]}${i.type==='corner'&&i.cornerSink?`<rect x="${i.x>p.w/2?18:42}" y="46" width="40" height="32" rx="7"/><circle cx="${i.x>p.w/2?36:64}" cy="62" r="4"/><path d="M${i.x>p.w/2?56:44} 42v19"/>`:''}</g></g>`
}

// Elevation is also available on browsers without WebGL.
function wardrobe(p){
  const n=p.count,w=p.span/10,h=p.rise/10,a=w/n
  const lines=[]
  for(let i=0;i<n;i++){
    const x=i*a
    const filling=p.filling==='mixed'?['rails','drawers','shelves','rails'][i%4]:p.filling
    lines.push(`<rect x="${x}" y="0" width="${a}" height="${h}" fill="${p.hidden?p.body:p.lower==='mirror'?'#9ca8a9':p.lower}"/>`)
    if(!p.hidden){
      const offset=p.doors==='sliding'?5:i%2?7:a-7
      lines.push(`<path d="M${x+offset} ${h*.3}v${h*.4}" stroke="#dabd92"/>`)
    }else{
      lines.push(`<path d="M${x} 39h${a}"/>`)
      if(filling==='rails')lines.push(`<path d="M${x} 49h${a}M${x+a/2} 49v9l-12 9h24l-12 -9" fill="none"/>`)
      else{
        const drawers=filling==='drawers'
        const rows=Math.max(2,Math.round((h-39-(drawers?70:8))/34))
        for(let j=1;j<=rows;j++)lines.push(`<path d="M${x} ${39+(h-39-(drawers?70:8))*j/rows}h${a}"/>`)
        if(drawers)for(let j=0;j<3;j++)lines.push(`<rect x="${x+2}" y="${h-68+j*19}" width="${a-4}" height="18" fill="#c5b7a7"/>`)
      }
    }
  }
  return `<g stroke="#191915" stroke-width="1.5">${lines.join('')}</g>`
}

export function paint(paper,p,layer,zoom,pan){
  const ward=p.kind==='wardrobe'
  const w=ward?p.span/10:p.w,d=ward?p.rise/10:p.d
  const s=Math.max(w,d)/400
  const vb=[-58*s+pan.x,-60*s+pan.y,w+106*s,d+117*s]
  for(let k=0;k<2;k++){vb[k]+=vb[k+2]*(1-1/zoom)/2;vb[k+2]/=zoom}
  paper.setAttribute('viewBox',vb.join(' '))
  const list=p.items.filter(i=>!K.wall(i)||layer==='upper')
  const order=i=>K.opening(i)?4:i.type==='lamp'?3:K.wall(i)?2:1
  list.sort((a,b)=>order(a)-order(b))
  const contour=p.points?.length?p.points.map(i=>[i.x/10,i.y/10].join(',')).join(' '):''
  paper.innerHTML=`<g text-anchor="middle" fill="#d9d4c7" font-size="${15*s}">
    <rect width="${w}" height="${d}" fill="#f3f1ea" stroke="#847869" stroke-width="${6*s}"/>
    <path d="M0 ${-20*s}h${w} M${-20*s} 0v${d} M0 ${-26*s}v${12*s}M${w} ${-26*s}v${12*s}M${-26*s} 0h${12*s}M${-26*s} ${d}h${12*s}" stroke="#a29180" stroke-width="${s}"/>
    <text x="${w/2}" y="${-31*s}">${lengthText(mm(w))}</text>
    <text transform="translate(${-32*s} ${d/2}) rotate(-90)">${lengthText(mm(d))}</text>
    <text x="${w/2}" y="${d+32*s}">${ward?'Глубина '+lengthText(p.depth):contour?'Контур · '+surfaceText(areaOf(p)):'Площадь '+surfaceText(p.area||w*d/10000)+(p.area?' · эскиз':'')}</text>
    ${ward?wardrobe(p):list.map(i=>drawing(i,p,layer)).join('')}
    ${contour?`<polygon points="${contour}" fill="none" stroke="#b65a32" stroke-width="3" vector-effect="non-scaling-stroke" stroke-dasharray="8 4" pointer-events="none"/>`:''}</g>`
}


