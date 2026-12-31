import {randomBytes} from 'node:crypto';
import {exchange} from './arcade.mjs';

// A practice table is built exclusively by the game's own scoring code in RAM.
// The public game store is never supplied to this module.
async function generate(now){
  const mem=new Map();
  let rev=0,seq=0;
  const store={
    async getWithMetadata(name){return structuredClone(mem.get(name))??null},
    async setJSON(name,data){mem.set(name,{data:structuredClone(data),etag:String(++rev)});return {modified:true}}
  };
  const names=['Полярный Лис','Северный Кот','Лунный Заяц','Зимняя Сова','Мятный Иней'];
  for(const [index,name] of names.entries()){
    const token=randomBytes(32).toString('hex'),tab=randomBytes(12).toString('hex');
    let t=now-30000-(index<2?0:index*7200000);
    const send=(info={})=>exchange(store,{token,tab,seq:++seq,at:-1,...info},()=>t);
    await send({profile:{name,avatar:[1,6,12,5,11][index]}});
    const play=async(game,until,events)=>{
      const {run:r}=await send({at:game,run:{game,op:'open'}});
      t+=until;
      await send({run:{id:r.id,stamp:r.stamp,turn:1,op:'finish',events,until}})
    };
    if(index===4)continue;
    const steps=12+index*14;
    await play(0,steps*160,Array.from({length:steps},(_,n)=>[n*159+20+(n%7)*7,0]));
    await play(1,index%2?4200:7000,[[500,0],[2800,3],[4200,1],[5600,2]].slice(0,index%2?2:4));
    if(index!==2)await play(2,1700,[]);
    if(index!==1)await play(3,600,[[500,0,3,0]]);
    if(index===0||index===2)await play(0,2400,Array.from({length:24},(_,n)=>[100*n,0]));
    await send()
  }
  return mem.get('players.v2').data
}
export async function labStore(guard,key,now){
  const path='lab/'+key;
  if(!await guard.getWithMetadata(path,{type:'json'}))await guard.setJSON(path,await generate(now),{onlyIfNew:true});
  return {
    getWithMetadata:()=>guard.getWithMetadata(path,{type:'json'}),
    setJSON:(_,data,opts)=>guard.setJSON(path,data,opts)
  }
}
