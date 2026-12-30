import * as T from 'three'
import {createRandom} from './sim/random.ts'
import {portMaterial} from './render/finishes.js'

export const warehouses=[
 // extents along the quay, depth, number of bays, type
 [-978,-441,175,18,'restaurant'],
 [-1510,-1036,161,16,'arcade'],
 [-1878,-1576,148,10,'closed'],
 [433,1215,190,24,'craft'],
 [1960,2274,175,12,'white'],
 [2290,2540,175,10,'white'],
 [2560,3050,177,17,'arcade']
]
const deck=-196
export const finish={stone:0,roof:1,glass:2,concrete:3,bulb:4,waterfront:5,rock:6,trees:7,tiles:8,screen:9,metal:10,crystal:11,shutters:12,offices:13,terrazzo:14,rust:15}
const {stone,roof,glass,concrete,bulb,waterfront,rock,trees,tiles,screen,metal,shutters,offices,terrazzo,rust}=finish
// Batch static geometry by district so that the camera can cull each bank.
export function buildPort(scene,u) {
 const rnd=createRandom(82356),mat=portMaterial(u)
 const cube=new T.BoxGeometry(),sphere=new T.IcosahedronGeometry(1,0),boulder=new T.DodecahedronGeometry(1,0)
 const column=new T.CylinderGeometry(1,1,1,10),cone=new T.CylinderGeometry(.4,1,1,9)
 const pos=[],tint=[],norm=[],tex=[],kind=[],idx=[]
 const axis=new T.Vector3(),m=new T.Matrix4(),normalMatrix=new T.Matrix3(),angle=new T.Euler()
 function part(g,x,y,z,w,h,d,col,type,ry=0,rx=0,rz=0){
   m.makeRotationFromEuler(angle.set(rx,ry,rz,'YXZ')).scale(axis.set(w,h,d)).setPosition(x,y,z)
   normalMatrix.getNormalMatrix(m)
   const {position,normal,uv}=g.attributes,base=kind.length
   const r=col>>16&255,green=col>>8&255,b=col&255
   for(let i=0;i<position.count;i++){
     axis.fromBufferAttribute(position,i).applyMatrix4(m)
     pos.push(axis.x,axis.y,axis.z)
     axis.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix)
     norm.push(axis.x,axis.y,axis.z)
     tint.push(r,green,b);tex.push(uv.getX(i),uv.getY(i));kind.push(type)
   }
   if(g.index)for(const j of g.index.array)idx.push(base+j)
   else for(let i=0;i<position.count;i++)idx.push(base+i)
 }
 function box(...args){part(cube,...args)}
 function flush(name){
   if(!idx.length)return
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
   g.setAttribute('color',new T.Uint8BufferAttribute(tint,3,true))
   g.setAttribute('kind',new T.Uint8BufferAttribute(kind,1))
   g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
   g.setIndex(idx.slice());g.computeBoundingSphere()
   const group=new T.Mesh(g,mat);group.name=name;scene.add(group)
   for(const list of [pos,tint,norm,tex,kind,idx])list.length=0
 }
 function lamp(x,y,z,height=35){
   box(x,y+height/2,z,1.35,height,1.35,0x3b3635,metal)
   box(x,y+height,z,3.4,4,3.4,0xffce81,bulb)
   box(x,y+height+2.5,z,4.4,1.1,4.4,0x44372a,metal)
 }
 function tree(x,y,z,size){
   part(cone,x,y+size*.45,z,size*.038,size*.9,size*.038,0x66503a,stone)
   for(let j=0;j<4;j++)part(sphere,x+Math.cos(j*1.9)*size*.18,y+size*(.76+.37*rnd()),z+Math.sin(j*1.9)*size*.15,size*.34,size*.35,size*.32,rnd()>.5?0x456634:0x254737,trees,rnd()*3)
 }
 function quay(l,r,back){
   const x=(l+r)/2,w=r-l
   box(x,-214,-1500-back*.5,w,36,back,0xb8a18c,terrazzo)
   box(x,-211,-1499,w,28,4,0x655547,stone)
   box(x,-196.4,-1498,w,2,6,0xb69a7a,concrete)
   for(let a=l+14;a<r;a+=48){
     box(a,-194,-1502,4,5,4,0x2f3037,metal)
     box(a,-211,-1495,4,15,4,0x282830,stone)
   }
   for(let a=l+30;a<r;a+=98)lamp(a,deck,-1518,32)
 }
 function shed([l,r,d,bays,name]){
   const w=r-l,x=(r+l)/2,z=-1580-d/2,step=w/bays
   const closed=name==='closed'||name==='white',craft=name==='craft'
   const eave=deck+(craft?82:72),ridge=36,pitch=Math.atan(2*ridge/d)
   const wall=craft?0xb7b0a1:0xe8dfcb
   box(x,(eave+deck)/2,z,w,eave-deck,d,wall,concrete)
   for(const side of [-1,1]){
     part(cube,x,eave+ridge*.5,z+side*d*.25,w+7,4,Math.hypot(d*.5,ridge)+6,craft?0xb2aea2:name==='white'?0xd3cab8:0xf7964b,roof,0,side*pitch)
     box(x,eave,z+side*(d*.5+1),w+7,3,4,0xeee1ca,metal)
     const end=x+side*w*.5
     for(let a=0;a<12;a++)box(end,eave+ridge*(a+.5)/12,z,3,ridge/12+.2,d*(1-(a+.5)/12),wall,concrete)
     box(end+side*1.6,deck+33,z,3,64,d*.62,0x292e36,closed?shutters:glass)
     for(let k=-2;k<=2;k++)box(end+side*3,deck+33,z+d*.123*k,3,67,2.3,wall,concrete)
     box(end+side*3,deck+53,z,3,3,d*.68,wall,concrete)
     box(end+side*2,eave+9,z,2,12,d*.21,0x33404b,shutters)
   }
   for(let j=0;j<bays;j++){
     const a=l+step*(j+.5)
     if(!closed){
       box(a,deck+26,-1578,step-.5,51,2,0x26333d,craft?glass:waterfront)
       box(a,deck+62,-1578,step*.52,12,3,0x252e36,glass)
       box(a,deck+28,-1575,1.1,47,1.8,0x3e3a36,metal)
       box(a,deck+3,-1570,step,6,17,0x595257,stone)
       if(j%2===0)box(a,deck+47,-1571,step*.7,1.6,2,0xffcc75,bulb)
     }else{
       box(a,deck+23,-1578,step-3,46,2,0xadacaa,shutters)
     }
     box(a-step/2,deck+28,-1573,3.4,57,7,wall,concrete)
     box(a-step/2,deck+5,-1572,5,10,9,0x696865,stone)
   }
   box(x,deck+54,-1572,w,4,10,wall,concrete)
   if(craft){
     const a=r-147
     box(a,deck+25,-1550,265,50,53,0x315663,glass)
     box(a,deck+53,-1550,270,4,61,0xc47858,roof)
     for(let j=0;j<16;j++)box(a-131+j*17.5,deck+25,-1522,2,50,3,0xa8c1be,metal)
     for(let j=1;j<=3;j++)box(a,deck+j*14,-1522,264,2,3,0xb0b0a8,metal)
   }
   flush(name)
 }
 // South bank, the three ginger-tiled sheds and the road over the inlet.
 quay(-2160,-441,458)
 quay(433,3190,535)
 // Foundation inland and the far bank of the river.
 box(0,-219,-2120,4310,40,548,0x524a47,stone)
 box(0,-217,-4730,14200,42,4080,0x393a42,stone)
 box(0,-198,-2656,14100,5,13,0x978776,concrete)
 for(let j=-49;j<=49;j++){
    const x=j*110
    box(x,-190,-2660,12,4,4,0xffbe75,bulb)
    const h=24+64*rnd()
    box(x,-196+h*.5,-2765,104,h,116,0x6e615c,screen)
 }
 for(let i=-18;i<=18;i++){
    const x=i*111
    const h=49+rnd()*62,z=-2260+rnd()*74
    box(x,deck+h/2,z,99,h,97,0x776357,screen)
    box(x,deck+h,z,102,6,99,0x9c6651,roof)
    if(i%3===0)tree(x,deck,z+88,62)
 }
 flush('Margens')
 for(const spec of warehouses)shed(spec)
 function highrise(x,z,width,depth,height,style=0){
   const pale=style===1?0xddd9cb:0xb1a99c,shade=style===2?0x473f45:0x30435a
   box(x,deck+height/2,z,width,height,depth,shade,offices)
   const side=style===1?12:5
   for(const s of [-1,1])box(x+s*(width/2-side*.44),deck+height/2,z,side,height+6,depth+4,pale,concrete)
   box(x,deck+height+1,z,width+3,5,depth+4,pale,concrete)
   box(x,deck+height+8,z,width*.62,11,depth*.62,0x6f7076,metal)
   if(height>205&&z> -2990){
     for(let y=16;y<height;y+=16)box(x,deck+y,z,width+1,2.4,depth+4,style===1?0xd0c9ae:0x584d4e,concrete)
     box(x,deck+height+22,z,1.5,25,1.5,0xaaa6a3,metal)
     box(x,deck+height+35,z,2.4,2.4,2.4,0xff654f,bulb)
   }
 }
 for(let i=0;i<2;i++)highrise(-3475+i*166,-2100-i*192,93,92,487-i*14,1)
 highrise(-1912,-2230,206,134,288,2)
 box(-3510,-213,-2250,1300,34,1010,0x595459,stone)
 box(-3370,-168,-1983,650,66,107,0x914c34,waterfront)
 box(-3370,-132,-1983,658,6,117,0xcf6f43,roof)
 for(let i=0;i<11;i++){
   const x=-3950+i*95
   lamp(x,deck,-1765,35)
   if(i%2)tree(x,deck,-1812,62)
 }
 box(-2625,-173,-1885,1110,15,90,0x8d8673,concrete,.205)
 for(let j=0;j<12;j++){
   const x=-2105-j*95,z=-1991+j*19.75
   box(x,-201,z,17,50,74,0x75695e,stone)
   lamp(x,-165,z+38,29)
 }
 // North bank, its lawn, a raised gallery with a planted roof and the outer sheds.
 box(1342,-195,-1670,238,2.4,285,0x8da84d,trees)
 box(1341,-193,-1656,219,1.6,8,0xc7aa83,terrazzo,-.48)
 for(const x of [-1565,-1000,1853]){
   box(x,-203,-1456,85,7,33,0x7d6a56,stone)
   box(x,-199,-1478,22,4,48,0x998a76,concrete)
   for(const side of [-1,1]){
     box(x+side*36,-213,-1454,6,36,7,0x464040,metal)
     box(x+side*36,-194,-1454,6,3,7,0xe7ba7e,bulb)
   }
 }
 box(1698,-83,-1650,474,96,169,0xd5d0c1,concrete)
 box(1698,-132,-1650,482,4,171,0x473e38,metal)
 box(1698,-35,-1650,468,3,163,0x435730,trees)
 box(1698,-165,-1694,460,61,65,0x2b3133,glass)
 for(let x=1475;x<1940;x+=46){
   box(x,-164,-1585,8,64,8,0x878273,concrete)
   box(x,-134,-1570,19,2,3,0xffc976,bulb)
   tree(x,-33,-1650+rnd()*88,15+rnd()*18)
 }
 for(let j=0;j<3;j++){
   box(1459,-176+51*j,-1650,12,41,161,0x403530,glass)
   box(1455,-151+51*j,-1650,24,6,174,0xa8957a,stone)
 }
 highrise(1154,-2124,92,87,306,1)
 highrise(1680,-2760,195,143,330,2)
 for(const x of [1310,1400])highrise(x,-2870,69,93,413,1)
 for(const side of [-1,1]){
   for(let i=0;i<13;i++){
     const x=side*(474+i*112)
     tree(x,deck,-1807,53+rnd()*19)
     lamp(x+32,deck,-1792,39)
   }
 }
 flush('Torres e ponte')
 // Historic blocks recede towards a second bank beyond the water.
 for(const side of [-1,1]){
   for(let j=0;j<15;j++){
     const x=side*(613+j*107)
     if(side<0&&x< -1850)break
     const col=[0xffe0b9,0xd39a85,0x83a9b4,0xe5c7a5,0xefd6c9][j%5]
     const h=j<2?121:95+Math.floor(rnd()*4)*18,z=-1920+rnd()*47
     box(x,deck+h/2,z,99,h,136,col,screen)
     box(x,deck+h,z,102,6,139,0xdfc3a8,concrete)
     box(x,deck+h+4,z,83,4,112,0xb45f36,roof)
     if(j%2)tree(x,deck,z+80,55)
   }
   for(let j=0;j<3;j++){
     const base=-3000-j*910
     for(let i=0;i<26;i++){
       const x=side*(100+i*196+rnd()*48)
       const height=56+rnd()**3*(j?340:112)
       highrise(x,base-rnd()*490,87+rnd()*95,108,height)
     }
     // Lower residential streets between the towers.
     for(let i=0;i<41;i++){
       const x=side*(83+i*148),z=base-581-rnd()*152
       const h=52+rnd()*95
       box(x,deck+h/2,z,124,h,131,0x897973,screen)
       box(x,deck+h,z,127,6,135,0x795b4d,roof)
       box(x,-173,z+102,6,4,5,0xffbd78,bulb)
     }
     flush('Horizonte '+side+' '+j)
   }
 }
 // Small boats moored along the quays.
 for(const [x,z,a] of [[-1700,-1452,.17],[-1450,-1466,-.16],[453,-1455,0],[540,-1456,0],[969,-1261,.56],[1733,-1417,.12],[-2200,-940,.4],[1850,1650,.36],[-640,1520,-.23]]){
   part(new T.CylinderGeometry(1,.66,1,14),x,-221,z,33,9,10,0x9aafbd,metal,a)
   box(x,-214,z,24,7,11,0x3b5160,metal,a)
   box(x,-209,z,3,3,3,0xffebbc,bulb)
 }
 flush('Barcos')
 // Reef: the promenade, inner retaining wall, bronze figures and the exposed stone apron.
 for(let section=-4;section<5;section++){
   const x=section*830
   box(x,-217,-842,830,28,112,0x8a7770,stone)
   box(x,-204,-842,830,3.5,117,0xc9aa83,terrazzo)
   for(const side of [-1,1])box(x,-202,-842+side*55,830,2,4,0xe5c6a3,concrete)
   for(let i=0;i<55;i++){
     const a=x-415+i*15.09
     box(a,-213,-898,1.5,21,3,0x554a42,stone)
     box(a,-198,-895,1,9,1,0x414443,metal)
     for(let k=0;k<4;k++){
       const size=6+rnd()*9
       const b=a+rnd()*15
       const coast=-782+k*12+Math.sin(b*.024)*4+rnd()*10
       part(Math.abs(section)<2?boulder:sphere,b,-208-k*5+rnd()*6,coast,size*1.22,size*.95,size,0x63594d,rock,rnd()*5,rnd(),rnd())
     }
   }
   if(Math.abs(section)<3)for(let j=0;j<7;j++){
     const a=x-365+j*119
     if(Math.abs(a-392)>55)lamp(a,-202,-887,13)
   }
   flush('Arrecifes '+section)
 }
 for(const s of [-1,1])for(let j=0;j<9;j++){
   const x=392+s*(84+46*j),z=-843+(j%2)*23
   box(x,-200,z,14,4,14,0xa95432,tiles)
   part(cone,x,-190,z,4.5,17,4.5,0xa34f28,rust,.3,.06)
   part(sphere,x,-180,z,4.5,6,4,0xc8874e,rust,j)
   part(cone,x,-173,z,2.7,9,2.7,0xb77946,rust,j)
 }
 for(let j=0;j<4;j++)box(-165-j*56,-156,-848,9,92,10,0xbbad94,concrete)
 flush('Parque das Esculturas')
}
