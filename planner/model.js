// All dimensions in cm. Local +y is the front of a unit, rotation clockwise.
export const Kitchen = (() => {
  const catalog = {
    base:['Тумба',60,60,90], drawers:['Ящики',60,60,90],
    upper:['Верхний шкаф',60,35,80],upperCorner:['Верхний угловой 90°',35,35,80], corner:['Угловой модуль 90°',60,60,90],
    tall:['Пенал с духовкой',60,60,225],fridge:['Холодильник',60,60,225],
    hob:['Варочная панель',60,60,90],sink:['Мойка',60,60,90],
    dishwasher:['Посудомойка',60,60,90],island:['Остров',130,75,90],
    bar:['Барная стойка',120,45,106],table:['Стол',110,72,76],
    chair:['Стул',45,46,87],stool:['Барный стул',40,40,77],
    lamp:['Подвес',30,30,70],window:['Окно',135,10,125],door:['Дверь',85,10,210]
  }
  const layouts = {straight:'Прямая',corner:'Угловая',u:'П-образная',island:'С островом'}
  const shades = {'#403f3c':'Графит','#c5b7a7':'Кашемир','#eee9db':'Лён','#b38a62':'Дуб','#805538':'Орех','#969d84':'Шалфей','#d2b58c':'Ясень','#e3d6c3':'Травертин','#dcdcd7':'Мрамор','#424345':'Базальт','#a86650':'Глина','#203e3d':'Хвоя'}
  const initial = () => ({w:430,d:370,h:277,items:[],upper:'#805538',lower:'#403f3c',top:'#e3d6c3',apron:'#e3d6c3',floor:'#ceb492',light:true,strip:true,hoodLight:false,soft:true,glass:false,handles:false,material:'matte',layout:'corner',selected:null,appliances:['fridge','oven','hob','dishwasher']})
  const uid=()=>Math.random().toString(36).slice(2,11)
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
  const opening=i=>['window','door'].includes(i.type)
  const wall=i=>['upper','upperCorner'].includes(i.type)
  const doors=i=>wall(i)||['base','drawers','tall','sink','fridge','island','corner'].includes(i.type)
  function unit(p,type,x,y,rot=0,w=catalog[type][1]){
    return {id:uid(),type,x,y,w,d:catalog[type][2],h:catalog[type][3],rot,soft:p.soft,lift:type==='upper',cornerSink:false}
  }
  function box(i){
    const [w,d]=i.rot%180?[i.d,i.w]:[i.w,i.d]
    return {x:i.x-w/2,y:i.y-d/2,r:i.x+w/2,b:i.y+d/2,w,d}
  }
  function overlap(a,b) {
    return a.x<b.r-.01&&a.r>b.x+.01&&a.y<b.b-.01&&a.b>b.y+.01
  }
  function conflict(a,b) {
    if(a.id===b.id)return false
    const area=i=>{const b=box(i);if(!opening(i))return b; const c=i.type==='door'?58:0; return {...b,x:b.x-4-(i.rot===90?c:0),r:b.r+4+(i.rot===270?c:0),y:b.y-4-(i.rot===180?c:0),b:b.b+4+(i.rot===0?c:0)}}
    if(!overlap(area(a),area(b)))return false
    if(a.type==='lamp'||b.type==='lamp')return ['lamp','upper','upperCorner','fridge','tall'].includes((a.type==='lamp'?b:a).type)
    if(a.type==='window'||b.type==='window')return ['window','door','sink','upper','upperCorner','fridge','tall'].includes((a.type==='window'?b:a).type)
    if(wall(a)||wall(b))return ['upper','upperCorner','fridge','tall','door'].includes((wall(a)?b:a).type)
    return true
  }
  function position(p,i,x,y,snap=true){
    if(i.type==='corner'){
      const right=x>p.w/2
      i.rot=0;i.x=right?p.w-i.w/2:i.w/2;i.y=i.d/2
    }else if(i.type==='upperCorner'){
      const right=x>p.w/2,bottom=y>p.d/2
      i.rot=bottom?(right?180:270):(right?90:0)
      i.x=right?p.w-17.5:17.5;i.y=bottom?p.d-17.5:17.5
    }else if(opening(i)){
      const edges=[y,p.w-x,p.d-y,x]
      if(snap)i.rot=edges.indexOf(Math.min(...edges))*90
      const t=i.w/2
      i.x=i.rot%180?(i.rot===90?p.w:0):clamp(x,t,p.w-t)
      i.y=i.rot%180?clamp(y,t,p.d-t):(i.rot===0?0:p.d)
    }else{
      const {w,d}=box(i)
      i.x=clamp(x,w/2,p.w-w/2)
      i.y=clamp(y,d/2,p.d-d/2)
      if(snap){
        const xs=[w/2,p.w-w/2],ys=[d/2,p.d-d/2]
        for(const other of p.items){
          if(other.id===i.id||opening(other))continue
          const a=box(other)
          xs.push(a.x-w/2,a.r+w/2,a.x+w/2,a.r-w/2)
          ys.push(a.y-d/2,a.b+d/2,a.y+d/2,a.b-d/2)
        }
        const near=(values,n)=>values.reduce((v,k)=>Math.abs(k-n)<Math.min(5,Math.abs(v-n)+.0001)?k:v,n+5)
        const nx=near(xs,i.x),ny=near(ys,i.y)
        if(Math.abs(nx-i.x)<5)i.x=clamp(nx,w/2,p.w-w/2)
        if(Math.abs(ny-i.y)<5)i.y=clamp(ny,d/2,p.d-d/2)
      }
    }
    return valid(p,i)
  }
  function valid(p,i){
    const b=box(i)
    return (!opening(i)||(i.rot%180?i.w<=p.d:i.w<=p.w)) && b.w<=p.w && b.d<=p.d && !p.items.some(o=>conflict(i,o))
  }
  function add(p,type,copy){
    const i=copy?{...copy,id:uid()}:unit(p,type,0,0)
    const points=[]
    if(type==='corner'){
      points.push([p.w,0],[0,0])
    }else if(type==='upperCorner'){
      points.push([p.w,0],[0,0],[p.w,p.d],[0,p.d])
    }else if(type==='upper'){
      for(const rot of [0,90,270]){
        const end=rot%180?p.d:p.w
        for(let x=i.w/2;x<=end-i.w/2;x++){
          points.push([rot%180?(rot===90?p.w:0):x,rot%180?x:(rot===180?p.d:0),rot])
        }
      }
    }else if(opening(i)){
      for(const rot of [0,90,180,270]){
        const end=rot%180?p.d:p.w
        for(let a=end/2;a<end+i.w/2;a+=5)points.push([a,a,rot],[end-a,end-a,rot])
      }
    }else{
      const {w,d}=box(i)
      if(copy)points.push([i.x+w,i.y,i.rot],[i.x-w,i.y,i.rot])
      if(['lamp','table','island','chair','stool','bar'].includes(type))points.push([p.w/2,p.d/2,i.rot])
      if(type==='lamp')for(const o of p.items)if(['bar','table','island'].includes(o.type))points.unshift([o.x,o.y])
      for(const o of p.items)if(!opening(o))points.push([box(o).r+w/2,o.y,i.rot],[o.x,box(o).b+d/2,i.rot])
      for(let x=w/2;x<=p.w;x+=10)points.push([x,d/2,i.rot])
      for(let y=d/2;y<=p.d;y+=10)points.push([p.w-w/2,y,copy?i.rot:90],[w/2,y,copy?i.rot:270])
      for(let y=d/2;y<=p.d;y+=10)for(let x=w/2;x<=p.w;x+=10)points.push([x,y,i.rot])
    }
    for(const [x,y,r] of points){
      i.rot=r
      if(position(p,i,x,y,false)){
        p.items.push(i);p.selected=i.id;return i
      }
    }
  }
  function fixture(p,i) {
    const wall=i.rot/90
    return {type:i.type==='door'?'Дверь':'Окно',wall,width:mm(i.w),height:mm(i.h),offset:mm([i.x,i.y,p.w-i.x,p.d-i.y][wall]-i.w/2)}
  }
  function place(p,f){
    const type=f.type==='Окно'?'window':'door',k=Number(f.wall)
    const w=Number(f.width)/10||catalog[type][1],a=Number(f.offset)/10+w/2
    const i=unit(p,type,[a,p.w,p.w-a,0][k],[0,a,p.d,p.d-a][k],k*90,w)
    i.h=Number(f.height)/10||i.h
    if(!Number.isFinite(a)||!Number.isInteger(k)||k<0||k>3||a<w/2-.01||a+w/2>(k%2?p.d:p.w)+.01||w<25||i.h<20||i.h>p.h-(type==='door'?2:102)||!valid(p,i)) return false
    p.items.push(i)
    return true
  }
  // A U-shaped run occupies both side walls. Keep the rear opening clear of the entrance.
  function rearWindow(p){
    if(p.w<350||p.d<310)return
    const width=Math.min(175,Math.floor(p.w/2-76))
    for(const x of [p.w-16-width/2,16+width/2]){
      const win=unit(p,'window',x,p.d,180,width)
      if(valid(p,win)){p.items.push(win);return win}
    }
  }
  // Existing measured openings stay fixed. Move the basin to a usable worktop.
  function moveSink(p,sink){
    const candidates=p.items.filter(i=>['base','drawers'].includes(i.type)&&i.w>=50&&valid(p,{...i,type:'sink'}))
    const score=i=>(i.rot===sink?.rot?100:0)-Math.abs(i.w-60)
    const dest=candidates.sort((a,b)=>score(b)-score(a))[0]
    if(!dest)return false
    if(sink)sink.type=dest.type
    dest.type='sink';dest.round=!!sink?.round
    return true
  }
  function repair(p){
    const messages=[]
    for(const sink of p.items.filter(i=>i.type==='sink')){
      const win=p.items.find(i=>i.type==='window'&&conflict(i,sink))
      if(!win)continue
      if((p.measured||p.custom)&&moveSink(p,sink)){
        messages.push('Мойка перенесена на свободный участок столешницы.')
      }else if(!p.measured&&!p.custom){
        p.items.splice(p.items.indexOf(win),1)
        if(rearWindow(p))messages.push('Окно перенесено к входу, подальше от мойки.')
        else messages.push('Убрано типовое окно над мойкой.')
      }else{
        sink.type='base'
        messages.push('У окна нет места для смесителя. Выберите другое место для мойки.')
      }
    }
    return messages
  }
  // Start with protected openings. Fill the long run from the appliance bank.
  function arrange(p,layout=p.layout,fixtures=null){
    const {w,d,appliances}=p,has=k=>appliances.includes(k)
    const warnings=[]
    if(layout==='island'&&(w<300||d<300)||layout==='u'&&(w<240||d<240)||layout==='corner'&&d<180){
      layout=w>=230&&d>=180?'corner':'straight'
      warnings.push('Для выбранной планировки мало места. Предлагаем другую форму.')
    }
    p.layout=layout;p.selected=null;p.items=[];p.custom=false
    const left=layout==='u',right=left||layout==='corner'
    const put=(...args)=>{
      const i=unit(p,...args)
      if(valid(p,i)){p.items.push(i);return i}
      return null
    }
    if(fixtures){
      for(const f of fixtures.filter(f=>['Окно','Дверь'].includes(f.type))){
        if(!place(p,f))warnings.push('Проверьте размеры и отступы проёмов. Часть не поместилась.')
      }
    }else{
      put('door',left?w/2:Math.min(w*.5,84),d,180,Math.min(w-140,85))
      if(left)rearWindow(p)
      else{
        const windowWidth=Math.min(192,d-74)
        put('window',right?0:w,d*.54,right?270:90,windowWidth)
      }
    }
    const split=(a,b,max,fn)=>{
      const n=Math.ceil((b-a)/max)
      for(let j=0;j<n;j++){
        const l=a+mm((b-a)*j/n)/10,r=a+mm((b-a)*(j+1)/n)/10
        fn((l+r)/2,r-l,j,n)
      }
    }
    if(left||right){
      for(const x of left?[30,w-30]:[w-30]){
        put('corner',x,30)
        put('upperCorner',x<40?17.5:w-17.5,17.5,x<40?0:90)
      }
    }
    const end=w-(right?60:0)
    let start=Math.max(left?60:0,end-480)
    let length=end-start
    if(!left && has('fridge') && length>=(right?174:221)){
      put('fridge',start+33,30,0,66);start+=66;length-=66
    }
    if(!left&&has('oven')&&length>=(right?230:280)){
      put('tall',start+30,30);start+=60;length-=60
    }
    const upperStart=left?35:start
    const cook=has('hob'),wash=!right
    const dw=wash&&has('dishwasher')&&length>=240
    const reserve=(cook?60:0)+(wash?60:0)+(dw?60:0)
    let spare=length-reserve
    const side=spare>=75?Math.min(90,Math.max(35,spare*.35)):spare>=30?spare:0
    const after=mm(side)/10
    const front=(type,n)=>{
      const m=put(type,start+n/2,30,0,n)
      start+=n
      return m
    }
    const storage=n=>{
      if(n<15)return
      const first=start
      split(first,first+n,78,(_,size,k)=>front(k%2?'base':'drawers',size))
    }
    if(dw)front('dishwasher',60)
    if(wash&&!front('sink',60))put('base',start-30,30,0,60)
    storage(spare-after)
    const hob=cook&&front('hob',60)
    storage(after)
    if(spare>0&&spare<15)warnings.push('У стены оставлен зазор под доборную панель.')
    // Centre a dedicated 600 mm wall unit over the hotplate.
    const upperEnd=right?w-35:w
    const row=(a,b,max=67)=>split(a,b,max,(x,size)=>{
      const first=x-size/2===upperStart,last=x+size/2===upperEnd
      const i=put('upper',x,17.5,0,size)
      if(i){i.lift=!first&&!last;i.hinge=first?'right':'left'}
    })
    if(hob){
      const a=hob.x-30,b=hob.x+30
      const leftEdge=a-upperStart<20?upperStart:a,rightEdge=upperEnd-b<20?upperEnd:b
      row(upperStart,leftEdge);row(leftEdge,rightEdge,100);row(rightEdge,upperEnd)
    }else row(upperStart,upperEnd)
    if(right){
      const size=Math.min(193,d-60-(d>=220?30:0))
      const cut=size>=160?Math.min(73,size-120):size-60
      put('drawers',w-30,60+cut/2,90,cut)
      if(!put('sink',w-30,90+cut,90))put('base',w-30,90+cut,90)
      const rem=size-cut-60
      if(rem>=60)put(has('dishwasher')?'dishwasher':'base',w-30,120+cut+rem/2,90,rem)
      split(35,60+cut+60,65,(y,size,k,count)=>{
        const i=put('upper',w-17.5,y,90,size)
        if(i){i.lift=k>0&&k<count-1;i.hinge=k===0?'right':'left'}
      })
    }
    if(left){
      const tall=has('oven')&&d>=265
      put('drawers',30,90,270)
      put('upper',17.5,77.5,270,85)
      if(tall)put('tall',30,150,270)
      put(has('fridge')?'fridge':'base',30,tall?210:150,270)
    }
    if(layout==='island'){
      const y=Math.min(d-104,205)
      if(put('island',w/2,y,0,Math.min(w-170,174))){
        put('lamp',w/2,y)
        if(d>350)for(const x of [w/2-36,w/2+36])put('stool',x,y+68,180)
      }
    }
    if(!p.items.some(i=>i.type==='sink')&&moveSink(p))warnings.push('Мойка перенесена на свободный участок столешницы.')
    syncEquipment(p)
    for(const k of ['sink',...appliances]){
      if(k==='oven'?p.items.some(i=>i.type==='tall'||i.oven):p.items.some(i=>i.type===k))continue
      warnings.push('Не удалось разместить всё оборудование. Проверьте план и проёмы.')
    }
    return [...new Set(warnings)]
  }
  // Match by wall and worktop, including manually moved or restored units.
  function hoodCabinet(p,hob){
    const along=i=>i.rot%180?i.y:i.x
    const wallGap=i=>[i.y,p.w-i.x,p.d-i.y,i.x][i.rot/90]-i.d/2
    return p.items.filter(i=>i.type==='upper'&&i.rot===hob.rot&&i.w>=50&&i.h>=64&&
      Math.abs(wallGap(i))<.2&&Math.abs(wallGap(hob))<1&&Math.abs(along(i)-along(hob))<=i.w/2)
      .sort((a,b)=>Math.abs(along(a)-along(hob))-Math.abs(along(b)-along(hob)))[0]
  }
  function syncEquipment(p){
    for(const i of p.items)if(i.type==='hob')i.oven=p.appliances.includes('oven')&&!p.items.some(o=>o.type==='tall')
  }
  return {catalog,layouts,shades,initial,opening,doors,unit,box,position,valid,add,arrange,wall,fixture,place,syncEquipment,repair,hoodCabinet}
})()

export const mm=n=>Math.round(Number(n)*10)
export const limits={
  length:[1800,8500],width:[1600,7500],height:[2300,4200],
  span:[900,4200],rise:[1600,3100],depth:[400,850]
}
export const sections=span=>[Math.max(2,Math.ceil(span/900)),Math.min(7,Math.floor(span/350))]
export const fills={mixed:'Комбинация',shelves:'Полки',rails:'Штанги',drawers:'Ящики'}
export const finishes={matte:'Матовый',silk:'Сатин',gloss:'Глянец'}

const K=Kitchen
export function project(kind,seed={},config=null){
  const warnings=[],p=K.initial()
  if(config?.version===1&&config.kind===kind){
    const {length,width,height,items,version,...rest}=config
    const copy=items.map(i=>({...i,x:i.x/10,y:i.y/10,w:i.w/10,h:i.h/10,d:i.d/10}))
    if(kind==='kitchen'){
      const restored={...p,strip:!!rest.light,...rest,w:length/10,d:width/10,h:height/10,items:copy}
      return [restored,[...(rest.notes||[]),...K.repair(restored)]]
    }
    return [{...p,...rest,span:width,rise:height,items:copy},rest.notes||[]]
  }
  function dimension(k,n,fallback){
    const [a,b]=limits[k]
    if(!n)return fallback
    if(!Number.isFinite(+n)||n<a||n>b)warnings.push('Размеры вне диапазона эскиза скорректированы. Сверьте их с замером.')
    return Math.max(a,Math.min(b,Math.round(+n)||fallback))
  }
  p.kind=kind
  const facade=({dark:'#403f3c',wood:'#b38a62',light:'#eee9db',mirror:'mirror'})[seed.facade]
  if(kind==='wardrobe'){
    p.span=dimension('span',seed.width||seed.length,2520)
    p.rise=dimension('rise',seed.height,2480)
    p.depth=dimension('depth',seed.depth,610)
    p.builtin=seed.builtin??false
    p.doors=seed.doors==='sliding'?'sliding':'hinged'
    p.count=Math.max(...[sections(p.span)[0],Math.round(p.span/630)])
    p.body='#805538'
    p.lower=facade||'#403f3c'
    p.filling=fills[seed.filling]?seed.filling:'mixed'
    p.hidden=false
  }else{
    if(seed.area&&seed.area>=2.88&&seed.area<=63.75)p.area=seed.area
    p.w=dimension('length',seed.length,mm(p.w))/10
    p.d=dimension('width',seed.width,mm(p.d))/10
    p.h=dimension('height',seed.height,mm(p.h))/10
    if(facade&&facade!=='mirror')p.lower=p.upper=facade
    if(seed.top==='wood')p.top='#b38a62'
    if(Array.isArray(seed.appliances))p.appliances=p.appliances.filter(k=>seed.appliances.includes(k))
    p.points=(seed.points||[]).filter(o=>Number.isFinite(o.x)&&Number.isFinite(o.y))
    p.measured=!!(p.points.length||seed.fixtures?.length)
    if(p.points.length)warnings.push('Контур замера виден на плане. В 3D показан прямоугольник по габаритам.')
    if(seed.fixtures?.some(f=>!['Окно','Дверь'].includes(f.type)))warnings.push('Коммуникации и выступы остаются на листе замера.')
    warnings.push(...K.arrange(p,K.layouts[seed.layout]?seed.layout:'corner',p.measured?seed.fixtures||[]:null))
  }
  p.notes=[...new Set(warnings)]
  return [p,p.notes]
}

// All public data and project files use millimetres. Internal scene units are cm.
export function serialize(p){
  const {w,d,h,items,selected,span,rise,...rest}=p
  if(p.kind==='wardrobe')return {...rest,version:1,width:span,height:rise,items:[]}
  const fixtures=items.filter(K.opening).map(i=>K.fixture(p,i))
  return {...rest,version:1,length:mm(w),width:mm(d),height:mm(h),fixtures,
    items:items.map(i=>({...i,x:Math.round(i.x*20)/2,y:Math.round(i.y*20)/2,w:mm(i.w),h:mm(i.h),d:mm(i.d)}))}
}


