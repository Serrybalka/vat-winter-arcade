import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {exchange} from '../lib/arcade.mjs';

function fixture(){
 const state=new Map();
 let counter=0,seq=0,now=1730000000000;
 const store={
  async getWithMetadata(k){return structuredClone(state.get(k))||null},
  async setJSON(k,data,opts){
   if(opts.onlyIfNew?state.has(k):state.get(k)?.etag!==opts.onlyIfMatch)return {modified:false};
   state.set(k,{etag:String(++counter),data:structuredClone(data)});return {modified:true}
  }
 };
 const send=(info={})=>exchange(store,{tab:'a'.repeat(24),token:'c'.repeat(64),at:-1,seq:++seq,...info},()=>now);
 const open=async game=>(await send({at:game,run:{game,op:'open'}})).run;
 const play=(r,until,events=[],op='play')=>({id:r.id,stamp:r.stamp,turn:r.turn+1,op,until,events});
 return {send,open,play,state,tick:ms=>{now+=ms}}
}

test('Старые результаты остаются в личном архиве. Прежняя версия не меняет новую таблицу',async()=>{
 const {send,state,open,play,tick}=fixture();
 const id='b'.repeat(24),key=createHash('sha256').update('c'.repeat(64)).digest('hex');
 const old={people:{[id]:{id,name:'Лис 99',avatar:2,best:[3740,100,50,5],done:[37,1,1,0]}},devices:{[key]:id}};
 state.set('players.v1',{data:old,etag:'old'});
 const r=await send({board:0});
 assert.equal(r.me.id,id);assert.deepEqual(r.me.history.best,old.people[id].best);
 assert.equal(r.rows[0].score,0);assert.equal(r.rows[0].rank,null);
 assert(!('history' in r.rows[0]));
 old.people[id].best[0]=555555;
 const round=await open(0);tick(300);
 const q=await send({board:0,run:play(round,270,[[120,0],[270,0]],'finish')});
 assert.equal(q.me.history.best[0],3740);assert.equal(q.rows[0].score,2);
});
test('Входные данные не содержат полей для назначения очков, уровней и состояния симулятора',async()=>{
 const {send,open,play,tick}=fixture();
 const r=await open(0);tick(500);
 for(const extra of [{done:[1,0,0,0]},{best:[1,0,0,0]},{best:null},{done:0},{score:1},{peak:1},{qa:1},{token:['a'.repeat(64)]},{owner:'bad',run:play(r,100)}]){
   await assert.rejects(send(extra),e=>[400,409].includes(e.status))
 }
 for(const fields of [{score:1},{done:1},{peak:1},{game:2},{seed:123},{ms:10},{s:{}},{events:[[20,0,99]]},{events:[[350,2],[200,0]]},{events:[[20,1.5]]}]){
   await assert.rejects(send({run:{...play(r,400),...fields}}),e=>[400,422].includes(e.status))
 }
 assert.deepEqual((await send()).me.best,[0,0,0,0])
});
test('Партия принадлежит своему игроку, устройству и вкладке. Конфликтующие пакеты не суммируются',async()=>{
 const {send,open,play,tick}=fixture();
 const issued=await send({requestCode:true});
 await send({token:'d'.repeat(64),link:issued.code});
 const a=await open(0);tick(250);
 const run=play(a,250,[[64,0],[236,0]]);
 for(const attrs of [{token:'d'.repeat(64)},{tab:'b'.repeat(24)},{token:'e'.repeat(64)}]){
   await assert.rejects(send({...attrs,run}),{status:409})
 }
 const both=await Promise.all([send({run}),send({run})]);
 assert.deepEqual(both[0].run,both[1].run);assert.equal(both[1].me.best[0],2);
 await assert.rejects(send({run:{...run,events:[[70,0]]}}),{status:409});
 const b=both[0].run;tick(200);
 const next=play(b,450,[[400,2]],'finish');
 await assert.rejects(send({run:{...next,stamp:a.stamp}}),{status:409});
 const end=await send({run:next});assert.equal(end.me.best[0],3);
 await assert.rejects(send({run:play(end.run,450)}),{status:409});
 const newGame=await open(0);
 assert.equal(newGame.score,0);assert.notEqual(newGame.id,a.id);
 await assert.rejects(send({run:next}),{status:409})
});
test('Серверные часы, пауза, срок жизни партии и уже зафиксированное игровое время',async()=>{
 const {send,open,play,tick}=fixture();
 for(let game=0;game<4;game++){
   const a=await open(game);tick(400);
   await assert.rejects(send({run:play(a,40000)}),{status:422});
   const b=(await send({run:play(a,400,[],'pause')})).run;
   tick(60000);
   await assert.rejects(send({run:play(b,61000)}),{status:422});
   const c=(await send({run:{op:'resume',stamp:b.stamp,id:b.id,turn:b.turn+1}})).run;
   await assert.rejects(send({run:play(c,5000)}),{status:422});
   tick(200);
   await assert.rejects(send({run:play(c,390)}),{status:422});
   const d=(await send({run:play(c,570)})).run;
   tick(92000);
   await assert.rejects(send({run:play(d,620)}),{status:409})
 }
});
test('Связь с другим профилем отзывает игровую сессию старого устройства',async()=>{
 const {send,open,play,tick}=fixture();
 const old=await open(0);
 const b=await send({token:'d'.repeat(64),requestCode:true});
 const linked=await send({link:b.code});
 assert.equal(linked.me.id,b.me.id);
 tick(200);
 await assert.rejects(send({run:play(old,170,[[100,1]])}),{status:409});
 assert.equal((await send()).me.best[0],0);
});
