import {test} from 'node:test';
import assert from 'node:assert/strict';
import {liveStore} from '../lib/live-store.mjs';
import {exchange} from '../lib/arcade.mjs';
import {readDashboard,blockPlayer,restoreRecord,unblockPlayer} from '../lib/moderation.mjs';

function memory(){
 const map=new Map();
 let etag=0;
 return {
   map,
   async getWithMetadata(name){return structuredClone(map.get(name))??null},
   async setJSON(name,data,opts){
     if(opts.onlyIfNew?map.has(name):opts.onlyIfMatch!==map.get(name)?.etag)return {modified:false};
     map.set(name,{data:structuredClone(data),etag:String(++etag)});
     return {modified:true}
   },
   async delete(name){map.delete(name)}
 }
}
test('Две копии сервиса видят один и тот же профиль, старые версии не меняют рабочую таблицу',async()=>{
 const raw=memory(),now=1800000000000;
 const packet={token:'a'.repeat(64),tab:'c'.repeat(24),at:-1,seq:1};
 const {me}=await exchange(raw,packet,()=>now);
 const old=raw.map.get('players.v2').data;
 old.people[me.id].best=[10,20,0,40];
 old.people[me.id].done=[0,1,0,1];
 old.moderation.audit.push({at:now-6000,id:me.id,game:2,name:me.name,score:75,done:2,reason:'Старый журнал'});
 const initial=structuredClone(old);
 const panel=liveStore(raw),game=liveStore(raw);
 const [first,other]=await Promise.all([readDashboard(panel,now),readDashboard(game,now)]);
 assert.deepEqual(first,other);
 assert.deepEqual(raw.map.get('players.v3').data,initial);
 const user=first.users[0];
 const body={id:me.id,revision:user.revision,reason:'Тестовая проверка'};
 const blocked=await blockPlayer(panel,body,now);
 assert.deepEqual(old,initial);
 // A write by an older app changes the retired key only.
 old.people[me.id].best[1]=100;
 delete old.moderation;
 const self=await exchange(game,{...packet,seq:2,board:0},()=>now+1000);
 assert.equal(self.me.blocked,true);
 assert.deepEqual(self.me.best,[10,20,0,40]);
 assert.deepEqual(self.rows,[]);
 const restored=await restoreRecord(panel,{...body,revision:blocked.users[0].revision,entry:first.audit[0].entry},now+1200);
 const updated=await unblockPlayer(panel,{...body,revision:restored.users[0].revision},now+1500);
 assert.deepEqual(updated.users[0].best,[10,20,75,40]);
 assert.deepEqual(updated.users[0].done,[0,1,2,1]);
 assert.equal(updated.blocks.length,2);
 const again=await exchange(game,{...packet,seq:3,board:2},()=>now+2000);
 assert.equal(again.rows[0].score,75);assert.equal(again.me.id,me.id);
 assert(!JSON.stringify(again).includes(body.reason));
 assert(!JSON.stringify(again).includes('Старый журнал'))
});
test('Тестовые обращения не создают новую рабочую таблицу и не могут удалить профили',async()=>{
 const raw=memory(),store=liveStore(raw);
 const packet={token:'a'.repeat(64),tab:'c'.repeat(24),at:-1,seq:1,qa:true,group:'e'.repeat(24)};
 await exchange(store,packet);
 assert.equal(raw.map.size,1);assert(!raw.map.has('players.v3'));
 await exchange(store,{...packet,seq:2,clear:true});
 assert.equal(raw.map.size,0);
 assert.throws(()=>store.delete('players.v2'));
 assert.throws(()=>store.delete('players.v3'));
 const {qa,group,...player}=packet;
 const {me}=await exchange(store,player);
 assert.equal((await readDashboard(store)).users[0].id,me.id);
 assert(raw.map.has('players.v3'));assert(!raw.map.has('players.v2'))
});
