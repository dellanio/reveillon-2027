import {Matrix3,Vector3} from 'three'
import {flown} from './flight.mjs'

// Each group of three visits both sides and the middle. Vary height and
// position in each third, preferring gaps between recent and upcoming bursts.
export function buttonTargets(random){
 let remaining=[],last=-1
 return function target(cam,shot,shots,width,height,top){
  const focal=cam.projectionMatrix.elements[5]*height/2
  const zoom=focal/Math.min(width*.903,height*1.72)
  const horizon=height*(.5+cam.projectionMatrix.elements[9]*.5)+focal*Math.tan(cam.rotation.x)
  // When looking down at the harbour, the available sky may disappear.
  // Place these shells closer, above the water, without turning the camera.
  const near=horizon<Math.max(.29*height,top+.17*height)
  const bottom=near ? Math.max(.34*height,top+.22*height) : Math.min(.61*height,horizon-.09*height)
  const radius=Math.min(.16*width,.13*height,.42*(bottom-top))*(.9+.1*random())
  const occupied=[]
  for(const other of shots){
   const age=shot.burst-other.burst
   if(!other.at||age< -1.5||age>other.shell.parts[0].life+1)continue
   const p=new Vector3(...other.at).project(cam)
   if(p.z>1||p.z< -1)continue
   occupied.push({x:(p.x+1)*width/2,y:(1-p.y)*height/2,weight:1/(1+.26*Math.abs(age))})
  }
  // A new sequence should not inherit a half-used group after a long pause.
  if(!remaining.length||!shots.some(s=>s.ground&&shot.burst-s.burst<8))remaining=[0,1,2]
  let best
  const edge=Math.max(radius/width+.03,.105)
  // Avoid the tip of the Torre de Cristal when it reaches into the sky.
  const tower=new Vector3(392,145,-840).project(cam)
  const towerX=(1+tower.x)*width/2,towerY=(1-tower.y)*height/2
  for(const lane of remaining){
   if(lane===last)continue
   for(let i=0;i<12;i++){
    const side=edge+(.26-edge)*random()
    const x=lane===0?side:lane===2?1-side:.405+.19*random()
    const y=(top+radius+random()*(bottom-top-2*radius))/height
    let score=random()*.26
    if(!near&&tower.z<1&&tower.z> -1){
     const clearance=Math.hypot(x*width-towerX,Math.max(0,towerY-y*height))
     score-=Math.max(0,1-clearance/(radius+focal*.025))
    }
    for(const p of occupied){
     const dist=Math.hypot(p.x-x*width,p.y-y*height)
     score-=p.weight*Math.max(0,1-dist/(radius*2.25))
    }
    if(!best||score>best.score)best={lane,score,x,y}
   }
  }
  last=best.lane
  remaining.splice(remaining.indexOf(last),1)
  const {x,y}=best
  // Intersect the chosen screen point with a camera-facing plane. Matching
  // depth to zoom keeps large shells inside the frame without moving the camera.
  const ray=new Vector3(2*x-1,1-2*y,.5).unproject(cam).sub(cam.position)
  ray.divideScalar(ray.dot(cam.getWorldDirection(new Vector3())))
  const depth=near?Math.min(640,(cam.position.y+95)/Math.max(.01,-ray.y)):1780*Math.max(1,zoom)
  const at=ray.multiplyScalar(depth).add(cam.position)
  const reach=Math.max(...shot.shell.parts.map(p=>flown(p.speed,p.carry,p.life)*(p.split?1.18:1)))
  const size=radius*depth/(focal*reach)
  // The launch point also varies, so adjacent rockets need not rise in parallel.
  const drift=(random()<.5?-1:1)*(.035+.065*random())
  const ground=at.clone().addScaledVector(new Vector3().setFromMatrixColumn(cam.matrixWorld,0),drift*width*depth/focal)
  ground.y=-170
  const facing=['ring','heart'].includes(shot.shell.key)?new Matrix3().setFromMatrix4(cam.matrixWorld):null
  return {x,y,size,near,at:at.toArray(),ground:ground.toArray(),facing}
 }
}
