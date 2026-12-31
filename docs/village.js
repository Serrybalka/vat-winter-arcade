'use strict';
// The scene and its scenery use a single projection. Only the bottom strip
// changes, leaving the full sky and landscape on the static image layer.
window.villageScene=(()=>{
 const box=document.querySelector('#village'),land=box.parentElement;
 const image=box.querySelector('img'),screen=box.querySelector('canvas'),ctx=screen.getContext('2d');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const W=1672,H=941,strip=311;
 let active=true,inView=true,last=null,elapsed=0,dirty=true;
 let woodland,smoke,children,loaded=false,worldRight=W;
 function resize(){
   const w=box.clientWidth,h=box.clientHeight;
   if(!w||!h)return false;
   // On a phone the centre crop would hide the chalet, so follow the
   // left-hand hillside and keep the full run inside the viewport.
   const compact=w<=950;
   const sx=compact?Math.min(1.11,w/699):w/W;
   const sy=compact?Math.min(sx*1.12,h/H):Math.min(h/H,1.26*sx);
   const left=compact?-Math.max(0,Math.min(214*sx,280*sx-w*.09)):0;
   worldRight=(w-left)/sx;
   image.style.width=(sx*W)+'px';image.style.height=(sy*H)+'px';
   image.style.left=left+'px';
   image.classList.toggle('feather',sy*H<h-1);
   const dpr=Math.min(2.4,Math.max(1.4,devicePixelRatio||1),2880/w);
   const zone=Math.ceil(sy*strip);
   screen.style.height=zone+'px';
   screen.width=Math.round(w*dpr);screen.height=Math.round(zone*dpr);
   const dx=screen.width/w,dy=screen.height/zone;
   ctx.setTransform(dx*sx,0,0,dy*sy,dx*left,dy*(zone-sy*H));
   woodland?.resize(w,h,sx,sy,dpr,compact);
   return true
 }
 function paint(){
   if(!loaded||!active||!inView||document.hidden)return;
   if(dirty&&!resize())return;
   dirty=false;
   ctx.save();ctx.resetTransform();ctx.clearRect(0,0,screen.width,screen.height);ctx.restore();
   smoke(ctx,elapsed,worldRight);children(ctx,elapsed);
   woodland?.draw(elapsed,motion.matches)
 }
 function show(on){
   if(active===on)return;
   active=on;box.hidden=!on;land.classList.toggle('villageOn',on);
   last=null;dirty=true
 }
 function step(now,paused){
   if(!loaded||!active||!inView||document.hidden||paused){last=null;return}
   if(!dirty&&(motion.matches||(last!==null&&now-last<32)))return;
   if(last!==null&&!motion.matches)elapsed+=Math.max(0,(now-last)/1000);
   last=now;paint()
 }
 function invalidate(){dirty=true;last=null}
 if('ResizeObserver' in window)new ResizeObserver(invalidate).observe(box);
 if('IntersectionObserver' in window){
   new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;invalidate()},{rootMargin:'75px'}).observe(screen)
 }
 window.addEventListener('resize',invalidate);
 document.addEventListener('visibilitychange',invalidate);
 motion.addEventListener?.('change',invalidate);
 function init(){
   if(!image.naturalWidth||loaded)return;
   smoke=makeChimneys(image);children=makeSledHill();loaded=true;
   woodland=window.makeWoodland?.(box,image,invalidate);
   paint()
 }
 if(image.complete)init();else image.addEventListener('load',init,{once:true});
 return {step,show};
// The coordinates here are pixels on the original 1672 × 941 winter panorama.
function makeChimneys(image){
 const {max,min,sin,cos,floor,ceil}=Math;
 function layer(w,h){
   const canvas=document.createElement('canvas');
   canvas.width=w;canvas.height=h;
   return canvas.getContext('2d')
 }
 function smooth(t){t=min(1,max(0,t));return t*t*(3-2*t)}
 // Rebuild the static mountain/forest behind each column from adjacent scenery.
 // Feathered profiles trace only the wisps in the original illustration.
 function scenery(x,y,w,h,profile,shift,opacity){
   const bg=layer(w,h),mask=layer(w,h),a=mask.createImageData(w,h);
   for(let j=0,k=1;j<h;j++){
     while(k<profile.length-1&&j>profile[k][0])k++;
     const [j0,c0,r0]=profile[k-1],[j1,c1,r1]=profile[k],t=(j-j0)/(j1-j0);
     const mid=c0+t*(c1-c0),r=r0+t*(r1-r0);
     for(let i=0;i<w;i++){
       a.data[(j*w+i)*4+3]=255*opacity*smooth((r-Math.abs(i-mid))/max(1.4,.46*r))*smooth(j/5)
     }
     const [dx,dy]=shift(j);
     bg.drawImage(image,x+dx,y+j+dy,w,1,0,j,w,1)
   }
   mask.putImageData(a,0,0);
   bg.globalCompositeOperation='destination-in';bg.drawImage(mask.canvas,0,0);
   return ctx=>ctx.drawImage(bg.canvas,x,y)
 }
 const patches=[
   scenery(252,674,93,104,[[0,54,10],[15,53,28],[33,47,37],[50,41,27],[63,39,26],[80,34,19],[92,30,14],[104,28,5]],
     j=>[j<56?92:33,5*smooth((j-38)/20)],.985),
   scenery(1347,740,63,67,[[0,23,9],[14,24,21],[32,30,20],[45,31,17],[53,36,13],[67,37,5]],
     j=>[-29,7*smooth((j-16)/20)],.96)
 ];
 // A multi-octave tile, sampled in two drifting coordinate systems per plume.
 const grain=new Float32Array(65536);
 let seed=953;
 for(let f=8,amp=1;f<=64;f*=2,amp*=.55){
   const map=Float32Array.from({length:f*f},()=>((seed=Math.imul(seed,16807)>>>0)/2147483648-1)*amp);
   const span=256/f,weight=Float32Array.from({length:span},(_,i)=>smooth(i/span));
   for(let y=0;y<256;y++){
     const b=floor(y/span)*f,d=(b+f)%map.length,t=weight[y%span];
     let index=y*256;
     for(let a=0;a<f;a++){
       const c=(a+1)%f,lo=map[b+a]*(1-t)+map[d+a]*t,hi=map[b+c]*(1-t)+map[d+c]*t;
       for(let i=0;i<span;i++)grain[index++]+=lo+(hi-lo)*weight[i]
     }
   }
 }
 function noise(x,y){
   const i=floor(x),j=floor(y),u=x-i,v=y-j;
   const a=i&255,b=(i+1)&255,c=(j&255)<<8,d=((j+1)&255)<<8;
   return (grain[c+a]*(1-u)+grain[c+b]*u)*(1-v)+(grain[d+a]*(1-u)+grain[d+b]*u)*v
 }

 const vents=[
   [280,778,132,1,.70,0], [1384.5,807,104,5,.68,161],
   [496,821,33,8,.35,0],[740.5,860,29,3,.32,0],[1042.5,866,32,12,.37,0],
   [1092.5,855,39,15,.36,0],[1209.5,847,28,21,.34,0]
 ];
 let col=298;
 for(const v of vents.slice(2)){
   const [x,y,h]=v;
   patches.push(scenery(x-7,y-23,14,23,[[0,7,5],[12,7,6],[23,7,3]],()=>[9,0],.92));
   v[5]=col;col+=Math.ceil(1.2*h)+2
 }
 const atlas=layer(col,136);
 const sheet=atlas.createImageData(col,136),rgba=sheet.data;
 return function draw(ctx,time,worldRight){
   for(const patch of patches)patch(ctx);
   rgba.fill(0);
   for(const [x,y,H,phase,opacity,left] of vents){
     if(x-H*.6>worldRight)continue;
     const W=ceil(H*1.2),t=time*(.96+.06*cos(phase))+phase;
     for(let j=0;j<H;j++){
       const z=(j+.5)/H,age=z*(3.74+z*1.28);
       const clock=t-age;
       const wind=.125+.105*sin(.49*time-age*.29)+.046*cos(.8*time-age*.45);
       const drift=z*(wind*(.36+z)+.065*sin(clock*1.8)+.026*sin(3.43*clock));
       const mid=W*.5+H*drift;
       const gain=opacity*(1-smooth(z*.99))*(1-.22*z);
       if(gain<.002)continue;
       const radius=(.032+.183*z)*H*(1+.11*sin(4*clock));
       const off=(H-1-j)*col+left;
       const first=max(0,floor(mid-radius*1.7)),last=min(W,ceil(mid+radius*1.7));
       const v=clock*30,wobble=sin(clock*2.7)*11+phase*52,swirl=min(1,z*4);
       for(let i=first;i<last;i++){
         const u=(i+.5-mid)/radius;
         const X=u*24+wobble;
         const bend=noise(X*.55+t*8,v*.82);
         const fiber=noise(X+bend*13,v+17*bend);
         const curl=noise(64+X*1.65+fiber*9,v*1.8-t*14);
         const q=u+(.07+.37*swirl)*bend+.08*fiber;
         const shape=1-q*q+(.14+.24*swirl)*fiber+.12*curl;
         if(shape<=0)continue;
         const a=gain*smooth(shape*.88)*max(.48,1+.31*fiber+.1*curl);
         const lum=18*fiber-19*q-24*z;
         const p=(off+i)*4;
         rgba[p]=191+lum;rgba[p+1]=211+.74*lum;rgba[p+2]=245+lum*.36;
         rgba[p+3]=a*255
       }
     }
   }
   atlas.putImageData(sheet,0,0);
   for(const [x,y,H,,,left] of vents){
     const W=ceil(H*1.2);ctx.drawImage(atlas.canvas,left,0,W,H,x-W*.5,y-H,W,H)
   }
 }
}
// Coordinates in the panorama. y is the level of the runners on the snow.
// The packed path runs along the near snowbank. The footpath curves behind it.
function makeSledHill(){
 const {sin,cos,PI,abs,pow,min,max,sqrt,atan2}=Math,turn=2*PI;
 const clip=t=>max(0,min(t,1)),mix=(a,b,t)=>a+(b-a)*t;
 function ease(a,b,x){const t=clip((x-a)/(b-a));return t*t*(3-2*t)}
 const begin=276,finish=612,span=finish-begin,cycle=17.7,run=5.85;
 const along=x=>clip((x-begin)/span);
 const ground=x=>892+38*(1-pow(1-pow(along(x),1.56),3.48))+.95*sin(x/25)-1.9*Math.exp(-((x-445)**2)/150);
 const path=(x,far=0)=>ground(x)-far*(2.3+12.7*pow(max(0,sin(PI*along(x))),1.45));
 const incline=(x,far)=>atan2(path(x+9,far)-path(x-9,far),18);
 // Integrated speed profile, accelerating into the steeper section and coasting to a stop.
 function descent(t){
   const u=clip(t/run);
   return begin+span*(.5-.5*cos(PI*u)-.024*sin(turn*u)*sin(PI*u))
 }
 const gear=[
  {coat:['#ff9983','#ee3045','#8c0f39'],hat:['#ffada0','#ff3840','#9b1337'],wool:['#fffcdc','#fcdfac','#ed9072'],leg:'#243c76',size:1},
  {coat:['#ffeb90','#ffae14','#c44313'],hat:['#98d9ff','#247ae5','#242d74'],wool:['#fffddb','#ff6930','#ad192c'],leg:'#1c4271',size:.94},
  {coat:['#a4fff2','#12cbb7','#046079'],hat:['#fdb5ff','#b34ac6','#5b227c'],wool:['#fff6f6','#ff85b4','#b3286c'],leg:'#39286c',size:1.04}
 ];
 let g;
 function oval(x,y,w,h,paint,tilt=0){
   g.beginPath();g.ellipse(x,y,w,h,tilt,0,turn);g.fillStyle=paint;g.fill()
 }
 function stroke(ink,w,...points){
   g.beginPath();g.moveTo(points[0],points[1]);
   for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
   g.strokeStyle=ink;g.lineWidth=w;g.stroke()
 }
 function curve(ink,w,x,y,u,v,a,b){
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(u,v,a,b);
   g.lineWidth=w;g.strokeStyle=ink;g.stroke()
 }
 function soft(x,y,w,h,color){
   g.save();g.translate(x,y);g.scale(w,h);
   const p=g.createRadialGradient(0,0,0,0,0,1);
   p.addColorStop(0,color);p.addColorStop(1,'#19388100');
   oval(0,0,1,1,p);g.restore()
 }
 function shade(x,y,r,colors){
   const p=g.createRadialGradient(x-.36*r,y-.5*r,.12*r,x,y,1.12*r);
   p.addColorStop(0,colors[0]);p.addColorStop(.51,colors[1]);p.addColorStop(1,colors[2]);
   return p
 }
 const frost=['#ffffff','#fff1d2','#9188ae'];
 function trail(){
   const layer=document.createElement('canvas');
   layer.width=810;layer.height=148;
   g=layer.getContext('2d');g.scale(2,2);g.translate(-243,-867);
   for(const k of [-1.4,1.4]){
     for(const [dy,col,w] of [[-.4,'#16408056',1.25],[.52,'#d7eaff67',.84]]){
       g.beginPath();
       for(let x=259;x<639;x+=2)g.lineTo(x,ground(x)+dy+k+.3*sin(x*.11));
       const p=g.createLinearGradient(259,0,639,0);
       p.addColorStop(0,'transparent');p.addColorStop(.15,col);p.addColorStop(.82,col);p.addColorStop(1,'transparent');
       g.lineWidth=w;g.strokeStyle=p;g.stroke()
     }
   }
   for(let j=0;j<39;j++){
     const x=269+j*8.45+sin(j*3.4),y=path(x,1)+1.2*cos(j*PI);
     oval(x,y+.58,2,.75,'#e1f3ff66',.2);
     oval(x,y,2.1,.77,'#16377270',.2)
   }
   return layer
 }
 const tracks=trail();
 // Pose changes are continuous at the crest and at the bottom. The rider
 // steps off the seat, turns round and pulls the same sledge back uphill.
 function pose(t,i){
   const kit=gear[i],phase=i*2.7;
   const exit=ease(run+.08,run+1.12,t),mount=ease(cycle-1.22,cycle-.04,t);
   const walk=exit-mount,dir=cos(PI*(ease(run+.18,run+.91,t)-ease(cycle-1.11,cycle-.41,t)));
   const tow=ease(run+.4,run+1.54,t)-ease(cycle-1.48,cycle-.2,t);
   const back=clip((t-run-1)/(cycle-run-2));
   const uphill=back-.06/turn*sin(turn*back);
   const sx=t<run?descent(t):finish-(span-32)*uphill-32*mount;
   const x=sx-32*tow;
   const speed=t<run?(descent(t+.04)-descent(t-.04))/.08:0;
   const lift=clip((sx-435)/44),hop=4*lift*(1-lift)*(4+i*.92)*(1-walk);
   const step=(finish-x)*PI/8.45;
   const pace=walk*(1-ease(cycle-1.42,cycle-.94,t))*ease(run+.58,run+1.3,t);
   const twist=incline(sx,walk)+(lift>0&&lift<1?(lift-.5)*hop*.112:0);
   const size=kit.size*(.97+.19*along(x)-.17*walk);
   return {i,t,phase,kit,step,pace,dir,walk,x,sx,speed,hop,twist,size,
           y:path(x,walk)-hop,sy:path(sx,walk)-hop}
 }
 function sledge(q){
   const {dir,sx,sy,twist,size,walk}=q;
   g.save();g.translate(sx,sy);g.rotate(twist);g.scale(size,size);
   // As it turns, the far runner swings into view.
   const facing=dir<0?-1:1,depth=1-abs(dir);
   g.scale(facing*(1-depth*.55),1);
   for(let k=0;k<2;k++){
     g.save();g.translate(k?0:1.5,k?0:-2.2);
     stroke('#5a2331',1.42,-8,-4.6,-7.2,-1,6.8,-1,7.7,-4.6);
     stroke('#ff9a37',.69,-7.8,-4.3,-7.1,-1.7,6.8,-1.7,7,-4.4);
     g.beginPath();g.moveTo(-12,.05);g.lineTo(8,.05);g.quadraticCurveTo(14,.05,14.4,-5.7);
     g.strokeStyle='#4d2142';g.lineWidth=1.6;g.stroke();
     g.strokeStyle=k?'#eb3938':'#a0353d';g.lineWidth=.96;g.stroke();
     stroke('#e6f4ff',.64,-11,.7,7.8,.7,11,.05);
     g.restore()
   }
   stroke('#56273d',2.6,-10,-4.4,10,-4.4);
   stroke('#ef8136',1.6,-10,-5.1,10,-5.1);
   stroke('#ffe7a0',.9,-9.6,-5.96,9.85,-5.96);
   if(walk>.45){
     for(let j=-9;j<11;j+=4)stroke('#7f3629',.64,j,-6,j+.6,-4.7)
   }
   g.restore();
   if(walk>.12){
     const x1=q.x+6*size,y1=q.y-14*size+sin(q.step)*1.2;
     const x2=sx-12*size,y2=sy-4.8*size;
     g.save();g.globalAlpha*=walk;
     const bow=(y1+y2)*.5+3+(1-walk)*9;
     curve('#472c46',1.12,x1,y1,(x1+x2)/2,bow,x2,y2);
     curve('#f6cf8b',.58,x1,y1-.5,(x1+x2)/2,bow-.5,x2,y2-.5);
     g.restore()
   }
 }
 function coatSleeve(ax,ay,bx,by,hx,hy,kit,back){
   const {coat,wool}=kit;
   stroke('#1f153e9c',5.7,ax,ay,bx,by,hx,hy);
   stroke(back?coat[2]:coat[1],5.05,ax,ay,bx,by,hx,hy);
   if(!back)stroke(coat[0],1.05,ax-.6,ay-1,bx-.55,by-1,hx-.15,hy-1);
   oval(hx,hy,2.32,2.52,shade(hx,hy,2.55,wool),-.25);
   oval(hx+.95,hy-1.2,1.33,1.28,wool[1])
 }
 function leg(q,side,hip){
   const {walk,step,pace,kit,dir}=q,foot=cos(step)*side,lift=max(0,side*sin(step));
   // Heel-toe gait. The foot on the ground is planted as the other knee lifts.
   const heel=side*1.6+5.1*foot*pace;
   const bx=mix(side<0?13:10.4,heel,walk);
   const by=mix(side<0?-6.5:-4,-2.35-4.25*lift*pace+.35*side,walk);
   const ax=-2.3*dir+side,px=(bx+ax)/2,py=(by+hip)/2;
   const bend=sqrt(max(0,6.75**2-((bx-ax)**2+(by-hip)**2)/4));
   const kx=mix(4.5+side,px-bend*.86,walk),ky=mix(-10.6,py-(1.4+2.35*lift*pace),walk);
   stroke('#111838',5.35,ax,hip,kx,ky,bx,by);
   stroke(kit.leg,4.52,ax,hip,kx,ky,bx,by);
   stroke('#738cb3',.93,ax-.3,hip-.7,kx-.1,ky-1.55,bx-.4,by-1.18);
   stroke('#e9c3aa',4.25,bx,by-1.3,bx,by-1.01);
   oval(bx+dir,by+.62,3.55,1.87,'#191a32',-.12*dir);
   stroke('#b9865c',.66,bx-dir,by+2,bx+3.45*dir,by+1.74)
 }
 function head(q,beat){
   const {kit,dir,t,phase,walk}=q,cap=kit.hat;
   g.save();g.rotate(.05*sin(t*5+phase)-.06*dir);
   // Hood, fringe, cheeks and a three-quarter turn towards the slope.
   oval(-.45*dir,-.35,6.2,6.36,'#351e36');
   oval(.98*dir,.26,5.25,5.37,shade(1.7*dir,0,5.83,['#fff1c8','#fba568','#ba5a4f']));
   oval(2.35*dir,1.43,1.71,1.17,'#fc644a99');
   const blink=(t+phase)%3.29<.1;
   for(const side of [-1,1]){
     const a=4.26*dir+side*1.95;
     if(abs(a)>5.27)continue;
     oval(a,-.08,.82,blink ? .16 : 1.16,'#251636');
     if(!blink)oval(a+.06,-.53,.29,.34,'white')
   }
   oval(dir*5.7,.9,.95,.85,'#ffb578');
   curve('#852537',.57,2.3*dir,2.06,3.36*dir,3.41,4.7*dir,1.96);
   oval(-dir*4.77,-.2,1.91,2.69,cap[2]);
   oval(-dir*4.62,-.19,1.3,1.94,cap[1]);
   g.rotate(-.08*dir);
   g.save();g.beginPath();g.rect(-9,-12,18,9.3);g.clip();
   oval(-.46*dir,-4.34,6.99,5.81,shade(0,-5,7.05,cap));
   g.restore();
   curve(cap[0],.85,-6,-6.14,0,-4.4,5.8,-6.36);
   for(let x=-5;x<=5;x+=2)stroke('#fff5cb55',.53,x,-5,x*.84,-7.3);
   stroke('#4e335d99',3.3,-5.96,-2.85,5.85,-2.85);
   stroke(kit.wool[1],2.96,-5.98,-3.18,5.91,-3.18);
   stroke(kit.wool[0],.74,-6.1,-3.95,5.95,-3.95);
   const px=-dir*(2.01+(1-walk)*.89)+beat*.62;
   oval(px,-10.65,2.95,2.69,shade(px,-10.9,3.05,frost));
   g.restore()
 }
 function rider(q){
   const {t,step,phase,pace,speed,walk,hop,x,y,size,twist,dir,i,kit}=q;
   const beat=sin(step)*pace,move=speed/103,flutter=sin(10*t+phase);
   const bob=move*.48*sin(x*.15)+.85*abs(beat);
   const hip=mix(-7.35,-14.1,walk)-bob;
   const wave=(ease(.78,1.62,t)-ease(4.08,4.86,t))*(.91+.09*sin(8*t+i*3));
   g.save();g.translate(x,y);g.rotate(twist*(1-walk));g.scale(size,size);
   const tilt=(.05-.23*move)*(1-walk)-(.19+.05*beat)*walk+.12*hop/5;
   const shoulder=-2.25*dir+tilt*7;
   const neck=hip-9.08;
   const far=shoulder+dir*3;
   coatSleeve(far,neck+2,far+dir*(4.5+2*beat),neck+3.58-7*wave,far+dir*(7+3*beat),neck+4-12*wave,kit,true);
   leg(q,-1,hip);leg(q,1,hip);
   // A wool scarf billows in the wake, then droops when the sled slows.
   const trail=-(dir*(9+8*move)),tail=neck+(4.2-6*move)+1.6*flutter;
   const start=shoulder-3*dir;
   curve(kit.wool[2],3.54,start,neck-.46,start+trail*.62,tail-2.9*flutter,start+trail,tail);
   curve(kit.wool[1],2.62,start,neck-.93,start+trail*.62,tail-.5-2.9*flutter,start+trail,tail-.43);
   stroke(kit.wool[0],1.55,start+trail,tail,start+trail+dir*1.3,tail-.3);
   g.save();g.translate(-2.2*dir,hip);g.rotate(tilt);
   oval(0,-3.7,6.68,7.23,'#241736a8');
   oval(0,-4.1,6.24,7.14,shade(0,-4.1,7,kit.coat));
   for(const k of [-5.8,-2.79,.1]){
     curve(kit.coat[2],.72,-5.47,k,0,k+2.56,5.48,k);
     curve(kit.coat[0],.59,-5.72,k+.45,-3.5,k+1.37,-2,k+1.45)
   }
   stroke('#ffdf9a',.66,dir*3.8,-7,dir*4.34,-.16);g.restore();
   g.save();g.translate(shoulder,neck-5.73);head(q,beat);g.restore();
   curve(kit.wool[2],4.6,shoulder-4.65,neck-.44,shoulder,neck+.83,shoulder+4.4,neck-.62);
   curve(kit.wool[1],3.03,shoulder-4.8,neck-1.19,shoulder,neck+.06,shoulder+4.53,neck-1.32);
   curve(kit.wool[0],.7,shoulder-4.8,neck-2.35,shoulder,neck-1,shoulder+4.51,neck-2.55);
   const raise=i===1?.93*wave:i===2?.18*wave:.71*wave;
   const handX=mix(5.8-raise*15.3,6+beat*1.7,walk),handY=mix(hip-4-raise*10.65,hip+beat,walk);
   coatSleeve(shoulder-2.68*dir,neck+2.32,mix(shoulder+1.2-7.5*raise,shoulder+3.9,walk),hip-3.1-raise*6.2,handX,handY,kit,false);
   g.restore()
 }
 // Analytic snow puffs: each one retains its point of emission as it drifts.
 function powder(q){
   if(q.t>run+.65)return;
   for(let j=0;j<34;j++){
     const life=.22+.42*((j*17%29)/29);
     const age=(q.t+(j*.129)%life)%life,at=q.t-age;
     if(at<=0||at>=run)continue;
     const x=descent(at),v=descent(at+.01)-x;
     if(v<.1||x>440&&x<477)continue;
     const f=1-age/life;
     const px=x-9*q.size-(j%8+3)*age*2;
     const py=ground(x)+sin(19*j)*1.5-(j%9+3)*5.85*age*f;
     g.globalAlpha=f*min(.98,v*1.1);
     if(j%5===0)soft(px,py,8.5,4.4,'#def4ffce');
     else oval(px,py,.51+.47*f,.49+.62*f,'#f3fcff')
   }
   g.globalAlpha=1
 }
 return function sledHill(ctx,time){
   g=ctx;g.save();g.lineCap='round';g.lineJoin='round';
   g.drawImage(tracks,243,867,405,74);
   const kids=gear.map((_,i)=>pose((time+cycle*i/3+2.49)%cycle,i)).sort((a,b)=>b.walk-a.walk||a.y-b.y);
   for(const q of kids){
     soft(q.sx,path(q.sx,q.walk)+1,19+q.hop,3.2+q.hop*.24,'#0e1845c4');
     soft(q.x+4,path(q.x,q.walk)+1,14,3.7,'#10204e9a');
     sledge(q);rider(q);powder(q)
   }
   g.restore()
 }
}
})();
