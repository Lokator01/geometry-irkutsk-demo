import {roomEntry} from './units.js?v=69017ce6354b'
import {$,esc,cats,action,btn,pairs,sizeFields,sizes,bindSizes} from './ui.js?v=69017ce6354b'

const sets={
 kitchen:[
 ['Планировка','Какая планировка вам ближе?','Прямая','Угловая','П-образная','С островом'],
 ['Интерьер','Каким вы видите интерьер?','Минимализм','Мягкая классика','Скандинавский','Лофт'],
 ['Материалы','Как сочетать фасады и столешницу?','Графит и дерево','Графит и камень','Светлые и камень','Дерево и камень'],
 ['Техника','Какую технику нужно встроить?','Холодильник','Духовка','Посудомойка','Варочная панель'],
 ['Приоритет','Что для вас важнее?','Больше хранения','Свободная столешница','Место для общения']],
 wardrobe:[
 ['Корпус','Где будет стоять шкаф?','В нише','Отдельно у стены'],
 ['Двери','Как будут открываться двери?','Распашные','Купе'],
 ['Наполнение','Что разместить внутри?','Полки','Ящики','Штанги','Всё вместе'],
 ['Фасады','Какие фасады вам нравятся?','Зеркальные','Графитовые','Светлые','Под дерево']],
 bath:[
 ['Предмет','Что нужно в ванной?','Тумба под раковину','Пенал','Комплект мебели'],
 ['Опора','Как установить мебель?','Подвесить','Поставить на пол'],
 ['Раковина','Где расположена раковина?','Слева','По центру','Справа','Без раковины'],
 ['Стирка','Где будет стиральная машина?','Под столешницей','В шкафу','Отдельно'],
 ['Коммуникации','Что важно учесть?','Трубы вдоль стены','Доступ к счётчикам','Скрытая разводка','Опишу в заявке']],
 living:[
 ['Композиция','Что планируете разместить?','ТВ-зону','Стенку со шкафами','Стеллаж'],
 ['Опора','Как установить мебель?','Подвесить','Поставить на пол','Сочетать оба способа'],
 ['Хранение','Что оставить на виду?','Открытые полки','Закрытые шкафы','Сочетание секций'],
 ['Материалы','Какую отделку выбрать?','Под дерево','Матовые фасады','Дерево и стекло']],
 kids:[
 ['Предмет','Что нужно в детской?','Шкаф','Письменный стол','Комплект мебели'],
 ['Рабочая зона','Где ребёнок будет заниматься?','У окна','Вдоль стены','Стол не нужен'],
 ['Хранение','Что нужно хранить?','Одежду','Игрушки и книги','Всё вместе'],
 ['Цвет','Какие цвета нравятся?','Натуральное дерево','Спокойные светлые','Яркие акценты'],
 ['Расположение','Как использовать пространство?','Ниша','Угол','Одна стена','Для двоих']],
 other:[['Задача','Расскажите о вашей задумке']]
}
const recommendations={
 kitchen:['На одной стене удобно собрать технику и рабочую зону. Проверьте, где проходят трубы.','Угловая композиция оставляет место для обеденной группы. Предусмотрим доступ в глубокий угол.','Для трёх рядов мебели важно проверить ширину прохода и открывание техники.','Перед выбором острова замерим проходы со всех сторон.'],
 wardrobe:['В нише можно использовать всю высоту стены. Для проекта понадобятся замеры в нескольких точках.','Отдельно стоящий корпус можно расположить у свободной стены. Уточним вылет плинтуса.'],
 bath:['Для тумбы потребуется схема вывода воды и слива.','Для высокого пенала проверьте, куда открывается дверь.','Разделим хранение на зоны рядом с раковиной и вдали от брызг.'],
 living:['В тумбе под экраном стоит оставить доступ к розеткам и проводам.','Для большой композиции подберём глубину каждой секции.','Для стеллажа уточним размеры книг и предметов декора.'],
 kids:['Предусмотрим доступные по высоте секции для повседневных вещей.','При выборе положения стола учтём свет из окна и расположение розеток.','Разделим комнату на места для занятий, игр и хранения.'],
 other:['Приложите пример или набросок. Так дизайнеру будет проще подобрать конструкцию под вашу задачу.']
}
const tones={'Графит и дерево':['#363534','#986946'],'Графит и камень':['#363534','#d5c9b8'],'Светлые и камень':['#ece2d0','#beb8a9'],'Дерево и камень':['#986946','#e5dbce'],'Зеркальные':['#b2c2c6','#edf4f5'],'Графитовые':['#363636'],'Светлые':['#e6decb'],'Под дерево':['#996d48'],'Натуральное дерево':['#996d48'],'Спокойные светлые':['#ebdfce'],'Яркие акценты':['#c3824e','#999c79']}
const paths=['M10 12H70','M10 48V12H70','M10 48V12H70V48','M10 12H70M24 39H56']
export function seed(p){
  const a=p.answers,r=p.room
  const result={area:r.area,length:r.length,width:r.width,height:r.height,fixtures:r.fixtures,points:r.points}
  if(p.category==='wardrobe'){
    return {...result,width:p.size.width||p.size.length,height:p.size.height,depth:p.size.depth,builtin:({'В нише':true,'Отдельно у стены':false})[a.Корпус],doors:({'Купе':'sliding','Распашные':'hinged'})[a.Двери],facade:({'Зеркальные':'mirror','Графитовые':'dark','Светлые':'light','Под дерево':'wood'})[a.Фасады],filling:({'Полки':'shelves','Ящики':'drawers','Штанги':'rails','Всё вместе':'mixed'})[a.Наполнение]}
  }
  return {...result,layout:['straight','corner','u','island'][sets.kitchen[0].slice(2).indexOf(a.Планировка)],facade:({'Графит и дерево':'dark','Графит и камень':'dark','Светлые и камень':'light','Дерево и камень':'wood'})[a.Материалы],top:a.Материалы==='Графит и дерево'?'wood':tones[a.Материалы]?'stone':undefined,appliances:Array.isArray(a.Техника)?a.Техника.map(x=>['fridge','oven','dishwasher','hob'][sets.kitchen[3].slice(2).indexOf(x)]):undefined}
}
export function categoryCards(works,create=false){
  return `<div class="choices ${create?'two':''}">${Object.entries(cats).slice(0,create?2:6).map(([id,title],i)=>{
    const work=works.find(w=>w.category===id)
    const drawing=['M6 38H55V20H6ZM24 20V38M40 20V38M6 8H55V15H6Z','M12 5H48V40H12ZM30 5V40M27 21v4M33 21v4','M8 20H52V36H8ZM8 28H52M19 19Q30 28 41 19M30 19V9H35V13','M14 5H46V25H14ZM5 30H55V40H5ZM25 30V40','M6 23H54V40H6ZM22 23V40M38 23V40M8 23V13H19V23M35 23L42 9L49 14','M10 5H50V40H10ZM10 18H50M10 30H50M27 5V18M36 18V40'][i]
    return `<button type="button" data-cat="${id}">${work?`<img src="${esc(work.thumb||work.src)}" alt="">`:`<svg viewBox="0 0 60 46"><path d="${drawing}"/></svg>`}<span>${create&&i===1?'Шкаф':title}</span></button>`
  }).join('')}</div>`
}
export function quiz(el,ctx,route){
  const {p,works,go,save,category}=ctx
  const draw=(body)=>{el.innerHTML=`<section class="focus">${body}</section>`}
  const bypass=btn('Сразу к заявке','order','quiet')
  const change=action('Изменить выбор','category','quiet')
  const top=()=>`<div class="row spread"><strong>${cats[p.category]}</strong>${change}</div>`
  let sizeDraft
  function step(n){
    const questions=[...sets[p.category],['Размеры',p.category==='kitchen'?'Какие размеры у помещения?':'Какие размеры у мебели?']]
    p.step=n;save();window.scrollTo(0,0)
    if(n===questions.length){
      const ix=questions[0].slice(2).indexOf(p.answers[questions[0][0]])
      const matches=works.filter(w=>w.category===p.category)
      const words=Object.values(p.answers).join(' ').toLowerCase().split(/\s+/).filter(w=>w.length>3)
      const rank=w=>words.filter(s=>w.title.toLowerCase().includes(s.slice(0,4))).length
      draw(`${top()}<h1>Ваш подбор</h1><p>${recommendations[p.category][p.category==='other'?0:ix]||'Пришлите фото или план комнаты, чтобы уточнить расположение мебели.'}</p>
      ${pairs({...p.answers,'Размеры':sizes(p.category==='kitchen'?p.room:p.size)})}
      <div class="row">${['kitchen','wardrobe'].includes(p.category)?btn('Посмотреть в 3D',p.category,'primary'):''}${btn('Передать дизайнеру','order','primary')}${action('Назад','back','quiet')}</div>
      ${matches.length?`<h2>Работы мастерской</h2><div class="choices">${matches.sort((a,b)=>rank(b)-rank(a)).slice(0,3).map(w=>`<button data-like="${esc(w.id)}"><img alt="" src="${esc(w.thumb||w.src)}"><span>${esc(w.title)}</span></button>`).join('')}</div>`:''}`)
      return
    }
    const [key,title,...opts]=questions[n]
    const val=p.answers[key], multi=key==='Техника'
    const size=key==='Размеры'
    if(size)sizeDraft=structuredClone(p.category==='kitchen'?p.room:p.size)
    const body=size?(p.category==='kitchen'?roomEntry(sizeDraft):sizeFields(sizeDraft,['width','height','depth'])):key==='Задача'?`<label>Описание<textarea name="task" maxlength="1600" placeholder="Например, стеллаж под лестницей">${esc(val)}</textarea></label><p>Фото и эскизы можно добавить в заявке.</p>`:`<div class="variants">${opts.map((t,i)=>`<button class="b option" data-choice="${t}" aria-pressed="${multi?!!val?.includes(t):val===t}">${key==='Планировка'?`<svg viewBox="0 0 80 60"><path d="${paths[i]}"/></svg>`:tones[t]?`<i style="background:linear-gradient(110deg,${tones[t][0]} 50%,${tones[t].at(-1)} 50%)"></i>`:''}${t}</button>`).join('')}</div>`
    draw(`${top()}<progress value="${n+1}" max="${questions.length}"></progress><p>Вопрос ${n+1} из ${questions.length}${multi?' · Можно выбрать несколько':''}</p><h1>${title}</h1>${body}<div class="row">${action('Назад','back')}${multi||size||key==='Задача'?action('Дальше','next','primary'):''}${action('Пока не знаю','skip','quiet')}</div>${bypass}`)
    if(size)bindSizes(el,sizeDraft)
  }
  function stage(){
    p.step=0;save()
    draw(`${top()}<h1>На каком этапе вы сейчас?</h1><div class="stack">${action('Есть готовый проект или эскиз','project','option')+action('Уже представляю, чего хочу','known','option')+action('Нужна помощь с выбором','help','option')}</div>${bypass}`)
  }
  function select(){
    draw(`<h1>Что вы хотите заказать?</h1>${categoryCards(works)}${bypass}`)
  }
  el.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    const {cat,do:id,choice,like}=b.dataset
    if(like){ctx.like(works.find(w=>String(w.id)===like));return}
    if(cat){category(cat);stage();return}
    if(id==='category')return select()
    if(id==='project'||id==='known'){p.project=id==='project';save();go('order');return}
    if(id==='help'){p.project=false;p.step=0;go('quiz');return}
    if(id==='back'){if(!p.step)go('estimate');else step(p.step-1);return}
    if(!choice&&!['skip','next'].includes(id))return
    const key=sets[p.category][p.step]?.[0]||'Размеры'
    if(choice&&key==='Техника'){
      b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'))
      p.answers[key]=Array.from(el.querySelectorAll('[data-choice][aria-pressed=true]'),x=>x.dataset.choice)
      save();return
    }
    if(id==='skip')delete p.answers[key]
    else if(choice)p.answers[key]=choice
    else if(key==='Задача')p.answers[key]=$('textarea',el).value
    else if(key==='Размеры'){
      for(const field of el.querySelectorAll('input'))if(!field.reportValidity())return
      if(p.category==='kitchen')p.room=sizeDraft
      else p.size=sizeDraft
    }
    if(!p.answers[key]?.length)delete p.answers[key]
    delete p.models[p.category]
    step(p.step+1)
    window.scrollTo(0,0)
  }
  if(!p.category)select()
  else if(route==='quiz')step(Math.min(p.step||0,sets[p.category].length+1))
  else stage()
}
