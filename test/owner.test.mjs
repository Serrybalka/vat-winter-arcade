import {test, mock} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {owner} from '../lib/owner.mjs';

// No external requests or accounts. Simulate two isolated CAS stores and GitHub.
mock.method(globalThis,'fetch',async()=>{throw new Error('Tests must stay offline')});
const origin='https://vat-winter-arcade.netlify.app';
const endpoint=origin+'/.netlify/functions/owner';
const trusted={id:172399720,type:'User',login:'Serrybalka'};
const clientId='Iv1.'+'a'.repeat(16);
const clientSecret='b'.repeat(40);
const oauthToken='ghu_'+'c'.repeat(36);
const code='d'.repeat(20);
const playerId='a'.repeat(24);
const dataKey='players.v2';
class Memory {
  map=new Map();
  revision=0;
  async getWithMetadata(k){return structuredClone(this.map.get(k)??null)}
  async setJSON(k,data,options={}){
    const old=this.map.get(k);
    if((options.onlyIfNew&&old)||(options.onlyIfMatch&&old?.etag!==options.onlyIfMatch))return {modified:false};
    const etag='"v'+(++this.revision)+'"';
    this.map.set(k,{etag,data:structuredClone(data)});
    return {modified:true,etag};
  }
  async delete(k){this.map.delete(k)}
}
function cookie(response,label){
  const name='__Host-vat-'+label+'=';
  const header=response.headers.getSetCookie().find(c=>c.startsWith(name)&&!c.startsWith(name+';')&&!/Max-Age=0\b/i.test(c));
  if(!header)return '';
  for(const field of [/;\s*Path=\/(;|$)/i,/;\s*Secure(;|$)/i,/;\s*HttpOnly(;|$)/i])assert.match(header,field);
  assert.match(header,label==='flow'?/;\s*SameSite=Lax(;|$)/i:/;\s*SameSite=Strict(;|$)/i);
  assert.doesNotMatch(header,/;\s*Domain=/i);
  return header.split(';')[0]
}
function redirected(response){
  assert.equal(response.status,303);
  assert(response.headers.getSetCookie().some(c=>c.startsWith('__Host-vat-flow=;')&&c.includes('Max-Age=0')));
  const target=new URL(response.headers.get('location'),endpoint);
  assert.equal(target.origin,origin);assert.equal(target.pathname,'/admin/');
  for(const value of [code,clientSecret,oauthToken])assert(!target.href.includes(value));
}
function denied(response){
  assert([400,401,403,405,409,415,422].includes(response.status),'unexpected response '+response.status);
  assert.equal(cookie(response,'admin'),'')
}
async function fixture(){
  const guard=new Memory(),store=new Memory(),calls=[];
  const challenges=new Map();
  let serial=0;
  let now=1800000000000;
  const github={appOwner:{...trusted},viewer:{...trusted},tokenStatus:200,viewerStatus:200,appStatus:201};
  const player={id:playerId,name:'Игрок',avatar:2,best:[602,120,350,57],done:[6,1,2,1]};
  await store.setJSON(dataKey,{people:{[playerId]:player},devices:{},tabs:{},codes:{},runs:{}});
  async function call(url,options={}){
    const u=new URL(url),headers=new Headers(options.headers);
    calls.push(u.origin+u.pathname);
    assert.equal(options.redirect,'error');
    if(u.origin==='https://api.github.com'&&u.pathname==='/app-manifests/'+code+'/conversions'){
      assert.equal(options.method,'POST');
      return Response.json({owner:github.appOwner,client_id:clientId,client_secret:clientSecret},{status:github.appStatus})
    }
    if(u.origin==='https://github.com'&&u.pathname==='/login/oauth/access_token'){
      assert.equal(options.method,'POST');
      const body=new URLSearchParams(options.body),key=body.get('code');
      assert.equal(body.get('client_id'),clientId);
      assert.equal(body.get('client_secret'),clientSecret);
      assert.equal(body.get('redirect_uri'),endpoint);
      assert.match(body.get('code_verifier'),/^[a-zA-Z0-9_-]{43}$/);
      assert(key.startsWith(code));
      const challenge=createHash('sha256').update(body.get('code_verifier')).digest('base64url');
      if(challenges.get(key)!==challenge)return Response.json({error:'bad_verification_code'});
      challenges.delete(key);
      return Response.json({access_token:oauthToken,token_type:'bearer'},{status:github.tokenStatus})
    }
    if(u.origin==='https://api.github.com'&&u.pathname==='/user'){
      assert.match(headers.get('Authorization')??'',new RegExp('^(Bearer|token) '+oauthToken+'$','i'));
      return Response.json(github.viewer,{status:github.viewerStatus})
    }
    throw new Error('Unexpected mocked path '+u.pathname)
  }
  async function invoke(request){
    const response=await owner(request,{guard,store,now,call});
    assert.match(response.headers.get('Cache-Control'),/no-store/i);
    const visible=(await response.clone().text())+JSON.stringify([...response.headers]);
    for(const secret of [clientSecret,oauthToken])assert(!visible.includes(secret));
    return response
  }
  function post(op,auth='',params={},extra={}){
    const headers=new Headers({'Origin':origin,'Content-Type':'application/json','X-Vat-Panel':'1'});
    if(auth)headers.set('Cookie',auth);
    for(const [key,value]of Object.entries(extra))value===null?headers.delete(key):headers.set(key,value);
    return invoke(new Request(endpoint,{method:'POST',headers,body:JSON.stringify({op,...params})}))
  }
  async function status(auth=''){
    const r=await post('status',auth);
    assert.equal(r.status,200);
    return r.json()
  }
  async function begin(params={}){
    const r=await post('begin','',params);assert.equal(r.status,200);
    const flow=cookie(r,'flow');assert(flow);
    const data=await r.json();
    const u=new URL(data.register??data.authorize);
    assert.equal(u.origin,'https://github.com');
    assert(!u.searchParams.has('test')&&!u.searchParams.has('lab'));
    if(data.register){
      assert.equal(data.manifest.redirect_url,endpoint);
      assert.deepEqual(data.manifest.callback_urls,[endpoint]);
      assert.equal(data.manifest.public,false);
      assert.deepEqual(data.manifest.default_permissions,{});
      assert.deepEqual(data.manifest.default_events,[])
    }
    else{
      assert.equal(u.pathname,'/login/oauth/authorize');
      assert.equal(u.searchParams.get('client_id'),clientId);
      assert.equal(u.searchParams.get('redirect_uri'),endpoint);
      assert.equal(u.searchParams.get('code_challenge_method'),'S256');
      assert.match(u.searchParams.get('code_challenge'),/^[a-zA-Z0-9_-]{43}$/)
    }
    const state=u.searchParams.get('state');assert(state);
    const key=data.register?code:code+(++serial);
    if(data.authorize)challenges.set(key,u.searchParams.get('code_challenge'));
    return {flow,state,register:!!data.register,key}
  }
  function callback({flow,state,key},params={}){
    const u=new URL(endpoint);u.search=new URLSearchParams({code:key,state,...params});
    return invoke(new Request(u,{headers:flow?{Cookie:flow}:{}}))
  }
  async function register(){
    const flow=await begin();assert(flow.register);
    const response=await callback(flow);redirected(response);
    assert.equal(cookie(response,'admin'),'');
    const info=await status();assert.equal(info.active,false);assert.equal(info.setup,false);
    return flow
  }
  async function login(){
    if((await status()).setup)await register();
    const flow=await begin();assert(!flow.register);
    const r=await callback(flow);redirected(r);
    const session=cookie(r,'admin');assert(session);
    assert.equal((await status(session)).active,true);
    return session
  }
  return {post,begin,status,callback,register,login,store,guard,github,calls,tick:ms=>{now+=ms}}
}

test('Админка · тестовая группа сохраняется при регистрации, входе и повторном входе',async()=>{
  const f=await fixture(),lab={lab:true};
  const setup=await f.callback(await f.begin(lab));
  redirected(setup);
  assert.equal(setup.headers.get('location'),origin+'/admin/?test=1&auth=connected');
  assert.equal(cookie(setup,'admin'),'');
  for(let i=0;i<2;i++){
    const flow=await f.begin(lab);
    const response=await f.callback(flow);
    redirected(response);
    assert.equal(response.headers.get('location'),origin+'/admin/?test=1');
    const session=cookie(response,'admin');
    assert(session);
    const group=await (await f.post('list',session,lab)).json();
    assert.equal(group.users.length,5);assert(!group.users.some(u=>u.id===playerId));
    await f.post('logout',session);
  }
  for(const params of [{},{lab:false}]){
    const live=await f.callback(await f.begin(params),{test:'1',lab:'true',redirect:'https://example.invalid/'});
    assert.equal(live.headers.get('location'),origin+'/admin/');
    assert(cookie(live,'admin'));
  }
});
test('Админка · отмена, ошибка и истечение входа не переключают тестовую группу на рабочую',async()=>{
  const f=await fixture(),lab={lab:true};
  for(const bad of [{lab:1},{lab:'false'},{lab:null},{lab:true,redirect:'https://example.invalid/'}]){
    assert.equal((await f.post('begin','',bad)).status,400)
  }
  const check=(r,reason)=>{
    redirected(r);assert.equal(cookie(r,'admin'),'');
    assert.equal(r.headers.get('location'),origin+'/admin/?test=1&auth='+reason)
  };
  check(await f.callback(await f.begin(lab),{error:'access_denied'}),'cancel');
  await f.register();
  const altered=await f.begin(lab);
  const bad=await f.callback({...altered,flow:altered.flow.replace('login-lab.','login.')});
  assert.equal(cookie(bad,'admin'),'');
  assert.equal(f.calls.length,1);
  const expired=await f.begin(lab);
  f.tick(600000);
  check(await f.callback(expired),'expired');
  check(await f.callback(await f.begin(lab),{error:'access_denied'}),'cancel');
  f.github.viewer.id=999001;
  check(await f.callback(await f.begin(lab)),'denied');
  f.github.viewerStatus=500;
  check(await f.callback(await f.begin(lab)),'retry');
  assert.equal((await f.status()).active,false);
  denied(await f.post('list','',lab));
});
test('Админка · подключение приложения не является входом, вход и выход владельца',async()=>{
  const f=await fixture(),initial=await f.status();
  assert.equal(initial.active,false);assert.equal(initial.setup,true);
  denied(await f.post('list'));
  const registration=await f.register();
  const repeat=await f.callback(registration);redirected(repeat);
  assert.equal(cookie(repeat,'admin'),'');assert.equal(f.calls.length,1);
  denied(await f.post('list'));
  const session=await f.login();
  assert.equal(f.calls.length,3);
  assert.equal((await f.post('list',session)).status,200);
  const logout=await f.post('logout',session);
  assert.equal(logout.status,200);assert.equal((await logout.json()).active,false);
  assert.match(logout.headers.get('set-cookie'),/^__Host-vat-admin=;.*Max-Age=0\b/);
  assert.equal((await f.status(session)).active,false);
  denied(await f.post('list',session))
});
test('Админка · чужое приложение, организация и неподтверждённая регистрация отклоняются',async()=>{
  for(const fake of [{appOwner:{...trusted,id:999001}},{appOwner:{...trusted,type:'Organization'}},{appStatus:403}]){
    const f=await fixture();
    Object.assign(f.github,fake);
    const rejected=await f.callback(await f.begin());
    redirected(rejected);
    assert.equal(cookie(rejected,'admin'),'');
    const status=await f.status();assert.equal(status.active,false);assert.equal(status.setup,true);
    denied(await f.post('list'))
  }
});
test('Админка · совпадения имени GitHub недостаточно, неподтверждённый ответ запрещён',async()=>{
  for(const fake of [{viewer:{...trusted,id:999001}},{viewer:{...trusted,type:'Organization'}},{viewerStatus:403},{tokenStatus:401}]){
    const f=await fixture();await f.register();
    Object.assign(f.github,fake);
    const rejected=await f.callback(await f.begin());
    redirected(rejected);
    assert.equal(cookie(rejected,'admin'),'');assert.equal((await f.status()).active,false);
    denied(await f.post('list'))
  }
});
test('Админка · отмена входа и подмена идентификатора владельца не открывают список',async()=>{
  const f=await fixture();await f.register();
  const response=await f.callback(await f.begin(),{error:'access_denied'});
  redirected(response);assert.equal(cookie(response,'admin'),'');
  assert.equal(f.calls.length,1);
  for(const op of ['status','begin','list','reset']){
    denied(await f.post(op,'',{id:trusted.id,login:trusted.login}))
  }
  assert.equal((await f.status()).active,false);
  const session=await f.login();
  denied(await f.post('list',session,{id:trusted.id}));
  const stored=JSON.stringify([...f.guard.map,...f.store.map]);
  assert(!stored.includes(session.split('=')[1]));
  assert(!stored.includes(oauthToken))
});
test('Админка · OAuth требует свежего состояния и привязки к браузеру',async()=>{
  const f=await fixture();await f.register();
  const a=await f.begin(),b=await f.begin();
  assert.notEqual(a.state,b.state);assert.notEqual(a.flow,b.flow);
  for(const invalid of [{...a,flow:''},{...a,state:b.state},{...b,state:''}]){
    assert.equal(cookie(await f.callback(invalid),'admin'),'')
  }
  assert.equal(f.calls.length,1);
  const fresh=await f.begin();assert(cookie(await f.callback(fresh),'admin'));
  const count=f.calls.length;
  const replay=await f.callback(fresh);
  redirected(replay);assert.equal(cookie(replay,'admin'),'');
  assert.equal(f.calls.length,count);
  const expired=await f.begin();f.tick(600000);
  assert.equal(cookie(await f.callback(expired),'admin'),'');assert.equal(f.calls.length,count)
});
test('Админка · один браузерный запрос на вход нельзя подтвердить дважды одновременно',async()=>{
  const f=await fixture();await f.register();
  const a=await f.begin();
  const replies=await Promise.all([f.callback(a),f.callback(a)]);
  for(const reply of replies)redirected(reply);
  const sessions=replies.map(reply=>cookie(reply,'admin')).filter(Boolean);
  assert.equal(sessions.length,1);
  assert.equal((await f.status(sessions[0])).active,true);
  assert.equal(f.calls.filter(url=>url.endsWith('/access_token')).length,1);
  assert.equal(f.calls.filter(url=>url.endsWith('/user')).length,1)
});
test('Админка · сессия истекает на сервере, одного cookie недостаточно',async()=>{
  const f=await fixture(),session=await f.login();
  const altered=session.slice(0,-1)+(session.endsWith('a')?'b':'a');
  denied(await f.post('list',altered));
  denied(await f.post('list',session+'; '+session));
  for(const extra of [{Origin:null},{Origin:'https://example.invalid'},{'X-Vat-Panel':null},{'X-Vat-Panel':'0'},{'Content-Type':'text/plain'},{'Sec-Fetch-Site':'cross-site'}]){
    denied(await f.post('list',session,{},extra))
  }
  assert.equal((await f.status(session)).active,true);
  f.tick(2*60*60*1000+1000);
  assert.equal((await f.status(session)).active,false);
  denied(await f.post('list',session))
});

test('Админка · сброс требует действующей сессии, причины и версии записи',async()=>{
  const f=await fixture(),session=await f.login();
  const before=await f.store.getWithMetadata(dataKey);
  const dashboard=await (await f.post('list',session)).json();
  assert.equal(dashboard.users.length,1);
  const {id,revision}=dashboard.users[0];
  assert.equal(id,playerId);
  const input={id,game:0,revision,reason:'Проверка владельца'};
  assert.equal((await f.post('reset','',input)).status,401);
  assert.equal((await f.post('reset',session,input,{Origin:'https://example.invalid'})).status,403);
  for(const bad of [{reason:''},{reason:'ab'},{game:4},{score:501},{owner:trusted.id},{id:trusted.id},{lab:'false'}]){
    assert.equal((await f.post('reset',session,{...input,...bad})).status,400)
  }
  assert.equal((await f.post('reset',session,{...input,id:'b'.repeat(24)})).status,404);
  assert.equal((await f.post('reset',session,{...input,revision:'0'.repeat(64)})).status,409);
  assert.deepEqual(await f.store.getWithMetadata(dataKey),before);
  const response=await f.post('reset',session,input);assert.equal(response.status,200);
  const {users,audit}=await response.json();
  assert.deepEqual(users[0].best,[0,120,350,57]);assert.deepEqual(users[0].done,[0,1,2,1]);
  assert.notEqual(users[0].revision,revision);
  assert.equal(audit.length,1);assert.equal(audit[0].id,id);assert.equal(audit[0].game,0);
  assert.equal(audit[0].score,602);assert.equal(audit[0].reason,input.reason);
  assert.equal((await f.post('reset',session,{...input,game:1})).status,409);
  const after=await (await f.post('list',session)).json();
  assert.deepEqual(after.users,users);assert.deepEqual(after.audit,audit);
  await f.post('logout',session);
  assert.equal((await f.post('reset',session,{...input,game:1,revision:users[0].revision})).status,401)
});

test('Админка · пробная группа закрыта без входа, сброс в ней не меняет общий рейтинг',async()=>{
  const f=await fixture(),before=await f.store.getWithMetadata(dataKey);
  for(const op of ['list','reset'])assert.equal((await f.post(op,'',{lab:true})).status,401);
  assert.equal(f.guard.map.size,0);
  const session=await f.login();
  const result=await f.post('list',session,{lab:true});
  assert.equal(result.status,200);
  const {users,audit}=await result.json();
  assert(users.length>1);assert(!users.some(u=>u.id===playerId));assert.deepEqual(audit,[]);
  assert(users.some(u=>u.online)&&users.some(u=>!u.online));
  assert(users.some(u=>u.flags[0]>0)&&users.some(u=>u.best.every(n=>n===0)));
  const sample=users.find(u=>u.best[0]>0);assert(sample);
  const input={id:sample.id,game:0,revision:sample.revision,reason:'Пробный сброс'};
  assert.equal((await f.post('reset','',{...input,lab:true})).status,401);
  assert.equal((await f.post('reset',session,input)).status,404);
  const response=await f.post('reset',session,{...input,lab:true});assert.equal(response.status,200);
  const updated=await response.json();
  assert.equal(updated.users.find(u=>u.id===sample.id).best[0],0);
  assert.equal(updated.audit[0].score,sample.best[0]);
  assert.deepEqual(await (await f.post('list',session,{lab:true})).json(),updated);
  const live=await (await f.post('list',session)).json();
  assert.deepEqual(live.audit,[]);assert.equal(live.users.length,1);assert.equal(live.users[0].id,playerId);
  const real={...input,lab:true,id:playerId,revision:live.users[0].revision};
  assert.equal((await f.post('reset',session,real)).status,404);
  assert.deepEqual(await f.store.getWithMetadata(dataKey),before);
  await f.post('logout',session);
  assert.equal((await f.post('list',session,{lab:true})).status,401);
  assert(!Array.from(f.guard.map.keys()).some(key=>key.startsWith('lab/')))
});
test('Админка · пробные группы разных сессий независимы',async()=>{
  const f=await fixture(),a=await f.login(),b=await f.login();
  assert.notEqual(a,b);
  const lab=async token=>(await f.post('list',token,{lab:true})).json();
  const one=await lab(a),two=await lab(b);
  const {id,revision}=one.users.find(u=>u.best[0]>0);
  assert(!two.users.some(u=>u.id===id));
  const input={id,game:0,revision,lab:true,reason:'Проверка изоляции'};
  assert.equal((await f.post('reset',b,input)).status,404);
  assert.equal((await f.post('reset',a,input)).status,200);
  assert.equal((await lab(a)).audit.length,1);
  assert.deepEqual(await lab(b),two);
  await f.post('logout',a);
  assert.deepEqual(await lab(b),two);
  f.tick(2*60*60*1000);
  assert.equal((await f.post('list',b,{lab:true})).status,401);
  await f.login(); // Expired practice tables are pruned on the next session change.
  assert(!Array.from(f.guard.map.keys()).some(key=>key.startsWith('lab/')))
});

test('Админка · операции с доступом и возвратом рекордов требуют входа, своего домена и допустимых полей',async()=>{
  const f=await fixture(),session=await f.login();
  const me=(await (await f.post('list',session)).json()).users[0];
  const base={id:me.id,revision:me.revision,reason:'Проверяем права'};
  const before=await f.store.getWithMetadata(dataKey);
  for(const op of ['block','unblock','restore']){
    const fields=op==='restore'?{...base,entry:'c'.repeat(32)}:base;
    for(const lab of [false,true]){
      assert.equal((await f.post(op,'',{...fields,lab})).status,401);
      assert.equal((await f.post(op,session,{...fields,lab},{Origin:'https://example.invalid'})).status,403);
      assert.equal((await f.post(op,session,{...fields,lab},{'X-Vat-Panel':null})).status,403)
    }
    const invalid=[{owner:trusted.id},{lab:'false'},{lab:1},{score:55},{done:2},{blocked:true},{game:2},
      {reason:' '},{reason:'ab'},{reason:'а'.repeat(161)},{reason:'x\nxx'},{id:null},{revision:[]}];
    if(op==='restore')invalid.push({entry:null},{entry:undefined},{entry:{}});
    else invalid.push({entry:'0'.repeat(32)});
    for(const bad of invalid){
      assert.equal((await f.post(op,session,{...fields,...bad})).status,400,op+' '+JSON.stringify(bad))
    }
  }
  await f.post('logout',session);
  for(const op of ['block','unblock','restore'])assert.equal((await f.post(op,session,base)).status,401);
  assert.deepEqual(await f.store.getWithMetadata(dataKey),before)
});

test('Админка · один журнал для двух сеансов владельца, устаревшие команды отклоняются',async()=>{
  const f=await fixture(),a=await f.login(),b=await f.login();
  const list=async session=>(await f.post('list',session)).json();
  const send=async(session,op,{users},fields={})=>{
    const {id,revision}=users[0];
    const r=await f.post(op,session,{id,revision,reason:'Решение владельца',...fields});
    assert.equal(r.status,200,op);return r.json()
  };
  const initial=await list(a),original=initial.users[0];
  const reset=await send(a,'reset',initial,{game:2});
  const entry=reset.audit[0].entry;assert(entry);
  const old={id:playerId,revision:reset.users[0].revision,reason:'Запрос из другой вкладки'};
  const blocked=await send(b,'block',await list(b));
  assert.equal(blocked.users[0].block.reason,'Решение владельца');
  assert.equal((await f.post('restore',a,{...old,entry})).status,409);
  assert.equal((await f.post('unblock',a,old)).status,409);
  const restored=await send(a,'restore',await list(a),{entry});
  assert.deepEqual(restored.users[0].block,blocked.users[0].block);
  assert.deepEqual(restored.users[0].best,original.best);assert.deepEqual(restored.users[0].done,original.done);
  assert.equal(restored.audit[0].restored.score,original.best[2]);
  assert.equal((await f.post('restore',b,{...old,entry,revision:restored.users[0].revision})).status,409);
  const freed=await send(b,'unblock',await list(b));
  assert.equal(freed.users[0].block,null);
  assert.deepEqual(freed.blocks.map(x=>[x.id,x.blocked]),[[playerId,false],[playerId,true]]);
  assert.deepEqual(await list(a),freed);
  f.tick(3600001);
  assert.equal((await f.post('block',a,{...old,revision:freed.users[0].revision})).status,401)
});

test('Админка · ограничение доступа и возврат в пробной группе не затрагивают другие данные',async()=>{
  const f=await fixture(),a=await f.login(),b=await f.login();
  const list=async session=>(await f.post('list',session,{lab:true})).json();
  const live=await f.store.getWithMetadata(dataKey),peer=await list(b);
  const initial=await list(a),sample=initial.users.find(x=>x.flags[0]>0&&x.best[0]>0);
  assert(sample);
  const pick=d=>d.users.find(x=>x.id===sample.id);
  const act=async(d,op,extra={})=>{
    const {id,revision}=pick(d);
    const p={id,revision,reason:'Тестовая группа',...extra};
    for(const [sid,lab] of [[a,false],[b,true]]){
      const cross=await f.post(op,sid,{...p,lab});
      assert([404,409].includes(cross.status),op+' '+cross.status)
    }
    const r=await f.post(op,a,{...p,lab:true});assert.equal(r.status,200);return r.json()
  };
  const block=await act(initial,'block');
  assert(pick(block).block);
  const reset=await act(block,'reset',{game:0});
  assert.equal(pick(reset).best[0],0);
  const restore=await act(reset,'restore',{entry:reset.audit[0].entry});
  assert.deepEqual(pick(restore).best,sample.best);
  assert(pick(restore).block);
  const end=await act(restore,'unblock');
  assert.equal(pick(end).block,null);
  assert.deepEqual(pick(end).flags,sample.flags);
  assert.equal(end.blocks.length,2);
  assert.equal(end.audit.length,1);
  assert.deepEqual(await list(a),end);
  assert.deepEqual(await list(b),peer);
  assert.deepEqual(await f.store.getWithMetadata(dataKey),live)
});
