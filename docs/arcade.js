
'use strict';
document.getElementById('ornaments').src=getComputedStyle(document.documentElement).getPropertyValue('--toys').trim().slice(5,-2);
function sprite(c,id,x,y,w,h=w){
  const a=document.getElementById('obj'),s=a.naturalWidth*.5;
  c.drawImage(a,id%2*s,Math.floor(id/2)*s,s,s,x-w/2,y-h/2,w,h)
}
function caption(c,x,y,txt,size=18,color='#fff',align='center'){
  c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.font='700 '+size+'px Nunito, sans-serif';c.fillText(txt,x,y)
}
function glow(c,x,y,r,color){
  const grad=c.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,color);grad.addColorStop(1,'#FFFFFF00');c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r)
}
function snowy(c,w,h,t,count=60){
 for(let i=0;i<count;i++){
  const z=(i*17.82)%1,x=(i*831.74+Math.sin(i+t*(.3+z))*12+w)%w,y=(104.37*i+t*(12+z*28))%h;
  c.beginPath();c.arc(x,y,.6+z*1.65,0,Math.PI*2);c.fillStyle='rgba(236,251,255,'+(.15+z*.55)+')';c.fill()
 }
}
function capsule(c,x,y,w,h,r,col,edge=''){
  c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fillStyle=col;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=1.5;c.stroke()}
}
function backdrop(c,img,w,h){
 let d=Math.max(w/img.naturalWidth,h/img.naturalHeight),sw=w/d,sh=h/d;
 c.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)/2,sw,sh,0,0,w,h)
}
function tap(g,restore=null){
  const {w,h,c}=g,compact=w<600,cx=w/2,by=compact?351:332,K=compact?.779:.989;
  const {sin,cos,PI,exp,min,max,abs,round,floor,ceil,sqrt,hypot}=Math,T=2*PI;
  const clip=(v,l=0,h=1)=>max(l,min(h,v)),mix=(a,b,u)=>a+(b-a)*u;
  const ease=a=>clip(a)*clip(a)*(3-2*clip(a));
  const reduced=lowMotion;
  const town=document.getElementById(compact?'fairphone':'fair');
  const obj=document.getElementById('obj'),atlas=document.getElementById('rockets');
  // The number of valid presses is permanent. Only the pulse and sparkles decay.
  const base=restore?.points??g.initialScore;
  let points=Number.isSafeInteger(base)&&base>0?base:0;
  let t=restore?.t??0,last=restore?.last??-5,pace=restore?.pace?.slice()||[],combo=restore?.combo||0;
  let side=restore?.side??-1,speed=restore?.speed??0,shots=restore?.shots??0;
  let stage=floor(points/100),charge=restore?.charge??0;
  let mouseX=0,mouseY=0,pan=0,tilt=0,lean=0,skew=0,rattle=0,cold=0;
  let bursts=[],chaff=[],shells=[],rings=[],queue=[],pluses=[],slots=[-3,-3];
  let saluteAt=-60,weight=0;
  function snapshot(){return {t,points,last,pace:pace.slice(),combo,side,speed,shots,stage,charge}}
  const audio=(kind,pan=0,gain=1)=>{
    if(g.audio)g.audio(kind,pan,gain);
    else if(kind==='press'||kind==='bloom')g.sfx(kind==='press'?'hit':'fire')
  };
  function publish(){
    g.set(points,'Кликов/с',String(pace.length),'Серия',String(combo));
    g.level(stage+1,(points%100)/100)
  }
  publish();
  let seed=3394930;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const gold='#ffd674',aqua='#69eaff',rose='#ff669d',lime='#7affd3',lilac='#d58aff';
  const colors=[gold,aqua,rose,lime,lilac,'#ff9348','#fff5a8'];
  const palette=[gold,aqua,rose,lime,lilac,'#ff9348','#fff5a8','#ffa4c3','#81b3ff','#e1ff7f'];
  const rimLight=()=>stage&&stage%10000===0?gold:palette[stage%10];
  const formatScore=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f');
  function starlet(x,y,s,angle,col){
    p.save();p.translate(x,y);p.rotate(angle);
    p.beginPath();
    for(let i=0;i<10;i++){
      const a=i*PI/5,r=i%2?s*.48:s;
      p.lineTo(r*sin(a),-r*cos(a))
    }
    p.closePath();p.fillStyle=col;p.fill();
    p.strokeStyle='#ffffe5';p.lineWidth=.85;p.stroke();p.restore()
  }
  const crop=(x,y,W,H)=>[atlas,x,y,W,H];
  const shellsArt=[crop(205,4,220,614),crop(827,4,222,614)],stand=crop(37,713,553,517),holly=crop(626,634,615,617);
  const U=.70;
  let p=c;
  function cache(w,h,draw,d=1.6){
    const was=p,b=document.createElement('canvas');
    b.width=round(w*d);b.height=round(h*d);p=b.getContext('2d');
    p.scale(b.width/w,b.height/h);p.translate(w/2,h/2);p.lineJoin='round';p.lineCap='round';
    draw();p=was;return b
  }
  function grad(x,y,u,v,cols){
    let a=p.createLinearGradient(x,y,u,v);
    cols.forEach((f,i)=>{if(typeof f==='string')a.addColorStop(i/(cols.length-1),f);else a.addColorStop(f[0],f[1])});
    return a
  }
  function oval(x,y,rx,ry,col,edge='',width=1){
    p.beginPath();p.ellipse(x,y,rx,ry,0,0,T);
    if(col){p.fillStyle=col;p.fill()}
    if(edge){p.strokeStyle=edge;p.lineWidth=width;p.stroke()}
  }
  function line(x,y,xx,yy,col,width){
    p.beginPath();p.moveTo(x,y);p.lineTo(xx,yy);p.strokeStyle=col;p.lineWidth=width;p.stroke()
  }
  function glint(x,y,r,angle,col='#ffffea'){
    if(r<=.1)return;
    p.save();p.translate(x,y);p.rotate(angle);p.fillStyle=col;p.beginPath();p.moveTo(0,-r);
    for(let i=0;i<4;i++){p.quadraticCurveTo(r*.075,-r*.075,r,0);p.rotate(PI*.5)}
    p.closePath();p.fill();p.restore()
  }
  const halos=new Map();
  function halo(x,y,r,col,a=1,ry=r){
    if(r<.1||a<.01)return;
    if(!halos.has(col)){
      const b=cache(120,120,()=>{
        let k=p.createRadialGradient(0,0,0,0,0,60);
        for(let [v,s] of [[0,'ff'],[.18,'bb'],[.41,'62'],[.66,'27'],[1,'00']])k.addColorStop(v,col+s);
        p.fillStyle=k;p.fillRect(-60,-60,120,120)
      },1);
      halos.set(col,b)
    }
    const alpha=p.globalAlpha;p.globalAlpha*=clip(a);p.drawImage(halos.get(col),x-r,y-ry,r*2,ry*2);p.globalAlpha=alpha
  }
  // The brass collar and enamel case are fixed. The plunger has its own travel, rim, mask and contact shadow.
  const metal=['#692404','#f3aa30','#fffac5','#df8920','#984710','#fbd46f','#fffde3','#d17f1b','#863409','#f9b439','#fffebf','#b04308','#ffe684','#af5c03','#591700'];
  const red=['#410119','#a8060c','#eb3d27','#a80807','#5a0009','#c50811','#fc3a2a','#940215','#3a0616','#9b0918','#390615'];
  const rim=cache(404,400,()=>{
    function disc(y,r,cols,edge='#702504'){
      oval(0,y,r,r*U,Array.isArray(cols)?grad(-r,0,r,0,cols):cols,edge,1.3)
    }
    disc(48,177,'#5b1920');
    disc(45,180,metal);disc(41,181,metal,'#ffef9f');
    disc(36,181,metal);disc(34,179,red,'#492103');
    disc(30,179,red);disc(23,179,red);disc(15,179,red);
    disc(8,183,'#521116');
    disc(5,185,metal);disc(1,185,metal,'#f9b84f');
    disc(-1,184,grad(-164,-75,158,76,['#9d5109','#ffe483','#fff8c4','#d38114','#b9660e','#ffbc3d','#fff8ba','#c9740e','#883002']),'#ffd04c');
    for(let i=0;i<56;i++){
      const r=157+i*.46;
      oval(0,-1,r,r*U,null,(i%3===0?'#28130012':'#fff79e29'),.35)
    }
    disc(-1,177,grad(0,-127,0,132,['#713314','#260920','#5b290a','#ac530e','#853007']),'#fff6b8');
    disc(-1,156,metal,'#602000');disc(-1,152,'#240c24','#ffe470');
    disc(0,148,'#2b0311','#531410');
    for(let i=0;i<36;i++){
      let a=i*T/36,x=166.25*sin(a),y=166.25*U*cos(a)-1;
      oval(x,y+1,7.8,6.45,'#ffd56d');
      oval(x,y,7.4,6.1,'#441000');
      oval(x,y,5.55,4.6,grad(x,y-5,x,y+5,['#f9c571','#aa3812','#551508']),'#3c0912');
      oval(x-1.6,y-2,2,.8,'#fff6baa6')
    }
    for(let k=0;k<15;k++){
      const a=(k-7)*.146;
      let x=177.2*sin(a),y=176.5*U*cos(a)+21;
      p.save();p.translate(x,y);p.rotate(-.63*a);p.scale(cos(a*.75),1);
      oval(0,0,5.25,5.25,'#762d0d','#ffcd63',1.31);
      oval(0,-.4,3.8,3.8,grad(0,-4,0,4,['#ffc84d','#fffed7','#ffa00f','#993107']));
      p.restore()
    }
  },1.94);
  const barrel=cache(300,306,()=>{
    // Real side wall of the switch, visible behind an elliptical brass aperture.
    for(let i=47;i>=0;i-=2){
      oval(0,i,143,143*U,grad(-143,0,143,0,['#670218','#ec1b13','#ff6f35','#c40708','#75000c','#ec1206','#b5000b','#760610','#ff3620','#ff5e30','#960305','#4c0011']))
    }
    oval(0,7,143,143*U,null,'#ff623b',1.5);
    oval(0,3,143,143*U,null,'#770617',3.3);
    oval(0,1,143,143*U,'#960812','#ff6456',1.85)
  },1.65);
  const cap=cache(300,232,()=>{
    p.beginPath();p.ellipse(0,0,143,143*U+.4,0,0,T);p.clip();
    p.drawImage(obj,111,45,424,369,-144,-101.25,288,202.5);
    oval(0,0,142.1,142.1*U,null,'#ff8773',1.8);
    oval(0,0,139.5,139.5*U,null,'#7c000c9b',2.75)
  },2);
  const paintSnow=cache(w+24,h+24,()=>{
     p.drawImage(town,-w/2-12,-h/2-12,w+24,h+24);
     let k=grad(0,-h/2,0,h/2,['#03033013','#1f053305','#24032e11','#24012916','#17082c50']);
     p.fillStyle=k;p.fillRect(-w/2-12,-h/2-12,w+24,h+24)
  },compact?1.8:1.55);
  const flakes=Array.from({length:reduced?30:108},(_,i)=>({x:rand(),y:rand(),z:rand(),s:rand()*T}));
  const lamps=Array.from({length:36},(_,i)=>({x:166.25*sin(T*i/36),y:166.25*U*cos(T*i/36)-1}));
  function ground(){
    const x=-12-pan*4.5,y=-12+tilt*2;
    p.drawImage(paintSnow,x,y,w+24,h+24);
    const starX=x+(w+24)*(compact?.906:.86),starY=y+(h+24)*(compact?.421:.151);
    const dialX=x+(w+24)*(compact?.09:.14),dialY=y+(h+24)*(compact?.526:.332);
    halo(starX,starY,33,gold,.4+.14*sin(t*4));
    glint(starX,starY,9+4*sin(t*4),t*.24);
    halo(dialX,dialY,compact?22:47,'#ffa33a',.26+.14*cos(t*2.7));
    for(let i=0;i<17;i++){
      let f=flakes[i];glint(f.x*w-pan*5,12+f.y*168,1.4+sin(t*2.35+f.s)*2.3,.16,'#fff5cfce')
    }
    if(!g.eco&&!reduced){
      const u=(t+.3)%5.4/.83;
      if(u<1){
        const x=w*(.19+u*.58),y=1+u*100;
        line(x-85,y-23,x,y,grad(x-85,y-23,x,y,['#ffbd5200','#ffdc9cff']),1.65);
        glint(x,y,5,.33)
      }
    }
  }
  function snow(front){
    for(let i=0;i<flakes.length;i+=(g.eco?2:1)){
      const f=flakes[i];if((f.z>.764)!==front)continue;
      let z=f.z,x=((f.x*(w+98)+t*(6+z*13)+sin(f.s+t*.72)*15*z)%(w+98))-49+pan*(front?24:7)*z;
      let y=((f.y*(h+78)+t*(11+z*z*51))%(h+78))-30;
      let r=.42+z*z*(front?2.16:1.56);
      p.globalAlpha=(front?.42:.72)*(.8+.12*sin(t*2+f.s));
      if(z>.96)halo(x,y,r*3.1,'#fff9de',.83);else oval(x,y,r,r,'#fff8ea')
    }
    p.globalAlpha=1
  }
  const racks=[-1,1].map((dir,i)=>({i,dir,x:cx+dir*(compact?163:293),foot:compact?407:463,scale:compact?.706:1.06}));
  function stepRack(r){return [r.x+pan*11,r.foot+tilt*4]}
  function launch(i,style=0,delay=0,size=1,aim=null){
    if(reduced&&delay>.08)return;
    if(queue.length>16)queue.shift();
    queue.push({at:t+delay,i,style,size,aim})
  }
  function lift(q){
    const r=racks[q.i],pos=stepRack(r);
    const tx=q.aim?.[0]??(cx+r.dir*(compact?109:225)+(rand()-.5)*(compact?39:73));
    const ty=q.aim?.[1]??(compact?117:115)+(rand()-.5)*66;
    let a=t-q.at;
    slots[q.i]=q.at;
    if(a<.2)audio('launch',r.dir*.78,q.size>.9?.91:.58);
    shells.push({at:q.at,i:q.i,style:q.style,size:q.size,sx:pos[0],sy:pos[1]-109*r.scale,tx,ty,scale:r.scale,d:.41+rand()*.125,dir:r.dir})
  }
  function rocket(i,x,y,s,angle){
    p.save();p.translate(x,y);p.rotate(angle);
    p.drawImage(...shellsArt[i],-23*s,-69*s,46*s,138*s);p.restore()
  }
  function launchPads(){
    for(const r of racks){
      const [x,y]=stepRack(r),s=r.scale,dt=t-slots[r.i],a=r.dir*.082;
      halo(x-8*s,y-1,93*s,'#201535',.64,21*s);
      halo(x,y-4,83*s,'#451032',.97,16*s);
      halo(x,y,79*s,'#ffab40',.36,8*s);
      const ready=ease((dt-.24)/.28);
      if(ready>.01){
        p.save();p.beginPath();p.rect(x-53*s,y-211*s,106*s,140*s);p.clip();
        rocket(r.i,x,y-s*(42+67*ready)+1.4*sin(3*t+r.i),s,a);p.restore()
      }
      const recoil=.047*sin(clip(dt/.22)*PI),ht=111*s*(1-recoil);
      p.drawImage(...stand,x-s*59.4,y-ht,118.8*s,ht);
      if(ready>.01){
        p.save();p.beginPath();p.rect(x-53*s,y-200*s,106*s,103*s);p.clip();
        rocket(r.i,x,y-s*(42+67*ready)+1.4*sin(3*t+r.i),s,a);p.restore()
      }
      if(dt<.66&&!reduced&&!g.eco){
        let s0=dt/.66;
        for(let i=0;i<6;i++)halo(x+s*(13+34*s0)*sin(2.4*i+dt),y-s*(89+(32+5*i)*s0),s*(12+s0*24),'#ffdfce',.38*(1-s0))
      }
      let fire=clip(1-dt/.35);
      if(fire>0){halo(x,y-98*s,57*s,'#ffad19',fire);glint(x,y-95*s,14*s*fire,t)}
    }
  }
  // Project particles from a shell in three dimensions. Long-exposure traces inherit their velocity.
  function bloom(x,y,style,size,silent=false){
    let n=style>=1?84:48;
    n=round(n*(reduced?.26:g.eco===2?.51:g.eco?.78:1));
    const anniversary=stage>0&&stage%10000===0;
    const accent=anniversary?gold:palette[(style?stage+style:shots+4)%palette.length];
    const secondary=anniversary?'#fffad8':palette[(stage+style*3+4)%palette.length];
    const s=(compact?.772:1)*size,base=(style?108:89)*s,parts=[];
    const d=style?1.38:1.04;
    const spin=rand()*T;
    for(let i=0;i<n;i++){
      const u=i/n,theta=u*T,m=2*u-1,rad=sqrt(1-m*m),a=i*2.39996+spin;
      let vx=cos(a)*rad,vy=sin(a)*rad,vz=m;
      let mod=rand()*.31+.82;
      const lf=rand()*.46+.61;
      if(style===2&&i%3!==0){
        vx=cos(theta)*1.13;vy=sin(theta)*.67;vz=sin(theta)*.81;mod=1
      }else if(style===3&&i%4!==0){
        vx=sin(theta)**3;vy=-(13*cos(theta)-5*cos(2*theta)-2*cos(3*theta)-cos(4*theta))/16;
        vz=.05;mod=1
      }else if(style===4&&i%3!==0){
        let j=floor(u*10),v=u*10-j,b=j*PI/5-PI/2,r=j%2?.46:1.12,q=j%2?1.12:.46;
        vx=mix(cos(b)*r,cos(b+PI/5)*q,v);
        vy=mix(sin(b)*r,sin(b+PI/5)*q,v);mod=1;vz=.06
      }else if(style===5){
        vx=cos(theta);vy=sin(theta);mod=.79+cos(theta*7)*.28;vz=.06
      }else if(style===6){
        // Six branches of a snow crystal.
        const b=(i%6)*PI/3-PI/2,arm=floor(i/6),a=arm%4;
        const r=.2+arm/16,tip=a===0?.14:a===1?-.14:0;
        vx=r*cos(b)-tip*sin(b);vy=r*sin(b)+tip*cos(b);mod=1;vz=.05
      }else if(style===7){
        const q=theta*2+spin,r=i%2?1:.72;
        vx=cos(q)*r;vy=sin(q)*r;mod=1;vz=.1
      }else if(style===8){
        // A golden crown outlined by sparks.
        const v=[[-1,-.55],[-.44,-.06],[0,-.96],[.44,-.06],[1,-.55],[.75,.58],[-.75,.58],[-1,-.55]];
        let j=floor(u*7),d=u*7-j;
        vx=mix(v[j][0],v[j+1][0],d);vy=mix(v[j][1],v[j+1][1],d);mod=1;vz=0
      }else if(style===9){
        const q=theta*2.7+spin;
        vx=cos(q)*u;vy=sin(q)*u;mod=1.09;vz=.02
      }
      parts.push({x:vx*base*mod,y:vy*base*mod,z:vz*.18,l:d*lf,f:rand()*T,
        col:i%6===1?'#fff5d5':i%3?accent:secondary,b:rand()*.76+.9});
    }
    bursts.push({x,y,parts,style,at:t,d,accent,size:s});
    if(!silent){
      audio('bloom',clip((x-cx)/cx,-1,1),style?1:.59);
      rattle=max(rattle,style?.9:.34)
    }
  }
  function sparks(s){
    const age=t-s.at;
    if(age<0)return;
    const fade=clip(1-age/s.d);
    const reach=1-exp(-age*3.1),tail=1-exp(-max(0,age-.095-.083*fade)*3.1);
    const fall=age*age*(s.style===3||s.style===4?30:48)*s.size;
    const tailFall=max(0,age-.12)**2*(s.style===3||s.style===4?30:48)*s.size;
    halo(s.x,s.y,159*s.size,s.accent,fade*.33);
    if(age<.21){let v=1-age/.21;halo(s.x,s.y,77*s.size,'#ffffcd',v);glint(s.x,s.y,33*v,.2)}
    for(let i=0;i<s.parts.length;i++){
      const f=s.parts[i];if(f.l<age)continue;
      const z=reach/(1-reach*f.z),b=tail/(1-tail*f.z);
      let xx=s.x+z*f.x,yy=s.y+z*f.y+fall;
      const prevX=s.x+b*f.x,prevY=s.y+b*f.y+tailFall;
      const intensity=clip((1-age/f.l)*2.7)*(.76+.22*cos(f.f+age*18));
      const size=(1+f.z)*f.b;
      p.globalAlpha=intensity*.61;
      line(prevX,prevY,xx,yy,f.col,1.35*size);
      if(!g.eco&&s.style>=2&&age>.23&&i%3!==0){
         let zq=Math.min(1,(age-.23)*3);
         p.globalAlpha=intensity*.92*zq;
         line(xx-cos(f.f)*size*2,yy-sin(f.f)*size*2,xx+cos(f.f)*size*2,yy+sin(f.f)*size*2,s.accent,1.6*size);
         halo(xx,yy,7*size,s.accent,.49)
      }
      if(!g.eco&&i%2===0&&age<.89){
        p.globalAlpha=intensity*.26;
        line(prevX,prevY,xx,yy,f.col,3.8*size);
        halo(xx,yy,7*size,f.col,.72)
      }
      p.globalAlpha=intensity;
      p.fillStyle=i%2?'#ffffce':f.col;p.fillRect(xx-size,yy-size,size*2,size*2);
      if(i%7===1&&cos(f.f+age*18)>.12)glint(xx,yy,4.7*size,age*2);
      if(i%3===0&&age>.27&&!g.eco){
        p.globalAlpha=intensity*.56;
        p.fillStyle=f.col;p.fillRect(xx-6*sin(f.f+age),yy+6+13*age,1.75,2.4)
      }
    }
    p.globalAlpha=1
  }
  function projectShell(o,u){
    const v=.65*u+.35*u*u,q=sin(PI*u);
    return {x:mix(o.sx,o.tx,u)+o.dir*q*(compact?13:29),y:mix(o.sy,o.ty,v),s:o.scale*(1-.89*u)}
  }
  function pyro(){
    for(const q of queue)if(q.at<=t)lift(q);
    queue=queue.filter(q=>q.at>t);
    for(const o of shells){
      const u=clip((t-o.at)/o.d);
      if(u>=1){bloom(o.tx,o.ty,o.style,o.size);o.done=true;continue}
      const pos=projectShell(o,u),prior=projectShell(o,max(0,u-.04));
      const ang=mix(o.dir*.082,Math.atan2(pos.x-prior.x,prior.y-pos.y),ease(u*3));
      let prev=null;
      for(let j=0;j<17;j++){
        let q=u-.024*j;if(q<0)break;
        const s=projectShell(o,q),a=1-j/17;
        const x=s.x-30*s.s*sin(ang),y=s.y+30*s.s*cos(ang);
        if(prev){
          p.globalAlpha=a*.68;
          line(x,y,prev.x,prev.y,'#ff962d',a*6*s.s+.85);line(x,y,prev.x,prev.y,'#fffdc0',a*1.6+.7);
          let dx=sin(q*459+t*58)*12;
          p.fillStyle='#ffde8a';p.fillRect(x+dx,y+sin(j*3)*8,2,2);
          p.globalAlpha=1
        }
        prev={x,y}
      }
      halo(pos.x,pos.y+24*pos.s,36*pos.s,'#ff9b0d',.87);
      if(u<.36){
        // The lower guide slides behind the front lip when rising out of the tube.
        p.save();p.beginPath();p.rect(0,0,w,o.sy+12*o.scale);p.clip();
        rocket(o.i,pos.x,pos.y,pos.s,ang);p.restore()
      }else rocket(o.i,pos.x,pos.y,pos.s,ang)
    }
    shells=shells.filter(o=>!o.done);
    bursts=bursts.filter(s=>t-s.at<s.d*1.08).slice(-9);
    p.save();p.globalCompositeOperation='lighter';p.lineCap='round';
    for(let s of bursts)sparks(s);
    p.restore()
  }
  function brass(){
    // Damped key travel. A press near the edge tips the moving cap around that contact point.
    let dt=t-last;
    const down=dt<.24?(.88*cos(dt*39)+.32*sin(dt*39))*exp(-dt*17):0;
    const push=(reduced?.4:1)*down;
    const py=-42+push*34+(reduced?0:cos(t*3.4)*1.5);
    const offsetX=pan*3.5+lean*push*4.2;
    const rimColor=rimLight();
    p.save();p.translate(cx+pan*6,by+tilt*2);p.scale(K,K);
    halo(0,125,281,'#341541',.79,98);
    halo(-14,148,280,'#3f154d',.96,64);
    halo(0,170,132,'#1c102d',.85,13);
    for(const dir of [-1,1]){
      halo(125*dir,97,96,'#48122f',.68,49);
      halo(112*dir,148,78,'#ffb84e',.27+speed*.25,16)
    }
    halo(0,156,214,'#260936',.94,40);
    halo(0,168,173,'#390747',.93,22);
    halo(0,158,142,'#ff9928',.53+speed*.19,27);
    if(!reduced){
      for(const q of rings){
        let u=(t-q)/.45;
        if(u>1)continue;
        p.globalAlpha=(1-u)**2*.81;
        oval(0,48,178+91*u,123+33*u,null,'#fff6a9',3.3-u*3)
      }
      p.globalAlpha=1;rings=rings.filter(q=>t-q<.45).slice(-4)
    }
    p.drawImage(rim,-202,-200,404,400);
    for(let i=0;i<36;i++){
      const a=lamps[i],dis=min(i,36-i);
      let hit=(i+36-(points*3%36))%36;
      const val=points?max(clip((speed*19-dis+1.6)*.92),clip(.95-hit*.25)*clip(1-dt*1.9)):max(.1,.45+.54*cos(i*.52-t*3.8));
      if(val<.08)continue;
      p.globalAlpha=val;
      halo(a.x,a.y,19,rimColor,.86);
      oval(a.x,a.y,5.25,4.45,rimColor);
      oval(a.x-.6,a.y-1,3.7,2.8,'#ffffc7');
      if(!g.eco&&val>.95&&i%4===0)glint(a.x,a.y,6+sin(t*12+i)*2,.35)
    }
    p.globalAlpha=1;
    // The front lamps fill across each set of 100 presses.
    for(let i=0;i<15;i++){
      const a=(i-7)*.146;
      let x=177.2*sin(a),y=176.5*U*cos(a)+21;
      p.save();p.translate(x,y);p.rotate(-.63*a);p.scale(cos(a*.75),1);
      const heat=points&&points%100===0&&dt<1?1:clip((points%100)*.15-i);
      if(heat<1){p.globalAlpha=1-heat;oval(0,0,4.2,4.2,'#580d12');oval(-.74,-1.7,1.55,.7,'#f8b25a84')}
      if(heat>0){
        p.globalAlpha=heat;
        let lastFew=points%100>=90;
        halo(0,0,11,rimColor,lastFew?.94:.55);
        oval(0,0,2.7,2.7,lastFew?'#fff8b0':rimColor);
        if(lastFew)glint(0,0,6+sin(t*12)*3,.17,'#ffffb3')
      }
      p.restore()
    }
    // Keep the foot of the piston inside the fixed collar.
    p.save();p.beginPath();p.moveTo(-155,-189);p.lineTo(155,-189);p.lineTo(155,-5);
    p.ellipse(0,-5,152,106,0,0,PI);p.closePath();p.clip();
    p.translate(offsetX*.55,py);
    p.transform(1,push*lean*.036+pan*.011,0,1+push*skew*.032,0,0);
    p.drawImage(barrel,-150,-153,300,306);
    p.restore();
    p.save();p.translate(offsetX*.55,py);
    p.transform(1,push*lean*.036+pan*.011,0,1+push*skew*.032,0,0);
    p.drawImage(cap,-150,-116,300,232);
    p.save();p.beginPath();p.ellipse(0,0,142,99,0,0,T);p.clip();
    p.globalCompositeOperation='screen';
    // Specular sweep across polished glass; local reflections follow each aerial shell.
    const u=reduced?255:((t%4.5)/1.52)*465-219;
    if(u<254){
      let x=u+pan*28;
      p.fillStyle=grad(x-40,-10,x+34,23,['#fffee100','#fffad019','#fff8c340','#fffad019','#ffffff00']);
      p.fillRect(-149,-109,298,218)
    }
    if(speed>.08)halo(0,9,175,rimColor,speed*.2,159);
    if(dt<.15)halo(lean*65,skew*50,157,'#fff364',.4*clip(1-dt/.15),103);
    for(let b of bursts.slice(-3)){
      const a=1-(t-b.at)/b.d;
      if(a>0)halo(clip((b.x-cx)/cx,-1,1)*145,-47,105,b.accent,.7*a*a,71)
    }
    p.restore();
    glint(-4,-79,10+5*sin(t*4.6),.2+t*.5);
    glint(88,-29,7*max(0,cos(t*5)),.53);
    if(dt<.33)glint(2,-12,16*(1-dt/.33),t*4);
    p.restore();p.restore()
  }
  function confetti(num=8,abundant=false){
    const count=reduced?1:g.eco?ceil(num*.54):num;
    for(let j=0;j<count;j++){
      const a=rand()*T,dir=sin(a),z=cos(a),v=(abundant?225:113)+rand()*195,star=j%4===0;
      chaff.push({x:cx+K*dir*(abundant?145:131),y:by+K*(z*80-44),z,
        vx:dir*v,vy:z*74-144-rand()*(abundant?255:94),vz:(rand()-.5)*.66,
        color:star?(j?rimLight():gold):colors[floor(rand()*colors.length)],a,life:.46+rand()*(abundant?.92:.36),
        star,size:K*(star?7+rand()*4:abundant?4.7+rand()*5.1:2.4+rand()*3.2),at:t,
        curl:abundant&&j%3===1})
      if(star){
        const f=chaff[chaff.length-1];
        f.z=.65;f.vz=.06;
        f.x=cx+dir*K*(80+rand()*64);f.y=by-(105+rand()*29)*K;
        f.vy=-140-rand()*(abundant?275:122);f.vx*=.64;
        if(reduced){f.vx=f.vy=0;f.life=.27}
      }
    }
    chaff=chaff.slice(-137)
  }
  function drawPaper(front){
    for(let f of chaff){
      const a=t-f.at,u=a/f.life;
      if(u>1||(f.z+f.vz*a>0)!==front)continue;
      const z=1/(1-f.vz*a),d=(1-exp(-a*1.64))*.61;
      const x=f.x+z*d*f.vx,y=f.y+z*(f.vy*a+270*a*a),s=f.size*z*(1-.35*u);
      p.globalAlpha=clip((1-u)*3.1);
      if(f.star){
        if(!g.eco)halo(x,y,s*2.7,f.color,.54);
        starlet(x,y,s*(.7+.5*sin(u*PI)),f.a+a*3.5,f.color)
      }else if(f.curl){
        p.save();p.translate(x,y);p.rotate(f.a+5*a);p.scale(1,.74);
        p.beginPath();p.moveTo(-s,0);p.bezierCurveTo(-s*.88,-s*1.5,.9*s,s*1.4,s,0);
        p.strokeStyle=f.color;p.lineWidth=s*.62;p.stroke();
        p.strokeStyle='#ffffb7';p.lineWidth=s*.12;p.stroke();p.restore()
      }else{
        glint(x,y,s*(.77+.52*sin(a*22+f.a)),f.a+a*5,f.color);
        if(u<.35&&!g.eco)halo(x,y,s*2.5,f.color,.48)
      }
    }
    p.globalAlpha=1
  }
  function foreground(){
    for(let i of [-1,1]){
      const x=cx+i*(cx+17)+pan*19,y=h+19+tilt*7;
      const s=compact?113:202;
      p.save();p.translate(x,y);p.scale(-i,1);
      p.rotate(.075+.017*sin(t*1.7+i));
      p.drawImage(...holly,0,-s*.85,s,s*.85);
      glint(s*.46,-s*.275,5+3*sin(t*3+i),.32);p.restore()
    }
    snow(true)
  }
  function embossed(str,x,y,sz,width,shade){
    p.save();p.translate(x,y);p.font='700 '+sz+'px Mont, Nunito, sans-serif';p.textAlign='center';p.textBaseline='middle';
    let gradText=grad(0,-sz*.46,0,.39*sz,shade?['#ffffff','#fffdee','#fff1b1','#ffb237']:['#fffefa','#fffafa','#ffdd8a']);
    p.lineWidth=sz*.085;p.strokeStyle='#23092a';
    p.strokeText(str,0,3,width);
    p.fillStyle='#781908';p.fillText(str,0,4,width);
    p.fillStyle='#cc6321';p.fillText(str,0,2,width);
    p.fillStyle=gradText;p.fillText(str,0,0,width);p.restore()
  }
  function counter(){
    p.save();
    if(!points){
      let y=(compact?78:70)+(reduced?0:sin(t*2)*2);
      halo(cx,y,compact?179:246,'#4e164e',.43,58);
      embossed('Жми на звезду',cx,y,compact?32:42,compact?330:433,false);
      caption(p,cx,y+(compact?39:45),'Набери 100 кликов до нового уровня',compact?17:21,'#ffeebc');
      for(let d of [-1,1])glint(cx+d*(compact?158:210),y,6+sin(t*3+d)*2,.1);
    }else{
      const k=clip(1-(t-last)/.137),sz=(compact?60:72)*(1+(reduced?0:k*.075));
      const y=compact?75:70;
      halo(cx,y+6,points>=100000?179:132,'#11092d',.87,84);
      embossed(formatScore(points),cx,y,sz,compact?326:485,true);
      const n=100-points%100;
      const txt=t-saluteAt<2.8&&weight>=2
        ?(stage===10000?'Миллион!':tapRank(stage*100))
        :'До уровня '+formatScore(stage+2)+' ещё '+n+' '+word(n,'клик','клика','кликов');
      p.lineWidth=4;p.strokeStyle='#17072f';p.textBaseline='middle';p.textAlign='center';
      p.font='700 '+(compact?18:20)+'px Nunito, sans-serif';
      p.strokeText(txt,cx,y+46,compact?375:600);
      p.fillStyle='#fff4d2';p.fillText(txt,cx,y+46,compact?375:600)
    }
    for(let k of pluses){
      const u=(t-k.at)/.56;
      if(u>1)continue;
      p.globalAlpha=clip((1-u)*2);
      const xx=cx+k.sign*K*(96+sin(u*2.7)*31),yy=by-(127+81*u)*K;
      embossed('+1',xx,yy,22+min(1,u*7)*5,64,true)
    }
    pluses=pluses.filter(q=>q.at>t-.56).slice(-3);
    p.restore()
  }
  function salute(part){
    // A different pattern on each quarter of the progress ring. Larger milestones
    // use an additional fan of shells while keeping concurrent particles bounded.
    const full=part===0,big=full?stage%10000===0?5:stage%1000===0?4:stage%100===0?3:stage%10===0?2:1:0;
    const kind=big===5?8:big===4?6:big===3?4:big===2?3:1+(stage*4+part)%9;
    const targetX=compact?118:245,y=compact?161:139;
    shots++;
    if(full){saluteAt=t;weight=big}
    else g.sfx('collect');
    launch(0,kind,0,full?1.13:.94,[cx-targetX,y]);
    launch(1,kind,.105,full?1.13:.94,[cx+targetX,y]);
    if(full){
      launch(stage%2,(kind+3)%9+1,.355,compact?1:1.16,[cx,y+21]);
      for(let j=1;j<=big;j++){
        const d=targetX*(j%2?.73:1.02),delay=.36+j*.36;
        const variant=j===big?kind:1+(stage+j)%9;
        launch(0,variant,delay,.95,[cx-d,y-28+sin(j*3.2)*26]);
        launch(1,variant,delay+.102,.95,[cx+d,y-28+sin(j*3.2)*26])
      }
      if(big===5)launch(0,8,2.6,1.3,[cx,y+22])
    }
  }
  function press(x=cx,y=by-42*K){
    const px=(x-cx)/(K*185),py=(y-by+32*K)/(K*139);
    if(px*px+py*py>1.08&&((x-cx)/(K*184))**2+((y-by-34*K)/(K*139))**2>1.03)return;
    const diff=t-last;
    last=t;lean=clip(px,-1,1);skew=clip(py,-1,1);
    g.tapInput?.();points++;stage=floor(points/100);
    combo=diff<=.7?combo+1:1;
    pace.push(t);publish();
    audio('press',lean*.57,.91+speed*.16);
    const massive=points%25===0;
    if(massive)salute(floor((points%100)/25));
    else if((points===1||points%4===0||diff>1.08)&&t-saluteAt>(weight>=2?weight*.4+.8:.98)){
      shots++;launch(side===-1?0:1,points%20?0:1+(stage+floor(points/20))%9,0,.9);side=-side
    }
    if(!reduced){
      if(!pluses.length||t-pluses[pluses.length-1].at>.132)pluses.push({sign:pluses.length?-pluses[pluses.length-1].sign:side,at:t});
      if(!rings.length||t-rings[rings.length-1]>.22)rings.push(t)
    }
    confetti(massive?44:points===1?17:8,massive)
  }
  function draw(dt){
    t+=dt;
    const prev=combo;
    if(t-last>.7)combo=0;
    let expired=0;
    while(expired<pace.length&&pace[expired]<=t-1)expired++;
    if(expired)pace.splice(0,expired);
    if(expired||prev!==combo)publish();
    speed=mix(speed,clip(pace.length/8),1-exp(-dt*11));
    charge=mix(charge,clip((points%4)/3),1-exp(-dt*17));
    g.amb?.(speed,pan*.45,charge);
    pan=mix(pan,reduced?0:mouseX+.22*sin(t*.71),1-exp(-dt*5.6));
    tilt=mix(tilt,reduced?0:mouseY+.31*sin(t*.94),1-exp(-dt*5.6));
    rattle*=exp(-dt*8);
    const zoom=reduced?1:1+.018*rattle+.006*speed;
    p=c;p.save();p.translate(cx,by);p.scale(zoom,zoom);p.translate(-cx,-by);
    ground();snow(false);
    if(!points&&cold<t){
       cold=t+(reduced?8:2.24);
       if(!reduced){const dir=side;side=-side;
         bloom(cx+dir*(compact?135:244),compact?168:137,shots%2?2:1,compact?.67:.85,true);shots++}
    }
    launchPads();pyro();drawPaper(false);
    brass();drawPaper(true);chaff=chaff.filter(q=>t-q.at<q.life);
    foreground();counter();
    p.restore();
  }
  return {draw,down:press,snapshot,move(x,y){
     mouseX=x<0?0:clip((x-cx)/cx,-1,1);
     mouseY=y<0?0:clip((y-h*.5)/h*2,-1,1)
  },key(code){if(code==='Space'||code==='Enter')press()}}
}

const vatControls=document.querySelector('#vatControls');
const vatKeys=[0,2,3,1].map((lane,i)=>{
 const b=document.createElement('button');
 const label=['Верхний левый','Верхний правый','Нижний левый','Нижний правый'][lane];
 const key=['Q','E','A','D'][lane];
 b.type='button';b.dataset.lane=lane;
 b.setAttribute('aria-label',label+' желоб');b.setAttribute('aria-keyshortcuts',key);
 b.setAttribute('aria-pressed','false');
 b.innerHTML='<svg viewBox="0 0 28 28" aria-hidden="true"><path transform="rotate('+[0,90,-90,180][lane]+' 14 14)" d="M22.5 22.5 5.5 5.5M5.5 21V5.5H21"/></svg><span>'+key+'</span>';
 function pick(){
   if(active===1&&state==='play')game.select(lane)
 }
 b.addEventListener('pointerdown',e=>{
   if(!e.isTrusted||e.button!==0)return;
   e.preventDefault();pick()
 });
 b.addEventListener('click',e=>{if(e.isTrusted&&e.detail===0)pick()});
 vatControls.append(b);return b
});
vatControls.addEventListener('contextmenu',e=>e.preventDefault());
function markLane(lane){
 for(const b of vatKeys)b.setAttribute('aria-pressed',String(+b.dataset.lane===lane))
}

function fruit(g,restore=null){
 const {w,h,c}=g,mid=w/2,compact=w<600,U=compact?.716:1,feet=compact?406:468;
 const {abs,sin,cos,min,max,sqrt,PI,exp,atan2,hypot}=Math,TAU=PI*2;
 const clamp=(n,lo=0,hi=1)=>max(lo,min(hi,n)),smooth=(n)=>clamp(n)**2*(3-2*clamp(n)),mix=(a,b,u)=>a+(b-a)*u;
 const sheet=id=>document.getElementById(id);
 const faces=sheet('heads'),parts=sheet('puppet'),detail=sheet('greens'),trees=sheet('scenery'),grove=sheet('grove');
 const reduced=lowMotion;
 let seed=526,rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 let hearts=3,healed=false,t=0,score=0,lane=1,basket=0,streak=0,misses=0,progress=0,level=1,ended=false,finishAt=0;
 let catchT=10,missT=10,jumpT=10,levT=10,comboT=10,goldT=10,turnT=10,blinkAt=1.99,hasGold=false;
 let sparks=[],splashes=[],citrus=[],rings=[],viewport=0;
 const controls=[0,1,2,3].map(i=>vatKeys.find(b=>+b.dataset.lane===i));
 markLane(lane);for(const b of controls)b.classList.remove('approaching');
 const poses={side:{x:1,v:0},lift:{x:1,v:0},body:{x:1,v:0},turn:{x:1,v:0},tail:{x:1,v:0}};
 function spring(s,target,k,dt,z=.84){
   const n=max(1,Math.ceil(dt*160)),d=dt/n;
   for(let j=0;j<n;j++){s.v+=((target-s.x)*k*k-2*k*z*s.v)*d;s.x+=s.v*d}
   return s.x
 }
 function bounds(img,col,row,cols,rows,margin=1){
    const sw=img.naturalWidth/cols,sh=img.naturalHeight/rows;
    return [img,col*sw+margin,row*sh+margin,sw-margin*2,sh-margin*2]
 }
 const face=Array.from({length:6},(_,i)=>bounds(faces,i%3,Math.floor(i/3),3,2,3));
 const torso=[parts,8,45,497,447],arm=[parts,549,117,450,277],paw=[parts,1108,119,341,258],foot=[parts,51,639,397,275],tail=[parts,588,519,354,492],pail=[parts,1040,599,484,390];
 const pine=bounds(trees,0,0,2,2,4),cabin=bounds(trees,1,0,2,2,4),lantern=bounds(trees,0,1,2,2,6),bough=bounds(detail,0,0,2,2,3),gifts=bounds(detail,1,0,2,2,3),orange=bounds(detail,0,1,2,2,4),gold=bounds(detail,1,1,2,2,4);
 function show(a,x,y,W,H,rot=0,side=1,pivot=.5){
   c.save();c.translate(x,y);if(rot)c.rotate(rot);if(side===-1)c.scale(-1,1);
   c.drawImage(...a,-W*.5,-H*pivot,W,H);c.restore();
 }
 function ellipse(x,y,rx,ry,col){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=col;c.fill()}
 function soft(x,y,rx,ry,col){c.save();c.translate(x,y);c.scale(1,ry/rx);const k=c.createRadialGradient(0,0,0,0,0,rx);k.addColorStop(0,col);k.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=k;c.fillRect(-rx,-rx,rx*2,rx*2);c.restore()}
 function glint(x,y,r,angle,col='#fff6bd'){
   c.save();c.translate(x,y);c.rotate(angle);c.fillStyle=col;c.beginPath();c.moveTo(0,-r);
   for(let i=0;i<4;i++){c.quadraticCurveTo(.075*r,-.075*r,r,0);c.rotate(PI/2)}
   c.fill();c.restore()
 }
 function bead(x,y,r,color){soft(x,y,r*3.1,r*3.1,color+'aa');ellipse(x,y,r,r,color);ellipse(x-r*.13,y-r*.25,r*.49,r*.52,'#fffce2')}
 function flash(x,y,kind,amount,mag=1){
   if(reduced)amount=Math.ceil(amount*.27);
   for(let j=0;j<amount;j++){
     let a=j*TAU/amount+rand()*.45,v=(55+rand()*172)*mag;
     let palette=kind===0?['#deefff','#fff','#b7edff']:kind===1?['#fff7b6','#ffc455','#ffd582','#ff9943']:kind===2?['#ffb732','#ff7517','#ffe785']:['#ffe995','#54eae4','#fff4ba','#ff8567'];
     sparks.push({x,y,vx:cos(a)*v,vy:sin(a)*v*.72-(kind===2?123:62)*mag,depth:rand()-.5,t:0,kind,sz:(1.6+rand()*4.8)*U,d:.34+rand()*.49,clr:palette[Math.floor(rand()*palette.length)]})
   }
 }
 function updateParticles(dt){
    for(const p of sparks){
       p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*(p.kind===2?590:290);p.vx*=exp(-dt*1.35);
       let u=p.t/p.d;if(u>=1)continue;
       let s=p.sz*(1+u*p.depth)*(1-u*u);
       c.globalAlpha=clamp(2.5-u*2.5);
       if(p.kind===1||p.kind===3)glint(p.x,p.y,s*1.8,p.depth*7+u*5,p.clr);
       else ellipse(p.x,p.y,s,s*.8,p.clr)
    }
    c.globalAlpha=1;sparks=sparks.filter(p=>p.t<p.d).slice(-180)
 }
 const lanes=[0,1,2,3].map(i=>{
    let sign=i%2?1:-1,upper=i<2,ix=upper?180:158;
    const x=mid+sign*ix*U,y=feet-(upper?272:(compact?114:105))*U,end=x+sign*(compact?13:24),ey=y-40*U;
    let startX=mid+sign*(mid+(compact?6:15)),sy=ey-(upper?(compact?103:76):(compact?87:80));
    function at(u){
       let v=u*(.72+.28*u);
       let x=mix(startX,end,v)+sign*sin(PI*v)*(compact?9:11);
       let y=mix(sy,ey,v)+sin(PI*v)*(compact?6:12)+3*sin(6.28*v);
       return {x,y,z:(.64+.36*v)*U}
    }
    return {i,x,y,end,ey,sign,at,sy}
 });
 const lineWidth=compact?1.06:1;
 // Build the four solid chutes from a ribbon in perspective. A near wall and a snowy back lip frame the rolling surface.
 function track(a){
   const S=2,L=Math.floor(min(a.end,mid*2-a.end))+47,ts=document.createElement('canvas'),offset=a.sign<0?0:w-L;
   const top=Math.floor(a.sy-37),height=Math.ceil(a.ey-top+60);
   ts.width=L*S;ts.height=height*S;let p=ts.getContext('2d');p.scale(S,S);p.translate(-offset,-top);p.lineJoin=p.lineCap='round';
   function path(from,to,col,u0=0,u1=1,rough=0){
      p.beginPath();
      for(let j=0;j<=32;j++){const v=a.at(mix(u0,u1,j/32));p.lineTo(v.x,v.y+(from*lineWidth+rand()*rough)*v.z)}
      for(let j=32;j>=0;j--){const v=a.at(mix(u0,u1,j/32));p.lineTo(v.x,v.y+to*lineWidth*v.z)}
      p.closePath();p.fillStyle=col;p.fill()
   }
   path(-11,27,'#46252b');path(-10,22,'#ac5529');path(-8,8,'#472018');path(-5,7,'#8e4830');path(-11,-5,'#9ccfff');path(-13,-8,'#f3fcff',0,1,2.1);
   path(4,22,'#783518');path(4,9,'#ef9542');path(8,19,'#9f4723');path(19,22,'#ffb458');
   for(let j=0;j<84;j++){
      const u=rand(),v=rand()*8+9;
      path(v,v+.65,rand()>.42?'#632a1370':'#ffc27b83',u,min(u+rand()*.16,1))
   }
   path(2,7,'#9dd2ff');path(-1,4,'#f9ffff',0,1,2.3);
   const nums=compact?5:10;
   for(let j=0;j<nums;j++){
      const u=(j+.75)/nums,v=a.at(u);p.save();p.translate(v.x,v.y);p.scale(v.z,v.z);
      let h=8+rand()*10;
      p.beginPath();p.moveTo(-2,4);p.lineTo(0,h);p.lineTo(2,3);p.fillStyle='#c1e0fdbb';p.fill();
      p.beginPath();p.arc(0,13,3.8,0,TAU);p.fillStyle='#5e230d';p.fill();
      p.restore()
   }
   const v=a.at(1);p.save();p.translate(v.x,v.y);p.scale(v.z*a.sign,v.z);
   const trim=p.createLinearGradient(-7,0,6,0);['#844411','#ffc45c','#fff0ad','#b35906'].forEach((col,i)=>trim.addColorStop(i/3,col));
   p.beginPath();p.roundRect(-5,-10,11,37,5);p.fillStyle=trim;p.fill();
   p.beginPath();p.ellipse(0,-9,7,5,0,0,TAU);p.fillStyle='#e2f5ff';p.fill();p.restore();
   return ()=>{c.drawImage(ts,offset,top,L,height)}
 }
 const rails=lanes.map(track);
 // Five forests, ten stages apiece. Increase the load by just one fruit per forest.
 const colors=[
   ['#aaf4ff','#83cfff','#ffdc82','#6bfaf2','#ff96de','#224ca900'],
   ['#99ffd9','#33dbbd','#56ffda','#d4fe92','#8adfff','#0668783d'],
   ['#ffd4ea','#ec88be','#ffad84','#ffb9f4','#ffcb68','#a931623b'],
   ['#dfcbff','#ba94ff','#a2baff','#fc9cd7','#70ffff','#442c9f49'],
   ['#fff1c5','#ffc876','#ffdd55','#fd9265','#abfaff','#b4511338']
 ];
  function routeRandom(seed){
    if(seed===undefined)return Math.random;
    let v=seed>>>0;
    return ()=>{
      v^=v<<13;v^=v>>>17;v^=v<<5;
      return (v>>>0)/4294967296;
    };
  }
  
  function fruitRoute(seed){
    const next=routeRandom(seed),things=[];
    let deadline=2.56,prev=1;
    for(let l=1;l<=50;l++){
      const zone=Math.floor((l-1)/10),count=4+zone,difficulty=(l-1)/49;
      const gap=.59+.84*(1-difficulty)**1.55,dur=1.29+1.17*(1-difficulty)**1.22;
      const goldSlot=l===1?3:1+Math.floor(next()*(count-1));
      const pattern=[[0,3,1,2],[0,2,1,3],[0,1,2,3],[1,2,3,0]][Math.floor(l/3)%4];
      const flip=next()<.5?1:0;
      for(let j=0;j<count;j++){
        let path=(prev+1+Math.floor(next()*3))%4;
        if(l===1)path=[0,3,1,2][j];
        else if(l%3===0)path=pattern[j%4]^flip;
        else if(l%5===0&&j%2)path=prev^3;
        if(path===prev)path^=1;
        if(things.length)deadline+=gap+(j?0:.39);
        const big=j===goldSlot||(l%5===0&&j===0);
        things.push({lane:path,big,deadline,hitAt:Math.round(deadline*1000),start:deadline-dur,dur,done:false,ping:false,level:l,slot:j,count});
        prev=path;
      }
    }
    return things;
  }
 const things=restore?.things||fruitRoute(g.seed);
 let lastInput=restore?.lastInput??-32;
 const clock=()=>Math.round(t*1000);
 function snapshot(){return {things,lastInput,t,score,basket,level,lane,streak,progress,misses,finishAt,hasGold,hearts,healed,ended}}
 if(restore){
    ({t,score,basket,level,lane,streak,progress,misses,finishAt,hasGold,hearts,healed,ended}=restore);
    for(const n of ['side','body','turn','tail'])poses[n].x=lane%2?1:-1;
    poses.lift.x=lane<2?1:0;markLane(lane)
 }
 const zone=()=>Math.floor((level-1)/10);
 function publish(){
   g.clock?.(clock());
   g.set(score,'Жизни','♥'.repeat(hearts)||'—','Улов',basket);
   const item=hearts?things[progress]:things[progress-1];
   g.level(level,item?item.slot/item.count:1)
 }
 publish();
 function change(i){
   const ms=clock();
   if(ended||i===lane||finishAt||!(i>=0&&i<4)||!Number.isInteger(i)||ms-lastInput<32)return;
   lastInput=ms;g.record?.([ms,i]);
   const side=i%2===1?1:-1;
   if((i%2)!==(lane%2)){
      jumpT=0;
      flash(mid-side*41*U,feet,0,12,.73);
   }
   turnT=0;lane=i;markLane(i);g.audio('leap',side*.63,.78);
 }
 const layers=[];
 for(let i=0;i<146;i++)layers.push({x:rand(),y:rand(),q:.08+rand()*.95,u:rand()*TAU});
 const layer=document.createElement('canvas');layer.width=(w+60)*1.6;layer.height=(h+36)*1.6;
 const ctx=layer.getContext('2d');ctx.scale(1.6,1.6);backdrop(ctx,grove,w+60,h+36);
 const shade=ctx.createLinearGradient(0,0,0,h);shade.addColorStop(0,'#00224920');shade.addColorStop(.63,'#001a381f');shade.addColorStop(1,'#89befb30');ctx.fillStyle=shade;ctx.fillRect(0,0,w+60,h+36);
 function snowfall(front){
   for(let i=0;i<layers.length;i+=g.eco===2?3:g.eco?2:1){let p=layers[i];
      if(front!==(p.q>.77))continue;
      const z=p.q,x=((p.x*(w+150)+cos(p.u+t*.8)*16*z+19*z*t)%(w+150))-75+viewport*z*23;
      const y=(p.y*(h+66)+t*(15+35*z*z))%(h+66)-32;
      const sz=z*(front?2.45:1.75);
      c.globalAlpha=(front?.47:.79)*(.74+.22*sin(t*3+p.u));
      if(z>.993)soft(x,y,9,9,'#f2fcffbc');else ellipse(x,y,sz,sz,'#f1ffff')
   }
   c.globalAlpha=1;
 }
 // Cache translucent northern-light ribbons. Stagger the facets and tint individual rays.
 const curtains=[0,1].map(n=>{
    const aur=document.createElement('canvas'),sw=w+168;aur.width=sw;aur.height=206;
    const a=aur.getContext('2d');
    for(let i=0;i<sw;i+=2){
        let u=i/sw,low=117+30*sin(u*6.283+n*2.7)+sin(u*14+n*3)*11+sin(u*21)*3;
        let hgt=74+28*cos(u*16+n)+8*rand(),g=a.createLinearGradient(0,low-hgt,0,low+15);
        let col=n?'#45cfff':'#3affb0';
        g.addColorStop(0,col+'00');g.addColorStop(.64,col+'29');g.addColorStop(.84,col+'68');g.addColorStop(.92,'#abffe827');g.addColorStop(1,col+'00');
        a.globalAlpha=(.36+.2*rand())*(.62+sin(u*10.6+n*4)*.32);a.fillStyle=g;
        a.fillRect(i,low-hgt,2,hgt+17);
    }
    return aur
 });
 function heavens(){
   c.save();c.drawImage(layer,-30+viewport*4,-18+sin(t*.7)*1.4-(compact?16:0),w+60,h+36);
   let amp=compact?.6:1;
   const climate=zone();
   if(climate){
     const shade=c.createLinearGradient(0,0,0,h*.66);
     shade.addColorStop(0,colors[climate][5]);shade.addColorStop(1,'#18498500');
     c.fillStyle=shade;c.fillRect(0,0,w,h*.66)
   }
   // Distant animated shafts of auroral light.
   c.globalCompositeOperation='screen';
   for(let j=0;j<(g.eco?1:2);j++)c.drawImage(curtains[j],-84+sin(t*.34+j*2)*77,-27+cos(t*.32+j*2)*17);
   for(let i=0;i<22;i++){
     const x=mid+viewport*7+sin(i*987.1)*mid*.82,y=14+((i*33.8)%113);
     glint(x,y,(2.3+2.1*sin(t*2+i))*U,.14,'#dcfffdb5');
   }
   if(!reduced){let u=t%7/1.26;
    if(u<1){
      let x=mix(w*.2,w*.85,u),y=18+u*82,len=100*amp;
      let l=c.createLinearGradient(x-len,y-18,x,y);l.addColorStop(0,'#98fff900');l.addColorStop(1,'#ebffffcc');
      c.beginPath();c.moveTo(x-len,y-18);c.lineTo(x,y);c.strokeStyle=l;c.lineWidth=1.5;c.stroke();glint(x,y,7,.2)
    }
   }
   c.restore();
   // Multiple planes move at different rates as the basket swings.
   for(const dir of [-1,1]){
     let x=mid+dir*(compact?187:377)+viewport*10;
     let ground=compact?361:375;
     c.save();c.globalAlpha=.81;
     show(pine,x,ground,compact?148:218,compact?174:262,0,dir,1);
     if(g.eco!==2)show(pine,x-dir*(compact?44:86),ground-14,compact?72:120,compact?103:144,0,-dir,1);
     c.restore();
     let postX=mid+dir*(compact?181:374)+viewport*12;
     show(lantern,postX,ground+54,compact?116:180,compact?119:186,0,dir,1);
     let py=ground+54-(compact?99:156);
     soft(postX,py,42*U,52*U,'#ffbb38a6');soft(postX,ground+54,120,21,'#ffb54477');
     show(gifts,mid+dir*(compact?192:384)+viewport*19,feet-4,compact?63:101,compact?64:98,0,dir,1)
   }
   soft(mid,feet+8,compact?193:310,compact?36:55,'#c7e9ffad');
   for(let i=0;i<18;i++){
     let x=mid+sin(i*39)*mid*.76,y=feet+14+(19*i)%69;
     glint(x,y,max(0,sin(i*3+t*2.35))*3.8,.12,'#fcffffe3')
   }
   snowfall(false)
 }
 function foreground(){
   c.save();
   for(const s of [-1,1]){
      const x=mid+s*(mid+10)+viewport*24,size=compact?153:276;
      show(bough,x-s*size*.18,-size*(compact?.34:.46)+cos(t*1.7+s)*2,size,size*.84,.041*s*sin(t*1.8+s),-s,0);
      
   }
   snowfall(true);
   c.restore()
 }
 function citrusSprite(x,y,r,big,alpha=0){
   const a=big?gold:orange;
   c.save();c.translate(x,y);c.rotate(alpha);
   let d=r*(big?2.57:2.43);
   c.drawImage(...a,-d*(big?.473:.493),-d*(big?.625:.574),d,d);c.restore()
 }
 // Basket, shoulders, head, paws and tail have different inertia. Resolve a reach to the rim in the pose's local frame.
 function limb(x,y,tx,ty,sz){
   const dx=tx-x,dy=ty-y,a=atan2(dy,dx);
   const length=hypot(dx,dy);
   show(arm,(x+tx)*.5,(y+ty)*.5,length+sz*.83,sz*1.14,a);
   
 }
 function puppet(dt){
   const dir=lane%2?1:-1,goal=lane<2?1:0,s=poses;
   const next=finishAt?null:things[progress],urgent=next&&next.lane===lane&&next.deadline-t<.26;
   const side=spring(s.side,dir,urgent?56:40,dt,.86),lift=spring(s.lift,goal,urgent?49:35,dt,.83);
   // After a catch, a short anticipatory glance follows the next fruit.
   const focus=next&&next.start<=t&&turnT>.29&&catchT>.47&&missT>.43&&next.deadline-t<1.46;
   const headTarget=focus?lanes[next.lane].sign:dir;
   const body=spring(s.body,dir,22,dt,.73),gaze=spring(s.turn,headTarget,32,dt,.8);
   const wag=spring(s.tail,dir,15,dt,.69),away=1-clamp(abs(side));
   const facing=gaze<0?-1:1,amplitude=reduced?.26:1;
   const arrival=next&&next.lane===lane?clamp(1-(next.deadline-t)*1.8):0;
   let springUp=sin(PI*clamp(jumpT/.233))*25*amplitude;
   let dip=sin(PI*clamp(catchT/.14))*9,cheer=sin(PI*clamp((catchT-.07)/.295))*(hasGold?22:14)*amplitude;
   let liftOff=springUp+cheer,breath=sin(t*3.86)*2.65*amplitude;
   let land=sin(PI*clamp((jumpT-.219)/.127))*6.5*amplitude;
   let crouch=(1-lift)*20+dip+land,lean=-.029*body+body*(1-lift)*.138;
   let baseY=compact?114:105;
   let bx=(158+22*lift)*side,by=-mix(baseY,272,lift)+away*(21+153*lift)-liftOff*.4+dip+1.6*breath;
   let depth=1+away*.19,bang=exp(-catchT*9)*sin(catchT*31);
   let tx=body*(10+3*(1-lift)),ty=-106-liftOff+crouch*.5+breath*.54;
   let hx=tx+gaze*(9+6*(1-lift))+s.body.v*.32,hy=-238+crouch*1.27+breath-liftOff-6*arrival;
   const pitch=.047*gaze+(1-lift)*gaze*.11-.085*arrival*gaze*lift+(focus?(next.lane<2?-.08:.04)*gaze:0);
   const roll=lean*.49+pitch-s.turn.v*.004+bang*.108*body+.016*cos(t*4.9);
   if(t>blinkAt+.097)blinkAt=t+1.6+rand()*2.6;
   let mood=(missT<.43)?5:(catchT<.33)?4:(t>=blinkAt||catchT<.425)?3:(abs(gaze)<.6||turnT<.048)?0:((focus?next.lane<2:lift>.55)?1:2);
   const flip=side<0?-1:1;
   c.save();c.translate(mid,feet);c.scale(U,U);
   soft(tx*.42,4,191,25,'#25518ab9');soft(tx,6,104-liftOff*.7,15,'#14223fa9');
   soft(bx,6,112,12,'#41477d55');
   const aura=clamp(1-goldT/1.3);
   if(aura>0){
     c.save();c.translate(tx,ty-72);c.globalCompositeOperation='screen';c.globalAlpha=aura*.62;
     soft(0,0,320,290,'#ffd342c5');
     c.rotate(t*.7);
     for(let i=0;i<16;i++){
       c.rotate(PI/8);
       const rays=c.createLinearGradient(64,0,274,0);
       rays.addColorStop(0,'#fff0ab8e');rays.addColorStop(1,'#ffb44400');c.fillStyle=rays;
       c.beginPath();c.moveTo(14,0);c.lineTo(299,-24);c.lineTo(299,24);c.closePath();c.fill();
     }
     c.restore()
   }
   // The tail continues to swing after a change of side. The outside heel pushes off first.
   const swish=sin(4.09*t)*.144+.32*bang;
   show(tail,tx-wag*73,ty+76,103,148,(-.34+swish)*wag,wag>0?-1:1,.97);
   for(let sign of [-1,1]){
     let ground=sign*body,fx=sign*(53+liftOff*.51)+tx*.26,fy=-14-liftOff*(1+ground*.29)+sin(t*4)*1.1;
     soft(fx,5,50,9,'#23132a92');
     show(foot,fx,fy,68,42,sign*(liftOff*.016+.055),sign)
   }
   let shoulder=tx+body*83,farX=bx+flip*42*depth,farY=by+29;
   limb(shoulder,ty-16,farX,farY,39);
   show(paw,farX+flip*22,farY+1,45,36,flip*.24,flip);
   show(torso,tx,ty,218-10*abs(body),184+breath*.55-crouch*.54,lean,facing);
   soft(tx+body*6,ty-60,106,38,'#42200e6c');
   // The eyes follow the raised/lowered lane. A forward view bridges left and right profiles.
   c.save();c.translate(hx,hy);c.rotate(roll);c.scale(facing,1);
   const hs=1+.025*sin(PI*clamp(turnT/.23));
   show(face[mood],0,0,250*hs,181*hs);
   if(mood===4){
     glint(106,-4,10+sin(t*34)*3,t*.7,'#ffffdd');
     if(hasGold)glint(-88,-61,14+sin(t*29)*5,t,'#fff99a')
   }
   c.restore();
   let nearX=bx-54*side*depth,nearY=by+55*depth;
   let elbowX=mix(tx-51*side,nearX,.51)+14*side*lift,elbowY=mix(ty,nearY,.48)+21;
   let sx=tx-53*side,sy=ty-9;
   soft((nearX+sx)/2,sy+15,72,36,'#65331658');
   limb(sx,sy,elbowX,elbowY,55);
   limb(elbowX,elbowY,nearX,nearY,50);
   c.save();c.translate(bx,by);c.rotate(clamp(-.0043*s.side.v,-.153,.153)+side*.054*bang+sin(t*4.4)*.009);
   c.scale(depth,depth);
   soft(0,20,115,80,'#ffd56231');
   show(pail,0,0,155,113,0,1,.177);
   if(basket){
     c.save();c.beginPath();c.moveTo(-66,-88);c.lineTo(66,-88);c.lineTo(66,0);
     c.bezierCurveTo(35,21,-40,21,-66,0);c.closePath();c.clip();
     let bounce=bang*12;
     citrusSprite(-31,-bounce*.8,24,false,-.49);
     if(basket>=2)citrusSprite(31,-bounce,25,false,.56);
     if(basket>=3||hasGold)citrusSprite(2,-13-abs(bounce),hasGold?26:24,hasGold,.12);
     c.restore()
   }
   glint(34,46,3+2*sin(t*6),.2,'#fffecc');
   c.restore();
   show(paw,nearX,nearY,55*depth,44*depth,.24*flip,flip);
   c.restore()
 }
 function brighten(a,hot){
   const active=a.i===lane,nums=compact?5:10;
   if(hot&&!active){
     let z=sin(t*12);
     soft(a.x,a.y-6,43*U,35*U,'#ffb63c80');
     c.save();c.beginPath();c.ellipse(a.x,a.y+2,(33+z*4)*U,9*U,0,0,TAU);
     c.strokeStyle='#ffeca7';c.lineWidth=2;c.stroke();c.restore()
   }
   for(let j=0;j<nums;j++){
     let v=a.at((j+.75)/nums),lit=sin(j*1.3-t*9)>.12,sel=active||hot;
     let color=sel?(lit?'#fff793':'#ffb51c'):colors[zone()][lit?0:1];
     if(sel&&(!g.eco||lit))bead(v.x,v.y+13*v.z,4.2*v.z,color);
     else ellipse(v.x,v.y+13*v.z,2.7*v.z,2.7*v.z,color)
   }
   if(active){
     let v=a.at(1);
     bead(v.x,v.y-8*v.z,6*v.z,'#ffcc39');glint(v.x,v.y-8*v.z,10*v.z,t,'#fff8c4')
   }
 }
 function toss(f){
   const a=lanes[f.lane],u=(t-f.start)/f.dur,v=clamp((u-.785)/.215),r0=f.big?33:24;
   let p=a.at(clamp(u/.785)),r=p.z*r0*(1+.092*sin(PI*v));
   let x=mix(p.x,a.x,v),y=mix(p.y-r,a.y-3*U,v*v)-sin(PI*v)*9*U;
   const rot=f.big?a.sign*(.25*sin(u*9)-v*.4):-a.sign*(u*TAU*(compact?1:1.55)+v*.5);
   if(v<.2)soft(p.x,p.y+1,r*1.1,5.5*p.z,'#4e2511b4');
   if(f.big){
     soft(x,y,2.34*r,2.34*r,'#ffbd23d4');
     for(let k=0;k<8;k++){
       let theta=k*PI*.25+t*1.9,z=1.3+sin(t*3+k)*.16;
       glint(x+cos(theta)*z*r,y+sin(theta)*z*r,(4+2*sin(t*6+k))*p.z,t,'#fff7a4')
     }
   }
   if(!reduced&&u>.04){
     for(let j=1;j<=6;j++){
       let q=a.at(clamp((u-.022*j)/.785)),k=(1-j/7);
       c.globalAlpha=.83*k;
       glint(q.x+sin(t*5+j)*r*.35,q.y-r*(.4+sin(t*7-j)*.37),k*7*p.z,t+j,f.big?'#ffde6e':'#fffbdd')
     }c.globalAlpha=1
   }
   citrusSprite(x,y,r,f.big,rot);
   soft(x-r*.32,y-r*.46,r*.41,r*.29,'#fffbc275');
   if(!f.ping&&u>.716){f.ping=true;g.audio('roll',a.sign*.75,.6+.22*f.big)}
 }
 function result(f){
   const a=lanes[f.lane],pan=a.sign*.61,age=t-f.deadline;
   f.done=true;progress++;
   if(f.lane===lane){
      basket++;streak++;let extra=streak%5===0?10:0,pts=f.big?30:10;
      score+=pts+extra;hasGold=f.big;catchT=age;missT=10;
      if(f.big)goldT=age;
      g.audio(f.big?'big':'catch',pan,1.05);
      g.float(a.x,a.y-24*U,'+'+pts,'#ffdf69');
      flash(a.x,a.y,1,f.big?32:16,U*(f.big?1.3:.85));
      rings.push({x:a.x,y:a.y,at:t,big:f.big});
      if(extra){
        healed=streak%10===0&&hearts<3;
        if(healed){
          hearts++;g.float(mid,feet-40,'+1 ♥','#ffb5d5');
          flash(mid,feet-48,3,21,.78)
        }
        g.audio('combo',-.2*pan,.73);comboT=age;
        for(let i of [-1,1]){
          const x=mid+i*(compact?94:210),y=(compact?86:85)+i*21;
          flash(x,y,3,36,compact?.61:1.15);rings.push({x,y,at:t,big:true})
        }
      }
   }else{
      misses++;hearts--;streak=0;missT=age;catchT=10;comboT=10;
      let lost=min(score,f.big?15:5);score-=lost;
      citrus.push({x:a.x,y:a.y,at:f.deadline,big:f.big,sign:a.sign,impacted:false});
      g.float(a.x,a.y-28,lost?'−'+lost:'Мимо!','#ffb49a')
   }
   if(hearts&&f.slot===f.count-1){
     levT=age;
     flash(mid,80,3,32,1);
     if(level<50)level++;
     if(f.level%5===0){
       for(const sign of [-1,1])flash(mid+sign*w*.29,108,3,24,1.1)
     }
   }
   if(!hearts||progress===things.length)finishAt=t+.8;
   publish()
 }
 function salute(){
   const age=min(comboT,levT,goldT+.05);
   if(reduced||age>1.5)return;
   c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
   for(let j=0;j<3;j++){
     let u=(age-j*.206)/.98;
     if(u<0||u>1)continue;
     const cx=mid+(j===2?0:(j?1:-1))*(compact?118:204),cy=(compact?77:86)-j*13;
     const palette=colors[zone()].slice(2,5);
     let spread=(compact?53:83)*(1-exp(-4.4*u));
     c.globalAlpha=clamp(1-2*u);
     soft(cx,cy,81,69,'#ffb7329b');
     c.globalAlpha=clamp(1-u**1.4);
     for(let q=0;q<28;q++){
       let angle=q*TAU/28,mag=spread*(.79+.21*sin(q*37)),x=mag*cos(angle),y=mag*sin(angle),v=u*u*45;
       c.beginPath();c.moveTo(cx+x*.77,cy+y*.77+v*.85);c.lineTo(cx+x,cy+y+v);
       c.strokeStyle=q%2?palette[j]:'#ffdf9a';c.lineWidth=(1-u)*2+.2;c.stroke();
       if(q%3===0)glint(cx+x,cy+y+v,1.8+1.6*sin(q+u*24),angle,'#fff6b8')
     }
   }
   c.restore()
 }
 function afterEffects(){
   for(const p of rings){
     let u=(t-p.at)/.58;
     if(u>=1)continue;
     let r=(12+(p.big?110:74)*(1-(1-u)**3))*U;
     c.save();c.globalAlpha=(1-u)**2*.9;c.beginPath();c.ellipse(p.x,p.y,r,r*(p.big?.96:.61),0,0,TAU);c.strokeStyle='#fff7bd';c.lineWidth=4*(1-u)+.5;c.stroke();
     soft(p.x,p.y,r*1.33,r,'#ffd54986');c.restore()
   }rings=rings.filter(p=>t-p.at<.58);
   for(const d of citrus){
     let u=t-d.at,r=(d.big?33:24)*U,floor=feet+12-r;
     let x=d.x-u*67*d.sign*U,y=d.y+U*u*(180+1090*u);
     if(y>=floor){
       if(!d.impacted){
         d.impacted=true;flash(x,floor+5,2,21,U);flash(x,floor+10,0,11,U*.7);
         g.audio('splat',d.sign*.46,.82);
         splashes.push({x,at:t})
       }
     }else citrusSprite(x,y,r,d.big,u*9)
   }
   citrus=citrus.filter(p=>!p.impacted);
   for(const q of splashes){c.globalAlpha=clamp(1-(t-q.at)*1.25);soft(q.x,feet+6,56*U,12*U,'#ff8b1bac')}
   c.globalAlpha=1;splashes=splashes.filter(q=>t-q.at<.8)
 }
 function draw(dt){
   if(ended)return;
   t+=dt;catchT+=dt;missT+=dt;jumpT+=dt;levT+=dt;comboT+=dt;goldT+=dt;turnT+=dt;
   const ms=clock();g.clock?.(ms);
   while(!finishAt&&progress<things.length&&ms>=things[progress].hitAt)result(things[progress]);
   const target=lane%2?1:-1;
   viewport=mix(viewport,target*(reduced?.05:.69),1-exp(-dt*5.25));g.amb((level-1)/49,viewport*.45,0);
   c.save();
   const pulse=reduced?0:.026*exp(-goldT*3.1)*sin(PI*clamp(goldT/.6))+.013*exp(-jumpT*6)*sin(PI*clamp(jumpT/.35));
   if(pulse>.0001){c.translate(mid,h*.54);c.scale(1+pulse,1+pulse);c.translate(-mid,-h*.54)}
   heavens();salute();
   const warm=finishAt?null:things[progress];
   for(let i=0;i<4;i++){
     rails[i]();
     const hot=!!warm&&warm.lane===i&&warm.deadline-t<.93;
     controls[i].classList.toggle('approaching',hot&&i!==lane);
     brighten(lanes[i],hot)
   }
   puppet(dt);
   for(let i=progress;!finishAt&&i<things.length&&things[i].start<=t;i++)toss(things[i]);
   afterEffects();updateParticles(dt);
   foreground();
   let text=streak>1?'Подряд  ×'+streak:misses?'Промахов  '+misses:basket?'В цель!':'Лови мандарины!';
   if(comboT<1.02)text=healed?'+10 очков   +1 ♥':'Серия ×'+streak+'   +10';
   if(!hearts)text='Жизни закончились';
   if(hearts&&progress===things.length)text='Финиш!';
   capsule(c,mid,h-45,compact?200:225,36,18,'#052041e3',comboT<1.02?'#ffe185':'#b0e0ff88');
   caption(c,mid,h-44,text,17,comboT<1.02?'#ffe47c':'#fff');
   c.restore();
   if(finishAt&&t>=finishAt){
     ended=true;
     if(hearts)g.audio('win',0,.86);
     g.finish((hearts?'Пройдены все 50 уровней! ':'Жизни закончились. ')+'Поймано '+basket+' из '+progress+'. Промахов — '+misses+'.')
   }
 }
 return {draw,snapshot,select:change,key(code){
    let i=['KeyQ','KeyE','KeyA','KeyD'].indexOf(code);
    if(i<0)i=['Digit1','Digit2','Digit3','Digit4'].indexOf(code);
    if(i>=0)change(i);
    if(code==='ArrowLeft')change(lane&2);if(code==='ArrowRight')change(lane|1);
    if(code==='ArrowUp')change(lane&1);if(code==='ArrowDown')change(lane|2)
 },down(x,y){
    let index=x>=mid?1:0,a=lanes[index+2];
    let u=clamp((x-a.at(0).x)/(a.end-a.at(0).x));
    let border=a.at(u).y-(compact?50:68);
    change(index+(y>border?2:0))
 }}
}

function sled(g,restore=null){
  const c=g.c, W=g.w,H=g.h,X=W/2,compact=W<600,L=compact?109:154, Y=H*.883, scale=compact?.84:1;
  const mountains=document.getElementById('alps'),atlas=document.getElementById('scenery'),props=document.getElementById('obj');
  const pi=Math.PI,tau=2*pi,{sin,cos,abs,min,max,exp,round}=Math, clamp=(x,a=0,b=1)=>max(a,min(b,x));
  const reduced=typeof lowMotion!=='undefined'&&lowMotion;
  let p=c,seed=1093,eco=0,light=false;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const grad=(y,h,...colors)=>{let l=p.createLinearGradient(0,y,0,y+h);colors.forEach((f,i)=>l.addColorStop(i/(colors.length-1),f));return l};
  function dot(x,y,r,f,ry=r){p.fillStyle=f;p.beginPath();p.ellipse(x,y,r,ry,0,0,tau);p.fill()}
  function line(a,b,x,y,w,f){p.beginPath();p.moveTo(a,b);p.lineTo(x,y);p.lineWidth=w;p.strokeStyle=f;p.stroke()}
  function poly(a,f,s,w=1){
    p.beginPath();p.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)p.lineTo(a[i],a[i+1]);
    if(f){p.fillStyle=f;p.closePath();p.fill()}if(s){p.strokeStyle=s;p.lineWidth=w;p.stroke()}
  }
  function box(x,y,w,h,r,f){p.fillStyle=f;p.beginPath();p.roundRect(x,y,w,h,r);p.fill()}
  function bake(w,h,draw,o=w/2,v=h,d=1.5){
    const from=p,el=document.createElement('canvas');el.width=round(w*d);el.height=round(h*d);p=el.getContext('2d');
    p.scale(el.width/w,el.height/h);p.translate(o,v);p.lineJoin='round';p.lineCap='round';draw();p=from;
    // Small copies keep distant props from sampling full-size textures every frame.
    let lo;
    return (x,y,s=1,sy=s)=>{
      if(eco&&s<.39&&sy<.39&&el.width>88){
        if(!lo){
          lo=document.createElement('canvas');lo.width=Math.ceil(el.width*.34);lo.height=Math.ceil(el.height*.34);
          lo.getContext('2d').drawImage(el,0,0,lo.width,lo.height)
        }
        p.drawImage(lo,x-o*s,y-v*sy,w*s,h*sy)
      }else p.drawImage(el,x-o*s,y-v*sy,w*s,h*sy)
    };
  }
  function shine(color){
    return bake(128,128,()=>{let a=p.createRadialGradient(0,0,0,0,0,64);a.addColorStop(0,color+'ff');a.addColorStop(.24,color+'88');a.addColorStop(.6,color+'30');a.addColorStop(1,color+'00');p.fillStyle=a;p.fillRect(-64,-64,128,128)},64,64,1)
  }
  const fire=shine('#ffb220'),warm=shine('#ffedac'),red=shine('#ff4128'),ice=shine('#eeffff'),shade=shine('#33579f');
  function sparkle(x,y,r,clr){
    const d=r*.155;poly([x-r,y,x-d,y-d,x,y-r,x+d,y-d,x+r,y,x+d,y+d,x,y+r,x-d,y+d],clr)
  }
  function tile(image,i,sx,sy,sw,sh,width,height){
    const bw=image.naturalWidth/2,bh=image.naturalHeight/2;
    const x=(i%2+sx)*bw,y=(Math.floor(i/2)+sy)*bh,w=sw*bw,h=sh*bh;
    return bake(width,height,()=>p.drawImage(image,x,y,w,h,-width/2,-height,width,height),width/2,height,1.35)
  }
  const player=tile(props,2,.035,.005,.84,.99,126,150);
  const holidayTree=tile(props,3,.023,.012,.955,.963,233,269);
  const fir=atlas?tile(atlas,0,.116,.01,.786,.98,230,287):holidayTree;
  const hut=atlas?tile(atlas,1,.004,.006,.992,.977,371,355):holidayTree;
  const lantern=atlas?tile(atlas,2,.37,.005,.27,.99,54,201):holidayTree;
  const fence=atlas?tile(atlas,3,.005,.19,.98,.665,134,86):holidayTree;
  const crystal=bake(222,60,()=>{
    for(let i=0;i<1000;i++){
      const x=rand()*222,y=rand()*60;
      p.fillStyle=i%3?'#ffffff65':'#486bac2f';p.fillRect(x,y,rand()*1.7+.3,.3+rand());
    }
  },0,0,1.5);
  seed=1093;
  const gift=tile(document.getElementById('greens'),1,.005,.015,.99,.942,126,116);
  const starGold=bake(180,180,()=>{
    fire(0,0,1.38);warm(0,0,.9);
    const v=Array.from({length:10},(_,i)=>{let a=tau*i/10,r=i%2?19:37;return [sin(a)*r,-cos(a)*r]});
    for(let k=4;k>=0;k-=2)poly(v.flatMap(([x,y])=>[x,y+k]),'#faaf13',k?'#be5303':'#fff3b7',5);
    for(let i=0;i<10;i++){
      const b=v[i],d=v[(i+1)%10],l=p.createLinearGradient(0,0,(b[0]+d[0])*.48,(b[1]+d[1])*.48);
      l.addColorStop(0,i%2?'#ffcd42':'#fff6b8');l.addColorStop(.62,['#ff9907','#fffaaf','#ffcc1e','#fff590','#d46a00','#ffe953','#c26000','#ffb10c','#fffed4','#ffcb28'][i]);
      l.addColorStop(1,i%2?'#fff086':'#e27d00');
      poly([0,0,...b,...d],l,l,.7)
    }
    sparkle(-11,-15,11,'#ffffff');dot(1,-2,2,'#fff');
  },90,90);
  const starIce=bake(180,180,()=>{
    ice(0,0,1.31);
    const v=Array.from({length:10},(_,i)=>{let a=tau*i/10,r=i%2?20:39;return [sin(a)*r,-cos(a)*r]});
    for(let k=4;k>=0;k-=2)poly(v.flatMap(([x,y])=>[x,y+k]),'#2ad6f5',k?'#1e59ac':'#f3ffff',5);
    for(let i=0;i<10;i++){
      const b=v[i],d=v[(i+1)%10],l=p.createLinearGradient(0,0,(b[0]+d[0])*.48,(b[1]+d[1])*.48);
      l.addColorStop(0,i%2?'#8fffff':'#eafcff');
      l.addColorStop(.55,['#1292df','#f4ffff','#62daff','#83fbff','#0958c3','#91fafa','#096acb','#09c6ee','#fcffff','#21c2ec'][i]);
      l.addColorStop(1,i%2?'#83fdff':'#1683d4');poly([0,0,...b,...d],l,l,.7)
    }
    sparkle(-10,-15,13,'#fff');sparkle(14,8,7,'#fff')
  },90,90);
  const gate=final=>bake(614,442,()=>{
    const h=final?365:345;
    for(let k of [-1,1]){
      const x=k*245;
      const paint=p.createLinearGradient(x-9,0,x+9,0);
      ['#8c0c19','#f04138','#fb7861','#aa0e26','#64041b'].forEach((a,i)=>paint.addColorStop(i/4,a));
      box(x-10,-h,20,h,8,paint);
      for(let j=25;j<h-10;j+=43)poly([x-10,-j,x+10,-j-9,x+10,-j-26,x-10,-j-16],grad(-j-20,20,'#ffffff','#b0d7fa'));
      box(x-19,-20,38,21,5,'#664334');box(x-19,-23,38,12,5,'#efa831');
      box(x-19,-h-9,38,12,5,'#ffb13b');dot(x,-h-19,15,'#ffcc6d');fire(x,-h-19,.76);dot(x,-h-19,9,'#fff8cd');
    }
    let prevY=-h;
    for(let i=0;i<=42;i++){
      let x=-245+i*490/42,y=-h+sin(pi*i/42)*44;
      if(i)line(x-490/42,prevY,x,y,5,'#464335');
      if(!final&&i%3===0)poly([x-10,y,x+10,y,x,y+27],i%2?'#d21d33':'#ffc646');
      let clr=i%3?'#ffe87f':'#ff5332';
      (i%3?fire:red)(x,y,.45);dot(x,y,5,clr);dot(x-1,y-1,2.4,'#fff');prevY=y
    }
    if(final){
      box(-216,-400,432,120,25,'#ffc450');box(-210,-394,420,108,20,grad(-397,115,'#ff664a','#d91633','#800926'));
      p.font='bold 80px Mont, sans-serif';p.textAlign='center';p.fillStyle='#fff9cc';p.fillText('ФИНИШ',0,-313,383);
      for(let j=-185;j<=185;j+=20)dot(j,-291,3,'#fff9b8');
    }else{
      starGold(0,-300,.97);
      for(let k of [-1,1]){starGold(120*k,-308,.65);starGold(188*k,-324,.46)}
    }
  },307,442,1.25);
  const arch=gate(false),finishArch=gate(true);
  const mw=compact?755:1034,mh=mw*.4;
  const panorama=bake(mw,mh,()=>p.drawImage(mountains,0,0,mw,mh),0,0,compact?1.12:1.3);
  function routeRandom(seed){
    if(seed===undefined)return Math.random;
    let v=seed>>>0;
    return ()=>{
      v^=v<<13;v^=v>>>17;v^=v<<5;
      return (v>>>0)/4294967296;
    };
  }
  
  function trackMs(d){
    return Math.round(1000*(Math.sqrt(1+.0084*d)-1)/.0042);
  }
  
  function sledRoute(seed){
    const next=routeRandom(seed),waves=[],jumps=[];
    let prev=0,lastSide=-1,hold=0,d=1.65;
    for(let l=1;l<=50;l++){
      const zone=Math.floor((l-1)/10),count=zone+4;
      const blueAt=l===1?count-1:1+Math.floor(next()*(count-1));
      for(let j=0;j<count;j++){
        const n=waves.length;
        let dir=prev;
        if(n===0)dir=0;
        else if(n===1||hold>=1||l%3===0||next()<.54+.008*l){
          dir=prev===0?(l%3===0?-lastSide:next()<.5?1:-1):0;hold=0;
        }else hold++;
        const danger=[];
        if(n>=2){
          const tight=(l%5===0&&j%2===0)||(l>=6&&next()<.12+.011*l);
          if(tight)danger.push(...[-1,0,1].filter(k=>k!==dir));
          else danger.push(dir?0:prev||lastSide);
        }
        const blue=j===blueAt||(l%5===0&&j===0);
        waves.push({d,dir,danger,blue,hitAt:trackMs(d),passed:false,won:false,index:n,level:l,slot:j,count});
        if((j===1||zone>=2&&j===count-2)&&l%3!==1)jumps.push(d+.12);
        prev=dir;if(dir)lastSide=dir;
        d+=1.17+(j===count-1?.34:0);
      }
    }
    return {waves,jumps};
  }
  
  // Compute from the last input, not a sampled display frame.
  function steering(anchor,target,ms){
    const dt=(ms-anchor.ms)/1000,k=23,e=Math.exp(-k*dt);
    const delta=anchor.x-target,tail=anchor.v+k*delta;
    return {ms,x:target+(delta+tail*dt)*e,v:(anchor.v-k*tail*dt)*e};
  }
  function collisionX(anchor,target,ms){
    return Math.round(steering(anchor,target,ms).x*1e8)/1e8;
  }
  function protectionEnds(ms,finishMs){
    return ms+Math.round(1140-240*ms/finishMs);
  }
  const {waves,jumps}=restore||sledRoute(g.seed),decor=[];
  const end=waves[waves.length-1].d+.56,accel=.0021;
  const total=(Math.sqrt(1+4*accel*end)-1)/(2*accel);
  const finishMs=trackMs(end),clock=()=>Math.round(t*1000);
  const distance=t=>t+accel*t*t;
  const skies=['#16369700','#02e0ad35','#774acf44','#ff754844','#3b3ec451'];
  const railPaint=['#df4156ae','#078f9bd9','#833ed7c7','#ea710dd1','#2359c6d9'];
  for(const sign of [-1,1]){
    for(let d=-.25;d<end+16;d+=.35+.68*rand()){
      let house=rand()<.16;
      decor.push({d,l:sign*(house?4.7+rand()*1.7:4+rand()*6),kind:house?'hut':'forest',size:.88+rand()*.65})
    }
    for(let i=0,d=sign<0?.29:-.02;d<end+10;i++,d+=.76+rand()*.47){
      decor.push({d,l:sign*(2.5+rand()*.48),kind:i%3===0?'decorated':'fir',size:.87+rand()*.41})
    }
    for(let i=0,d=.63;d<end+8;i++,d+=1.54){
      decor.push({d,l:sign*1.78,kind:'lamp',size:1});
      if((i+(sign===1?1:0))%3===0)decor.push({d:d-.19,l:sign*1.89,kind:'gift',size:.63+rand()*.31});
    }
  }
  for(let q of waves)if(q.slot===q.count-1){
    const final=q.level===50;
    decor.push({kind:final?'finish':'arch',d:final?end:q.d+.35,l:0,size:1})
  }
  decor.sort((a,b)=>a.d-b.d);
  let near=0;
  const powder=Array.from({length:reduced?30:87},()=>[rand(),rand()*2-1,rand()]);
  const motes=Array.from({length:reduced?26:95},()=>[rand(),rand(),rand(),rand()]);
  const flecks=Array.from({length:120},()=>[rand(),rand(),rand()]);
  const pathX=z=>1.35*sin(.64*z+1)+.52*sin(.92*z-.4);
  const slopeX=z=>.864*cos(.64*z+1)+.4784*cos(.92*z-.4);
  const pathY=z=>30*sin(.69*z+3)+12*sin(.97*z+2);
  const slopeY=z=>20.7*cos(.69*z+3)+11.64*cos(.97*z+2);
  let t=0,best=0,hearts=3,a=0,b=0,shield=0,flash=0,ended=false,gesture=null;
  let vel=0,follow=0,turn=0,land=0,combo=0,flare=0,shineTime=0,air=0,curl=0;
  let dust=[],rings=[],history=[{d:-1,x:0}],stars=0,progress=0,level=1,healed=false,festival=-10;
  let anchor=restore?.anchor||{ms:0,x:0,v:0};
  let lastInput=restore?.lastInput??-32,safeUntil=restore?.safeUntil??0;
  function snapshot(){return {waves,jumps,anchor,lastInput,safeUntil,t,best,hearts,a,b,shield,vel,follow,turn,combo,air,curl,history,stars,progress,level,healed,festival,ended}}
  if(restore)({t,best,hearts,a,b,shield,vel,follow,turn,combo,air,curl,history,stars,progress,level,healed,festival,ended}=restore);
  function publish(){
    g.clock?.(clock());
    g.set(best,'Жизни','♥'.repeat(hearts)||'—','Звёзды',stars);
    const q=waves[progress];
    g.level(level,q?q.slot/q.count:clock()>=finishMs?1:.975);
  }
  publish();
  function step(k){
    const ms=clock();
    if(ended||!hearts||ms-lastInput<32)return;
    const next=clamp(b+k,-1,1);
    if(next!==b){
      anchor=steering(anchor,b,ms);lastInput=ms;
      g.record?.([ms,k]);b=next;g.audio('steer',k*.72,.73+.27*t/total)
    }
  }
  function burst(px,py,n,power,snow){
    for(let i=0;i<n;i++){
      let a=rand()*tau,v=power*(90+rand()*240);
      dust.push({x:px,y:py,vx:cos(a)*v,vy:sin(a)*v-90,t:0,life:.27+rand()*.41,r:1.9+rand()*4,snow})
    }
  }
  function draw(dt){
    if(ended)return;
    eco=g.eco||0;light=eco===2;
    const old=distance(t);
    t=min(total,t+dt);const ms=clock();g.clock?.(ms);
    shield=max(0,(safeUntil-ms)/1000);flash=max(0,flash-dt);land=max(0,land-dt);flare=max(0,flare-dt);shineTime=max(0,shineTime-dt);
    const pose=steering(anchor,b,ms);a=pose.x;vel=pose.v;
    follow+=(a-follow)*(1-exp(-8*dt));turn+=(clamp(vel/8,-1,1)-turn)*(1-exp(-15*dt));
    const dist=distance(t), speed=t/total, cx=pathX(dist),cy=pathY(dist),dx=slopeX(dist),dy=slopeY(dist);
    const bend=-.553*sin(.64*dist+1)-.44*sin(.92*dist-.4);
    let nextAir=0;
    for(let j of jumps){
      const u=(dist-j)/.88;
      if(old<j&&dist>=j){g.audio('air',a*.7,.9);curl=bend*.25}
      if(u>=0&&u<1)nextAir=4*u*(1-u);
      if(old<j+.88&&dist>=j+.88){land=.3;g.audio('landing',a*.72,.93)}
    }
    const landed=air>0&&nextAir===0;air=nextAir;
    const impact=sin(land*pi/.30)*land/.3;
    const far=H*.279+3*sin(dist*2)-dy*.34+air*6;
    const shock=reduced?0:sin(t*113)*flash*13+2*impact;
    const bank=reduced||light?0:clamp(-bend*.044-turn*.052+.018*sin(dist*.7),-.104,.104);
    const perspective=.86+.13*speed, offset=follow*(compact?.22:.26);
    function project(d){
      const z=d-dist,r=1/(1+perspective*z),x=X+(pathX(d)-cx-dx*z-offset)*L*r;
      const hill=(pathY(d)-cy-dy*z)*r;
      return {x,y:far+(Y-far)*r-hill,r,span:L*r}
    }
    const px=X+(a-offset)*L,py=Y-48*air+4*impact+1.6*sin(dist*14);
    if(landed)burst(px,Y,28,1.2,true);
    g.amb(speed,clamp(a*.49+bend*.29,-1,1),air);
    while(progress<waves.length&&waves[progress].hitAt<=ms){
      const q=waves[progress],crossing=collisionX(anchor,b,q.hitAt);
      q.passed=true;
      if(abs(crossing-q.dir)<.57){
        q.won=true;stars++;combo++;
        const value=q.blue?15:5,extra=combo%5===0?5:0;
        best+=value+extra;healed=combo%10===0&&hearts<3;
        if(healed){hearts++;g.float(px,py-79*scale,'+1 ♥','#ffc5dc')}
        g.audio(q.blue?'gem':'star',a*.78,.76+min(combo,10)*.024);
        burst(px,py-78,q.blue?20:12,q.blue?1.19:1,false);shineTime=.27;
        rings.push({x:px,y:py-67,t:0,blue:q.blue});g.float(px,py-135*scale,'+'+value,q.blue?'#96fdff':'#ffdf49');
        if(extra){flare=1.04;g.audio('combo',a*.43,.87);burst(px,py-89,17,1.24,false)}
      }else{
        combo=0;flare=0;
        if(q.hitAt>=safeUntil&&q.danger.some(d=>abs(crossing-d)<.46)){
          hearts--;safeUntil=protectionEnds(q.hitAt,finishMs);
          shield=max(0,(safeUntil-ms)/1000);flash=.4;g.audio('crash',a*.83,1);
          burst(px,py-40,25,1.18,true);g.float(px,py-126*scale,'−1 ♥','#ff5672');
          if(!hearts){
            ended=true;publish();g.finish('Жизни закончились. Собрано звёзд — '+stars+'.');break
          }
        }
      }
      progress++;
      if(q.slot===q.count-1){
        if(level%10===0)festival=t;
        if(level<50)level++
      }
      if(progress<waves.length||ms<finishMs)publish()
    }
    if(ms>=finishMs&&!ended){
      ended=true;best+=25;publish();g.audio('win',0,1);
      g.finish('Пройдены все 50 уровней! Звёзд собрано — '+stars+' из '+waves.length+'. За финиш +25 очков.')
    }
    const zone=Math.floor((level-1)/10);
    p=c;p.save();p.lineJoin='round';p.lineCap='round';
    p.translate(X+shock,Y+impact*5);p.rotate(bank);p.translate(-X,-Y);
    const horizon=far+dy/perspective;
    const ground='#142848';
    p.fillStyle=ground;p.fillRect(-80,-80,W+160,H+160);
    const my=(compact?-27:-16)+clamp((horizon-159)*.2,-6,6);
    p.save();p.translate(X,Y);p.rotate(-bank*.87);p.translate(-X,-Y);
    panorama(X-mw/2-(compact?0:26)-dx*(compact?32:17)-follow*6,my);
    if(zone){
      p.fillStyle=grad(-25,216,skies[zone],'#ffffff00');
      p.fillRect(-75,-25,W+150,216)
    }
    const blend=compact?142:172;
    p.fillStyle=grad(blend,113,'#b1ceff00','#a1bfe6dc','#94b5df');
    p.fillRect(-75,blend,W+150,114);
    p.fillStyle=grad(blend+113,H-blend-113,'#94b5df','#d9efff','#779dca');p.fillRect(-75,blend+113,W+150,H);p.restore();
    // Project the whole piste, including the two shoulder banks, on the same road mesh.
    const track=[];
    for(let z=-.39;z<(light?10:16);z+=(eco?.143:.085)+max(z,0)*(eco?.22:.127))track.push(project(dist+z));
    function road(a,b,f){
      p.beginPath();for(let q of track)p.lineTo(q.x+q.span*a,q.y);
      for(let i=track.length-1;i>=0;i--){let q=track[i];p.lineTo(q.x+q.span*b,q.y)}
      p.closePath();p.fillStyle=f;p.fill()
    }
    road(-1.68,1.68,grad(horizon,H-horizon,'#bed2f4','#eefaff','#caeafa','#e4f6ff','#aba8e2'));
    for(let sign of [-1,1]){
      road(sign*1.44,sign*1.65,'#6fa4d59c');road(sign*1.52,sign*1.68,'#f8fdff');
      if(!light){road(sign*1.59,sign*1.7,'#c8dcfb');road(sign*1.485,sign*1.52,'#5079b787')}
      road(sign*.47,sign*.515,'#6399d55c');road(sign*.48,sign*.50,'#ffffffdb');
    }
    for(let lane=-1;lane<=1;lane++)for(let side of [-.22,.22]){
      if(eco)road(lane+side-.018,lane+side+.018,'#5d85ba37');
      else {road(lane+side-.028,lane+side+.028,'#70a4cc2a');road(lane+side-.011,lane+side+.014,'#5192c22b');road(lane+side+.016,lane+side+.024,'#ffffffad')}
    }
    for(let z=Math.floor(dist*4)*.25-.25;z<=dist+2;z+=.25){
      let q=project(z),v=project(z+.25),h=q.y-v.y;
      if(h>0&&!light){crystal(v.x-1.42*v.span,v.y,v.span*.0128,h/60)}
    }
    for(let fi=0;fi<flecks.length;fi+=(light?6:eco?3:1)){let f=flecks[fi];
      let z=(f[0]*2.7+540-dist)%2.7-.28,a=(f[1]-.5)*5.8;
      const q=project(dist+z),v=project(dist+z+.033*f[2]);
      line(q.x+q.span*a,q.y,v.x+v.span*a,v.y,(.4+f[2])*q.r,'#ffffffc0')
    }
    for(let z=Math.floor(dist*4)*.25;z<=dist+(eco?3:6);z+=.25){
      let q=project(z),v=project(z+.118);
      for(let k of [-1,1]){
        poly([q.x+q.span*1.53*k,q.y,q.x+q.span*1.61*k,q.y,v.x+v.span*1.61*k,v.y,v.x+v.span*1.53*k,v.y],railPaint[zone])
      }
    }
    for(let j of jumps)if(j-dist<4&&j-dist>-.47){
      for(let u=0;u<3;u++){
        const q=project(j-.079*u),v=project(j-.079*u+.034);
        for(let l=-1;l<=1;l++)poly([q.x+q.span*(l-.29),q.y,v.x+v.span*l,v.y,q.x+q.span*(l+.29),q.y],null,'#3db9dcbd',4*q.r)
      }
    }
    if(end-dist<6){
      for(let i=0;i<3;i++){
        const q=project(end-.042*i),v=project(end-.042*(i+1));
        for(let l=0;l<18;l++){
          const a=l/6-1.5,b=a+.168;
          poly([q.x+a*q.span,q.y,q.x+b*q.span,q.y,v.x+b*v.span,v.y,v.x+a*v.span,v.y],(l+i)%2?'#fff5dc':'#314064')
        }
      }
    }
    // A linked pair of ski imprints is laid down in world space, not screen space.
    if(!history.length||history.at(-1).d<dist-.004)history.push({d:dist,x:a,air});
    while(history.length>2&&history[1].d<dist-.46)history.shift();
    for(let k of [-1,1]){
      let last;
      for(let h of history){
        if(h.air>.09){last=null;continue}
        if(h.d<dist-.57)continue;let q=project(h.d),x=q.x+q.span*h.x+k*34*scale*q.r;
        if(last&&q.y<H+30){
          line(last.x,last.y,x,q.y,9*q.r,'#ffffff95');line(last.x,last.y,x,q.y,4*q.r,'#6686bda8');
          if(combo>=5)line(last.x,last.y,x,q.y,3*q.r,'#ffb416')
        }
        last={x,y:q.y}
      }
    }
    function drawScenery(item){
      let z=item.d-dist;
      const major=item.kind==='finish'||item.kind==='arch';
      const range=major?8:light?(item.kind==='forest'?3.3:5.25):eco?7.3:12;
      if(z<-.43||z>range)return;
      if(light&&z>2&&item.kind==='lamp')return;
      const q=project(item.d),x=q.x+q.span*item.l,y=q.y,r=q.r*item.size;
      if(x<-208*r||x>W+208*r)return;
      p.globalAlpha=(eco?clamp((range-z)*1.13):clamp((12-z)*.27))*clamp(1.33-z*.095,.30,1);
      const dim=compact?.90:1;
      switch(item.kind){
        case 'gift':shade(x,y,1.3*r,.21*r);gift(x,y,r*dim);break;
        case 'forest':case 'fir':case 'decorated':
          if(!eco||z<1.6)shade(x,y,1.88*r,.32*r);
          if(item.kind==='decorated')holidayTree(x,y,r*dim);else fir(x,y,r*dim);
          break;
        case 'hut':
          if(!eco||z<1.6){shade(x,y-7*r,4*r,.74*r);ice(x,y-4*r,3.47*r,.31*r)}hut(x,y+3*r,r);
          fire(x,y-142*r,.9*r);break;
        case 'lamp':
          if(!eco||z<1.6)shade(x,y,r,.2*r);lantern(x,y,r*dim);
          if(!eco||z<1.5)warm(x,y-163*r*dim,r*.63);fire(x,y-162*r*dim,r*.62*(1+sin(t*7+item.d)*.10));
          if(!eco||z<1.5)warm(x,y,1.52*r,.39*r);break;
        case 'arch':case 'finish':
          p.globalAlpha*=clamp((7-z)*1.6);
          const overhead=item.kind==='finish'?0:clamp((.55-z)/.86);
          (item.kind==='finish'?finishArch:arch)(x,y,r*L/150*(1+overhead**3*.62),r*(1+overhead**3*.77));break;
      }
    }
    while(near<decor.length&&decor[near].d<dist-.44)near++;
    let last=near;
    while(last<decor.length&&decor[last].d<=dist+12)last++;
    for(let i=last-1;i>=near;i--)drawScenery(decor[i]);
    p.globalAlpha=1;
    // Keep decision points in front of roadside props, with a bright visual cue in each lane.
    for(let i=min(waves.length-1,progress+4);i>=max(0,progress-2);i--){
      const q=waves[i],z=q.d-dist;
      if(z<-.39||z>4.25)continue;
      let v=project(q.d),s=v.r*scale;
      p.globalAlpha=clamp((4.25-z)*1.15)*clamp((.39+z)*9);
      let x=v.x+q.dir*v.span,y=v.y-s*((q.blue?79:62)+sin(t*4+i)*6);
      if(!q.won){
        shade(x,v.y,s*.72,s*.15);(q.blue?ice:warm)(x,v.y-5*s,s,.17*s);
        let small=project(q.d+.33);
        const tx=small.x+q.dir*small.span,ty=small.y-58*small.r*scale;
        const alpha=p.globalAlpha;
        for(let k=0;k<4;k++){
          let u=(k+.5)/4;
          p.globalAlpha=alpha*(1-u)*.92;
          sparkle(x*(1-u)+tx*u+sin(t*12+k)*s*8,y*(1-u)+ty*u,8*s,q.blue?'#26edff':'#ffab00');
        }
        p.globalAlpha=alpha;
        const size=s*(q.blue?1.13:1);
        (q.blue?starIce:starGold)(x,y,size*(.90+.13*sin(t*4+i)),size);
        if(q.blue){
          for(let j=0;j<4;j++){
            const angle=t*2.7+j*pi*.5;
            sparkle(x+cos(angle)*s*48,y+sin(angle)*s*47,(5+2*sin(t*7+j))*s,'#f1ffff')
          }
        }
        sparkle(x+s*16,y-s*8,(9+sin(t*8+i)*8)*s,'#fff');
      }
      for(let lane of q.danger){
        let ox=v.x+lane*v.span;
        shade(ox,v.y,s*1.41,s*.34);fence(ox,v.y,v.r*L/154,s*.86);
        for(let k of [-1,1]){
          let ix=ox+k*v.span*.333,iy=v.y-61*s;
          red(ix,iy,s*(.38+.14*sin(t*12)));dot(ix,iy,3*s,'#fff9bb')
        }
      }
    }
    p.globalAlpha=1;
    p.save();p.globalAlpha=.76-air*.43;
    shade(px,Y+4,1.82*scale,.45*scale);shade(px,Y,1.1*scale,.24*scale);p.restore();
    // Snow carried off the back of each runner. The outside runner kicks up a wider plume.
    for(let i=0;i<powder.length;i+=(light?5:eco?3:1)){
      const f=powder[i],k=i%2?1:-1,u=(dist*2.7+f[0])%1,wide=max(0,-k*turn)+impact;
      const trailing=history[max(0,history.length-1-Math.floor(u*(history.length-1)*.52))];
      let x=px+(trailing.x-a)*u*L+k*scale*(33+u*(44+52*wide+41*f[1])),y=Y+u*(82+97*f[1])-Math.sin(pi*u)*(1+wide)*f[2]*19;
      p.globalAlpha=(1-u)*.94*(1-air);
      if(i%4===0)ice(x,y,u*.64,.21*u);
      else line(x,y,x+k*(5+8*wide)*u,y+u*5,1+f[2]*5*u,'#fbffff');
    }
    p.globalAlpha=1;
    if(shineTime>0||flare>0){
      p.save();p.globalAlpha=max(shineTime/.27,flare*.46);fire(px,py-75*scale,2.1*scale);p.restore()
    }
    const skierAngle=clamp(turn*.28+bend*.066+sin(t*53)*flash*.41+air*curl,-.38,.38);
    p.save();p.translate(px,py);p.rotate(skierAngle);
    if(shield>0)p.globalAlpha=.74+.25*cos(t*28);
    player(-11*scale,1,scale*(1+.04*air),scale*(1+.017*air-impact*.078));
    p.restore();
    for(let ring of rings){
      ring.t+=dt;
      const u=ring.t/.39;if(u>=1)continue;
      p.globalAlpha=1-u;p.lineWidth=4*(1-u);p.strokeStyle=ring.blue?'#30ddff':'#ffab00';
      p.beginPath();p.arc(ring.x,ring.y,34+74*u,0,tau);p.stroke();
      for(let j=0;j<7;j++){
        let a=j*tau/7+u*.44,r=37+74*u;
        sparkle(ring.x+r*cos(a),ring.y+r*sin(a),13*(1-u),'#ffffba')
      }
    }
    rings=rings.filter(r=>r.t<.39);
    for(let f of dust){
      f.t+=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=480*dt;f.vx*=exp(-dt*1.8);
      p.globalAlpha=clamp(2*(1-f.t/f.life));
      if(f.snow)dot(f.x,f.y,f.r,'#fff');else{if(!eco)fire(f.x,f.y,.23);sparkle(f.x,f.y,f.r*1.6,'#fff7a4')}
    }
    dust=dust.filter(f=>f.t<f.life);p.globalAlpha=1;
    const saluteTime=level===50?t-total+2.9:t-festival;
    if(!reduced&&saluteTime>=0&&saluteTime<3.6){
      for(let n=0;n<6;n++){
        const age=saluteTime-n*.52;if(age<0||age>1.17)continue;
        let x=W*(.20+n%2*.60)+sin(n*8)*31,y=65+34*cos(n*7);
        let r=(1-exp(-age*3))*79;
        p.globalAlpha=clamp((1.17-age)*1.34);if(age<.3)fire(x,y,(.30-age)*4);
        for(let i=0;i<38;i++){
          let a=i*tau/38,dx=cos(a),dy=sin(a),z=r*(.75+.25*cos(i*15)),b=age*age*43;
          line(x+dx*z,y+dy*z+b,x+dx*z*.82,y+dy*z*.82+b*.79,1.7,['#ffce38','#74fdf4','#ff8293'][n%3]);dot(x+dx*z,y+dy*z+b,1.5,'white')
        }
      }
    }
    p.restore();
    p.save();p.lineCap='round';p.lineJoin='round';
    for(let mi=0;mi<motes.length;mi+=(light?4:eco?2:1)){let f=motes[mi];
      let u=(f[2]+dist*.21)%1,x=X+W*(f[0]-.5)*(.55+u*1.55),y=(f[1]*H+u*u*340)%(H+20)-10;
      let a=(x-X)*(.001+.015*u)*(1+speed);
      p.globalAlpha=(1-u**6)*.8;line(x,y,x+a,y+u*u*(2+3*f[3]+speed*3),.6+f[3]*1.7,'#f8ffff')
    }
    p.globalAlpha=1;
    if(flare>0){
      p.globalAlpha=min(1,flare*2);const x=compact?X:159,y=H-39;
      box(x-95,y-19,190,38,19,'#412446dd');starGold(x-72,y,.38);
      p.font='700 18px Nunito, sans-serif';p.fillStyle='#ffe18c';p.textAlign='center';p.fillText(healed?'+5 очков   +1 ♥':'Серия ×'+combo+'   +5',x+13,y+6)
    }
    p.globalAlpha=1;
    for(let k of [-1,1]){
      let x=X+k*(X-36),y=H-40;
      dot(x,y,23,'#1029538c');poly([x-3*k,y-8,x+5*k,y,x-3*k,y+8],null,'#ffffffef',3.3);
    }
    if(flash>0){p.globalAlpha=flash*.53;p.fillStyle='#ff3049';p.fillRect(0,0,W,H)}
    p.restore()
  }
  return {draw,snapshot, key(code){if(code==='ArrowLeft'||code==='KeyA')step(-1);if(code==='ArrowRight'||code==='KeyD')step(1)},
    cancel(){gesture=null},down(x,y){gesture={x,done:false}},
    move(x,y){if(gesture&&x>=0&&abs(x-gesture.x)>28){step(x<gesture.x?-1:1);gesture={x,done:true}}},
    up(x,y){if(gesture&&!gesture.done)step((abs(x-gesture.x)>18?x-gesture.x:gesture.x-X)<0?-1:1);gesture=null}
  }
}

function blocks(g,restore=null){
  const {w:W,h:H,c}=g, wide=W/H>1.17,N=7, iceworld=document.getElementById('iceworld')||document.getElementById('alps');
  const {min,max,round,floor,abs,sin,cos,PI,exp,sqrt}=Math,tau=PI*2,reduce=typeof lowMotion==='boolean'&&lowMotion;
  const clamp=(n,lo=0,hi=1)=>max(lo,min(hi,n)),randomIndex=n=>floor(((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296)*n);
  const d=wide?66.7:50, cx=wide?335:210,cy=wide?271:216, angle=wide?.449:.357;
  const cs=cos(angle),sn=sin(angle),focal=wide?23.75:26;
  // All beveled faces, sockets and fragments use the same pinhole camera.
  function project(x,y,z=0){
    x-=3.5;y-=3.5;
    const k=d*focal/(focal-y*sn-z*cs);
    return [cx+x*k,cy+(y*cs-z*sn)*k,k]
  }
  function ray(x,y){
    const Y=(y-cy)/d,v=Y/(cs+Y*sn/focal);
    return [3.5+(x-cx)*(1-v*sn/focal)/d,3.5+v]
  }
  const slots=[0,1,2].map(i=>wide?{x:625,y:63+153*i,w:181,h:131}:{x:12+135*i,y:427,w:126,h:101});
  const meter=i=>[cx+(i-(target-1)/2)*(wide?39:33),wide?27:22];
  const colors=[
    ['#d4ffff','#36dfff','#0084ed','#003fa4','#001863'],
    ['#fcdfff','#d792ff','#8d37f2','#5211bc','#270461'],
    ['#d9ffef','#29ffcb','#00b9a2','#006472','#012b58'],
    ['#ffe2f2','#ff83ca','#f31985','#a7065c','#480441'],
    ['#fff8c7','#ffcf4f','#ff8027','#b62d12','#79072c'],
    ['#efffcc','#aeff46','#44c83f','#0f8959','#003956']
  ];
  let time=0,score=0,lines=0,stars=0,ended=false,closing=0,sel=0,drag=null,ghost=null,idle=0,dealt=-1,error=0,errSlot=-1,keyboard=false;
  let echoes=[],flying=[],debris=[],waves=[],scheduled=[],lift=-1,slideAt=-1,trigger=0;
  // Every layout has a replay-tested solution. Letters a–f mark stars on colours 0–5.
  // After the slash, each triplet contains a shape index and its anchor for idle hints.
  const layouts=[
    'a01..22301.322..0....22...1....3..14.33..3..1..40/130',
    '..1.5....e10..1..3..1.4...5.3.5.0.1..555..4.1.5.5/222',
    '.5..2...5.......5.3..b533...34.......1.0..222c..3/343745',
    '........0...5.40...c0.........155...33.44.c43.004/235322',
    '....22.14b.144.....4e..3.2..10.....b24.333.24..../831434302',
    '0....d...2..1.0..10...00...12.03..4c003.....0..24/345c52',
    '1.0..1........b.0..335.0..1.5.33.11.0...110.d1.../121325b12',
    '1.f33....3.34...3.004.....4.1.2.2c33...3...0..2../323225b14',
    '3..c1...3.0......00..d110..41.2.1.4.....4c...1540/742433c60',
    '.00..22.2.2.d1b.0..1.55.....21.....5d.5...2..5..5/200502116c53',
    '2c.555..0..155.0..1..........1..4...1..45222.14e./133f13d52',
    '.......a.....14..0..0.0...2...122..2.4.c.0.14200./611e31c40',
    '..3.553...d5.32.....d.3.0...d3...4.1...3.2433..2./301251b12c00',
    '.......33f.0003....2e3...333d11...2......2....4../430541a34911',
    '.2..0...f..333.30...d.34e004c3.2...0..41..0....../401920332c00',
    '....33d.3.01....0..0..2..0..d2.202.5.1.11.f....../326b00c00',
    '..1.f.....3.3...53...5....52....44.....e..d11.225/625511336n31',
    '.........25.1c.b.1.12.55.31....33...533..3.d1..15/440304101600',
    '44....b....1...32.b1.233.5.2..3.33.....4....2f444/530635j32b20',
    '.55f515...5...b5.4.0.f..4......4e..255....4.....4/935b13830k52e22',
    'f31..2a3.33..4331...3.3..0.....1.1.2...00.e22..../630514835n54',
    '.00a.5.0..4.5.4..a4..400......a..2222..2......2.2/p33711r05126',
    '...2b..541.....422...4.c.3.f...300.....0e1..00.../n03l41346740r32',
    '..3.4.51....2....f.2.15....b......5...443.a..4e52/n14302e21b23r42',
    '.51b55..2.....a..550a4......5..d112.1......1111a./d12o34w12c51p31',
    '.0..00.0..0....e5......5f11c4.b3...1..22..122..../i31l02261v44',
    'b..22...0.e244...2...1b........2....4.40002..d3../d21e33652B01',
    '33.c.33..4.1..d3...b4..........4...11...1c..3.2../322a25b13831C25',
    '22..44.....4..4..e222.......e..111b....3..03..d2./914l43r13e21811',
    '0.5.5..00.5...400.c...f0.00..3.....a4..e05.4..20c/B32v41424m34c03q52',
    '..4.333...1a3.4...4.0e2...4e3.5...0.111...44f.0../421a23f22w44',
    '4..b..4.2...5....4...c.....400.c.14.00.21.3.....c/521a13o35g33r15',
    '.0..4e1e....444..4.....10.c0..c00...11......1..../f31k10331r35654221',
    '..43..f..e43033...d.33..3.....5.33..2..1...c004.f/703d10l00o40343r44',
    '.0a444..11..c.411.....b...3.....01d.2..a4..c0043./r13o31w04d53q13u24',
    '22.2.3.22..3.d.c.2.....3.3.....5.3.3.3..31.d.2.d1/j13d10451p50s52',
    '11.d..51......d111.2...b..5.3355.d.3......11.d..2/d43i10462j33u24322',
    '.0.e...4..22224.1.4..4...e.ee.5.5..2..1a44.1.1.../814c32d52i24g20v13',
    '0f3..5..3.0..1.1...4fb..4.....b...0.1341.42b...../g22k03602r42d21C16',
    '.0.2c3..0b2...d151.....4..1.c044....00a....e.424./r43w33h50j30f03l00v31',
    '0..f2...2..2......0.e....e22..4..1.e4.5.0b.425.0./q34m03w21r31102a25',
    '.0..5.3....5.ed.25555....f5..2.4...f.4...5.....0e/g11i34z22652503815n53',
    '.55..f35..2.3.f.......f.5d1....5..232.3...3...b../612142w44o40q32u52502',
    '445.c00.4e221..1.1.1.b.....d.3...5.11...11.b...e./h12j42925c23q01k44A32',
    '...f31..12....d3.20..1..c..e1d........4e.0a444.43/d22c52h50t43o13n21r35b05',
    '4.0a4404.11.455.e1...f......2....e.2.......2.b1../A23p32m42B11c63222',
    '5.4.......a...3.444...4...a4..5f.4.b1d..0.5.1..a4/k34a41i00r30f43555q04',
    '...4b....4...2..e.22c.33.4e.5f3.5..5...f....44.../n44w00515p31c42102C22m40',
    '..4.c2..55..2245.c..22..00.2..c0a..b.0....52...d./r34l41h03j54754b34v25z30',
    '..1.c00..1f3..2f0.3...........f.41b..3d4..e20.4../u03h22w43r23q52C26f15630z22'
  ];
  const alphabet='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const shapes=['00', '0010', '0001', '001020', '000102', '001001', '001011', '100111', '000111', '00100111', '00102011', '00102030', '00010203', '00010212', '00102021', '00101121', '00102001', '10011112', '10011121', '00011102', '10011102', '00011112', '10200111', '10110212', '00011121', '00100102', '00101112', '20011121', '1001110212', '0010011121', '0010011102', '0010201121', '0010011112', '1020011121', '0001110212', '0010200111', '1001112112', '0001020304', '0010203040'];
  // Four equivalent versions of each puzzle keep the tutorial stable and the
  // later boards varied, with the same solution length and scoring.
  function reflection(seed,level){
    if(!seed||level===1)return 0;
    let v=(seed ^ Math.imul(level,0x9e3779b9))>>>0;
    v=Math.imul(v^(v>>>16),0x7feb352d);
    return Math.imul(v^(v>>>15),0x846ca68b)>>>30
  }
  let flip=0,lastMove=0;
  const ms=()=>floor(time*1000+1e-6);
  let board,tray,level=1,target=1,totalStars=0,turn=0,rng=193,route=[],started=-1,chain=0,flashes=[];
  const piece=(ix,id)=>{
    const pts=shapes[ix].match(/../g).map(s=>[+s[0],+s[1]]);
    const w=1+Math.max(...pts.map(v=>v[0])),h=1+Math.max(...pts.map(v=>v[1]));
    if(flip)for(let pt of pts){if(flip&1)pt[0]=w-1-pt[0];if(flip&2)pt[1]=h-1-pt[1]}
    return {pts,id,w,h};
  };
  function snapshot(){
    return {level,target,totalStars,turn,rng,started,chain,flashes,lastMove,
      board,tray,time,score,lines,stars,ended,closing,sel,idle,dealt,keyboard,ghost:keyboard?ghost:null,echoes,flying,debris,waves,scheduled,lift}
  }
  function loadRoute(){
    const [grid,solution]=layouts[level-1].split('/');
    route=solution.match(/.../g).map(a=>({ix:alphabet.indexOf(a[0]),x:+a[1],y:+a[2]}));
    flip=reflection(g.seed,level);
    if(!flip)return grid;
    for(const slot of route){
      const shape=piece(slot.ix,0);
      if(flip&1)slot.x=N-shape.w-slot.x;
      if(flip&2)slot.y=N-shape.h-slot.y;
    }
    const rows=grid.match(/.{7}/g);
    if(flip&2)rows.reverse();
    return rows.map(row=>flip&1?[...row].reverse().join(''):row).join('')
  }
  if(restore){
    ({level,target,totalStars,turn,rng,started,chain,flashes,lastMove=0,
      board,tray,time,score,lines,stars,ended,closing,sel,idle,dealt,keyboard,ghost,echoes,flying,debris,waves,scheduled,lift}=restore);
    loadRoute()
  }
  function audio(name,x,power=1){if(g.audio)g.audio(name,clamp((x-W/2)/(W*.52),-1,1),power);
    else g.sfx?.(({shatter:'fire',gem:'collect',fail:'miss',lift:'jump',place:'hit',reject:'miss',win:'end'})[name]||'roll')}
  function effect(name,x,power,delay){
    scheduled.push({name,x,power,at:time+delay})
  }
  function valid(p,x,y){return x>=0&&y>=0&&x+p.w<=N&&y+p.h<=N&&p.pts.every(([a,b])=>!board[y+b][x+a]);}
  function findFit(p,prefer=false) {
    if(!p)return null;
    if(prefer&&p.hint&&valid(p,p.hint.x,p.hint.y))return {...p.hint,ok:true};
    let best=null,quality=-1;
    for(let y=0;y<=N-p.h;y++)for(let x=0;x<=N-p.w;x++)if(valid(p,x,y)){
      if(!prefer)return {x,y,ok:true};
      const {rows,cols}=clearable(p,x,y);
      let q=(rows.length+cols.length)*10-abs(x-3)*.1-abs(y-3)*.1;
      for(let j=0;j<N;j++)for(let i=0;i<N;i++)if(board[j][i]?.star){
        if(rows.includes(j)||cols.includes(i))q+=35;
        else for(const [a,b] of p.pts)if(x+a===i||y+b===j)q+=1;
      }
      if(q>quality){quality=q;best={x,y,ok:true};}
    }
    return best;
  }
  function clearable(p,x,y){
    let rows=[],cols=[];
    const occ=(a,b)=>board[b][a]||p.pts.some(([i,j])=>i+x===a&&j+y===b);
    for(let i=0;i<N;i++){
      let row=true,col=true;
      for(let j=0;j<N&&(row||col);j++){if(row&&!occ(j,i))row=false;if(col&&!occ(i,j))col=false;}
      if(row)rows.push(i);if(col)cols.push(i);
    }
    return {rows,cols};
  }
  // Once a route diverges, offer a line piece for a gap beside a remaining star.
  // The other two pieces are selected among shapes that currently fit.
  function bridge(){
    let best=null,quality=-1;
    const maxLength=level<6?3:level<22?4:5;
    for(let i=0;i<N;i++)for(let axis=0;axis<2;axis++){
      const row=axis?board.map(r=>r[i]):board[i];
      if(!row.some(s=>s?.star))continue;
      let gap=0,seen=0;
      for(const v of row)if(!v)gap++;
      for(let j=0;j<N;j++){
        seen=row[j]?0:min(maxLength,seen+1);
        if(!seen)continue;
        const value=10*(N-gap)+seen;
        if(value<=quality)continue;
        quality=value;
        best={ix:[0,0,1,3,11,38][seen]+(axis&&seen>1?(seen===5?-1:1):0),
          x:axis?i:j-seen+1,y:axis?j-seen+1:i}
      }
    }
    return best
  }
  function deal(){
    const limit=level<3?5:level<6?9:level<10?13:level<16?17:level<22?28:shapes.length;
    const fits=shapes.slice(0,limit).map((_,i)=>i).filter(i=>findFit(piece(i,0)));
    const extra=bridge();
    const base=level===1&&turn===0?2:randomIndex(6);
    tray=[0,1,2].map(i=>{
      const id=(base+i*(level===1?1:2))%6;
      const required=route[turn+i];
      if(required){
        const a=piece(required.ix,id);
        if(valid(a,required.x,required.y)||(i!==0&&findFit(a)))return {...a,hint:{x:required.x,y:required.y}};

      }
      if(!i&&extra)return {...piece(extra.ix,id),hint:{x:extra.x,y:extra.y}};
      if(level===1&&turn===0)return piece(i===1?2:7,id);
      const small=fits.filter(n=>n>0&&n<9);
      const options=i===1&&small.length?small:fits;
      return options.length?piece(options[randomIndex(options.length)],id):null;
    });
    if(turn){dealt=time;effect('deal',3.5,.87,.15)}
  }
  function enter(){
    const grid=loadRoute();
    board=Array.from({length:N},(_,y)=>Array.from({length:N},(_,x)=>{
      const v=grid[y*N+x];
      if(v==='.')return null;
      const index='012345abcdef'.indexOf(v);
      return {id:index%6,star:index>=6}
    }));
    target=board.flat().filter(v=>v?.star).length;
    started=level>1?time:-1;idle=time;lift=dealt=started;
    closing=stars=turn=sel=chain=error=0;errSlot=-1;drag=ghost=null;keyboard=false;
    rng=((level*23741+193)^(g.seed||0))>>>0;
    echoes=[];flying=[];debris=[];waves=[];flashes=[];scheduled=[];
    trigger++;deal();
    if(level>1)effect('deal',3.5,.75,.11)
  }
  function sync(){
    g.clock?.(ms());
    g.set(score,'Линии',String(lines),'Звёзды',stars+' / '+target);
    g.level(level,stars/target)
  }
  const award=()=>level%5===0?50:25;
  function place(x,y){
    const p=tray[sel];
    if(!p||!valid(p,x,y))return false;
    const when=ms();
    if(g.record&&when-lastMove<120)return false;
    lastMove=when;
    g.record?.([when,sel,x,y]);
    const {rows,cols}=clearable(p,x,y),n=rows.length+cols.length;
    for(const [a,b] of p.pts)board[y+b][x+a]={id:p.id,star:false,t:time};
    let found=0;
    audio('place',project(x+p.w/2,y+p.h/2)[0],.73+p.pts.length*.055);
    trigger++; lift=time;
    if(n){
      effect('shatter',x+p.w/2,min(1,.83+.17*(n-1)),.16);
      waves.push({rows,cols,at:time,origin:[x+p.w/2,y+p.h/2]})
    }
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      if(!rows.includes(j)&&!cols.includes(i))continue;
      let v=board[j][i];if(v.star)found++;
      const at=time+.142+.016*(abs(i+.5-x-p.w/2)+abs(j+.5-y-p.h/2));
      echoes.push({x:i,y:j,v,at});
      if(v.star){
        flying.push({x:i+.5,y:j+.5,index:stars+found-1,at:at+.014});
        effect('gem',i+.5,.96,at-time+.092*found)
      }
      breakIce(i+.5,j+.5,v.id,at,!!v.star);
      board[j][i]=null;
    }
    const gain=p.pts.length+n*10+found*20+Math.max(0,n-1)*10;
    score+=gain;lines+=n;stars+=found;totalStars+=found;turn++;
    chain=n?chain+1:0;
    const success=stars===target;
    if(success)score+=award();
    if(n>1||chain>1){
      flashes.push({x:x+p.w/2,y:y+p.h/2,at:time+.17,count:max(n,chain)});
      g.sfx?.(n>1?'bonus':'collect')
    }
    const at=project(x+p.w/2,y+p.h/2);
    g.float(clamp(at[0],65,W-65),max(83,at[1]-12),'+'+gain,found?'#ffe989':'#fff');
    tray[sel]=null;ghost=null;drag=null;keyboard=false;idle=time;
    if(!success&&!tray.some(Boolean))deal();
    sel=tray.findIndex(p=>!!findFit(p));
    if(success||sel<0){
      closing=time+(success?(level%5?1.18:1.41):.84);sel=-1;
      if(!success||level===50)effect(success?'win':'fail',3.5,1,closing-time-.21);
      if(success&&level%5===0)g.sfx?.('fire')
    }
    sync();
    return true;
  }
  function inBoard(x,y){
    const [sx,sy]=ray(x,y);return sx>-.08&&sy>-.12&&sx<7.08&&sy<7.08
  }
  function pick(x,y,held){
    const p=tray[sel];if(!p)return null;
    const [sx,sy]=ray(x,y),extra=held?.76:.13;
    if(sx< -extra||sy< -extra||sx>7+extra||sy>7+extra)return null;
    let u=clamp(Math.round(sx-p.w/2),0,N-p.w),v=clamp(Math.round(sy-p.h/2),0,N-p.h);
    if(valid(p,u,v))return {x:u,y:v,ok:true};
    let best=null,dist=Infinity;
    for(const [a,b] of p.pts){
      let i=clamp(Math.floor(sx),0,N-1)-a,j=clamp(Math.floor(sy),0,N-1)-b;
      const delta=(i+p.w/2-sx)**2+(j+p.h/2-sy)**2;
      if(valid(p,i,j)&&delta<dist){best={x:i,y:j,ok:true};dist=delta;}
    }
    return best||{x:u,y:v,ok:false};
  }
  function warn(i){errSlot=i;error=time+.31;audio('reject',slots[i].x+slots[i].w/2,.84)}
  function slide(x){if(time-slideAt>.13){audio('slide',x,.51);slideAt=time}}
  function choose(i,keys){
    if(!tray[i])return;
    if(!findFit(tray[i])){warn(i);return;}
    sel=i;keyboard=keys;ghost=keys?findFit(tray[i]):null;lift=time;audio('lift',slots[i].x+slots[i].w/2,.76);
  }
  function down(x,y){
    if(ended||closing)return;
    idle=time;keyboard=false;drag=null;
    const i=slots.findIndex(s=>x>=s.x-3&&x<s.x+s.w+3&&y>=s.y-4&&y<s.y+s.h+4);
    if(i>=0){
      choose(i,false);
      if(i===sel)drag={x,y,sx:x,sy:y,held:false,tray:true};
    }else if(inBoard(x,y)&&sel>=0){
      drag={x,y,sx:x,sy:y,held:false,tray:false};ghost=pick(x,y,false);
    }
  }
  function move(x,y){
    if(ended||closing||sel<0)return;
    if(!drag){if(!keyboard)ghost=inBoard(x,y)?pick(x,y,false):null;return;}
    idle=time;
    if(Math.hypot(x-drag.sx,y-drag.sy)>6)drag.held=true;
    const offset=!wide&&drag.held&&drag.tray?d*.90*clamp((y-77)/96):0;
    let last=ghost;
    drag.x=x;drag.y=y-offset;
    ghost=drag.held||!drag.tray?pick(x,y-offset,drag.held):null;
    if(offset&&!ghost?.ok){
      const onFinger=pick(x,y,drag.held);
      if(onFinger?.ok&&inBoard(x,y))ghost=onFinger
    }
    if(drag.held&&ghost&&(!last||last.x!==ghost.x||last.y!==ghost.y))slide(x);
  }
  function up(x,y){
    if(!drag||ended||closing)return;
    move(x,y);const origin=drag;drag=null;
    if(origin.tray&&!origin.held){ghost=null;return;}
    if(!ghost)return;
    if(ghost.ok)place(ghost.x,ghost.y);else{warn(sel);ghost=null;}
  }
  function key(code){
    if(ended||closing||sel<0)return;
    const digits=['Digit1','Digit2','Digit3','Numpad1','Numpad2','Numpad3'];
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(digits.includes(code)){drag=null;idle=time;choose(digits.indexOf(code)%3,true);return;}
    if(!delta[code]&&code!=='Enter'&&code!=='Space')return;
    idle=time;keyboard=true;drag=null;
    const p=tray[sel],hadGhost=ghost;ghost=ghost||findFit(p);if(!hadGhost&&!delta[code])return;
    if(!ghost)return;
    if(delta[code]){
      const [dx,dy]=delta[code];
      ghost.x=clamp(ghost.x+dx,0,N-p.w);ghost.y=clamp(ghost.y+dy,0,N-p.h);ghost.ok=valid(p,ghost.x,ghost.y);slide(project(ghost.x+.5,ghost.y+.5)[0]);
    }else if(ghost.ok)place(ghost.x,ghost.y);else warn(sel);
  }
  function cancel(){drag=null;ghost=null;keyboard=false}
  let p=c, seed=1903;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tint=(a,f)=>a+round(clamp(f)*255).toString(16).padStart(2,'0');
  function path(points){
    p.beginPath();p.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++)p.lineTo(points[i][0],points[i][1]);
  }
  function face(points,fill,edge,width=1){
    path(points);p.closePath();
    if(fill){p.fillStyle=fill;p.fill()}
    if(edge){p.strokeStyle=edge;p.lineWidth=width;p.stroke()}
  }
  function line(points,ink,w=1){path(points);p.strokeStyle=ink;p.lineWidth=w;p.stroke()}
  function disc(x,y,w,h,fill){
    p.fillStyle=fill;p.beginPath();p.ellipse(x,y,w,h,0,0,tau);p.fill()
  }
  function glow(x,y,r,ink,ry=r){
    p.save();p.translate(x,y);p.scale(1,ry/r);
    const l=p.createRadialGradient(0,0,0,0,0,r);
    l.addColorStop(0,ink);l.addColorStop(1,ink.slice(0,7)+'00');p.fillStyle=l;p.fillRect(-r,-r,r*2,r*2);p.restore()
  }
  function grad(x,y,xx,yy,...a){
    const l=p.createLinearGradient(x,y,xx,yy);a.forEach((f,i)=>l.addColorStop(i/(a.length-1),f));return l
  }
  function rounded(x,y,w,h,r,fill,edge,width=1){
    p.beginPath();p.roundRect(x,y,w,h,r);
    if(fill){p.fillStyle=fill;p.fill()}
    if(edge){p.strokeStyle=edge;p.lineWidth=width;p.stroke()}
  }
  function bake(w,h,draw,quality=2){
    let el=document.createElement('canvas'),orig=p;
    el.width=round(w*quality);el.height=round(h*quality);
    p=el.getContext('2d');p.scale(el.width/w,el.height/h);
    p.lineCap='round';p.lineJoin='round';draw();p=orig;return el
  }
  function shine(x,y,r,color='#fff'){
    const a=r*.16;
    face([[x-r,y],[x-a,y-a],[x,y-r],[x+a,y-a],[x+r,y],[x+a,y+a],[x,y+r],[x-a,y+a]],color);
  }
  function star(x,y,r,lit=true,spin=0){
    const vertices=Array.from({length:10},(_,i)=>{
      const z=spin+i*PI*.2,k=i%2?r*.54:r;
      return [x+k*sin(z),y-k*cos(z)]
    });
    if(!lit){
      face(vertices,'#061138','#7ef1ff9c',1.45);
      line(vertices.slice(3,8),'#b2f6ffcc',1.05);return
    }
    face(vertices.map(([x,y])=>[x,y+r*.092]),'#b65a15','#6e260ce6',r*.21);
    face(vertices,'#ffff94','#fffbce',r*.11);
    for(let j=0;j<10;j++){
      const a=vertices[j],b=vertices[(j+1)%10];
      const f=grad(x,y,(a[0]+b[0])/2,(a[1]+b[1])/2,j%2?'#fffbd1':'#f9a708',j%2?'#ffba18':'#fff39c',['#fffce2','#fd9512','#f9a512','#fff994','#e98104','#fff468','#fe9805','#fffefe','#fff7a4','#ffcb1c'][j]);
      face([[x,y],a,b],f,f,.57)
    }
    shine(x-r*.28,y-r*.25,r*.35);
  }
  // An octagonal body and three bevel rings form cut, translucent blocks.
  const contour=(r,a)=>[[-r+a,-r],[r-a,-r],[r,-r+a],[r,r-a],[r-a,r],[-r+a,r],[-r,r-a],[-r,-r+a]];
  function gem(proj,x,y,id,height=0,scale=.956){
    const [a,b,m,dark,deep]=colors[id];
    const ring=(r,k,z)=>contour(r,k).map(([u,v])=>proj(x+u*scale,y+v*scale,height+z*scale));
    const base=ring(.442,.101,.006),side=ring(.468,.114,.085),belt=ring(.459,.111,.28),top=ring(.352,.066,.379);
    let [xx,yy,k]=proj(x,y,height+.379);k*=scale;
    const wall=[dark,dark,m,dark,dark,deep,m,m],bevel=[a,b,m,dark,b,m,a,b];
    const outline=k*.0135;
    face(base,deep,deep,outline*1.6);
    for(let j=0;j<8;j++){
      const u=(j+1)%8,l=side[j],v=belt[j],b0=base[j];
      if(j===0)continue;
      face([base[j],base[u],side[u],side[j]],grad(xx,yy+k*.34,xx,yy+k*.66,deep,dark,m),deep,.54);
      face([l,side[u],belt[u],v],grad(v[0],v[1],b0[0],b0[1],wall[j],deep,wall[j]),deep,.45)
    }
    face(belt,grad(xx-k*.5,yy-k*.5,xx+k*.5,yy+k*.5,a,b,m,dark,b),a,outline);
    for(let j=0;j<8;j++){
      const u=(j+1)%8,A=top[j],B=top[u],C=belt[u],D=belt[j],f=bevel[j];
      let mid=[(C[0]+D[0])*.5,(C[1]+D[1])*.5];
      face([A,B,C,D],grad(A[0],A[1],D[0],D[1],j===0||j>=6?b:dark,f,j===2||j===4?m:a));
      face([A,B,mid],j===0||j>=5?'#ffffff64':tint(deep,.29));
      face([A,D,mid],j%2===0?tint(a,.26):tint(b,.35));
    }
    face(top,grad(xx-k*.33,yy-k*.32,xx+k*.27,yy+k*.32,b,m,dark,m,b),a+'c6',outline);
    const V=(a,b)=>proj(x+a*scale,y+b*scale,height+.379*scale);
    const center=V(.055,-.05);
    for(let j=0;j<8;j++){
      const u=(j+1)%8;
      face([center,top[j],top[u]],['#ffffff29','#ffffff11',tint(b,.15),tint(deep,.27),tint(a,.24),tint(b,.21),tint(b,.07),tint(a,.28)][j]);
    }
    face([top[7],top[0],top[1],V(.32,-.29),V(-.12,-.05),V(-.34,.01)],grad(xx-k*.3,yy-k*.31,xx+k*.04,yy,a+'a3',a+'05'));
    face([top[4],top[5],V(.17,.18),V(.29,-.13),top[3]],tint(b,.57));
    face([V(-.29,.19),V(.19,.052),V(.24,-.12),V(-.09,.12)],'#ffffff17');
    line([top[5],top[4],top[3]],'#eeffff93',k*.019);
    line([belt[7],belt[0],belt[1]],'#ffffffdb',k*.029);
    line([V(-.25,-.28),V(.08,-.28)],'#ffffffcf',k*.024);
    disc(xx-k*.253,yy-k*.231,k*.037,k*.029,'#ffffffcd');
    line([belt[5],belt[4]],a+'b6',k*.023);
    line([side[5],side[4]],b+'9c',k*.017);
    disc(xx+k*.225,yy+k*.235,k*.023,k*.022,'#f1ffffa8')
  }
  const quad=(x,y,w,h,r,z=0)=>[
    [x+r,y],[x+w-r,y],[x+w,y+r],[x+w,y+h-r],[x+w-r,y+h],[x+r,y+h],[x,y+h-r],[x,y+r]
  ].map(([x,y])=>project(x,y,z));
  const slab=(inset,z)=>quad(-inset,-inset,7+2*inset,7+2*inset,.27,z);
  function backdrop(){
    const s=max(W/iceworld.naturalWidth,H/iceworld.naturalHeight);
    const w=iceworld.naturalWidth*s,h=iceworld.naturalHeight*s;
    if(wide)p.drawImage(iceworld,(W-w)*.5,(H-h)*.5,w,h);
    else{
      // Keep the cave walls at native proportions. Only the center valley compresses behind the board.
      const source=iceworld.naturalWidth,sy=iceworld.naturalHeight,edge=round(124/s);
      p.drawImage(iceworld,0,0,edge,sy,0,0,124,H);
      p.drawImage(iceworld,edge,0,source-2*edge,sy,124,0,W-248,H);
      p.drawImage(iceworld,source-edge,0,edge,sy,W-124,0,124,H)
    }
    p.fillStyle=grad(0,0,0,H,'#0e005218','#12257913','#00073335');p.fillRect(0,0,W,H);
    for(let i=0;i<60;i++){
      const x=rnd()*W,y=rnd()*H;
      if(rnd()<.16)shine(x,y,1+rnd()*3,'#ecffffcd');
      else disc(x,y,.4+rnd(),.5+rnd(),'#d7f0ff95')
    }
    const foot=project(3.5,7.25,-.55)[1];
    glow(cx,foot-4,d*4.55,'#1c053ba8',d*.77);
    glow(cx,foot-3,d*3.77,'#0e063995',d*.41);
    const lower=slab(.18,-.56),mid=slab(.245,-.34),high=slab(.23,.075);
    face(lower,'#071451','#0a1a51',4);
    for(let j=0;j<8;j++){
      let i=(j+1)%8,top=high[j][1],btm=lower[j][1];
      face([lower[j],lower[i],mid[i],mid[j]],grad(0,top,0,btm,'#6fedfd','#113576','#5ec8f4'),'#67cbff',1.2);
      face([mid[j],mid[i],high[i],high[j]],grad(0,top,0,btm,'#a9feff','#2047ab','#0c1a68','#33adff'),'#abdfff',1.2)
    }
    for(let j=0;j<31;j++){
      let x=-.005+j*7/31;
      face([project(x,7.223,.01),project(x+.215,7.223,.01),project(x+.065,7.205,-.48)],j%2?'#edeaff3b':'#001f852b')
    }
    face(high,grad(0,50,0,foot,'#eeffff','#55c4de','#9976e4','#37b5e5','#d7feff'),'#f7ffff',1.6);
    face(slab(.169,.07),grad(0,70,0,foot,'#0d3476','#3c5fc4','#164080','#411f88'),'#3764b3',1.5);
    face(slab(.095,.03),grad(cx-d*3,40,cx+3*d,foot,'#0c1144','#1d3275','#191455','#124488'),'#c8ffff',1.35);
    for(let j=0;j<7;j++)for(let i=0;i<7;i++){
      const [x,y,k]=project(i+.5,j+.5),blue=(i+j)%2;
      face(quad(i+.023,j+.023,.954,.954,.1,.015),grad(x,y-k*.5,x,y+k*.5,'#061437',blue?'#1f336d':'#173572',blue?'#254882':'#245291'),'#6aadec99',1.2);
      const inner=quad(i+.059,j+.059,.882,.882,.087,.015);
      line(inner.slice(0,3),'#081438a1',k*.049);
      line(inner.slice(3,7),'#59bded66',k*.015);
      disc(x,y,k*.025,k*.023,'#85def15f')
    }
    for(let k=0;k<8;k++){
      const [x,y]=high[k];glow(x,y,8,'#58eeff');disc(x,y,1,1,'#fff')
    }
    for(let i=0;i<7;i++){
      const [x,y]=project(i+.5,7.23,-.27);
      glow(x,y,7,'#79efff');shine(x,y,3,'#fff')
    }
  }
  // Floating crystal plinths with front facets, iridescent top rim and recessed storage.
  function platform(x,y,w,h,active,bad){
    const glowCol=bad?'#ff648f':active?'#ffe56e':'#8de6ff';
    glow(x+w/2,y+h+6,w*.6,'#090944da',14);
    rounded(x,y+7,w,h,18,grad(x,y,x,y+h+8,'#95c9ff','#18326b','#482591','#141561'),glowCol+'b8',1.45);
    for(let i=0;i<8;i++){
      let sx=x+16+i*(w-32)/8,ex=sx+(w-32)/8;
      face([[sx,y+h-1],[ex,y+h-1],[(sx+ex)/2,y+h+6]],i%2?'#ffffff52':'#76b6ff44')
    }
    rounded(x,y,w,h,17,grad(x,y,x+w,y+h,...(active?['#ffffda','#f4ac25','#fff499','#ffb438']:['#edffff','#7fc6f2','#635be2','#c9fbff'])),active?'#ffffea':'#e4faff',1.3);
    rounded(x+3,y+3,w-6,h-6,14,grad(x,y,x+w*.25,y+h,...(active?['#10144a','#124570','#145d8e']:['#0b113b','#22205e','#243770'])),active?'#bb7f26':'#224581',1.4);
    rounded(x+6,y+6,w-12,h-12,11,null,active?'#f0facb6e':'#6fc4fd51');
    const y0=y+h*.50;
    glow(x+w*.5,y0,w*.5,active?'#0cbdff86':'#5244c46a',h*.56);
    if(active)for(let k of [-1,1]){
      const xx=x+w/2+k*(w*.5-5);
      glow(xx,y0,13,'#fff29aaf',h*.37);shine(xx,y0,5,'#fffad1')
    }
  }
  const slotsBG=[false,true].map(active=>bake(slots[0].w+28,slots[0].h+36,()=>platform(14,9,slots[0].w,slots[0].h,active,false)));
  const bg=bake(W,H,backdrop,wide?1.6:2);
  const surface=document.createElement('canvas');
  const sw=d*8.15,sh=H-24,sx=cx-sw/2,sy=32,ratio=wide?1.65:2;
  surface.width=round(sw*ratio);surface.height=round(sh*ratio);
  let rebuild=-1,readyAfter=0,settled=false;
  function ground(){
    const old=p;p=surface.getContext('2d');p.setTransform(surface.width/sw,0,0,surface.height/sh,0,0);
    p.clearRect(0,0,sw,sh);p.translate(-sx,-sy);p.lineCap='round';p.lineJoin='round';
    readyAfter=Infinity;
    for(let y=0;y<7;y++)for(let x=0;x<7;x++){
      const v=board[y][x];if(!v)continue;
      if(v.t!=null&&v.t+.29>time){readyAfter=min(readyAfter,v.t+.29);continue}
      const q=project(x+.5,y+.55);
      glow(q[0]+2,q[1]+4,q[2]*.74,'#020a3cff',q[2]*.59);
      gem(project,x+.5,y+.5,v.id)
    }
    settled=readyAfter===Infinity;rebuild=trigger;p=old
  }
  function drop(k){
    if(reduce||k>.29)return 0;
    if(k<.143)return .88*(1-(k/.143)**2);
    return .185*abs(sin((k-.143)*36))*exp(-(k-.143)*17)
  }
  function lightStar(x,y,scale,sway){
    const pulse=sin(sway);
    glow(x,y,scale*.54,'#ffb92dd5');glow(x,y,scale*.37,'#ffff94cc');
    star(x,y,scale*(.318+.016*pulse),true,.064*sin(sway*.84));
    if(pulse>.2)shine(x+scale*.17,y-scale*.212,scale*.18*pulse,'#fffedd')
  }
  function animateBoard(){
    if(rebuild!==trigger||(!settled&&time>=readyAfter))ground();
    p.drawImage(surface,sx,sy,sw,sh);
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      let v=board[j][i];if(!v)continue;
      const h=v.t==null?0:drop(time-v.t),[xx,yy,k]=project(i+.5,j+.5,.397+h);
      if(!settled&&v.t!=null&&v.t+.29>time){
        const q=project(i+.5,j+.5);
        glow(q[0]+2,q[1]+3,k*.67,tint('#01072a',.91-h*.55),k*.49);
        gem(project,i+.5,j+.5,v.id,h)
      }
      const pulse=1-abs(((time*.48+i*.13+j*.263)%1)-.5)*16;
      if(pulse>0&&!v.star&&!reduce&&g.eco!==2){
        glow(xx-k*.27,yy-k*.26,12*pulse+.01,'#eafeff9e');shine(xx-k*.27,yy-k*.26,k*.168*pulse)
      }
      if(v.star){
        const appear=v.born==null?1:clamp((time-v.born)/.23);
        if(appear>0)lightStar(xx,yy-k*.036,k*(appear+.22*sin(appear*PI)),time*3+i+j)
      }
    }
  }
  function pose(a,x,y,side,levitate=0){
    function view(u,v,z=0){
      const k=side/(1-(.52*v+.855*z)/19);
      return [x+k*u,y+k*(.855*v-.52*z)-levitate,k]
    }
    for(const [u,v] of a.pts){
      const [xx,yy,k]=view(u+.5-a.w/2,v+.5-a.h/2);
      glow(xx+3,yy+levitate+k*.181,k*.89,'#020733f2',k*.49)
    }
    for(const [u,v] of a.pts)gem(view,u+.5-a.w/2,v+.5-a.h/2,a.id)
  }
  const rackCache=new WeakMap();
  function drawTray(){
    for(let i=0;i<3;i++){
      const s=slots[i],a=tray[i],chosen=i===sel,bad=errSlot===i&&time<error;
      const offset=bad?sin((error-time)*79)*min(4,(error-time)*23):0;
      const x=s.x+offset,y=s.y;
      p.drawImage(slotsBG[chosen?1:0],x-14,y-9,s.w+28,s.h+36);
      if(bad)rounded(x,y,s.w,s.h,17,'#fc316822','#ff3c75',3.3);
      if(wide){
        const px=x+20,py=y+20;disc(px,py,10.5,10.5,'#020b36b8');
        p.textAlign='center';p.textBaseline='middle';p.fillStyle=chosen?'#ffe599':'#c3dfff';
        p.font='700 14px Nunito, sans-serif';p.fillText(String(i+1),px,py+.5)
      }
      if(!a){
        let X=x+s.w/2,Y=y+s.h/2;
        for(let l=0;l<3;l++){let dx=cos(l*PI/3)*10,dy=sin(l*PI/3)*10;line([[X-dx,Y-dy],[X+dx,Y+dy]],'#99c9ff60',1.7)}
        continue
      }
      const k=min(wide?48:38,(s.w-20)/a.w,(s.h-20)/(.86*a.h+.27));
      const t=time-dealt-i*.044,hover=chosen&&time-lift<.31?sin((time-lift)*PI/.31)*6:0;
      const dy=reduce?0:drop(clamp(t,0,.33))*21+(chosen?3+sin(time*2.7)*1.8:0)+hover;
      const alpha=chosen&&drag?.held?.29:1;
      p.save();p.globalAlpha=alpha;
      let rack=rackCache.get(a);
      if(!rack){
        const art=bake(s.w,s.h,()=>pose(a,s.w*.5,s.h*.54,k,0));
        rack={art,fits:true,turn:-1};rackCache.set(a,rack)
      }
      if(rack.turn!==trigger){rack.turn=trigger;rack.fits=!!findFit(a)}
      p.globalAlpha*=rack.fits?1:.28;
      p.drawImage(rack.art,x,y-dy,s.w,s.h);p.restore();
      if(chosen){
        let u=.5+.36*sin(time*1.95);
        shine(x+s.w*u,y+1,5.6,'#ffffdf')
      }
    }
  }
  function band(rows,cols,fill,edge,at=0){
    for(let j of rows)face(quad(.015,j+.015,6.97,.97,.09,at),fill,edge,2);
    for(let i of cols)face(quad(i+.015,.015,.97,6.97,.09,at),fill,edge,2)
  }
  let cachedHint=null, hintSel=-1,hintTrigger=-1;
  function preview(){
    const a=tray[sel];if(!a)return;
    if(ghost){
      const {x,y,ok}=ghost,col=ok?'#fffcae':'#ff516d';
      if(ok){
        const {rows,cols}=clearable(a,x,y);
        band(rows,cols,'#fff29545','#ffea80',.26);
        for(let [i,j] of a.pts){
          const q=project(x+i+.5,y+j+.5);
          glow(q[0],q[1],q[2]*.75,'#bdfff989',q[2]*.61);
          p.save();p.globalAlpha=.87;gem(project,x+i+.5,y+j+.5,a.id,.074);p.restore()
        }
      }
      for(let [i,j] of a.pts)face(quad(x+i+.02,y+j+.02,.96,.96,.12,ok?.25:.38),ok?'#ffffcc1a':'#d11a4e8c',col,2.7);
    }else if(drag?.held)pose(a,drag.x,drag.y,d,0);
    else if(!drag&&time-idle>2.6){
      if(hintSel!==sel||hintTrigger!==trigger){cachedHint=findFit(a,true);hintSel=sel;hintTrigger=trigger}
      const hint=cachedHint;if(!hint)return;
      p.save();p.globalAlpha=.62+.24*sin((time-idle)*3);p.setLineDash([6,4]);p.lineDashOffset=-time*8;
      for(let [i,j]of a.pts)face(quad(hint.x+i+.07,hint.y+j+.07,.86,.86,.1,.02),colors[a.id][1]+'66',colors[a.id][0],2.35);
      p.restore()
    }
  }
  // Compute reproducible fracture, kick, floor impact and rebound for each tetrahedron.
  function breakIce(x,y,id,at,starred){
    if(reduce)return;
    const count=(g.eco===2?3:g.eco?5:8)+(starred?3:0);
    for(let i=0;i<count;i++){
      let a=rnd()*tau,v=.69+rnd()*3.88,z=2.7+rnd()*4.7;
      debris.push({x,y,vx:cos(a)*v,vy:sin(a)*v,z,at,lifetime:.48+rnd()*.29,phase:rnd()*tau,spin:5+19*rnd(),r:.074+rnd()*.148,id})
    }
    if(debris.length>205)debris.splice(0,debris.length-205)
  }
  function chip(q){
    const dt=time-q.at;if(dt<0||dt>q.lifetime)return;
    const hit=(q.z+sqrt(q.z*q.z+12.6))/21,after=dt-hit;
    const z=after<=0?.30+q.z*dt-10.5*dt*dt:max(0,after*3.1-10.5*after*after);
    const x=q.x+q.vx*dt,y=q.y+q.vy*dt;
    const angle=q.phase+q.spin*dt,tilt=angle*.63;
    const ca=cos(angle),sa=sin(angle),cb=cos(tilt),sb=sin(tilt);
    const radius=q.r*(.77+.23*cos(dt*7));
    const vertices=[[-1,-.41,-.38],[.93,-.62,-.54],[-.16,1.22,-.28],[.28,.04,1.16]].map(([u,v,k])=>{
      let U=ca*u-sa*v,V=sa*u+ca*v;
      return project(x+radius*U,y+radius*(cb*V-sb*k),z+radius*(sb*V+cb*k))
    });
    let col=colors[q.id];
    p.globalAlpha=clamp((q.lifetime-dt)*4);
    if(!g.eco){
      const [xx,yy]=project(x,y);disc(xx,yy,d*radius*.58,d*radius*.23,'#0c194032')
    }
    for(let [a,b,c,i] of [[0,2,1,2],[0,1,3,1],[1,2,3,0],[2,0,3,3]]){
      const A=vertices[a],B=vertices[b],C=vertices[c];
      if((B[0]-A[0])*(C[1]-A[1])<(C[0]-A[0])*(B[1]-A[1]))continue;
      face([A,B,C],g.eco?col[i]:grad(A[0],A[1],B[0],B[1],col[i],col[i===0?2:i-1]),i===0?'#fbffff':col[0],.72)
    }
    p.globalAlpha=1
  }
  function fracture(){
    for(const q of echoes){
      const age=time-q.at,[x,y,k]=project(q.x+.5,q.y+.5,.37);
      if(age<=0){
        gem(project,q.x+.5,q.y+.5,q.v.id,q.v.t==null?0:drop(time-q.v.t));
        if(q.v.star)lightStar(x,y,k,time*3);
        if(age>-.092){
          const v=clamp(1+age/.092),f=tint('#efffff',v);
          face(quad(q.x+.04,q.y+.04,.92,.92,.1,.38),tint('#ecffff',v*.62));
          for(let j=0;j<5;j++){
            let a=(q.x+q.y)*.71+j*tau/5;
            line([[x,y],[x+k*.22*cos(a+.51),y+k*.22*sin(a+.51)],[x+k*.42*cos(a),y+k*.42*sin(a)]],f,k*.027)
          }
        }
      }else if(age<.27){
        const u=age/.27;
        glow(x,y,k*(1-u*.5),tint('#ffffff',.9*(1-u)));
        shine(x,y,k*.50*(1-u),tint('#ffffff',1-u));
      }
    }
    echoes=echoes.filter(q=>time-q.at<.27);
    for(let w of waves){
      const u=clamp((time-w.at-.105)/.33);
      if(u>0&&u<1){
        const f=sin(u*PI);
        band(w.rows,w.cols,tint('#96ffff',f*.36),tint('#ecfeff',f*.84),.21)
      }
    }
    waves=waves.filter(q=>time-q.at<.44);
    debris=debris.filter(q=>time-q.at<q.lifetime);
    for(let v of debris)chip(v)
  }
  function starMeter(){
    const x=cx,y=wide?27:22,r=max(49,(target-1)*(wide?19.5:16.5)+(wide?27:24)),h=wide?19:16;
    rounded(x-r,y-h+3,r*2,h*2,h,'#151053e0','#767add',1.8);
    rounded(x-r,y-h,r*2,h*2,h,grad(x,y-h,x,y+h,'#11194a','#191a58','#35478f'),'#b9eeff',1.5);
    line([[x-r+18,y-h+1],[x+r-18,y-h+1]],'#e4ffffec',1.5);
    for(let i=0;i<target;i++){
      const [px,py]=meter(i),full=i<stars&&!flying.some(a=>a.index===i&&time<a.at+.53),r=wide?14:12;
      if(full)glow(px,py,r*1.5,'#ff962aa8');
      star(px,py,r,full)
    }
  }
  function collectStars(){
    for(let a of flying){
      const age=time-a.at;if(age<0)continue;
      const u=clamp(age/.53),[tx,ty]=meter(a.index),[x,y]=project(a.x,a.y,.43);
      if(u<1){
        const point=k=>{
          const f=k*k*(3-2*k);
          return [x+(tx-x)*f+sin(PI*k)*(x<cx?1:-1)*d*.76,max(17,y+(ty-y)*f-min(d*.87,abs(y-ty)*.31)*sin(PI*k))]
        };
        if(!reduce)for(let i=1;i<=5;i++){
          const [sx,sy]=point(clamp(u-i*.041));
          glow(sx,sy,16-i,'#ffce6580');shine(sx,sy,7-i,'#fff8c4')
        }
        let [xx,yy]=point(u);
        let r=(1-u)*d*.35+u*(wide?14:12)+sin(PI*u)*10;
        glow(xx,yy,r*1.8,'#ffc450dd');star(xx,yy,r,true,reduce?0:tau*u)
      }else{
        const q=clamp((age-.53)/.22),alpha=1-q;
        glow(tx,ty,24,tint('#ffe070',alpha));shine(tx,ty,22*alpha,tint('#fffed5',alpha))
      }
    }
    flying=flying.filter(a=>time<a.at+.75)
  }
  const snow=Array.from({length:98},()=>[rnd()*W,rnd()*H,.48+rnd()*1.7,rnd()*tau]);
  // Five chapters cycle through the reflected colours of the cave. A clear
  // launches a snow crystal, with a second ring on every fifth board.
  const prisms=['#69e7ff','#b98aff','#57ffc4','#ff83ce','#ffe676'];
  function ambient(){
    const tone=prisms[floor((level-1)/5)%prisms.length];
    const pulse=.5+.4*cos(time*2.35);
    face(slab(.23,.075),null,tint(tone,.53+.3*pulse),2.6);
    if(level>5){
      const tinting=grad(0,0,0,H,tone+'23',tone+'04',tone+'1d');
      p.fillStyle=tinting;p.fillRect(0,0,W,H)
    }
    if(reduce)return;
    for(let j=0;j<4;j++){
      const u=(time*.39+j*.25)%1,side=j%2;
      const [x,y]=project(side?7.20:-.20,7.23*u-.09,.06);
      glow(x,y,13,tone+'b7');shine(x,y,5.2,'#eeffff')
    }
  }
  function flare(){
    flashes=flashes.filter(f=>time<f.at+.61);
    if(reduce)return;
    for(const f of flashes){
      const t=(time-f.at)/.61;if(t<0)continue;
      const [x,y,k]=project(f.x,f.y,.35),a=sin(t*PI),hue=prisms[(f.count+2)%5];
      const r=k*(.4+1.9*t),num=g.eco?6:14;
      for(let i=0;i<num;i++){
        const s=tau*i/num+t*.9,r1=r*(.84+.16*sin(i*7)),xx=x+r1*cos(s),yy=y+r1*.88*sin(s);
        line([[xx,yy],[xx-r1*.21*cos(s),yy-r1*.18*sin(s)]],tint(hue,a*.76),1.8);
        shine(xx,yy,(i%3===0?10:5)*a,tint('#fff9ce',a))
      }
    }
  }
  function reward(){
    if(!closing||stars!==target)return;
    const special=level%5===0;
    const t=clamp(1-(closing-time)/(special?1.41:1.18));
    if(t<.26)return;
    const u=clamp((t-.26)/.74);
    const alpha=clamp(u*5)*clamp((1-u)*7),hue=special?'#ffe27c':prisms[floor((level-1)/5)%5];
    const radius=d*(reduce?1:.56+.52*clamp(u*4)+.065*sin(u*PI));
    p.save();p.globalAlpha=alpha;p.translate(cx,cy-5);
    glow(0,0,radius*2.37,'#040734ed');glow(0,0,radius*1.78,hue+'c2');
    if(!reduce){
      const rays=special?12:6;
      p.save();p.rotate((1-u)**2*.56);
      for(let i=0;i<rays;i++){
        const n=radius*(special&&i%2===1?1.06:1.52);
        p.rotate(tau/rays);
        line([[0,0],[0,-n]],hue+'d9',3.2);
        for(let a of [-1,1]){
          line([[0,-n*.72],[a*n*.16,-n*.87]],'#f7ffffdf',2.2);
          line([[0,-n*.54],[a*n*.19,-n*.68]],hue+'ba',2.15)
        }
        shine(0,-n,8,'#fffada');
        if(!g.eco)glow(0,-n,14,hue+'bd');
        if(special)star(0,-n*(1+u),d*.15,true,-i*tau/rays+u*2)
      }
      p.restore()
    }
    star(0,-radius*.13,radius*.82,true,reduce?0:-.61*(1-u)**4);
    const size=wide?33:28;
    p.font='900 '+size+'px Nunito, sans-serif';p.lineWidth=5;
    p.textAlign='center';p.textBaseline='middle';
    p.strokeStyle='#271854';p.fillStyle='#fffbda';
    p.strokeText('+'+award(),0,radius*.76);p.fillText('+'+award(),0,radius*.76);p.restore()
  }
  function draw(dt){
    if(ended)return;
    time+=dt;g.clock?.(ms());
    for(let s of scheduled)if(time>=s.at)audio(s.name,project(s.x,3.5)[0],s.power);
    scheduled=scheduled.filter(s=>time<s.at);
    g.amb?.(closing?.82:drag?.held?.65:debris.length?.84:.25,drag?clamp((drag.x-W*.5)/(W*.5),-1,1):0,clamp(flying.length*.44));
    p=c;p.save();p.lineJoin='round';p.lineCap='round';
    p.drawImage(bg,0,0,W,H);ambient();
    if(!reduce)for(let j=0;j<snow.length;j+=(g.eco===2?4:g.eco?2:1)){
      const [u,v,k,a]=snow[j],x=u+sin(a+time*.9)*18,y=(v+time*(k*9+7))%H;
      if(!inBoard(x,y))disc(x,y,k,k,'#edffffb5')
    }
    drawTray();
    if(!reduce&&time-started<.32){
      const t=clamp((time-started)/.32);
      p.save();p.translate(0,-d*.61*(1-t)**3);p.globalAlpha=clamp(.24+4*t);
      animateBoard();p.restore()
    }else animateBoard();
    preview();fracture();flare();reward();starMeter();collectStars();
    p.restore();
    if(closing&&time>=closing){
      if(stars===target&&level<50){
        level++;enter();sync();return;
      }
      ended=true;
      g.clock?.(ms());
      g.finish((stars===target?'Пройдены все 50 уровней!':'Ходов больше нет. Уровень '+level+' из 50.')+' Всего звёзд — '+totalStars+', линий — '+lines+'.')
    }
  }
  if(!restore)enter();
  sync();
  return {draw,down,move,up,key,cancel,snapshot}
}

let engine,noiseBuffer,volume;
function enableAudio(){
 if(!sound)return;
 try{
  if(!engine){
    const Ctx=window.AudioContext||window.webkitAudioContext;
    engine=new Ctx();volume=engine.createGain();volume.gain.value=.45;volume.connect(engine.destination);
    noiseBuffer=engine.createBuffer(1,Math.floor(engine.sampleRate*.52),engine.sampleRate);
    const samples=noiseBuffer.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  }
  if(engine.state==='suspended'||engine.state==='interrupted')engine.resume().catch(()=>{});
  if(volume)volume.gain.value=.45
 }catch{}
}
/* Small procedural foley bank. Short mono effects and stereo particle fields are baked locally.
   Material resonances are deliberately inharmonic. All outputs use the game's volume. */
const winterAudio=(()=>{
  let owner=null,bank=new Map(),voices=[],bed=null;
  const R=Math.random,clip=(n,a,b)=>Math.max(a,Math.min(b,Number.isFinite(n)?n:0));
  const spec={steer:[.36,.40],star:[.70,.47],crash:[.86,.86],air:[.56,.43],landing:[.47,.72],
    combo:[.93,.48],win:[1.55,.62],leap:[.23,.38],roll:[.35,.31],catch:[.51,.56],big:[.79,.65],
    splat:[.60,.70],level:[1.16,.54],snow:[3.78,.74],
    press:[.215,.46],launch:[.66,.47],bloom:[1.49,.79],charge:[.54,.41],ticker:[.202,.37],
    lift:[.29,.34],slide:[.16,.19],place:[.38,.55],reject:[.34,.43],shatter:[.97,.61],
    gem:[.89,.44],deal:[.47,.38],fail:[.93,.48]};
  function ready(){
    if(!sound||!engine||!volume||engine.state==='closed')return false;
    if(owner!==engine){quiet();owner=engine;bank.clear();voices=[];}
    return true;
  }
  function bake(kind){
    if(bank.has(kind))return bank.get(kind);
    if(kind==='wind'){
      const buf=engine.createBuffer(1,engine.sampleRate*4,engine.sampleRate),a=buf.getChannelData(0);
      for(let i=0;i<a.length;i++)a[i]=R()*2-1;
      bank.set(kind,buf);return buf;
    }
    const [dur,peak]=spec[kind],sr=24000,tau=2*Math.PI;
    const wide=kind==='bloom'||kind==='shatter';
    const buf=engine.createBuffer(wide?2:1,Math.ceil(sr*dur),sr);
    let a=buf.getChannelData(0);
    // Damped modes with a short, optionally bending attack.
    function mode(start,len,f,amp,bend=0,attack=.001,decay=6){
      const offset=Math.floor(start*sr),n=Math.min(a.length-offset,Math.ceil(sr*len));
      let ph=0,g=amp,step=tau*f/sr,delta=step*bend,bk=Math.exp(-9/(sr*len)),dk=Math.exp(-decay/(sr*len)),atk=1/(attack*sr);
      for(let j=0;j<n;j++){
        a[offset+j]+=Math.sin(ph)*g*Math.min(1,j*atk,(n-j)*.08);
        ph+=step+delta;delta*=bk;g*=dk;
      }
    }
    // Noise through a swept resonator, using a randomized granular surface.
    function sand(start,len,f1,f2,amp,attack=.01,grain=0,q=.65,fall=4.5){
      const offset=Math.floor(start*sr),n=Math.min(a.length-offset,Math.ceil(sr*len));
      let x=0,y=0,k0=Math.tan(Math.PI*f1/sr),dk=(Math.tan(Math.PI*f2/sr)-k0)/n,
        lk=0,v=1,vto=1,env=amp,atk=1/(attack*sr),decay=Math.exp(-fall/Math.max(1,n-attack*sr)),r=1/q;
      for(let j=0;j<n;j++){
        const k=k0+j*dk,b1=(x+k*(R()*2-1-y))/(1+k*(k+r)),b2=y+k*b1;
        x=2*b1-x;y=2*b2-y;
        if(lk--<=0){lk=20+Math.floor(R()*150);vto=1+grain*(R()*2-1);}
        v+=.16*(vto-v);
        a[offset+j]+=b1*env*v*Math.min(1,j*atk,(n-j)*.013);
        if(j*atk>1)env*=decay;
      }
    }
    function wood(at,f,amp){
      mode(at,.115,f,amp,.09);mode(at,.071,f*2.88,amp*.45,-.04);
      mode(at,.052,f*4.29,amp*.22);sand(at,.05,2800,640,amp*.83,.001,.45);
    }
    function bell(at,f,amp,size=1){
      [[1,.77,1],[1.007,.27,.87],[2.116,.38,.72],[2.71,.23,.49],[3.937,.14,.31],[5.3,.09,.19]].forEach(([mult,g,t])=>{
        if(f*mult<9900)mode(at+.0008*mult,.63*t*size,f*mult,g*amp,.002,.003,5);
      });
      sand(at,.045,6200,2200,amp*.44,.001);
    }
    function flakes(at,len,count,amount){
      for(let i=0;i<count;i++){
        let k=R();sand(at+len*k,.005+R()*.037,1900+R()*3800,800+R()*2300,amount*(1-k*.63),.0008,.5,1.15);
      }
    }
    function thump(at,f,amp){
      mode(at,.24,f,amp,1.8,.002);mode(at,.14,f*2.34,amp*.28,.83,.002);
      sand(at,.17,530,95,amp*2.9,.003,.34);
    }
    // A small group of short, inharmonic bending modes as an ice piece strikes a hard surface.
    function ice(at,f,amp,tail=1){
      mode(at,.205*tail,f,amp,.019,.00065,6);
      mode(at+.00036,.143*tail,f*1.633,amp*.57,.012,.0006,6);
      mode(at+.0005,.108*tail,f*2.744,amp*.22,-.004,.00093,6);
      mode(at+.001,.079*tail,f*3.072,amp*.17,.01,.001,5);
      sand(at,.042*tail,3750,880,amp*.53,.0004,.3,1.08);
    }
    // Local contact reflection. Several damped combs sit below the direct transients.
    function room(gain,delayScale=1){
      const dry=a.slice();
      for(const dt of [.0083,.0131,.0197,.0268]){
        const delay=Math.round(dt*sr*delayScale),line=new Float32Array(delay);
        let y=0,k=0;
        for(let i=0;i<a.length;i++){
          y+=.38*(line[k]-y);
          line[k]=dry[i]+y*.48;
          a[i]+=y*gain;
          if(++k===delay)k=0;
        }
      }
    }
    function soften(cut){
      const k=1-Math.exp(-tau*cut/sr);
      let y=0;
      for(let j=0;j<a.length;j++){y+=k*(a[j]-y);a[j]=y;}
    }
    // The impact is common to both channels. The scattering fragments are independent.
    function scatter(draw){
      const mid=a,side=buf.getChannelData(1);
      side.set(mid);
      draw();a=side;draw();a=mid;
    }
    switch(kind){
      case 'press':
        // Plunger, end stop, soft return and an enclosed spring.
        mode(.0002,.079,178,.54,1.17,.0013,6.2);
        mode(.001,.060,374,.24,.31,.0007);
        mode(.003,.051,788,.13,-.08,.0006);
        sand(.0004,.038,1930,490,.90,.00055,.3,.81);
        sand(.002,.063,415,216,.71,.0016,.36);
        mode(.009,.132,653,.079,.135,.0012,5.5);
        mode(.011,.102,919,.043,.07,.0014);
        mode(.039,.042,297,.17,-.41,.001);
        sand(.038,.037,1350,725,.37,.0008,.28);
        room(.089,.83);soften(2580);break;
      case 'ticker':
        mode(.0002,.097,823,.29,.054,.001);
        mode(.001,.064,1534,.16,-.021,.001);
        mode(.008,.112,412,.096,.037);
        sand(0,.044,2470,770,.4,.0007,.36);
        mode(.027,.053,1083,.071,.011);
        room(.078,.7);soften(3090);break;
      case 'charge':
        sand(.009,.40,310,3130,.87,.152,.39,1.27,3.8);
        sand(.015,.429,160,642,1.5,.18,.4,.88,4.7);
        sand(.142,.278,671,1980,.20,.094,.4,4.6,4.1);
        flakes(.143,.239,19,.17);mode(.174,.236,356,.084,-.57,.013);
        mode(.196,.245,817,.067,-.36,.017);
        mode(.210,.257,1421,.038,-.16,.011);
        room(.068,1.37);soften(4680);break;
      case 'launch':
        thump(.004,106,.29);sand(.008,.200,890,1640,.89,.009,.74,.72);
        sand(.012,.505,206,1730,1.73,.078,.57,1.12,3);
        sand(.03,.594,1092,5750,.41,.070,.73,.75,3.7);
        sand(.061,.477,668,2570,.22,.077,.32,9,3.6);
        flakes(.013,.29,28,.26);
        mode(.051,.40,1303,.031,-.64,.018,3);
        mode(.059,.34,2764,.012,-.63,.028,3);
        room(.055,1.9);soften(4800);break;
      case 'bloom':
        // Firework report and pressure pulse, then reflections and the crackle of burning stars.
        sand(.001,.113,2380,510,1.21,.0012,.56,.64,5.1);
        sand(.002,.404,718,135,1.95,.002,.67,.91,4);
        sand(.008,.619,164,45,2.77,.013,.59,1.11,4);
        mode(.001,.294,52,.71,2.45,.0022,6);mode(.004,.212,94,.31,1.09,.003,5);
        mode(.029,.367,43,.27,.87,.006,5);
        scatter(()=>{
          const shift=.049+R()*.072;
          sand(shift,.623,423,71,1.20,.006,.74,.92,3.9);
          sand(.043,.937,2141,796,.36,.065,.93,.7,3.9);
          sand(.092,1.12,242,74,.81,.053,.87,.93,3.3);
          // Pneumatic micro-impulses come in compact clusters instead of a uniform hiss.
          for(let j=0;j<20;j++){
            const u=R(),at=.042+.85*u*u,amp=(1-.57*u)*(.29+.29*R());
            for(let k=0;k<6;k++){
              const t=at+R()*.093;
              sand(t,.008+R()*.034,1450+R()*4440,540+R()*1730,amp,.00026,.51,1.08,4.1);
              if(k===1)sand(t,.102,567+R()*450,316,amp*.99,.00048,.57,1.07);
            }
          }
          flakes(.253,1.085,91,.156);soften(4990);
        });break;
      case 'lift':
        sand(.005,.187,560,2240,.60,.028,.48,.8,4.6);
        ice(.004,689,.14,.56);ice(.048,1086,.16,.76);
        mode(.019,.151,315,.084,-.24,.006);
        room(.069);soften(4040);break;
      case 'slide':
        sand(0,.124,760,1660,.56,.016,.78,1.2);
        sand(.004,.12,2820,1051,.40,.008,.91,.85);
        sand(.011,.111,490,320,.47,.008,.87,.89);
        ice(.028,779,.059,.37);soften(3310);break;
      case 'place':
        // Short glass attack coupled into the heavier tray beneath it.
        mode(.0006,.135,189,.32,.49,.0011);
        mode(.001,.08,351,.19,.12,.001);
        sand(0,.061,940,380,.83,.00062,.53,.9);
        ice(.002,736,.34,1.23);ice(.010,1038,.16,.95);
        sand(.016,.054,2260,790,.29,.001,.63,.94);
        ice(.045,569,.082,.66);room(.097,1.07);soften(4650);break;
      case 'reject':
        // A damped double knock and a small backward scrape.
        sand(.002,.176,1701,371,.63,.004,.79,.89);
        wood(.001,216,.26);wood(.078,167,.21);
        mode(.052,.213,119,.19,.61,.006);mode(.067,.16,287,.11,.44,.005);
        room(.051);soften(2270);break;
      case 'shatter':
        mode(.0006,.153,149,.4,.94,.0011);sand(0,.14,1460,310,1.07,.0006,.8,.82);
        ice(.003,547,.28,.8);ice(.027,878,.19,.59);
        scatter(()=>{
          sand(.019,.301,2490,875,.64,.008,.9,.79,4.5);
          flakes(.005,.19,21,.41);
          for(let j=0;j<28;j++){
            const k=R(),t=.017+k*k*.484,amp=(.057+.09*R())*(1-.59*k);
            const f=746+R()*1950;
            ice(t,f,amp,.39+.55*R());
            if(j%3===0)ice(t+.042+R()*.114,f*.971,amp*.43,.46);
          }
          flakes(.214,.568,25,.15);room(.061,1.35);soften(4680);
        });break;
      case 'gem':
        sand(0,.234,1950,5320,.18,.02,.69,.79);
        ice(.002,914,.21,.76);bell(.044,1216,.31,1.29);
        mode(.058,.574,1813,.083,.002,.011,4.4);
        mode(.102,.581,2452,.053,-.003,.014,4.8);
        flakes(.059,.231,11,.083);
        room(.073,1.46);soften(5160);break;
      case 'deal':
        for(let i=0;i<3;i++){
          const t=i*.077;
          sand(t,.137,670,2010,.35,.027,.41);
          mode(t+.019,.104,279,.17,.22,.0012);
          ice(t+.024,831+R()*193,.18,.72);
        }
        room(.073,1.06);soften(4130);break;
      case 'fail':
        sand(0,.462,1251,171,.72,.034,.6,.81,4);
        mode(.006,.467,130,.26,.79,.007);mode(.011,.296,264,.093,.48,.003);
        ice(.032,528,.18,1.77);ice(.114,376,.123,1.54);
        sand(.171,.561,438,153,.48,.02,.85,.82,4.1);
        flakes(.094,.354,15,.113);room(.081,1.62);soften(3400);break;
      case 'steer':
        sand(0,.29,430,1680,1.15,.058,.86,.72,3.8);sand(.021,.312,3350,760,.68,.069,.78);
        sand(.002,.25,160,590,1.28,.031,.78);flakes(.019,.22,31,.27);break;
      case 'leap':
        sand(0,.194,390,1980,1,.05,.4,.79);sand(.018,.19,2800,380,.45,.053,.5);
        wood(.114,525,.13);sand(.124,.09,1180,370,.49,.003,.7);break;
      case 'roll':
        sand(0,.325,240,600,.97,.033,.8,1,2.4);
        for(let i=0;i<8;i++){let f=i/8;wood(.008+.39*f-.081*f*f,236+R()*75,.18+R()*.12);}
        break;
      case 'catch':case 'big':{
        const big=kind==='big';
        thump(0,big?83:133,.53);wood(.006,big?240:355,.37);wood(.087,big?177:290,.21);
        sand(.013,.185,1850,440,1.2,.013,.93,.8);flakes(.008,.123,13,.28);
        bell(.063,big?985:1260,.22,big?.98:.61);
        if(big){bell(.139,2075,.15,.86);flakes(.16,.27,20,.13);}
        break;
      }
      case 'star':
        bell(.001,1460,.48);bell(.036,2930,.126,.66);
        sand(.004,.178,6400,4600,.17,.028,.75);break;
      case 'splat':
        thump(.001,70,.46);sand(.003,.224,1150,400,.95,.004,.96,.93);
        sand(.062,.36,2380,730,.37,.056,.98);flakes(.014,.342,28,.26);
        for(let j=0;j<20;j++){
          const u=R();mode(.008+u*u*.35,.038+R()*.07,340+R()*1450,.063+R()*.067,-.54,.001);
        }
        break;
      case 'air':
        sand(0,.41,755,3100,.63,.089,.37,.67,4);
        sand(.023,.52,270,920,1.56,.085,.24,.8,4);
        flakes(.007,.125,12,.23);break;
      case 'landing':
        thump(.01,79,.58);wood(.008,207,.23);wood(.049,182,.18);
        sand(0,.39,1780,470,1.5,.024,.91,.72,3.9);flakes(.011,.25,36,.38);break;
      case 'crash':
        thump(0,63,.68);wood(.002,144,.57);wood(.046,202,.29);wood(.13,96,.19);
        sand(0,.32,2850,530,1.24,.004,.76);sand(.061,.59,1600,180,1.44,.02,.97);
        for(let j=0;j<14;j++){let u=R();wood(.04+.57*u*u,315+R()*720,(1-u*.72)*.17);}
        flakes(.007,.45,42,.35);break;
      case 'combo':case 'win':case 'level':{
        const win=kind==='win',level=kind==='level',size=win?1.54:level?1.18:.91;
        sand(0,.45*size,950,4390,.44,.11,.61,.8,4);
        bell(.052*size,win?812:level?1141:1675,.35,size);
        bell(.087*size,win?1614:level?2210:3190,.15,.72*size);
        flakes(.06,.41*size,32,.16);
        if(win){thump(.154,76,.29);sand(.15,.83,3250,410,.52,.008,.98);flakes(.18,.84,56,.21);}
        for(let j=0;j<11;j++){const k=R();mode(.063+k*.46*size,(.15+R()*.36)*size,1920+R()*2900,.027+R()*.045,.005,.004,4);}
        break;
      }
      case 'snow':
        for(let j=0;j<174;j++){
          const start=.02+R()*3.60,bright=R();
          sand(start,.017+R()*.059,350+bright*2900,220+R()*850,.21+R()*.42,.002,.87,.94);
          if(j%7===0)mode(start,.083,112+R()*87,.12,.17,.003);
        }
        break;
    }
    let top=.0001;
    for(let j=0;j<buf.numberOfChannels;j++){
      const data=buf.getChannelData(j);
      for(let i=0;i<data.length;i++)top=Math.max(top,Math.abs(data[i]));
    }
    for(let j=0;j<buf.numberOfChannels;j++){
      const data=buf.getChannelData(j);
      for(let i=0;i<data.length;i++)data[i]*=peak/top*Math.min(1,(data.length-i)/240);
    }
    bank.set(kind,buf);return buf;
  }
  function stereo(node,pan,out){
    if(!engine.createStereoPanner){node.connect(out);return null;}
    const p=engine.createStereoPanner();p.pan.value=pan;node.connect(p);p.connect(out);return p;
  }
  function shot(event,pan,power){
    if(!ready()||!Object.prototype.hasOwnProperty.call(spec,event)||event==='snow'||power<=0)return;
    const buf=bake(event),t=engine.currentTime,kind=event==='leap'||event==='steer';
    voices=voices.filter(v=>v.end>t);
    const minGap=event==='slide'?.103:event==='press'?.011:kind?.043:.021;
    if(voices.some(v=>v.name===event&&t-v.at<minGap))return;
    if(voices.length>=14){const v=voices.shift();v.g.gain.setTargetAtTime(0,t,.006);v.s.stop(t+.03);}
    const s=engine.createBufferSource(),g=engine.createGain();
    s.buffer=buf;s.playbackRate.value=1+(R()-.5)*(event==='star'?.045:event==='ticker'?.014:event==='bloom'?.192:.115);
    const alive=voices.reduce((k,v)=>k+(t-v.at<.18),0);
    g.gain.value=clip(power,0,1.48)/(1+.135*alive);
    s.connect(g);
    const side=clip(pan,-1,1)*(buf.numberOfChannels>1?.46:.84),p=stereo(g,kind?-.14*side:side,volume);
    if(p&&kind)p.pan.linearRampToValueAtTime(side,t+.097);
    const v={s,g,at:t,name:event,end:t+buf.duration/s.playbackRate.value};
    voices.push(v);s.onended=()=>{s.disconnect();g.disconnect();p?.disconnect();const i=voices.indexOf(v);if(i>=0)voices.splice(i,1);};
    s.start(t);
  }
  function quiet(){
    if(!bed)return;
    const old=bed,t=old.bus.context.currentTime;bed=null;
    old.bus.gain.cancelScheduledValues(t);old.bus.gain.setTargetAtTime(0,t,.035);
    old.src.forEach(s=>s.stop(t+.19));
  }
  let preparing=-1;
  function prepare(id){
    if(![0,1,2,3].includes(id)||!ready()||preparing===id)return;
    const q=id===0?['press','wind','launch','bloom','charge','ticker','win']:
      id===3?['lift','wind','place','slide','reject','shatter','gem','deal','fail','win']:
      id===1?['wind','leap','roll','catch','splat','big','combo','level','star','win']:
      ['wind','snow','steer','star','gem','crash','air','landing','combo','level','win'];
    preparing=id;
    function next(){
      if(preparing!==id)return;
      if(!sound||owner!==engine){preparing=-1;return;}
      while(q.length&&bank.has(q[0]))q.shift();
      if(!q.length){preparing=-1;return;}
      bake(q.shift());schedule();
    }
    function schedule(){
      if(typeof requestIdleCallback==='function')requestIdleCallback(next,{timeout:145});
      else setTimeout(next,24);
    }
    schedule();
  }
  function startBed(id){
    prepare(id);
    const t=engine.currentTime,bus=engine.createGain(),src=[],ctx=engine;
    bus.gain.value=0;bus.connect(volume);bus.gain.setTargetAtTime(1,t,.18);
    // Long, asynchronous loops remove a short audible repetition from the air.
    const white=bake('wind');
    function layer(hz,q,side,rate,snow=false){
      const s=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();
      s.buffer=snow?bake('snow'):white;s.playbackRate.value=rate;s.loop=true;src.push(s);
      f.type=snow?'lowpass':'bandpass';f.frequency.value=hz;f.Q.value=q;
      g.gain.value=0;s.connect(f);f.connect(g);const p=stereo(g,side,bus);
      s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();p?.disconnect();if(s===src[0])bus.disconnect();};
      s.start(t,R()*s.buffer.duration);
      return (gain,freq,pan,speed)=>{
        const now=ctx.currentTime;
        g.gain.setTargetAtTime(gain,now,.057);f.frequency.setTargetAtTime(freq,now,.094);
        if(p)p.pan.setTargetAtTime(pan,now,.08);
        if(speed)s.playbackRate.setTargetAtTime(speed,now,.085);
      };
    }
    return {id,bus,src,next:t,dust:t+3+R()*2,
      left:layer(310,.85,-.54,.81),right:layer(435,.86,.54,.973),hiss:layer(1520,.91,0,.91),
      snow:id===2?layer(3100,.7,0,1,true):null};
  }
  function amb(speed,pan,air){
    if(!ready()||active<0||active>3){quiet();return;}
    if(bed?.id!==active){quiet();bed=startBed(active);}
    const t=engine.currentTime;if(t<bed.next)return;bed.next=t+.037;
    const speed01=clip(speed,0,1),p=clip(pan,-1,1),flying=clip(air,0,1);
    const gust=.86+.11*Math.sin(t*1.371)+.054*Math.sin(t*3.48)+.055*Math.cos(t*.71);
    if(active===0){
      const v=.57+.35*speed01+.22*flying;
      bed.left(.129*gust*v,153+72*speed01,-.58);bed.right(.105*v,184+97*gust,.57);
      bed.hiss(.012*gust+.022*flying,1190+472*speed01+408*flying,p*.43);
    }else if(active===3){
      const drift=.80+.11*Math.sin(t*.59)+.08*Math.sin(t*.27);
      bed.left(.098*drift,331+61*gust,-.68);
      bed.right(.074*gust,398+36*drift,.66);
      bed.hiss(.014*drift,1493+272*gust,.35*Math.sin(t*.41));
    }else if(active===2){
      const v=.48+.52*speed01,a=gust*v;
      bed.left(.275*a,214+115*v+40*gust,-.52+p*.29);
      bed.right(.214*a,260+201*v+31*gust,.52+p*.29);
      bed.hiss((.062+.038*flying)*a,860+990*v+1110*flying,.41*p);
      bed.snow((.127+.088*v)*(1-.99*flying)*gust,1530+2420*v,-.23*p,.69+.74*speed01);
    }else{
      bed.left(.145*gust,248+98*gust,-.67);bed.right(.105*gust,348+111*gust,.62);
      bed.hiss(.019*gust,1280+327*gust,.42*Math.sin(t*.47));
      if(t>=bed.dust){bed.dust=t+5+R()*6;shot('star',(R()>.5?1:-1)*.9,.065);}
    }
  }
  return {shot,amb,quiet,prepare};
})();
function gameAudio(event,pan=0,power=1){winterAudio.shot(event,pan,power)}
function gameAmb(speed01,pan=0,air01=0){winterAudio.amb(speed01,pan,air01)}
function gameQuiet(){winterAudio.quiet()}
function gamePrepare(index){winterAudio.prepare(index)}

function sfx(name){
 if(!sound||!engine||!volume||!noiseBuffer)return;
 const time=engine.currentTime;
 function note(from,to,dur,gain,shape='sine',delay=0){
   const t=time+delay,o=engine.createOscillator(),v=engine.createGain();o.type=shape;
   o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+dur);
   v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(gain,t+.006);v.gain.exponentialRampToValueAtTime(.0001,t+dur);
   o.connect(v);v.connect(volume);o.start(t);o.stop(t+dur+.012)
 }
 function rustle(cut,dur,gain,delay=0){
   const t=time+delay,n=engine.createBufferSource(),f=engine.createBiquadFilter(),v=engine.createGain();n.buffer=noiseBuffer;f.type='lowpass';f.frequency.value=cut;
   v.gain.setValueAtTime(gain,t);v.gain.exponentialRampToValueAtTime(.0001,t+dur);n.connect(f);f.connect(v);v.connect(volume);n.start(t);n.stop(t+dur+.01)
 }
 switch(name){
 case'hit':rustle(4700,.045,.24);note(340,92,.09,.43,'triangle');break;
 case'jump':note(245,395,.1,.18);rustle(2400,.095,.086);break;
 case'roll':note(450,602,.082,.105,'triangle');rustle(1200,.08,.08);break;
 case'collect':note(675,1030,.11,.29);note(1500,1460,.27,.12,'sine',.04);break;
 case'bonus':note(900,1200,.2,.3);note(1800,1797,.35,.21,'sine',.07);rustle(4600,.18,.12);break;
 case'miss':note(230,64,.28,.45,'triangle');rustle(1300,.128,.3);break;
 case'fire':rustle(3400,.36,.33);note(120,39,.33,.32);for(let i=0;i<12;i++)rustle(4900,.045,.14,.08+Math.random()*.32);break;
 case'end':note(490,492,.34,.21);note(980,982,.51,.19,'sine',.08);break;
 default:note(512,644,.11,.2)
 }
}

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const icon=n=>'<svg class="ic" aria-hidden="true"><use href="#'+n+'"/></svg>';
const word=(n,a,b,c)=>(n%100>=11&&n%100<=14)?c:n%10===1?a:n%10>=2&&n%10<=4?b:c;
const pts=n=>n+' '+word(n,'очко','очка','очков');
const config=[
 {title:'Кнопка салюта',color:'red',factory:tap,
   blurb:'Жми на кнопку быстрее<br>и запускай фейерверки!',
   genre:'Кликер · Без лимита',desc:'Зажги небо над зимним городом! За каждое нажатие получишь очко. Каждая сотня открывает новое звание, а миллион — титул «Легенда миллиона».',
   play:'Нажимай мышью, пальцами или пробелом. Удержание не считается. Если появятся огоньки, зажги их по порядку.',
   extra:'После выхода счёт начнётся с нуля. В рейтинге останется лучшая попытка. Можно играть и после миллиона.',
   hint:'Жми на звезду или пробел. Рекорд обновляется после проверки серии.',
   hintMobile:'Можешь нажимать на звезду двумя пальцами по очереди.',
   ranks:['Искорка','Огонёк','Мастер хлопушек','Пиротехник','Легенда салюта'],goals:[20,100,1000,10000]},
 {title:'Ват и мандарины',color:'orange',factory:fruit,
   blurb:'Помоги Вату поймать<br>мандарины в корзину!',
   genre:'На реакцию · 50 уровней',desc:'Проведи Вата через 50 уровней. Сначала катятся четыре мандарина за уровень, в финале — восемь. Три жизни, за каждые десять удач подряд восстанавливается одна.',
   play:'Выбирай желоб стрелками внизу. На телефоне слева и справа по две кнопки. На клавиатуре Q и E поднимают корзину, A и D опускают.',
   extra:'Обычный мандарин даёт 10 очков, золотой — 30. Промах стоит жизни и 5 или 15 очков. Каждые пять подряд дают ещё 10.',
   hint:'Верхние желоба — Q и E, нижние — A и D. Можно нажимать на стрелки в игре.',
   hintMobile:'Левый палец управляет левой парой стрелок, правый — правой.',
   ranks:['Помощник Вата','Ловкие лапки','Хвостатый профи','Хозяин сада','Король цитрусов'],goals:[20,250,1200,3500]},
 {title:'Снежный спуск',color:'blue',factory:sled,
   blurb:'Объезжай преграды<br>и собирай звёзды на пути!',
   genre:'Гонка · 50 уровней',desc:'Довези подарки до деревни через 50 всё более быстрых участков. Обходи ограждения. Десять звёзд подряд восстановят одну из трёх жизней.',
   play:'Меняй дорожки стрелками или клавишами A и D. На телефоне свайпни или коснись нужной стороны поля.',
   extra:'Золотая звезда +5, голубая +15. За каждые пять подряд ещё +5, за финиш +25. Удар отнимает жизнь. На трамплине сани взлетают сами.',
   hint:'Стрелки ← → или A и D меняют дорожку. Звезда +5, финиш +25.',
   hintMobile:'Свайпни в сторону или коснись левой или правой части поля.',
   ranks:['Новичок','Следопыт','Быстрые полозья','Покоритель гор','Снежная комета'],goals:[15,150,650,1600]},
 {title:'Ледяная мозаика',color:'violet',factory:blocks,
   blurb:'Заполняй линии блоками<br>и освобождай звёзды!',
   genre:'Головоломка · 50 уровней',desc:'Заполняй целые строки и столбцы, чтобы освободить от одной до семи звёзд за уровень. Если задуматься, лёд подскажет ход. Игра закончится, когда фигуры не поместятся.',
   play:'Перетащи фигуру или выбери её и нажми на поле. На клавиатуре — 1–3 для выбора, стрелки для движения, пробел для хода.',
   extra:'Клетка +1, линия +10, звезда +20. За дополнительную линию ещё +10. За уровень +25, за каждый пятый +50.',
   hint:'Выбери фигуру и место на поле или перетащи её. С клавиатуры — 1–3, стрелки и пробел.',
   hintMobile:'Перетащи фигуру или коснись фигуры, затем поля. Освободи отмеченные звёзды.',
   ranks:['Ученик','Сборщик льдинок','Мастер узоров','Ледяной зодчий','Хранитель звёзд'],goals:[32,350,1800,6000]}
];
const names=['Рубиновый шар','Леденец','Рождественский носок','Золотая звезда','Мандарин','Пряничный человечек','Изумрудный шар','Колокольчик','Зимний шар','Варежка','Снеговик','Саночки','Аметист','Ёлочка','Подарок','Снежинка'];
const toy=i=>'<span class="toy" role="img" aria-label="'+names[i]+'" style="background-position:'+((i%4)*100/3)+'% '+(Math.floor(i/4)*100/3)+'%"></span>';
const panel=$('#panel'),paper=$('#paper'),canvas=$('#game'),c=canvas.getContext('2d',{alpha:false}),snow=$('#flurry'),sc=snow.getContext('2d');
const lowMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
let rec=[0,0,0,0],sound=true,persistent=true,active=-1,state='lobby',modal='',run=null,game=null,lastTime=0,modeIndex=0,score=0,rank=0,topBefore=0,high=0,fx=[],party=[],toastTimer=0,scrollBefore=0;
function tapRank(score){
  const n=Math.max(0,Math.floor((Number.isFinite(score)?score:0)/100));
  if(n<10)return ['Искорка','Огонёк','Бенгальский огонь','Фонарщик','Помощник Мороза','Мастер искр','Пиротехник','Чародей огня','Маэстро искр','Хозяин огней'][n];
  if(n===10000)return 'Легенда миллиона';
  if(n>10000){
    const cycle=Math.floor(n/10000);
    if(n%10000===0)return 'Легенда ×'+cycle;
    return 'Звезда '+(n-10000);
  }
  const names=n<100
    ?['Мастер салюта','Чародей искр','Звездочёт','Искатель комет','Капитан огней','Друг метелей','Хранитель ёлки','Волшебник зимы','Хозяин бури','Король ракет']
    :n<1000
    ?['Повелитель огня','Мастер молний','Всадник кометы','Ловец света','Герой сияния','Ледяной маг','Маг фейерверков','Страж Севера','Зимний князь','Кудесник неба']
    :['Владыка неба','Звёздный маг','Лорд туманности','Кузнец звёзд','Герой галактики','Зодчий созвездий','Хранитель солнц','Чародей космоса','Маг сверхновых','Титан вселенной'];
  const first=n<100?10:n<1000?100:1000,step=Math.floor((n-first)/10)+1;
  return names[n%10]+(step>1?' · '+step:'');
}
/* Only the current device key is persisted. Presence is scoped to the current tab. */
const api='https://vat-winter-arcade.netlify.app/.netlify/functions/arcade';
const testing6=location.search==='?test=1';
const fmt=n=>n.toLocaleString('ru-RU'),key6='vat.winter.v6'+(testing6?'.test':''),randKey=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join(''),tabKey=randKey(12);
const group6=testing6?randKey(12):null;
if(testing6){document.querySelector('.brand').lastChild.textContent='Тестовый режим'}
const zeros=()=>[0,0,0,0],backup=()=>{try{return JSON.parse((testing6?sessionStorage:localStorage).getItem(key6))||{}}catch{return {}}};
let data6=testing6?{}:backup(),token=/^[a-f0-9]{64}$/.test(data6.token)?data6.token:randKey(32),who=data6.who||{id:'',name:'Игрок',avatar:0,ranks:zeros()},earned=data6.done||zeros();
let currentLevel=1,portion=0,passed=0,seq=0,applied=0,network=null,metrics={},activeBoard=0,networkTime=0,retry,queue=Promise.resolve();
function keep(){
 try{
   if(!testing6)localStorage.setItem(key6,JSON.stringify({token,who,best:rec,done:earned,sound,version:7}))
 }catch{persistent=false}
}
if(data6.version===7){
 rec=data6.best||zeros();earned=data6.done||zeros()
}else{earned=zeros();who.ranks=zeros()}
sound=data6.sound!==false;keep();
const lockNotice9=document.createElement('div');
lockNotice9.className='restriction9';lockNotice9.setAttribute('role','status');
lockNotice9.textContent='Профиль заблокирован. Доступны тренировки без сохранения очков.';
lockNotice9.hidden=true;$('#presence').after(lockNotice9);
function updateAccess9(){
 const locked=!!who.blocked;
 if(locked&&audit&&!audit.practice&&!audit.failed&&state!=='over'){
   verificationError(audit,{status:423})
 }
 if(!locked&&audit?.suspended&&state!=='over'){
   auditNote('Тренировка · без рейтинга',true);
   if(state==='check'&&modal==='offline'){
     display('offline',quit+'<h2 id="modalHeading">Блокировка снята</h2><p>Чтобы снова играть на рекорд, начни новую партию.</p><button class="simple back6" data-act="home">К играм</button>')
   }
 }
 if(modal==='profile'||modal==='link'&&locked)profile6();
 if(modal==='info'||modal==='result'){
   $('#training7')?.remove();
   const notice=$('#trainingNotice9');
   if(notice)notice.hidden=!locked;
   dealStart();
   const again=$('[data-act=again]');
   if(again&&!changing)again.innerHTML=icon('again')+(locked?'Тренировка':'Ещё раз')
 }
}
function statusPacket(opts={}){
 return {...(testing6?{qa:true,group:group6}:{}),tab:tabKey,token,owner:who.id,seq:++seq,at:document.hidden?-2:state==='play'&&!audit?.practice&&!audit?.failed?active:-1,...(modal==='scores'?{board:activeBoard}:{}),...opts}
}
function connect(opts={},accept){
 const run=async()=>{
   const input=typeof opts==='function'?opts():opts;
   if(!input)return null;
   const q=statusPacket(input);
   let res,packet;
   try{
     for(let round=0;round<2;round++){
       try{
         res=await fetch(api,{method:'POST',credentials:'omit',cache:'no-store',keepalive:!!q.run,referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain'},body:JSON.stringify(q),signal:AbortSignal.timeout(11500)});
         packet=await res.json();
         if(!res.ok)throw Object.assign(Error(packet.error||'Нет ответа от сервера'),{status:res.status});
         break
       }catch(e){
         if(round||!q.run||(e.status&&e.status<500))throw e;
         await new Promise(ok=>setTimeout(ok,420))
       }
     }
     if(!packet.me)throw Error('Нет данных');
   }catch(e){
     if(e.status===423&&q.seq>applied){
       applied=q.seq;who.blocked=true;who.ranks=zeros();
       keep();showOnline();updateAccess9();soon()
     }
     if(!e.status||e.status>=500){
       if(q.seq>=applied){network=false;showOnline()}
       throw Error('Нет связи с сервером проверки. Попробуй ещё раз.')
     }
     throw e
   }
   if(q.seq>applied){
     applied=q.seq;
     const m=packet.me;
     rec=m.best.slice();earned=m.done.slice();
     const changed=!!who.blocked!==!!m.blocked;
     who={id:m.id,name:m.name,avatar:m.avatar,ranks:m.ranks,history:m.history,blocked:!!m.blocked};
     network=true;metrics=packet;networkTime=Date.now();keep();showOnline();
     if(changed)updateAccess9();
     if(modal==='scores'&&q.board===activeBoard&&packet.rows)fillRows(packet.rows);
   }
   if(accept)accept(packet);
   return packet
 };
 const next=queue.then(run);queue=next.catch(()=>{});return next
}
function ping(){clearTimeout(retry);if(!document.hidden&&(!audit?.practice||state==='over'||who.blocked))connect().catch(()=>{})}
function soon(ms=140){
 clearTimeout(retry);retry=setTimeout(ping,ms)
}

function leave(e){
 clearTimeout(retry);keep();
 try{
   const q=statusPacket({at:-2,board:undefined,...(testing6&&e?.type==="pagehide"?{clear:true}:{})});
   if(!navigator.sendBeacon(api,JSON.stringify(q)))fetch(api,{method:'POST',body:JSON.stringify(q),keepalive:true,credentials:'omit'}).catch(()=>{})
 }catch{}
}
document.addEventListener('visibilitychange',()=>document.hidden?leave():soon());
window.addEventListener('online',()=>soon());
window.addEventListener('pagehide',leave);
window.addEventListener('pageshow',e=>{if(e.persisted)soon()});
window.addEventListener('storage',e=>{
 if(e.key!==key6||testing6)return;
 const s=backup();
 // A second tab may have linked another device. Re-read from the server only.
 if(s.token===token&&(s.who?.id!==who.id||!!s.who?.blocked!==!!who.blocked)&&!document.hidden)soon()
});
setInterval(()=>{if(!document.hidden&&Date.now()-networkTime>9000)ping()},12000);
function showOnline(){
 lockNotice9.hidden=!who.blocked;
 document.body.classList.toggle('disconnected',network!==true);
 const info=network===true,unk=network===null?'…':'—';
 $('#presence').innerHTML=info?'<b>В сети '+metrics.online+'</b><i></i>Играют '+metrics.playing:network===null?'Подключаемся…':'Нет связи · доступна тренировка';
 $('#presence').classList.toggle('down',!info);
 $('#member').innerHTML=toy(who.avatar)+'<span></span>';$('#member > span:last-child').textContent=who.name;
 $('#member').title='Мой профиль · '+who.name;
 $$('#cards .card').forEach((el,i)=>{
   let badge=el.querySelector('.onlineGame');
   if(!badge){badge=document.createElement('span');badge.className='onlineGame';el.querySelector('.cardFace').append(badge)}
   const count=info?metrics.counts[i]:unk;
   badge.textContent=count;badge.title='Сейчас играют · '+count;
   el.setAttribute('aria-label',config[i].title+'. '+config[i].genre+'. Рекорд '+fmt(rec[i])+'. Сейчас играют '+count);
   let best=el.querySelector('.cardBest');
   if(!best&&rec[i]){best=document.createElement('span');best.className='cardBest';el.querySelector('.cardFace').append(best)}
   if(best){best.hidden=!rec[i];best.innerHTML=icon('cup')+fmt(rec[i])}
 });
 $('.qty').textContent=count();
 if(active>=0){
    $('#best').textContent=fmt(rec[active]);
    $('#world').innerHTML=icon('cup')+'<b>Рейтинг</b><span>Место '+(info&&who.ranks[active]?'№'+who.ranks[active]:'—')+'</span><span class="gameCount">'+(info?metrics.counts[active]:unk)+' в игре</span>';
    $('#world').title=info?'Открыть общий рейтинг':'Рейтинг обновится после подключения';
 }
 if(modal==='scores'&&!info&&$('#boardRows'))$('#boardRows').textContent='Нет связи с рейтингом. Рекорд на этом устройстве — '+fmt(rec[activeBoard])+'.';
 if(modal==='profile'&&$('#syncNote')){
  $('#syncNote').textContent=connectionNote();
  if($('#editForm').hidden){$('#myName').textContent=who.name;$('#myFace').innerHTML=toy(who.avatar)}
 }
}
const titles6=[
 ['Искра','Хлопушка','Ракета','Комета','Салют','Сияние','Созвездие','Орбита','Галактика','Миллион'],
 ['Искатель','Садовник','Ловкач','Следопыт','Акробат','Хранитель','Мастер','Чародей','Чемпион','Король сада'],
 ['Саночник','Лыжник','Пилот','Гонщик','Каскадёр','Ледокол','Вихрь','Буран','Комета','Легенда гор'],
 ['Ученик','Гранитель','Знаток','Ювелир','Ваятель','Зодчий','Алхимик','Архитектор','Маэстро','Владыка льда']
];
const title6=(i,n)=>i===0?tapRank(n*100):titles6[i][Math.min(9,Math.floor(Math.max(0,n-1)/5))];
const stars6=n=>n+2*Math.floor(n/5)+2*Math.floor(n/10);
const stamp=(i,n)=>toy((4*i+Math.max(0,Math.ceil(n/5)-1))%16);

function prizeSheet(i,page){
 const completed=earned[i],first=i===0?Math.max(0,page??Math.floor(Math.max(0,completed-1)/50)):0;
 const from=50*first,goal=i===0?10000:50;
 const label=i===0?'сотен':'уровней';
 display('passport',quit+'<div class="passport"><button id="profileReturn" class="link6">‹ Мой профиль</button><h2 id="modalHeading">'+config[i].title+'</h2><p>Пройдено '+label+' · '+fmt(completed)+' &nbsp; <b class="gold6">★ '+fmt(stars6(completed))+'</b></p><div class="map6">'+Array.from({length:50},(_,j)=>{
   const n=j+1+from;return '<button class="'+(n<=completed?'earned6':n===completed+1?'near6':'')+'" data-stamp="'+n+'">'+(n%5?'':stamp(i,n))+'<span>'+fmt(n)+'</span></button>'
 }).join('')+'</div><div id="stampDetail"></div>'+
 (i===0?'<div class="pager6"><button id="prev6" '+(!first?'disabled':'')+'>‹ Назад</button><span>Сотни '+fmt(from+1)+'–'+fmt(from+50)+'</span><button id="next6">Дальше ›</button></div>':'')+
 '<p class="note">'+(i?'Проходи уровни за одну попытку. Личный максимум остаётся в альбоме.':'Каждые 100 нажатий открывают новое звание. На миллионе получишь титул «Легенда миллиона».')+' Первая победа на этапе даёт одну звезду, на каждом пятом — три, на десятом — пять.</p></div>');
 $('#profileReturn').onclick=profile6;
 const describe=n=>{
   $$('.map6 button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.stamp===n)));
   $('#stampDetail').innerHTML=stamp(i,n)+'<div><b>'+title6(i,n)+'</b><small>'+(i?'Уровень '+n:fmt(n*100)+' нажатий')+' · '+(n<=completed?'Получено':'Награда')+' ★ '+(stars6(n)-stars6(n-1))+'</small></div>'
 };
 $$('.map6 button').forEach(b=>b.onclick=()=>describe(+b.dataset.stamp));
 describe(Math.max(from+1,Math.min(from+50,completed+1)));
 if(!i){$('#prev6').onclick=()=>prizeSheet(i,first-1);$('#next6').onclick=()=>prizeSheet(i,first+1)}
}
const connectionNote=()=>who.blocked?'Профиль заблокирован. Рекорды скрыты из общего рейтинга.':!persistent?'Браузер блокирует сохранение профиля. Подключи другое устройство до выхода.':network?'Профиль синхронизирован':network===null?'Подключаемся…':'Нет связи с сервером рекордов.';
function profile6(){
 let avatar=who.avatar;
 display('profile',quit+'<h2 id="modalHeading">Мой профиль</h2><div class="identity"><button id="myFace" aria-label="Выбрать аватар">'+toy(avatar)+'</button><div><b id="myName"></b><span id="syncNote"></span></div><button id="edit6" class="link6">Изменить</button></div>'+
 '<form id="editForm" hidden><label for="nick">Ник в общем рейтинге</label><input id="nick" autocomplete="off" maxlength="20" minlength="2" required><div class="faces">'+names.map((n,j)=>'<button type="button" aria-label="'+n+'" aria-pressed="'+(j===avatar)+'">'+toy(j)+'</button>').join('')+'</div><button type="submit" class="simple">Сохранить</button><small id="saveReply" role="status"></small></form>'+
 '<div class="profileSum"><b>Мои рекорды</b><span class="gold6">★ '+fmt(earned.reduce((s,n)=>s+stars6(n),0))+' &nbsp; · &nbsp; '+count()+' игрушек</span></div>'+
 config.map((a,i)=>'<button class="item medalItem '+a.color+'" data-route="'+i+'"><span class="poster"></span><span><b>'+a.title+'</b><small>'+(i?'Уровни '+earned[i]+' / 50':tapRank(rec[i]))+(network&&who.ranks[i]?' · №'+who.ranks[i]:'')+'</small></span><strong>'+fmt(rec[i])+'</strong>'+icon('arrow')+'</button>').join('')+
 historyBlock()+'<p class="note">Выбери игру выше, чтобы посмотреть награды за каждый этап.</p><button class="linkBox" id="pairing">Подключить другое устройство '+icon('arrow')+'</button>');
 $('#myName').textContent=who.name;$('#syncNote').textContent=connectionNote();$('#nick').value=who.name;
 $('#myFace').disabled=$('#edit6').hidden=$('#pairing').hidden=!!who.blocked;
 if(who.blocked)$('#myFace').setAttribute('aria-label','Аватар');
 $('#edit6').onclick=$('#myFace').onclick=()=>{
    $('#editForm').hidden=!$('#editForm').hidden;
    if(!$('#editForm').hidden){$('#nick').value=who.name;$('#nick').focus();$('#nick').select()}
 };
 $$('.faces button').forEach((el,i)=>el.onclick=()=>{
   avatar=i;$$('.faces button').forEach((v,j)=>v.setAttribute('aria-pressed',String(j===i)));$('#myFace').innerHTML=toy(i)
 });
 $('#editForm').onsubmit=async e=>{
    e.preventDefault();const button=e.submitter||$('#editForm button[type=submit]'),msg=$('#saveReply');
    button.disabled=true;msg.textContent='Сохраняем…';
    try{await connect({profile:{name:$('#nick').value.trim(),avatar}});if(modal==='profile'){profile6();$('#syncNote').textContent='Имя и аватар сохранены'}}
    catch(e){msg.textContent=e.message;button.disabled=false}
 };
 $$('[data-route]').forEach(el=>el.onclick=()=>prizeSheet(+el.dataset.route));
 $('#pairing').onclick=pair6
}
function pair6(){
 display('link',quit+'<button id="profileReturn" class="link6">‹ Мой профиль</button><h2 id="modalHeading">Два устройства</h2><p>Один профиль на телефоне и компьютере. Подключение понадобится только при первом входе в новом браузере.</p><div class="box6"><b>На основном устройстве</b><p class="note">Создай одноразовый код и введи его на другом устройстве в этом же меню. Никому его не сообщай.</p><button class="simple" id="issue6">Получить код</button><output id="out6"></output></div><form class="box6" id="linkForm"><label for="input6">На новом устройстве</label><input id="input6" autocomplete="off" spellcheck="false" placeholder="Код из 12 знаков" minlength="12" maxlength="16" required><p class="note">Будет открыт профиль с основного устройства. Лучшие результаты одиночного гостя перенесутся в него.</p><button type="submit" class="simple">Подключить профиль</button><small id="linkNote" role="status"></small></form>');
 $('#profileReturn').onclick=profile6;
 $('#issue6').onclick=async e=>{
   const el=e.currentTarget,output=$('#out6');el.disabled=true;output.textContent='Получаем код…';
   try{const r=await connect({requestCode:true});output.innerHTML='<b>'+r.code.toUpperCase().match(/.{1,4}/g).join(' ')+'</b><small>Действует 5 минут</small>';el.textContent='Новый код';setTimeout(()=>{if(output.isConnected&&output.textContent.includes(r.code.slice(0,4).toUpperCase()))output.textContent='Срок действия истёк'},300000)}
   catch(e){output.textContent=e.message}finally{el.disabled=false}
 };
 $('#linkForm').onsubmit=async e=>{
   e.preventDefault();const el=e.submitter||$('#linkForm button'),output=$('#linkNote'),link=$('#input6').value.toLowerCase().replace(/[\s-]/g,'');
   if(!/^[a-f0-9]{12}$/.test(link)){output.textContent='В коде 12 знаков от 0 до 9 и от A до F.';return}
   el.disabled=true;output.textContent='Подключаем…';
   try{await connect({link});drawLobby();if(modal==='link'){profile6();$('#syncNote').textContent='Устройство подключено'}}
   catch(e){output.textContent=e.message;el.disabled=false}
 }
}
function fillRows(rows){
 const box=$('#boardRows');if(!box)return;
 $('#boardSize').textContent=rows.length+' '+word(rows.length,'игрок','игрока','игроков')+' · '+metrics.counts[activeBoard]+' в игре';
 const rank=who.ranks[activeBoard];
 $('#myRow').disabled=!!who.blocked;
 $('#myRow').setAttribute('aria-label',who.blocked?'Профиль заблокирован. Рекорд скрыт':'Перейти к моей строке');
 $('#myRow').innerHTML=toy(who.avatar)+'<div><b>'+(rank?'Моё место · №'+rank:'Мой результат')+'</b><small>'+(who.blocked?'Профиль заблокирован. Рекорд скрыт':rank?'Личный рекорд':'Сыграй, чтобы занять место')+'</small></div><strong>'+fmt(rec[activeBoard])+'</strong>';
 const pos=box.scrollTop;
 const fragment=document.createDocumentFragment();
 for(const r of rows){
   const el=document.createElement('div');el.className='position6'+(r.id===who.id?' mine':'');
   el.innerHTML='<span class="place6">'+(r.rank||'—')+'</span>'+toy(r.avatar)+'<div><b></b><small>'+(r.online?'<i></i>':'')+(r.score?(activeBoard?'Пройдено '+r.done+' / 50':tapRank(r.score)):'Пока без очков')+'</small></div><strong>'+fmt(r.score)+'</strong>';
   el.querySelector('b').textContent=r.name+(r.id===who.id?' · ты':'');
   fragment.append(el)
 }
 box.replaceChildren(fragment);box.scrollTop=pos
 if(!rows.length)box.textContent='В рейтинге пока нет игроков.'
}
function ranking(i=0){
 if(state==='saving'||state==='check')return;
 if(state==='play')pause();
 activeBoard=i;
 display('scores',quit+'<h2 id="modalHeading">Общий рейтинг</h2><small class="verified7">Только проверенные результаты</small><div class="switch6">'+config.map((a,j)=>'<button aria-pressed="'+(i===j)+'" class="'+a.color+'" data-b="'+j+'"><span class="poster"></span>'+['Кнопка','Ват','Сани','Мозаика'][j]+'</button>').join('')+'</div><div class="rowLabel"><b>'+config[i].title+'</b><span id="boardSize"></span></div><button id="myRow" aria-label="Перейти к моей строке">Загрузка рейтинга…</button><div id="boardRows"></div>'+(state==='pause'?'<button class="simple back6" data-act="continue">Продолжить игру</button>':'<button class="linkBox" id="profile6">Профиль и личные рекорды '+icon('arrow')+'</button>'));
 $$('.switch6 button').forEach((el,j)=>el.onclick=()=>ranking(j));
 $('#myRow').onclick=()=>$('.mine')?.scrollIntoView({block:'nearest'});
 if($('#profile6'))$('#profile6').onclick=profile6;
 connect({board:i}).catch(()=>{if($('#myRow'))$('#myRow').textContent='Рейтинг временно недоступен'})
}
function records(){ranking(0)}

function save(){keep()}
// One decoded music buffer per page. The game ambience has its own lifecycle.
const lobbyMusic=(()=>{
 const length=64, lead=.25, level=.78, fadeIn=.65;
 let buffer,loading=false,voice=null,offset=0,away=false,watching=false,retryTimer;
 const wanted=()=>sound&&state==='lobby'&&!document.hidden&&!away;
 function stop(){
   if(!voice)return;
   const {src,bus,started}=voice,now=engine.currentTime;
   voice=null;
   const elapsed=Math.max(0,now-started);
   offset=(offset+elapsed)%length;
   // A short release avoids a click at the transition into the game.
   const release=sound&&!away&&!document.hidden&&engine.state==='running' ? .035 : 0;
   bus.gain.cancelScheduledValues(now);
   bus.gain.setValueAtTime(level*Math.min(1,elapsed/fadeIn),now);
   bus.gain.linearRampToValueAtTime(0,now+release);
   src.stop(now+release);
 }
 function play(){
   if(!wanted()||!buffer||voice||engine.state!=='running')return;
   const src=engine.createBufferSource(),bus=engine.createGain(),now=engine.currentTime;
   src.buffer=buffer;
   // A quarter second of matching audio on each side keeps MP3 padding outside the loop.
   src.loop=true;src.loopStart=lead;src.loopEnd=lead+length;
   src.connect(bus);bus.connect(volume);
   bus.gain.setValueAtTime(0,now);
   bus.gain.linearRampToValueAtTime(level,now+fadeIn);
   src.onended=()=>{src.disconnect();bus.disconnect()};
   src.start(now,lead+offset);
   voice={src,bus,started:now}
 }
 async function load(){
   loading=true;
   try{
     const response=await fetch('./assets/christmas-lobby.mp3',{priority:'low'});
     if(!response.ok)throw Error('Music unavailable');
     const decoded=await engine.decodeAudioData(await response.arrayBuffer());
     if(decoded.duration<lead+length)throw Error('Incomplete music');
     buffer=decoded;
   }catch{
     if(wanted())retryTimer=setTimeout(sync,30000)
   }finally{loading=false}
   play()
 }
 function sync(){
   clearTimeout(retryTimer);
   if(!wanted()){stop();return}
   enableAudio();
   if(!engine)return;
   if(!watching){
     watching=true;
     engine.addEventListener('statechange',()=>{toggleIcons();play()})
   }
   toggleIcons();
   if(!buffer&&!loading)load();
   else play()
 }
 function unlock(e){
   if(wanted()&&engine?.state!=='running'&&!e.target.closest?.('.audio'))sync()
 }
 for(const name of ['pointerdown','pointerup','touchend','keydown','click']){
   document.addEventListener(name,unlock,{capture:true,passive:true})
 }
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('pagehide',()=>{away=true;sync()});
 window.addEventListener('pageshow',e=>{if(e.persisted||away){away=false;sync()}});
 return {sync}
})();
function toggleIcons(){
 $$('.audio').forEach(b=>{
   const on=sound&&(!b.closest('#lobby')||engine?.state==='running');
   b.innerHTML=icon(on?'on':'off');b.title=on?'Выключить звук':'Включить звук';
   b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(on))
 })
}
$$('.audio').forEach(b=>b.onclick=()=>{
 sound=b.getAttribute('aria-pressed')!=='true';save();
 if(sound){enableAudio();sfx('collect')}else {gameQuiet();if(volume)volume.gain.value=0;}
 lobbyMusic.sync();toggleIcons();
 if(state==='play')canvas.focus({preventScroll:true})
});
function tier(i,value){return config[i].goals.filter(g=>value>=g).length}
const total=()=>rec.reduce((v,n,i)=>v+tier(i,n),0);
const count=()=>total()+' / 16';
function tapPreview(g){
  const {w,h,c}=g,compact=w<600,cx=w/2,by=226,K=.805;
  const {sin,cos,PI,exp,min,max,abs,round,floor,ceil,sqrt,hypot}=Math,T=2*PI;
  const clip=(v,l=0,h=1)=>max(l,min(h,v)),mix=(a,b,u)=>a+(b-a)*u;
  const ease=a=>clip(a)*clip(a)*(3-2*clip(a));
  const reduced=false;
  const town=document.getElementById(compact?'fairphone':'fair');
  const obj=document.getElementById('obj'),atlas=document.getElementById('rockets');
  let t=0,points=0,left=15,hi=0,last=-5,pace=[],finished=false,finishAt=-1,side=-1,speed=0,shots=0,stage=0;
  let pan=0,tilt=0,lean=0,skew=0,rattle=0;
  let bursts=[],chaff=[],shells=[],rings=[],queue=[],pluses=[],slots=[-3,-3];
  let seed=3394930;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const gold='#ffd674',aqua='#69eaff',rose='#ff669d',lime='#7affd3',lilac='#d58aff';
  const colors=[gold,aqua,rose,lime,lilac,'#ff9348','#fff5a8'];
  const crop=(x,y,W,H)=>[atlas,x,y,W,H];
  const shellsArt=[crop(205,4,220,614),crop(827,4,222,614)],stand=crop(37,713,553,517),holly=crop(626,634,615,617);
  const U=.70;
  let p=c;
  function cache(w,h,draw,d=1.6){
    const was=p,b=document.createElement('canvas');
    b.width=round(w*d);b.height=round(h*d);p=b.getContext('2d');
    p.scale(b.width/w,b.height/h);p.translate(w/2,h/2);p.lineJoin='round';p.lineCap='round';
    draw();p=was;return b
  }
  function grad(x,y,u,v,cols){
    let a=p.createLinearGradient(x,y,u,v);
    cols.forEach((f,i)=>{if(typeof f==='string')a.addColorStop(i/(cols.length-1),f);else a.addColorStop(f[0],f[1])});
    return a
  }
  function oval(x,y,rx,ry,col,edge='',width=1){
    p.beginPath();p.ellipse(x,y,rx,ry,0,0,T);
    if(col){p.fillStyle=col;p.fill()}
    if(edge){p.strokeStyle=edge;p.lineWidth=width;p.stroke()}
  }
  function line(x,y,xx,yy,col,width){
    p.beginPath();p.moveTo(x,y);p.lineTo(xx,yy);p.strokeStyle=col;p.lineWidth=width;p.stroke()
  }
  function glint(x,y,r,angle,col='#ffffea'){
    if(r<=.1)return;
    p.save();p.translate(x,y);p.rotate(angle);p.fillStyle=col;p.beginPath();p.moveTo(0,-r);
    for(let i=0;i<4;i++){p.quadraticCurveTo(r*.075,-r*.075,r,0);p.rotate(PI*.5)}
    p.closePath();p.fill();p.restore()
  }
  const halos=new Map();
  function halo(x,y,r,col,a=1,ry=r){
    if(r<.1||a<.01)return;
    if(!halos.has(col)){
      const b=cache(120,120,()=>{
        let k=p.createRadialGradient(0,0,0,0,0,60);
        for(let [v,s] of [[0,'ff'],[.18,'bb'],[.41,'62'],[.66,'27'],[1,'00']])k.addColorStop(v,col+s);
        p.fillStyle=k;p.fillRect(-60,-60,120,120)
      },1);
      halos.set(col,b)
    }
    const alpha=p.globalAlpha;p.globalAlpha*=clip(a);p.drawImage(halos.get(col),x-r,y-ry,r*2,ry*2);p.globalAlpha=alpha
  }
  // The brass collar and enamel case are fixed. The plunger has its own travel, rim, mask and contact shadow.
  const metal=['#692404','#f3aa30','#fffac5','#df8920','#984710','#fbd46f','#fffde3','#d17f1b','#863409','#f9b439','#fffebf','#b04308','#ffe684','#af5c03','#591700'];
  const red=['#410119','#a8060c','#eb3d27','#a80807','#5a0009','#c50811','#fc3a2a','#940215','#3a0616','#9b0918','#390615'];
  const rim=cache(404,400,()=>{
    function disc(y,r,cols,edge='#702504'){
      oval(0,y,r,r*U,Array.isArray(cols)?grad(-r,0,r,0,cols):cols,edge,1.3)
    }
    disc(48,177,'#5b1920');
    disc(45,180,metal);disc(41,181,metal,'#ffef9f');
    disc(36,181,metal);disc(34,179,red,'#492103');
    disc(30,179,red);disc(23,179,red);disc(15,179,red);
    disc(8,183,'#521116');
    disc(5,185,metal);disc(1,185,metal,'#f9b84f');
    disc(-1,184,grad(-164,-75,158,76,['#9d5109','#ffe483','#fff8c4','#d38114','#b9660e','#ffbc3d','#fff8ba','#c9740e','#883002']),'#ffd04c');
    for(let i=0;i<56;i++){
      const r=157+i*.46;
      oval(0,-1,r,r*U,null,(i%3===0?'#28130012':'#fff79e29'),.35)
    }
    disc(-1,177,grad(0,-127,0,132,['#713314','#260920','#5b290a','#ac530e','#853007']),'#fff6b8');
    disc(-1,156,metal,'#602000');disc(-1,152,'#240c24','#ffe470');
    disc(0,148,'#2b0311','#531410');
    for(let i=0;i<36;i++){
      let a=i*T/36,x=166.25*sin(a),y=166.25*U*cos(a)-1;
      oval(x,y+1,7.8,6.45,'#ffd56d');
      oval(x,y,7.4,6.1,'#441000');
      oval(x,y,5.55,4.6,grad(x,y-5,x,y+5,['#f9c571','#aa3812','#551508']),'#3c0912');
      oval(x-1.6,y-2,2,.8,'#fff6baa6')
    }
    for(let k=0;k<15;k++){
      const a=(k-7)*.146;
      let x=177.2*sin(a),y=176.5*U*cos(a)+21;
      p.save();p.translate(x,y);p.rotate(-.63*a);p.scale(cos(a*.75),1);
      oval(0,0,5.25,5.25,'#762d0d','#ffcd63',1.31);
      oval(0,-.4,3.8,3.8,grad(0,-4,0,4,['#ffc84d','#fffed7','#ffa00f','#993107']));
      p.restore()
    }
  },1.36);
  const barrel=cache(300,306,()=>{
    // Real side wall of the switch, visible behind an elliptical brass aperture.
    for(let i=47;i>=0;i-=2){
      oval(0,i,143,143*U,grad(-143,0,143,0,['#670218','#ec1b13','#ff6f35','#c40708','#75000c','#ec1206','#b5000b','#760610','#ff3620','#ff5e30','#960305','#4c0011']))
    }
    oval(0,7,143,143*U,null,'#ff623b',1.5);
    oval(0,3,143,143*U,null,'#770617',3.3);
    oval(0,1,143,143*U,'#960812','#ff6456',1.85)
  },1.65);
  const cap=cache(300,232,()=>{
    p.beginPath();p.ellipse(0,0,143,143*U+.4,0,0,T);p.clip();
    p.drawImage(obj,111,45,424,369,-144,-101.25,288,202.5);
    oval(0,0,142.1,142.1*U,null,'#ff8773',1.8);
    oval(0,0,139.5,139.5*U,null,'#7c000c9b',2.75)
  },2);
  const paintSnow=cache(w+24,h+24,()=>{
     p.drawImage(town,-w/2-12,-h/2-57,w+24,h+51);
     let k=grad(0,-h/2,0,h/2,['#03033013','#1f053305','#24032e11','#24012916','#17082c50']);
     p.fillStyle=k;p.fillRect(-w/2-12,-h/2-12,w+24,h+24)
  },1.27);
  const flakes=Array.from({length:reduced?30:108},(_,i)=>({x:rand(),y:rand(),z:rand(),s:rand()*T}));
  const lamps=Array.from({length:36},(_,i)=>({x:166.25*sin(T*i/36),y:166.25*U*cos(T*i/36)-1}));
  function ground(){
    const x=-12-pan*4.5,y=-12+tilt*2;
    p.drawImage(paintSnow,x,y,w+24,h+24);
    const starX=x+(w+24)*(compact?.906:.86),starY=y-45+(h+51)*.421;
    const dialX=x+(w+24)*(compact?.09:.14),dialY=y-45+(h+51)*.526;
    halo(starX,starY,33,gold,.4+.14*sin(t*4));
    glint(starX,starY,9+4*sin(t*4),t*.24);
    halo(dialX,dialY,compact?22:47,'#ffa33a',.26+.14*cos(t*2.7));
    for(let i=0;i<17;i++){
      let f=flakes[i];glint(f.x*w-pan*5,12+f.y*168,1.4+sin(t*2.35+f.s)*2.3,.16,'#fff5cfce')
    }
    if(!g.eco&&!reduced){
      const u=(t+.3)%5.4/.83;
      if(u<1){
        const x=w*(.19+u*.58),y=1+u*100;
        line(x-85,y-23,x,y,grad(x-85,y-23,x,y,['#ffbd5200','#ffdc9cff']),1.65);
        glint(x,y,5,.33)
      }
    }
  }
  function snow(front){
    for(let i=0;i<flakes.length;i+=(g.eco?2:1)){
      const f=flakes[i];if((f.z>.764)!==front)continue;
      let z=f.z,x=((f.x*(w+98)+t*(6+z*13)+sin(f.s+t*.72)*15*z)%(w+98))-49+pan*(front?24:7)*z;
      let y=((f.y*(h+78)+t*(11+z*z*51))%(h+78))-30;
      let r=.42+z*z*(front?2.16:1.56);
      p.globalAlpha=(front?.42:.72)*(.8+.12*sin(t*2+f.s));
      if(z>.96)halo(x,y,r*3.1,'#fff9de',.83);else oval(x,y,r,r,'#fff8ea')
    }
    p.globalAlpha=1
  }
  const racks=[-1,1].map((dir,i)=>({i,dir,x:cx+dir*(167),foot:297,scale:.648}));
  function stepRack(r){return [r.x+pan*11,r.foot+tilt*4]}
  function launch(i,style=0,delay=0,size=1,aim=null){
    if(reduced&&delay>.08)return;
    queue.push({at:t+delay,i,style,size,aim})
  }
  function lift(q){
    const r=racks[q.i],pos=stepRack(r);
    const tx=q.aim?.[0]??(cx+r.dir*(compact?109:225)+(rand()-.5)*(compact?39:73));
    const ty=q.aim?.[1]??(compact?117:115)+(rand()-.5)*66;
    let a=t-q.at;
    slots[q.i]=q.at;

    shells.push({at:q.at,i:q.i,style:q.style,size:q.size,sx:pos[0],sy:pos[1]-109*r.scale,tx,ty,scale:r.scale,d:.41+rand()*.125,dir:r.dir})
  }
  function rocket(i,x,y,s,angle){
    p.save();p.translate(x,y);p.rotate(angle);
    p.drawImage(...shellsArt[i],-23*s,-69*s,46*s,138*s);p.restore()
  }
  function launchPads(){
    for(const r of racks){
      const [x,y]=stepRack(r),s=r.scale,dt=t-slots[r.i],a=r.dir*.082;
      halo(x-8*s,y-1,93*s,'#201535',.64,21*s);
      halo(x,y-4,83*s,'#451032',.97,16*s);
      halo(x,y,79*s,'#ffab40',.36,8*s);
      const ready=ease((dt-.24)/.28);
      if(ready>.01){
        p.save();p.beginPath();p.rect(x-53*s,y-211*s,106*s,140*s);p.clip();
        rocket(r.i,x,y-s*(42+67*ready)+1.4*sin(3*t+r.i),s,a);p.restore()
      }
      const recoil=.047*sin(clip(dt/.22)*PI),ht=111*s*(1-recoil);
      p.drawImage(...stand,x-s*59.4,y-ht,118.8*s,ht);
      if(ready>.01){
        p.save();p.beginPath();p.rect(x-53*s,y-200*s,106*s,103*s);p.clip();
        rocket(r.i,x,y-s*(42+67*ready)+1.4*sin(3*t+r.i),s,a);p.restore()
      }
      if(dt<.66&&!reduced&&!g.eco){
        let s0=dt/.66;
        for(let i=0;i<6;i++)halo(x+s*(13+34*s0)*sin(2.4*i+dt),y-s*(89+(32+5*i)*s0),s*(12+s0*24),'#ffdfce',.38*(1-s0))
      }
      let fire=clip(1-dt/.35);
      if(fire>0){halo(x,y-98*s,57*s,'#ffad19',fire);glint(x,y-95*s,14*s*fire,t)}
    }
  }
  // Project particles from a shell in three dimensions. Long-exposure traces inherit their velocity.
  function bloom(x,y,style,size,silent=false){
    let n=style>=1?53:38;
    n=round(n*(reduced?.26:g.eco===2?.51:g.eco?.78:1));
    const accent=[colors[(shots+4)%7],gold,aqua,rose,'#ffb93d',lilac][style];
    const secondary=['#fff5cd','#ff8336',lime,'#ffb6ff','#fff8ab','#84dcff'][style];
    const s=.78*size,base=(style?107:89)*s,parts=[];
    const d=style?1.38:1.04;
    const spin=rand()*T;
    for(let i=0;i<n;i++){
      const u=i/n,theta=u*T,m=2*u-1,rad=sqrt(1-m*m),a=i*2.39996+spin;
      let vx=cos(a)*rad,vy=sin(a)*rad,vz=m;
      let mod=rand()*.31+.82;
      const lf=rand()*.46+.61;
      if(style===2&&i%3!==0){
        vx=cos(theta)*1.13;vy=sin(theta)*.67;vz=sin(theta)*.81;mod=1
      }else if(style===3&&i%4!==0){
        vx=sin(theta)**3;vy=-(13*cos(theta)-5*cos(2*theta)-2*cos(3*theta)-cos(4*theta))/16;
        vz=.05;mod=1
      }else if(style===4&&i%3!==0){
        let j=floor(u*10),v=u*10-j,b=j*PI/5-PI/2,r=j%2?.46:1.12,q=j%2?1.12:.46;
        vx=mix(cos(b)*r,cos(b+PI/5)*q,v);
        vy=mix(sin(b)*r,sin(b+PI/5)*q,v);mod=1;vz=.06
      }else if(style===5){
        mod=sin(theta*5)*.24+.88
      }
      parts.push({x:vx*base*mod,y:vy*base*mod,z:vz*.18,l:d*lf,f:rand()*T,
        col:i%6===1?'#fff5d5':i%3?accent:secondary,b:rand()*.76+.9});
    }
    bursts.push({x,y,parts,style,at:t,d,accent,size:s});
    if(!silent){

      rattle=max(rattle,style?.9:.34)
    }
  }
  function sparks(s){
    const age=t-s.at;
    if(age<0)return;
    const fade=clip(1-age/s.d);
    const reach=1-exp(-age*3.1),tail=1-exp(-max(0,age-.095-.083*fade)*3.1);
    const fall=age*age*(s.style===3||s.style===4?30:48)*s.size;
    const tailFall=max(0,age-.12)**2*(s.style===3||s.style===4?30:48)*s.size;
    halo(s.x,s.y,159*s.size,s.accent,fade*.33);
    if(age<.21){let v=1-age/.21;halo(s.x,s.y,77*s.size,'#ffffcd',v);glint(s.x,s.y,33*v,.2)}
    for(let i=0;i<s.parts.length;i++){
      const f=s.parts[i];if(f.l<age)continue;
      const z=reach/(1-reach*f.z),b=tail/(1-tail*f.z);
      let xx=s.x+z*f.x,yy=s.y+z*f.y+fall;
      const prevX=s.x+b*f.x,prevY=s.y+b*f.y+tailFall;
      const intensity=clip((1-age/f.l)*2.7)*(.76+.22*cos(f.f+age*18));
      const size=(1+f.z)*f.b;
      p.globalAlpha=intensity*.61;
      line(prevX,prevY,xx,yy,f.col,1.35*size);
      if(!g.eco&&s.style>=2&&age>.23&&i%3!==0){
         let zq=Math.min(1,(age-.23)*3);
         p.globalAlpha=intensity*.92*zq;
         line(xx-cos(f.f)*size*2,yy-sin(f.f)*size*2,xx+cos(f.f)*size*2,yy+sin(f.f)*size*2,s.accent,1.6*size);
         halo(xx,yy,7*size,s.accent,.49)
      }
      if(!g.eco&&i%2===0&&age<.89){
        p.globalAlpha=intensity*.26;
        line(prevX,prevY,xx,yy,f.col,3.8*size);
        halo(xx,yy,7*size,f.col,.72)
      }
      p.globalAlpha=intensity;
      p.fillStyle=i%2?'#ffffce':f.col;p.fillRect(xx-size,yy-size,size*2,size*2);
      if(i%7===1&&cos(f.f+age*18)>.12)glint(xx,yy,4.7*size,age*2);
      if(i%3===0&&age>.27&&!g.eco){
        p.globalAlpha=intensity*.56;
        p.fillStyle=f.col;p.fillRect(xx-6*sin(f.f+age),yy+6+13*age,1.75,2.4)
      }
    }
    p.globalAlpha=1
  }
  function projectShell(o,u){
    const v=.65*u+.35*u*u,q=sin(PI*u);
    return {x:mix(o.sx,o.tx,u)+o.dir*q*(compact?13:29),y:mix(o.sy,o.ty,v),s:o.scale*(1-.89*u)}
  }
  function pyro(){
    for(const q of queue)if(q.at<=t)lift(q);
    queue=queue.filter(q=>q.at>t);
    for(const o of shells){
      const u=clip((t-o.at)/o.d);
      if(u>=1){bloom(o.tx,o.ty,o.style,o.size);o.done=true;continue}
      const pos=projectShell(o,u),prior=projectShell(o,max(0,u-.04));
      const ang=mix(o.dir*.082,Math.atan2(pos.x-prior.x,prior.y-pos.y),ease(u*3));
      let prev=null;
      for(let j=0;j<17;j++){
        let q=u-.024*j;if(q<0)break;
        const s=projectShell(o,q),a=1-j/17;
        const x=s.x-30*s.s*sin(ang),y=s.y+30*s.s*cos(ang);
        if(prev){
          p.globalAlpha=a*.68;
          line(x,y,prev.x,prev.y,'#ff962d',a*6*s.s+.85);line(x,y,prev.x,prev.y,'#fffdc0',a*1.6+.7);
          let dx=sin(q*459+t*58)*12;
          p.fillStyle='#ffde8a';p.fillRect(x+dx,y+sin(j*3)*8,2,2);
          p.globalAlpha=1
        }
        prev={x,y}
      }
      halo(pos.x,pos.y+24*pos.s,36*pos.s,'#ff9b0d',.87);
      if(u<.36){
        // The lower guide slides behind the front lip when rising out of the tube.
        p.save();p.beginPath();p.rect(0,0,w,o.sy+12*o.scale);p.clip();
        rocket(o.i,pos.x,pos.y,pos.s,ang);p.restore()
      }else rocket(o.i,pos.x,pos.y,pos.s,ang)
    }
    shells=shells.filter(o=>!o.done);
    bursts=bursts.filter(s=>t-s.at<s.d*1.08).slice(-9);
    p.save();p.globalCompositeOperation='lighter';p.lineCap='round';
    for(let s of bursts)sparks(s);
    p.restore()
  }
  function brass(){
    // Damped key travel. A press near the edge tips the moving cap around that contact point.
    let dt=t-last;
    const down=dt<.24?(.88*cos(dt*39)+.32*sin(dt*39))*exp(-dt*17):0;
    const push=(reduced?.4:1)*down;
    const py=-42+push*34+(reduced?0:cos(t*3.4)*1.5);
    const offsetX=pan*3.5+lean*push*4.2;
    const rimColor=stage>=4?'#ffde5c':stage===3?'#ff82df':stage===2?'#50f4ff':'#ffb027';
    p.save();p.translate(cx+pan*6,by+tilt*2);p.scale(K,K);
    halo(0,125,281,'#341541',.79,98);
    halo(-14,148,280,'#3f154d',.96,64);
    halo(0,170,132,'#1c102d',.85,13);
    for(const dir of [-1,1]){
      halo(125*dir,97,96,'#48122f',.68,49);
      halo(112*dir,148,78,'#ffb84e',.27+speed*.25,16)
    }
    halo(0,156,214,'#260936',.94,40);
    halo(0,168,173,'#390747',.93,22);
    halo(0,158,142,'#ff9928',.53+speed*.19,27);
    if(!reduced){
      for(const q of rings){
        let u=(t-q)/.45;
        if(u>1)continue;
        p.globalAlpha=(1-u)**2*.81;
        oval(0,48,178+91*u,123+33*u,null,'#fff6a9',3.3-u*3)
      }
      p.globalAlpha=1;rings=rings.filter(q=>t-q<.45).slice(-4)
    }
    p.drawImage(rim,-202,-200,404,400);
    for(let i=0;i<36;i++){
      const a=lamps[i],dis=min(i,36-i);
      let hit=(i+36-(points*3%36))%36;
      const val=points?max(clip((speed*19-dis+1.6)*.92),clip(.95-hit*.25)*clip(1-dt*1.9)):max(.1,.45+.54*cos(i*.52-t*3.8));
      if(val<.08)continue;
      p.globalAlpha=val;
      halo(a.x,a.y,19,rimColor,.86);
      oval(a.x,a.y,5.25,4.45,rimColor);
      oval(a.x-.6,a.y-1,3.7,2.8,'#ffffc7');
      if(!g.eco&&val>.95&&i%4===0)glint(a.x,a.y,6+sin(t*12+i)*2,.35)
    }
    p.globalAlpha=1;
    // Fifteen individual lamps in the front of the housing count down the seconds.
    for(let i=0;i<15;i++){
      const a=(i-7)*.146;
      let x=177.2*sin(a),y=176.5*U*cos(a)+21;
      p.save();p.translate(x,y);p.rotate(-.63*a);p.scale(cos(a*.75),1);
      const heat=clip(left-i);
      if(heat<1){p.globalAlpha=1-heat;oval(0,0,4.2,4.2,'#580d12');oval(-.74,-1.7,1.55,.7,'#f8b25a84')}
      if(heat>0){
        p.globalAlpha=heat;
        let lastFew=left<=3;
        halo(0,0,11,lastFew?'#ff3e1a':'#ffc828',lastFew?.94:.49);
        oval(0,0,2.7,2.7,lastFew?'#ff6337':'#fff79f');
        if(lastFew)glint(0,0,6+sin(t*12)*3,.17,'#ffffb3')
      }
      p.restore()
    }
    // Keep the foot of the piston inside the fixed collar.
    p.save();p.beginPath();p.moveTo(-155,-189);p.lineTo(155,-189);p.lineTo(155,-5);
    p.ellipse(0,-5,152,106,0,0,PI);p.closePath();p.clip();
    p.translate(offsetX*.55,py);
    p.transform(1,push*lean*.036+pan*.011,0,1+push*skew*.032,0,0);
    p.drawImage(barrel,-150,-153,300,306);
    p.restore();
    p.save();p.translate(offsetX*.55,py);
    p.transform(1,push*lean*.036+pan*.011,0,1+push*skew*.032,0,0);
    p.drawImage(cap,-150,-116,300,232);
    p.save();p.beginPath();p.ellipse(0,0,142,99,0,0,T);p.clip();
    p.globalCompositeOperation='screen';
    // Specular sweep across polished glass; local reflections follow each aerial shell.
    const u=reduced?255:((t%4.5)/1.52)*465-219;
    if(u<254){
      let x=u+pan*28;
      p.fillStyle=grad(x-40,-10,x+34,23,['#fffee100','#fffad019','#fff8c340','#fffad019','#ffffff00']);
      p.fillRect(-149,-109,298,218)
    }
    if(speed>.08)halo(0,9,175,rimColor,speed*.2,159);
    if(dt<.15)halo(lean*65,skew*50,157,'#fff364',.4*clip(1-dt/.15),103);
    for(let b of bursts.slice(-3)){
      const a=1-(t-b.at)/b.d;
      if(a>0)halo(clip((b.x-cx)/cx,-1,1)*145,-47,105,b.accent,.7*a*a,71)
    }
    p.restore();
    glint(-4,-79,10+5*sin(t*4.6),.2+t*.5);
    glint(88,-29,7*max(0,cos(t*5)),.53);
    if(dt<.33)glint(2,-12,16*(1-dt/.33),t*4);
    p.restore();p.restore()
  }
  function confetti(num=8,abundant=false){
    const count=reduced?1:g.eco?ceil(num*.54):num;
    for(let j=0;j<count;j++){
      const a=rand()*T,dir=sin(a),z=cos(a),v=(abundant?225:113)+rand()*195;
      chaff.push({x:cx+K*dir*(abundant?145:131),y:by+K*(z*80-44),z,
        vx:dir*v,vy:z*74-144-rand()*(abundant?255:94),vz:(rand()-.5)*.66,
        color:colors[floor(rand()*colors.length)],a,life:.46+rand()*(abundant?.92:.36),
        size:K*(abundant?4.7+rand()*5.1:2.4+rand()*3.2),at:t,curl:abundant&&j%3===1})
    }
    chaff=chaff.slice(-137)
  }
  function drawPaper(front){
    for(let f of chaff){
      const a=t-f.at,u=a/f.life;
      if(u>1||(f.z+f.vz*a>0)!==front)continue;
      const z=1/(1-f.vz*a),d=(1-exp(-a*1.64))*.61;
      const x=f.x+z*d*f.vx,y=f.y+z*(f.vy*a+270*a*a),s=f.size*z*(1-.35*u);
      p.globalAlpha=clip((1-u)*3.1);
      if(f.curl){
        p.save();p.translate(x,y);p.rotate(f.a+5*a);p.scale(1,.74);
        p.beginPath();p.moveTo(-s,0);p.bezierCurveTo(-s*.88,-s*1.5,.9*s,s*1.4,s,0);
        p.strokeStyle=f.color;p.lineWidth=s*.62;p.stroke();
        p.strokeStyle='#ffffb7';p.lineWidth=s*.12;p.stroke();p.restore()
      }else{
        glint(x,y,s*(.77+.52*sin(a*22+f.a)),f.a+a*5,f.color);
        if(u<.35&&!g.eco)halo(x,y,s*2.5,f.color,.48)
      }
    }
    p.globalAlpha=1
  }
  function foreground(){
    for(let i of [-1,1]){
      const x=cx+i*(cx+17)+pan*19,y=h+19+tilt*7;
      const s=143;
      p.save();p.translate(x,y);p.scale(-i,1);
      p.rotate(.075+.017*sin(t*1.7+i));
      p.drawImage(...holly,0,-s*.85,s,s*.85);
      glint(s*.46,-s*.275,5+3*sin(t*3+i),.32);p.restore()
    }
    snow(true)
  }
  // Autonomous showcase. The clicker clock, audio engine and user scores never run here.
  let strike=0,nextPress=.18;
  function showPress(){
    const n=strike++;
    last=t;points=1+n;
    lean=sin(n*2.7)*.8+g.x*.25;skew=.45*cos(n*2.2);
    speed=.47+.4*sin(1.37*n);stage=1+(floor(n/2)%4);
    if(!(n%2))rings.push(t);
    confetti(n%3===0?17:8,n%3===0);
    const i=n%2,style=[1,2,3,1,4,2,1,5][n%8];
    const x=(i?313:104)+sin(n*4.6)*27;
    launch(i,style,.01,1.02,[x,74+sin(n*2.6)*19]);
    if(n%4===2)launch(1-i,style,.125,.88,[420-x,84]);
    nextPress=t+[.55,.59,.79,.51][n%4];shots++
  }
  function draw(dt){
    t+=dt;
    if(!points&&strike===0){
      bloom(296,68,1,.95,true);
      bursts[bursts.length-1].at-=.26;
      points=1
    }
    if(t>=nextPress)showPress();
    pan=mix(pan,g.x*.93+sin(t*.72)*.32,1-exp(-dt*5.7));
    tilt=mix(tilt,g.y*.55+.21*sin(t*.97),1-exp(-dt*5.7));
    speed+=min(1,dt*4)*(.26-speed);
    rattle*=exp(-dt*8);
    const zoom=1+.026*rattle+.006*sin(t*3);
    p=c;p.save();p.translate(cx,by);p.scale(zoom,zoom);p.translate(-cx,-by);
    ground();snow(false);launchPads();pyro();drawPaper(false);
    brass();drawPaper(true);chaff=chaff.filter(q=>t-q.at<q.life);
    foreground();p.restore()
  }
  return {draw}
}

function vatPreview(g){
 const {w,h,c}=g,mid=w/2,compact=w<600,U=1.006,feet=356;
 const {abs,sin,cos,min,max,sqrt,PI,exp,atan2,hypot}=Math,TAU=PI*2;
 const clamp=(n,lo=0,hi=1)=>max(lo,min(hi,n)),smooth=(n)=>clamp(n)**2*(3-2*clamp(n)),mix=(a,b,u)=>a+(b-a)*u;
 const sheet=id=>document.getElementById(id);
 const faces=sheet('heads'),parts=sheet('puppet'),detail=sheet('greens'),trees=sheet('scenery'),grove=sheet('grove');
 const reduced=false;
 let seed=526,rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 let t=0,lane=3,basket=3,progress=0;
 let catchT=10,missT=10,jumpT=10,levT=10,comboT=10,goldT=10,turnT=10,blinkAt=1.99,hasGold=false;
 let sparks=[],rings=[],viewport=0;
 const poses={side:{x:1,v:0},lift:{x:1,v:0},body:{x:1,v:0},turn:{x:1,v:0},tail:{x:1,v:0}};
 function spring(s,target,k,dt,z=.84){
   const n=max(1,Math.ceil(dt*160)),d=dt/n;
   for(let j=0;j<n;j++){s.v+=((target-s.x)*k*k-2*k*z*s.v)*d;s.x+=s.v*d}
   return s.x
 }
 function bounds(img,col,row,cols,rows,margin=1){
    const sw=img.naturalWidth/cols,sh=img.naturalHeight/rows;
    return [img,col*sw+margin,row*sh+margin,sw-margin*2,sh-margin*2]
 }
 const face=Array.from({length:6},(_,i)=>bounds(faces,i%3,Math.floor(i/3),3,2,3));
 const torso=[parts,8,45,497,447],arm=[parts,549,117,450,277],paw=[parts,1108,119,341,258],foot=[parts,51,639,397,275],tail=[parts,588,519,354,492],pail=[parts,1040,599,484,390];
 const pine=bounds(trees,0,0,2,2,4),cabin=bounds(trees,1,0,2,2,4),lantern=bounds(trees,0,1,2,2,6),bough=bounds(detail,0,0,2,2,3),gifts=bounds(detail,1,0,2,2,3),orange=bounds(detail,0,1,2,2,4),gold=bounds(detail,1,1,2,2,4);
 function show(a,x,y,W,H,rot=0,side=1,pivot=.5){
   c.save();c.translate(x,y);if(rot)c.rotate(rot);if(side===-1)c.scale(-1,1);
   c.drawImage(...a,-W*.5,-H*pivot,W,H);c.restore();
 }
 function ellipse(x,y,rx,ry,col){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=col;c.fill()}
 function soft(x,y,rx,ry,col){c.save();c.translate(x,y);c.scale(1,ry/rx);const k=c.createRadialGradient(0,0,0,0,0,rx);k.addColorStop(0,col);k.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=k;c.fillRect(-rx,-rx,rx*2,rx*2);c.restore()}
 function glint(x,y,r,angle,col='#fff6bd'){
   c.save();c.translate(x,y);c.rotate(angle);c.fillStyle=col;c.beginPath();c.moveTo(0,-r);
   for(let i=0;i<4;i++){c.quadraticCurveTo(.075*r,-.075*r,r,0);c.rotate(PI/2)}
   c.fill();c.restore()
 }
 function bead(x,y,r,color){soft(x,y,r*3.1,r*3.1,color+'aa');ellipse(x,y,r,r,color);ellipse(x-r*.13,y-r*.25,r*.49,r*.52,'#fffce2')}
 function flash(x,y,kind,amount,mag=1){
   if(reduced)amount=Math.ceil(amount*.27);
   for(let j=0;j<amount;j++){
     let a=j*TAU/amount+rand()*.45,v=(55+rand()*172)*mag;
     let palette=kind===0?['#deefff','#fff','#b7edff']:kind===1?['#fff7b6','#ffc455','#ffd582','#ff9943']:kind===2?['#ffb732','#ff7517','#ffe785']:['#ffe995','#54eae4','#fff4ba','#ff8567'];
     sparks.push({x,y,vx:cos(a)*v,vy:sin(a)*v*.72-(kind===2?123:62)*mag,depth:rand()-.5,t:0,kind,sz:(1.6+rand()*4.8)*U,d:.34+rand()*.49,clr:palette[Math.floor(rand()*palette.length)]})
   }
 }
 function updateParticles(dt){
    for(const p of sparks){
       p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*(p.kind===2?590:290);p.vx*=exp(-dt*1.35);
       let u=p.t/p.d;if(u>=1)continue;
       let s=p.sz*(1+u*p.depth)*(1-u*u);
       c.globalAlpha=clamp(2.5-u*2.5);
       if(p.kind===1||p.kind===3)glint(p.x,p.y,s*1.8,p.depth*7+u*5,p.clr);
       else ellipse(p.x,p.y,s,s*.8,p.clr)
    }
    c.globalAlpha=1;sparks=sparks.filter(p=>p.t<p.d).slice(-180)
 }
 const lanes=[0,1,2,3].map(i=>{
    const sign=i%2?1:-1;
    return {sign,x:mid+sign*((i<2?156:145)*U-27),y:feet-(i<2?255:114)*U}
 });
 const things=[],sequence=[2,1,3,0,3,2,1,2];
 let count=0,end=.74;
 function schedule(){
    const i=count++,path=sequence[i%sequence.length];
    const deadline=end;end+=i%4===1?1.14:.94;
    things.push({lane:path,big:i%4===1,deadline,start:deadline-(path<2?.92:1.32),done:false,targeted:false})
 }
 for(let i=0;i<4;i++)schedule();
 const layers=[];
 for(let i=0;i<146;i++)layers.push({x:rand(),y:rand(),q:.08+rand()*.95,u:rand()*TAU});
 const layer=document.createElement('canvas');layer.width=(w+60)*1.6;layer.height=(h+36)*1.6;
 const ctx=layer.getContext('2d');ctx.scale(1.6,1.6);backdrop(ctx,grove,w+60,h+36);
 const shade=ctx.createLinearGradient(0,0,0,h);shade.addColorStop(0,'#00224920');shade.addColorStop(.63,'#001a381f');shade.addColorStop(1,'#89befb30');ctx.fillStyle=shade;ctx.fillRect(0,0,w+60,h+36);
 function snowfall(front){
   for(let i=0;i<layers.length;i+=g.eco===2?3:g.eco?2:1){let p=layers[i];
      if(front!==(p.q>.77))continue;
      const z=p.q,x=((p.x*(w+150)+cos(p.u+t*.8)*16*z+19*z*t)%(w+150))-75+viewport*z*23;
      const y=(p.y*(h+66)+t*(15+35*z*z))%(h+66)-32;
      const sz=z*(front?2.45:1.75);
      c.globalAlpha=(front?.47:.79)*(.74+.22*sin(t*3+p.u));
      if(z>.993)soft(x,y,9,9,'#f2fcffbc');else ellipse(x,y,sz,sz,'#f1ffff')
   }
   c.globalAlpha=1;
 }
 // Cache translucent northern-light ribbons. Stagger the facets and tint individual rays.
 const curtains=[0,1].map(n=>{
    const aur=document.createElement('canvas'),sw=w+168;aur.width=sw;aur.height=206;
    const a=aur.getContext('2d');
    for(let i=0;i<sw;i+=2){
        let u=i/sw,low=117+30*sin(u*6.283+n*2.7)+sin(u*14+n*3)*11+sin(u*21)*3;
        let hgt=74+28*cos(u*16+n)+8*rand(),g=a.createLinearGradient(0,low-hgt,0,low+15);
        let col=n?'#45cfff':'#3affb0';
        g.addColorStop(0,col+'00');g.addColorStop(.64,col+'29');g.addColorStop(.84,col+'68');g.addColorStop(.92,'#abffe827');g.addColorStop(1,col+'00');
        a.globalAlpha=(.36+.2*rand())*(.62+sin(u*10.6+n*4)*.32);a.fillStyle=g;
        a.fillRect(i,low-hgt,2,hgt+17);
    }
    return aur
 });
 function heavens(){
   c.save();c.drawImage(layer,-30+viewport*4,-18+sin(t*.7)*1.4,w+60,h+36);
   let amp=compact?.6:1;
   // Distant animated shafts of auroral light.
   c.globalCompositeOperation='screen';
   for(let j=0;j<(g.eco?1:2);j++)c.drawImage(curtains[j],-84+sin(t*.34+j*2)*77,-27+cos(t*.32+j*2)*17);
   for(let i=0;i<22;i++){
     const x=mid+viewport*7+sin(i*987.1)*mid*.82,y=14+((i*33.8)%113);
     glint(x,y,(2.3+2.1*sin(t*2+i))*U,.14,'#dcfffdb5');
   }
   if(!reduced){let u=t%7/1.26;
    if(u<1){
      let x=mix(w*.2,w*.85,u),y=18+u*82,len=100*amp;
      let l=c.createLinearGradient(x-len,y-18,x,y);l.addColorStop(0,'#98fff900');l.addColorStop(1,'#ebffffcc');
      c.beginPath();c.moveTo(x-len,y-18);c.lineTo(x,y);c.strokeStyle=l;c.lineWidth=1.5;c.stroke();glint(x,y,7,.2)
    }
   }
   c.restore();
   // Multiple planes move at different rates as the basket swings.
   for(const dir of [-1,1]){
     let x=mid+dir*(compact?187:377)+viewport*10;
     let ground=349;
     c.save();c.globalAlpha=.81;
     show(pine,x,ground,compact?148:218,compact?174:262,0,dir,1);
     if(g.eco!==2)show(pine,x-dir*(compact?44:86),ground-14,compact?72:120,compact?103:144,0,-dir,1);
     c.restore();
     let postX=mid+dir*(compact?181:374)+viewport*12;
     show(lantern,postX,ground+54,compact?116:180,compact?119:186,0,dir,1);
     let py=ground+54-(compact?99:156);
     soft(postX,py,42*U,52*U,'#ffbb38a6');soft(postX,ground+54,120,21,'#ffb54477');
     show(gifts,mid+dir*(compact?192:384)+viewport*19,feet-4,compact?63:101,compact?64:98,0,dir,1)
   }
   soft(mid,feet+8,compact?193:310,compact?36:55,'#c7e9ffad');
   for(let i=0;i<18;i++){
     let x=mid+sin(i*39)*mid*.76,y=feet+14+(19*i)%69;
     glint(x,y,max(0,sin(i*3+t*2.35))*3.8,.12,'#fcffffe3')
   }
   snowfall(false)
 }
 function foreground(){
   c.save();
   for(const s of [-1,1]){
      const x=mid+s*(mid+10)+viewport*24,size=compact?153:276;
      show(bough,x-s*size*.18,-size*(compact?.34:.46)+cos(t*1.7+s)*2,size,size*.84,.041*s*sin(t*1.8+s),-s,0);
      
   }
   snowfall(true);
   c.restore()
 }
 function citrusSprite(x,y,r,big,alpha=0){
   const a=big?gold:orange;
   c.save();c.translate(x,y);c.rotate(alpha);
   let d=r*(big?2.57:2.43);
   c.drawImage(...a,-d*(big?.473:.493),-d*(big?.625:.574),d,d);c.restore()
 }
 // Basket, shoulders, head, paws and tail have different inertia. Resolve a reach to the rim in the pose's local frame.
 function limb(x,y,tx,ty,sz){
   const dx=tx-x,dy=ty-y,a=atan2(dy,dx);
   const length=hypot(dx,dy);
   show(arm,(x+tx)*.5,(y+ty)*.5,length+sz*.83,sz*1.14,a);
   
 }
 function puppet(dt){
   const dir=lane%2?1:-1,goal=lane<2?1:0,s=poses;
   const next=things[progress],urgent=next&&next.lane===lane&&next.deadline-t<.26;
   const side=spring(s.side,dir,urgent?36:24,dt,.86),lift=spring(s.lift,goal,urgent?42:26,dt,.83);
   // After a catch, a short anticipatory glance follows the next fruit.
   const focus=next&&next.start<=t&&turnT>.29&&catchT>.47&&missT>.43&&next.deadline-t<1.46;
   const headTarget=focus?lanes[next.lane].sign:dir;
   const body=spring(s.body,dir,18,dt,.77),gaze=spring(s.turn,headTarget,32,dt,.8);
   const wag=spring(s.tail,dir,15,dt,.69),away=1-clamp(abs(side));
   const facing=gaze<0?-1:1,amplitude=reduced?.26:1;
   const arrival=next&&next.lane===lane?clamp(1-(next.deadline-t)*1.8):0;
   let springUp=sin(PI*clamp(jumpT/.233))*25*amplitude;
   let dip=sin(PI*clamp(catchT/.14))*9,cheer=sin(PI*clamp((catchT-.07)/.295))*(hasGold?22:14)*amplitude;
   let liftOff=springUp+cheer,breath=sin(t*3.86)*2.65*amplitude;
   let land=sin(PI*clamp((jumpT-.219)/.127))*6.5*amplitude;
   let crouch=(1-lift)*20+dip+land,lean=-.029*body+body*(1-lift)*.138;
   let baseY=compact?114:105;
   let bx=(145+11*lift)*side,by=-mix(baseY,255,lift)+away*(21+153*lift)-liftOff*.4+dip+1.6*breath;
   let depth=1+away*.19,bang=exp(-catchT*9)*sin(catchT*31);
   let tx=body*(10+3*(1-lift)),ty=-106-liftOff+crouch*.5+breath*.54;
   let hx=tx+gaze*(9+6*(1-lift))+s.body.v*.32,hy=-238+crouch*1.27+breath-liftOff-6*arrival;
   const pitch=.047*gaze+(1-lift)*gaze*.11-.085*arrival*gaze*lift+(focus?(next.lane<2?-.08:.04)*gaze:0);
   const roll=lean*.49+pitch-s.turn.v*.004+bang*.108*body+.016*cos(t*4.9);
   if(t>blinkAt+.097)blinkAt=t+1.6+rand()*2.6;
   let mood=(missT<.43)?5:(catchT<.33)?4:(t>=blinkAt||catchT<.425)?3:(abs(gaze)<.6||turnT<.048)?0:((focus?next.lane<2:lift>.55)?1:2);
   const flip=side<0?-1:1;
   c.save();c.translate(mid,feet);c.scale(U,U);
   soft(tx*.42,4,191,25,'#25518ab9');soft(tx,6,104-liftOff*.7,15,'#14223fa9');
   soft(bx,6,112,12,'#41477d55');
   const aura=clamp(1-goldT/1.3);
   if(aura>0){
     c.save();c.translate(tx,ty-72);c.globalCompositeOperation='screen';c.globalAlpha=aura*.62;
     soft(0,0,320,290,'#ffd342c5');
     c.rotate(t*.7);
     for(let i=0;i<16;i++){
       c.rotate(PI/8);
       const rays=c.createLinearGradient(64,0,274,0);
       rays.addColorStop(0,'#fff0ab8e');rays.addColorStop(1,'#ffb44400');c.fillStyle=rays;
       c.beginPath();c.moveTo(14,0);c.lineTo(299,-24);c.lineTo(299,24);c.closePath();c.fill();
     }
     c.restore()
   }
   // The tail continues to swing after a change of side. The outside heel pushes off first.
   const swish=sin(4.09*t)*.144+.32*bang;
   show(tail,tx-wag*73,ty+76,103,148,(-.34+swish)*wag,wag>0?-1:1,.97);
   for(let sign of [-1,1]){
     let ground=sign*body,fx=sign*(53+liftOff*.51)+tx*.26,fy=-14-liftOff*(1+ground*.29)+sin(t*4)*1.1;
     soft(fx,5,50,9,'#23132a92');
     show(foot,fx,fy,68,42,sign*(liftOff*.016+.055),sign)
   }
   let shoulder=tx+body*83,farX=bx+flip*42*depth,farY=by+29;
   limb(shoulder,ty-16,farX,farY,39);
   show(paw,farX+flip*22,farY+1,45,36,flip*.24,flip);
   show(torso,tx,ty,218-10*abs(body),184+breath*.55-crouch*.54,lean,facing);
   soft(tx+body*6,ty-60,106,38,'#42200e6c');
   // The eyes follow the raised/lowered lane. A forward view bridges left and right profiles.
   c.save();c.translate(hx,hy);c.rotate(roll);c.scale(facing,1);
   const hs=1+.025*sin(PI*clamp(turnT/.23));
   show(face[mood],0,0,250*hs,181*hs);
   if(mood===4){
     glint(106,-4,10+sin(t*34)*3,t*.7,'#ffffdd');
     if(hasGold)glint(-88,-61,14+sin(t*29)*5,t,'#fff99a')
   }
   c.restore();
   let nearX=bx-54*side*depth,nearY=by+55*depth;
   let elbowX=mix(tx-51*side,nearX,.51)+14*side*lift,elbowY=mix(ty,nearY,.48)+21;
   let sx=tx-53*side,sy=ty-9;
   soft((nearX+sx)/2,sy+15,72,36,'#65331658');
   limb(sx,sy,elbowX,elbowY,55);
   limb(elbowX,elbowY,nearX,nearY,50);
   c.save();c.translate(bx,by);c.rotate(clamp(-.0043*s.side.v,-.153,.153)+side*.054*bang+sin(t*4.4)*.009);
   c.scale(depth,depth);
   soft(0,20,115,80,'#ffd56231');
   show(pail,0,0,155,113,0,1,.177);
   if(basket){
     c.save();c.beginPath();c.moveTo(-66,-88);c.lineTo(66,-88);c.lineTo(66,0);
     c.bezierCurveTo(35,21,-40,21,-66,0);c.closePath();c.clip();
     let bounce=bang*12;
     citrusSprite(-31,-bounce*.8,24,false,-.49);
     if(basket>=2)citrusSprite(31,-bounce,25,false,.56);
     if(basket>=3||hasGold)citrusSprite(2,-13-abs(bounce),hasGold?26:24,hasGold,.12);
     c.restore()
   }
   glint(34,46,3+2*sin(t*6),.2,'#fffecc');
   c.restore();
   show(paw,nearX,nearY,55*depth,44*depth,.24*flip,flip);
   c.restore()
 }
 function salute(){
   const age=min(comboT,levT,goldT+.05);
   if(reduced||age>1.5)return;
   c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
   for(let j=0;j<3;j++){
     let u=(age-j*.206)/.98;
     if(u<0||u>1)continue;
     const cx=mid+(j===2?0:(j?1:-1))*(compact?118:204),cy=(compact?77:86)-j*13;
     const palette=['#ffdc82','#6bfaf2','#ff96de'];
     let spread=(compact?53:83)*(1-exp(-4.4*u));
     c.globalAlpha=clamp(1-2*u);
     soft(cx,cy,81,69,'#ffb7329b');
     c.globalAlpha=clamp(1-u**1.4);
     for(let q=0;q<28;q++){
       let angle=q*TAU/28,mag=spread*(.79+.21*sin(q*37)),x=mag*cos(angle),y=mag*sin(angle),v=u*u*45;
       c.beginPath();c.moveTo(cx+x*.77,cy+y*.77+v*.85);c.lineTo(cx+x,cy+y+v);
       c.strokeStyle=q%2?palette[j]:'#ffdf9a';c.lineWidth=(1-u)*2+.2;c.stroke();
       if(q%3===0)glint(cx+x,cy+y+v,1.8+1.6*sin(q+u*24),angle,'#fff6b8')
     }
   }
   c.restore()
 }
 function afterEffects(){
   for(const p of rings){
     let u=(t-p.at)/.58;
     if(u>=1)continue;
     let r=(12+(p.big?110:74)*(1-(1-u)**3))*U;
     c.save();c.globalAlpha=(1-u)**2*.9;c.beginPath();c.ellipse(p.x,p.y,r,r*(p.big?.96:.61),0,0,TAU);c.strokeStyle='#fff7bd';c.lineWidth=4*(1-u)+.5;c.stroke();
     soft(p.x,p.y,r*1.33,r,'#ffd54986');c.restore()
   }rings=rings.filter(p=>t-p.at<.58);
   c.globalAlpha=1
 }
 // A close camera lets the basket clear the edge when Vat turns. Use the same articulated puppet as the game.
 function draw(dt){
   t+=dt;catchT+=dt;missT+=dt;jumpT+=dt;levT+=dt;comboT+=dt;goldT+=dt;turnT+=dt;
   for(let f of things){
     if(t>=f.deadline-.46&&!f.targeted){
       f.targeted=true;
       if(f.lane!==lane){jumpT=0;turnT=0;lane=f.lane;flash(mid,feet-4,0,9,.9)}
     }
     if(!f.done&&t>=f.deadline){
       f.done=true;basket++;hasGold=f.big;catchT=t-f.deadline;
       if(f.big)goldT=catchT;
       const a=lanes[f.lane];
       flash(a.x,a.y,1,f.big?31:17,U*(f.big?1.05:.79));
       rings.push({x:a.x,y:a.y,at:t,big:f.big})
     }
   }
   if(things[0].done){things.shift();schedule()}
   viewport=mix(viewport,(lane%2?1:-1)*.52+g.x*.76,1-exp(-dt*6.2));
   c.save();
   heavens();salute();
   const lean=poses.body.x;
   const amp=1+.026*exp(-goldT*3.1)*sin(PI*clamp(goldT/.6))+.01*sin(t*1.6);
   c.translate(mid-lean*27+g.x*4,feet+g.y*3);c.scale(amp,amp);c.translate(-mid,-feet);
   puppet(dt);c.restore();
   for(let f of things){
      if(f.start>t||f.done)continue;
      let a=lanes[f.lane],u=clamp((t-f.start)/(f.deadline-f.start));
      const radius=(f.big?35:27)*(.72+.28*u);
      const x=a.x+a.sign*((1-u)*27-33*sin(PI*u))+g.x*3;
      const y=mix(-46,a.y-7,u*(.44+u*.56));
      if(f.big){
        soft(x,y,78,78,'#ffb521bd');
        for(let i=0;i<7;i++){
          let q=i*TAU/7+t*1.7;
          glint(x+cos(q)*radius*1.33,y+sin(q)*radius*1.33,4+2*sin(t*6+i),q,'#fff6b3')
        }
      }
      for(let j=0;j<4;j++)glint(x+sin(j*3+t*4)*(j+1)*5,y-radius-(j*14),4.2-j*.88,u*4,f.big?'#ffe786':'#fffbc9');
      citrusSprite(x,y,radius,f.big,f.big?.25*sin(t*8):a.sign*(u*5-4.9));
   }
   afterEffects();updateParticles(dt);
   foreground()
 }
 return {draw}
}

function sledPreview(g){
  const c=g.c,W=g.w,H=g.h,X=W/2,L=147,Y=334,scale=1.09;
  const mountains=document.getElementById('alps'),atlas=document.getElementById('scenery'),props=document.getElementById('obj');
  const pi=Math.PI,tau=2*pi,{sin,cos,abs,min,max,exp,round}=Math, clamp=(x,a=0,b=1)=>max(a,min(b,x));
  let p=c,seed=1093,eco=g.eco||0,light=false;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const grad=(y,h,...colors)=>{let l=p.createLinearGradient(0,y,0,y+h);colors.forEach((f,i)=>l.addColorStop(i/(colors.length-1),f));return l};
  function dot(x,y,r,f,ry=r){p.fillStyle=f;p.beginPath();p.ellipse(x,y,r,ry,0,0,tau);p.fill()}
  function line(a,b,x,y,w,f){p.beginPath();p.moveTo(a,b);p.lineTo(x,y);p.lineWidth=w;p.strokeStyle=f;p.stroke()}
  function poly(a,f,s,w=1){
    p.beginPath();p.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)p.lineTo(a[i],a[i+1]);
    if(f){p.fillStyle=f;p.closePath();p.fill()}if(s){p.strokeStyle=s;p.lineWidth=w;p.stroke()}
  }

  const surface=(w,h)=>typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):Object.assign(document.createElement('canvas'),{width:w,height:h});
  
  function bake(w,h,draw,o=w/2,v=h,d=1.5){
    const from=p,el=surface(round(w*d),round(h*d));p=el.getContext('2d',{willReadFrequently:true});
    p.scale(el.width/w,el.height/h);p.translate(o,v);p.lineJoin='round';p.lineCap='round';draw();p=from;
    // Small copies keep distant props from sampling full-size textures every frame.
    let lo;
    return (x,y,s=1,sy=s)=>{
      if(eco&&s<.39&&sy<.39&&el.width>88){
        if(!lo){
          lo=surface(Math.ceil(el.width*.34),Math.ceil(el.height*.34));
          lo.getContext('2d',{willReadFrequently:true}).drawImage(el,0,0,lo.width,lo.height)
        }
        p.drawImage(lo,x-o*s,y-v*sy,w*s,h*sy)
      }else p.drawImage(el,x-o*s,y-v*sy,w*s,h*sy)
    };
  }
  function shine(color){
    return bake(128,128,()=>{let a=p.createRadialGradient(0,0,0,0,0,64);a.addColorStop(0,color+'ff');a.addColorStop(.24,color+'88');a.addColorStop(.6,color+'30');a.addColorStop(1,color+'00');p.fillStyle=a;p.fillRect(-64,-64,128,128)},64,64,1)
  }
  const fire=shine('#ffb220'),warm=shine('#ffedac'),red=shine('#ff4128'),ice=shine('#eeffff'),shade=shine('#33579f');
  function sparkle(x,y,r,clr){
    const d=r*.155;poly([x-r,y,x-d,y-d,x,y-r,x+d,y-d,x+r,y,x+d,y+d,x,y+r,x-d,y+d],clr)
  }
  function tile(image,i,sx,sy,sw,sh,width,height){
    const bw=image.naturalWidth/2,bh=image.naturalHeight/2;
    const x=(i%2+sx)*bw,y=(Math.floor(i/2)+sy)*bh,w=sw*bw,h=sh*bh;
    return bake(width,height,()=>p.drawImage(image,x,y,w,h,-width/2,-height,width,height),width/2,height,1.35)
  }
  const player=tile(props,2,.035,.005,.84,.99,126,150);
  const holidayTree=tile(props,3,.023,.012,.955,.963,233,269);
  const fir=atlas?tile(atlas,0,.116,.01,.786,.98,230,287):holidayTree;
  const hut=atlas?tile(atlas,1,.004,.006,.992,.977,371,355):holidayTree;
  const lantern=atlas?tile(atlas,2,.37,.005,.27,.99,54,201):holidayTree;
  const fence=atlas?tile(atlas,3,.005,.19,.98,.665,134,86):holidayTree;
  const crystal=bake(222,60,()=>{
    for(let i=0;i<1000;i++){
      const x=rand()*222,y=rand()*60;
      p.fillStyle=i%3?'#ffffff65':'#486bac2f';p.fillRect(x,y,rand()*1.7+.3,.3+rand());
    }
  },0,0,1.5);
  seed=1093;
  const gift=tile(document.getElementById('greens'),1,.005,.015,.99,.942,126,116);
  const starGold=bake(180,180,()=>{
    fire(0,0,1.38);warm(0,0,.9);
    const v=Array.from({length:10},(_,i)=>{let a=tau*i/10,r=i%2?19:37;return [sin(a)*r,-cos(a)*r]});
    for(let k=4;k>=0;k-=2)poly(v.flatMap(([x,y])=>[x,y+k]),'#faaf13',k?'#be5303':'#fff3b7',5);
    for(let i=0;i<10;i++){
      const b=v[i],d=v[(i+1)%10],l=p.createLinearGradient(0,0,(b[0]+d[0])*.48,(b[1]+d[1])*.48);
      l.addColorStop(0,i%2?'#ffcd42':'#fff6b8');l.addColorStop(.62,['#ff9907','#fffaaf','#ffcc1e','#fff590','#d46a00','#ffe953','#c26000','#ffb10c','#fffed4','#ffcb28'][i]);
      l.addColorStop(1,i%2?'#fff086':'#e27d00');
      poly([0,0,...b,...d],l,l,.7)
    }
    sparkle(-11,-15,11,'#ffffff');dot(1,-2,2,'#fff');
  },90,90);

  const mw=693,mh=mw*.4,panorama=bake(mw,mh,()=>p.drawImage(mountains,0,0,mw,mh),0,0,1.12);
  // One continuous run around a periodic road, including the camera tangent and the snow trails.
  const length=12,step=1.5,amp=tau/length,decor=[],waves=[],speed=1.94;
  const lanes=[1,0,0,-1,0,1,1,0],fences=[[-1,0],[1],[],[0],[-1],[0],[],[-1,1]];
  function scene(d,l,kind,size=1){
    for(let i=-1;i<=1;i++)decor.push({d:d+i*length,l,kind,size});
  }
  for(const sign of [-1,1]){
    for(let i=0;i<20;i++){
      const home=i%5===1;
      scene(.6*i+rand()*.21,sign*((home?4.3:3.72)+rand()*1.7),home?'hut':'forest',.87+rand()*.37)
    }
    for(let i=0;i<12;i++){
      const d=i+rand()*.19;
      scene(d,sign*(2.33+rand()*.27),i%3===0?'decorated':'fir',.99+rand()*.36);
    }
    for(let i=0;i<8;i++){
      const d=.025+i*1.50;
      scene(d,sign*1.77,'lamp',1.14);
      if((i+(sign===1?1:0))%2===0)scene(d-.28,sign*1.85,'gift',.73+rand()*.13);
    }
  }
  decor.sort((a,b)=>b.d-a.d);
  for(let i=0;i<16;i++)waves.push({d:i*step,dir:lanes[i%8],danger:fences[i%8],jump:i%4===2});
  const powder=Array.from({length:78},()=>[rand(),rand()*2-1,rand()]);
  const motes=Array.from({length:89},()=>[rand(),rand(),rand(),rand()]);
  const flecks=Array.from({length:91},()=>[rand(),rand(),rand()]);
  const pathX=z=>1.23*sin(amp*z-.46)+.34*sin(amp*2*z-1.6);
  const slopeX=z=>amp*(1.23*cos(amp*z-.46)+.68*cos(amp*2*z-1.6));
  const pathY=z=>18*sin(amp*z+2.7)+7*sin(amp*2*z+1.6);
  const slopeY=z=>amp*(18*cos(amp*z+2.7)+14*cos(amp*2*z+1.6));
  const rider=z=>{
    const f=z/step,n=Math.floor(f),u=clamp((f-n-.064)*1.23);
    const from=lanes[(n+8)%8],to=lanes[(n+9)%8];
    return {x:from+(to-from)*u*u*(3-2*u),turn:(to-from)*4*u*(1-u)}
  };
  const jumps=[2.19,8.19,14.19,20.19];
  let t=0,parX=0,parY=0,dust=[],rings=[],previous=0;
  function burst(px,py,n,power,snow){
    for(let i=0;i<n;i++){
      let a=rand()*tau,v=power*(90+rand()*240);
      dust.push({x:px,y:py,vx:cos(a)*v,vy:sin(a)*v-90,t:0,life:.27+rand()*.41,r:1.9+rand()*4,snow})
    }
  }

  function draw(dt){
    eco=g.eco||0;light=eco===2;
    dt=clamp(dt||0,0,.19);
    const ease=1-exp(-8*dt);
    parX+=((g.x||0)-parX)*ease;parY+=((g.y||0)-parY)*ease;
    t+=dt;
    const run=t*speed+length-1.11,dist=run%length,cx=pathX(dist),cy=pathY(dist),dx=slopeX(dist),dy=slopeY(dist);
    const bend=-amp*amp*(1.23*sin(amp*dist-.46)+1.36*sin(amp*2*dist-1.6));
    const {x:a,turn}=rider(dist),follow=rider(dist-.11).x;
    const jumpTime=(dist+6-2.19)%6,fly=clamp(jumpTime/1.49);
    const air=4*fly*(1-fly),curl=jumpTime>1.49?0:(dist<6?1:-1)*sin(fly*tau)*.21;
    const rise=jumpTime>=5.48?clamp((jumpTime-5.48)/.52)**1.43:1-fly;
    const impact=sin(pi*clamp((jumpTime-1.49)/.48))*(1-clamp((jumpTime-1.49)/.48));
    const far=107+2*sin(amp*dist*3)-dy*.42+air*6+parY*6;
    const shock=1.3*impact;
    const bank=light?0:clamp(-bend*.073-turn*.049+parX*.028,-.109,.109);
    const perspective=.91,offset=follow*.355+parX*.093;
    function project(d){
      const z=d-dist,r=1/(1+perspective*z),x=X+(pathX(d)-cx-dx*z-offset)*L*r;
      const hill=(pathY(d)-cy-dy*z)*r;
      return {x,y:far+(Y-far)*r-hill,r,span:L*r}
    }
    const px=X+(a-offset)*L,py=Y-65*air-21*rise+5*impact+.8*sin(run*14)+3.6;
    if(previous&&Math.floor((run-3.68)/6)>Math.floor((previous-3.68)/6)){
      burst(px,Y-13,light?12:26,1.29,true);
    }
    if(previous&&Math.floor((run+.087)/step)>Math.floor((previous+.087)/step)){
      const rx=px+turn*12,ry=py-98;
      rings.push({x:rx,y:ry,t:0});
      burst(rx,ry,light?10:17,1.01,false);
    }
    previous=run;
    p=c;p.save();p.imageSmoothingQuality='low';p.lineJoin='round';p.lineCap='round';
    p.translate(X+shock,Y+impact*5);p.rotate(bank);p.translate(-X,-Y);
    const horizon=far+dy/perspective;
    const ground='#142848';
    p.fillStyle=ground;p.fillRect(-80,-80,W+160,H+160);
    const my=-25+clamp((horizon-108)*.24,-6,6);
    p.save();p.translate(X,Y);p.rotate(-bank*.87);p.translate(-X,-Y);
    panorama(X-mw/2-dx*36-follow*8+parX*14,my);
    const blend=112;
    p.fillStyle=grad(blend,113,'#b1ceff00','#a1bfe6dc','#94b5df');
    p.fillRect(-75,blend,W+150,114);
    p.fillStyle=grad(blend+113,H-blend-113,'#94b5df','#d9efff','#779dca');p.fillRect(-75,blend+113,W+150,H);p.restore();
    // Project the whole piste, including the two shoulder banks, on the same road mesh.
    const track=[];
    for(let z=-.39;z<(light?7:10);z+=(eco?.167:.12)+max(z,0)*(eco?.26:.17))track.push(project(dist+z));
    function road(a,b,f){
      p.beginPath();for(let q of track)p.lineTo(q.x+q.span*a,q.y);
      for(let i=track.length-1;i>=0;i--){let q=track[i];p.lineTo(q.x+q.span*b,q.y)}
      p.closePath();p.fillStyle=f;p.fill()
    }
    road(-1.68,1.68,grad(horizon,H-horizon,'#bed2f4','#eefaff','#caeafa','#e4f6ff','#aba8e2'));
    for(let sign of [-1,1]){
      road(sign*1.44,sign*1.65,'#6fa4d59c');road(sign*1.52,sign*1.68,'#f8fdff');
      if(!light){road(sign*1.59,sign*1.7,'#c8dcfb');road(sign*1.485,sign*1.52,'#5079b787')}
      road(sign*.47,sign*.515,'#6399d55c');road(sign*.48,sign*.50,'#ffffffdb');
    }
    for(let lane=-1;lane<=1;lane++)for(let side of [-.22,.22]){
      if(eco)road(lane+side-.018,lane+side+.018,'#5d85ba37');
      else {road(lane+side-.028,lane+side+.028,'#70a4cc2a');road(lane+side-.011,lane+side+.014,'#5192c22b');road(lane+side+.016,lane+side+.024,'#ffffffad')}
    }
    for(let z=Math.floor(dist*4)*.25-.25;z<=dist+2;z+=.25){
      let q=project(z),v=project(z+.25),h=q.y-v.y;
      if(h>0&&!eco){crystal(v.x-1.42*v.span,v.y,v.span*.0128,h/60)}
    }
    for(let fi=0;fi<flecks.length;fi+=(light?6:eco?3:1)){let f=flecks[fi];
      let z=(f[0]*3+90-dist)%3-.28,a=(f[1]-.5)*5.8;
      const q=project(dist+z),v=project(dist+z+.033*f[2]);
      line(q.x+q.span*a,q.y,v.x+v.span*a,v.y,(.4+f[2])*q.r,'#ffffffc0')
    }
    for(let z=Math.floor(dist*4)*.25;z<=dist+(eco?3:6);z+=.25){
      let q=project(z),v=project(z+.118);
      for(let k of [-1,1]){
        poly([q.x+q.span*1.53*k,q.y,q.x+q.span*1.61*k,q.y,v.x+v.span*1.61*k,v.y,v.x+v.span*1.53*k,v.y],'#df4156ae')
      }
    }

    for(const j of jumps)if(j-dist<4.2&&j-dist>-.34){
      const dir=j<6||j>12&&j<18?0:1;
      const up=u=>{
        const q=project(j-.52*(1-u));
        return {x:q.x+q.span*dir,y:q.y-21*q.r*u**1.43,r:q.r,w:q.span*.46}
      };
      const a=up(0),b=up(1),y=project(j).y;
      p.globalAlpha=clamp((j-dist+.34)*5)*clamp(4.2-j+dist);
      const verts=[a.x-a.w,a.y,b.x-b.w,b.y,b.x+b.w,b.y,a.x+a.w,a.y];
      poly([b.x-b.w,b.y,b.x-b.w,y,b.x+b.w,y,b.x+b.w,b.y],'#11599c');
      poly(verts,grad(b.y,max(4,a.y-b.y),'#65ffff','#1596c8','#197abd'),'#d7fafd',2*b.r);
      for(const m of [-1,1])line(a.x+m*a.w,a.y,b.x+m*b.w,b.y,6*a.r,'#bdf9ff');
      for(let i=0;i<3;i++){
        const u=.125+i*.28,q=up(u),v=up(u+.125);
        poly([q.x-q.w*.61,q.y,v.x,v.y,q.x+q.w*.61,q.y],null,'#f3ffff',q.r*6);
      }
      ice(b.x,b.y,.92*b.r,.24*b.r);p.globalAlpha=1;
    }
    const history=[];
    for(let i=8;i>=0;i--){
      const d=dist-i*.061,z=(d+6-2.19)%6;
      history.push({d,x:rider(d).x,air:z<1.48||z>5.47?1:0});
    }
    for(let k of [-1,1]){
      let gap=true;
      p.beginPath();
      for(let h of history){
        if(h.air>.09){gap=true;continue}
        const q=project(h.d),x=q.x+q.span*h.x+k*34*scale*q.r;
        if(gap)p.moveTo(x,q.y);else p.lineTo(x,q.y);gap=false;
      }
      p.lineWidth=9;p.strokeStyle='#ffffffa0';p.stroke();
      p.lineWidth=4;p.strokeStyle='#6282afbc';p.stroke();
    }
    function drawScenery(item){
      let z=item.d-dist;

      const range=light?(item.kind==='forest'?3.15:4.7):eco?6.4:8.6;
      if(z<-.43||z>range)return;
      if(light&&z>2&&item.kind==='lamp')return;
      const q=project(item.d),x=q.x+q.span*item.l,y=q.y,r=q.r*item.size;
      if(x<-208*r||x>W+208*r)return;
      p.globalAlpha=(eco?clamp((range-z)*1.13):clamp((range-z)*.49))*clamp(1.33-z*.095,.30,1);
      const dim=.98;
      switch(item.kind){
        case 'gift':shade(x,y,1.3*r,.21*r);gift(x,y,r*dim);break;
        case 'forest':case 'fir':case 'decorated':
          if(!eco||z<(light?.79:1.6))shade(x,y,1.88*r,.32*r);
          if(item.kind==='decorated')holidayTree(x,y,r*dim);else fir(x,y,r*dim);
          break;
        case 'hut':
          if(!eco||z<(light?.79:1.6)){shade(x,y-7*r,4*r,.74*r);ice(x,y-4*r,3.47*r,.31*r)}hut(x,y+3*r,r);
          fire(x,y-142*r,.9*r);break;
        case 'lamp':
          if(!eco||z<(light?.79:1.6))shade(x,y,r,.2*r);lantern(x,y,r*dim);
          if(!eco||z<1.5)warm(x,y-163*r*dim,r*.63);fire(x,y-162*r*dim,r*.62*(1+sin(t*7+item.d*tau/length)*.10));
          if(!eco||z<1.5)warm(x,y,1.52*r,.39*r);break;
      }
    }
    for(let item of decor)drawScenery(item);
    p.globalAlpha=1;

    for(let i=waves.length-1;i>=0;i--){
      const q=waves[i],z=q.d-dist;
      if(z<-.51||z>4.18)continue;
      const v=project(q.d),s=v.r*scale;
      p.globalAlpha=clamp((4.18-z)*1.42)*clamp((.51+z)*10);
      const glide=clamp((1.11-z)/.76),floatUp=glide*clamp((z+.087)/.31);
      let x=v.x+q.dir*v.span,y=v.y-s*(q.jump?153:75)-v.r*7*sin(t*5+(i%8)*1.27);
      y-=floatUp*(q.jump?85:63);
      if(q.jump&&z<1.17)x+=clamp((1.17-z)/.76)*clamp((z+.085)/.31)*(q.dir?-72:73);
      for(let lane of q.danger){
        let ox=v.x+lane*v.span;
        shade(ox,v.y,s*1.11,s*.22);fence(ox,v.y,v.r*L/161,s*.87);
        for(let k of [-1,1]){
          let ix=ox+k*v.span*.32,iy=v.y-61*s;
          red(ix,iy,s*(.36+.14*sin(t*12)));dot(ix,iy,3*s,'#fff9bb')
        }
      }
      if(z>-.087){
        shade(x,v.y,s*.69,s*.14);warm(x,v.y-5*s,s,.17*s);
        const alpha=p.globalAlpha,r=s*(q.jump?1.21:1.31)*(.39+.61*clamp((z+.087)/.30));
        for(let k=0;k<4;k++){
          let phase=(k*.25+t*1.5)%1,theta=t*3.1+i%8+k*1.57;
          p.globalAlpha=alpha*(1-phase);
          sparkle(x+cos(theta)*r*(41+18*phase),y+sin(theta)*r*(45+14*phase),9*r,'#ffb129');
        }
        p.globalAlpha=alpha;
        starGold(x,y,r*(.973+.127*sin(6*t+(i%8)*1.27)),r);
        sparkle(x-r*11,y-r*13,(12+sin(t*9+i%8)*8)*r,'#fff');
      }
    }
    p.globalAlpha=1;
    p.save();p.globalAlpha=.76-air*.43;
    shade(px,Y+4,1.82*scale,.45*scale);shade(px,Y,1.1*scale,.24*scale);
    if(air<.08){
      p.globalAlpha=.88*(1-air/.08);
      for(const k of [-1,1])shade(px+k*37,Y-1-21*rise,.48,.12)
    }p.restore();
    // Snow carried off the back of each runner. The outside runner kicks up a wider plume.
    for(let i=0;i<powder.length;i+=(light?5:eco?3:1)){
      const f=powder[i],k=i%2?1:-1,u=(run*2.74+f[0])%1,wide=max(0,-k*turn)+impact;
      const trailing=history[max(0,history.length-1-Math.floor(u*(history.length-1)*.52))];
      let x=px+(trailing.x-a)*u*L+k*scale*(33+u*(44+52*wide+41*f[1])),y=Y+u*(82+97*f[1])-Math.sin(pi*u)*(1+wide)*f[2]*19;
      p.globalAlpha=(1-u)*.94*(1-air);
      if(i%4===0)ice(x,y,u*.64,.21*u);
      else line(x,y,x+k*(5+8*wide)*u,y+u*5,1+f[2]*5*u,'#fbffff');
    }
    p.globalAlpha=1;

    if(rings.length||air>.25){
      p.save();p.globalAlpha=max(air*.54,rings.length?clamp(1-rings[0].t/.33):0);
      fire(px,py-71*scale,2.1*scale);p.restore();
    }
    const skierAngle=clamp(turn*.218+bend*.049+curl,-.33,.33);
    p.save();p.translate(px,py);p.rotate(skierAngle);
    player(-11*scale,1,scale*(1+.085*air),scale*(1+.06*air-impact*.09));
    p.restore();
    for(let ring of rings){
      ring.t+=dt;
      const u=ring.t/.39;if(u>=1)continue;
      p.globalAlpha=1-u;p.lineWidth=4*(1-u);p.strokeStyle='#ffab00';
      p.beginPath();p.arc(ring.x,ring.y,56+64*u,0,tau);p.stroke();
      for(let j=0;j<7;j++){
        let a=j*tau/7+u*.44,r=57+64*u;
        sparkle(ring.x+r*cos(a),ring.y+r*sin(a),13*(1-u),'#ffffba')
      }
    }
    rings=rings.filter(r=>r.t<.39);
    for(let f of dust){
      f.t+=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=480*dt;f.vx*=exp(-dt*1.8);
      p.globalAlpha=clamp(2*(1-f.t/f.life));
      if(f.snow)dot(f.x,f.y,f.r,'#fff');else{if(!eco)fire(f.x,f.y,.23);sparkle(f.x,f.y,f.r*1.6,'#fff7a4')}
    }
    dust=dust.filter(f=>f.t<f.life);p.globalAlpha=1;
    p.restore();
    p.save();p.lineCap='round';p.lineJoin='round';
    for(let mi=0;mi<motes.length;mi+=(light?4:eco?2:1)){let f=motes[mi];
      let u=(f[2]+run*.216)%1,x=X+W*(f[0]-.5)*(.55+u*1.55),y=(f[1]*H+u*u*340)%(H+20)-10;
      let a=(x-X)*(.001+.015*u)*(1.54);
      p.globalAlpha=(1-u**6)*.8;line(x,y,x+a,y+u*u*(2+3*f[3]+2.36),.6+f[3]*1.7,'#f8ffff')
    }
    p.globalAlpha=1;
    p.restore()
  }
  return {draw};
}

function icePreview(g){
  const {c}=g, W=420,H=420,iceworld=document.getElementById('iceworld');
  const {PI,sin,cos,abs,round,min,max,sqrt,exp}=Math,tau=2*PI;
  const clamp=(n,lo=0,hi=1)=>max(lo,min(hi,n));
  const ease=t=>t*t*(3-2*t);
  const d=66.7,cx=210,cy=186,cs=cos(.452),sn=sin(.452),focal=15.3;
  const duration=4.07,approach=.41;
  let time=0,lookX=0,lookY=0;
  function project(x,y,z=0){
    x-=2.5;y-=2;
    const k=d*focal/(focal-y*sn-z*cs);
    return [cx+x*k,cy+(y*cs-z*sn)*k,k]
  }
  const colors=[
    ['#d4ffff','#36dfff','#0084ed','#003fa4','#001863'],
    ['#fcdfff','#d792ff','#8d37f2','#5211bc','#270461'],
    ['#d9ffef','#29ffcb','#00b9a2','#006472','#012b58'],
    ['#ffe2f2','#ff83ca','#f31985','#a7065c','#480441'],
    ['#fff8c7','#ffcf4f','#ff8027','#b62d12','#79072c'],
    ['#efffcc','#aeff46','#44c83f','#0f8959','#003956']
  ];
  let p=c, seed=1903;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tint=(a,f)=>a+round(clamp(f)*255).toString(16).padStart(2,'0');
  function path(points){
    p.beginPath();p.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++)p.lineTo(points[i][0],points[i][1]);
  }
  function face(points,fill,edge,width=1){
    path(points);p.closePath();
    if(fill){p.fillStyle=fill;p.fill()}
    if(edge){p.strokeStyle=edge;p.lineWidth=width;p.stroke()}
  }
  function line(points,ink,w=1){path(points);p.strokeStyle=ink;p.lineWidth=w;p.stroke()}
  function disc(x,y,w,h,fill){
    p.fillStyle=fill;p.beginPath();p.ellipse(x,y,w,h,0,0,tau);p.fill()
  }
  function glow(x,y,r,ink,ry=r){
    p.save();p.translate(x,y);p.scale(1,ry/r);
    const l=p.createRadialGradient(0,0,0,0,0,r);
    l.addColorStop(0,ink);l.addColorStop(1,ink.slice(0,7)+'00');p.fillStyle=l;p.fillRect(-r,-r,r*2,r*2);p.restore()
  }
  function grad(x,y,xx,yy,...a){
    const l=p.createLinearGradient(x,y,xx,yy);a.forEach((f,i)=>l.addColorStop(i/(a.length-1),f));return l
  }
  function shine(x,y,r,color='#fff'){
    const a=r*.16;
    face([[x-r,y],[x-a,y-a],[x,y-r],[x+a,y-a],[x+r,y],[x+a,y+a],[x,y+r],[x-a,y+a]],color);
  }
  function star(x,y,r,spin=0){
    const vertices=Array.from({length:10},(_,i)=>{
      const z=spin+i*PI*.2,k=i%2?r*.54:r;
      return [x+k*sin(z),y-k*cos(z)]
    });
    face(vertices.map(([x,y])=>[x,y+r*.092]),'#b65a15','#6e260ce6',r*.21);
    face(vertices,'#ffff94','#fffbce',r*.11);
    for(let j=0;j<10;j++){
      const a=vertices[j],b=vertices[(j+1)%10];
      const f=grad(x,y,(a[0]+b[0])/2,(a[1]+b[1])/2,j%2?'#fffbd1':'#f9a708',j%2?'#ffba18':'#fff39c',['#fffce2','#fd9512','#f9a512','#fff994','#e98104','#fff468','#fe9805','#fffefe','#fff7a4','#ffcb1c'][j]);
      face([[x,y],a,b],f,f,.57)
    }
    shine(x-r*.28,y-r*.25,r*.35);
  }
  // An octagonal body and three bevel rings form cut, translucent blocks.
  const contour=(r,a)=>[[-r+a,-r],[r-a,-r],[r,-r+a],[r,r-a],[r-a,r],[-r+a,r],[-r,r-a],[-r,-r+a]];
  function gem(proj,x,y,id,height=0,scale=.956){
    const [a,b,m,dark,deep]=colors[id];
    const ring=(r,k,z)=>contour(r,k).map(([u,v])=>proj(x+u*scale,y+v*scale,height+z*scale));
    const base=ring(.442,.101,.006),side=ring(.468,.114,.085),belt=ring(.459,.111,.28),top=ring(.352,.066,.379);
    let [xx,yy,k]=proj(x,y,height+.379);k*=scale;
    const wall=[dark,dark,m,dark,dark,deep,m,m],bevel=[a,b,m,dark,b,m,a,b];
    const outline=k*.0135;
    face(base,deep,deep,outline*1.6);
    for(let j=0;j<8;j++){
      const u=(j+1)%8,l=side[j],v=belt[j],b0=base[j];
      if(j===0)continue;
      face([base[j],base[u],side[u],side[j]],grad(xx,yy+k*.34,xx,yy+k*.66,deep,dark,m),deep,.54);
      face([l,side[u],belt[u],v],grad(v[0],v[1],b0[0],b0[1],wall[j],deep,wall[j]),deep,.45)
    }
    face(belt,grad(xx-k*.5,yy-k*.5,xx+k*.5,yy+k*.5,a,b,m,dark,b),a,outline);
    for(let j=0;j<8;j++){
      const u=(j+1)%8,A=top[j],B=top[u],C=belt[u],D=belt[j],f=bevel[j];
      let mid=[(C[0]+D[0])*.5,(C[1]+D[1])*.5];
      face([A,B,C,D],grad(A[0],A[1],D[0],D[1],j===0||j>=6?b:dark,f,j===2||j===4?m:a));
      face([A,B,mid],j===0||j>=5?'#ffffff64':tint(deep,.29));
      face([A,D,mid],j%2===0?tint(a,.26):tint(b,.35));
    }
    face(top,grad(xx-k*.33,yy-k*.32,xx+k*.27,yy+k*.32,b,m,dark,m,b),a+'c6',outline);
    const V=(a,b)=>proj(x+a*scale,y+b*scale,height+.379*scale);
    const center=V(.055,-.05);
    for(let j=0;j<8;j++){
      const u=(j+1)%8;
      face([center,top[j],top[u]],['#ffffff29','#ffffff11',tint(b,.15),tint(deep,.27),tint(a,.24),tint(b,.21),tint(b,.07),tint(a,.28)][j]);
    }
    face([top[7],top[0],top[1],V(.32,-.29),V(-.12,-.05),V(-.34,.01)],grad(xx-k*.3,yy-k*.31,xx+k*.04,yy,a+'a3',a+'05'));
    face([top[4],top[5],V(.17,.18),V(.29,-.13),top[3]],tint(b,.57));
    face([V(-.29,.19),V(.19,.052),V(.24,-.12),V(-.09,.12)],'#ffffff17');
    line([top[5],top[4],top[3]],'#eeffff93',k*.019);
    line([belt[7],belt[0],belt[1]],'#ffffffdb',k*.029);
    line([V(-.25,-.28),V(.08,-.28)],'#ffffffcf',k*.024);
    disc(xx-k*.253,yy-k*.231,k*.037,k*.029,'#ffffffcd');
    line([belt[5],belt[4]],a+'b6',k*.023);
    line([side[5],side[4]],b+'9c',k*.017);
    disc(xx+k*.225,yy+k*.235,k*.023,k*.022,'#f1ffffa8')
  }
  const quad=(x,y,w,h,r,z=0)=>[
    [x+r,y],[x+w-r,y],[x+w,y+r],[x+w,y+h-r],[x+w-r,y+h],[x+r,y+h],[x,y+h-r],[x,y+r]
  ].map(([x,y])=>project(x,y,z));
  const slab=(inset,z)=>quad(-inset,-inset,5+2*inset,4+2*inset,.27,z);
  function platform(){
    const foot=project(2.5,4.25,-.55)[1];
    glow(cx,foot-4,d*3.35,'#1c053ba8',d*.77);
    glow(cx,foot-3,d*2.88,'#0e063995',d*.41);
    const lower=slab(.18,-.56),mid=slab(.245,-.34),high=slab(.23,.075);
    face(lower,'#071451','#0a1a51',4);
    for(let j=0;j<8;j++){
      let i=(j+1)%8,top=high[j][1],btm=lower[j][1];
      face([lower[j],lower[i],mid[i],mid[j]],grad(0,top,0,btm,'#6fedfd','#113576','#5ec8f4'),'#67cbff',1.2);
      face([mid[j],mid[i],high[i],high[j]],grad(0,top,0,btm,'#a9feff','#2047ab','#0c1a68','#33adff'),'#abdfff',1.2)
    }
    for(let j=0;j<31;j++){
      let x=-.005+j*5/31;
      face([project(x,4.223,.01),project(x+.15,4.223,.01),project(x+.065,4.205,-.48)],j%2?'#edeaff3b':'#001f852b')
    }
    face(high,grad(0,50,0,foot,'#eeffff','#55c4de','#9976e4','#37b5e5','#d7feff'),'#f7ffff',1.6);
    face(slab(.169,.07),grad(0,70,0,foot,'#0d3476','#3c5fc4','#164080','#411f88'),'#3764b3',1.5);
    face(slab(.095,.03),grad(cx-d*3,40,cx+3*d,foot,'#0c1144','#1d3275','#191455','#124488'),'#c8ffff',1.35);
    for(let j=0;j<4;j++)for(let i=0;i<5;i++){
      const [x,y,k]=project(i+.5,j+.5),blue=(i+j)%2;
      face(quad(i+.023,j+.023,.954,.954,.1,.015),grad(x,y-k*.5,x,y+k*.5,'#061437',blue?'#1f336d':'#173572',blue?'#254882':'#245291'),'#6aadec99',1.2);
      const inner=quad(i+.059,j+.059,.882,.882,.087,.015);
      line(inner.slice(0,3),'#081438a1',k*.049);
      line(inner.slice(3,7),'#59bded66',k*.015);
      disc(x,y,k*.025,k*.023,'#85def15f')
    }
    for(let k=0;k<8;k++){
      const [x,y]=high[k];glow(x,y,8,'#58eeff');disc(x,y,1,1,'#fff')
    }
    for(let i=0;i<5;i++){
      const [x,y]=project(i+.5,4.23,-.27);
      glow(x,y,7,'#79efff');shine(x,y,3,'#fff')
    }
  }
  function chip(q){
    const dt=time-q.at;if(dt<0||dt>q.lifetime)return;
    const hit=(q.z+sqrt(q.z*q.z+12.6))/21,after=dt-hit;
    const z=after<=0?.30+q.z*dt-10.5*dt*dt:max(0,after*3.1-10.5*after*after);
    const x=q.x+q.vx*dt,y=q.y+q.vy*dt;
    const angle=q.phase+q.spin*dt,tilt=angle*.63;
    const ca=cos(angle),sa=sin(angle),cb=cos(tilt),sb=sin(tilt);
    const radius=q.r*(.77+.23*cos(dt*7));
    const vertices=[[-1,-.41,-.38],[.93,-.62,-.54],[-.16,1.22,-.28],[.28,.04,1.16]].map(([u,v,k])=>{
      let U=ca*u-sa*v,V=sa*u+ca*v;
      return project(x+radius*U,y+radius*(cb*V-sb*k),z+radius*(sb*V+cb*k))
    });
    let col=colors[q.id];
    p.globalAlpha=clamp((q.lifetime-dt)*4);
    if(!g.eco){
      const [xx,yy]=project(x,y);disc(xx,yy,d*radius*.58,d*radius*.23,'#0c194032')
    }
    for(let [a,b,c,i] of [[0,2,1,2],[0,1,3,1],[1,2,3,0],[2,0,3,3]]){
      const A=vertices[a],B=vertices[b],C=vertices[c];
      if((B[0]-A[0])*(C[1]-A[1])<(C[0]-A[0])*(B[1]-A[1]))continue;
      face([A,B,C],g.eco?col[i]:grad(A[0],A[1],B[0],B[1],col[i],col[i===0?2:i-1]),i===0?'#fbffff':col[0],.72)
    }
    p.globalAlpha=1
  }
  // Cache the scenery and podium separately for the pointer-driven parallax.
  function layer(fn,cache=false){
    if(typeof OffscreenCanvas!=='function')return fn;
    const quality=g.eco===2?1:1.55,el=new OffscreenCanvas(round(W*quality),round(H*quality));
    p=el.getContext('2d');p.scale(el.width/W,el.height/H);p.lineJoin='round';p.lineCap='round';
    fn();p=c;
    return cache?el:()=>p.drawImage(el,0,0,W,H)
  }
  const cave=layer(()=>{
    const source=iceworld.naturalWidth,h=iceworld.naturalHeight,edge=round(114*h/H);
    p.drawImage(iceworld,0,0,edge,h,0,0,114,H);
    p.drawImage(iceworld,edge,0,source-2*edge,h,114,0,W-228,H);
    p.drawImage(iceworld,source-edge,0,edge,h,W-114,0,114,H);
    p.fillStyle=grad(0,0,0,H,'#15185912','#31105530','#1917614a');p.fillRect(0,0,W,H)
  });
  const blocks=[[0,0,0],[4,0,1],[1,3,2],[2,3,0],[3,3,1]];
  function socket(x,y,id){
    let [xx,yy,k]=project(x+.5,y+.55);
    glow(xx+2,yy+4,k*.74,'#040532f7',k*.57);
    gem(project,x+.5,y+.5,id)
  }
  const podium=layer(()=>{platform();for(let [x,y,id] of blocks)socket(x,y,id)});
  const upper=[1,3,0,0,2],lower=[1,3,0,2,2];
  // Pre-render the ten resting gems, preserving their perspective at each socket.
  const rests=typeof OffscreenCanvas==='function'?layer(()=>{
    for(const y of [1,2])for(let x=0;x<5;x++){
      p.save();p.translate(0,y===1?-55:55);gem(project,x+.5,y+.5,(y===1?upper:lower)[x]);p.restore()
    }
  },true):null;
  function resting(x,y,id){
    if(!rests){socket(x,y,id);return}
    const [xx,yy,k]=project(x+.5,y+.55);
    glow(xx+2,yy+4,k*.74,'#040532f7',k*.57);
    const [l]=project(x+.5,y+.5,.25),w=k*1.017,q=rests.width/W;
    p.drawImage(rests,(l-w/2)*q,(yy-51+(y===1?-55:55))*q,w*q,90*q,l-w/2,yy-51,w,90)
  }
  const pulses=[{at:.864,y:1,ids:upper,starX:1},{at:2.328,y:2,ids:lower,starX:3}];
  const breakAt=(q,x)=>q.at+abs(x-2)*.034;
  const debris=[],dust=[];
  for(const q of pulses)for(let x=0;x<5;x++){
    const at=breakAt(q,x);
    for(let i=0;i<11;i++){
      const a=rnd()*tau,v=.82+rnd()*3.94;
      debris.push({x:x+.5,y:q.y+.5,vx:cos(a)*v+(x-2)*.5,vy:sin(a)*v,z:2.9+rnd()*5.4,at,
        lifetime:.54+rnd()*.29,phase:rnd()*tau,spin:6+rnd()*17,r:.082+rnd()*.16,id:q.ids[x]});
      dust.push({x:x+.5,y:q.y+.5,vx:sin(a)*v*1.4,vy:cos(a)*v*1.6,z:5.7+rnd()*3.8,at,lifetime:.59+rnd()*.38,r:1+rnd()*5})
    }
  }
  const flakes=Array.from({length:61},()=>[rnd()*W,rnd()*H,.4+rnd()*1.8,rnd()*tau]);
  function lightStar(x,y,k,land){
    const t0=(time-land)/.33;
    if(t0>=0&&t0<1){
      if(!t0)return;
      k*=ease(t0)+.38*sin(t0*PI)**2
    }
    const t=time*tau/duration;
    glow(x,y,k*.57,'#ffb92dd5');glow(x,y,k*.4,'#ffff94cc');
    star(x,y,k*(.323+.013*sin(3*t)),.074*sin(t*2));
    shine(x+k*.18,y-k*.21,k*(.101+.09*cos(t*4)),'#fffeda')
  }
  function flash(q){
    const f=time-q.at,brightness=clamp(1-abs(f+.033)/.258);
    if(brightness>0){
      const shape=quad(.015,q.y+.015,4.97,.97,.09,.22);
      face(shape,tint('#fff98f',brightness*.23),tint('#fff7b2',brightness),3.7);
      if(f>0){
        const [x,y]=project(2.5,q.y+.5,.2);
        glow(x,y,d*3.49,tint('#e7ffff',brightness),d*.69)
      }
    }
    for(let i=0;i<5;i++){
      const age=time-breakAt(q,i);
      if(age<=-.106||age>.23)continue;
      const [x,y,k]=project(i+.5,q.y+.5,.37);
      if(age<=0){
        const t=clamp(1+age/.106),f=tint('#edfcff',t);
        face(quad(i+.04,q.y+.04,.92,.92,.1,.38),tint('#ecffff',t*.61));
        for(let l=0;l<5;l++){
          const a=(i+q.y)*.71+l*tau/5;
          line([[x,y],[x+k*.22*cos(a+.51),y+k*.22*sin(a+.51)],[x+k*.42*cos(a),y+k*.42*sin(a)]],f,k*.027)
        }
      }else{
        const t=age/.23;
        glow(x,y,k*(1-t*.5),tint('#ffffff',.9*(1-t)));
        shine(x,y,k*.62*(1-t),tint('#ffffff',1-t))
      }
    }
  }
  function release(q){
    const u=(time-breakAt(q,q.starX))/.879;
    if(u<0||u>=1)return;
    const side=q.starX===1?1:-1;
    const [x,y,k]=project(q.starX+.5,q.y+.5,.38);
    function arc(t){
      const rise=1-(1-t)**3;
      return [x+side*(87*rise+31*t*t*t),y-(y-125)*rise-209*t**5]
    }
    const [X,Y]=arc(u),radius=k*(.32+.51*sin(u*PI));
    for(let i=6;i>0;i--){
      const t=clamp(u-i*.037),[px,py]=arc(t);
      glow(px,py,radius*.7,'#ff971a8d');shine(px+side*22*sin(i+u*5),py+9*i,10-i,'#fff4ba')
    }
    glow(X,Y,radius*1.94,'#ffaf26da');
    for(let j=0;j<10;j++){
      const a=j*tau/10+u*1.5,r=radius*(1.71+cos(u*5+j)*.31);
      const u1=cos(a),v1=sin(a);
      if(!g.eco)line([[X+u1*radius*1.05,Y+v1*radius*1.05],[X+u1*r*.91,Y+v1*r*.91]],'#fffcd290',2);
      shine(X+u1*r,Y+v1*r,(j%3===0?9:5)*sin(u*PI),'#fffbc8')
    }
    star(X,Y,radius,side*(ease(u)*tau*.8-.09*sin(u*PI)));
    shine(X-radius*.38,Y-radius*.42,radius*.35,'#fff')
  }
  function flying(group,start,end,direction,dy,tilt,home){
    const t=(time-start)/(end-start);if(t<0||t>=1)return;
    const inv=1-ease(t),h=.14+1.66*(1-t*t),a=tilt*inv;
    const ox=group.reduce((v,r)=>v+r[0]+.5,0)/group.length,oy=group.reduce((v,r)=>v+r[1]+.5,0)/group.length;
    const dx=direction*inv,dy0=dy*inv;
    function travel(x,y,z=0){
      const tx=(x-ox)*cos(a)-(y-oy)*sin(a),ty=(y-oy)*cos(a)+(x-ox)*sin(a);
      return project(ox+tx+dx,oy+ty+dy0,z+h-.14+inv*(tx*.32+ty*.14))
    }
    for(let [x,y,id] of group){
      const [xx,yy,k]=project(x+.5,y+.5);
      if(!home){
        const f=.5+.23*sin(t*11);
        face(quad(x+.04,y+.04,.92,.92,.111),tint(colors[id][1],f*.49),colors[id][0],2.35)
      }
      glow(xx+dx*k*.56,yy+dy0*k*.42,k*(.85-.15*t),'#03092d88',k*.47)
    }
    for(let [x,y,id] of group){
      const [xx,yy,k]=travel(x+.5,y+.5,.31);
      glow(xx,yy,k*.96,tint(colors[id][1],.54*(1-t)));
      gem(travel,x+.5,y+.5,id);
      shine(xx-k*.27,yy-k*.25,8,'#fff')
    }
  }
  function draw(dt){
    time=(time+dt)%duration;
    lookX+=((g.x||0)-lookX)*(1-exp(-8*dt));lookY+=((g.y||0)-lookY)*(1-exp(-8*dt));
    const a=tau*time/duration,dec=g.eco===2?3:g.eco?2:1;
    p=c;p.save();p.lineJoin='round';p.lineCap='round';p.scale(g.w/W,g.h/H);
    p.save();p.translate(cx-3*lookX,cy-3*lookY);p.scale(1.054,1.054);p.translate(-cx,-cy);cave();p.restore();
    for(let i=0;i<flakes.length;i+=dec){
      const [x,y,r,u]=flakes[i],xx=x+sin(a+u)*8,yy=y+cos(a+u)*10;
      if(i%5===0)shine(xx,yy,r*(2+sin(2*a+u)),'#f3ffff');else disc(xx,yy,r,r,'#ecffffbc')
    }
    const impact=(at)=>{let t=time-at;return t>0&&t<.29?sin(t*37)*exp(-t*14):0};
    const kick=impact(.611)+impact(2.071)+.7*impact(3.49);
    p.save();p.translate(cx+lookX*5,cy+sin(a*2)*2.1+lookY*4+kick*7);
    p.rotate(.029*sin(a+.57)+lookX*.042);
    p.scale(1+.012*cos(a*2),1-.014*lookY-.027*kick);p.translate(-cx,-cy);
    podium();
    for(let i=0;i<5;i++){
      const q=pulses[0],r=pulses[1];
      if((time<breakAt(q,i)&&(i<2||i===4||time>=.611))||(i===0&&time>=3.29)||(i===4&&time>=3.49)||(i===1&&time>=2.071)){
        resting(i,1,upper[i]);
        if(i===1){
          const [x,y,k]=project(1.5,1.5,.4);lightStar(x,y,k,2.071)
        }
      }
      if((time<breakAt(r,i)&&(i===0||i>2||i===2&&time>=.611||i===1&&time>=2.071))||(i===0&&time>=3.29)||(i>=3&&time>=3.49)){
        resting(i,2,lower[i]);
        if(i===3){
          const [x,y,k]=project(3.5,2.5,.4);lightStar(x,y,k,3.49)
        }
      }
    }
    for(let [x,y] of blocks){
      const [xx,yy,k]=project(x+.5,y+.5,.38);
      const f=clamp((cos(3*a+x*1.57+y*3)-.47)*2);
      if(f>0){glow(xx-k*.26,yy-k*.29,18*f,'#d9fdffb8');shine(xx-k*.26,yy-k*.29,k*.21*f)}
    }
    if(time>=duration-approach)flying([[2,1,0],[3,1,0],[2,2,0]],duration-approach,duration+.611,3.14,1.48,-.52,false);
    else flying([[2,1,0],[3,1,0],[2,2,0]],-approach,.611,3.14,1.48,-.52,false);
    flying([[1,1,3],[1,2,3]],1.37,2.071,-3.85,3.12,.64,false);
    flying([[0,1,1],[0,2,1]],2.72,3.29,-2.62,1.42,.59,true);
    flying([[4,1,2],[3,2,2],[4,2,2]],2.89,3.49,3.91,2.63,-.52,true);
    for(let q of pulses)flash(q);
    for(let i=0;i<debris.length;i+=dec)chip(debris[i]);
    for(let i=0;i<dust.length;i+=dec){
      const f=dust[i],t=time-f.at;
      if(t<0||t>=f.lifetime)continue;
      const [x,y,k]=project(f.x+t*f.vx,f.y+t*f.vy,t*(f.z-t*7));
      const size=f.r*(1-t/f.lifetime)*k/d;
      shine(x,y,size,'#fafcff')
    }
    for(let q of pulses)release(q);
    p.restore();p.restore()
  }
  return {draw}
}

/* Each vignette renders into its own canvas. The lobby schedules only one at a time.
   No game session, keyboard simulation, timer, audio or records are involved. */
const previews=(()=>{
 const wrap=document.getElementById('cards'),shelf=document.getElementById('lobby');
 const autoWidth=matchMedia('(hover: none), (pointer:coarse), (max-width:680px)');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const renderers=[tapPreview,vatPreview,sledPreview,icePreview];
 const clamp=n=>Math.max(-1,Math.min(1,n)), period=4520;
 let cards=[],pool=[],target=null,prevTime=0,nextChange=0,measureAt=0,visible=[],center=null;
 let touch=autoWidth.matches,over=null,focus=null,pointer=null,held=null,manually=null,suppress=null;
 let holdTime=0,showUntil=0,blockedUntil=0,freeze=false,pending=false,startedAt=0;
 let mx=0,my=0,px=0,py=0;
 function isOpen(){return state==='lobby'&&!modal&&!document.hidden&&!freeze}
 function point(e,card){
   const b=card.getBoundingClientRect();
   mx=clamp(2*(e.clientX-b.left)/b.width-1);
   my=clamp(2*(e.clientY-b.top)/b.height-1)
 }
 function sense(){
   touch=autoWidth.matches;
   shelf.classList.toggle('touch-shelf',touch);
   measureAt=performance.now()+55;pending=true
 }
 function clearPress(){
   clearTimeout(holdTime);held?.classList.remove("holding");held=null;pointer=null
 }
 function resetView(card){
   if(!card)return;
   card.classList.remove('lit','showing','cycling');
   card.style.removeProperty('--rx');card.style.removeProperty('--ry');
   card.style.removeProperty('--hx');card.style.removeProperty('--hy')
 }
 function sleep(dispose=false){
   resetView(target);
   clearPress();
   target=over=focus=manually=null;nextChange=prevTime=showUntil=0;
   pending=true;visible=[];mx=my=px=py=0;
   if(dispose){
     pool.length=0;
     for(let card of cards){
       const el=card.querySelector('.reel');el.width=el.height=1;
     }
   }
 }
 function scan(now){
   pending=false;measureAt=0;
   const limit=innerHeight, entries=[];
   for(let card of cards){
     const b=card.querySelector('.pic').getBoundingClientRect();
     const seen=Math.max(0,Math.min(b.bottom,limit)-Math.max(b.top,0));
     if(b.width&&b.right>0&&b.left<innerWidth&&seen>Math.min(b.height*.52,limit*.50)){
       entries.push({card,dist:Math.abs((b.top+b.bottom)/2-limit*.5),seen:seen/b.height});
     }
   }
   visible=entries.map(e=>e.card);
   const allInView=entries.length===cards.length&&entries.every(x=>x.seen>.98);
   const prefer=allInView?cards[0]:entries.slice().sort((a,b)=>a.dist-b.dist||b.seen-a.seen)[0]?.card||null;
   if(!visible.length){center=null;manually=null;return}
   if(!visible.includes(manually))manually=null;
   if(target&&!visible.includes(target))nextChange=0;
   if(center!==prefer&&center&&!manually){
     const old=entries.find(x=>x.card===target);
     const best=entries.find(x=>x.card===prefer);
     if(!old||old.dist-best.dist>28){
       nextChange=now;manually=prefer;showUntil=now+period
     }
   }
   center=prefer
 }
 function bind(el){
   el.addEventListener('pointerenter',e=>{
     if(e.pointerType==='touch'||!isOpen())return;
     over=el;focus=null;point(e,el)
   });
   el.addEventListener('pointermove',e=>{
     if(!isOpen())return;
     if(e.pointerType!=='touch'){
       over=el;focus=null;point(e,el)
     }else if(pointer&&e.pointerId===pointer.id){
       const d=Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y);
       if(held)point(e,el);else if(d>11)clearPress()
     }
   });
   el.addEventListener('pointerleave',e=>{
     if(e.pointerType!=='touch'&&over===el){over=null;mx=my=0}
   });
   el.addEventListener('focus',()=>{
     if(el.matches(':focus-visible')&&!pointer&&isOpen()){focus=el;over=null;mx=my=0}
   });
   el.addEventListener('blur',()=>{if(focus===el)focus=null});
   el.addEventListener('pointerdown',e=>{
     suppress=null;
     if(!isOpen()||e.pointerType!=='touch'||!e.isPrimary)return;
     touch=true;shelf.classList.add('touch-shelf');
     focus=over=null;clearPress();pending=true;
     pointer={x:e.clientX,y:e.clientY,id:e.pointerId};
     holdTime=setTimeout(()=>{
       if(!pointer||!isOpen())return;
       held=el;manually=null;suppress=el;blockedUntil=Infinity;point(e,el);
       el.classList.add('holding')
     },265)
   },{passive:true});
   const release=(e)=>{
     if(!pointer||pointer.id!==e.pointerId)return;
     el.classList.remove('holding');
     if(held){
       const now=performance.now();
       blockedUntil=now+850;
       if(e.type==='pointerup'){
         manually=el;showUntil=now+period;nextChange=showUntil
       }
       mx=my=0
     }
     clearPress()
   };
   el.addEventListener('pointercancel',release);
   el.addEventListener('pointerup',release);
   el.addEventListener('contextmenu',e=>{if(touch||pointer||held)e.preventDefault()});
   el.addEventListener('click',e=>{
      if(suppress===el&&performance.now()<blockedUntil&&e.detail!==0){
        e.stopPropagation();e.preventDefault()
      }
      suppress=null
   },true)
 }
 function refresh(){
   sleep(true);
   cards=Array.from(wrap.querySelectorAll('.card'));
   for(let card of cards)bind(card);
   sense();center=null;blockedUntil=0;suppress=null;
   nextChange=performance.now()+610
 }
 function reopen(){
   pending=true;measureAt=0;nextChange=performance.now()+220;
   if(!isOpen())return;
   focus=cards.find(el=>el.matches(':focus-visible'))||null;
   if(!touch&&!focus)over=cards.find(el=>el.matches(':hover'))||null
 }
 function scene(card){
   const i=+card.dataset.game;
   if(!pool[i]){
     const el=card.querySelector('.reel'),ww=Math.round(card.getBoundingClientRect().width);
     const side=Math.max(320,Math.min(624,Math.round(ww*Math.min(2,devicePixelRatio||1))));
     el.width=el.height=side;
     const c=el.getContext('2d',{alpha:false});
     c.setTransform(side/420,0,0,side/420,0,0);c.imageSmoothingEnabled=true;
     const g={c,w:420,h:420,x:0,y:0,eco:ww<195?1:0};
     pool[i]={g,ratio:side/420,player:renderers[i](g),lag:0}
   }
   return pool[i]
 }
 function step(now){
   if(!isOpen())return;
   if(pending&&now>=measureAt)scan(now);
   const direct=held||focus||over;
   const auto=touch&&!motion.matches&&!direct;
   let selected=direct;
   if(!selected&&manually&&now<showUntil)selected=manually;
   if(!selected&&auto&&visible.length){
     if(now>=nextChange){
       const idx=visible.indexOf(target);
       selected=idx>=0?visible[(idx+1)%visible.length]:center||visible[0];
       nextChange=now+period;manually=null
     }else if(visible.includes(target))selected=target
   }
   const change=selected!==target;
   if(change){
     resetView(target);target=selected||null;prevTime=0;
     px=py=0;startedAt=now;
     if(target){
        target.classList.add('lit');
        nextChange=now+period
     }
   }
   if(!target||!ready6(+target.dataset.game,true))return;
   target.classList.toggle('cycling',!!(auto&&visible.length>1&&!manually));
   if(motion.matches&&!held&&!change&&target.classList.contains('showing'))return;
   if(prevTime&&now-prevTime<(auto?35:28))return;
   const dt=prevTime?Math.min(.11,(now-prevTime)/1000):1/60;
   const cached=scene(target),{g,player}=cached;
   const k=1-Math.exp(-dt*11);
   const ux=direct?mx:Math.sin((now-startedAt)*.0019)*.54;
   const uy=direct?my:Math.cos((now-startedAt)*.002)*.45;
   px+=(ux-px)*k;py+=(uy-py)*k;
   g.x=px;g.y=py;
   if((direct||change)&&!motion.matches){
      target.style.setProperty('--rx',(-py*3.9).toFixed(2)+'deg');
      target.style.setProperty('--ry',(px*5.2).toFixed(2)+'deg');
      target.style.setProperty('--hx',(50+px*54).toFixed(1)+'%');
      target.style.setProperty('--hy',(45+py*48).toFixed(1)+'%')
   }
   if(prevTime&&now-prevTime>66)cached.lag++;else cached.lag=Math.max(0,cached.lag-.6);
   if(cached.lag>7){g.eco=Math.min(2,g.eco+1);cached.lag=0}
   prevTime=now;
   g.c.save();player.draw(dt);g.c.restore();
   if(change||!target.classList.contains('showing'))target.classList.add('showing')
 }
 const update=()=>{pending=true;measureAt=performance.now()+70};
 window.addEventListener('scroll',update,{passive:true});
 window.addEventListener('resize',sense,{passive:true});
 window.addEventListener('blur',()=>{freeze=true;sleep()});
 window.addEventListener('focus',()=>{freeze=false;reopen()});
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden)sleep();else{freeze=false;reopen()}
 });
 document.addEventListener('keydown',e=>{if(e.key==='Tab'){over=null;manually=null;suppress=null}});
 if(motion.addEventListener)motion.addEventListener('change',()=>{sleep();sense()});
 return {step,sleep,refresh,reopen}
})();
function drawLobby(){
 $('#cards').innerHTML=config.map((a,i)=>'<button data-game="'+i+'" class="card '+a.color+'" aria-label="'+a.title+'. '+a.genre+'" aria-haspopup="dialog">'+
 '<span class="cardFace"><span class="pic" aria-hidden="true"><span class="poster"></span><canvas width="1" height="1" class="reel"></canvas></span>'+
 (rec[i]?'<span class="cardBest">'+icon('cup')+fmt(rec[i])+'</span>':'')+'<span class="cardCopy"><span class="title">'+a.title+'</span><span class="blurb">'+a.blurb+'</span><span class="cta">'+icon('play')+'Играть</span></span><span aria-hidden="true" class="lightSweep"></span></span></button>').join('');
 $('.qty').textContent=count();
 const won=config.flatMap((a,i)=>a.goals.map((v,j)=>rec[i]>=v?4*i+j:-1)).filter(i=>i>=0);
 $('.festive').innerHTML=toy(won.at(-1)??0)+toy(won.at(-2)??(won[0]===13?5:13));
 previews.refresh();showOnline()
}

function display(kind,html,wide=false){
 if(state==="lobby")previews.sleep();
 modal=kind;panel.className=wide?'intro':'';
 paper.innerHTML=html;panel.scrollTop=0;
 if(!panel.open)panel.showModal();
 const first=kind==='result'?panel:(paper.querySelector('.cta:not([disabled])')||paper.querySelector('button'));
 if(first){first.focus({preventScroll:true});panel.scrollTop=0}
}
const quit='<button class="x round glass" aria-label="Закрыть" data-act="close">'+icon('close')+'</button>';
function hide(){startEpoch++;modal='';if(panel.open)panel.close();if(state==='lobby')previews.reopen()}
function closePanel(){
 if(state==='check')toLobby();
 else if(state==='pause')resume();
 else if(state==='over')toLobby();
 else if(modal==='info'&&returnMenu){returnMenu==='scores'?records():collect()}
 else hide()
}
let returnMenu='';
const suites6=[
 ['fair','fairphone','rockets','obj'],
 ['puppet','heads','greens','scenery','grove'],
 ['scenery','alps','greens','obj'],
 ['iceworld']
];
const warm6=[['fairphone','rockets','obj'],...suites6.slice(1)];
const decoded6=new Set(), broken6=new Set();
const ready6=(i,demo=false)=>(demo?warm6:suites6)[i].every(id=>decoded6.has(id));
function dealStart(){
 const start=$('#start');if(!start||changing||modal!=='info')return;
 const ids=suites6[modeIndex],waiting=ids.filter(id=>!decoded6.has(id));
 const retry=waiting.some(id=>broken6.has(id));
 start.disabled=!!waiting.length&&!retry;
 if(!waiting.length){start.innerHTML=icon('play')+(who.blocked?'Начать тренировку':'Начать игру');return}
 if(retry){start.textContent='Повторить загрузку';return}
 start.textContent='Загружаем игру · '+(ids.length-waiting.length)+' / '+ids.length
}
function load6(img){
 const id=img.id;
 const success=()=>{decoded6.add(id);broken6.delete(id);dealStart()};
 img.decode().then(success).catch(()=>{
   if(img.naturalWidth)return success();
   broken6.add(id);dealStart()
 })
}
function prioritize6(i,retry=false){
 for(const id of suites6[i]){
   if(decoded6.has(id))continue;
   const img=document.getElementById(id);
   img.fetchPriority='high';
   if(retry&&broken6.has(id)){
     broken6.delete(id);img.src=img.getAttribute('src').split('?')[0]+'?r='+Date.now();load6(img)
   }
 }
 dealStart()
}
$$('#assetbox img').forEach(load6)

function info(i){gamePrepare(i);const loaded=ready6(i);
 if(modal!=='info')returnMenu=modal;
 modeIndex=i;let a=config[i];
 display('info',quit+'<div class="details '+a.color+'"><div class="visual"><span class="poster"></span></div><div class="about"><div class="chip">'+a.genre+'</div><h2 id="modalHeading">'+a.title+'</h2><p>'+a.desc+'</p><div class="instructions"><p><strong>Как играть</strong><br>'+a.play+'</p><p>'+a.extra+'</p></div><button id="start" data-act="start" class="cta" '+(loaded?'':'disabled')+'>'+icon('play')+(loaded?'Начать игру':'Загружаем…')+'</button></div></div>',true);prioritize6(i,true)
 const notice=lockNotice9.cloneNode(true);notice.id='trainingNotice9';$('#start').before(notice)
}

function collect(){
 display('collection',quit+'<h2 id="modalHeading">Моя коллекция</h2><p class="note">'+(total()===16?'Все 16 игрушек собраны!':'Собрано '+total()+' из 16. Число под игрушкой — сколько очков нужно набрать за раунд.')+'</p>'+config.map((a,i)=>'<button class="coltitle" data-game="'+i+'">'+a.title+icon('arrow')+'</button><div class="gifts">'+a.goals.map((v,j)=>'<div title="'+names[i*4+j]+' · '+pts(v)+'" class="gift '+(rec[i]>=v?'':'locked')+'">'+toy(i*4+j)+'<small>'+icon(rec[i]>=v?'check':'lock')+v+'</small></div>').join('')+'</div>').join(''))
}
function burst(x,y,col='#ffdc4c',n=10){
 if(lowMotion)return;
 for(let j=0;j<n;j++){
   let a=Math.random()*6.28,d=50+Math.random()*167;
   fx.push({x,y,vx:Math.cos(a)*d,vy:Math.sin(a)*d-80,col:j%3===0?'#fff5b4':col,t:0,life:.34+Math.random()*.42,rad:2+Math.random()*5})
 }
}
function floating(x,y,msg,col='#fff'){fx.push({x,y,msg,col,t:0,life:.77,vy:-78,vx:0})}
function star(ctx,r){
 ctx.beginPath();for(let i=0;i<10;i++){let R=i%2?r*.48:r,a=i*Math.PI/5;ctx.lineTo(R*Math.sin(a),-R*Math.cos(a))}ctx.closePath();ctx.fill()
}
const baubles=document.getElementById('ornaments');
function celebration(j){
 if(lowMotion)return;
 const cols=['#ffbb16','#fedf42','#fdfacc','#ff5e76','#e485ff','#81e9ff','#71f9be'];
 for(let i=0;i<(active===1||active===2?14+3*j:active===0?19+3*j:12+2*j);i++){
  const sign=i%2?1:-1;party.push({toy:i<2&&active===0?active*4+Math.max(0,Math.min(3,j-1)):undefined,sign,x:sign===1?0:innerWidth,y:innerHeight*(.54+.32*Math.random()),vx:sign*(80+Math.random()*innerWidth*.5),vy:-250-Math.random()*innerHeight*.76,color:cols[i%cols.length],t:-.14*Math.random(),type:i%7,r:i<2&&active===0?(innerWidth<600?14:21):3+Math.random()*5,ang:Math.random()*7})
 }
}
function pop(j){
 const a=config[active],box=$('#toast'),idx=active*4+j-1;
 box.innerHTML=toy(idx)+'<span>Новая игрушка<small>'+names[idx]+'</small></span>';
 box.classList.remove('pop');void box.offsetWidth;box.classList.add('pop');clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.classList.remove('pop'),1570);
 celebration(j)
}
function reportLevel(level,ratio){
 const i=active;if(i<0)return;
 currentLevel=level;portion=Math.max(0,Math.min(1,ratio));
 const done=level-1+(portion>=1?1:0),fresh=done>earned[i];
 if(done>passed){
   passed=done;
   if(fresh&&!audit?.practice&&!audit?.failed&&audit)audit.reward=done
   const prize=stars6(done)-stars6(done-1);
   const item=$('#toast');
   item.innerHTML=stamp(i,done)+'<span>'+(i?'Уровень '+done+' пройден':tapRank(score))+'<small>'+(fresh&&!audit?.practice&&!audit?.failed?'Награда +'+prize+' ★':i?title6(i,done):fmt(score)+' нажатий')+'</small></span>';
   clearTimeout(toastTimer);item.classList.remove('pop');void item.offsetWidth;item.classList.add('pop');
   toastTimer=setTimeout(()=>item.classList.remove('pop'),1450);
   gameAudio(done%10===0?'win':done%5===0?'combo':'level',0,done%5?.7:1);
   if(i===0||!(done%5))celebration(done%10===0?4:2)
 }
 const key=[active,score,level,portion].join('/');
 if(progressKey===key)return;
 progressKey=key;
 $('#rank').textContent=i?('Ур. '+level+'/50 · '+title6(i,level)):tapRank(score);
 $('#target').textContent=i?(done>=50?'Финиш':Math.floor(portion*100)+'%'):fmt(score%100)+' / 100';
 $('.meter i').style.width=100*portion+'%';
 $('#progress').title=i?'Уровень '+level+' из 50':'Следующий статус на '+fmt(100*level)+' нажатиях'
}
let progressKey='';
function update(value,la,va,lb,vb){
 score=value;high=Math.max(value,high);

 const hit=tier(active,high);
 if(hit>rank){rank=hit;if(!audit?.practice&&!audit?.failed)pop(hit)}
 for(const [id,v] of Object.entries({score:fmt(value),best:fmt(rec[active]),la,va,lb,vb})){
   const el=$('#'+id);if(el.textContent!==String(v))el.textContent=String(v)
 }
}

function paint(dt){
 if(!game)return;
 c.save();game.draw(dt);c.restore();
 fx=fx.filter(f=>f.t<f.life);
 for(let f of fx){
   f.t+=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;
   c.save();c.globalAlpha=Math.min(1,Math.max(0,(1-f.t/f.life)*2));c.translate(f.x,f.y);
   if(f.msg){
     let size=f.msg.length>6?22:26;
     c.font='700 '+size+'px Nunito, sans-serif';c.textAlign='center';c.textBaseline='middle';c.strokeStyle='#04142ed6';c.lineJoin='round';c.lineWidth=5;c.strokeText(f.msg,0,0);caption(c,0,0,f.msg,size,f.col)
   }else{f.vy+=380*dt;c.fillStyle=f.col;c.rotate(f.t*6);star(c,f.rad)}
   c.restore()
 }
}
// Inputs are collected during the round, never trusted as a score. A single queue
// holds the request chain so two delayed responses cannot apply the same move.
let audit=null,startEpoch=0,changing=false;
let seenInput=0,kindInput=0;
function markInput(e,kind){
  const now=performance.now();
  seenInput=e.timeStamp>0&&e.timeStamp<=now?e.timeStamp:now;
  kindInput=kind
}
function rememberTap(){
  const t=audit;
  if(!t||t.practice||t.failed||t.closing||t.ticket.game!==0||state!=='play')return;
  const ms=Math.max(t.ms,Math.floor(seenInput-t.origin),0);
  t.ms=ms;t.events.push([ms,kindInput])
}
function capture(t){
  if(t.ticket?.game===0&&state==='play')t.ms=Math.max(t.ms,Math.floor(performance.now()-t.origin));
  return {until:t.ms,events:t.events.splice(0)}
}
function auditNote(text,bad=false){
  const n=$('#validation');
  n.textContent=text;n.hidden=!text;n.classList.toggle('practice',bad)
}
function verificationError(t,error){
  t.failed=true;t.events=[];
  if(audit!==t)return;
  if(error?.status===423){
    t.suspended=true;
    auditNote('Блокировка · без рейтинга',true);
    if(state==='check'){
      display('offline',quit+'<h2 id="modalHeading">Профиль заблокирован</h2><p>Проверка завершена. Ты можешь начать тренировку без сохранения очков.</p><button class="simple back6" data-act="home">К играм</button>')
    }
    return
  }
  auditNote(error?.status?'Проверка прервана · без рейтинга':'Нет связи · без рейтинга',true);
  if(state==='check'){
    display('offline',quit+'<h2 id="modalHeading">Проверка прервана</h2><p>В рейтинге осталась последняя подтверждённая серия. Начни новую попытку, когда соединение восстановится.</p><button class="simple back6" data-act="home">К играм</button>')
  }
}
function checkpoint(t,op,choice){
  if(!t||t.practice||t.failed||t.closing)return Promise.resolve();
  if(op==='finish')t.closing=true;
  const segment=(op==='play'||op==='finish'||op==='pause')?capture(t):op==='answer'?{choice}:{};
  const at=(op==='finish'||op==='pause')?-1:t.ticket.game;
  const batch=t.phase;t.pending++;
  return connect(()=>{
    if(t.failed||t.ticket.closed||t.phase!==batch&&op!=='finish')return null;
    const k=t.ticket;
    if(k.challenge&&op!=='answer'&&op!=='finish')return null;
    const body=op==='finish'&&(k.paused||k.challenge)?{until:k.ms,events:[]}:segment;
    return {at:document.hidden?-2:at,run:{op,id:k.id,stamp:k.stamp,turn:k.turn+1,...body}}
  },reply=>{
    const verified=reply.run;
    if(!verified)throw Error('Обнови страницу для проверки результата.');
    t.ticket=verified;
    if(audit!==t||t.closing)return;
    if(verified.challenge){t.phase++;showChallenge(t);return}
    if(op==='answer'){
      if(verified.closed){
        state='check';display('ended',quit+'<h2 id="modalHeading">Попытка завершена</h2><p>Не удалось подтвердить серию. Предыдущий проверенный рекорд сохранился.</p><button class="simple back6" data-act="home">К играм</button>');
        return
      }
      t.ms=verified.ms;t.origin=performance.now()-t.ms;t.events=[];
      score=high=verified.score;rank=tier(0,score);passed=verified.done;
      run.initialScore=verified.score;game=config[0].factory(run);
      paint(0);resumeLocal();
    }
  }).catch(e=>{verificationError(t,e)}).finally(()=>{t.pending--})
}
function tickVerification(){
  const t=audit;
  if(!t||t.failed||t.closing||t.practice||state!=='play'||t.pending)return;
  const elapsed=performance.now()-t.sent;
  if(t.events.length>=80||elapsed>3500&&(t.events.length||t.ticket.game===1||t.ticket.game===2)||elapsed>15500){
    t.sent=performance.now();checkpoint(t,'play')
  }
}
function showChallenge(t){
  const challenge=t.ticket.challenge;
  t.events=[];t.ms=t.ticket.ms;pointer=null;state='check';gameQuiet();
  clearTimeout(toastTimer);$('#toast').className='';
  const msg=challenge.retry?'Попробуй ещё раз. Огоньки поменялись местами.':
    challenge.reset?'Ритм похож на автоматический. Последняя серия не засчитана.':'Подтверди серию, чтобы сохранить очки и продолжить.';
  const digits=challenge.pictures.map((p,i)=>'<button type="button" aria-label="Огонёк '+(i+1)+'" class="light7"><img draggable="false" alt="" src="data:image/svg+xml;base64,'+p+'"></button>').join('');
  display('challenge',quit+'<div class="challenge7"><div class="chip">'+icon('cup')+' Проверка серии</div><h2 id="modalHeading">Зажги три огонька</h2><p>'+msg+'</p><b>Нажми по порядку &nbsp; 1 → 2 → 3</b><div class="lamps7">'+digits+'</div><p id="steps7" role="status">Выбрано 0 из 3</p><button data-act="home" class="simple">Завершить попытку</button></div>');
  const picked=[];
  $$('.light7').forEach((el,i)=>el.onclick=e=>{
    if(!e.isTrusted||picked.includes(i)||picked.length===3)return;
    picked.push(i);el.classList.add('lit7');el.disabled=true;sfx('ui');
    $('#steps7').textContent='Выбрано '+picked.length+' из 3';
    if(picked.length===3){$('#steps7').textContent='Проверяем…';checkpoint(t,'answer',picked)}
  });
  soon()
}
async function requestRound(i,practice=false){
  if(!ready6(i)){prioritize6(i,true);return}
  if(changing)return;
  const epoch=++startEpoch,btn=$('#start')||$('[data-act=again]');
  if(!btn)return;
  if(who.blocked)practice=true;
  changing=true;btn.disabled=true;btn.textContent='Готовим игру…';
  enableAudio();
  let ticket;
  try{
    if(!practice){
      const packet=await connect({at:i,run:{op:'open',game:i}});
      ticket=packet.run;
      if(!ticket||ticket.game!==i)throw Error('Сервис пока обновляется.')
    }
    if(!btn.isConnected||!panel.open||epoch!==startEpoch){soon();return}
  }catch(e){
    if(btn.isConnected&&panel.open&&epoch===startEpoch){
      if(e.status===423){
        btn.disabled=false;btn.textContent='Начать тренировку';
        if(!$('#trainingNotice9')){
          const notice=lockNotice9.cloneNode(true);notice.id='trainingNotice9';btn.parentNode.before(notice)
        }
        return
      }
      btn.disabled=false;btn.textContent='Повторить подключение';
      if(!$('#training7')){
        const box=document.createElement('div');box.id='training7';
        box.innerHTML='<p class="note">Нет связи с сервером проверки. В тренировке результаты не сохраняются.</p><button class="link6">Играть без рейтинга</button>';
        box.querySelector('button').onclick=()=>requestRound(i,true);
        btn.parentNode.after(box)
      }
    }
    return
  }finally{changing=false}
  audit={ticket,practice,ms:0,events:[],phase:0,pending:0,origin:performance.now(),sent:performance.now()};
  start(i);
  if(document.hidden)pause()
}
async function resume(){
  if(state!=='pause'||changing)return;
  const t=audit;changing=true;
  const button=$('[data-act=continue]');
  if(button){button.disabled=true;button.textContent='Продолжаем…'}
  try{
    await checkpoint(t,'resume');
    if(audit!==t||state!=='pause')return;
    if(t)t.origin=performance.now()-t.ms;
    resumeLocal();
    if(document.hidden)pause()
  }finally{changing=false}
}
function historyBlock(){
  const prior=who.history;
  if(!prior||!(prior.best.some(Boolean)||prior.done.some(Boolean)))return '';
  return '<details class="history7"><summary>Рекорды до введения проверки</summary><p class="note">Старые результаты сохранены здесь. В общий рейтинг идут только проверенные попытки.</p>'+config.map((a,i)=>'<div><span>'+a.title+'</span><b>'+fmt(prior.best[i])+'</b><small>'+(i?'Уровни ':'Сотни ')+fmt(prior.done[i])+'</small></div>').join('')+'</details>'
}

function start(i){
 if(!ready6(i)){prioritize6(i,true);return}
 if(state==='lobby'){scrollBefore=scrollY;previews.sleep(true)}
 hide();active=i;state='play';window.villageScene?.show(false);lobbyMusic.sync();enableAudio();sfx('go');
 const a=config[i],small=innerWidth<=680&&!(innerWidth>innerHeight&&innerHeight<=560),W=small?420:900,H=550,D=Math.min(2,Math.max(1,devicePixelRatio||1));
 $('.stage').classList.toggle('tall',small);
 $('.stage').classList.toggle('pairs',i===1&&(small||matchMedia('(pointer:coarse)').matches||(innerWidth<=950&&innerHeight<=560)));
 ($('#'+(i===3?'progress':'playarea'))).append($('#toast'));
 $('#playarea').style.aspectRatio=W+'/'+H;
 pointer=null;
 vatControls.hidden=i!==1;$('#lobby').hidden=true;$('#arena').hidden=false;$('#arena').className=a.color;
 $('#heading').textContent=a.title;$('#guide').textContent=((small||matchMedia('(pointer:coarse)').matches)&&a.hintMobile)||a.hint;
 canvas.setAttribute('aria-label',a.title+'. '+a.play);
 canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);
 canvas.style.aspectRatio=W+'/'+H;
 c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low';
 topBefore=rec[i];score=high=rank=0;fx=[];party=[];$('#toast').className='';$('#va').classList.toggle('heart',i===2||i===1);
 currentLevel=1;portion=0;passed=0;progressKey='';
 const round=audit;
 auditNote(round.practice?'Тренировка · без рейтинга':'',true);
 run={w:W,h:H,c,initialScore:0,level:reportLevel,seed:round.ticket?.seed,
  tapInput:rememberTap,clock:ms=>{round.ms=ms},
  record:event=>{if(!round.practice&&!round.failed&&!round.closing)round.events.push(event)},set:update,finish,sfx,burst,float:floating,audio:gameAudio,amb:gameAmb};
 game=a.factory(run);paint(0);showOnline();lastTime=elapsedFrame=performance.now();window.scrollTo(0,0);canvas.focus({preventScroll:true})
}
function pause(){
 if(state!=='play')return;
 gameQuiet();game?.cancel?.();checkpoint(audit,'pause');state='pause';pointer=null;let a=config[active];
 display('pause',quit+'<div class="'+a.color+'"><div class="chip">'+a.title+'</div><h2 id="modalHeading">Пауза</h2><p>'+a.play+'</p><div class="instructions"><p>'+a.extra+'</p></div><div class="btnbar"><button class="simple" data-act="home">'+icon('back')+'К играм</button><button class="cta" data-act="continue">'+icon('play')+'Продолжить</button></div></div>')
}
function alignWinterGame(){
 if(!game?.snapshot)return;
 const small=innerWidth<=680&&!(innerWidth>innerHeight&&innerHeight<=560),W=small?420:900,H=550;
 const pairs=small||matchMedia('(pointer:coarse)').matches||(innerWidth<=950&&innerHeight<=560);
 $('.stage').classList.toggle('pairs',active===1&&pairs);
 $('#guide').textContent=(pairs&&config[active].hintMobile)||config[active].hint;
 if(W===run.w)return;
 const keep=game.snapshot(),D=Math.min(2,Math.max(1,devicePixelRatio||1));
 $('.stage').classList.toggle('tall',small);
 $('#playarea').style.aspectRatio=canvas.style.aspectRatio=W+'/'+H;
 canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);
 c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low';
 fx=[];run.w=W;run.h=H;game=config[active].factory(run,keep);paint(0)
}
function resumeLocal(){alignWinterGame();
 hide();state='play';lastTime=elapsedFrame=performance.now();canvas.focus({preventScroll:true});enableAudio()
}
async function finish(txt){
 if(state!=='play')return;
 const t=audit;
 gameQuiet();state='saving';pointer=null;
 auditNote(t.practice?'Тренировка':'Проверяем результат…');
 await checkpoint(t,'finish');
 if(audit!==t||state!=='saving')return;
 auditNote('');state='over';
 if(t.practice||t.suspended)txt+=' Тренировочные очки не сохраняются.';
 else if(t.failed)txt+=' Попытка не подтверждена. В рейтинге остался проверенный рекорд.';
 const a=config[active],fresh=rec[active]>topBefore,newToys=tier(active,rec[active])-tier(active,topBefore);
 const unlocked=tier(active,rec[active]),msg=(unlocked===4?(newToys>0?'':'Все четыре игрушки твои!'):'Следующая игрушка — '+names[active*4+unlocked].toLowerCase()+'. Цель — '+pts(a.goals[unlocked])+'.');
 display('result',quit+'<div class="center '+a.color+'"><div class="chip">'+icon('cup')+(fresh?'Новый рекорд!':'Итоги игры')+'</div><h2 id="modalHeading">'+title6(active,currentLevel)+'</h2><div class="scoreline"><div>Счёт<strong>'+fmt(score)+'</strong></div><div>Рекорд<strong>'+fmt(rec[active])+'</strong></div></div><p>'+txt+(high>score?' Лучший счёт за раунд — '+high+'.':'')+'</p><div class="resultToys">'+a.goals.map((v,j)=>'<span class="'+(j<unlocked?'':'missing')+'">'+toy(active*4+j)+'</span>').join('')+'</div><p class="note">'+(newToys>0?'В коллекции '+newToys+' '+word(newToys,'новая игрушка','новые игрушки','новых игрушек')+'! ':'')+msg+'</p><div class="btnbar"><button class="simple" data-act="home">'+icon('back')+'К играм</button><button class="cta" data-act="again">'+icon('again')+'Ещё раз</button></div></div>');
 if(who.blocked)$('[data-act=again]').textContent='Тренировка';
 if(fresh)celebration(4)
}
function toLobby(){
 if(audit&&!audit.closing)checkpoint(audit,'finish');audit=null;changing=false;
 gameQuiet();hide();state='lobby';pointer=null;party=[];run=game=null;vatControls.hidden=true;$('#arena').hidden=true;$('#lobby').hidden=false;
 active=-1;window.villageScene?.show(true);lobbyMusic.sync();drawLobby();scrollTo(0,scrollBefore);soon(550)
}
function size(){
 const d=Math.min(1.5,devicePixelRatio||1);snow.width=innerWidth*d;snow.height=innerHeight*d;sc.setTransform(d,0,0,d,0,0);
 if(run&&state==='play'&&game?.snapshot){
    const small=innerWidth<=680&&!(innerWidth>innerHeight&&innerHeight<=560);
    if(small!==(run.w===420))pause();else alignWinterGame();
    return
 }
 if(run&&state==='play'&&((innerWidth>innerHeight&&innerHeight<=560&&run.w===420)||(innerWidth<=680&&innerHeight>innerWidth&&run.w===900)))pause()
}
let snowTime=0,prev=0,elapsedFrame=0;
let slowFrames=0;
function adaptQuality(dt){
 if(dt>(canvas.width/run.w>1.09?.035:!run.eco?.041:.061)) slowFrames+=1;
 else slowFrames=Math.max(0,slowFrames-.7);
 if(slowFrames<9)return;
 slowFrames=0;
 const {w,h}=run,res=canvas.width/w;
 if(res<1.09){run.eco=Math.min(2,(run.eco||0)+1);return}
 const next=res>1.55&&dt<.066?1.38:1;
 canvas.width=Math.round(w*next);canvas.height=Math.round(h*next);
 c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
 c.imageSmoothingQuality='low'
}
function frame(now){
 tickVerification();
 if(state==='lobby'){window.villageScene?.step(now,!!modal);if(!modal)previews.step(now)}
 const dt=Math.max(0,Math.min((now-lastTime)/1000,.35));lastTime=now;
 if(state==='play'&&game?.snapshot)adaptQuality(dt);else slowFrames=0;
 if(state==='play')paint(active===0?Math.max(dt,(now-elapsedFrame)/1000):dt);elapsedFrame=now;
 if((now-prev>32&&state==='lobby'&&!modal)||party.length||snow.style.zIndex==='5'){
   const f=Math.min((now-prev)/1000,.06);prev=now;snowTime+=f;
   sc.clearRect(0,0,innerWidth,innerHeight);
   if(!lowMotion&&state==='lobby'&&!modal)snowy(sc,innerWidth,innerHeight,snowTime,Math.round(innerWidth/13));
   party=party.filter(q=>q.t<1.88);
   for(const q of party){
     q.t+=f;if(q.t<0)continue;
     q.vy+=innerHeight*1.35*f;q.x+=q.vx*f;q.y+=q.vy*f;
     sc.save();sc.globalAlpha=Math.max(0,Math.min(1,(1.88-q.t)*2));sc.translate(q.x,q.y);sc.fillStyle=q.color;sc.rotate(q.toy===undefined?q.ang+q.t*7:.55*Math.sin(q.ang+q.t*5));
     if(q.toy!==undefined&&baubles.naturalWidth>0){const tile=baubles.naturalWidth/4;sc.drawImage(baubles,q.toy%4*tile,Math.floor(q.toy/4)*tile,tile,tile,-q.r,-q.r,2*q.r,2*q.r)}else if(q.type<3)star(sc,q.r);else sc.fillRect(-q.r*.5,-q.r*.65,q.r*Math.cos(q.t*8),q.r*1.45);sc.restore()
   }
   snow.style.zIndex=party.length?5:0
 }
 requestAnimationFrame(frame)
}
let pointer=null;
const xy=e=>{let b=canvas.getBoundingClientRect();return [(e.clientX-b.left)*run.w/b.width,(e.clientY-b.top)*run.h/b.height]};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 if(!e.isTrusted||state!=='play'||e.button!==0)return;
 if(active===0){
   markInput(e,e.pointerType==='touch'?1:e.pointerType==='pen'?3:0);
   e.preventDefault();
   if(document.activeElement!==canvas)canvas.focus({preventScroll:true});
   game.down(...xy(e));return
 }
 if(pointer!==null)return;
 e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture(pointer);canvas.focus({preventScroll:true});game.down(...xy(e))
};
canvas.onpointermove=e=>{if(e.isTrusted&&state==='play'&&(pointer===null||pointer===e.pointerId))game.move?.(...xy(e))};
canvas.onpointerup=e=>{
 if(!e.isTrusted||pointer!==e.pointerId)return;pointer=null;
 if(state==='play')game.up?.(...xy(e));
};
canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.isTrusted&&e.pointerId===pointer){pointer=null;game?.cancel?.()}};
canvas.onpointerleave=()=>{if(state==='play'&&pointer===null)game.move?.(-100,-100)};
document.addEventListener('keydown',e=>{
 if(!e.isTrusted||e.ctrlKey||e.altKey||e.metaKey||state!=='play')return;
 if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();pause();return}
 if(e.target instanceof HTMLButtonElement&&['Enter','Space'].includes(e.code))return;
 if(!/^(Key[QEDA]|Digit[1-4]|Numpad[1-4]|Arrow(Up|Down|Left|Right)|Enter|Space)$/.test(e.code))return;
 e.preventDefault();if(!e.repeat){if(active===0)markInput(e,2);game.key?.(e.code)}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('blur',()=>{pointer=null;pause()});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b||b.disabled)return;
 if(b.hasAttribute('data-game')){enableAudio();sfx('ui');info(Number(b.dataset.game));return}
 switch(b.dataset.act){
 case 'close':closePanel();break;
 case 'start':requestRound(modeIndex);break;
 case 'again':requestRound(active);break;
 case 'home':toLobby();break;
 case 'continue':resume();break;
 }
});
panel.oncancel=e=>{e.preventDefault();closePanel()};
panel.onclick=e=>{if(e.target===panel)closePanel()};
$('#member').onclick=()=>{profile6();soon()};$('#world').onclick=()=>ranking(active);$('#records').onclick=records;$('#loot').onclick=collect;$('#stop').onclick=pause;$('#goBack').onclick=toLobby;
window.addEventListener('resize',size);size();toggleIcons();drawLobby();ping();requestAnimationFrame(frame);
lobbyMusic.sync();

