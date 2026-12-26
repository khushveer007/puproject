import { type Grounds } from '../game/campus'
import { type Brush, box, fill, face, lettering, line, oval, project, rng } from './paint'

/** Draw each flat marking in metres before the isometric projection. */
export function recreation(c:Brush,g:Grounds){
  const p=project(g),{w,h,surface}=g
  c.save();c.transform(16,8,-16,8,p.x,p.y)
  const slab=(color:string,x:number,y:number,width:number,height:number)=>{
    c.fillStyle=color;c.fillRect(x,y,width,height)
  }
  const rect=(x:number,y:number,width:number,height:number)=>c.strokeRect(x,y,width,height)
  const arc=(x:number,y:number,rx:number,ry=rx,start=0,end=2*Math.PI)=>{
    c.beginPath();c.ellipse(x,y,rx,ry,0,start,end);c.stroke()
  }
  const path=(x:number,y:number,u:number,v:number)=>{
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  const random=rng(g.w*31+g.h)
  slab('#2f412bb0',-.25,-.25,w+.5,h+.5)
  c.strokeStyle='#fcf2cf';c.lineWidth=.105
  if(surface==='garden'){
    slab('#66813e',0,0,w,h)
    for(let i=0;i<w;i+=2)slab('#80a04755',i,0,Math.min(1,w-i),h)
    slab('#c4b58d',0,h/2-1,w,2);slab('#beb28c',w/2-1,0,2,h)
    for(const s of [-1,1])for(const t of [-1,1]){
      const x=w/2+s*w*.27,y=h/2+t*h*.27
      c.strokeStyle='#c6bc92';c.lineWidth=.24;arc(x,y,w*.15,h*.16)
      c.strokeStyle='#2d562d';c.lineWidth=.6;arc(x,y,w*.125,h*.125)
      for(let i=0;i<w*1.5;i++){
        const a=random()*Math.PI*2
        slab(['#e99f35','#e6c581','#e07558','#eaa2b7'][i%4],x+w*.125*Math.cos(a),y+h*.125*Math.sin(a),.18,.17)
      }
    }
    if(g.code==='BOTA'){
      c.strokeStyle='#dcc89a';c.lineWidth=1.4;arc(w/2,h/2,w*.4,h*.4)
      c.fillStyle='#5f753d';c.beginPath();c.arc(w/2,h/2,4,0,Math.PI*2);c.fill()
      c.strokeStyle='#eee4c1';c.lineWidth=.45;arc(w/2,h/2,4)
    }
  }else if(surface==='parking'){
    slab('#66685e',0,0,w,h)
    const across=h>w
    const step=g.code==='P3'||g.code==='P2'?1.35:4
    for(let i=0;i+step<=(across?h:w);i+=step){
      if(across)rect(.6,i,5.5,step);else rect(i,.5,step,g.code==='P4'?11:5.5)
    }
    c.setLineDash([1,.6]);path(.4,h-.65,w-.3,h-.65);c.setLineDash([])
  }else if(surface==='pool'||surface==='water'){
    slab('#ccbc92',0,0,w,h);slab('#f2eac7',1.2,1.2,w-2.4,h-2.4)
    slab(surface==='water'?'#54736a':'#338799',1.5,1.5,w-3,h-3)
    for(let i=0;i<600;i++)slab(i%2?'#afe3d14d':'#203e501c',1.5+random()*(w-3.6),1.6+random()*(h-3.4),random()*.7,.05)
    if(surface==='pool')for(let i=0;i<5;i++){
      const y=1.5+i*(h-3)/4
      c.strokeStyle='#efdfb3';path(1.5,y,w-1.5,y);c.setLineDash([.4,.4]);c.strokeStyle='#c95542';path(1.5,y,w-1.5,y);c.setLineDash([])
      if(i!==4){c.strokeStyle='#144c6699';path(2.2,y+1.13,w-2.2,y+1.13)}
    }
  }else if(surface==='football'||surface==='cricket'||surface==='track'||surface==='riding'){
    slab(surface==='riding'?'#b5835e':'#50823e',0,0,w,h)
    for(let i=0;i+3<h;i+=6)slab('#ecfca31e',0,i,w,3)
    if(surface==='football'){
      rect(1,1,w-2,h-2);path(1,h/2,w-1,h/2);arc(w/2,h/2,w*.16)
      for(const side of [false,true]){
        rect(w*.26,side?h-1-h*.17:1,w*.48,h*.17)
        rect(w*.39,side?h-1-h*.06:1,w*.22,h*.06)
        arc(w/2,side?h-1-h*.12:1+h*.12,.16)
        arc(w/2,side?h-1-h*.15:1+h*.15,w*.1,w*.1,side?Math.PI:0,side?Math.PI*2:Math.PI)
      }
    }else if(surface==='cricket'){
      arc(w/2,h/2,w/2-1,h/2-1);slab('#baa278',w/2-1.6,h/2-8,3.2,16)
      for(const y of [h/2-7,h/2+7]){path(w/2-2,y,w/2+2,y);rect(w/2-1,y-.5,2,1)}
    }else{
      c.strokeStyle=surface==='track'?'#ba654c':'#8a5938';c.lineWidth=3;arc(w/2,h/2,w/2-2,h/2-2)
      c.strokeStyle='#fff3d1b0';c.lineWidth=.09
      for(let i=0;i<5;i++)arc(w/2,h/2,w/2-.55-i*.72,h/2-.55-i*.72)
      if(surface==='riding')for(let i=0;i<5;i++)slab('#e8d9a6',w/2+(i%2?0:-4),h*.23+i*h*.13,4,.3)
    }
  }else{
    slab(surface==='tennis'?'#277966':'#b35639',0,0,w,h)
    slab('#346d96',.8,.8,w-1.6,h-1.6)
    rect(.8,.8,w-1.6,h-1.6)
    if(surface==='basketball'){
      path(.8,h/2,w-.8,h/2);arc(w/2,h/2,2.5)
      for(const side of [true,false]){
        const y=side?h-6:.8
        slab('#c45e3d',w/2-2.7,y,5.4,5.2);rect(w/2-2.7,y,5.4,5.2)
        arc(w/2,side?h-6:6,2.7);arc(w/2,side?h-1.8:1.8,7,7,side?Math.PI:0,side?Math.PI*2:Math.PI)
      }
    }else{
      const along=w>h
      if(along)c.transform(0,1,1,0,0,0)
      const a=along?h:w,b=along?w:h
      rect(1.5,b*.25,a-3,b*.5);path(.25,b/2,a-.25,b/2)
      if(surface==='tennis'){rect(1.5,.8,a-3,b-1.6);path(a/2,b*.25,a/2,b*.75)}
    }
  }
  // A dry, worn finish unifies paint, courts, grass and sand.
  for(let i=0;i<w*h*3;i++)slab(i%3?'#24342e22':'#fff1ba29',random()*w,random()*h,random()*.24+.03,.05)
  c.restore()
}

export function fieldProp(c:Brush,kind:string){
  if(kind==='goal'){
    for(let i=0;i<=84;i+=5)line(c,'#f3ede56d',i-42,i/2-55,i-42,i/2-21)
    for(let i=0;i<=32;i+=4)line(c,'#dedbd780',-42,i-55,42,i-13)
    line(c,'#fff3d8',-42,-55,42,-13,3)
    for(const x of [-42,42]){line(c,'#f1edde',x,x/2-34,x,x/2,3);line(c,'#908476',x+2,x/2-32,x+2,x/2,1)}
  }else if(kind==='hoop'){
    fill(c,'#22292c',-2,-56,4,56);fill(c,'#9ca6a8',-1,-55,1,53)
    face(c,-15,-59,1,()=>{fill(c,'#f0e5cc',0,-10,30,19);fill(c,'#c55c3a',9,-3,12,9);fill(c,'#f5dec1',11,-1,8,5)})
    oval(c,'#c24e2d',-5,-45,7,4);oval(c,'#542e21',-5,-46,5,2)
    for(let i=-5;i<=5;i+=2)line(c,'#fce8c7',i-5,-43,i*.65-5,-36)
  }else if(kind==='bench'){
    for(const x of [-14,14])fill(c,'#263536',x,x/2-8,3,10)
    box(c,-10,-16,32,10,3,'#bb8252','#674835','#443532')
    face(c,-10,-20,1,()=>{for(let i=0;i<2;i++)fill(c,'#955434',0,-8+i*4,32,3)})
  }else if(kind==='pu'){
    box(c,-38,-23,84,8,6,'#d3c797','#887359','#57473b')
    face(c,-43,-23,1,()=>{
      lettering(c,'I',7,-19,10,35,'#fff6e8');lettering(c,'PU',61,-19,41,36,'#fff6e8')
      for(let i=-10;i<=10;i++){
        const dy=Math.abs(i),top=dy<3?4-dy:Math.max(0,dy-7)
        fill(c,'#dd3634',27+i,-29+top,1,22-top-dy)
      }
    })
  }else if(kind==='bus'){
    for(const x of [-45,45]){oval(c,'#17212a',x,x/2+13,7,10);oval(c,'#949485',x,x/2+13,4,5)}
    box(c,-50,-46,132,32,38,'#eed894','#c99435','#966529')
    face(c,-82,-30,1,()=>{
      for(let i=0;i<9;i++){fill(c,'#222b32',3+i*14,-35,12,16);fill(c,'#5c797b',4+i*14,-34,10,6)}
      fill(c,'#78372b',0,-15,132,2);lettering(c,'PARUL UNIVERSITY',63,-7,98,10,'#f8e9c2')
    })
    face(c,50,36,-1,()=>{fill(c,'#293738',1,-36,30,23);fill(c,'#587274',2,-35,28,12);fill(c,'#323333',0,-4,32,4);for(const x of [2,24])fill(c,'#f5d794',x,-10,5,4)})
  }else if(kind==='bike'){
    for(const x of [-10,9])oval(c,'#1e2320',x,-x/2,4,6)
    box(c,4,-9,7,19,8,'#687779','#973e2c','#3c4242');fill(c,'#293237',-7,-11,11,4);line(c,'#c5cbab',8,-21,10,-8,2)
  }else if(kind==='exit'){
    for(const x of [-38,38])box(c,x,x/2-6,10,10,55,'#eed7b4','#f8d8ae','#a37257')
    box(c,-40,-82,91,12,12,'#ded3ad','#e8c293','#996540')
    face(c,-50,-73,1,()=>lettering(c,'EXIT GATE',45,-5,70,12,'#fff1dc'))
  }else{
    box(c,0,-4,9,9,19,'#99805b','#554835','#302e29');box(c,0,-24,10,10,4,'#f3c054','#b97c44','#705333')
    fill(c,'#242a2c',-1,-49,2,23);line(c,'#f2d173',-1,-48,7,-45,2);fill(c,'#f6da86',-3,-51,6,4)
  }
}
