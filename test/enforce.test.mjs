import {test} from 'node:test';
import assert from 'node:assert/strict';
import {exchange} from '../lib/arcade.mjs';
import {readDashboard,blockPlayer,unblockPlayer,resetRecord,restoreRecord} from '../lib/moderation.mjs';

const reason='Скрытое пояснение администратора';
const finish=({id,stamp})=>({at:0,run:{op:'finish',id,stamp,turn:1,events:[[120,0]],until:200}});
function fixture(){
  let now=1800000000000,seq=0,state=null,version=0,onWrite;
  const store={
    async getWithMetadata(key){return key==='players.v2'?structuredClone(state):null},
    async setJSON(key,data,options){
      assert.equal(key,'players.v2');
      if(onWrite){const act=onWrite;onWrite=null;await act()}
      if(options.onlyIfNew?state:state?.etag!==options.onlyIfMatch)return {modified:false};
      state={data:structuredClone(data),etag:String(++version)};
      return {modified:true}
    }
  };
  const send=(device,attrs={})=>exchange(store,{
    token:device.repeat(64),tab:'0'.repeat(24),seq:++seq,at:-1,...attrs
  },()=>now);
  const open=async(device,game=0)=>(await send(device,{at:game,run:{op:'open',game}})).run;
  async function moderate(fn,id,attrs={}){
    const {revision}=(await readDashboard(store,now)).users.find(p=>p.id===id);
    return fn(store,{id,revision,reason,...attrs},now)
  }
  return {send,open,moderate,tick:()=>now+=400,db:()=>state.data,intercept:fn=>onWrite=fn}
}

test('Блокировка на двух устройствах отзывает код и партии навсегда, снятие разрешает новую игру',async()=>{
  const {send,open,moderate,tick,db}=fixture();
  const {me:{id},code}=await send('a',{requestCode:true});
  assert.equal((await send('b',{link:code})).me.id,id);
  const {me:other,code:valid}=await send('c',{requestCode:true});
  const {code:old}=await send('b',{requestCode:true});
  const first=await open('a'),second=await open('b');
  tick();
  await moderate(blockPlayer,id);
  const snapshot=structuredClone(db());
  for(const [device,run] of [['a',first],['b',second]]){
    for(let i=0;i<4;i++)await assert.rejects(open(device,i),{status:423});
    for(const action of [finish(run),{requestCode:true},{profile:{name:'Новый ник',avatar:1}},{link:valid}]){
      await assert.rejects(send(device,{owner:other.id,...action}),err=>err.status===423&&!err.message.includes(reason));
    }
  }
  await assert.rejects(send('c',{link:old}),{status:409});
  assert.deepEqual(db(),snapshot);
  await moderate(unblockPlayer,id);
  await assert.rejects(send('c',{link:old}),{status:409});
  for(const [device,run] of [['a',first],['b',second]]){
    await assert.rejects(send(device,finish(run)),{status:409});
    const fresh=await open(device);
    assert.notEqual(fresh.id,run.id);
    tick();
    const {me}=await send(device,finish(fresh));
    assert.equal(me.id,id);assert.equal(me.best[0],1);assert.equal('blocked' in me,false)
  }
  assert.equal((await send('d',{link:valid})).me.id,other.id);
  const again=await send('b',{requestCode:true,profile:{name:'Снова в игре',avatar:8}});
  assert.equal((await send('e',{link:again.code})).me.name,'Снова в игре')
});

test('Даже при старых вкладках и коде игрок скрыт во всех рейтингах и видит только своё ограничение',async()=>{
  const {send,db,moderate}=fixture();
  const {me:{id},code}=await send('a',{at:3,requestCode:true});
  const {me:peer}=await send('b',{at:1});
  db().people[id].best=[70,80,90,100];
  db().people[peer.id].best=[6,7,8,9];
  db().moderation.users[id].block={at:1800000000000,reason};
  await assert.rejects(send('b',{link:code}),err=>err.status===409&&!err.message.includes('блок'));
  for(let board=0;board<4;board++){
    const self=await send('a',{at:board,board});
    assert.equal(self.me.blocked,true);
    assert.deepEqual(self.me.best,[70,80,90,100]);
    assert.deepEqual(self.me.ranks,[null,null,null,null]);
    const other=await send('b',{at:1,board});
    assert.deepEqual(other.me.ranks,[1,1,1,1]);
    assert.ok(!JSON.stringify(other).includes(id));
    assert.equal('blocked' in other.me,false);
    for(const reply of [self,other]){
      assert.equal(reply.total,1);assert.equal(reply.playing,1);assert.equal(reply.online,1);
      assert.deepEqual(reply.counts,[0,1,0,0]);
      assert.deepEqual(reply.rows.map(p=>[p.id,p.rank,p.online]),[[peer.id,1,true]]);
      assert.doesNotMatch(JSON.stringify(reply),/Скрытое|reason|nonce|moderation|flags|revision|events|lastSeen/);
    }
  }
  await moderate(unblockPlayer,id);
  const again=await send('b',{board:3});
  assert.equal(again.total,2);assert.deepEqual(again.me.ranks,[2,2,2,2]);
  assert.equal(again.rows[0].id,id);assert.equal(again.rows[0].score,100);
  assert.ok(!JSON.stringify(again).includes(reason))
});

test('При конфликте записи результата с блокировкой повторная попытка проверяет права заново',async()=>{
  const {send,open,tick,db,moderate,intercept}=fixture();
  const {me:{id}}=await send('a');
  const run=await open('a');tick();
  intercept(()=>moderate(blockPlayer,id));
  await assert.rejects(send('a',finish(run)),{status:423});
  assert.equal(db().people[id].best[0],0);
  assert.equal((await send('a')).me.blocked,true);
  await moderate(unblockPlayer,id);
  await assert.rejects(send('a',finish(run)),{status:409})
});

test('Восстановление следует за объединением профилей только при уходе последнего устройства',async()=>{
  for(const shared of [false,true]){
    const {send,db,moderate}=fixture();
    const {me:{id},code}=await send('a',{requestCode:true});
    if(shared)await send('b',{link:code});
    const dest=await send('c',{requestCode:true});
    db().people[id].best[2]=360;
    const {audit:[{entry}]}=await moderate(resetRecord,id,{game:2});
    await send('a',{link:dest.code});
    const target=shared?id:dest.me.id;
    const result=await moderate(restoreRecord,target,{entry});
    assert.equal(result.audit[0].id,id);assert.equal(result.audit[0].targetId,target);
    assert.equal((await send(shared?'b':'a')).me.best[2],360);
    if(shared)assert.equal((await send('c')).me.best[2],0)
  }
});
