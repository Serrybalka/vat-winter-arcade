// Inputs contain only a lane change (Vat) or one steering step (sled).
// All collisions depend on the assigned seed and active game time in integer ms.
// The rendered engines use the same route functions. Keep the timing tests in sync.
function routeRandom(seed){
  if(seed===undefined)return Math.random;
  let v=seed>>>0;
  return ()=>{
    v^=v<<13;v^=v>>>17;v^=v<<5;
    return (v>>>0)/4294967296;
  };
}

function fruitRoute(seed){
  const next=routeRandom(seed),things=[];
  let deadline=2.56,prev=1;
  for(let l=1;l<=50;l++){
    const zone=Math.floor((l-1)/10),count=4+zone,difficulty=(l-1)/49;
    const gap=.59+.84*(1-difficulty)**1.55,dur=1.29+1.17*(1-difficulty)**1.22;
    const goldSlot=l===1?3:1+Math.floor(next()*(count-1));
    const pattern=[[0,3,1,2],[0,2,1,3],[0,1,2,3],[1,2,3,0]][Math.floor(l/3)%4];
    const flip=next()<.5?1:0;
    for(let j=0;j<count;j++){
      let path=(prev+1+Math.floor(next()*3))%4;
      if(l===1)path=[0,3,1,2][j];
      else if(l%3===0)path=pattern[j%4]^flip;
      else if(l%5===0&&j%2)path=prev^3;
      if(path===prev)path^=1;
      if(things.length)deadline+=gap+(j?0:.39);
      const big=j===goldSlot||(l%5===0&&j===0);
      things.push({lane:path,big,deadline,hitAt:Math.round(deadline*1000),start:deadline-dur,dur,done:false,ping:false,level:l,slot:j,count});
      prev=path;
    }
  }
  return things;
}

function trackMs(d){
  return Math.round(1000*(Math.sqrt(1+.0084*d)-1)/.0042);
}

function sledRoute(seed){
  const next=routeRandom(seed),waves=[],jumps=[];
  let prev=0,lastSide=-1,hold=0,d=1.65;
  for(let l=1;l<=50;l++){
    const zone=Math.floor((l-1)/10),count=zone+4;
    const blueAt=l===1?count-1:1+Math.floor(next()*(count-1));
    for(let j=0;j<count;j++){
      const n=waves.length;
      let dir=prev;
      if(n===0)dir=0;
      else if(n===1||hold>=1||l%3===0||next()<.54+.008*l){
        dir=prev===0?(l%3===0?-lastSide:next()<.5?1:-1):0;hold=0;
      }else hold++;
      const danger=[];
      if(n>=2){
        const tight=(l%5===0&&j%2===0)||(l>=6&&next()<.12+.011*l);
        if(tight)danger.push(...[-1,0,1].filter(k=>k!==dir));
        else danger.push(dir?0:prev||lastSide);
      }
      const blue=j===blueAt||(l%5===0&&j===0);
      waves.push({d,dir,danger,blue,hitAt:trackMs(d),passed:false,won:false,index:n,level:l,slot:j,count});
      if((j===1||zone>=2&&j===count-2)&&l%3!==1)jumps.push(d+.12);
      prev=dir;if(dir)lastSide=dir;
      d+=1.17+(j===count-1?.34:0);
    }
  }
  return {waves,jumps};
}

// Compute from the last input, not a sampled display frame.
function steering(anchor,target,ms){
  const dt=(ms-anchor.ms)/1000,k=23,e=Math.exp(-k*dt);
  const delta=anchor.x-target,tail=anchor.v+k*delta;
  return {ms,x:target+(delta+tail*dt)*e,v:(anchor.v-k*tail*dt)*e};
}
function collisionX(anchor,target,ms){
  return Math.round(steering(anchor,target,ms).x*1e8)/1e8;
}
function protectionEnds(ms,finishMs){
  return ms+Math.round(1140-240*ms/finishMs);
}

function check(ok){
  if(!ok)throw new Error('Проверка управления не пройдена');
}
export function raceStart(game,seed){
  check((game===1||game===2)&&Number.isInteger(seed)&&seed>0&&seed<=0xffffffff);
  return {game,seed,ms:0,score:0,peak:0,done:0,ended:false,index:0,lastInput:-32,hearts:3,
    combo:0,lane:game===1?1:0,anchor:{ms:0,x:0,v:0},safeUntil:0};
}

function resolve(s,q,finishMs){
  if(s.game===1){
    if(q.lane===s.lane){
      s.combo++;
      s.score+=(q.big?30:10)+(s.combo%5===0?10:0);
    }else{
      s.combo=0;s.hearts--;
      s.score=Math.max(0,s.score-(q.big?15:5));
    }
  }else{
    const x=collisionX(s.anchor,s.lane,q.hitAt);
    if(Math.abs(x-q.dir)<.57){
      s.combo++;
      s.score+=(q.blue?15:5)+(s.combo%5===0?5:0);
    }else{
      s.combo=0;
      if(q.hitAt>=s.safeUntil&&q.danger.some(d=>Math.abs(x-d)<.46)){
        s.hearts--;
        s.safeUntil=protectionEnds(q.hitAt,finishMs);
      }
    }
  }
  if(s.combo&&s.combo%10===0)s.hearts=Math.min(3,s.hearts+1);
  s.peak=Math.max(s.peak,s.score);
  if(!s.hearts)s.ended=true;
  else if(q.slot===q.count-1&&(s.game===1||q.level<50))s.done=q.level;
}

// A collision at a timestamp is resolved before any input bearing that timestamp.
// A packet starting at the previous clock value cannot change a prior collision.
export function raceAdvance(state,events,until){
  check(Number.isSafeInteger(until)&&until>=state.ms&&until<=310000);
  check(Array.isArray(events)&&events.length<=1024);
  const s={...state};
  if(!s.ended){
    const fruit=s.game===1;
    const route=fruit?fruitRoute(s.seed):sledRoute(s.seed).waves;
    const finishMs=fruit?route.at(-1).hitAt:trackMs(route.at(-1).d+.56);
    const advance=ms=>{
      while(!s.ended&&s.index<route.length&&route[s.index].hitAt<=ms)resolve(s,route[s.index++],finishMs);
      if(!s.ended&&ms>=finishMs){
        if(!fruit)s.peak=s.score+=25;
        s.done=50;s.ended=true;
      }
    };
    for(const action of events){
      check(Array.isArray(action)&&action.length===2);
      const [ms,value]=action;
      check(Number.isSafeInteger(ms)&&ms>=state.ms&&ms<=until&&ms-s.lastInput>=32);
      check(Number.isInteger(value));
      advance(ms);
      check(!s.ended);
      if(fruit){
        check(value>=0&&value<4&&value!==s.lane);
        s.lane=value;
      }else{
        check(Math.abs(value)===1&&Math.abs(s.lane+value)<=1);
        s.anchor=steering(s.anchor,s.lane,ms);
        s.lane+=value;
      }
      s.lastInput=ms;
    }
    advance(until);
  }else check(events.length===0);
  s.ms=until;
  return Object.assign(state,s);
}
