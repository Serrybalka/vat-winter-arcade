// Test the actual shipped engines with deterministic input and a stub canvas.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
const source=readFileSync(new URL('../docs/arcade.js',import.meta.url),'utf8');
function part(first,last){
 const a=source.indexOf(first), b=source.indexOf(last,a+first.length);
 assert(a>=0 && b>a);return source.slice(a,b);
}

test('Кнопка · 1 000 101 нажатие, все звания и отсутствие таймера',()=>{
const noop=()=>{};
const lowMotion=true,ctx=new Proxy({}, {get(o,k){if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop:noop});return k in o?o[k]:noop}}),document={getElementById:()=>({}),createElement:()=>({getContext:()=>ctx})};
const word=()=>'',caption=noop;
const {tap,tapRank}=new Function('document','lowMotion','word','caption',part('function tapRank(', '/* Only the current device')+part('function tap(', 'const vatControls=')+';return {tap,tapRank}')(document,lowMotion,word,caption);
let next=0,steps=0,top=0,unique=new Set();
let game=tap({w:420,h:550,c:ctx,sfx:noop,audio:noop,eco:2,set(n){if(n!==next)throw Error('wrong n')},level(l,p){
 if(l!==1+Math.floor(next/100)||p!==(next%100)/100)throw Error('wrong advancement');
 if(next%100===0){unique.add(tapRank(next));top=Math.max(top,tapRank(next).length)}
},finish(){throw Error('should be endless')}});
for(let i=1;i<=1000101;i++){
 next=i;game.key('Space');
 if(i%100===0)game.draw(20);
}
game.draw(500);
assert.equal(unique.size,10002); assert.equal(top,22); assert.equal(tapRank(1000000),"Легенда миллиона"); assert.equal(game.snapshot().points,1000101);
});

test('Ват и сани · 50 уровней, жизни, штрафы и повороты',()=>{
'use strict';

let calls=0;
function noop(){}
function check(...v){if(v.some(z=>typeof z==='number'&&!Number.isFinite(z)))throw Error('Nonfinite coordinate');}
function rad(x,y,r){if(r<0)throw Error('negative arc');check(x,y,r);}
function ell(x,y,rx,ry){if(rx<0||ry<0)throw Error('negative ellipse');check(x,y,rx,ry)}
const ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:(...coords)=>{if(coords[2]<0||coords[5]<0)throw Error('negative gradient');return {addColorStop:noop}},arc:rad,ellipse:ell,drawImage:check},{get(t,k){return t[k]||noop;}});
Object.assign(global,{document:{createElement:()=>({getContext:()=>ctx}),getElementById:()=>({naturalWidth:1254,naturalHeight:1254})},lowMotion:false,vatKeys:[0,1,2,3].map(l=>({dataset:{lane:l},classList:{remove:noop,toggle:noop}})),markLane:noop,capsule:noop,caption:noop,backdrop:noop});
const oldRandom=Math.random;const seed=()=>{let rng=5866777;Math.random=()=>((rng=1664525*rng+1013904223>>>0)/4294967296)};seed()
const fruit=new Function(part('function fruit(', 'function sled(')+';return fruit;')();
const sled=new Function(part('function sled(', 'function blocks(')+';return sled;')();
function setup(fn,w=420){
  const logs=[],levels=[],audio={},finish=[];
  let g={w,h:550,c:ctx,eco:2,set(...args){logs.push(args)},level(l,v){assert(l<=50&&l>=1&&v>=0&&v<=1);const prev=levels.at(-1);if(prev){assert(l===prev[0]||l===prev[0]+1);assert(l!==prev[0]||v>=prev[1]);}levels.push([l,v]);},finish(v){finish.push(v)},audio(e){audio[e]=(audio[e]||0)+1;},amb:noop,burst:noop,float:noop};
  let game=fn(g);
  return {game,g,levels,logs,audio,finish};
}
function schedule(fn,qa){
 const s=qa.game.snapshot(),vat=fn===fruit,seq=vat?s.things:s.waves;
 assert.equal(seq.length,300);
 assert.equal(seq.filter(item=>item[vat?'big':'blue']).length,60);
 for(let l=1;l<=50;l++){
   const chunk=seq.filter(it=>it.level===l);assert.equal(chunk.length,4+Math.floor((l-1)/10));
   assert.equal(chunk.filter(item=>item[vat?'big':'blue']).length,l%5===0?2:1);
   chunk.forEach((v,j)=>{assert.equal(v.slot,j);assert.equal(v.count,chunk.length)});
 }
 for(let i=1;i<seq.length;i++){
   const a=seq[i-1],b=seq[i];
   if(vat){assert(b.lane!==a.lane);assert(a.start<b.start);assert(b.deadline-a.deadline>=.5899);}
   else{assert(!b.danger.includes(b.dir));assert(Math.abs(a.dir-b.dir)<=1);assert(a.d<b.d);assert(b.d-a.d>=1.16999);}
 }
}
function complete(fn){
  let qa=setup(fn);schedule(fn,qa);let {game,g,levels,logs,audio,finish}=qa,vat=fn===fruit,stop=6100,rotations=0;
  let s=game.snapshot(),target=19,lastProgress=0;
  while(!finish.length&&--stop){
   if(s.progress!==lastProgress&&s.progress%19===0&&s.progress<299){
     g.w=g.w===420?900:420;g.eco=(g.eco+1)%3;game=fn(g,JSON.parse(JSON.stringify(s)));rotations++;
     assert.equal(game.snapshot().level,s.level);assert.equal(game.snapshot().progress,s.progress);
   }
   lastProgress=s.progress;
   if(vat){
     const f=s.things[s.progress];if(f){
      if(s.progress%3===0)game.select(f.lane);
      if(s.progress%3===1)game.key(['KeyQ','KeyE','KeyA','KeyD'][f.lane]);
      if(s.progress%3===2)game.down(f.lane%2?g.w-12:12,f.lane<2?60:425);
     }
   }else{
     let q=s.waves[s.progress];if(q&&q.dir!==s.b){
       if(q.index%3===0){game.key(q.dir<s.b?'ArrowLeft':'ArrowRight');}
       else if(q.index%3===1){game.down(q.dir<s.b?20:g.w-20,420);game.up(q.dir<s.b?20:g.w-20,420);}
       else{game.down(g.w*.5,370);game.move(g.w*.5+(q.dir<s.b?-89:89),360);game.up(g.w*.5+(q.dir<s.b?-89:89),360);}
     }
   }
   game.draw(vat?.215:.17);s=game.snapshot();
  }
  assert(stop>0);
  assert.equal(levels.at(-1)[0],50);assert.equal(levels.at(-1)[1],1);
  assert.equal(s.progress,300);assert.equal(s.hearts,3);assert.equal(vat?s.basket:s.stars,300);assert.equal(logs.at(-1)[0],vat?4800:2425);
  for(let l=1;l<=50;l++)assert(levels.some(([n,v])=>n===l&&v===0));
  for(let j=0;j<20;j++)game.draw(.3);assert.equal(finish.length,1);
  
}
function loss(fn){
 let {game,levels,logs,finish}=setup(fn,900);for(let n=0;n<200&&!finish.length;n++)game.draw(.31);
 assert.equal(finish.length,1);assert.equal(game.snapshot().hearts,0);assert(levels.at(-1)[0]<50);assert(logs.every(v=>v[0]>=0));
 
}
function restoreHearts(fn){
 let {game,levels,logs,finish}=setup(fn);let s=game.snapshot(),i=0;
 while(!finish.length&&++i<230){
  if(fn===fruit){
    const f=s.things[s.progress];game.select(s.progress===0?(f.lane^1):f.lane);
  }else{
    let q=s.waves[s.progress],target=s.progress===2?q.danger[0]:q.dir;
    if(target!==s.b)game.key(s.b<target?'KeyD':'KeyA');
  }
  game.draw(.173);s=game.snapshot();
  if(fn===fruit&&s.progress===11||fn===sled&&s.progress===13)break;
 }
 assert.equal(s.hearts,3);assert(logs.some(v=>v[2]==='♥♥'));assert.equal(s.healed,true);
}
for(const fn of [fruit,sled]){
 complete(fn);loss(fn);restoreHearts(fn);
 let qa=setup(fn),s=qa.game.snapshot(),vat=fn===fruit,seq=vat?s.things:s.waves;
 for(let l=1;l<=50;l++){
   let last=seq.find(q=>q.level===l&&q.slot===q.count-1);
   for(const failure of [false,true]){
    const all=JSON.parse(JSON.stringify(s)),progress=seq.indexOf(last);
    Object.assign(all,{progress,level:l,hearts:1,score:400,best:100});
    if(vat){all.t=last.deadline-.12;all.lane=failure?(last.lane^1):last.lane}
    else{
      all.t=(Math.sqrt(1+.0084*last.d)-1)/.0042-.12;
      all.a=all.b=failure?last.danger[0]:last.dir;
      all.history=[{d:last.d-.3,x:all.a}];
    }
    qa.levels.length=0;qa.finish.length=0;
    const run=fn(qa.g,all);run.draw(.146);
    if(failure||l===50)for(let k=0;k<8;k++)run.draw(.18);
    const st=run.snapshot();
    if(failure){
      assert.deepEqual(qa.levels.at(-1),[l,last.slot/last.count]);
      assert.equal(st.hearts,0);assert.equal(qa.finish.length,1);
      if(vat)assert.equal(st.score,400-(last.big?15:5));
    }else{
      assert.deepEqual(qa.levels.at(-1),l===50?[50,1]:[l+1,0]);
      assert.equal(st.hearts,1);assert.equal(qa.finish.length,l===50?1:0);
      if(vat)assert.equal(st.score,400+(last.big?30:10));
    }
   }
 }
 
}

Math.random=oldRandom;
});

test('Мозаика · 50 раскладок тремя способами и 80 случайных партий',()=>{

const noop=()=>{}, fake=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(t,n)=>t[n]||noop});
const document={getElementById:()=>({naturalHeight:1024,naturalWidth:1500}),createElement:()=>({getContext:()=>fake})};
const blocks=new Function('document',part('function blocks(', 'let engine,noiseBuffer')+';return blocks')(document);
const clone=o=>JSON.parse(JSON.stringify(o));
const counts={};
function session(w=420){
 const history=[],finished=[],g={w,h:550,c:fake,sfx:e=>{counts[e]=(counts[e]||0)+1},audio:e=>{counts[e]=(counts[e]||0)+1},amb:noop,set(...v){this.hud=v},level(...v){history.push(v)},float:noop,finish:t=>finished.push(t)};
 return {history,finished,g};
}
const templates={};
for(let mode of ['key','tap','drag']){
  const {g,history,finished}=session();
  let game=blocks(g),total=0,totalLines=0,totalStars=0,turns=0,bonus=0,doubles=0,biggest=0;
  let switchMode=false;
  for(let n=1;n<=50;n++){
    let snap=game.snapshot();assert.equal(snap.level,n);assert.equal(snap.stars,0);
    assert.deepEqual(history.at(-1),[n,0]);assert.equal(snap.turn,0);
    templates[n]=clone(snap);
    let st=snap.score;
    const target=snap.target;assert(target>=1&&target<=7);
    while(!snap.closing){
      if(mode==='key')game.draw(2.9);
      let i=snap.sel,p=snap.tray[i];
      assert(p&&p.hint,'lost route at '+n+'/'+snap.turn+':'+JSON.stringify(p));
      const {x,y}=p.hint;
      const filled=snap.board.map(r=>r.map(v=>!!v));
      for(let [a,b] of p.pts){assert(!filled[b+y][a+x],'hint conflict at '+n+'/'+snap.turn+' '+i);filled[b+y][a+x]=true}
      const rows=filled.map(row=>row.every(Boolean));
      const cols=rows.map((_,x)=>filled.every(r=>r[x]));
      const lines=[...rows,...cols].filter(Boolean).length;
      const caught=snap.board.flatMap((r,y)=>r.filter((v,x)=>v?.star&&(rows[y]||cols[x]))).length;
      const last=snap.stars+caught===target;
      const gain=p.pts.length+lines*10+Math.max(0,lines-1)*10+caught*20+(last?(n%5===0?50:25):0);
      if(last)bonus+=(n%5===0?50:25);
      if(lines>1)doubles++;biggest=Math.max(biggest,lines);
      total+=gain;totalLines+=lines;totalStars+=caught;
      if(mode==='key'){
        game.key('Digit'+(i+1));let gh=clone(game.snapshot().ghost);
        if(snap.turn===1&&n%4===0){
          g.w=g.w===420?900:420;game=blocks(g,clone(game.snapshot()));assert.deepEqual(game.snapshot().ghost,gh);
        }
        for(let l=x-gh.x;l!==0;l-=Math.sign(l))game.key(l<0?'ArrowLeft':'ArrowRight');
        for(let l=y-gh.y;l!==0;l-=Math.sign(l))game.key(l<0?'ArrowUp':'ArrowDown');
        assert.equal(game.snapshot().ghost.ok,true);game.key(n%2===0?'Space':'Enter')
      }else{
        const wide=g.w===900,slot=wide?[700,110+153*i]:[66+135*i,470];
        const d=wide?66.7:50,cx=wide?335:210,cy=wide?271:216,a=wide?.449:.357,f=wide?23.75:26;
        const u=x+p.w/2-3.5,v=y+p.h/2-3.5;
        const k=d*f/(f-v*Math.sin(a));
        const X=cx+k*u,Y=cy+v*k*Math.cos(a);
        game.down(...slot);
        if(mode==='tap'){game.up(...slot);game.down(X,Y);game.up(X,Y)}
        else{
          const y0=wide||Y<77?Y:(Y>128?Y+45:77+(Y-77)/(1-45/96));
          game.move(X,y0);game.up(X,y0)
        }
      }
      turns++;const prev=snap;snap=game.snapshot();
      assert.equal(snap.turn,prev.turn+1,'mode '+mode+' level '+n);
      assert.equal(snap.score,total);assert.equal(snap.lines,totalLines);assert.equal(snap.totalStars,totalStars);
      assert.equal(g.hud[4],snap.stars+' / '+target);assert.equal(g.hud[0],total);
      assert.deepEqual(history.at(-1),[n,snap.stars/target]);
      assert(snap.stars<=target);
      assert.equal(snap.stars+snap.board.flat().filter(x=>x?.star).length,target);
      if(last)assert(snap.closing);
      if(!snap.closing){game.draw(.3);snap=game.snapshot()}
    }
    assert.equal(snap.stars,snap.target,'lost at '+n);assert(snap.closing>snap.time);
    game.key('Space');game.down(230,220);game.up(230,220);assert.equal(game.snapshot().score,total);
    game.draw(.33);if(mode==='key'&&n===5)templates.mid=clone(game.snapshot());
    g.w=g.w===420?900:420;game=blocks(g,clone(game.snapshot()));
    game.draw(.4);game.draw(.44);assert.equal(game.snapshot().level,n);
    game.draw(.28);
    if(n===50){
      assert.deepEqual(history.at(-1),[50,1]);assert.equal(finished.length,1);game.draw(3);assert.equal(finished.length,1);
    }
  }
}
let seed=173;
const R=n=>Math.floor(((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*n);
let lost=0,won=0;
for(let trial=1;trial<=80;trial++){
 const {g,history,finished}=session();
 const n=1+R(50);let game=blocks(g,clone(templates[n]));
 for(let i=0;i<80;i++){
   let snap=game.snapshot();
   if(snap.closing){
      if(snap.stars===snap.target)won++;
      else{
       lost++;game.draw(1);game.draw(1);assert.equal(finished.length,1);assert(finished[0].includes('Ходов больше нет'));
       assert(history.at(-1)[1]<1)
      }
      break
   }
   let p=snap.tray[snap.sel],legal=[];
   for(let x=0;x<=7-p.w;x++)for(let y=0;y<=7-p.h;y++)if(p.pts.every(([a,b])=>!snap.board[y+b][x+a]))legal.push([x,y]);
   let [x,y]=legal[R(legal.length)];
   game.key('Digit'+(snap.sel+1));let gh=clone(game.snapshot().ghost);
   for(let l=x-gh.x;l!==0;l-=Math.sign(l))game.key(l<0?'ArrowLeft':'ArrowRight');
   for(let l=y-gh.y;l!==0;l-=Math.sign(l))game.key(l<0?'ArrowUp':'ArrowDown');
   game.key('Space');assert.equal(game.snapshot().turn,snap.turn+1);
 }
}
assert(lost>0);
});
