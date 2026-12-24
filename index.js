import { characters, getRequestHeaders, getThumbnailUrl } from '../../../../script.js';

const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
let active=null;
function openRanking(){
 if(active)return;
 const overlay=el('div','scr-overlay'), panel=el('section','scr-panel');
 const header=el('div','scr-header'), title=el('strong','','Рейтинг чатов'), close=el('button','menu_button','×');
 close.title='Закрыть'; header.append(title,close);
 const controls=el('div','scr-controls'), all=el('button','menu_button','Все чаты'), bots=el('button','menu_button','По ботам'), refresh=el('button','menu_button','Обновить');
 const search=el('input','text_pole');search.placeholder='Поиск по имени бота';
 controls.append(all,bots,refresh);const status=el('div','scr-status'), list=el('div','scr-list');
 panel.append(header,controls,search,status,list);overlay.append(panel);document.body.append(overlay);
 let mode='all', rows=[], controller=null, failed=0, busy=false;
 active=overlay;
 function destroy(){controller?.abort();rows=[];overlay.remove();active=null;document.removeEventListener('keydown',escape);}
 function escape(e){if(e.key==='Escape')destroy();}
 close.onclick=destroy;overlay.onclick=e=>{if(e.target===overlay)destroy();};document.addEventListener('keydown',escape);
 function row(rank,b,sub,count){
 const r=el('div','scr-row'), num=el('span','scr-rank',String(rank)), img=el('img','scr-avatar');
 img.src=getThumbnailUrl('avatar',b.avatar);img.alt='';img.loading='lazy';
 const info=el('div','scr-info');info.append(el('strong','',b.name),el('small','',sub));
 const n=el('div','scr-count');n.append(el('strong','',count.toLocaleString('ru-RU')),el('small','','сообщ.'));
 r.append(num,img,info,n);return r;
 }
 function render(){
 all.classList.toggle('scr-selected',mode==='all');bots.classList.toggle('scr-selected',mode==='bots');
 list.replaceChildren();const q=search.value.trim().toLocaleLowerCase();
 const filtered=rows.filter(b=>b.name.toLocaleLowerCase().includes(q));
 if(mode==='all'){
 const chats=filtered.flatMap(b=>b.chats.map(c=>({b,c}))).sort((a,b)=>b.c.count-a.c.count);
 chats.forEach(({b,c},i)=>list.append(row(i+1,b,c.name,c.count)));
 }else{
 filtered.sort((a,b)=>b.chats[0].count-a.chats[0].count).forEach((b,i)=>{
 const d=el('details','scr-group'), summary=el('summary');summary.append(row(i+1,b,b.chats.length+' чатов · самый длинный',b.chats[0].count));d.append(summary);
 b.chats.forEach((c,j)=>{const r=el('div','scr-child');r.append(el('span','', (j+1)+'. '+c.name),el('strong','',c.count.toLocaleString('ru-RU')));d.append(r);});list.append(d);
 });
 }
 if(!list.children.length&&!busy)list.append(el('div','scr-status','Нет чатов'));
 }
 all.onclick=()=>{mode='all';render();};bots.onclick=()=>{mode='bots';render();};search.oninput=render;
 async function scan(){
 controller?.abort();const job=new AbortController();controller=job;rows=[];failed=0;busy=true;refresh.disabled=true;render();
 const roster=characters.filter(c=>c?.avatar&&c.avatar!=='none').map(c=>({name:c.name,avatar:c.avatar}));
 let next=0,done=0;status.textContent='Подсчёт: 0 / '+roster.length;
 async function worker(){while(!job.signal.aborted&&next<roster.length){
 const b=roster[next++];try{
 const response=await fetch('/api/characters/chats',{method:'POST',headers:getRequestHeaders(),body:JSON.stringify({avatar_url:b.avatar}),signal:job.signal,cache:'no-store'});
 if(!response.ok)throw Error('HTTP '+response.status);
 const data=await response.json();if(job.signal.aborted)return;
 const chats=Object.values(data||{}).filter(c=>c&&typeof c.file_name==='string'&&Number.isFinite(Number(c.chat_items))&&c.chat_items!=null).map(c=>({name:c.file_name.replace(/\.jsonl$/i,''),count:Math.max(0,Number(c.chat_items))})).sort((a,b)=>b.count-a.count);
 if(chats.length)rows.push({...b,chats});
 }catch(e){if(job.signal.aborted)return;failed++;}
 done++;status.textContent='Подсчёт: '+done+' / '+roster.length;
 }}
 await Promise.all(Array.from({length:Math.min(3,roster.length)},worker));
 if(job.signal.aborted)return;busy=false;refresh.disabled=false;status.textContent=rows.reduce((n,b)=>n+b.chats.length,0)+' чатов'+(failed?' · не удалось прочитать ботов: '+failed:'');render();
 }
 refresh.onclick=scan;scan();
}
function init(){const menu=document.getElementById('extensionsMenu');if(!menu||document.getElementById('scr-menu'))return;
 const item=el('div','list-group-item flex-container flexGap5 interactable');item.id='scr-menu';item.tabIndex=0;item.setAttribute('role','button');
 item.append(el('div','fa-solid fa-ranking-star extensionsMenuExtensionButton'),el('span','','Рейтинг чатов'));item.onclick=openRanking;item.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openRanking();}};menu.append(item);
}
jQuery(init);
