import {attach,cleanup,preview,read,download} from './store.js?v=eca8ea9b8a8e'
import {$,esc,action,notify} from './ui.js?v=eca8ea9b8a8e'

export function uploads(plan=false){
  return `<div class="uploader">
  <label class="upload"><span>＋　Добавить фото или документы</span><small>JPG, PNG, WebP или PDF до 25 МБ · до 12 файлов</small>
  <input title="Добавить файлы" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" multiple></label>
  ${plan?'<label class="check"><input type="checkbox" class="flat"> Загружаю плоский чертёж для калибровки</label>':''}
  <div class="filelist"></div></div>`
}
export function bindFiles(el,ctx,readonly=false){
  const {p,save}=ctx
  const area=$('.filelist',el)
  const input=$('[type=file]',el)
  async function render(){
    area.innerHTML=p.files.map((file,i)=>`<div class="attachment">
      <button type="button" class="thumb" data-mark="${i}"><img alt="Открыть файл"></button>
      <div><strong>${esc(file.name)}</strong><small>${file.type.toUpperCase()} · ${Math.max(1,Math.round(file.size/1024))} КБ${file.marks.length?' · отметок '+file.marks.length:''}</small>
      <div class="row"><button type="button" data-mark="${i}" class="b quiet">Разметить</button><button type="button" class="b quiet" data-get="${i}">Скачать</button></div></div>
      ${readonly?'':`<button type="button" class="close" data-remove="${i}" aria-label="Удалить файл">×</button>`}</div>`).join('')
    for(const [i,f] of p.files.entries()){
      const img=area.querySelectorAll('img')[i]
      const src=await preview(f.id)
      if(img&&src)img.src=src
    }
  }
  render()
  if(input)input.onchange=async()=>{
    if(!input.files.length)return
    const isPlan=$('.flat',el)?.checked||false
    input.disabled=true;ctx.busy=true
    const label=$('.upload span',el),previous=label.textContent
    label.textContent='Готовим файлы…'
    try {
      for(const file of input.files){
        if(p.files.length>=12){notify('Можно приложить до 12 файлов.');break}
        try{
          const meta=await attach(file,isPlan)
          if(!el.isConnected){await cleanup([meta]);break}
          p.files.push(meta)
          await save()
          await render()
        }catch(e){notify(e.message)}
      }
    }finally{
      input.value='';input.disabled=false;ctx.busy=false;label.textContent=previous
    }
  }
  area.onclick=async e=>{
    const b=e.target.closest('button')
    if(!b)return
    const {mark,remove,get}=b.dataset
    if(mark!==undefined){
      if(ctx.busy)return notify('Подождите, загружаются файлы.')
      ctx.annotate(mark)
    }
    if(remove!==undefined){
      const files=p.files.splice(Number(remove),1)
      await save();await cleanup(files);render()
    }
    if(get!==undefined){
      const f=p.files[get],data=await read('file-'+f.id)
      if(data)download(data.file||new Blob([data.bytes],{type:data.mime}),f.name)
      else notify('Файл недоступен.')
    }
  }
}
