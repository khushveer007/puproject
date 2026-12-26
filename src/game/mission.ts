import { address, directory } from './campus'
import { EXIT, SPAWN, type Point } from './map'
import { distance } from './navigation'

export type Mode = 'campus' | 'escape' | 'tour'
export const modes: Record<Mode, string> = { campus:'Campus rescue', escape:'Quick escape', tour:'Campus tour' }
export type Objective = Point & { code:string; name:string; action:string; seconds:number; message:string }
const stop=(code:string,name:string,action:string,seconds:number,message:string):Objective=>{
  const {x,y}=address(code)
  return {code,x,y,name,action,seconds,message}
}
export const stages = [
  stop('C1','Central Library','Call dispatch',12,'Dispatch online. The hospital needs an ambulance.'),
  stop('E2','Sevashram Hospital','Secure medical kits',8,'Kits recovered. The PIT team is across the road.'),
  stop('A19','PIT campus','Restore power',16,'Power restored. Head back through the main gate.'),
  stop('G3','Football Ground','Light the field',12,'Field lit. Locate the west rescue team.'),
  stop('A16','Architecture','Send coordinates',10,'The hostels heard you. Check Atal Bhawan.'),
  stop('H25','Atal Bhawan','Evacuate students',16,'West wing clear. Recover the second radio.'),
  stop('A23','Bose Bhawan','Repair the radio',10,'Signal acquired. Design is calling for help.'),
  stop('A22','Design & Fine Arts','Clear the assembly area',12,'Assembly area ready. Mark a landing site.'),
  stop('G7','Multipurpose Ground','Mark the landing site',14,'Rescue flight confirmed. Collect medical supplies.'),
  stop('A12','Medical Sciences','Load the ambulance',10,'Ambulance loaded. Clear the polytechnic route.'),
  stop('A9','Polytechnic','Escort the last group',14,'Last group safe. Check the dining hall.'),
  stop('F8','Capitol Food Court','Recover supplies',8,'Supplies secured. The sports team needs a signal.'),
  stop('G11','Indoor Sports','Transmit the all-clear',16,'All teams accounted for. Restore the fountain relay.'),
  stop('FG','Fountain Garden','Activate extraction',12,'Extraction open. Get to Greenzee Food Court.'),
]
export const extraction:Objective={...EXIT,code:'F7',name:'Greenzee Food Court',action:'Extract',seconds:0,message:'Campus evacuation complete.'}
export const BEACON_RADIUS=4.5
export function currentArea(p:Point) {
  if(distance(p,SPAWN)<13||distance(p,{x:36,y:78})<9)return 'Main Gate'
  let nearest='Campus walk',best=Infinity
  for(const {area:b,code,name} of directory){
    const dx=Math.max(b.x-p.x,p.x-b.x-b.w,0),dy=Math.max(b.y-p.y,p.y-b.y-b.h,0)
    const d=dx*dx+dy*dy
    if(d<best){best=d;nearest=name.length>21?code+' · '+name.split(' ')[0]:name}
  }
  return nearest
}
