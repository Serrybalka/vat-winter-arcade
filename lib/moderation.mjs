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
// Heartbeats and another player's game must not invalidate an open confirmation.
// A reset changes the nonce even if the player subsequently earns the same score.
function revision(p,j){
  return createHash('sha256').update(JSON.stringify([
    p.id,p.name,p.avatar,p.best,p.done,j?.nonce,j?.flags??[0,0,0,0],j?.events??[]
  ])).digest('hex')
}
function dashboard(db,now){
  const online=new Set(),seen=new Map();
  for(const {id,t,at} of Object.values(db.tabs??{})){
    seen.set(id,Math.max(t,seen.get(id)??0));
    if(at!==-2&&now-t<45000)online.add(id)
  }
  const users=Object.values(db.people??{}).map(p=>{
    const j=db.moderation?.users[p.id];
    const lastSeen=seen.has(p.id)?Math.max(j?.lastSeen??0,seen.get(p.id)):j?.lastSeen??null;
    const events=(j?.events??[]).map(({game,at,kind,suspect})=>({
      game,at,kind,label:labels[kind]??'Проверка партии.',suspect
    }));
    return {id:p.id,name:p.name,avatar:p.avatar,best:p.best.slice(),done:p.done.slice(),
      online:online.has(p.id),lastSeen,flags:j?.flags.slice()??[0,0,0,0],events,revision:revision(p,j)}
  });
  const audit=(db.moderation?.audit??[]).map(({at,id,name,game,score,done,reason})=>({at,id,name,game,score,done,reason}));
  return {now,users,audit}
}

// These functions must only be invoked after administrator authentication.
export async function readDashboard(store,now=Date.now()){
  const data=(await store.getWithMetadata(key,{type:'json'}))?.data;
  return dashboard(data??{},now)
}

export async function resetRecord(store,input,now=Date.now()){
  const {id,game,revision:expected,reason}=input??{};
  check(typeof id==='string'&&/^[a-f0-9]{24}$/.test(id)&&Number.isInteger(game)&&game>=0&&game<=3&&
    typeof expected==='string'&&/^[a-f0-9]{64}$/.test(expected),400,'Проверь игрока, игру и версию записи.');
  check(typeof reason==='string'&&!/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(reason)&&
    reason.trim().length>=3&&reason.trim().length<=200,400,'Укажи причину от 3 до 200 знаков в одну строку.');
  for(let i=0;i<12;i++){
    const current=await store.getWithMetadata(key,{type:'json'});
    const db=current?.data,p=db?.people[id];
    check(p,404,'Игрок не найден.');
    check(revision(p,db.moderation?.users[id])===expected,409,'Данные игрока изменились. Обнови список.');
    const score=p.best[game],done=p.done[game];
    check(score>0||done>0,409,'В этой игре пока нет результата для сброса.');
    p.best[game]=0;p.done[game]=0;
    // Invalidate all devices, including paused games and unconfirmed lantern rewards.
    for(const [tab,r] of Object.entries(db.runs??{})){
      if(r.user===id&&r.game===game)delete db.runs[tab]
    }
    const log=db.moderation??={users:{},audit:[]};
    const j=log.users[id]??={flags:[0,0,0,0],events:[]};
    j.nonce=randomBytes(16).toString('hex');
    log.audit.unshift({at:now,id,name:p.name,game,score,done,reason:reason.trim()});
    if(log.audit.length>100)log.audit.length=100;
    const result=await store.setJSON(key,db,{onlyIfMatch:current.etag});
    if(result.modified)return dashboard(db,now);
    await delay(randomInt(18,55+45*i))
  }
  check(false,503,'Сейчас много обновлений. Попробуй ещё раз.')
}
