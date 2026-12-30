import * as T from 'three'
const clamp=T.MathUtils.clamp
export const angles={galpoes:[-.767,-.199,1.015,308,-460],artesanato:[.933,-.241,1.02,218,-900],arrecifes:[.31,-.288,.915,312,202],geral:[0,0,1],praca:[-.018,-.092,1.98],torre:[.524,-.034,1.27],mar:[-1.04,-.09,1.02],ceu:[0,.31,1]}
export function navigation(cam,canvas) {
 let zoom=1,yaw=0,pitch=0,rise=0,offset=0,next=null,prev=0,focus='geral'
 function update(){
   const w=innerWidth,h=innerHeight,ratio=w/h
   const f=Math.min(w*.903,h*1.72)*zoom
   cam.fov=2*Math.atan(h/(2*f))*180/Math.PI
   cam.aspect=ratio
   const travel=clamp((zoom-1)*128,-80,300)
   const arm=travel-170
   cam.rotation.set(pitch,-yaw,0,'YXZ')
   cam.position.set(arm*Math.sin(yaw),rise+Math.min(62,travel*.22)+Math.sin(pitch)*55,offset-170-arm*Math.cos(yaw))
   cam.updateProjectionMatrix()
   cam.projectionMatrix.elements[9]=(ratio<1?.03:-.075)/zoom
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
   cam.updateMatrixWorld()
 }
 function announce(name){
   focus=name
   document.querySelectorAll('[data-preset]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.preset===name))
 }
 function preset(name,instant=false){
   const [a,b,s,height=0,forward=0]=angles[name]
   next=[yaw+Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw)),b,name==='torre'&&innerWidth<innerHeight?1.66:s,height,forward]
   announce(name)
   const tab=document.querySelector?.('[data-preset="'+name+'"]')
   if(tab)tab.scrollIntoView({block:'nearest',inline:'center',behavior:instant||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
   if(instant||matchMedia('(prefers-reduced-motion: reduce)').matches){[yaw,pitch,zoom,rise,offset]=next;next=null;update()}
 }
 function tick(){
   const t=performance.now(),dt=Math.min(.08,(t-prev)/1000);prev=t
   if(!next)return
   const mix=1-Math.exp(-dt*8)
   yaw+=(next[0]-yaw)*mix;pitch+=(next[1]-pitch)*mix;zoom+=(next[2]-zoom)*mix
   rise+=(next[3]-rise)*mix;offset+=(next[4]-offset)*mix
   if(Math.hypot(next[0]-yaw,next[1]-pitch,next[2]-zoom)<.0003){[yaw,pitch,zoom,rise,offset]=next;next=null}
   update()
 }
 function ray(x,y){
   return new T.Vector3(x*2-1,1-y*2,.5).unproject(cam).sub(cam.position).normalize()
 }
 function move(dx,dy,factor=1,x=.5,y=.5){
   next=null;announce('')
   const old=ray(x,y),f=cam.projectionMatrix.elements[5]*innerHeight*.5
   zoom=clamp(zoom*factor,.72,4.8)
   update()
   const fresh=ray(x,y)
   yaw+=Math.atan2(old.x,-old.z)-Math.atan2(fresh.x,-fresh.z)-dx/f
   pitch=clamp(pitch+Math.asin(old.y)-Math.asin(fresh.y)+dy/f,-.85,1.22)
   update()
 }
 function attach(launch,interact){
   const pointers=new Map()
   let old=null,pan=false,travelled=0,last=0
   const center=()=>{
     const [a,b]=[...pointers.values()]
     return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))}:{...a,d:1}
   }
   canvas.addEventListener('contextmenu',e=>e.preventDefault())
   canvas.addEventListener('pointerdown',e=>{
     e.preventDefault();interact()
     canvas.setPointerCapture(e.pointerId)
     pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
     old=center();travelled=0
     pan=pointers.size>1||e.button===2||e.shiftKey
     if(!pan){launch(old.x/innerWidth,old.y/innerHeight);last=performance.now()}else last=0
   })
   canvas.addEventListener('pointermove',e=>{
     if(!pointers.has(e.pointerId))return
     pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
     const pt=center(),dx=pt.x-old.x,dy=pt.y-old.y
     if(pan)move(dx,dy,pt.d/old.d,pt.x/innerWidth,pt.y/innerHeight)
     travelled+=Math.hypot(dx,dy)+Math.abs(pt.d-old.d)*.5
     if(travelled>16&&performance.now()-last>210){
       launch(pt.x/innerWidth,pt.y/innerHeight);last=performance.now();travelled=0
     }
     old=pt
   })
   for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{
     if(!pointers.delete(e.pointerId))return
     old=pointers.size?center():null;travelled=0
   })
   canvas.addEventListener('wheel',e=>{
     e.preventDefault();interact()
     move(0,0,Math.exp(-clamp(e.deltaY,-300,300)*.0016),e.clientX/innerWidth,e.clientY/innerHeight)
   },{passive:false})
   addEventListener('keydown',e=>{
     const action={ArrowLeft:[65,0],ArrowRight:[-65,0],ArrowUp:[0,52],ArrowDown:[0,-52],'+':[0,0,1.15],'=':[0,0,1.15],'-':[0,0,.86]}[e.key]
     if(action){e.preventDefault();interact();move(...action)}
     if(e.key==='0')preset('geral')
   })
   document.querySelectorAll('[data-preset]').forEach(el=>el.onclick=()=>{interact();preset(el.dataset.preset)})
 }
 update();announce(focus)
 return {update,tick,preset,ray,attach}
}
