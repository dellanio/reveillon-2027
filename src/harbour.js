import {buildPort} from './port.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {createRandom} from './sim/random.ts'
const vs=`
 varying vec2 st; varying vec3 wp;
 void main(){st=uv;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}
`
export function harbour(scene,shared){
 const random=createRandom(722),panels=[]
 const stone=new T.ShaderMaterial({uniforms:shared,side:T.DoubleSide,vertexShader:vs,fragmentShader:`
 varying vec2 st; varying vec3 wp;
 uniform sampler2D photo;uniform vec3 flash[4],origin[4];
 void main(){
 vec2 pt=st;
 // Fill the strip formerly hidden by the tower with adjacent warehouse bays.
 if(pt.x>.902&&pt.x<.934)pt.x-=.043;
 vec3 c=texture2D(photo,pt).rgb;
 // The old panorama contains the same side roofs and pavement figures.
 // Exclude those silhouettes where the new volume or plaza takes their place.
 if(wp.z< -1890.&&abs(wp.x)>531.&&pt.y<.444)discard;
 if(abs(wp.y+196.)<.02 && wp.z< -1500.){
   if(wp.x< -441.||wp.x>433.)discard;
   float radius=length(vec2(wp.x+30.,(wp.z+1689.)*.99));
   vec2 seam=abs(fract(wp.xz*.083)-.5);
   vec3 paving=vec3(.74,.52,.4)*(.98+.09*sin(wp.x*.017));
   paving*=1.-.12*smoothstep(.435,.5,max(seam.x,seam.y));
   c=mix(c,paving,smoothstep(187.,213.,radius));
 }
 if(pt.y>.456 && c.b>c.r*1.34 && c.b>c.g*1.24 && c.b>.145)discard;
 for(int i=0;i<4;i++){
 vec3 d=(origin[i]-wp)*.001;
 c+=flash[i]*(.014+.16*c)/(1.+dot(d,d)*2.);
 }
 gl_FragColor=vec4(c,1.);
 }`})
 function quad(points){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(([x,y,z])=>[(x-836)*z/1500,(470-y)*z/1500,-z]),3))
   g.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap(([x,y])=>[x/1672,1-y/941]),2))
   g.setIndex([0,1,2,0,2,3]);panels.push(g)
 }
 function facade(x,r,top,bottom,z){
   quad([[x,top,z],[r,top,z],[r,bottom,z],[x,bottom,z]])
 }
 // The far bank, a horizontal plaza with the compass rose and a vertical quay.
 facade(0,1672,450,630,2120)
 for(const [x,r,y] of [[56,115,432],[143,385,374],[419,443,435],[536,572,448],[1008,1040,437],[1292,1341,440],[1417,1469,396],[1615,1668,450]])facade(x,r,y,454,2120)
 for(const [x,r,y] of [[145,386,374],[389,528,452],[671,919,450],[1027,1190,449],[1190,1225,477],[1225,1342,493]])facade(x,r,y,627,1925)
 for(const [x,r,y] of [[1060,1102,419],[1077,1087,393]])facade(x,r,y,454,1925)
 const ground=y=>196*1500/(y-470)
 for(let y=618;y<666;y++)quad([[0,y,ground(y)],[1672,y,ground(y)],[1672,y+1,ground(y+1)],[0,y+1,ground(y+1)]])
 facade(0,1672,666,698,1500)
 scene.add(new T.Mesh(mergeGeometries(panels),stone))
 const props=[]
 function form(g,x,y,z,color,ry=0,rz=0){
   const c=new T.Color(color).convertLinearToSRGB()
   const rgb=[]
   g.rotateZ(rz);g.rotateY(ry);g.translate(x,y,z)
   for(let i=0;i<g.attributes.position.count;i++)rgb.push(c.r,c.g,c.b)
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));props.push(g.index?g.toNonIndexed():g)
 }
 function box(x,y,z,w,h,l,c,a=0){form(new T.BoxGeometry(w,h,l),x,y,z,c,a)}
 const tx=392,tz=-840
 // Glazed cylinder and crystal finial, with custom cylindrical texture coordinates.
 const ceramic=new T.ShaderMaterial({uniforms:shared,side:T.DoubleSide,vertexShader:vs,fragmentShader:`
 varying vec2 st;varying vec3 wp;uniform sampler2D photo;uniform vec3 flash[4],origin[4];
 void main(){
 float x=wp.x-392.,z=wp.z+840.;
 float row=470.-wp.y/.56;
 float r=row<315.?max(2.,min(19.,(row-210.)*.39)):18.;
 vec3 color=texture2D(photo,vec2((1536.+r*sin(atan(x,z)-.438))/1672.,1.-row/941.)).rgb;
 color*=.83+.21*cos(atan(x,z)-.45);
 vec3 normal=normalize(vec3(x,0.,z)),eye=normalize(cameraPosition-wp);
 float crystal=smoothstep(84.,105.,wp.y);
 color=mix(color,vec3(.97,.64,.28),crystal*.22);
 float thickness=clamp(1.-length(vec2(x,z))*.034,.24,1.);
 float wrap=max(0.,dot(-normal,normalize(vec3(-.62,.32,-.73)))*.5+.5);
 float transmission=exp(-1.9*thickness)*wrap*crystal;
 color+=vec3(1.,.59,.22)*transmission;
 color+=vec3(.37,.45,.63)*pow(1.-abs(dot(normal,eye)),4.)*(.28+crystal);
 for(int j=0;j<4;j++)color+=flash[j]*crystal*exp(-thickness*1.4)*max(0.,dot(-normal,normalize(origin[j]-wp)));
 for(int i=0;i<4;i++)color+=(color+.11)*.21*flash[i];
 gl_FragColor=vec4(color,1.);
 }`})
 const profile=[[0,774],[12,774],[10,725],[9,671],[9.5,455],[9,337],[8,316],[13,300],[14,270],[10,247],[5,226],[0,212]]
 const tower=new T.Mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,(470-y)*.56)),64),ceramic)
 tower.position.set(tx,0,tz);scene.add(tower)
 for(const sign of [-1,1]){
   const line=new T.CatmullRomCurve3([[8,0],[19,1.6],[29,-1],[36,2],[42,1]].map(([x,y])=>new T.Vector3(sign*x,y,sign*x*.45)))
   form(new T.TubeGeometry(line,18,1.02,6),tx,81,tz,0xf9b563)
 }
 for(let i=0;i<26;i++){
   const a=i*2.4,r=5+random()*7
   form(new T.OctahedronGeometry(1).scale(3,6+random()*6,3),tx+r*Math.cos(a),108+random()*20,tz+r*Math.sin(a),[0xea9654,0xffe6ae,0xf4b67d][i%3],a,.3)
 }
 box(tx,-187,tz,66,39,66,0x974c29,-.44)
 box(tx,-169,tz,68,2,68,0xffb765,-.44)
 for(let i=0;i<6;i++)form(new T.CylinderGeometry(11,11,2.2,32),tx,[-167,-162,74,84,87,90][i],tz,0xd49b59)
 buildPort(scene,shared)
 const details=new T.Mesh(mergeGeometries(props),new T.ShaderMaterial({vertexColors:true,uniforms:shared,vertexShader:`
 varying vec3 tint;varying vec3 wp;
 void main(){wp=position;tint=color*(.55+.45*abs(dot(normal,normalize(vec3(.15,.79,.53)))));
 gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader:`
 varying vec3 tint;varying vec3 wp;uniform sampler2D photo;uniform vec3 flash[4],origin[4];
 void main(){vec3 c=tint;
 if(wp.y< -168. && wp.x>245. && wp.z< -155. && wp.z> -980.){
   if(wp.y> -207.&&distance(wp.xz,vec2(392.,-840.))<47.){
     vec2 tile=fract(vec2((wp.x+wp.z)*.25,wp.y*.22));
     float mortar=1.-smoothstep(.0,.095,min(tile.x,tile.y));
     c=tint*(.8+.1*sin(wp.x*.55))+.13*mortar+.08*exp(-abs(wp.y+171.)*.2);
   }else{
     vec3 rock=texture2D(photo,vec2(.87,.009)+fract(wp.xz*.013+wp.y*.006)*vec2(.11,.058)).rgb;
     c=rock*.82+tint*.4;
   }
 }
 for(int i=0;i<4;i++){vec3 d=(origin[i]-wp)*.001;c+=flash[i]*(.06+.26*tint)/(1.+dot(d,d));}
 gl_FragColor=vec4(c,1.);}`}))
 scene.add(details)
}
