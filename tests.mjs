import test from 'node:test'
import assert from 'node:assert/strict'
import {timeAt,midnight,remaining} from './src/sim/sim.ts'
import {createRandom} from './src/sim/random.ts'
import {shells} from './src/fire/shells.mjs'
test('Virada do Recife e relógio absoluto',()=>{
 assert.equal(new Date(midnight*1000).toISOString(),'2027-01-01T03:00:00.000Z')
 assert.equal(timeAt(midnight,midnight),0)
 assert.equal(timeAt(midnight+19,midnight),19)
 assert.equal(remaining(10),'10')
 assert.equal(remaining(7200+120+17),'02:02:17')
})
test('Coreografia reproduzível',()=>{
 const a=createRandom(2027),b=createRandom(2027)
 for(let j=0;j<100;j++)assert.equal(a(),b())
})
test('Partículas válidas em todos os formatos',()=>{
 for(const shell of Object.values(shells))for(const part of shell.parts){
 const list=part.arrows();assert.ok(list.length>0)
 assert.ok(list.every(p=>p.length>=3&&p.every(Number.isFinite)))
 }
})
import {PerspectiveCamera,Scene,Box3} from 'three'
import {navigation} from './src/navigation.js'
test('O gesto de pinça altera o campo de visão e permite disparar ao mover a câmera',()=>{
 const handlers={}
 const canvas={addEventListener:(name,fn)=>handlers[name]=fn,setPointerCapture(){}}
 const old={}
 const mocks={innerWidth:390,innerHeight:844,document:{querySelectorAll:()=>[]},addEventListener(){},matchMedia:()=>({matches:true})}
 for(const key in mocks){old[key]=globalThis[key];globalThis[key]=mocks[key]}
 try{
  let launches=0
  const cam=new PerspectiveCamera(),nav=navigation(cam,canvas)
  const event=(id,x)=>({pointerId:id,clientX:x,clientY:422,preventDefault(){}})
  nav.attach(()=>launches++,()=>{})
  const fov=cam.fov
  handlers.pointerdown(event(1,145))
  handlers.pointerdown(event(2,245))
  handlers.pointermove(event(1,95))
  handlers.pointermove(event(2,295))
  assert.ok(cam.fov<fov)
  assert.ok(launches>0)
  const dir=nav.ray(.5,.5)
  handlers.pointermove(event(1,140))
  handlers.pointermove(event(2,340))
  assert.ok(dir.distanceTo(nav.ray(.5,.5))>.02)
  handlers.pointerup(event(2,340))
  handlers.pointercancel(event(1,140))
  nav.preset('geral',true)
  assert.equal(cam.fov,fov)
  assert.ok(cam.position.length()<1e-9)
  for(const view of ['torre','praca','galpoes','artesanato','arrecifes','mar','ceu']){nav.preset(view,true);assert.ok(nav.ray(.5,.5).length()>.99)}
 }finally{for(const k in old)if(old[k]===undefined)delete globalThis[k];else globalThis[k]=old[k]}
})
import {buildPort,warehouses,finish} from './src/port.js'
import {surfaceMap} from './src/render/finishes.js'

test('Orla do Recife, com três galpões à esquerda e o quebra-mar contínuo sob a torre',()=>{
 const world=new Scene()
 buildPort(world,{})
 const left=warehouses.filter(([,r])=>r<0)
 assert.equal(left.length,3)
 const bounds=name=>new Box3().setFromObject(world.getObjectByName(name))
 const spans=left.map(spec=>bounds(spec[4])).sort((a,b)=>a.min.x-b.min.x)
 assert.ok(spans[2].max.x<0 && bounds('craft').min.x>0)
 for(let i=1;i<spans.length;i++)assert.ok(spans[i-1].max.x<spans[i].min.x)
 const reefs=world.children.filter(o=>o.name.startsWith('Arrecifes '))
 assert.ok(reefs.length>2)
 let edge=-Infinity
 for(const obj of reefs){
   const p=obj.geometry.attributes.position,kind=obj.geometry.attributes.kind
   let min=Infinity,max=-Infinity
   for(let i=0;i<p.count;i++)if(kind.getX(i)===finish.terrazzo){
     min=Math.min(min,p.getX(i));max=Math.max(max,p.getX(i))
   }
   if(Number.isFinite(edge))assert.equal(min,edge)
   else assert.ok(min<spans[0].min.x)
   edge=max
 }
 assert.ok(edge>bounds('craft').max.x)
 const promenade=bounds('Arrecifes 0')
 assert.ok(promenade.min.z< -840 && promenade.max.z> -840 && promenade.max.x>392)
 for(const obj of world.children){
   assert.ok(Number.isFinite(obj.geometry.boundingSphere.radius))
   assert.equal(obj.geometry.attributes.kind.count,obj.geometry.attributes.position.count)
   obj.geometry.dispose()
 }
 world.children[0].material.dispose()
})
test('Mapa de superfície com normais, rugosidade e altura reproduzíveis',()=>{
 const a=surfaceMap(),b=surfaceMap()
 const {data,width,height}=a.image
 assert.deepEqual(data,b.image.data)
 assert.equal(data.length,width*height*4)
 for(let channel=0;channel<4;channel++){
   const levels=new Set()
   for(let i=channel;i<data.length;i+=4)levels.add(data[i])
   assert.ok(levels.size>32)
 }
 a.dispose();b.dispose()
})

import {readFileSync} from 'node:fs'
test('Prévia do WhatsApp disponível antes de o cartão executar JavaScript',()=>{
 const title='Feliz 2027'
 const url='https://dellanio.github.io/reveillon-2027/'
 const html=readFileSync('docs/index.html','utf8')
 const head=html.match(/<head>([\s\S]*?)<\/head>/)?.[1]
 assert.ok(head && Buffer.byteLength(html.slice(0,html.indexOf('</head>')+7))<300000)
 const tags=Object.fromEntries([...head.matchAll(/<meta property="(og:[^"]+)" content="([^"]+)"/g)].map(m=>[m[1],m[2]]))
 assert.ok(head.includes('<title>'+title+'</title>'))
 assert.equal(tags['og:title'],title)
 assert.equal(tags['og:url'],url)
 assert.ok(tags['og:description']?.trim())
 assert.equal(tags['og:image'],url+'feliz-2027.jpg?v=2')
 assert.doesNotMatch(head,/Dellanio e Família/i)
 assert.equal(tags['og:image:type'],'image/jpeg')
 const picture=readFileSync('docs/feliz-2027.jpg')
 assert.equal(picture.readUInt16BE(0),0xffd8)
 assert.ok(picture.length<600000)
 assert.deepEqual(picture,readFileSync('feliz-2027.jpg'))
})

import {Vector3} from 'three'
import {buttonTargets} from './src/fire/placement.js'
import {flown} from './src/fire/flight.mjs'

test('Disparos dos botões variam de faixa e cabem na tela com giro e zoom',()=>{
 const formats=Object.values(shells).filter(s=>s.key!=='mine')
 const lanes=new Set()
 for(const [w,h,zoom,pitch,yaw,high] of [
   [390,844,1,0,0,false],[320,568,1.6,.2,Math.PI/2,false],
   [1366,768,1,0,0,false],[844,390,.72,.07,-1,false],
   [390,844,4.8,.35,Math.PI,false],[1280,720,1,-.29,.31,true]
 ]){
  const focal=Math.min(w*.903,h*1.72)*zoom
  const cam=new PerspectiveCamera(2*Math.atan(h/(2*focal))*180/Math.PI,w/h,1,18000)
  cam.rotation.set(pitch,-yaw,0,'YXZ')
  cam.position.set(20,high?302:0,-120)
  cam.projectionMatrix.elements[9]=(w<h?.03:-.075)/zoom
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  cam.updateMatrixWorld()
  const target=buttonTargets(createRandom(w+zoom)),shots=[],top=68
  let last=-1
  const heights=new Set(),slants=new Set()
  for(let i=0;i<90;i++){
   const s={burst:i*.42,shell:formats[i%formats.length]}
   Object.assign(s,target(cam,s,shots,w,h,top))
   shots.push(s)
   const lane=Math.floor(3*s.x)
   assert.notEqual(lane,last)
   last=lane
   lanes.add(lane)
   if(i%3===2){assert.equal(lanes.size,3);lanes.clear()}
   const p=new Vector3(...s.at).project(cam)
   assert.ok(Math.abs((p.x+1)/2-s.x)<1e-6 && Math.abs((1-p.y)/2-s.y)<1e-6)
   assert.ok(p.z<1&&p.z> -1)
   assert.equal(s.near,high)
   const depth=-new Vector3(...s.at).applyMatrix4(cam.matrixWorldInverse).z
   const radius=focal*s.size*Math.max(...s.shell.parts.map(a=>flown(a.speed,a.carry,a.life)))/depth
   assert.ok(radius>0 && radius<Math.min(s.x,1-s.x)*w)
   assert.ok(s.y*h-radius>=top && s.y*h+radius<h*.62)
   heights.add(Math.round(s.y*h))
   slants.add(Math.sign(new Vector3(...s.ground).sub(new Vector3(...s.at)).dot(new Vector3().setFromMatrixColumn(cam.matrixWorld,0))))
   if(s.shell.key==='heart'||s.shell.key==='ring'){
    const normal=new Vector3(0,0,1).applyMatrix3(s.facing)
    assert.ok(normal.dot(cam.getWorldDirection(new Vector3()))< -.999)
   }
  }
  assert.ok(heights.size>6)
  assert.equal(slants.size,2)
 }
})
