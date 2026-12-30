import {createRenderer,fitToWindow} from './render/renderer.ts'
import * as T from 'three'
import {Show} from './fire/show.mjs'
const vert=`void main(){gl_Position=vec4(position.xy,0.,1.);}`
const shader=`
uniform sampler2D photo,fx;
uniform vec2 res;
uniform float tm,scale,quay,ratio;
uniform vec4 pos[6];
uniform vec3 hue[6];
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
vec3 lightAt(vec2 uv){
 vec3 a=texture2D(fx,uv).rgb;
 vec3 b=textureLod(fx,uv,2.).rgb;
 vec3 c=textureLod(fx,uv,4.).rgb;
 return 1.-exp(-max(vec3(0.),(a*1.8+b*1.35+c*1.1)));
}
void main(){
 vec2 uv=gl_FragCoord.xy/res;
 vec2 p=vec2(uv.x,(uv.y-quay)/scale+.263);
 float h=uv.y-quay;
 #ifdef WATER
 float depth=clamp(-h/quay,0.,1.);
 vec2 q=vWorld.xz;
 float a=n(q*vec2(.11,.45)+vec2(tm*.55,tm*.72));
 float b=n(q*vec2(.17,.62)-vec2(tm*.41,tm*.92));
 float wave=a+b-1.;
 vec2 st=vec2(p.x,.263*(1.-depth))+vec2(wave*.009,(a-b)*.019)*smoothstep(0.,.14,depth);
 vec3 col=texture2D(photo,clamp(st,vec2(.001),vec2(.999,.262))).rgb*(.99+.3*wave);
 vec2 refl=vec2(uv.x+wave*.12,quay+depth*.92+(a-b)*.19);
 vec3 spark=textureLod(fx,refl,1.9).rgb;
 col+=(1.-exp(-spark*4.))*(.45+.5*a);
 for(int i=0;i<6;i++){
   vec4 f=pos[i];float d=abs(uv.x-f.x+wave*.08);
   col+=hue[i]*f.z*(.22+.8*a*a)*exp(-d*19.)*(.08+.44*abs(wave));
 }
 // Keep Brennand's tower, pedestal and foreground breakwater rigid.
 vec2 original=vec2(p.x,.263*(1.-depth));
 float shaft=1.-smoothstep(.011,.014,abs(p.x-.918));
 float plinth=(1.-smoothstep(.041,.044,abs(p.x-.92)))*smoothstep(.274,.303,depth);
 float rocks=smoothstep(.64,.72,depth+(p.x-.81)*1.6+.04*sin(uv.x*34.)) * smoothstep(.66,.77,p.x);
 float solid=max(shaft,max(plinth,rocks));
 col=mix(col,texture2D(photo,original).rgb,solid);
 gl_FragColor=vec4(col,1.);
 #else
 vec3 col=texture2D(photo,p).rgb;
 col=mix(col,vec3(.009,.023,.078)+vec3(.02,.038,.072)*(1.-uv.y),smoothstep(.92,1.04,p.y));
 vec2 stars=uv*res/19.;float s=hash(floor(stars));
 float sky=1.-smoothstep(.14,.36,max(max(col.r,col.g),col.b));
 col+=sky*smoothstep(.89,.99,s)*(.55+.43*sin(s*510.+tm*1.5))*exp(-length(fract(stars)-.5)*29.);
 float clearSky=smoothstep(.40,.55,p.y);
 float tower=1.-smoothstep(.009,.014,abs(p.x-.918));
 tower*=1.-smoothstep(.736,.786,p.y);
 float mask=clearSky*(1.-tower);
 col+=lightAt(uv)*mask;
 for(int i=0;i<6;i++){
   vec4 f=pos[i];vec2 delta=(uv-f.xy)*vec2(ratio,1.);
   float rad=length(delta);
   float haze=n(delta*13.+tm*.08)*.56+n(delta*38.-tm*.1)*.3+n(delta*103.+tm*.14)*.14;
   col+=hue[i]*f.z*((.28*exp(-rad*7.)+.8*exp(-rad*39.))*mask+(.04+.28*col)*exp(-abs(delta.x)*4.)*(1.-mask));
   col+=(vec3(.15)+hue[i]*f.z)*max(0.,haze-.34)*.38*f.w*exp(-rad*9.)*mask;
 }
 gl_FragColor=vec4(col,1.);
 #endif
}`
export async function createScene(canvas){
 const r=createRenderer(canvas)
 const photo=await new T.TextureLoader().loadAsync(SCENE)
 const hdr=!!r.extensions.get('EXT_color_buffer_float')
 const target=new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:false})
 const cam=new T.PerspectiveCamera(2*Math.atan(.32)*180/Math.PI,1,1,6000)
 const shared=Object.fromEntries('tail heat randomness glitter crackle drag gravity trails'.split(' ').map(k=>[k,{value:1}]))
 Object.assign(shared,{base:{value:0},wind:{value:new T.Vector3(3,0,1)},tall:{value:1},shutter:{value:.012}})
 const show=new Show(shared,{segments:21,specks:10})
 const u={photo:{value:photo},fx:{value:target.texture},tm:{value:0},res:{value:new T.Vector2()},scale:{value:1},quay:{value:.263},ratio:{value:1},pos:{value:Array.from({length:6},()=>new T.Vector4(0,0,0,0))},hue:{value:Array.from({length:6},()=>new T.Color())}}
 const world=new T.Scene()
 const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,vertexShader:vert,fragmentShader:shader,depthWrite:false,depthTest:false}))
 bg.frustumCulled=false;bg.renderOrder=-1;world.add(bg)
 const water=new T.Mesh(new T.PlaneGeometry(4000,1000,145,96),new T.ShaderMaterial({uniforms:u,defines:{WATER:1},vertexShader:`
 uniform float tm;varying vec3 vWorld;
 void main(){
 vec4 v=modelMatrix*vec4(position,1.);
 v.y+=.085*sin(v.x*.47+v.z*.86+tm*1.4)+.048*cos(v.z*.63-v.x*.25-tm*1.78);
 vWorld=v.xyz;gl_Position=projectionMatrix*viewMatrix*v;}`,fragmentShader:'varying vec3 vWorld;\n'+shader}))
 water.rotation.x=-Math.PI/2;water.position.z=-501;world.add(water)
 function resize(){
 const w=innerWidth,h=innerHeight,ratio=w/h
 fitToWindow(r,cam);r.getDrawingBufferSize(u.res.value)
 target.setSize(u.res.value.x,u.res.value.y);shared.tall.value=u.res.value.y
 u.ratio.value=ratio
 u.scale.value=Math.min(1.13,Math.max(.36,ratio*.57))
 u.quay.value=ratio<1?.265:Math.min(.282,.24+ratio*.014)
 shared.base.value=(u.quay.value+.22*u.scale.value-.5)*1000
 water.position.y=-(.5-u.quay.value)*.64*1001-.17
 }
 resize()
 function render(shots,time){
 u.tm.value=time
 const aspect=cam.aspect
 for(const s of shots){
 const y=aspect<1?(s.intro?.445+(s.y-.2)*.45:s.y):s.y
 s.at=[(s.x-.5)*aspect*1000,(.5-y)*1000,-1562.5]
 s.size=s.radius*Math.min(1,aspect*1.12)
 }
 const {lights}=show.pose(shots,time);show.simplify(false)
 lights.sort((a,b)=>b.power-a.power)
 for(let i=0;i<6;i++){
 const f=lights[i],v=u.pos.value[i];if(!f){v.set(0,0,0,0);continue}
 v.set(.5+f.at[0]/(aspect*1000),.5+f.at[1]/1000,f.power/150000,Math.min(1,f.wide*.01));u.hue.value[i].copy(f.color)
 }
 r.setRenderTarget(target);r.render(show,cam);r.setRenderTarget(null);r.render(world,cam)
 }
 return {render,resize}
}
