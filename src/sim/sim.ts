/** Timeline adapted from fantastic-game-starter. Use absolute fixed steps so a sleeping
 * tab can seek straight to the right tick without replaying missed events. */
export const STEP=1/60
export const midnight=Date.parse('2027-01-01T00:00:00-03:00')/1000
export function timeAt(now:number,start:number){
 return Math.floor((now-start)/STEP)*STEP
}
export function remaining(seconds:number){
 return seconds>10?[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(v=>String(v).padStart(2,'0')).join(':'):String(seconds)
}
