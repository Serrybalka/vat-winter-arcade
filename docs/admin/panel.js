'use strict';
(()=>{
  const games=['Кнопка салюта','Ват и мандарины','Снежный спуск','Ледяная мозаика'];
  const short=['Кнопка','Ват','Сани','Мозаика'];
  const dt=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',day:'2-digit',month:'2-digit',year:'numeric'});
  const tm=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  const fmt=new Intl.NumberFormat('ru-RU');
  const collator=new Intl.Collator('ru-RU',{numeric:true,sensitivity:'base'});
  const number=n=>fmt.format(n??0);
  const flags=u=>u.flags.reduce((sum,n)=>sum+n,0);
  const normalize=s=>String(s??'').trim().toLowerCase().replaceAll('ё','е');
  const validTime=t=>Number.isFinite(t)&&t>0&&Number.isFinite(new Date(t).getTime());
  const dateTime=t=>validTime(t)?dt.format(t)+' · '+tm.format(t):'Нет данных';
  const unit=g=>g===0?'Сотни нажатий':'Пройдено уровней';
  const note='Сигнал — повод проверить партию. Сам по себе он не доказывает накрутку.';
  const paths={
    frost:'M12 1v22M9 4l3 3 3-3M9 20l3-3 3 3M2.5 6.5l19 11M3.3 10.6l4.1-1.1-1.1-4.1M17.7 18.6l-1.1-4.1 4.1-1.1M2.5 17.5l19-11M3.3 13.4l4.1 1.1-1.1 4.1M17.7 5.4l-1.1 4.1 4.1 1.1',
    admin:'M12 2l8.5 3v6q0 7.1-8.5 11Q3.5 18.1 3.5 11V5L12 2Zm-4 9.5 2.8 2.8 5-5',
    exit:'M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m6-13 5 5-5 5m5-5H8',
    refresh:'M20 6v5h-5m5 0A8 8 0 1 0 18.5 17',
    time:'M3 4v5h5m-5 0a9 9 0 1 1 .8 8M12 7v5l3 2',
    users:'M15.5 21v-2a5 5 0 0 0-5-5h-4a5 5 0 0 0-5 5v2M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Zm4-3a3.5 3.5 0 0 1 0 6.7m2 3.6a5.3 5.3 0 0 1 4 5.3V21',
    alert:'M10.3 4.4a2 2 0 0 1 3.4 0l8 13.5A2 2 0 0 1 20 21H4a2 2 0 0 1-1.7-3.1l8-13.5ZM12 10v4m0 3.3v.1',
    pulse:'M1.5 12h5l3.6-9 4.2 18 3.4-9h4.8',
    check:'M4 13l5 5L20 6',
    close:'M5 5l14 14m0-14L5 19',
    filter:'M3 6h18M6 12h12m-9 6h6',
    search:'M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 0 1 15 0Zm-2 5.6 5 5',
    left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
    down:'M12 4v16m-6-6 6 6 6-6',up:'M12 20V4m-6 6 6-6 6 6',
    sort:'M8 20V4L4 8m12-4v16l4-4',
    reset:'M4 5v5h5M4 10a8.5 8.5 0 1 1 .8 6M10 10l5 5m0-5-5 5',
    restore:'M9 4 3 10l6 6M4 10h10a6 6 0 0 1 0 12h-2',
    lock:'M6 10h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Zm1 0V7a5 5 0 0 1 10 0v3m-5 5v2',
    unlock:'M6 10h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Zm1 0V7a5 5 0 0 1 10 0m-5 8v2',
    chevron:'M6 9l6 6 6-6',
    empty:'M5 3h14l3 11v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-5L5 3ZM2 14h6l1 3h6l1-3h6'
  };
  // Only constant SVG paths are rendered. All strings from the service become text nodes.
  function icon(key){
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','d-ic');
    path.setAttribute('d',paths[key]);svg.append(path);return svg
  }
  function el(tag,cl,...children){
    const n=document.createElement(tag);if(cl)n.className=cl;
    n.append(...children.filter(x=>x!=null));return n
  }
  const block=(cl,...items)=>el('div',cl,...items),span=(cl,...items)=>el('span',cl,...items);
  const label=(n,text)=>{n.setAttribute('aria-label',text);return n};
  function button(cl,desc,action,...children){
    const n=label(el('button',cl,...children),desc);n.type='button';n.title=desc;n.addEventListener('click',action);return n
  }
  function dropdown(desc,options,value,change,symbol){
    const s=label(el('select',''),desc);s.title=desc;
    for(const [k,v] of options){const option=el('option','',v);option.value=String(k);s.append(option)}
    s.value=String(value);s.addEventListener('change',()=>change(s.value));
    return block('d-drop',symbol?icon(symbol):null,s,icon('chevron'))
  }
  function avatar(u,large=false){
    const i=Number.isInteger(u.avatar)&&u.avatar>=0&&u.avatar<=15?u.avatar:0;
    const a=span('d-avatar'+(large?' d-big':'')+(u.online?' d-here':''),span('d-toy d-x'+i%4+' d-y'+Math.floor(i/4)));
    a.setAttribute('aria-hidden','true');return a
  }
  function cover(i){
    const n=span('d-cover d-cover'+i);n.setAttribute('aria-hidden','true');return n
  }
  function dateCell(t){
    if(!validTime(t))return span('d-muted','—');
    const n=el('time','d-date',dt.format(t),el('small','',tm.format(t)));
    n.dateTime=new Date(t).toISOString();n.title=dateTime(t)+' МСК';return n
  }
  const warning=n=>n?label(span('d-flag',icon('alert'),number(n)),'Сигналы '+number(n)):span('d-muted','—');
  const gameOptions=[[-1,'Все игры'],...games.map((g,i)=>[i,g])];
  const orderOptions=[['recent','По активности'],['flag','По сигналам'],['name','По имени'],...games.map((g,i)=>['g'+i,g])];
  const modes=[['all','Все игроки','users'],['alert','С сигналами','alert'],['online','В сети','pulse'],['blocked','Заблокированы','lock']];
  const makePage=()=>({q:'',game:-1,order:'recent',desc:true,mode:'all',page:0});
  function pageSort(p){
    return (a,b)=>{
      let v;
      if(p.order==='name')v=collator.compare(a.name,b.name);
      else if(p.order==='flag')v=(p.game<0?flags(a)-flags(b):a.flags[p.game]-b.flags[p.game]);
      else if(p.order==='recent')v=(a.lastSeen||0)-(b.lastSeen||0);
      else v=a.best[p.order.slice(1)]-b.best[p.order.slice(1)];
      return (p.desc?-v:v)||collator.compare(a.name,b.name)||a.id.localeCompare(b.id)
    }
  }
  window.mountDesk=function mountDesk(root,initial,api){
    let data=initial,disposed=false,busy=false,section='players',selected=null,opener=null,confirming=false,stale=false;
    const pagesByName={players:makePage(),audit:makePage(),blocks:makePage()},limit=15;
    const state=()=>pagesByName[section];
    const records=()=>section==='players'?data.users:data[section]||[];
    const header=el('header','d-head'),layout=block('d-layout'),summary=block('d-summary'),toolbar=block('d-tools'),body=block('d-body'),pager=block('d-pager');
    const status=block('d-status');status.setAttribute('role','status');status.hidden=true;
    const drawer=el('dialog','d-drawer'),ask=el('dialog','d-ask');
    drawer.setAttribute('aria-labelledby','d-name');ask.setAttribute('aria-labelledby','d-prompt');
    const brand=block('d-brand',icon('frost'),el('strong','','Ват и друзья'),span('','Модерация'));
    const exit=button('d-button d-quiet','Выйти',signOut,icon('exit'),span('','Выйти'));
    const session=block('d-session',span('d-owner',icon('admin'),'Serrybalka'),exit);
    header.append(block('d-headerRow',brand,session));
    const pageButtons={
      players:button('d-tab','Игроки',()=>switchPage('players'),icon('users'),'Игроки'),
      audit:button('d-tab','Журнал обнулений',()=>switchPage('audit'),icon('time'),span('d-fullTab','Журнал обнулений'),span('d-miniTab','Обнуления')),
      blocks:button('d-tab','Блокировки',()=>switchPage('blocks'),icon('lock'),'Блокировки')
    };
    const tabs=el('nav','d-tabs',...Object.values(pageButtons));
    const refresh=button('d-button','Обновить',reload,icon('refresh'),span('','Обновить'));
    const stamp=span('d-sync');
    const title=el('h1','');
    layout.append(block('d-heading',title,block('d-syncArea',stamp,refresh)),tabs,status,summary,block('d-panel',toolbar,body,pager));
    root.replaceChildren(header,layout,drawer,ask);
    function lock(value){
      busy=value;exit.disabled=refresh.disabled=busy;layout.setAttribute('aria-busy',String(value));
      for(const tab of Object.values(pageButtons))tab.disabled=busy;
      refresh.classList.toggle('d-refreshing',busy)
    }
    function message(text='',type='error'){
      status.className='d-status d-'+type;status.hidden=!text;
      status.replaceChildren(icon(type==='success'?'check':'alert'),span('',text),button('d-iconBtn','Закрыть сообщение',()=>message(),icon('close')))
    }
    function report(err){
      if(disposed||err?.status===401)return;
      message(err?.message||'Не удалось выполнить действие. Повторите попытку.')
    }
    async function signOut(){
      if(busy||disposed)return;lock(true);
      try{await api.logout()}catch(e){report(e)}
      finally{if(!disposed)lock(false)}
    }
    async function reload(){
      if(busy||disposed)return;lock(true);message();
      try{
        const next=await api.refresh();
        if(disposed)return;data=next;stale=false;render();
      }catch(e){report(e)}
      finally{if(!disposed)lock(false)}
    }
    function switchPage(to){
      if(busy||to===section)return;
      section=to;message();render()
    }
    function render(){
      if(disposed)return;
      const log=section!=='players';
      title.textContent={players:'Игроки и рекорды',audit:'Журнал обнулений',blocks:'История блокировок'}[section];
      stamp.textContent=validTime(data.now)?'Обновлено в '+tm.format(data.now)+' МСК':'Время московское';
      stamp.title=dateTime(data.now)+' МСК';
      for(const [key,tab] of Object.entries(pageButtons))tab.setAttribute('aria-current',section===key?'page':'false');
      const p=state();
      summary.hidden=log;
      if(!log){
        const values=[data.users.length,data.users.filter(u=>flags(u)>0).length,data.users.filter(u=>u.online).length,data.users.filter(u=>u.block).length];
        summary.replaceChildren(...modes.map(([key,name,pic],i)=>{
          const b=button('d-stat d-stat-'+key,name,()=>{
            if(p.mode===key)return;
            p.mode=key;p.page=0;p.game=-1;p.order=key==='alert'?'flag':'recent';p.desc=true;render();
            summary.children[i].focus({preventScroll:true})
          },span('d-sIcon',icon(pic)),span('d-count',span('',name),el('strong','',number(values[i]))),span('d-mark',icon('check')));
          b.setAttribute('aria-pressed',String(p.mode===key));b.setAttribute('aria-label',name+' '+number(values[i]));return b
        }))
      }
      const search=el('input','');search.type='search';search.placeholder=log?'Имя, ID или причина':'Имя или ID игрока';
      search.autocomplete='off';search.value=p.q;label(search,'Поиск по '+(log?'журналу':'игрокам'));
      search.addEventListener('input',()=>{p.q=search.value;p.page=0;fill()});
      const tools=[block('d-search',icon('search'),search)];
      if(section==='audit'||p.mode==='alert')tools.push(dropdown('Фильтр по игре',gameOptions,p.game,v=>{p.game=Number(v);p.page=0;fill()},'filter'));
      if(section==='blocks')tools.push(dropdown('Фильтр по действию',[['all','Все действия'],['block','Блокировка'],['unblock','Разблокировка']],p.mode,v=>{p.mode=v;p.page=0;fill()},'filter'));
      if(!log){
        const order=dropdown('Сортировка игроков',orderOptions,p.order,v=>sort(v,false),'sort');
        const flip=button('d-iconBtn d-flip',p.desc?'Сортировать по возрастанию':'Сортировать по убыванию',()=>sort(p.order,true),icon(p.desc?'down':'up'));
        tools.push(block('d-sort',order,flip))
      }
      if(log)tools.push(span('d-logTotal','Записей в журнале · '+number(records().length)));
      if(!log&&p.mode==='alert')tools.push(block('d-note',icon('alert'),note));
      toolbar.replaceChildren(...tools);
      fill()
    }
    function sort(key,toggle){
      const p=state();p.desc=toggle&&p.order===key?!p.desc:key!=='name';p.order=key;p.page=0;render()
    }
    function fill(){
      const p=state(),q=normalize(p.q),log=section!=='players',history=section==='blocks';
      const all=records().filter(x=>{
        if(q&&![x.name,x.id,x.targetId,x.reason,x.restored?.reason].some(y=>normalize(y).includes(q)))return false;
        if(history)return p.mode==='all'||(p.mode==='block')===x.blocked;
        if(log)return p.game<0||x.game===p.game;
        if(p.mode==='blocked')return !!x.block;
        if(p.mode==='alert')return p.game<0?flags(x)>0:x.flags[p.game]>0;
        return p.mode!=='online'||x.online;
      });
      all.sort(log?(a,b)=>b.at-a.at:pageSort(p));
      const n=all.length,pages=Math.ceil(n/limit);
      p.page=Math.max(0,Math.min(p.page,pages-1));
      const offset=limit*p.page,items=all.slice(offset,offset+limit);
      pager.hidden=!n;
      if(!n){
        const filtered=q||p.game>=0||p.mode!=='all';
        const text=filtered?'Ничего не найдено':log?'В журнале пока нет записей':'Здесь появятся игроки';
        const sub=filtered?'Попробуйте изменить запрос или фильтр.':history?'Здесь сохранятся причины и время блокировок и разблокировок.':log?'После обнуления здесь сохранятся причина и прежний результат.':'Список обновится по кнопке «Обновить».';
        const clear=filtered?button('d-button','Сбросить фильтры',()=>{Object.assign(p,makePage());render()},'Сбросить фильтры'):null;
        body.replaceChildren(block('d-empty',icon('empty'),el('b','',text),span('',sub),clear));return;
      }
      const table=el('table',history?'d-table d-audit d-history':log?'d-table d-audit d-resets':'d-table d-roster');
      label(table,history?'История блокировок':log?'История обнулений':'Результаты игроков');
      const head=el('tr','');
      function column(name,key,art){
        const th=el('th','');th.scope='col';
        if(key){
          const current=p.order===key;
          if(current)th.setAttribute('aria-sort',p.desc?'descending':'ascending');
          const arrow=icon(current?p.desc?'down':'up':'sort');
          th.append(button('d-headingBtn','Сортировать · '+name,()=>sort(key,true),art,span('',name),arrow));
        }else th.append(name);
        head.append(th)
      }
      if(history){
        ['Дата · МСК','Игрок','Действие','Причина'].forEach(s=>column(s))
      }else if(log){
        ['Дата · МСК','Игрок','Игра','Обнуление','Причина','Восстановление'].forEach(s=>column(s))
      }else{
        column('Игрок','name');games.forEach((g,i)=>column(g,'g'+i,cover(i)));column('Сигналы','flag');column('Активность · МСК','recent');column('')
      }
      const tbody=el('tbody','');
      for(const row of items)tbody.append(history?historyRow(row):log?auditRow(row):playerRow(row));
      table.append(el('thead','',head),tbody);body.replaceChildren(table);
      const pagesBar=block('d-pages');
      const go=to=>{
        p.page=to;fill();toolbar.scrollIntoView({block:'start'});body.querySelector('.d-user,.d-restore')?.focus({preventScroll:true})
      };
      if(pages>1){
        const before=button('d-iconBtn','Предыдущая страница',()=>go(p.page-1),icon('left'));before.disabled=p.page===0;
        const after=button('d-iconBtn','Следующая страница',()=>go(p.page+1),icon('right'));after.disabled=p.page===pages-1;
        pagesBar.append(before,span('',(p.page+1)+' / '+pages),after)
      }
      const range=span('d-range',number(offset+1)+'–'+number(offset+items.length)+' из '+number(n));range.setAttribute('aria-live','polite');
      pager.replaceChildren(range,pagesBar)
    }
    const td=(cl,...children)=>el('td',cl,...children);
    function userCell(u){
      const b=button('d-user','Открыть профиль · '+u.name,()=>openUser(u,b),
        avatar(u),span('d-userText',el('b','',u.name),el('small','', 'ID '+u.id.slice(0,8))));
      b.title=u.name+' · '+u.id;
      return td('d-player',b)
    }
    function playerRow(u){
      const row=el('tr',u.block?'d-clickRow d-blockedRow':'d-clickRow',userCell(u));
      row.addEventListener('click',event=>{if(!event.target.closest('button'))openUser(u,row.querySelector('button'))});
      games.forEach((name,i)=>{
        const score=el('strong','',number(u.best[i]));
        const cell=td('d-score'+(u.flags[i]?' d-watch':''),span('d-gameTag',cover(i),short[i]),score);
        cell.title=name+' · '+unit(i)+' '+number(u.done[i])+' · Сигналы '+number(u.flags[i]);
        label(cell,name+'. Очки '+number(u.best[i])+'. Сигналы '+number(u.flags[i]));row.append(cell)
      });
      const activity=u.block?span('d-locked',icon('lock'),'Заблокирован'):u.online?span('d-live','В сети'):dateCell(u.lastSeen);
      if(u.block)activity.title='Блокировка · '+dateTime(u.block.at)+' МСК';
      row.append(td('d-flags',warning(flags(u))),td('d-activity',activity),td('d-more',icon('right')));
      return row
    }
    function identityCell(a){
      const identity=block('d-userText',el('b','',a.name),el('small','',a.id));identity.title=a.id;
      return td('d-aPlayer',identity)
    }
    function historyRow(a){
      const action=a.blocked?span('d-locked',icon('lock'),'Блокировка'):span('d-unlocked',icon('unlock'),'Разблокировка');
      return el('tr','',td('d-aTime',dateCell(a.at)),identityCell(a),td('d-aAccess',action),td('d-reason',a.reason))
    }
    const change=(x,y)=>number(x)+' → '+number(y);
    function restoreCell(a){
      const r=a.restored;
      if(r){
        const info=el('details','d-restored',el('summary','',icon('check'),'Восстановлено',icon('chevron')),
          el('small','',dateTime(r.at)+' МСК'),
          el('b','',change(r.priorScore,r.score)),
          el('small','',unit(a.game)+' '+change(r.priorDone,r.done)),
          block('d-reason',r.reason));
        return td('d-aRestore',info)
      }
      const u=data.users.find(p=>p.id===a.targetId);
      if(!u||!a.entry)return td('d-aRestore',el('small','','Запись недоступна'));
      const b=button('d-button d-restore','Восстановить · '+a.name+' · '+games[a.game],
        ()=>confirm(u,'restore',a.game,a),icon('restore'),'Восстановить');
      b.disabled=stale;
      if(stale)b.title='Сначала обновите список';
      const rename=u.id!==a.id||u.name!==a.name;
      return td('d-aRestore',b,rename?el('small','','Сейчас · '+u.name):null)
    }
    function auditRow(a){
      return el('tr','',td('d-aTime',dateCell(a.at)),identityCell(a),td('d-aGame',span('',cover(a.game),games[a.game])),
        td('d-aScore',el('b','',change(a.score,0)),el('small','',unit(a.game)+' '+change(a.done,0))),td('d-reason',a.reason),restoreCell(a))
    }
    function openUser(u,focusBack){
      if(busy||disposed||drawer.open)return;
      selected=u;opener=focusBack;renderUser();drawer.showModal();drawer.scrollTop=0
    }
    function closeDrawer(){
      if(busy||confirming)return;
      drawer.close();selected=null;
      if(opener?.isConnected)opener.focus({preventScroll:true});
      opener=null
    }
    drawer.addEventListener('cancel',e=>{e.preventDefault();closeDrawer()});
    drawer.addEventListener('click',e=>{if(e.target===drawer)closeDrawer()});
    function renderUser(){
      const u=selected;if(!u)return;
      const name=el('h2','',u.name);name.id='d-name';
      const x=button('d-iconBtn','Закрыть профиль',closeDrawer,icon('close'));
      const top=block('d-drawerTitle',avatar(u,true),block('d-idText',name,span('','ID '+u.id)),x);
      const when=block('d-when',u.online?span('d-live','В сети'):span('d-muted','Не в сети'),span('',validTime(u.lastSeen)?'Активность '+dateTime(u.lastSeen)+' МСК':'Время активности неизвестно'));
      const access=u.block?'Разблокировать':'Заблокировать';
      const accessBtn=button('d-button '+(u.block?'d-restore':'d-restrict'),access,
        ()=>confirm(u,u.block?'unblock':'block'),icon(u.block?'unlock':'lock'),access);
      accessBtn.disabled=stale;
      const accessInfo=u.block?
        block('d-accessInfo',span('d-locked',icon('lock'),'Игрок заблокирован'),el('small','',dateTime(u.block.at)+' МСК'),block('d-reason',u.block.reason)):
        block('d-accessInfo',el('b','','Доступ к рейтингу'),el('small','','Игрок может участвовать во всех играх.'));
      const accessCard=block(u.block?'d-access d-restricted':'d-access',accessInfo,accessBtn);
      const records=block('d-records');
      games.forEach((g,i)=>{
        const reset=button('d-action','Обнулить · '+g,()=>confirm(u,'reset',i),icon('reset'),span('','Обнулить'));
        reset.disabled=stale||!(u.best[i]||u.done[i]);if(reset.disabled)reset.title=stale?'Сначала обновите список':'Результат уже нулевой';
        const meta=span('d-gameInfo',el('b','',g),el('small','',unit(i)+' '+number(u.done[i])));
        records.append(block('d-record',cover(i),meta,u.flags[i]?warning(u.flags[i]):null,el('strong','',number(u.best[i])),reset))
      });
      const events=el('ol','d-eventList');
      let only=false,game=-1;
      const filter=button('d-toggle','Только сигналы',()=>{only=!only;renderEvents()},icon('alert'),'Только сигналы');
      const choose=dropdown('События по игре',gameOptions,game,v=>{game=Number(v);renderEvents()});
      function renderEvents(){
        filter.setAttribute('aria-pressed',String(only));
        const recent=u.events.filter(e=>(!only||e.suspect)&&(game<0||game===e.game)).sort((a,b)=>b.at-a.at);
        const items=recent.map(e=>el('li',e.suspect?'d-suspect':'',icon(e.suspect?'alert':'time'),
          block('',el('b','',e.label),el('small','',games[e.game]+' · '+dateTime(e.at)+' МСК'))));
        if(!items.length)items.push(el('li','d-noEvents',u.events.length?'Таких событий нет.':'Событий пока нет.'));
        events.replaceChildren(...items)
      }
      renderEvents();
      drawer.replaceChildren(block('d-drawerIn',top,when,accessCard,el('h3','','Рекорды'),records,
        block('d-subheading',el('h3','','Последние события'),flags(u)?warning(flags(u)):null),
        block('d-note',icon('alert'),note),block('d-eFilters',filter,choose),events))
    }
    function closeAsk(){
      if(busy)return;ask.close();confirming=false
    }
    ask.addEventListener('cancel',e=>{e.preventDefault();closeAsk()});
    function confirm(u,op,game,entry){
      const restore=op==='restore',reset=op==='reset',scoreAction=restore||reset,positive=restore||op==='unblock';
      const current=()=>restore?section==='audit'&&data.audit.includes(entry)&&entry.targetId===u.id&&!entry.restored:selected===u;
      if(disposed||busy||stale||confirming||!current())return;
      confirming=true;
      const [heading,verb,reasonLabel,success]={
        reset:['Обнулить результат?','Обнулить результат','Причина обнуления','Результат обнулён'],
        restore:['Восстановить результат?','Восстановить','Причина восстановления','Результат восстановлен'],
        block:['Заблокировать игрока?','Заблокировать','Причина блокировки','Игрок заблокирован'],
        unblock:['Разблокировать игрока?','Разблокировать','Причина разблокировки','Доступ к рейтингу открыт']
      }[op];
      const h=el('h2','',heading);h.id='d-prompt';
      const prompt=scoreAction?
        block('d-chosen',cover(game),block('',el('b','',games[game]),el('small','',u.name+' · ID '+u.id))):
        block('d-chosen',avatar(u),block('',el('b','',u.name),el('small','','ID '+u.id)));
      const detail=block('d-preview');
      let help;
      if(scoreAction){
        const score=restore?Math.max(u.best[game],entry.score):0,done=restore?Math.max(u.done[game],entry.done):0;
        if(restore){
          const previous=block('d-source',el('b','','Обнуление · '+dateTime(entry.at)+' МСК'),
            span('','Рекорд '+number(entry.score)+' · '+unit(game)+' '+number(entry.done)),
            block('d-reason',entry.reason));
          if(entry.id!==u.id||entry.name!==u.name)previous.append(el('small','','Прежний профиль · '+entry.name+' · ID '+entry.id));
          detail.append(previous)
        }
        detail.append(block('d-wipe',block('',span('','Рекорд'),el('b','',change(u.best[game],score))),
          block('',span('',unit(game)),el('b','',change(u.done[game],done)))));
        if(restore)help='Сравним текущие и прежние результаты. Для каждого показателя сохраним большее значение.'+(u.block?' Игрок останется заблокированным.':'');
        else help='Рекорд и '+(game===0?'счётчик сотен нажатий':'пройденные уровни')+' этой игры обнулятся, текущие партии завершатся. Результат можно вернуть из журнала обнулений.'
      }else if(op==='block'){
        help='Рейтинговые партии завершатся на всех устройствах игрока. Его результаты исчезнут из общих таблиц. Очки и уровни сохранятся. Останется доступна тренировка.'
      }else{
        detail.append(block('d-source',el('b','','Блокировка · '+dateTime(u.block.at)+' МСК'),block('d-reason',u.block.reason)));
        help='Игрок снова сможет участвовать в рейтингах на всех устройствах. В таблицы вернутся сохранённые результаты. Обнулённые рекорды можно восстановить отдельно.'
      }
      const input=el('textarea','');input.id='d-reason';input.rows=3;input.minLength=3;input.maxLength=160;input.required=true;
      input.placeholder='Укажите основание для записи в журнале';
      const why=el('label','',reasonLabel);why.htmlFor=input.id;
      const counter=span('d-counter','0 / 160');
      const cancel=button('d-button','Отмена',closeAsk,'Отмена');
      const submit=el('button',positive?'d-button d-positive':'d-button d-danger',verb);submit.type='submit';submit.disabled=true;
      const error=block('d-validation');error.setAttribute('role','alert');error.hidden=true;
      const warning=el('p',positive?'d-help d-info':'d-help',help);
      const hint=el('small','d-hint','От 3 до 160 знаков в одну строку. Причина попадёт в журнал.');
      hint.id='d-hint';warning.id='d-explain';input.setAttribute('aria-describedby','d-hint');ask.setAttribute('aria-describedby','d-explain');
      const form=el('form','d-form',h,prompt,detail,warning,block('d-label',why,counter),input,hint,error,block('d-actions',cancel,submit));
      const oneLine=()=>!/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(input.value);
      function valid(){return input.value.trim().length>=3&&input.value.length<=160&&oneLine()}
      input.addEventListener('input',()=>{
        counter.textContent=input.value.length+' / 160';submit.disabled=busy||!valid();
        error.hidden=oneLine();
        if(!error.hidden)error.textContent='Уберите переносы строк и невидимые символы.'
      });
      form.addEventListener('submit',async e=>{
        e.preventDefault();
        if(!valid()||busy||disposed||!confirming||!current()||stale)return;
        lock(true);cancel.disabled=input.disabled=submit.disabled=true;submit.textContent='Сохраняем…';
        try{
          const fields={id:u.id,revision:u.revision,reason:input.value.trim()};
          if(reset)fields.game=game;
          if(restore)fields.entry=entry.entry;
          const next=await api[op](fields);
          if(disposed)return;
          data=next;stale=false;
          ask.close();confirming=false;if(drawer.open)drawer.close();selected=null;opener=null;
          render();message(success+'. '+u.name+(scoreAction?' · '+games[game]:'')+'. Действие записано в журнал.','success');
          status.scrollIntoView({block:'nearest'})
        }catch(e){
          if(disposed||e?.status===401)return;
          if(e?.status===409||e?.status===404){
            ask.close();confirming=false;if(drawer.open)drawer.close();selected=null;opener=null;stale=true;
            try{
              const next=await api.refresh();if(disposed)return;
              data=next;stale=false;render();
              message('Данные изменились. Список обновлён. Проверьте запись перед повторным действием.')
            }catch(err){if(!disposed&&err?.status!==401){render();message('Данные устарели. Обновите список перед следующим действием.')}}
            if(!disposed)status.scrollIntoView({block:'nearest'})
          }else{
            error.textContent=e?.message||'Не удалось сохранить изменение.';error.hidden=false;
            submit.textContent=verb;input.disabled=cancel.disabled=false;submit.disabled=!valid()
          }
        }finally{if(!disposed)lock(false)}
      });
      ask.replaceChildren(form);ask.showModal();input.focus({preventScroll:true});ask.scrollTop=0
    }
    render();
    return ()=>{
      disposed=true;
      if(ask.open)ask.close();
      if(drawer.open)drawer.close();
      if(root.contains(layout))root.replaceChildren();
      selected=opener=data=null
    }
  }
})();
