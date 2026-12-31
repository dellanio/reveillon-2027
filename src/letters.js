import {createRandom} from './sim/random.ts'
const canvas=document.getElementById('ink'),c=canvas.getContext('2d')
let parts=[],w,h,d
const clamp=x=>Math.max(0,Math.min(1,x))

export function lettering(){
 w=innerWidth;h=innerHeight;d=Math.min(devicePixelRatio,2)
 canvas.width=w*d;canvas.height=h*d;c.scale(d,d)
 const rand=createRandom(2027),mobile=w<h
 // Keep the names together and let the introductory line lead the signature.
 const lines=[
  {text:'Feliz 2027',font:'Script',start:9.5,duration:3,center:mobile?.205:.137,limit:Math.min(w*(mobile?.84:.52),h*.89),count:2600},
  {text:'São os votos de',font:'Classic',start:15,duration:1.25,center:mobile?.302:.263,limit:Math.min(w*(mobile?.36:.21),h*.31),count:0},
  {text:'Dellanio, Pricila e Lavínia',font:'Script',start:16.25,duration:2.95,center:mobile?.377:.367,limit:Math.min(w*(mobile?.88:.57),h*.99),count:1450}
 ]
 parts=lines.map(({text,font,start,duration,center,limit,count},i)=>{
  const surface=document.createElement('canvas'),g=surface.getContext('2d')
  g.font='120px '+font
  const fs=limit/g.measureText(text).width*120
  const width=Math.ceil(limit+fs*.44),height=Math.ceil(fs*1.7)
  surface.width=width*d;surface.height=height*d
  g.scale(d,d);g.font=fs+'px '+font;g.textAlign='center';g.fillStyle=i?'#fff9e2':'#ffde89'
  const bounds=g.measureText(text)
  g.fillText(text,width/2,(height+bounds.actualBoundingBoxAscent-bounds.actualBoundingBoxDescent)/2)
  const dots=[]
  if(count){
   const pixels=g.getImageData(0,0,surface.width,surface.height).data
   for(let k=3;k<pixels.length;k+=4)if(pixels[k]>80&&rand()<.57/d){
    const x=((k-3)/4%surface.width)/d,y=Math.floor((k-3)/4/surface.width)/d
    dots.push({x,y,u:x/width,seed:rand()*6.28,j:rand(),v:rand()})
   }
  }
  const picks=Array.from({length:Math.min(dots.length,count)},()=>dots[Math.floor(rand()*dots.length)])
  return {surface,width,height,picks,start,duration,x:(w-width)/2,y:h*center-height/2}
 })
}
export function words(time,free){
 c.clearRect(0,0,w,h)
 const fade=free?clamp(1-(time-26)/2):1
 if(!fade||time<parts[0].start)return
 parts.forEach(({surface,width,height,picks,x,y,start,duration},i)=>{
  const age=time-start
  if(age<0)return
  const progress=clamp(age/duration)
  c.save();c.translate(x,y)
  // Shade only behind the lettering, even where the soft edges of two lines meet.
  c.save();c.globalCompositeOperation='destination-over'
  c.translate(width/2,height/2);c.scale(width*.8,height*.78)
  const shade=c.createRadialGradient(0,0,0,0,0,1)
  shade.addColorStop(0,'#03091bc4');shade.addColorStop(.49,'#03091b87');shade.addColorStop(1,'#03091b00')
  c.fillStyle=shade;c.globalAlpha=fade*clamp(age*2);c.fillRect(-1,-1,2,2)
  c.restore()
  c.save();c.beginPath();c.rect(0,0,width*progress,height);c.clip()
  c.globalAlpha=fade
  c.shadowBlur=5*d;c.shadowColor='#020717';c.drawImage(surface,0,0,width,height)
  c.shadowBlur=(i===1?3:12)*d;c.shadowColor=i?'#c1dcff':'#ffa82e'
  c.drawImage(surface,0,0,width,height)
  c.restore()
  c.globalCompositeOperation='lighter'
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
