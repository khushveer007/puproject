import type { Point, Rect } from './map'

// Coordinates are game metres. Positive y runs through the gate towards PIT.
export const WORLD: Rect = { x: -162, y: -236, w: 368, h: 411 }
export type Facade = 'college' | 'library' | 'hostel' | 'hospital' | 'hall' | 'food' | 'studio' | 'service' | 'temple'
export type Surface = 'football' | 'tennis' | 'volleyball' | 'basketball' | 'cricket' | 'track' | 'riding' | 'pool' | 'parking' | 'garden' | 'water'
export type Building = Rect & { code: string; name: string; floors: number; facade: Facade }
export type Grounds = Rect & { code: string; name: string; surface: Surface }
export type Address = Point & { code: string; name: string; group: string; area: Rect }
export const buildings: Building[] = []
export const grounds: Grounds[] = []
const block = (code: string, name: string, x: number, y: number, w: number, h: number, floors=3, facade: Facade='college') => {
  buildings.push({code, name, x, y, w, h, floors, facade})
}
const plot = (code: string, name: string, surface: Surface, x: number, y: number, w: number, h: number) => {
  grounds.push({code, name, surface, x, y, w, h})
}
const hall = (n: number, name: string, x: number, y: number, w=13, h=11, floors=4) =>
  block('H'+n, name, x, y, w, h, floors, 'hostel')

// Gate, administration, engineering and the two routes past the fenced park.
block('C1', 'Central Library & University Office', -6, 40, 16, 17, 3, 'library')
block('C2', 'Admissions & Placement', 7, 69, 14, 6, 2, 'library')
block('C3', 'International Relations', -4, -2, 15, 13, 3, 'library')
block('A1', 'PIET Engineering', 0, 19, 10, 15)
block('A2', 'PIET Diploma Studies', -29, 42, 17, 13)
block('A3', 'PIET D Block', -32, 18, 23, 16, 4)
block('A4', 'Institute of Pharmacy', 51, 69, 13, 6, 2)
block('F7', 'Greenzee Food Court', 24, 0, 24, 6, 1, 'food')
block('F2', 'Central Canteen', 54, 2, 14, 8, 1, 'food')
block('F3', 'Indian Salt', -33, -1, 16, 10, 1, 'food')
block('V1', 'Gate Security', 11, 87, 8, 10, 1, 'service')
block('TS', 'Transport Office', 50, 88, 12, 9, 1, 'service')
block('C4', 'HR & Administration', -31, 69, 15, 6, 2, 'library')
block('A14', 'Business Administration', -11, 68, 12, 7, 3)
plot('P1', 'Visitors’ Parking', 'parking', -68, 69, 30, 9)
plot('P2', 'Staff Two-Wheeler Parking', 'parking', -120, 59, 13, 18)
plot('G1', 'Basketball Courts', 'basketball', -31, -41, 19, 29)
plot('VB', 'Volleyball Court', 'volleyball', -8, -41, 15, 16)
plot('TC', 'Tennis Court', 'tennis', -8, -23, 15, 11)
block('GYM', 'Parul Gym', -32, -55, 14, 9, 1, 'hall')
block('WS', 'PIET Mechanical Workshop', -13, -55, 21, 9, 1, 'hall')
plot('MP', 'Watcher’s Park', 'garden', 23, 26, 26, 29)
plot('G3', 'PU Football Ground', 'football', -92, -1, 40, 58)
block('A13', 'Institute of Ayurved', -90, -30, 35, 19)
plot('GY', 'Palm Walk', 'garden', -72, -55, 18, 18)
block('A15', 'Management Studies', -94, -56, 17, 15, 4)

// West residences and the Ayurveda precinct.
hall(27, 'Milkha Bhawan A', -146, 30, 23, 18)
hall(28, 'Kalpana Bhawan A', -135, 11, 20, 13)
hall(29, 'Kalpana Bhawan B', -135, -6, 20, 13)
block('A16', 'Architecture & Research', -148, -38, 36, 25, 3, 'studio')
plot('P6', 'Architecture Parking', 'parking', -148, -56, 36, 11)
block('A17', 'Homoeopathy & Research', -149, -119, 23, 17)
block('E4', 'Homoeopathy Hospital', -149, -95, 23, 18, 3, 'hospital')
block('A18', 'Ayurved & Research', -148, -164, 21, 17)
block('E3', 'Khemdas Ayurved Hospital', -148, -142, 21, 16, 2, 'hospital')
block('F4', 'Utopia Food Court', -119, -154, 13, 17, 1, 'food')
plot('P5', 'North Staff Parking', 'parking', -119, -127, 12, 35)
hall(25, 'Atal Bhawan A1', -148, -219, 17, 28, 5)
hall(26, 'Atal Bhawan A2', -126, -219, 17, 28, 5)
hall(32, 'Atal Bhawan B', -96, -217, 16, 26, 5)
hall(34, 'Tagore Bhawan C', -74, -217, 17, 26, 5)
hall(36, 'Rani Laxmibai Bhawan B', -51, -221, 16, 29, 5)
plot('G8', 'Cricket Nets', 'cricket', -29, -219, 20, 31)
plot('G6', 'North Practice Ground', 'track', -95, -164, 22, 39)
block('G11', 'Indoor Sports Complex', -65, -164, 20, 35, 2, 'hall')
block('A23', 'Subhash Chandra Bose Bhawan', -95, -102, 31, 25, 4, 'library')
plot('P7', 'Academic Staff Parking', 'parking', -60, -102, 14, 25)
block('A24', 'Bhagat Singh Bhawan', -33, -91, 19, 19, 4)
block('A25', 'C. V. Raman Centre', -9, -102, 18, 30, 4, 'studio')
block('A28', 'Lakshya 2047', -34, -161, 19, 19, 3, 'studio')
block('A27', 'Library Extension', -9, -161, 18, 19, 3, 'library')
plot('P4', 'Bus Parking & Pick-up', 'parking', -34, -137, 43, 19)
hall(33, 'Azad Bhawan', 20, -164, 25, 42, 5)
block('A22', 'Design & Fine Arts', 24, -219, 22, 29, 3, 'studio')
block('A26', '24 Frames Studio', -2, -217, 18, 25, 2, 'studio')
plot('G7', 'Multipurpose Ground', 'track', 61, -224, 54, 39)
block('A29', 'Performing Arts', 63, -159, 25, 14, 2, 'hall')
block('SM', 'Campus Supermart', 93, -158, 20, 12, 1, 'food')

// Hospital frontage, nursing colleges and staff lanes.
block('E1', 'Parul Ayurved Hospital', 62, 43, 10, 18, 3, 'hospital')
block('E2', 'Parul Sevashram Hospital', 84, 22, 29, 35, 4, 'hospital')
block('F1', 'Sevashram Food Court', 84, 4, 29, 10, 1, 'food')
block('A5', 'PIET Diploma & Gymnasium', 62, 23, 10, 15)
block('A6', 'Institute of Nursing', 131, 27, 21, 15)
block('A7', 'J. N. Homoeopathic Medical College', 131, 4, 21, 17, 4)
block('A8', 'Pharmacy & Research', 158, 4, 18, 20)
block('A9', 'Parul Polytechnic Institute', 159, -39, 17, 34)
block('A10', 'School of Pharmacy', 131, -24, 22, 17)
block('T', 'Campus Temple', 89, -18, 10, 8, 1, 'temple')
block('M1', 'Student Mess', 103, -20, 12, 10, 1, 'food')
for (let i=0;i<3;i++) block('Q'+(4+i), 'Staff Quarters '+(4+i), 131+i*16, 51, 12, 12, 2, 'hostel')
plot('P8', 'Medical Parking & EV Charging', 'parking', 159, 31, 17, 13)
block('E6', 'Cancer Hospital Site', 159, -102, 17, 24, 2, 'hospital')
block('A11', 'Medical Library & Insights', 131, -102, 22, 24, 3, 'library')
block('A12', 'Medical Sciences & Symphony Hall', 131, -163, 36, 33, 4, 'hospital')
plot('BOTA', 'Jay Sudha Botanical Garden', 'garden', 132, -222, 39, 39)
plot('G5', 'PU Cricket Ground', 'cricket', 181, -220, 19, 48)
plot('G2', 'PU Training Ground', 'football', 181, -162, 19, 37)
plot('EQ', 'Equestrian Arena', 'riding', 182, -106, 18, 36)
plot('STP', 'Water Treatment Plant', 'water', 184, -53, 13, 24)

// Group the individual residences as on the guide.
for (let i=0;i<3;i++) hall(1+i,'Shastri Bhawan '+'ABC'[i],61+i*8,-23,6,12,3)
hall(4,'Marie Curie Residence',86,-40,12,13)
for(let i=0;i<3;i++) hall(5+i,'Sarojini Bhawan '+'ABC'[i],102+i*9,-54,7,24)
for(let i=0;i<3;i++) hall(8+i,'Indira Bhawan '+'ABC'[i],131+i*9,-53,7,21)
hall(11,'Albert Einstein Residence',88,-101,12,12,5)
for(let i=0;i<3;i++) hall(12+i,'Kalam Bhawan '+'ABC'[i],61+i*9,-101,7,12)
hall(15,'Tagore Bhawan A',22,-101,23,12,5)
hall(16,'Tagore Bhawan B',22,-84,23,14,5)
plot('G4','Kabaddi Ground','track',22,-53,23,35)
plot('FG','Fountain Garden','garden',61,-55,20,26)
plot('S1','Swimming Pool','pool',61,-84,19,12)
hall(17,'Dhyan Bhawan',61,-137,26,19)
hall(18,'Janki Bhawan',94,-137,19,19)
block('F8','Capitol Food Court',89,-84,24,11,1,'food')
block('Q1','Staff Quarters 1',104,-101,10,12,2,'hostel')
block('Q2','Staff Quarters 2',170,-163,6,13,2,'hostel')
block('Q3','Staff Quarters 3',170,-144,6,13,2,'hostel')
for(let i=0;i<4;i++) hall(19+i,'Teresa Bhawan '+'ABCD'[i],181, -18+i*20,18,13)
hall(23,'Shakuntala Bhawan A',18,-12,12,8)
hall(24,'Shakuntala Bhawan B',34,-12,12,8)
hall(35,'Rani Laxmibai Bhawan A',132,-122,22,8)
block('C5','Hostel Office',158,-122,17,8,2,'service')
plot('G9','South Tennis Courts','tennis',131,-70,21,9)
plot('G10','South Volleyball Court','volleyball',155,-70,21,9)

// The PIT campus sits across the approach road.
plot('P3','Student Parking','parking',-26,88,32,16)
block('A19','Parul Institute of Technology',3,121,27,28,4,'library')
block('A20','Vikram Sarabhai Centre',-22,120,17,20,3,'studio')
block('A21','Applied Sciences',-12,156,27,13,3)
block('E5','J. N. Medical College Hospital',47,147,20,20,3,'hospital')
block('F5','PIT Canteen',-40,120,12,14,1,'food')
block('F6','PIT Food Court',-40,139,12,21,1,'food')
block('B1','Central Bank of India',53,119,13,14,1,'service')
hall(30,'Sardar Bhawan A',-62,133,16,14)
hall(31,'Sardar Bhawan B',-62,151,16,14)
plot('AG','Agriculture Greenhouse','garden',-24,145,17,6)

export const entranceFor = (b: Rect):Point => ({x:b.x+b.w/2, y:b.y+b.h+2})
const groups:Record<Facade,string>={college:'Academic',library:'Academic',hostel:'Residences',hospital:'Medical',hall:'Academic',food:'Dining',studio:'Academic',service:'Services',temple:'Gardens'}
export const directory: Address[] = [
  ...buildings.map(b=>({ ...entranceFor(b),code:b.code,name:b.name,area:b,
    group:b.code==='G11'?'Sports':b.code==='A12'?'Medical':b.code.startsWith('C')?'Services':groups[b.facade] })),
  ...grounds.map(g=>({ x:g.x+g.w/2, y:g.y+g.h-(['basketball','football','garden'].includes(g.surface)?4.6:.85),code:g.code,name:g.name,area:g,
    group:g.surface==='parking'||g.surface==='water'?'Services':g.surface==='garden'?'Gardens':'Sports' })),
  {code:'MAIN',name:'Main Gate',group:'Services',x:36,y:86,area:{x:16,y:77,w:40,h:5}},
  {code:'NORTH',name:'Exit Gate',group:'Services',x:-84,y:76,area:{x:-90,y:79,w:12,h:3}},
].sort((a,b)=>a.code.localeCompare(b.code,'en',{numeric:true}))
export const address = (code:string) => directory.find(a=>a.code===code)!

// Tree belts between the grounds and neighbouring countryside.
export const borders:Rect[]=[
  {x:-162,y:81,w:91,h:97},{x:75,y:81,w:131,h:97},
  {x:-162,y:-236,w:368,h:5},{x:-162,y:-231,w:5,h:312},
  {x:202,y:-231,w:4,h:312},
]
export const pools:Rect[]=[{x:66,y:-46,w:10,h:9},
  ...grounds.filter(p=>p.surface==='pool'||p.surface==='water').map(r=>({x:r.x+1.5,y:r.y+1.5,w:r.w-3,h:r.h-3}))]

// Shared by the renderer and both maps. Secondary walks link the courtyards.
export const avenues:Rect[]=[]
function east(x:number,y:number,to:number,w=5) {avenues.push({x,y:y-w/2,w:to-x,h:w})}
function south(x:number,y:number,to:number,w=5) {avenues.push({x:x-w/2,y,w,h:to-y})}
east(-153,-177,178,6); east(-152,-64,120,5); east(-101,-110,198,5)
east(-151,62,-123,5);east(-101,62,15,6);east(-151,-43,-103,3)
east(-41,11,-5,4);east(-37,37,5,3);east(-35,-7,15,3)
east(51,18,79,4);east(79,18,123,4);east(50,-5,121,5);east(52,64,123,5)
east(52,-86,119,3);east(124,-74,180,3);east(123,46,179,4)
east(-70,108,70,7); east(-63,115,66,3); east(-26,153,47,3)
south(-153,-217,62,4); south(-101,-224,70,6);south(-40,-172,65,6)
south(14,-174,17,6);south(54,-225,0,6);south(78,-5,63,6)
south(123,-225,-61,6);south(120,-26,69,5);south(178,-222,47,3)
south(36,98,175,8);south(-66,109,168,4);south(-26,109,165,3)
