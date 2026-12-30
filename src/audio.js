let ctx,master,boom,noise,on=true
const $=id=>document.getElementById(id)
function update(){
 $('waves').hidden=!on;$('waves').style.display=on?'':'none';$('mute').style.display=on?'none':''
 $('sound').title=on?'Silenciar':'Ativar som';$('sound').setAttribute('aria-label',$('sound').title)
 if(ctx)master.gain.setTargetAtTime(on?.6:0,ctx.currentTime,.025)
}
export function unlock(){
 if(!on)return
 try{
 if(!ctx){
 ctx=new (window.AudioContext||window.webkitAudioContext)()
 master=ctx.createGain();const limit=ctx.createDynamicsCompressor();master.connect(limit).connect(ctx.destination)
 noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 ctx.decodeAudioData(Uint8Array.from(atob(BOOM),c=>c.charCodeAt(0)).buffer).then(b=>boom=b)
 update()
 }
 ctx.resume()
 }catch{on=false;update()}
}
$('sound').onclick=()=>{on=!on;unlock();update()}
update()
export function cue(x,kind,speed=1){
 if(!ctx||!on||ctx.state!=='running')return
 const t=ctx.currentTime,pan=ctx.createStereoPanner(),vol=ctx.createGain()
 pan.pan.value=(x-.5)*1.85;vol.connect(pan).connect(master)
 const src=ctx.createBufferSource()
 if(kind==='boom'&&boom){
 src.buffer=boom;src.playbackRate.value=speed;vol.gain.value=1.45;src.connect(vol);src.start(t+.06);return
 }
 const f=ctx.createBiquadFilter(),tick=kind==='tick',launch=kind==='up',len=tick?.09:launch?1.13:1.5
 src.buffer=noise;src.connect(f).connect(vol);f.type=launch?'bandpass':'lowpass';f.Q.value=launch?5:1
 f.frequency.setValueAtTime(launch?450:tick?1350:300,t)
 f.frequency.exponentialRampToValueAtTime(launch?2200:75,t+len)
 vol.gain.setValueAtTime(.0001,t);vol.gain.exponentialRampToValueAtTime(launch?.115:tick?.37:.95,t+(launch?.14:.006));vol.gain.exponentialRampToValueAtTime(.0001,t+len)
 src.start(t);src.stop(t+len)
}
