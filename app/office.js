import {$,esc,btn,action,details,cats,pairs,modelFor,missing,notify} from './ui.js?v=eca8ea9b8a8e'
import {bindFiles} from './attachments.js?v=eca8ea9b8a8e'
import {plan,fixtureText} from './measure.js?v=eca8ea9b8a8e'
import {list,read} from './store.js?v=eca8ea9b8a8e'

export function demo(el){
  const routes={home:'Основной сайт',catalog:'Каталог',kitchen:'Кухня в 3D',wardrobe:'Шкаф в 3D',measure:'Цифровой замер',automation:'Автоматизация',office:'Кабинет специалиста'}
  el.innerHTML=`<h1>От идеи до замерного листа</h1>
    <p>Тестовые обращения остаются в этом браузере. Для показа используйте вымышленные данные.</p>
    <div class="row">${action('Загрузить пример заявки','sample','primary')}${btn('Открыть кабинет','office')}</div>
    <div class="split"><section class="panel"><h2>Есть пример мебели</h2><p>Выберите работу, приложите фото или план и укажите размеры. После оформления откройте карточку, отметьте коммуникации и скачайте замерный лист.</p>${btn('Выбрать работу','catalog')}</section>
    <section class="panel"><h2>Нужна помощь с выбором</h2><p>Выберите кухню и помощь с подбором. Соберите вариант в 3D, смените материал и осмотрите комнату в режиме прогулки. Передайте проект в заявку.</p>${btn('Начать подбор','estimate')}</section></div>
    <h2>Прямые ссылки</h2><div class="row">${Object.entries(routes).map(([k,v])=>`<a class="b" href="#/${k}">${v}</a>`).join('')}</div>
    <div class="row">${action('Сбросить текущий проект','reset','quiet')}${action('Очистить тестовые заявки','purge','quiet')}</div>`
}
export async function office(el,ctx,route){
  const leads=await list()
  const p=ctx.p
  if(!p){
    el.innerHTML=`<h1>Заявок пока нет</h1><p>Оформите заявку или загрузите тестовую карточку с планом кухни.</p><div class="row">${action('Загрузить пример заявки','sample','primary')+btn('К сценариям','demo')}</div>`
    return
  }
  const m=modelFor(p)
  if(route==='automation'){
    el.innerHTML=`<h1>Как поступает заявка</h1><p>Локальная демонстрация. Сотрудники не получат сообщение.</p>
      <div class="split"><div><h2>Обращение ${esc(p.id)}</h2>
      ${pairs({'Получено':new Date(p.created).toLocaleString('ru-RU'),'Вложений в браузере':p.files.length,'Проект':m?'Конфигурация 3D':'Без 3D','Уточнить':missing(p).join(', ')||'Детали при звонке'})}
      <div class="row">${btn('Открыть карточку','office','primary')+btn('К сценариям','demo')}</div></div>
      <div class="panel"><small>Предпросмотр уведомления менеджеру</small>
      <div class="message"><strong>Новое обращение · ${esc(cats[p.category]||'Мебель')}</strong>
      <p>${esc(p.contact.name)} ${esc(p.contact.phone)}</p><p>${esc([p.work?.title,details(p)['Помещение'],details(p)['Размеры мебели'],p.contact.note].filter(Boolean).join(' · '))}</p>
      ${m?.preview?`<img class="render" src="${esc(m.preview)}" alt="Проект">`:''}${pairs({...p.answers,...m?.description,'Файлы':p.files.map(f=>f.name).join(', ')})}<small>${esc(p.id)}</small></div></div></div>`
    return
  }
  el.innerHTML=`<div class="row spread"><h1>Кабинет специалиста</h1>${btn('Сценарии показа','demo')}</div>
  <div class="row"><select aria-label="Заявка" id="leads">${leads.map(l=>`<option value="${esc(l.key)}" ${l.key===p.key?'selected':''}>${esc(l.id)} · ${esc(cats[l.category]||'Мебель')} · ${esc(l.contact.phone)}</option>`).join('')}</select>${btn('Уведомление','automation')+action('Загрузить пример заявки','sample')}</div>
  ${$('meta[name=local-inbox]')&&location.hostname==='127.0.0.1'?action('Записать копию в локальную базу','local'):''}
  <div class="split"><div><div class="panel"><h2>Обращение</h2>${pairs(details(p))}${Object.keys(p.answers).length?'<h2>Подбор</h2>'+pairs(p.answers):''}
  ${p.work?`<img class="render" src="${esc(p.work.src)}" alt="Выбранная работа">`:''}</div>
  ${m?`<div class="panel"><h2>Проект</h2>${m.needsReview?'<p>Замер изменён после создания проекта. Проверьте расстановку.</p>':''}${m.preview?`<img class="render" src="${esc(m.preview)}" alt="Проект">`:''}${pairs(m.description)}${btn('Посмотреть в 3D','view-'+p.category)}</div>`:''}</div>
  <div><div class="panel"><h2>Замерный лист</h2>${p.room.length&&p.room.width?plan(p.room):'<p>План ещё не заполнен.</p>'}
  <ol>${p.room.fixtures.map(f=>`<li>${esc(fixtureText(f))}</li>`).join('')}</ol>
  <div class="row">${btn('Уточнить замер','staff-measure','primary')}</div>
  <div class="row">${action('Скачать PDF','pdf')+action('JSON','json')+(p.room.length&&p.room.width?action('DXF','dxf'):'')}</div>
  <small>Размеры предварительные. Перед производством нужен контрольный замер.</small></div>
  <div class="panel"><h2>Файлы</h2><div class="filelist">${p.files.length?'':'Без вложений'}</div></div></div></div>`
  if(p.files.length)bindFiles(el,ctx,true)
  $('#leads',el).onchange=e=>ctx.select(e.target.value)
  el.onclick=async e=>{
    const b=e.target.closest('button[data-do]')
    if(b?.dataset.do==='local'){
      b.disabled=true
      try{
        const data=new FormData()
        data.append('project',JSON.stringify(p))
        for(const f of p.files){
          const stored=await read('file-'+f.id)
          data.append(f.id,stored.file||new Blob([stored.bytes],{type:stored.mime}),f.name)
        }
        const res=await fetch('./inbox',{method:'POST',body:data,signal:AbortSignal.timeout(30000)})
        if(!res.ok)throw Error(res.status===409?'Копия с этим номером уже содержит другие данные.':res.status===413?'Общий объём превышает 64 МБ.':'Ошибка записи в локальную базу.')
        notify(res.status===201?'Копия записана в локальную базу.':'Такая копия уже есть в базе.')
      }catch(e){notify(e.message)}finally{b.disabled=false}
      return
    }
    if(!b||!['pdf','json','dxf'].includes(b.dataset.do))return
    b.disabled=true
    const text=b.textContent;b.textContent='Подготовка…'
    try{await (await import('./export.js?v=eca8ea9b8a8e')).output(p,b.dataset.do)}
    catch(err){notify('Не удалось создать файл. '+err.message)}
    finally{b.disabled=false;b.textContent=text}
  }
}
