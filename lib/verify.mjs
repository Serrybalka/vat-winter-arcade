import {randomBytes,randomInt,createHash} from 'node:crypto';
import {raceStart,raceAdvance} from './race.mjs';
import {iceStart,iceAdvance} from './ice.mjs';

const uid=()=>randomBytes(18).toString('hex');
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const int=Number.isSafeInteger;
export const resultField=k=>['best','done','score','peak','points','level'].includes(k);
function requireThat(value,msg='Не удалось проверить действия. Начни новую попытку.',status=422){
  if(!value)throw Object.assign(new Error(msg),{status})
}
function shape(obj,keys){
  requireThat(obj && typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).every(k=>keys.includes(k)),
    'Неизвестный формат партии.',400)
}

// Every accepted click is one input. Rolling timing history survives packets and pauses.
function tapStart(){
  return {ms:0,score:0,peak:0,done:0,last:-1,deltas:[],recent:[],next:randomInt(280,480)}
}
function regular(deltas){
  const n=deltas.length;
  if(n<15)return false;
  const tail=deltas.slice(-15);
  const mean=tail.reduce((a,b)=>a+b)/tail.length;
  if(mean<1700&&tail.every(x=>Math.abs(x-mean)<=Math.max(3,mean*.015)))return true;
  // Repeated short sequences, including alternating pointer sources and scheduler jitter.
  if(n>=24){
    const sample=deltas.slice(-24);
    for(let stride=1;stride<=6;stride++){
      const delta=sample.slice(stride).map((v,i)=>Math.abs(v-sample[i]));
      if(delta.filter(v=>v<=4).length>=delta.length-1)return true
    }
    const avg=sample.reduce((a,b)=>a+b)/sample.length;
    const spread=sample.reduce((a,b)=>a+(b-avg)**2,0)/sample.length;
    if(avg<600&&Math.sqrt(spread)<Math.max(4.5,avg*.042))return true;
  }
  return false
}
function tapAdvance(s,events,until){
  requireThat(events.length<=512);
  let suspicious=false;
  for(const entry of events){
    requireThat(Array.isArray(entry)&&entry.length===2);
    const [ms,source]=entry;
    requireThat(int(ms)&&ms>=s.ms&&ms>=s.last&&ms<=until&&[0,1,2,3].includes(source));
    const gap=ms-s.last;
    if(s.last>=0){
      s.deltas.push(gap);if(s.deltas.length>32)s.deltas.shift()
    }
    s.last=ms;
    s.recent=s.recent.filter(t=>ms-t<2000);s.recent.push(ms);
    if(s.recent.length>49||s.recent.at(-10)>ms-220||regular(s.deltas))suspicious=true
  }
  s.ms=until;
  if(suspicious)return 'rhythm';
  s.score+=events.length;s.peak=s.score;s.done=Math.floor(s.score/100);
  if(s.score>=s.next)return 'check';
  return ''
}

// One-use visual prompt. Never put the expected order, digest, or device key in a reply.
function lantern(){
  const order=[0,1,2,3,4,5];
  for(let i=5;i>0;i--){const j=randomInt(i+1);[order[i],order[j]]=[order[j],order[i]]}
  const marks=['M20 24 L28 17 V42 M20 42 H36','M17 24 C18 10 43 14 35 27 L17 43 H38','M17 20 C22 12 41 16 32 26 L26 28 C44 27 38 51 17 40','M27 14 L31 24 42 25 34 32 37 43 27 37 17 43 20 32 12 25 23 24Z','M27 14 L40 28 27 43 14 28Z','M12 28H42 M27 13V43 M16 17L38 39 M16 39L38 17'];
  const pictures=order.map(n=>{
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56"><path fill="none" stroke="#fff1bd" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" transform="rotate('+randomInt(-9,10)+' 28 28)" d="'+marks[n]+'"/></svg>';
    return Buffer.from(svg).toString('base64')
  });
  return {solution:[0,1,2].map(n=>order.indexOf(n)),pictures}
}
function verifyResponse(r){
  const s=r.s;
  return {id:r.id,game:r.game,seed:r.seed,turn:r.turn,stamp:r.stamp,ms:s.ms,
      score:s.score,peak:s.peak,done:s.done,closed:!!r.closed,paused:r.mode==='pause',
      ...(r.prompt?{challenge:{pictures:r.prompt.pictures,reset:r.hold==='rhythm',retry:r.misses>0}}:{})}
}
function publish(me,r){
  const i=r.game;
  me.best[i]=Math.max(me.best[i],r.s.peak);me.done[i]=Math.max(me.done[i],r.s.done);
}
// The caller persists a whole transition using compare-and-set. On failure it replays
// the request against the latest state. An identical retry is a read of the last result.
export function verify(db,me,tab,request,now,note=()=>{}){
  const x=request.run;
  const runs=db.runs;
  let r=runs[tab];
  const outerScore=Object.keys(request).some(resultField);
  if(x.op==='open'){
    requireThat(!outerScore,'Неизвестный формат партии.',400);
    shape(x,['op','game']);
    const game=x.game;
    requireThat([0,1,2,3].includes(game)&&request.at===game,'Не удалось начать игру.',400);
    if(r&&r.seq===request.seq&&r.user===me.id&&r.game===game&&r.turn===0)return verifyResponse(r);
    if(r?.prompt&&!r.closed&&r.user===me.id)note(r,'skipped');
    const seed=randomInt(1,4294967296);
    r={id:uid(),stamp:uid(),game,user:me.id,turn:0,seed,seq:request.seq,mode:'play',
      started:now,touched:now,misses:0,s:game===0?tapStart():game===3?iceStart(seed):raceStart(game,seed)};
    runs[tab]=r;
    return verifyResponse(r)
  }
  requireThat(r&&r.id===x.id&&r.user===me.id,'Партия недоступна на этом устройстве.',409);
  const fingerprint=digest(x);
  if(!outerScore&&r.receipt===fingerprint)return verifyResponse(r);
  requireThat(!r.closed&&x.stamp===r.stamp&&x.turn===r.turn+1,'Эта часть партии уже проверена или устарела.',409);
  // Only here do we know the sender, game and one-use turn. Bad tokens, duplicate
  // packets and obsolete clients cannot create a flag for another player.
  const deny=(kind,msg,status)=>{
    note(r,kind,true);
    requireThat(false,msg,status)
  };
  if(outerScore||Object.keys(x).some(resultField))deny('score','Неизвестный формат партии.',400);
  if(['s','seed','game','ms','state'].some(k=>Object.hasOwn(x,k)))deny('move','Неизвестный формат партии.',400);
  const op=x.op;
  requireThat(['play','pause','resume','finish','answer'].includes(op));
  if(op==='answer'){
    shape(x,['op','id','stamp','turn','choice']);
    requireThat(r.mode==='check'&&r.prompt&&Array.isArray(x.choice)&&x.choice.length===3&&
      x.choice.every(i=>int(i)&&i>=0&&i<6)&&new Set(x.choice).size===3);
    const ok=now-r.touched>=360&&now-r.touched<120000&&x.choice.every((n,i)=>n===r.prompt.solution[i]);
    if(ok){
      note(r,'passed');
      if(r.pending)r.s=r.pending;
      r.s.deltas=[];r.s.recent=[];r.s.last=-1;
      r.s.next=r.s.score+randomInt(600,1500)+Math.min(2500,Math.floor(r.s.score/10));
      r.mode='play';r.started=now-r.s.ms;r.misses=0;
      delete r.prompt;delete r.pending;delete r.hold;
      publish(me,r)
    }else if(++r.misses>=3){
      note(r,'failed');
      r.closed=true;delete r.prompt;delete r.pending
    }else{
      note(r,now-r.touched>=120000?'expired':'retry');
      r.prompt=lantern()
    }
  }else if(op==='resume'){
    shape(x,['op','id','stamp','turn']);
    requireThat(r.mode==='pause');
    r.started=now-r.s.ms-r.credit;r.mode='play'
  }else{
    shape(x,['op','id','stamp','turn','events','until']);
    const {events,until}=x;
    requireThat(Array.isArray(events)&&int(until));
    if(until<r.s.ms)deny('clock');
    if(events.length>1024)deny('move');
    if(r.mode!=='play'){
      requireThat(op==='finish'&&!events.length&&until===r.s.ms);
      if(r.prompt)note(r,'skipped');
      delete r.prompt;delete r.pending;r.closed=true
    }else{
      const budget=now-r.started;
      if(until>budget+300)deny('clock','Игровое время опережает часы сервера.');
      requireThat(until-r.s.ms<=90000,'Потеряно соединение с игровой сессией.',409);
      if(r.game===0){
        const copy=structuredClone(r.s);
        let reason;
        try{reason=tapAdvance(copy,events,until)}
        catch(error){if(error.status===422)deny('move');throw error}
        if(reason){
          note(r,reason);
          r.mode='check';r.hold=reason;
          if(op!=='finish'){
            r.prompt=lantern();
            if(reason==='check')r.pending=copy
          }else if(reason==='check')note(r,'skipped')
        }else r.s=copy
      }else{
        try{(r.game===3?iceAdvance:raceAdvance)(r.s,events,until)}
        catch(error){
          if(error.constructor!==Error)throw error;
          deny('move')
        }
      }
      if(r.mode!=='check'){
        publish(me,r);
        if(op==='pause'){
          r.mode='pause';r.credit=Math.min(0,budget-until)
        }
      }
      if(op==='finish')r.closed=true
    }
  }
  delete r.rejections;
  r.touched=now;r.turn++;r.receipt=fingerprint;r.stamp=uid();
  return verifyResponse(r)
}
export function purge(db,now,note=()=>{}){
  db.runs??={};
  for(const [tab,r] of Object.entries(db.runs)){
    const max=r.closed?60000:r.mode==='pause'?3600000:r.mode==='check'?300000:90000;
    if(now-r.touched>max||!db.people[r.user]){
      if(db.people[r.user]&&r.prompt&&!r.closed)note(r,'expired');
      delete db.runs[tab]
    }
  }
}
