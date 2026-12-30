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
