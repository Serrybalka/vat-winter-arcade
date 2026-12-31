'use strict';
(()=>{
 const origin='https://vat-winter-arcade.netlify.app';
 const params=new URLSearchParams(location.search);
 const hint=params.get('auth');
 let preview=params.get('test')==='1';
 if(location.origin!==origin){
   location.replace(origin+'/admin/'+(preview?'?test=1':''));return
 }
 const $=id=>document.getElementById(id);
 const gate=$('entry'),desk=$('desk'),login=$('github'),text=login.querySelector('span'),notice=$('feedback'),desc=$('desc');
 // If the flow cookie already expired, retain the safer view in the originating
 // tab on retry. This hint has no effect on server authentication.
 const pendingLab='vat.pending.lab';
 try{
   if(hint==='expired'&&sessionStorage.getItem(pendingLab)==='1')preview=true;
   sessionStorage.removeItem(pendingLab);
 }catch{}
 history.replaceState(null,'','/admin/'+(preview?'?test=1':''));
 let cleanup,deadline,expiry,retry=false,generation=0;
 const alerts={denied:'Эта панель доступна только владельцу аркады. Выберите его аккаунт GitHub.',
   retry:'Не удалось подтвердить вход. Повторите попытку.',expired:'Время подтверждения истекло. Войдите ещё раз.',
   cancel:'Вход отменён.',connected:'Подключение готово. Подтвердите вход в GitHub.'};
 function notify(msg){
   notice.hidden=!msg;notice.textContent=msg||''
 }
 function clear(){
   generation++;clearTimeout(expiry);deadline=0;
   if(cleanup)cleanup();
   desk.replaceChildren();cleanup=null;desk.hidden=true;$('lab').hidden=true;gate.hidden=false
 }
 function show(setup,msg){
   clear();retry=false;
   desc.textContent=setup?'Один раз подключите вход через личный аккаунт GitHub. Доступ к файлам репозиториев не требуется.':'Для просмотра игроков, рекордов и журнала проверок войдите с аккаунтом владельца аркады.';
   text.textContent=setup?'Подключить GitHub':'Войти через GitHub';
   login.disabled=false;notify(msg)
 }
 async function post(op,fields={}){
   const gen=generation;
   let r,p;
   try{
     r=await fetch('/.netlify/functions/owner',{method:'POST',credentials:'same-origin',cache:'no-store',
       redirect:'error',headers:{'Content-Type':'application/json','X-Vat-Panel':'1'},
       body:JSON.stringify({op,...fields}),signal:AbortSignal.timeout(18000)});
     if(r.status===429)throw Object.assign(Error('Слишком много запросов. Повторите через минуту.'),{limited:true});
     p=await r.json()
   }catch(e){if(e.limited)throw e;throw Error('Не удалось связаться с сервером. Проверьте подключение и повторите попытку.')}
   if(gen!==generation)throw Object.assign(Error('Сессия изменена'),{status:401});
   if(r.status===401)show(false,alerts.expired);
   if(!r.ok)throw Object.assign(Error(p.error||'Запрос не выполнен.'),{status:r.status});
   return p
 }
 const logout=async()=>{
   await post('logout');
   show(false,'Вы вышли из панели.');
   if(channel)channel.postMessage('logout')
 };
 const refresh=()=>post('list',{lab:preview});
 const action=op=>fields=>post(op,{...fields,lab:preview});
 const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('vat-panel-exit'):null;
 if(channel)channel.onmessage=({data})=>{if(data==='logout')show(false,'Вы вышли из панели.')};
 async function init(){
   login.disabled=true;text.textContent='Подключаемся…';
   try{
     const s=await post('status');
     if(!s.active){show(s.setup,Object.hasOwn(alerts,hint)?alerts[hint]:'');return}
     const data=await refresh();
     cleanup=window.mountDesk(desk,data,{refresh,logout,reset:action('reset'),block:action('block'),unblock:action('unblock'),restore:action('restore')});
     gate.hidden=true;desk.hidden=false;$('lab').hidden=!preview;
     const remaining=Math.max(0,Math.min(3600000,s.until-data.now));
     deadline=Date.now()+remaining;expiry=setTimeout(()=>show(false,alerts.expired),remaining);
   }catch(e){
     if(e.status===401)return;
     show(false,e.message);retry=true;text.textContent='Повторить подключение'
   }
 }
 login.addEventListener('click',async()=>{
   if(retry){init();return}
   const previous=text.textContent;login.disabled=true;text.textContent='Переходим в GitHub…';notify('');
   try{
     const r=await post('begin',{lab:preview});
     try{if(preview)sessionStorage.setItem(pendingLab,'1');else sessionStorage.removeItem(pendingLab)}catch{}
     if(r.authorize){location.assign(r.authorize);return}
     const form=document.createElement('form');
     form.method='post';form.action=r.register;
     const input=document.createElement('input');input.type='hidden';input.name='manifest';input.value=JSON.stringify(r.manifest);
     form.append(input);document.body.append(form);form.submit();
   }catch(e){notify(e.message);login.disabled=false;text.textContent=previous}
 });
 window.addEventListener('pagehide',clear);
 window.addEventListener('pageshow',e=>{if(e.persisted)init()});
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden||!deadline)return;
   if(deadline<=Date.now()){show(false,alerts.expired);return}
   post('status').then(s=>{if(!s.active)show(false,alerts.expired)}).catch(()=>{})
 });
 init()
})();
