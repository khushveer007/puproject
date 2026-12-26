import type { Point } from './map'

export type Signal = { event:'lure'|'route'|'obstacle'; intensity:number; repeated:number; seed:number }
export type Decision = {investigate:boolean; priority:number}
export type Gate = 'west' | 'east'
export const policy = (s:Signal):Decision => {
  // Match-local fallback remains available in a static, offline build.
  const priority=s.event==='lure'?s.intensity*Math.max(.1,1-.23*s.repeated):Math.min(1,.45+.18*s.repeated)
  return {investigate:priority>=.25, priority}
}

/** Room-local evidence. A visit counts when a player crosses the lane, and a
 * lure is evaluated by what the investigating zombies find at its destination. */
export class Memory {
  routeCounts={west:0,east:0}
  recent={west:0,east:0}
  obstacles:Record<string,number>={}
  lureInvestigations=0
  successfulLures=0
  failedLures=0
  misses=0
  interceptions=0
  obstacleChecks=0
  constructor(readonly adaptive:boolean) {}
  crossing(lane:Gate) {
    this.routeCounts[lane]++
    this.recent.west*=.62;this.recent.east*=.62
    this.recent[lane]++
    return this.preferred()
  }
  preferred():Gate|undefined {
    if(!this.adaptive)return
    const lane=this.recent.west>=this.recent.east?'west':'east'
    return this.recent[lane]>1.45?lane:undefined
  }
  door(id:string) {
    this.obstacles[id]=(this.obstacles[id]??0)+1
    return this.adaptive?this.obstacles[id]-1:0
  }
  finishLure(found:boolean) {
    if(found)this.successfulLures++
    else this.failedLures++
    if(this.adaptive)this.misses=Math.min(4,Math.max(0,this.misses+(found?-2:1)))
  }
  snapshot(){
    return {routeCounts:{...this.routeCounts},lureInvestigations:this.lureInvestigations,
      failedLures:this.failedLures,successfulLures:this.successfulLures,interceptions:this.interceptions,
      obstacleChecks:this.obstacleChecks,obstacles:{...this.obstacles},misses:this.misses}
  }
}
export type Lure = Point & { life:number; priority:number; heard:boolean; found:boolean }
export type LearningMemory = ReturnType<Memory['snapshot']>
