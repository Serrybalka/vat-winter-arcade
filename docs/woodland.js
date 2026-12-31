'use strict';
// Fir effects share the camera and pause clock of the village. Each edge has
// a narrow canvas, so the sky behind the cards is never redrawn here.
window.makeWoodland=(box,image,invalidate)=>{
 const branches=['firLeft','firRight'].map(id=>box.querySelector('#'+id).getContext('2d'));
 const animal=box.querySelector('#bunny').getContext('2d');
 const falls=makeSnowFalls();
 let frost,edge,compact,scale,origin=null;
 const sheets=[0,1,2].map(n=>{
   const page=new Image();
   page.fetchPriority=n?'low':'auto';
   page.decoding='async';page.src='./assets/hare-'+n+'.webp';
   page.decode().then(invalidate).catch(()=>{});
   return page
 });
 const hare=makeHare(sheets);
 const warm=()=>{frost=makeFrost(image);invalidate()};
 if(window.requestIdleCallback)requestIdleCallback(warm,{timeout:850});else setTimeout(warm,65);
 const W=1672,H=941,branchWidth=280;
 // The portrait view looks towards the left chalet. Bring the near right
 // tree back into the composition along its own irregular outer branches.
 function nearTree(){
   const paper=document.createElement('canvas'),mask=document.createElement('canvas');
   paper.width=mask.width=branchWidth;paper.height=mask.height=H;
   const c=paper.getContext('2d'),m=mask.getContext('2d');
   const contour=[[0,46],[90,63],[132,97],[186,71],[240,121],[265,74],[311,120],[342,106],
    [387,145],[433,93],[467,130],[550,159],[578,121],[620,175],[672,165],[704,197],
    [722,184],[754,218],[766,212],[806,246],[830,245],[854,256],[884,253],[941,270]];
   c.drawImage(image,W-branchWidth,0,branchWidth,H,0,0,branchWidth,H);
   for(let j=0,k=1;j<H;j++){
     while(j>contour[k][0])k++;
     const [a,d]=contour[k-1],[b,e]=contour[k],width=d+(e-d)*(j-a)/(b-a);
     const x=branchWidth-width;
     const grad=m.createLinearGradient(x-9,0,x+23,0);
     grad.addColorStop(0,'transparent');grad.addColorStop(1,'white');
     m.globalAlpha=Math.min(1,j/109);m.fillStyle=grad;m.fillRect(0,j,branchWidth,1)
   }
   c.globalCompositeOperation='destination-in';c.drawImage(mask,0,0);
   return paper
 }
 function fit(ctx,w,h,dx,dy,kx,ky,dpr){
   const el=ctx.canvas;
   el.style.width=w+'px';el.style.height=h+'px';
   el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);
   const rx=el.width/w,ry=el.height/h;
   ctx.setTransform(kx*rx,0,0,ky*ry,dx*rx,dy*ry)
 }
 function resize(w,h,sx,sy,dpr,narrow){
   compact=narrow;
   const x=compact?Math.min(1.02,w/759):sx;
   const y=compact?Math.min(h/H,1.14*x):sy;
   branches[0].canvas.hidden=compact;
   if(compact&&!edge)edge=nearTree();
   for(let j=0;j<2;j++){
     if(!j&&compact)continue;
     const ctx=branches[j];
     fit(ctx,x*branchWidth,H*y,j?x*(branchWidth-W):0,0,x,y,Math.min(2,dpr));
     ctx.canvas.classList.toggle('feather',y*H<h-1)
   }
   // The foreground bunny stays round even on an ultrawide display.
   scale=compact?Math.min(w/522,1.13):Math.max(.82,Math.min(1.75,Math.sqrt(sx*sy)*1.12));
   const margin=compact?Math.min(.168*w,152*scale):Math.max(142*scale,164*sx);
   const base=compact?20*scale:Math.max(21*scale,22*sy);
   const bw=margin+165*scale,bh=base+182*scale;
   fit(animal,bw,bh,bw-margin,bh-base,scale,scale,Math.min(2.4,Math.max(dpr,1.8)));
 }
 function clear(c){
   c.save();c.resetTransform();c.clearRect(0,0,c.canvas.width,c.canvas.height);c.restore()
 }
 // The hare goes behind the lowest spruce boughs, below the hanging tip.
 const fringe=new Path2D('M-191 -193H66L54 -113Q40 -93 42 -84L54 -92L50 -75L58 -83Q62 -71 75 -74L82 -62L86 -69Q89 -56 99 -59L98 -50L105 -56L115 -41L128 -44L136 -32L151 -31L161 -15L164 30H-191Z');
 function draw(t,still){
   for(let j=compact?1:0;j<2;j++){
     const ctx=branches[j],side=j?'right':'left';clear(ctx);
     if(compact)ctx.drawImage(edge,W-branchWidth,0);
     if(frost)frost(ctx,t,side);
     if(!still)falls(ctx,t,side,compact)
   }
   clear(animal);
   if(!sheets[0].naturalWidth)return;
   if(origin===null)origin=t;
   animal.save();animal.clip(fringe);
   hare(animal,t-origin,still);
   animal.restore()
 }
 return {resize,draw}
};
// Snow response is taken from each real branch, never from a rectangular
// screen-space glitter emitter. Keep fine, unmoving relief in a cached layer.
function makeFrost(image){
 const W=247,H=889,TAU=Math.PI*2;
 const {abs,sin,cos,min,max}=Math;
 function layer(w,h,read=false){
   const el=document.createElement('canvas');el.width=w;el.height=h;
   return el.getContext('2d',{willReadFrequently:read})
 }
 function glow(tint,sharp){
   const g=layer(64,64),p=g.createRadialGradient(32,32,0,32,32,32);
   for(const [f,a] of (sharp?[[0,1],[.105,1],[.17,.77],[.27,.31],[.6,.062],[1,0]]:
                             [[0,.9],[.16,.52],[.39,.24],[.7,.06],[1,0]]))
     p.addColorStop(f,'rgba('+tint+','+a+')');
   g.fillStyle=p;g.fillRect(0,0,64,64);
   if(sharp){
     const line=g.createLinearGradient(3,0,61,0);
     line.addColorStop(0,'#e6fcff00');line.addColorStop(.5,'#fbffffe5');line.addColorStop(1,'#e6fcff00');
     g.translate(32,32);g.rotate(-.27);g.fillStyle=line;
     for(let i=0;i<2;i++){
       g.save();g.translate(-32,-32);g.fillRect(3,30.7,58,2.6);g.restore();g.rotate(Math.PI*.5);g.scale(.73,1)
     }
   }
   return g.canvas
 }
 const flash=glow('201,240,255',true),near=glow('151,201,255',false),amber=glow('255,182,89',false);
 const src=layer(W*2,H,true);
 src.drawImage(image,0,0,W,H,0,0,W,H);
 src.drawImage(image,1672-W,0,W,H,W,0,W,H);
 let pixels;
 try{pixels=src.getImageData(0,0,2*W,H).data}catch{return ()=>{}}
 const stride=8*W;
 function build(right){
   let seed=right?2901:675;
   const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   const cold=[],lights=[],caps=[],needles=[];
   const tmp=layer(W,H),ink=tmp.createImageData(W,H),a=ink.data;
   const plate=layer(W*2,H*2);
   const ox=right?W:0,dx=right?-1:1;
   let next=0;
   for(let y=3;y<H-4;y++){
     const limit=min(W-2,95+y*.189);
     for(let xx=1;xx<limit;xx++){
       const x=right?W-1-xx:xx,k=y*stride+4*(ox+x),r=pixels[k],g=pixels[k+1],b=pixels[k+2];
       if(y>844+xx*.169||b<25)continue;
       if(r>230&&g>144&&b<210&&r>b+36&&k>next){
         if(!lights.some(q=>abs(q.x-x)+abs(q.y-y)<7))lights.push({x,y,v:rand(),phase:rand()*TAU});
         next=k+12
       }
       if(r<8||g<15||g>220||b<g+5)continue;
       const up=pixels[k+1-3*stride],dn=pixels[k+1+3*stride];
       const l=pixels[k+1-8],rt=pixels[k+1+8];
       const detail=g-.25*(up+dn+l+rt),slope=abs(l-rt)+abs(up-dn);
       const snow=r>21&&b>89&&g>53&&b-r>28;
       // The side lighting catches the top plane and the rim, not the sky.
       const rim=up<g-10&&dn>up;
       const edge=snow&&rim&&detail>1;
       const diff=snow?1.12*detail+4+rand()*18-8:detail*.57;
       if(slope>6||snow){
         const j=(y*W+x)*4;
         if(diff>0){
           a[j]=snow?182:72;a[j+1]=snow?224:128;a[j+2]=snow?255:154;
           a[j+3]=min(99,diff*(snow?1.68:1.04))
         }else{
           a[j]=3;a[j+1]=15;a[j+2]=37;a[j+3]=min(66,-diff*2.35)
         }
       }
       if(snow){
         const level=min(1,(g-34)/112);
         if(rand()<(edge ? .29 : .104)){
           const j=(y*W+x)*4;
           a[j]=217;a[j+1]=239;a[j+2]=255;
           a[j+3]+=6+rand()**2*(edge?123:82)*(.5+level*.5)
         }
         if(g>67&&rand()<(edge ? .026 : .0045)*(.45+level)){
           const period=3.35+6*rand();
           cold.push({x,y,level,period,phase:period*rand(),w:.22+.42*rand(),size:2.55+5.25*rand()})
         }
         if(edge&&level>.36&&rand()<.009)caps.push({x,y,r:15+rand()*19,p:rand()*TAU});
       }else if(g<63&&r<72&&g>13&&slope>14&&rand()<.013){
         const direction=dx*(.18+rand()*.72),len=3+rand()*4.6;
         needles.push({x,y,direction,len})
       }
     }
   }
   tmp.putImageData(ink,0,0);plate.scale(2,2);
   plate.drawImage(tmp.canvas,0,0);
   plate.lineCap='round';
   const twigs=[new Path2D(),new Path2D(),new Path2D()];
   for(const {x,y,direction,len} of needles){
     const reach=sin(direction),drop=cos(direction);
     // Rim-lit fir sprays, attached to the dark portions under the snow shelf.
     for(let n=0;n<6;n++){
       const angle=direction+(n%2?1:-1)*(.33+rand()*.67),stem=n*len*.077,
             u=x+reach*stem,v=y+drop*stem,d=len*(.26+.54*rand());
       const xx=u+sin(angle)*d,yy=v+cos(angle)*d;
       if(xx<0||xx>=W||yy>=H)continue;
       const k=(yy|0)*stride+((xx|0)+ox)*4;
       if(pixels[k]<9||pixels[k+1]>80||pixels[k+2]<24)continue;
       const tw=twigs[n%3];tw.moveTo(u,v);tw.lineTo(xx,yy);
     }
   }
   for(let i=0;i<twigs.length;i++){
     plate.lineWidth=[.84,.5,.61][i];
     plate.strokeStyle=['#030d21ad','#9ac6e054','#54918f70'][i];
     plate.stroke(twigs[i])
   }
   return {plate:plate.canvas,cold,lights,caps}
 }
 const sides={left:build(false),right:build(true)};
 return function frost(ctx,t,side){
   const {plate,cold,caps,lights}=sides[side];
   ctx.save();if(side==='right')ctx.translate(1672-W,0);
   ctx.drawImage(plate,0,0,W,H);ctx.globalCompositeOperation='lighter';
   for(const {x,y,r,p} of caps){
     ctx.globalAlpha=.044+.032*sin(t*1.64+p+cos(t*.73+y*.03));
     ctx.drawImage(near,x-r,y-r*.47,r*2,r*.94)
   }
   for(const {x,y,v,phase} of lights){
     const pulse=.5+.5*cos(t*(1.41+v)+phase+sin(t*.66+.04*x));
     const r=7.6+7*v+3*pulse;
     ctx.globalAlpha=.11+.23*pulse*pulse;
     ctx.drawImage(amber,x-r,y-r,2*r,2*r)
   }
   for(const q of cold){
     const u=((t+q.phase)%q.period)/q.w;
     if(u>=1)continue;
     const v=sin(Math.PI*u),shimmer=v*v*(.16+.84*v*v);
     const r=q.size*(.54+.46*shimmer);
     ctx.globalAlpha=(.46+.47*q.level)*shimmer;
     ctx.drawImage(flash,q.x-r,q.y-r,2*r,2*r)
   }
   ctx.restore()
 }
}
// Snow dislodged from the firs. Coordinates are the snowy upper edges
// of successive boughs, traced on the original 1672 by 941 panorama.
function makeSnowFalls(){
 const {sin,cos,sqrt,exp,min,max,PI}=Math;
 const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
 let seed=6257;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 // Small reusable sprites: a soft icy clod, a plume and a contact shadow.
 function tile(size,draw){
   const el=document.createElement('canvas');el.width=el.height=size;
   const g=el.getContext('2d');g.translate(size/2,size/2);
   draw(g);return el
 }
 function air(a,b){
   return tile(64,g=>{
     const fill=g.createRadialGradient(0,0,0,0,0,32);
     fill.addColorStop(0,a);fill.addColorStop(.43,b);fill.addColorStop(1,'#b6d6ff00');
     g.fillStyle=fill;g.fillRect(-32,-32,64,64)
   })
 }
 const mist=air('#ffffffef','#d0e7ffa0'),shadow=air('#0a2245bb','#0d2f6d80');
 const chunks=Array.from({length:5},()=>tile(80,g=>{
   const fill=g.createRadialGradient(-6,-19,1,1,-1,35);
   for(const [at,col] of [[0,'#ffffff'],[.34,'#e1f3ff'],[.53,'#b3d5ff'],[.78,'#79a4e0'],[1,'#476ca4']])fill.addColorStop(at,col);
   g.beginPath();
   for(let j=0;j<32;j++){
     const a=j*PI/16,r=25+rand()*8;
     g.moveTo(r*cos(a)+6,r*.78*sin(a));g.arc(r*cos(a),r*.78*sin(a),4+rand()*4,0,PI*2)
   }
   g.moveTo(32,0);g.ellipse(0,0,32,24,0,0,PI*2);g.fillStyle=fill;g.fill();
   for(let k=0;k<93;k++){
     const a=rand()*2*PI,r=sqrt(rand())*32;
     g.fillStyle=rand()<.46?'#ffffffbb':'#649fdf56';
     g.beginPath();g.arc(r*cos(a),r*.78*sin(a),rand()*1.7+.35,0,2*PI);g.fill()
   }
 }));
 // The same analytic particle trajectories are used on slow and fast devices.
 const flakes=Array.from({length:147},()=>({
   a:rand()*2-1,up:rand(),size:rand()**3,life:rand(),drift:rand(),spark:rand()
 }));
 const right=[
   [[1626,109],[1621,192],[1605,281],[1584,366],[1566,478],[1544,509],[1536,607],[1517,640],[1503,743],[1494,818],[1487,883]],
   [[1632,472],[1611,590],[1603,748],[1584,821],[1576,898]],
   [[1594,285],[1580,371],[1567,477],[1548,507],[1540,604],[1520,636],[1504,741],[1493,826],[1478,884]],
   [[1640,582],[1624,746],[1594,789],[1575,849],[1562,899]]
 ];
 const left=[
   [[79,128],[71,205],[76,250],[91,341],[99,463],[113,492],[129,581],[137,624],[146,737],[162,826],[179,886]],
   [[47,447],[59,592],[81,722],[101,801],[116,856]],
   [[109,352],[107,467],[120,495],[137,586],[146,626],[168,696],[176,754],[197,797],[218,868],[228,885]]
 ];
 // Impacts transfer only part of the momentum. A soft crust lifts, rolls
 // outwards and breaks free again, leaving a little powder on the branch.
 function cascade(nodes,at,dir,radius){
   const events=[];
   let t=at;
   for(let i=0;i<nodes.length-1;i++){
     const [x,y]=nodes[i],[bx,by]=nodes[i+1];
     const r=radius*(.57+.43*exp(-i*.22))*(.94+.14*rand());
     const wait=i?.10+.075*rand():.34,dy=by-y;
     const duration=sqrt(2*dy/(1230+rand()*280));
     const roll=dir*(3+rand()*2);
     events.push({initial:!i,x,y,bx,by,r,t,dir,wait,duration,roll,spin:dir*(.55+rand()*1.35),
       art:chunks[Math.floor(rand()*5)],salt:Math.floor(rand()*100),ground:i===nodes.length-2});
     t+=duration+wait
   }
   return events
 }
 const L=[...cascade(left[0],4.74,1,12),...cascade(left[1],15.7,1,13),...cascade(left[2],25.44,1,11.4)];
 const R=[...cascade(right[0],.28,-1,11.7),...cascade(right[1],10.4,-1,13.4),...cascade(right[2],20.26,-1,12.2),...cascade(right[3],29.83,-1,13)];
 const mobile=[...cascade(right[2].slice(4),.26,-1,16),...cascade(right[3],4.98,-1,16),
   ...cascade(right[1],10.3,-1,15.2),...cascade(right[0].slice(5),15.67,-1,15.7)];
 let g;
 function puff(img,x,y,w,h,opacity){
   g.globalAlpha=opacity;g.drawImage(img,x-w,y-h,w*2,h*2)
 }
 function piece(img,x,y,r,angle,alpha,squash=1){
   g.save();g.translate(x,y);g.rotate(angle);g.scale(1,squash);
   puff(img,0,0,r,r,alpha);g.restore()
 }
 function scatter(x,y,t,k,ev,loose){
   if(t<0||t>1.17)return;
   const side=ev.dir;
   const n=loose?14:ev.ground?42:31,scale=k/10;
   // Soft suspended ice crystals lose horizontal speed much faster than the fragments.
   for(let j=0;j<n;j++){
     const f=flakes[ev.salt+j],age=t-f.spark*.08;
     if(age<=0)continue;
     const u=age/((loose?.39:.49)+f.life*(loose?.29:.56));
     if(u>=1)continue;
     const dx=(f.a*1.35+(loose?.65:.33))*side;
     const a=(1-exp(-age*3.4))*scale;
     const alpha=(1-u*u)*smooth(age/.045);
     const z=loose?.55:1;
     const b=ev.ground&&!loose;
     if(j<7){
       const w=k*(.4+u*1.55+f.drift*.52)*z;
       puff(mist,x+dx*a*15*z,y-f.up*a*17*z+(b?0:age*age*22),w,w*(b?.53:.86),alpha*(loose?.22:.42));
     }else{
       const big=j%6===0;
       const px=x+dx*a*36*z+sin(11*age+j)*age*2;
       const fall=b?164:big?250:92;
       const py=y-(10+f.up*(b?80:56))*z*age+age*age*fall*(.58+f.size*.58);
       const strength=alpha*(b?smooth((y+6-py)/7):1);
       if(strength<.02)continue;
       const r=(.57+f.size*1.3)*(1-u*.5)*scale**.7;
       if(big)piece(ev.art,px,py,r*2.7,.3+age*7,strength);
       else {
         g.globalAlpha=strength;g.fillStyle=f.spark>.3?'#effaff':'#b9dafe';
         g.beginPath();g.arc(px,py,r,0,2*PI);g.fill();
         if(f.spark>.74&&u<.51)puff(mist,px,py,r*3.2,r*3.2,.37*strength)
       }
     }
   }
 }
 function paint(e,clock){
   const {x,y,bx,by,t,wait,duration,r,dir,art,roll,spin,ground}=e;
   const since=clock-t,flight=since-wait,hit=flight-duration;
   if(since<(e.initial?-.31:0)||hit>1.24)return;
   if(since>=0&&flight<1)scatter(x+roll,y+1,since-.06,r,e,true);
   if(hit<0){
     const u=max(0,flight/duration),w=smooth(since/wait),fade=e.initial?smooth((since+.31)/.36):smooth(since/.072);
     const px=x+roll*w+(bx-x-roll)*u+.8*dir*sin(PI*u);
     const py=y-r*.26+3*w+(by-y-3)*u*u;
     const pinch=1-.48*(1-smooth(w+u))-.28*smooth((u-.92)/.08);
     if(u<.23)puff(shadow,x,y+1.6,r*1.75,r*.46,.46*fade*(1-u/.23));
     if(u>.84)puff(shadow,bx,by+1,r*1.6,r*.43,.48*smooth((u-.84)/.16));
     if(u>0){
       for(let j=0;j<6;j++){
         const f=flakes[e.salt+30+j],v=max(0,u-(.025+.21*f.life)*u);
         piece(art,px+dir*r*u*f.a*1.36,py-(by-y)*(u*u-v*v),r*(.09+.13*f.size),j+v,.85)
       }
     }
     piece(art,px,py,r,spin*(.14*w+.77*u),fade,pinch)
   }else{
     const settle=smooth(1-hit/(ground?1.18:.56));
     if(settle>0){
       const bounce=exp(-hit*8)*sin(30*hit);
       puff(shadow,bx,by+2,r*1.9,r*.46,.58*settle);
       piece(art,bx,by-1.6+bounce*2,r*1.22,dir*.14,.83*settle,.43+.12*bounce);
     }
     scatter(bx,by-1,hit,r,e,false)
   }
 }
 return function fall(ctx,seconds,side,compact=false){
   if(compact&&side==='left')return;
   g=ctx;g.save();
   const period=compact?20.86:34.79,clock=seconds%period;
   for(const e of compact?mobile:side==='left'?L:R)paint(e,clock);
   g.restore()
 }
}
// Five ten-second visits. The atlas contains shaded poses from a 3-D rig.
// Sequences reuse the same landings; translations and snow follow the live clock.
function makeHare(images){
 const {min,max,sin,cos,floor,PI}=Math,tau=2*PI;
 const clips={
 // CLIPS
hop:[0,16],
settle:[16,15],
front:[31,13],
idle:[44,11],
scratch:[55,14],
rub:[69,10],
scan:[79,21],
lookUp:[100,19],
sneeze:[119,19],
wash:[138,21],
wipe:[159,17],
crouch:[176,17],
dig:[193,12],
push:[205,20],
wave:[225,18],
salute:[243,12],
jump:[255,23],
 };
 const clamp=u=>min(1,max(0,u)),mix=(a,b,u)=>a+(b-a)*u;
 function ease(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
 const frame=(action,u)=>{
   const [start,n]=clips[action];
   return start+Math.round(clamp(u)*(n-1))
 };
 // End times, motion, repetitions (a negative number plays it in reverse).
 const acts=[
   [[2.10,'scratch'],[3.58,'rub',4],[4.12,'scratch',-1],[5.50,'scan'],[6,'idle']],
   [[2.95,'lookUp'],[3.52,'lookUp',0],[4.43,'sneeze'],[5.46,'scan'],[6,'idle']],
   [[2.35,'wash'],[4.64,'wipe',3],[5.39,'wash',-1],[6,'idle']],
   [[2.19,'crouch'],[3.84,'dig',4],[4.67,'push'],[5.31,'crouch',-1],[6,'idle']],
   [[2.64,'jump'],[3.48,'wave'],[5.16,'salute',3],[6,'wave',-1]]
 ];
 function action(k,t){
   let a=1.54;
   for(const [b,name,n=1] of acts[k]){
     if(t<b){
       let u=(t-a)/(b-a)*Math.abs(n);u-=floor(u);
       return frame(name,n>0?u:1-u)
     }
     a=b
   }
   return frame('idle',0)
 }
 function pose(k,t){
   let id,reverse=false,lift=0,offset=0;
   if(t<1.04||t>=7.32){
     reverse=t>=7.32;
     const a=clamp((reverse?t-7.32:t)/1.04),v=a*2;
     const u=v<1?v:v-1;
     id=frame('hop',u);
     const flight=4*u*(1-u);
     // A shallow first stride, then a longer bound out of the branches.
     lift=flight*((v<1)!==reverse?17:28);
     offset=(reverse?a:1-a)*194
   }else if(t<1.54){
     id=frame('settle',(t-1.04)/.5)
   }else if(t<6){
     id=action(k,t);
     if(k===4){
       const u=clamp((t-1.72)/.75);
       lift=4*u*(1-u)*40;
       offset=-21*sin(PI*u)
     }
   }else if(t<6.82){
     reverse=t>=6.41;
     id=frame('front',1-Math.abs(t-6.41)/.41)
   }else{
     reverse=true;id=frame('settle',1-(t-6.82)/.5)
   }
   return {id,offset,lift,reverse}
 }
 let g;
 function oval(x,y,rx,ry,c){
   g.beginPath();g.ellipse(x,y,rx,ry,0,0,tau);g.fillStyle=c;g.fill()
 }
 function glow(x,y,w,h,rgba){
   g.save();g.translate(x,y);g.scale(w,h);
   const p=g.createRadialGradient(0,0,0,0,0,1);
   p.addColorStop(0,rgba);p.addColorStop(1,'#699fe400');
   oval(0,0,1,1,p);g.restore()
 }
 function spray(age,x,y,strength=1,dir=1){
   if(age<=0||age>.68)return;
   g.save();
   for(let j=0;j<24;j++){
     const dt=age-.071*(j%3);if(dt<0)continue;
     const f=clamp(dt/(.28+.09*(j%4)));
     const scale=1-f;
     if(scale<=0)continue;
     const u=x+dir*strength*dt*(13+111*(.5+.5*cos(j*87)));
     const v=y-4*f*(1-f)*(5+17*strength*(.5+.5*sin(j*91)));
     g.globalAlpha=scale;
     if(j%5===0)glow(u,v,10+dt*21,6+dt*15,'#ecfbff9c');
     else oval(u,v,.66+j%3*.55,.57+j%3*.64,'#f3fcff')
   }
   g.restore()
 }
 function flake(t){
   if(t<1.6||t>3.9)return;
   const a=clamp((t-1.6)/1.48),b=ease(3.42,3.8,t);
   // The flake lands on the raised nose before the sneeze.
   const x=-23.5-15*(1-a)+14*sin(a*PI*2)*(1-a);
   const y=-71-99*(1-a);
   g.save();g.translate(x,y);g.rotate(3*a);
   g.globalAlpha=ease(1.6,1.85,t)*(1-b);
   glow(0,0,14,14,'#90dcffee');
   g.strokeStyle='#f7ffff';g.lineCap='round';g.lineWidth=1.45;
   for(let j=0;j<6;j++){
     g.beginPath();g.moveTo(0,0);g.lineTo(0,6);g.moveTo(-2,3);
     g.lineTo(0,4.45);g.lineTo(2,3);g.stroke();g.rotate(PI/3)
   }
   g.restore()
 }
 function snowball(t){
   if(t<2.1||t>5.87)return;
   const r=ease(2.1,3.76,t)*10.7;
   const a=clamp((t-4.17)/1.58),d=1-(1-a)**2;
   const x=-35-r*.78-61*d,y=-r+2.25-5*Math.abs(sin(PI*3*a))*(1-a);
   g.save();g.globalAlpha=1-ease(5.4,5.87,t);
   glow(x,3,1.6*r+.1,4.5,'#132b60eb');
   const p=g.createRadialGradient(x-.26*r,y-.5*r,.1,x,y,r*1.1+.2);
   p.addColorStop(0,'white');p.addColorStop(.51,'#d7efff');p.addColorStop(1,'#7194cc');
   oval(x,y,r,r,p);
   for(let j=0;j<29;j++){
     const ang=2.4*j-d*6,u=.93*r*Math.sqrt(j/30);
     oval(x+u*cos(ang),y+u*sin(ang),.7,.67,j%2?'#ffffffb0':'#6f8fc647')
   }
   g.restore()
 }
 return function drawHare(ctx,clock,still=false){
   const t=still?1.54:clock%10,k=still?0:floor(clock/10)%5;
   if(t>8.36)return;
   g=ctx;
   const {id,lift,reverse,offset}=pose(k,t);
   const page=images[floor(id/100)];
   if(!page?.naturalWidth)return;
   const x=offset,y=-.12*max(0,offset);
   g.save();g.translate(x,y);
   const height=lift/42;
   g.globalAlpha=1-height*.48;
   glow(4,1,52+height*13,8+height*4,'#10204be6');
   glow(0,1,34,4,'#061029cf');g.globalAlpha=1;
   g.save();g.translate(0,-lift);
   if(reverse)g.scale(-1,1);
   const size=224/1.48;
   g.drawImage(page,(id%10)*224,(floor(id/10)%10)*224,224,224,-size*.5,-204/1.48,size,size);
   g.restore();
   g.restore();
   spray(t-.52,105,-11,.82);spray(t-1.04,17,0,.65);
   spray(t-7.33,-12,0,.66,-1);spray(t-7.84,82,-11,.76,-1);
   if(k===1){
     flake(t);
     spray(t-3.68,-36,-46,1.1,-1);
   }else if(k===3){
     for(let j=0;j<8;j++)spray(t-2.27-j*.21,-28,0,.52,j%2?-1:1);
     snowball(t)
   }else if(k===4){
     spray(t-1.76,6,0,.7);spray(t-2.47,-13,0,.9,-1);spray(t-2.47,12,0,.9)
   }
 }
}
