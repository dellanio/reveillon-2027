import * as T from 'three'
import {createRandom} from '../sim/random.ts'

// A periodic material atlas. R and G store normal components, B is roughness, A is height.
export function surfaceMap(){
 const size=256,rand=createRandom(508),a=new Float32Array(size*size)
 for(let grid=4;grid<=256;grid*=2){
   const seeds=Float32Array.from({length:grid*grid},rand)
   const at=(x,y)=>seeds[(x%grid)+(y%grid)*grid]
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){
     const x=i*grid/size,y=j*grid/size,u=Math.floor(x),v=Math.floor(y)
     let fx=x-u,fy=y-v;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy)
     a[j*size+i]+=((1-fy)*((1-fx)*at(u,v)+fx*at(u+1,v))+fy*((1-fx)*at(u,v+1)+fx*at(u+1,v+1)))*.415*(4/grid)**.63
   }
 }
 const data=new Uint8Array(size*size*4),sample=(x,y)=>a[(x&255)+(y&255)*size]
 const byte=t=>Math.round(255*T.MathUtils.clamp(t,0,1))
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const h=sample(x,y),dx=(sample(x-1,y)-sample(x+1,y))*12,dy=(sample(x,y-1)-sample(x,y+1))*12
   const len=Math.sqrt(1+dx*dx+dy*dy)
   data.set([byte(.5+.5*dx/len),byte(.5+.5*dy/len),byte(.18+h*.88),byte(h)],4*(x+y*size))
 }
 const map=new T.DataTexture(data,size,size)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipMapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true
 return map
}

export const sunshine=`
uniform mat4 sunMatrix;
uniform sampler2D sunDepth;
float shade(vec3 p){
 vec3 uv=(sunMatrix*vec4(p,1.)).xyz*.5+.5;
 if(any(greaterThan(abs(uv.xy-.5),vec2(.495))))return 1.;
 float sum=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   float z=texture2D(sunDepth,uv.xy+vec2(i,j)*.00057).r;
   sum+=smoothstep(-.00045,.00045,z-uv.z+.00055);
 }
 return .54+.46*sum/9.;
}
`
// Store the static shadow map only once. Firework illumination is evaluated separately.
export function bakeSun(r,world,u){
 const sun=new T.OrthographicCamera(-3150,3150,1850,-1850,10,10500)
 sun.position.set(-2100,3600,1290);sun.lookAt(0,-158,-1690);sun.updateMatrixWorld()
 const rt=new T.WebGLRenderTarget(2048,2048,{depthTexture:new T.DepthTexture(2048,2048,T.UnsignedIntType)})
 const plain=new T.MeshDepthMaterial({side:T.DoubleSide})
 r.setRenderTarget(rt);world.overrideMaterial=plain;r.render(world,sun);world.overrideMaterial=null;r.setRenderTarget(null)
 u.sunMatrix.value.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse);u.sunDepth.value=rt.depthTexture
 plain.dispose()
 return rt
}
export function portMaterial(uniforms){
 return new T.ShaderMaterial({uniforms,vertexColors:true,vertexShader:`
  attribute float kind;
  varying vec3 wp,tint,normalW;
  varying vec2 st;
  flat varying int materialId;
  void main(){
    wp=position;normalW=normal;tint=color;st=uv;materialId=int(kind+.5);
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }`,fragmentShader:sunshine+`
  uniform sampler2D surface,photo;
  uniform vec3 flash[4],origin[4];
  varying vec3 wp,tint,normalW;
  varying vec2 st;
  flat varying int materialId;
  float seed(vec2 v){return fract(sin(dot(v,vec2(13.71,57.39)))*21461.34);}
  vec2 cell(vec2 p){return abs(fract(p)-.5);}
  void main(){
    vec3 norm=normalize(normalW),v=normalize(cameraPosition-wp);
    int k=materialId;
    vec3 tangent=normalize(abs(norm.y)>.83?cross(norm,vec3(0.,0.,1.)):cross(norm,vec3(0.,1.,0.)));
    vec3 binormal=cross(norm,tangent);
    vec2 q=vec2(dot(wp,tangent),dot(wp,binormal));
    vec4 m=texture2D(surface,q*.031);
    bool slick=k==2||k==5||k==13;
    float wet=1.-smoothstep(-224.,-205.,wp.y);
    float rough=clamp(m.b*(slick?.22:k==10?.49:1.)-.36*wet,.06,.98);
    vec2 bump=(m.rg*2.-1.)*(k==6?.94:slick?.06:.29);
    vec3 n=normalize(norm+tangent*bump.x+binormal*bump.y);
    vec3 sun=normalize(vec3(-.46,.76,.62));
    float facing=max(0.,dot(n,v));
    float rim=pow(1.-facing,4.);
    float shadow=shade(wp+norm*1.4);
    vec3 c=tint*(.7+.58*m.a),em=vec3(0.);
    float ao=1.;
    if(k==0||k==8||k==14){
      vec2 tile=cell(q/(k==14?vec2(17.,12.):vec2(11.,6.)));
      float grout=smoothstep(.435,.498,max(tile.x,tile.y));
      c*=1.-.27*grout;ao*=1.-.15*grout;
    }else if(k==1){
      float ridge=.5+.5*cos(q.x*1.96);
      c*=.94+.15*ridge+.17*(texture2D(surface,q*.008).a-.45);
      if(tint.b<.43)c*=vec3(1.10,.91,.83);
    }else if(k==6){
      vec3 granite=texture2D(photo,vec2(.855,.008)+fract(q*.035)*vec2(.136,.047)).rgb;
      c=c*(.25+.4*m.a)+granite*.74;
      ao*=smoothstep(-235.,-205.,wp.y)*.54+.46;
    }else if(k==7){
      c*=.48+.93*m.a;
    }else if(k==12){c*=.85+.17*cos(wp.y*4.);}
    if(k==2||k==5){
      vec2 p=vec2(wp.x+wp.z,wp.y+197.);
      float room=seed(floor(p/vec2(16.,19.)));
      float frame=step(.452,cell(p/vec2(9.,23.)).x);
      float strip=1.-smoothstep(.05,.12,abs(fract(p.y/21.)-.81));
      em=mix(vec3(.1,.21,.27),vec3(.93,.56,.22),smoothstep(.12,.97,room));
      if(k==5)em=mix(em,texture2D(photo,vec2(.012+.193*fract(p.x/340.),.31+.064*fract(p.y/55.))).rgb,.84);
      em=(em+vec3(.53,.36,.17)*strip)*(.96-.85*frame)*(.68+.29*room);
      c*=.34;
    }else if(k==13||k==9){
      vec2 p=vec2(wp.x+wp.z,wp.y+196.)/(k==9?vec2(17.,26.):vec2(12.,16.));
      vec2 f=cell(p);float r=seed(floor(p));
      float win=1.-smoothstep(.31,.35,max(f.x*(k==9?1.33:.86),f.y));
      c*=1.-win*.73;
      if(r>.58)em+=mix(vec3(1.12,.73,.39),vec3(.43,.58,.75),step(.93,r))*win*(r-.37)*1.36;
      if(k==9)em+=vec3(.38,.19,.052)*exp(-abs(wp.y+195.)*.017);
      ao*=1.-.28*win;
    }
    if(k==4)em=tint*2.35;
    float lambert=max(0.,dot(n,sun));
    vec3 radiance=c*(vec3(.30,.32,.43)+vec3(.55,.50,.39)*lambert*shadow)*ao;
    float promenade=exp(-abs(wp.z+1518.)*.021)*step(-210.,wp.y);
    float channel=exp(-abs(wp.z+887.)*.035)*smoothstep(-225.,-201.,wp.y);
    float pools=pow(.5+.5*cos(wp.x*.058),2.);
    radiance+=c*vec3(.8,.55,.29)*(promenade+channel)*(.28+.51*pools);
    radiance+=vec3(.58,.68,.97)*(.12+.43*wet)*(1.-rough)*rim;
    radiance+=vec3(.24,.31,.4)*shadow*pow(max(dot(n,normalize(sun+v)),0.),mix(67.,5.,rough))*(1.-rough);
    for(int i=0;i<4;i++){
      vec3 l=origin[i]-wp;
      float spec=pow(max(0.,dot(n,normalize(v+normalize(l)))),mix(90.,6.,rough));
      radiance+=flash[i]*(c*(.14+.48*max(0.,dot(n,normalize(l))))+.44*spec*(1.-rough))/(1.+dot(l,l)*.00000068);
    }
    gl_FragColor=vec4(max(vec3(0.),radiance+em),1.);
  }`})
}
