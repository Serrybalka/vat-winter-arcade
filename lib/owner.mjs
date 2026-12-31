import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {readDashboard,resetRecord} from './moderation.mjs';
import {labStore} from './practice.mjs';

const origin='https://vat-winter-arcade.netlify.app';
const endpoint=origin+'/.netlify/functions/owner';
const home=origin+'/admin/';
const ownerId=172399720;
const flowCookie='__Host-vat-flow',sessionCookie='__Host-vat-admin';
const binding='github.owner.v1',life=3600;
const ticket=()=>randomBytes(32).toString('base64url');
const hash=t=>createHash('sha256').update(t).digest('base64url');
const safe=/^[A-Za-z0-9_-]{43}$/;
const headers={'Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'",
  'Cross-Origin-Resource-Policy':'same-origin','X-Frame-Options':'DENY','X-Robots-Tag':'noindex'};
const cookie=(name,value,age,mode='Strict')=>name+'='+value+'; Path=/; Max-Age='+age+'; Secure; HttpOnly; SameSite='+mode;
function readCookie(req,name){
 const parts=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(name+'='));
 return parts.length===1?parts[0].slice(name.length+1):''
}
const json=(body,status=200,extra={})=>Response.json(body,{status,headers:{...headers,...extra}});
const error=(status,msg)=>json({error:msg},status);
const wrong=()=>error(400,'Проверь данные запроса.');
function back(message,session,lab){
 const h=new Headers(headers);
 const target=new URL(home);
 if(lab)target.searchParams.set('test','1');
 if(message)target.searchParams.set('auth',message);
 h.set('Location',target.href);
 h.append('Set-Cookie',cookie(flowCookie,'',0,'Lax'));
 if(session)h.append('Set-Cookie',cookie(sessionCookie,session,life));
 return new Response(null,{status:303,headers:h});
}
const getRecord=async guard=>guard.getWithMetadata(binding,{type:'json'});
const isOwner=p=>p?.id===ownerId&&p.type==='User';
function activeSession(req,record,now){
 const token=readCookie(req,sessionCookie);
 if(!safe.test(token)||record?.id!==ownerId)return null;
 const fingerprint=hash(token);
 return record.sessions.find(s=>s.key===fingerprint&&s.until>now&&s.id===ownerId)||null
}
async function updateSessions(guard,now,remove,add){
 for(let attempt=0;attempt<5;attempt++){
   const current=await getRecord(guard);
   if(current?.data.id!==ownerId)throw Error('owner');
   const sessions=current.data.sessions.filter(s=>s.key!==remove&&s.until>now);
   if(add)sessions.push({key:hash(add),until:now+life*1000,id:ownerId});
   const saved=await guard.setJSON(binding,{...current.data,sessions:sessions.slice(-6)},{onlyIfMatch:current.etag});
   if(saved.modified){
     const retained=new Set(sessions.slice(-6).map(s=>s.key));
     await Promise.allSettled(current.data.sessions.filter(s=>!retained.has(s.key)).map(s=>guard.delete('lab/'+s.key)));
     return
   }
 }
 throw Error('concurrent changes')
}

// Single-use, time-bound flow identifiers, with no verifier in the store.
async function useFlow(guard,now,state,create){
 const key='login.nonces.v1',id=hash(state);
 for(let attempt=0;attempt<5;attempt++){
   const prev=await guard.getWithMetadata(key,{type:'json'});
   const flows=(prev?.data??[]).filter(f=>f.until>now);
   const i=flows.findIndex(f=>f.id===id);
   if(create)flows.push({id,until:now+600000});
   else if(i<0)return false;
   else flows.splice(i,1);
   const result=await guard.setJSON(key,flows.slice(-256),prev?{onlyIfMatch:prev.etag}:{onlyIfNew:true});
   if(result.modified)return true
 }
 throw Error('concurrent logins')
}
async function begin(guard,account,now,lab=false){
 // Only the browser that requested the redirect has the random HttpOnly verifier.
 // Bind the chosen return view to state, never to a user-provided redirect URL.
 const verifier=ticket(),action=(account?'login':'setup')+(lab?'-lab':'');
 const flow=action+'.'+now+'.'+verifier;
 const state=hash('vat-state-v1:'+flow);
 await useFlow(guard,now,state,true);
 const h={'Set-Cookie':cookie(flowCookie,flow,600,'Lax')};
 if(!account){
   return json({register:'https://github.com/settings/apps/new?state='+state,manifest:{
     name:'Vat Arcade Owner '+randomBytes(3).toString('hex'),url:home,
     description:'Вход владельца в панель новогодних игр «Ват и друзья». Только открытый профиль.',
     hook_attributes:{active:false,url:endpoint},redirect_url:endpoint,callback_urls:[endpoint],
     public:false,default_events:[],default_permissions:{},request_oauth_on_install:false
   }},200,h);
 }
 const params=new URLSearchParams({client_id:account.clientId,redirect_uri:endpoint,state,
    code_challenge:hash(verifier),code_challenge_method:'S256',login:'Serrybalka',allow_signup:'false'});
 return json({authorize:'https://github.com/login/oauth/authorize?'+params},200,h)
}
async function github(call,url,method,fields,token){
 const h={Accept:'application/json','User-Agent':'Vat-Arcade-Owner'};
 if(token)h.Authorization='Bearer '+token;
 if(fields)h['Content-Type']='application/x-www-form-urlencoded';
 const r=await call(url,{method,headers:h,body:fields?new URLSearchParams(fields).toString():undefined,
    redirect:'error',signal:AbortSignal.timeout(8500)});
 if(!r.ok)throw Error('github');
 return r.json()
}
async function callback(req,guard,now,call,flow,finish){
 const params=new URL(req.url).searchParams;
 const [action,issued,verifier]=flow.split('.');
 const state=params.get('state')||'',code=params.get('code')||'';
 if(!/^(login|setup)(?:-lab)?\.\d{10,15}\.[\w-]{43}$/.test(flow)||now<Number(issued)||now-Number(issued)>=600000||
     params.getAll('state').length!==1||!safe.test(state)||
     !timingSafeEqual(Buffer.from(state),Buffer.from(hash('vat-state-v1:'+flow))))return finish('expired');
 if(!await useFlow(guard,now,state,false))return finish('expired');
 if(params.has('error')||params.getAll('code').length!==1||!/^[-\w.]{1,256}$/.test(code))return finish('cancel');
 const account=(await getRecord(guard))?.data;
 if(action==='setup'||action==='setup-lab'){
    if(account)return finish('connected');
    const app=await github(call,'https://api.github.com/app-manifests/'+code+'/conversions','POST');
    if(!isOwner(app?.owner))return finish('denied');
    if(!app.client_id||!app.client_secret)throw Error('credentials');
    // Registration alone is never a login. Discard PEM and webhook material immediately.
    const result=await guard.setJSON(binding,{id:ownerId,clientId:app.client_id,secret:app.client_secret,sessions:[]},{onlyIfNew:true});
    return finish(result.modified?'connected':'retry')
 }
 if(account?.id!==ownerId)return finish('expired');
 const token=await github(call,'https://github.com/login/oauth/access_token','POST',
   {client_id:account.clientId,client_secret:account.secret,code,redirect_uri:endpoint,code_verifier:verifier});
 if(typeof token?.access_token!=='string'||!token.access_token)return finish('retry');
 const user=await github(call,'https://api.github.com/user','GET',null,token.access_token);
 if(!isOwner(user))return finish('denied');
 const raw=ticket();
 await updateSessions(guard,now,activeSession(req,account,now)?.key,raw);
 return finish('',raw)
}
const exact=(x,fields)=>Object.keys(x).every(k=>fields.includes(k));
export async function owner(req,{guard,store,now=Date.now(),call=fetch}){
 try{
   const url=new URL(req.url);
   if(url.origin+url.pathname!==endpoint)return error(403,'Недоступно.');
   if(req.method==='GET'){
     if(!url.searchParams.has('state'))return error(403,'Доступ только для владельца.');
     const flow=readCookie(req,flowCookie);
     const lab=/^(login|setup)-lab\./.test(flow);
     const finish=(message,session)=>back(message,session,lab);
     try{return await callback(req,guard,now,call,flow,finish)}catch{return finish('retry')}
   }
   if(req.method!=='POST')return error(405,'Метод недоступен.');
   if(req.headers.get('Origin')!==origin||req.headers.get('X-Vat-Panel')!=='1'||
      req.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json'||
      ![null,'same-origin'].includes(req.headers.get('Sec-Fetch-Site')))return error(403,'Открой панель на сайте аркады.');
   if(Number(req.headers.get('content-length'))>4096)return wrong();
   const body=await req.text();
   if(body.length>4096)return wrong();
   let x;
   try{x=JSON.parse(body)}catch{return wrong()}
   if(!x||typeof x!=='object'||Array.isArray(x))return wrong();
   const account=(await getRecord(guard))?.data;
   const session=activeSession(req,account,now);
   if(x.op==='status'&&exact(x,['op']))return json({active:!!session,setup:!account,until:session?.until||0});
   if(x.op==='begin'){
     if(!exact(x,['op','lab'])||('lab' in x&&typeof x.lab!=='boolean'))return wrong();
     return await begin(guard,account,now,x.lab)
   }
   if(x.op==='logout'&&exact(x,['op'])){
     if(session)await updateSessions(guard,now,session.key);
     return json({active:false},200,{'Set-Cookie':cookie(sessionCookie,'',0)})
   }
   if(!session)return error(401,'Войди через GitHub с аккаунтом владельца.');
   if(!['list','reset'].includes(x.op)||('lab' in x&&typeof x.lab!=='boolean'))return wrong();
   if(!exact(x,x.op==='list'?['op','lab']:['op','lab','id','game','revision','reason']))return wrong();
   const source=x.lab?await labStore(guard,session.key,now):store;
   if(x.op==='list')return json(await readDashboard(source,now));
   const {id,game,revision,reason}=x;
   if(typeof reason!=='string'||reason.trim().length<3||reason.length>160)return wrong();
   return json(await resetRecord(source,{id,game,revision,reason},now));
 }catch(e){
   if([400,404,409].includes(e.status))return error(e.status,e.message);
   return error(503,'Сервер временно недоступен. Повтори попытку.')
 }
}
