import { company, works, categories } from './content.js?v=69017ce6354b'
export { company, works }

const icons = {
  box: '<path d="M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5m-9 5v10"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  prev: '<path d="m15 5-7 7 7 7"/>',
  close: '<path d="m5 5 14 14m0-14L5 19"/>',
  menu: '<path d="M2 8h20M2 16h20"/>',
  phone: '<path d="M4 3h4l2 5-2.6 2.4a16 16 0 0 0 6.2 6.2L16 14l5 2v4q0 2-3 1A20 20 0 0 1 3 6q-1-3 1-3Z"/>',
  clip: '<path d="m9 14 8-8a2 2 0 0 1 3 3L10 19a4 4 0 1 1-6-6L15 2"/>',
}
const icon = key => `<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">${icons[key]}</svg>`
const button = (route, label, style = '') => `<button class="sh-btn ${style}" data-go="${route}">${label}</button>`
const link = (href, label) => `<a href="${href}" target="_blank" rel="noopener noreferrer" class="sh-btn">${label}</a>`
const navigation = [['catalog','Наши работы'],['about','О мастерской'],['contacts','Контакты']]
const nav = route => navigation.map(([to, label]) => `<a href="#/${to}" data-go="${to}" ${route === to ? 'aria-current="page"' : ''}>${label}</a>`).join('')
let intro = true, lastFilter = 'all'
function brand(animate=false){
  return `<a class="sh-brand${animate?' sh-intro':''}" href="#/home" data-go="home" aria-label="${company.name}, главная">
    <svg viewBox="0 0 50 54" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="miter" aria-hidden="true">
      <path d="M3 38V14L25 2l22 12-22 12-15-8"/>
      <path d="M3 14l22 12v25L3 38V24"/>
      <path d="M25 51l22-13V23L33 31v8"/>
    </svg>${company.name}</a>`
}
export function header(route=''){
  const logo = brand(intro)
  intro = false
  return `<header class="sh-head${route==='home'?' sh-overlay':''}"><div class="sh-bound">
    ${logo}
    <nav aria-label="Разделы">${nav(route)}</nav>
    ${button('contact','Связаться')}
    <button class="sh-menu" popovertarget="sh-nav" aria-label="Меню">${icon('menu')}</button>
    <div popover id="sh-nav">
      <div>${brand()}<button popovertarget="sh-nav" aria-label="Закрыть меню">${icon('close')}</button></div>
      <nav aria-label="Мобильное меню">${nav(route)}</nav>
      <a class="sh-tel" href="tel:${phone()}">${icon('phone')}${company.phone}</a>
    </div>
  </div></header>`
}
const phone = () => company.phone.replace(/[^+0-9]/g, '')
const photo = id => works.find(w => w.id === id)
const featured = ['coffee', 'closet', 'panel', 'circle'].map(photo)
function hero(){
  return `<section class="sh-hero">
    <picture>
      <source media="(max-aspect-ratio: 4/5)" srcset="./showcase/photos/portrait.webp?v=69017ce6354b">
      <img src="${photo('glass').src}" alt="Кухня мастерской с деревянными фасадами и подсветкой" fetchpriority="high">
    </picture>
    <div class="sh-bound sh-caption">
      <h1>Мебель по вашим меркам</h1>
      <div class="sh-lead">
        <p>Делаем мебель на заказ в Иркутске. Пришлите фото комнаты, готовый эскиз или соберите проект в 3D.</p>
        <div class="sh-actions">${button('estimate','Рассчитать стоимость','sh-gold')}${button('create',icon('box')+'Создать в 3D')}</div>
      </div>
    </div>
  </section>`
}
function tile(w) {
  return `<button data-photo="${w.id}" class="sh-tile">
    <span><img src="${w.thumb}" srcset="${w.thumb} 620w, ${w.src} ${w.width}w" sizes="(max-width: 650px) 96vw, (max-width: 940px) 50vw, 33vw" alt="" width="${w.width}" height="${w.height}" decoding="async" loading="lazy"></span>
    ${w.title}</button>`
}
const gallery = () => `<dialog class="sh-viewer" aria-label="Просмотр работ">
  <div class="sh-frame">
    <div class="sh-tools"><span aria-live="polite"></span><button aria-label="Закрыть фотографию" data-turn="close" autofocus>${icon('close')}</button></div>
    <div class="sh-stage"><img alt="" draggable="false"><p hidden>Фотография не загрузилась</p></div>
    <div class="sh-bar">
      <div class="sh-step"><button aria-label="Предыдущая фотография" data-turn="-1">${icon('prev')}</button>
      <button aria-label="Следующая фотография" data-turn="1">${icon('next')}</button></div>
      <h2></h2>
      <button class="sh-btn sh-gold" data-turn="choose">Хочу похожую мебель</button>
    </div>
  </div>
</dialog>`
function selection(){
  return `<section class="sh-bound sh-block">
    <h2>Избранные работы</h2>
    <div class="sh-picks">${featured.map(tile).join('')}</div>
    <div class="sh-more">${button('catalog','Все работы')}</div>
  </section>`
}
function catalog(){
  return `<section class="sh-bound sh-block sh-first">
    <h1>Наши работы</h1>
    <div class="sh-filters" role="group" aria-label="Категории мебели">
      ${Object.entries({all:'Все',...categories}).map(([id,label]) => `<button class="sh-btn" data-filter="${id}" aria-pressed="${id==='all'}">${label}</button>`).join('')}
    </div>
    <div class="sh-grid">${works.map(tile).join('')}</div>
  </section>`
}
const ideas=[
  ['kitchen','Кухня','Попробуйте разные планировки. Расставьте технику и посмотрите, останется ли место для обеденного стола.','walnut'],
  ['wardrobe','Шкаф','Задайте ширину и высоту шкафа. Распределите полки и ящики, выберите отделку и способ открывания дверей.','shelf'],
]
function design(){
  return `<section class="sh-design sh-bound">
    <div class="sh-model">
      <div class="sh-demo"></div>
      <div>
        <h2>Ваш проект в 3D</h2>
        <div class="sh-options" role="group" aria-label="Выберите мебель">${ideas.map(([key,label],i)=>`<button class="sh-btn" data-project="${i}" aria-pressed="${!i}">${label}</button>`).join('')}</div>
        <p aria-live="polite"></p>
        ${button('kitchen',icon('box')+'Создать в 3D','sh-gold')}
      </div>
    </div>
    <div class="sh-upload"><div><h3>Уже есть фото или план?</h3>
      <p>Приложите к заявке снимок комнаты, эскиз или дизайн-проект в PDF.</p></div>
      ${button('order',icon('clip')+'Прикрепить к заявке')}
    </div>
  </section>`
}
function workshop(page){
  const level=page?'h1':'h2'
  return `<section class="sh-bound sh-block sh-studio ${page?'sh-first':''}">
    <div><${level}>О мастерской</${level}>
      <p>«${company.name}» делает корпусную и встроенную мебель в Иркутске. Проектируем кухни, шкафы и гардеробные, обустраиваем гостиные, детские, ванные и домашние кабинеты.</p>
      ${page?`<p>Если у вас есть дизайн-проект, по нему подготовим предварительный расчёт. Если пока есть только идея, пришлите пример мебели и фото места, где она будет стоять.</p>`:''}
      <p>Подберём материалы и фурнитуру, уточним размеры на замере. После согласования проекта изготовим и установим мебель.</p>
      ${page?button('estimate','Рассчитать стоимость','sh-gold'):button('about','Как мы работаем')}
    </div>
    <img src="./showcase/photos/detail.webp?v=69017ce6354b" alt="Рельефный фасад и открытая полка с подсветкой" loading="${page?'eager':'lazy'}">
  </section>`
}
const reviews=[
  ['Александр','Сами посоветовали, где можно попроще, где экономить нельзя.'],
  ['Anastasia','Ждать конечно пришлось, но тумбу сделали безупречно!'],
]
function quotes(){
  return `<section class="sh-reviews sh-bound"><h2>Отзывы</h2>
    ${reviews.map(([author,quote])=>`<figure><blockquote>«${quote}»</blockquote>
    <figcaption>${author} · 2ГИС</figcaption></figure>`).join('')}
    ${link(company.map+'/tab/reviews','Все отзывы')}
  </section>`
}
function address(page){
  const level=page?'h1':'h2'
  return `<section class="sh-address sh-bound sh-block ${page?'sh-first':''}">
    <div><${level}>Контакты</${level}>
      <a href="tel:${phone()}" class="sh-phone">${company.phone}</a>
      <p>${company.address}<br>Перед визитом позвоните в мастерскую.</p>
      <div class="sh-actions">${button('contact','Связаться','sh-gold')}${link(company.map,'На карте')}</div>
      ${page?`<div class="sh-actions">${link(company.messenger,'Написать в WhatsApp')}${button('order','Оставить заявку')}</div>`:''}
    </div>
    ${page?`<img alt="Рабочее место в кабинете" src="${photo('library').src}">`:`<nav aria-label="Разделы внизу страницы">${brand()}${nav()}</nav>`}
  </section>`
}
export function mount(root, api, route) {
  const home=route==='home', portfolio=route==='catalog'
  const body=home ? hero()+selection()+design()+workshop(false)+quotes() :
    portfolio ? catalog() : route==='about' ? workshop(true)+quotes() : ''
  root.innerHTML=header(route)+`<main class="sh-site">${body}${address(route==='contacts')}${home||portfolio?gallery():''}</main>`
  const site=root.querySelector('.sh-site')
  const $=q=>site.querySelector(q)
  const pressed=(selector,active)=>site.querySelectorAll(selector).forEach(b=>b.setAttribute('aria-pressed',String(b===active)))
  function project(index){
    const [key,,description,id]=ideas[index]
    $('.sh-demo').innerHTML=`<img src="${photo(id).src}" alt="${photo(id).title}" loading="lazy">`
    $('.sh-model p').textContent=description
    $('.sh-model [data-go]').dataset.go=key
    pressed('[data-project]',$(`[data-project="${index}"]`))
  }
  if(home)project(0)
  if(!home&&!portfolio)return
  let set=home?featured:works, position=0, touch
  const viewer=$('.sh-viewer')
  const img=$('.sh-stage img')
  function show(n){
    position=(n+set.length)%set.length
    const w=set[position]
    img.hidden=false
    $('.sh-stage p').hidden=true
    img.alt=w.title
    img.src=w.src
    $('.sh-tools span').textContent=`${position+1} из ${set.length}`
    $('.sh-step').hidden=set.length===1
    $('.sh-bar h2').textContent=w.title
    if(!viewer.open)viewer.showModal()
  }
  img.onerror=()=>{img.hidden=true;$('.sh-stage p').hidden=false}
  viewer.onkeydown=e=>{
    if(e.key==='ArrowRight')show(position+1)
    if(e.key==='ArrowLeft')show(position-1)
  }
  const stage=$('.sh-stage')
  stage.ontouchstart=e=>{touch=e.touches.length===1?e.touches[0]:null}
  stage.ontouchend=e=>{
    if(!touch)return
    const dx=e.changedTouches[0].clientX-touch.clientX, dy=e.changedTouches[0].clientY-touch.clientY
    if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.5)show(position+(dx<0?1:-1))
    touch=null
  }
  site.onclick=e=>{
    const button=e.target.closest('button')
    if(!button)return
    const {filter,photo,turn,project:index}=button.dataset
    if(filter){
      lastFilter=filter
      pressed('[data-filter]',button)
      set=works.filter(w=>filter==='all'||w.category===filter)
      $('.sh-grid').innerHTML=set.map(tile).join('')
    }
    if(photo)show(set.findIndex(w=>w.id===photo))
    if(index!==undefined)project(Number(index))
    if(turn==='close'||turn==='choose'){
      viewer.close()
      if(turn==='choose')api.like(set[position])
    }else if(turn)show(position+Number(turn))
  }
  if(portfolio&&lastFilter!=='all')$(`[data-filter="${lastFilter}"]`)?.click()
  return ()=>{if(viewer.open)viewer.close()}
}

