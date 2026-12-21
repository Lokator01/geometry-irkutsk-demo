import {roomEntry,measureInput,readInput,parseNumber,metres,decimal,modelDimensions,estimate,roomSummary} from '../app/units.js?v=69017ce6354b'
import { Kitchen as K, mm, limits, sections, finishes, fills, project, serialize } from './model.js?v=69017ce6354b'
import { paint } from './plan.js?v=69017ce6354b'

const colors={...K.shades,mirror:'Зеркало'}
const names={lower:'Низ',upper:'Верх',top:'Столешница',apron:'Фартук'}
const equipment={fridge:'Холодильник',oven:'Духовка',hob:'Варочная панель',dishwasher:'Посудомойка'}
const faceColors=['#403f3c','#eee9db','#c5b7a7','#805538','#b38a62','#d2b58c','#969d84','#203e3d','#a86650']
const surfaces=['#e3d6c3','#dcdcd7','#424345','#b38a62','#805538','#d2b58c']
const paths={
  x:'M6 6l12 12M6 18L18 6',
  back:'M9 5l-7 7 7 7M2 12h20',
  undo:'M9 5l-6 6 6 6M3 11h11a6 6 0 0 1 6 6v2',
  redo:'M15 5l6 6-6 6M21 11H10a6 6 0 0 0-6 6v2',
  save:'M5 3h12l4 4v14H3V3h2m2 0v7h10V3M7 21v-7h10v7',
  walk:'M8 21l4-8 3 3v5M5 12l2-4 5-2 3 5 4 1M15 3a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 1 1 3.4 0M12 6v7',
  camera:'M3 4h5M3 4v5M21 4h-5M21 4v5M3 20h5M3 20v-5M21 20h-5M21 20v-5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  full:'M3 3h6M3 3v6M21 3h-6M21 3v6M3 21h6M3 21v-6M21 21h-6M21 21v-6',
  less:'M4 12h16',more:'M4 12h16M12 4v16',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1m0-14-1 1M6 18l-1 1',
  bulb:'M9 18h6m-5 3h4M9 15c0-3-4-3-4-8a7 7 0 0 1 14 0c0 5-4 5-4 8z',
  hood:'M9 3h6v6l6 5v2H3v-2l6-5zM4 13h16M8 19l-1 2m5-2v2m4-2 1 2',
  moon:'M19 16A9 9 0 0 1 8 4a9 9 0 1 0 11 12',
  room:'M3 3h18v18H3z M9 3v7H3M21 14h-6v7',
  body:'M4 3h16v18H4zM12 3v18M9 10v4m6-4v4',
  finish:'M3 4h6v15a3 3 0 0 1-6 0zM9 9l5-5 5 5-11 12M14 15h7v6H8M6 18h.1',
  add:'M3 20V8l9-5 9 5v12zM3 8l9 5 9-5M12 13v7',
  detail:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 4h4v4H7zM13 10h4v4h-4zM7 16h4v4H7z',
  hide:'M3 3l18 18M10 5.3Q17 4 22 12a20 20 0 0 1-3.5 4.1M6.1 6.1A20 20 0 0 0 2 12q9 12 16 6M10 10a3 3 0 0 0 4 4',
  eye:'M2 12Q12 -3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  tick:'M5 12l5 5L20 6'
}
const icon=k=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const button=(act,html,cls='',attrs='')=>`<button type="button" data-do="${act}" class="${cls}" ${attrs}>${html}</button>`
const tool=(act,k,title)=>button(act,icon(k),'gp-icon',`title="${title}" aria-label="${title}"`)
const group=(key,list,selected,cols=2)=>`<div class="gp-grid" style="--n:${cols}">${Object.entries(list).map(([v,t])=>button(key+':'+v,t,'',`aria-pressed="${selected===v}"`)).join('')}</div>`
const field=(key,label,value,[min,max])=>measureInput(key,label,value,min,max,`required data-field="${key}"`)
const layoutPaths={straight:'M3 4H43V11H3Z',corner:'M3 4H43V32H36V11H3Z',u:'M3 4H43V32H36V11H10V32H3Z',island:'M3 4H43V11H3Z M12 20H34V29H12Z'}
const layouts=Object.fromEntries(Object.entries(K.layouts).map(([k,t])=>[k,`<svg width="45" height="30" viewBox="0 0 46 36" aria-hidden="true"><path fill="currentColor" d="${layoutPaths[k]}"/></svg>${t}`]))
const clone=object=>JSON.parse(JSON.stringify(object))
export function describe(c,kind=c?.kind){
  if(!c)return {}
  if(kind==='wardrobe')return {
    ...modelDimensions(c,kind),
    'Исполнение':c.builtin?'Встроенный':'Отдельно стоящий','Секции':String(c.count),
    'Двери':c.doors==='sliding'?'Купе':'Распашные','Фасады':colors[c.lower],'Корпус':colors[c.body],
    'Наполнение':fills[c.filling],'Отделка':finishes[c.material]}
  return {
    ...modelDimensions(c,kind),
    'Планировка':K.layouts[c.layout]+(c.custom?' с изменениями':''),
    'Фасады':`Верх — ${colors[c.upper]}, низ — ${colors[c.lower]}`,'Покрытие':finishes[c.material],
    'Столешница':colors[c.top],'Фартук':colors[c.apron],
    'Детали':[c.handles?'Ручки':'Без ручек',c.glass?'стекло':'',c.soft?'доводчики':'',(c.strip??c.light)?'подсветка':''].filter(Boolean).join(', '),
    'Техника':Object.keys(equipment).filter(k=>c.items.some(i=>k==='oven'?i.type==='tall'||i.oven:i.type===k)).map(k=>equipment[k]).join(', ')||'Не выбрана',
    'Модули':String(c.items.filter(i=>!K.opening(i)).length),'Проёмы':String(c.fixtures.length)
  }
}

export async function mount(root,api,kind){
  const css=new URL('./style.css?v=69017ce6354b',import.meta.url).href
  if(!document.querySelector('link[href="'+css+'"]')){
    const link=document.createElement('link')
    link.rel='stylesheet';link.href=css;document.head.append(link)
  }
  const kitchen=kind==='kitchen'
  const tabs=kitchen?{room:'Планировка',finish:'Материалы',add:'Модули',detail:'Настройки'}:{body:'Размеры',finish:'Материалы',room:'Наполнение',detail:'Настройки'}
  let [p,initialNotes]=project(kind,api.seed||{},api.config)
  let entryMode=p.area||(!api.seed?.length&&!p.measured&&!p.custom)?'area':'sides'
  let tab=kitchen?'room':'body',surface='lower',mode='scene',layer='base',folded=false
  let scene,dead=false,failed='',drag=null,toastTimer,zoom=1,pan={x:0,y:0},opened=0,seated=false,expanded=false,clean=false
  const undo=[],redo=[],events=new AbortController()
  const on=(el,k,fn,opts={})=>el.addEventListener(k,fn,{...opts,signal:events.signal})
  const app=document.createElement('div')
  root.replaceChildren(app)
  app.className='gp'
  app.innerHTML=`<div class="gp-head">${tool('exit','back',api.staff?'В карточку':'На главную')}<strong>${kitchen?'Кухня':'Шкаф'}</strong>
    ${tool('undo','undo','Отменить действие')}${tool('redo','redo','Повторить действие')}${tool('save','save','Сохранить проект')}
    ${button('order',api.staff?'К карточке':'К заявке','gp-primary')}</div>
    <div class="gp-work">
      <div class="gp-stage">
        <div class="gp-webgl"></div>
        <svg class="gp-paper" role="img" aria-label="${kitchen?'План сверху':'Вид спереди'}"></svg>
        <div class="gp-modes"></div><div class="gp-tools"></div><div class="gp-actions"></div><div class="gp-photo"></div>
        <div class="gp-msg" role="status" hidden></div>
        <div class="gp-loader">Загружаем 3D…</div>
      </div>
      <div class="gp-side"><div class="gp-grip" role="button" tabindex="0" aria-label="Свернуть или открыть настройки"></div><div class="gp-tabs"></div>
      <div class="gp-content"></div></div>
    </div>
    <dialog class="gp-dialog"></dialog>`
  const $=s=>app.querySelector(s),paper=$('.gp-paper'),host=$('.gp-webgl'),content=$('.gp-content'),dialog=$('.gp-dialog')
  const compact=matchMedia('(max-width: 860px) and (orientation: portrait), (max-width: 570px)')
  const picked=()=>p.items.find(i=>i.id===p.selected)
  function message(t,ms=3800){
    const box=$('.gp-msg')
    box.textContent=t;box.hidden=false
    clearTimeout(toastTimer)
    toastTimer=setTimeout(()=>box.hidden=true,ms)
  }
  function show(title,html){
    dialog.innerHTML=tool('close','x','Закрыть')+`<h2>${title}</h2>`+html
    if(!dialog.open)dialog.showModal()
  }

  async function planPreview(){
    try{
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
      paint(svg,p,layer,1,{x:0,y:0})
      const {width,height}=svg.viewBox.baseVal
      const k=820/Math.max(width,height),c=document.createElement('canvas')
      svg.setAttribute('width',c.width=Math.round(width*k))
      svg.setAttribute('height',c.height=Math.round(height*k))
      const image=new Image()
      image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg))
      await image.decode()
      const ctx=c.getContext('2d')
      ctx.fillStyle='#242521';ctx.fillRect(0,0,c.width,c.height)
      ctx.drawImage(image,0,0)
      return c.toDataURL('image/jpeg',.84)
    }catch{return undefined}
  }
  function snapshot(){
    if(!scene||mode==='plan')return
    const source=$('.gp-webgl canvas')
    if(!source?.width)return
    const c=document.createElement('canvas'),s=Math.min(1,820/Math.max(source.width,source.height))
    c.width=Math.round(source.width*s);c.height=Math.round(source.height*s)
    c.getContext('2d').drawImage(source,0,0,c.width,c.height)
    return c.toDataURL('image/jpeg',.78)
  }
  function persist(preview=false){api.save(serialize(p),preview?snapshot():undefined)}
  function remember(before){
    undo.push(before);if(undo.length>32)undo.shift()
    redo.length=0
    persist()
  }
  function change(fn,keep=true,roomField=null){
    const before=clone(p)
    if(fn()===false)p=before
    else remember(before)
    render(keep,roomField)
  }
  function resetZoom(){zoom=1;pan={x:0,y:0}}
  const draw=()=>paint(paper,p,layer,zoom,pan)
  function magnify(step){
    if(mode!=='plan')return step===0?scene?.reset():scene?.zoom(1.17**-step)
    if(!step)resetZoom()
    else zoom=Math.max(.7,Math.min(4,zoom*1.25**step))
    if(zoom<=1)pan={x:0,y:0}
    draw()
  }
  const toggle=(key,text,v=p[key])=>button('toggle:'+key,text+'<i></i>','gp-toggle',`role="switch" aria-checked="${!!v}"`)
  function finishesPanel(){
    const keys=kitchen?names:{lower:'Фасады',body:'Корпус'}
    const list=kitchen&&['top','apron'].includes(surface)?surfaces:!kitchen&&surface==='lower'?['mirror',...faceColors]:faceColors
    return group('surface',keys,surface,2)+`<div class="gp-samples">${list.map(k=>{
      const style=faceColors.slice(3,6).includes(k)?'wood':surfaces.includes(k)?'stone':k==='mirror'?'mirror':''
      return button('color:'+k,`<i class="gp-${style}" style="--color:${k==='mirror'?'#888':k}">${p[surface]===k?icon('tick'):''}</i>${colors[k]}`,'',`aria-pressed="${p[surface]===k}"`)
    }).join('')}</div><h3>Покрытие фасадов</h3>`+group('material',finishes,p.material,3)
  }
  const roomNotes=()=>(p.notes||[]).map(t=>`<p>${t}</p>`).join('')
  function roomPanel(){
    if(!kitchen)return group('filling',fills,p.filling)+toggle('hidden','Скрыть двери')+'<p>Полки и штанги подстраиваются под размеры секций.</p>'
    return `<div class="gp-layout">${group('layout',layouts,p.layout,2)}</div>
      <h3>Помещение</h3>${roomEntry(serialize(p),entryMode,true)}
      <p>При смене формы или размеров комнаты мебель расставится заново. Действие можно отменить.</p>
      ${button('openings','Окна и двери','gp-wide')}
      <div class="gp-room-notes">${roomNotes()}</div>`
  }
  function bodyPanel(){
    return `<div class="gp-grid" style="--n:3">${['span','rise','depth'].map((k,i)=>field(k,['Ширина, м','Высота, м','Глубина, м'][i],p[k],limits[k])).join('')}</div>
      <h3>Секции</h3><div class="gp-step">${tool('count:-1','less','Уменьшить число секций')}${p.count}${tool('count:1','more','Добавить секцию')}</div>
      <h3>Конструкция</h3>
      ${group('builtin',{no:'Отдельный',yes:'Встроенный'},p.builtin?'yes':'no')}
      <h3>Двери</h3>${group('doors',{hinged:'Распашные',sliding:'Купе'},p.doors)}
      ${toggle('hidden','Скрыть двери')}${roomNotes()}`
  }
  const hasHood=()=>kitchen&&p.items.some(i=>i.type==='hob'&&K.hoodCabinet(p,i))
  function lightButton(action,key,active,name){
    const text=(active?'Выключить ':'Включить ')+name
    return button(action,icon(key),'gp-icon',`aria-pressed="${!!active}" title="${text}" aria-label="${text}"`)
  }
  function detailPanel(){
    return (kitchen?toggle('handles','Ручки на фасадах')+toggle('glass','Стекло в верхних шкафах'):'')+
      toggle('soft','Плавное закрывание')+'<h3>Освещение</h3>'+toggle('evening','Ночь за окном')+toggle('light',kitchen?'Потолок и подвесы':'Свет в комнате')+
      (kitchen?toggle('strip','Подсветка фартука'):'')+
      (hasHood()?toggle('hoodLight','Свет вытяжки')+'<p>Нажмите на панель вытяжки для света над плитой. Откройте шкаф над ней, чтобы увидеть условный вывод воздуховода в стену.</p>':'')+
      (scene?toggle('lite','Лёгкая графика',scene.lite):'')+
      '<p>Для снимка нажмите на перечёркнутый глаз. Чтобы вернуть кнопки, нажмите на глаз в правом верхнем углу.</p><p>Нажмите на фасад, чтобы открыть его. Потяните сцену для поворота, сведите пальцы для отдаления.</p>'+
      button('reset','Начать заново','gp-wide')
  }


  function addPanel(){
    const list=(...types)=>group('add',Object.fromEntries(types.map(k=>[k,K.catalog[k][0]])),null)
    return `<p>Перетаскивайте модули на плане. Чтобы изменить размеры или повернуть модуль, нажмите на него.</p>
    ${list('window','door')}<h3>Мебель</h3>${list('base','drawers','upper','island','corner','upperCorner')}
    <h3>Техника</h3>${list('fridge','tall','sink','dishwasher','hob')}
    <h3>Обеденная зона</h3>${list('table','chair','bar','stool','lamp')}`
  }
  function editor(i){
    const fixed=['corner','upperCorner'].includes(i.type),opening=K.opening(i)
    const f=opening?K.fixture(p,i):null
    return `<h3>${K.catalog[i.type][0]}</h3>
      ${opening?group('wall',{0:'Сверху',1:'Справа',2:'Снизу',3:'Слева'},String(f.wall)):''}
      ${fixed?'<p>Переместите модуль в угол на плане.</p>':`<div class="gp-grid">
      ${field('iw','Ширина, м',mm(i.w),[i.type==='sink'?500:i.type==='hob'||i.type==='tall'||i.type==='fridge'?600:300,opening?4800:1800])}
      ${opening?field('ih','Высота, м',mm(i.h),[250,mm(p.h)-(i.type==='window'?1020:20)])+field('io','Отступ, м',f.offset,[0,mm(i.rot%180?p.d:p.w)-f.width]):button('rotate','Повернуть 90°')}</div>`}
      ${i.type==='sink'?toggle('round','Круглая мойка',i.round):''}
      ${i.type==='upper'?toggle('lift','Складные дверцы',i.lift):''}
      ${i.type==='fridge'||i.type==='upper'&&!i.lift?toggle('hinge','Петли справа',i.hinge==='right'):''}
      ${opening?'<p>Отступ от начала стены по часовой стрелке. Учитывается место перед дверью.</p>':''}
      ${button('remove','Удалить','gp-wide')}${button('library','К списку модулей','gp-wide')}`
  }
  function photoMode(enabled){
    clean=enabled
    scene?.release()
    app.classList.toggle('gp-clean',enabled)
    $('.gp-msg').hidden=true
    photoControl()
    scene?.resize()
    if(enabled)host.querySelector('canvas')?.focus({preventScroll:true})
  }
  function photoControl(){
    $('.gp-photo').innerHTML=mode==='plan'?'':clean
      ?tool('photo','eye','Показать интерфейс')
      :tool('photo','hide','Скрыть интерфейс для снимка')
  }
  function actions(){
    let html=mode==='plan'&&kitchen?group('layer',{base:'Низ',upper:'Верх'},layer):''
    if(!kitchen)html=button('toggle:hidden',icon('eye')+(p.hidden?'Фасады':'Внутри'))
    if(mode!=='plan'&&opened)html+=button('shut','Закрыть '+(kitchen?'фасады':'двери'))
    if(mode==='walk'&&seated)html=button('stand',icon('walk')+'Встать','gp-primary')
    else if(mode==='walk'&&!opened&&p.items.some(i=>['stool','chair'].includes(i.type)))html=button('sit','Сесть')
    $('.gp-actions').innerHTML=html
  }
  function ui(keep=true){
    const scroll=keep?content.scrollTop:0
    app.classList.toggle('gp-fold',folded||mode==='walk'||expanded)
    app.classList.toggle('gp-wide-view',expanded)
    app.classList.toggle('gp-walk',mode==='walk')
    host.hidden=mode==='plan'
    paper.style.display=mode==='plan'?'block':'none'
    $('[data-do="undo"]').disabled=!undo.length
    $('[data-do="redo"]').disabled=!redo.length
    $('.gp-tabs').innerHTML=Object.entries(tabs).map(([k,t])=>button('tab:'+k,icon(k)+t,'',`aria-pressed="${tab===k&&!folded}"`)).join('')
    $('.gp-modes').innerHTML=failed?button('retry','Попробовать 3D'):group('mode',kitchen?{scene:'3D',plan:'План',walk:icon('walk')+'Прогулка'}:{scene:'3D',plan:'Чертёж'},mode,kitchen?3:2)
    const hideControls=tool('photo','hide','Скрыть интерфейс для снимка')
    photoControl()
    $('.gp-tools').innerHTML=(mode!=='walk'?tool('zoom:1','more','Приблизить')+tool('zoom:-1','less','Отдалить'):'')+tool('zoom:0','camera','Исходный вид')+tool('full',expanded?'x':'full',expanded?'Выйти из полного экрана':'На весь экран')+
      (mode==='plan'?'':(hasHood()?lightButton('toggle:hoodLight','hood',p.hoodLight,'свет вытяжки'):'')+
        lightButton('lights','bulb',p.light,p.light?'весь свет':'общий свет')+
        tool('toggle:evening',p.evening?'sun':'moon',p.evening?'Вернуть дневной свет':'Включить ночной режим'))+(mode==='walk'?hideControls:'')
    const panel={room:roomPanel,body:bodyPanel,add:addPanel,finish:finishesPanel,detail:detailPanel}
    content.innerHTML=(failed?`<p>${failed} Доступен 2D-режим.</p>`:'')+
      (tab==='add'&&picked()?editor(picked()):panel[tab]())
    content.scrollTop=scroll
    actions()
  }
  function render(keep=true,roomField=null){
    if(roomField){
      // On blur keep the next tap's target mounted, including presets and the height input.
      const room=serialize(p)
      const value=roomField.name==='area'?decimal(room.area,2):metres(room[roomField.name])
      roomField.value=roomField.defaultValue=value
      $('.room-result').textContent=roomSummary(room,entryMode==='area'&&!room.points?.length)
      for(const b of content.querySelectorAll('[data-area]'))b.setAttribute('aria-pressed',String(+b.dataset.area===room.area))
      $('.gp-room-notes').innerHTML=roomNotes()
      actions()
      $('[data-do="undo"]').disabled=!undo.length
      $('[data-do="redo"]').disabled=!redo.length
    }else ui(keep)
    if(mode==='plan')draw()
    else if(scene)try{scene.update(p);scene.resize()}catch(error){failure(error)}
  }
  function view(next){
    if(failed&&next!=='plan')return
    if(clean)photoMode(false)
    const old=mode;$(".gp-msg").hidden=true
    mode=next
    if(mode==='plan'&&kitchen&&old!==mode){
      tab='add';folded=false;p.selected=null
    }
    if(mode==='scene'&&old==='plan'&&kitchen){tab='room';p.selected=null}
    if(old==='walk'&&mode!=='walk')scene?.mode('orbit')
    render(false)
    if(mode==='walk'&&old!==mode){
      scene?.mode('walk')
      message(matchMedia('(pointer:coarse)').matches?'Слева ходите, справа ведите пальцем для обзора.':'Шагайте стрелками или WASD. Потяните мышью для обзора.',2300)
    }
  }
  function failure(error){
    console.warn('Геометрия · запуск 3D',error)
    failed=error?.code==='webgl'?'Браузер не предоставил WebGL 2. Проверьте графическое ускорение.':
      error?.code==='lost'?'Прервалась работа графики. Повторите запуск 3D.':
      error?.code==='module'?'Не загрузился модуль 3D. Проверьте соединение и обновите страницу.':
      'Не удалось построить 3D-сцену. Обновите страницу или повторите запуск.'
    if(clean){clean=false;app.classList.remove('gp-clean')}
    scene?.destroy();scene=null
    mode='plan';render()
    message(failed+' Доступен 2D-режим.')
  }
  async function load(){
    $('.gp-loader').hidden=false
    failed=''
    try{
      const {createKitchenScene}=await import('./scene.js?v=69017ce6354b').catch(cause=>{throw Object.assign(Error('scene.js',{cause}),{code:'module'})})
      if(dead)return
      scene=createKitchenScene(host,{message,failure,ignorePick:()=>clean,openCount:n=>{opened=n;actions()},seat:v=>{seated=v;actions()},light:k=>k==='hood'?act('toggle','hoodLight'):act('lights'),select:id=>{
        if(tab==='add'&&kitchen){p.selected=id;ui(false)}
      }})
      view('scene')
    }catch(error){failure(error)}
    finally{$('.gp-loader').hidden=true}
  }
  function adjust(i,values){
    const next={...i,...values}
    if(!K.position(p,next,next.x,next.y,false)){
      message('Здесь недостаточно места. Передвиньте соседний модуль.')
      return false
    }
    Object.assign(i,next)
    p.custom=true
  }
  function relocate(i,values){
    const f={...K.fixture(p,i),...values}
    p.items=p.items.filter(o=>o.id!==i.id)
    if(!K.place(p,f)){message('Для проёма нет места на этой стене. Измените отступ или ширину.');return false}
    p.selected=p.items.at(-1).id;p.custom=true
  }
  function arrange(layout){
    const keep=p.measured||p.custom
    const notes=K.arrange(p,layout,keep?p.items.filter(K.opening).map(i=>K.fixture(p,i)):null)
    if(notes.length)message(notes.join(' '))
    p.notes=[...(p.notes||[]).filter(s=>s.includes('замера')||s.includes('Коммуникации')),...notes]
    layer='base';resetZoom()
  }
  function resizeField(el){
    const key=el.dataset.field,n=readInput(el)
    if(!el.validity.valid||n==null){
      message(el.validationMessage||'Введите размер в метрах.')
      el.value=el.defaultValue;el.setCustomValidity('')
      if(key==='area')$('.room-result').textContent=roomSummary(serialize(p),true)
      return
    }
    if(n===parseNumber(el.defaultValue,key==='area')){
      if(key==='area')$('.room-result').textContent=roomSummary(serialize(p),true)
      return
    }
    change(()=>{
      if(!kitchen){
        p[key]=n
        const [low,high]=sections(p.span),count=Math.min(high,Math.max(low,p.count))
        if(p.count!==count)message('Число секций адаптировано под ширину шкафа.')
        p.count=count
      }else if(key==='area'){
        const {length,width}=estimate(n)
        p.area=n;p.w=length/10;p.d=width/10
        arrange(p.layout)
      }else if(key[0]==='i'){
        const i=picked()
        if(K.opening(i))return relocate(i,{[({iw:'width',ih:'height',io:'offset'})[key]]:n})
        return adjust(i,{w:n/10})
      }else{
        p[key]=n/10
        if(key!=='h'){
          delete p.area
          if(p.points?.length){
            const axis=key==='w'?'x':'y',old=Math.max(...p.points.map(v=>v[axis]))
            if(old)for(const v of p.points)v[axis]*=n/old
          }
          arrange(p.layout)
        }
        else if(p.items.some(i=>K.opening(i)&&i.h+(i.type==='window'?102:2)>p.h)){
          message('Проём выше комнаты. Сначала измените его размер.');return false
        }
      }
    },true,el.closest('.room-entry')?el:null)
  }
  function fullscreen(){
    expanded=!expanded
    if(expanded){
      const req=app.requestFullscreen||app.webkitRequestFullscreen
      try{req?.call(app)?.catch(()=>{})}catch{}
    }else if(document.fullscreenElement===app||document.webkitFullscreenElement===app){
      try{(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch{}
    }
    render()
  }
  function download(name,url){
    const a=document.createElement('a')
    a.href=url;a.download=name;a.click()
  }
  async function act(key,v){
    $(".gp-msg").hidden=true
    const i=picked()
    switch(key){
      case 'exit':persist(true);api.go('home');break
      case 'order':{
        if(api.staff){api.go('office');return}
        const order=$('[data-do="order"]')
        order.disabled=true
        const preview=mode==='plan'?await planPreview():snapshot()
        if(dead)return
        order.disabled=false
        if(expanded)fullscreen()
        api.order(serialize(p),preview);break
      }
      case 'save':
        persist(true)
        show('Сохранить проект','<p>Скачайте копию проекта с размерами, расположением модулей и выбранными материалами.</p>'+button('json','Скачать проект JSON','gp-wide')+(mode==='plan'?'':button('image','Скачать изображение','gp-wide')))
        break
      case 'json':{
        const url=URL.createObjectURL(new Blob([JSON.stringify(serialize(p),null,2)],{type:'application/json'}))
        download(kind+'.json',url)
        setTimeout(()=>URL.revokeObjectURL(url),4000);break
      }
      case 'image':download(kind+'.jpg',scene.snapshot());break
      case 'close':dialog.close();break
      case 'reset':show('Начать заново?','<p>Вернём исходные параметры. Действие можно отменить.</p>'+button('clear','Восстановить пример','gp-primary'));break
      case 'clear':dialog.close();change(()=>{p=project(kind)[0];scene?.closeAll();resetZoom()});scene?.reset();break
      case 'undo':case 'redo':{
        const stack=key==='undo'?undo:redo
        if(!stack.length)break
        ;(key==='undo'?redo:undo).push(p)
        p=stack.pop()
        persist();render();break
      }
      case 'mode':view(v);break
      case 'retry':if($('.gp-loader').hidden)load();break
      case 'photo':photoMode(!clean);break
      case 'full':fullscreen();break
      case 'zoom':magnify(+v);break
      case 'sit':if(!seated)scene?.sit();break
      case 'stand':if(seated)scene?.sit();break
      case 'lights':change(()=>{
        p.light=!p.light
        if(kitchen){p.strip=p.light;if(!p.light)p.hoodLight=false}
      });break
      case 'shut':scene?.closeAll();break
      case 'tab':
        folded=compact.matches&&v===tab&&!folded
        tab=v;p.selected=null
        render(false);break
      case 'layout':if(v!==p.layout)change(()=>arrange(v));break
      case 'surface':surface=v;ui();break
      case 'color':change(()=>{p[surface]=v;if(!kitchen&&surface==='lower')p.hidden=false});break
      case 'builtin':change(()=>{p.builtin=v==='yes'});break
      case 'doors':case 'filling':case 'material':change(()=>{
        p[key]=v
        if(key==='doors'||key==='filling')p.hidden=key==='filling'
      });break
      case 'count':{
        const [lo,hi]=sections(p.span)
        if(p.count+Number(v)<lo||p.count+Number(v)>hi){message(`Для такой ширины доступно от ${lo} до ${hi} секций.`);break}
        change(()=>{p.count+=Number(v)});break
      }
      case 'toggle':
        if(v==='lite'){scene.quality(!scene.lite);ui();break}
        change(()=>{
          if(v==='hinge')i.hinge=i.hinge==='right'?'left':'right'
          else if(v==='round'||v==='lift')i[v]=!i[v]
          else p[v]=!p[v]
          if(v==='soft')p.items.forEach(o=>o.soft=p.soft)
        });break
      case 'openings':view('plan');tab='add';p.selected=null;folded=false;ui(false);break
      case 'library':p.selected=null;render(false);break
      case 'wall':change(()=>relocate(i,{wall:+v}));break
      case 'layer':layer=v;p.selected=null;render(false);break
      case 'rotate':change(()=>adjust(i,{rot:(i.rot+90)%360}));break
      case 'remove':if(i)change(()=>{
        p.items=p.items.filter(o=>o.id!==i.id);p.selected=null;p.custom=true;K.syncEquipment(p)
      },false);break
      case 'add':
        if(mode!=='plan')view('plan')
        if(p.items.length>=70){message('В проекте уже 70 элементов. Удалите лишние.');break}
        change(()=>{
          const o=K.add(p,v)
          if(!o){message('Нет свободного места для этого модуля.');return false}
          K.syncEquipment(p)
          p.custom=true;layer=K.wall(o)?'upper':'base'
        },false)
        break
    }
  }


  on(app,'input',e=>{
    const el=e.target
    if(el.dataset.field==='area'){
      const n=readInput(el)
      $('.room-result').textContent=el.validationMessage||(n?roomSummary(estimate(n)):'Введите площадь комнаты.')
    }
  })
  on(app,'click',e=>{
    const option=e.target.closest('[data-size-mode],[data-area]')
    if(option){
      if(option.dataset.sizeMode){entryMode=option.dataset.sizeMode;ui()}
      else{
        const input=$('[data-field=area]')
        input.value=option.dataset.area;resizeField(input)
      }
      return
    }
    const b=e.target.closest('[data-do]')
    if(b)act(...b.dataset.do.split(':'))
  })
  on(app,'change',e=>{if(e.target.dataset.field)resizeField(e.target)})
  on(app,'keydown',e=>{
    if(e.target.matches('input')){
      if(e.key==='Enter')e.target.blur()
      return
    }
    if(dialog.open)return
    if(e.code==='Escape'){
      if(clean){e.preventDefault();photoMode(false)}
      else if(mode==='walk')view('scene')
      else if(expanded)fullscreen()
    }
    if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();act(e.shiftKey?'redo':'undo')}
  })
  const fsChanged=()=>{
    if(!document.fullscreenElement&&!document.webkitFullscreenElement&&expanded){expanded=false;render()}
  }
  on(document,'fullscreenchange',fsChanged)
  on(document,'webkitfullscreenchange',fsChanged)
  const grip=$('.gp-grip')
  let gripY
  on(grip,'pointerdown',e=>{gripY=e.clientY;grip.setPointerCapture(e.pointerId)})
  on(grip,'pointerup',e=>{
    folded=Math.abs(e.clientY-gripY)<10?!folded:e.clientY>gripY
    render()
  })
  on(grip,'keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();folded=!folded;render()}})
  on(compact,'change',()=>{folded=false;render()})
  const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(paper.getScreenCTM().inverse())
  let pinch
  function stretch(e){
    if(e.touches.length!==2){pinch=null;return}
    const [a,b]=e.touches,gap=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
    if(drag){
      p=drag.old
      drag=null
      paper.classList.remove('gp-invalid')
    }
    if(!pinch)pinch={gap,zoom}
    zoom=Math.max(.7,Math.min(4,pinch.zoom*gap/Math.max(1,pinch.gap)))
    draw()
  }
  for(const name of ['touchstart','touchmove','touchend','touchcancel'])on(paper,name,stretch)
  on(paper,'pointerdown',e=>{
    if(drag||pinch||e.button!==0)return
    const id=e.target.closest('[data-id]')?.dataset.id||null
    paper.setPointerCapture(e.pointerId)
    drag={id,old:clone(p),pt:point(e),pointer:e.pointerId}
    p.selected=id
    if(id)draw()
  })
  on(paper,'pointermove',e=>{
    if(!drag||drag.pointer!==e.pointerId)return
    const pt=point(e),dx=Math.round(pt.x-drag.pt.x),dy=Math.round(pt.y-drag.pt.y)
    if(!dx&&!dy)return
    if(!drag.id){
      if(zoom>1){
        pan.x=Math.max(-p.w/2,Math.min(p.w/2,pan.x-dx))
        pan.y=Math.max(-p.d/2,Math.min(p.d/2,pan.y-dy));draw()
      }
      return
    }
    const i=picked(),old=drag.old.items.find(o=>o.id===drag.id),next={...i}
    const possible=K.position(p,next,old.x+dx,old.y+dy)
    paper.classList.toggle('gp-invalid',!possible)
    if(possible){Object.assign(i,next);drag.changed=true;draw()}
  })
  function endDrag(e){
    if(!drag||drag.pointer!==e.pointerId)return
    if(paper.classList.contains('gp-invalid'))message('Недостаточно места. Проверьте соседние модули и проход.')
    paper.classList.remove('gp-invalid')
    if(drag.id){
      if(drag.changed){p.custom=true;remember(drag.old)}
      tab='add';folded=false
    }
    drag=null;render(false)
  }
  on(paper,'pointerup',endDrag);on(paper,'pointercancel',endDrag)
  on(paper,'wheel',e=>{e.preventDefault();magnify(-Math.sign(e.deltaY))},{passive:false})
  ui()
  persist()
  await load()
  if(initialNotes.length&&!failed)message(initialNotes.join(' '),8500)
  return ()=>{
    dead=true
    clearTimeout(toastTimer)
    events.abort()
    scene?.destroy()
    app.remove()
  }
}



