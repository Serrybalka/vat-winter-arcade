import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {raceStart,raceAdvance} from '../lib/race.mjs';

test('Ват · проход точки приёма уже нельзя изменить, штраф не снижает рекорд',()=>{
  const early=raceAdvance(raceStart(1,121),[[2559,0]],2560);
  assert.equal(early.score,10);
  raceAdvance(early,[],4000);
  assert.deepEqual([early.score,early.peak,early.hearts],[5,10,2]);
  const late=raceAdvance(raceStart(1,121),[[2560,0]],2560);
  assert.deepEqual([late.score,late.hearts],[0,2]);
  assert.throws(()=>raceAdvance(late,[[2559,3]],4000));
  raceAdvance(late,[],10000);
  assert.deepEqual([late.ended,late.done,late.hearts],[true,0,0]);
  assert.throws(()=>raceAdvance(late,[[10100,1]],10100));
});

test('Сани · пересечение между кадрами и движением пальца',()=>{
  const report=t=>raceAdvance(raceStart(2,7),[[t,1]],2000).score;
  assert.equal(report(1000),0);
  assert.equal(report(1620),5);
  assert.equal(report(1650),5);
});

test('Гонки · отклоняем недопустимые команды, не затрагивая предыдущее состояние',()=>{
  for(const game of [1,2]){
    const s=raceStart(game,123);
    const command=game===1?0:1;
    const valid=[100,command];
    for(const bad of [[99,1],[100,1],[120,1],[251,1],[150,command],[150,4],[150,'1'],[150,0.5],[150,1,1],{}]){
      assert.throws(()=>raceAdvance(s,[valid,bad],250));
      assert.deepEqual(s,raceStart(game,123));
    }
    raceAdvance(s,[valid],250);
    assert.throws(()=>raceAdvance(s,[],249));
    assert.throws(()=>raceAdvance(s,[[200,game===1?2:-1]],300));
  }
});

// Run the actual client with a no-op canvas. Send only the input trace in batches.
const source=readFileSync(new URL('../docs/arcade.js',import.meta.url),'utf8');
const noop=()=>{},gradient=()=>({addColorStop:noop});
const context=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient},{get:(v,k)=>v[k]||noop});
const mocks={document:{createElement:()=>({getContext:()=>context}),getElementById:()=>({naturalHeight:1200,naturalWidth:1200})},
  lowMotion:true,vatKeys:[0,1,2,3].map(lane=>({dataset:{lane},classList:{toggle:noop,remove:noop}})),markLane:noop,capsule:noop,caption:noop,backdrop:noop};
for(const game of [1,2])test((game===1?'Ват':'Сани')+' · сервер и клиент совпадают при смене ориентации и на всех 50 уровнях',()=>{
  const fruit=game===1,fn=fruit?'fruit':'sled',next=fruit?'sled':'blocks';
  const code=source.slice(source.indexOf('function '+fn+'('),source.indexOf('function '+next+'('));
  const engine=new Function(...Object.keys(mocks),code+';return '+fn)(...Object.values(mocks));
  let batch=[],ms=0,score=0,done=0,finished=0;
  const seed=0x9dbc72a1;
  let state=raceStart(game,seed);
  const g={w:420,h:550,c:context,eco:2,seed,record:e=>batch.push(e),clock:v=>ms=v,
    set:n=>score=n,level:(n,f)=>done=n-1+(f===1?1:0),finish:()=>finished++,float:noop,audio:noop,amb:noop};
  let client=engine(g);
  const flush=()=>{
    state=raceAdvance(JSON.parse(JSON.stringify(state)),batch,ms);batch=[];
    assert.deepEqual([state.score,state.peak,state.done,state.hearts],[score,score,done,3]);
  };
  for(let n=0;n<300;n++){
    const snap=client.snapshot();
    if(n===151){g.w=900;client=engine(g,structuredClone(snap))}
    const q=(fruit?snap.things:snap.waves)[n];
    if(fruit)client.select(q.lane);
    else if(snap.b!==q.dir)client.key(q.dir<snap.b?'KeyA':'KeyD');
    client.draw((q.hitAt-ms+17+n%89)/1000);
    if(n%7===0||n===299)flush();
  }
  client.draw(1);flush();
  assert.equal(finished,1);
  assert.deepEqual([state.score,state.done,state.ended],[fruit?4800:2425,50,true]);
});
