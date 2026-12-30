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
import {PerspectiveCamera} from 'three'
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
  for(const view of ['torre','praca','mar','ceu']){nav.preset(view,true);assert.ok(nav.ray(.5,.5).length()>.99)}
 }finally{for(const k in old)if(old[k]===undefined)delete globalThis[k];else globalThis[k]=old[k]}
})
