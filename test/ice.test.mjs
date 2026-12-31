import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {iceStart,iceAdvance} from '../lib/ice.mjs';

test('Мозаика · геометрия, темп и неделимость пакета',()=>{
  const s=iceStart(95);
  for(const event of [
    [340,0,0,0],[340,0,6,0],[340,1,0,6],[340,0,-1,0],[340,4,0,0],
    [340,0,3.5,0],[340,0,'3',0],[340,0,3,0,999],[119,0,3,0],[401,0,3,0]
  ])assert.throws(()=>iceAdvance(s,[event],400));
  iceAdvance(s,[],130);
  assert.throws(()=>iceAdvance(s,[[129,0,3,0]],300));
  assert.throws(()=>iceAdvance(s,[],129));
  for(const second of [[220,1,3,0],[470,0,4,4],[470,1,3,2]]){
    assert.throws(()=>iceAdvance(s,[[170,0,3,2],second],500));
    assert.deepEqual(s,{...iceStart(95),ms:130});
  }
  iceAdvance(s,[[300,0,3,0]],300);
  assert.equal(s.score,57);assert.equal(s.done,1);
  assert.throws(()=>iceAdvance(s,[[300,0,3,0]],300));
  assert.throws(()=>iceAdvance(s,[[1479,0,2,2]],1500));
  iceAdvance(s,[],1480);assert.equal(s.level,2);
});
test('Мозаика · сервер меняет раскладку и сохраняет состояние после сериализации',()=>{
  const variants=new Set(),variants2=new Set();
  for(let seed=1;seed<36;seed++){
    const s=iceAdvance(iceStart(seed),[[300,0,3,0]],1500);
    variants.add(s.board);
    const copy=JSON.parse(JSON.stringify(s));
    iceAdvance(copy,[],1520);iceAdvance(s,[],1520);
    assert.deepEqual(copy,s);
    variants2.add(s.tray.join(','));
  }
  assert.equal(variants.size,4);assert(variants2.size>5);
});

// Replay moves produced by the deployed client against a separate, headless rules engine.
const source=readFileSync(new URL('../docs/arcade.js',import.meta.url),'utf8');
const noop=()=>{},canvas=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(target,name)=>target[name]||noop});
const doc={getElementById:()=>({naturalHeight:1024,naturalWidth:1500}),createElement:()=>({getContext:()=>canvas})};
const blocks=new Function('document','lowMotion',source.slice(source.indexOf('function blocks('),source.indexOf('let engine,noiseBuffer'))+';return blocks;')(doc,true);
function trial(seed){
  const events=[];
  let tick=0;
  const g={w:420,h:550,seed,c:canvas,sfx:noop,audio:noop,float:noop,level:noop,set:noop,finish:noop,
    record:e=>events.push(e),clock:ms=>{assert(ms>=tick);tick=ms}};
  const s=iceStart(seed);
  let game=blocks(g);
  return {
    snapshot:()=>game.snapshot(),
    rotate(){g.w=g.w===420?900:420;game=blocks(g,structuredClone(game.snapshot()))},
    play(i,x,y){
      game.draw(.275);
      game.key('Digit'+(i+1));
      const ghost=game.snapshot().ghost;
      assert(ghost);
      for(const [delta,left,right] of [[x-ghost.x,'ArrowLeft','ArrowRight'],[y-ghost.y,'ArrowUp','ArrowDown']]){
        for(let j=0;j<Math.abs(delta);j++)game.key(delta<0?left:right)
      }
      game.key('Space');
      assert.deepEqual(events.at(-1),[tick,i,x,y]);
      const after=game.snapshot();
      iceAdvance(s,[events.at(-1)],tick);
      assert.equal(s.score,after.score);assert.equal(s.peak,after.score);
      assert.equal(s.board,after.board.flat().map(c=>c?c.star?'*':'#':'.').join(''));
      assert.equal(s.rng,after.rng);
      assert.equal(s.done,after.level-(after.stars===after.target?0:1));
      if(after.closing)game.draw(1.46)
    },
    s,events
  }
}
test('Мозаика · 50 уровней от клиента до сервера, смена экрана и повтор пачками',()=>{
  const seed=0xfedcbabe,a=trial(seed);
  for(let j=0;j<239;j++){
    if(j%25===15)a.rotate();
    const {sel,tray}=a.snapshot();
    const {x,y}=tray[sel].hint;
    a.play(sel,x,y)
  }
  assert.equal(a.s.done,50);assert.equal(a.s.score,8113);assert(a.s.ended);
  assert.throws(()=>iceAdvance(a.s,[[a.s.ms+2500,0,0,0]],a.s.ms+2500));
  const b=iceStart(seed);
  for(let i=0;i<a.events.length;i+=9){
    const events=a.events.slice(i,i+9);
    iceAdvance(b,events,events.at(-1)[0])
  }
  assert.deepEqual(b,a.s)
});
test('Мозаика · отклонение от подсказок, новая выдача фигур и проигрыш',()=>{
  let gamesLost=0,newDeals=0;
  for(let seed=71;seed<78;seed++){
    const a=trial(seed);
    for(let n=0;n<40&&!a.s.ended;n++){
      const {board,tray}=a.snapshot();
      const slots=[];
      tray.forEach((p,i)=>{
        if(!p)return;
        for(let y=0;y<=7-p.h;y++)for(let x=0;x<=7-p.w;x++)
          if(p.pts.every(([dx,dy])=>!board[y+dy][x+dx]))slots.push([i,x,y]);
      });
      a.play(...slots[(seed*13+n*19)%slots.length]);
      if(a.s.turn>2&&a.s.turn%3===0)newDeals++
    }
    if(a.s.ended)gamesLost++;
  }
  assert(newDeals>0);assert(gamesLost>0)
});
