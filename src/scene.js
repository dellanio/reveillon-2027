import {buttonTargets} from './fire/placement.js'
import {createRandom} from './sim/random.ts'
import {surfaceMap,bakeSun} from './render/finishes.js'
import {atmosphere} from './render/atmosphere.js'
import {createRenderer,fitToWindow} from './render/renderer.ts'
import * as T from 'three'
import {Show} from './fire/show.mjs'
import {harbour} from './harbour.js'
import {navigation} from './navigation.js'
const noise=`
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
`
const skyShader=noise+`
uniform sampler2D fx;
uniform vec2 res;
uniform mat4 unproject;
uniform float tm;
uniform vec3 flash[4],origin[4];
void main(){
 vec2 uv=gl_FragCoord.xy/res;
 vec4 a=unproject*vec4(uv*2.-1.,.5,1.);
 vec3 dir=normalize(a.xyz);
 vec2 st=vec2(atan(dir.x,-dir.z),asin(dir.y));
 float h=max(dir.y,0.);
 vec3 sky=mix(vec3(.012,.034,.089),vec3(.12,.161,.297),exp(-h*9.));
 vec2 p=st*vec2(4.,18.)+tm*.009;
 sky+=vec3(.074,.058,.075)*n(p)*n(p*3.)*exp(-h*6.);
 vec2 grid=st*138.;
 float s=hash(floor(grid));
 sky+=smoothstep(.79,1.,s)*(.65+.33*sin(s*510.+tm*1.5))*exp(-length(fract(grid)-.5)*16.);
 float moon=length(dir-normalize(vec3(-.83,.31,-.39)));
 sky+=vec3(1.,.9,.74)*(.21*exp(-moon*14.)+1.-smoothstep(.025,.026,moon));
 float horizon=exp(-abs(dir.y+.037)*1100.);
 sky+=horizon*vec3(.93,.56,.22)*smoothstep(.3,.88,n(vec2(st.x*1300.,1.)));
 vec3 fire=texture2D(fx,uv).rgb*1.9+textureLod(fx,uv,2.).rgb*1.5+textureLod(fx,uv,4.).rgb*1.15;
 sky+=1.-exp(-fire)+.38*min(fire,vec3(2.));
 for(int i=0;i<4;i++){
 float rad=length(dir-normalize(origin[i]-cameraPosition));
 float haze=n(p*3.+tm*.08)*.56+n(p*7.-tm*.1)*.3+n(p*14.+tm*.14)*.14;
 sky+=flash[i]*(.24*exp(-rad*8.)+.85*exp(-rad*60.)+.24*haze*exp(-rad*9.));
 }
 gl_FragColor=vec4(sky,1.);
}`
const waves=noise+`
uniform float tm;
uniform sampler2D mirror,surface;
uniform vec2 res;
uniform vec3 flash[4],origin[4];
varying vec3 wp;
void main(){
 vec2 uv=gl_FragCoord.xy/res;
 vec3 eye=normalize(cameraPosition-wp);
 vec2 p=wp.xz;
 float a=n(p*vec2(.038,.11)+vec2(tm*.53,tm*.72));
 float b=n(p*vec2(.075,.19)-vec2(tm*.41,tm*.92));
 float c=n(p*vec2(.19,.26)+tm*.81);
 float wave=a+b-1.;
 vec2 smear=vec2(wave*.022,(a-b)*.13+(c-.5)*.033);
 vec2 ref=clamp(vec2(uv.x,1.-uv.y)+smear,vec2(.002),vec2(.998));
 vec3 light=texture2D(mirror,ref).rgb*.55;
 light+=texture2D(mirror,ref+vec2(.001,.018)).rgb*.23;
 light+=texture2D(mirror,ref-vec2(.001,.018)).rgb*.22;
 vec4 detail=texture2D(surface,p*.006+tm*vec2(.003,-.002));
 vec3 waterN=normalize(vec3((detail.r-.5)*.23,1.,(detail.g-.5)*.23));
 float fresnel=pow(1.-clamp(abs(dot(eye,waterN)),0.,1.),3.);
 vec3 col=vec3(.008,.035,.075)+vec3(.02,.05,.093)*(wave+.3);
 col+=light*(.16+.73*fresnel+.43*c)*smoothstep(.01,.26,length(light));
 for(int i=0;i<4;i++){
 vec3 towards=normalize(origin[i]-wp);
 float l=pow(max(0.,dot(reflect(-eye,vec3(0,1,0)),towards)),18.);
 col+=flash[i]*l*(.12+.39*a*c);
 }
// Shoaling on the seaward apron. Refract the eye ray to a shallow seabed
 // and project the moving pattern along the light direction onto that receiver.
 float shore=p.y+744.+wave*11.+sin(p.x*.07)*3.;
 if(shore> -36.&&shore<115.&&abs(p.x)<3725.){
   float depth=clamp(4.+shore*.118,1.4,17.);
   vec3 trans=refract(-eye,waterN,.749);
   vec2 bed=p+trans.xz*depth/max(.15,-trans.y);
   vec2 projected=bed+vec2(-.46,.62)*depth/.76;
   float ridge=abs(sin(projected.x*.32+tm+2.*b)+sin(projected.y*.23+tm*.7+a));
   float caustic=exp(-ridge*10.)*exp(-depth*.11);
   float alpha=(1.-fresnel)*smoothstep(-34.,-6.,shore)*(1.-smoothstep(62.,114.,shore));
   col+=alpha*(vec3(.012,.116,.104)+caustic*vec3(.06,.20,.16));
   float surf=abs(shore-6.-sin(tm*1.5+p.x*.015)*6.);
   col+=vec3(.68,.8,.94)*exp(-surf*.072)*smoothstep(.2,.79,c*.68+.26*a+.27*b)*.77;
 }
 gl_FragColor=vec4(col,1.);
}`
export async function createScene(canvas){
 const r=createRenderer(canvas)
 const photo=await new T.TextureLoader().loadAsync(SCENE)
 photo.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy())
 const hdr=!!r.extensions.get('EXT_color_buffer_float')
 const target=new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:false})
 const reflection=new T.WebGLRenderTarget(1,1)
 const cam=new T.PerspectiveCamera(50,1,1,18000),virtual=cam.clone()
 const nav=navigation(cam,canvas)
 const shared=Object.fromEntries('tail heat randomness glitter crackle drag gravity trails'.split(' ').map(k=>[k,{value:1}]))
 Object.assign(shared,{base:{value:-170},wind:{value:new T.Vector3(3,0,1)},tall:{value:1},shutter:{value:.012}})
 const detail={segments:19,specks:9}
 const show=new Show(shared,detail),nearShow=new Show(shared,detail)
 const targetForButton=buttonTargets(createRandom(Date.now()))
 const buttonTarget=(shot,shots,top)=>targetForButton(cam,shot,shots,innerWidth,innerHeight,top)
 const u={sunDepth:{value:null},sunMatrix:{value:new T.Matrix4()},surface:{value:surfaceMap()},photo:{value:photo},fx:{value:target.texture},mirror:{value:reflection.texture},tm:{value:0},res:{value:new T.Vector2()},unproject:{value:new T.Matrix4()},origin:{value:Array.from({length:4},()=>new T.Vector3(1,0,0))},flash:{value:Array.from({length:4},()=>new T.Color())}}
 const final=atmosphere(r,u,hdr)
 const world=new T.Scene()
 const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:skyShader,depthWrite:false,depthTest:false}))
 bg.frustumCulled=false;bg.renderOrder=-2;world.add(bg)
 harbour(world,u)
 bg.visible=false;world.userData.shadow=bakeSun(r,world,u);bg.visible=true
 world.add(nearShow)
 const water=new T.Mesh(new T.PlaneGeometry(20000,20000,192,192),new T.ShaderMaterial({uniforms:u,vertexShader:`
 uniform float tm;varying vec3 wp;
 void main(){vec4 v=modelMatrix*vec4(position,1.);
 v.y+=.65*sin(v.x*.017+v.z*.019+tm*1.4)+.23*cos(v.z*.013-v.x*.005-tm*1.78);
 wp=v.xyz;gl_Position=projectionMatrix*viewMatrix*v;}`,fragmentShader:waves}))
 water.rotation.x=-Math.PI/2;water.position.y=-224;water.renderOrder=2;world.add(water)
 const size=new T.Vector2()
 function resize(){
   fitToWindow(r,cam);nav.update();r.getDrawingBufferSize(size)
   final.target.setSize(size.x,size.y);target.setSize(size.x,size.y);reflection.setSize(Math.ceil(size.x*.55),Math.ceil(size.y*.55))
   shared.tall.value=size.y
 }
 resize()
 function pass(eye,mirror){
   water.visible=!mirror
   show.simplify(mirror);nearShow.simplify(mirror)
   r.setRenderTarget(target);r.render(show,eye)
   const dst=mirror?reflection:final.target
   if(mirror)u.res.value.set(dst.width,dst.height);else u.res.value.copy(size)
   u.unproject.value.copy(eye.matrixWorld).setPosition(0,0,0).multiply(eye.projectionMatrixInverse)
   r.setRenderTarget(dst);r.render(world,eye)
 }
 function aim(x,y){
   const d=nav.ray(x,y)
   // From an aerial view the horizon can sit above the screen. Keep the
   // burst above the city, while allowing a downward line of sight.
   const minY=(122-cam.position.y)/1780
   if(d.y<minY){
     const span=Math.sqrt((1-minY*minY)/Math.max(1e-8,1-d.y*d.y))
     d.set(d.x*span,minY,d.z*span)
   }
   const at=d.multiplyScalar(1780).add(cam.position)
   return [at.x,at.y,at.z]
 }
 function render(shots,time){
   nav.tick();u.tm.value=time
   const ratio=cam.aspect,f=Math.min(.903*ratio,1.72),shift=ratio<1?.03:-.075
   for(const s of shots){
     if(s.manual)continue
     const y=ratio<1&&s.intro?.41+(s.y-.2)*.45:s.y
     s.at=[(s.x-.5)*ratio*1950/f,(.5-y+shift*.5)*1950/f,-1950]
     s.size=s.radius*Math.min(2.52,1.6/f)
   }
   const {lights}=show.pose(shots.filter(s=>!s.near),time)
   // Nearby bursts use the scene depth buffer instead of the distant sky.
   lights.push(...nearShow.pose(shots.filter(s=>s.near),time).lights)
   lights.sort((a,b)=>b.power-a.power)
   for(let i=0;i<4;i++){
     const l=lights[i]
     if(!l){u.flash.value[i].setRGB(0,0,0);continue}
     u.origin.value[i].fromArray(l.at);u.flash.value[i].copy(l.color).multiplyScalar(l.power/150000)
   }
   virtual.copy(cam);virtual.position.y=-448-cam.position.y;virtual.rotation.x=-cam.rotation.x
   virtual.projectionMatrix.elements[9]*=-1;virtual.projectionMatrixInverse.copy(virtual.projectionMatrix).invert();virtual.updateMatrixWorld()
   if(cam.rotation.x<cam.fov*Math.PI/360+.15)pass(virtual,true)
   pass(cam,false);final.draw(cam)
 }
 return {render,resize,aim,nav,buttonTarget}
}
