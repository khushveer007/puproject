import type { Building, Facade } from '../game/campus'
import { type Brush, box, face, fill, lettering, line, oval, plane, rng } from './paint'

// Sun wall, shaded wall, trim, shadow, sign. Warm stone, repeated brow bands
// and cool green glazing tie separate wings into a single campus.
const swatches:Record<Facade,string[]>={
  college:['#e3b489','#a27764','#ffdcab','#7f584b','#934f3d'],
  library:['#f2cfb3','#ac826e','#ffe8c9','#9c7664','#a0463a'],
  hostel:['#dfb98f','#aa7961','#f6d5ad','#80594a','#2e645f'],
  hospital:['#f0d4bd','#b29584','#ffefd9','#95665e','#226461'],
  studio:['#c7b69f','#786f68','#efdec0','#554f46','#be6438'],
  hall:['#b8b9ad','#778683','#dfd8bf','#415761','#266470'],
  service:['#daa365','#845441','#f5d491','#74533d','#285955'],
  temple:['#f5c679','#aa6137','#ffe6a6','#a54e2c','#9b3026'],
  food:['#ca7542','#80422e','#ebaa6d','#6c3a29','#a63b2b'],
}
const names:Record<string,string>={C1:'PARUL UNIVERSITY',A1:'ENGINEERING & TECHNOLOGY',E2:'PARUL SEVASHRAM HOSPITAL',A23:'SUBHASH CHANDRA BOSE BHAWAN',A12:'MEDICAL SCIENCES',C2:'ADMISSIONS',A19:'PARUL INSTITUTE OF TECHNOLOGY',A24:'BHAGAT SINGH BHAWAN',A25:'C. V. RAMAN CENTRE'}
export const storey=(b:Building)=>b.facade==='hall'?57:b.facade==='hostel'?38:45
export function exterior(c:Brush,b:Building){
  const w=b.w*16,d=b.h*16,style=b.facade,level=storey(b),h=level*b.floors+14
  const [lit,shade,trim,dark,accent]=swatches[style]
  const random=rng(623+w*7+d*13+b.code.charCodeAt(0)+(Number(b.code.slice(1))||0))
  const isDining=style==='food', isHall=style==='hall', glass=style==='studio'
  const title=names[b.code]??(b.code+'  '+b.name.toUpperCase())
  box(c,0,0,w,d,h,'#ae977d',lit,shade)
  for(const dir of [1,-1] as const){
    const front=dir===1,len=front?w:d
    const light=front?trim:lit
    face(c,front?-d:w-d,front?d/2:(w+d)/2,dir,()=>{
      fill(c,'#523933',0,-7,len,8);fill(c,'#786353',0,-9,len,3)
      fill(c,'#54403566',0,-h,len,9)
      const bays=Math.max(2,Math.round(len/(glass?22:isDining?44:34)))
      const step=(len-12)/bays
      for(let floor=0;floor<b.floors;floor++){
        const y=-level*(floor+1)
        fill(c,light,0,y-3,len,5);fill(c,'#2e262542',0,y+2,len,3)
        if(style==='hostel'||isDining)fill(c,front?'#735142':'#583d32',5,y+5,len-10,level-9)
        if(isHall)for(let i=5;i<len;i+=6)fill(c,'#384e562e',i,y+3,1,level-5)
        for(let i=0;i<bays;i++){
          const x=6+Math.floor(step*i),width=Math.floor(step)-(glass?1:6)
          const top=y+(glass?1:isHall?8:8),high=glass?level-2:isHall?17:level-17
          fill(c,dark,x-2,top-2,width+4,high+5)
          fill(c,'#17252c',x,top,width,high)
          for(let pane=0;pane<(glass?1:2);pane++){
            const half=glass?width:width/2
            const px=x+pane*half+1
            const warm=random()>.93
            fill(c,warm?'#c88a55':front?'#456465':'#2b444a',px,top+2,half-2,high-4)
            fill(c,warm?'#f5c678':front?'#66847c':'#405961',px,top+3,half-2,high*.38)
            if(!glass)fill(c,'#233333',px,top+high*.52,half-1,2)
            else for(let k=0;k<3;k++)line(c,'#9bbfb13a',px,top+15+k*3,px+half-3,top+7+k*3,2)
          }
          if(!glass){
            fill(c,'#3f282955',x-3,top+high+5,width+7,3)
            fill(c,light,x-3,top+high+1,width+7,3)
          }
          if(style==='hostel'||isDining){
            fill(c,front?lit:shade,x+width+2,y+3,5,level-2)
            for(let r=0;r<width;r+=4)fill(c,'#293435',x+r,y+level-12,1,10)
            fill(c,'#232d2c',x-1,y+level-13,width+3,2)
            if(floor>0&&random()>.61){
              const col=['#e5974c','#a9c4bd','#9b5440','#446e8a'][Math.floor(random()*4)]
              fill(c,col,x+4,y+level-13,10,10);fill(c,'#f3e1b765',x+4,y+level-6,10,2)
            }
          }
          if(isHall||style==='hospital'||style==='college'&&i%3===0){
            fill(c,'#342c295f',x-4,y-2,3,level+2);fill(c,light,x-6,y-2,3,level+2)
          }
        }
      }
      if(isDining){
        for(let x=5;x<len-11;x+=11){
          fill(c,x%2?'#ad3934':'#edac45',x,-38,11,12)
          fill(c,x%2?'#e6643c':'#f2d588',x,-38,11,4)
        }
      }
      if(!front){
        if(style==='hospital'||glass||style==='library')for(const x of [0,len-8])fill(c,dark,x,-h,8,h)
        const span=Math.min(116,len-14)
        fill(c,'#1a2729',len/2-span/2-1,-h+2,span+2,18);fill(c,accent,len/2-span/2,-h+2,span,15)
        lettering(c,b.code+'  /  PU',len/2,-h+10,span-8,12,'#f7e2b6')
        return
      }
      const cx=len/2,m=Math.min(len*.45,116)
      if(style==='library'){
        const panel=Math.min(len*.65,195)
        fill(c,'#6e4139',cx-panel/2-10,-h,panel+20,h-1)
        fill(c,'#b14f39',cx-panel/2-8,-h,panel+16,h-1)
        fill(c,'#e4c1ab',cx-panel/2,-h,panel,h-10)
        fill(c,'#b28a77',cx-panel/2+8,-h+10,panel-16,h-61)
        fill(c,'#efd4b7',cx-panel/2+10,-h+13,panel-20,h-66)
        lettering(c,title,cx,-h*.64,panel-35,19,'#a65032')
        if(b.code==='C1')lettering(c,'CENTRAL LIBRARY',cx,-h*.64+18,panel-42,12,'#654938')
      }else if(style==='hospital'){
        const x=cx-m/2
        fill(c,'#ba8a7e',x,-h,m,h)
        fill(c,'#efd5bf',x+6,-h,m-12,h)
        for(let y=-h+10;y<-56;y+=level){
          fill(c,'#744f46',x+12,y,m-24,29);fill(c,'#476367',x+15,y+3,m-30,24)
          for(let j=18;j<m-12;j+=12)fill(c,trim,x+j,y,2,29)
        }
        fill(c,'#196864',cx-15,-h+4,30,30);fill(c,'#f7e5bb',cx-10,-h+16,20,6);fill(c,'#f7e5bb',cx-3,-h+9,6,20)
      }
      const door=Math.min(m,58)
      fill(c,dark,cx-door/2-4,-43,door+8,44);fill(c,'#172325',cx-door/2,-39,door,40)
      for(const side of [-1,1]){
        const x=cx+side*door/4
        fill(c,'#36525a',x-door/4+2,-35,door/2-4,34)
        fill(c,'#557375',x-door/4+2,-33,door/2-4,11);fill(c,'#fbce95',cx+side*4,-20,1,8)
      }
      if(style!=='library'){
        const span=Math.min(len-6,Math.max(76,title.length*8))
        fill(c,'#332e29',cx-span/2-1,-60,span+2,21)
        fill(c,accent,cx-span/2,-59,span,18)
        lettering(c,title,cx,-51,span-7,14,'#fff3cf')
      }
    })
  }
  // Recessed flat roof, perimeter coping and roof equipment.
  box(c,0,-h,w,d,6,'#e9d6b4',trim,shade)
  plane(c,'#715445',0,-h+1,w-14,d-14)
  plane(c,isHall?'#849698':'#b6a48b',0,-h+5,w-18,d-18)
  if(isHall||isDining){
    for(let x=12;x<w-16;x+=9)line(c,'#48555b68',x-10,-h+x/2+5,x-d+12,-h+(x+d)/2-7,2)
  }else if(style==='temple'){
    const ox=(w-d)/2,oy=(w+d)/4-h
    for(let i=0;i<9;i++)box(c,ox,oy-36+i*-5,75-i*7,75-i*7,10,trim,lit,dark)
    fill(c,'#83452c',ox,oy-106,2,22)
    for(let i=0;i<16;i++)fill(c,'#e37b33',ox+i,oy-106+i/3,1,11-i*.6)
  }else{
    for(let j=0;j<Math.min(4,Math.floor((w-30)/38));j++){
      const x=24+j*34,y=-h+30+j*17
      box(c,x,y,26,18,13,'#dfd3b8','#baa888','#776a58')
      oval(c,'#534e44',x+4,y-2,9,5);oval(c,'#888572',x+4,y-2,6,3)
    }
    if(style==='hostel'){
      for(const x of [-12,14]){
        const lift=(w+d)/4-h-4,u=(w-d)/2+x
        fill(c,'#243235',u-12,lift-19,25,19);oval(c,'#263438',u,lift,12,6)
        for(let i=0;i<=18;i+=6)oval(c,'#374749',u,lift-i,12,5)
        oval(c,'#5c6b68',u,lift-19,12,6);oval(c,'#1d2828',u,lift-20,5,2)
      }
    }else if(w>180&&d>145){
      for(let i=0;i<Math.min(8,Math.floor((w-55)/32));i++)for(let j=0;j<2;j++){
        const x=22+32*i,v=d-56-28*j
        box(c,x-v,(x+v)/2-h,30,24,5,'#335161','#676e66','#37444c')
        for(let k=0;k<=24;k+=8)line(c,'#86a9af85',x-v-k,(x+v+k)/2-h-5,x-v-k+30,(x+v+k)/2-h+10)
      }
    }
  }
  const size=Math.min(85,w*.6),x=(w-size)/2-d,y=(w-size)/4+d/2
  for(let i=0;i<3;i++)box(c,x-4+i,y+1-i*2,size+8-2*i,19-i*4,2,'#d5c6aa','#9d8b75','#6b6052')
  if(!isDining){
    for(const i of [0,size-5])box(c,x+i-12,y+i/2+6,5,5,42,trim,lit,shade)
    box(c,x-3,y-41,size+6,19,5,trim,accent,dark)
    if(style==='library')face(c,x-21,y-34,1,()=>lettering(c,b.code+'  •  PARUL',size/2,-3,size-4,9,'#fce4bc'))
  }
}
