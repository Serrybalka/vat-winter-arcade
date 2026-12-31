import {createHash,randomBytes,randomInt} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';

const key='players.v2';
const labels={
  rhythm:'Необычно ровные или частые нажатия. Серия отклонена.',
  clock:'Игровое время не совпало с серверным. Действия отклонены.',
  score:'Попытка передать готовый счёт или уровень. Данные отклонены.',
  move:'Недопустимый ход или изменение условий партии. Действия отклонены.',
  check:'Плановая проверка огоньками.',
  passed:'Огоньки собраны в правильном порядке.',
  retry:'Огоньки не засчитаны. Предложена новая попытка.',
  failed:'Проверка огоньками не пройдена за три попытки.',
  skipped:'Партия завершена без подтверждения огоньков.',
  expired:'Истекло время проверки огоньками.'
};
function check(ok,status,message){
  if(!ok)throw Object.assign(new Error(message),{status})
}
const hex=()=>randomBytes(16).toString('hex');
const digest=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex');
// Heartbeats and another player's game must not invalidate an open confirmation.
// A new nonce protects an action even if the score returns to its previous value.
function revision(p,j){
  return digest([p.id,p.name,p.avatar,p.best,p.done,j?.nonce,j?.flags??[0,0,0,0],j?.events??[],j?.block??null])
}
function book(db){
  const log=db.moderation??={};
  log.users??={};log.audit??=[];log.blocks??=[];
  return log
}
// Materialize stable identities for pre-upgrade rows as part of the next write.
// Traverse oldest first to distinguish even identical historical records.
function entries(list){
  const counts=new Map();
  for(let i=list.length-1;i>=0;i--){
    const a=list[i];
    if(!a.entry){
      const fingerprint=digest([a.id,a.game,a.at,a.name,a.score,a.done,a.reason]);
      const n=counts.get(fingerprint)||0;
      a.entry=digest([fingerprint,n]).slice(0,32);
      counts.set(fingerprint,n+1)
    }
    a.targetId??=a.id
  }
  return list
}
// The historical player name and ID remain unchanged. The live owner follows
// an authenticated merge of a single-device profile into another profile.
export function transferResets(db,from,to){
  for(const a of entries(db.moderation?.audit??[]))if(a.targetId===from)a.targetId=to
}
function dashboard(db,now){
  const online=new Set(),seen=new Map();
  for(const {id,t,at} of Object.values(db.tabs??{})){
    seen.set(id,Math.max(t,seen.get(id)??0));
    if(at!==-2&&now-t<45000)online.add(id)
  }
  const users=Object.values(db.people??{}).map(p=>{
    const j=db.moderation?.users?.[p.id],block=j?.block?{at:j.block.at,reason:j.block.reason}:null;
    const lastSeen=seen.has(p.id)?Math.max(j?.lastSeen??0,seen.get(p.id)):j?.lastSeen??null;
    const events=(j?.events??[]).map(({game,at,kind,suspect})=>({
      game,at,kind,label:labels[kind]??'Проверка партии.',suspect
    }));
    return {id:p.id,name:p.name,avatar:p.avatar,best:p.best.slice(),done:p.done.slice(),
      online:!block&&online.has(p.id),lastSeen,flags:j?.flags.slice()??[0,0,0,0],events,revision:revision(p,j),block}
  });
  const audit=entries((db.moderation?.audit??[]).map(a=>({...a}))).map(({at,id,name,game,score,done,reason,entry,targetId,restored:r})=>({
    at,id,name,game,score,done,reason,entry,targetId,
    restored:r?{at:r.at,reason:r.reason,score:r.score,done:r.done,priorScore:r.priorScore,priorDone:r.priorDone}:null
  }));
  const blocks=(db.moderation?.blocks??[]).map(({id,name,at,reason,blocked})=>({id,name,at,reason,blocked}));
  return {now,users,audit,blocks}
}

// Only called by the owner endpoint after checking the session and origin.
export async function readDashboard(store,now=Date.now()){
  const data=(await store.getWithMetadata(key,{type:'json'}))?.data;
  return dashboard(data??{},now)
}

function revokeRuns(db,id,game){
  for(const [tab,r] of Object.entries(db.runs??{})){
    if(r.user===id&&(game===undefined||r.game===game))delete db.runs[tab]
  }
}

function apply(db,p,op,input,now){
  const id=p.id,name=p.name,reason=input.reason.trim();
  const log=book(db),j=log.users[id]??={flags:[0,0,0,0],events:[]};
  const audit=entries(log.audit);
  if(op==='reset'){
    const {game}=input;
    const score=p.best[game],done=p.done[game];
    check(score>0||done>0,409,'В этой игре пока нет результата для сброса.');
    p.best[game]=0;p.done[game]=0;
    revokeRuns(db,id,game);
    audit.unshift({entry:hex(),targetId:id,at:now,id,name,game,score,done,reason});
    if(audit.length>100)audit.length=100
  }else if(op==='restore'){
    const row=audit.find(a=>a.entry===input.entry&&a.targetId===id);
    check(row,404,'Запись обнуления для этого игрока не найдена.');
    check(!row.restored,409,'Запись уже восстановлена. Обновите журнал.');
    const {game,score,done}=row;
    check([0,1,2,3].includes(game)&&[score,done].every(n=>Number.isSafeInteger(n)&&n>=0),409,'Не удалось проверить сохранённые значения.');
    const priorScore=p.best[game],priorDone=p.done[game];
    // Score and progress are independent maxima. Never erase later achievements.
    p.best[game]=Math.max(priorScore,score);p.done[game]=Math.max(priorDone,done);
    row.restored={at:now,reason,priorScore,priorDone,score:p.best[game],done:p.done[game]}
  }else{
    const blocked=op==='block';
    check(!!j.block!==blocked,409,blocked?'Игрок уже заблокирован.':'Игрок сейчас не заблокирован.');
    if(blocked){
      j.block={at:now,reason};
      revokeRuns(db,id);
      for(const [hash,c] of Object.entries(db.codes??{}))if(c.id===id)delete db.codes[hash];
      for(const [tab,v] of Object.entries(db.tabs??{})){
        if(v.id===id){
          j.lastSeen=Math.max(j.lastSeen??0,v.t);
          delete db.tabs[tab]
        }
      }
    }else delete j.block;
    log.blocks.unshift({id,name,at:now,reason,blocked});
    if(log.blocks.length>100)log.blocks.length=100
  }
  j.nonce=hex()
}

async function change(store,op,input,now){
  const {id,revision:expected,reason}=input??{};
  const keys=['id','revision','reason'];
  if(op==='reset')keys.push('game');
  if(op==='restore')keys.push('entry');
  check(typeof id==='string'&&/^[a-f0-9]{24}$/.test(id)&&typeof expected==='string'&&/^[a-f0-9]{64}$/.test(expected)&&
    Object.keys(input).every(k=>keys.includes(k)),400,'Проверьте игрока и версию записи.');
  if(op==='reset')check([0,1,2,3].includes(input.game),400,'Выберите игру.');
  if(op==='restore')check(typeof input.entry==='string'&&/^[a-f0-9]{32}$/.test(input.entry),400,'Выберите запись в журнале.');
  check(typeof reason==='string'&&!/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(reason)&&
    reason.trim().length>=3&&reason.length<=160,400,'Укажите причину от 3 до 160 знаков в одну строку.');
  for(let i=0;i<12;i++){
    const current=await store.getWithMetadata(key,{type:'json'});
    const db=current?.data,p=db?.people?.[id];
    check(p,404,'Игрок не найден.');
    check(revision(p,db.moderation?.users?.[id])===expected,409,'Данные игрока изменились. Обновите список.');
    apply(db,p,op,input,now);
    const result=await store.setJSON(key,db,{onlyIfMatch:current.etag});
    if(result.modified)return dashboard(db,now);
    await delay(randomInt(18,55+45*i))
  }
  check(false,503,'Сейчас много обновлений. Попробуйте ещё раз.')
}
export const resetRecord=(store,input,now=Date.now())=>change(store,'reset',input,now);
export const restoreRecord=(store,input,now=Date.now())=>change(store,'restore',input,now);
export const blockPlayer=(store,input,now=Date.now())=>change(store,'block',input,now);
export const unblockPlayer=(store,input,now=Date.now())=>change(store,'unblock',input,now);
