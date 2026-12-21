import {$,esc,notify,modal,btn,action,missing} from './ui.js?v=69017ce6354b'
import {fresh,read,write,list,remove,cleanup} from './store.js?v=69017ce6354b'
import {quiz,categoryCards,seed} from './quiz.js?v=69017ce6354b'
import {order} from './order.js?v=69017ce6354b'
import {measure} from './measure.js?v=69017ce6354b'
import {demo,office} from './office.js?v=69017ce6354b'

const root=$('#root')
const pop=$('#pop')
let site,draft,active,stop,current,token=0,submitting=false
const warn=e=>notify(e.message||'Не удалось сохранить данные.')
const saveDraft=()=>write('draft',draft).catch(warn)
const publicRoutes=['home','catalog','about','contacts']
const path=()=>location.hash.replace(/^#\/?/,'').split('?')[0]||'home'
const routeName=()=>path().split('/')[0]
function go(to){
  pop.close()
  if(to==='contact')return contact()
  if(to==='create'){
    modal(`<h2>Что создадим в 3D?</h2>${categoryCards(site.works,true)}`)
    return
  }
  if(to===path())render().catch(failure)
  else location.hash='/'+to
}
function contact(){
  const {phone,messenger}=site.company
  modal(`<h2>Связаться с мастерской</h2><div class="stack">
  ${phone?`<a href="tel:${phone.replace(/[^+\d]/g,'')}" class="b option">Позвонить　${esc(phone)}</a>`:''}
  ${messenger?`<a class="b option" href="${esc(messenger)}" target="_blank" rel="noopener">Написать в WhatsApp</a>`:''}
  ${btn('Оставить заявку','order','primary')}</div>`)
}
function category(cat){
  if(cat===draft.category)return
  draft.category=cat;draft.answers={};draft.step=0;draft.size={};draft.project=false
  if(draft.work?.category!==cat)delete draft.work
  saveDraft()
}
function like(w){
  category(w.category)
  draft.work={id:w.id,src:w.src,title:w.title,category:w.category}
  draft.project=false;saveDraft();go('order')
}
function reset(purge=false){
  const body=purge?'Будут удалены все карточки специалиста и их вложения в этом браузере.':'Исчезнут ответы, загруженные файлы и 3D-проекты текущего черновика. Оформленные заявки останутся в кабинете.'
  const d=modal(`<h2>${purge?'Очистить кабинет?':'Сбросить проект?'}</h2><p>${body}</p><div class="row">${action('Отмена','close')+action(purge?'Удалить заявки':'Сбросить','confirm','primary')}</div>`)
  $('[data-do=confirm]',d).onclick=async()=>{
    if(purge){
      const leads=await list()
      for(const p of leads)await remove('lead-'+p.key)
      await cleanup(leads.flatMap(p=>p.files));active=null;await remove('selected')
    }else{
      const files=draft.files
      draft=fresh();await saveDraft();await cleanup(files)
    }
    go(purge?'demo':'home')
  }
}
async function submit(p,sample=false){
  if(submitting)return
  submitting=true
  try{
    const lead=structuredClone(p)
    lead.id='G-'+p.key.slice(0,8).toUpperCase()
    lead.created=new Date().toISOString()
    lead.missing=missing(p)
    lead.models=p.models[p.category]?{[p.category]:p.models[p.category]}:{}
    await write('lead-'+lead.key,lead)
    active=lead.key;await write('selected',active)
    if(!sample){draft=fresh();await saveDraft()}
    go(sample?'automation':'done')
  }finally{submitting=false}
}
function context(p,staff){
  const save=()=>{
    if(!staff)return saveDraft()
    p.missing=missing(p)
    return write('lead-'+p.key,p).catch(warn)
  }
  return {p,save,staff,works:site.works,go,like,category,reset,submit:()=>submit(p),select:async key=>{active=key;await write('selected',key);go('office')},
    back:()=>go(staff?'office':'order'),
    annotate:i=>go((staff?'staff-mark/':'mark/')+i+'/'+routeName()),
    showPlan:()=>go(staff?'staff-plan':'plan')}
}
async function render(){
  const t=++token
  if(typeof stop==='function')stop()
  stop=null
  pop.close()
  window.scrollTo(0,0)
  const [route,index,from]=path().split('/')
  const staff=['automation','office','done'].includes(route)||route.startsWith('staff-')||route.startsWith('view-')
  const p=staff?(active&&await read('lead-'+active))||(await list())[0]:draft
  if(t!==token)return
  if(staff&&!p&& !['office','automation'].includes(route))return go('office')
  const ctx=current=context(p,staff)
  root.replaceChildren()
  if(publicRoutes.includes(route)){
    stop=site.mount(root,ctx,route)
    return
  }
  const kind=route.replace('view-','')
  if(['kitchen','wardrobe'].includes(kind)){
    if(!staff)category(kind)
    const page=document.createElement('div')
    page.innerHTML='<div class="gm focus">Подготавливаем проект…</div>'
    root.append(page)
    const planner=await import('../planner/index.js?v=69017ce6354b')
    if(t!==token)return
    function save(config,preview){
      if(staff||!config||t!==token)return
      p.models[kind]={needsReview:p.models[kind]?.needsReview,config:structuredClone(config),preview:preview||p.models[kind]?.preview,description:planner.describe(config,kind)}
      ctx.save()
    }
    function handoff(config,preview){
      if(staff)return go('office')
      save(config,preview)
      if(kind==='kitchen'&&(!p.room.length&&!p.room.width||p.room.sketch)){
        const {length,width,height,fixtures}=config
        Object.assign(p.room,{area:config.area,length,width,height,fixtures:structuredClone(fixtures),sketch:true})
      }else if(kind==='kitchen'&&p.room.area>=2.88&&p.room.area<=63.75&&!p.room.points?.length){
        // Keep the customer's measured openings and optional height separate from defaults in the sketch.
        Object.assign(p.room,{area:config.area,length:config.length,width:config.width})
      }
      if(kind==='wardrobe')p.size={width:config.width,height:config.height,depth:config.depth}
      p.project=false;ctx.save();go('order')
    }
    let config=structuredClone(p.models[kind]?.config||null)
    if(!staff&&kind==='kitchen'&&config&&p.models[kind].needsReview){
      if(confirm('Замер изменён. Перестроить расстановку по новым размерам? Отделка сохранится. Нажмите «Отмена», чтобы открыть прежний эскиз.')){
        const guides={...seed(p),layout:config.layout,appliances:config.appliances}
        const model=await import('../planner/model.js?v=69017ce6354b')
        const [rebuilt]=model.project(kind,guides)
        for(const key of ['upper','lower','top','apron','floor','light','evening','strip','hoodLight','soft','glass','handles','material'])rebuilt[key]=config[key]
        config=model.serialize(rebuilt)
        delete p.models[kind].needsReview
      }
    }
    const destroy=await planner.mount(page,{staff,config,seed:seed(p),save,go:to=>go(staff?'office':to),order:handoff},kind)
    if(t===token)stop=destroy
    else if(typeof destroy==='function')destroy()
    return
  }
  root.innerHTML=site.header()+'<main class="gm workspace"></main>'
  const el=$('main.gm',root)
  if(['estimate','quiz'].includes(route))quiz(el,ctx,route)
  else if(route==='order')order(el,ctx)
  else if(['plan','measure','staff-measure','staff-plan'].includes(route))measure(el,ctx,route.endsWith('plan'))
  else if(['mark','staff-mark'].includes(route)){
    ctx.back=()=>go(staff?'office':from==='measure'?'measure':'order')
    await (await import('./markup.js?v=69017ce6354b')).markup(el,ctx,index)
  }
  else if(route==='demo')demo(el)
  else if(['automation','office'].includes(route))await office(el,ctx,route)
  else if(route==='done'){
    el.innerHTML=`<div class="focus"><h1>Заявка оформлена</h1><p>Номер ${esc(p.id)}. Демо-копия сохранена в этом браузере. Мастерская её не получит.</p>
    <div class="row">${btn('Как её увидит менеджер','automation','primary')+btn('На главную','home')}</div></div>`
  }
  else go('home')
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-go],[data-do],#pop [data-cat]')
  if(!b)return
  if(b.dataset.go||b.dataset.cat){
    e.preventDefault()
    if(current?.busy)return notify('Подождите, загружаются файлы.')
    if(b.dataset.go==='order'&&pop.open)draft.project=false
    go(b.dataset.go||b.dataset.cat);return
  }
  if(b.dataset.do==='sample'){
    b.disabled=true
    try{await submit(await (await import('./example.js?v=69017ce6354b')).example(site.works),true)}
    catch(err){warn(err);b.disabled=false}
  }
  if(routeName()==='demo'&&['reset','purge'].includes(b.dataset.do))reset(b.dataset.do==='purge')
})
window.addEventListener('storage-unavailable',()=>notify('Хранилище недоступно. Данные сохранятся только до перезагрузки.'))
function failure(e){
  root.innerHTML=`<main class="gm workspace"><h1>Раздел не загрузился</h1><p>Обновите страницу или продолжите с заявкой.</p><div class="row">${btn('На главную','home')+btn('Оставить заявку','order')}</div></main>`
  console.error(e)
}
async function boot(){
  draft=await read('draft')||fresh()
  active=await read('selected')
  site=await import('../showcase/index.js?v=69017ce6354b')
  window.addEventListener('hashchange',()=>render().catch(failure))
  await render()
}
boot().catch(failure)
