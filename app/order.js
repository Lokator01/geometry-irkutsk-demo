import {$,esc,action,btn,cats,options,field,pairs,sizeFields,sizes,modelFor,notify,setDimension} from './ui.js?v=eca8ea9b8a8e'
import {bindFiles,uploads} from './attachments.js?v=eca8ea9b8a8e'

export function order(el,ctx){
  const {p,save,category}=ctx,c=p.contact
  const model=modelFor(p)
  const expanded=!!(p.category||c.name||c.note||c.budget||sizes(p.size))
  el.innerHTML=`<div class="row spread"><h1>${p.project?'Ваш проект':'Заявка на расчёт'}</h1>${expanded||p.files.length||c.phone||sizes(p.room)?action('Сбросить проект','reset','quiet'):''}</div>
    <p>${p.project?'Прикрепите план, PDF или эскиз. Можно добавить несколько файлов.':'Оставьте телефон. Детали можно обсудить при звонке.'}</p>
    <form class="split order ${p.project?'project-first':''}"><div class="panel">
    ${field('Телефон *','phone',c.phone,'type="tel" autocomplete="off" placeholder="+7 000 000-00-00" required maxlength="24"')}
    <details ${expanded?'open':''}><summary>Имя и детали заказа</summary>
    <div class="duo">${field('Имя','name',c.name,'autocomplete="off" maxlength="80" placeholder="По желанию"')}
    <label>Мебель<select name="category">${options({'':'Пока не знаю',...cats},p.category)}</select></label></div>
    <label>Пожелания<textarea name="note" maxlength="2000" placeholder="Что важно учесть?">${esc(c.note)}</textarea></label>
    ${model?'<p>Параметры 3D приложены к заявке. Для уточнения размеров откройте проект.</p>':p.category==='kitchen'?`<small>Размеры помещения</small>${sizeFields(p.room)}`:`<small>Примерные размеры мебели</small>${sizeFields(p.size,['width','height','depth'])}`}
    ${field('Бюджет','budget',c.budget,'maxlength="80" placeholder="Например, до 200 000 ₽"')}
    <label class="check"><input name="help" type="checkbox" ${c.help?'checked':''}> Нужна помощь с замером</label>
    </details>
    <p class="demoNote">Демо в этом браузере. Используйте вымышленный номер и тестовые файлы.</p>
    <button class="b primary send" type="submit">Оформить заявку</button>
    </div><aside>
    ${p.work?`<div class="reference"><img src="${esc(p.work.src)}" alt=""><span>${esc(p.work.title)}</span>${action('Убрать','unlike','quiet')}</div>`:''}
    ${model?`<div class="panel">${model.preview?`<img class="render" src="${esc(model.preview)}" alt="Вид проекта">`:''}<h2>Проект в 3D</h2>${model.needsReview?'<p>Замер изменился. Сверьте эскиз с новыми размерами.</p>':''}${pairs(model.description)}${btn('Изменить проект',p.category)}</div>`:''}
    ${Object.keys(p.answers).length?`<details class="panel"><summary>Результаты подбора</summary>${pairs(p.answers)}${btn('Изменить ответы','quiz')}</details>`:''}
    <div class="panel uploadbox"><h2>Фото, план или эскиз</h2>${uploads()}
    <p class="${sizes(p.room)?'existing':'info'}">${esc(sizes(p.room))||'Можно приложить фотографию комнаты, пример мебели или готовый дизайн-проект.'}</p>
    ${btn(sizes(p.room)?'Открыть замер':'Сделать цифровой замер','measure')}</div>
    </aside></form>`
  bindFiles(el,ctx)
  const form=$('form',el)
  form.oninput=e=>{
    const t=e.target
    if(t.name==='phone')t.setCustomValidity('')
    if(['length','width','height','depth'].includes(t.name)){
      if(!t.validity.valid)return
      const target=p.category==='kitchen'?p.room:p.size
      setDimension(target,t.name,Number(t.value)||undefined)
      if(target===p.room){
        const note=$('.uploadbox p',el)
        note.className='existing'
        note.textContent=sizes(p.room)
      }
    }else if(t.name&&t.name!=='category')c[t.name]=t.type==='checkbox'?t.checked:t.value
    save()
  }
  form.elements.category.onchange=e=>{category(e.target.value);order(el,ctx);$('details',el).open=true}
  el.onclick=e=>{
    if(e.target.closest('[data-do=unlike]')){delete p.work;save();order(el,ctx)}
    if(e.target.closest('[data-do=reset]'))ctx.reset()
  }
  form.onsubmit=async e=>{
    e.preventDefault()
    c.phone=form.elements.phone.value.trim()
    if(ctx.busy)return notify('Подождите, загружаются файлы.')
    const phone=form.elements.phone
    if(!/^[+\d\s()\-]+$/.test(phone.value)||!/^\d{10,15}$/.test(phone.value.replace(/\D/g,''))){
      phone.setCustomValidity('Введите номер от 10 до 15 цифр.');phone.reportValidity();return
    }
    const send=$('.send',el)
    if(send.disabled)return
    send.disabled=true
    try {await ctx.submit()}catch(e){send.disabled=false;notify(e.message)}
  }
}
