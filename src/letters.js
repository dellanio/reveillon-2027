import {createRandom} from './sim/random.ts'
const canvas=document.getElementById('ink'),c=canvas.getContext('2d')
let parts=[],w,h,d
const clamp=x=>Math.max(0,Math.min(1,x))
export function lettering(){
 w=innerWidth;h=innerHeight;d=Math.min(devicePixelRatio,2)
 canvas.width=w*d;canvas.height=h*d;c.scale(d,d)
 const rand=createRandom(2027)
 parts=['Feliz 2027','De Dellanio e Família'].map((str,i)=>{
 const surface=document.createElement('canvas'),g=surface.getContext('2d')
 const mobile=w<h,limit=Math.min(w*(mobile?(i?.86:.84):(i?.48:.52)),h*(i?.85:1.02))
 g.font='120px Script'
 const fs=limit/g.measureText(str).width*120
 const width=Math.ceil(limit+fs*.44),height=Math.ceil(fs*1.7)
 surface.width=width*d;surface.height=height*d
 g.scale(d,d);g.font=fs+'px Script';g.textAlign='center';g.fillStyle=i?'#fff9e2':'#ffde89'
 g.fillText(str,width/2,height*.71)
 const dots=[],pixels=g.getImageData(0,0,surface.width,surface.height).data
 for(let k=3;k<pixels.length;k+=4)if(pixels[k]>80&&rand()<.57/d){
 const x=((k-3)/4%surface.width)/d,y=Math.floor((k-3)/4/surface.width)/d
 dots.push({x,y,u:x/width,seed:rand()*6.28,j:rand(),v:rand()})
 }
 const picks=Array.from({length:Math.min(dots.length,i?1500:2600)},()=>dots[Math.floor(rand()*dots.length)])
 return {surface,width,height,picks,x:(w-width)/2,y:h*(mobile?(i?.35:.232):(i?.349:.161))-height*.505}
 })
}
export function words(time,free){
 c.clearRect(0,0,w,h)
 parts.forEach(({surface,width,height,picks,x,y},i)=>{
 const age=time-(i?15:9.5)
 if(age<0)return
 const progress=clamp(age/(i?3.5:3)),fade=free?Math.max(0,1-(time-26)/2):1
 if(!fade)return
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter'
 c.save();c.beginPath();c.rect(0,0,width*progress,height);c.clip()
 c.shadowBlur=12*d;c.shadowColor=i?'#c1dcff':'#ffa82e';c.globalAlpha=.95*fade
 c.drawImage(surface,0,0,width,height)
 c.restore()
 for(const p of picks){
 const m=clamp((progress-p.u)*5+.22)
 if(!m)continue
 const f=(1-m)**2,px=p.x+Math.cos(p.seed)*f*height*.7,py=p.y+Math.sin(p.seed)*f*height*.68
 const flick=(1+Math.cos(p.seed+age*(3+4*p.j)))*.5
 c.globalAlpha=fade*m*(.15+.78*flick)
 c.fillStyle=p.v>.3?'#fff9df':'#ffc65a'
 const r=.42+p.j*.86+f
 c.fillRect(px,py,r,r)
 if(p.j>.968&&flick>.72){
 const l=(flick-.72)*22
 c.fillRect(px-l,py,l*2,.85);c.fillRect(px,py-l,.85,l*2)
 }
 }
 c.restore()
 })
}
