import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  readDashboard,resetRecord,restoreRecord,blockPlayer,unblockPlayer,transferResets
} from '../lib/moderation.mjs';

const key='players.v2',first='a'.repeat(24),second='b'.repeat(24),third='c'.repeat(24);
const best=[730,510,260,125],done=[7,12,8,2],start=1800000000000;
const profile=id=>({id,name:'Зимний '+id.at(0),avatar:0,best:[...best],done:[...done],history:{best:[9,10,11,12],done:[0,1,1,1]}});
const lookup=(d,id=first)=>d.users.find(p=>p.id===id);
const input=(d,fields={},id=first)=>({id,revision:lookup(d,id).revision,reason:'Проверка владельца',...fields});
function fixture(){
  let data={
    people:{[first]:profile(first),[second]:profile(second),[third]:profile(third)},
    devices:{one:first,two:first,other:second},codes:{primary:{id:first,until:start+1e4},other:{id:second,until:start+1e4}},
    tabs:{a:{id:first,at:0,t:start,key:'one'},b:{id:first,at:1,t:start,key:'two'},c:{id:second,at:0,t:start,key:'other'}},
    runs:{a:{user:first,game:0,mode:'check'},b:{user:first,game:1,mode:'pause'},c:{user:second,game:0,mode:'play'}},
    moderation:{users:{[first]:{flags:[1,2,3,4],events:[{at:start,game:0,kind:'rhythm',suspect:true}]}},audit:[]}
  };
  let version=1,now=start;
  const store={
    async getWithMetadata(name){
      assert.equal(name,key);
      return {data:structuredClone(data),etag:String(version)}
    },
    async setJSON(name,snapshot,options){
      assert.equal(name,key);
      if(options.onlyIfMatch!==String(version))return {modified:false};
      data=structuredClone(snapshot);version++;
      return {modified:true}
    }
  };
  return {
    read:()=>readDashboard(store,now),
    run:(fn,params)=>fn(store,params,now),
    raw:()=>structuredClone(data),
    change:fn=>{fn(data);version++},
    tick:()=>now+=1000
  }
}

test('Восстановление возвращает баллы и пройденные этапы для каждой из четырёх игр',async()=>{
  for(let game=0;game<4;game++){
    const f=fixture(),before=await f.read(),original=f.raw();
    const reset=await f.run(resetRecord,input(before,{game}));
    const audit=reset.audit[0];
    assert.match(audit.entry,/^[a-f0-9]{32}$/);assert.equal(audit.targetId,first);assert.equal(audit.restored,null);
    assert.equal(lookup(reset).best[game],0);assert.equal(lookup(reset).done[game],0);
    const now=f.tick();
    const req=input(reset,{entry:audit.entry,reason:'  Ошибочное обнуление  '});
    const result=await f.run(restoreRecord,req);
    assert.equal(result.audit.length,1);
    const row=result.audit[0];
    assert.deepEqual({...row,restored:null},audit);
    assert.equal(row.restored.at,now);assert.equal(row.restored.reason,'Ошибочное обнуление');
    assert.equal(row.restored.priorScore,0);assert.equal(row.restored.priorDone,0);
    assert.equal(row.restored.score,best[game]);assert.equal(row.restored.done,done[game]);
    assert.deepEqual(lookup(result).best,best);assert.deepEqual(lookup(result).done,done);
    assert.notEqual(lookup(result).revision,lookup(reset).revision);
    assert.notEqual(lookup(result).revision,lookup(before).revision);
    assert.deepEqual(f.raw().people,original.people);
    assert.deepEqual(lookup(result,second),lookup(before,second));
    assert.deepEqual(lookup(result).flags,lookup(before).flags);
    assert.deepEqual(lookup(result).events,lookup(before).events);
    assert.deepEqual(await f.read(),result);
    await assert.rejects(f.run(restoreRecord,req),{status:409});
    await assert.rejects(f.run(restoreRecord,input(result,{entry:row.entry})),{status:409});
    assert.deepEqual(await f.read(),result)
  }
});

test('После новой игры сервер берёт лучшие баллы и максимальный уровень независимо',async()=>{
  for(const [score,level] of [[720,8],[420,15],[700,17],[510,12],[0,0]]){
    const f=fixture(),reset=await f.run(resetRecord,input(await f.read(),{game:1}));
    const extra={entry:reset.audit[0].entry};
    f.change(db=>{
      db.people[first].best[1]=score;
      db.people[first].done[1]=level
    });
    if(score||level)await assert.rejects(f.run(restoreRecord,input(reset,extra)),{status:409});
    const result=await f.run(restoreRecord,input(await f.read(),extra));
    assert.equal(lookup(result).best[1],Math.max(score,best[1]));
    assert.equal(lookup(result).done[1],Math.max(level,done[1]));
    const row=result.audit[0].restored;
    assert.equal(row.priorScore,score);assert.equal(row.priorDone,level);
    assert.equal(row.score,lookup(result).best[1]);assert.equal(row.done,lookup(result).done[1])
  }
});

test('При нескольких обнулениях одной игры в один момент применяется выбранная запись',async()=>{
  const f=fixture(),one=await f.run(resetRecord,input(await f.read(),{game:3}));
  f.change(db=>{db.people[first].best[3]=90;db.people[first].done[3]=1});
  const two=await f.run(resetRecord,input(await f.read(),{game:3}));
  assert.equal(two.audit[0].at,one.audit[0].at);
  const old=one.audit[0].entry,recent=two.audit[0].entry;
  assert.notEqual(old,recent);
  const low=await f.run(restoreRecord,input(two,{entry:recent}));
  assert.equal(lookup(low).best[3],90);assert.equal(lookup(low).done[3],1);
  assert(low.audit[0].restored);assert.equal(low.audit[1].restored,null);
  const high=await f.run(restoreRecord,input(low,{entry:old}));
  assert.equal(lookup(high).best[3],125);assert.equal(lookup(high).done[3],2);
  assert.equal(high.audit[1].restored.priorScore,90);assert.equal(high.audit[1].restored.priorDone,1);
  assert.deepEqual(high.audit[0],low.audit[0]);
  const again=await f.run(resetRecord,input(high,{game:3}));
  await assert.rejects(f.run(restoreRecord,input(again,{entry:old})),{status:409});
  assert.equal(lookup(await f.read()).best[3],0)
});

test('Старое обнуление без идентификатора сохраняет адрес после появления новых записей',async()=>{
  const f=fixture(),old={at:start-5000,id:first,name:'Старое имя',game:1,score:650,done:13,reason:'Старый журнал'};
  f.change(db=>{db.moderation.audit.push(old);db.people[first].best[1]=0;db.people[first].done[1]=0});
  const before=await f.read(),entry=before.audit[0].entry;
  assert.match(entry,/^[a-f0-9]{32}$/);
  assert.equal((await f.read()).audit[0].entry,entry);
  const later=await f.run(resetRecord,input(before,{game:0},second));
  assert.equal(later.audit[1].entry,entry);
  const out=await f.run(restoreRecord,input(later,{entry}));
  assert.equal(lookup(out).best[1],650);assert.equal(lookup(out).done[1],13);
  assert.equal(out.audit[1].name,'Старое имя');assert.equal(out.audit[0].restored,null);
  assert.deepEqual(await f.read(),out)
});

test('Запись после объединения профилей доступна только конечному владельцу',async()=>{
  const f=fixture(),d=await f.run(resetRecord,input(await f.read(),{game:2})),entry=d.audit[0].entry;
  await assert.rejects(f.run(restoreRecord,input(d,{entry},second)),{status:404});
  f.change(db=>{
    transferResets(db,first,second);delete db.people[first];
    transferResets(db,second,third);delete db.people[second];
    db.people[third].best[2]=30;db.people[third].done[2]=1
  });
  const next=await f.read();
  assert.equal(next.audit[0].id,first);assert.equal(next.audit[0].targetId,third);
  assert.equal(next.audit[0].entry,entry);
  await assert.rejects(f.run(restoreRecord,input(d,{entry})),{status:404});
  const result=await f.run(restoreRecord,input(next,{entry},third));
  assert.equal(lookup(result,third).best[2],260);assert.equal(lookup(result,third).done[2],8);
  assert.equal(result.audit[0].id,first);assert.equal(result.audit[0].restored.priorScore,30)
});

test('Профиль закрывается на всех устройствах, восстановление из журнала не снимает блокировку',async()=>{
  const f=fixture(),initial=await f.read(),before=f.raw();
  const req=input(initial,{reason:'  Подозрительная серия  '});
  const locked=await f.run(blockPlayer,req);
  assert.equal(lookup(locked).online,false);assert.equal(lookup(locked).block.reason,'Подозрительная серия');
  assert.equal(lookup(locked).block.at,start);
  assert.deepEqual(lookup(locked).best,best);assert.deepEqual(lookup(locked).done,done);
  assert.deepEqual(lookup(locked,second),lookup(initial,second));
  assert.deepEqual(locked.audit,[]);assert.equal(locked.blocks.length,1);
  assert.equal(locked.blocks[0].blocked,true);assert.equal(locked.blocks[0].id,first);
  assert.equal(locked.blocks[0].name,lookup(initial).name);assert.equal(locked.blocks[0].at,start);
  assert.equal(locked.blocks[0].reason,'Подозрительная серия');
  const db=f.raw();
  assert.deepEqual(db.people,before.people);assert.deepEqual(db.devices,before.devices);
  assert.deepEqual(db.codes,{other:before.codes.other});
  assert.deepEqual(db.runs,{c:before.runs.c});
  assert.deepEqual(db.tabs,{c:before.tabs.c});
  await assert.rejects(f.run(blockPlayer,input(locked)),{status:409});
  const reset=await f.run(resetRecord,input(locked,{game:2}));
  const restored=await f.run(restoreRecord,input(reset,{entry:reset.audit[0].entry}));
  assert.deepEqual(lookup(restored).block,lookup(locked).block);
  assert.deepEqual(restored.blocks,locked.blocks);
  const at=f.tick(),open=await f.run(unblockPlayer,input(restored,{reason:'Ручная проверка пройдена'}));
  assert.equal(lookup(open).block,null);assert.equal(lookup(open).online,false);
  assert.equal(open.blocks.length,2);assert.equal(open.blocks[0].at,at);assert.equal(open.blocks[0].blocked,false);
  assert.equal(open.blocks[0].reason,'Ручная проверка пройдена');assert.deepEqual(open.blocks[1],locked.blocks[0]);
  assert.deepEqual(open.audit,restored.audit);
  for(const k of ['codes','runs','tabs'])assert.deepEqual(f.raw()[k],db[k]);
  assert.deepEqual(f.raw().people,before.people);
  await assert.rejects(f.run(unblockPlayer,input(open)),{status:409});
  await assert.rejects(f.run(blockPlayer,req),{status:409})
});

test('Устаревшие, чужие и некорректные запросы не меняют данные',async()=>{
  const f=fixture(),out=await f.run(resetRecord,input(await f.read(),{game:1}));
  const entry=out.audit[0].entry,before=f.raw();
  for(const fn of [restoreRecord,blockPlayer,unblockPlayer]){
    const params=input(out,fn===restoreRecord?{entry}:{});
    for(const bad of [{id:'wrong'},{revision:undefined},{reason:123},{reason:'ab'},{reason:'a'.repeat(161)},{reason:'Две\nстроки'}]){
      await assert.rejects(f.run(fn,{...params,...bad}),{status:400})
    }
    await assert.rejects(f.run(fn,{...params,id:'e'.repeat(24)}),{status:404});
    await assert.rejects(f.run(fn,{...params,revision:'0'.repeat(64)}),{status:409})
  }
  for(const value of [null,{},'x','0'.repeat(33)])await assert.rejects(f.run(restoreRecord,input(out,{entry:value})),{status:400});
  await assert.rejects(f.run(restoreRecord,input(out,{entry:'f'.repeat(32)})),{status:404});
  await assert.rejects(f.run(restoreRecord,input(out,{entry},second)),{status:404});
  assert.deepEqual(f.raw(),before)
});

test('Сравнение версий не даёт провести две разные команды на одном снимке профиля',async()=>{
  const f=fixture(),d=await f.run(resetRecord,input(await f.read(),{game:0}));
  const restore=input(d,{entry:d.audit[0].entry}),ban=input(d);
  const result=await Promise.allSettled([f.run(restoreRecord,restore),f.run(blockPlayer,ban)]);
  assert.equal(result.filter(x=>x.status==='fulfilled').length,1);
  assert.equal(result.find(x=>x.status==='rejected').reason.status,409);
  const after=await f.read();
  assert.equal(Number(!!after.audit[0].restored)+after.blocks.length,1);
  assert.equal(lookup(after).best[0],after.audit[0].restored?730:0)
});

test('Правки разных игроков при одновременной записи обе сохраняются',async()=>{
  const f=fixture(),d=await f.run(resetRecord,input(await f.read(),{game:0}));
  const restore=input(d,{entry:d.audit[0].entry}),ban=input(d,{},second);
  await Promise.all([f.run(restoreRecord,restore),f.run(blockPlayer,ban)]);
  const after=await f.read();
  assert(lookup(after,second).block);assert.equal(lookup(after).block,null);
  assert.equal(lookup(after).best[0],730);assert(after.audit[0].restored);
  assert.equal(after.blocks[0].id,second)
});
