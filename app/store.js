export const uid = () => crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2,'0')).join('')
export const fresh = () => ({version:1, key:uid(), category:'', answers:{}, contact:{}, size:{}, room:{fixtures:[],points:[]}, files:[], models:{}})
const memory=new Map()
let database, volatile=false
function fallback() {
  if(!volatile) window.dispatchEvent(new Event('storage-unavailable'))
  volatile=true
}
function open(){
  return database ||= new Promise((resolve,reject)=>{
    const req=indexedDB.open('geometry-workshop-v1',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('records')
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(req.error)
    req.onblocked=()=>reject(Error('База занята'))
  })
}
async function run(action,key,value) {
  if(!volatile) {
    let db
    try { db=await open() } catch { fallback() }
    if(db) return new Promise((resolve,reject)=>{
      const tx=db.transaction('records',action==='get'||action==='getAllKeys'?'readonly':'readwrite')
      const s=tx.objectStore('records')
      const result=action==='put'?s.put(value,key):action==='getAllKeys'?s.getAllKeys():s[action](key)
      tx.oncomplete=()=>resolve(result.result)
      tx.onabort=()=>reject(Error('Не удалось сохранить данные. Проверьте свободное место в браузере.'))
    })
  }
  if(action==='getAllKeys')return [...memory.keys()]
  if(action==='put')memory.set(key,value)
  if(action==='delete')memory.delete(key)
  if(action==='get')return structuredClone(memory.get(key))
}
export const read=key=>run('get',key)
export const write=(key,val)=>run('put',key,structuredClone(val))
export const remove=key=>run('delete',key)
export async function list(){
  const keys=(await run('getAllKeys')).filter(k=>k.startsWith('lead-'))
  return (await Promise.all(keys.map(read))).filter(Boolean).sort((a,b)=>b.created.localeCompare(a.created))
}
export async function cleanup(files){
  const used=new Set((await list()).concat(await read('draft')).flatMap(p=>p?.files.map(f=>f.id)||[]))
  for(const file of files)if(!used.has(file.id))await remove('file-'+file.id)
}
export async function preview(id){
  const v=await read('file-'+id)
  return v?.preview
}
export function canvasJPEG(image,max=1800){
  const k=Math.min(1,max/Math.max(image.width,image.height))
  const canvas=document.createElement('canvas')
  canvas.width=Math.round(image.width*k); canvas.height=Math.round(image.height*k)
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(image,0,0,canvas.width,canvas.height)
  return canvas.toDataURL('image/jpeg',.89)
}
export async function decode(src){
  const img=new Image()
  img.src=src
  await img.decode()
  return img
}
async function pdfPreview(file) {
  const pdf=await import('../vendor/pdf.min.mjs?v=eca8ea9b8a8e')
  pdf.GlobalWorkerOptions.workerSrc=new URL('../vendor/pdf.worker.min.mjs?v=eca8ea9b8a8e',import.meta.url).href
  const task=pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,useWasm:false})
  task.onPassword=()=>task.destroy()
  try {
    const doc=await task.promise
    const page=await doc.getPage(1)
    const v=page.getViewport({scale:1})
    const viewport=page.getViewport({scale:1800/Math.max(v.width,v.height)})
    const canvas=document.createElement('canvas')
    canvas.width=viewport.width; canvas.height=viewport.height
    await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
    return canvasJPEG(canvas)
  } finally {await task.destroy()}
}
export async function attach(file, isPlan=false) {
  if(!file.size||file.size>25*1024**2)throw Error('Выберите непустой файл до 25 МБ.')
  const ext=file.name.split('.').pop().toLowerCase()
  if(!['jpg','jpeg','png','webp','pdf'].includes(ext))throw Error('Поддерживаются JPG, PNG, WebP и PDF.')
  const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer())
  const type=String.fromCharCode(...bytes.slice(0,5))==='%PDF-'?'pdf':bytes[0]===255&&bytes[1]===216?'jpg':bytes[0]===137&&bytes[1]===80?'png':String.fromCharCode(...bytes.slice(8))==='WEBP'?'webp':''
  if(type!==(ext==='jpeg'?'jpg':ext))throw Error('Содержимое файла не соответствует расширению.')
  const url=URL.createObjectURL(file)
  let src
  try {src=type==='pdf'?await pdfPreview(file):canvasJPEG(await decode(url))}
  catch {throw Error('Не удалось прочитать файл. Проверьте формат и отсутствие пароля.')}
  finally {URL.revokeObjectURL(url)}
  const img=await decode(src)
  const meta={id:uid(),name:file.name,size:file.size,type,width:img.width,height:img.height,isPlan,marks:[]}
  await write('file-'+meta.id,{bytes:await file.arrayBuffer(),mime:file.type,preview:src})
  return meta
}
export function download(blob,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob);a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
