import {fresh,attach} from './store.js?v=eca8ea9b8a8e'
export async function example(works){
  const p=fresh()
  p.contact={name:'Демо',phone:'+7 000 000-00-00',budget:'Ориентир уточнить',note:'Нужны ящики рядом с варочной панелью. Розетки можно перенести.'}
  p.category='kitchen';p.work=works.find(w=>w.category==='kitchen')
  p.answers={'Планировка':'Угловая','Материалы':'Графит и дерево','Техника':['Холодильник','Духовка','Посудомойка','Варочная панель']}
  p.room={length:4200,width:3200,height:2700,points:[],note:'Подоконник на высоте 930 мм.',fixtures:[
    {type:'Окно',wall:3,width:1450,height:1400,offset:720},
    {type:'Дверь',wall:2,width:900,height:2100,offset:1800},
    {type:'Вода',wall:1,width:100,offset:1300,height:500},
    {type:'Розетка',wall:0,width:80,offset:2000,height:1150}]}
  const canvas=document.createElement('canvas')
  canvas.width=1200;canvas.height=900
  const c=canvas.getContext('2d')
  c.fillStyle='#f9f8f2';c.fillRect(0,0,1200,900)
  c.strokeStyle='#e2ded1';c.lineWidth=1
  for(let i=0;i<1200;i+=25){c.beginPath();c.moveTo(i,0);c.lineTo(i,900);c.moveTo(0,i);c.lineTo(1200,i);c.stroke()}
  c.lineWidth=19;c.strokeStyle='#393936';c.strokeRect(180,130,840,640)
  c.fillStyle='#f9f8f2';c.fillRect(474,754,180,35)
  c.strokeStyle='#8c836c';c.lineWidth=3;c.beginPath();c.moveTo(474,770);c.lineTo(474,590);c.arc(474,770,180,-Math.PI/2,0);c.stroke()
  c.fillStyle='#87b4c3';c.fillRect(166,336,28,290)
  c.fillStyle='#383731';c.font='30px Arial';c.fillText('Кухня',554,428)
  c.font='23px Arial';c.fillText('Высота 2700 мм',513,475)
  c.fillText('План для демонстрации',64,854)
  c.fillText('3200 мм',1054,455)
  const blob=await new Promise(ok=>canvas.toBlob(ok))
  const f=await attach(new File([blob],'План кухни.png',{type:'image/png'}),true)
  f.ratio=5
  f.marks=[{tool:'scale',pts:[{x:180,y:130},{x:1020,y:130}],text:'Эталон 4200 мм',mm:4200},{tool:'point',pts:[{x:1020,y:400}],text:'Вода'},{tool:'point',pts:[{x:580,y:130}],text:'Розетка'}]
  p.files=[f]
  return p
}
