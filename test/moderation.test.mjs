import {test} from 'node:test';
import assert from 'node:assert/strict';
import {exchange} from '../lib/arcade.mjs';
import {readDashboard,resetRecord} from '../lib/moderation.mjs';

const empty=[0,0,0,0],token=c=>c.repeat(64),tab=c=>c.repeat(24);
const command=(r,op,data)=>({id:r.id,stamp:r.stamp,turn:r.turn+1,op,...data});
const play=(r,until,events=[],op='play')=>command(r,op,{until,events});
const burst=Array.from({length:18},(_,i)=>[100*(i+1),0]);
const reset=(user,game)=>({id:user.id,revision:user.revision,game,reason:'Проверка результата'});
// Each read is a detached snapshot. Only the test can inspect the private
// lantern solution, inject conflicts or simulate an older version of the blob.
function fixture(){
  const records=new Map();
  let time=1800000000000,seq=0,writes=0;
  const store={
    async getWithMetadata(k){return structuredClone(records.get(k)??null)},
    async setJSON(k,data,options){
      const current=records.get(k);
      if(current?options.onlyIfMatch!==current.etag:!options.onlyIfNew)return {modified:false};
      records.set(k,{etag:String(++writes),data:structuredClone(data)});
      return {modified:true}
    }
  };
  const raw=()=>records.get('players.v2').data;
  const send=(info={})=>exchange(store,{token:token('a'),tab:tab('d'),seq:++seq,at:-1,...info},()=>time);
  const open=async(game,attrs={})=>(await send({at:game,run:{game,op:'open'},...attrs})).run;
  const read=()=>readDashboard(store,time),user=async()=>(await read()).users[0];
  return {raw,send,open,read,user,store,remove:fields=>resetRecord(store,fields,time),tick:ms=>{time+=ms}}
}

test('Приватные сигналы для каждой игры. Отклонённый ход не меняет счёт и не расходует ход',async()=>{
  const {send,open,tick,raw,read,user}=fixture();
  const moves=[[[20,7]],[[20,5]],[[20,2]],[[320,0,99,1]]];
  for(let game=0;game<4;game++){
    const r=await open(game);tick(500);
    const bad={...play(r,400),score:'value-not-retained'};
    await Promise.all([1,2].map(()=>assert.rejects(send({run:bad}),{status:400})));
    await assert.rejects(send({run:play(r,400),best:[123]}),{status:400});
    await assert.rejects(send({run:play(r,99999)}),{status:422});
    await assert.rejects(send({run:play(r,400,moves[game])}),{status:422});
    const reply=await send({run:play(r,400),board:game});
    assert.equal(reply.run.turn,1);assert.deepEqual(reply.me.best,empty);
    assert.doesNotMatch(JSON.stringify(reply),/moderation|audit|flags|suspect|events|rejections|revision|lastSeen/);
  }
  assert.deepEqual((await user()).flags,[3,3,3,3]);
  const events=(await user()).events;
  assert.equal(events.length,12);
  for(const game of [0,1,2,3]){
    assert.deepEqual(events.filter(e=>e.game===game).map(e=>e.kind),['move','clock','score']);
  }
  assert(events.every(e=>e.suspect&&e.label&&Number.isInteger(e.at)));
  assert(!JSON.stringify(raw()).includes('value-not-retained'));
  assert.doesNotMatch(JSON.stringify(await read()),/devices|seed|runs|stamp|codes|token|solution|digest|receipt/);
});

test('Старая версия, смена вкладки, устаревшие пакеты и чужая партия не создают подозрений',async()=>{
  const {send,open,tick,read}=fixture();
  const r=await open(2);tick(100);
  const other=await send({token:token('b')});
  const forged={...play(r,50000),score:999};
  for(const extra of [{owner:other.me.id},{tab:tab('c')},{token:token('b')},{run:{...forged,stamp:'bad'}}]){
    await assert.rejects(send({run:forged,...extra}),{status:409});
  }
  await assert.rejects(send({best:[0,0,999,0],done:empty}),{status:400});
  const next=(await send({run:play(r,100)})).run;
  await assert.rejects(send({run:forged}),{status:409});
  tick(91000);
  await assert.rejects(send({run:play(next,200)}),{status:409});
  for(const p of (await read()).users){
    assert.deepEqual(p.events,[]);assert.deepEqual(p.flags,empty)
  }
});

test('Ровный ритм учитывается единожды. Огоньки и их исход отделены от срабатываний защиты',async()=>{
  const {send,open,tick,user,raw}=fixture();
  const r=await open(0);tick(2000);
  const run=play(r,2000,burst);
  let reply=await send({run});
  assert.equal(reply.run.challenge.reset,true);
  await send({run});
  for(let i=0;i<3;i++){
    const choice=Object.values(raw().runs)[0].prompt.solution.slice().reverse();
    tick(500);
    reply=await send({run:command(reply.run,'answer',{choice})});
  }
  assert(reply.run.closed);
  assert.deepEqual((await user()).flags,[1,0,0,0]);
  assert.deepEqual((await user()).events.map(e=>e.kind),['failed','retry','retry','rhythm']);
  const next=await open(0);
  let t=0,seed=12;
  const events=Array.from({length:480},()=>[t+=80+((seed=Math.imul(seed,1664525)+1013904223>>>0)%71),0]);
  tick(t);
  const planned=await send({run:play(next,t,events)});
  assert.equal(planned.run.challenge.reset,false);
  const choice=Object.values(raw().runs)[0].prompt.solution.slice();
  tick(600);
  const answer=command(planned.run,'answer',{choice});
  await send({run:answer});await send({run:answer});
  const p=await user();
  assert.equal(p.best[0],480);assert.deepEqual(p.flags,[1,0,0,0]);
  assert.deepEqual(p.events.slice(0,2).map(e=>e.kind),['passed','check']);
  assert.equal(p.events.filter(e=>e.suspect).length,1)
});

test('Последние события ограничены, общий счётчик сохраняется. Объединение только для единственного устройства',async()=>{
  const {open,send,tick,read}=fixture();
  for(let i=0;i<34;i++){
    const r=await open(0);tick(2000);
    await send({run:play(r,2000,burst,'finish')})
  }
  const b=await send({token:token('b'),requestCode:true});
  await send({link:b.code});
  const merged=await read();
  assert.equal(merged.users.length,1);
  assert.deepEqual(merged.users[0].flags,[34,0,0,0]);
  assert.equal(merged.users[0].events.length,32);
  const c=await send({token:token('c'),requestCode:true});
  await send({link:c.code});
  const users=(await read()).users;
  assert.deepEqual(users.find(p=>p.id===b.me.id).flags,[34,0,0,0]);
  assert.deepEqual(users.find(p=>p.id===c.me.id).flags,empty)
});

test('Сброс затрагивает ровно одну игру, закрывает все её партии и сохраняет архив, сигналы и другие игры',async()=>{
  const {open,send,tick,user,raw,remove,read}=fixture();
  const id=(await send({profile:{name:'Рыжий Лис',avatar:10}})).me.id;
  raw().people[id].history={best:[88,12,90,25],done:[1,0,2,1]};
  const race=await open(1);tick(7000);
  const fruit=(await send({run:play(race,7000,[[500,0],[2800,3],[4200,1],[5600,2]])})).run;
  const code=(await send({requestCode:true})).code;
  const device={token:token('b')};
  await send({...device,link:code});
  const paused=await open(1,device);
  const later=(await send({...device,run:play(paused,0,[],'pause')})).run;
  const otherTab={tab:tab('e')};
  const r=await open(0,otherTab);tick(200);
  const tap=(await send({...otherTab,run:play(r,200,[[110,0]])})).run;
  await assert.rejects(send({run:play(fruit,80000)}),{status:422});
  const before=await user(),request=reset(before,1);
  assert.deepEqual(before.best,[1,60,0,0]);assert.deepEqual(before.done,[0,1,0,0]);
  const out=await remove(request),p=out.users[0];
  assert.deepEqual(p.best,[1,0,0,0]);assert.deepEqual(p.done,empty);
  assert.deepEqual(p.flags,before.flags);assert.deepEqual(p.events,before.events);
  assert.match(out.audit[0].entry,/^[0-9a-f]{32}$/);
  assert.deepEqual(out.audit,[{entry:out.audit[0].entry,targetId:id,restored:null,at:out.now,id,name:'Рыжий Лис',game:1,score:60,done:1,reason:request.reason}]);
  await assert.rejects(send({run:play(fruit,7200)}),{status:409});
  await assert.rejects(send({...device,run:command(later,'resume')}),{status:409});
  tick(200);
  const reply=await send({...otherTab,run:play(tap,400,[[350,0]]),board:1});
  assert.equal(reply.run.score,2);assert.equal(reply.rows[0].score,0);
  assert.equal(reply.me.history.best[1],12);
  assert(!JSON.stringify(reply).includes(request.reason));
  assert.equal((await read()).audit.length,1)
});

test('Устаревшая ревизия, гонка за запись и повторный запрос не снимают новый результат',async()=>{
  const {open,send,user,tick,remove,read}=fixture();
  const r=await open(0);tick(400);
  const first=(await send({run:play(r,100,[[80,0]])})).run;
  const stale=reset(await user(),0);
  const competition=await Promise.allSettled([
    send({run:play(first,400,[[330,0]])}),remove(stale)
  ]);
  assert.equal(competition[0].status,'fulfilled');
  assert.equal(competition[1].reason.status,409);
  assert.equal((await user()).best[0],2);assert.equal((await read()).audit.length,0);
  const req=reset(await user(),0);
  await send(); // a presence update alone is not a reason to block a reset
  const attempts=await Promise.allSettled([remove(req),remove(req)]);
  assert.equal(attempts.filter(x=>x.status==='fulfilled').length,1);
  assert.equal(attempts.find(x=>x.status==='rejected').reason.status,409);
  assert.equal((await read()).audit.length,1);
  const again=await open(0);tick(400);
  await send({run:play(again,400,[[80,0],[330,0]])});
  await assert.rejects(remove(req),{status:409});
  assert.equal((await user()).best[0],2)
});

test('Обратная совместимость, срок онлайн, проверка ввода и отдельные тестовые группы',async()=>{
  const {open,send,user,tick,remove,read,raw}=fixture();
  assert.deepEqual((await read()).users,[]);
  await open(0,{qa:true,group:tab('f')});
  assert.deepEqual((await read()).users,[]);
  await send();
  delete raw().moderation;
  const p=await user(),req=reset(p,0);
  assert(p.online);assert.equal(p.lastSeen,(await read()).now);
  assert.deepEqual(p.flags,empty);
  tick(45000);assert.equal((await user()).online,false);
  for(const fields of [{game:4},{game:'2'},{reason:' '},{reason:'abc\nxyz'},{reason:'z'.repeat(161)},
    {id:'constructor'},{revision:null}]){
    await assert.rejects(remove({...req,...fields}),{status:400})
  }
  await assert.rejects(remove({...req,id:tab('a')}),{status:404});
  await assert.rejects(remove(req),{status:409});
  assert.deepEqual((await read()).audit,[])
});

test('Старый профиль сохраняет дату активности, сброс в заполненном журнале вытесняет самую раннюю запись',async()=>{
  const {open,send,tick,user,remove,raw}=fixture();
  const r=await open(0);tick(300);
  await send({run:play(r,300,[[150,0]])});
  delete raw().moderation;
  const before=await user();
  tick(100000);await send({token:token('b')});
  assert.equal((await user()).lastSeen,before.lastSeen);
  assert.equal((await user()).revision,before.revision);
  raw().moderation.audit=Array.from({length:100},(_,i)=>({
    at:before.lastSeen-i,id:before.id,name:before.name,game:0,score:100-i,done:0,reason:'Проверка '+i
  }));
  const {audit}=await remove(reset(before,0));
  assert.equal(audit.length,100);
  assert.equal(audit[0].reason,'Проверка результата');
  assert.equal(audit.at(-1).reason,'Проверка 98')
});
