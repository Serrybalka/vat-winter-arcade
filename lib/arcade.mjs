import {verify,purge,resultField} from './verify.mjs';
import {transferResets} from './moderation.mjs';
import {createHash,randomBytes,randomInt} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';

const sha=s=>createHash('sha256').update(s).digest('hex');
const hex=n=>randomBytes(n).toString('hex');
const blank=()=>[0,0,0,0], games=[0,1,2,3], ttl=45000;
const pick=list=>list[randomInt(list.length)];
function assert(ok,msg='Проверь данные запроса',status=400){
 if(!ok)throw Object.assign(new Error(msg),{status})
}
function validate(x){
 assert(x && typeof x==='object'&&!Array.isArray(x));
 // Legacy clients send a complete score sheet without a session. Reject them
 // without accusations. For a live game verify() first checks the signed-in tab.
 if(!x.run)assert(!('best' in x)&&!('done' in x),'Обнови страницу. Очки принимает только игровая сессия.');
 assert(Object.keys(x).every(k=>['qa','group','clear','token','tab','owner','seq','at','board','run','profile','requestCode','link'].includes(k)||x.run&&resultField(k)));
 assert(typeof x.token==='string'&&typeof x.tab==='string'&&/^[0-9a-f]{64}$/.test(x.token)&&/^[0-9a-f]{24}$/.test(x.tab));
 assert(Number.isSafeInteger(x.seq)&&x.seq>=0&&Number.isInteger(x.at)&&x.at>=-2&&x.at<=3);
 if(x.qa!=null)assert(typeof x.qa==='boolean');
 if(x.qa)assert(typeof x.group==='string'&&/^[0-9a-f]{24}$/.test(x.group));
 if(x.clear)assert(x.qa===true);
 if(x.board!=null)assert(games.includes(x.board));
 if('run' in x)assert(x.run&&typeof x.run==='object'&&!Array.isArray(x.run)&&!x.profile&&!x.requestCode&&!x.link&&!x.clear);
 if('profile' in x)assert(x.profile&&typeof x.profile==='object'&&!Array.isArray(x.profile));
 if(x.profile){
   const {name,avatar}=x.profile;
   assert(typeof name==='string'&&/^[\p{L}\p{M}0-9 ._\-]{2,20}$/u.test(name.trim())&&/[\p{L}0-9]/u.test(name),'Ник от 2 до 20 знаков. Подойдут буквы, цифры, пробел, точка, дефис и _');
   assert(Number.isInteger(avatar)&&avatar>=0&&avatar<16);
 }
 if(x.link!=null)assert(typeof x.link==='string'&&/^[0-9a-f]{12}$/.test(x.link),'Введи 12 знаков из профиля');
}
function guest(all){
 const nick=()=>pick(['Северный','Лунный','Зимний','Звёздный','Снежный','Ловкий','Добрый','Рыжий','Шустрый','Морозный'])+' '+pick(['Кот','Барс','Филин','Лис','Волк','Лось','Заяц','Енот','Маг','Мишка'])+' '+randomInt(10,100);
 let name=nick();
 for(let i=0;i<12&&all.some(a=>a.name===name);i++)name=nick();
 return {id:hex(12),name,avatar:randomInt(16),best:blank(),done:blank()}
}
function merge(dest,values){
 if(values)games.forEach(i=>{dest[i]=Math.max(dest[i],values[i])});
}
// Private moderation data never lives on people, which are returned to clients.
function journal(db,id){
 const log=db.moderation??={users:{},audit:[]};
 return log.users[id]??={flags:blank(),events:[]}
}
function transferJournal(db,from,to){
 transferResets(db,from,to);
 const source=db.moderation?.users[from];
 if(!source)return;
 const dest=journal(db,to);
 games.forEach(i=>{dest.flags[i]+=source.flags[i]});
 dest.events=dest.events.concat(source.events).sort((a,b)=>b.at-a.at).slice(0,32);
 dest.nonce=hex(16);
 delete db.moderation.users[from]
}
function transform(db,x,now,note){
 purge(db,now,note);
 const people=db.people,auth=sha(x.token),tab=sha(auth+x.tab);
 for(const [k,v] of Object.entries(db.tabs))if(now-v.t>ttl*2){
   // Preserve the last known activity of players from before the journal rollout.
   if(people[v.id]){
     const j=journal(db,v.id);
     j.lastSeen=Math.max(j.lastSeen??0,v.t)
   }
   delete db.tabs[k]
 }
 for(const [k,v] of Object.entries(db.codes))if(v.until<=now)delete db.codes[k];
 let id=db.devices[auth],me=people[id],code;
 // Resolve the authenticated profile from the stored device binding, never
 // from the request's owner field. This check is repeated on each CAS retry.
 const blocked=player=>!!db.moderation?.users?.[player]?.block;
 if(blocked(id)&&(x.run||x.profile||x.requestCode||x.link)){
   assert(false,'Профиль заблокирован. Доступна тренировка без сохранения очков.',423)
 }
 const past=db.tabs[tab],fresh=!past||past.seq<x.seq;
 if(x.link){
   assert(fresh,'Попробуй ещё раз',409);
   const key=sha(x.link),permit=db.codes[key];
   assert(permit&&permit.until>now&&!blocked(permit.id),'Этот код истёк или уже использован. Создай новый код.',409);
   assert(permit.id!==id,'На устройстве уже открыт этот профиль',409);
   const target=people[permit.id];
   assert(target,'Профиль недоступен',409);
   if(me){
     const onlyDevice=!Object.entries(db.devices).some(([k,v])=>k!==auth&&v===id);
     if(onlyDevice){
       merge(target.best,me.best);merge(target.done,me.done);
       transferJournal(db,id,target.id);
       for(const [k,r] of Object.entries(db.runs))if(r.user===id)delete db.runs[k];
       if(me.history){
         target.history??={best:blank(),done:blank()};
         merge(target.history.best,me.history.best);merge(target.history.done,me.history.done)
       }
       delete people[id];
       for(const [k,v] of Object.entries(db.codes))if(v.id===id)delete db.codes[k];
     }
     for(const [k,v] of Object.entries(db.tabs))if(v.key===auth){v.id=target.id;delete db.runs[k]}
   }
   delete db.codes[key];id=target.id;me=target;db.devices[auth]=id;
 }else if(!me){
    me=guest(Object.values(people));id=me.id;people[id]=me;db.devices[auth]=id
 }
 // A late packet from before a device switch must never copy the previous player's data.
 const stale=!!x.owner&&x.owner!==id;
 if(!stale&&!x.link){

   if(fresh&&x.profile){me.name=x.profile.name.trim().replace(/ +/g,' ');me.avatar=x.profile.avatar}
   if(fresh&&x.requestCode){
     for(const [k,v] of Object.entries(db.codes))if(v.id===id)delete db.codes[k];
     code=hex(6);db.codes[sha(code)]={id,until:now+300000}
   }
 }
 let run;
 if(x.run){
   assert(!stale,'Профиль сменился. Открой игру заново.',409);
   if(x.run.op==='open'&&!fresh)assert(db.runs[tab]?.seq===x.seq&&past.seq===x.seq,'Партия устарела.',409);
   run=verify(db,me,tab,x,now,note)
 }
 const suspended=blocked(id);
 if(fresh&&!suspended){
   db.tabs[tab]={key:auth,id,at:x.at,seq:x.seq,t:now};
   journal(db,id).lastSeen=now
 }
 const live=new Map();
 for(const v of Object.values(db.tabs)){
   if(v.at===-2||now-v.t>=ttl||!people[v.id]||blocked(v.id))continue;
   const earlier=live.get(v.id);
   if(!earlier||v.at>=0&&(earlier.at<0||v.t>=earlier.t))live.set(v.id,v)
 }
 const counts=blank();for(const {at} of live.values())if(at>=0)counts[at]++;
 const pool=Object.values(people).filter(p=>!blocked(p.id));
 const ranks=games.map(i=>!suspended&&me.best[i]>0?1+pool.filter(v=>v.best[i]>me.best[i]).length:null);
 const res={me:{...me,ranks,...(suspended?{blocked:true}:{})},online:live.size,playing:counts.reduce((a,b)=>a+b),counts,total:pool.length,code,run};
 if(x.board!=null){
   const i=x.board;
   pool.sort((a,b)=>b.best[i]-a.best[i]||a.id.localeCompare(b.id));
   let rank=0;
   res.rows=pool.map(({id,name,avatar,best,done},j)=>{
     if(!j||pool[j-1].best[i]!==best[i])rank=j+1;
     return {id,name,avatar,score:best[i],rank:best[i]?rank:null,done:done[i],online:live.has(id)}
   });
 }
 return res
}
export async function exchange(store,x,clock=Date.now){
 validate(x);
 const key=x.qa?'test-v2/'+sha(x.group):'players.v2';
 if(x.qa&&x.clear){await store.delete(key);return {cleared:true}}
 for(let i=0;i<12;i++){
   const prev=await store.getWithMetadata(key,{type:'json'});
   const db=prev?.data??{people:{},devices:{},tabs:{},codes:{}};
   // One-time snapshot of historical results. Previous builds cannot write to our new ladder.
   if(!prev&&!x.qa){
     const old=(await store.getWithMetadata('players.v1',{type:'json'}))?.data;
     if(old){
       db.devices={...old.devices};
       for(const [id,p] of Object.entries(old.people)){
         db.people[id]={id,name:p.name,avatar:p.avatar,best:blank(),done:blank(),
           history:{best:p.best.slice(),done:p.done.slice()}}
       }
     }
   }
   const now=clock();
   let reply,rejected,recorded=false;
   const note=(r,kind,denied=false)=>{
     // Keep a small set per uncommitted turn. Resending a denied request never
     // increments flags twice, even if it has dropped out of the recent log.
     if(denied){
       const prior=r.rejections??=[];
       if(prior.includes(kind))return;
       prior.push(kind);recorded=true
     }
     const j=journal(db,r.user),suspect=['rhythm','clock','score','move'].includes(kind);
     if(denied)j.lastSeen=now;
     if(suspect)j.flags[r.game]++;
     j.events.unshift({game:r.game,at:now,kind,suspect});
     if(j.events.length>32)j.events.length=32
   };
   try{reply=transform(db,x,now,note)}
   catch(error){
     // Only authenticated rejections reach this path. Simulators validate a
     // private copy, so there is no score/turn/identity change to roll back.
     if(!recorded||![400,422].includes(error.status))throw error;
     rejected=error
   }
   const result=await store.setJSON(key,db,prev?{onlyIfMatch:prev.etag}:{onlyIfNew:true});
   if(result.modified){
     if(rejected)throw rejected;
     return reply
   }
   await delay(randomInt(18,55+45*i));
 }
 assert(false,'Много игроков одновременно. Пробуем ещё раз.',503)
}
