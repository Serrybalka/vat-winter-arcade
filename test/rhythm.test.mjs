import {test} from 'node:test';
import assert from 'node:assert/strict';
import {exchange} from '../lib/arcade.mjs';

// No browser, network or production data. Device, store and clock are isolated per run.
// Only this in-memory store knows the answer used to model a successful confirmation.
async function session(){
  const records=new Map();
  let time=1800000000000, sequence=0, prev;
  const store={
    async getWithMetadata(key){return structuredClone(records.get(key)??null)},
    async setJSON(key,data,options){
      const version=records.get(key)?.etag;
      assert(version?options.onlyIfMatch===version:options.onlyIfNew);
      records.set(key,{etag:'v'+sequence,data:structuredClone(data)});
      return {modified:true}
    }
  };
  const submit=async(run,overrides={})=>{
    const packet={token:'d'.repeat(64),tab:'b'.repeat(24),at:0,board:0,
                  seq:++sequence,run,...overrides};
    const result=await exchange(store,packet,()=>time);
    if(result.run)prev=result.run;
    return result;
  };
  const move=(op,data={})=>({id:prev.id,turn:prev.turn+1,stamp:prev.stamp,op,...data});
  const advance=async (events,op='play')=>{
    const until=events.at(-1)?.[0]??prev.ms;
    time+=until-prev.ms;
    return submit(move(op,{events,until}))
  };
  const secret=()=>Object.values(records.get('players.v2').data.runs)[0].prompt.solution.slice();
  async function answer(valid,ms=1200){
    const choice=secret();
    if(!valid)choice.reverse();
    time+=ms;
    return submit(move('answer',{choice}))
  }
  await submit({op:'open',game:0});
  return {advance,submit,move,answer,tick:ms=>{time+=ms},ticket:()=>prev}
}
function generator(seed){
  return n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)*n/4294967296)|0
}
function hand(n,mode,seed=713){
  const rand=generator(seed);
  let t=0;
  return Array.from({length:n},(_,i)=>{
    if(mode===0)t+=77+rand(57);                 // one hand at about 9.5 Hz
    if(mode===1)t+=40+rand(37);                 // alternating fingers, about 17 Hz
    if(mode===2)t+=i%2?rand(24):92+rand(44);   // near-simultaneous pairs
    if(mode===3)t+=125+rand(81);                // separate keystrokes
    if(mode===4&&i%2===0)t+=101+rand(40);       // paired events with identical timestamps
    if(i>0&&i%67===0)t+=400+rand(700);
    return [t,mode===2||mode===4?1:mode]
  })
}
function repeat(intervals,n,start=0){
  let t=start;
  return Array.from({length:n},(_,i)=>[t+=intervals[i%intervals.length],i%4])
}

test('Кнопка · быстрые ручные ритмы, парные касания и клавиатура',async()=>{
  for(let mode=0;mode<5;mode++)for(let seed=1;seed<=24;seed++){
    const run=await session(),stream=hand(225,mode,seed);
    let response;
    for(let i=0;i<stream.length;i+=40){
      response=await run.advance(stream.slice(i,i+40),i+40>=stream.length?'finish':'play');
      assert(!response.run.challenge, 'mode='+mode+' seed='+seed+' index='+i);
      assert.equal(response.me.best[0],Math.min(i+40,stream.length));
    }
    assert(response.run.closed);
    assert.equal(response.me.done[0],2);assert.equal(response.rows[0].score,225)
  }
});

test('Кнопка · регулярный, циклический и слишком быстрый ввод, от 1 до 32 событий в пакете',async()=>{
  const batches=[1,3,7,32];
  for(const rhythm of [[98],[98,99,100,101],[80,210],[90,147,180],[68,129,231,157,92,134],[42,16,24,1,16,11,26,18,8,2]]){
    for(const count of batches){
      const run=await session(),taps=repeat(rhythm,32);
      let accepted=0,response;
      for(let i=0;i<taps.length;i+=count){
        response=await run.advance(taps.slice(i,i+count));
        if(response.run.challenge)break;
        accepted=response.run.score;
      }
      assert.equal(response.run.challenge?.reset,true);
      assert.equal(response.me.best[0],accepted);assert.equal(response.run.score,accepted);
      assert.equal(response.rows[0].score,accepted);
      const next=await run.answer(true);
      assert.equal(next.run.score,accepted);assert(!next.run.challenge);
      assert.equal(next.me.best[0],accepted);
    }
  }
});

test('Кнопка · пауза сохраняет историю ритма, выход отбрасывает неподтверждённую серию',async()=>{
  const run=await session(),taps=repeat([100],23);
  let res=await run.advance(taps.slice(0,10),'pause');
  assert(res.run.paused);
  run.tick(18000);
  await run.submit(run.move('resume'));
  res=await run.advance(taps.slice(10),'finish');
  assert(res.run.closed);assert.equal(res.me.best[0],10);assert.equal(res.run.score,10);
  await assert.rejects(run.advance([[3500,0]]),{status:409});
  await run.submit({op:'open',game:0});
  res=await run.advance(hand(17,0));
  assert.equal(res.me.best[0],17);assert(!res.run.challenge)
});

test('Кнопка · обычный длинный раунд требует проверки, ответ одноразовый, зачёт строго один раз',async()=>{
  const run=await session();
  const prior=await run.advance(hand(155,0));
  const pending=await run.advance(hand(500,0).slice(155));
  assert.equal(pending.run.challenge.reset,false);
  assert.equal(pending.run.challenge.retry,false);
  assert.deepEqual(Object.keys(pending.run.challenge).sort(),['pictures','reset','retry']);
  assert.equal(new Set(pending.run.challenge.pictures).size,6);
  assert(!/"(?:solution|receipt|pending|deltas)"/.test(JSON.stringify(pending)));
  assert.equal(pending.me.best[0],prior.me.best[0]);assert.equal(pending.run.score,155);
  const old=run.move('answer',{choice:[1,1,1]});
  await assert.rejects(run.submit(run.move('answer',{choice:[2,2,4]})),{status:422});
  await assert.rejects(run.advance([[pending.run.ms+499,0]]),{status:422});
  let result=await run.answer(false);
  assert(result.run.challenge.retry);assert.equal(result.me.best[0],155);
  await assert.rejects(run.submit(old),{status:409});
  result=await run.answer(true);
  assert.equal(result.me.best[0],500);assert.equal(result.me.done[0],5);
  assert.equal(result.run.score,500);assert(!result.run.challenge);
  const after=await run.advance([[result.run.ms+560,0]],'finish');
  assert.equal(after.rows[0].score,501);
  assert(after.run.closed)
});

test('Кнопка · преждевременный, неверный и просроченный ответы не дают очков',async()=>{
  const run=await session();
  const p=await run.advance(hand(500,3));
  assert(p.run.challenge);
  const a=await run.answer(true,50);assert(a.run.challenge.retry);
  const b=await run.answer(true,121000);assert(b.run.challenge.retry);
  const c=await run.answer(false);assert(c.run.closed);
  assert.equal(c.me.best[0],0);assert.equal(c.run.score,0);assert(!c.run.challenge);
  assert.equal(c.me.done[0],0);assert.equal(c.me.ranks[0],null);
  await assert.rejects(run.submit(run.move('answer',{choice:[1,2,3]})),{status:409})
});

test('Кнопка · повторы пакетов, баллы извне, подмена события, часов, пользователя и вкладки',async()=>{
  const run=await session();
  run.tick(1500);
  const first=run.move('play',{events:hand(10,0),until:1500});
  const reply=await run.submit(first);
  const retry=await run.submit(first);
  assert.deepEqual(retry.run,reply.run);assert.equal(retry.me.best[0],10);
  await assert.rejects(run.submit({...first,events:[]}),{status:409});
  const next=run.move('play',{events:[[1631,0]],until:1700});
  for(const extra of [{score:100},{best:[777,0,0,0]},{done:[1,0,0,0]}]){
    await assert.rejects(run.submit(next,extra),{status:400});
    await assert.rejects(run.submit({...next,...extra}),{status:400})
  }
  for(const changed of [{tab:'e'.repeat(24)},{token:'c'.repeat(64)},{owner:'unknown'}]){
    await assert.rejects(run.submit(next,changed),{status:409})
  }
  for(const event of [[1499,0],[1631,9],[1631,1,2],[9999,3],['1631',1],[1611.5,2]]){
    await assert.rejects(run.submit({...next,events:[event]}),{status:422})
  }
  await assert.rejects(run.submit({...next,until:5000}),{status:422});
  run.tick(200);
  const good=await run.submit(next);
  assert.equal(good.me.best[0],11);assert.equal(good.rows[0].score,11);
  assert.equal(good.total,1)
});
