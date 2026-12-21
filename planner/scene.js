/* Centimetres. Plan x,y -> world X,Z. Positive cabinet Z is the door side. */
import T from './three.min.js?v=eca8ea9b8a8e'
import {Kitchen} from './model.js?v=eca8ea9b8a8e'
export function createKitchenScene (host, callbacks = {}) {
  let canvas=document.createElement('canvas'),gl
  const diagnostic=e=>console.warn('Геометрия · WebGL 2',e.statusMessage||'Не удалось создать контекст')
  canvas.addEventListener('webglcontextcreationerror',diagnostic)
  let context
  for(const antialias of [true,false]){
    try{
      context=canvas.getContext('webgl2',{antialias,preserveDrawingBuffer:true})
      if(context)break
    }catch(error){console.warn('Геометрия · WebGL 2',error)}
  }
  canvas.removeEventListener('webglcontextcreationerror',diagnostic)
  if(!context)throw Object.assign(Error('WebGL 2 недоступен в этом браузере.'),{code:'webgl'})
  gl=new T.WebGLRenderer({canvas,context})
  canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none;position:absolute;inset:0;outline:none;cursor:grab'
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label','Модель мебели. Проведите для осмотра, нажмите на шкаф, чтобы его открыть.')
  host.append(canvas)
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(54,1,.6,15000)
  scene.background = new T.Color(0xbdb6a9)
  const light = new T.HemisphereLight(0xfff9f2,0xdfb790,1.98)
  const sun = new T.DirectionalLight(0xffedcf,2.1)
  const fill = new T.DirectionalLight(0xfffdfa,.72)
  fill.position.set(-2,3,5)
  scene.add(light,sun,sun.target,fill)
  gl.shadowMap.enabled=true
  gl.shadowMap.type=T.PCFSoftShadowMap
  gl.shadowMap.autoUpdate=false
  sun.castShadow = true
  const touch=matchMedia('(pointer:coarse)').matches
  let lite=!!(navigator.deviceMemory<=3||navigator.hardwareConcurrency<=3)
  function quality(value){
    lite=value
    sun.shadow.mapSize.setScalar(lite?512:touch?1024:2048)
    sun.shadow.map?.dispose()
    sun.shadow.map=null
    gl.shadowMap.needsUpdate=true
    resize()
  }
  sun.shadow.mapSize.setScalar(lite?512:touch?1024:2048)
  sun.shadow.normalBias = .3
  sun.shadow.bias = -.00022
  const V = T.Vector3, PI = Math.PI, rad=PI/180, clamp=T.MathUtils.clamp
  const controls = new AbortController()
  function on(el,evt,fn,opts={}) {el.addEventListener(evt,fn,{...opts,signal:controls.signal})}
  const out = s=>callbacks.message?.(s)
  let seed = 193542
  function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const textures = []
  function texture(w,h,paint) {
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    paint(c.getContext('2d'),w,h)
    const t=new T.CanvasTexture(c)
    t.colorSpace=T.SRGBColorSpace
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.anisotropy=Math.min(4,gl.capabilities.getMaxAnisotropy())
    textures.push(t)
    return t
  }
  // Seamless, band-limited value noise; grain follows the door's long axis.
  const grid=Float32Array.from({length:65536},()=>rnd()-.5)
  function noise(x,y) {
    let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
    u*=u*(3-2*u);v*=v*(3-2*v)
    const A=(a&255),B=((a+1)&255),C=(b&255)*256,D=((b+1)&255)*256
    return (grid[A+C]*(1-u)+grid[B+C]*u)*(1-v)+(grid[A+D]*(1-u)+grid[B+D]*u)*v
  }
  const grain = texture(128,128,(c,w,h)=>{
    const im=c.createImageData(w,h), data=im.data
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const n=x+5*noise(x/95,y/210)+2*noise(x/42,y/100)+3*Math.sin(y*.009+x*.006)
      const grain=38*noise(n/26,y/250)+28*noise(n/7,y/90)+30*noise(n/1.6,y/42)+12*noise(n,y/4)
      let k=218+grain+10*rnd()-25*Math.pow(Math.abs(Math.cos(n*.49)),18)
      const i=4*(y*w+x); data[i]=k;data[i+1]=k;data[i+2]=k;data[i+3]=255
    }
    c.putImageData(im,0,0)
  })
  const stone=texture(512,512,(c,w,h)=>{
    const im=c.createImageData(w,h),data=im.data
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const a=noise(x/60,y/36),b=noise(x/20,y/12),g=noise(x/5,y/2)
      const vein=Math.abs(noise(x/168+a*.14+b*.08,y/116+b*.09+g*.035)+.06*a+.015*rnd())
      const k=234+12*a+9*b+6*g+9*rnd()-38*Math.exp(-vein*90)-10*Math.exp(-vein*23)
      const i=4*(y*w+x);data[i]=k;data[i+1]=k;data[i+2]=k;data[i+3]=255
    }
    c.putImageData(im,0,0)
  })

  // Local CC0 material scans. Neutral 1-pixel data while the maps decode.
  const loader=new T.TextureLoader()
  function scan(file,backup,data=false,ready){
    const t=loader.load(new URL('./'+file+'.webp?v=eca8ea9b8a8e',import.meta.url).href, tex=>{
      if(dead)return
      tex.dispose();tex.needsUpdate=true;ready?.(tex)
      redraw()
    },undefined,()=>{if(!dead)out('Не все текстуры загрузились. Используем запасную отделку.')})
    if(typeof backup==='string'){
      const c=document.createElement('canvas')
      c.width=c.height=1
      const ctx=c.getContext('2d')
      ctx.fillStyle=backup;ctx.fillRect(0,0,1,1)
      t.image=c
    }else t.image=backup.image
    t.needsUpdate=true
    if(!data)t.colorSpace=T.SRGBColorSpace
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.anisotropy=Math.min(4,gl.capabilities.getMaxAnisotropy())
    textures.push(t)
    return t
  }
  const wood=scan('oak',grain),woodN=scan('oak-n','#8080ff',true),woodR=scan('oak-r','#bebebe',true)
  const floorTex=scan('floor',grain),floorN=scan('floor-n','#8080ff',true),floorR=scan('floor-r','#bebebe',true)
  const sky=scan(lite||touch||gl.capabilities.maxTextureSize<4096?'pine_picnic-lite':'pine_picnic','#dde4eb')
  const interior=scan('brown_photostudio_07','#777',false,t=>{
    t.mapping=T.EquirectangularReflectionMapping
    scene.environment=t
  })
  sky.wrapS=sky.wrapT=T.ClampToEdgeWrapping
  // Use world view direction in the local window frame.
  const viewOutside=new T.ShaderMaterial({
    uniforms:{panorama:{value:sky},tint:{value:new T.Vector3()}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        ray=mv.xyz*mat3(modelViewMatrix);
        ray.xy/=vec2(length(modelViewMatrix[0].xyz),length(modelViewMatrix[1].xyz));
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform sampler2D panorama;
      uniform vec3 tint;
      varying vec3 ray;
      void main(){
        vec3 dir=normalize(ray);
        vec2 screen=vec2(.5)+vec2(atan(dir.x,-dir.z),asin(clamp(dir.y,-1.,1.)))/3.14159265;
        gl_FragColor=texture2D(panorama,screen);
        gl_FragColor.rgb*=tint;
        #include <colorspace_fragment>
      }`
  })

  const fade = texture(128,128,(c,w,h)=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#fff');g.addColorStop(.48,'#ffffffaa');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,w,h)
  })
  const strip = texture(8,128,c=>{
    const g=c.createLinearGradient(0,0,0,128)
    g.addColorStop(0,'#fff');g.addColorStop(.25,'#ffffff70');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,8,128)
  })
  strip.wrapT=T.ClampToEdgeWrapping
  const ledFades=Array.from({length:4},(_,edges)=>{
    const map=texture(128,128,(c,w,h)=>{
      c.drawImage(strip.image,0,0,w,h)
      c.globalCompositeOperation='destination-in'
      const grad=c.createLinearGradient(0,0,w,0)
      grad.addColorStop(0,edges&1?'#fff0':'#fff');grad.addColorStop(.24,'#fff')
      grad.addColorStop(.76,'#fff');grad.addColorStop(1,edges&2?'#fff0':'#fff')
      c.fillStyle=grad;c.fillRect(0,0,w,h)
    })
    map.wrapS=map.wrapT=T.ClampToEdgeWrapping
    return map
  })
  const geos=new Map(), mats=new Map()
  mats.set('city',viewOutside)
  function geo(key,make) {
    if(!geos.has(key)) geos.set(key,make())
    return geos.get(key)
  }
  function mat(color,map=null,roughness=.76,metalness=0,extra={}) {
    const key=[color,map?.id,roughness,metalness,JSON.stringify(extra)].join('_')
    if(!mats.has(key)){
      const detail=map===wood?{normalMap:woodN,roughnessMap:woodR}:map===floorTex?{normalMap:floorN,roughnessMap:floorR}:{}
      mats.set(key,new T.MeshStandardMaterial({color,map,roughness,metalness,...detail,...extra}))
    }
    return mats.get(key)
  }
  function flat(color,map=null,opacity=1,add=false){
    if(opacity<1&&!add)color='#000000'
    const key='flat'+[color,map?.id,opacity,add].join('_')
    if(!mats.has(key))mats.set(key,new T.MeshBasicMaterial({color,map,opacity,transparent:opacity<1,depthWrite:opacity===1,blending:add?T.AdditiveBlending:T.NormalBlending}))
    return mats.get(key)
  }
  const dark=mat('#1f1b18'),metal=mat('#dad9d7',null,.21,.81),black=mat('#141517',null,.14,.42),white=mat('#faf9f2')
  const oak=mat('#f2ded2',wood),gold=mat('#ceaa73',null,.25,.36)
  const isWood = color => ['#b38a62','#805538','#d2b58c'].includes(color)
  const finish = (color,k=false) => {
    const map=isWood(color)?wood:k?stone:null
    const tone=({'#b38a62':'#fff8ed','#805538':'#c3a491','#d2b58c':'#fffffd'})[color]||color
    const rough=k?.29:({matte:.85,silk:.44,gloss:.16})[P.material]
    return mat(tone,map,rough)
  }
  function node(parent,x=0,y=0,z=0){
    const group=new T.Group();parent.add(group);group.position.set(x,y,z);return group
  }
  function mesh(parent,g,m,x,y,z,shadow=true){
    const o=new T.Mesh(g,m)
    parent.add(o);o.position.set(x,y,z)
    o.castShadow=shadow && !m.isMeshBasicMaterial
    o.receiveShadow=!m.isMeshBasicMaterial
    return o
  }
  function box(parent,x,y,z,w,h,d,m,shadow=true,bevel=0){
    const g=bevel?geo(['round',w,h,d,bevel].join(),()=>{
      const b=new T.BoxGeometry(w,h,d,3,3,3),pos=b.attributes.position,norm=b.attributes.normal,uv=b.attributes.uv
      const axis=[w/2,h/2,d/2]
      const r=Math.min(bevel,...axis)
      for(let i=0;i<pos.count;i++){
        const values=[pos.getX(i),pos.getY(i),pos.getZ(i)]
        const delta=values.map((v,j)=>Math.abs(v)>axis[j]*.8?Math.sign(v):0)
        const length=Math.hypot(...delta)||1
        const xyz=values.map((v,j)=>Math.sign(v)*(axis[j]-r)+r*delta[j]/length)
        const u=Math.abs(norm.getX(i))>.5?2:0, v=Math.abs(norm.getY(i))>.5?2:1
        uv.setXY(i,.5+xyz[u]/(axis[u]*2),.5+xyz[v]/(axis[v]*2))
        pos.setXYZ(i,...xyz)
        norm.setXYZ(i,...delta.map(v=>v/length))
      }
      return b
    }):geo('box',()=>new T.BoxGeometry())
    const obj=mesh(parent,g,m,x,y,z,shadow)
    if(!bevel)obj.scale.set(w,h,d)
    return obj
  }
  function cyl(parent,x,y,z,r,h,m,r2=r){
    const obj=mesh(parent,geo('c'+r2/r,()=>new T.CylinderGeometry(1,r2/r,1,24)),m,x,y,z)
    obj.scale.set(r,h,r);return obj
  }
  function ball(parent,x,y,z,rx,ry,rz,m){
    const o=mesh(parent,geo('sphere',()=>new T.SphereGeometry(1,14,10)),m,x,y,z)
    o.scale.set(rx,ry,rz);return o
  }
  function plane(parent,x,y,z,w,h,m,horizontal=false) {
    const o=mesh(parent,geo('quad',()=>new T.PlaneGeometry()),m,x,y,z,false)
    if(horizontal)o.rotation.x=-PI/2
    o.scale.set(w,h,1)
    o.raycast=()=>{}
    return o
  }
  function shade(parent,y,w,d,x=0,z=0,alpha=.42) {
    plane(parent,x,y,z,w*1.65,d*1.65,flat('#271606',fade,alpha),true)
  }
  let P,world,walls,solid=[],motions=[],offsets={},last='',pending=false
  const opened=new Set()
  const stopped=new Set()
  function closeAll(){
    stopped.clear()
    opened.clear()
    callbacks.openCount?.(0)
    redraw()
  }
  function door(parent,item,x,y,z,w,h,m,kind='swing',flip=1){
    const mid=kind==='fold'||kind==='down'
    const swing=kind==='swing'||kind==='down'
    const piv=node(parent,x-(mid?0:w*flip/2),y+(kind==='fold'?h/2:kind==='down'?-h/2:0),z+(swing?1:0))
    // A front can be opened independently, including each drawer and fridge section.
    const action=item.id+':'+motions.filter(m=>m.parent===item.id).length
    piv.userData.action=action
    const moving=node(piv,mid?0:w*flip/2,kind==='fold'?-h/2:kind==='down'?h/2:0)
    if(swing)moving.position.z=-1
    const glass=P.glass&&Kitchen.wall(item)&&!hoods.has(item.id)
    const face=(g,c,h1)=>{
      if(kind==='down' && (item.type==='hob'||item.type==='tall')){
        // A glazed aperture through the door, with a second pane on the inner face.
        const rim=Math.min(5,w*.11), aperture=w-2*rim, paneHeight=h1-15
        for(const s of [-1,1])box(g,s*(w-rim)/2,c,0,rim,h1,2,m)
        box(g,0,c+h1/2-5,0,aperture,10,2,m)
        box(g,0,c-h1/2+2.5,0,aperture,5,2,m)
        const pane=mat('#33404a',null,.06,.24,{transparent:true,opacity:.48,depthWrite:false})
        box(g,0,c-2.5,.83,aperture,paneHeight,.28,pane,false)
        box(g,0,c-2.5,-.83,aperture,paneHeight,.28,pane,false)
      }else if(glass){
        for(const s of [-1,1]){
          box(g,s*(w/2-1.6),c,0,3.2,h1,2,m)
          box(g,0,c+s*(h1/2-1.6),0,w-6.4,3.2,2,m)
        }
        box(g,0,c,0,w-6.4,h1-6.4,.6,mat('#504b40',null,.08,.2,{transparent:true,opacity:.45,depthWrite:false}))
      }else {
        const front=box(g,0,c,0,w,h1,2,m,true,.29)
        if(m.map===wood){
          const base=front.geometry
          const tx=(item.x*.0053+item.y*.0031)%1
          front.geometry=geo('veneer'+base.id+'-'+Math.round(tx*23)+'-'+Math.sign(c),()=>{
            const clone=base.clone(),uv=clone.attributes.uv
            for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*.77+tx,uv.getY(j)*(kind==='fold'?.5:1)+(c>0?.5:0))
            return clone
          })
        }
      }
    }
    let lower
    if(kind==='fold'){
      face(moving,h/4,h/2-.44)
      lower=node(moving)
      face(lower,-h/4,h/2-.44)
      for(const s of [-1,1]) {
        cyl(moving,(w/2-2)*s,h*.24,-2,.75,h*.4,metal)
        cyl(lower,(w/2-2)*s,-h*.23,-2,.55,h*.4,metal)
      }
    }else face(moving,0,h)
    if((P.handles&&item.type!=='ward')||kind==='down'){
      const gy=Kitchen.wall(item)?-h/2+6:h/2-6
      const len=Math.min(w*.67,kind==='down'?40:23),g=lower||moving
      box(g,0,gy,4,len,1.4,1.5,kind==='down'?metal:gold)
      for(const s of [-1,1])box(g,s*(len/2-1),gy,2.1,1.2,1.2,2.5,metal)
    }
    if(kind==='pull'){
      const depth=Math.min(48,item.d-7), span=w-4.4, height=h-4
      const bottom=-h/2+2, center=bottom+height/2
      box(moving,0,bottom+.7,-1-depth/2,span,1.4,depth,oak)
      box(moving,0,center+.7,-depth-.4,span,height-1.4,1.2,oak)
      for(const side of [-1,1]){
        box(moving,side*(span/2-.65),center+.7,-.4-depth/2,1.3,height-1.4,depth-1.2,metal)
        box(moving,side*(span/2+.24),bottom+2,-1-depth/2,.45,2,depth,dark)
      }
    }
    motions.push({id:action,parent:item.id,piv,soft:item.soft??P.soft,apply(t){
      if(kind==='pull')piv.position.z=z+40*t
      else if(kind==='fold'){piv.rotation.x=-1.38*t;lower.rotation.x=2.63*t}
      else if(kind==='down')piv.rotation.x=1.38*t
      else piv.rotation.y=-flip*t*1.46
    }})
    return moving
  }
  const centers=new Map()
  function crockery(g,x,y,z) {
    for(let i=0;i<3;i++) cyl(g,x,y+1+i*1.1,z,9,1.3,white,7)
    cyl(g,x,y+6,z,7,5,white,4)
  }
  function plant(g,x,y,z) {
    const pot=mat('#d4be9e',stone)
    ball(g,x,y+9,z,8,11,8,pot)
    cyl(g,x,y+18,z,4.2,5,pot,5)
    cyl(g,x,y+20.6,z,3.8,.4,dark)
    for(let i=0;i<7;i++){
      const branch=node(g,x,y+19,z)
      branch.rotation.order='YXZ'
      branch.rotation.y=i*2.4;branch.rotation.z=.1+i*.105
      const len=38-i*2.1
      cyl(branch,0,len/2,0,.17,len,mat('#534327'))
      for(let j=0;j<7;j++){
        const side=j%2?1:-1
        const leaf=ball(branch,side*2.5,len*(.44+j*.097),0,1.55,4.5,.44,mat(j%2?'#576236':'#828a4b'))
        leaf.rotation.z=-side*.86;leaf.rotation.y=i*.4;leaf.castShadow=false
      }
    }
  }
  function faucet(group,x,y,z) {
    cyl(group,x,y+11,z,1.38,22,metal)
    cyl(group,x,y+3,z,2.1,6,metal)
    cyl(group,x+2,y+5,z,1.48,5,metal).rotation.z=PI/2
    cyl(group,x+4,y+5,z,1.74,1.6,metal).rotation.z=PI/2
    cyl(group,x+4.3,y+11,z,.63,12,metal)
    cyl(group,x,y+.35,z,2.52,.7,metal)
    const ring=mesh(group,geo('spout',()=>new T.TorusGeometry(8,1.38,10,26,PI)),metal,x,y+22,z+8)
    ring.rotation.y=PI/2
    cyl(group,x,y+19,z+16,1.66,6,metal)
  }
  function sink(g,w,d,h,stoneTop,round){
    if(round){
      const r=Math.min(20,(w-5)/2,(d-10)/2)
      const counter=geo('roundSink'+w+':'+d,()=>{
        const outline=new T.Shape()
        outline.moveTo(-w/2,-d/2);outline.lineTo(-w/2,d/2)
        outline.lineTo(w/2,d/2);outline.lineTo(w/2,-d/2);outline.closePath()
        const cut=new T.Path()
        cut.absarc(0,0,r,0,2*PI,false);outline.holes.push(cut)
        const slab=new T.ExtrudeGeometry(outline,{depth:3.2,bevelEnabled:false,curveSegments:32})
        const uv=slab.attributes.uv
        for(let k=0;k<uv.count;k++)uv.setXY(k,.5+uv.getX(k)/w,.5+uv.getY(k)/d)
        return slab
      })
      mesh(g,counter,stoneTop,0,h-3.2,0).rotation.x=-PI/2
      const bowl=geo('bowl'+r,()=>new T.LatheGeometry([
        [0,-16],[r*.64,-16],[r*.79,-15.4],[r*.89,-13.6],[r-.65,-1],[r,-.15],
        [r+1.35,.02],[r+1.35,.35],[r,.5],[r-1,-.4],[r*.85,-13],[r*.76,-15],[0,-15.5]
      ].map(([x,y])=>new T.Vector2(x,y)),64))
      mesh(g,bowl,mat('#bcbab5',null,.28,.4,{side:T.DoubleSide}),0,h,0)
      cyl(g,0,h-15,0,Math.min(3,r*.6),.5,dark)
      cyl(g,0,h-14.65,0,Math.min(2.4,r*.5),.3,metal)
      faucet(g,0,h,-r-2.8)
      return
    }
    const sw=Math.min(46,w-7),sd=35,side=(w-sw)/2
    for(const s of [-1,1]){
      box(g,s*(w/2-side/2),h-1.6,0,side,3.2,d,stoneTop)
      box(g,0,h-1.6,s*(d/2-(d-sd)/4),sw,3.2,(d-sd)/2,stoneTop)
      box(g,s*(sw/2-.6),h-8,0,1.2,15,sd,metal)
      box(g,0,h-8,s*(sd/2-.6),sw,15,1.2,metal)
      box(g,s*(sw/2),h+.1,0,1.8,.2,sd+2,metal)
      box(g,0,h+.1,s*(sd/2),sw,.2,1.8,metal)
    }
    box(g,0,h-15,0,sw,1,sd,mat('#76736a',null,.41,.35))
    cyl(g,0,h-14,0,3,.4,dark)
    cyl(g,0,h-13.7,0,2.1,.3,metal)
    faucet(g,0,h,-sd/2-5)
  }
  const clockFace=texture(192,64,(ctx,w,h)=>{
    ctx.fillStyle='#141618';ctx.fillRect(0,0,w,h)
    ctx.font='bold 46px monospace';ctx.textAlign='center';ctx.fillStyle='#ffd2a1'
    ctx.fillText('12:00',w/2,49)
  })
  function oven(g,i,h,y,w,d,isTall) {
    const z=d/2-1.2
    const chamber=node(g,0,y-4,0)
    const inside=mat('#38393b',null,.33,.15),ch=h-8,span=w-8
    box(chamber,0,0,-d/2+3,w-4,ch,1.7,inside)
    for(const s of [-1,1]){
      box(chamber,s*(w/2-3),0,0,2,ch,d-6,black)
      box(chamber,0,s*(ch/2-1.1),0,span,2.2,d-6,inside)
    }
    if(isTall){
      cyl(chamber,0,-ch/2+3,0,Math.min(span,d-7)*.4,1.2,metal)
    }else{
      // Recessed convection fan, shelf rails, baking tray and wire rack.
      const rear=-d/2+4.4, radius=Math.min(9,span*.32)
      cyl(chamber,0,2,rear,radius,.9,black).rotation.x=PI/2
      for(const size of [.36,.63,.88]){
        const ring=geo('fan'+size,()=>new T.TorusGeometry(size,.024,5,32))
        mesh(chamber,ring,metal,0,2,rear+.54,false).scale.setScalar(radius)
      }
      for(const level of [-14,0,12]){
        for(const s of [-1,1])box(chamber,s*(span/2-.65),level,0,1.3,1,d-8,metal)
      }
      box(chamber,0,-12.7,0,span-.8,1.6,d-9,black,true,.5)
      for(let j=0;j<12;j++)box(chamber,(j/11-.5)*(span-1),.85,0,.4,.5,d-9,metal,false)
      for(const s of [-1,1])box(chamber,0,.85,s*(d/2-4.5),span-.5,.8,.8,metal)
    }
    door(g,i,0,y-4,z,w-.6,h-8.6,black,'down')
    box(g,0,y+h/2-4,z,w-.6,8,2,black)
    plane(g,0,y+h/2-4,z+1.14,Math.min(12,w*.37),4,flat('#ffffff',clockFace))
    for(const s of [-1,1]){
      cyl(g,s*w*.31,y+h/2-4,z+2,2.2,2.4,metal).rotation.x=PI/2
      box(g,s*w*.31,y+h/2-2.6,z+3.22,.19,1,.08,black)
    }
    if(!isTall&&i.type==='hob')cooktop(g,i,w,d)
  }
  function cooktop(g,i,w,d){
    {
      box(g,0,i.h+.55,0,w-4,1.1,d-11,black,true,.45)
      for(const s of [-1,1])for(const k of [-1,1]){
        const rr=mesh(g,geo('burner'+s*k,()=>new T.RingGeometry(s*k>0?9.8:7.8,s*k>0?10:8,40)),mat('#8c8a83'),s*w*.235,i.h+1.13,11*k)
        rr.rotation.x=-PI/2
      }
    }
  }
  function fridgeInterior(g,large,small,w,d,h){
    const glass=mat('#d4edff',null,.12,.08,{transparent:true,opacity:.43,depthWrite:false})
    const trim=mat('#cad8dc',null,.31,.15)
    const shelf=node(g,0,80,0)
    shelf.scale.set((w-4)/56,(h-80)/145,(d-6)/54)
    box(shelf,0,0,0,56,3,54,white)
    for(const s of [-1,1])box(shelf,s*27.4,72,0,1.2,142,54,white)
    box(shelf,0,140,-4,40,1.5,18,flat('#effaff'))
    for(const y of [28,56,84,112]){
      box(shelf,0,y,-6,53,.8,41,glass)
      box(shelf,0,y,14.7,53,1.5,1.5,trim)
    }
    box(shelf,0,14,-6,52,23,39,trim,true,1.7)
    box(shelf,0,14,14,51,21,.9,glass)
    box(shelf,0,23,15,49,1.8,1.5,white)
    for(const [x,color] of [[-16,'#748e62'],[-6,'#c38b35'],[4,'#a04d38']]){
      cyl(shelf,x,63,4,4,13,mat(color))
      cyl(shelf,x,70,4,4.2,1.5,gold)
      cyl(shelf,x,63,4,4.05,6,white)
    }
    crockery(shelf,11,84.6,-4)
    const racks=node(large,0,0,-1)
    racks.scale.copy(shelf.scale)
    for(const y of [-62,-20,18,52]){
      box(racks,1,y,-5,48,1.6,10,white)
      box(racks,1,y+5,-9.6,48,9,.8,glass)
      box(racks,1,y+9.5,-9.6,48,1,1,trim)
      for(const s of [-1,1])box(racks,1+s*23.5,y+5,-5,1,9,10,white)
    }
    for(const x of [-14,-5,4]){
      const shade=x===4?white:mat(x===-14?'#40604b':'#9a5837')
      cyl(racks,x,-52,-5,3.55,18,shade)
      cyl(racks,x,-41,-5,1.7,4,shade,3.55)
      cyl(racks,x,-37,-5,1.7,4,shade)
      cyl(racks,x,-34.5,-5,1.9,1.3,metal)
      cyl(racks,x,-51,-5,3.6,7,white)
    }
    const freezer=node(g)
    freezer.scale.set(shelf.scale.x,1,shelf.scale.z)
    for(const y of [23,45,67]){
      box(freezer,0,y,-2,53,20,47,trim,true,1)
      box(freezer,0,y,22.4,53,20,1.4,glass)
      box(freezer,0,y+7,23.5,49,2,1.3,white)
    }
    // Closed doors occlude the contents, so skip these draw calls.
    const reveal=(doorPanel,...parts)=>{
      const id=doorPanel.parent.userData.action
      const motion=motions.find(m=>m.id===id)
      const apply=motion.apply
      motion.apply=t=>{
        apply(t)
        for(const part of parts)part.visible=t>0
      }
    }
    reveal(large,shelf,racks)
    reveal(small,freezer)
  }
  function cabinet(g,i){
    const {w,d,h,type}=i, upper=type==='upper', tall=type==='tall',fridge=type==='fridge',island=type==='island'
    const counter=!upper&&!tall&&!fridge, base=upper?0:10, topH=counter?h-3.2:h
    const front=finish(upper?P.upper:P.lower), surface=finish(P.top,true)
    const z=d/2-1.05, bodyH=topH-base,mid=base+bodyH/2
    if(!upper){
      shade(g,.13,w,d)
      box(g,0,5,-2,w-.3,10,d-8,mat('#292521'))
      plane(g,0,.17,d/2+8,w,36,flat('#251712',strip,.78),true)
    }
    if(counter) {
      if(type==='sink')sink(g,w,d,h,surface,i.round)
      else box(g,0,h-1.6,0,w,3.2,d,surface)
      if(!['corner','island'].includes(type)) {
        box(g,0,h-1.6,d/2+.63,w,3.2,1.3,surface)
        plane(g,0,h-5,d/2+.02,w,4,flat('#160900',strip,.46))
      }
    }
    // A carcass with recessed shelves, sides and a rear panel.
    const liner=fridge?white:mat('#dbbe98',wood)
    box(g,0,mid,-d/2+1,w-.04,bodyH,2,island?front:liner)
    for(const s of [-1,1]){
      box(g,s*(w/2-.91),mid,-.16,1.8,bodyH,d-3.98,front)
      if((type!=='sink'||s<0)&&(!hoods.has(i.id)||s>0))box(g,0,mid+s*(bodyH/2-1),-1,w-3.64,2,d-2.6,front)
      box(g,s*(w/2-.92),mid,d/2-2.12,1.8,bodyH,.08,dark,false)
    }
    
    if(!hoods.has(i.id)&&!['hob','tall','sink','drawers','dishwasher','fridge'].includes(type)){
      const cnt=upper?2:1
      for(let j=1;j<=cnt;j++){
        const sy=base+bodyH*j/(cnt+1)
        box(g,0,sy,0,w-3.6,1.45,d-6,fridge?white:liner)
        if(upper&&j===1)crockery(g,0,sy+1,0)
      }
    }
    const panel=(start,end,kind,flip)=>{
      const gap=counter&&type!=='dishwasher'&&!P.handles?1.6:.55
      const panel=door(g,i,0,(start+end)/2-(gap-.55)/2,z,w-.55,end-start-gap,front,kind,flip)
      if(gap>1)box(g,0,end-.62,z-1.42,w-.4,2.1,.35,dark)
      return panel
    }
    if(tall){
      panel(base,87,'swing',1);panel(147,h,'swing',1)
      box(g,0,48,-1,w-4,1.8,d-6,liner)
      box(g,0,186,-1,w-4,1.8,d-6,liner)
      oven(g,i,60,117,w,d,false)
    }else if(fridge){
      box(g,0,80,d/2-3.1,w-4,2,1.8,dark)
      const sign=i.hinge==='right'?-1:1;const large=panel(80,topH,'swing',sign)
      const small=panel(base,80,'swing',sign)
      fridgeInterior(g,large,small,w,d,h)
      if(!P.handles)box(large,sign*(w/2-4),-23,2.6,1.65,46,3.25,metal,true,.56)
    }else if(type==='hob'){
      if(i.oven){panel(base,topH-60,'pull');oven(g,i,60,topH-30,w,d,false)}
      else {cooktop(g,i,w,d);for(let n=0;n<3;n++)panel(base+n*bodyH/3,base+(n+1)*bodyH/3,'pull')}
    }else if(type==='dishwasher'){
      panel(base,topH-12,'down')
      box(g,0,45,-d/2+3,w-5,56,1,metal)
      for(const row of [18,46]){
        box(g,0,row,0,w-7,1,d-8,metal)
        for(let x=-3;x<=3;x++)box(g,x*6,row+5,d/2-5,.4,10,.4,metal)
        box(g,0,row+10,d/2-5,w-7,.5,.5,metal)
        for(let x=-2;x<=2;x++)cyl(g,x*6,row+11,1,10,1,white).rotation.z=PI/2
      }
      box(g,0,topH-6,z+1,w-6,10,1.5,dark)
      box(g,0,topH-3.4,z+2.8,w-13,1.8,2.6,metal,true,.6)
      for(let k=0;k<4;k++)box(g,w*.22-k*5,topH-7.6,z+1.9,2.2,1.8,.7,flat(k===3?'#f3d18c':'#d7d4ca'))
      cyl(g,-w*.23,topH-7.6,z+2,1,1.1,flat('#8b9d87')).rotation.x=PI/2
    }else if(type==='drawers'){
      for(let j=1;j<=2;j++)box(g,0,base+j*bodyH/3,d/2-3.1,w-4,2,1.8,dark)
      for(let j=0;j<3;j++)panel(base+j*bodyH/3,base+(j+1)*bodyH/3,'pull')
    }else if(island||(!upper&&w>76)){
      for(const s of [-1,1])door(g,i,s*w/4,mid,z,w/2-.39,bodyH-.41,front,'swing',-s)
    }else panel(base,topH,upper&&i.lift?'fold':'swing',upper?(i.hinge==='right'?-1:1):i.rot===90?-1:1)
    if(hoods.has(i.id))builtInHood(g,i)
    else if(upper){
      box(g,0,-.6,1,w-.15,1.2,1.2,P.strip?flat('#ffedc5'):metal)
      if(P.strip){
        const axis=o=>[o.x,o.y,-o.x,-o.y][o.rot/90]
        const original=P.items.find(o=>o.id===i.id)
        const adjacent=side=>P.items.some(o=>o.type==='upper'&&o.rot===i.rot&&!hoods.has(o.id)&&
          Math.abs(axis(o)-axis(original)-side*(o.w+original.w)/2)<.15)
        const spill=ledFades[(adjacent(-1)?0:1)+(adjacent(1)?0:2)]
        plane(g,0,-27,-d/2+1.8,w,54,flat('#ffbc65',spill,.26,true))
        plane(g,0,-2.5,-d/2+1.86,w,5,flat('#fff1ba',spill,.52,true))
      }
    }
  }
  // Blind carcass protected by 60 mm fillers in each neighbouring run.
  function cornerUnit(g,i,upper){
    const base=upper?0:10,top=upper?i.h:i.h-3.2
    box(g,0,(base+top)/2,0,i.w-.04,top-base,i.d-.04,finish(upper?P.upper:P.lower))
    if(!upper){
      box(g,0,5,0,i.w,10,i.d,dark)
      box(g,0,top+1.6,0,i.w,3.2,i.d,finish(P.top,true))
    }
  }
  const grille=texture(512,128,(c,w,h)=>{
    c.fillStyle='#9e9c97';c.fillRect(0,0,w,h)
    c.fillStyle='#2e3031'
    for(let y=0;y<h;y+=5)for(let x=(y%2)*3;x<w;x+=6){
      c.beginPath();c.ellipse(x,y,2,1.6,0,0,PI*2);c.fill()
    }
  })
  const controlsMap=[false,true].map(on=>texture(1024,128,(c,w,h)=>{
    c.fillStyle='#101214';c.fillRect(0,0,w,h)
    c.lineWidth=5;c.strokeStyle='#e3e7e9'
    c.beginPath();c.arc(76,64,28,-1.05,PI+1.05);c.moveTo(76,25);c.lineTo(76,63);c.stroke()
    c.font='46px Arial';c.fillStyle='#ddd';c.fillText('−     1     2     3     +',222,79)
    c.strokeStyle=on?'#ffcd72':'#ddd'
    c.beginPath();c.arc(927,54,18,0,2*PI)
    c.moveTo(915,83);c.lineTo(939,83);c.moveTo(920,93);c.lineTo(934,93)
    for(let j=0;j<=6;j++){
      const a=PI*(.9+j*.2)
      c.moveTo(927+28*Math.cos(a),54+28*Math.sin(a))
      c.lineTo(927+38*Math.cos(a),54+38*Math.sin(a))
    }
    c.stroke()
    if(on){c.fillStyle='#ffcb73';c.fillRect(882,118,92,6)}
  }))
  // Pull-out hood, modelled in centimetres after the Bosch DFS067K51.
  function builtInHood(g,{w,d,h}){
    const steel=mat('#d7dadc',null,.32,.55),aluminium=mat('#b0b4b7',null,.46,.32)
    const span=Math.min(59.8,w-.2),body=Math.min(52.4,w-4),front=d/2+17
    // Motor enclosure and 150 mm exhaust with a swept elbow into the wall.
    box(g,0,12,-.4,body,24,28.8,aluminium,true,.8)
    box(g,0,30,-1,body*.72,12,25,steel,true,1.8)
    box(g,0,13,14.1,body-3,18,.5,steel,true,.2)
    for(const s of [-1,1])for(const y of [6,20])cyl(g,s*(body/2-3),y,14.5,.36,.25,dark).rotation.x=PI/2
    for(let j=-4;j<=4;j++)box(g,j*1.6,12,14.4,.74,6,.22,dark)
    const turn=h-21
    cyl(g,0,(36+turn)/2,1,7.5,turn-36,aluminium)
    for(const y of [37,turn-.6])cyl(g,0,y,1,7.85,1.2,steel)
    const bend=mesh(g,geo('duct',()=>new T.TorusGeometry(9,7.5,32,28,PI/2)),aluminium,0,turn,-8)
    bend.rotation.y=-PI/2
    cyl(g,0,turn+9,(-8-d/2)/2,7.5,d/2-8,aluminium).rotation.x=PI/2
    cyl(g,0,turn+9,-d/2+2.7,8.35,1.6,steel).rotation.x=PI/2
    // Fixed filter cassette and extended stainless telescopic tray.
    const tray=node(g);tray.userData.switch='hood'
    box(tray,0,-1.9,0,span,3.8,d,steel,true,.42)
    box(tray,0,-1.66,d/2+7.6,span-.8,2.4,16,aluminium,true,.4)
    for(const s of [-1,1])box(tray,s*(span/2-.9),-1.6,d/2+8,1.4,2.8,16,steel,true,.25)
    for(const [z,y,depth] of [[-4,-3.85,21],[d/2+7,-2.91,12]]){
      box(tray,0,y,z,span-4,.24,depth,black)
      box(tray,0,y-.14,z,span-4.5,.28,depth-.5,steel)
      for(const s of [-1,1])plane(tray,s*(span-6)/4,y-.3,z,(span-7)/2,depth-2,mat('#fff',grille,.52,.33)).rotation.x=PI/2
      box(tray,0,y-.44,z+depth/2-2,7,.6,2.4,dark,true,.28)
      box(tray,0,y-.72,z+depth/2-1.6,5,.25,.7,steel)
    }
    box(tray,0,-2.15,front-1.4,span,4.3,3.2,steel,true,.44)
    box(tray,0,-2.08,front+.23,span-1,3.4,.19,black,true,.09)
    plane(tray,span/2-14,-2.08,front+.34,24,3,flat('#ffffff',controlsMap[+!!P.hoodLight]))
    box(tray,0,-4,front-2.7,span-3,.6,1.1,black)
    for(const s of [-1,1]){
      const x=s*span*.32,z=d/2-5.3
      cyl(tray,x,-3.94,z,3.45,.44,metal)
      cyl(tray,x,-4.21,z,2.94,.18,P.hoodLight?flat('#fff7d6'):white)
      const spot=new T.SpotLight(0xffebc8,P.hoodLight?6500:0,134,1.04,.87,2)
      spot.position.set(x,-4.45,z);spot.target.position.set(x*.68,-56,z-3)
      tray.add(spot,spot.target)
    }
    const reflected=new T.PointLight(0xffe6be,P.hoodLight?745:0,110,2)
    reflected.position.set(0,-24,13);tray.add(reflected)
  }
  function item(i){
    const {x,y,h,w,d,type,rot}=i
    const elevated=Kitchen.wall(i)?145:type==='lamp'?P.h-h:0
    const g=node(world,x,elevated,y);g.rotation.y=-rot*rad
    g.userData.uid=i.id;centers.set(i.id,g)
    if(type==='upperCorner'){cornerUnit(g,i,true);return}
    if(!['lamp','upper'].includes(type))solid.push(Kitchen.box(i))
    if(type==='corner'){cornerUnit(g,i,false);return}
    if(type==='lamp'){
      // Sculpted spun metal shade, brass collar and a recessed opal diffuser.
      const shadeHeight=Math.min(19,h*.53)
      const profile=geo('spun',()=>new T.LatheGeometry([
        [0,.9],[.16,.9],[.17,.77],[.23,.7],[.43,.65],[.63,.56],[.79,.44],
        [.91,.32],[.975,.19],[1,.06],[1,0],[.97,0],[.97,.055],[.95,.13],[0,.13]
      ].map(([x,y])=>new T.Vector2(x,y)),48))
      const metalShade=mesh(g,profile,mat('#2a2926',null,.34,.18,{side:T.DoubleSide}),0,2,0,false)
      metalShade.scale.set(w/2,shadeHeight,w/2)
      const neck=2+shadeHeight*.9
      cyl(g,0,h-1,0,5,2,dark)
      cyl(g,0,h-2,0,4.7,.34,gold)
      cyl(g,0,(h+neck)/2,0,.27,h-neck,dark)
      cyl(g,0,neck,0,w*.081,4,gold)
      cyl(g,0,neck+2.25,0,1.3,1,dark)
      cyl(g,0,2.1,0,w*.501,.58,gold)
      ball(g,0,2.16,0,w*.464,2.15,w*.464,P.light?flat('#fff5cc'):white)
      g.traverse(o=>{o.castShadow=false;o.receiveShadow=false})
      {
        const lamp=new T.SpotLight(0xffdba6,P.light?18000:0,350,.86,.61,2)
        lamp.position.set(0,0,0);lamp.target.position.set(0,-100,0)
        g.add(lamp,lamp.target)
      }
    }else if(type==='bar'||type==='table'){
      const bar=type==='bar'
      shade(g,.16,w,d)
      box(g,0,h-2,0,w,4,d,bar?finish(P.top,true):oak,true,1.2)
      for(const s of [-1,1]){
        if(bar)box(g,s*(w/2-7),h/2-2,0,5,h-4,d-4,finish(P.lower))
        else for(const k of [-1,1])cyl(g,s*(w/2-9),h/2-2,k*(d/2-8),3.7,h-4,oak,2.55)
      }
      if(!bar)plant(g,0,h,0)
    }else if(['chair','stool'].includes(type)){
      const chair=type==='chair',seat=chair?46:h
      shade(g,.14,w,d)
      for(const s of [-1,1])for(const k of [-1,1]){
        const leg=cyl(g,s*w*.355,seat/2-1,k*d*.36,2,seat-2,oak,1.4)
        leg.rotation.z=s*.07;leg.rotation.x=-k*.07
      }
      box(g,0,seat-3,0,w,6,d,mat('#c9b392'),true,2.7)
      if(chair){
        for(const s of [-1,1])cyl(g,s*w*.41,(seat+h)/2,-d*.43,2.3,h-seat,oak)
        box(g,0,h-7,-d*.43,w,14,4,oak,true,1.8)
      }else box(g,0,23,15,w*.78,3,3,oak)
    }else{
      // A scribed filler keeps projecting pulls outside the perpendicular run.
      const cs=Math.round(Math.cos(rot*rad)),sn=Math.round(Math.sin(rot*rad))
      let a=0,b=0
      if(w>42&&['drawers','base','hob','dishwasher','sink','upper'].includes(type)){
        for(const other of P.items){
          const upper=type==='upper'
          if(upper?!['fridge','tall','upperCorner'].includes(other.type):other.type!=='corner')continue
          const dx=other.x-x,dy=other.y-y
          const along=cs*dx+sn*dy,cross=-sn*dx+cs*dy
          if(Math.abs(cross)>25||Math.abs(Math.abs(along)-w/2-(other.type==='upperCorner'?17.5:30))>.1)continue
          if(along<0)a=6;else b=6
        }
      }
      if(type==='fridge'&&w>=54){
        const edge=Kitchen.box(i)
        if((rot===0&&edge.x===0)||(rot===270&&edge.b===P.d))a=6
        if((rot===0&&edge.r===P.w)||(rot===90&&edge.b===P.d))b=6
      }
      if(a||b){
        const upper=type==='upper'
        for(const [side,gap] of [[-1,a],[1,b]])if(gap){
          const center=side*(w-gap)/2
          if(type==='fridge'){box(g,center,h/2,0,gap,h,d,finish(P.lower));continue}
          box(g,center,upper?h/2:48.4,0,gap,upper?h:76.8,d,finish(upper?P.upper:P.lower))
          if(!upper){
            box(g,center,h-1.6,0,gap,3.2,d,finish(P.top,true))
            box(g,center,5,-2,gap,10,d-8,mat('#292521'))
          }
        }
        cabinet(node(g,(a-b)/2),{...i,w:w-a-b})
      }else cabinet(g,i)
    }
  }
  function wardrobe(){
    const w=P.span/10,h=P.rise/10,d=P.depth/10,n=P.count,step=(w-5)/n
    const sliding=P.doors==='sliding',base=8,rail=h-39,inside=d-(sliding?8:4)
    const body=finish(P.body),front=P.lower==='mirror'?mat('#f2ece4',null,.028,1,{envMapIntensity:1.75}):finish(P.lower)
    const item={id:'ward',type:'ward',soft:P.soft,d:inside}
    const g=node(world,P.w/2,0,1.4)
    centers.set(item.id,g);g.userData.uid=item.id
    const x0=-w/2+2.5
    const wall=mat('#c5bcae',null,.94)
    if(P.builtin){
      for(const s of [-1,1])box(g,s*(w/2+43.75),h/2,d/2,87.5,h,d,wall)
      box(g,0,h-2,d/2,w,4,d,body)
    }else{
      box(g,0,h-1.6,d/2,w,3.2,d,body)
      plane(g,0,h+8,0,w,18,flat('#251712',strip,.34)).rotation.z=PI
    }
    const top=h-4
    if(!P.hidden&&!sliding)for(let i=1;i<n;i++)box(g,x0+i*step,(base+top)/2,d-2.41,1.05,top-base-3,.12,mat('#120e0b',null,.94),false)
    box(g,0,base/2,d/2,w-5,base,d-6,dark)
    plane(g,0,.18,d+13,w+4,35,flat('#251712',strip,.62),true)
    shade(g,.12,w,d,0,d*.66,.6)
    box(g,0,(top+base)/2,.9,w-1,top-base,1.8,body)
    for(const s of [-1,1])box(g,s*(w/2-1.25),(top+base)/2,d/2,2.5,top-base,d,body)
    for(const y of [base,top])box(g,0,y,d/2,w,2,d,body)
    if(sliding)for(const y of [base+1.3,top-1.3])for(const z of [d-1.5,d-4.8])box(g,0,y,z,w-5,.6,1.1,metal)
    for(let i=0;i<n;i++){
      const x=x0+(i+.5)*step,fw=step-2.2
      const cell=node(g,x,0,0)
      if(i)box(cell,-step/2,(top+base)/2,inside/2,2,top-base,inside,body)
      const shelf=y=>{
        box(cell,0,y,inside/2+1,fw,1.9,inside-2,body)
        plane(cell,0,y-6,1.88,fw,12,flat('#180d07',strip,.46))
      }
      shelf(rail)
      const filling=P.filling==='mixed'?['rails','drawers','shelves','rails'][i%4]:P.filling
      if(filling==='rails'){
        const rodY=rail-10
        cyl(cell,0,rodY,inside*.5,1.45,fw,metal).rotation.z=PI/2
        for(let l=0;l<3;l++){
          const hanger=node(cell,(l-1)*fw/5,rodY,inside*.5)
          const profile=geo('hook',()=>new T.TorusGeometry(2.1,.22,6,16,PI*1.5))
          mesh(hanger,profile,metal,0,0,0).rotation.y=PI/2
          cyl(hanger,0,-4,0,.23,5,metal)
          const reach=Math.min(19,inside*.41)
          for(const s of [-1,1]){
            const arm=box(hanger,0,-9,reach*.5*s,1.2,2.4,reach,oak,true,.49)
            arm.rotation.x=s*Math.atan2(5,reach)
          }
          box(hanger,0,-11,0,1,1,reach*2,oak)
        }
        if(h>210)shelf(base+35)
      }else{
        const drawers=filling==='drawers'
        const first=drawers?base+62:base
        if(drawers){
          shelf(first)
          for(let j=0;j<3;j++){
            const mid=base+12+j*19
            box(cell,0,mid,inside-1.1,fw-.7,18.5,2,finish('#c5b7a7'),true,.32)
            box(cell,0,mid+4,inside+.15,fw*.32,1,.48,dark)
          }
        }
        const total=Math.max(2,Math.round((rail-first)/34))
        for(let j=1;j<total;j++){
          const sy=first+(rail-first)*j/total
          shelf(sy)
          if(j%2)for(let l=0;l<3;l++){
            box(cell,-fw*.09,sy+3+l*4,inside*.59,fw*.61,4,inside*.6,mat(['#dad3c8','#8e7c6e','#646361'][l]),true,1.9)
          }
        }
      }
      const bins=mat(i%2?'#8f857a':'#d7cdbb',stone)
      box(cell,0,rail+13,inside*.55,fw*.8,24,inside*.72,bins,true,.7)
      box(cell,0,rail+24,inside*.55,fw*.82,3,inside*.76,bins)
      box(cell,0,rail+15,inside*.91+.5,9,2,1,dark,true,.45)
      if(P.hidden)continue
      const side=i%2?-1:1,mid=(top+base)/2,dh=top-base-3.5
      if(sliding){
        const pane=node(cell,0,mid,d-(i%2?1.5:4.8))
        box(pane,0,0,0,step-.38,dh,2,front,true,.25)
        for(const s of [-1,1])box(pane,s*(step/2-.9),0,1,1.4,dh,.8,body)
        const action='ward:slide:'+i
        pane.userData.action=action
        motions.push({id:action,parent:'ward',soft:P.soft,piv:pane,apply(t){
          pane.position.x=step*t*(i===n-1?-1:side)
        }})
      }else{
        const panel=door(cell,item,0,mid,d-1.1,step-.68,dh,front,'swing',side)
        const xpos=side*(step/2-3)
        box(panel,xpos,0,1.7,1.65,dh-2,1.35,body,true,.27)
        box(panel,xpos,-4,3,1.1,Math.min(96,dh*.52),1.6,gold,true,.38)
      }
    }
    // Warm grazers along the outer edges of the niche.
    if(P.light)for(const s of [-1,1]){
      const bulb=new T.PointLight(0xffcc88,P.hidden?3800:6700,235,2)
      bulb.position.set(s*w*.34,h-30,d+70);g.add(bulb)
    }
    if(!P.builtin){
      for(const s of [-1,1]){
        const edge=plane(g,s*(w/2+18),h/2,-1.07,h,36,flat('#20150c',strip,.46))
        edge.rotation.z=s*PI/2
      }
      const vase=node(world,P.w/2+w/2+34,0,d*.65)
      vase.scale.setScalar(1.7)
      plant(vase,0,0,0);shade(vase,.1,24,24)
    }
  }

  function makeWall(index,x,y,length) {
    const wall=node(world,x,0,y)
    wall.rotation.y=-index*PI/2
    const plaster=mat('#b9b7ae',null,.94)
    const coordinate = i=>[i.x,i.y,P.w-i.x,P.d-i.y][index]
    const normal = i=>[i.y,P.w-i.x,P.d-i.y,i.x][index]
    const openings=P.items.filter(i=>['window','door'].includes(i.type)&&i.rot===index*90).sort((a,b)=>coordinate(a)-coordinate(b))
    const segment=(a,b,y0,y1)=>{
      if(b<=a||y1<=y0)return
      box(wall,(a+b)/2,(y0+y1)/2,-5,b-a,y1-y0,10,plaster,false)
      if(y0===0){
        box(wall,(a+b)/2,4,.65,b-a,8,1.3,white,false)
        plane(wall,(a+b)/2,.1,12,b-a,24,flat('#251712',strip,.21),true)
      }
      if(y1===P.h)plane(wall,(a+b)/2,P.h-24,.18,b-a,48,flat('#21170f',strip,.31))
    }
    for(const s of [-1,1]){
      const x=s>0?length-13:13
      const edge=plane(wall,x,P.h/2,.27,P.h,26,flat('#22180d',strip,.27))
      edge.rotation.z=-s*PI/2
    }
    let prev=0
    for(const i of openings){
      const offset=coordinate(i)
      const win=i.type==='window',bottom=win?100:0
      const {w}=i,h=Math.min(i.h,P.h-bottom-2)
      segment(prev,offset-w/2,0,P.h)
      segment(offset-w/2,offset+w/2,0,bottom)
      segment(offset-w/2,offset+w/2,bottom+h,P.h)
      prev=offset+w/2
      const g=node(wall,offset,bottom,0)
      g.userData.uid=i.id;centers.set(i.id,g)
      const frame=win?white:mat('#f8ece0')
      box(g,0,h,-2,w+8,5,10,frame,false)
      for(const s of [-1,1])box(g,s*w/2,h/2,-2,6,h,10,frame,false)
      if(win){
        box(g,0,-1,-3,w+8,3,14,white,false)
        box(g,0,h/2,-3,5,h,7,frame,false)
        plane(g,0,h/2,-9,w,h,viewOutside)
        for(const s of [-1,1]){
          box(g,s*4.5,h*.47,1,1.1,10,3,metal,false)
          box(g,s*w*.25,h*.5,0,w*.5-5,h-3,.12,mat('#fffce7',null,.08,.23,{transparent:true,opacity:.08,depthWrite:false}),false)
        }
        // soft folded roman blind
        for(let j=0;j<3;j++)box(g,0,h-j*4+4,j+2,w+12,9,3,mat('#d7c6af'),false,1.4)
      }else{
        box(g,0,h/2,-3,w-6,h-1,4,frame,false)
        box(g,w/2-14,h*.47,2,13,1.8,2,dark,false)
        box(g,w/2-8,h*.47,.45,2,3,4,dark,false)
        const spot=offset+w/2+14<length?offset+w/2+14:offset-w/2-14
        if(spot>5){
          const toggle=node(wall,spot,103,.8)
          toggle.userData.switch=true
          box(toggle,0,0,0,10,10,1.4,white,false,.46)
          box(toggle,0,0,.8,6.6,6.6,1,mat('#ccc7bf'),false,.36).rotation.x=P.light?.14:-.14
          box(toggle,0,1.2,1.4,2,.48,.12,flat(P.light?'#ffcd72':'#636363'),false)
        }
      }
    }
    segment(prev,length,0,P.h)
    // Only splash surfaces touching real worktops. Break below every window.
    const tops=P.items.filter(i=>['fridge','tall','upper','upperCorner'].includes(i.type)&&normal(i)<=i.d/2+.1&&(i.rot===index*90||i.type==='upperCorner'))
    const spans=[]
    for(const i of tops.sort((a,b)=>coordinate(a)-coordinate(b))){
      const l=coordinate(i)-i.w/2,r=l+i.w
      const last=spans.at(-1)
      if(last&&l<=last.r+.1)last.r=r
      else spans.push({l,r})
    }
    for(const {l,r} of spans)plane(wall,(l+r)/2,236,.36,r-l,22,flat('#271306',strip,.36)).rotation.z=PI
    const bottom=P.items.filter(i=>['sink','hob','drawers','base','corner','dishwasher'].includes(i.type)&&
      (i.type==='corner'||i.rot===index*90)&&normal(i)<=i.d/2+1)
    const strips=bottom.map(i=>[coordinate(i)-i.w/2,coordinate(i)+i.w/2]).sort((a,b)=>a[0]-b[0])
    const combined=[]
    for(const [a,b] of strips){
      const e=combined.at(-1)
      if(e&&e[1]>=a-.1)e[1]=Math.max(e[1],b)
      else combined.push([a,b])
    }
    const backsplash=finish(P.apron,true)
    for(const [start,end] of combined){
      const cuts=[start,end,...openings.flatMap(i=>[coordinate(i)-i.w/2,coordinate(i)+i.w/2]).filter(v=>v>start&&v<end)].sort((a,b)=>a-b)
      for(let j=0;j<cuts.length-1;j++){
        const a=cuts[j],b=cuts[j+1],m=(a+b)/2
        const short=openings.some(i=>Math.abs(coordinate(i)-m)<i.w/2)
        const bh=short?9:55
        box(wall,m,90+bh/2,.83,b-a,bh,1.5,backsplash,false)
        const shadow=plane(wall,m,90+bh*.25,1.62,b-a,bh*.5,flat('#291805',strip,.2))
        shadow.rotation.z=PI
      }
    }
    if(bottom.some(i=>i.type==='corner')&&index===0){
      const nr=bottom.find(i=>i.type==='corner')
      if(nr.w>=48){
        plant(wall,coordinate(nr),90,30)
        shade(wall,90.13,30,29,coordinate(nr),30,.55)
      }
    }
    const counter=bottom.find(i=>['base','drawers'].includes(i.type)&&i.w>=42)
    if(index===0&&counter){
      const cx=coordinate(counter)-8
      const board=node(wall,cx+2,90,8)
      board.rotation.x=-.14;board.rotation.z=.08
      box(board,0,14,0,19,29,1.8,oak,true,1.8)
      box(board,0,31,0,5,9,1.7,oak,true,1)
      cyl(board,0,33,.88,.86,.12,dark).rotation.x=PI/2
      for(const s of [-1,1]){
        const ht=s===1?10:17
        cyl(wall,cx+7*s,90+ht/2,12,5,ht,white)
        cyl(wall,cx+7*s,91+ht,12,5,2,oak)
      }
      shade(wall,90.13,32,21,cx,12,.28)
      const jug=node(wall,cx+22,90,20)
      cyl(jug,7,8,0,5,16,mat('#e2d3bb',stone))
      for(let i=0;i<3;i++){
        const spoon=node(jug,7,12,0)
        spoon.rotation.z=(i-1)*.39
        cyl(spoon,0,7,0,.67,17,oak)
        ball(spoon,0,16,0,2.4,4,.7,oak)
      }
    }
    return wall
  }
  // Invisible solar mask stays in place even when a wall is cut away for orbit.
  function daylight(win,w,d,h) {
    const day=!P.evening,lit=P.light
    // No glow at the opening after sunset. Reflections follow the room lights.
    viewOutside.uniforms.tint.value.set(...(day?[1.24,1.25,1.31]:[.008,.019,.052]))
    scene.background.set(day?0xbdb6a9:lit?0x574437:0x090f1a)
    scene.environmentIntensity=(day?(win ? .34 : .17):.009)+(lit ? .17 : 0)
    light.color.set(day?0xd3e4ff:lit?0xffdec3:0x96baff)
    light.groundColor.set(day||lit?0xdfb790:0x506691)
    light.intensity=(day?(win ? .55 : .24):.036)+(lit ? .32 : 0)
    fill.color.set(day?0xfff1de:lit?0xffd5aa:0x89b6ff)
    fill.intensity=(day ? .22 : .016)+(lit ? .26 : 0)
    sun.intensity=win&&day?3.55:0
    if(!win)return
    const side=win.rot/90,length=side%2?d:w
    const pos=i=>[i.x,i.y,w-i.x,d-i.y][side]
    const mask=node(world,[0,w,w,0][side],0,[0,0,d,d][side])
    mask.rotation.y=-win.rot*rad
    const m=mat('#010101',null,1,0,{colorWrite:false,depthWrite:false,side:T.DoubleSide})
    const block=(x0,x1,y0,y1)=>{
      if(x1>x0&&y1>y0)box(mask,(x0+x1)/2,(y0+y1)/2,-2,x1-x0,y1-y0,.8,m).raycast=()=>{}
    }
    const top=5*(w+d+h)
    let begin=-top
    for(const i of P.items.filter(i=>i.type==='window'&&i.rot===win.rot).sort((a,b)=>pos(a)-pos(b))){
      const x=pos(i),a=x-i.w/2+3,b=x+i.w/2-3
      block(begin,a,-1,top);block(a,b,-1,100);block(a,b,100+i.h-9,top)
      block(x-2.7,x+2.7,100,100+i.h)
      begin=b
    }
    block(begin,top,-1,top)
    // Place the diffuse daylight source outside the glass, well away from its frame.
    const soft=new T.PointLight(0xfff9ec,day?28000:0,590,2)
    soft.position.set(pos(win),185,-95);mask.add(soft)
  }
  let ceiling,apronFloor,hoods
  function build() {
    if(world)scene.remove(world)
    world=node(scene);motions=[];solid=[];centers.clear()
    const {w,d,h}=P
    for(const t of [floorTex,floorN,floorR])t.repeat.set(w/338,d/338)
    box(world,w/2,-4,d/2,w+1,8,d+1,mat('#f3e5d7',floorTex,.74),false)
    // Continue the floor below the frame in a portrait perspective.
    apronFloor=node(world)
    box(apronFloor,w/2,-4,d*1.5+.5,w+1,8,d,mat('#f3e5d7',floorTex,.74),false)
    ceiling=node(world,w/2,h,d/2)
    box(ceiling,0,3,0,w,6,d,mat('#fffaf1'),false)
    for(let i=-1;i<2;i++) for(const s of [-1,1]){
      cyl(ceiling,i*w*.29,-.25,s*d*.26,5.6,.5,white)
      cyl(ceiling,i*w*.29,-.52,s*d*.26,4.7,.15,P.light?flat('#ffefce'):metal)
    }
    ceiling.traverse(o=>{o.castShadow=false;o.receiveShadow=false})
    walls=[makeWall(0,0,0,w),makeWall(1,w,0,d),makeWall(2,w,d,w),makeWall(3,0,d,d)]
    hoods=new Set(P.items.filter(i=>i.type==='hob').map(h=>Kitchen.hoodCabinet(P,h)?.id).filter(Boolean))
    P.items.filter(i=>!['window','door'].includes(i.type)).forEach(item)
    if(P.kind==='wardrobe')wardrobe()
    const win=P.items.find(i=>i.type==='window')
    daylight(win,w,d,h)
    const yaw=win?.rot*rad||0
    const m=Math.max(w,d)
    const angle=win&&[win.x,win.y,w-win.x,d-win.y][win.rot/90]>(win.rot%180?d:w)*.5?-.49:.49
    sun.position.set(w/2+Math.sin(yaw)*m-Math.cos(yaw)*m*angle,h/2+m*.73,d/2-Math.cos(yaw)*m-Math.sin(yaw)*m*angle)
    sun.target.position.set(w/2,h*.46,d/2)
    const sc=sun.shadow.camera
    Object.assign(sc,{left:-m*.89,right:m*.89,top:m*.89,bottom:-m*.89,near:.5,far:m*4})
    sc.updateProjectionMatrix()
    // The emitters remain active in the cutaway view with the ceiling hidden.
    // Keep the same shader light counts on/off to avoid shader recompilation.
    for(const i of [-1,0,1])for(const s of [-1,1]){
      const x=w*(.5+i*.29),z=d*(.5+s*.26)
      const down=new T.SpotLight(0xffdfb8,P.light?17400:0,520,1.15,.76,2)
      down.position.set(x,h-3,z);down.target.position.set(x,0,z)
      world.add(down,down.target)
    }
    const bounce=new T.PointLight(0xffdfa9,P.light?16300:0,585,2)
    bounce.position.set(w/2,h*.75,d*.54);world.add(bounce)
    // Local light follows the actual cabinets on every wall, never across a window.
    for(const rot of [0,90,180,270]){
      const row=P.items.filter(i=>i.type==='upper'&&i.rot===rot&&!hoods.has(i.id))
      const count=Math.min(row.length,lite?1:3)
      for(let j=0;j<count;j++){
        const i=row[Math.floor((j+.5)*row.length/count)]
        const led=new T.PointLight(0xffc887,P.strip?1350:0,135,2)
        led.position.set(0,-6,9);centers.get(i.id).add(led)
      }
    }
    // Dispose parametric geometry when dimensions change repeatedly.
    const active=new Set()
    world.traverse(o=>{if(o.geometry)active.add(o.geometry)})
    for(const [key,g] of geos)if(!active.has(g)&&key!=='box'){g.dispose();geos.delete(key)}
    gl.shadowMap.needsUpdate=true
  }
  let view='orbit',home=true,dist=300,az=-.32,el=.145
  const target=new V(),walker=new V(),eye=new V(),direction=new V()
  let walkYaw=0,walkPitch=-.08,transition=null,seated=null,gyroBase=null
  const keys=new Set(), touchMove={x:0,y:0}
  const joystick=document.createElement('div')
  joystick.style.cssText='display:none;position:absolute;z-index:2;bottom:15%;left:5%;width:82px;height:82px;border:1px solid #fff9;border-radius:50%;background:#2725234f;touch-action:none;cursor:grab'
  joystick.setAttribute('aria-label','Перемещение по комнате')
  const stick=document.createElement('span')
  stick.style.cssText='pointer-events:none;position:absolute;inset:23px;background:#fff9ec;border-radius:50%;box-shadow:0 2px 6px #0002'
  joystick.append(stick);host.append(joystick)
  function startOrbit(){
    const {w,d}=P
    const front=P.items.filter(i=>i.rot===0&&i.y<=35&&!['window','door'].includes(i.type))
    const x0=front.length?Math.min(...front.map(i=>i.x-i.w/2)):0
    const x1=front.length?Math.max(...front.map(i=>i.x+i.w/2)):w
    const hasSide=P.items.some(i=>i.rot===90&&i.type!=='window'&&i.type!=='door')
    const island=P.items.some(i=>i.type==='island')
    az=hasSide?-.27:-.12
    el=island?.215:.142
    target.set((x0+x1)/2+(hasSide?.043:.01)*(x1-x0),island?99:117,island?d*.35:hasSide?78:45)
    dist=Math.max(280,(x1-x0)*(hasSide&&camera.aspect>1.16?1.47:1.31)/camera.aspect,island?d*1.05:0)
    if(P.layout==='u'){az=-.08;el=.21}
    if(P.kind==='wardrobe'){
      target.set(w/2,P.rise/20,P.depth/10*.77)
      az=-.27;el=.08
      dist=Math.max(P.rise*(camera.aspect<1.17?.16:.143),(P.span/10+45)*1.15/camera.aspect)
    }
    home=true
  }
  function resize(){
    const w=host.clientWidth,h=host.clientHeight
    if(!w||!h)return
    const ratio=Math.min(lite?1:touch?1.65:1.75,devicePixelRatio||1,Math.sqrt((lite?500000:2200000)/(w*h)))
    if(gl.getPixelRatio()!==ratio)gl.setPixelRatio(ratio)
    if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))gl.setSize(w,h,false)
    camera.aspect=w/h
    if(P&&home&&view==='orbit')startOrbit()
    redraw()
  }
  function perspective(){
    if(view==='orbit'){
      camera.position.set(Math.sin(az)*Math.cos(el)*dist,Math.sin(el)*dist,Math.cos(az)*Math.cos(el)*dist).add(target)
      camera.lookAt(target)
      camera.fov=52
    }else{
      camera.position.copy(eye)
      camera.rotation.order='YXZ'
      camera.rotation.set(walkPitch,-walkYaw,0)
      camera.fov=74
    }
    camera.updateProjectionMatrix()
    const {x,y,z}=camera.position
    const visible=[z>2,x<P.w-2,z<P.d-2,x>2]
    walls.forEach((g,i)=>g.visible=visible[i])
    apronFloor.visible=view==='orbit'&&z>=P.d-2&&el<.26
    ceiling.visible=y<P.h-4&&visible.every(Boolean)
  }
  function collides(x,z) {
    return x<14||z<14||x>P.w-14||z>P.d-14||solid.some(b=>x>b.x-13&&x<b.r+13&&z>b.y-13&&z<b.b+13)
  }
  function spawnPoint() {
    const {w,d}=P
    for(const z of [.82,.68,.53,.39])for(const x of [.43,.52,.33,.72,.23,.81]){
      if(!collides(w*x,d*z))return new V(w*x,158,d*z)
    }
    for(let z=d-17;z>=17;z-=16)for(let x=17;x<=w-17;x+=16)if(!collides(x,z))return new V(x,158,z)
    return new V(w/2,158,d/2)
  }
  function toggleJoystick(){
    callbacks.seat?.(!!seated)
    joystick.style.display=view==='walk'&&!seated&&(touch||navigator.maxTouchPoints)?'block':'none'
  }
  function clearMove(){
    keys.clear();touchMove.x=touchMove.y=0;stick.style.transform=''
  }
  const locked=()=>document.pointerLockElement===canvas
  let fallback=false, hover=null, releaseTime=-Infinity
  function release(){
    if(locked())document.exitPointerLock()
    clearMove()
  }
  function capture(){
    if(touch||view!=='walk'||locked())return
    canvas.focus({preventScroll:true})
    if(!canvas.requestPointerLock){fallback=true;return}
    try {canvas.requestPointerLock()?.catch(()=>{})} catch {fallback=true}
  }
  on(document,'pointerlockchange',()=>{
    if(locked()&&(view!=='walk'||document.querySelector('dialog[open]')))release()
    fallback=false
    pointers.clear();gesture=null;clearMove()
    if(!locked())releaseTime=performance.now()
    host.classList.toggle('aiming',locked())
    callbacks.lock?.(locked())
    redraw()
  })
  on(document,'pointerlockerror',()=>{
    if(view!=='walk')return
    fallback=true
    out('Свободная мышь недоступна. Потяните для обзора или нажмите на сцену ещё раз.')
  })
  function mode(name){
    if(!P)return
    clearMove()
    if(name!=='walk')release()
    if(name==='orbit') {
      seated=null;transition=null
    } else if(view==='orbit'){
      walker.copy(spawnPoint())
      eye.copy(walker)
      walkYaw=.08;walkPitch=-.025
    }
    view=name
    gyroBase=null
    toggleJoystick()
    if(view==='walk')canvas.focus({preventScroll:true})
    if(view==='gyro'&&touch){
      if(!window.DeviceOrientationEvent||!window.isSecureContext)out('Осмотр с одной точки. Для гироскопа нужен HTTPS и поддержка телефона.')
      else if(typeof DeviceOrientationEvent.requestPermission==='function'){
        DeviceOrientationEvent.requestPermission().then(result=>{
          if(result!=='granted')out('Можно осматривать комнату пальцем.')
        }).catch(()=>out('Доступ к гироскопу закрыт. Проведите пальцем для обзора.'))
      }
    }
    redraw()
  }
  function reset(){
    if(!P)return
    if(view==='orbit')startOrbit()
    else {
      transition=null;gyroBase=null;clearMove()
      if(view==='walk'){
        seated=null;walker.copy(spawnPoint());eye.copy(walker);toggleJoystick()
      }
      walkYaw=.08;walkPitch=-.025
    }
    redraw()
  }
  function sit(chair){
    if(!P)return
    if(view==='orbit')mode('walk')
    if(seated){
      seated=null
      transition={start:performance.now(),from:eye.clone(),to:walker.clone(),yaw:walkYaw,pitch:walkPitch,goalYaw:walkYaw,goalPitch:-.15}
      out('Вы встали')
    }else{
      const chairs=P.items.filter(i=>['chair','stool'].includes(i.type))
      const sq=i=>(walker.x-i.x)**2+(walker.z-i.y)**2
      const choice=chair?.type?chair:chairs.find(i=>i.id===P.selected)||chairs.sort((a,b)=>sq(a)-sq(b))[0]
      if(!choice)return out('Добавьте стул или барный стул на плане.')
      seated=choice.id
      const yaw=PI+choice.rot*rad
      const a=walkYaw+Math.atan2(Math.sin(yaw-walkYaw),Math.cos(yaw-walkYaw))
      transition={start:performance.now(),from:eye.clone(),to:new V(choice.x,choice.type==='chair'?119:148,choice.y),yaw:walkYaw,pitch:walkPitch,goalYaw:a,goalPitch:-.13}
      out('Чтобы встать, нажмите «Встать».')
    }
    toggleJoystick();clearMove();redraw()
  }
  function redraw(){
    if(!pending&&!dead){pending=true;raf=requestAnimationFrame(frame)}
  }
  // Use oriented boxes for the actual moving pieces, including projecting handles.
  function bounds(o){
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
    const b=o.geometry.boundingBox, matrix=o.matrixWorld
    const axes=[0,1,2].map(n=>new V().setFromMatrixColumn(matrix,n))
    const size=b.getSize(new V()).toArray().map((n,k)=>n*axes[k].length()*.5)
    axes.forEach(a=>a.normalize())
    return {axes,size,c:b.getCenter(new V()).applyMatrix4(matrix),aabb:b.clone().applyMatrix4(matrix)}
  }
  function intersects(a,b){
    if(!a.aabb.intersectsBox(b.aabb))return false
    const distance=a.c.clone().sub(b.c)
    const radius=(obj,v)=>obj.axes.reduce((n,k,j)=>n+Math.abs(v.dot(k))*obj.size[j],0)
    const separate=v=>v.lengthSq()>1e-8&&Math.abs(distance.dot(v))>=radius(a,v)+radius(b,v)-.025
    if(a.axes.some(separate)||b.axes.some(separate))return false
    for(const u of a.axes)for(const v of b.axes)if(separate(new V().crossVectors(u,v)))return false
    return true
  }
  let geometryChecks=[]
  function obstacles(){
    geometryChecks=[]
    world.updateMatrixWorld(true)
    for(const [id,g] of centers){
      g.traverse(o=>{
        if(!o.isMesh||o.geometry.type==='PlaneGeometry'||o.geometry.type==='ExtrudeGeometry')return
        let parent=o
        while(parent!==g&&!parent.userData.action)parent=parent.parent
        geometryChecks.push({id,o,action:parent.userData.action,b:bounds(o)})
      })
    }
    for(const m of motions)m.parts=geometryChecks.filter(part=>part.action===m.id)
  }
  function pose(m,t){
    m.apply(m.soft?t*t*(3-2*t):t)
    m.piv.updateWorldMatrix(true,true)
    for(const part of m.parts)part.b=bounds(part.o)
  }
  function blocked(m){
    for(const a of m.parts){
      if(!a.o.visible)continue
      const {min,max}=a.b.aabb
      if(min.x<-.05||min.z<-.05||max.x>P.w+.05||max.z>P.d+.05||max.y>P.h+.05)return true
      for(const b of geometryChecks){
        if(!b.o.visible||b.action===m.id||b.id===m.parent&&!b.action)continue
        if(intersects(a.b,b.b))return true
      }
    }
    return false
  }
  let prevTime=0,raf=0,dead=false
  function frame(time){
    pending=false
    if(!P||dead||!host.clientWidth||!host.clientHeight)return
    const dt=clamp((time-prevTime)/1000,.003,1/24)
    prevTime=time
    let again=false
    const applied=new Set()
    for(const m of motions){
      if(!applied.has(m.id)){
        const old=offsets[m.id]||0,goal=opened.has(m.id)?1:0
        const delta=dt/(m.soft?.68:.27)
        const next=clamp(old+Math.sign(goal-old)*delta,0,1)
        offsets[m.id]=old
        if(!stopped.has(m.id)&&old!==goal){
          const steps=Math.ceil(Math.abs(next-old)*80)
          for(let j=1;j<=steps;j++){
            const t=old+(next-old)*j/steps
            pose(m,t)
            if(blocked(m)){
              pose(m,offsets[m.id])
              stopped.add(m.id)
              if(offsets[m.id]===0){opened.delete(m.id);callbacks.openCount?.(opened.size)}
              out('Недостаточно места для хода фасада. Закройте соседнюю дверцу или смените сторону петель.')
              break
            }
            offsets[m.id]=t
          }
        }
        if(old!==offsets[m.id]) gl.shadowMap.needsUpdate=true
        if(offsets[m.id]!==goal&&!stopped.has(m.id))again=true
        applied.add(m.id)
      }
      const k=offsets[m.id]
      m.apply(m.soft?k*k*(3-2*k):k)
    }
    if(view!=='orbit'){
      if(transition){
        const q=transition,t=clamp((time-q.start)/850,0,1),k=t*t*(3-2*t)
        eye.lerpVectors(q.from,q.to,k)
        walkYaw=q.yaw+(q.goalYaw-q.yaw)*k
        walkPitch=q.pitch+(q.goalPitch-q.pitch)*k
        if(t===1){transition=null;gyroBase=null}
        else again=true
      }else if(!seated&&view==='walk') {
        const val=(a,b)=>keys.has(a)||keys.has(b)?1:0
        const lateral=touchMove.x+val('KeyD','ArrowRight')-val('KeyA','ArrowLeft')
        const forward=-touchMove.y+val('KeyW','ArrowUp')-val('KeyS','ArrowDown')
        if(lateral||forward){
          const speed=dt*116/Math.max(1,Math.hypot(lateral,forward))
          const x=walker.x+speed*(lateral*Math.cos(walkYaw)+forward*Math.sin(walkYaw))
          const z=walker.z+speed*(lateral*Math.sin(walkYaw)-forward*Math.cos(walkYaw))
          if(!collides(x,walker.z))walker.x=x
          if(!collides(walker.x,z))walker.z=z
          eye.copy(walker)
          again=true
        }
      }
    }
    perspective()
    gl.render(scene,camera)
    if(locked()){
      const aim=hit()
      const prompt=aim?.isSwitch==='hood'?'Свет вытяжки':aim?.isSwitch?(P.light?'Выключить свет':'Включить свет'):
        aim?.chair?(seated?'Встать':'Сесть'):aim?.action?(opened.has(aim.action)?'Закрыть':'Открыть'):''
      callbacks.prompt?.(prompt)
    }
    if(again)redraw()
  }
  function update(project){
    if(!project)return
    const changedRoom=!P||P.w!==project.w||P.d!==project.d||P.layout!==project.layout||P.span!==project.span||P.rise!==project.rise||P.depth!==project.depth
    P={...project,items:project.items.map(i=>({...i}))}
    if(P.kind==='wardrobe'){
      P.w=P.span/10+175;P.d=390;P.h=P.rise/10+(P.builtin?0:34)
      P.items=[Kitchen.unit(P,'window',0,192,270,182)]
    }
    const signature=JSON.stringify({...project,selected:null,notes:null})
    if(last!==signature){
      last=signature
      build()
      stopped.clear()
      obstacles()
      for(const m of motions){
        pose(m,offsets[m.id]||0)
        if(offsets[m.id]&&blocked(m)){offsets[m.id]=0;opened.delete(m.id);pose(m,0)}
      }
      const ids=new Set(motions.map(m=>m.id))
      for(const id of opened)if(!ids.has(id))opened.delete(id)
      for(const id in offsets)if(!ids.has(id))delete offsets[id]
      callbacks.openCount?.(opened.size)
      if(changedRoom)startOrbit()
      if(view!=='orbit'&&(changedRoom||collides(walker.x,walker.z)||seated&&!centers.has(seated))){
        seated=null;transition=null
        walker.copy(spawnPoint());eye.copy(walker);toggleJoystick()
      }
    }
    redraw()
  }

  const raycaster=new T.Raycaster()
  function hit(e){
    const r=canvas.getBoundingClientRect()
    raycaster.setFromCamera(e?{x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2}:{x:0,y:0},camera)
    for(const {object} of raycaster.intersectObject(world,true)){
      let obj=object,uid=null,visible=true,isSwitch=false,action=null
      while(obj){
        if(!obj.visible)visible=false
        uid=obj.userData.uid||uid
        action=obj.userData.action||action
        isSwitch=isSwitch||obj.userData.switch
        obj=obj.parent
      }
      if(!visible)continue
      if(isSwitch)return {isSwitch}
      if(uid){
        const i=P.items.find(i=>i.id===uid)
        const moving=motions.filter(m=>m.parent===uid)
        action??=moving.find(m=>opened.has(m.id))?.id??moving[0]?.id
        return {uid,action,chair:view==='walk'&&['chair','stool'].includes(i?.type)?i:null}
      }
      break
    }
  }
  function pick(e){
    const target=hit(e)
    if(target?.isSwitch){callbacks.light?.(target.isSwitch);return}
    if(target?.chair){sit(target.chair);return}
    const action=target?.action
    if(action){
      stopped.clear()
      if(!opened.delete(action))opened.add(action)
      callbacks.openCount?.(opened.size)
    }
    if(view==='orbit')callbacks.select?.(target?.uid||null)
    redraw()
  }

  const pointers=new Map()
  let gesture=null
  function gap(){
    const [a,b]=[...pointers.values()]
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  function zoom(factor){
    if(view!=='orbit')return
    home=false
    dist=clamp(dist*factor,55,Math.max(P.w,P.d)*2.8)
    redraw()
  }
  on(canvas,'wheel',e=>{
    e.preventDefault();e.stopPropagation()
    if(P)zoom(Math.exp(clamp(e.deltaY*(e.deltaMode===0?.0012:.025),-.45,.45)))
  },{passive:false})
  on(canvas,'contextmenu',e=>e.preventDefault())
  on(canvas,'pointerdown',e=>{
    if(!P)return
    if(locked()){
      if(e.button===0)pick()
      if(e.button===2)callbacks.panel?.()
      return
    }
    canvas.focus({preventScroll:true})
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    gesture=pointers.size===1?{x:e.clientX,y:e.clientY,pan:e.button===2||e.shiftKey,moved:false}:{moved:true}
    canvas.style.cursor='grabbing'
  })
  on(canvas,'pointermove',e=>{
    if(locked())return
    hover=e
    const p=pointers.get(e.pointerId)
    if(!p||!gesture)return
    const dx=e.clientX-p.x,dy=e.clientY-p.y
    const spacing=pointers.size===2?gap():0
    p.x=e.clientX;p.y=e.clientY
    if(pointers.size>=2){
      if(spacing&&view==='orbit'){
        zoom(spacing/Math.max(1,gap()))
        const k=dist/host.clientHeight*.46
        target.x=clamp(target.x-dx*k*Math.cos(az),0,P.w)
        target.z=clamp(target.z+dx*k*Math.sin(az),0,P.d)
        target.y=clamp(target.y+dy*k,12,P.h)
      }
      return
    }
    if(!gesture.moved&&Math.hypot(p.x-gesture.x,p.y-gesture.y)<4)return
    gesture.moved=true
    const scale=3.1/Math.max(host.clientWidth,host.clientHeight*.65)
    if(view==='orbit'){
      home=false
      if(gesture.pan){
        target.x=clamp(target.x-dx*dist*scale*.28*Math.cos(az),0,P.w)
        target.z=clamp(target.z+dx*dist*scale*.28*Math.sin(az),0,P.d)
        target.y=clamp(target.y+dy*dist*scale*.28,12,P.h)
      }else{
        az-=dx*scale
        el=clamp(el+dy*scale,-.25,1.52)
      }
    }else{
      walkYaw+=dx*scale
      walkPitch=clamp(walkPitch-dy*scale,-1.34,1.34)
      gyroBase=null
    }
    redraw()
  })
  function end(e){
    if(!pointers.has(e.pointerId))return
    pointers.delete(e.pointerId)
    if(!pointers.size){
      if(gesture&&!gesture.moved&&!gesture.pan&&e.type==='pointerup'){
        pick(e)
      }
      canvas.style.cursor='grab'
      gesture=null
    }
  }
  on(canvas,'pointerup',end);on(canvas,'pointercancel',end);on(canvas,'lostpointercapture',end)
  function moveStick(e){
    if(!joystick.hasPointerCapture(e.pointerId))return
    const r=joystick.getBoundingClientRect()
    const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
    const mag=Math.max(26,Math.hypot(x,y))
    touchMove.x=x/mag;touchMove.y=y/mag
    stick.style.transform='translate('+touchMove.x*26+'px,'+touchMove.y*26+'px)'
    redraw()
  }
  on(joystick,'pointerdown',e=>{joystick.setPointerCapture(e.pointerId);moveStick(e)})
  on(joystick,'pointermove',moveStick)
  on(joystick,'lostpointercapture',clearMove)
  on(canvas,'pointerleave',()=>{hover=null})
  on(document,'mousemove',e=>{
    if(!locked()||view!=='walk'||transition)return
    // Discard cursor warps when the browser recentres after pointer lock.
    if(Math.abs(e.movementX)>innerWidth*.35||Math.abs(e.movementY)>innerHeight*.35)return
    walkYaw+=e.movementX*.0021
    walkPitch=clamp(walkPitch-e.movementY*.0021,-1.42,1.42)
    redraw()
  })
  on(window,'blur',release)
  on(document,'focusin',e=>{if(e.target.matches('input,textarea,select,dialog')||e.target.closest('dialog'))release()})
  on(window,'keydown',e=>{
    if(!P||!host.clientWidth||!host.clientHeight||document.querySelector('dialog[open]')||e.target.matches('input,textarea,select,[contenteditable]')||e.metaKey||e.ctrlKey||e.altKey)return
    const r=canvas.getBoundingClientRect()
    if(r.bottom<0||r.top>innerHeight)return
    if(e.code==='KeyE'&&(locked()||hover||view==='walk')){
      e.preventDefault()
      if(!e.repeat)pick(locked()?null:hover)
      return
    }
    if(view!=='walk')return
    if(e.code==='Space'&&seated&&e.target===canvas){e.preventDefault();sit();return}
    if(e.code==='KeyQ'&&opened.size){e.preventDefault();closeAll();return}
    if(e.code==='KeyP'||(locked()&&e.code==='Tab')){
      e.preventDefault()
      if(!e.repeat)callbacks.panel?.()
      return
    }
    if(!['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return
    e.preventDefault();keys.add(e.code);redraw()
  })
  on(window,'keyup',e=>keys.delete(e.code))
  const sensorQ=new T.Quaternion(),north=new T.Quaternion().setFromAxisAngle(new V(1,0,0),-PI/2)
  on(window,'deviceorientation',e=>{
    if(view!=='gyro'||e.alpha==null||pointers.size||!host.clientWidth)return
    sensorQ.setFromEuler(new T.Euler(e.beta*rad,e.alpha*rad,-e.gamma*rad,'YXZ')).multiply(north)
    direction.set(0,0,-1).applyQuaternion(sensorQ)
    const a=Math.atan2(direction.x,-direction.z),p=Math.asin(clamp(direction.y,-1,1))
    if(!gyroBase)gyroBase={a,p,yaw:walkYaw,pitch:walkPitch}
    walkYaw=gyroBase.yaw+a-gyroBase.a
    walkPitch=clamp(gyroBase.pitch+p-gyroBase.p,-1.39,1.39)
    redraw()
  })
  const observer=new ResizeObserver(resize);observer.observe(host);resize()
  function snapshot(){
    if(!P)return null
    perspective();gl.render(scene,camera)
    return canvas.toDataURL('image/jpeg',.84)
  }
  function projectShots(){
    if(!P)return []
    const keep={az,el,dist,home,view,target:target.clone(),walkYaw,walkPitch}
    view='orbit';home=true;startOrbit()
    const base={az,el,dist,target:target.clone()},out=[]
    try{
      for(const [da,de,f] of [[0,0,1.02],[.72,.065,1.05],[-.58,.035,1.045]]){
        az=base.az+da;el=base.el+de;dist=base.dist*f;target.copy(base.target);perspective();gl.render(scene,camera)
        out.push(canvas.toDataURL('image/jpeg',.8))
      }
    }catch{}
    az=keep.az;el=keep.el;dist=keep.dist;home=keep.home;view=keep.view;target.copy(keep.target);walkYaw=keep.walkYaw;walkPitch=keep.walkPitch
    perspective();redraw()
    return out
  }
  function destroy(){
    release();dead=true;cancelAnimationFrame(raf);controls.abort();observer.disconnect()
    geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())
    sun.shadow.dispose();gl.dispose();gl.forceContextLoss();canvas.remove();joystick.remove()
  }
  on(canvas,'webglcontextlost',e=>{e.preventDefault();if(!dead)callbacks.failure?.({code:'lost'})})
  return { update, resize, reset, mode, sit, snapshot, projectShots, destroy, closeAll, capture, release,quality, zoom, get lite(){return lite},
    justReleased:()=>performance.now()-releaseTime<300 }
}
