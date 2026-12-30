import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {createRandom} from './sim/random.ts'
const sea=-224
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
 for(const [x,r,top,edge] of [[0,406,528,585],[1245,1672,543,586]]){
   const front=ground(656)
   facade(x,r,edge,657,front)
   quad([[x,top,front+78],[r,top,front+78],[r,edge,front],[x,edge,front]])
   for(const a of [x,r])quad([[a,edge,front],[a,top,front+78],[a,top+68,front+78],[a,656,front]])
 }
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
 float r=row<315.?22.:18.;
 vec3 color=texture2D(photo,vec2((1536.+r*sin(atan(x,z)-.438))/1672.,1.-row/941.)).rgb;
 color*=.83+.21*cos(atan(x,z)-.45);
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
 for(let i=0;i<240;i++){
   const t=random(),x=tx-86+t*1100
   const z=tz+(random()-.5)*125+t*610
   const size=11+random()*17
   form(new T.DodecahedronGeometry(size,0),x,sea-4+random()*7,z,random()>.38?0x352f32:0x605144,t*20,random())
 }
 box(tx,-213,tz,141,26,108,0x635447,-.42)
 // Modelled harbour extensions around the limits of the approved front elevation.
 const blocks=[]
 for(const sign of [-1,1]){
   for(let i=0;i<54;i++){
     const x=sign*(888+i*110),z=-1570+Math.min(2400,i*46)
     box(x,sea+8,z,128,20,164,0x34313a)
     box(x,sea+58,z+61,3,80,3,0x342d32)
     box(x,sea+98,z+61,8,6,7,0xffdf95)
     const height=90+random()**2*239
     const g=new T.BoxGeometry(110,height,106)
     g.translate(x,sea+height/2,z-80);blocks.push(g)
     box(x,sea+height,z-80,104,4,110,0x51424a)
   }
 }
 scene.add(new T.Mesh(mergeGeometries(blocks),new T.ShaderMaterial({
   uniforms:shared,vertexShader:vs,fragmentShader:`
   uniform sampler2D photo;varying vec2 st;varying vec3 wp;
   void main(){vec2 p=vec2(wp.x+wp.z,wp.y)/vec2(14.,19.);
   float v=fract(sin(dot(floor(p),vec2(17.31,39.4)))*4271.29);
   vec2 a=abs(fract(p)-.5);
   float block=fract(sin(floor((abs(wp.x)-833.)/110.)*45.177)*441.473);
   vec2 facade=vec2(mix(.094,.226,st.x),mix(.445,.578,st.y));
   if(block>.54)facade=vec2(mix(.41,.539,st.x),mix(.349,.493,st.y));
   if(block>.78)facade=vec2(mix(.616,.704,st.x),mix(.348,.492,st.y));
   vec3 c=texture2D(photo,facade).rgb*(.39+.31*block)+vec3(.018,.026,.052);
   if(wp.y< -154.)c=texture2D(photo,vec2(st.x*.185,.307+(.066*(wp.y+208.)/54.))).rgb*.82;
   if(a.x<.29&&a.y<.25&&v>.69)c+=mix(vec3(.45,.68,.85),vec3(1.,.76,.4),step(.77,v))*.24;
   gl_FragColor=vec4(c,1.);}`
 })))
 for(let i=0;i<15;i++){
   const a=1.04+i*.29,x=Math.sin(a)*2240,z=-Math.cos(a)*2240
   form(new T.CylinderGeometry(47,32,14,12).scale(1,1,.33),x,sea+6,z,0x867574,a)
   box(x,sea+19,z,26,13,12,0xffcb78,a)
   box(x,sea+35,z,2,57,2,0x645d5a)
   box(x,sea+64,z,3,3,3,0xff9271)
 }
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
