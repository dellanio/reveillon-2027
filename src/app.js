import {midnight,remaining,timeAt} from './sim/sim.ts'
import {createScene} from './scene.js'
import {createRandom} from './sim/random.ts'
import {shells} from './fire/shells.mjs'
import {palette} from './fire/program.mjs'
import {portrait} from './fire/portrait.mjs'
import {unlock,cue} from './audio.js'
import {lettering,words} from './letters.js'
const $=id=>document.getElementById(id),now=()=>Date.now()/1000
const types={surprise:'Surpresa',chrysanthemum:'Crisântemo',willow:'Salgueiro',peony:'Peônia',palm:'Palmeira',crossette:'Cruzeta',ring:'Anel',heart:'Coração',strobe:'Cintilante',ball:'Esfera'}
let mode,start,shots=[],lastTick=11,selected='surprise',random=createRandom(17),scene,prior=-Infinity,auto=-1
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const keys=Object.keys(types).slice(1)
function add(burst,x,y,key='surprise',radius=1,idx=-1,climb=1.38){
 if(key==='surprise')key=keys[Math.floor(random()*keys.length)]
 const colors=key==='heart'?palette[5]:palette[idx<0?Math.floor(random()*palette.length):idx]
 shots.push({intro:mode==='home',burst,x,y,shell:shells[key],radius,colors,seed:Math.floor(random()*60000),climb})
}
function choreograph(){
 random=createRandom(2027)
 const beats=[
 [0,.5,.195,'chrysanthemum',1.18,6],[.65,.22,.26,'peony',.9,0],[1.13,.78,.24,'ring',.86,4],
 [2.4,.41,.19,'willow',1.04],[3,.68,.27,'palm',1.17],[3.7,.14,.2,'crossette',.72,3],
 [4.65,.55,.21,'heart',1.12],[5.6,.26,.26,'ring',.81,1],[5.92,.76,.27,'ring',.81,1],
 [6.8,.49,.18,'chrysanthemum',1.12,5],[7.55,.18,.24,'willow',.9],[7.85,.82,.24,'willow',.9],
 [9.4,.5,.26,'strobe',.9],[11.2,.11,.3,'peony',.63,6],[12.4,.88,.26,'peony',.6,6],
 [14.1,.16,.16,'crossette',.62,4],[14.6,.84,.16,'crossette',.62,5],[16.8,.075,.35,'palm',.75],
 [17.3,.852,.35,'palm',.7],[19,.17,.22,'heart',.69],[19,.83,.22,'heart',.69],
 [20.6,.07,.26,'willow',.81],[20.6,.93,.26,'willow',.81],[21.45,.23,.13,'peony',.69,1],
 [21.7,.77,.13,'peony',.69,5],[22.6,.4,.14,'chrysanthemum',.77,6],[22.85,.6,.14,'chrysanthemum',.77,6],
 [23.33,.5,.153,'willow',1.22]]
 beats.forEach((b,i)=>{if(!reduced||i%2===0)add(...b)})
}
function ui(){
 $('title').hidden=$('actions').hidden=mode!=='home'
 $('live').hidden=now()>=midnight
 $('home').hidden=mode==='home';$('again').hidden=mode!=='free';$('foot').hidden=false;$('tip').hidden=mode!=='home'
 $('clock').hidden=true
}
function enter(next){
 releaseScreen();if(next==='live'||next==='play')keepScreen();mode=next;start=next==='live'?midnight:now()+(next==='play'?3:0);prior=-Infinity;auto=-1;shots=[];lastTick=11;ui();scene.nav.preset('geral',true);document.body.classList.remove('exploring')
 if(next==='home'){
 if(!reduced){add(-1,.175,.22,'chrysanthemum',.84,6);add(-.64,.802,.19,'peony',.7,4)}
 }else choreograph()
}
function interact(){
 document.body.classList.add('exploring')
 $('tip').hidden=true;unlock()
}
function launch(x,y){
 const button=x===undefined
 const t=timeAt(now(),start)
 if(!button&&t-prior<.19)return
 prior=t;interact()
 add(t+1.04,x,y,selected,.78+random()*.35,-1,1.04)
 const s=shots.at(-1)
 s.intro=false;s.manual=true
 if(button){
   const top=Math.max($('actions').getBoundingClientRect().bottom,$('sound').getBoundingClientRect().bottom)
   Object.assign(s,scene.buttonTarget(s,shots,top+6))
 }else{
   s.at=scene.aim(x,y)
   s.size=s.radius*(innerWidth<innerHeight?1.7:1)
 }
 if(shots.filter(f=>f.manual).length>15)shots.splice(shots.findIndex(f=>f.manual),1)
}
for(const [k,name] of Object.entries(types)){
 const el=document.createElement('button')
 el.innerHTML=portrait(k==='surprise'?null:k)+name
 el.setAttribute('aria-pressed',k===selected);el.onclick=()=>{
 selected=k;for(const b of $('list').children)b.setAttribute('aria-pressed',b===el)
 el.scrollIntoView({block:'nearest',inline:'nearest'});launch()
 }
 $('list').append(el)
}
$('go').onclick=$('again').onclick=()=>{unlock();enter('play')}
$('home').onclick=()=>enter('home')
$('live').onclick=()=>{unlock();enter(now()>=midnight?'play':'live')}
addEventListener('keydown',e=>{if(e.key==='Escape')enter('home');if(e.code==='Space'&&e.target===document.body)launch()})
function frame(){
 const t=timeAt(now(),start)
 if(mode==='home'){
 if(!reduced&&t>auto+2.85&&!document.body.classList.contains('exploring')){auto=t;add(t+1.4,random()<.5?.175:.79,.16+random()*.13,random()>.46?'willow':'chrysanthemum',.74,random()>.5?6:1)}
 if(now()>=midnight)$('live').hidden=true
 }else if(mode!=='free'){
 if(t<0){
 const n=Math.ceil(-t)
 $('clock').hidden=false
 $('digits').textContent=remaining(n)
 $('label').textContent=mode==='live'?'Até a meia-noite · Recife':''
 if(n<=10&&n!==lastTick){lastTick=n;cue(.5,'tick')}
 }else $('clock').hidden=true
 if(t>=25.5){mode='free';releaseScreen();ui();$('tip').hidden=document.body.classList.contains('exploring')}
 }
 shots=shots.filter(s=>t-s.burst<12)
 for(const s of shots){
 const a=t-s.burst
 if(mode==='home'&&!s.manual)continue
 if(!s.up&&a>=-s.climb){s.up=true;if(a+s.climb<.55)cue(s.x,'up')}
 if(!s.sounded&&a>=0){s.sounded=true;if(a<.65)cue(s.x,'boom',.8+(s.seed%57)/100)}
 }
 scene.render(shots,t)
 words(mode==='home'?-1:t,mode==='free')
 if(mode==='live'&&t< -12&&!shots.some(s=>s.manual)&&!document.body.classList.contains('exploring'))setTimeout(()=>requestAnimationFrame(frame),120);else requestAnimationFrame(frame)
}
$('toggle').onclick=()=>{
 const hide=$('foot').classList.toggle('fold')
 $('toggle').setAttribute('aria-expanded',!hide)
 $('toggle').title=hide?'Mostrar controles':'Ocultar controles'
 $('toggle').setAttribute('aria-label',$('toggle').title)
}
async function boot(){
 scene=await createScene($('view'))
 await Promise.all(['Script','Classic','Sans'].map(f=>document.fonts.load('36px '+f)))
 lettering();addEventListener('resize',()=>{scene.resize();lettering()})
 scene.nav.attach(launch,interact)
 enter('home')
 const view=new URLSearchParams(location.search).get('vista')
 if(view&&view!=='geral'&&[...document.querySelectorAll('[data-preset]')].some(el=>el.dataset.preset===view)){
   scene.nav.preset(view,true)
   document.body.classList.add('exploring')
   $('tip').hidden=true
   shots=[]
 }
 frame();$('status').hidden=true
}
boot().catch(e=>{console.error(e);$('status').textContent='Não foi possível iniciar. Abra o arquivo no Chrome ou Safari com WebGL 2 ativado.'})
let screenLock=null
async function keepScreen(){
 try{
 if(document.visibilityState==='visible'&&navigator.wakeLock){
 const lock=await navigator.wakeLock.request('screen')
 if(mode==='play'||mode==='live')screenLock=lock;else lock.release()
 }
 }catch{}
}
function releaseScreen(){if(screenLock){screenLock.release().catch(()=>{});screenLock=null}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(mode==='live'||mode==='play'))keepScreen()})
