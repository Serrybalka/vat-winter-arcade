import {getStore} from '@netlify/blobs';
import {exchange} from '../../lib/arcade.mjs';
import {liveStore} from '../../lib/live-store.mjs';
const origins=new Set(['https://serrybalka.github.io','https://vat-winter-arcade.netlify.app']);
export const config={rateLimit:{windowLimit:150,windowSize:60,aggregateBy:['ip','domain']}};
export default async function handle(req){
 const origin=req.headers.get('origin')||'';
 if(!origins.has(origin))return new Response(null,{status:403});
 const headers={'access-control-allow-origin':origin,'access-control-allow-methods':'POST, OPTIONS',
 'access-control-allow-headers':'Content-Type','cache-control':'private, no-store','vary':'Origin','x-content-type-options':'nosniff'};
 const reply=(obj,status=200)=>Response.json(obj,{status,headers});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return reply({error:'Нужен POST'},405);
 if(Number(req.headers.get('content-length'))>32768)return reply({error:'Размер запроса'},413);
 try{
   const body=await req.text();
   if(body.length>32768)return reply({error:'Размер запроса'},413);
   const x=JSON.parse(body);
   const store=liveStore(getStore({name:'winter-arcade',consistency:'strong'}));
   return reply(await exchange(store,x));
 }catch(e){
   if(e instanceof SyntaxError)return reply({error:'Формат данных'},400);
   if([400,409,422,423,503].includes(e.status))return reply({error:e.message},e.status);
   console.error('Arcade storage unavailable',e.name,e.statusCode);
   return reply({error:'Сервис временно недоступен'},503)
 }
}
