const APP_VERSION=192;
const $=s=>document.querySelector(s),main=$('main');
const h=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k.flat(Infinity).filter(x=>x||x===0));return e};
const B=(t,fn,cls='')=>{const b=h('button',{textContent:t,onclick:fn,className:cls}),k=/^(Save|Save changes)$/.test(t)?'check':/^(Close|Cancel|Dismiss)$/.test(t)?'x':'';
  if(k)try{const ic=ico(k,18);b.textContent='';b.append(ic,h('span',{className:'vh',textContent:t}));b.title=t;b.setAttribute('aria-label',t);b.classList.add('wico',k==='check'?'sv':'cl')}catch{}return b},bar=(...k)=>h('div',{className:'bar'},k);
let db,items=new Map,timers={},last=0,cleanup;
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const store=(n,m='readonly')=>db.transaction(n,m).objectStore(n);
// big PDF and web-page files stay in the database; memory only keeps a small stub (off:1, size)
const isBig=it=>it.type==='file'&&typeof it.data==='string'&&it.data.length>2e5&&/^data:(application\/pdf|text\/html)/.test(it.data.slice(0,30));
const trim=it=>{if(isBig(it)){it.size=it.data.length;it.off=1;delete it.data}return it},fcache=new Map;
const sizeOf=it=>it?.off?it.size:(it?.data?.length||0);
async function fileData(id){const it=items.get(id);if(!it)return;if(!it.off)return it.data;if(fcache.has(id))return fcache.get(id);
  const d=(await req(store('items').get(id)))?.data;if(d){fcache.set(id,d);if(fcache.size>2)fcache.delete(fcache.keys().next().value)}return d}
const withData=async it=>{if(!it.off)return it;const o={...it,data:await fileData(it.id)};delete o.off;delete o.size;return o};
const meta=(k,v)=>v===undefined?req(store('meta').get(k)):req(store('meta','readwrite').put(v,k));
function save(it,now){if(it.type==='card')fixCardKind(it);if(it.type==='todo'&&it.done&&!it.deleted)setTimeout(dayDone,300);pokeSync();if(it.type==='file'&&it.data)setTimeout(()=>trim(it),3000);it.rev=last=Math.max(Date.now(),last+1);items.set(it.id,it);clearTimeout(timers[it.id]);
  const w=()=>(it.off?withData(it).then(o=>req(store('items','readwrite').put(o))):req(store('items','readwrite').put(it))).catch(e=>alert('Save failed: '+e.message));now?w():timers[it.id]=setTimeout(w,300)}
var pokeT;function pokeSync(){clearTimeout(pokeT);pokeT=setTimeout(()=>{if(db&&!syncing&&opt('autosync',1)&&localStorage.getItem('signed')&&localStorage.getItem('cid'))sync(true)},10000)}
const add=o=>{o.id=crypto.randomUUID();save(o,1);return o};
const live=t=>{const o=[];for(const i of items.values())if(!i.deleted&&(!t||i.type===t))o.push(i);return o};
const kids=f=>live().filter(i=>['folder','page','pdf','video','web','draw','card'].includes(i.type)&&(i.folder||'')===f);
function drop(it){it.deleted=true;const src=it.src;delete it.data;delete it.off;delete it.size;fcache.delete(it.id);save(it,1);
  if(it.type==='folder')kids(it.id).forEach(drop);
  if(it.type==='page')live('file').filter(f=>f.page===it.id).forEach(detach);
  const s=items.get(src);if(s&&!s.page&&!live().some(i=>i.src===src))drop(s)}
const cardIcons=(edit,del)=>[Object.assign(I('pencil','Edit card',edit),{className:'ic qed'}),del&&Object.assign(I('trash','Delete card',del),{className:'ic qdel'})].filter(Boolean);
// one tap removes a card; Undo brings it back with its progress, and its picture is only cleared away afterwards
function trashCard(c,refresh,back=refresh,said='Card deleted'){c.deleted=true;save(c,1);refresh();let undone=false;
  actBar(said,[['Undo',()=>{undone=true;c.deleted=false;save(c,1);back()}]]);setTimeout(()=>{if(!undone&&c.deleted)drop(c)},15000)}
function detach(f){if(live().some(i=>i.src===f.id)){f.page='';save(f,1)}else drop(f)}
// after opening a card's source: a button, and Back, that return to the same card
let backCard=null;
function dropBack(){backCard?.el.remove();backCard=null}
function setBack(id,go){dropBack();const ret=()=>{dropBack();go()};
  const el=h('div',{className:'backcard'},B('↩ Back to card',ret,'go'),I('x','Hide',()=>{dropBack();const s=items.get(id);s&&dueMark(s)}));document.body.append(el);backCard={id,el,go:ret}}
function show(...k){redraw=null;if(backCard&&navStack[navStack.length-1]?.[1][0]?.id!==backCard.id)dropBack();if(document.body.classList.contains('rfs')&&!k.flat().some(x=>x?.querySelector?.('.pages,.webframe')))document.body.classList.remove('rfs','focus'),document.fullscreenElement&&document.exitFullscreen().catch(()=>{});cleanup?.();cleanup=null;speechSynthesis?.cancel();main.replaceChildren(...k.flat().filter(Boolean));main.scrollTop=0;main.classList.remove('pgin');void main.offsetWidth;main.classList.add('pgin')}
const read=f=>{const t=f.size>2e5?task(f.name):null;return new Promise((ok,no)=>{const r=new FileReader;
  r.onprogress=e=>e.lengthComputable&&t?.set(e.loaded/e.total*100,'Adding '+Math.round(e.loaded/e.total*100)+'%');
  r.onload=()=>{t?.done('Saved on this device');ok(r.result)};r.onerror=()=>{t?.fail('Could not read this file');no(r.error)};r.readAsDataURL(f)})};
const pick=(accept,fn)=>h('input',{type:'file',accept,multiple:true,onchange:async e=>{for(const f of e.target.files)await fn(f)}}).click();
const nameOf=i=>i.title||i.name||stripMarks(i.front)||'Image card';
const look={folder:['📁','#d99a2b','Folder'],page:['📝','#1f8a6d','Paper'],pdf:['📕','#c4493d','PDF'],video:['▶️','#7a56c2','Video'],card:['🃏','#2f74c0','Card'],web:['🌐','#2a9d8f','Web page'],draw:['✏️','#c77d2e','Drawing']};
const open=i=>(chipOff=null,pushRecent(i),{folder:x=>library(x.id),page:x=>note(x),pdf:x=>reader(x),video,web:x=>webreader(x),draw:drawing,card:editCard})[i.type](i);
function itemActions(it){const sa=shareActions(it);
  return[{q:1,on:it.fav,short:it.fav?'Favorited':'Favorite',icon:'star',label:it.fav?'Remove from favorites':'Add to favorites',fn:()=>{it.fav=!it.fav;save(it,1);drawNav()}},sa[0],
    {icon:'pencil',label:'Rename',fn:()=>{const n=prompt('New name',nameOf(it));if(n){it[it.type==='page'||it.type==='video'?'title':it.type==='card'?'front':'name']=n;save(it,1);open(it)}}},
    {icon:'folder',label:'Move to folder',fn:()=>moveDialog(it)},it.type!=='card'&&{icon:'calendar',label:'Exam date or FSRS',fn:()=>examDialog(it)},
    {danger:1,icon:'trash',label:'Delete',fn:()=>{if(confirm('Delete "'+nameOf(it)+'"?')){drop(it);library(it.folder||'')}}}].filter(Boolean)}
var redraw=null; // set by screens that list things, cleared on every screen change
function moveDialog(it){const inside=f=>f&&(f.id===it.id||inside(items.get(f.folder))),path=f=>(items.get(f.folder)?path(items.get(f.folder))+' › ':'')+f.name;
  const go=to=>{it.folder=to;save(it,1);live('folder').filter(f=>f.of===it.id).forEach(f=>{f.folder=to;save(f,1)});drawNav();redraw?.()};
  menuDialog('Move to',[{icon:'folder',label:'Library',fn:()=>go('')},...live('folder').filter(f=>!inside(f)).map(f=>({icon:'folder',label:path(f),fn:()=>go(f.id)}))],'Search folders')}
// top bar of an item: back, optional always-visible buttons (mid), then one ⋯ menu (extra() + move/exam/rename/delete)
// full screen shows only the page or video; a click brings the buttons for a few seconds
let uiTimer;
function peekUI(on=!document.body.classList.contains('showui')){clearTimeout(uiTimer);document.body.classList.toggle('showui',on);
  if(on)uiTimer=setTimeout(function hide(){if((matchMedia('(hover:hover)').matches&&document.querySelector('#rfsbar:hover,.vhead:hover,.pgpill:hover'))||document.querySelector('.vhead :focus-visible,#rfsbar :focus-visible'))uiTimer=setTimeout(hide,1500);else document.body.classList.remove('showui')},3500)}
function fsTap(root){let from=null;root.addEventListener('pointerdown',e=>from=[e.clientX,e.clientY,Date.now()],true);
  root.addEventListener('pointerup',e=>{const s=from;from=null;if(!s||!document.body.classList.contains('rfs')||Math.hypot(e.clientX-s[0],e.clientY-s[1])>10||Date.now()-s[2]>500||e.target.closest?.('button,a,input,textarea,dialog,aside,.rpanel,.selbar,.findbar'))return;
    if((root.ownerDocument||root).getSelection?.().toString())return;peekUI()},true)}
function rfsBar(){let b=document.getElementById('rfsbar');if(!b){b=h('div',{id:'rfsbar'},I('panel','Notes and cards',()=>document.querySelector('.reader .top button[title^="Annotations"]')?.click()),I('minimize','Exit full screen',()=>{document.body.classList.remove('rfs');readFs(false)}));document.body.append(b)}return b}
function readFs(on){const d=document;if(on)rfsBar();d.body.classList.toggle('focus',on);if(on){d.documentElement.requestFullscreen?.().catch(()=>{})}else if(d.fullscreenElement)d.exitFullscreen().catch(()=>{})}
addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&document.body.classList.contains('rfs'))document.body.classList.remove('focus','rfs')});
function tools(it,mid=[],extra=()=>[],lead){const fs=['pdf','web'].includes(it.type)?I('maximize','Full screen',()=>{const on=!document.body.classList.contains('rfs');document.body.classList.toggle('rfs',on);readFs(on);peekUI(on)}):null;
  return h('div',{className:'bar tb top'},...(lead||[I('arrow-left','Back',()=>library(it.folder||''))]),...mid.filter(Boolean),h('span',{className:'sp'}),fs,moreBtn(()=>[...extra().filter(Boolean).map(m=>({q:1,...m})),...itemActions(it)]))}
function addMenu(f){menuDialog('Add',[{icon:'file',label:'Paper',fn:()=>note(addTo(f,{type:'page',title:'Untitled',blocks:[{t:'',d:0}]}))},
  {icon:'folder-plus',label:'Folder',fn:()=>{const n=prompt('Folder name');if(n){add({type:'folder',name:n,folder:f});library(f)}}},{icon:'upload',label:'Import file',fn:()=>addFile(f)},
  {icon:'play',label:'YouTube video',fn:()=>addVideo(f)},{icon:'pen',label:'Drawing',fn:()=>drawing(addTo(f,{type:'draw',name:'Untitled drawing',objs:[],view:{x:0,y:0,z:1}}))},{icon:'cards',label:'Flashcard',fn:()=>editCard(null,f)}])}
// ---- the Library as a file manager: drag, select, keys, and files or folders dropped from the computer
const fm={grid:null,f:'',sel:new Set,last:'',cut:[]};
const fmOn=()=>fm.grid?.isConnected&&!document.querySelector('dialog[open]');
const fmIds=()=>[...fm.grid.querySelectorAll('[data-item]')].map(e=>e.dataset.item);
const fmItems=ids=>ids.map(id=>items.get(id)).filter(i=>i&&!i.deleted);
const fmInside=(it,id)=>{for(let f=items.get(id);f;f=items.get(f.folder))if(f.id===it.id)return true;return false};
const canGo=(it,to)=>(it.folder||'')!==to&&!fmInside(it,to);
function fmMove(list,to){const move=list.filter(it=>canGo(it,to));if(!move.length)return;const from=move.map(it=>[it,it.folder||'']);
  const put=(it,dest)=>{it.folder=dest;save(it,1);live('folder').filter(f=>f.of===it.id).forEach(f=>{f.folder=dest;save(f,1)})};
  move.forEach(it=>put(it,to));library(fm.f);drawNav();
  actBar((move.length>1?move.length+' items':'"'+nameOf(move[0]).slice(0,30)+'"')+' moved',[['Undo',()=>{from.forEach(([it,d])=>put(it,d));library(fm.f);drawNav()}]])}
function fmMoveDialog(list){const path=f=>(items.get(f.folder)?path(items.get(f.folder))+' › ':'')+f.name,ok=id=>list.every(it=>!fmInside(it,id)&&it.id!==id);
  menuDialog('Move to',[{icon:'folder',label:'Library',fn:()=>fmMove(list,'')},...live('folder').filter(f=>!f.of&&ok(f.id)).map(f=>({icon:'folder',label:path(f),fn:()=>fmMove(list,f.id)}))],'Search folders')}
function fmDelete(list){if(!list.length||!confirm('Delete '+(list.length>1?list.length+' items':'"'+nameOf(list[0])+'"')+'?'))return;list.forEach(drop);library(fm.f);drawNav()}
function fmRename(it){const n=prompt('New name',nameOf(it));if(!n)return;it[it.type==='page'||it.type==='video'?'title':'name']=n;save(it,1);library(fm.f);drawNav()}
function fmPaint(){fm.grid.querySelectorAll('[data-item]').forEach(e=>e.classList.toggle('fmsel',fm.sel.has(e.dataset.item)));$('.selacts')?.remove();if(!fm.sel.size)return;
  const list=()=>fmItems([...fm.sel]);
  fm.grid.after(h('div',{className:'selacts'},h('span',{textContent:fm.sel.size+' selected'}),B('Move',()=>fmMoveDialog(list())),B('Delete',()=>fmDelete(list())),I('x','Clear selection',()=>{fm.sel.clear();fmPaint()})))}
function fmToggle(id,range){if(range&&fm.last){const all=fmIds(),a=all.indexOf(fm.last),b=all.indexOf(id);if(a>=0&&b>=0)all.slice(Math.min(a,b),Math.max(a,b)+1).forEach(x=>fm.sel.add(x))}
  else{fm.sel.has(id)?fm.sel.delete(id):fm.sel.add(id);fm.last=id}fmPaint()}
function fileManager(grid,f){if(fm.f!==f)fm.last='';fm.grid=grid;fm.f=f;fm.sel.clear();
  let p=null,eat=false;
  const target=(x,y)=>document.elementFromPoint(x,y)?.closest('[data-drop]');
  const mark=t=>{$('.fmover')?.classList.remove('fmover');t?.classList.add('fmover')};
  const end=()=>{if(!p)return;clearTimeout(p.timer);p.ghost?.remove();mark();document.body.classList.remove('dragging');p=null};
  const drag=e=>{if(!p.ghost){if(!fm.sel.has(p.id)){fm.sel.clear();fmPaint()}p.ids=fm.sel.size?[...fm.sel]:[p.id];
      p.ghost=h('div',{className:'dragghost',textContent:p.ids.length>1?p.ids.length+' items':nameOf(items.get(p.id)).slice(0,40)});document.body.append(p.ghost);document.body.classList.add('dragging');try{grid.setPointerCapture(p.pid)}catch{}}
    p.ghost.style.transform='translate('+(e.clientX+12)+'px,'+(e.clientY+12)+'px)';const t=target(e.clientX,e.clientY);mark(t&&fmItems(p.ids).some(it=>canGo(it,t.dataset.drop))?t:null);
    const m=document.querySelector('main'),r=m.getBoundingClientRect();if(e.clientY<r.top+50)m.scrollTop-=14;else if(e.clientY>r.bottom-50)m.scrollTop+=14};
  grid.onpointerdown=e=>{end();eat=false;const el=e.target.closest('[data-item]');if(!el||e.button||e.target.closest('.bacts,.gname button:last-child'))return;
    p={id:el.dataset.item,x:e.clientX,y:e.clientY,pid:e.pointerId,touch:e.pointerType!=='mouse'};
    if(p.touch)p.timer=setTimeout(()=>{if(!p)return;p.held=true;navigator.vibrate?.(15);if(!fm.sel.has(p.id))fmToggle(p.id);else p.again=true},420)};
  grid.onpointermove=e=>{if(!p)return;const far=Math.hypot(e.clientX-p.x,e.clientY-p.y)>8;if(p.ghost)return drag(e);if(!far)return;if(p.touch&&!p.held)return end();drag(e)};
  grid.onpointerup=e=>{if(!p)return;const q=p,t=q.ghost&&target(e.clientX,e.clientY);eat=!!(q.ghost||q.held);if(q.held&&!q.ghost&&q.again)fmToggle(q.id);end();if(t)fmMove(fmItems(q.ids),t.dataset.drop)};
  grid.onpointercancel=end;
  // a held finger drags, so the page must stop scrolling then
  grid.addEventListener('touchmove',e=>{if(p?.held)e.preventDefault()},{passive:false});
  grid.addEventListener('dragstart',e=>e.preventDefault());
  grid.addEventListener('click',e=>{const el=e.target.closest('[data-item]');if(eat){eat=false;e.stopPropagation();e.preventDefault();return}if(!el||e.target.closest('.bacts,.gname button:last-child'))return;
    if(e.ctrlKey||e.metaKey||e.shiftKey||fm.sel.size){e.stopPropagation();e.preventDefault();fmToggle(el.dataset.item,e.shiftKey)}},true);
  grid.addEventListener('contextmenu',e=>{const el=e.target.closest('[data-item]');if(!el)return;e.preventDefault();if(p?.touch)return;end();const id=el.dataset.item,it=items.get(id);
    if(fm.sel.has(id)&&fm.sel.size>1){const l=fmItems([...fm.sel]);return menuDialog(l.length+' items',[{icon:'folder',label:'Move to folder',fn:()=>fmMoveDialog(l)},{danger:1,icon:'trash',label:'Delete',fn:()=>fmDelete(l)}])}
    menuDialog(nameOf(it),itemActions(it))})}
addEventListener('keydown',e=>{if(!fmOn()||e.altKey||e.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey,list=fmItems([...fm.sel]);let done=true;
  if(mod&&k==='a'){fmIds().forEach(id=>fm.sel.add(id));fmPaint()}
  else if(mod&&k==='x'&&list.length){fm.cut=list.map(i=>i.id);toast(list.length+' cut. Open a folder and press Ctrl+V.');fm.sel.clear();fmPaint()}
  else if(mod&&k==='v'&&fm.cut.length){const l=fmItems(fm.cut);fm.cut=[];fmMove(l,fm.f)}
  else if(!mod&&k==='delete'&&list.length)fmDelete(list);
  else if(!mod&&k==='f2'&&list.length===1)fmRename(list[0]);
  else if(k==='escape'&&list.length){fm.sel.clear();fmPaint()}
  else done=false;
  if(done){e.preventDefault();e.stopImmediatePropagation()}},true);
async function fmImport(folder,x){const name=x.name.replace(/\.\w+$/,'');
  if(/\.html?$/i.test(x.name))await savePage(folder,await x.text(),name);
  else if(/\.(docx|pptx|doc|ppt)$/i.test(x.name))await importOffice(folder,x);
  else if(x.type==='application/pdf'||/\.pdf$/i.test(x.name)){const src=add({type:'file',name:x.name,data:await read(x)});add({type:'pdf',name:x.name,src:src.id,folder,marks:[],hl:[]})}
  else if(/\.(md|markdown|txt)$/i.test(x.name)){const md=(await x.text()).replace(/\r\n?/g,'\n');addTo(folder,{type:'page',title:name,md,blocks:md.split('\n').map(t=>({t,d:0}))})}
  else return false;
  return true}
async function fmTake(folder,entry,skipped){if(entry.name.startsWith('.'))return;
  if(entry.isFile){const x=await new Promise((ok,no)=>entry.file(ok,no));if(!await fmImport(folder,x))skipped.push(x.name);return}
  const dir=addTo(folder,{type:'folder',name:entry.name}),reader_=entry.createReader();
  for(;;){const some=await new Promise((ok,no)=>reader_.readEntries(ok,no));if(!some.length)break;for(const c of some)await fmTake(dir.id,c,skipped)}}
const fromPc=e=>fmOn()&&[...e.dataTransfer?.types||[]].includes('Files');
const pcFolder=e=>e.target.closest?.('[data-drop]')?.dataset.drop??fm.f;
addEventListener('dragover',e=>{if(!fromPc(e))return;e.preventDefault();$('.fmover')?.classList.remove('fmover');e.target.closest?.('[data-drop]')?.classList.add('fmover')});
addEventListener('dragleave',e=>{if(!e.relatedTarget)$('.fmover')?.classList.remove('fmover')});
addEventListener('drop',async e=>{if(!fromPc(e))return;e.preventDefault();$('.fmover')?.classList.remove('fmover');
  const to=pcFolder(e),here=fm.f,entries=[...e.dataTransfer.items||[]].map(i=>i.webkitGetAsEntry?.()).filter(Boolean),files=[...e.dataTransfer.files],skipped=[];
  if(entries.length)for(const x of entries)await fmTake(to,x,skipped);else for(const x of files)if(!await fmImport(to,x))skipped.push(x.name);
  library(here);drawNav();if(skipped.length)toast('Not added (unsupported): '+skipped.slice(0,3).join(', ')+(skipped.length>3?' +'+(skipped.length-3)+' more':''))});
function library(f=''){const dir=items.get(f),grid=h('div',{className:'grid'}),view=PG('libView','list');
  const fill=q=>{const found=(q?live().filter(i=>look[i.type]&&(q[0]==='#'?tagsOf(i).has(q.slice(1)):(nameOf(i)+JSON.stringify(i.blocks||'')).toLowerCase().includes(q))):kids(f).filter(i=>i.type!=='card'&&!i.of)).sort((a,b)=>nameOf(a).localeCompare(nameOf(b)));
    if(!found.length){grid.replaceChildren(h('div',{className:'empty'},ico(q?'search':'folder',30),h('b',{textContent:q?'No matches':'Nothing here yet'}),h('small',{textContent:q?'Try a different word.':'Tap + to add a paper, PDF, video or web page.'})));return}
    grid.replaceChildren(...[['folder','Folders'],['res','Resources'],['card','Cards']].flatMap(([type,title])=>{const group=found.filter(i=>type==='res'?['page','pdf','video','web','draw'].includes(i.type):i.type===type);if(!group.length)return[];
      if(view==='grid')return[h('h2',{className:'sec',textContent:title}),h('div',{className:'gtiles'},...group.map(i=>gtile(i,()=>library(f))))];
      return[h('h2',{className:'sec',textContent:title}),...group.map(i=>{const t=(i.type==='pdf'||i.type==='web'||i.type==='video')?bookRow(i,()=>library(f)):h('div',{className:'tile'},h('button',{className:'name',onclick:()=>open(i)},tico(i,17),h('span',{textContent:nameOf(i).slice(0,60)})),i.type==='folder'&&h('small',{textContent:kids(i.id).length}),h('span',{className:'bacts'},moreBtn(()=>itemActions(i))));if(i.type==='folder')t.dataset.drop=i.id;t.dataset.item=i.id;return t})]}))};
  const crumbs=[];for(let d=dir;d;d=items.get(d.folder))crumbs.unshift(d);
  fileManager(grid,f);
  const q=h('input',{placeholder:'Search everything',hidden:true,oninput:e=>fill(e.target.value.toLowerCase())});
  const find=I('search','Quick switcher (Ctrl+K)',quickSwitch);
  show(dir&&h('div',{className:'bar crumbs'},[{id:'',name:'Library'},...crumbs].map(d=>{const b=B(d.name,()=>library(d.id));b.dataset.drop=d.id;return b})),
    h('div',{className:'meta head1'},h('div',{className:'hl'},menuBtn(),h('h1',{textContent:dir?dir.name:'Library'})),h('div',{className:'acts'},find,I(view==='grid'?'list':'grid',view==='grid'?'Show as list':'Show as grid',()=>{PS('libView',view==='grid'?'list':'grid');library(f)}),B('Study',()=>study(f),'go'),moreBtn(()=>[{icon:'cards',label:'Cards ('+cardsUnder(f).length+')',fn:()=>cardList(f)},{icon:'upload',label:'Import or export',fn:()=>settingsPage(SETTINGS.find(s=>s.k==='import'))},{icon:'trash',label:'Recycle bin',fn:recycle},...(dir?itemActions(dir):[])]))),
    q,allTags().length>0&&h('div',{className:'bar tb chips'},allTags().slice(0,14).map(([t])=>B('#'+t,()=>{q.hidden=false;q.value='#'+t;fill('#'+t)}))),grid,h('button',{className:'fab',title:'Add',ariaLabel:'Add',onclick:()=>addMenu(f)},ico('plus',24)));fill('');redraw=()=>library(f)}
function gtile(i,refresh){const dir=i.type==='folder',n=dir?kids(i.id).length:0,p=dir?0:Math.round(progOf(i)*100),nm=(nameOf(i)||'Untitled').replace(/\.(pdf|docx|pptx)$/i,'').slice(0,70);
  const cover=dir?h('span',{className:'gf'},tico(i,36),h('small',{textContent:n+(n===1?' item':' items')})):thumbEl(i);if(dir)cover.style.setProperty('--tc',colourOf(i));
  const t=h('div',{className:'gtile'+(dir?' gfolder':'')},h('button',{className:'gcover',onclick:()=>open(i),ariaLabel:'Open '+nm},cover,p>0&&h('div',{className:'pbar'},h('i',{style:'width:'+p+'%'}))),
    h('div',{className:'gname'},h('button',{onclick:()=>open(i),textContent:nm}),i.fav&&ico('star',13),moreBtn(()=>itemActions(i))));
  if(dir)t.dataset.drop=i.id;t.dataset.item=i.id;return t}
function lineCards(){return[]} // papers are plain Markdown; they no longer make cards
function note(p,from){p.ann||=[];if(p.md==null){p.md=toMd(p.blocks||[]);p.blocks=p.md.split('\n').map(t=>({t,d:0}));save(p,1)}
  const info=h('div'),files=h('div');let cur=0;
  const sync=()=>{p.blocks=p.md.split('\n').map(t=>({t,d:0}))};
  const count=()=>info.replaceChildren(h('small',{textContent:(p.md.trim()?p.md.trim().split(/\s+/).length:0)+' words'}),bar([...new Set(p.blocks.flatMap(b=>[...b.t.matchAll(/(?<!!)\[\[([^\[\]|]+)(?:\|[^\[\]]*)?\]\]/g)].map(m=>m[1])))].map(n=>B('→ '+n,()=>note(live('page').find(x=>x.title===n)||add({type:'page',title:n,folder:p.folder,blocks:[{t:'',d:0}],md:''}))))));
  const att=()=>files.replaceChildren(...live('file').filter(f=>f.page===p.id).map(f=>bar(B('📎 '+f.name,async()=>{if(!/\.pdf$/i.test(f.name))return h('a',{href:await fileData(f.id),download:f.name}).click();
    reader(live('pdf').find(x=>x.src===f.id)||add({type:'pdf',name:f.name,src:f.id,folder:p.folder,marks:[],hl:[]}))}),B('Remove',()=>{if(confirm('Remove '+f.name+'?')){detach(f);att()}}))));
  const backlinks=h('div',{className:'backlinks'}),refs=()=>{const hits=mentions(p),groups=new Map;hits.forEach(m=>(groups.get(m.src)||groups.set(m.src,[]).get(m.src)).push(m));
    backlinks.replaceChildren(...(hits.length?[h('details',{className:'bl'},h('summary',{},ico('link',14),h('span',{textContent:hits.length+' linked'})),[...groups].map(([src,list])=>h('div',{className:'blp'},h('b',{className:'name',textContent:src?(nameOf(src)||'Untitled'):'Cards'}),
      list.map(m=>h('button',{className:'blb',onclick:m.go},m.where&&h('small',{textContent:m.where+' · '}),h('span',{textContent:m.text.slice(0,200)}))))))]:[]))};
  // ---- editor: one plain Markdown text, like Obsidian's source mode; the eye switches to the rendered page
  const mdArea=h('textarea',{className:'mdarea',value:p.md,spellcheck:false,placeholder:'Start writing…  # Heading · **bold** · - list · - [ ] task · [[link]]'}),mdWrap=h('div',{className:'mdwrap'},enhance(mdArea,false)),readView=h('div',{className:'readview',hidden:true});
  const grow=()=>{if(!mdArea.offsetParent)return;const y=main.scrollTop;mdArea.style.height='auto';mdArea.style.height=mdArea.scrollHeight+2+'px';main.scrollTop=y};
  const changed=()=>{p.md=mdArea.value;sync();save(p);count();refs();grow();importBtn.hidden=!!p.md};
  const importTxt=()=>pick('.txt,.md,.markdown,text/plain,text/markdown',async x=>{const t=(await x.text()).replace(/\r\n?/g,'\n');setRead(false);mdArea.focus();const a=mdArea.selectionStart;mdArea.setRangeText((a?'\n':'')+t+(a?'\n':''),a,mdArea.selectionEnd,'end');
    if(!p.title||p.title==='Untitled'){p.title=x.name.replace(/\.[^.]+$/,'');const el=document.querySelector('.ptitle');if(el)el.value=p.title}changed()});
  const importBtn=B('Import from a text file',importTxt);importBtn.hidden=!!p.md;mdWrap.append(importBtn);
  typeof ResizeObserver!=='undefined'&&new ResizeObserver(()=>{if(mdArea.offsetParent&&mdArea.clientWidth!==mdArea._w){mdArea._w=mdArea.clientWidth;grow()}}).observe(mdWrap);
  mdArea.oninput=changed;
  mdArea.onkeydown=e=>{const v=mdArea.value,a=mdArea.selectionStart,b=mdArea.selectionEnd,ls=v.lastIndexOf('\n',a-1)+1,nl=v.indexOf('\n',a),line=v.slice(ls,nl<0?v.length:nl);
    const put=(t,from=a,to=b,at)=>{mdArea.setRangeText(t,from,to,'end');if(at!=null)mdArea.setSelectionRange(at,at);changed()};
    if(e.key==='Tab'){e.preventDefault();if(e.shiftKey){if(line.startsWith('  '))put('',ls,ls+2,Math.max(ls,a-2))}else if(a===b)put('  ');else put('  ',ls,ls)}
    else if(e.key==='Enter'&&!e.shiftKey&&a===b){const m=line.match(/^(\s*)([-*+] (?:\[[ x]\] )?|\d+\. |> )(.*)$/);if(!m)return;e.preventDefault();if(!m[3].trim())put('',ls,ls+line.length,ls);else{const n=/^\d/.test(m[2])?(parseInt(m[2])+1)+'. ':m[2].replace('[x]','[ ]');put('\n'+m[1]+n)}}};
  const ins=t=>{setRead(false);mdArea.focus();const a=mdArea.selectionStart;mdArea.setRangeText(t,a,mdArea.selectionEnd,'end');changed()};
  let drawn=null,mdWas=p.md;const follow_=()=>{requote(p,mdWas);mdWas=p.md};const drawRead=()=>{follow_();const key=JSON.stringify([p.md,carded(p).map(a=>a.id),linked(p).map(l=>l.id),live('draw').map(d=>[d.id,d.rev])]);if(key===drawn&&readView.firstChild)return;drawn=key;const out=[];let seg=[],fence=false;const flush=()=>{if(seg.length)out.push(...richNodes(seg.join('\n')));seg=[]};
    p.blocks.forEach(b=>{const t=b.t;if(/^\s*```/.test(t)){fence=!fence;seg.push(t.trim()==='```'||!fence?'```':'```');return}if(fence){seg.push(t);return}
      const hd=t.match(/^(#{1,6})\s+(.*)/),task=t.match(/^(\s*)[-*+]\s+\[( |x)\]\s?(.*)/i),bq=t.match(/^\s*>\s?(.*)/),emb=t.match(/^!\[\[(.+?)\]\]\s*$/);
      if(hd){flush();out.push(h('div',{className:'rh h'+Math.min(hd[1].length,3)},richNodes(hd[2])))}
      else if(task){flush();const done=task[2].toLowerCase()==='x',r=h('label',{className:'rb chk'+(done?' done':'')},h('input',{type:'checkbox',checked:done,onchange:e=>{b.t=b.t.replace(/^(\s*[-*+]\s+\[)( |x)(\])/i,'$1'+(e.target.checked?'x':' ')+'$3');p.md=p.blocks.map(x=>x.t).join('\n');mdArea.value=p.md;save(p);drawRead()}}),h('span',{},richNodes(task[3])));r.style.marginLeft=Math.floor(task[1].length/2)*18+'px';out.push(r)}
      else if(bq){flush();const last=out[out.length-1];if(last?.tagName==='BLOCKQUOTE')last.append(...richNodes(bq[1]));else out.push(h('blockquote',{className:'rb'},richNodes(bq[1])))}
      else if(emb){flush();const nm=emb[1],dr=live('draw').find(x=>nameOf(x).toLowerCase()===nm.toLowerCase()),cvs=dr&&drawPng(dr,900,'#fff');out.push(h('div',{className:'rb'},dr?(cvs?h('img',{className:'embed',src:cvs.toDataURL(),onclick:()=>drawing(dr)}):B('Open "'+nm+'" (empty)',()=>drawing(dr))):h('small',{textContent:'No drawing named "'+nm+'"'})))}
      else seg.push(t.replace(/^(\s*)[*+] /,'$1- '))});
    flush();readView.replaceChildren(...out);
    // a first heading that only repeats the Paper's name is not shown twice
    const top=readView.firstElementChild,same=t=>slug(t||'').replace(/-/g,'');if(top?.matches('.rh.h1')&&same(top.textContent)===same(p.title))top.hidden=true;paintMarks()};
  const sideBox=h('div',{className:'pnotes',hidden:true}),paintMarks=()=>{readView.querySelectorAll('mark.pann,mark.plink').forEach(m=>m.replaceWith(...m.childNodes));readView.normalize();
    p.ann.forEach(a=>a.id||=crypto.randomUUID());markAll(readView,carded(p));markAll(readView,linked(p),'plink')};
  // scrolls the Paper to a highlight and flashes it; among repeats, the one nearest its place in the text
  const showIn=(a,from={})=>{const norm=t=>String(t||'').replace(/[*_`#>|\[\]{}]/g,' ').replace(/\s+/g,' ').trim(),want=norm(a?.text||from.quote).slice(0,40),f=want?mdPos(p.md,a?.text||from.quote):2;
    if(readView.hidden){if(f<=1){const r=mdArea.getBoundingClientRect();main.scrollTop+=r.top+r.height*f-innerHeight*.4}return}
    let el=a&&readView.querySelector('mark.pann[data-ann="'+a.id+'"]')||from.link&&readView.querySelector('mark.plink[data-ann="'+from.link+'"]');
    if(!el&&want){const all=[...readView.querySelectorAll('div,li,td,blockquote,tr')].filter(e=>norm(e.textContent).includes(want)),leaf=all.filter(e=>!all.some(x=>x!==e&&e.contains(x))),box=readView.getBoundingClientRect(),off=e=>Math.abs((e.getBoundingClientRect().top-box.top)/box.height-(f>1?0:f));
      el=leaf.sort((x,y)=>off(x)-off(y))[0]}
    if(el)setTimeout(()=>{if(!el.isConnected)return;el.scrollIntoView({block:'center'});el.classList.add('found');setTimeout(()=>el.classList.remove('found'),2500)},60)};
  const repaintNotes=()=>{if(!readView.hidden)drawRead()},openSide=(pre,only)=>{sideBox.replaceChildren(side(p,()=>0,a=>a?.text&&showIn(a),pre,repaintNotes,only));const el=sideBox.firstChild;el.made=closeSide;sideBox.hidden=false;nb.classList.add('go');if(!pre&&!only)requestAnimationFrame(follow)},closeSide=()=>{sideBox.hidden=true;nb.classList.remove('go')};
  const spot=a=>{if(!readView.hidden){const m=readView.querySelector('mark.pann[data-ann="'+a.id+'"]');if(m)return m.getBoundingClientRect().bottom;
      const n=t=>String(t||'').replace(/[*_`#>|\[\]{}]/g,' ').replace(/\s+/g,' ').trim(),want=n(a.text).slice(0,40),el=want&&[...readView.querySelectorAll('div,li,td,blockquote,tr')].filter(e=>n(e.textContent).includes(want)).sort((x,y)=>x.textContent.length-y.textContent.length)[0];
      return el?el.getBoundingClientRect().bottom:null}
    const f=mdPos(p.md,a.text),r=mdArea.getBoundingClientRect();return f>1?null:r.top+r.height*f};
  // first highlight at or below the top of the screen (the last one if you are past them all)
  const follow=()=>{if(sideBox.hidden)return;const rows=[...sideBox.querySelectorAll('.hrow[data-ann]')];if(!rows.length)return;const top=main.getBoundingClientRect().top+16;
    const at=(p.ann||[]).map(a=>({a,y:spot(a)})).filter(x=>x.y!=null).sort((x,y)=>x.y-y.y),now=at.find(x=>x.y>=top)||at[at.length-1];if(!now)return;
    const row=rows.find(r=>r.dataset.ann===now.a.id),head=sideBox.querySelector('aside>.meta');if(row)sideBox.scrollTop+=row.getBoundingClientRect().top-sideBox.getBoundingClientRect().top-(head?head.offsetHeight:0)};
  let ft;const onMain=()=>{clearTimeout(ft);ft=setTimeout(follow,120)};main.addEventListener('scroll',onMain,{passive:true});
  // a real tap outside (not a scroll or a selection) puts the pop-up away
  let tap=null;const tapDn=e=>{tap=e.isPrimary?{x:e.clientX,y:e.clientY,t:Date.now(),el:e.target}:null},tapUp=e=>{const s=tap;tap=null;if(sideBox.hidden||!s||!e.isPrimary||Math.hypot(e.clientX-s.x,e.clientY-s.y)>10||Date.now()-s.t>600)return;
    if(sideBox.contains(s.el)||s.el.closest?.('dialog,.selbar,.bar.top,#tray,#updbar,.dock,.actbar'))return;closeSide()};
  document.addEventListener('pointerdown',tapDn,true);document.addEventListener('pointerup',tapUp,true);
  const nb=I('panel','Notes and linked cards',()=>{if(sideBox.hidden)openSide();else{sideBox.hidden=true;nb.classList.remove('go')}});
  let sel=null;const had=hadBtn(()=>{selbar.hidden=true;getSelection().removeAllRanges();openSide(null,had.ids)});
  const selbar=h('div',{className:'bar selbar',hidden:true,onpointerdown:e=>e.preventDefault()},B('Copy',()=>{navigator.clipboard?.writeText(sel.raw||sel.text).catch(()=>{});selbar.hidden=true}),
    B('Link to card',()=>{const x=sel;selbar.hidden=true;getSelection().removeAllRanges();openSide({p:0,text:x.text,pre:x.pre})},'go tocard'),
    B('Cloze',()=>{const x=sel,parts=selParts(),el=document.activeElement;selbar.hidden=true;getSelection().removeAllRanges();if(el===mdArea)el.setSelectionRange(el.selectionEnd,el.selectionEnd);instantCloze(p,{p:0,text:x.text,pre:x.pre},parts,repaintNotes)},'toblank'),
    Object.assign(I('link','Link to a note',()=>{const x=sel;selbar.hidden=true;getSelection().removeAllRanges();linkNote(p,{p:0,text:x.text,pre:x.pre},repaintNotes)}),{className:'ic tonote'}),
    had);
  // the selection with the rest of its line or paragraph, for the instant cloze
  const selParts=()=>{if(document.activeElement===mdArea){const v=mdArea.value,a=mdArea.selectionStart,b=mdArea.selectionEnd,ls=v.lastIndexOf('\n',a-1)+1,nl=v.indexOf('\n',b),clean=t=>t.replace(/\*+|__|==|~~|`/g,'');
      return[clean(v.slice(ls,a).replace(/^\s*(?:#{1,6}\s+|>\s?|[-*+]\s+|\d+\\?\.\s+)+/,'')),clean(v.slice(a,b)),clean(v.slice(b,nl<0?v.length:nl))]}
    const g=getSelection(),r=g.rangeCount&&wholeWords(g.getRangeAt(0)).range;return r?around(blockOf(r),r):null};
  const picked=()=>{const ae=document.activeElement;let text='',raw='';if(ae&&ae.tagName==='TEXTAREA'&&ae.closest('.paper'))text=ae.value.slice(ae.selectionStart,ae.selectionEnd).trim();else{const g=getSelection();if(g.rangeCount&&!g.isCollapsed&&readView.contains(g.anchorNode)){const w=wholeWords(g.getRangeAt(0));raw=g.toString().trim();text=(w.head+g.toString()+w.tail).trim()}}
    // a selected table keeps one row a line, or it stops being a table on the card
    text=/^[ \t]*\|.*\|[ \t]*$/m.test(text)&&text.includes('\n')?text.replace(/[ \t]+/g,' '):text.replace(/\s+/g,' ');sel=text.length>1?{text,raw}:null;selbar.hidden=!sel;if(!sel)return;keyHint(selbar.querySelector('.tocard'),ae?.tagName==='TEXTAREA');keyHint(selbar.querySelector('.toblank'),ae?.tagName==='TEXTAREA','quick');
    if(ae&&ae.tagName==='TEXTAREA')sel.pre=bare(ae.value.slice(0,ae.selectionStart)).slice(-24);else{const x=wholeWords(getSelection().getRangeAt(0)).range,b=document.createRange();b.setStart(readView,0);b.setEnd(x.startContainer,x.startOffset);sel.pre=bare(b.toString()).slice(-24)}
    let ids;if(ae&&ae.tagName==='TEXTAREA'){const hay=bare(ae.value),from=bare(ae.value.slice(0,ae.selectionStart)).length,to=from+bare(text).length;ids=carded(p).filter(a=>{const f=mdPos(ae.value,a.text,hay);if(f>1)return false;const i=Math.round(f*Math.max(1,hay.length));return i<to&&i+bare(a.text).length>from})}
    else{const r=getSelection().getRangeAt(0),hit=new Set([...readView.querySelectorAll('mark.pann')].filter(m=>touches(r,m)).map(m=>m.dataset.ann));ids=carded(p).filter(a=>hit.has(a.id))}
    hadShow(had,p,ids.map(a=>a.id))};
  document.addEventListener('selectionchange',picked);
  const picTap=img=>{const id=img.dataset.id,file=items.get(id);if(!file)return;
    const mine=()=>new RegExp('!\\[([^\\]|]*)(?:\\|\\d+)?\\]\\('+id+'\\)','g'),write=md=>{mdArea.value=md;changed();drawn=null;drawRead()};
    picMenu({occ:{data:file.data,from:p,pic:id,front:p.title||''},edit:()=>shotEditor(file.data,'Picture',(out,ch)=>{if(ch){file.data=out;save(file,1);drawn=null;drawRead()}}),
      width:{now:parseInt(img.style.width)||100,preview:n=>img.style.width=n+'%',set:n=>write(p.md.replace(mine(),(_,alt)=>'!['+alt+(n<100?'|'+n:'')+']('+id+')'))},
      remove:()=>{if(!confirm('Remove this picture from the paper?'))return;write(p.md.replace(mine(),''));if(unusedFiles().some(f=>f.id===id))drop(file)}})};
  readView.addEventListener('click',e=>{const img=e.target.closest?.('img.rimg');if(img?.dataset.id)return picTap(img);const l=e.target.closest?.('mark.plink');if(l)return peekLink(p,l.dataset.ann,repaintNotes);const m=e.target.closest?.('mark.pann');if(m){const a=p.ann.find(x=>x.id===m.dataset.ann);if(a)openSide(null,a.id)}});
  // each paper remembers, on this device, the place and whether it was being read or edited
  let ready=false,peek=!!from;const keepSpot=()=>{if(!ready||peek||!mdWrap.isConnected)return;const all=PG('paperpos',{});all[p.id]={y:Math.round(main.scrollTop),read:mdWrap.hidden};PS('paperpos',all)};
  const seen=()=>{if(!ready||peek||!mdWrap.isConnected||document.activeElement===mdArea||!mdArea.value.trim())return;const r=(mdWrap.hidden?readView:mdWrap).getBoundingClientRect();if(!r.height)return;
    const pct=Math.round(Math.max(0,Math.min(1,(Math.min(innerHeight,main.getBoundingClientRect().bottom)-r.top)/r.height))*100),all=PG('paperat',{});if(pct!==all[p.id]){all[p.id]=pct;PS('paperat',all)}};
  // switching views keeps your place: the line at the top of one view is put at the same height in the other
  const lineTops=()=>{const cs=getComputedStyle(mdArea),m=h('div',{},...mdArea.value.split('\n').map(l=>h('div',{textContent:l||' '})));
    for(const k of ['font','letterSpacing','tabSize','paddingTop','paddingLeft','paddingRight'])m.style[k]=cs[k];Object.assign(m.style,{position:'absolute',visibility:'hidden',boxSizing:'border-box',width:mdArea.clientWidth+'px',whiteSpace:'pre-wrap',overflowWrap:'break-word'});
    mdWrap.append(m);const base=m.getBoundingClientRect().top,tops=[...m.children].map(c=>c.getBoundingClientRect().top-base);m.remove();return tops};
  const parts=()=>[...readView.querySelectorAll('div,li,tr,pre,label')].filter(e=>!e.querySelector('div,li,tr,pre,label')&&e.getClientRects().length).map(e=>({e,k:bare(e.textContent)}));
  const fits=(a,b)=>a.length>2&&b.length>2&&(a.includes(b)||b.includes(a)),nearest=(list,want)=>list.reduce((best,x)=>best==null||Math.abs(x.f-want)<Math.abs(best.f-want)?x:best,null);
  const place=()=>{if(main.scrollTop<8)return null;const far={ratio:main.scrollTop/Math.max(1,main.scrollHeight-main.clientHeight)},edge=main.getBoundingClientRect().top+60,lines=mdArea.value.split('\n'),keys=lines.map(bare);
    if(mdWrap.hidden){const els=parts();for(let i=0;i<els.length;i++){const r=els[i].e.getBoundingClientRect();if(r.bottom<=edge)continue;
        const hit=nearest(keys.map((k,n)=>({k,n,f:n/lines.length})).filter(x=>fits(x.k,els[i].k)),i/els.length);if(hit)return{line:hit.n,y:r.top}}return far}
    const tops=lineTops(),base=mdArea.getBoundingClientRect().top;let n=tops.findIndex((t,i)=>base+(tops[i+1]??mdArea.offsetHeight)>edge);if(n<0)return far;
    while(n<lines.length-1&&keys[n].length<3)n++;return{line:n,y:base+tops[n]}};
  // the cursor starts where you were reading; left at the end, the first key press would jump there
  const caretHere=tops=>{const base=mdArea.getBoundingClientRect().top,box=main.getBoundingClientRect(),low=Math.min(box.bottom,innerHeight),cur=mdArea.value.slice(0,mdArea.selectionStart).split('\n').length-1;
    if(base+tops[cur]>=box.top+50&&base+tops[cur]<low-40)return;
    const n=Math.max(0,tops.findIndex(t=>base+t>=box.top+50)),pos=mdArea.value.split('\n').slice(0,n).reduce((a,l)=>a+l.length+1,0);mdArea.setSelectionRange(pos,pos);mdArea.scrollTop=0};
  const goTo=at=>{const far=()=>{if(at?.ratio!=null)main.scrollTop=at.ratio*(main.scrollHeight-main.clientHeight)};
    if(!mdWrap.hidden){grow();const tops=lineTops(),t=tops[at?.line];if(t!=null)main.scrollTop+=mdArea.getBoundingClientRect().top+t-at.y;else far();caretHere(tops);return}
    if(!at)return;if(at.line==null)return far();
    const els=parts(),lines=mdArea.value.split('\n');for(let n=at.line;n<lines.length;n++){const k=bare(lines[n]),hit=nearest(els.map((x,i)=>({...x,f:i/els.length})).filter(x=>fits(k,x.k)),n/lines.length);if(hit){main.scrollTop+=hit.e.getBoundingClientRect().top-at.y;return}}far()};
  const readBtn=I('eye','Reading mode',()=>{peek=false;const at=place();setRead(mdWrap.hidden===false);goTo(at);keepSpot()});
  function setRead(on){mdWrap.hidden=on;readView.hidden=!on;info.hidden=on;readBtn.replaceChildren(ico(on?'pencil':'eye',19));readBtn.title=on?(hasKeys()?'Edit ('+keyLabel(bind('edit'))+')':'Edit'):'Reading mode';readBtn.dataset.paper=on?'read':'write';readBtn.classList.toggle('go',on);if(on){document.activeElement?.blur?.();drawRead()};keepSpot()}
  show(tools(p,[nb,readBtn],()=>[{icon:'pen',label:'Embed a drawing',fn:()=>menuDialog('Embed drawing',[...live('draw').map(d=>({icon:'pen',label:nameOf(d),fn:()=>ins('\n![['+nameOf(d)+']]\n')})),{icon:'plus',label:'New drawing',fn:()=>{const d=addTo(p.folder||'',{type:'draw',name:'Drawing '+(live('draw').length+1),objs:[],view:{x:0,y:0,z:1}});ins('\n![['+d.name+']]\n');save(p,1);drawing(d)}}])},
    {icon:'upload',label:'Import text file',fn:()=>importTxt()},
    {icon:'image',label:'Insert picture',fn:()=>pickImage((data,x)=>ins('\n![picture]('+add({type:'file',name:x.name,data}).id+')\n'))},
    {icon:'paste',label:'Paste picture',fn:pasteInto(data=>ins('\n![picture]('+add({type:'file',name:'pasted picture',data}).id+')\n'))},
    {icon:'paperclip',label:'Attach file',fn:()=>pick('',async x=>{add({type:'file',page:p.id,name:x.name,data:await read(x)});att()})}],[menuBtn(),I('search','Search',quickSwitch)]),
    h('div',{className:'sheet paper'},h('input',{className:'ptitle',value:p.title||'',placeholder:'Untitled',oninput:e=>{p.title=e.target.value;save(p)},onfocus:e=>e.target.dataset.was=p.title||'',onchange:e=>{renameLinks(e.target.dataset.was,p.title);e.target.dataset.was=p.title||'';refs()}}),mdWrap,readView,info,sideBox,backlinks,files,selbar));
  const head=document.querySelector('main > .bar.top');head?.classList.add('stick');const unhide=head&&autoHide(head,main);
  cleanup=()=>{clearTimeout(ft);main.removeEventListener('scroll',onMain);document.removeEventListener('selectionchange',picked);document.removeEventListener('pointerdown',tapDn,true);document.removeEventListener('pointerup',tapUp,true);unhide?.();main.removeEventListener('scroll',keepSpot);main.removeEventListener('scroll',seen);follow_()};count();att();refs();
  const was=PG('paperpos',{})[p.id];setRead(p.md.trim()?was?.read??PG('readDefault',false):false);
  main.addEventListener('scroll',keepSpot,{passive:true});main.addEventListener('scroll',seen,{passive:true});setTimeout(seen,700);
  // the second go is for pictures that change the height once they load
  if(!from&&was?.y){let at=0;const back=()=>{if(mdWrap.isConnected&&Math.abs(main.scrollTop-at)<2){main.scrollTop=was.y;at=main.scrollTop}};setTimeout(back,60);setTimeout(()=>{back();ready=true},400)}else ready=true;
  if(from?.find){setRead(true);setTimeout(()=>findBar(readView.parentElement,from.find,{roots:()=>[readView],list:async q=>rangesIn(readView,q),show:async r=>r}),150)}else if(from){ // show the very place the card was taken from
    setRead(true);showIn(p.ann.find(x=>x.id===from.mark),from)}}
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
// ---- Minimal UI kit: line icons, one "more" menu per screen
const ICONS={paste:'M9 4H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3M9 3h6v4H9z',gear:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',board:'M3 5h18v12H3zM8 21h8M12 17v4M7 12l3-3 3 3 3-3','arrow-right':'M5 12h14M13 6l6 6-6 6',minimize:'M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3',stop:'M7 7h10v10H7z',pdf:'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4',yt:'M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM10 9.5v5l4.5-2.5z',sun:'M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',home:'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',plus:'M12 5v14M5 12h14',search:'M10 4a6 6 0 1 0 0 12 6 6 0 1 0 0-12zM21 21l-6-6','arrow-left':'M19 12H5M11 18l-6-6 6-6',
  dots:'M12 5.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0M12 18.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0',
  folder:'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z','folder-plus':'M12 19H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v3M16 19h6M19 16v6',
  file:'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6',book:'M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2zM22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z',
  play:'M7 4l13 8-13 8z',globe:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  cards:'M4 8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM8 4h10a2 2 0 0 1 2 2v10',refresh:'M20 11a8 8 0 0 0-14.5-3.5L4 9M4 4v5h5M4 13a8 8 0 0 0 14.5 3.5L20 15M20 20v-5h-5',
  maximize:'M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3',sliders:'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  panel:'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM15 4v16',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zM12 7v5l3 2',
  external:'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',pencil:'M4 20l4-1L19 8a2.1 2.1 0 0 0-3-3L5 16z',
  trash:'M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3',calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM16 3v4M8 3v4M3 11h18',
  image:'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM21 16l-5-5-9 9M8 9h.01',paperclip:'M15 7l-6.5 6.5a1.5 1.5 0 0 0 3 3L18 10a3 3 0 0 0-6-6l-6.5 6.5a4.5 4.5 0 0 0 9 9L21 13',
  'zoom-in':'M10 4a6 6 0 1 0 0 12 6 6 0 1 0 0-12zM21 21l-6-6M10 7v6M7 10h6','zoom-out':'M10 4a6 6 0 1 0 0 12 6 6 0 1 0 0-12zM21 21l-6-6M7 10h6',
  moon:'M20 14a8 8 0 1 1-10-10 6.5 6.5 0 0 0 10 10z',list:'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',bookmark:'M7 4h10a1 1 0 0 1 1 1v16l-6-4-6 4V5a1 1 0 0 1 1-1z',
  bookmarks:'M6 6h9a2 2 0 0 1 2 2v13l-6.5-4L4 21V8a2 2 0 0 1 2-2zM9 3h8a4 4 0 0 1 4 4v10',highlighter:'M4 20h5L20 9l-5-5L4 15zM12 7l5 5',volume:'M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7',
  target:'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0'};
const ico=(n,s=18)=>{const N='http://www.w3.org/2000/svg',x=document.createElementNS(N,'svg'),p=document.createElementNS(N,'path');
  for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:s,height:s,fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))x.setAttribute(k,v);
  p.setAttribute('d',ICONS[n]);x.append(p);return x};
const kindIcon={folder:'folder',page:'file',pdf:'pdf',video:'yt',card:'cards',web:'globe',draw:'pen'};
const I=(icon,label,fn)=>{const b=B(ICONS[icon]?'':icon,fn,'ic');if(ICONS[icon])b.append(ico(icon,19));b.title=label;b.ariaLabel=label;return b};
function menuDialog(title,list,find){list=list.filter(Boolean);const go=m=>()=>{el.remove();m.fn()},tiles=list.filter(m=>m.q&&!m.danger),danger=list.filter(m=>m.danger),rest=list.filter(m=>!m.q&&!m.danger);
  const el=h('dialog',{className:'menu'},title&&h('b',{className:'mt',textContent:title}),
    tiles.length?h('div',{className:'mtiles'},tiles.map(m=>h('button',{className:'mi mtile'+(m.on?' on':''),title:m.label,onclick:go(m)},ico(m.icon,22),h('span',{textContent:m.short||m.label})))):null,
    tiles.length&&rest.length?h('hr'):null,rest.map(m=>h('button',{className:'mi',onclick:go(m)},m.icon&&ico(m.icon,18),h('span',{textContent:m.label}))),
    danger.length?h('hr'):null,danger.map(m=>h('button',{className:'mi danger',onclick:go(m)},m.icon&&ico(m.icon,18),h('span',{textContent:m.label}))));
  el.onclick=e=>{if(e.target===el)el.remove()};el.onclose=()=>el.remove();document.body.append(el);el.showModal();document.activeElement?.blur?.();if(find)menuFind(el,find);return el}
// a search box over a long list: type, move with the arrows, Enter picks
function menuFind(el,hint){const rows=[...el.querySelectorAll(':scope>button.mi')],none=h('small',{className:'nomatch',textContent:'No folder matches.',hidden:true});let sel=0;
  const q=h('input',{type:'search',className:'mfind',placeholder:hint,ariaLabel:hint}),shown=()=>rows.filter(r=>!r.hidden),paint=()=>{const v=shown();sel=Math.max(0,Math.min(sel,v.length-1));rows.forEach(r=>r.classList.toggle('sel',!!q.value&&r===v[sel]));v[sel]?.scrollIntoView({block:'nearest'})};
  q.oninput=()=>{const k=q.value.trim().toLowerCase();rows.forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(k));none.hidden=!!shown().length;sel=0;paint()};
  q.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(q.value)shown()[sel]?.click()}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel+=e.key==='ArrowDown'?1:-1;paint()}};
  (el.querySelector('.mt')||el.firstChild).after(q);el.append(none);if(hasKeys()||matchMedia('(pointer:fine)').matches)q.focus()}
const moreBtn=get=>I('dots','More',()=>menuDialog('',get()));
const dots=(...k)=>h('details',{className:'dots'},h('summary',{textContent:'⋮',title:'Options'}),h('div',{},k));
// Where a highlight sits in a Paper. Highlights hold the text as read, the Paper holds Markdown,
// so both are stripped of formatting marks and spaces before looking.
const bare=t=>String(t||'').replace(/\[\[(?:[^\[\]|\n]+\|)?([^\[\]\n]+)\]\]/g,'$1').replace(/\\([!-\/:-@[-`{-~])/g,'$1').replace(/\[(left|center|right|justify)\] ?/g,'').replace(/!?\[([^\[\]]*)\]\([^)]*\)/g,'$1').replace(/^[ \t]*\|[-:| \t]+\|[ \t]*$/gm,'').replace(/^[ \t]*(?:[-*+]|\d+\.)[ \t]+(?:\[[ xX]\][ \t]*)?/gm,'').replace(/\{\{c\d+::/g,'').replace(/[*_`~#>|\[\]{}•\s]/g,'').toLowerCase();
// position as a fraction of the Paper, 0 to 1; 2 when the text is no longer there
function mdPos(md,text,hay){hay??=bare(md);const n=bare(text);if(!n)return 2;let i=hay.indexOf(n);if(i<0&&n.length>24){i=hay.indexOf(n.slice(0,24));if(i<0){const j=hay.indexOf(n.slice(-24));if(j>=0)i=Math.max(0,j-n.length+24)}}return i<0?2:i/Math.max(1,hay.length)}
// shading means one thing: a card was already made from this text
const carded=src=>{const ids=new Set(live('card').filter(c=>c.ref===src.id&&c.mark).map(c=>c.mark));return(src.ann||[]).filter(a=>ids.has(a.id)).sort((x,y)=>String(y.text||'').length-String(x.text||'').length)};
// the chip in the selection bar when the new selection overlaps a card
const hadBtn=open=>h('button',{className:'had',hidden:true,onclick:()=>open()});
const hadShow=(btn,src,ids)=>{const n=live('card').filter(c=>c.ref===src.id&&ids.includes(c.mark)).length;btn.hidden=!n;btn.textContent='Has '+n+(n>1?' cards':' card');btn.ids=ids.length>1?ids:ids[0]};
const touches=(r,m)=>{if(!r.intersectsNode(m))return false;const x=r.cloneRange(),w=m.ownerDocument.createRange();w.selectNodeContents(m);if(x.compareBoundaryPoints(0,w)<0)x.setStart(w.startContainer,w.startOffset);if(x.compareBoundaryPoints(2,w)>0)x.setEnd(w.endContainer,w.endOffset);return!!x.toString().trim()};
// shade parts of the reading view (longest first), across bold, links, list items and lines; the text is read only once
function markAll(root,list,cls='pann'){if(!list.length)return;const skip=/[*_`~#>|\[\]{}•\s]/,at=[];let hay='';const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  for(let n;n=w.nextNode();){if(n.parentElement.closest('button'))continue;const t=n.data;for(let i=0;i<t.length;i++)if(!skip.test(t[i])){hay+=t[i].toLowerCase()[0];at.push([n,i])}}
  const todo=new Map;
  for(const a of list){const want=bare(a.text),pre=a.pre||'',same=k=>{let n=0;while(n<pre.length&&n<k&&hay[k-1-n]===pre[pre.length-1-n])n++;return n};let i=-1,best=-1;
    if(want)for(let k=hay.indexOf(want);k>=0;k=hay.indexOf(want,k+1)){const v=same(k);if(v>best){best=v;i=k}if(v===pre.length)break}if(i<0)continue;
    const parts=new Map;for(let k=i;k<i+want.length;k++){const[n,o]=at[k],x=parts.get(n);if(x)x[1]=o+1;else parts.set(n,[o,o+1])}
    parts.forEach(([s,e],n)=>{(todo.get(n)||todo.set(n,[]).get(n)).push({s,e,a})})}
  todo.forEach((spans,n)=>{const t=n.data,cuts=[...new Set([0,t.length,...spans.flatMap(x=>[x.s,x.e])])].sort((x,y)=>x-y),out=document.createDocumentFragment();
    for(let j=0;j<cuts.length-1;j++){const s=cuts[j],e=cuts[j+1];let node=document.createTextNode(t.slice(s,e));
      spans.filter(x=>x.s<=s&&x.e>=e).reverse().forEach(x=>{const m=h('mark',{className:cls,title:x.a.note||''},node);m.dataset.ann=x.a.id;node=m});out.append(node)}
    n.replaceWith(out)})}
function side(src,now,jump,pre,repaint,only,snap,docs){const box=h('aside'),video=src.type==='video';repaint||=()=>{};
  const mine=()=>live('card').filter(c=>c.ref===src.id&&(!only||[].concat(only).some(k=>k===c.mark||k===c.id))).sort((a,b)=>(a.at??1e9)-(b.at??1e9));
  const flat=t=>String(t||'').replace(/([^\n|])[ \t]*\r?\n(?!\r?\n|[ \t]*\|)[ \t]*/g,'$1 '),blank=kind=>({kind,front:kind==='cloze'?flat(pre?.text):'',back:kind==='cloze'?'':flat(pre?.text),boxes:[],stamp:true,folder:src.deck||''});
  // the icon for the shaded part now shown: edits its occlusion, or makes one from an area a card was cut from (text has Cloze)
  const occBtn=()=>{const list=mine(),old=list.find(c=>c.kind==='image'),c=old||list.find(c=>!c.mark&&c.rects?.length&&c.at!=null&&c.rects[0].w*c.rects[0].h<.85);
    if(!c)return null;
    const b=I('image',old?'Edit occlusion':'Occlude this part',()=>snap.part(c.at,c.rects?.[0],old,()=>{only=null;draw()}));b.classList.add('occpart');return b};
  let d=null,asked=snap?.pending;if(asked){snap.pending=null;d={...blank(asked.kind),front:asked.front,back:'',area:asked.area,page:asked.page,touched:true};queueMicrotask(()=>{draw();setTimeout(()=>document.querySelector('dialog[open] textarea[placeholder="Back"]')?.focus(),80)})}const fin=()=>{const f=box.afterSave;box.afterSave=null;f?.()};
  // image occlusion of the marked part: crop the page around it and pre-draw the box
  const fromMark=async kind=>{d=blank(kind);if(kind==='image'){const page=await snap?.(pre.p);if(!page){d=null;return}
      const x=Math.min(...pre.rects.map(r=>r.x)),y=Math.min(...pre.rects.map(r=>r.y)),x2=Math.max(...pre.rects.map(r=>r.x+r.w)),y2=Math.max(...pre.rects.map(r=>r.y+r.h)),top=Math.max(0,y-.1),bottom=Math.min(1,y2+.1),img=new Image;img.src=page;await img.decode();
      const c=h('canvas',{width:img.width,height:(bottom-top)*img.height});c.getContext('2d').drawImage(img,0,-top*img.height);
      d.img=c.toDataURL('image/jpeg',.9);d.boxes=[{x,y:(y-top)/(bottom-top),w:x2-x,h:(y2-y)/(bottom-top)}];d.front='Page '+pre.p}draw()};
  const create=o=>{const m=pre;if(m){delete m.range;delete m.raw;m.id||=crypto.randomUUID();if(!m.box&&!src.ann.includes(m))src.ann.push(m);save(src,1)}
    add({type:'card',back:'',boxes:[],s:{},folder:items.get(d?.folder||src.deck)?.deleted===undefined&&items.has(d?.folder||src.deck)?d?.folder||src.deck:deckFor(src),ref:src.id,quote:m?.text,rects:m?.rects,mark:m?.id||(typeof only==='string'?only:undefined),...o});pre=null;repaint()};
  const picture=data=>add({type:'file',name:'card image',data}).id;
  const start=async kind=>{if(kind==='page'){const at=now(),img=await snap?.();
      create({kind,at,front:video?src.title+' · '+clock(at):src.name+' · '+posLabel(src,at),src:img&&picture(img)});return draw()}
    if(kind==='image'&&snap?.occlude){d=null;draw();return snap.occlude(()=>{repaint();draw()})}
    d=blank(kind);if(kind==='image')d.img=await snap?.();draw()};
  const submit=()=>{if(d.kind==='choice'&&!choiceOk(d.back))return;if(d.kind==='cloze')d.front=d.front.replace(/\{\{(?!c\d+::)([\s\S]+?)\}\}/g,'{{c1::$1}}');
    if(d.kind==='image'?!(d.img&&d.boxes.length):d.kind==='cloze'?!/\{\{c\d+::/.test(d.front):!d.front.trim())return alert(d.kind==='image'?'Drag at least one box on the image.':d.kind==='cloze'?'Wrap the hidden words in {{ }}.':'Write the front first.');
    const o={front:d.front,back:d.back,boxes:d.boxes};if(d.card&&d.area&&d.card.ref===src.id&&!d.card.mark)Object.assign(o,{rects:[d.area],at:d.page});if(d.folder){src.deck=d.folder;save(src,1)}
    const marked=!d.card&&!!pre;if(d.card){const was=keysOf(d.card)[0],changed=d.kind!==(d.card.kind||'basic');Object.assign(d.card,o,{folder:d.folder||deckFor(src)},changed&&{kind:d.kind});if(changed)carrySchedule(d.card,was);save(d.card,1)}else create({...o,kind:d.kind,at:pre?pre.p:d.stamp?now():null,src:d.kind==='image'?picture(d.img):undefined,...(d.area&&!pre&&{rects:[d.area],at:d.page})});d=null;fin();if(marked&&box.made){pre=only=null;box.made()}draw()};
  // change the type of a card that is not saved yet, keeping what was written
  const retype=async k=>{const was=d.kind;d.kind=k;d.touched=true;
    if(d.card){d.sw||=typeSwitcher(was,d.front,d.back);[d.front,d.back]=d.sw(d.front,d.back,was,k);return draw()}
    if(was==='cloze'){d.front=d.front.replace(/\{\{c\d+::([\s\S]*?)(::[\s\S]*?)?\}\}/g,'$1');if(pre?.text&&!d.back&&k!=='image'){d.back=d.front;d.front=''}}
    else if(k==='cloze'&&!d.front.trim()){d.front=d.back;d.back=''}
    if(k==='image'&&!d.img){if(pre?.rects?.length){const front=d.front,back=d.back;await fromMark('image');if(d){d.front=front||d.front;d.back=back;d.touched=true;draw()}return}d.img=await snap?.()}
    draw();};
  const form=()=>{const field=(k,placeholder)=>{const t=enhance(h('textarea',{rows:k==='front'?3:2,placeholder,value:d[k],oninput:e=>d[k]=e.target.value}));t.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();submit()}});return t};
    // a small crop mark beside the eye puts a piece of the PDF page under what is written
    const fromPage=(t,k)=>{if(snap?.crop){const btn=h('button',{type:'button',className:'pvbtn frompage',title:'Picture from this page',ariaLabel:'Picture from this page',onclick:()=>snap.crop((pic,area,page)=>{if(!d)return;d[k]=(d[k]?d[k].replace(/\n*$/,'\n'):'')+pic;if(!d.area){d.area=area;d.page=page}d.touched=true;draw()})},ico('crop',16));requestAnimationFrame(()=>{if(t.isConnected)t.after(btn)})}return t};
    let front=field('front',d.kind==='cloze'?'Type the text, select words, then tap New cloze':d.kind==='image'?'Title':'Front');if(d.kind!=='image')fromPage(front,'front');
    const types=['basic','reverse','cloze','typed','choice',...(d.kind==='image'||video||(snap&&pre?.rects?.length)?['image']:[])];
    const pickKind=()=>{const sel=h('select',{className:'kindsel',title:'Card type',onchange:e=>retype(e.target.value)},...types.map(k=>h('option',{value:k,textContent:kinds[k]})));sel.value=d.kind;return sel};
    return[d.card?h('h2',{},'Edit · ',d.kind==='image'?kinds.image:typeSelect(d.kind,retype)):h('h2',{},pickKind()),
      d.kind==='image'&&bar(B('Choose image',()=>pickImage(data=>{d.img=data;d.boxes=[];draw()})),pasteButton(out=>{if(!d)return;d.img=out;d.boxes=[];draw()},d.img),d.img&&cropButton(d.img,()=>d.boxes,out=>{d.img=out;d.boxes=[];draw()}),h('small',{textContent:'Drag to hide labels'})),d.kind==='image'&&d.img&&occluder(d.img,()=>d.boxes),
      richBar(d.kind==='cloze'&&clozeBar(front,v=>d.front=v)),front,d.kind==='choice'?choiceEditor(d.back,v=>d.back=v):fromPage(field('back',d.kind==='cloze'||d.kind==='image'?'Extra (optional)':'Back'),'back'),
      h('details',{className:'qopt'},h('summary',{textContent:'Deck'}),deckPick(d,nameOf(src))),
      bar(B('Save',submit,'go'),B('Cancel',()=>{d=pre=null;fin();draw()}),h('small',{className:'kbhint',textContent:'Ctrl+Enter saves'}))]};
  const preview=c=>{let thumb;const img=items.get(c.src)?.data;if(img){thumb=h('div',{className:'wrap occ'},h('img',{src:img}));boxes(thumb,()=>c.boxes||[],()=>0);thumb.onclick=()=>{const big=thumb.cloneNode(true);const m=modal(zoomBox(big).view,B('Close',()=>m.close()))}}
    return h('div',{className:'item'},h('div',{className:'meta'},c.at!=null&&src.type!=='page'&&B(posLabel(src,c.at),()=>jump(c.at)),c.mark&&src.ann?.some(a=>a.id===c.mark)&&B('source',()=>jump(src.ann.find(a=>a.id===c.mark).p),'cnt'),h('small',{textContent:kinds[c.kind||'basic']+(c.suspended?' · ⏸ suspended':'')}),
      ...cardIcons(()=>{d={card:c,kind:c.kind,front:c.front,back:c.back,boxes:structuredClone(c.boxes||[]),img,folder:c.folder};draw()},()=>trashCard(c,()=>{repaint();draw()})),
      dots(B('Reset progress',()=>{resetCards([{c,owner:c}],'this card')}),B(c.suspended?'Resume':'Suspend',()=>{c.suspended=!c.suspended;save(c,1);draw()}))),
      thumb,h('div',{},richNodes((c.front||'').replace(/\{\{c\d+::([\s\S]*?)(::[\s\S]*?)?\}\}/g,'{cl|[$1]}'))),c.back&&h('small',{textContent:stripMarks(c.back).replace(/^\* /gm,'✔ ').slice(0,120)}))};
  const opened=new Set;
  const annRow=a=>{const n=a.id?live('card').filter(c=>c.ref===src.id&&c.mark===a.id).length:0,find=()=>['page','pdf','web'].includes(src.type)&&jump(a),show=()=>{if(!n)return;only=a.id;pre=null;d=null;draw();find()},make=()=>{pre=a;d=null;draw();find()};return h('div',{className:'item hrow'},
    src.type!=='page'&&B(posLabel(src,a.p),()=>jump(a.p)),
    h('button',{className:'htext',onclick:n?show:make},h('span',{className:'clamp',textContent:a.text}),a.note&&h('small',{textContent:a.note})),
    h('button',{className:n?'cnt':'cnt none',title:n?n+(n>1?' cards':' card'):'Make card',textContent:n||'＋',onclick:n?show:make}),
    dots(B('Make card',make),n>0&&B('Show cards',show),B('Delete',()=>{src.ann.splice(src.ann.indexOf(a),1);save(src,1);repaint();draw()})))};
  const cardRow=c=>opened.has(c.id)?timed(preview(c),c):timed(h('div',{className:'item crow'},c.at!=null&&src.type!=='page'&&B(posLabel(src,c.at),()=>jump(c.at)),h('button',{className:'cline',textContent:stripMarks(c.front||'').replace(/\s+/g,' ').slice(0,160)||'Image card',onclick:()=>{opened.add(c.id);draw()}})),c);
  const timed=(el,c)=>{if(video&&c.at!=null)el.dataset.at=c.at;return el};
  const summary=()=>{const hay=src.type==='page'?bare(src.md):'',where=a=>src.type==='page'?mdPos(src.md,a.text,hay):a.p;const anns=[...(src.ann||[])].sort((a,b)=>where(a)-where(b)),rest=mine().filter(c=>!(c.mark&&anns.some(a=>a.id===c.mark)));
    const row=a=>{const r=annRow(a);r.dataset.ann=a.id;return r};
    // while a card is being made, whatever is closest to that spot comes first
    const paperish=src.type==='page',pos=x=>{if(!x)return null;if(paperish){const t=x.text||x.quote,f=t?mdPos(src.md,t,hay):2;return f>1?null:f}const p=x.p??x.at;return p==null?null:+p+(x.rects?.[0]?.y||0)*(src.type==='pdf')};
    const here=pre?pos(pre):d&&!d.card&&!paperish&&now?pos({at:now()}):null;
    if(here!=null){const far=x=>{const p=pos(x);return p==null?1e9:Math.abs(p-here)};
      return[...anns.filter(a=>a!==pre&&a.id!==pre?.id).map(a=>({x:a,el:()=>row(a)})),...rest.map(c=>({x:c,el:()=>cardRow(c)}))].sort((a,b)=>far(a.x)-far(b.x)).map(i=>i.el())}
    return[...anns.map(row),anns.length&&rest.length&&h('b',{textContent:'Other cards'}),...rest.map(cardRow)]};
  // the "Make a card from this part" chooser goes away when you tap the paper (a real tap, not a scroll or a selection)
  let unwatch=null;const watchTap=()=>{if(unwatch)return;const ds=[document,...(docs||[])];let t0=null;
    const dn=e=>{t0=e.isPrimary?{x:e.clientX,y:e.clientY,t:Date.now(),el:e.target}:null},
      stop=()=>{ds.forEach(x=>{x.removeEventListener('pointerdown',dn,true);x.removeEventListener('pointerup',up,true)});unwatch=null},
      up=e=>{const s=t0;t0=null;if(!box.isConnected||!(pre&&!d))return stop();
        if(!s||!e.isPrimary||Math.hypot(e.clientX-s.x,e.clientY-s.y)>10||Date.now()-s.t>600)return;
        if(box.contains(s.el)||s.el.closest?.('dialog,.selbar,#tray,#rfsbar,.top,.rpanel,.actbar'))return;stop();pre=only=null;draw()};
    ds.forEach(x=>{x.addEventListener('pointerdown',dn,true);x.addEventListener('pointerup',up,true)});unwatch=()=>0;unwatch=stop};
  const draw=()=>{if(pre&&!d)queueMicrotask(watchTap);box.replaceChildren(...[
    h('div',{className:'meta'},h('b',{textContent:'Cards'}),only&&!pre&&!d&&snap?.part&&occBtn(),h('details',{className:'dots'},h('summary',{textContent:'＋ Add'}),h('div',{},
      ['basic','cloze','reverse','image','choice','typed'].map(k=>B(kinds[k],()=>start(k))),B(video?'Add moment for review':src.type==='web'?'Add this spot for review':'Add page for review',()=>start('page'))))),
    pre?.text&&h('blockquote',{textContent:pre.text}),pre&&!d&&h('div',{},h('small',{textContent:'Make a card from this part:'}),h('div',{className:'bar cardpick'},...['basic','reverse','cloze',...(snap&&pre.rects?.length?['image']:[])].map((k,n)=>{const b=B(kinds[k],()=>fromMark(k));b.dataset.key=n+1;return b}),(()=>{const b=B('Existing card',()=>attachCard(src,pre,()=>{pre=null;repaint();draw()}));b.dataset.key=snap&&pre.rects?.length?5:4;return b})(),B('✕ Cancel',()=>{pre=only=d=null;draw()},'nokey'))),only&&!pre&&(a=>a&&h('blockquote',{textContent:a.text}))(src.ann?.find(a=>[].concat(only).includes(a.id))),only&&B('Show all cards',()=>{only=pre=d=null;draw()}),
    ...(only?mine().map(preview):summary())].filter(Boolean));
    if(d){let dirty=!!d.touched;const el=h('dialog',{className:'big quick'+(['basic','reverse','typed'].includes(d.kind)?' plain':''),oninput:()=>dirty=true,onchange:()=>dirty=true,onclick:e=>{if(e.target!==el)return;const r=el.getBoundingClientRect();if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)return;const pop=document.body.classList.contains('vtheater')||document.body.classList.contains('rfs');if(pop||!dirty)el.dispatchEvent(new Event('cancel',{cancelable:true}))},oncancel:e=>{e.preventDefault();d=pre=null;fin();draw()}},form().filter(Boolean));box.append(el);queueMicrotask(()=>{if(!el.isConnected)return;el.showModal();if(!d.card||d.kind!=='image')el.querySelector('textarea')?.focus()})}};
  draw();box.newCard=start;return box}
// ---- every uploaded picture goes through the crop and draw screen
const pickImage=fn=>h('input',{type:'file',accept:'image/*',onchange:async e=>{const f=e.target.files[0];if(f)shotEditor(await read(f),f.name,data=>fn(data,f))}}).click();
function toast(text){const t=h('div',{className:'toast',textContent:text});(document.querySelector('dialog[open]')||document.body).append(t);setTimeout(()=>t.remove(),2200)}
// tapping a picture: occlude, crop and draw, size, remove
function picMenu({occ,edit,width,remove}){menuDialog('',[occ&&{icon:'occlude',label:'Image occlusion',fn:()=>occlude(occ)},edit&&{icon:'crop',label:'Crop and draw',fn:edit},
  width&&{icon:'maximize',label:'Size',fn:()=>{const out=h('b',{textContent:width.now+'%'}),el=h('dialog',{className:'menu sizedlg',onclose:()=>el.remove(),onclick:e=>{if(e.target===el)el.close()}},h('b',{className:'mt'},'Picture width ',out),
    h('input',{type:'range',min:20,max:100,step:5,value:width.now,oninput:e=>{out.textContent=e.target.value+'%';width.preview(+e.target.value)},onchange:e=>width.set(+e.target.value)}),h('button',{className:'mi',textContent:'✓',title:'Done',onclick:()=>el.close()}));document.body.append(el);el.showModal()}},
  remove&&{danger:1,icon:'trash',label:'Remove picture',fn:remove}])}
// make (or reopen) the occlusion card of a picture; `pic` remembers which picture and where it came from
function occlude({data,from,at=null,rects,pic,front='',card,done}){
  const old=card||from&&live('card').find(c=>c.kind==='image'&&c.ref===from.id&&c.pic===pic),
    d=old?{img:items.get(old.src)?.data||data,boxes:structuredClone(old.boxes||[]),front:old.front,back:old.back||'',folder:old.folder}:{img:data,boxes:[],front,back:'',folder:from?.deck||''};
  let changed=false,dirty=false;const holder=h('div',{className:'occholder'}),draw=()=>holder.replaceChildren(occluder(d.img,()=>d.boxes,()=>dirty=true));
  const leave=()=>{if(!dirty||confirm('Discard this occlusion?'))el.close()};
  const ok=h('button',{className:'ic ok',title:'Save card',textContent:'✓',onclick:()=>{if(!d.boxes.length)return alert('Drag over at least one part to hide it.');
    const folder=d.folder&&items.has(d.folder)&&!items.get(d.folder).deleted?d.folder:deckFor(from),o={front:d.front,back:d.back,boxes:d.boxes,folder};
    if(old){if(changed||d.img!==items.get(old.src)?.data)o.src=add({type:'file',name:'card image',data:d.img}).id;Object.assign(old,o);save(old,1)}
    else add({type:'card',kind:'image',...o,s:{},src:add({type:'file',name:'card image',data:d.img}).id,ref:from?.id,at,rects,pic});
    el.close();done?.();const n=new Set(d.boxes.map(boxKey)).size;toast((old?'Updated: ':'Added: ')+n+(n>1?' cards':' card'))}});
  const swap=out=>{if(d.boxes.length&&!confirm('Changing the picture removes the boxes. Continue?'))return;d.img=out;d.boxes=[];changed=dirty=true;draw()};
  const paste=I('paste','Paste a picture (Ctrl+V)',pasteInto(swap));paste.classList.add('pastebtn');paste.takePic=swap;
  const el=h('dialog',{className:'shot occscreen',oncancel:e=>{e.preventDefault();leave()},onclose:()=>el.remove()},
    h('div',{className:'shothead'},h('button',{className:'ic no',title:'Cancel',textContent:'✕',onclick:leave}),h('b',{textContent:'Image occlusion'}),paste,I('crop','Crop and draw on the picture',()=>shotEditor(d.img,'Picture',(out,ch)=>{if(!ch)return;if(d.boxes.length&&!confirm('Changing the picture removes the boxes. Continue?'))return;d.img=out;d.boxes=[];changed=dirty=true;draw()})),ok),
    holder,h('details',{className:'qopt'},h('summary',{textContent:'Details'}),h('input',{placeholder:'Title',value:d.front,oninput:e=>{d.front=e.target.value;dirty=true}}),h('input',{placeholder:'Extra (optional)',value:d.back,oninput:e=>{d.back=e.target.value;dirty=true}}),deckPick(d,from?nameOf(from):'Default')));
  draw();document.body.append(el);el.showModal();return el}
// ---- pictures for video notes: crop and draw, then keep
Object.assign(ICONS,{occlude:'M3 4h18v16H3zM7 9h7v5H7z',group:'M3 3h8v8H3zM13 13h8v8h-8zM11 7h6v6',ungroup:'M3 3h8v8H3zM13 13h8v8h-8z',camera:'M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',capture:'M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',crop:'M6 2v14a2 2 0 0 0 2 2h14M18 22V8a2 2 0 0 0-2-2H2'});
const canvasOf=(src,w,h_,sx=0,sy=0,sw=w,sh=h_)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h_));const x=c.getContext('2d');if(x){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(src,sx,sy,sw,sh,0,0,c.width,c.height)}return c};
const fitCanvas=(src,w,h_,max=1600)=>{const k=Math.min(1,max/Math.max(w,h_));return canvasOf(src,w*k,h_*k,0,0,w,h_)};
function shotEditor(data,title,done,remove,max){const past=[],cv=h('canvas',{className:'shotcv'}),box=h('div',{className:'cropbox',hidden:true},...['nw','ne','sw','se'].map(k=>h('i',{className:k}))),stage=h('div',{className:'shotstage'},cv,box);
  let mode='crop',part={x:0,y:0,w:1,h:1},colour='#e5484d',thick=opt('penSize',4),area={x:0,y:0,w:1,h:1},line=null,grip=null,dirty=false,ready=false;
  const show_=c=>{cv.width=c.width;cv.height=c.height;cv.getContext('2d')?.drawImage(c,0,0)},keep=()=>{past.push(canvasOf(cv,cv.width,cv.height));if(past.length>(max?4:15))past.shift()};
  const place=()=>{box.hidden=mode!=='crop';Object.assign(box.style,{left:area.x*100+'%',top:area.y*100+'%',width:area.w*100+'%',height:area.h*100+'%'})},reset=()=>{area={x:0,y:0,w:1,h:1};place()};
  const applyCrop=()=>{if(area.w>.995&&area.h>.995)return;keep();past.at(-1).part=part;part={x:part.x+area.x*part.w,y:part.y+area.y*part.h,w:area.w*part.w,h:area.h*part.h};show_(canvasOf(cv,cv.width*area.w,cv.height*area.h,cv.width*area.x,cv.height*area.y,cv.width*area.w,cv.height*area.h));dirty=true;reset()};
  const setMode=m=>{if(mode==='crop'&&m!=='crop')applyCrop();mode=m;cropB.classList.toggle('go',m==='crop');penB.classList.toggle('go',m==='pen');dots_.hidden=sizeRow.hidden=m!=='pen';place()};
  const at=e=>{const q=cv.getBoundingClientRect();return[Math.min(1,Math.max(0,(e.clientX-q.left)/q.width)),Math.min(1,Math.max(0,(e.clientY-q.top)/q.height))]};
  stage.onpointerdown=e=>{if(!e.isPrimary)return;e.preventDefault();stage.setPointerCapture?.(e.pointerId);const[x,y]=at(e);
    if(mode==='pen'){keep();line=[x*cv.width,y*cv.height];dirty=true;draw_(line)}
    else grip=[Math.abs(x-area.x)<Math.abs(x-area.x-area.w)?'l':'r',Math.abs(y-area.y)<Math.abs(y-area.y-area.h)?'t':'b']};
  const draw_=to=>{const c=cv.getContext('2d');if(!c)return;c.strokeStyle=colour;c.lineCap=c.lineJoin='round';c.lineWidth=Math.max(1,cv.width*thick/640);c.beginPath();c.moveTo(...line);c.lineTo(to[0]+.01,to[1]);c.stroke();line=to};
  stage.onpointermove=e=>{if(!e.isPrimary)return;const[x,y]=at(e);if(line)draw_([x*cv.width,y*cv.height]);
    else if(grip){let{x:l,y:t}=area,r=l+area.w,b=t+area.h;grip[0]==='l'?l=Math.min(x,r-.08):r=Math.max(x,l+.08);grip[1]==='t'?t=Math.min(y,b-.08):b=Math.max(y,t+.08);area={x:l,y:t,w:r-l,h:b-t};place()}};
  stage.onpointerup=stage.onpointercancel=()=>{line=grip=null};
  const cropB=I('crop','Crop',()=>setMode('crop')),penB=I('pen','Pen',()=>setMode('pen')),undoB=I('undo','Undo',()=>{const c=past.pop();if(c){if(c.part)part=c.part;show_(c);reset()}else reset()});
  const dots_=h('div',{className:'shotdots'},...['#e5484d','#2383e2','#30a46c','#ffd60a','#111111'].map((c,i)=>{const b=h('button',{title:'Pen colour '+(i+1),className:i?'':'on',onclick:()=>{colour=c;[...dots_.children].forEach(x=>x.classList.toggle('on',x===b))}});b.style.background=c;return b}));
  const sizeRow=h('label',{className:'shotsize'},h('input',{type:'range',title:'Pen thickness',min:1,max:16,value:thick,oninput:e=>{thick=+e.target.value;localStorage.setItem('penSize',thick)}}));
  const close=()=>el.close(),leave=()=>{if(!dirty||confirm('Discard the changes to this picture?'))close()};
  const ok=h('button',{className:'ic ok',title:'Save picture',textContent:'✓',onclick:()=>{if(!ready)return;if(mode==='crop')applyCrop();const out=max?fitCanvas(cv,cv.width,cv.height,2400).toDataURL('image/jpeg',.92):dirty?cv.toDataURL('image/jpeg',.85):data;close();done(out,dirty,part)}});
  const el=h('dialog',{className:'shot',oncancel:e=>{e.preventDefault();leave()},onclose:()=>el.remove()},
    h('div',{className:'shothead'},h('button',{className:'ic no',title:'Cancel',textContent:'✕',onclick:leave}),h('b',{textContent:title}),remove&&I('trash','Delete picture',()=>{if(confirm('Delete this picture?')){close();remove()}}),ok),
    stage,h('div',{className:'shottools'},cropB,penB,undoB),h('div',{className:'shotpen'},dots_,sizeRow));
  document.body.append(el);el.showModal();setMode('crop');
  const img=new Image;img.onload=()=>{show_(fitCanvas(img,img.naturalWidth,img.naturalHeight,max));ready=true};img.src=data;return el}
// pictures come from the clipboard (your system's own screenshot) or from the gallery
const readClip=async()=>{try{for(const it of await navigator.clipboard.read()){const t=it.types.find(t=>t.startsWith('image/'));if(t)return await it.getType(t)}alert('There is no picture on the clipboard. Take a screenshot and copy it first.')}catch{alert('Could not read the clipboard. Press Ctrl+V instead, or use Choose image.')}return null};
const pasteInto=fn=>async()=>{const f=await readClip();if(f)fn(await pastedPic(f))};
// `has`: a picture is already there, so pasting while typing goes into the text instead
// cut the picture in a card window down to the part that matters
const cropButton=(data,boxes,done)=>B('Crop',()=>shotEditor(data,'Crop picture',(out,ch)=>{if(!ch)return;if(boxes().length&&!confirm('Changing the picture removes the boxes. Continue?'))return;done(out)}),'cropbtn');
function pasteButton(done,has){const take=data=>shotEditor(data,'Pasted picture',done),b=B('Paste',pasteInto(take),'pastebtn');b.takePic=take;if(has)b.dataset.has=1;return b}
const PICS=/!\[[^\]]*\]\(([\w-]+)\)/g;
function video(v,start,opts={}){keepAwake();const t0=start??v.last??0;let time=t0,playing=false;const web=location.protocol.startsWith('http'),f=h('iframe',{referrerPolicy:'strict-origin-when-cross-origin',allow:'autoplay; encrypted-media; fullscreen; picture-in-picture',allowFullscreen:true});
  if(web)f.src='https://www.youtube.com/embed/'+v.yt+'?enablejsapi=1&playsinline=1&start='+Math.floor(t0)+'&origin='+encodeURIComponent(location.origin);
  const warn=h('p',{textContent:web?'':'Videos cannot play when index.html is opened as a file. Start a local server (see README) or use HTTPS.'});
  
  const send=o=>f.contentWindow?.postMessage(JSON.stringify(o),'*'),cmd=(func,args=[])=>send({event:'command',func,args});
  const on=e=>{if(e.source===f.contentWindow)try{const m=JSON.parse(e.data),t=m.info?.currentTime;if(m.info?.playerState!=null)playing=m.info.playerState===1||m.info.playerState===3;if(t!=null){time=t;tick()}if(m.info?.duration&&Math.round(m.info.duration)!==v.dur){v.dur=Math.round(m.info.duration);save(v)}if(t!=null&&Math.abs(t-(v.last||0))>15){v.last=Math.floor(t);save(v)}if(m.event==='onError')warn.textContent='YouTube error '+m.info+([101,150].includes(m.info)?': the uploader has blocked embedding.':'.')}catch{}};
  f.onload=()=>{send({event:'listening',id:v.id});cmd('addEventListener',['onError'])};
  const seek=t=>{time=t;cmd('seekTo',[t,true]);cmd('playVideo');tick()},stamps=h('div',{className:'stamps vline'});
  // the notes as a timeline: one entry per [time], in playing order; lines without a time belong to the one above
  const parse=()=>{const out=[];for(const l of String(notes.value||'').split('\n')){const m=l.match(/^\s*\[((?:\d+:)?\d{1,3}:\d{2})\]\s*(.*)/);
      if(m)out.push({at:m[1].split(':').reduce((a,x)=>a*60+ +x,0),label:m[1],text:m[2]});else if(l.trim()){if(out.length)out[out.length-1].text+=(out[out.length-1].text?'\n':'')+l;else out.push({at:null,label:'',text:l})}}
    return out.sort((a,b)=>(a.at??-1)-(b.at??-1))};
  let nowAt,touched=0,editing=false;
  const vtext=r=>{const ids=[...r.text.matchAll(PICS)].map(m=>m[1]).filter(id=>items.get(id)?.data),words=r.text.replace(PICS,'').trim();
    return h('div',{className:'vtext'},(words||!ids.length)&&h('span',{textContent:words||'—'}),ids.map(id=>h('img',{className:'vshot',src:items.get(id).data,alt:'Picture at '+r.label,onclick:e=>{e.stopPropagation();editShot(id,r.label,r.at)}})))};
  const setNotes=t=>{notes.value=t;v.notes=t;save(v,1);list()};
  const editShot=(id,label,when)=>{cmd('pauseVideo');const f_=items.get(id);picMenu({occ:{data:f_.data,from:v,at:when,pic:id,front:v.title+(label?' · '+label:'')},
    edit:()=>shotEditor(f_.data,label||'Picture',(out,ch)=>{if(ch){f_.data=out;save(f_,1);list()}}),
    remove:()=>{if(!confirm('Remove this picture?'))return;setNotes(notes.value.replace(new RegExp(' ?!\\[[^\\]]*\\]\\('+id+'\\)','g'),''));drop(f_)}})};
  // a picture goes on the note for that moment (or starts one)
  const addShot=(data,when)=>shotEditor(data,clock(when),out=>{const id=add({type:'file',name:'video picture',data:out}).id,tag='['+clock(when)+']',lines=notes.value?notes.value.split('\n'):[],i=lines.findLastIndex(l=>l.trim().startsWith(tag));
    if(i<0)lines.push(tag+' ![]('+id+')');else lines[i]+=' ![]('+id+')';setEdit(false);setNotes(lines.join('\n'))});
  const choose=()=>{const when=Math.floor(time);cmd('pauseVideo');h('input',{type:'file',accept:'image/*',onchange:async e=>{const x=e.target.files[0];if(x)addShot(await read(x),when)}}).click()};
  // a picture is pasted (Ctrl+V after your system's screenshot) or chosen
  const pasted=data=>{cmd('pauseVideo');addShot(data,Math.floor(time))},pasteBtn=I('paste','Paste a picture (Ctrl+V)',pasteInto(pasted));pasteBtn.classList.add('pastebtn');pasteBtn.takePic=pasted;
  const picBtns=[pasteBtn,I(matchMedia('(pointer:coarse)').matches?'camera':'image','Add a picture at this moment ('+keyLabel(bind('vpic'))+', or Alt+P while typing)',choose)];picBtns.forEach(x=>x.classList.add('vpic'));
  const list=()=>{const rows=parse();nowAt=undefined;stamps.replaceChildren(...(rows.length?rows.map(r=>{const el=h('div',{className:'vrow',onclick:()=>{if(r.at!=null)seek(r.at)}},r.at!=null?B(r.label,()=>seek(r.at),'vtime'):h('span'),vtext(r));if(r.at!=null)el.dataset.at=r.at;return el}):[h('small',{className:'vnone',textContent:'No notes yet.'})]));mark()};
  // highlight the portion being played: the last note (and card) at or before the current moment
  const mark=()=>{const t=Math.floor(time);for(const [wrap,sel] of [[stamps,'.vrow[data-at]'],[cards,'.item[data-at]']]){if(!wrap)continue;const rows=[...wrap.querySelectorAll(sel)];let on=null;rows.forEach(r=>{if(+r.dataset.at<=t&&(!on||+r.dataset.at>=+on.dataset.at))on=r});
      rows.forEach(r=>r.classList.toggle('now',r===on));
      if(wrap===stamps&&on){const next=rows.map(r=>+r.dataset.at).filter(a=>a>+on.dataset.at).sort((a,b)=>a-b)[0]??v.dur;on.style.setProperty('--p',next>+on.dataset.at?Math.min(100,(t-on.dataset.at)/(next-on.dataset.at)*100)+'%':'0%');
        if(nowAt!==on.dataset.at&&Date.now()-touched>4000){nowAt=on.dataset.at;const a=on.getBoundingClientRect(),b=stamps.getBoundingClientRect();stamps.scrollTop+=a.top-b.top-(b.height-a.height)/2}}}};
  stamps.onpointerdown=stamps.onwheel=()=>touched=Date.now();
  const notes=h('textarea',{rows:10,placeholder:'Notes. Enter starts a timestamped line',value:v.notes,oninput:()=>{v.notes=notes.value;save(v);list()},onkeydown:e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();stamp()}}});
  const stamp=()=>{notes.setRangeText((notes.value?'\n':'')+'['+clock(time)+'] ',notes.selectionStart,notes.selectionEnd,'end');notes.oninput();notes.focus()};
  const addBtn=B('',()=>{setEdit(true);notes.selectionStart=notes.selectionEnd=notes.value.length;stamp()},'go vadd'),editBtn=B('Edit',()=>setEdit(!editing),'vedit');
  const setEdit=on=>{editing=on;notes.hidden=hint.hidden=!on;stamps.hidden=on;addBtn.hidden=on;editBtn.textContent=on?'Done':'Edit';if(!on)list()};
  const hint=h('small',{textContent:'Enter adds a timestamped line.'});
  const cards=side(v,()=>Math.floor(time),seek);
  const tick=()=>{const l='＋ Note at '+clock(time);if(addBtn.textContent!==l)addBtn.textContent=l;mark()};
  list();
  const pane=h('div',{className:'vpane'}),tabs=h('div',{className:'rptabs vt'}),body=h('div',{className:'vbody'}),notesBox=h('div',{className:'vnotes'},stamps,notes,hint,h('div',{className:'vfoot'},addBtn,...picBtns,editBtn));setEdit(!v.notes?.trim());tick();
  const showTab=t=>{PS('vtab',t);tabs.replaceChildren(...[['notes','NOTES'],['cards','CARDS']].map(([k,l])=>h('button',{className:t===k?'on':'',textContent:l,onclick:()=>showTab(k)})),h('span',{className:'sp'}),(x=>{x.classList.add('tx');return x})(I('x','Close',()=>closePane())));body.replaceChildren(t==='notes'?notesBox:cards);cards.hidden=false;mark()};
  const closePane=()=>{if(th){pane.classList.add('shut');cb.classList.remove('go');catchSync()}};
  pane.append(tabs,body);showTab(PG('vtab','notes'));
  const cb=I('panel','Notes and cards',()=>{if(th){pane.classList.toggle('shut');cb.classList.toggle('go',!pane.classList.contains('shut'));catchSync()}else{pane.hidden=!pane.hidden;cb.classList.toggle('go',!pane.hidden)}}),outside=e=>{if(th&&!pane.classList.contains('shut')&&!pane.contains(e.target)&&!cb.contains(e.target)&&!e.target.closest?.('dialog'))closePane()};document.addEventListener('pointerdown',outside,true);cb.classList.add('go');
  const rates=[.75,1,1.25,1.5,2];let rate=1,loop=null,lt=null;
  let th=false;const vc=h('div',{className:'vcatch',hidden:true,onpointerdown:()=>closePane()});const catchSync=()=>{vc.hidden=!(th&&!pane.classList.contains('shut'))};
  const dot=h('button',{className:'vdot',title:'Show buttons',ariaLabel:'Show buttons',textContent:'⋯',onclick:()=>peekUI(true)});
  const setTheater=on=>{th=on;peekUI(on);document.body.classList.toggle('vtheater',on);thB.classList.toggle('go',on);if(on){pane.hidden=false;pane.classList.add('shut');cb.classList.remove('go');document.documentElement.requestFullscreen?.().catch(()=>{})}else{pane.classList.remove('shut');pane.hidden=false;cb.classList.add('go');if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}catchSync()},
    thB=I('maximize','Full screen',()=>setTheater(!th)),onFs=()=>{if(!document.fullscreenElement&&th)setTheater(false)};document.addEventListener('fullscreenchange',onFs);
  const head=tools(v,[(x=>{x.classList.add('vcard');x.append(h('span',{textContent:'Card'}));return x})(I('plus','Card at this moment',()=>{cmd('pauseVideo');if(th)closePane();else{pane.hidden=false;cb.classList.add('go')}showTab('cards');cards.afterSave=()=>cmd('playVideo');cards.newCard('basic')})),cb,thB],()=>[
    {short:'Speed '+rate+'×',icon:'play',label:'Playback speed: '+rate+'×',fn:()=>{rate=rates[(rates.indexOf(rate)+1)%rates.length];cmd('setPlaybackRate',[rate])}},
    {short:'Screen on',on:PG('keepOn',false),icon:'sun',label:'Keep screen on: '+(PG('keepOn',false)?'on':'off'),fn:()=>setAwake(!PG('keepOn',false))},
    {short:'Loop 10 s',on:!!loop,icon:'refresh',label:'Loop the last 10 seconds: '+(loop?'on':'off'),fn:()=>{if(loop){clearInterval(lt);loop=null;return}const b=time;loop={a:Math.max(0,b-10),b};seek(loop.a);lt=setInterval(()=>{if(time>=loop.b)seek(loop.a)},400)}},
    {q:0,icon:'external',label:'Open on YouTube',fn:()=>window.open('https://www.youtube.com/watch?v='+v.yt,'_blank','noopener')}]);
  const poster=h('img',{src:'https://i.ytimg.com/vi/'+v.yt+'/hqdefault.jpg',alt:'',onerror:e=>e.target.remove()}),vf=h('div',{className:'vframe'},poster,h('i',{className:'vspin'}),f),prevLoad=f.onload;f.onload=()=>{prevLoad?.();setTimeout(()=>vf.classList.add('ready'),250)};setTimeout(()=>vf.classList.add('ready'),6000);
  head.classList.add('vhead');
  show(head,h('div',{className:'split vsplit'},h('div',{className:'vmain'},h('h2',{textContent:v.title}),vf,warn),pane));
  pane.before(vc);vc.before(dot);
  // keys on a computer: card, note, full screen, panel, play, seek, speed, loop, picture
  const openPane=()=>{if(th){pane.classList.remove('shut');cb.classList.add('go');catchSync()}else{pane.hidden=false;cb.classList.add('go')}},
    speed=d=>{rate=rates[Math.max(0,Math.min(rates.length-1,rates.indexOf(rate)+d))];cmd('setPlaybackRate',[rate]);toast(rate+'×')},
    toast=t=>{const el=h('div',{className:'vtoast',textContent:t});(document.fullscreenElement?document.body:vf).append(el);setTimeout(()=>el.remove(),900)},
    loopIt=()=>{if(loop){clearInterval(lt);loop=null;return toast('Loop off')}const b=time;loop={a:Math.max(0,b-10),b};seek(loop.a);lt=setInterval(()=>{if(time>=loop.b)seek(loop.a)},400);toast('Loop on')},
    keys=e=>{
      // Alt+P also works while typing a note
      if(e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.repeat&&!$('dialog[open]')&&e.code==='KeyP'){e.preventDefault();return choose()}
      if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select,[contenteditable="true"]')||$('dialog[open]'))return;
      const k=keyName(e),jumpBy=d=>{time=Math.max(0,time+d);cmd('seekTo',[time,true]);tick();toast((d>0?'+':'−')+Math.abs(d)+' s')},
        act={vcard:()=>head.querySelector('.vcard').click(),vnote:()=>{openPane();showTab('notes');addBtn.click()},vfull:()=>setTheater(!th),vpanel:()=>cb.click(),
          vplay:()=>{playing=!playing;cmd(playing?'playVideo':'pauseVideo')},vback:()=>jumpBy(-5),vfwd:()=>jumpBy(5),vback10:()=>jumpBy(-10),vfwd10:()=>jumpBy(10),
          vslow:()=>speed(-1),vfast:()=>speed(1),vloop:loopIt,vpic:choose},
        id=Object.keys(act).find(i=>bind(i)===k)||(k==='k'?'vplay':null);
      if(id&&!(e.repeat&&!/^(vback|vfwd)/.test(id))){e.preventDefault();act[id]()}},
    // a click on the video hands the keyboard to YouTube; take it back so the keys keep working
    giveBack=()=>setTimeout(()=>{if(document.activeElement===f){f.blur();window.focus()}},400);
  document.addEventListener('keydown',keys);addEventListener('blur',giveBack);
  addEventListener('message',on);if(opts.theater)setTimeout(()=>setTheater(true),0);cleanup=()=>{vc.remove();document.removeEventListener('keydown',keys);removeEventListener('blur',giveBack);removeEventListener('message',on);clearInterval(lt);document.removeEventListener('pointerdown',outside,true);document.removeEventListener('fullscreenchange',onFs);document.body.classList.remove('vtheater','showui');if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}}
// drag to draw boxes (stored as fractions); tap a box to remove it
function boxes(wrap,list,on,changed){const paint=()=>{wrap.querySelectorAll('.box').forEach(x=>x.remove());list().forEach(r=>{const d=h('div',{className:'box',onpointerdown:e=>{if(!on())return;e.stopPropagation();if(confirm('Remove this box?')){changed(r,true);paint()}}});
  Object.assign(d.style,{left:r.x*100+'%',top:r.y*100+'%',width:r.w*100+'%',height:r.h*100+'%'});wrap.append(d)})};
  let a;const at=e=>{const q=wrap.getBoundingClientRect();return[(e.clientX-q.left)/q.width,(e.clientY-q.top)/q.height]};
  wrap.onpointerdown=e=>{if(!e.isPrimary){a=null;return}if(on()){a=at(e);wrap.setPointerCapture(e.pointerId)}};
  wrap.onpointerup=e=>{if(!a)return;const b=at(e),r={x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),w:Math.abs(a[0]-b[0]),h:Math.abs(a[1]-b[1])};a=null;if(r.w>.02&&r.h>.01){changed(r);paint()}};paint()}
const kinds={basic:'Basic',reverse:'Basic and reversed',typed:'Type the answer',cloze:'Cloze deletion',choice:'Multiple choice',image:'Image occlusion',page:'Page review'};
function editCard(c,folder='',img,more={}){let sw;const d=c?structuredClone(c):{type:'card',kind:img?'image':'basic',front:'',back:'',folder,boxes:[],s:{},...more};let pic=img;
  const body=h('div',{className:'edbody'}),status=h('small',{className:'edstat'}),sel=h('select',{onchange:e=>{const to=e.target.value;if(d.kind!=='image'&&to!=='image'){sw||=typeSwitcher(d.kind,d.front,d.back);[d.front,d.back]=sw(d.front,d.back,d.kind,to)}d.kind=to;draw()}},Object.entries(kinds).map(([value,textContent])=>h('option',{value,textContent})));sel.value=d.kind;
  const field=(k,ph)=>enhance(h('textarea',{rows:4,placeholder:ph,value:d[k],oninput:e=>d[k]=e.target.value}));
  const sec=(title,...kids)=>h('details',{className:'edsec',open:true},h('summary',{textContent:title}),...kids.filter(Boolean));
  const tagIn=h('input',{className:'edtags',placeholder:'Tags, separated by spaces',value:(d.tags||[]).join(' '),oninput:e=>{d.tags=e.target.value.split(/\s+/).filter(Boolean)}});
  function draw(){const k=d.kind;if(k!=='image'){const front=field('front',k==='cloze'?'Type the text, select words, then tap New cloze':'');
      return body.replaceChildren(...[richBar(k==='cloze'&&clozeBar(front,v=>d.front=v)),sec(k==='cloze'?'Text':k==='reverse'?'Front (and back)':'Front',front),sec(k==='cloze'||k==='image'?'Extra':'Back',k==='choice'?choiceEditor(d.back,v=>d.back=v):field('back','')),sec('Tags',tagIn)].filter(Boolean))}
    const src=pic||items.get(d.src)?.data;body.replaceChildren(...[sec('Image',bar(B('Choose image',()=>pickImage(data=>{pic=data;d.boxes=[];draw()})),pasteButton(out=>{pic=out;d.boxes=[];draw()},src),src&&cropButton(src,()=>d.boxes,out=>{pic=out;d.boxes=[];draw()}),h('small',{textContent:'Drag over each label to hide it'})),src&&occluder(src,()=>d.boxes)),sec('Title',field('front','Question or title')),sec('Tags',tagIn)].filter(Boolean))}
  const done=add_=>{if(d.kind==='choice'&&!choiceOk(d.back))return;if(d.kind==='image'?!d.boxes.length||!(pic||d.src):!d.front.trim())return alert('Add the front, or an image with at least one box.');
    if(d.kind==='image'&&pic)d.src=add({type:'file',name:'card image',data:pic}).id;d.folder||=deckFor();
    if(c){if(d.kind!==(c.kind||'basic'))carrySchedule(d,keysOf(c)[0]);save(d,1);return cardList(d.folder)}
    if(add_&&!img){const made={...d,boxes:structuredClone(d.boxes||[])};delete made.id;add(made);d.front='';d.back='';d.boxes=[];pic=null;d.src=undefined;status.textContent='Added ✓';draw();body.querySelector('textarea')?.focus();return}
    add(d);cardList(d.folder)};
  show(c?tools(c):h('div',{className:'bar top'},I('arrow-left','Back',()=>goBack(()=>library(folder))),h('h2',{textContent:'Add'})),h('div',{className:'sheet ed'},
    h('div',{className:'edtop'},h('label',{},h('span',{textContent:'Type'}),sel),deckPick(d,'Default')),body,status,
    h('div',{className:'edfoot'},B('Close',()=>goBack(()=>library(folder))),B(c?'Save':'Add',()=>done(true),'go'))));body.parentElement.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();done(true)}};body.parentElement.takesImage=()=>d.kind==='image';body.parentElement.onImage=data=>{pic=data;d.boxes=[];draw()};draw()}
const keysOf=c=>c.kind==='reverse'?['f','r']:c.kind==='cloze'?[...new Set([...c.front.matchAll(/\{\{c(\d+)::/g)].map(m=>m[1]))]:c.kind==='image'?[...new Set(c.boxes.map(boxKey))]:['f'];
// related cards: the sides of one card (reversed, cloze blanks, image boxes) and two cards with front and back swapped
const kin=c=>['cloze','image','choice','page'].includes(c.kind)?c.id||c.s:[c.front,c.back].map(t=>String(t||'').trim().toLowerCase()).sort().join('\u0001');
// every first side comes before any second side
function spreadKin(q){const seen=new Map;q.splice(0,q.length,...q.map(x=>{const k=kin(x.c),n=seen.get(k)||0;seen.set(k,n+1);return[n,x]}).sort((a,b)=>a[0]-b[0]).map(r=>r[1]));
  for(let i=1;i<q.length;i++){const k=kin(q[i-1].c);if(kin(q[i].c)!==k)continue;const j=q.findIndex((y,j)=>j>i&&kin(y.c)!==k);
    if(j>0)q.splice(i,0,q.splice(j,1)[0]);else if(i>1&&kin(q[i-2].c)!==k)q.splice(i-2,0,q.splice(i-1,1)[0])}}
// bury: once one side is answered, the related ones wait for the next study day
// not in a deck that has an exam coming: there every side is needed before the day
const buries=x=>{if(!opt('bury',1))return false;for(let f=x.owner.type==='page'?deckOfItem(x.owner)||x.owner:items.get(x.c.folder);f;f=items.get(f.folder))if(f.exam&&daysLeft(f)>=0)return false;return true};
function unburied(list){if(!opt('bury',1))return list;const from=day0(),done=new Map;
  live('card').forEach(c=>keysOf(c).forEach(key=>{const h=c.s[key]?.h;if(!h?.length||h[h.length-1][0]*6e4<from)return;const k=kin(c);(done.get(k)||done.set(k,new Set).get(k)).add(c.id+':'+key)}));
  return list.filter(x=>{const d=done.get(kin(x.c));return!d||d.has(x.c.id+':'+x.key)||!buries(x)})}
function cardsIn(folder,paper){const under=i=>!folder||i&&(i.folder===folder||under(items.get(i.folder)));
  const cs=paper?[...(paper.type==='page'?lineCards(paper):[]),...live('card').filter(c=>items.get(c.folder)?.of===paper.id).map(c=>({...c,owner:c}))]:[...live('card').filter(under).map(c=>({...c,s:c.s,owner:c})),...live('page').filter(under).flatMap(lineCards)];
  return cs.filter(c=>!c.suspended).flatMap(c=>keysOf(c).map(key=>({c,key,owner:c.owner})))}
function decks(){const now=Date.now(),rows=[h('div',{className:'deck'},h('b',{textContent:'Deck'}),h('b',{textContent:'New'}),h('b',{textContent:'Learn'}),h('b',{textContent:'Due'}),h('span'))];
  const walk=(parent,depth)=>live().filter(i=>['folder','page','pdf','video','web'].includes(i.type)&&!i.of&&(i.folder||'')===parent).sort((a,b)=>(b.type==='folder')-(a.type==='folder')||nameOf(a).localeCompare(nameOf(b))).forEach(f=>{const n=[0,0,0],dir=f.type==='folder';
    const cs=dir?cardsIn(f.id):cardsIn('',f);unburied(cs).forEach(({c,key})=>{const s=c.s[key];if(!s?.due)n[0]++;else if(!s.ivl){if(s.due<=now+LEARN_AHEAD)n[1]++}else if(!later(s,now))n[2]++});
    const name=h('span',{className:'node'},handle(f,decks),dir?B(f.closed?'▸':'▾',()=>{f.closed=!f.closed;save(f,1);decks()}):h('i'),h('button',{className:'nm',onclick:()=>open(f)},tico(f,15),h('span',{textContent:nameOf(f)})),(r=>r&&h('small',{className:'badge',title:(r.examName?r.examName+' · ':'Exam: ')+r.exam,textContent:'📅 '+daysLeft(r)+'d'}))(examRoot(deckOfItem(f)||f)));name.style.paddingLeft=depth*18+'px';
    const row=h('div',{className:'deck'},name,n.map((x,i)=>h('span',{textContent:x,className:'n'+i})),h('span',{className:'acts'},I('calendar','Exam date or FSRS',()=>examDialog(f)),I('play','Study',()=>dir?study(f.id):study('',false,f))));if(dir)row.dataset.drop=f.id;{const tot=cs.length||1;row.append(h('span',{className:'dbar'},...n.map((x,i)=>h('i',{className:'b'+i,style:'width:'+Math.round(x/tot*100)+'%'}))))}rows.push(row);if(dir&&!f.closed)walk(f.id,depth+1)});
  walk('',0);const top=h('span',{className:'top topdrop'});top.dataset.drop='';
  show(h('div',{className:'meta head1'},h('div',{className:'hl'},menuBtn(),h('h1',{textContent:'Decks'})),h('div',{className:'acts'},I('search','Quick switcher (Ctrl+K)',quickSwitch),B('Review all',()=>study(),'go'),moreBtn(()=>[{icon:'chart',label:'Statistics',fn:stats},{icon:'list',label:'Browse cards',fn:()=>browser()},{icon:'calendar',label:'Exams',fn:examList},{icon:'target',label:'Custom study',fn:()=>customStudy('')},
    {icon:'folder-plus',label:'New deck',fn:()=>{const n=prompt('Deck name (Parent::Child makes a subdeck)');if(!n)return;let at='';n.split('::').forEach(name=>at=(live('folder').find(f=>f.name===name&&(f.folder||'')===at)||add({type:'folder',name,folder:at})).id);decks()}}]))),top,rows)}
function study(folder='',all,paper,gate){let view;const out=(...k)=>{view=k[0];gate?gate.el.replaceChildren(...k.filter(Boolean)):show(...k)};const now=Date.now(),custom=typeof all==='function',q=(paper?.queue||cardsIn(folder,paper)).filter(({c,key})=>{const v=c.s[key];return custom?all(v):!later(v,now)||(v.ivl===0&&v.due<=now+LEARN_AHEAD)});
  if(!custom){q.splice(0,q.length,...unburied(q));if(!paper?.queue)newLimit(q)} // the file's chip was tapped: open everything it counted
  spreadKin(q);
  if(gate)q.splice(gate.n);else dropBack();
  keepAwake(true);let shown,shownAt=Date.now();const past=[],stitle=folder?items.get(folder)?.name||'Cards':paper?paper.title:'All cards';
  const undo=()=>{const u=past.pop();if(!u)return;if(shown)q.unshift(shown);if(u.buried)q.push(...u.buried);if(u.again){const i=q.lastIndexOf(u.x);if(i>=0)q.splice(i,1)}
    if(!all?.preview){const {c,key,owner}=u.x;u.prev?c.s[key]=u.prev:delete c.s[key];save(owner,1)}q.unshift(u.x);next()};
  // a related card never comes straight after the one just answered, if anything else is waiting
  const apart=x=>{const k=kin(x.c);if(!q[0]||q[0]===x||kin(q[0].c)!==k)return;const j=q.findIndex(y=>kin(y.c)!==k);if(j>0)q.unshift(...q.splice(j,1))};
  const next=()=>{while(q[0]&&!keysOf(q[0].c).includes(q[0].key))q.shift();const x=q.shift();shown=x;shownAt=Date.now();if(!x&&gate)return gate.el.remove();if(!x)return out(h('div',{className:'bar top rvh'},I('arrow-left','Back',()=>goBack(()=>decks())),h('b',{className:'rvt',textContent:stitle})),h('div',{className:'sheet'},h('h2',{textContent:'Congratulations!'}),h('p',{textContent:'You have finished these cards for now.'}),bar(B('Back to decks',()=>goBack(()=>decks()),'go'),B('Custom study',()=>customStudy(folder,paper)),past.length>0&&B('Undo last rating',undo))));
    const {c,key,owner}=x,k=c.kind,edit=I('pencil','Edit this card ('+keyLabel(bind('edit'))+')',()=>editNow(x,keep=>{const was=rv.done&&k!=='typed'&&k!=='choice';if(keep)q.unshift(x);next();if(keep&&was)showNow()})),face=h('div',{className:'face'}),extra=h('div'),act=h('div',{className:'bar dockbar'});let ans=c.back,typed;
    if(k==='cloze'){face.replaceChildren(...clozeNodes(c.front,key,false));ans=c.back||''}
    else if(k==='reverse'&&key==='r'){face.replaceChildren(...richNodes(c.back));ans=c.front}else face.replaceChildren(...richNodes(c.front));
    if(k==='image'&&!c.front)face.hidden=true; // no title: give the room to the picture
    if(k==='image'){const wrap=h('div',{className:'wrap occ'},h('img',{src:items.get(c.src)?.data}));extra.append(zoomBox(wrap).view);boxes(wrap,()=>c.boxes,()=>0);wrap.querySelectorAll('.box').forEach((b,i)=>{if(boxKey(c.boxes[i],i)===key)b.classList.add('q')});ans=''}
    const reveal=msg=>{rv.done=true;act.className='bar rate dockbar';if(k==='cloze')face.replaceChildren(...clozeNodes(c.front,key,true));if(k==='image')extra.querySelectorAll('.box.q').forEach(b=>b.remove());
      const rate=(label,g)=>{const r=sched(x,g);return B(label+'\n'+delayText(r),()=>{const old=c.s[key];
        if(all?.preview){past.push({x,prev:old,again:g===1});if(g===1)q.push(x);apart(x);return next()}
        const ns={...sched(x,g),forgot:g===1?Date.now():old?.forgot,h:[...(old?.h||[]),[Math.floor(Date.now()/6e4),g]].slice(-120)},req=ns.ivl===0&&ns.due<=Date.now()+LEARN_AHEAD;past.push({x,prev:old,again:req});c.s[key]=ns;save(owner,1);logReview(g,Date.now()-shownAt);
        const gone=ns.lapses>(old?.lapses||0)&&leechCheck(x,ns,q,past);if(req&&!gone)q.push(x);
        if(!custom&&buries(x)){const k=kin(c),out=q.filter(y=>y!==x&&kin(y.c)===k&&buries(y));if(out.length){past[past.length-1].buried=out;q.splice(0,q.length,...q.filter(y=>!out.includes(y)))}}
        apart(x);next()})};
      extra.append(h('div',{className:'face',hidden:!msg&&!ans},msg||'',richNodes(ans)));
      const r=items.get(c.ref);if(r&&!r.deleted&&(!gate||gate.title)){const clk=n=>{n=Math.floor(n||0);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')},mk=(r.ann||[]).find(a=>a.id===c.mark),see={...c,at:c.at??mk?.p,rects:c.rects||mk?.rects,quote:c.quote||mk?.text},
          at=see.at==null?'':r.type==='video'?clk(see.at):r.type==='pdf'?'p.'+see.at:'',name=(nameOf(r)||'Source').replace(/\.(pdf|docx|pptx)$/i,'');
        const open_=()=>{if(r.type==='video')return video(r,see.at);if(r.type==='page')return note(r,see);if(r.type==='draw')return drawing(r);if(r.type==='web'){r.last=see.at??r.last;return webreader(r,see)}r.last=see.at||r.last;reader(r,see)};
        const jb=h('button',{className:'srcchip',title:'Show in '+name+(at?' · '+at:''),ariaLabel:'Open the source',onclick:()=>{const stack=navStack.slice(),pop=gate?.el;
          setBack(r.id,()=>{navStack.splice(0,navStack.length,...stack);if(pop){pop.removeAttribute('open');document.body.append(pop);pop.showModal()}if(x.owner.deleted)return next();if(x.c!==x.owner)Object.assign(x.c,x.owner,{owner:x.owner});q.unshift(x);next();showNow()});
          pop?.remove();open_()}},h('span',{className:'arr',textContent:'↗'}));
        const host=[...extra.querySelectorAll(':scope>.face')].filter(f=>!f.hidden).pop()||(k!=='image'&&face);
        if(host){host.classList.add('hasjump');host.append(jb)}else extra.append(h('div',{className:'srcline'},jb))}
      act.replaceChildren(...(all?.preview?[B('Again',()=>{past.push({x,again:true});q.push(x);next()}),B('Next',()=>{past.push({x});next()},'go')]:[rate('Again',1),rate('Hard',2),rate('Good',3),rate('Easy',4)]))};
    if(!c.src||k==='page'){const r=items.get(c.ref);if(r?.type==='video'&&(c.at!=null||k==='page'))extra.append(h('iframe',{className:'momentv',referrerPolicy:'strict-origin-when-cross-origin',allow:'autoplay; encrypted-media; fullscreen; picture-in-picture',allowFullscreen:true,src:'https://www.youtube.com/embed/'+r.yt+'?start='+Math.floor(c.at||0)+'&autoplay=1&playsinline=1&rel=0'}))}
    if(k==='page'&&c.src)extra.append(zoomBox(h('div',{className:'wrap'},h('img',{src:items.get(c.src)?.data}))).view);
    if(k==='typed'){typed=h('input',{placeholder:'Type the answer'});extra.append(typed)}
    if(k==='choice'){const o=options(c.back),right=o.filter(x=>x.ok),multi=right.length>1,chosen=new Set,verdict=ok=>ok?'✅ Correct\n':'❌ Not quite\n';ans=right.map(x=>x.t).join('\n');act.className='bar choices';
      act.append(...[...o].sort(()=>Math.random()-.5).map((x,i)=>B((i+1)+'. '+x.t,e=>{if(!multi)return reveal(verdict(x.ok));e.currentTarget.classList.toggle('go')?chosen.add(x):chosen.delete(x)})));
      if(multi)act.append(B('Check',()=>reveal(verdict(chosen.size===right.length&&right.every(x=>chosen.has(x)))),'go check'))}
    else act.append(B('Show answer',()=>reveal(typed&&(typed.value.trim().toLowerCase()===c.back.trim().toLowerCase()?'✅ Correct\n':'❌ You typed: '+typed.value+'\n')),'go'));
    rv={act,done:false,undo,edit:()=>edit.click(),suspend:()=>suspendNow(x,q,past,next),remove:()=>bin()};
    // a separate card goes at once, with Undo; a line inside a paper still asks, because the paper changes
    const bin=()=>{if(owner.type==='page')return deleteNow(x,q,past,next);const also=q.filter(y=>y.c.s===c.s);
      trashCard(owner,()=>{leaveNote(x,q,past);next()},()=>{if(!view?.isConnected)return;if(shown)q.unshift(shown);q.unshift(x,...also);next()})};const rs=rootOfCard(x),title=gate?gate.title||'Quick review':folder?items.get(folder)?.name||'Cards':paper?paper.title:'All cards';
    const wbBtn=I('board','Whiteboard: draw on the card',()=>{wbOn=!wbOn;PS('wbOn',wbOn);wbBtn.classList.toggle('go',wbOn);if(wbOn)sheet.append(whiteboard());else sheet.querySelector('.wbwrap')?.remove()});wbBtn.classList.toggle('go',wbOn);
    const head=h('div',{className:'bar top rvh'},gate?B(gate.title?'Close':'Skip',()=>gate.el.remove()):I('arrow-left','Back',()=>goBack(()=>decks())),h('b',{className:'rvt',textContent:gate?.title?'':title}),h('span',{className:'sp'}),h('small',{textContent:q.length+1+' left'}),wbBtn,edit,Object.assign(I('trash','Delete card ('+'Ctrl+Delete'+')',()=>bin()),{className:'ic qdel'}),
      moreBtn(()=>[past.length>0&&{icon:'undo',label:'Undo last rating',fn:undo},{icon:'pause',label:'Suspend this card',fn:()=>suspendNow(x,q,past,next)},
        {icon:'refresh',label:'Reset this card’s progress',fn:()=>{if(!resetCards([x],'this card'))return;for(let i=past.length;i--;)if(past[i].x.c.s===c.s)past.splice(i,1);q.unshift(x);next()}}]));
    const sheet=h('div',{className:'sheet review'},rs&&h('div',{className:'crumb'},(d=>h('span',{className:'examchip'+(d<=3?' hot':d<=7?' soon':''),title:(rs.examName?rs.examName+' · ':'Exam: ')+rs.exam},ico('calendar',13),h('span',{textContent:(rs.examName||'Exam')+(d<0?' passed':d===0?' today':d===1?' tomorrow':' in '+d+' days')})))(daysLeft(rs))),face,c.img&&zoomBox(h('div',{className:'wrap'},h('img',{src:items.get(c.img)?.data}))).view,extra,act,wbOn&&whiteboard());out(head,sheet);swipes(act.parentElement)};next()}
async function reader(p,focus){keepAwake();p.ann||=[];let landed=false;show(h('p',{textContent:'Opening…'}));let doc;
  try{pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    doc=await pdfjsLib.getDocument({data:await(await fetch(await fileData(p.src)||Promise.reject(Error('The file has not reached this device yet. Open Settings and tap Sync now on both devices.')))).arrayBuffer(),isEvalSupported:false}).promise}catch(e){return show(tools(p),h('p',{textContent:'Could not open this PDF. '+e.message}))}
  const vp=(await doc.getPage(1)).getViewport({scale:1}),pages=h('div',{className:'pages'}),panel=h('div'),num=h('button',{onclick:()=>jump(+prompt('Go to page 1–'+doc.numPages))});
  let zoom=1,cur=p.last||1,marking=false,obs,wraps=[],keep=0;if(p.hl?.length){p.hl=[];save(p,1)}
  const jump=n=>{const w=wraps[n-1];if(!w)return;if(p.flip==='h')pages.scrollLeft=w.offsetLeft-(pages.clientWidth-w.offsetWidth)/2;else pages.scrollTop=w.offsetTop};
  // scrolls to a highlight and flashes it, leaving the panel open
  const showAnn=a=>{const w=wraps[a.p-1];if(!w)return;jump(a.p);const r=a.rects?.[0];if(!r)return;const d=h('div',{className:'ann flash spotted'});
    pages.querySelectorAll('.spotted').forEach(x=>x.remove());Object.assign(d.style,{left:r.x*100+'%',top:r.y*100+'%',width:r.w*100+'%',height:r.h*100+'%'});
    setTimeout(()=>{w.append(d);const q=d.getBoundingClientRect(),v=pages.getBoundingClientRect();pages.scrollTop+=q.top-v.top-pages.clientHeight*.35;if(q.left<v.left||q.right>v.right)pages.scrollLeft+=q.left-v.left-20;setTimeout(()=>d.remove(),2500)},150)};
  const size=w=>{const H=p.flip==='h',t=w.style;t.width=H?'auto':zoom*100+'%';t.maxWidth=H?'none':zoom*850+'px';t.height=H?zoom*100+'%':'';t.flex=H?'none':'';t.margin=H?`0 ${p.tight?0:8}px`:`0 auto ${p.tight?0:10}px`;t.scrollSnapAlign=H?'center':''},sizeAll=()=>{wraps.forEach(size);pages.classList.toggle('z',zoom>1);if(p.flip==='h')jump(cur)};
  const render=async w=>{if(w.firstChild?.tagName==='CANVAS')return;const c=h('canvas');w.prepend(c);const pg=await doc.getPage(w.n),v=pg.getViewport({scale:w.clientWidth*Math.min(devicePixelRatio,2)/pg.getViewport({scale:1}).width});
    c.width=v.width;c.height=v.height;w.style.aspectRatio=v.width+'/'+v.height;await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
    const tv=pg.getViewport({scale:w.clientWidth/pg.getViewport({scale:1}).width}),t=h('div',{className:'textLayer'});t.style.setProperty('--scale-factor',tv.scale);w.append(t);
    const layer=pdfjsLib.renderTextLayer({textContentSource:await pg.getTextContent(),container:t,viewport:tv,textDivs:[]});layer.promise.then(()=>fbar?.repaint())};let fbar;
  const hidden_=n=>live('card').filter(c=>c.ref===p.id&&c.at===n&&!c.mark&&c.rects?.length&&c.rects[0].w*c.rects[0].h<.85);
  const paint=w=>{w.querySelectorAll('.ann,.nlink').forEach(x=>x.remove());linked(p).filter(l=>l.p===w.n).forEach(l=>l.rects?.forEach(r=>{const d=h('div',{className:'nlink'});Object.assign(d.style,{left:r.x*100+'%',top:r.y*100+'%',width:r.w*100+'%',height:r.h*100+'%'});w.append(d)}));[...carded(p),...hidden_(w.n).map(c=>({p:w.n,rects:c.rects})),...(focus?.rects?[{p:focus.at,rects:focus.rects,flash:1}]:[])].filter(a=>a.p===w.n).forEach(a=>a.rects.forEach(r=>{const d=h('div',{className:'ann'+(a.flash?' flash':'')});Object.assign(d.style,{left:r.x*100+'%',top:r.y*100+'%',width:r.w*100+'%',height:r.h*100+'%'});w.append(d);if(a.flash&&!landed){landed=true;setTimeout(()=>{const sc=d.closest('.pages');if(sc&&d.isConnected)sc.scrollTop+=d.getBoundingClientRect().top-sc.getBoundingClientRect().top-sc.clientHeight/2},150)}}))},repaint=()=>wraps.forEach(paint);
  // where the pictures sit on a page, as fractions of it
  const picCache=new Map,pagePics=async n=>{if(picCache.has(n))return picCache.get(n);const pg=await doc.getPage(n),ol=await pg.getOperatorList(),O=pdfjsLib.OPS,view=pg.getViewport({scale:1}),stack=[],out=[];let m=[1,0,0,1,0,0];
    const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
    ol.fnArray.forEach((f,i)=>{const a=ol.argsArray[i];if(f===O.save)stack.push(m);else if(f===O.restore)m=stack.pop()||m;else if(f===O.transform)m=mul(m,a);else if(f===O.paintFormXObjectBegin){stack.push(m);if(a?.[0])m=mul(m,a[0])}else if(f===O.paintFormXObjectEnd)m=stack.pop()||m;
      else if(f===O.paintImageXObject||f===O.paintInlineImageXObject||f===O.paintJpegXObject){const pts=[[0,0],[1,0],[0,1],[1,1]].map(([x,y])=>view.convertToViewportPoint(m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5])),xs=pts.map(q=>q[0]/view.width),ys=pts.map(q=>q[1]/view.height),
        x=Math.max(0,Math.min(...xs)),y=Math.max(0,Math.min(...ys)),wd=Math.min(1,Math.max(...xs))-x,ht=Math.min(1,Math.max(...ys))-y;if(wd>.08&&ht>.04&&wd*ht<.85)out.push({x,y,w:wd,h:ht})}});
    picCache.set(n,out);return out};
  const cutPage=async(n,r)=>{const img=new Image;img.src=await snap(n,3200);await img.decode();return canvasOf(img,r.w*img.width,r.h*img.height,r.x*img.width,r.y*img.height,r.w*img.width,r.h*img.height).toDataURL('image/jpeg',.9)};
  const pdfName=()=>nameOf(p).replace(/\.pdf$/i,'');
  const occludePdf=async(n,r)=>occlude({data:await cutPage(n,r),from:p,at:n,rects:[r],pic:'pdf:'+n+':'+[r.x,r.y,r.w,r.h].map(v=>v.toFixed(2)).join(','),front:pdfName()+' · page '+n,done:()=>repaint()});
  const occludeCrop=async done=>{const n=cur;shotEditor(await snap(n,3400),'Crop page '+n,(out,_,part)=>occlude({data:out,from:p,at:n,rects:[part],pic:'pdf:'+n+':'+Date.now(),front:pdfName()+' · page '+n,done:()=>{repaint();done?.()}}),null,4200)};
  const rerender=()=>{wraps.forEach(w=>{w.querySelectorAll('canvas,.textLayer').forEach(x=>x.remove());obs.unobserve(w);obs.observe(w)})};
  const layout=()=>{obs?.disconnect();obs=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?render(e.target):e.target.querySelectorAll('canvas,.textLayer').forEach(x=>x.remove())),{root:pages,rootMargin:'800px'});
    wraps=Array.from({length:doc.numPages},(_,i)=>{const w=h('div',{className:'wrap'});w.n=i+1;w.style.aspectRatio=vp.width+'/'+vp.height;size(w);return w});
    pages.classList.toggle('horiz',p.flip==='h');pages.classList.toggle('z',zoom>1);pages.replaceChildren(...wraps);wraps.forEach(w=>{w.style.touchAction=marking?'none':'pan-x pan-y';paint(w);w.classList.toggle('marking',marking);w.onclick=e=>{if(marking||getSelection().toString())return;const q=w.getBoundingClientRect(),x=(e.clientX-q.left)/q.width,y=(e.clientY-q.top)/q.height,hit=r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;
      const size=a=>a.rects.reduce((t,r)=>t+r.w*r.h,0),m=carded(p).filter(a=>a.p===w.n&&a.rects?.some(hit)).sort((a,b)=>size(a)-size(b))[0];
      const l=linked(p).find(a=>a.p===w.n&&a.rects?.some(hit));if(l)return peekLink(p,l.id,repaint);
      const occ=hidden_(w.n).filter(c=>c.rects.some(hit));if(occ.length)return openSide(null,[...(m?[m.id]:[]),...occ.map(c=>c.id)]);
      if(m)return openSide(null,m.id);if(panel.firstChild)return;
      pagePics(w.n).then(list=>{const r=list.find(hit);if(r)menuDialog('',[{icon:'occlude',label:'Image occlusion',fn:()=>occludePdf(w.n,r)}])}).catch(()=>{})};obs.observe(w)});jump(cur);
    if(focus?.find){const strip=t=>t.replace(/\s+/g,'').toLowerCase();fbar=findBar(box,focus.find,{loose:true,roots:()=>[...pages.querySelectorAll('.textLayer')],
      list:async q=>{const out=[],want=strip(q);((await pdfText(p.src))||[]).forEach((text,n)=>{const all=strip(text);for(let k=all.indexOf(want),j=0;want&&k>=0;k=all.indexOf(want,k+want.length),j++)out.push({page:n+1,j})});return out},
      first:l=>l.findIndex(m=>m.page>=focus.at),
      show:async(m,q)=>{jump(m.page);for(let t=0;t<40;t++){const layer=wraps[m.page-1]?.querySelector('.textLayer'),r=layer?rangesIn(layer,q,true):[];if(r.length)return r[Math.min(m.j,r.length-1)];await new Promise(ok=>setTimeout(ok,100))}return null}})}};
  pages.onscroll=()=>{if(keep)return;cur=p.flip==='h'?wraps.reduce((b,w)=>{const d=x=>Math.abs(x.offsetLeft+x.offsetWidth/2-pages.scrollLeft-pages.clientWidth/2);return d(w)<d(b)?w:b},wraps[0]).n:wraps.findLast(w=>w.offsetTop<=pages.scrollTop+pages.clientHeight/3)?.n||1;num.textContent=cur+' / '+doc.numPages;if(p.last!==cur){p.last=cur;save(p)}};
  const text=async n=>(await(await doc.getPage(n)).getTextContent()).items.map(i=>i.str).join(' ');
  if(p.pages!==doc.numPages){p.pages=doc.numPages;save(p)}
  const list=(rows)=>panel.replaceChildren(bar(B('Close',()=>panel.replaceChildren()),rows.length?rows:h('small',{textContent:'Nothing found'})));
  const outline=async()=>{const out=[];const walk=async(a,dep)=>{for(const o of a||[]){const d=typeof o.dest==='string'?await doc.getDestination(o.dest):o.dest;if(d)out.push({t:o.title,n:await doc.getPageIndex(d[0])+1,dep});await walk(o.items,dep+1)}};try{await walk(await doc.getOutline(),0)}catch{}return out};
  const markDlg=m=>{const inp=h('input',{value:m?m.note:'',placeholder:'Why are you bookmarking this? (optional)'}),pg=m?m.p:cur;
    const d=modal(h('h3',{textContent:(m?'Rename bookmark':'Add bookmark')+' · page '+pg}),inp,bar(B('Save',()=>{const v=inp.value.trim();d.close();if(m)m.note=v||'Page '+m.p;else p.marks.push({p:pg,note:v||'Page '+pg});save(p,1);if(panel.firstChild?.className==='rpanel')readPanel('marks')},'go'),B('Cancel',()=>d.close())));setTimeout(()=>inp.focus(),50);inp.onkeydown=e=>{if(e.key==='Enter')d.querySelector('.go').click()}};
  const readPanel=async(tab='notes',o={})=>{const body=h('div',{className:'rpbody'}),close=()=>panel.replaceChildren(),go=n=>{if(typeof n==='object')return showAnn(n);close();jump(n)};
    const tabs=h('div',{className:'rptabs'},...[['marks','BOOKMARKS'],['notes','ANNOTATIONS'],['cards','CARDS']].map(([k,l])=>h('button',{className:tab===k?'on':'',onclick:()=>readPanel(k,{pop:o.pop}),textContent:l})),I('x','Close',close));
    panel.replaceChildren(h('div',{className:'rpanel'+(o.pop?' pop':'')},tabs,body));
    if(o.pop||document.body.classList.contains('rfs')){let t0=null;const ds=[document];try{if(doc&&doc!==document&&doc.addEventListener&&doc.body)ds.push(doc)}catch{}const stop=()=>ds.forEach(d=>{d.removeEventListener('pointerdown',dn,true);d.removeEventListener('pointerup',up,true)}),
      dn=e=>{t0=e.isPrimary?{x:e.clientX,y:e.clientY,t:Date.now(),el:e.target}:null},
      up=e=>{const r=panel.firstChild;if(!r||!r.isConnected)return stop();const s=t0;t0=null;
        if(!s||!e.isPrimary||Math.hypot(e.clientX-s.x,e.clientY-s.y)>10||Date.now()-s.t>600)return;
        if(r.contains(s.el)||s.el.closest?.('#rfsbar,.top,dialog,#tray,#updbar,.actbar'))return;stop();close()};
      setTimeout(()=>ds.forEach(d=>{d.addEventListener('pointerdown',dn,true);d.addEventListener('pointerup',up,true)}),0)}
    if(tab==='cards'){body.className='rpbody cards';body.append(side(p,()=>cur,go,o.pre,repaint,o.only,snap))}
    else if(tab==='marks'){const qs=[...p.marks].sort((a,b)=>a.p-b.p);
      body.replaceChildren(h('button',{className:'rpadd',onclick:()=>markDlg()},ico('bookmark',18),h('span',{textContent:'Add bookmark for page '+cur})),...(qs.length?qs.map(m=>h('div',{className:'rprow'},h('button',{className:'rpmain',onclick:()=>go(m.p)},h('span',{textContent:m.note||'Page '+m.p}),h('small',{textContent:'Page '+m.p})),
        I('dots','More',()=>menuDialog('',[{icon:'pencil',label:'Rename',fn:()=>markDlg(m)},{icon:'trash',label:'Remove',fn:()=>{p.marks.splice(p.marks.indexOf(m),1);save(p,1);readPanel('marks')}}])))):[h('p',{className:'rpempty',textContent:'No bookmarks yet. Name each one so you remember why you saved it.'})]));
      const rows=await outline();if(rows.length&&panel.querySelector('.rpbody')===body){body.append(h('h4',{className:'rph',textContent:'Contents'}),...rows.map(r=>{const b=h('button',{className:'rprow',onclick:()=>go(r.n)},h('span',{textContent:r.t}),h('small',{textContent:r.n}));b.style.paddingLeft=14+r.dep*16+'px';return b}))}}
    else{const qs=[...p.ann].sort((a,b)=>a.p-b.p),nc=a=>live('card').filter(c=>c.ref===p.id&&c.mark===a.id).length;body.replaceChildren(...(qs.length?qs.map(a=>h('div',{className:'rpquote'},h('button',{className:'rpmain',onclick:()=>go(a.p)},h('span',{textContent:a.text}),a.note&&h('em',{textContent:'My note'}),a.note&&h('span',{className:'rpnote',textContent:a.note}),h('small',{textContent:'Page '+a.p+(nc(a)?' · '+nc(a)+' card'+(nc(a)>1?'s':''):'')})),
        I('dots','More',()=>menuDialog('',[{icon:'pencil',label:a.note?'Edit note':'Add note',fn:()=>askText('Note',a.note||'',v=>{a.note=v;save(p,1);repaint();readPanel('notes')})},{icon:'cards',label:'Make a card',fn:()=>readPanel('cards',{pre:a,only:a.id})},{icon:'trash',label:'Delete annotation',fn:()=>{p.ann.splice(p.ann.indexOf(a),1);save(p,1);repaint();readPanel('notes')}}])))):[h('p',{className:'rpempty',textContent:'Select text in the page and tap Highlight. Tap a highlight to add a note or make a card.'})]))}};
  const contents=async()=>{const out=[];const walk=async a=>{for(const o of a||[]){const d=typeof o.dest==='string'?await doc.getDestination(o.dest):o.dest;if(d){const n=await doc.getPageIndex(d[0])+1;out.push(B(o.title,()=>jump(n)))}await walk(o.items)}};await walk(await doc.getOutline());list(out)};
  const find=async()=>{const s=prompt('Find in document')?.toLowerCase();if(!s)return;const out=[];for(let n=1;n<=doc.numPages;n++)if((await text(n)).toLowerCase().includes(s))out.push(B('Page '+n,()=>jump(n)));list(out)};
  const marks=()=>list(p.marks.map(m=>h('span',{},B(m.note+' (p.'+m.p+')',()=>jump(m.p)),B('✕',()=>{p.marks.splice(p.marks.indexOf(m),1);save(p,1);marks()}))));
  const split=h('div',{className:'split fill'},pages);const themes=['','sepia','night'];const box=h('div',{className:'reader '+(p.theme||'')});
  const snap=async(n=cur,wide=1800)=>{const pg=await doc.getPage(n),one=pg.getViewport({scale:1}),v=pg.getViewport({scale:Math.min(wide/one.width,Math.sqrt(14e6/(one.width*one.height)))}),c=h('canvas',{width:v.width,height:v.height});await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;return c.toDataURL('image/jpeg',wide>1800?.92:.85)};
  snap.occlude=done=>occludeCrop(done); // the Cards panel's Image occlusion opens the same screen
  snap.crop=async done=>{const n=cur;shotEditor(await snap(n,3400),'Crop page '+n,(out,_,part)=>done('![]('+add({type:'file',name:'page picture',data:out}).id+')',part,n),null,4200)};
  // the part of a page a card was cut from, straight to the boxes (an occlusion already made there is opened)
  // from a shaded part: its occlusion is reopened, or a new one is cut there
  snap.part=async(n,r,card,done)=>occlude({data:card?items.get(card.src)?.data:await cutPage(n,r),from:p,at:n,rects:[r],card,pic:card?.pic||'pdf:'+n+':'+Date.now(),front:pdfName()+' · page '+n,done:()=>{repaint();done?.()}});
  pageKeys={el:pages,occlude:()=>occludeCrop(),card:()=>snap.crop((pic,area,page)=>{snap.pending={kind:'basic',front:pic,area,page};openSide(null)})};
  let sel;const openSide=(pre,only)=>readPanel('cards',{pre,only,pop:true});
  const settings=()=>{const close=()=>panel.replaceChildren(),zl=h('b'),upd=()=>zl.textContent=Math.round(zoom*100)+'%';upd();
    const row=(l,c)=>h('div',{className:'rsrow'},h('span',{textContent:l}),c),opt=(v,l)=>h('option',{value:v,textContent:l});
    const sel=(v,list,fn)=>{const e=h('select',{onchange:()=>fn(e.value)},...list.map(([a,b])=>opt(a,b)));e.value=v;return e};
    const step=(sym,f)=>h('button',{className:'rsstep',textContent:sym,onclick:()=>{f();upd()}});
    panel.replaceChildren(h('div',{className:'rsback',onclick:close}),h('div',{className:'rset'},h('b',{className:'rsh',textContent:'PDF SETTINGS'}),
      row('Page flipping',sel(p.flip||'v',[['v','Vertical'],['h','Horizontal']],v=>{p.flip=v;save(p);layout()})),
      row('Color mode',sel(p.theme||'',[['','Day'],['sepia','Sepia'],['night','Night']],v=>{p.theme=v;box.className='reader '+v;save(p)})),
      row('Zoom',h('span',{className:'rsstepper'},step('−',()=>{zoom=Math.max(.5,zoom-.25);sizeAll()}),zl,step('+',()=>{zoom=Math.min(3,zoom+.25);sizeAll()}))),
      row('Brightness',h('input',{type:'range',min:40,max:100,value:p.bright||100,oninput:e=>{p.bright=+e.target.value;pages.style.filter='brightness('+p.bright/100+')'},onchange:()=>save(p)})),
      row('Page margins',h('input',{type:'checkbox',className:'sw',checked:!p.tight,onchange:e=>{p.tight=!e.target.checked;save(p);sizeAll()}})),
      row('Keep screen on',h('input',{type:'checkbox',className:'sw',checked:PG('keepOn',false),onchange:e=>setAwake(e.target.checked)})),
      h('button',{className:'rsdone',textContent:'Close',onclick:close})))};
  const head=tools(p,[num,I('panel','Annotations, cards and bookmarks',()=>readPanel('notes')),I('bookmark','Add bookmark',()=>markDlg()),I('sliders','PDF settings',settings)],()=>[{short:'Find',icon:'search',label:'Find in document',fn:find},
    {short:'Read aloud',icon:'volume',label:'Read aloud',fn:async()=>{if(speechSynthesis.speaking)return speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(await text(cur)))}}]);
  box.append(head,panel,split);autoHide(head,pages);pagePill(box,num);fsTap(pages);
  // when the width changes (full screen), keep the place and draw the pages sharp again
  let wide=0,spot=0;pages.addEventListener('scroll',()=>{const w=wraps[cur-1];if(w&&pages.clientWidth===wide)spot=(pages.scrollTop-w.offsetTop)/(w.offsetHeight||1)},{passive:true});
  if(window.ResizeObserver)new ResizeObserver(()=>{const now=pages.clientWidth;if(!now||now===wide)return;const was=wide;wide=now;if(!was||Math.abs(now-was)<40)return;const w=wraps[cur-1];if(w&&p.flip!=='h')pages.scrollTop=w.offsetTop+spot*w.offsetHeight;rerender()}).observe(pages);
  pages.style.filter='brightness('+(p.bright||100)/100+')';
  const act=fn=>()=>{const{range,...x}=sel;getSelection().removeAllRanges();selbar.hidden=true;fn(x)};
  const sbi=(icon,label,fn)=>h('button',{className:'sbi',onclick:fn},ico(icon,20),h('span',{textContent:label}));
  const had=hadBtn(()=>{const ids=had.ids;getSelection().removeAllRanges();selbar.hidden=true;openSide(null,ids)});
  const selbar=h('div',{className:'bar selbar readera',hidden:true,onpointerdown:e=>e.preventDefault()},sbi('copy','Copy',act(x=>navigator.clipboard.writeText(x.raw||x.text).catch(()=>alert('Copy was blocked by the browser.')))),
    Object.assign(sbi('cards','Card',act(openSide)),{className:'sbi tocard'}),
    Object.assign(sbi('pencil','Cloze',()=>{const x=sel,w=wraps[x.p-1],layer=w?.querySelector('.textLayer'),parts=layer&&around(layer,x.range);getSelection().removeAllRanges();selbar.hidden=true;instantCloze(p,{p:x.p,text:x.text,rects:x.rects},parts,repaint)}),{className:'sbi toblank'}),
    Object.assign(sbi('link','Note',act(x=>linkNote(p,{p:x.p,text:x.text,rects:x.rects},repaint))),{className:'sbi tonote'}),had);
  let pt;const picked=()=>{clearTimeout(pt);pt=setTimeout(pick1,70)},pick1=()=>{const g=getSelection(),raw=g.toString().trim(),ww=g.rangeCount&&wholeWords(g.getRangeAt(0)),text=ww?(ww.head+g.toString()+ww.tail).trim():raw,w=g.anchorNode?.parentElement?.closest('.pages .wrap');selbar.hidden=!(text&&w);if(selbar.hidden)return;keyHint(selbar.querySelector('.tocard'));
    const q=w.getBoundingClientRect(),rects=[...ww.range.getClientRects()].filter(r=>r.width&&r.top>=q.top&&r.bottom<=q.bottom+2).map(r=>({x:(r.left-q.left)/q.width,y:(r.top-q.top)/q.height,w:r.width/q.width,h:r.height/q.height}));sel={p:w.n,text,raw,rects,range:ww.range};keyHint(selbar.querySelector('.toblank'),false,'quick');
    const over=(a,b)=>Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>.005&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>.4*Math.min(a.h,b.h);
    hadShow(had,p,carded(p).filter(a=>a.p===w.n&&a.rects?.some(o=>rects.some(r=>over(o,r)))).map(a=>a.id))};
  box.append(selbar);gestures(pages,(f,cx,cy)=>{const r=pages.getBoundingClientRect(),fx=(cx??r.left+r.width/2)-r.left,fy=(cy??r.top+r.height/2)-r.top,rx=(pages.scrollLeft+fx)/pages.scrollWidth,ry=(pages.scrollTop+fy)/pages.scrollHeight;
    zoom=Math.min(4,Math.max(.5,zoom*f));wraps.forEach(size);pages.classList.toggle('z',zoom>1);pages.scrollLeft=rx*pages.scrollWidth-fx;pages.scrollTop=ry*pages.scrollHeight-fy},()=>rerender(),true);document.addEventListener('selectionchange',picked);
  // turning the phone: keep the same page in view and sharpen the pages for the new width
  let rt;const turned=()=>{if(!keep)keep=cur;clearTimeout(rt);rt=setTimeout(()=>{const n=keep;keep=0;rerender();jump(n);setTimeout(()=>jump(n),120)},200)};addEventListener('resize',turned);addEventListener('orientationchange',turned);
  show(box);layout();pages.onscroll();cleanup=()=>{document.removeEventListener('selectionchange',picked);removeEventListener('resize',turned);removeEventListener('orientationchange',turned);clearTimeout(rt);clearTimeout(pt);obs.disconnect();doc.destroy()}}
async function backup(full,quiet){try{const since=full?0:(await meta('last'))||0,changed=[...items.values()].filter(i=>i.rev>since);
  if(!changed.length)return quiet||alert('No changes since the last backup.');
  const upto=Math.max(...changed.map(i=>i.rev)),name=`leafline-${upto}-${since?'inc':'full'}.json`,json=JSON.stringify({app:'leafline',since,upto,items:await Promise.all(changed.map(withData))}),dir=await meta('dir');
  if(dir){if(await dir.requestPermission({mode:'readwrite'})!=='granted')return;const w=await(await dir.getFileHandle(name,{create:true})).createWritable();await w.write(json);await w.close()}
  else h('a',{href:URL.createObjectURL(new Blob([json])),download:name}).click();
  await meta('last',upto);quiet||alert('Backed up '+changed.length+' changes to '+name)}catch(e){quiet||alert('Backup failed: '+e.message)}}
async function restore(files){try{const sets=await Promise.all(files.map(async f=>JSON.parse(await f.text())));
  for(const s of sets.sort((a,b)=>a.upto-b.upto)){if(s.app!=='leafline')throw Error('Not a Leafline backup');for(const it of s.items)if(!(items.get(it.id)?.rev>it.rev)){items.set(it.id,it);await req(store('items','readwrite').put(it));trim(it)}}library()}catch(e){alert('Restore failed: '+e.message)}}
[['nd','cards','Decks'],['nl','folder','Library'],['na','refresh','Review'],['nf','maximize','Full screen'],['nb','sliders','Settings']].forEach(([id,ic,t])=>{const b=$('#'+id);b.replaceChildren(ico(ic,20),h('span',{textContent:t}));b.title=t;b.ariaLabel=t});
$('#nl').onclick=()=>library();$('#nd').onclick=decks;$('#na').onclick=()=>study('',true);
$('#nb').onclick=settingsHome;
(async()=>{const o=indexedDB.open('leafline',1);o.onupgradeneeded=()=>{o.result.createObjectStore('items',{keyPath:'id'});o.result.createObjectStore('meta')};
  db=await req(o);await new Promise((ok,no)=>{const r=store('items').openCursor();r.onsuccess=()=>{const c=r.result;if(!c)return ok();const i=trim(c.value);items.set(i.id,i);last=Math.max(last,i.rev||0);c.continue()};r.onerror=()=>no(r.error)});migrateClozeKinds();if(applyPrefs(true))return location.reload();if(!await meta('decked')){live('card').forEach(c=>{const r=items.get(c.ref);if(r&&!r.deleted&&(c.folder||'')===(r.folder||''))c.folder=deckFor(r);else if(!c.folder)c.folder=deckFor();else return;save(c,1)});await meta('decked',1)}applyWall();home();restoreTimer();
  navigator.storage?.persist?.();navigator.serviceWorker?.register('sw.js');
  setInterval(async()=>{const d=await meta('dir');if(d&&await d.queryPermission({mode:'readwrite'})==='granted')backup(false,true)},3e5)})();

// FSRS-6 with default weights
const W=[.212,1.2931,2.3065,8.2956,6.4133,.8334,3.0194,.001,1.8722,.1666,.796,1.4835,.0614,.2629,1.6483,.6014,1.8729,.5425,.0912,.0658,.1542];
const opt=(k,d)=>+(localStorage.getItem(k)??d);
function fsrs(old,g){const now=Date.now(),clampD=d=>Math.min(10,Math.max(1,d)),D0=x=>W[4]-Math.exp(W[5]*(x-1))+1,decay=-W[20],factor=.9**(1/decay)-1;let S,D;
  if(!old||!(old.S||old.ivl||old.due)){S=W[g-1];D=clampD(D0(g))}else{const s=old.S||Math.max(old.ivl||0,.2),d=old.D||5,t=Math.max(0,(now-(old.last||old.due-(old.ivl||0)*864e5||now))/864e5),R=(1+factor*t/s)**decay;
    const d1=d-W[6]*(g-3)*(10-d)/9;D=clampD(W[7]*D0(4)+(1-W[7])*d1);
    if(t<1){const k=Math.exp(W[17]*(g-3+W[18]))*s**-W[19];S=s*(g>2?Math.max(k,1):k)}
    else if(g===1)S=Math.min(W[11]*d**-W[12]*((s+1)**W[13]-1)*Math.exp(W[14]*(1-R)),s/Math.exp(W[17]*W[18]));
    else S=s*(1+Math.exp(W[8])*(11-d)*s**-W[9]*(Math.exp(W[10]*(1-R))-1)*(g===2?W[15]:1)*(g===4?W[16]:1))}
  const ivl=g===1?0:Math.min(36500,Math.max(1,Math.round(S/factor*((opt('retention',90)/100)**(1/decay)-1))));
  return{S,D,ivl,last:now,due:now+(ivl?ivl*864e5:6e4)}}
// Gatekeeper: every so often, answer a few due cards before carrying on
function gatekeeper(){if(!opt('gate',0)||Date.now()<opt('gateAt',0)||$('dialog')||main.querySelector('.face'))return;
  if(!cardsIn('').some(({c,key})=>!later(c.s[key])))return;
  localStorage.setItem('gateAt',Date.now()+opt('gateMin',30)*6e4);const el=h('dialog',{oncancel:e=>e.preventDefault()});document.body.append(el);el.showModal();study('',false,null,{el,n:opt('gateN',3)})}
setInterval(()=>db&&!document.hidden&&gatekeeper(),3e4);
function settings(){const num=(label,k,d,min,max)=>h('label',{},label+' ',h('input',{type:'number',min,max,value:opt(k,d),onchange:e=>{localStorage.setItem(k,Math.min(max,Math.max(min,+e.target.value||d)));localStorage.removeItem('gateAt')}}));
  const txt=(label,k,d)=>h('label',{className:'txt'},label+' ',h('input',{value:localStorage.getItem(k)??d,placeholder:d,onchange:e=>{if(!stepsValid(e.target.value)){alert('Use numbers followed by m, h or d, separated by spaces. Example: 1m 10m');e.target.value=localStorage.getItem(k)??d;return}localStorage.setItem(k,e.target.value.trim())}}));
  const act=h('select',{onchange:e=>localStorage.setItem('leechAct',e.target.value)},h('option',{value:'suspend',textContent:'Suspend it'}),h('option',{value:'tag',textContent:'Only mark it'}));act.value=localStorage.getItem('leechAct')||'suspend';
  return[h('h2',{textContent:'Scheduling (FSRS)'}),bar(num('Target retention %','retention',90,70,97)),
    h('h2',{textContent:'Learning steps'}),bar(txt('New cards','learnSteps','1m 10m'),txt('After forgetting','relearnSteps','10m')),h('small',{textContent:'How soon a new card, or one you forgot, comes back, until it graduates to FSRS. Use m, h or d, for example 1m 10m. Leave empty for no steps.'}),
    h('h2',{textContent:'New day'}),bar(h('label',{},'Next day starts at ',(()=>{const x=h('select',{onchange:()=>localStorage.setItem('dayStart',x.value)},...[...Array(24).keys()].map(n=>h('option',{value:n,textContent:(n%12||12)+(n<12?' am':' pm')})));x.value=opt('dayStart',4);return x})())),h('small',{textContent:'Cards due on a day show from this time.'}),
    h('h2',{textContent:'Related cards'}),bar(h('label',{},h('input',{type:'checkbox',checked:!!opt('bury',1),onchange:e=>localStorage.setItem('bury',+e.target.checked)}),' Bury related cards')),h('small',{textContent:'After you answer one side of a card, the other sides wait until the next day. Decks with an exam coming are never buried. When off, related cards come after all the other cards.'}),
    h('h2',{textContent:'Leeches'}),bar(num('Forgotten this many times (0 = off)','leechN',8,0,50),h('label',{},'Then ',act)),
    h('h2',{textContent:'Gatekeeper'}),
    bar(h('label',{},h('input',{type:'checkbox',checked:!!opt('gate',0),onchange:e=>{localStorage.setItem('gate',+e.target.checked);localStorage.setItem('gateAt',Date.now()+opt('gateMin',30)*6e4)}}),' Interrupt me with due cards')),bar(num('Every (minutes)','gateMin',30,1,480),num('Cards each time','gateN',3,1,50))]}

const plain=c=>stripMarks(c.front||'Image card').replace(/\{\{c\d+::([\s\S]*?)\}\}/g,(_,t)=>'['+t.split('::')[0]+']');
function deckFor(src){return(live('folder').find(f=>src?f.of===src.id:f.name==='Default'&&!f.folder)||add({type:'folder',name:src?nameOf(src):'Default',folder:src?.folder||'',of:src?.id})).id}
function deckPick(d,auto){const path=f=>(items.get(f.folder)?path(items.get(f.folder))+' › ':'')+f.name,sel=h('select',{onchange:()=>{if(sel.value!=='+')return d.folder=sel.value;const n=prompt('Deck name');if(n)d.folder=add({type:'folder',name:n,folder:''}).id;fill()}});
  const fill=()=>{sel.replaceChildren(h('option',{value:'',textContent:'Auto: '+auto}),...live('folder').map(f=>h('option',{value:f.id,textContent:path(f)})),h('option',{value:'+',textContent:'+ New deck…'}));sel.value=d.folder||''};fill();return h('label',{},h('span',{textContent:'Deck'}),sel)}
function clozeBar(area,set){const all=()=>[...area.value.matchAll(/\{\{c(\d+)::([\s\S]*?)\}\}/g)];
  const wrap=same=>{const a=area.selectionStart,b=area.selectionEnd;if(a===b)return alert('Select the words to hide first.');const max=Math.max(0,...all().map(m=>+m[1]));area.setRangeText('{{c'+(same?max||1:max+1)+'::'+area.value.slice(a,b)+'}}',a,b,'end');set(area.value);area.focus()};
  const edit=hint=>{const at=area.selectionStart,m=all().find(m=>at>=m.index&&at<=m.index+m[0].length);if(!m)return alert('Put the cursor inside a cloze first.');let out=m[2].split('::')[0];
    if(hint){const t=prompt('Hint',m[2].split('::')[1]||'');if(t===null)return;out='{{c'+m[1]+'::'+out+(t?'::'+t:'')+'}}'}area.setRangeText(out,m.index,m.index+m[0].length,'end');set(area.value)};
  area._cloze=wrap;
  const b=(t,f)=>{const x=B(t,f,'cz');x.onpointerdown=e=>e.preventDefault();return x};
  area._cz=[b('[…] New',()=>wrap()),b('[…] Same',()=>wrap(true)),b('Hint',()=>edit(true)),b('Remove',()=>edit())];return null}
// Ctrl/trackpad or wheel with a mouse, two fingers on touch screens
function gestures(el,scale,end,ctrl){let last,timer;
  el.addEventListener('wheel',e=>{if(ctrl&&!e.ctrlKey)return;e.preventDefault();scale(Math.exp(-e.deltaY*.002),e.clientX,e.clientY);clearTimeout(timer);timer=setTimeout(end,250)},{passive:false});
  el.addEventListener('touchmove',e=>{if(e.touches.length!==2)return;e.preventDefault();const [a,b]=e.touches,now=[Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2];
    if(last){scale(now[0]/last[0],now[1],now[2]);el.scrollLeft-=now[1]-last[1];el.scrollTop-=now[2]-last[2]}last=now},{passive:false});
  el.addEventListener('touchend',e=>{if(last&&e.touches.length<2){last=null;end?.()}})}
function zoomBox(wrap){let z=1,base=0;const el=h('div',{className:'zoom'},wrap),by=(f,x,y)=>{const was=z;z=Math.min(6,Math.max(1,z*f));if(z===was)return;
    const box=el.getBoundingClientRect(),q=wrap.getBoundingClientRect();x??=box.left+box.width/2;y??=box.top+box.height/2;const px=(x-q.left)/(q.width||1),py=(y-q.top)/(q.height||1);
    if(was===1)base=wrap.offsetWidth;if(z===1){wrap.style.width='';el.style.width=''}else{wrap.style.width=base*z+'px';el.style.width=Math.min(el.parentElement.clientWidth,base*z+2)+'px'}
    const r=wrap.getBoundingClientRect();el.scrollLeft+=r.left+px*r.width-x;el.scrollTop+=r.top+py*r.height-y};gestures(el,by);
  // a zoomed picture is also moved by dragging with the middle or right button
  let from=null;el.addEventListener('pointerdown',e=>{if(z>1&&(e.button===1||e.button===2)){e.preventDefault();e.stopPropagation();from=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId)}},true);
  el.addEventListener('pointermove',e=>{if(!from)return;el.scrollLeft-=e.clientX-from[0];el.scrollTop-=e.clientY-from[1];from=[e.clientX,e.clientY]});
  el.addEventListener('pointerup',()=>from=null);el.addEventListener('pointercancel',()=>from=null);el.addEventListener('contextmenu',e=>{if(z>1)e.preventDefault()});
  // the shape of the picture, so the whole of it fits on screen before any zooming
  el.addEventListener('load',e=>{const i=e.target;if(i.naturalHeight)el.style.setProperty('--ar',i.naturalWidth/i.naturalHeight)},true);
  return{el,view:h('div',{},el),by}}
const boxKey=(b,i)=>b.g||''+i; // grouped boxes make one card together
function occluder(src,list,changed=()=>{}){const sel=new Set,wrap=h('div',{className:'wrap occ edit'},h('img',{src,draggable:false})),z=zoomBox(wrap);
  const paint=()=>{wrap.querySelectorAll('.box').forEach(x=>x.remove());const groups=[...new Set(list().map(r=>r.g).filter(Boolean))];
    list().forEach((r,i)=>{const d=h('div',{className:'box'+(sel.has(r)?' sel':'')},r.g?h('b',{textContent:groups.indexOf(r.g)+1}):null);d.dataset.i=i;Object.assign(d.style,{left:r.x*100+'%',top:r.y*100+'%',width:r.w*100+'%',height:r.h*100+'%'});if(sel.has(r))d.append(...['nw','ne','sw','se'].map(c=>h('span',{className:'rz '+c})));wrap.append(d)});
    // only what can be done with the selection is shown
    const gs=new Set([...sel].map(r=>r.g||null)),grouped=gs.size===1&&!gs.has(null);uB.hidden=!grouped;gB.hidden=grouped||sel.size<2;dB.hidden=!sel.size};
  const done=()=>{sel.clear();changed();paint()};
  const gB=I('group','Group the selected boxes',()=>{const g='g'+Date.now().toString(36)+Math.floor(Math.random()*99),old=new Set([...sel].map(r=>r.g).filter(Boolean));list().forEach(r=>{if(sel.has(r)||old.has(r.g))r.g=g});done()}),
    uB=I('ungroup','Ungroup',()=>{const old=new Set([...sel].map(r=>r.g).filter(Boolean));list().forEach(r=>{if(old.has(r.g))delete r.g});done()}),
    dB=I('trash','Delete the selected boxes (Delete)',()=>{sel.forEach(r=>list().splice(list().indexOf(r),1));done()});
  let a,hit,grab;const at=e=>{const q=wrap.getBoundingClientRect();return[Math.min(1,Math.max(0,(e.clientX-q.left)/q.width)),Math.min(1,Math.max(0,(e.clientY-q.top)/q.height))]};
  const fit=(v,max)=>Math.min(Math.max(v,0),max),shift=(rs,from,dx,dy)=>rs.forEach((r,i)=>{r.x=fit(from[i].x+dx,1-r.w);r.y=fit(from[i].y+dy,1-r.h)});
  // press on a box to move it, on a corner to resize it, anywhere else to draw a new one
  wrap.onpointerdown=e=>{if(!e.isPrimary||e.button){a=null;return}document.activeElement?.blur?.();const i=e.target.closest?.('.box')?.dataset.i,c=e.target.classList?.contains('rz')&&e.target.classList;hit=i==null?null:list()[+i];a=at(e);grab=null;
    if(hit){const rs=c?[hit]:sel.has(hit)?[...sel]:[hit];grab={rs,from:rs.map(r=>({...r})),px:e.clientX,py:e.clientY,moved:false,ax:c&&(c.contains('nw')||c.contains('sw')?hit.x+hit.w:hit.x),ay:c&&(c.contains('nw')||c.contains('ne')?hit.y+hit.h:hit.y),size:!!c}}
    wrap.setPointerCapture?.(e.pointerId)};
  wrap.onpointermove=e=>{if(!a||!grab||!grab.moved&&Math.hypot(e.clientX-grab.px,e.clientY-grab.py)<4)return;grab.moved=true;const b=at(e);
    if(grab.size){const r=grab.rs[0];r.x=Math.min(b[0],grab.ax);r.y=Math.min(b[1],grab.ay);r.w=Math.max(.008,Math.abs(b[0]-grab.ax));r.h=Math.max(.008,Math.abs(b[1]-grab.ay))}
    else shift(grab.rs,grab.from,b[0]-a[0],b[1]-a[1]);paint()};
  wrap.onpointercancel=()=>{a=grab=null};
  wrap.onpointerup=e=>{if(!a)return;const b=at(e),r={x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),w:Math.abs(a[0]-b[0]),h:Math.abs(a[1]-b[1])};a=null;const g=grab;grab=null;
    if(g?.moved){if(!sel.has(hit)){sel.clear();sel.add(hit)}changed();paint()}else if(!g&&r.w>.02&&r.h>.01){list().push(r);done()}else if(hit){sel.has(hit)?sel.delete(hit):sel.add(hit);paint()}else{sel.clear();paint()}};
  // Delete removes, arrows move, Shift+arrows resize, Ctrl+A selects all
  wrap.keys=e=>{const k=e.key,mod=e.ctrlKey||e.metaKey;if(mod&&k.toLowerCase()==='a'){list().forEach(r=>sel.add(r));paint();return true}
    if(!sel.size)return false;if(k==='Delete'||k==='Backspace'){dB.click();return true}
    const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k];if(!d||mod||e.altKey)return false;const step=.003;
    if(e.shiftKey)sel.forEach(r=>{r.w=Math.min(1-r.x,Math.max(.008,r.w+d[0]*step));r.h=Math.min(1-r.y,Math.max(.008,r.h+d[1]*step))});else{const rs=[...sel];shift(rs,rs.map(r=>({...r})),d[0]*step,d[1]*step)}changed();paint();return true};
  z.view.append(h('div',{className:'occacts'},gB,uB,dB));paint();return z.view}
addEventListener('keydown',e=>{if(e.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;const top=[...document.querySelectorAll('dialog[open]')].pop(),wrap=top?.querySelector('.wrap.occ.edit');
  if(wrap?.offsetParent&&wrap.keys?.(e)){e.preventDefault();e.stopImmediatePropagation()}},true);
// PDF reader keys that need no selection: O hides parts of the page, P makes a question from a piece of it
let pageKeys=null;
addEventListener('keydown',e=>{if(!pageKeys?.el.isConnected||e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||e.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;
  const k=keyName(e),run=k===bind('pocc')?pageKeys.occlude:k===bind('ppic')?pageKeys.card:null;if(run){e.preventDefault();run()}});
function cardsUnder(f){const under=i=>!f||!!i&&(i.folder===f||under(items.get(i.folder)));return live('card').filter(under)}
function cardList(f){const cs=cardsUnder(f),groups=[...new Set(cs.map(c=>c.folder||''))];show(h('div',{className:'sheet'},h('h2',{textContent:(items.get(f)?.name||'Library')+' · '+cs.length+' cards'}),bar(I('←','Back',()=>library(f)),B('🔄 Reset progress',()=>{resetCards(cardsIn(f),f?'this deck and its subdecks':'ALL decks')}),B('+ Card',()=>editCard(null,f)),B('Study',()=>study(f),'go')),
  groups.map(g=>h('details',{open:groups.length<3},h('summary',{textContent:(items.get(g)?.name||'Library')+' ('+cs.filter(c=>(c.folder||'')===g).length+')'}),cs.filter(c=>(c.folder||'')===g).map(c=>h('div',{className:'item'},h('div',{className:'meta'},h('small',{textContent:kinds[c.kind||'basic']+(c.suspended?' · ⏸ suspended':'')}),...cardIcons(()=>editCard(c),()=>trashCard(c,()=>cardList(f))),dots(B('Reset progress',()=>{resetCards([{c,owner:c}],'this card')}),B(c.suspended?'Resume':'Suspend',()=>{c.suspended=!c.suspended;save(c,1);cardList(f)}))),h('div',{textContent:plain(c)})))))))}

function handle(it,refresh){const g=h('span',{className:'grip',textContent:'⠿',title:'Drag onto a folder'});let over;
  const inside=f=>f&&(f.id===it.id||inside(items.get(f.folder)));
  const mark=t=>{over?.classList.remove('over');over=t;t?.classList.add('over')};
  g.onpointerdown=e=>{e.preventDefault();g.setPointerCapture(e.pointerId);document.body.classList.add('dragging')};
  g.onpointermove=e=>{if(g.hasPointerCapture(e.pointerId))mark(document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-drop]'))};
  g.onpointercancel=()=>{mark();document.body.classList.remove('dragging')};
  g.onpointerup=()=>{const to=over?.dataset.drop;mark();document.body.classList.remove('dragging');if(to===undefined||to===(it.folder||'')||inside(items.get(to)))return;
    it.folder=to;save(it,1);live('folder').filter(f=>f.of===it.id).forEach(f=>{f.folder=to;save(f,1)});refresh()};
  return g}
function modal(...k){const el=h('dialog',{className:'big'},k.filter(Boolean));document.body.append(el);el.onclose=()=>el.remove();el.showModal();return el}
function customStudy(folder,paper){const go=(test,preview)=>()=>{el.remove();test.preview=preview;study(folder,test,paper)},now=Date.now(),today=day0();
  const days=h('input',{type:'number',min:1,value:1});
  const el=modal(h('h2',{textContent:'Custom study'}),bar(h('label',{},'Days ahead ',days),B('Review ahead',()=>go(v=>later(v,now)&&v.due<dayEnd(now)+days.value*864e5)())),
    bar(B('Forgotten today',go(v=>v?.forgot>=today)),B('New cards only',go(v=>!v?.due)),B('Cram all (schedule unchanged)',go(()=>true,true))),bar(B('Cancel',()=>el.remove())))}
// changing a card's type moves its text to where the new type expects it, and keeps its review schedule
const CLOZE_=/\{\{c\d+::([\s\S]*?)(?:::[\s\S]*?)?\}\}/g,TYPE_CHOICES=['basic','reverse','cloze','typed','choice'];
function convertCard(front,back,from,to){front=front||'';back=back||'';if(from===to)return[front,back];
  if(from==='choice')back=options(back).filter(o=>o.ok).map(o=>o.t).join(', ');
  if(from==='cloze'){const hidden=[...front.matchAll(CLOZE_)].map(m=>m[1]);if(hidden.length){let rest=front.replace(CLOZE_,'\0').trim();const ends=rest.replace(/^\0+|\0+$/g,'').trim(),answer=hidden.join(', ');
      const q=!/[\p{L}\p{N}]/u.test(ends)?'':ends.includes('\0')||!(rest.startsWith('\0')||rest.endsWith('\0'))?rest.replace(/\0/g,'___'):ends;
      back=q?answer+(back?'\n'+back:''):back;front=q||answer}}
  if(to==='cloze'&&back.trim()&&!/\{\{c\d+::/.test(front)){const hide='{{c1::'+back.trim()+'}}';front=front.includes('___')?front.replace('___',()=>hide):(front.trim()+' '+hide).trim();back=''}
  if(to==='choice'&&back.trim())back='* '+back.trim().replace(/\n+/g,' ');
  return[front,back]}
// switching back before saving brings the first wording back exactly
function typeSwitcher(kind,front,back){const first={kind,front,back};let auto=null;
  return(f,b,from,to)=>{const untouched=auto&&auto[0]===f&&auto[1]===b,out=to===first.kind&&untouched?[first.front,first.back]:convertCard(f,b,from,to);if(from===first.kind&&!untouched){first.front=f;first.back=b}auto=out;return out}}
function carrySchedule(card,oldKey){const k=keysOf(card)[0];if(card.s&&k&&oldKey!==k&&card.s[oldKey])card.s[k]=card.s[oldKey]}
const typeSelect=(value,onchange)=>{const sel=h('select',{className:'kindsel',title:'Card type',ariaLabel:'Card type',onchange:e=>onchange(e.target.value)},...TYPE_CHOICES.map(k=>h('option',{value:k,textContent:kinds[k]})));sel.value=value;return sel};
function editNow(x,done){const {c,key,owner}=x,line=owner.type==='page'&&owner.blocks.find(b=>b.s===c.s);
  const area=(value,rows=4)=>enhance(h('textarea',{value,rows})),boxed=c.kind==='image'&&structuredClone(c.boxes),fields=h('div');
  let kind=c.kind||'basic',front,back;const sw=typeSwitcher(kind,c.front,c.back);
  const build=(f,b)=>{front=area(f);back=!line&&(kind==='choice'?choiceEditor(b):area(b));fields.replaceChildren(...[richBar((line?/\{\{/.test(line.t):kind==='cloze')&&clozeBar(front,()=>{})),front,back].filter(Boolean))};
  build(line?line.t:c.front,c.back);
  // lines inside papers and image cards keep their type
  const types=!line&&!boxed&&typeSelect(kind,to=>{const[f,b]=sw(front.value,back.value,kind,to);kind=to;build(f,b);front.focus()});
  const submit=()=>{if(!front.value.trim()&&!boxed)return;if(!line&&kind==='choice'&&!choiceOk(back.value))return;if(boxed&&!boxed.length)return alert('Keep at least one box.');
    if(!line&&kind==='cloze'&&!/\{\{c\d+::/.test(front.value))return alert('Select the words to hide, then tap New.');
    let now=key;
    if(line){line.t=front.value;save(owner,1);x.c=lineCards(owner).find(n=>n.s===c.s)}else{const was=keysOf(c)[0],changed=kind!==(c.kind||'basic'),o={front:front.value,back:back.value,...(boxed&&{boxes:boxed}),...(changed&&{kind})};Object.assign(owner,o);Object.assign(c,o);
      if(changed){carrySchedule(owner,was);c.s=owner.s;if(!keysOf(c).includes(key))now=x.key=keysOf(c)[0]}save(owner,1)}
    el.remove();done(!!x.c&&keysOf(x.c).includes(now))};
  const el=modal(h('h2',{textContent:'Edit card'}),types||'',boxed&&occluder(items.get(c.src)?.data,()=>boxed),fields,bar(B('Save',submit,'go'),B('Cancel',()=>el.remove())));el.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();submit()}};front.focus();
  // a tap or click on the dimmed area closes it, asking first if something was changed
  const snap=()=>JSON.stringify([kind,front.value,back&&back.value,boxed]),was=snap(),outside=e=>{const r=el.getBoundingClientRect();return e.target===el&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)};
  let downOut=false;el.classList.add('edlg');el.addEventListener('pointerdown',e=>downOut=outside(e));el.addEventListener('click',e=>{const yes=downOut&&outside(e);downOut=false;if(yes&&(snap()===was||confirm('Discard your changes?')))el.remove()})}

function options(back){const lines=back.split('\n').filter(x=>x.trim()),marked=lines.some(x=>x.startsWith('* '));return lines.map((x,i)=>({t:x.replace(/^\* /,''),ok:marked?x.startsWith('* '):!i}))}
const choiceOk=back=>{const o=options(back),ok=o.length>1&&back.split('\n').some(x=>x.startsWith('* '));if(!ok)alert('Add at least two options and tick the correct one.');return ok};
function choiceEditor(value,set){const rows=value?options(value):[0,1,2,3].map(i=>({t:'',ok:!i})),el=h('div');
  const sync=()=>{el.value=rows.filter(r=>r.t.trim()).map(r=>(r.ok?'* ':'')+r.t).join('\n');set?.(el.value)};
  const draw=()=>el.replaceChildren(h('small',{textContent:'Tick every correct option'}),...rows.map((r,i)=>h('div',{className:'opt'},h('input',{type:'checkbox',checked:r.ok,title:'Correct',onchange:e=>{r.ok=e.target.checked;sync()}}),
    h('input',{value:r.t,placeholder:'Option '+(i+1),oninput:e=>{r.t=e.target.value;sync()}}),I('✕','Remove option',()=>{rows.splice(i,1);sync();draw()}))),B('➕ Add option',()=>{rows.push({t:'',ok:false});draw()}));
  draw();sync();return el}
var rv;
const RATES=['Again','Hard','Good','Easy'];
const prefs=(k,d)=>{try{return{...d,...JSON.parse(localStorage.getItem(k))}}catch{return d}};
const keymap=()=>prefs('keys',{0:' ',1:'1',2:'2',3:'3',4:'4'}),swipemap=()=>prefs('swipes',{up:4,down:1,left:2,right:3});
function rateNow(g){if(!rv?.done||!rv.act.isConnected)return;const b=rv.act.children;(b.length===4?b[g-1]:b[g===1?0:1])?.click()}
function showNow(){if(!rv||rv.done||!rv.act.isConnected)return;(rv.act.querySelector('.check')||(rv.act.classList.contains('choices')?null:rv.act.children[0]))?.click()}
addEventListener('keydown',e=>{if(!rv?.act.isConnected||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const open=$('dialog[open]');if(open&&!open.contains(rv.act))return;
  if(e.target.matches('textarea,select,input')){if(e.key==='Enter'&&e.target.closest('.review')){e.preventDefault();showNow()}return}
  const keys=keymap(),g=[1,2,3,4].find(n=>keys[n]===e.key),show=e.key===keys[0]||e.key==='Enter';
  if(rv.done){if(g||show){e.preventDefault();rateNow(g||3)}}
  else if(show){e.preventDefault();showNow()}
  else if(rv.act.classList.contains('choices')&&+e.key){e.preventDefault();rv.act.children[+e.key-1]?.click()}});
function swipes(el){if(!el)return;let from;
  el.onpointerdown=e=>{from=e.pointerType!=='mouse'&&e.isPrimary&&e.target.closest('.face,.swipe')?[e.clientX,e.clientY]:null};
  el.onpointercancel=()=>from=null;
  el.onpointerup=e=>{if(!from)return;const x=e.clientX-from[0],y=e.clientY-from[1];from=null;if(Math.max(Math.abs(x),Math.abs(y))<50)return showNow();
    rateNow(+swipemap()[Math.abs(x)>Math.abs(y)?(x<0?'left':'right'):(y<0?'up':'down')])}}
// [id, what it does, default key]; only changed ones are stored, and they sync like other settings
const KEYSETS=[['Review',[['edit','Edit card','e'],['suspend','Suspend card','@']]],
  ['Go to',[['add','Add card','a'],['browse','Browse cards','b'],['decks','Decks','d'],['stats','Statistics','t'],['studyAll','Review all (on Decks)','s'],['sync','Sync','y']]],
  ['Video',[['vcard','Card at this moment','a'],['vnote','Note at this moment','n'],['vfull','Full screen','f'],['vpanel','Notes and cards','c'],['vplay','Play or pause',' '],['vback','Back 5 seconds','ArrowLeft'],['vfwd','Forward 5 seconds','ArrowRight'],['vback10','Back 10 seconds','j'],['vfwd10','Forward 10 seconds','l'],['vslow','Slower','['],['vfast','Faster',']'],['vloop','Loop last 10 seconds','r'],['vpic','Add a picture','p']]],
  ['Reading',[['link','Card from selected text','l'],['quick','Instant cloze of selection','c'],['nlink','Link selection to a note','n'],['pocc','Image occlusion from this PDF page','o'],['ppic','Card from a piece of this PDF page','p']]],
  ['Writing (inside a text box)',[['x_bold','Bold','Ctrl+KeyB'],['x_italic','Italic','Ctrl+KeyI'],['x_underline','Underline','Ctrl+KeyU'],['x_highlight','Highlight','Ctrl+Shift+KeyH'],['x_cloze','Cloze (new number)','Ctrl+Shift+KeyC'],['x_same','Cloze (same number)','Ctrl+Alt+Shift+KeyC'],
    ['x_sup','Superscript','Ctrl+Shift+Equal'],['x_sub','Subscript','Ctrl+Equal'],['x_strike','Strikethrough','Alt+Shift+Digit5'],['x_clear','Remove formatting','Ctrl+KeyR'],['x_color','Text colour','F7'],['x_hcolor','Highlight colour','F8'],
    ['x_bullets','Bulleted list','Ctrl+Comma'],['x_numbers','Numbered list','Ctrl+Period'],['x_checkbox','Checkbox','Alt+Shift+KeyX'],['x_quote','Quote','Ctrl+Shift+Period'],['x_indent','Indent','Ctrl+BracketRight'],['x_outdent','Outdent','Ctrl+BracketLeft'],
    ['x_attach','Attach picture or sound','F3'],['x_record','Record audio','F5'],['x_math','Maths','Ctrl+KeyM'],['x_code','Inline code','Ctrl+Backquote'],['x_codeblock','Code block','Ctrl+Shift+Backquote'],['x_link','Link','Ctrl+Shift+KeyL'],['x_unlink','Remove link','Alt+Shift+KeyU'],
    ['x_line','Horizontal line','Alt+Shift+Minus'],['x_abbr','Abbreviation','Alt+Shift+KeyA'],['x_left','Align left','Alt+Shift+KeyL'],['x_center','Align centre','Alt+Shift+KeyE'],['x_right','Align right','Alt+Shift+KeyR'],['x_justify','Justify','Alt+Shift+KeyJ'],['x_preview','Preview / reading mode','Ctrl+KeyP']]]];
const FIXEDKEYS=[['Undo rating','Ctrl+Z'],['Delete card','Ctrl+Delete'],['Save card','Ctrl+Enter'],['Search','Ctrl+K'],['Card type after selecting','1 2 3 4'],['Card from selection while typing','Alt+L'],['Paste a picture','Ctrl+V'],['Picture while typing a note','Alt+P']];
const keyName=e=>e.key.length===1?e.key.toLowerCase():e.key;
const bind=id=>prefs('binds',{})[id]??KEYSETS.flatMap(g=>g[1]).find(x=>x[0]===id)[2];
const EDITKEYS=KEYSETS[4][1];
// taken by the browser, by typing, or by the fixed keys above
const RESERVED=['Ctrl+Enter','Ctrl+KeyK','Ctrl+KeyZ','Ctrl+KeyY','Ctrl+Shift+KeyZ','Ctrl+KeyC','Ctrl+KeyV','Ctrl+KeyX','Ctrl+KeyA','Ctrl+KeyW','Ctrl+KeyT','Ctrl+KeyN','Ctrl+Shift+KeyN','Ctrl+Shift+KeyT','Ctrl+Shift+KeyP','Alt+KeyS','Alt+KeyP','F11','F12'];
const KEYSIGN={Equal:'=',Minus:'-',Comma:',',Period:'.',Slash:'/',Backslash:'\\',Semicolon:';',Quote:"'",Backquote:'`',BracketLeft:'[',BracketRight:']',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓'};
const keyLabel=k=>k.length>1&&(k.includes('+')||/^F\d+$/.test(k))?k.split('+').map(x=>KEYSIGN[x]||x.replace(/^(Key|Digit)/,'')).join('+'):({' ':'Space',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓','':'None'})[k]??(k.length===1?k.toUpperCase():k);
// a button that waits for the next key; Esc or clicking away leaves it as it was
function keyButton(now,label,set,mod){let waiting=false;const b=h('button',{type:'button',className:'kcap',textContent:keyLabel(now),ariaLabel:'Change the key for '+label}),stop=()=>{waiting=false;b.classList.remove('wait');b.textContent=keyLabel(now)};
  b.onclick=()=>{waiting=true;b.classList.add('wait');b.textContent='Press a key'};b.onblur=stop;b.onkeyup=e=>e.preventDefault();
  b.onkeydown=e=>{if(!waiting||e.key==='Tab'||['Shift','Control','Alt','Meta'].includes(e.key))return;e.preventDefault();e.stopPropagation();if(e.key==='Escape')return stop();if(mod){if(e.key==='Backspace'||e.key==='Delete'){stop();return set('')}const c=combo(e);stop();if(!c)return alert('Use Ctrl or Alt with a key, or an F key.');return set(c)}if(e.ctrlKey||e.metaKey||e.altKey)return stop();stop();set(keyName(e))};return b}

function shortcutSettings(){const box=h('div',{className:'kbox'}),sw=swipemap();
  const draw=()=>{const keys=keymap(),line=(name,ctl)=>h('div',{className:'krow'},h('span',{textContent:name}),ctl),card=(title,rows)=>h('section',{className:'kcard'},h('h3',{textContent:title}),...rows);
    // two actions never share a key: the person chooses whether to swap them or leave things as they are
    const ask=(k,other,old)=>confirm(keyLabel(k)+' is already used by "'+other+'".\n\nOK: use it here, and "'+other+'" gets '+(old?keyLabel(old):'no key')+'.\nCancel: keep things as they are.');
    // doubles can still arrive from another device by sync, so they are marked
    const doubled=(id,k)=>k&&(id.startsWith('x_')?[KEYSETS[4]]:id[0]==='v'?[KEYSETS[2]]:[KEYSETS[0],KEYSETS[1],KEYSETS[3]]).flatMap(g=>g[1]).some(x=>x[0]!==id&&bind(x[0])===k);
    const setBind=(id,k)=>{const group=id.startsWith('x_')?[KEYSETS[4]]:id[0]==='v'?[KEYSETS[2]]:[KEYSETS[0],KEYSETS[1],KEYSETS[3]],all=group.flatMap(g=>g[1]),old=bind(id),clash=all.find(x=>x[0]!==id&&bind(x[0])===k),m=prefs('binds',{});
      if(id.startsWith('x_')&&(RESERVED.includes(k)||['link','quick','nlink'].some(a=>k==='Alt+Key'+bind(a).toUpperCase())))return alert(keyLabel(k)+' is already used by the app or the browser. Choose another.');
      if(!id.startsWith('x_')&&id[0]!=='v'&&Object.values(keys).includes(k))return alert(keyLabel(k)+' is already used for answering cards.');
      if(k&&clash&&!ask(k,clash[1],old))return;m[id]=k;if(k&&clash)m[clash[0]]=old;localStorage.setItem('binds',JSON.stringify(m));if(dockBuilt)layoutDock();draw()};
    box.replaceChildren(
      card('Answering',['Show answer',...RATES].map((name,i)=>line(name,keyButton(keys[i],name,k=>{const old=keys[i],other=Object.keys(keys).find(n=>+n!==i&&keys[n]===k);if(other&&!ask(k,['Show answer',...RATES][other],old))return;if(other)keys[other]=old;keys[i]=k;localStorage.setItem('keys',JSON.stringify(keys));draw()})))),
      ...KEYSETS.map(([title,list])=>card(title,list.map(([id,name])=>{const b=keyButton(bind(id),name,k=>setBind(id,k),id.startsWith('x_'));if(doubled(id,bind(id))){b.classList.add('clash');b.title='Also used by another action'}return line(name,b)}))),
      card('Fixed',FIXEDKEYS.map(([name,k])=>line(name,h('kbd',{className:'kcap fixed',textContent:k})))),
      card('Swipe gestures',[['up','Swipe up'],['down','Swipe down'],['left','Swipe left'],['right','Swipe right']].map(([dir,name])=>{const sel=h('select',{onchange:()=>{sw[dir]=+sel.value;localStorage.setItem('swipes',JSON.stringify(sw))}},['Off',...RATES].map((t,value)=>h('option',{value,textContent:t})));sel.value=sw[dir];return line(name,sel)})),
      h('button',{className:'kreset',textContent:'Reset keys to default',onclick:()=>{if(!confirm('Put all keys back to default?'))return;localStorage.removeItem('binds');localStorage.removeItem('keys');draw()}}))};
  draw();return[box]}

function resetCards(list,what){if(!confirm('Reset review progress for '+what+'? The cards stay, but become new again. This cannot be undone.'))return false;
  const owners=new Set;list.forEach(({c,owner})=>{Object.keys(c.s).forEach(k=>delete c.s[k]);if(owner.type==='page')owner.blocks.filter(b=>b.s===c.s).forEach(b=>{delete b.due;delete b.days});owners.add(owner)});
  owners.forEach(o=>save(o,1));return true}
addEventListener('keydown',e=>{if(e.key.toLowerCase()!=='z'||e.repeat||e.altKey||!rv?.act.isConnected||e.target.matches('textarea,select,input'))return;
  const open=$('dialog[open]');if(open&&!open.contains(rv.act))return;if(Object.values(keymap()).includes(e.key))return;e.preventDefault();rv.undo()});

// paste a picture (screenshot or copied image) into any card or paper box; large ones are scaled down
const pastedPic=async f=>{const data=await read(f);if(f.size<6e5||f.type==='image/gif')return data;
  const img=new Image;img.src=data;await img.decode();const k=Math.min(1,1600/Math.max(img.width,img.height));return canvasOf(img,img.width*k,img.height*k,0,0,img.width,img.height).toDataURL('image/jpeg',.88)};
document.addEventListener('paste',e=>{const cd=e.clipboardData,f=[...cd?.files||[]].find(x=>x.type.startsWith('image/'));if(!f||cd.getData('text/plain').trim())return;
  const typing=e.target.closest?.('textarea.rt'),top=[...document.querySelectorAll('dialog[open]')].pop(),want=[...(top||document).querySelectorAll('.pastebtn')].find(b=>b.getClientRects().length);
  if(want&&!(typing&&want.dataset.has)){e.preventDefault();pastedPic(f).then(want.takePic).catch(()=>alert('That picture could not be pasted.'));return}
  const ta=e.target.closest?.('textarea.rt'),ed=$('.sheet.ed'),occ=ed?.isConnected&&ed.takesImage?.()&&!$('dialog[open]');if(!ta&&!occ)return;e.preventDefault();
  pastedPic(f).then(data=>{if(occ)return ed.onImage(data);const id=add({type:'file',name:'pasted image',data}).id;insertAt(ta,'![]('+id+')')}).catch(()=>alert('That picture could not be pasted.'))});

// ---------- quick study tools: cloze straight from a selection, links to notes, and where a note is mentioned
const noteTitle=t=>String(t||'').replace(/[\[\]|\n]/g,' ').replace(/\s+/g,' ').trim();
const alive=id=>{const i=items.get(id);return i&&!i.deleted?i:null};
// a link whose quote was deleted from its note counts as gone (and comes back if the quote does)
// a reworded sentence keeps its cards: after an edit, a quote that has gone is looked for in the lines that replaced its line
const plainLine=l=>String(l).replace(/\[\]\(kl:[\w-]+\)/g,'').replace(/\[\[(?:[^\[\]|\n]+\|)?([^\[\]\n]+)\]\]/g,'$1').replace(/!?\[([^\[\]]*)\]\([^)]*\)/g,'$1').replace(/\[(left|center|right|justify)\] ?/g,'')
  .replace(/^\s*(?:#{1,6}\s+|>\s?|(?:[-*+]|\d+\.)\s+(?:\[[ xX]\]\s*)?)/,'').replace(/\{\{c\d+::/g,'').replace(/\}\}|\*\*|__|~~|==|[*`]/g,'').trim();
function lineHunks(A,B){let s=0,ea=A.length,eb=B.length;while(s<ea&&s<eb&&A[s]===B[s])s++;while(ea>s&&eb>s&&A[ea-1]===B[eb-1]){ea--;eb--}
  const n=ea-s,m=eb-s;if(!n&&!m)return[];if(n*m>4e6)return[{a0:s,a1:ea,b0:s,b1:eb}];
  const L=Array.from({length:n+1},()=>new Uint16Array(m+1));for(let i=n;i--;)for(let j=m;j--;)L[i][j]=A[s+i]===B[s+j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  const out=[];let i=0,j=0,h=null;while(i<n||j<m){if(i<n&&j<m&&A[s+i]===B[s+j]&&A[s+i].trim()){h=null;i++;j++;continue}
    if(!h)out.push(h={a0:s+i,a1:s+i,b0:s+j,b1:s+j});if(i<n&&(j>=m||L[i+1][j]>=L[i][j+1]))h.a1=s+ ++i;else h.b1=s+ ++j}return out}
// the stretch of text closest to want (fewest letters changed, added or removed)
function closest(want,text){const n=want.length;if(n*text.length>4e6)return null;let prev=Array.from({length:n+1},(_,i)=>i),from=new Array(n+1).fill(0),best=null;
  for(let j=1;j<=text.length;j++){const cur=[0],f=[j];for(let i=1;i<=n;i++){let d=prev[i-1]+(want[i-1]===text[j-1]?0:1),k=from[i-1];if(prev[i]+1<d){d=prev[i]+1;k=from[i]}if(cur[i-1]+1<d){d=cur[i-1]+1;k=f[i-1]}cur[i]=d;f[i]=k}
    const d=cur[n],off=Math.abs(j-f[n]-n);if(!best||d<best.d||d===best.d&&off<best.off)best={d,off,s:f[n],e:j};prev=cur;from=f}
  return best}
function requote(p,was){if(was===p.md)return;const A=was.split('\n'),B=p.md.split('\n'),now=bare(p.md),oa=A.map(l=>bare(plainLine(l))),old=oa.join('');let hunks,changed=false;
  for(const a of [...carded(p),...linked(p)]){const want=bare(a.text);if(want.length<6||now.includes(want))continue;
    let at=-1,score=-1;for(let k=old.indexOf(want);k>=0;k=old.indexOf(want,k+1)){let v=0;const pre=a.pre||'';while(v<pre.length&&v<k&&old[k-1-v]===pre[pre.length-1-v])v++;if(v>score){score=v;at=k}}if(at<0)continue;
    let first=0,len=0;while(first<A.length&&len+oa[first].length<=at)len+=oa[first++].length;let last=first;while(last<A.length-1&&len+oa[last].length<at+want.length)len+=oa[last++].length;
    const hs=(hunks||=lineHunks(A,B)).filter(h=>h.a0<=last&&h.a1>first);if(!hs.length)continue;
    const b0=hs[0].b0,plain=B.slice(b0,hs.at(-1).b1).map(plainLine).join('\n'),map=[];let flat='';for(let i=0;i<plain.length;i++){const c=bare(plain[i]);if(c){flat+=c[0];map.push(i)}}
    const m=closest(want,flat);if(!m||m.e<=m.s||m.d>Math.floor(want.length*(want.length<16?.2:want.length<30?.35:.45)))continue;
    let x=map[m.s],y=map[m.e-1]+1;const word=c=>/[\p{L}\p{N}]/u.test(c||'');while(x>0&&word(plain[x-1])&&word(plain[x]))x--;while(y<plain.length&&word(plain[y-1])&&word(plain[y]))y++;
    a.pre=(B.slice(0,b0).map(l=>bare(plainLine(l))).join('')+bare(plain.slice(0,x))).slice(-24);a.text=plain.slice(x,y).trim();changed=true;
    live('card').filter(c=>c.ref===p.id&&c.mark===a.id).forEach(c=>{c.quote=a.text;save(c,1)})}
  if(changed)save(p,1)}
const linked=src=>(src.links||[]).filter(l=>{const n=alive(l.to);return n&&(!l.quoted||String(n.md||'').includes('](kl:'+l.id+')'))});
// the linked words are collected in the note as a quote with a small icon that leads back to them
const setLines=(n,blocks)=>{n.blocks=blocks.length?blocks:[{t:'',d:0}];n.md=n.blocks.map(b=>b.t).join('\n');save(n,1)};
function addQuote(n,l){const had=(n.blocks||[]).some(b=>b.t.trim())?n.blocks:[];setLines(n,[...had,...(had.length&&had.at(-1).t.trim()?[{t:'',d:0}]:[]),{t:'> '+l.text.replace(/\s+/g,' ').trim()+' [](kl:'+l.id+')',d:0}])}
function unlink(src,l){const i=(src.links||[]).indexOf(l);if(i>=0)src.links.splice(i,1);save(src,1);const n=alive(l.to);if(!n)return;
  const keep=[];for(const b of n.blocks||[]){if(b.t.includes('](kl:'+l.id+')')){if(keep.length&&!keep.at(-1).t.trim())keep.pop()}else keep.push(b)}setLines(n,keep)}
// open the very place a link was made
function openSpot(x,l){if(x.type==='pdf'){x.last=l.p;return reader(x,{at:l.p,rects:l.rects})}if(x.type==='web')return webreader(x,{at:l.p,link:l.id});note(x,{link:l.id,quote:l.text})}
document.addEventListener('click',e=>{const a=e.target.closest?.('a.ksrc');if(!a)return;e.preventDefault();e.stopPropagation();const id=a.dataset.link;
  for(const x of live()){const l=(x.links||[]).find(l=>l.id===id);if(l){document.querySelectorAll('dialog[open]').forEach(d=>d.close());return openSpot(x,l)}}
  alert('The linked document is no longer in your library.')},true);
const findNote=t=>live('page').find(x=>(x.title||'').trim().toLowerCase()===String(t).trim().toLowerCase());
// while a message with Edit or Undo is showing, the keys work on it (the usual edit key, and Ctrl+Z)
const barKey=label=>label==='Edit'?bind('edit'):label==='Undo'?'ctrl+z':'';
addEventListener('keydown',e=>{const bar_=document.querySelector('.actbar');if(!bar_||e.repeat||e.altKey||e.shiftKey&&(e.ctrlKey||e.metaKey)||e.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;
  const top=[...document.querySelectorAll('dialog[open]')].pop();if(top&&!top.contains(bar_))return;
  const label=e.ctrlKey||e.metaKey?(e.key.toLowerCase()==='z'?'Undo':''):keyName(e)===bind('edit')?'Edit':'',b=label&&bar_.querySelector('button[data-act="'+label+'"]');
  if(b){e.preventDefault();e.stopImmediatePropagation();b.click()}},true);
function actBar(text,acts){$('.actbar')?.remove();const bar_=h('div',{className:'actbar'},h('span',{textContent:text}),...acts.map(([label,fn])=>h('button',{type:'button',textContent:label+(hasKeys()&&barKey(label)?' ('+keyLabel(barKey(label))+')':''),onclick:()=>{bar_.remove();fn()}})));
  acts.forEach(([label],i)=>bar_.querySelectorAll('button')[i].dataset.act=label);([...document.querySelectorAll('dialog[open]')].pop()||document.body).append(bar_);setTimeout(()=>bar_.remove(),7000)}
// a selection that cuts a word in half is taken as the whole word; Copy still gets exactly what was selected
const WORD=/[\p{L}\p{N}\p{M}'’-]/u;
function wholeWords(range){const r=range.cloneRange(),sc=r.startContainer,ec=r.endContainer,so=r.startOffset,eo=r.endOffset;let head='',tail='';
  if(sc.nodeType===3&&WORD.test(sc.data[so]||'')){let a=so;while(a>0&&WORD.test(sc.data[a-1]))a--;head=sc.data.slice(a,so);r.setStart(sc,a)}
  if(ec.nodeType===3&&eo>0&&WORD.test(ec.data[eo-1]||'')){let b=eo;while(b<ec.data.length&&WORD.test(ec.data[b]))b++;tail=ec.data.slice(eo,b);r.setEnd(ec,b)}
  return{range:r,head,tail}}
// the words before, inside and after a selection, within one block of a document
function around(root,range){let full='',from=-1,to=-1;const w=root.ownerDocument.createTreeWalker(root,5);
  for(let n;n=w.nextNode();){if(n.nodeType===1){if(n.tagName==='BR')full+=' ';continue}
    if(range.intersectsNode(n)){const a=n===range.startContainer?range.startOffset:0,b=n===range.endContainer?range.endOffset:n.data.length;if(b>a){if(from<0)from=full.length+a;to=full.length+b}}full+=n.data}
  return from<0?null:[full.slice(0,from),full.slice(from,to),full.slice(to)]}
const blockOf=range=>{const n=range.commonAncestorContainer;return(n.nodeType===1?n:n.parentElement).closest('p,li,td,th,h1,h2,h3,h4,blockquote,label,div,section,body')};
// the sentence that holds the selection, with the selection blanked
function sentenceCloze(before,sel,after){const full=before+sel+after,s=before.length,e=s+sel.length,ends=[];
  for(const m of full.matchAll(/[.!?]["'”’)\]]*\s+(?=["'“‘(]?[A-Z0-9\u0d00-\u0d7f])/g))if(!/(?:^|[\s(])(?:c|ca|e\.g|i\.e|St|Dr|Mr|Mrs|vs|no|pp?|fl|[A-Z])$/.test(full.slice(0,m.index)))ends.push(m.index+m[0].length);
  const a=Math.max(0,...ends.filter(x=>x<=s)),b=Math.min(full.length,...ends.filter(x=>x>=e)),lead=sel.match(/^\s*/)[0],word=sel.trim(),tail=sel.slice(lead.length+word.length);
  return(full.slice(a,s)+lead+'{{c1::'+word+'}}'+tail+full.slice(e,Math.max(e,b))).replace(/\s+/g,' ').trim()}
function instantCloze(src,ann,parts,repaint){if(!parts||!parts[1].trim())return;ann.id=crypto.randomUUID();(src.ann||=[]).push(ann);save(src,1);
  const card=add({type:'card',kind:'cloze',front:sentenceCloze(...parts),back:'',boxes:[],s:{},folder:alive(src.deck)?src.deck:deckFor(src),ref:src.id,quote:ann.text,rects:ann.rects,mark:ann.id,at:ann.p});repaint();
  actBar('Card saved',[['Edit',()=>{const x=allCards().find(x=>x.owner===card);if(x)editNow(x,repaint)}],['Undo',()=>{drop(card);const i=src.ann.indexOf(ann);if(i>=0)src.ann.splice(i,1);save(src,1);repaint()}]])}
// a short list of notes: type, move with the arrows, Enter picks (or creates)
const linkOnly=n=>n.md!=null&&String(n.md).split('\n').every(l=>!l.trim()||/^>.*\]\(kl:[\w-]+\)\s*$/.test(l));
function pickNote(suggest,folder,skip,done,changed=()=>{}){const q=h('input',{value:noteTitle(suggest).slice(0,80),placeholder:'Note name',ariaLabel:'Note name'}),list=h('div',{className:'rlist'});let typed=false,sel=0,rows=[];
  const take=r=>{if(!r)return;m.close();done(r.note||add({type:'page',title:r.name,folder:folder||'',md:'',blocks:[{t:'',d:0}]}))};
  const draw=()=>{const name=noteTitle(q.value),exact=name&&findNote(name),k=typed?name.toLowerCase():'';
    rows=[...(exact&&exact!==skip?[{note:exact,label:exact.title}]:name&&!exact?[{name,label:'Create “'+name+'”'}]:[]),
      ...live('page').filter(x=>x!==exact&&x!==skip&&x.title&&x.title.toLowerCase().includes(k)).sort((a,b)=>a.title.localeCompare(b.title)).slice(0,30).map(x=>({note:x,label:x.title}))];
    sel=Math.max(0,Math.min(sel,rows.length-1));list.replaceChildren(...rows.map((r,i)=>h('div',{className:'nrow'},h('button',{className:'mi'+(i===sel?' sel':''),onclick:()=>take(r)},h('b',{textContent:r.label})),
      ...(r.note&&linkOnly(r.note)?[Object.assign(I('trash','Delete note '+r.label,()=>trashCard(r.note,()=>{draw();changed()},undefined,'Note deleted')),{className:'ic qdel'})]:[]))));list.children[sel]?.scrollIntoView({block:'nearest'})};
  q.oninput=()=>{typed=true;sel=0;draw()};q.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel+=e.key==='ArrowDown'?1:-1;draw()}else if(e.key==='Enter'){e.preventDefault();take(rows[sel])}};
  const m=modal(h('h3',{textContent:'Link to note'}),q,list,bar(B('Cancel',()=>m.close())));draw();setTimeout(()=>{q.focus();q.select()},50)}
function linkNote(src,ann,repaint){pickNote(ann.text,src.folder,src,note_=>{const l={...ann,id:crypto.randomUUID().slice(0,8),to:note_.id,quoted:true};(src.links||=[]).push(l);save(src,1);addQuote(note_,l);repaint();
  actBar('Linked to '+(note_.title||'Untitled'),[['Open',()=>note(note_)],['Undo',()=>{unlink(src,l);repaint()}]])},repaint)}
// a look at the linked note without leaving the page
function peekNote(n,remove){const body=h('div',{className:'peek'},...richNodes(n.md?.trim()?n.md:'This note is empty.'));
  const m=modal(h('h3',{textContent:n.title||'Untitled'}),body,bar(B('Open note',()=>{m.close();document.querySelectorAll('dialog[open]').forEach(d=>d.close());note(n)},'go'),remove&&B('Remove link',()=>{remove();m.close()}),B('Close',()=>m.close())))}
const peekLink=(src,id,repaint)=>{const l=(src.links||[]).find(x=>x.id===id),n=l&&alive(l.to);if(n)peekNote(n,()=>{unlink(src,l);repaint()})};
document.addEventListener('click',e=>{const a=e.target.closest?.('a.wl');if(!a)return;e.preventDefault();e.stopPropagation();
  peekNote(findNote(a.dataset.note)||add({type:'page',title:noteTitle(a.dataset.note),folder:'',md:'',blocks:[{t:'',d:0}]}))},true);
function renameLinks(was,now){was=String(was||'').trim().toLowerCase();now=noteTitle(now);if(!was||!now)return;
  const fix=t=>String(t||'').replace(/(?<!!)\[\[([^\[\]|\n]+)(\|[^\[\]\n]*)?\]\]/g,(all,name,alias)=>name.trim().toLowerCase()===was?'[['+now+(alias||'')+']]':all);
  for(const x of live('page')){let hit=false;for(const b of x.blocks||[]){const t=fix(b.t);if(t!==b.t){b.t=t;hit=true}}if(hit){x.md=fix(x.md);save(x,1)}}
  for(const c of live('card')){const f=fix(c.front),b=fix(c.back);if(f!==c.front||b!==c.back){c.front=f;c.back=b;save(c,1)}}}
// every place that mentions a note: typed [[links]], linked selections in any document, and cards
const wikiTo=t=>{const k=String(t||'').trim().toLowerCase();return x=>!!k&&[...String(x||'').matchAll(/(?<!!)\[\[([^\[\]|\n]+)(?:\|[^\[\]\n]*)?\]\]/g)].some(m=>m[1].trim().toLowerCase()===k)};
function mentions(p){const has=wikiTo(p.title),out=[];
  for(const x of live('page'))if(x!==p)for(const b of x.blocks||[])if(has(b.t))out.push({src:x,text:stripMarks(b.t),go:()=>note(x,{quote:stripMarks(b.t)})});
  for(const x of live())for(const l of x.links||[])if(l.to===p.id&&x!==p&&!l.quoted)out.push({src:x,text:l.text,where:x.type==='page'?'':posLabel(x,l.p),
    go:()=>openSpot(x,l)});
  for(const c of live('card'))if(has(c.front)||has(c.back))out.push({src:null,text:stripMarks(c.front).replace(/\{\{c\d+::([\s\S]*?)(::[\s\S]*?)?\}\}/g,'$1'),go:()=>{const x=allCards().find(x=>x.owner===c);if(x)editNow(x,()=>note(p))}});
  return out}
// an existing card (say, one made on the Decks screen) gets its place in this document
function attachCard(src,ann,done){const q=h('input',{type:'search',placeholder:'Search your cards'}),list=h('div',{className:'rlist'});
  const draw=()=>{const k=q.value.trim().toLowerCase(),c=live('card').filter(c=>((c.front||'')+' '+(c.back||'')).toLowerCase().includes(k)).sort((a,b)=>!!alive(a.ref)-!!alive(b.ref)).slice(0,50),where=c=>{const x=alive(c.ref);return x?(x===src?'Linked in this document':'Linked to '+nameOf(x)):''};
    list.replaceChildren(...(c.length?c.map(c=>h('button',{className:'mi',onclick:()=>{if(where(c)&&!confirm('This card is already linked. Move its link to the selected text?'))return;m.close();ann.id||=crypto.randomUUID();src.ann||=[];if(!ann.box&&!src.ann.includes(ann))src.ann.push(ann);save(src,1);
      Object.assign(c,{ref:src.id,mark:ann.id,quote:ann.text,rects:ann.rects,at:ann.p});save(c,1);done()}},h('b',{textContent:stripMarks(c.front||'Image card').replace(/\s+/g,' ').slice(0,90)}),...(where(c)?[h('small',{textContent:where(c)})]:[]))):[h('small',{textContent:'No cards match.'})]))};
  q.oninput=draw;const m=modal(h('h3',{textContent:'Attach an existing card'}),q,list,bar(B('Cancel',()=>m.close())));draw();setTimeout(()=>q.focus(),50)}
// reading with a keyboard: a key turns the selected text into a card (with Alt while typing), then 1-4 picks the type, Esc backs out
// shortcut hints show only with a keyboard: a computer, or once a plugged-in one has been used (on-screen keyboards send no key codes)
const hasKeys=()=>document.body.classList.add('haskbd');if(matchMedia('(hover:hover) and (pointer:fine)').matches)hasKeys();
addEventListener('keydown',e=>{if(/^(Key[A-Z]|Escape|Control|Alt|Meta|Arrow)/.test(e.code))hasKeys()},true);
function keyHint(btn,typing,id='link'){if(!btn)return;btn.dataset.hint=(typing?'Alt+':'')+keyLabel(bind(id))}
function cardKeys(e){if(e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey)return;
  const typing=!!e.target.closest?.('input,textarea,select,[contenteditable="true"]'),seen=el=>el.getClientRects().length>0,take=el=>{e.preventDefault();e.stopPropagation();el.click()};
  const alt=id=>{const k=bind(id);return e.altKey&&k.length===1&&e.code==='Key'+k.toUpperCase()};
  // in a card box, Alt+N writes a link to a note into the card
  const box=e.target;if(alt('nlink')&&box.classList?.contains('rt')&&!box.classList.contains('mdarea')){e.preventDefault();const a=box.selectionStart,b=box.selectionEnd,words=box.value.slice(a,b);
    return pickNote(words,'',null,n=>{const t=noteTitle(n.title),shown=noteTitle(words);box.focus();box.setRangeText('[['+t+(shown&&shown!==t?'|'+shown:'')+']]',a,b,'end');box.dispatchEvent(new Event('input',{bubbles:true}))})}
  if($('dialog[open]'))return;
  const pickBar=[...document.querySelectorAll('.cardpick')].find(seen);
  if(pickBar&&!typing&&!e.altKey){const b=e.key==='Escape'?pickBar.querySelector('.nokey'):pickBar.querySelector('[data-key="'+e.key+'"]');if(b)return take(b)}
  for(const[id,cls]of[['link','.tocard'],['quick','.toblank'],['nlink','.tonote']]){if(!(e.altKey?alt(id):!typing&&keyName(e)===bind(id)))continue;
    // the note button is hidden when there is a keyboard, so it is the bar that must be on screen
    const b=[...document.querySelectorAll('.selbar:not([hidden])')].find(seen)?.querySelector(cls);if(b)return take(b)}}
addEventListener('keydown',cardKeys);

// papers: the Edit key leaves reading mode, and the preview shortcut switches both ways
addEventListener('keydown',e=>{const b=main.querySelector('[data-paper]');if(!b||e.defaultPrevented||e.repeat||$('dialog[open]'))return;
  const typing=e.target.closest?.('input,textarea,select,[contenteditable="true"]'),plain=!e.ctrlKey&&!e.metaKey&&!e.altKey;
  if(combo(e)===bind('x_preview')||(b.dataset.paper==='read'&&!typing&&plain&&keyName(e)===bind('edit'))){e.preventDefault();b.click();if(b.dataset.paper==='write')main.querySelector('.paper textarea')?.focus({preventScroll:true})}});

// Anki-style keys: card actions while reviewing, screens from the review and Decks
addEventListener('keydown',e=>{if(e.defaultPrevented||e.repeat||e.altKey||e.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;
  // card keys also work when the review is itself a window (opened from the "due" chip); screen keys do not
  const top=[...document.querySelectorAll('dialog[open]')].pop();if(top&&!(rv?.act.isConnected&&top.contains(rv.act)))return;
  const inRev=!!rv?.act.isConnected,k=e.key.toLowerCase(),run=fn=>{e.preventDefault();fn()};
  if(e.ctrlKey||e.metaKey){if(inRev&&(k==='delete'||k==='backspace'))run(rv.remove);return}
  const key=keyName(e);
  if(inRev&&key===bind('edit'))return run(rv.edit);
  if(inRev&&key===bind('suspend'))return run(rv.suspend);
  if(top)return;const onDecks=!!$('.deck');if(!onDecks&&!$('.rvh [aria-label="Back"],.rvh [title="Back"]'))return;
  const go=Object.entries({decks:()=>decks(),add:()=>editCard(null),browse:()=>browser(),stats:()=>stats(),sync:()=>{asked=false;sync()},...(onDecks&&{studyAll:()=>study()})}).find(([id])=>bind(id)===key);if(go)run(go[1])});

// Google Drive sync: change files in a hidden app folder of the person's own Drive
var token,tokenEnds=0,syncing=false;
const DRIVE='https://www.googleapis.com/drive/v3/files',SCOPE='https://www.googleapis.com/auth/drive.appdata';
const loadGoogle=()=>window.google?.accounts?Promise.resolve():new Promise((ok,no)=>document.head.append(h('script',{src:'https://accounts.google.com/gsi/client',onload:()=>ok(),onerror:()=>no(Error('Could not reach Google. Check your connection.'))})));
async function signIn(silent){const id=localStorage.getItem('cid');if(!id)throw Error('Paste your Google Client ID first (see README).');await loadGoogle();
  if(!silent&&localStorage.getItem('signed')){try{return await signIn(true)}catch{}}
  const hint=localStorage.getItem('gmail')||undefined;
  await new Promise((ok,no)=>google.accounts.oauth2.initTokenClient({client_id:id,scope:SCOPE,hint,error_callback:e=>no(Error(e.message||e.type)),
    callback:r=>{if(r.error)return no(Error(r.error));token=r.access_token;localStorage.setItem('signed',1);tokenEnds=Date.now()+(r.expires_in-60)*1000;asked=false;rememberAccount();ok()}}).requestAccessToken(silent?{prompt:'none'}:{}))}
// remember which Google account this is, so later quiet renewals never need the account chooser
function rememberAccount(){if(localStorage.getItem('gmail'))return;fetch('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)',{headers:{Authorization:'Bearer '+token}}).then(r=>r.ok?r.json():null).then(j=>{if(j?.user?.emailAddress)localStorage.setItem('gmail',j.user.emailAddress)}).catch(()=>{})}
// renew the sign-in a few minutes before it runs out, while the app is open
var renewing=false;setInterval(()=>{if(document.hidden||renewing||!token||syncing||!localStorage.getItem('signed')||!opt('autosync',1))return;if(tokenEnds-Date.now()<9*60e3){renewing=true;signIn(true).catch(()=>{}).finally(()=>renewing=false)}},45e3);
async function api(url,opt={}){const r=await fetch(url,{...opt,headers:{...opt.headers,Authorization:'Bearer '+token}});if(!r.ok)throw Error(driveError(r.status));return r}
var asked=false;let onSyncP=null;
var syncSt={s:'ok',msg:'Google Drive sync'};const setDot=(st,msg)=>{syncSt={s:st,msg};document.querySelectorAll('.sdot').forEach(d=>{d.className='sdot '+st;d.title=msg})};
const askSignIn=()=>{if(asked)return;asked=true;setDot('warn','Sign in again to sync. Tap to sign in.')};
async function sync(quiet){if(syncing)return;let ready=token&&Date.now()<tokenEnds;
  if(!ready&&quiet){if(!localStorage.getItem('signed')||!localStorage.getItem('cid'))return;syncing=true;
    try{await signIn(true);ready=true}catch{askSignIn()}finally{syncing=false}if(!ready)return}
  syncing=true;let seen,synced,index,ov=null,got=0,sent=0;
  try{if(!ready)await signIn();
    seen=new Set(await meta('seen')||[]);synced=await meta('synced')||{};index=await meta('driveIndex')||{};let page='';const files=[];
    do{const r=await(await api(DRIVE+'?spaces=appDataFolder&pageSize=1000&fields=nextPageToken,files(id,name,size)&pageToken='+page)).json();files.push(...r.files);page=r.nextPageToken||''}while(page);
    // one combined progress for everything this sync receives and sends, weighted by size
    const todo=files.filter(f=>f.name.startsWith('leafline-')&&!seen.has(f.id)),pre=[...items.values()].filter(i=>(synced[i.id]||0)<i.rev);
    let total=todo.reduce((a,f)=>a+(+f.size||0),0)+pre.reduce((a,i)=>a+sizeOf(i)+300,0),doneB=0,shown=0,fileN=0;
    const report=(cur,msg)=>{const p=Math.max(shown,Math.min(99,Math.round((doneB+cur)/Math.max(1,total)*100)));shown=p;if(!ov&&(!quiet||total>3e5))ov=task('Syncing');ov?.set(p,msg+' · '+p+'%');onSyncP?.(p)},part=(size,msg)=>({set:p=>report(p/100*size,msg)});
    for(const f of todo){fileN++;const msg='Receiving '+fileN+' of '+todo.length;report(0,msg);
      {const data=await download(f.id,part(+f.size||0,msg));
        for(const it of data.items){synced[it.id]=Math.max(synced[it.id]||0,it.rev);let old=items.get(it.id);if(old&&old.rev>=it.rev)continue;
          clearTimeout(timers[it.id]);const keep=old&&old.type==='folder'&&(old.examAt||0)>(it.examAt||0)?{exam:old.exam,examAt:old.examAt,examName:old.examName}:null;if(old){Object.keys(old).forEach(k=>delete old[k]);Object.assign(old,it)}else items.set(it.id,old=it);
          if(keep){if(keep.exam)old.exam=keep.exam;else delete old.exam;if(keep.examName)old.examName=keep.examName;else delete old.examName;old.examAt=keep.examAt;it.rev=old.rev=last=Math.max(Date.now(),last+1)}
          last=Math.max(last,it.rev);fcache.delete(old.id);await req(store('items','readwrite').put(old));trim(old);got++}
        index[f.id]=data.items.map(x=>[x.id,x.rev]);seen.add(f.id);doneB+=+f.size||0}}
    applyPrefs();savePrefs();
    // small items go in one file; each large file (PDF, picture) is uploaded on its own with a progress bar
    const changed=[...items.values()].filter(i=>(synced[i.id]||0)<i.rev),big=changed.filter(i=>sizeOf(i)>3e5),small=changed.filter(i=>!big.includes(i));total=doneB+changed.reduce((a,i)=>a+sizeOf(i)+300,0);
    const send=async(list,label)=>{if(!list.length)return;const revs=list.map(i=>[i.id,i.rev]),body=JSON.stringify({app:'leafline',since:0,upto:Math.max(...list.map(i=>i.rev)),items:await Promise.all(list.map(withData))}),size=body.length;report(0,label);
      try{const start=await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'leafline-sync-'+Date.now()+'-'+Math.random().toString(36).slice(2,6)+'.json',parents:['appDataFolder']})});
        const made=await put(start.headers.get('Location'),body,part(size,label),label);seen.add(made.id);index[made.id]=revs;revs.forEach(([id,r])=>synced[id]=r);sent+=list.length;doneB+=size}catch(e){throw e}};
    await send(small,'Sending notes and cards');for(const i of big)await send([i],'Uploading '+(i.name||'file'));
    localStorage.setItem('syncedAt',Date.now());
    if(ov)ov.done('Sent '+sent+', received '+got);else if(!quiet)task('Sync').done('Sent '+sent+', received '+got);onSyncP?.(100);if(got)decks();
  }catch(e){if(/popup|sign.?in|access_denied|interaction_required|login_required|consent|expired|401|unauthor/i.test(e.message||'')){ov?.done('Sign-in needed');asked=true;setDot('warn','Google sign-in did not finish. Tap the dot to try again.');return}(ov||task('Sync')).fail(friendly(e.message),retrySync)}
  finally{syncing=false;onSyncP?.(100);if(seen){await meta('seen',[...seen]);await meta('synced',synced);await meta('driveIndex',index)}}}
const put=(url,body,t,label)=>new Promise((ok,no)=>{const x=new XMLHttpRequest;x.open('PUT',url);x.setRequestHeader('Authorization','Bearer '+token);
  x.upload.onprogress=e=>e.lengthComputable&&t?.set(e.loaded/e.total*100,label+' '+Math.round(e.loaded/e.total*100)+'%');
  x.onload=()=>x.status<300?ok(JSON.parse(x.responseText)):no(Error(driveError(x.status)));x.onerror=()=>no(Error('Network error during upload'));x.send(body)});
async function download(id,t){const r=await api(DRIVE+'/'+id+'?alt=media'),total=+r.headers.get('Content-Length');if(!r.body||!total||!t)return r.json();
  const rd=r.body.getReader(),parts=[];let got=0;for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;t.set(got/total*100,'Downloading '+Math.round(got/total*100)+'%')}
  return JSON.parse(await new Blob(parts).text())}
// Drive-style progress tray: a card per file, or a small pill when minimised
const tasks=new Set,tl=h('div',{className:'tlist'}),tt=h('b'),tp=h('progress',{max:100,value:0});let tmin=localStorage.getItem('trayMin')==='1';
const tm=I('▾','Minimise',e=>{e.stopPropagation();tmin=!tmin;localStorage.setItem('trayMin',+tmin);trayDraw()}),th=h('div',{className:'thead'},tt,tp,tm);
th.onclick=()=>{if(tmin){tmin=false;localStorage.setItem('trayMin',0);trayDraw()}};
function trayDraw(){const t=$('#tray'),all=[...tasks],live=all.filter(x=>!x.bad&&!x.fin),pct=live.length?Math.round(live.reduce((a,x)=>a+x.p,0)/live.length):100;
  t.hidden=!all.length;t.classList.toggle('min',tmin);t.classList.toggle('bad',all.some(x=>x.bad));tm.textContent=tmin?'▴':'▾';tp.value=pct;
  tt.textContent=all.some(x=>x.bad)?'⚠ Problem':live.length?(tmin?'⬆ '+pct+'%':live.length===1?live[0].name+' · '+pct+'%':live.length+' in progress · '+pct+'%'):'✓ Done'}
// shown once a day, when nothing due today or earlier is left open
function dayDone(){const today=ymd(new Date),all=live('todo').filter(t=>t.due&&t.due<=today),done=all.filter(t=>t.done&&t.at&&ymd(new Date(t.at))===today);
  if(!done.length||all.some(t=>!t.done)||PG('congrats','')===today)return;PS('congrats',today);
  const m=modal(h('img',{src:'icon-192.png',alt:''}),h('h2',{textContent:'Congratulations!'}),h('p',{textContent:done.length===1?'Today’s task is complete.':'All '+done.length+' tasks for today are complete.'}),B('Done',()=>m.close(),'go'));m.className='menu congrats'}
function task(name){const st={p:0,name},small=h('small'),prog=h('progress',{max:100,value:0}),row=h('div',{className:'task'},h('b',{textContent:name}),prog,small),gone=()=>{row.remove();tasks.delete(st);trayDraw()};
  tasks.add(st);tl.append(row);if(!$('#tray').contains(th))$('#tray').append(th,tl);trayDraw();
  return{set(p,msg){st.p=p;prog.value=p;small.textContent=msg||Math.round(p)+'%';trayDraw()},done(msg='Done'){st.p=100;st.fin=true;prog.value=100;small.textContent='✓ '+msg;trayDraw();setTimeout(gone,2500)},
    fail(msg,retry){st.bad=true;prog.hidden=true;small.textContent='⚠ '+msg;row.append(bar(...[retry&&B('↻ Retry',()=>{gone();retry()},'go'),B('Dismiss',gone)]));trayDraw()}}}
// full screen (iPhone has no real full screen, so the menu is hidden instead)
function fullscreen(){const d=document,el=d.documentElement;if(d.fullscreenElement){d.exitFullscreen();return}
  if(el.requestFullscreen)el.requestFullscreen().catch(()=>d.body.classList.toggle('focus'));else d.body.classList.toggle('focus')}
$('#nf').onclick=fullscreen;$('#xf').onclick=()=>document.body.classList.remove('focus');
const agoText=at=>{if(!at)return 'Not synced yet';const m=Math.round((Date.now()-at)/6e4);return m<1?'Synced just now':m<60?'Synced '+m+' min ago':'Synced '+new Date(at).toLocaleString()};
function syncSettings(){const has=!!localStorage.getItem('cid');if(has)loadGoogle().catch(()=>{});
  const st=h('b',{className:'stitle'}),sub=h('small'),p=h('progress',{max:100,value:0,hidden:true}),btn=h('button',{className:'syncbtn',title:'Sync now',ariaLabel:'Sync now',onclick:()=>{asked=false;sync()}});btn.append(ico('refresh',20));
  const paint=v=>{const busy=v!=null&&v<100;p.hidden=!busy;p.value=v||0;btn.classList.toggle('spin',busy);
    st.textContent=!has?'Connect Google Drive':busy?'Syncing '+v+'%':syncSt.s==='warn'?'Sign in needed':agoText(+localStorage.getItem('syncedAt'));
    sub.textContent=!has?'Add your Client ID under Connection.':opt('autosync',1)?'Syncs by itself':'Automatic sync is off'};
  const card=h('section',{className:'scard'},h('div',{className:'sarow'},h('div',{},st,sub),has?btn:h('span')),p);
  onSyncP=v=>{if(!card.isConnected){onSyncP=null;return}paint(v)};paint(syncing?0:null);return card}
function syncAdvanced(){const has=!!localStorage.getItem('cid');
  return h('details',{className:'scard adv',open:!has},h('summary',{textContent:'Connection'}),
    h('input',{placeholder:'Google OAuth Client ID',value:localStorage.getItem('cid')||'',onchange:e=>{localStorage.setItem('cid',e.target.value.trim());token=null;loadGoogle().catch(()=>{})}}),
    h('label',{className:'opt'},h('input',{type:'checkbox',className:'sw',checked:!!opt('autosync',1),onchange:e=>localStorage.setItem('autosync',+e.target.checked)}),h('span',{textContent:'Sync automatically'})),
    bar(B('Disconnect',async()=>{if(token)window.google?.accounts.oauth2.revoke(token);token=null;localStorage.removeItem('signed');await meta('seen',[]);await meta('synced',{});await meta('driveIndex',{});localStorage.removeItem('syncedAt');alert('Disconnected. Data on this device is unchanged.')})))}
setInterval(()=>{if(db&&!document.hidden&&opt('autosync',1)&&!main.querySelector('textarea,.face,.pages')&&!$('dialog'))sync(true)},6e4);

function leaveNote(x,q,past){const s=x.c.s;for(let i=q.length;i--;)if(q[i].c.s===s)q.splice(i,1);for(let i=past.length;i--;)if(past[i].x.c.s===s)past.splice(i,1)}
function suspendNow(x,q,past,next){const {c,owner}=x;if(owner.type==='page'){const b=owner.blocks.find(b=>b.s===c.s);if(b)b.suspended=true}else owner.suspended=true;
  save(owner,1);leaveNote(x,q,past);next()}
function deleteNow(x,q,past,next){const {c,owner}=x;
  if(owner.type==='page'){if(!confirm('This card comes from a line in "'+owner.title+'". Delete that line from the paper?'))return;const i=owner.blocks.findIndex(b=>b.s===c.s);if(i>=0)owner.blocks.splice(i,1);if(!owner.blocks.length)owner.blocks.push({t:'',d:0});save(owner,1)}
  else{if(!confirm('Delete this card?'))return;drop(owner)}
  leaveNote(x,q,past);next()}


// Exam scheduler: a deck, subdeck, paper, PDF or video can aim at an exam date instead of plain FSRS
// the study day starts at a set hour (4am like Anki), not at midnight
const day0=(t=Date.now())=>{const d=new Date(t),at=opt('dayStart',4);if(d.getHours()<at)d.setDate(d.getDate()-1);return d.setHours(at,0,0,0)};
const dayEnd=now=>{const d=new Date(day0(now));d.setDate(d.getDate()+1);return d.getTime()};
const studyDate=(o=0)=>{const d=new Date(day0());d.setDate(d.getDate()+o);return ymd(d)};
// not due yet: reviews open when their study day starts, learning steps at their exact time
const later=(v,now=Date.now())=>!!v?.due&&(v.ivl>0?v.due>=dayEnd(now):v.due>now);
const daysLeft=f=>Math.round((Date.parse(f.exam+'T00:00:00')-day0())/864e5);
const deckOfItem=i=>live('folder').find(f=>f.of===i.id);
function examRoot(start){for(let f=start;f;f=items.get(f.folder))if(f.exam&&daysLeft(f)>=1)return f;return null}
const rootOfCard=x=>examRoot(x.owner.type==='page'?deckOfItem(x.owner)||x.owner:items.get(x.c.folder));
const examCards=r=>r.type==='folder'?cardsIn(r.id):cardsIn('',r);
// reviews get closer together as the exam approaches (about 4, 3 or 2 more for Hard, Good, Easy)
function sched(x,g){const {c,key}=x,old=c.s[key],root=rootOfCard(x),now=Date.now(),inStep=old?.step!=null,isNew=!old?.due,learn=stepsOf('learnSteps','1m 10m'),relearn=stepsOf('relearnSteps','10m');
  const r=fsrs(old,g);
  if(inStep||isNew){const steps=inStep&&old.re?relearn:learn,i=inStep?old.step:0,n=g===1?0:g===2?i:g===3?i+1:99;
    if(steps.length&&n<steps.length){r.ivl=0;r.step=n;if(inStep&&old.re)r.re=true;r.due=now+(g===2&&steps.length===1?steps[0]*1.5:g===2&&i===0&&steps.length>1?(steps[0]+steps[1])/2:steps[n])}}
  else if(g===1){r.lapses=(old.lapses||0)+1;if(relearn.length){r.ivl=0;r.step=0;r.re=true;r.due=now+relearn[0]}}
  if(!old?.due)r.intro=now;else if(old.intro)r.intro=old.intro;
  if(old?.leech)r.leech=old.leech;if(r.lapses==null&&old?.lapses)r.lapses=old.lapses;
  if(root&&g>1&&r.ivl>0){const ivl=Math.max(1,Math.min(r.ivl,Math.floor((daysLeft(root)-1)/{2:4,3:3,4:2}[g])));r.ivl=ivl;r.due=Date.now()+ivl*864e5}return r}
// new cards are spread out so all of them are introduced about 2 days before the exam
function newQuota(root){const all=examCards(root),R=all.filter(y=>!y.c.s[y.key]?.due).length,I=all.filter(y=>y.c.s[y.key]?.intro>=day0()).length;
  return{R,left:Math.max(0,Math.ceil((R+I)/Math.max(1,daysLeft(root)-2))-I),total:all.length}}
function newLimit(q){const quota=new Map;q.splice(0,q.length,...q.filter(x=>{if(x.c.s[x.key]?.due)return true;const root=rootOfCard(x);if(!root)return true;
  if(!quota.has(root.id))quota.set(root.id,newQuota(root).left);const left=quota.get(root.id);if(left<=0)return false;quota.set(root.id,left-1);return true}))}
function examDialog(item,preset,after){const target=item.type==='folder'?item:items.get(deckFor(item)),date=h('input',{type:'date',value:target.exam||preset||'',min:new Date().toISOString().slice(0,10)}),
  mode=h('select',{},h('option',{value:'fsrs',textContent:'FSRS (default)'}),h('option',{value:'exam',textContent:'Exam date'}));mode.value=target.exam||preset?'exam':'fsrs';
  const ename=h('input',{placeholder:'e.g. Literature midterm',value:target.examName||'',maxLength:60}),ewrap=h('label',{},'Exam name ',ename),sync_=()=>{ewrap.hidden=date.parentElement.hidden=mode.value!=='exam'};mode.onchange=sync_;
  const info=h('small',{textContent:'Cards are scheduled to be fresh on the exam day, with new cards spread over the days before it. After the date, FSRS takes over again. A subdeck uses its nearest parent’s exam unless it has its own.'});
  const el=modal(h('h2',{textContent:'Scheduler · '+nameOf(item)}),bar(h('label',{},'Scheduler ',mode)),bar(ewrap,h('label',{},'Exam date ',date)),info,
    bar(B('Save',()=>{if(mode.value==='exam'){if(!date.value||Date.parse(date.value+'T00:00:00')<=day0())return alert('Choose a date after today.');target.exam=date.value;if(ename.value.trim())target.examName=ename.value.trim();else delete target.examName}else{delete target.exam;delete target.examName}target.examAt=Date.now();save(target,1);el.remove();(after||decks)()},'go'),B('Cancel',()=>el.remove())));sync_()}
function examList(){const roots=live().filter(f=>f.exam&&daysLeft(f)>=1).sort((a,b)=>daysLeft(a)-daysLeft(b));
  const el=modal(h('h2',{textContent:'📅 Exams'}),roots.length?roots.map(r=>{const q=newQuota(r);return h('div',{className:'item'},h('b',{textContent:r.examName||nameOf(r)}),
    h('div',{textContent:(r.examName?nameOf(r)+' · ':'')+r.exam+' · '+daysLeft(r)+' days left'}),h('small',{textContent:q.total+' cards · '+q.R+' not started · '+q.left+' new left today'}),bar(B('Change',()=>{el.remove();examDialog(r)})))}):h('p',{textContent:'No exam dates set. Tap 📅 on a deck, PDF, video or paper.'}),bar(B('Close',()=>el.remove())))}

function driveError(status){if(status===401)token=null;return status===401?'Google sign-in expired. Tap Retry to sign in again.':status===403?'Google Drive refused the request (storage full or access denied). If it is full, use Settings > Storage cleanup.':'Google Drive error '+status}
const friendly=m=>/Failed to fetch|NetworkError|Network error/i.test(m)?'No internet connection, or the upload was interrupted.':m;
const retrySync=()=>sync(!!(token&&Date.now()<tokenEnds));

// Like Anki: sync when the app opens and when it goes to the background (best effort; the sign-in lasts about an hour)
document.addEventListener('visibilitychange',()=>{if(!db||!opt('autosync',1))return;const ok=token&&Date.now()<tokenEnds;if(document.visibilityState==='visible'?(ok||localStorage.getItem('signed')):ok)sync(true)});
addEventListener('online',()=>{if(db&&opt('autosync',1)&&localStorage.getItem('signed'))sync(true)});
addEventListener('pagehide',()=>{if(db&&opt('autosync',1)&&token&&Date.now()<tokenEnds)sync(true)});
setTimeout(()=>{if(db&&opt('autosync',1))sync(true)},2500);

// ---- Rich text (Anki style toolbar). Stored as light markup so cards, cloze, sync and search keep working:
// **bold** *italic* __underline__ ~~strike~~ ^sup^ ~sub~ `code` ==mark== {c:#hex|colour} {h:#hex|highlight} {abbr:text|title}
// [text](url) $maths$ ![](fileId) [audio:fileId] "- " "1. " "[center] " "---" and ``` code blocks
let activeRich,katexP;
document.addEventListener('focusin',e=>{if(e.target.classList?.contains('rt'))activeRich=e.target});
// writing shortcuts (as in Anki), for every card and paper box; the keys are set in Settings > Controls
const KEYMARKS={bold:'**',italic:'*',underline:'__',strike:'~~',highlight:'==',sup:'^',sub:'~',code:'`',math:'$'};
const combo=e=>{if(!(e.ctrlKey||e.metaKey||e.altKey)&&!/^F\d+$/.test(e.code))return null;return(e.ctrlKey||e.metaKey?'Ctrl+':'')+(e.altKey?'Alt+':'')+(e.shiftKey?'Shift+':'')+e.code};
function toggleMark(ta,m){let a=ta.selectionStart,b=ta.selectionEnd;const v=ta.value,l=m.length,one=m==='*'||m==='~';
  if(b-a>=2*l&&v.slice(a,a+l)===m&&v.slice(b-l,b)===m&&(!one||v[a+1]!==m)){a+=l;b-=l}
  // bold shares stars with italic (and strikethrough shares ~ with subscript): an odd run means the single one is on
  let n=0;while(one&&v[a-1-n]===m&&v[b+n]===m)n++;
  const on=one?n%2===1:v.slice(a-l,a)===m&&v.slice(b,b+l)===m,text=v.slice(a,b);
  if(on)ta.setRangeText(text,a-l,b+l,'select');else{ta.setRangeText(m+text+m,a,b,'end');ta.setSelectionRange(a+l,a+l+text.length)}
  ta.dispatchEvent(new Event('input',{bubbles:true}))}
document.addEventListener('keydown',e=>{const c=!e.defaultPrevented&&combo(e);if(!c)return;const hit=EDITKEYS.find(x=>bind(x[0])===c);if(!hit)return;
  const ta=e.target,id=hit[0].slice(2),inBox=ta.classList?.contains('rt'),paperBtn=!$('dialog[open]')&&$('main > .bar.top [title="Reading mode"], main > .bar.top [title="Edit"]');
  if(id==='preview'){const open=[...document.querySelectorAll('.pvbtn.go')].pop(),btn=inBox&&ta.nextElementSibling?.classList.contains('pvbtn')?ta.nextElementSibling:open||(($('.paper'))&&paperBtn);
    if(!btn)return;e.preventDefault();if(!e.repeat){btn.click();if(btn===open)open.previousElementSibling?.focus()}return}
  if(!inBox)return;e.preventDefault();if(e.repeat)return;
  if(KEYMARKS[id])return toggleMark(ta,KEYMARKS[id]);
  if(id==='cloze'||id==='same')return ta._cloze?.(id==='same');
  activeRich=ta;buildDock();const el=DOCKLIST.find(x=>x.id===id)?.el;if(el)(el.querySelector('input')||el).click()});
const MARKS=/\*\*|__|~~|==|`|\^|\*[^*\n]+\*|~[^~\n]+~|\{c:|\{h:|\{abbr:|!\[|\[audio:|\$[^$\n]+\$|\[[^\]]+\]\(http|^\s*(- |\d+\. |---|\[(left|center|right|justify)\])/m;
function stripMarks(t){return(t||'').replace(/ ?\[\]\(kl:[\w-]+\)/g,'').replace(/(?<!!)\[\[(?:[^\[\]|\n]+\|)?([^\[\]\n]+)\]\]/g,'$1').replace(/\\([.)#>+-])/g,'$1').replace(/!\[[^\]]*\]\([\w-]+\)|\[audio:[\w-]+\]/g,'').replace(/\{[ch]:#[0-9a-fA-F]{3,8}\|([^}]+)\}/g,'$1').replace(/\{abbr:([^|}]+)\|[^}]+\}/g,'$1').replace(/\{cl\|([^}]*)\}/g,'$1')
  .replace(/\[([^\]]+)\]\(https?:[^)]+\)/g,'$1').replace(/\*\*|__|~~|==|`|\^/g,'').replace(/^\s*(\[(left|center|right|justify)\] ?|- |\d+\. )/gm,'')}
function enhance(ta,withPreview=true){ta.classList.add('rt');if(!withPreview)return ta;
  const pv=h('div',{className:'pv full',hidden:true}),btn=h('button',{className:'pvbtn',type:'button',title:'Preview',ariaLabel:'Preview'},ico('eye',16));
  const toggle=()=>{const on=pv.hidden;pv.hidden=!on;ta.hidden=on;btn.classList.toggle('go',on);btn.title=on?'Edit':'Preview';btn.replaceChildren(ico(on?'pencil':'eye',16));
    if(on){document.activeElement?.blur?.();const v=ta.value;pv.replaceChildren(...(/\{\{[\s\S]+?\}\}/.test(v)?clozeNodes(v.replace(/\{\{(?!c\d+::)([\s\S]+?)\}\}/g,'{{c1::$1}}'),'1',true):richNodes(v.trim()?v:'Nothing to preview yet')))}};
  btn.onclick=toggle;pv.onclick=toggle;requestAnimationFrame(()=>{if(ta.isConnected)ta.after(btn,pv)});return ta}
const loadKatex=()=>katexP||=new Promise((ok,no)=>{document.head.append(h('link',{rel:'stylesheet',href:'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.css'}),h('script',{src:'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js',onload:ok,onerror:no}))});
function math(src){const el=h('span',{className:'math',textContent:'$'+src+'$'});loadKatex().then(()=>{el.innerHTML=katex.renderToString(src,{throwOnError:false,trust:false})}).catch(()=>{});return el}
const span=(tag,css)=>m=>{const e=h(tag,{},inline(m[1]));if(css)Object.assign(e.style,css);return e};
// [text](#heading) jumps to that heading, as on GitHub
const slug=t=>String(t).toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu,'').trim().replace(/\s/g,'-');
const toHeading=(a,id)=>{try{id=decodeURIComponent(id)}catch{}for(let el=a.parentElement;el;el=el.parentElement){const hit=[...el.querySelectorAll('.rh')].find(x=>slug(x.textContent)===id.toLowerCase());if(hit)return hit.scrollIntoView({behavior:'smooth',block:'start'})}toast('No heading with that name')};
const PATS=[[/\[([^\]]+)\]\(#([^)\s]*)\)/,m=>h('a',{className:'hl',href:'#',onclick:e=>{e.preventDefault();e.stopPropagation();toHeading(e.currentTarget,m[2])}},inline(m[1]))],[/\[\]\(kl:([\w-]+)\)/,m=>{const a=h('a',{className:'ksrc',href:'#',title:'Open where this is from',ariaLabel:'Open where this is from'},ico('link',15));a.dataset.link=m[1];return a}],[/\[\[([^\[\]|\n]+)(?:\|([^\[\]\n]+))?\]\]/,m=>{const a=h('a',{className:'wl',href:'#',textContent:m[2]||m[1]});a.dataset.note=m[1];return a}],[/\\([!-\/:-@[-`{-~])/,m=>m[1]],[/!\[([^\]]*)\]\(([\w-]+)\)/,m=>{const d=items.get(m[2])?.data;if(!d)return'🖼️';const el=h('img',{className:'rimg',src:d}),w=/\|(\d+)$/.exec(m[1]);el.dataset.id=m[2];if(w)el.style.width=w[1]+'%';return el}],[/\[audio:([\w-]+)\]/,m=>{const d=items.get(m[1])?.data;return d?h('audio',{controls:true,src:d}):'🔊'}],
  [/\$([^$\n]+)\$/,m=>math(m[1])],[/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/,m=>h('a',{href:m[2],target:'_blank',rel:'noopener',onclick:e=>e.stopPropagation()},inline(m[1]))],
  [/\{c:(#[0-9a-fA-F]{3,8})\|([^}]+)\}/,m=>{const e=h('span',{},inline(m[2]));e.style.color=m[1];return e}],[/\{h:(#[0-9a-fA-F]{3,8})\|([^}]+)\}/,m=>{const e=h('mark',{},inline(m[2]));e.style.background=m[1];return e}],
  [/\{abbr:([^|}]+)\|([^}]+)\}/,m=>h('abbr',{title:m[2]},inline(m[1]))],[/\{cl\|([^}]*)\}/,span('span')&&(m=>h('span',{className:'cloze'},inline(m[1])))],
  [/\*\*\*(?!\s)(.+?)\*\*\*/,m=>h('b',{},h('i',{},inline(m[1])))],[/\*\*(.+?)\*\*/,span('b')],[/__(.+?)__/,span('u')],[/~~(.+?)~~/,span('s')],[/==(.+?)==/,span('mark')],[/`([^`]+)`/,m=>h('code',{textContent:m[1]})],[/\^([^^\n]+)\^/,span('sup')],[/~([^~\n]+)~/,span('sub')],[/\*([^*\n]+)\*/,span('i')]];
function inline(t){const out=[];while(t){let best,at=1e9;for(const p of PATS){const m=p[0].exec(t);if(m&&m.index<at){best=[m,p[1]];at=m.index}}
  if(!best){out.push(t);break}if(at)out.push(t.slice(0,at));out.push(best[1](best[0]));t=t.slice(at+best[0][0].length)}return out}
function richNodes(text){const out=[];let code,list;
  const lines=String(text||'').split('\n'),cells=l=>l.trim().replace(/^\||\|$/g,'').split(/(?<!\\|\{cl)\|(?![^\[\]]*\]\])/).map(c=>c.trim().replace(/\\\|/g,'|'));
  for(let n=0;n<lines.length;n++){const l=lines[n];
    if(!code&&/^\s*\|.*\|\s*$/.test(l)&&/^\s*\|(\s*:?-+:?\s*\|)+\s*$/.test(lines[n+1]||'')){const head=cells(l),body=[];for(n+=2;n<lines.length&&/^\s*\|/.test(lines[n]);n++)body.push(cells(lines[n]));n--;list=null;
      out.push(h('div',{className:'tblwrap'},h('table',{},h('thead',{},h('tr',{},head.map(c=>h('th',{},inline(c))))),h('tbody',{},body.map(r=>h('tr',{},head.map((_,i)=>h('td',{},inline(r[i]||'')))))))));continue}
    if(l.trim()==='```'){if(code){out.push(h('pre',{},h('code',{textContent:code.join('\n')})));code=null}else code=[];list=null;continue}
    if(code){code.push(l);continue}
    if(/^\s*---+\s*$/.test(l)){out.push(h('hr'));list=null;continue}
    const ind=Math.floor(l.match(/^ */)[0].length/2);let body=l.slice(ind*2),align='';const am=body.match(/^\[(left|center|right|justify)\] ?/);if(am){align=am[1];body=body.slice(am[0].length)}
    const li=body.match(/^(- |\d+\. )(.*)/);
    if(li){const tag=li[1]==='- '?'ul':'ol';if(!list||list.tag!==tag||list.ind!==ind){list={tag,ind,el:h(tag,{className:'rl'})};list.el.style.marginLeft=ind*18+'px';out.push(list.el)}list.el.append(h('li',{},inline(li[2])));continue}
    list=null;const el=h('div',{},inline(body));if(!body)el.append(h('br'));el.style.marginLeft=ind*18+'px';if(align)el.style.textAlign=align;out.push(el)}
  if(code)out.push(h('pre',{},h('code',{textContent:code.join('\n')})));return out}
function clozeNodes(text,key,show){return richNodes(text.replace(/\{\{c(\d+)::([\s\S]*?)\}\}/g,(_,n,t)=>{const [word,...hint]=t.replace(/\s*\n\s*/g,' ').split('::');return n===key?'{cl|'+(show?word:'['+(hint.join('::')||'...')+']')+'}':word}))}
function edit(fn){const ta=activeRich;if(!ta||!ta.isConnected)return alert('Tap inside a text box first.');fn(ta,ta.selectionStart,ta.selectionEnd);ta.dispatchEvent(new Event('input',{bubbles:true}));ta.focus()}
const wrapSel=(l,r=l)=>()=>edit((ta,a,b)=>{const sel=ta.value.slice(a,b);ta.setRangeText(l+sel+r,a,b,'end');if(!sel)ta.setSelectionRange(a+l.length,a+l.length)});
const onLines=fn=>()=>edit((ta,a,b)=>{const v=ta.value,st=v.lastIndexOf('\n',a-1)+1;let en=v.indexOf('\n',b);if(en<0)en=v.length;ta.setRangeText(fn(v.slice(st,en).split('\n')).join('\n'),st,en,'select')});
const listOf=pre=>onLines(ls=>{const has=ls.every(l=>l.replace(/^ */,'').startsWith(pre==='- '?'- ':'1. ')||/^ *\d+\. /.test(l)&&pre!=='- ');const strip=l=>l.replace(/^( *)(- |\d+\. )/,'$1');return ls.map((l,i)=>has?strip(l):strip(l).replace(/^( *)/,'$1'+(pre==='- '?'- ':(i+1)+'. ')))});
const alignTo=x=>onLines(ls=>ls.map(l=>l.replace(/^( *)(\[(left|center|right|justify)\] ?)?/,'$1['+x+'] ')));
const insertAt=(ta,text)=>{ta.setRangeText(text,ta.selectionEnd,ta.selectionEnd,'end');ta.dispatchEvent(new Event('input',{bubbles:true}));ta.focus()};
// ---- Obsidian-style toolbar: ONE floating bar docked above the keyboard, shared by every text box.
// Cloze buttons appear in it only while a cloze text box is focused (clozeBar stores them on the box as _cz).
const dock=h('div',{className:'dock',hidden:true}),czBox=h('span',{className:'czbox'});let dockBuilt,dockTimer;
const hideDock=()=>{if(dock.classList.contains('inline')&&dock.closest('dialog')?.open)return;dock.hidden=true;dock.classList.remove('more');document.body.classList.remove('typing')};
const undoRedo=c=>{const ta=activeRich;if(!ta?.isConnected)return;ta.focus();stepHistory(ta,c==='redo')};
// our own undo for card and paper boxes: the browser's one is lost when a button or a dialog changes the text
const HIST=new WeakMap,textState=ta=>({v:ta.value,a:ta.selectionStart,b:ta.selectionEnd});
const histOf=ta=>{let x=HIST.get(ta);if(!x)HIST.set(ta,x={u:[],r:[],last:textState(ta),t:0,typing:false});return x};
function stepHistory(ta,again){const x=histOf(ta),from=again?x.r:x.u,to=again?x.u:x.r;if(!from.length)return;to.push(textState(ta));const s=from.pop();x.last=s;x.typing=false;ta.value=s.v;ta.setSelectionRange(s.a,s.b);ta.dispatchEvent(new Event('input',{bubbles:true}))}
const _srt=HTMLTextAreaElement.prototype.setRangeText;
HTMLTextAreaElement.prototype.setRangeText=function(t,a=this.selectionStart,b=this.selectionEnd,mode){const rich=this.classList.contains('rt');if(rich)histOf(this);
  _srt.call(this,t,a,b,mode||(rich?'end':'preserve'));if(rich)this.dispatchEvent(new Event('input',{bubbles:true}))};
document.addEventListener('focusin',e=>{if(e.target.classList?.contains('rt'))histOf(e.target)});
document.addEventListener('beforeinput',e=>{const ta=e.target;if(!ta.classList?.contains('rt'))return;if(/^history(Undo|Redo)$/.test(e.inputType)){e.preventDefault();return stepHistory(ta,e.inputType==='historyRedo')}histOf(ta)},true);
// every change is one step; letters typed in one go are grouped into words
document.addEventListener('input',e=>{const ta=e.target;if(!ta.classList?.contains('rt'))return;const x=histOf(ta);if(ta.value===x.last.v)return;
  const typing=/^(insertText|deleteContent)/.test(e.inputType||'')&&e.data!==' ',now=Date.now();
  if(!(typing&&x.typing&&now-x.t<1000)){x.u.push(x.last);if(x.u.length>200)x.u.shift()}x.r=[];x.last=textState(ta);x.typing=typing;x.t=now},true);
document.addEventListener('keydown',e=>{const ta=e.target,k=e.key.toLowerCase();if(!(e.ctrlKey||e.metaKey)||e.altKey||!ta.classList?.contains('rt')||(k!=='z'&&k!=='y'))return;e.preventDefault();stepHistory(ta,k==='y'||e.shiftKey)},true);
let DOCKLIST=[];
const DOCKICON={undo:'undo',redo:'redo',highlight:'highlighter',hcolor:'palette',attach:'paperclip',record:'mic',bullets:'list',checkbox:'checkbox',quote:'quote',indent:'indent',outdent:'outdent',link:'link',unlink:'unlink',left:'al',center:'ac',right:'ar',justify:'aj',help:'help'};
for(const [k,d] of Object.entries({undo:'M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3',redo:'M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h3',palette:'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2s0-2.5 2-2.500H18a3 3 0 0 0 3-3c0-5.500-4-10.500-9-10.500zM7.5 11h.01M10 7.5h.01M15 7.5h.01',
  mic:'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',checkbox:'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8 12l3 3 5-6',quote:'M10 7H6v6h4v0c0 2-1 3-3 4M18 7h-4v6h4c0 2-1 3-3 4',
  indent:'M4 5h16M11 10h9M11 14h9M4 19h16M4 9l3 3-3 3',outdent:'M4 5h16M11 10h9M11 14h9M4 19h16M7 9l-3 3 3 3',link:'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  unlink:'M9 17l-1 1a4 4 0 0 1-6-6l3-3M15 7l1-1a4 4 0 0 1 6 6l-3 3M8 3v3M3 8h3M16 21v-3M21 16h-3',al:'M4 6h16M4 10h10M4 14h16M4 18h10',ac:'M4 6h16M7 10h10M4 14h16M7 18h10',ar:'M4 6h16M10 10h10M4 14h16M10 18h10',aj:'M4 6h16M4 10h16M4 14h16M4 18h16',
  help:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zM12 11v5M12 8h.01'}))ICONS[k]??=d;
// the floating bar shows the buttons chosen in Settings > Editor, in the chosen order
function layoutDock(){const cfg=PG('dockCfg',{order:[],hidden:[]}),ids=DOCKLIST.map(x=>x.id),order=[...cfg.order.filter(i=>ids.includes(i)),...ids.filter(i=>!cfg.order.includes(i))];
  const shown=order.filter(i=>!cfg.hidden.includes(i)),main=new Set(cfg.order.length?shown.slice(0,7):['bold','italic','underline','highlight','bullets','numbers','attach']);
  dock.replaceChildren(czBox,...shown.map(i=>{const el=DOCKLIST.find(x=>x.id===i).el;el.classList.toggle('extra',!main.has(i));const d=DOCKLIST.find(x=>x.id===i),k=EDITKEYS.some(x=>x[0]==='x_'+i)&&bind('x_'+i);el.title=d.label+(k?' ('+keyLabel(k)+')':'');return el}),dockMore)}
const dockMore=h('button',{type:'button',className:'ic dmore',textContent:'⋯',title:'More tools',ariaLabel:'More tools',onclick:()=>{dock.classList.toggle('more');dock.closest('dialog')?.style.setProperty('--dockh',dock.offsetHeight+'px')}});
function buildDock(){if(dockBuilt)return;dockBuilt=1;let rec;
  const col=(label,title,make)=>{const i=h('input',{type:'color',value:'#e5484d',onchange:()=>edit((ta,a,b)=>{const sel=ta.value.slice(a,b);ta.setRangeText(make(i.value,sel),a,b,'end')})});return h('label',{className:'ic cbtn',title},label,i)};
  const typeIn=t=>()=>{const ta=activeRich;if(!ta?.isConnected)return;ta.focus();const b=ta.value.slice(0,ta.selectionStart);insertAt(ta,!b||/\s$/.test(b)?t:' '+t)};
  const defs=[['undo','Undo',I('↶','Undo',()=>undoRedo('undo'))],['redo','Redo',I('↷','Redo',()=>undoRedo('redo'))],['slash','Insert menu (/)',I('/','Insert menu',typeIn('/'))],['tag','Tag (#)',I('#','Tag',typeIn('#'))],
    ['bold','Bold',I('𝐁','Bold',wrapSel('**'))],['italic','Italic',I('𝘐','Italic',wrapSel('*'))],['underline','Underline',I('U̲','Underline',wrapSel('__'))],['highlight','Highlight',I('🖍️','Highlight',wrapSel('=='))],['color','Text colour',col('A','Text colour',(c,t)=>'{c:'+c+'|'+t+'}')],
    ['bullets','Bulleted list',I('•','Bulleted list',listOf('- '))],['numbers','Numbered list',I('1.','Numbered list',listOf('1. '))],
    ['checkbox','Checkbox',I('☑','Checkbox',onLines(ls=>ls.map(l=>/^\s*\[( |x)\]/.test(l)?l.replace(/^(\s*)\[( |x)\] ?/,'$1'):l.replace(/^(\s*)/,'$1[ ] '))))],['quote','Quote',I('❝','Quote',onLines(ls=>ls.map(l=>/^\s*> ?/.test(l)?l.replace(/^(\s*)> ?/,'$1'):l.replace(/^(\s*)/,'$1> '))))],['indent','Indent',I('⇥','Indent',()=>{const t=activeRich;t?._ind?t._ind(1):onLines(ls=>ls.map(l=>'  '+l))()})],['outdent','Outdent',I('⇤','Outdent',()=>{const t=activeRich;t?._ind?t._ind(-1):onLines(ls=>ls.map(l=>l.replace(/^ {1,2}/,'')))()})],
    ['link','Link',I('🔗','Link',()=>{const u=prompt('Link address (https://…)');if(u&&/^https?:\/\//.test(u))edit((ta,a,b)=>ta.setRangeText('['+(ta.value.slice(a,b)||u)+']('+u+')',a,b,'end'))})],
    ['attach','Attach picture or sound',I('📎','Attach picture or sound',()=>{const ta=activeRich;if(!ta)return alert('Tap inside a text box first.');pick('image/*,audio/*',async f=>{const put=data=>{const id=add({type:'file',name:f.name,data}).id;insertAt(ta,(f.type.startsWith('audio')?'[audio:'+id+']':'![]('+id+')'))};const data=await read(f);f.type.startsWith('image')?shotEditor(data,f.name,put):put(data)})})],
    ['strike','Strikethrough',I('S̶','Strikethrough',wrapSel('~~'))],['hcolor','Highlight colour',col('🎨','Highlight colour',(c,t)=>'{h:'+c+'|'+t+'}')],['code','Inline code',I('{}','Inline code',wrapSel('`'))],
    ['codeblock','Code block',I('</>','Code block',()=>edit((ta,a,b)=>ta.setRangeText('\n```\n'+ta.value.slice(a,b)+'\n```\n',a,b,'end')))],['sup','Superscript',I('x²','Superscript',wrapSel('^'))],['sub','Subscript',I('x₂','Subscript',wrapSel('~'))],['math','Maths (LaTeX)',I('ƒx','Maths (LaTeX)',wrapSel('$'))],
    ['line','Horizontal line',I('—','Horizontal line',()=>edit((ta,a,b)=>ta.setRangeText('\n---\n',a,b,'end')))],
    ['abbr','Abbreviation',I('abbr','Abbreviation',()=>{const t=prompt('Full meaning');if(t)edit((ta,a,b)=>ta.setRangeText('{abbr:'+(ta.value.slice(a,b)||'text')+'|'+t.replace(/[|}]/g,'')+'}',a,b,'end'))})],
    ['left','Align left',I('⬅','Align left',alignTo('left'))],['center','Align centre',I('↔','Align centre',alignTo('center'))],['right','Align right',I('➡','Align right',alignTo('right'))],['justify','Justify',I('☰','Justify',alignTo('justify'))],
    ['clear','Remove formatting',I('⌫','Remove formatting',()=>edit((ta,a,b)=>{const x=a===b?[0,ta.value.length]:[a,b];ta.setRangeText(stripMarks(ta.value.slice(...x)),x[0],x[1],'end')}))],
    ['unlink','Remove link',I('⛓️‍💥','Remove link',()=>edit((ta,a,b)=>{const x=a===b?[0,ta.value.length]:[a,b];ta.setRangeText(ta.value.slice(...x).replace(/\[([^\]]+)\]\(https?:[^)]+\)/g,'$1'),x[0],x[1],'end')}))],
    ['record','Record audio',I('🎙️','Record audio',async e=>{const ta=activeRich,btn=e.currentTarget;if(rec){rec.stop();return}if(!ta)return alert('Tap inside a text box first.');
      try{const mic=await navigator.mediaDevices.getUserMedia({audio:true}),chunks=[];rec=new MediaRecorder(mic);btn.replaceChildren(ico('stop',19));btn.classList.add('go');rec.ondataavailable=x=>chunks.push(x.data);
        rec.onstop=async()=>{mic.getTracks().forEach(t=>t.stop());btn.replaceChildren(ico('mic',19));btn.classList.remove('go');rec=null;const f=new File(chunks,'recording.webm',{type:'audio/webm'});insertAt(ta,'[audio:'+add({type:'file',name:f.name,data:await read(f)}).id+']')};rec.start()}catch{rec=null;alert('Microphone is not available or was not allowed.')}})],
    ['help','Formatting help',I('ⓘ','Formatting help',()=>{const m=modal(h('h2',{textContent:'Formatting'}),h('pre',{textContent:'**bold**  *italic*  __underline__  ~~strike~~\n^sup^  ~sub~  `code`  ==highlight==\n{c:#e5484d|colour}  {h:#ffd54a|highlight colour}\n{abbr:text|full title}   [text](https://link)\n$x^2$  maths (needs internet once)\n- list      1. numbered list\n  two spaces indent\n[center] [left] [right] [justify]\n---  line      ```  code block  ```\n![](id)  picture    [audio:id]  sound\n\nType / for the insert menu, #word for a tag.'}),B('Close',()=>m.remove()))})]];
  DOCKLIST=defs.map(([id,label,el])=>({id,label,el}));
  for(const {id,el} of DOCKLIST){const n=DOCKICON[id];if(!n)continue;el.matches('label')?el.firstChild.replaceWith(ico(n,19)):el.replaceChildren(ico(n,19))}
  layoutDock();dock.onpointerdown=e=>{if(!e.target.closest('input'))e.preventDefault()}}
document.addEventListener('focusin',e=>{const ta=e.target;clearTimeout(dockTimer);
  if(ta.classList?.contains('rt')){buildDock();czBox.replaceChildren(...(ta._cz||[]));const dlg=ta.closest('dialog');
    // with a mouse the bar sits above the fields of a dialog, so Save and Cancel stay last; on touch it stays by the keyboard
    if(dlg&&matchMedia('(hover:hover) and (pointer:fine)').matches){let a=dlg.querySelector('textarea.rt');while(a.parentElement!==dlg)a=a.parentElement;dock.classList.add('inline');if(dock.parentElement!==dlg||dock.nextSibling!==a)dlg.insertBefore(dock,a)}
    else{dock.classList.remove('inline');(dlg||document.body).append(dock)}dock.hidden=false;document.body.classList.add('typing');ta.closest('dialog')?.style.setProperty('--dockh',dock.offsetHeight+'px')}else if(!dock.contains(ta))hideDock()});
document.addEventListener('focusout',()=>{clearTimeout(dockTimer);dockTimer=setTimeout(()=>{const a=document.activeElement;if(!a?.classList?.contains('rt')&&!dock.contains(a))hideDock()},200)});
document.addEventListener('selectionchange',()=>{const a=document.activeElement;if(a?.classList?.contains('rt'))a.classList.toggle('picked',a.selectionStart!==a.selectionEnd)});
setInterval(()=>{if(!document.hidden&&!dock.hidden&&(!dock.isConnected||!(document.activeElement?.classList?.contains('rt')||dock.contains(document.activeElement))))hideDock()},1000);
const richBar=()=>null; // the toolbar is now the shared floating bar above; kept so older call sites still work

// ---- Resources and web pages
const posLabel=(src,v)=>src.type==='video'?clock(v):src.type==='web'?v+'%':src.type==='page'?'Note':'p. '+v;
const addTo=(f,o)=>add({...o,folder:f});

const importPdf=async(f,x)=>{const sv=add({type:'file',name:x.name,data:await read(x)});addTo(f,{type:'pdf',name:x.name,src:sv.id,marks:[],hl:[]});library(f)};
// one picker for every readable file; the type is worked out from the name
const addFile=f=>pick('.pdf,.html,.htm,application/pdf,text/html,'+OFFICE_ACCEPT,async x=>{const n=x.name.toLowerCase();
  if(n.endsWith('.pdf')||x.type==='application/pdf')return importPdf(f,x);
  if(/\.html?$/.test(n)||x.type==='text/html')return savePage(f,await x.text(),x.name.replace(/\.html?$/i,''));
  if(/\.(docx?|pptx?)$/.test(n))return importOffice(f,x);
  alert('"'+x.name+'" is not a PDF, web page, Word or PowerPoint file.')});
function addVideo(f){const u=prompt('YouTube link'),m=u?.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/);if(m)video(addTo(f,{type:'video',title:prompt('Title')||'Video',yt:m[1],notes:''}));else if(u)alert('That is not a YouTube video link.')}
function cleanDoc(doc){doc.querySelectorAll('script,noscript,iframe,object,embed,base,meta[http-equiv],link[rel~=preload],link[rel~=modulepreload]').forEach(n=>n.remove());
  doc.querySelectorAll('*').forEach(n=>[...n.attributes].forEach(a=>{if(/^on/i.test(a.name)||(/^(href|src|action|formaction|xlink:href)$/i.test(a.name)&&/^\s*javascript:/i.test(a.value)))n.removeAttribute(a.name)}));
  if(!doc.querySelector('meta[charset]'))doc.head.prepend(h('meta',{charset:'utf-8'}))}
async function savePage(f,html,name,extra={}){const url=(html.slice(0,2000).match(/\burl:\s*(https?:\/\/\S+)/)||[])[1]||'',doc=new DOMParser().parseFromString(html,'text/html');cleanDoc(doc);doc.querySelectorAll('link').forEach(l=>l.remove());
  const title=(doc.title||name||'Web page').trim().slice(0,120),file=new File(['<!doctype html>'+doc.documentElement.outerHTML],title+'.html',{type:'text/html'}),sv=add({type:'file',name:file.name,data:await read(file)});
  addTo(f,{type:'web',name:title,url,src:sv.id,marks:[],ann:[],last:0,...extra});quietImport||library(f)}
// web page reader: same tools as the PDF reader (cards sidebar, themes, zoom, contents, find, bookmarks, annotations)
async function webreader(p,focus){keepAwake();p.ann||=[];p.marks||=[];show(h('p',{textContent:'Opening…'}));let html;
  try{html=await(await fetch(await fileData(p.src)||Promise.reject(Error('The file has not reached this device yet. Open Settings and tap Sync now on both devices.')))).text()}catch(e){return show(tools(p),h('p',{textContent:'Could not open this page. '+e.message}))}
  const frame=h('iframe',{className:'webframe',sandbox:'allow-same-origin allow-popups allow-popups-to-escape-sandbox'}),box=h('div',{className:'reader'}),panel=h('div'),num=h('button',{onclick:()=>{const n=+prompt('Go to '+unit.toLowerCase()+' 1–'+total());if(n)goPage(n)}});
  let doc,win,zoom=p.zoom||1,sel,style;const unit=p.fmt==='pptx'?'Slide':'Page';const themes=['','sepia','night'];
  const pct=()=>{const e=doc.scrollingElement,m=e.scrollHeight-e.clientHeight;return m>0?Math.round(e.scrollTop/m*100):0},jump=n=>{const e=doc.scrollingElement;e.scrollTop=(e.scrollHeight-e.clientHeight)*Math.min(100,Math.max(0,n))/100};
  const showAnn=a=>{doc.querySelectorAll('mark[data-ann="jump"]').forEach(x=>x.replaceWith(...x.childNodes));let m=doc.querySelector('mark[data-ann="'+a.id+'"]');
    if(!m){markAll(doc.body,[{id:'jump',text:a.text}]);m=doc.querySelector('mark[data-ann="jump"]')}
    if(!m)return jump(a.p);m.scrollIntoView({block:'center'});const all=[...doc.querySelectorAll('mark[data-ann="'+m.dataset.ann+'"]')];
    all.forEach(x=>x.animate([{outline:'3px solid #e8a33d'},{outline:'3px solid #e8a33d',offset:.7},{outline:'3px solid transparent'}],2200));
    if(m.dataset.ann==='jump')setTimeout(()=>all.forEach(x=>x.isConnected&&x.replaceWith(...x.childNodes)),2400)};
  const skin=()=>{style.textContent='mark[data-ann]{background:#4cc38a88!important;color:inherit!important;cursor:pointer}mark[data-link]{background:none!important;color:inherit!important;border-bottom:2px solid #6ea8ff;cursor:pointer}body{padding-bottom:40vh}'+(p.fmt==='pptx'?'section.slide{margin:0 0 1em!important;padding:0!important;border:0!important}.sn,.notes>b,.notes>b+br{display:none!important}.notes{margin:.35em 0 0!important;padding:0 .4rem!important;border:0!important;font:.8rem/1.45 system-ui,sans-serif!important}':'')+(p.tight?'body{max-width:none!important;padding:.4rem .7rem 40vh!important}':'')+({night:'html{filter:invert(.9) hue-rotate(180deg);background:#fff}img,video,canvas{filter:invert(1) hue-rotate(180deg)}',sepia:'html{filter:sepia(.55)}'}[p.theme]||'');doc.documentElement.style.zoom=zoom;box.className='reader '+(p.theme||'');frame.style.filter='brightness('+(p.bright||100)/100+')'};
  const index=()=>{const nodes=[],w=doc.createTreeWalker(doc.body,NodeFilter.SHOW_TEXT);for(let n;n=w.nextNode();)if(!n.parentElement.closest('style,script'))nodes.push(n);let full='';const starts=nodes.map(n=>{const s=full.length;full+=n.data;return s});return{nodes,starts,full}};
  const anchor=(a,ix,key='ann')=>{const hits=[];for(let at=ix.full.indexOf(a.text);at>=0;at=ix.full.indexOf(a.text,at+1))hits.push(at);if(!hits.length)return;
    const st=hits.find(i=>!a.pre||ix.full.slice(Math.max(0,i-a.pre.length),i)===a.pre)??hits[0],en=st+a.text.length;
    ix.nodes.forEach((n,i)=>{const s=ix.starts[i],e=s+n.data.length;if(e<=st||s>=en)return;const r=doc.createRange();r.setStart(n,Math.max(0,st-s));r.setEnd(n,Math.min(n.data.length,en-s));const m=doc.createElement('mark');m.dataset[key]=a.id;r.surroundContents(m)})};
  const repaint=()=>{doc.querySelectorAll('mark[data-ann],mark[data-link]').forEach(m=>m.replaceWith(...m.childNodes));doc.body.normalize();p.ann.forEach(a=>a.id||=crypto.randomUUID());carded(p).forEach(a=>anchor(a,index()));linked(p).forEach(a=>anchor(a,index(),'link'))};
  const slides=()=>[...doc.querySelectorAll('section.slide')],vh=()=>Math.max(1,doc.documentElement.clientHeight);
  const total=()=>p.fmt==='pptx'&&slides().length?slides().length:Math.max(1,Math.ceil(doc.scrollingElement.scrollHeight/vh()));
  const pageNow=()=>{if(p.fmt==='pptx'&&slides().length){let n=1;slides().forEach((x,k)=>{if(x.getBoundingClientRect().top<=vh()/3)n=k+1});return n}return Math.min(total(),Math.floor(doc.scrollingElement.scrollTop/vh())+1)};
  const pageText=()=>pageNow()+' / '+total(),lbl=pc=>unit+' '+(Math.round(pc/100*(total()-1))+1);
  const goPage=n=>{n=Math.min(total(),Math.max(1,n));if(p.fmt==='pptx'&&slides().length)slides()[n-1].scrollIntoView();else doc.scrollingElement.scrollTop=(n-1)*vh()};
  const openSide=(pre,only)=>readPanel('cards',{pre,only,pop:true});
  const useShot=title=>{const take=data=>occlude({data,from:p,at:pct(),pic:'shot:'+Date.now(),front:nameOf(p)});menuDialog(title,[{icon:'paste',label:'Paste a screenshot',fn:pasteInto(d=>shotEditor(d,'Pasted picture',take))},{icon:'image',label:'Choose image',fn:()=>pickImage(take)}])};
  const occludeImg=async im=>{try{const src=im.tagName==='VIDEO'?im.poster:im.currentSrc||im.src;let data=src;if(!src.startsWith('data:')){const r=await fetch(src);if(!r.ok)throw 0;const blob=await r.blob();if(!blob.type.startsWith('image'))throw 0;data=await read(blob)}
    occlude({data,from:p,at:pct(),pic:'doc:'+src.length+':'+src.slice(-60),front:nameOf(p)})}catch{useShot('This picture could not be read')}};
  // the biggest picture now on screen
  const present=()=>{const list=slides().filter(x=>x.querySelector('.sl'));let at=0;list.forEach((x,k)=>{if(x.getBoundingClientRect().top<vh()/2)at=k});
    presentSlides(list,at,n=>list[n]?.scrollIntoView())};
  const occludeShown=()=>{const H=doc.documentElement.clientHeight,area=el=>{const r=el.getBoundingClientRect();return r.width>60?r.width*Math.max(0,Math.min(r.bottom,H)-Math.max(r.top,0)):0},
    best=[...doc.querySelectorAll('img,video[poster]')].map(el=>[area(el),el]).filter(x=>x[0]>2000).sort((x,y)=>y[0]-x[0])[0];best?occludeImg(best[1]):useShot('No picture on screen')};
  const markDlg=m=>{const inp=h('input',{value:m?m.note:'',placeholder:'Why are you bookmarking this? (optional)'}),at=m?m.p:pct();
    const d=modal(h('h3',{textContent:(m?'Rename bookmark':'Add bookmark')+' · '+lbl(at).toLowerCase()}),inp,bar(B('Save',()=>{const v=inp.value.trim();d.close();if(m)m.note=v||lbl(m.p);else p.marks.push({p:at,note:v||lbl(at)});save(p,1);if(panel.firstChild?.className==='rpanel')readPanel('marks')},'go'),B('Cancel',()=>d.close())));setTimeout(()=>inp.focus(),50);inp.onkeydown=e=>{if(e.key==='Enter')d.querySelector('.go').click()}};
  const outline=()=>p.fmt==='pptx'?slides().map((x,k)=>({t:'Slide '+(k+1)+((t=>t?' · '+t:'')(x.dataset.t||x.querySelector('h2')?.textContent.trim())),el:x,dep:0})):[...doc.querySelectorAll('h1,h2,h3')].map(x=>({t:x.textContent.trim().slice(0,80)||'(untitled)',el:x,dep:+x.tagName[1]-1}));
  const readPanel=(tab='notes',o={})=>{const body=h('div',{className:'rpbody'}),close=()=>panel.replaceChildren(),go=pc=>{if(typeof pc==='object')return showAnn(pc);close();jump(pc)};
    const tabs=h('div',{className:'rptabs'},...[['marks','BOOKMARKS'],['notes','ANNOTATIONS'],['cards','CARDS']].map(([k,l])=>h('button',{className:tab===k?'on':'',onclick:()=>readPanel(k,{pop:o.pop}),textContent:l})),I('x','Close',close));
    panel.replaceChildren(h('div',{className:'rpanel'+(o.pop?' pop':'')},tabs,body));
    if(o.pop||document.body.classList.contains('rfs')){let t0=null;const ds=[document];try{if(doc&&doc!==document&&doc.addEventListener&&doc.body)ds.push(doc)}catch{}const stop=()=>ds.forEach(d=>{d.removeEventListener('pointerdown',dn,true);d.removeEventListener('pointerup',up,true)}),
      dn=e=>{t0=e.isPrimary?{x:e.clientX,y:e.clientY,t:Date.now(),el:e.target}:null},
      up=e=>{const r=panel.firstChild;if(!r||!r.isConnected)return stop();const s=t0;t0=null;
        if(!s||!e.isPrimary||Math.hypot(e.clientX-s.x,e.clientY-s.y)>10||Date.now()-s.t>600)return;
        if(r.contains(s.el)||s.el.closest?.('#rfsbar,.top,dialog,#tray,#updbar,.actbar'))return;stop();close()};
      setTimeout(()=>ds.forEach(d=>{d.addEventListener('pointerdown',dn,true);d.addEventListener('pointerup',up,true)}),0)}
    if(tab==='cards'){body.className='rpbody cards';body.append(side(p,pct,go,o.pre,repaint,o.only,null,[doc]))}
    else if(tab==='marks'){const qs=[...p.marks].sort((a,b)=>a.p-b.p);
      body.replaceChildren(h('button',{className:'rpadd',onclick:()=>markDlg()},ico('bookmark',18),h('span',{textContent:'Add bookmark for '+lbl(pct()).toLowerCase()})),...(qs.length?qs.map(m=>h('div',{className:'rprow'},h('button',{className:'rpmain',onclick:()=>go(m.p)},h('span',{textContent:m.note||lbl(m.p)}),h('small',{textContent:lbl(m.p)})),
        I('dots','More',()=>menuDialog('',[{icon:'pencil',label:'Rename',fn:()=>markDlg(m)},{icon:'trash',label:'Remove',fn:()=>{p.marks.splice(p.marks.indexOf(m),1);save(p,1);readPanel('marks')}}])))):[h('p',{className:'rpempty',textContent:'No bookmarks yet. Name each one so you remember why you saved it.'})]));
      const rows=outline();if(rows.length)body.append(h('h4',{className:'rph',textContent:'Contents'}),...rows.map(r=>{const b=h('button',{className:'rprow',onclick:()=>{close();r.el.scrollIntoView()}},h('span',{textContent:r.t}));b.style.paddingLeft=14+r.dep*16+'px';return b}))}
    else{const qs=[...p.ann].sort((a,b)=>a.p-b.p),nc=a=>live('card').filter(c=>c.ref===p.id&&c.mark===a.id).length;body.replaceChildren(...(qs.length?qs.map(a=>h('div',{className:'rpquote'},h('button',{className:'rpmain',onclick:()=>go(a.p)},h('span',{textContent:a.text}),a.note&&h('em',{textContent:'My note'}),a.note&&h('span',{className:'rpnote',textContent:a.note}),h('small',{textContent:lbl(a.p)+(nc(a)?' · '+nc(a)+' card'+(nc(a)>1?'s':''):'')})),
        I('dots','More',()=>menuDialog('',[{icon:'pencil',label:a.note?'Edit note':'Add note',fn:()=>askText('Note',a.note||'',v=>{a.note=v;save(p,1);repaint();readPanel('notes')})},{icon:'cards',label:'Make a card',fn:()=>readPanel('cards',{pre:a,only:a.id})},{icon:'trash',label:'Delete annotation',fn:()=>{p.ann.splice(p.ann.indexOf(a),1);save(p,1);repaint();readPanel('notes')}}])))):[h('p',{className:'rpempty',textContent:'Select text and tap Card. Shaded text already has a card.'})]))}};
  const act=fn=>()=>{const x=makeSel();doc.getSelection().removeAllRanges();selbar.hidden=true;if(x)fn(x)};
  const sbi=(icon,label,fn)=>h('button',{className:'sbi',onclick:fn},ico(icon,20),h('span',{textContent:label}));
  const had=hadBtn(()=>{const ids=had.ids;doc.getSelection().removeAllRanges();selbar.hidden=true;openSide(null,ids)});
  const selbar=h('div',{className:'bar selbar readera',hidden:true,onpointerdown:e=>e.preventDefault()},sbi('copy','Copy',act(x=>navigator.clipboard.writeText(x.raw||x.text).catch(()=>alert('Copy was blocked by the browser.')))),
    Object.assign(sbi('cards','Card',act(openSide)),{className:'sbi tocard'}),
    Object.assign(sbi('pencil','Cloze',()=>{const g=doc.getSelection(),r=g.rangeCount&&wholeWords(g.getRangeAt(0)).range,x=makeSel(),parts=r&&around(blockOf(r),r);g.removeAllRanges();selbar.hidden=true;if(x)instantCloze(p,x,parts,repaint)}),{className:'sbi toblank'}),
    Object.assign(sbi('link','Note',act(x=>linkNote(p,x,repaint))),{className:'sbi tonote'}),had);
  let pt;const picked=()=>{clearTimeout(pt);pt=setTimeout(()=>{const g=doc?.getSelection();selbar.hidden=!(g&&g.rangeCount&&!g.isCollapsed&&g.toString().trim());if(selbar.hidden)return;keyHint(selbar.querySelector('.tocard'));keyHint(selbar.querySelector('.toblank'),false,'quick');
    const r=g.getRangeAt(0),hit=new Set([...doc.querySelectorAll('mark[data-ann]')].filter(m=>touches(r,m)).map(m=>m.dataset.ann));hadShow(had,p,carded(p).map(a=>a.id).filter(id=>hit.has(id)))},80)},
    makeSel=()=>{const g=doc.getSelection();if(!g.rangeCount||g.isCollapsed)return null;const raw=g.toString().trim(),r=wholeWords(g.getRangeAt(0)).range,text=r.toString().trim();if(!raw)return null;
      const ix=index(),i=ix.nodes.indexOf(r.startContainer),off=i>=0?ix.starts[i]+r.startOffset:0;return{p:pct(),text,raw,pre:ix.full.slice(Math.max(0,off-24),off)}};
  const wset=()=>{const close=()=>panel.replaceChildren(),zl=h('b'),upd=()=>zl.textContent=Math.round(zoom*100)+'%';upd();
    const mode=h('select',{onchange:()=>{p.theme=mode.value;save(p);skin()}},...[['','Day'],['sepia','Sepia'],['night','Night']].map(([v,l])=>h('option',{value:v,textContent:l})));mode.value=p.theme||'';
    const step=(sym,d)=>h('button',{className:'rsstep',textContent:sym,onclick:()=>{zoom=Math.min(3,Math.max(.5,zoom+d));p.zoom=zoom;save(p);skin();upd()}});
    panel.replaceChildren(h('div',{className:'rsback',onclick:close}),h('div',{className:'rset'},h('b',{className:'rsh',textContent:'READING SETTINGS'}),h('div',{className:'rsrow'},h('span',{textContent:'Color mode'}),mode),h('div',{className:'rsrow'},h('span',{textContent:'Text size'}),h('span',{className:'rsstepper'},step('−',-.1),zl,step('+',.1))),h('div',{className:'rsrow'},h('span',{textContent:'Brightness'}),h('input',{type:'range',min:40,max:100,value:p.bright||100,oninput:e=>{p.bright=+e.target.value;frame.style.filter='brightness('+p.bright/100+')'},onchange:()=>save(p)})),h('div',{className:'rsrow'},h('span',{textContent:'Page margins'}),h('input',{type:'checkbox',className:'sw',checked:!p.tight,onchange:e=>{p.tight=!e.target.checked;save(p);skin()}})),h('div',{className:'rsrow'},h('span',{textContent:'Keep screen on'}),h('input',{type:'checkbox',className:'sw',checked:PG('keepOn',false),onchange:e=>setAwake(e.target.checked)})),h('button',{className:'rsdone',textContent:'Close',onclick:close})))};
  const head=tools(p,[num,I('panel','Annotations, cards and bookmarks',()=>readPanel('notes')),I('bookmark','Add bookmark',()=>markDlg()),I('sliders','Reading settings',wset)],()=>[
    {icon:'search',short:'Find',label:'Find in page',fn:()=>{const q=prompt('Find in page');if(q&&!win.find(q))alert('Not found')}},
    {short:'Read aloud',icon:'volume',label:'Read aloud',fn:()=>{if(speechSynthesis.speaking)return speechSynthesis.cancel();const t=doc.getSelection().toString()||doc.body.innerText.slice(Math.floor(doc.body.innerText.length*pct()/100),Math.floor(doc.body.innerText.length*pct()/100)+4000);speechSynthesis.speak(new SpeechSynthesisUtterance(t))}},
    p.fmt==='pptx'&&doc?.querySelector('section.slide .sl')&&{icon:'slides',label:'Present',fn:()=>present()},
    {icon:'occlude',label:'Image occlusion',fn:()=>occludeShown()},
    p.url&&{q:0,icon:'external',label:'Open the original page',fn:()=>window.open(p.url,'_blank','noopener')}]);
  const split=h('div',{className:'split fill'},h('div',{className:'webwrap'},frame));box.append(head,panel,selbar,split);show(box);
  frame.onload=()=>{doc=frame.contentDocument;win=frame.contentWindow;style=doc.createElement('style');doc.head.append(style);skin();repaint();
    doc.addEventListener('keydown',e=>{if(e.code)hasKeys();cardKeys(e)});doc.addEventListener('selectionchange',picked);doc.addEventListener('scroll',()=>{const n=pct();num.textContent=pageText();if(p.last!==n){p.last=n;save(p)}},{passive:true});
    fsTap(doc);doc.addEventListener('click',e=>{const nl=e.target.closest?.('mark[data-link]');if(nl){e.preventDefault();return peekLink(p,nl.dataset.link,repaint)}const m=e.target.closest?.('mark[data-ann]');if(m){e.preventDefault();const a=p.ann.find(x=>x.id===m.dataset.ann);if(a)return openSide(null,a.id)}
      const im=e.target.closest?.('img,video[poster]');if(im&&im.getBoundingClientRect().width>60&&!panel.firstChild){e.preventDefault();return menuDialog('',[{icon:'occlude',label:'Image occlusion',fn:()=>occludeImg(im)}])}
      const l=e.target.closest?.('a[href]');if(l){e.preventDefault();const href=l.getAttribute('href')||'';if(href.startsWith('#'))doc.getElementById(href.slice(1))?.scrollIntoView();else if(/^https?:/.test(l.href))window.open(l.href,'_blank','noopener')}});
    setTimeout(()=>{jump(focus?.at??p.last??0);if(focus?.find){const s_=focus.slide!=null?slides()[focus.slide]:null;s_?.scrollIntoView();findBar(box,focus.find,{roots:()=>[doc.body],list:async q=>rangesIn(doc.body,q),first:l=>s_?l.findIndex(r=>s_.contains(r.startContainer)):0,show:async r=>r})}if(focus?.sec!=null)doc.querySelectorAll('h1,h2,h3')[focus.sec]?.scrollIntoView();if(focus?.link)doc.querySelector('mark[data-link="'+focus.link+'"]')?.scrollIntoView({block:'center'});if(focus?.quote&&!focus.find){let m=focus.mark&&doc.querySelector('mark[data-ann="'+focus.mark+'"]');if(!m){markAll(doc.body,[{id:'jump',text:focus.quote}]);m=doc.querySelector('mark[data-ann="jump"]')}
      if(m){m.scrollIntoView({block:'center'});doc.querySelectorAll('mark[data-ann="'+m.dataset.ann+'"]').forEach(x=>x.animate([{background:'#e8a33d'},{background:'#e8a33d',offset:.6},{}],2200))}}num.textContent=pageText()},80)};
  frame.srcdoc=html.replace(/<head[^>]*>/i,m=>m+'<meta http-equiv="Content-Security-Policy" content="script-src \'none\'">')}


// ---- Storage cleanup: files nothing uses on this device, and old copies on Google Drive
// Drive keeps every uploaded sync file forever, so deleted PDFs/pictures still take space there.
// A Drive file is only removed when EVERY item in it has a newer version in another file,
// so the newest copy of everything always stays.
const mb=n=>(n/1048576).toFixed(1)+' MB',bytesOf=f=>Math.round(sizeOf(f)*.75);
function unusedFiles(){const text=live().filter(i=>i.type!=='file').map(i=>JSON.stringify(i)).join('\n');
  return live('file').filter(f=>(f.data||f.off)&&Date.now()-f.rev>6e5&&!(f.page&&items.get(f.page)&&!items.get(f.page).deleted)&&!text.includes(f.id))}
function cleanupSettings(){return h('section',{className:'scard'},h('b',{className:'stitle',textContent:'Storage cleanup'}),h('small',{textContent:'First delete files nothing uses, then free the old copies on Drive.'}),
  bar(B('Find unused files',unusedDialog),B('Free Drive space',driveCleanup,'go')))}
function unusedDialog(){const list=unusedFiles().sort((a,b)=>bytesOf(b)-bytesOf(a));
  if(!list.length)return alert('No unused files found. Every picture, sound and file is used by a paper, card, PDF or page.');
  const keep=new Set(list.map(f=>f.id)),sum=h('b'),upd=()=>sum.textContent=keep.size+' selected · '+mb(list.filter(f=>keep.has(f.id)).reduce((a,f)=>a+bytesOf(f),0));
  const el=modal(h('h2',{textContent:'Unused files'}),h('small',{textContent:'Nothing uses these. Untick anything you want to keep.'}),
    list.map(f=>h('label',{className:'opt'},h('input',{type:'checkbox',checked:true,onchange:e=>{e.target.checked?keep.add(f.id):keep.delete(f.id);upd()}}),h('span',{textContent:f.name+' · '+(f.off?'document':f.data.slice(5,f.data.indexOf(';'))||'file')+' · '+mb(bytesOf(f))}))),sum,
    bar(B('Delete selected',()=>{if(!keep.size||!confirm('Delete '+keep.size+' unused files from this device?'))return;list.filter(f=>keep.has(f.id)).forEach(f=>drop(f));el.remove();
      alert('Deleted. Now tap "Free Drive space" to remove their old copies from Google Drive.')},'go'),B('Cancel',()=>el.remove())));upd()}
async function driveCleanup(){if(!localStorage.getItem('cid'))return alert('Set up Google Drive sync first (see above).');if(syncing)return alert('A sync is running. Try again in a moment.');
  const t=task('Checking Google Drive');
  try{if(!(token&&Date.now()<tokenEnds))await signIn();
    const before=localStorage.getItem('syncedAt');t.set(5,'Syncing first…');await sync(true);
    if(localStorage.getItem('syncedAt')===before)throw Error('Sync did not finish, so nothing was removed. Try again.');
    syncing=true;let page='',files=[];
    do{const r=await(await api(DRIVE+'?spaces=appDataFolder&pageSize=1000&fields=nextPageToken,files(id,name,size)&pageToken='+page)).json();files.push(...r.files);page=r.nextPageToken||''}while(page);
    files=files.filter(f=>f.name.startsWith('leafline-'));
    const index=await meta('driveIndex')||{},ids=new Set(files.map(f=>f.id));Object.keys(index).forEach(k=>{if(!ids.has(k))delete index[k]});
    const todo=files.filter(f=>!index[f.id]);
    for(let i=0;i<todo.length;i++){t.set(10+i/todo.length*80,'Reading Drive file '+(i+1)+' of '+todo.length);
      try{index[todo[i].id]=(await download(todo[i].id)).items.map(x=>[x.id,x.rev])}catch(e){if(/sign-in expired/.test(e.message))throw e}}
    await meta('driveIndex',index);
    const latest={};Object.values(index).forEach(v=>v.forEach(([id,rev])=>latest[id]=Math.max(latest[id]||0,rev)));
    const old=files.filter(f=>index[f.id]&&index[f.id].every(([id,rev])=>rev<latest[id])),size=l=>l.reduce((a,f)=>a+(+f.size||0),0);
    t.done('Checked');
    if(!old.length)return alert('Kintsu uses '+mb(size(files))+' on Google Drive. There is nothing old to remove.');
    if(!confirm('Remove '+old.length+' outdated files from Google Drive and free about '+mb(size(old))+'?\n\nOnly old copies go: files you deleted and older versions. Everything you have now stays on Drive and on this device.'))return;
    const d=task('Cleaning Google Drive'),seen=new Set(await meta('seen')||[]);let n=0,freed=0;
    try{for(const f of old){const r=await fetch(DRIVE+'/'+f.id,{method:'DELETE',headers:{Authorization:'Bearer '+token}});if(!r.ok&&r.status!==404)throw Error(driveError(r.status));
        delete index[f.id];seen.delete(f.id);n++;freed+=+f.size||0;d.set(n/old.length*100,'Removed '+n+' of '+old.length)}
      d.done('Freed '+mb(freed))}catch(e){d.fail(friendly(e.message))}
    await meta('driveIndex',index);await meta('seen',[...seen]);
  }catch(e){t.fail(friendly(e.message))}finally{syncing=false}}

// ---- Keyboard: keep the place you are typing in view above the on-screen keyboard
(()=>{const vv=window.visualViewport,root=document.documentElement;let timer;
  const fit=()=>{if(!vv)return;const kb=vv.scale>1.05?0:Math.round(innerHeight-vv.height-vv.offsetTop),b=document.body;b.classList.toggle('kb',kb>80);
    if(kb>80){b.style.height=vv.height+'px';b.style.transform='translateY('+vv.offsetTop+'px)';root.style.setProperty('--vh',vv.height+'px');root.style.setProperty('--vt',vv.offsetTop+'px');root.style.setProperty('--kbh',kb+'px')}
    else{b.style.height=b.style.transform='';root.style.removeProperty('--vh');root.style.removeProperty('--vt');root.style.removeProperty('--kbh')}};
  const scroller=el=>{for(let p=el.parentElement;p;p=p.parentElement){if(p.tagName==='DIALOG')return p;if(/auto|scroll/.test(getComputedStyle(p).overflowY)&&p.scrollHeight>p.clientHeight+1)return p}return document.scrollingElement};
  // where the cursor is on screen: copy the text before it into a hidden mirror box and measure
  const caret=ta=>{const cs=getComputedStyle(ta),m=document.createElement('div'),s=document.createElement('span'),q=ta.getBoundingClientRect();
    ['boxSizing','width','fontFamily','fontSize','fontWeight','fontStyle','letterSpacing','lineHeight','wordSpacing','textIndent','tabSize','paddingTop','paddingRight','paddingBottom','paddingLeft','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth'].forEach(k=>m.style[k]=cs[k]);
    Object.assign(m.style,{position:'fixed',left:'-9999px',top:'0',visibility:'hidden',whiteSpace:'pre-wrap',overflowWrap:'break-word',height:'auto'});
    m.textContent=ta.value.slice(0,ta.selectionEnd);s.textContent='\u200b';m.append(s);document.body.append(m);
    const r={y:q.top+s.offsetTop-ta.scrollTop,lh:parseFloat(cs.lineHeight)||s.offsetHeight||20};m.remove();return r};
  const reveal=()=>{const el=document.activeElement;if(!el?.matches?.('textarea,input:not([type=checkbox]):not([type=radio]):not([type=color]):not([type=file]):not([type=range])'))return;
    const low=(vv?vv.offsetTop+vv.height:innerHeight)-(document.body.classList.contains('typing')?84:40);let y,lh;if(el.tagName==='TEXTAREA')({y,lh}=caret(el));else{const q=el.getBoundingClientRect();y=q.top;lh=q.height}
    const sc=scroller(el),top=Math.max(sc===document.scrollingElement?0:sc.getBoundingClientRect().top,vv?.offsetTop||0)+8;
    if(y+lh>low)sc.scrollTop+=y+lh-low;else if(y<top)sc.scrollTop-=top-y};
  const later=ms=>{clearTimeout(timer);timer=setTimeout(()=>{fit();reveal()},ms)};
  vv?.addEventListener('resize',()=>{fit();later(120);setTimeout(reveal,400)});vv?.addEventListener('scroll',fit);
  document.addEventListener('focusin',()=>{later(150);setTimeout(reveal,450)});
  document.addEventListener('input',()=>requestAnimationFrame(reveal));
  document.addEventListener('selectionchange',()=>{if(document.activeElement?.tagName==='TEXTAREA')later(60)});fit()})();

// ================= v30 =================
// ---- small helpers: saved preferences, icons
const PG=(k,d)=>{try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch{return d}},PS=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
Object.assign(ICONS,{eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',tag:'M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01',
  palette:'M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.3-.5-.8-.5-1.2 0-1.1.9-2 2-2h2.3A3.7 3.7 0 0 0 21 11c0-4.4-4-8-9-8zM7.5 11h.01M10 7.5h.01M14.5 7.5h.01',
  cloud:'M7 18a4 4 0 0 1-.6-7.96A6 6 0 0 1 18 9a4.5 4.5 0 0 1 0 9z',keyboard:'M3 7h18a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM6 11h.01M10 11h.01M14 11h.01M18 11h.01M7 14h10',
  download:'M12 4v11M7 11l5 5 5-5M5 20h14',chart:'M4 20V10M10 20V4M16 20v-8M22 20H2',chevron:'M9 6l6 6-6 6',up:'M12 19V5M6 11l6-6 6 6',down:'M12 5v14M18 13l-6 6-6-6',bolt:'M13 3L5 14h6l-1 7 8-11h-6z',
  x:'M6 6l12 12M18 6L6 18',check:'M5 13l4 4L19 7'});
// ---- tags: #words typed in a paper, plus tags set from the ⋯ menu
const tagsOf=i=>{const t=new Set((i.tags||[]).map(x=>x.toLowerCase()));if(i.type==='page')for(const b of i.blocks)for(const m of b.t.matchAll(/(?:^|\s)#([A-Za-z][\w-]*)/g))t.add(m[1].toLowerCase());return t};
const allTags=()=>{const n=new Map;live().filter(i=>['folder','page','pdf','video','web','card'].includes(i.type)).forEach(i=>tagsOf(i).forEach(t=>n.set(t,(n.get(t)||0)+1)));return[...n].sort((a,b)=>b[1]-a[1])};

// ---- quick switcher (Ctrl/Cmd+K, or the search button)
function pushRecent(i){if(i.type==='stat')return;PS('recent',[i.id,...PG('recent',[]).filter(x=>x!==i.id)].slice(0,30));drawNav()}
// ---- search: names and everything inside them (papers, cards, video notes, PDF pages, documents and slides)
let textDb;const webText=new Map;
const textStore=async mode=>{textDb||=await new Promise((ok,no)=>{const o=indexedDB.open('kintsu-text',1);o.onupgradeneeded=()=>o.result.createObjectStore('pdf');o.onsuccess=()=>ok(o.result);o.onerror=()=>no(o.error)});return textDb.transaction('pdf',mode).objectStore('pdf')};
// the words of each PDF page are read once on this device and remembered (not synced)
async function pdfText(src){const had=await req((await textStore('readonly')).get(src)).catch(()=>null);if(had)return had;
  const data=await fileData(src);if(!data)return null;pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const doc=await pdfjsLib.getDocument({data:await(await fetch(data)).arrayBuffer(),isEvalSupported:false}).promise,out=[];
  try{for(let n=1;n<=doc.numPages;n++)out.push((await(await doc.getPage(n)).getTextContent()).items.map(i=>i.str+(i.hasEOL?' ':'')).join(''))}finally{doc.destroy()}
  (await textStore('readwrite')).put(out,src);return out}
async function docText(it){if(webText.has(it.src))return webText.get(it.src);const data=await fileData(it.src);if(!data)return null;
  const doc=new DOMParser().parseFromString(await(await fetch(data)).text(),'text/html');doc.querySelectorAll('style,script').forEach(x=>x.remove());doc.querySelectorAll('p,div,li,td,h1,h2,h3,br,span.sn').forEach(x=>x.after(' '));
  const slides=[...doc.querySelectorAll('section.slide')],out=slides.length?slides.map((x,i)=>({where:'Slide '+(i+1),slide:i,text:x.textContent.replace(/^\s*Slide \d+/,'')})):[{where:'',text:doc.body.textContent}];
  webText.set(it.src,out);return out}
const tidy=t=>String(t||'').replace(/\s+/g,' ').trim();
// the pieces of text that are already in memory
function localText(i){
  if(i.type==='page')return[{where:'',text:stripMarks(i.md??(i.blocks||[]).map(b=>b.t).join('\n')).replace(/[#*_>`]|\[\[|\]\]|- \[[ x]\]/g,'')}];
  if(i.type==='card')return[{where:'',text:plain(i)+' · '+stripMarks(i.back||'')+' '+stripMarks(i.extra||'')}];
  if(i.type==='video')return String(i.notes||'').split('\n').map(line=>{const m=/^\[(?:(\d+):)?(\d+):(\d\d)\]\s*(.*)/.exec(line);return m?{where:m[0].slice(1,m[0].indexOf(']')),at:(+m[1]||0)*3600+ +m[2]*60+ +m[3],text:stripMarks(m[4])}:{where:'',text:stripMarks(line)}});
  return[]}
// the exact phrase, or else every word somewhere in the same piece
function matchText(text,q){const low=text.toLowerCase(),words=q.split(' ');let at=low.indexOf(q),word=q;
  if(at<0){if(words.length<2||!words.every(w=>low.includes(w)))return null;word=words[0];at=low.indexOf(word)}
  const a=Math.max(0,at-30),b=at+word.length;return[(a?'…':'')+text.slice(a,at),text.slice(at,b),text.slice(b,b+60),word]}
// after opening a result, a small bar keeps the search: the highlight follows what is typed and goes when it is erased
const FIND_CSS='::highlight(find){background-color:#ffd54a;color:#000}::highlight(findnow){background-color:#ff9f1a;color:#000}.textLayer ::highlight(find){background-color:rgba(255,200,0,.4);color:transparent}.textLayer ::highlight(findnow){background-color:rgba(255,120,0,.55);color:transparent}';
// every place the words appear under root; PDFs split words and lines freely, so there spaces are ignored (loose)
function rangesIn(root,q,loose){const d=root.ownerDocument,w=d.createTreeWalker(root,NodeFilter.SHOW_TEXT),at=[],out=[];let full='';
  for(let n;n=w.nextNode();){if(n.parentElement.closest('style,script'))continue;for(let i=0;i<n.data.length;i++){let c=n.data[i];if(/\s/.test(c)){if(loose||full.endsWith(' '))continue;c=' '}full+=c.toLowerCase()[0];at.push([n,i])}}
  const want=loose?q.replace(/\s+/g,''):q;for(let k=full.indexOf(want);want&&k>=0;k=full.indexOf(want,k+want.length)){const r=d.createRange(),end=at[k+want.length-1];r.setStart(...at[k]);r.setEnd(end[0],end[1]+1);out.push(r)}return out}
function findBar(host,word,src){const used=new Set;let list=[],idx=-1,run=0,now=null;
  const count=h('small'),input=h('input',{type:'search',value:word,ariaLabel:'Find'}),query=()=>input.value.replace(/\s+/g,' ').trim().toLowerCase();
  const clear=()=>used.forEach(w=>{w.CSS?.highlights?.delete('find');w.CSS?.highlights?.delete('findnow')});
  const paint=()=>{clear();const q=query();if(!q||!bar_.isConnected)return;const byWin=new Map;
    for(const root of src.roots()){const d=root.ownerDocument,w=d.defaultView;if(!w.CSS?.highlights)continue;if(!d.getElementById('findhl'))d.head.append(Object.assign(d.createElement('style'),{id:'findhl',textContent:FIND_CSS}));
      (byWin.get(w)||byWin.set(w,[]).get(w)).push(...rangesIn(root,q,src.loose))}
    byWin.forEach((ranges,w)=>{used.add(w);w.CSS.highlights.set('find',new w.Highlight(...ranges));if(now?.startContainer.isConnected&&now.startContainer.ownerDocument.defaultView===w){const top=new w.Highlight(now);top.priority=1;w.CSS.highlights.set('findnow',top)}})};
  const step=async to=>{if(!list.length)return;idx=(to+list.length)%list.length;const me=run,r=await src.show(list[idx],query());if(me!==run)return;now=r;count.textContent=(idx+1)+' / '+list.length;r?.startContainer.parentElement.scrollIntoView({block:'center',inline:'nearest'});paint()};
  const update=async jump=>{const me=++run,q=query();now=null;idx=-1;list=[];count.textContent='';paint();if(!q)return;const got=await src.list(q);if(me!==run)return;list=got;count.textContent=list.length?String(list.length):'0';paint();if(jump)step(Math.max(0,src.first?.(list)??0))};
  const bar_=h('div',{className:'findbar'},input,count,I('arrow-left','Previous',()=>step((idx<0?0:idx)-1)),I('arrow-right','Next',()=>step(idx+1)),I('x','Close search',()=>{run++;clear();bar_.remove()}));
  input.oninput=()=>update();input.onkeydown=e=>{if(e.key==='Enter')step(idx+(e.shiftKey?-1:1));else if(e.key==='Escape'){run++;clear();bar_.remove()}};
  host.append(bar_);bar_.repaint=paint;update(true);return bar_}
function quickSwitch(){const input=h('input',{type:'search',placeholder:'Search everything'}),res=h('div',{className:'qs'}),status=h('small',{className:'qstat'});let sel=0,shown=[],run=0,wait;
  const pool=()=>live().filter(i=>['folder','page','pdf','video','web','card'].includes(i.type)&&!(i.type==='folder'&&i.of));
  const go=x=>{el.remove();const i=x.i,word=x.hit?.[3];
    if(x.page){i.last=x.page;pushRecent(i);return reader(i,{at:x.page,find:word})}
    if(i.type==='video'&&x.at!=null){pushRecent(i);return video(i,x.at)}
    if(i.type==='web'&&word){pushRecent(i);return webreader(i,{find:word,slide:x.slide})}
    if(word&&i.type==='page'){pushRecent(i);return note(i,{find:word})}open(i)};
  const row=(x,n)=>h('button',{className:'mi qr'+(n===sel?' sel':''),onclick:()=>go(x)},tico(x.i,17),h('div',{className:'qt'},h('div',{},h('span',{textContent:nameOf(x.i).slice(0,70)}),h('small',{textContent:x.where||(x.hit?'':items.get(x.i.folder)?.name||'')})),x.hit&&h('p',{},x.hit[0],h('b',{textContent:x.hit[1]}),x.hit[2])));
  const draw=()=>{sel=Math.min(sel,Math.max(0,shown.length-1));res.replaceChildren(...shown.slice(0,80).map(row));if(!shown.length&&!status.textContent)res.append(h('small',{textContent:input.value.trim()?'Nothing found':'Nothing opened yet'}))};
  const find=async()=>{const me=++run,q=tidy(input.value).toLowerCase();status.textContent='';sel=0;
    if(!q){shown=PG('recent',[]).map(id=>items.get(id)).filter(i=>i&&!i.deleted).map(i=>({i}));return draw()}
    if(q[0]==='#'){shown=pool().filter(i=>tagsOf(i).has(q.slice(1))).map(i=>({i}));return draw()}
    const names=[],inside=[],add_=(i,parts)=>{let k=0;for(const part of parts){const hit=matchText(tidy(part.text),q);if(hit){inside.push({i,...part,hit});if(++k===3)break}}};
    for(const i of pool()){const n=nameOf(i).toLowerCase();if(i.type!=='card'&&n.includes(q))names.push({i,rank:n.startsWith(q)?1:0});add_(i,localText(i))}
    names.sort((a,b)=>b.rank-a.rank||nameOf(a.i).localeCompare(nameOf(b.i)));const paint=()=>{shown=[...names,...inside];draw()};paint();
    // documents and PDFs are slower, so they are added as they are read
    const files=pool().filter(i=>(i.type==='pdf'||i.type==='web')&&i.src);let missed=0;
    for(let k=0;k<files.length&&q.length>1;k++){const i=files[k];status.textContent='Reading files '+(k+1)+' of '+files.length+'…';
      try{const got=i.type==='pdf'?(await pdfText(i.src))?.map((text,n)=>({where:'Page '+(n+1),page:n+1,text})):await docText(i);if(me!==run||!el.isConnected)return;if(got){add_(i,got);paint()}else missed++}catch{missed++}}
    if(me!==run)return;status.textContent=missed?missed+(missed>1?' files are':' file is')+' not on this device yet':'';draw()};
  input.oninput=()=>{clearTimeout(wait);run++;wait=setTimeout(find,200)};
  input.onkeydown=e=>{if(e.key==='Enter'&&shown[sel])go(shown[sel]);else if(e.key==='ArrowDown'||e.key==='ArrowUp'){sel=Math.max(0,Math.min(Math.min(shown.length,80)-1,sel+(e.key==='ArrowDown'?1:-1)));draw();res.children[sel]?.scrollIntoView({block:'nearest'});e.preventDefault()}};
  const el=h('dialog',{className:'menu qsw'},input,status,res);el.onclick=e=>{if(e.target===el)el.remove()};el.onclose=()=>el.remove();document.body.append(el);el.showModal();find();input.focus()}
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!$('dialog[open]')){e.preventDefault();quickSwitch()}});

// ---- learning steps: "1m 10m" style lists, shown as Again/Hard/Good/Easy times
const stepsOf=(k,d)=>(localStorage.getItem(k)??d).trim().split(/\s+/).map(t=>{const m=/^(\d+(?:\.\d+)?)([mhd])$/i.exec(t);return m?+m[1]*{m:6e4,h:36e5,d:864e5}[m[2].toLowerCase()]:0}).filter(Boolean);
const stepsValid=s=>!s.trim()||s.trim().split(/\s+/).every(t=>/^\d+(\.\d+)?[mhd]$/i.test(t));
const LEARN_AHEAD=12e5;
const delayText=r=>{if(r.ivl){const d=r.ivl;return d<30?d+'d':d<365?(d/30).toFixed(1)+'mo':(d/365).toFixed(1)+'y'}const m=Math.max(1,Math.round((r.due-Date.now())/6e4));return m<60?m+'m':m<1440?+(m/60).toFixed(1)+'h':Math.round(m/1440)+'d'};
function setSuspended(x,on){const {c,owner}=x;if(owner.type==='page'){const b=owner.blocks.find(b=>b.s===c.s);if(b){if(on)b.suspended=true;else delete b.suspended}}else{if(on)owner.suspended=true;else delete owner.suspended}save(owner,1)}
// a card failed too often: tag it, and (by default) suspend it
function leechCheck(x,ns,q,past){const th=opt('leechN',8);if(!th||ns.leech||ns.lapses<th)return false;ns.leech=true;save(x.owner,1);const act=localStorage.getItem('leechAct')||'suspend';
  task('Leech card').done(act==='suspend'?'Suspended after '+ns.lapses+' lapses':'Marked after '+ns.lapses+' lapses');if(act==='suspend'){setSuspended(x,true);leaveNote(x,q,past);return true}return false}
// ---- review log: one small synced item per day
function logReview(g,ms){const day=studyDate(),id='stat:'+day;let s=items.get(id);if(!s||s.deleted)s={id,type:'stat',day,n:0,g:[0,0,0,0],ms:0};s.n++;s.g[g-1]++;s.ms+=Math.min(ms,6e4);save(s)}
// every card with its state (suspended ones too)
const allCards=()=>[...live('card').map(c=>({...c,owner:c})),...live('page').flatMap(lineCards)].flatMap(c=>keysOf(c).map(key=>({c,key,owner:c.owner})));
const stateOf=(x,now=Date.now())=>{const s=x.c.s[x.key];if(x.c.suspended)return'suspended';if(!s?.due)return'new';if(!s.ivl)return'learning';return!later(s,now)?'due':s.ivl>=21?'mature':'young'};
const cardDeck=x=>x.owner.type==='page'?x.owner.title:items.get(x.owner.folder)?.name||'';

// ---- statistics
function stats(){const dayStr=studyDate,by=new Map(live('stat').map(s=>[s.day,s])),today=by.get(dayStr(0));
  let streak=0;for(let i=0;i<4000;i++){if(by.get(dayStr(-i))?.n)streak++;else if(i)break}
  const total=live('stat').reduce((a,s)=>a+s.n,0),month=[...Array(30)].map((_,i)=>by.get(dayStr(-i))).filter(Boolean),mn=month.reduce((a,s)=>a+s.n,0),pass=mn?Math.round(100*(1-month.reduce((a,s)=>a+s.g[0],0)/mn)):null;
  const cs=allCards(),now=Date.now(),cnt={};cs.forEach(x=>{const k=stateOf(x,now);cnt[k]=(cnt[k]||0)+1;if(x.c.s[x.key]?.leech)cnt.leech=(cnt.leech||0)+1});
  const dow=new Date().getDay(),weeks=17,heat=h('div',{className:'heat'});
  for(let w=0;w<weeks;w++)for(let r=0;r<7;r++){const off=(w-(weeks-1))*7+(r-dow);if(off>0){heat.append(h('i',{className:'hc none'}));continue}const n=by.get(dayStr(off))?.n||0;heat.append(h('i',{className:'hc l'+(n?n<10?1:n<30?2:n<60?3:4:0),title:dayStr(off)+': '+n}))}
  const d0=day0(),fc=Array(14).fill(0);cs.forEach(x=>{const s=x.c.s[x.key];if(x.c.suspended||!s?.due||!s.ivl)return;const o=Math.max(0,Math.floor((s.due-d0)/864e5));if(o<14)fc[o]++});const mx=Math.max(1,...fc);
  const tile=(n,l)=>h('div',{className:'stat'},h('b',{textContent:n}),h('small',{textContent:l}));
  show(h('div',{className:'sheet'},h('div',{className:'bar top'},I('arrow-left','Back',decks),h('h2',{textContent:'Statistics'})),
    h('div',{className:'stats'},tile(today?.n||0,'reviewed today'),tile(Math.round((today?.ms||0)/6e4)+' min','time today'),tile(streak+(streak===1?' day':' days'),'streak'),tile(pass==null?'–':pass+'%','passed, last 30 days'),tile(total,'reviews in total')),
    h('h2',{textContent:'Last 17 weeks'}),heat,
    h('h2',{textContent:'Your cards'}),h('div',{className:'stats'},...[['new','New'],['learning','Learning'],['young','Young (<21d)'],['mature','Mature'],['due','Due now'],['suspended','Suspended'],['leech','Leeches']].map(([k,l])=>tile(cnt[k]||0,l))),
    h('h2',{textContent:'Due in the next 14 days'}),h('div',{className:'fc'},fc.map((n,i)=>h('div',{className:'fcb'},h('small',{textContent:n||''}),h('i',{style:'height:'+Math.round(n/mx*90)+'px'}),h('small',{textContent:i?new Date(d0+i*864e5).getDate():'now'})))),
    bar(B('Browse cards',()=>browser()),B('FSRS simulator',simulator))))}

// ---- card browser
function browser(init={}){let all=allCards();const f={q:'',st:'all',type:'all',sort:'due',max:100,...init},sel=new Set,list=h('div'),acts=h('div',{className:'bar tb'});
  const hay=x=>(plain(x.c)+' '+(x.c.back||'')+' '+cardDeck(x)+' '+[...tagsOf(x.owner)].join(' ')).toLowerCase(),now=Date.now();
  const rows=()=>{const q=f.q.trim().toLowerCase();let r=all.map((x,i)=>({x,i})).filter(({x})=>{const st=stateOf(x,now),s=x.c.s[x.key];
      if(f.st==='leech'?!s?.leech:f.st!=='all'&&st!==f.st)return false;if(f.type!=='all'&&(x.c.kind||'basic')!==f.type)return false;if(!q)return true;if(q[0]==='#')return tagsOf(x.owner).has(q.slice(1));return hay(x).includes(q)});
    const due=({x})=>x.c.s[x.key]?.due||9e15;r.sort(f.sort==='az'?(a,b)=>plain(a.x.c).localeCompare(plain(b.x.c)):f.sort==='lapses'?(a,b)=>(b.x.c.s[b.x.key]?.lapses||0)-(a.x.c.s[a.x.key]?.lapses||0):f.sort==='new'?(a,b)=>(b.x.owner.rev||0)-(a.x.owner.rev||0):(a,b)=>due(a)-due(b));return r};
  const dueText=x=>{const s=x.c.s[x.key];if(!s?.due)return'new';if(!s.ivl)return'learning';const d=Math.floor((s.due-day0())/864e5);return d<=0?'due':'in '+d+'d'};
  const draw=()=>{const r=rows();((...a)=>list.replaceChildren(...a.filter(Boolean)))(...r.slice(0,f.max).map(({x,i})=>{const s=x.c.s[x.key];return h('div',{className:'brow'+(x.c.suspended?' sus':'')},
      h('input',{type:'checkbox',checked:sel.has(i),onchange:e=>{e.target.checked?sel.add(i):sel.delete(i);bulk()}}),
      h('button',{className:'bt',onclick:()=>editNow(x,()=>{all=allCards();draw()})},h('span',{textContent:plain(x.c).slice(0,90)||'Image card'}),h('small',{textContent:[cardDeck(x),stateOf(x,now),dueText(x),s?.lapses?s.lapses+' lapses':'',s?.leech?'leech':''].filter(Boolean).join(' · ')})),
      ...cardIcons(()=>editNow(x,()=>{all=allCards();draw()}),x.owner.type==='card'&&(()=>trashCard(x.owner,()=>{sel.clear();all=allCards();draw();bulk()}))))}),
      r.length>f.max&&B('Show more ('+(r.length-f.max)+')',()=>{f.max+=100;draw()}),!r.length&&h('small',{textContent:'No cards match.'}));cnt.textContent=r.length+' cards';mark()};
  let cur=-1;const rowEls=()=>[...list.querySelectorAll('.brow')],mark=()=>{const all_=rowEls();cur=Math.min(cur,all_.length-1);all_.forEach((el,i)=>el.classList.toggle('cur',i===cur));all_[cur]?.scrollIntoView({block:'nearest'})};
  const cnt=h('small');
  const pickX=()=>[...sel].map(i=>all[i]).filter(Boolean),done=()=>{sel.clear();all=allCards();draw();bulk()};
  const bulk=()=>acts.replaceChildren(...(sel.size?[h('b',{textContent:sel.size+' selected'}),
    B('Suspend',()=>{pickX().forEach(x=>setSuspended(x,true));done()}),B('Resume',()=>{pickX().forEach(x=>setSuspended(x,false));done()}),
    B('Move',()=>{const cards=pickX().filter(x=>x.owner.type==='card');if(!cards.length)return alert('Only separate cards can be moved. Lines inside papers stay in their paper.');
      menuDialog('Move '+cards.length+' cards to',live('folder').map(d=>({icon:'folder',label:(items.get(d.folder)?items.get(d.folder).name+' › ':'')+d.name,fn:()=>{cards.forEach(x=>{x.owner.folder=d.id;save(x.owner,1)});done()}})))}),
    B('Tag',()=>{const v=prompt('Add tags (space separated)');if(!v)return;const add=v.split(/[\s,]+/).map(t=>t.replace(/^#/,'').toLowerCase()).filter(Boolean);new Set(pickX().map(x=>x.owner)).forEach(o=>{if(o.type==='card'){o.tags=[...new Set([...(o.tags||[]),...add])];save(o,1)}});done()}),
    B('Reset',()=>{if(resetCards(pickX(),sel.size+' cards'))done()}),B('Delete',()=>{const cards=pickX().filter(x=>x.owner.type==='card');if(!cards.length)return alert('Lines inside papers are deleted from the paper itself.');if(confirm('Delete '+cards.length+' cards?')){new Set(cards.map(x=>x.owner)).forEach(drop);done()}}),B('Clear',()=>{sel.clear();draw();bulk()})]:[cnt,h('span',{className:'sp'}),B('Unlinked cards',()=>cleanupCards())]));
  const q=h('input',{placeholder:'Search text, deck or #tag',value:f.q,oninput:e=>{f.q=e.target.value;f.max=100;draw()}});
  const state=h('select',{ariaLabel:'Show',onchange:e=>{f.st=e.target.value;f.max=100;draw()}},['all','new','learning','due','young','mature','suspended','leech'].map(v=>h('option',{value:v,textContent:'Show: '+v})));state.value=f.st;
  const sort=h('select',{onchange:e=>{f.sort=e.target.value;draw()}},[['due','Sort: due date'],['az','Sort: A to Z'],['lapses','Sort: most lapses'],['new','Sort: recently edited']].map(([value,textContent])=>h('option',{value,textContent})));sort.value=f.sort;
  const type=h('select',{ariaLabel:'Card type',onchange:e=>{f.type=e.target.value;f.max=100;cur=-1;draw()}},h('option',{value:'all',textContent:'Type: all'}),['basic','reverse','cloze','typed','choice','image','page'].map(v=>h('option',{value:v,textContent:kinds[v]||'Page or moment'})));type.value=f.type;
  const hints=h('div',{className:'kbhint browsekeys'},[['↑ ↓','Move'],['Enter','Edit'],['Space','Tick'],['Delete','Remove']].map(([k,t])=>h('span',{},h('kbd',{textContent:k}),' '+t)));
  const sheet=h('div',{className:'sheet wide'},h('div',{className:'bar'},q,state,type,sort),acts,list,hints);
  // arrows move a highlight through the list; Enter edits, Space ticks, Delete removes
  const keys=e=>{if(!sheet.isConnected)return document.removeEventListener('keydown',keys);if(e.ctrlKey||e.metaKey||e.altKey||$('dialog[open]'))return;
    const t=e.target;if(t.matches?.('select,textarea')||(t.matches?.('input:not([type=checkbox])')&&e.key!=='ArrowDown'))return;const els=rowEls(),el=els[cur];
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();t.blur?.();cur=Math.max(0,Math.min(els.length-1,cur+(e.key==='ArrowDown'?1:-1)));mark()}
    else if(!el)return;else if(e.key==='Enter'){e.preventDefault();el.querySelector('.bt').click()}
    else if(e.key===' '){e.preventDefault();t.blur?.();el.querySelector('input').click()}
    else if(e.key==='Delete'){e.preventDefault();if(!sel.size)el.querySelector('input').click();[...acts.querySelectorAll('button')].find(b=>b.title==='Delete'||b.textContent==='Delete')?.click()}};
  document.addEventListener('keydown',keys);show(sheet);draw();bulk()}

// ---- FSRS simulator: how many reviews a day does each target retention cost?
function simulate(ret,o){let seed=12345;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const decay=-W[20],factor=.9**(1/decay)-1,cl=d=>Math.min(10,Math.max(1,d)),D0=g=>cl(W[4]-Math.exp(W[5]*(g-1))+1),ivl=S=>Math.max(1,Math.round(S/factor*(ret**(1/decay)-1))),Rf=(t,S)=>(1+factor*t/S)**decay;
  const cards=[],perDay=[];let reviews=0;
  for(let day=0;day<o.days;day++){let n=0;const due=cards.filter(c=>c.due<=day).sort((a,b)=>a.due-b.due).slice(0,o.maxRev);
    for(const c of due){const R=Rf(Math.max(1,day-c.last),c.S);n++;let g=1;if(rnd()<R){const u=rnd();g=u<.1?2:u<.9?3:4}
      const d1=c.D-W[6]*(g-3)*(10-c.D)/9,D=cl(W[7]*D0(4)+(1-W[7])*d1);let S;
      if(g===1){S=Math.min(W[11]*c.D**-W[12]*((c.S+1)**W[13]-1)*Math.exp(W[14]*(1-R)),c.S/Math.exp(W[17]*W[18]));n++}
      else S=c.S*(1+Math.exp(W[8])*(11-c.D)*c.S**-W[9]*(Math.exp(W[10]*(1-R))-1)*(g===2?W[15]:1)*(g===4?W[16]:1));
      c.S=Math.max(.01,S);c.D=D;c.last=day;c.due=day+(g===1?1:ivl(c.S))}
    for(let i=0;i<o.nnew;i++){const u=rnd(),g=u<.15?1:u<.25?2:u<.9?3:4;cards.push({S:W[g-1],D:D0(g),last:day,due:day+(g===1?1:ivl(W[g-1]))});n++}
    perDay.push(n);reviews+=n}
  const mem=cards.reduce((a,c)=>a+Rf(o.days-c.last,c.S),0),hours=reviews*o.sec/3600;
  return{perDay,avg:reviews/o.days,minutes:reviews*o.sec/60/o.days,mem,perHour:hours?mem/hours:0,cards:cards.length}}
function simulator(){const cfg={nnew:20,maxRev:200,days:365,sec:8,...PG('sim',{})},out=h('div'),num=(label,k,min,max)=>h('label',{},label+' ',h('input',{type:'number',min,max,value:cfg[k],onchange:e=>{cfg[k]=Math.min(max,Math.max(min,+e.target.value||cfg[k]));PS('sim',cfg);e.target.value=cfg[k]}}));
  const run=()=>{out.replaceChildren(h('small',{textContent:'Simulating…'}));setTimeout(()=>{const rs=[.7,.75,.8,.85,.9,.95,.97].map(r=>({r,...simulate(r,cfg)})),best=rs.reduce((a,b)=>b.perHour>a.perHour?b:a),cur=opt('retention',90)/100;
    const line=(()=>{const cr=rs.find(x=>x.r===.9)||rs[0],pts=cr.perDay,mx=Math.max(1,...pts),W2=300,H=70;return'<svg viewBox="0 0 '+W2+' '+H+'" width="100%" height="90" preserveAspectRatio="none"><polyline fill="none" stroke="currentColor" stroke-width="1.5" points="'+pts.map((v,i)=>(i/(pts.length-1||1)*W2).toFixed(1)+','+(H-v/mx*H).toFixed(1)).join(' ')+'"/></svg>'})();
    out.replaceChildren(h('table',{className:'sim'},h('tr',{},['Retention','Reviews / day','Min / day','Remembered','Per hour',''].map(t=>h('th',{textContent:t}))),
      ...rs.map(x=>h('tr',{className:x===best?'best':''},h('td',{textContent:Math.round(x.r*100)+'%'+(x.r===cur?' ·now':'')}),h('td',{textContent:x.avg.toFixed(0)}),h('td',{textContent:x.minutes.toFixed(0)}),h('td',{textContent:Math.round(x.mem)}),h('td',{textContent:x.perHour.toFixed(0)+(x===best?' ★':'')}),
        h('td',{},B('Use',()=>{localStorage.setItem('retention',Math.round(x.r*100));run()}))))),
      h('small',{textContent:'★ = most cards remembered per hour of reviewing. “Remembered” counts cards you would recall today after the simulated period. Based on the default FSRS weights and a typical mix of Again, Hard, Good and Easy; real results vary.'}),
      h('h2',{textContent:'Reviews per day at 90%'}),h('div',{className:'chart',innerHTML:line}))},30)};
  show(h('div',{className:'sheet'},h('div',{className:'bar top'},I('arrow-left','Back',()=>settingsPage(SETTINGS.find(s=>s.k==='study'))),h('h2',{textContent:'FSRS simulator'})),
    h('small',{textContent:'Compare how much work different target retentions cost, for a deck that grows every day.'}),
    h('div',{className:'bar'},num('New cards / day','nnew',0,500),num('Max reviews / day','maxRev',10,5000),num('Days','days',30,1825),num('Seconds / review','sec',2,60)),B('Run simulation',run,'go'),out));run()}

// ---- slash menu: type / in any text box
const SLASH=[{k:'cloze',t:'Cloze deletion',ins:'{{}}',back:2},{k:'qa',t:'Question >> Answer',ins:' >> '},{k:'def',t:'Term <> Definition',ins:' <> '},
  {k:'h1',t:'Heading 1',ins:'# ',start:1},{k:'h2',t:'Heading 2',ins:'## ',start:1},{k:'h3',t:'Heading 3',ins:'### ',start:1},{k:'bullet',t:'Bulleted list',ins:'- '},{k:'number',t:'Numbered list',ins:'1. '},
  {k:'code',t:'Code block',ins:'```\n\n```',back:4},{k:'math',t:'Maths',ins:'$$',back:1},{k:'line',t:'Divider',ins:'\n---\n'},{k:'highlight',t:'Highlight',ins:'====',back:2},{k:'bold',t:'Bold',ins:'****',back:2},
  {k:'italic',t:'Italic',ins:'**',back:1},{k:'link',t:'Link',ins:'[]()',back:3},{k:'today',t:'Today’s date',ins:()=>new Date().toLocaleDateString('en-CA')},{k:'todo',t:'Checkbox',ins:'[ ] ',start:1},{k:'quote',t:'Quote',ins:'> ',start:1},{k:'tag',t:'Tag',ins:'#'}];
const slash=h('div',{className:'slash',hidden:true});let slashSel=0,slashList=[],slashTa=null,slashAt=0;
const slashClose=()=>{slash.hidden=true;slashTa=null};
function drawSlash(){slash.replaceChildren(...slashList.map((s,i)=>h('button',{className:'mi'+(i===slashSel?' sel':''),onpointerdown:e=>e.preventDefault(),onclick:()=>slashPick(s)},h('b',{textContent:s.wiki!=null?'[[':'/'+s.k}),h('small',{textContent:s.t}))));
  (slashTa.closest('dialog')||document.body).append(slash);slash.hidden=false}
function slashPick(s){const ta=slashTa;if(!ta)return;const cur=ta.selectionStart,ins=typeof s.ins==='function'?s.ins():s.ins;slashClose();ta.focus();
  if(s.start){const v=ta.value,before=v.slice(0,slashAt),pos=ins.length+before.length;ta.value=ins+before+v.slice(cur);ta.setSelectionRange(pos,pos);ta.dispatchEvent(new Event('input',{bubbles:true}));return}
  ta.setSelectionRange(slashAt,cur);ta.setRangeText(ins,slashAt,cur,'end');const e=ta.selectionEnd-(s.back||0);ta.setSelectionRange(e,e)}
document.addEventListener('input',e=>{const ta=e.target;if(!PG('slash',true)||!ta.classList?.contains('rt'))return slashClose();const before=ta.value.slice(0,ta.selectionStart),wk=/\[\[([^\]\n]*)$/.exec(before);
  if(wk){const wq=wk[1].toLowerCase(),pages=live('page').map(x=>x.title).filter(t=>t&&t.toLowerCase().includes(wq)).slice(0,5);slashList=pages.map(t=>({k:'',wiki:t,t,ins:t+']]'}));if(wq&&!pages.some(t=>t.toLowerCase()===wq))slashList.push({k:'',wiki:'+',t:'Create “'+wk[1]+'”',ins:wk[1]+']]'});if(!slashList.length)return slashClose();slashTa=ta;slashAt=ta.selectionStart-wk[1].length;slashSel=0;return drawSlash()}
  const m=/(?:^|\s)\/([A-Za-z0-9]*)$/.exec(before);if(!m)return slashClose();
  const q=m[1].toLowerCase();slashList=SLASH.filter(s=>s.k.startsWith(q)||s.t.toLowerCase().includes(q)).slice(0,6);if(!slashList.length)return slashClose();slashTa=ta;slashAt=ta.selectionStart-m[1].length-1;slashSel=0;drawSlash()});
document.addEventListener('keydown',e=>{if(slash.hidden||e.target!==slashTa)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){slashSel=(slashSel+(e.key==='ArrowDown'?1:-1)+slashList.length)%slashList.length;drawSlash();e.preventDefault();e.stopPropagation()}
  else if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();e.stopPropagation();slashPick(slashList[slashSel])}else if(e.key==='Escape'){slashClose();e.stopPropagation()}},true);
document.addEventListener('focusout',()=>setTimeout(()=>{if(document.activeElement!==slashTa)slashClose()},200));

// ---- themes
const FONTS={system:'ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif',serif:'Georgia,"Times New Roman",serif',mono:'ui-monospace,Menlo,Consolas,monospace',comfy:'"Trebuchet MS",Verdana,sans-serif'};
const themeCfg=()=>({wdim:88,wblur:0,mode:'dark',accent:'#2383e2',font:'system',size:15,face:1,radius:9,...PG('theme',{})});
const lum=hex=>{const n=parseInt(hex.slice(1),16);return(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))/255};
function applyTheme(){const c=themeCfg(),mode=c.mode==='auto'?(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):c.mode,r=document.documentElement;
  r.dataset.theme=mode;r.style.setProperty('--acc',c.accent);r.style.setProperty('--on',lum(c.accent)>.55?'#10101a':'#ffffff');r.style.setProperty('--font',FONTS[c.font]||FONTS.system);
  r.style.setProperty('--fz',c.face);r.style.setProperty('--r',c.radius+'px');r.style.fontSize=c.size/15*16+'px';document.body.style.fontSize=c.size+'px';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',{dark:'#191919',light:'#ffffff',amoled:'#000000'}[mode]);wallVars()}
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change',()=>themeCfg().mode==='auto'&&applyTheme());
// ---- wallpaper: a picture from this device, or a free photo that changes every day (kept on this device only)
const toJpeg=(blob,max=1920)=>new Promise((ok,no)=>{const u=URL.createObjectURL(blob),i=new Image;i.onload=()=>{const k=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.82))};i.onerror=()=>no(Error('Could not read that picture.'));i.src=u});
function wallVars(){const c=themeCfg(),w=document.getElementById('wall');if(w){w.style.setProperty('--wb',(c.wblur||0)+'px');w.style.setProperty('--wo',(c.wdim??88)/100)}}
async function applyWall(fresh){const c=themeCfg(),r=document.documentElement;let el=document.getElementById('wall');
  if(!c.wall||c.wall==='none'){el?.remove();r.classList.remove('wall');return}
  let rec=null;try{rec=await meta('wall')}catch{}const today=ymd(new Date);
  if(c.wall==='daily'&&(fresh||!rec||rec.kind!=='daily'||rec.date!==today)&&navigator.onLine!==false){
    try{const res=await fetch('https://picsum.photos/seed/'+(fresh?today+'-'+Date.now():today)+'/1600/1000',{cache:'no-store'});if(res.ok){rec={kind:'daily',date:today,data:await toJpeg(await res.blob())};await meta('wall',rec)}}catch{}}
  if(!rec?.data||rec.kind!==(c.wall==='mine'?'mine':'daily')){el?.remove();r.classList.remove('wall');return}
  if(!el){el=h('div',{id:'wall'});document.body.prepend(el)}el.style.backgroundImage='url("'+rec.data+'")';wallVars();r.classList.add('wall')}
function themeSettings(){const box=h('div',{className:'themebox'}),set=(o,redraw=true)=>{PS('theme',{...themeCfg(),...o});applyTheme();if(redraw)draw()};
  const seg=(key,opts)=>h('div',{className:'seg'},opts.map(([v,t])=>B(t,()=>set({[key]:v}),themeCfg()[key]===v?'on':'')));
  const slider=(label,key,min,max,step,fmt)=>{const c=themeCfg(),out=h('small',{textContent:fmt(c[key])});return h('label',{className:'slide'},h('span',{textContent:label}),h('input',{type:'range',min,max,step,value:c[key],oninput:e=>{out.textContent=fmt(+e.target.value);set({[key]:+e.target.value},false)}}),out)};
  const draw=()=>{const c=themeCfg();box.replaceChildren(h('h3',{textContent:'Theme'}),seg('mode',[['dark','Dark'],['light','Light'],['amoled','AMOLED'],['auto','Auto']]),
    h('h3',{textContent:'Accent'}),h('div',{className:'seg'},['#2383e2','#9065b0','#0f7b6c','#4cc38a','#cb912f','#d9730d','#e03e3e','#ad1a72'].map(a=>{const b=h('button',{className:'sw'+(c.accent===a?' on':''),title:a,ariaLabel:a,onclick:()=>set({accent:a})});b.style.background=a;return b})),
    h('h3',{textContent:'Wallpaper'}),h('div',{className:'seg'},[['none','None'],['daily','Daily photo'],['mine','My picture']].map(([v,t])=>B(t,()=>{if(v==='mine'){return pick('image/*',async x=>{try{const data=await toJpeg(x);await meta('wall',{kind:'mine',data});set({wall:'mine'},false);await applyWall();draw()}catch(e){alert(e.message)}})}set({wall:v},false);applyWall().then(draw)},(c.wall||'none')===v?'on':''))),
    c.wall==='daily'?h('div',{className:'seg'},B('New photo',()=>applyWall(true)),h('small',{textContent:'Changes every day. Needs internet once a day; offline it keeps the last photo.'})):c.wall==='mine'?h('div',{className:'seg'},B('Choose another picture',()=>pick('image/*',async x=>{try{await meta('wall',{kind:'mine',data:await toJpeg(x)});await applyWall()}catch(e){alert(e.message)}})),h('small',{textContent:'Stays on this device only.'})):null,
    ...(c.wall&&c.wall!=='none'?[slider('Overlay','wdim',50,98,1,v=>v+'%'),slider('Blur','wblur',0,20,1,v=>v+' px')]:[]),
    h('h3',{textContent:'Text size'}),slider('Size','size',13,20,1,v=>v+' px'),h('button',{className:'linkb',textContent:'Reset to default',onclick:()=>{localStorage.removeItem('theme');applyTheme();applyWall();draw()}}))};
  draw();return[box]}

// ---- Google Drive usage
const gb=n=>(n/1073741824).toFixed(2)+' GB';
async function listDrive(){let page='',files=[];do{const r=await(await api(DRIVE+'?spaces=appDataFolder&pageSize=1000&fields=nextPageToken,files(id,name,size)&pageToken='+page)).json();files.push(...r.files);page=r.nextPageToken||''}while(page);return files.filter(f=>f.name.startsWith('leafline-'))}
function driveMeter(){const out=h('div'),ready=()=>token&&Date.now()<tokenEnds;
  const refresh=async()=>{try{if(!localStorage.getItem('cid'))return out.replaceChildren(h('small',{textContent:'Set up Google Drive sync to see usage.'}));if(!ready())await signIn();out.replaceChildren(h('small',{textContent:'Checking…'}));
    const files=await listDrive(),mine=files.reduce((a,f)=>a+(+f.size||0),0);let q={};try{q=(await(await api('https://www.googleapis.com/drive/v3/about?fields=storageQuota')).json()).storageQuota||{}}catch{}
    const used=+q.usage||0,limit=+q.limit||0,pc=limit?Math.min(100,used/limit*100):0,ring=h('div',{className:'ring'},h('b',{textContent:limit?(pc<1?'<1':Math.round(pc))+'%':'–'}));ring.style.setProperty('--p',Math.max(pc,pc?1:0));
    out.replaceChildren(h('div',{className:'drv'},ring,h('div',{},h('b',{textContent:'Kintsu uses '+mb(mine)}),h('small',{textContent:files.length+' files'+(limit&&mine?' · '+(mine/limit*100<.1?'<0.1':(mine/limit*100).toFixed(1))+'% of your Drive':'')}),h('small',{textContent:limit?'Google account: '+gb(used)+' of '+gb(limit)+' used':used?'Google account: '+gb(used)+' used':''}))),
      h('small',{textContent:'Old copies of deleted files still take space. Use “Free Drive space” below to remove them.'}))}catch(e){out.replaceChildren(h('small',{textContent:friendly(e.message)}))}};
  out.replaceChildren(h('small',{textContent:ready()?'Checking…':'Tap Refresh to check your Google Drive space.'}));if(ready())refresh();
  return h('section',{className:'scard'},h('div',{className:'sarow'},h('b',{className:'stitle',textContent:'Drive usage'}),I('refresh','Refresh',refresh)),out)}

// ---- Settings, Obsidian style: a list of sections, each opening its own page
const backupSettings=()=>[bar(B('Back up changes',()=>backup(),'go'),B('Full backup',()=>backup(true)),
  B('Choose folder',async()=>{if(!window.showDirectoryPicker)return alert('This browser cannot write to folders, so backups download instead.');try{await meta('dir',await showDirectoryPicker({mode:'readwrite'}));await meta('last',0)}catch{}}),
  B('Restore',()=>{const i=h('input',{type:'file',accept:'.json',multiple:true,onchange:()=>restore([...i.files])});i.click()}))];
const toggle=(label,k,d)=>h('label',{className:'opt'},h('input',{type:'checkbox',checked:PG(k,d),onchange:e=>PS(k,e.target.checked)}),h('span',{textContent:label}));
function editorSettings(){const box=h('div'),draw=()=>{buildDock();const cfg=PG('dockCfg',{order:[],hidden:[]}),ids=DOCKLIST.map(x=>x.id),order=[...cfg.order.filter(i=>ids.includes(i)),...ids.filter(i=>!cfg.order.includes(i))];
    const save2=o=>{PS('dockCfg',{order,hidden:cfg.hidden,...o});layoutDock();draw()};
    box.replaceChildren(h('h2',{textContent:'Writing'}),toggle('Slash menu: type / to insert things','slash',true),toggle('Open papers in reading mode','readDefault',false),
      h('h2',{textContent:'Toolbar above the keyboard'}),h('small',{textContent:'Tick the buttons you want, and move them up or down. The cloze buttons always appear on cloze cards.'}),
      ...order.map((id,n)=>{const d=DOCKLIST.find(x=>x.id===id);return h('div',{className:'opt'},h('input',{type:'checkbox',checked:!cfg.hidden.includes(id),onchange:e=>save2({hidden:e.target.checked?cfg.hidden.filter(x=>x!==id):[...cfg.hidden,id]})}),
        h('span',{className:'dk',textContent:(d.el.textContent||'').trim().slice(0,4)||'·'}),h('span',{textContent:d.label,style:'flex:1'}),
        I('up','Move up',()=>{if(n)save2({order:order.map((x,i)=>i===n-1?id:i===n?order[n-1]:x)})}),I('down','Move down',()=>{if(n<order.length-1)save2({order:order.map((x,i)=>i===n+1?id:i===n?order[n+1]:x)})}))}),
      B('Reset toolbar',()=>{localStorage.removeItem('dockCfg');layoutDock();draw()}))};draw();return[box]}
const SETTINGS=[{k:'appearance',label:'Appearance',icon:'palette',words:'theme dark light amoled accent colour font size roundness',page:themeSettings},
  {k:'editor',label:'Editor',icon:'pencil',words:'toolbar buttons icons keyboard slash menu reading mode',page:editorSettings},
  {k:'study',label:'Study',icon:'cards',words:'fsrs retention learning relearning steps leech gatekeeper simulator statistics browser',page:()=>[settings(),h('h2',{textContent:'Tools'}),bar(B('FSRS simulator',simulator),B('FSRS optimizer',optimizer))]},
  {k:'sync',label:'Sync and storage',icon:'cloud',words:'google drive sync usage space cleanup unused files',page:()=>[syncSettings(),driveMeter(),cleanupSettings(),syncAdvanced()]},
  {k:'keys',label:'Hotkeys and swipes',icon:'keyboard',words:'shortcuts keys swipe gestures',page:()=>[shortcutSettings()]},
  {k:'backup',label:'Backup',icon:'download',words:'backup restore folder export',page:backupSettings}];
function settingsPage(x){settingsHome(x.k)}

applyTheme();

// ================= v31 =================
Object.assign(ICONS,{menu:'M4 6h16M4 12h16M4 18h16',star:'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',upload:'M12 16V5M7 9l5-5 5 5M5 20h14'});
// ---- Logseq-style navigation: a drawer (phones) or sidebar (wide screens) with pages, favourites and recent items
const menuBtn=()=>I('menu','Menu',toggleDrawer),isPhone=()=>matchMedia('(max-width:700px)').matches,closeDrawer=()=>document.body.classList.remove('drawer');
const toggleDrawer=()=>{if(isPhone()){document.body.classList.toggle('drawer');drawNav()}else document.body.classList.toggle('nav-off')};
const NAVS=[['Home','home',()=>home()],['Library','folder',()=>library()],['Decks','cards',()=>decks()]];
function drawNav(){const nav=$('nav');if(!nav)return;const go=fn=>()=>{closeDrawer();fn()},row=(t,ic,fn,cls='')=>h('button',{className:'navb '+cls,onclick:go(fn)},ico(ic,cls?16:19),h('span',{textContent:t}));
  const sec=(title,key,list)=>{const open=PG('nav_'+key,true);return h('div',{className:'navsec'},h('button',{className:'navh',onclick:()=>{PS('nav_'+key,!open);drawNav()}},h('span',{textContent:title}),ico(open?'down':'chevron',16)),
    open&&(list.length?list.map(i=>{const b=row(nameOf(i).slice(0,40)||'Untitled',iconOf(i),()=>open_(i),'sub');b.querySelector('svg').style.color=colourOf(i);return b}):h('small',{className:'navl',textContent:'Nothing yet'})))};
  const open_=i=>open(i);
  const foot=(t,ic,fn)=>h('button',{className:'navf',title:t,ariaLabel:t,onclick:go(fn)},ico(ic,20));
  const dot=localStorage.getItem('cid')&&h('button',{className:'sdot '+syncSt.s,title:syncSt.msg,ariaLabel:'Sync status',onclick:()=>{asked=false;sync(false)}});
  nav.replaceChildren(h('div',{className:'brand'},h('button',{className:'bname',onclick:go(home)},h('b',{textContent:'Kintsu'}),h('small',{className:'ver',textContent:' v'+APP_VERSION})),dot),
    h('button',{className:'navsearch',onclick:go(quickSwitch)},ico('search',16),h('span',{textContent:'Search'}),h('kbd',{textContent:'Ctrl K'})),
    h('div',{className:'navmid'},...NAVS.map(([t,ic,fn])=>row(t,ic,fn)),
      sec('Favorites','fav',live().filter(i=>i.fav&&look[i.type]))),
    h('div',{className:'navfoot'},foot('Settings','gear',settingsHome),foot('Recycle bin','trash',recycle),foot('Full screen','maximize',fullscreen)))}
// ---- recycle bin
function recycle(){const all=[...items.values()].filter(i=>i.deleted&&!i.purged),listed=all.filter(i=>['page','card','folder','pdf','video','web','draw'].includes(i.type)),gone=[...listed].sort((a,b)=>b.rev-a.rev).slice(0,150),can=i=>!i.src||items.get(i.src)?.data;
  const back=i=>{i.deleted=false;save(i,1);if(i.type==='folder')[...items.values()].filter(x=>x.deleted&&x.folder===i.id&&x.type!=='file'&&can(x)).forEach(back)};
  show(h('div',{className:'sheet'},h('div',{className:'bar top'},menuBtn(),h('h2',{textContent:'Recycle bin'}),h('span',{className:'sp'}),listed.length>0&&B('Empty recycle bin',()=>{if(!confirm('Permanently delete '+listed.length+' item'+(listed.length>1?'s':'')+'? This cannot be undone, on any device you sync with.'))return;all.forEach(i=>{Object.keys(i).forEach(k=>{if(!['id','type','deleted'].includes(k))delete i[k]});i.purged=true;save(i,1)});recycle()},'danger')),h('small',{textContent:'Deleted papers, cards and folders can be restored. PDFs and pictures are removed from storage when deleted, to save space.'}),
    gone.length?gone.map(i=>h('div',{className:'tile'},h('span',{className:'name nm'},tico(i,17),h('span',{textContent:(nameOf(i)||'Untitled').slice(0,60)})),can(i)?B('Restore',()=>{back(i);recycle()}):h('small',{textContent:'file removed'}))):h('p',{textContent:'Nothing here.'})))}
// ---- readers: the top bar slides away while you read, a page pill stays
function autoHide(head,sc){let last=sc.scrollTop;const on=()=>{const y=sc.scrollTop,d=y-last;if(Math.abs(d)<12&&y>0)return;last=y;head.classList.toggle('away',d>0&&y>80)};sc.addEventListener('scroll',on,{passive:true});return()=>sc.removeEventListener('scroll',on)}
function pagePill(box,num){const pill=h('div',{className:'pgpill',textContent:num.textContent});box.append(pill);new MutationObserver(()=>pill.textContent=num.textContent).observe(num,{childList:true,characterData:true,subtree:true})}

// ---- FSRS optimizer: fits the 21 weights to your own review history
const DEFAULT_W=W.slice();{const sw=PG('fsrsW',null);if(Array.isArray(sw)&&sw.length===21&&sw.every(Number.isFinite))W.splice(0,21,...sw)}
const WB=[[.001,100],[.001,100],[.001,100],[.001,100],[1,10],[.001,4],[.001,4],[.001,.75],[0,4.5],[0,.8],[.001,3.5],[.001,5],[.001,.25],[.001,.9],[0,4],[0,1],[1,6],[0,2],[0,2],[0,.8],[.1,.8]];
function memRun(w,seq,onLoss){const decay=-w[20],factor=.9**(1/decay)-1,cl=d=>Math.min(10,Math.max(1,d)),D0=g=>w[4]-Math.exp(w[5]*(g-1))+1;let S=0,D=0,prev=0;
  for(let i=0;i<seq.length;i++){const m=seq[i][0],g=seq[i][1];if(i===0){S=Math.max(.01,w[g-1]);D=cl(D0(g));prev=m;continue}
    const t=Math.max(0,(m-prev)/1440);prev=m;const nD=cl(w[7]*D0(4)+(1-w[7])*(D-w[6]*(g-3)*(10-D)/9));
    if(t<1){const k=Math.exp(w[17]*(g-3+w[18]))*S**-w[19];S=S*(g>2?Math.max(k,1):k)}
    else{const R=(1+factor*t/S)**decay;if(onLoss)onLoss(R,g>1?1:0);
      if(g===1)S=Math.min(w[11]*D**-w[12]*((S+1)**w[13]-1)*Math.exp(w[14]*(1-R)),S/Math.exp(w[17]*w[18]));
      else S=S*(1+Math.exp(w[8])*(11-D)*S**-w[9]*(Math.exp(w[10]*(1-R))-1)*(g===2?w[15]:1)*(g===4?w[16]:1))}
    S=Math.min(36500,Math.max(.01,S));D=nD}}
const lossOf=(w,seqs)=>{let L=0,n=0;const f=(R,y)=>{R=Math.min(.9999,Math.max(1e-4,R));L-=y?Math.log(R):Math.log(1-R);n++};for(const s of seqs)memRun(w,s,f);return n?L/n:0};
const pairsIn=seqs=>seqs.reduce((a,s)=>a+s.length-1,0);
async function trainW(seqs,prog){const lo=WB.map(b=>b[0]),hi=WB.map(b=>b[1]),toW=u=>u.map((v,i)=>lo[i]+Math.min(1,Math.max(0,v))*(hi[i]-lo[i])),toU=w=>w.map((x,i)=>(x-lo[i])/(hi[i]-lo[i]));
  const u0=toU(W),u=u0.slice(),m=Array(21).fill(0),v=Array(21).fill(0),lam=3/(pairsIn(seqs)+200),obj=uu=>lossOf(toW(uu),seqs)+lam*uu.reduce((a,x,i)=>a+(x-u0[i])**2,0),E=70;
  for(let ep=1;ep<=E;ep++){const lr=.04*(1-ep/E*.8),g=u.map((_,i)=>{const e=2e-3,a=u.slice(),b=u.slice();a[i]=Math.min(1,u[i]+e);b[i]=Math.max(0,u[i]-e);return(obj(a)-obj(b))/((a[i]-b[i])||1)});
    for(let i=0;i<21;i++){m[i]=.9*m[i]+.1*g[i];v[i]=.999*v[i]+.001*g[i]**2;u[i]=Math.min(1,Math.max(0,u[i]-lr*(m[i]/(1-.9**ep))/(Math.sqrt(v[i]/(1-.999**ep))+1e-8)))}
    if(ep%2===0){prog?.(ep/E);await new Promise(r=>setTimeout(r))}}
  return toW(u)}
const reviewSeqs=()=>{const out=[];allCards().forEach(x=>{const hh=x.c.s[x.key]?.h;if(hh?.length>1)out.push(hh.map(e=>[e[0],e[1]]).sort((a,b)=>a[0]-b[0]))});return out};
function optimizer(){const seqs=reviewSeqs(),pairs=pairsIn(seqs),out=h('div'),prog=h('progress',{max:1,value:0,hidden:true});let result=null;
  const run=async()=>{if(pairs<50)return alert('Not enough review history yet. Study for a while, or import an Anki deck with its history.');
    let train=seqs.filter((_,i)=>i%5),test=seqs.filter((_,i)=>i%5===0);if(!test.length){test=train;}
    if(pairsIn(train)>30000){const keep=30000/pairsIn(train);train=train.filter((_,i)=>(i*keep)%1<keep)}
    prog.hidden=false;out.replaceChildren(h('small',{textContent:'Optimizing… this can take a minute.'}));
    const nw=(await trainW(train,p=>prog.value=p)).map(x=>+x.toFixed(4)),cur=W.slice(),b=lossOf(cur,test),a=lossOf(nw,test);prog.hidden=true;result={nw};
    out.replaceChildren(h('table',{className:'sim'},h('tr',{},['','Current','Optimized'].map(t=>h('th',{textContent:t}))),h('tr',{},h('td',{textContent:'Error on held-out reviews (lower is better)'}),h('td',{textContent:b.toFixed(4)}),h('td',{textContent:a.toFixed(4)}))),
      h('p',{textContent:a<b-1e-4?'The optimized weights predict your recall better ('+(100*(b-a)/b).toFixed(1)+'% less error).':'No clear improvement, so keeping your current weights is fine.'}),
      pairs<1000&&h('small',{textContent:'With under 1000 reviews the result can be unreliable. Review more and run it again.'}),
      bar(B('Apply',()=>{W.splice(0,21,...nw);PS('fsrsW',nw);out.append(h('p',{textContent:'✓ Applied. New intervals use these weights.'}))},a<b?'go':''),B('Discard',()=>out.replaceChildren())))};
  show(h('div',{className:'sheet'},h('div',{className:'bar top'},I('arrow-left','Back',()=>settingsPage(SETTINGS.find(s=>s.k==='study'))),h('h2',{textContent:'FSRS optimizer'})),
    h('small',{textContent:'Fits the scheduler to how you actually forget, using your own review history. Needs repeat reviews: the more the better (about 1000 or more is good).'}),
    h('div',{className:'stats'},h('div',{className:'stat'},h('b',{textContent:seqs.length}),h('small',{textContent:'cards with history'})),h('div',{className:'stat'},h('b',{textContent:pairs}),h('small',{textContent:'repeat reviews'}))),
    bar(B('Optimize',run,'go'),B('Reset to default',()=>{W.splice(0,21,...DEFAULT_W);localStorage.removeItem('fsrsW');alert('Default weights restored.')})),prog,out,
    h('details',{},h('summary',{textContent:'Current weights'}),h('code',{textContent:W.map(x=>+x.toFixed(4)).join(', ')}))))}

// ---- Anki import (.apkg) and text/CSV import, plus text export
const loadScript=src=>new Promise((ok,no)=>document.head.append(h('script',{src,onload:ok,onerror:()=>no(Error('Could not load a helper from the internet. Check your connection and try again.'))})));
const SQLJS='https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/';
const MIME={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',svg:'image/svg+xml',webp:'image/webp',mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav',m4a:'audio/mp4',aac:'audio/aac',opus:'audio/ogg',flac:'audio/flac'};
function ankiText(html,mediaId){const doc=new DOMParser().parseFromString('<body>'+String(html||'').replace(/\[sound:([^\]]+)\]/g,(_,f)=>'<span data-snd="'+encodeURIComponent(f)+'"></span>')+'</body>','text/html');
  const walk=n=>{if(n.nodeType===3)return n.textContent.replace(/\u00a0/g,' ');if(n.nodeType!==1)return'';const t=n.tagName;
    if(n.dataset?.snd){const id=mediaId(decodeURIComponent(n.dataset.snd));return id?'[audio:'+id+']':''}
    if(t==='IMG'){const id=mediaId(decodeURIComponent(n.getAttribute('src')||''));return id?'![]('+id+')':''}
    const k=[...n.childNodes].map(walk).join('');
    switch(t){case'BR':return'\n';case'DIV':case'P':case'TR':return'\u0001'+k+'\u0001';case'LI':return'\u0001- '+k.trim()+'\u0001';case'B':case'STRONG':return k.trim()?'**'+k+'**':k;case'I':case'EM':return k.trim()?'*'+k+'*':k;case'U':return k.trim()?'__'+k+'__':k;
      case'SUP':return'^'+k+'^';case'SUB':return'~'+k+'~';case'CODE':return'`'+k+'`';case'A':{const u=n.getAttribute('href')||'';return/^https?:/.test(u)?'['+k+']('+u+')':k}default:return k}};
  return walk(doc.body).replace(/\u0001+/g,'\n').replace(/\n{3,}/g,'\n\n').replace(/[ \t]+\n/g,'\n').trim()}
const ensureDeck=name=>{if(!name||name==='Default')return deckFor();let at='';name.split('::').forEach(n=>{at=(live('folder').find(f=>f.name===n&&(f.folder||'')===at&&!f.of)||add({type:'folder',name:n,folder:at})).id});return at};
function ankiState(c,revs,crt){if(c.type===0)return null;const hist=revs.map(r=>[Math.floor(r.id/6e4),Math.min(4,Math.max(1,r.ease))]).slice(-120),ease=(c.factor||2500)/1000,D=Math.min(10,Math.max(1,10-(ease-1.3)*(5/1.2))),now=Date.now();
  if(c.type===2){const ivl=Math.max(1,c.ivl),due=crt+c.due*864e5;return{S:ivl,D,ivl,last:due-ivl*864e5,due,lapses:c.lapses||0,h:hist}}
  return{S:Math.max(.3,c.ivl>0?c.ivl:.5),D,ivl:0,step:0,re:c.type===3,last:now,due:now,lapses:c.lapses||0,h:hist}}
const idle=()=>new Promise(r=>setTimeout(r));
async function importApkg(file){const t=task('Importing '+file.name);
  try{await needLibs();t.set(3,'Opening the file…');const zip=await nativeZip(file),name=['collection.anki21','collection.anki2'].find(n=>zip.file(n));
    if(!name)throw Error(zip.file('collection.anki21b')?'This deck uses the newest Anki format. In Anki choose Export, tick “Support older Anki versions”, and export again.':'This does not look like an Anki .apkg file.');
    const SQL=await initSqlJs({locateFile:f=>SQLBASE+f}),db=new SQL.Database(new Uint8Array(await zip.file(name).async('uint8array')));
    const q=sql=>{const r=db.exec(sql)[0];return r?r.values.map(v=>Object.fromEntries(r.columns.map((c,i)=>[c,v[i]]))):[]};
    const col=q('select crt,models,decks from col')[0],models=JSON.parse(col.models),decksJ=JSON.parse(col.decks),notes=q('select id,guid,mid,flds,tags from notes'),cards=q('select id,nid,did,ord,type,queue,due,ivl,factor,lapses from cards'),revs=q('select id,cid,ease,type from revlog where type<4 order by id'),crt=col.crt*1000;
    const byNote=new Map;cards.forEach(c=>(byNote.get(c.nid)||byNote.set(c.nid,[]).get(c.nid)).push(c));const revBy=new Map;revs.forEach(r=>(revBy.get(r.cid)||revBy.set(r.cid,[]).get(r.cid)).push(r));
    let mediaMap={};if(zip.file('media')){try{mediaMap=JSON.parse(await zip.file('media').async('string'))}catch{}}const numOf=Object.fromEntries(Object.entries(mediaMap).map(([n,f])=>[f,n]));
    const want=new Set;notes.forEach(n=>{for(const m of n.flds.matchAll(/src\s*=\s*["']([^"']+)["']|\[sound:([^\]]+)\]/g)){let f=m[1]||m[2];try{f=decodeURIComponent(f)}catch{}if(numOf[f]!=null)want.add(f)}});
    if(!confirm('Import '+cards.length+' cards from '+notes.length+' notes'+(want.size?' and '+want.size+' pictures/sounds':'')+'?\n\nImporting again will not create duplicates.')){t.done('Cancelled');return}
    const mediaIds={};let k=0;for(const f of want){const ext=(f.split('.').pop()||'').toLowerCase();mediaIds[f]=add({type:'file',name:f,data:'data:'+(MIME[ext]||'application/octet-stream')+';base64,'+await zip.file(numOf[f]).async('base64')}).id;if(++k%10===0){t.set(5+25*k/want.size,'Media '+k+' of '+want.size);await idle()}}
    const mediaId=f=>{try{f=decodeURIComponent(f)}catch{}return mediaIds[f]},have=new Set(live('card').map(c=>c.guid).filter(Boolean)),deckIds=new Map,deckOf=did=>{if(!deckIds.has(did))deckIds.set(did,ensureDeck(decksJ[did]?.name||'Default'));return deckIds.get(did)};
    let made=0,skipped=0;for(let i=0;i<notes.length;i++){const n=notes[i],nc=byNote.get(n.id)||[],model=models[n.mid];if(!nc.length||!model||have.has(n.guid)){skipped++;continue}
      const fl=n.flds.split('\x1f').map(f=>ankiText(f,mediaId)),ords=new Set(nc.map(c=>c.ord));let kind='basic',front=fl[0]||'',back=fl.slice(1).filter(Boolean).join('\n\n');
      if(model.type===1){kind='cloze';back=fl[1]||''}else if(/\{\{type:/.test(model.tmpls?.[0]?.qfmt||''))kind='typed';else if((model.tmpls?.length||0)>1&&ords.has(0)&&ords.has(1))kind='reverse';else if(ords.has(1)&&!ords.has(0)){[front,back]=[back,front]}
      if(!front.trim())continue;const s={};for(const c of nc){const key=kind==='cloze'?String(c.ord+1):kind==='reverse'?(c.ord===1?'r':'f'):'f',st=ankiState(c,revBy.get(c.id)||[],crt);if(st)s[key]=st;if(c.queue===-1&&kind!=='reverse'){var sus=true}}
      const tags=(n.tags||'').trim().split(/\s+/).filter(Boolean).map(x=>x.toLowerCase());add({type:'card',kind,front,back,boxes:[],s,folder:deckOf(nc[0].did),tags,guid:n.guid,...(sus?{suspended:true}:{})});sus=false;made++;
      if(i%100===99){t.set(30+68*i/notes.length,made+' cards added…');await idle()}}
    t.done('Added '+made+' cards'+(skipped?' ('+skipped+' skipped)':''));decks()}
  catch(e){t.fail(e.message||String(e))}}
function parseDelim(text,delim){const rows=[];let row=[],cur='',q=false;for(let i=0;i<text.length;i++){const ch=text[i];if(q){if(ch==='"'){if(text[i+1]==='"'){cur+='"';i++}else q=false}else cur+=ch}else if(ch==='"'&&!cur)q=true;else if(ch===delim){row.push(cur);cur=''}
  else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cur);rows.push(row);row=[];cur=''}else cur+=ch}if(cur||row.length){row.push(cur);rows.push(row)}return rows.filter(r=>r.some(x=>x.trim()))}
async function importText(file){const raw=await file.text(),lines=raw.split(/\r?\n/),head=lines.filter(l=>l.startsWith('#')),body=lines.filter(l=>!l.startsWith('#')).join('\n'),hv=k=>(head.find(l=>l.toLowerCase().startsWith('#'+k+':'))||'').split(':').slice(1).join(':').trim();
  const first=body.split('\n')[0]||'',delim={tab:'\t',comma:',',semicolon:';',pipe:'|',space:' '}[hv('separator').toLowerCase()]||(first.includes('\t')?'\t':first.split(';').length>first.split(',').length?';':','),html=hv('html')==='true',tagCol=+(hv('tags column')||0),rows=parseDelim(body,delim);
  if(!rows.length)return alert('No rows found in this file.');
  const deck=h('input',{value:file.name.replace(/\.\w+$/,'')}),kind=h('select',{},Object.entries({basic:'Basic (front, back)',reverse:'Basic and reversed',cloze:'Cloze',typed:'Type the answer'}).map(([value,textContent])=>h('option',{value,textContent})));
  const el=modal(h('h2',{textContent:'Import '+rows.length+' rows'}),h('small',{textContent:'First column is the front, second the back'+(tagCol?', tags in column '+tagCol:'')+'.'}),bar(h('label',{},'Deck ',deck),h('label',{},'Type ',kind)),
    bar(B('Import',()=>{el.remove();const folder=ensureDeck(deck.value.trim()||'Imported');let n=0;for(const r of rows){const cell=i=>html?ankiText(r[i]||'',()=>''):(r[i]||'').trim(),front=cell(0);if(!front)continue;
      add({type:'card',kind:kind.value,front,back:cell(1),boxes:[],s:{},folder,tags:tagCol?(r[tagCol-1]||'').trim().split(/\s+/).filter(Boolean).map(x=>x.toLowerCase()):[]});n++}task('Import').done('Added '+n+' cards');decks()},'go'),B('Cancel',()=>el.remove())))}
function exportCards(){const seen=new Set,rows=[];allCards().forEach(x=>{if(seen.has(x.c.s)||!x.c.front)return;seen.add(x.c.s);rows.push([x.c.front,x.c.back||'',cardDeck(x),[...tagsOf(x.owner)].join(' ')])});
  const esc=t=>String(t).replace(/\t/g,' ').replace(/\r?\n/g,'<br>'),text='#separator:tab\n#html:true\n#tags column:4\n'+rows.map(r=>r.map(esc).join('\t')).join('\n');
  h('a',{href:URL.createObjectURL(new Blob([text],{type:'text/plain'})),download:'kintsu-cards.txt'}).click();task('Export').done(rows.length+' cards exported')}
const importPage=()=>[h('h2',{textContent:'Import'}),h('small',{textContent:'Anki: in Anki choose Export, format “Anki Deck Package (.apkg)”, and tick “Support older Anki versions”. Review history is imported too, which the FSRS optimizer can use.'}),
  bar(B('Anki deck (.apkg)',()=>pick('.apkg',f=>importApkg(f)),'go'),B('Text or CSV',()=>pick('.txt,.csv,.tsv',f=>importText(f)))),h('h2',{textContent:'Export'}),bar(B('Cards as text (Anki can import this)',exportCards))];
document.body.append(h('div',{id:'scrim',onclick:closeDrawer}));
SETTINGS.splice(5,0,{k:'import',label:'Import and export',icon:'upload',words:'anki apkg csv text export recycle bin deleted restore',page:importPage});
drawNav();

// ---- Android back button and the in-app back arrows share one screen stack
Object.assign(ICONS,{pause:'M8 5v14M16 5v14',undo:'M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3'});
const navStack=[];let restoring=false;
const sameArgs=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
for(const n of ['library','decks','note','reader','webreader','video','stats','browser','simulator','recycle','optimizer','editCard','cardList','settingsHome','study']){const f=globalThis[n];if(typeof f!=='function')continue;
  globalThis[n]=function(...a){if(!restoring&&!(n==='study'&&a[3])){const top=navStack[navStack.length-1],i=navStack.findLastIndex(e=>e[0]===n&&sameArgs(e[1],a));
    if(i>=0)navStack.length=i+1;else{navStack.push([n,a]);if(navStack.length>40)navStack.shift()}}return f.apply(this,a)}}
// opening a file that has cards due offers to review just those, over the page, so the place is kept
let chipOff=null;
const dueIn=src=>{const now=Date.now(),mine=live('card').filter(c=>c.ref===src.id&&!c.suspended).flatMap(c=>keysOf(c).map(key=>({c,key,owner:c}))),lines=src.type==='page'?lineCards(src).filter(c=>!c.suspended).flatMap(c=>keysOf(c).map(key=>({c,key,owner:c.owner}))):[];
  return unburied([...mine,...lines]).filter(({c,key})=>{const v=c.s?.[key];return!v?.due||!later(v,now)||(v.ivl===0&&v.due<=now+LEARN_AHEAD)})}; // never-studied cards count too
const onScreen=src=>navStack[navStack.length-1]?.[1][0]?.id===src.id;
function reviewDue(src){const el=h('dialog',{className:'revpop'});el.onclose=()=>el.remove();
  el.remove=()=>{Element.prototype.remove.call(el);dueMark(src)};
  document.body.append(el);el.showModal();study('',false,{id:src.id,type:src.type,title:nameOf(src),queue:dueIn(src)},{el,n:1e4,title:nameOf(src)})}
// a small count in the top bar for as long as the file has cards due; it goes when they are done
function dueMark(src){$('.duecount')?.remove();if(backCard)return;const top=main.querySelector('.bar.top'),n=onScreen(src)?dueIn(src).length:0;if(!top||!n||$('.revchip'))return;
  const b=B('',()=>{if(dueIn(src).length)reviewDue(src);else dueMark(src)},'ic duecount');b.title=b.ariaLabel=n+' to review';b.append(ico('cards',18),h('b',{textContent:n}));
  const sp=top.querySelector('.sp');sp?sp.before(b):top.append(b)}
// on opening, the chip asks; once ignored or hidden it shrinks into that count
function reviewChip(src){$('.revchip')?.remove();$('.duecount')?.remove();if(backCard||!onScreen(src))return;const q=dueIn(src);if(!q.length)return;if(chipOff===src.id)return dueMark(src);
  const r=main.getBoundingClientRect(),chip=h('div',{className:'revchip'},h('span',{textContent:q.length+' to review'}),
    B('Review',()=>{chip.remove();reviewDue(src)},'go'),
    I('x','Hide',()=>{chipOff=src.id;chip.remove();dueMark(src)}));
  chip.style.left=r.left+r.width/2+'px';main.append(chip);setTimeout(()=>{if(chip.isConnected){chip.remove();dueMark(src)}},12000)}
function closeTop(){if(document.body.classList.contains('drawer')){closeDrawer();return true}
  const dl=[...document.querySelectorAll('dialog[open]')].pop();if(!dl)return false;const ev=new Event('cancel',{cancelable:true});dl.dispatchEvent(ev);if(!ev.defaultPrevented){try{dl.close()}catch{}dl.remove()}return true}
function restoreScreen(){let e;while((e=navStack[navStack.length-1])&&(e[0]==='study'||e[1][0]?.deleted))navStack.pop();if(!e)return decks();restoring=true;try{globalThis[e[0]](...e[1])}finally{restoring=false}}
function goBack(fallback){if(closeTop())return;if(backCard)return backCard.go();if(navStack.length>1){navStack.pop();restoreScreen()}else fallback?.()}
history.replaceState({root:1},'');history.pushState({app:1},'');
addEventListener('popstate',()=>{history.pushState({app:1},'');if(closeTop())return;if(backCard)return backCard.go();if(navStack.length>1){navStack.pop();restoreScreen();return}history.go(-2)});

// percentage of the running sync, shown in Settings > Sync and storage

// ================= v34: Word and PowerPoint =================
// .docx and .pptx are converted to a readable page and opened in the same reader as saved web pages
// (highlights, annotations, bookmarks, contents, Link to card, themes). The original file is not kept.
Object.assign(ICONS,{slides:'M3 4h18M5 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4M12 15v5M8 20h8'});
const iconOf=i=>i.fmt==='pptx'?'slides':i.fmt==='docx'?'file':kindIcon[i.type];
const typeName=i=>i.fmt==='docx'?'Word document':i.fmt==='pptx'?'PowerPoint':look[i.type]?.[2]||'File';
const colourOf=i=>i.type==='video'?'#ff3b30':i.type==='pdf'?'#e5484d':i.fmt==='docx'?'#3b7de0':i.fmt==='pptx'?'#e8743b':({web:'#2a9d8f',page:'#7c6cf0',draw:'#d98a2b',folder:'#d9a02b',card:'#4a8fe0'})[i.type]||'#8a8a8a';
const tico=(i,sz=17)=>{const e=ico(iconOf(i),sz);e.style.color=colourOf(i);return e};
const ytThumb=i=>'https://i.ytimg.com/vi/'+i.yt+'/mqdefault.jpg';
function thumbEl(i,cls=''){const el=h('div',{className:'thumb '+cls}),ph=()=>el.replaceChildren(h('span',{className:'tph'},tico(i,30)));el.style.setProperty('--tc',colourOf(i));
  if(i.type==='pdf'){if(i.cover)el.append(h('img',{src:i.cover,alt:''}));else{ph();coverChain=coverChain.then(()=>doCover(i,el))}}
  else if(i.type==='video')el.append(h('img',{src:ytThumb(i),alt:'',loading:'lazy',onerror:ph}),h('span',{className:'tplay'},ico('play',14)));
  else ph();return el}
async function loadAny(urls){let err;for(const u of urls){try{await loadScript(u);return u}catch(e){err=e}}throw err}
let SQLBASE='';
async function needLibs(){if(!window.initSqlJs){const u=await loadAny(['sql-wasm.js','https://cdn.jsdelivr.net/npm/sql.js@1.8.0/dist/sql-wasm.js']);SQLBASE=u.replace(/sql-wasm\.js$/,'')}}
const OFFICE_ACCEPT='.docx,.pptx,.doc,.ppt,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation';
const escH=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const PAGE_CSS='body{font-family:Georgia,serif;line-height:1.6;max-width:46rem;margin:0 auto;padding:1rem}img{max-width:100%;height:auto}table{border-collapse:collapse;margin:.6em 0}td,th{border:1px solid #8888;padding:4px 8px;vertical-align:top}section.slide{margin:0 0 1.6em;padding-bottom:1em;border-bottom:1px solid #8884}.sn{color:#888;font:600 .78rem system-ui,sans-serif;text-transform:uppercase;letter-spacing:.05em;margin:0}.notes{margin-top:.8em;padding:.5em .8em;border-left:3px solid #8886;color:#777;font-size:.92em}';
const pageHtml=(title,body)=>'<!doctype html><html><head><meta charset="utf-8"><title>'+escH(title)+'</title><style>'+PAGE_CSS+'</style></head><body>'+body+'</body></html>';
async function importOffice(f,file){const ext=(file.name.match(/\.(\w+)$/)||[])[1]?.toLowerCase(),name=file.name.replace(/\.\w+$/,'');
  if(ext==='doc'||ext==='ppt')return alert('Old .'+ext+' files cannot be opened here. In '+(ext==='doc'?'Word':'PowerPoint')+' choose Save As, pick .'+ext+'x, then add that file.');
  if(ext!=='docx'&&ext!=='pptx')return alert('Please choose a .docx or .pptx file.');
  const t=task('Converting '+file.name);
  try{t.set(10,'Opening the file…');let body;
    if(ext==='docx'){t.set(30,'Reading the document…');body=await docxToHtml(await nativeZip(file))}
    else{t.set(30,'Reading the slides…');body=await pptxToHtml(await nativeZip(file),p=>t.set(30+p*60))}
    t.set(93,'Saving…');await savePage(f,pageHtml(name,body),name,{fmt:ext});t.done('Added '+name)}
  catch(e){t.fail(e.message||String(e))}}
// Presentation: one slide at a time on the whole screen. Swipe or tap the sides to move; tap the middle for controls.
async function presentSlides(list,start,done){
  const root=document.documentElement,was=!!document.fullscreenElement;if(!was)await root.requestFullscreen?.().catch(()=>{});
  screen.orientation?.lock?.('landscape').catch(()=>{});let lock=null;navigator.wakeLock?.request('screen').then(l=>lock=l).catch(()=>{});
  let i=Math.min(list.length-1,Math.max(0,start)),notesOn=false,timer,down=null,ended=false;
  const stage=h('div',{className:'pstage'}),sr=stage.attachShadow({mode:'open'}),holder=document.createElement('div'),num=h('span'),note=h('div',{className:'pnote',hidden:true}),
    nb=I('file','Speaker notes',()=>{notesOn=!notesOn;go(i);peek()}),bar_=h('div',{className:'presbar'},I('x','Close',()=>end()),num,nb),d=h('dialog',{className:'present'},stage,note,bar_);
  sr.innerHTML=SLIDE_CSS+'<style>.sl{border:0;border-radius:0}table{border-collapse:collapse}td{border:1px solid #8888;vertical-align:top}</style>';sr.append(holder);
  const ar=()=>{const s=list[i].querySelector('.sl').style.aspectRatio.split('/');return s[0]/(s[1]||1)||16/9},fit=()=>{stage.style.width=Math.min(innerWidth,innerHeight*ar())+'px'};
  const peek=()=>{bar_.classList.remove('off');clearTimeout(timer);timer=setTimeout(()=>bar_.classList.add('off'),2500)};
  const go=n=>{i=Math.min(list.length-1,Math.max(0,n));holder.replaceChildren(document.importNode(list[i].querySelector('.sl'),true));fit();num.textContent=(i+1)+' / '+list.length;
    const t=list[i].querySelector('.notes'),text=t?[...t.childNodes].slice(2).map(c=>c.nodeName==='BR'?'\n':c.textContent).join('').trim():'';nb.hidden=!text;note.textContent=text;note.hidden=!notesOn||!text};
  const key=e=>{const step={ArrowRight:1,ArrowDown:1,PageDown:1,' ':1,Enter:1,ArrowLeft:-1,ArrowUp:-1,PageUp:-1,Backspace:-1}[e.key];if(step&&!e.target.closest?.('button')){e.preventDefault();go(i+step)}};
  const onFs=()=>{if(!document.fullscreenElement)end()},entered=!was&&!!document.fullscreenElement;
  function end(){if(ended)return;ended=true;clearTimeout(timer);removeEventListener('resize',fit);document.removeEventListener('fullscreenchange',onFs);screen.orientation?.unlock?.();lock?.release().catch(()=>{});
    if(entered&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});try{d.close()}catch{}d.remove();done?.(i)}
  d.onpointerdown=e=>{down=e.target.closest('.presbar,.pnote')?null:[e.clientX,e.clientY]};
  d.onpointerup=e=>{if(!down)return;const dx=e.clientX-down[0],dy=e.clientY-down[1];down=null;
    if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))return go(i+(dx<0?1:-1));if(Math.hypot(dx,dy)>12)return;
    const x=e.clientX/innerWidth;x<.3?go(i-1):x>.7?go(i+1):bar_.classList.contains('off')?peek():bar_.classList.add('off')};
  d.addEventListener('cancel',e=>{e.preventDefault();end()});d.addEventListener('keydown',key);addEventListener('resize',fit);if(entered)document.addEventListener('fullscreenchange',onFs);
  document.body.append(d);d.showModal();d.focus();go(i);peek()}

// Slides are drawn as slides: every box keeps its place, colour and text size. Sizes are in cqw, so a slide scales with the screen.
const SLIDE_CSS='<style>body{padding:.4rem}section.slide{margin:0 0 .8em;padding-bottom:.6em}.sl{position:relative;container-type:inline-size;overflow:hidden;background:#fff;color:#000;border:1px solid #8884;border-radius:6px;font:1px/1.2 system-ui,sans-serif;-webkit-text-size-adjust:none;text-size-adjust:none;text-align:left}.sl *{box-sizing:border-box}.sl>*,.sl .bx{position:absolute;margin:0;padding:0}.sl h2,.sl p{margin:0;font:inherit}.sl p{white-space:pre-wrap;overflow-wrap:break-word}.sl .nw p{white-space:pre}.sl .tx{display:flex;flex-direction:column}.sl img{width:100%;height:100%;max-width:none}.sl table{margin:0;width:100%;height:100%;table-layout:fixed}.sl .side{writing-mode:vertical-rl;transform:rotate(180deg);white-space:nowrap;text-align:end;line-height:1;font-weight:600}.notes{font-size:.85em}</style>';
async function pptxToHtml(zip,prog){
  const xml=async p=>{const x=zip.file(p);return x?new DOMParser().parseFromString(await x.async('string'),'application/xml'):null},
    kids=(n,name)=>n?[...n.children].filter(c=>c.localName===name):[],kid=(n,...path)=>path.reduce((x,name)=>x&&kids(x,name)[0],n),all=(n,name)=>n?[...n.getElementsByTagName('*')].filter(c=>c.localName===name):[],
    relsOf=async p=>{const d=await xml(p.replace(/([^/]+)$/,'_rels/$1.rels')),m={};if(d)all(d.documentElement,'Relationship').forEach(r=>m[r.getAttribute('Id')]={target:r.getAttribute('Target'),type:r.getAttribute('Type')||''});return m},
    resolve=(base,t)=>{if(t.startsWith('/'))return t.slice(1);const parts=base.split('/').slice(0,-1);for(const seg of t.split('/')){if(seg==='..')parts.pop();else if(seg!=='.')parts.push(seg)}return parts.join('/')};
  const pres=await xml('ppt/presentation.xml');if(!pres)throw Error('This does not look like a PowerPoint (.pptx) file.');
  const prels=await relsOf('ppt/presentation.xml'),order=all(pres.documentElement,'sldId').map(s=>prels[s.getAttribute('r:id')]?.target).filter(Boolean).map(t=>resolve('ppt/presentation.xml',t));
  if(!order.length)throw Error('No slides found in this file.');
  const sz=all(pres.documentElement,'sldSz')[0],W=+sz?.getAttribute('cx')||12192000,H=+sz?.getAttribute('cy')||6858000,
    num=v=>Math.round(v*1000)/1000,cqw=emu=>num(emu/W*100)+'cqw',px=v=>num(v/W*100)+'%',py=v=>num(v/H*100)+'%';
  // a part (slide, layout, master) with its relations; layouts and masters are read once
  const cache=new Map,part=async p=>{if(!p)return null;if(!cache.has(p)){const d=await xml(p);cache.set(p,d&&{path:p,el:d.documentElement,rels:await relsOf(p)})}return cache.get(p)},
    linked=(x,type)=>{const r=x&&Object.values(x.rels).find(r=>r.type.endsWith('/'+type));return r?part(resolve(x.path,r.target)):null};
  let theme={},fonts={};
  const readTheme=async m=>{theme={};fonts={};const t=await linked(m,'theme');if(!t)return;const cs=all(t.el,'clrScheme')[0];if(cs)for(const c of cs.children){const v=c.firstElementChild;theme[c.localName]=v?.getAttribute('lastClr')||v?.getAttribute('val')}
    fonts={'+mj-lt':kid(all(t.el,'majorFont')[0],'latin')?.getAttribute('typeface'),'+mn-lt':kid(all(t.el,'minorFont')[0],'latin')?.getAttribute('typeface')}};
  // the colour inside a fill-like element, as CSS
  const color=n=>{const c=n&&[...n.children].find(x=>/Clr$/.test(x.localName));if(!c)return'';let v=c.getAttribute('val');
    if(c.localName==='sysClr')v=c.getAttribute('lastClr');else if(c.localName==='prstClr')v={black:'000000',white:'FFFFFF'}[v]||'808080';
    else if(c.localName==='schemeClr')v=theme[{tx1:'dk1',bg1:'lt1',tx2:'dk2',bg2:'lt2'}[v]||v];if(!/^[0-9a-f]{6}$/i.test(v||''))return'';
    let rgb=[0,2,4].map(i=>parseInt(v.slice(i,i+2),16));const mod=name=>{const e=kids(c,name)[0];return e?+e.getAttribute('val')/1e5:null},lm=mod('lumMod'),lo=mod('lumOff'),sh=mod('shade'),ti=mod('tint'),al=mod('alpha');
    rgb=rgb.map(x=>{if(lm!=null)x=x*lm+255*(lo||0);if(sh!=null)x*=sh;if(ti!=null)x=255-(255-x)*ti;return Math.round(Math.min(255,Math.max(0,x)))});
    return al!=null?'rgba('+rgb+','+num(al)+')':'#'+rgb.map(x=>x.toString(16).padStart(2,'0')).join('')};
  const fill=pr=>{if(!pr||kids(pr,'noFill')[0])return'';const g=kid(pr,'gradFill','gsLst');if(g){const stops=kids(g,'gs').map(s=>color(s)).filter(Boolean);if(stops.length>1)return'linear-gradient('+stops+')'}return color(kids(pr,'solidFill')[0])};
  const phOf=sp=>all(sp,'ph')[0],match=(x,ph)=>{if(!x||!ph)return null;const t=ph.getAttribute('type')||'body',i=ph.getAttribute('idx'),list=all(x.el,'sp').map(s=>[s,phOf(s)]).filter(p=>p[1]);
    const same=v=>v==='ctrTitle'?'title':v==='subTitle'||v==='obj'?'body':v;return(list.find(p=>i&&p[1].getAttribute('idx')===i)||list.find(p=>same(p[1].getAttribute('type')||'body')===same(t)))?.[0]||null};
  const xfrmOf=x=>{if(!x)return null;const o=kids(x,'off')[0],e=kids(x,'ext')[0];return o&&e?{x:+o.getAttribute('x'),y:+o.getAttribute('y'),w:+e.getAttribute('cx'),h:+e.getAttribute('cy'),rot:(+x.getAttribute('rot')||0)/60000,fh:x.getAttribute('flipH')==='1',fv:x.getAttribute('flipV')==='1'}:null};
  const place=(r,g)=>'left:'+px(g.x+r.x*g.sx)+';top:'+py(g.y+r.y*g.sy)+';width:'+px(r.w*g.sx)+';height:'+py(r.h*g.sy)+(r.rot?';transform:rotate('+r.rot+'deg)':'');
  const first=(list,f)=>{for(const x of list){if(!x)continue;const v=f(x);if(v!=null&&v!=='')return v}return null};
  // text: each setting comes from the run, else the box, else its layout and master
  const textHtml=(body,lists,defColor,scale)=>{let o='',auto=0;for(const p of kids(body,'p')){const pPr=kids(p,'pPr')[0],lvl=+(pPr?.getAttribute('lvl')||0),
      levels=[pPr,...lists.map(l=>kid(l,'lvl'+(lvl+1)+'pPr'))],defs=levels.map(l=>kid(l,'defRPr')),attr=(els,a)=>first(els,e=>e.getAttribute(a)),
      runs=[...p.children].filter(c=>['r','br','fld'].includes(c.localName));
      let html='',big=0;
      for(const r of runs){if(r.localName==='br'){html+='\n';continue}const rp=kids(r,'rPr')[0],chain=[rp,...defs],t=kids(r,'t')[0]?.textContent||'';if(!t)continue;
        const size=(+attr(chain,'sz')||1800)*scale,face=first(chain,e=>kids(e,'latin')[0]?.getAttribute('typeface'))||'',font=fonts[face]||face,
          col=first(chain,e=>color(kids(e,'solidFill')[0]))||defColor,spc=+attr(chain,'spc')||0,u=attr(chain,'u'),base=+attr(chain,'baseline')||0,
          weight=attr(chain,'b')==='1'?700:/black|heavy/i.test(font)?900:/extra ?bold/i.test(font)?800:/semi ?bold/i.test(font)?600:/bold/i.test(font)?700:/medium/i.test(font)?500:400;
        big=Math.max(big,size);
        let st='font-size:'+cqw(size*127*(base?.65:1))+';font-weight:'+weight;if(col)st+=';color:'+col;
        if(font)st+=";font-family:'"+font.replace(/['"<>;&\\]/g,'')+"','"+font.replace(/['"<>;&\\]/g,'').replace(/ (Extra ?Bold|Semi ?Bold|Bold|Medium|Black|Light)$/i,'')+"',system-ui,sans-serif";
        if(spc)st+=';letter-spacing:'+cqw(spc*127);if(attr(chain,'i')==='1')st+=';font-style:italic';if(u&&u!=='none')st+=';text-decoration:underline';if(base)st+=';vertical-align:'+(base>0?'super':'sub');
        if(attr(chain,'cap')==='all')st+=';text-transform:uppercase';html+='<span style="'+st+'">'+escH(t)+'</span>'}
      const end=(+kids(p,'endParaRPr')[0]?.getAttribute('sz')||+attr(defs,'sz')||1800)*scale;big||=end;
      const gap=name=>{const s=first(levels,l=>kids(l,name)[0]);if(!s)return'';const pts=kids(s,'spcPts')[0],pct=kids(s,'spcPct')[0];return pts?cqw(pts.getAttribute('val')*scale*127):pct?cqw(pct.getAttribute('val')/1e5*big*127*1.2):''};
      const ln=first(levels,l=>kids(l,'lnSpc')[0]),lpts=kid(ln,'spcPts'),lpct=kid(ln,'spcPct'),
        algn={ctr:'center',r:'right',just:'justify'}[attr(levels,'algn')],marL=+attr(levels,'marL')||0,indent=+attr(levels,'indent')||0;
      let st='font-size:'+cqw(big*127)+';line-height:'+(lpts?cqw(lpts.getAttribute('val')*scale*127):num((lpct?lpct.getAttribute('val')/1e5:1)*1.2));
      if(algn)st+=';text-align:'+algn;if(marL)st+=';padding-left:'+cqw(marL);if(indent)st+=';text-indent:'+cqw(indent);
      const before=gap('spcBef'),after=gap('spcAft');if(before)st+=';margin-top:'+before;if(after)st+=';margin-bottom:'+after;
      const bl=first(levels,l=>[...l.children].find(c=>/^bu(None|Char|AutoNum)$/.test(c.localName)));
      if(html&&bl&&bl.localName!=='buNone'){const mark=bl.localName==='buChar'?bl.getAttribute('char'):(++auto)+'.';html='<span style="display:inline-block;min-width:'+cqw(Math.max(-indent,big*127*.8))+';text-indent:0">'+escH(mark)+'</span>'+html}else if(!bl||bl.localName!=='buAutoNum')auto=0;
      o+='<p style="'+st+'">'+(html||'<br>')+'</p>'}return o};
  const boxText=(body,bodyPrs,lists,defColor,tag)=>{if(!body||!all(body,'t').some(t=>t.textContent.trim()))return null;const at=a=>first(bodyPrs,b=>b.getAttribute(a)),ins=(a,d)=>cqw(+(at(a)??d)),
      scale=(+first(bodyPrs,b=>kids(b,'normAutofit')[0]?.getAttribute('fontScale'))||1e5)/1e5,anchor={ctr:'center',b:'flex-end'}[at('anchor')];
    return{cls:'tx'+(at('wrap')==='none'?' nw':''),style:';padding:'+ins('tIns',45720)+' '+ins('rIns',91440)+' '+ins('bIns',45720)+' '+ins('lIns',91440)+(anchor?';justify-content:'+anchor:''),html:'<'+tag+'>'+textHtml(body,lists,defColor,scale)+'</'+tag+'>'}};
  const picture=async(c,x,r,g,style)=>{const blip=all(c,'blip')[0],rel=x.rels[blip?.getAttribute('r:embed')];if(!rel)return'';const path=resolve(x.path,rel.target),ext=path.split('.').pop().toLowerCase(),file=zip.file(path);
    if(!file||!MIME[ext]?.startsWith('image'))return'<div class="bx" style="'+style+'"><p style="font-size:1.6cqw">(picture not shown)</p></div>';
    const src='data:'+MIME[ext]+';base64,'+await file.async('base64'),cr=all(c,'srcRect')[0],[l,t,rr,b]=['l','t','r','b'].map(a=>(+cr?.getAttribute(a)||0)/1e5);
    const crop=l||t||rr||b?' style="position:relative;width:'+num(100/(1-l-rr))+'%;height:'+num(100/(1-t-b))+'%;left:'+num(-l*100/(1-l-rr))+'%;top:'+num(-t*100/(1-t-b))+'%"':'';
    return'<div style="'+style+(crop?';overflow:hidden':'')+'"><img src="'+src+'"'+crop+'></div>'};
  const table=(tbl,style)=>{const cols=kids(kids(tbl,'tblGrid')[0],'gridCol').map(c=>+c.getAttribute('w')),total=cols.reduce((a,b)=>a+b,0)||1;
    return'<div style="'+style+'"><table><colgroup>'+cols.map(w=>'<col style="width:'+num(w/total*100)+'%">').join('')+'</colgroup>'+kids(tbl,'tr').map(tr=>'<tr>'+kids(tr,'tc').map(tc=>{if(tc.getAttribute('hMerge')||tc.getAttribute('vMerge'))return'';
      const bg=fill(kids(tc,'tcPr')[0]),cs=tc.getAttribute('gridSpan'),rs=tc.getAttribute('rowSpan');
      return'<td'+(cs?' colspan="'+(+cs)+'"':'')+(rs?' rowspan="'+(+rs)+'"':'')+' style="padding:.4cqw .7cqw'+(bg?';background:'+bg:'')+'">'+textHtml(kids(tc,'txBody')[0],[kid(tc,'txBody','lstStyle')],'',1)+'</td>'}).join('')+'</tr>').join('')+'</table></div>'};
  // one shape tree; `own` is false for the layout and master, which only add their decorations
  const draw=async(node,x,ctx,g,own,found)=>{let o='';for(let c of node.children){if(c.localName==='AlternateContent'){const alt=kids(c,'Fallback')[0]||kids(c,'Choice')[0];if(alt)o+=await draw(alt,x,ctx,g,own,found);continue}
    const kind=c.localName;if(!['sp','cxnSp','pic','graphicFrame','grpSp'].includes(kind))continue;if(all(kids(c,'nvSpPr')[0]||kids(c,'nvPicPr')[0],'cNvPr')[0]?.getAttribute('hidden')==='1')continue;
    if(kind==='grpSp'){const xf=kid(c,'grpSpPr','xfrm'),r=xfrmOf(xf),co=kids(xf,'chOff')[0],ce=kids(xf,'chExt')[0];let ng=g;
      if(r&&co&&ce){const sx=g.sx*(r.w/(+ce.getAttribute('cx')||r.w||1)),sy=g.sy*(r.h/(+ce.getAttribute('cy')||r.h||1));ng={x:g.x+r.x*g.sx-(+co.getAttribute('x'))*sx,y:g.y+r.y*g.sy-(+co.getAttribute('y'))*sy,sx,sy}}
      o+=await draw(c,x,ctx,ng,own,found);continue}
    const ph=phOf(c);if(ph&&!own)continue;const type=ph?.getAttribute('type')||'';if(['dt','ftr','hdr','sldNum'].includes(type))continue;
    const lay=match(ctx.layout,ph),mas=match(ctx.master,ph),chain=[c,lay,mas].filter(Boolean),spPr=kids(c,'spPr')[0],
      r=first(chain,s=>xfrmOf(kid(s,'spPr','xfrm')||kids(s,'xfrm')[0]))||(ph?{x:W*.07,y:H*(/title/i.test(type)?.08:.3),w:W*.86,h:H*(/title/i.test(type)?.18:.62)}:null);
    if(!r)continue;const style=place(r,g);
    if(kind==='pic'){o+=await picture(c,x,r,g,style);found.n++;continue}
    if(kind==='graphicFrame'){const tbl=all(c,'tbl')[0];o+=tbl?table(tbl,style):'<div class="bx" style="'+style+';border:1px dashed #8888"><p style="font-size:1.6cqw;padding:1cqw">(chart or diagram not shown)</p></div>';found.n++;continue}
    if(own&&r.h>r.w*4&&all(c,'spcPts').some(e=>+e.getAttribute('val')<0)){const words=all(c,'t').map(t=>t.textContent.trim()).filter(Boolean).join(' '),rp=all(c,'rPr')[0];
      o+='<div class="side" style="'+style+';top:auto;height:auto;bottom:'+py(Math.max(H-(g.y+(r.y+r.h)*g.sy),H*.12))+';font-size:'+cqw((+rp?.getAttribute('sz')||800)*127)+';letter-spacing:'+cqw((+rp?.getAttribute('spc')||0)*127)+';color:'+(color(kids(rp,'solidFill')[0])||ctx.ink)+'">'+escH(words)+'</div>';continue}
    const prs=chain.map(s=>kids(s,'spPr')[0]),bg=first(prs,p=>p&&kids(p,'noFill')[0]?'none':fill(p)||null)||color(kid(c,'style','fillRef')),
      lnEl=first(prs,p=>kids(p,'ln')[0]),line=lnEl&&!kids(lnEl,'noFill')[0]?color(kids(lnEl,'solidFill')[0]):lnEl?'':color(kid(c,'style','lnRef')),lw=cqw(+lnEl?.getAttribute('w')||9525),
      geom=kid(spPr,'prstGeom')?.getAttribute('prst')||'';
    let box=style;
    if(geom==='line'||kind==='cxnSp'){if(!line)continue;const edge='max(1px,'+lw+') solid '+line;
      if(!r.h)o+='<div style="'+style+';border-top:'+edge+'"></div>';else if(!r.w)o+='<div style="'+style+';border-left:'+edge+'"></div>';
      else o+='<svg style="'+style+'" viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="0" y1="'+(r.fv?100:0)+'" x2="100" y2="'+(r.fv?0:100)+'" stroke="'+line+'" vector-effect="non-scaling-stroke"'+(r.fh?' transform="matrix(-1 0 0 1 100 0)"':'')+'/></svg>';continue}
    if(bg&&bg!=='none')box+=';background:'+bg;if(line)box+=';border:max(1px,'+lw+') solid '+line;if(geom==='ellipse')box+=';border-radius:50%';else if(geom==='roundRect')box+=';border-radius:'+cqw(Math.min(r.w*g.sx,r.h*g.sy)*.16);
    const isTitle=type==='title'||type==='ctrTitle',body=kids(c,'txBody')[0],mStyle=ctx.master&&kid(ctx.master.el,'txStyles',isTitle?'titleStyle':ph?'bodyStyle':'otherStyle'),
      lists=[kids(body,'lstStyle')[0],...[lay,mas].map(s=>s&&kid(s,'txBody','lstStyle')),mStyle,ph?null:ctx.defaults],bodyPrs=chain.map(s=>kid(s,'txBody','bodyPr')).filter(Boolean),
      t=own?boxText(body,bodyPrs,lists,color(kid(c,'style','fontRef'))||ctx.ink,isTitle?'h2':'div'):null;
    if(t){o+='<div class="'+t.cls+'" style="'+box+t.style+'">'+t.html+'</div>';found.n++;
      const words=all(body,'t').map(t=>t.textContent).join(' ').trim(),size=isTitle?1e9:Math.max(0,...all(body,'rPr').map(e=>+e.getAttribute('sz')||0));if(size>found.size&&words.length>2){found.size=size;found.title=words}}
    else if(box!==style)o+='<div style="'+box+'"></div>'}return o};
  const out=[];let n=0,seen=0;
  for(const sp of order){n++;prog?.(n/order.length);const x=await part(sp);if(!x)continue;cache.delete(sp);
    const layout=await linked(x,'slideLayout'),master=await linked(layout,'slideMaster');await readTheme(master);
    const bgEl=first([x,layout,master],p=>kid(p.el,'cSld','bg')),bg=fill(kid(bgEl,'bgPr'))||color(kids(bgEl,'bgRef')[0])||'#ffffff',
      ctx={layout,master,defaults:kid(pres.documentElement,'defaultTextStyle'),ink:theme.dk1?'#'+theme.dk1:'#000000'},found={n:0,size:0,title:''},g={x:0,y:0,sx:1,sy:1};
    let html='';const bgBlip=kid(bgEl,'bgPr','blipFill');if(bgBlip){const owner=[x,layout,master].find(p=>p&&kid(p.el,'cSld','bg')===bgEl);html+=await picture(bgBlip,owner,null,g,'left:0;top:0;width:100%;height:100%')}
    const decor={n:0,size:0,title:''};
    for(const p of [x.el.getAttribute('showMasterSp')==='0'||layout?.el.getAttribute('showMasterSp')==='0'?null:master,x.el.getAttribute('showMasterSp')==='0'?null:layout])if(p){const t=kid(p.el,'cSld','spTree');if(t)html+=await draw(t,p,ctx,g,false,decor)}
    const tree=kid(x.el,'cSld','spTree');if(tree)html+=await draw(tree,x,ctx,g,true,found);
    let notes='';const nd=await linked(x,'notesSlide');if(nd){notes=all(nd.el,'sp').filter(s=>phOf(s)?.getAttribute('type')==='body').flatMap(s=>kids(kids(s,'txBody')[0],'p')).map(p=>all(p,'t').map(t=>t.textContent).join('').trim()).filter(Boolean).join('\n')}
    if(found.n||notes||bgBlip)seen++;
    out.push('<section class="slide" data-t="'+escH(found.title.slice(0,80)).replace(/"/g,'&quot;')+'"><p class="sn">Slide '+n+'</p><div class="sl" style="aspect-ratio:'+W+'/'+H+';background:'+bg+'">'+html+'</div>'+(notes?'<div class="notes"><b>Notes</b><br>'+escH(notes).replace(/\n/g,'<br>')+'</div>':'')+'</section>')}
  if(!seen)throw Error('No readable text or pictures were found in this presentation.');return SLIDE_CSS+out.join('')}

// ================= v35: no downloads needed for Word, PowerPoint and Anki files =================
// .docx / .pptx / .apkg are zip files: this reads them with the browser's own decompressor.
async function nativeZip(src){const buf=src instanceof Uint8Array?src:new Uint8Array(src.arrayBuffer?await src.arrayBuffer():src),dv=new DataView(buf.buffer,buf.byteOffset,buf.byteLength),td=new TextDecoder();
  let e=buf.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('This is not a valid Office or zip file.');
  const n=dv.getUint16(e+10,true),entries=new Map;let p=dv.getUint32(e+16,true);
  for(let i=0;i<n;i++){if(dv.getUint32(p,true)!==0x02014b50)break;const nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true);
    entries.set(td.decode(buf.subarray(p+46,p+46+nl)),{method:dv.getUint16(p+10,true),csize:dv.getUint32(p+20,true),off:dv.getUint32(p+42,true)});p+=46+nl+xl+cl}
  const bytes=async en=>{const o=en.off,start=o+30+dv.getUint16(o+26,true)+dv.getUint16(o+28,true),raw=buf.subarray(start,start+en.csize);if(en.method===0)return raw;if(en.method!==8)throw Error('This file uses a zip compression that is not supported.');
    return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())};
  const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
  return{file:name=>{const en=entries.get(name);return en?{async:async t=>{const u=await bytes(en);return t==='string'?td.decode(u):t==='base64'?b64(u):u}}:null}}}
// Word document: headings, bold/italic/underline, lists, tables, links and pictures
async function docxToHtml(zip){
  const xml=async p=>{const x=zip.file(p);return x?new DOMParser().parseFromString(await x.async('string'),'application/xml'):null},
    kids=(n,name)=>[...n.children].filter(c=>c.localName===name),all=(n,name)=>[...n.getElementsByTagName('*')].filter(c=>c.localName===name),attr=(n,a)=>n?.getAttribute('w:'+a);
  const doc=await xml('word/document.xml'),body=doc&&kids(doc.documentElement,'body')[0];if(!body)throw Error('This does not look like a Word (.docx) file.');
  const rels={},rd=await xml('word/_rels/document.xml.rels');if(rd)all(rd.documentElement,'Relationship').forEach(r=>rels[r.getAttribute('Id')]={target:r.getAttribute('Target')});
  const styles={},sd=await xml('word/styles.xml');if(sd)all(sd.documentElement,'style').forEach(s=>{const np=all(s,'numPr')[0];styles[attr(s,'styleId')]={name:(attr(kids(s,'name')[0],'val')||'').toLowerCase(),num:np?{id:attr(kids(np,'numId')[0],'val'),lvl:+(attr(kids(np,'ilvl')[0],'val')||0)}:null}});
  const nums={},nd=await xml('word/numbering.xml');if(nd){const abs={};all(nd.documentElement,'abstractNum').forEach(a=>{const lv={};kids(a,'lvl').forEach(l=>lv[attr(l,'ilvl')]=attr(kids(l,'numFmt')[0],'val'));abs[attr(a,'abstractNumId')]=lv});
    all(nd.documentElement,'num').forEach(n=>nums[attr(n,'numId')]=abs[attr(kids(n,'abstractNumId')[0],'val')]||{})}
  const listTag=(id,lvl)=>{const f=nums[id]?.[lvl];return!f||f==='bullet'||f==='none'?'ul':'ol'};
  const pic=async node=>{const id=all(node,'blip')[0]?.getAttribute('r:embed')||all(node,'imagedata')[0]?.getAttribute('r:id'),rel=rels[id];if(!rel)return'';
    const path=rel.target.startsWith('/')?rel.target.slice(1):'word/'+rel.target,ext=path.split('.').pop().toLowerCase(),f=zip.file(path);
    return f&&MIME[ext]?.startsWith('image')?'<img src="data:'+MIME[ext]+';base64,'+await f.async('base64')+'">':'<i>(picture not shown)</i>'};
  const run=async r=>{let o='';for(const c of r.children){const ln=c.localName;if(ln==='t')o+=escH(c.textContent);else if(ln==='tab')o+='&emsp;';else if(ln==='br'||ln==='cr')o+='<br>';else if(ln==='drawing'||ln==='pict')o+=await pic(c)}
    const rp=kids(r,'rPr')[0];if(!o||!rp)return o;const on=n=>{const e=kids(rp,n)[0];return e&&!['0','false','none'].includes(attr(e,'val'))};
    if(on('b'))o='<b>'+o+'</b>';if(on('i'))o='<i>'+o+'</i>';if(on('u'))o='<u>'+o+'</u>';if(on('strike'))o='<s>'+o+'</s>';const va=attr(kids(rp,'vertAlign')[0],'val');if(va==='superscript')o='<sup>'+o+'</sup>';if(va==='subscript')o='<sub>'+o+'</sub>';if(on('highlight'))o='<mark>'+o+'</mark>';return o};
  const inline=async p=>{let o='';for(const c of p.children){const ln=c.localName;if(ln==='r')o+=await run(c);else if(ln==='hyperlink'){let t='';for(const r of kids(c,'r'))t+=await run(r);const rel=rels[c.getAttribute('r:id')];o+=rel&&/^https?:/i.test(rel.target)?'<a href="'+escH(rel.target)+'">'+t+'</a>':t}
    else if(ln==='sdt'||ln==='smartTag'||ln==='ins')o+=await inline(kids(c,'sdtContent')[0]||c)}return o};
  const out=[];let list=null;const close=()=>{if(list){out.push('</'+list+'>');list=null}};
  const para=async p=>{const pp=kids(p,'pPr')[0],st=styles[attr(pp&&kids(pp,'pStyle')[0],'val')]||{name:''},np=pp&&kids(pp,'numPr')[0],num=np?{id:attr(kids(np,'numId')[0],'val'),lvl:+(attr(kids(np,'ilvl')[0],'val')||0)}:st.num,html=await inline(p);
    if(!html.replace(/<[^>]+>/g,'').trim()&&!/<img/.test(html))return;const hm=/^heading (\d)/.exec(st.name);
    if(num&&num.id&&num.id!=='0'&&!hm){const tag=listTag(num.id,num.lvl);if(list!==tag){close();out.push('<'+tag+'>');list=tag}out.push('<li style="margin-left:'+num.lvl*1.4+'em">'+html+'</li>');return}
    close();if(hm){const l=Math.min(6,+hm[1]);out.push('<h'+l+'>'+html+'</h'+l+'>')}else if(st.name==='title')out.push('<h1 class="title">'+html+'</h1>');else if(st.name==='subtitle')out.push('<p class="subtitle">'+html+'</p>');else out.push('<p>'+html+'</p>')};
  const table=async t=>{close();let o='<table>';for(const tr of kids(t,'tr')){o+='<tr>';for(const tc of kids(tr,'tc')){const pr=kids(tc,'tcPr')[0],span=+(attr(pr&&kids(pr,'gridSpan')[0],'val')||1),vm=pr&&kids(pr,'vMerge')[0];if(vm&&attr(vm,'val')!=='restart')continue;
    const cell=[];for(const p of kids(tc,'p'))cell.push(await inline(p));o+='<td'+(span>1?' colspan="'+span+'"':'')+'>'+cell.filter(Boolean).join('<br>')+'</td>'}o+='</tr>'}out.push(o+'</table>')};
  const walk=async node=>{for(const c of node.children){const ln=c.localName;if(ln==='p')await para(c);else if(ln==='tbl')await table(c);else if(ln==='sdt'){const sc=kids(c,'sdtContent')[0];if(sc)await walk(sc)}}};
  await walk(body);close();const html=out.join('');if(!html.replace(/<[^>]+>/g,'').trim()&&!/<img/.test(html))throw Error('This document has no readable content.');return html}

// ================= v35: cloze repair + whiteboard =================
// Any card whose front has {{c1::...}} is a cloze card, whichever type was picked when it was made.
const isClozeText=t=>/\{\{c\d+::[\s\S]*?\}\}/.test(t||'');
function fixCardKind(c){if((c.kind==='basic'||!c.kind)&&isClozeText(c.front)){c.kind='cloze';if(c.s?.f){const k=[...c.front.matchAll(/\{\{c(\d+)::/g)].map(m=>m[1])[0];if(k&&!c.s[k])c.s[k]=c.s.f;delete c.s.f}return true}return false}
function migrateClozeKinds(){live('card').forEach(c=>{if(fixCardKind(c))save(c,1)})}
// ---- whiteboard: draw on top of the card while reviewing (cleared for every new card)
Object.assign(ICONS,{pen:'M4 20l4-1L19 8a2.1 2.1 0 0 0-3-3L5 16zM14 7l3 3',eraser:'M20 20H9L4 15a2 2 0 0 1 0-2.8l8-8a2 2 0 0 1 2.8 0l5 5a2 2 0 0 1 0 2.8L13 20'});
let wbOn=PG('wbOn',false);
function whiteboard(){const cv=h('canvas',{className:'wb'}),ctx=cv.getContext('2d'),strokes=[],colors={ink:getComputedStyle(document.body).color||'#ddd',red:'#ff5a5f',blue:'#4da3ff',green:'#4cc38a',yellow:'#ffd54a'};let cur=null,color='ink',erase=false;
  const dpr=()=>devicePixelRatio||1,line=s=>{if(!ctx)return;const d=dpr();ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.globalCompositeOperation=s.erase?'destination-out':'source-over';ctx.strokeStyle=s.color;ctx.lineWidth=s.w*d;ctx.beginPath();
    s.pts.forEach(([x,y],i)=>i?ctx.lineTo(x*d,y*d):ctx.moveTo(x*d,y*d));if(s.pts.length===1)ctx.lineTo(s.pts[0][0]*d+.1,s.pts[0][1]*d);ctx.stroke();ctx.restore()};
  const redraw=()=>{if(!ctx)return;ctx.clearRect(0,0,cv.width,cv.height);strokes.forEach(line);cv.dataset.strokes=strokes.length},
    fit=()=>{const r=cv.getBoundingClientRect(),d=dpr();if(r.width&&(cv.width!==Math.round(r.width*d)||cv.height!==Math.round(r.height*d))){cv.width=r.width*d;cv.height=r.height*d;redraw()}},at=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  cv.onpointerdown=e=>{cv.setPointerCapture?.(e.pointerId);cur={pts:[at(e)],color:colors[color],erase,w:erase?22:e.pointerType==='pen'?3.5:3};strokes.push(cur);line(cur);cv.dataset.strokes=strokes.length;e.preventDefault()};
  cv.onpointermove=e=>{if(!cur)return;cur.pts.push(at(e));line({...cur,pts:cur.pts.slice(-2)});e.preventDefault()};cv.onpointerup=cv.onpointercancel=()=>{cur=null};
  const dot=c=>{const b=h('button',{className:'wbc'+(c===color?' on':''),title:c,onclick:()=>{color=c;erase=false;tools.querySelectorAll('.wbc').forEach(x=>x.classList.toggle('on',x===b&&!erase));er.classList.remove('go')}});b.style.background=colors[c];return b};
  const er=I('eraser','Eraser',()=>{erase=!erase;er.classList.toggle('go',erase);tools.querySelectorAll('.wbc').forEach(x=>x.classList.toggle('on',!erase&&x.title===color))});
  const tools=h('div',{className:'wbtools'},['ink','red','blue','green','yellow'].map(dot),er,I('undo','Undo stroke',()=>{strokes.pop();redraw()}),I('trash','Clear',()=>{strokes.length=0;redraw()}));
  const wrap=h('div',{className:'wbwrap'},cv,tools);if(window.ResizeObserver)new ResizeObserver(fit).observe(cv);requestAnimationFrame(fit);return wrap}

// ================= v36: About and Update, Settings list, Keep screen on =================
Object.assign(ICONS,{info:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zM12 8h.01M11 12h1v5h1'});
// keep the screen on while reviewing (Settings > Study)
let wl=null;const setAwake=on=>{PS('keepOn',on);if(on)keepAwake();else{wl?.release?.();wl=null}};
async function keepAwake(force){if(!(force||PG('keepOn',false))||wl||!navigator.wakeLock)return;try{wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>wl=null)}catch{}}
setInterval(()=>{if(!document.hidden&&wl&&!document.querySelector('.sheet.review,.reader,.vsplit')){wl.release?.();wl=null}},3000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&document.querySelector('.sheet.review'))keepAwake()});
// ---- updates: replace the app files without touching your data
const remoteVersion=async()=>{const r=await fetch('sw.js?x='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('Could not reach the server.');const m=/kintsu-v(\d+)/.exec(await r.text());if(!m)throw Error('Could not read the latest version.');return+m[1]};
let updating=false;const hadCtl=!!navigator.serviceWorker?.controller;
async function updateApp(){const t=task('Updating Kintsu');updating=true;
  try{t.set(10,'Fetching the new version…');const want=await remoteVersion();localStorage.setItem('updWant',want);
    // refresh the browser's own copies first, so no stale file is picked up
    await Promise.all(['./','index.html','app.js','sw.js','manifest.json','CHANGES.md'].map(u=>fetch(u,{cache:'reload'}).catch(()=>0)));
    const reg=await navigator.serviceWorker?.getRegistration();
    if(reg){t.set(45,'Installing…');
      const swapped=new Promise(r=>{navigator.serviceWorker.addEventListener('controllerchange',()=>r(true),{once:true});setTimeout(()=>r(false),8000)});
      await reg.update().catch(()=>{});
      if(!await swapped){t.set(75,'Cleaning up…');for(const k of await caches.keys())if(k.startsWith('kintsu-v'))await caches.delete(k);await reg.unregister()}}
    t.set(95,'Restarting…');t.done('Updated');setTimeout(()=>location.reload(),300)}
  catch(e){updating=false;t.fail(e.message||String(e))}}
async function reinstallApp(){const t=task('Reinstalling app files');updating=true;
  try{t.set(25,'Clearing the old app files…');for(const k of await caches.keys())if(k.startsWith('kintsu-v'))await caches.delete(k);t.set(55,'Fetching fresh copies…');await Promise.all(['./','index.html','app.js','sw.js','manifest.json'].map(u=>fetch(u,{cache:'reload'}).catch(()=>0)));
    t.set(85,'Restarting…');await(await navigator.serviceWorker?.getRegistration())?.unregister();t.done('Reloading');setTimeout(()=>location.reload(),300)}catch(e){updating=false;t.fail(e.message||String(e))}}
function updateBanner(msg,label,fn){$('#updbar')?.remove();const b=h('div',{id:'updbar',className:'updbar'},h('span',{textContent:msg}),B(label,()=>{b.remove();fn()},'go'),B('Later',()=>b.remove()));document.body.append(b)}
navigator.serviceWorker?.addEventListener('controllerchange',()=>{if(hadCtl&&!updating)updateBanner('Kintsu was updated in the background','Reload',()=>location.reload())});
{const w=+localStorage.getItem('updWant');if(w&&APP_VERSION>=w)localStorage.removeItem('updWant');else if(w&&!sessionStorage.getItem('updRetry')){sessionStorage.setItem('updRetry',1);setTimeout(reinstallApp,1500)}}
if(PG('autoUpdate',true))setTimeout(()=>{if(navigator.onLine!==false)remoteVersion().then(v=>{if(v>APP_VERSION)updateBanner('Update v'+v+' is available','Update',updateApp)}).catch(()=>{})},4000);
async function whatsNew(){let txt;try{const r=await fetch('CHANGES.md?x='+Date.now(),{cache:'no-store'});if(!r.ok)throw 0;txt=await r.text()}catch{txt='The change log is not available right now. It is in CHANGES.md next to the app files.'}
  const parts=txt.split(/\n(?=## v)/),body=parts.length>1?parts.slice(1,4).join('\n'):txt,m=modal(h('h2',{textContent:'What’s new'}),h('pre',{className:'changes',textContent:body}),B('Close',()=>m.remove()))}
function aboutSettings(){const status=h('div',{className:'ustat'}),stat=(n,l)=>h('div',{className:'astat'},h('b',{textContent:n}),h('small',{textContent:l})),
  store=h('div',{className:'astore'},h('small',{textContent:'Storage on this device'})),
  cnt=[live('card').length,live('page').length,live().filter(i=>['pdf','web','video'].includes(i.type)).length];
  navigator.storage?.estimate?.().then(e=>{const q=e.quota||0,u=e.usage||0;store.replaceChildren(h('div',{className:'sarow'},h('small',{textContent:'Storage on this device'}),h('small',{textContent:mb(u)+(q?' · '+Math.max(0.1,u/q*100).toFixed(1)+'%':'')})),q?h('progress',{max:q,value:u}):null)}).catch(()=>store.replaceChildren());
  const check=async()=>{status.replaceChildren(h('small',{textContent:'Checking…'}));try{const v=await remoteVersion();status.replaceChildren(v>APP_VERSION?h('div',{className:'upnew'},h('b',{textContent:'Update available: v'+v}),B('Update now',updateApp,'go')):h('div',{className:'upok'},ico('check',16),h('span',{textContent:'You have the newest version'})))}catch(e){status.replaceChildren(h('small',{textContent:(navigator.onLine===false?'You are offline. ':'')+(e.message||'')}))}};
  const offline=!!navigator.serviceWorker?.controller;
  return[h('section',{className:'scard hero'},h('img',{src:'icon-192.png',alt:'',className:'aicon'}),h('div',{},h('h2',{textContent:'Kintsu'}),h('span',{className:'vpill',textContent:'Version '+APP_VERSION}),h('span',{className:'vpill '+(offline?'ok':''),textContent:offline?'Works offline':'Offline after first load'}))),
    h('div',{className:'astats'},stat(cnt[0],'Cards'),stat(cnt[1],'Papers'),stat(cnt[2],'Resources')),
    h('section',{className:'scard'},store),
    h('section',{className:'scard'},h('b',{className:'stitle',textContent:'Updates'}),h('small',{textContent:'Updating replaces only the app files. Your cards, papers and PDFs stay on this device.'}),status,
      bar(B('Check for updates',check,'go'),B('What’s new',whatsNew)),toggle('Check for updates automatically','autoUpdate',true)),
    h('details',{className:'scard adv'},h('summary',{textContent:'Troubleshooting'}),h('small',{textContent:'If something looks out of date, reinstall the app files. Your data is kept. Do not use “clear site data” in the browser, because that erases your library on this device.'}),bar(B('Reinstall app files',()=>confirm('Reinstall the app files? Your data is kept.')&&reinstallApp())))]}
// ---- settings: a list with an icon, a title and a one-line summary for each section
SETTINGS.length=0;SETTINGS.push(
  {k:'study',label:'Study',icon:'cards',sub:'Scheduling · Learning steps',words:'fsrs retention learning relearning steps leech gatekeeper bury related cards reversed keep screen on awake simulator optimizer',
    page:()=>[settings(),h('h2',{textContent:'Tools'}),bar(B('FSRS simulator',simulator),B('FSRS optimizer',optimizer))]},
  {k:'sync',label:'Sync',icon:'cloud',sub:'Google Drive · Usage · Cleanup',words:'google drive sync usage space cleanup unused files client id',page:()=>[syncSettings(),driveMeter(),cleanupSettings(),syncAdvanced()]},
  {k:'appearance',label:'Appearance',icon:'palette',sub:'Theme · Colour · Font · Text size',words:'theme dark light amoled accent colour font text size card zoom roundness',page:themeSettings},
  {k:'editor',label:'Editor',icon:'pencil',sub:'Slash menu · Toolbar buttons',words:'toolbar buttons icons keyboard slash menu reading mode',page:editorSettings},
  {k:'keys',label:'Controls',icon:'keyboard',sub:'Gestures · Keyboard',words:'shortcuts keys swipe gestures',page:()=>[shortcutSettings()]},
  {k:'import',label:'Import and export',icon:'upload',sub:'Anki · Text',words:'anki apkg csv text export',page:importPage},
  {k:'backup',label:'Backups',icon:'download',sub:'Folder · Restore',words:'backup restore folder export',page:backupSettings},
  {k:'about',label:'About',icon:'info',sub:'Version · Updates · What’s new',words:'about version update upgrade check reinstall cache storage changes',page:aboutSettings});
function settingsHome(k){const sec=k&&SETTINGS.find(x=>x.k===k);
  if(sec)return show(h('div',{className:'sheet'},h('div',{className:'bar top'},I('arrow-left','Back',()=>goBack(()=>settingsHome())),h('h2',{textContent:sec.label})),h('div',{className:'scontent'},...[sec.page()].flat(Infinity).filter(x=>x||x===0))));
  const list=h('div'),q=h('input',{className:'pill',placeholder:'Search settings…',oninput:()=>fill()}),fill=()=>{const t=q.value.trim().toLowerCase();list.replaceChildren(...SETTINGS.filter(x=>!t||(x.label+' '+x.sub+' '+x.words).toLowerCase().includes(t)).map(x=>
    h('button',{className:'arow',onclick:()=>settingsHome(x.k)},ico(x.icon,24),h('span',{},h('b',{textContent:x.label}),h('small',{textContent:x.sub})))))};
  show(h('div',{className:'sheet'},h('div',{className:'bar top'},I('arrow-left','Back',()=>goBack(()=>decks()))),h('h1',{textContent:'Settings'}),q,list));fill()}

// ================= v37: Markdown papers, Share, Drawing, Tasks =================
Object.assign(ICONS,{share:'M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7',markdown:'M3 6h18v12H3zM6 15V9l2.5 3L11 9v6M16 9v6M14 13l2 2 2-2',
  dline:'M5 19L19 5',darrow:'M5 19L19 5M10 5h9v9',drect:'M5 6h14v12H5z',dcircle:'M12 5c4.4 0 8 3.1 8 7s-3.6 7-8 7-8-3.1-8-7 3.6-7 8-7z',dtext:'M5 6V4h14v2M12 4v16M9 20h6',
  dhand:'M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a5 5 0 0 1-4-2l-3-4a1.5 1.5 0 0 1 2.3-1.8L8 14',
  redo:'M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h3',tasks:'M4 6l2 2 3-3M4 14l2 2 3-3M12 7h9M12 15h9',dfit:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'});
// ---- Markdown <-> outline blocks (keeps card scheduling when lines are edited)
const toMd=bs=>bs.map(b=>!b.t.trim()?'':'  '.repeat(b.d)+(/^#/.test(b.t)?'':'- ')+b.t.replace(/\n/g,' ')).join('\n');

// ---- Share / download
async function exportOf(it){const clean=s=>(s||'item').replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim().slice(0,80)||'item';
  if(it.type==='pdf'||it.type==='web'){const d=await fileData(it.src);if(!d)throw Error('The file has not reached this device yet. Sync first.');const b=await(await fetch(d)).blob(),pdf=it.type==='pdf';
    return{blob:new Blob([b],{type:pdf?'application/pdf':'text/html'}),name:clean(nameOf(it).replace(/\.(pdf|html?|docx?|pptx?)$/i,''))+(pdf?'.pdf':'.html')}}
  if(it.type==='page')return{blob:new Blob([(it.title?'# '+it.title+'\n\n':'')+(it.md??toMd(it.blocks))],{type:'text/markdown'}),name:clean(it.title)+'.md'};
  if(it.type==='draw'){const c=drawPng(it);if(!c)throw Error('This drawing is empty.');return{blob:await new Promise(ok=>c.toBlob(ok,'image/png')),name:clean(nameOf(it))+'.png'}}
  throw Error('Nothing to share for this item.')}
async function shareItem(it,dl){try{
  if(it.type==='video'){const url='https://youtu.be/'+it.yt;if(navigator.share)return await navigator.share({title:it.title,url});await navigator.clipboard.writeText(url);return alert('Link copied.')}
  const {blob,name}=await exportOf(it),file=new File([blob],name,{type:blob.type});
  if(!dl&&navigator.canShare?.({files:[file]}))return await navigator.share({files:[file],title:name});
  const a=h('a',{href:URL.createObjectURL(blob),download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4e4);
  if(!dl)alert('Sharing files is not available in this browser, so it was downloaded instead.')}catch(e){if(e.name!=='AbortError')alert(e.message)}}
function shareActions(it){if(!['pdf','web','page','draw','video'].includes(it.type))return[];
  return[{icon:'share',q:1,short:'Share',label:it.type==='web'&&it.fmt?'Share (converted web page)':it.type==='page'?'Share as Markdown':it.type==='video'?'Share link':'Share',fn:()=>shareItem(it)},it.type!=='video'&&{q:1,short:'Download',icon:'download',label:it.type==='page'?'Download Markdown':it.type==='draw'?'Download picture':'Download',fn:()=>shareItem(it,1)}].filter(Boolean)}
// ---- Drawing board (Excalidraw style): select/move/resize, shapes, text, sticky notes, tasks, papers, PDFs, links, pictures
const HAND="'Segoe Print','Bradley Hand','Comic Sans MS',cursive",imgCache=new Map;
const askText=(title,val,fn,multi=true)=>{const ta=h(multi?'textarea':'input',{value:val||'',rows:5,placeholder:title});const m=modal(h('h3',{textContent:title}),ta,bar(B('Save',()=>{const v=ta.value.trim();m.close();if(v)fn(v)},'go'),B('Cancel',()=>m.close())));setTimeout(()=>ta.focus(),50);return m};
const wrapText=(ctx,t,w)=>{const out=[];for(const para of String(t).split('\n')){let line='';for(const word of para.split(' ')){const test=line?line+' '+word:word;if(line&&ctx.measureText(test).width>w){out.push(line);line=word}else line=test}out.push(line)}return out};
const isBox=o=>o.k==='sticky'||o.k==='embed'||o.k==='image';
function bbox(o){if(o.pts){let x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;o.pts.forEach(q=>{x1=Math.min(x1,q[0]);y1=Math.min(y1,q[1]);x2=Math.max(x2,q[0]);y2=Math.max(y2,q[1])});return{x1,y1,x2,y2}}
  if(o.a)return{x1:Math.min(o.a[0],o.b[0]),y1:Math.min(o.a[1],o.b[1]),x2:Math.max(o.a[0],o.b[0]),y2:Math.max(o.a[1],o.b[1])};
  if(o.k==='text'){const L=o.t.split('\n'),s=o.s||20;return{x1:o.x,y1:o.y,x2:o.x+Math.max(1,...L.map(l=>l.length))*s*.55,y2:o.y+L.length*s*1.25}}
  return{x1:o.x,y1:o.y,x2:o.x+o.w,y2:o.y+o.h}}
function boundsOf(objs){let r=null;for(const o of objs){const b=bbox(o);r=r?{x1:Math.min(r.x1,b.x1),y1:Math.min(r.y1,b.y1),x2:Math.max(r.x2,b.x2),y2:Math.max(r.y2,b.y2)}:b}return r}
function moveObj(o,dx,dy){if(o.pts)o.pts=o.pts.map(q=>[q[0]+dx,q[1]+dy]);else if(o.a){o.a=[o.a[0]+dx,o.a[1]+dy];o.b=[o.b[0]+dx,o.b[1]+dy]}else{o.x+=dx;o.y+=dy}}
function scaleObj(o,ox,oy,sx,sy){const f=q=>[ox+(q[0]-ox)*sx,oy+(q[1]-oy)*sy];if(o.pts)o.pts=o.pts.map(f);else if(o.a){o.a=f(o.a);o.b=f(o.b)}else{o.x=ox+(o.x-ox)*sx;o.y=oy+(o.y-oy)*sy;if(isBox(o)){o.w=Math.max(40,o.w*sx);o.h=Math.max(30,o.h*sy)}else o.s=Math.max(8,(o.s||20)*Math.max(sx,sy))}}
const BINDABLE=['rect','diamond','ellipse','sticky','embed','image','text'],idOf=o=>o.id||(o.id=Math.random().toString(36).slice(2,9)),ctrOf=o=>{const b=bbox(o);return[(b.x1+b.x2)/2,(b.y1+b.y2)/2]};
function edgePt(o,to){const b=bbox(o),cx=(b.x1+b.x2)/2,cy=(b.y1+b.y2)/2,hw=Math.max(1,(b.x2-b.x1)/2),hh=Math.max(1,(b.y2-b.y1)/2);let dx=to[0]-cx,dy=to[1]-cy;if(!dx&&!dy)dx=1;const L=Math.hypot(dx,dy);
  const t=o.k==='ellipse'?1/Math.hypot(dx/hw,dy/hh):o.k==='diamond'?1/(Math.abs(dx)/hw+Math.abs(dy)/hh):Math.min(hw/Math.max(Math.abs(dx),1e-9),hh/Math.max(Math.abs(dy),1e-9));
  return[cx+dx*(t+5/L),cy+dy*(t+5/L)]}
const snapOf=o=>JSON.parse(JSON.stringify(o)),restoreObj=(o,s)=>{for(const k of Object.keys(o))delete o[k];Object.assign(o,JSON.parse(JSON.stringify(s)))};
function nearObj(o,x,y,r){const d=(ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/l)):0;return Math.hypot(x-ax-t*dx,y-ay-t*dy)};
  const inside=b=>x>=b.x1-r&&x<=b.x2+r&&y>=b.y1-r&&y<=b.y2+r;
  if(o.k==='pen')return o.pts.some((p,i)=>d(p[0],p[1],(o.pts[i+1]||p)[0],(o.pts[i+1]||p)[1])<r);
  if(o.k==='line'||o.k==='arrow')return d(o.a[0],o.a[1],o.b[0],o.b[1])<r;
  if(o.k==='rect'||o.k==='diamond'){const b=bbox(o);if(o.f)return inside(b);const P=o.k==='rect'?[[b.x1,b.y1],[b.x2,b.y1],[b.x2,b.y2],[b.x1,b.y2]]:[[(b.x1+b.x2)/2,b.y1],[b.x2,(b.y1+b.y2)/2],[(b.x1+b.x2)/2,b.y2],[b.x1,(b.y1+b.y2)/2]];return P.some((q,i)=>{const n=P[(i+1)%4];return d(q[0],q[1],n[0],n[1])<r})}
  if(o.k==='ellipse'){const b=bbox(o),cx=(b.x1+b.x2)/2,cy=(b.y1+b.y2)/2,rx=(b.x2-b.x1)/2||1,ry=(b.y2-b.y1)/2||1,k=Math.hypot((x-cx)/rx,(y-cy)/ry);return o.f?k<=1+r/Math.min(rx,ry):Math.abs(k-1)*Math.min(rx,ry)<r}
  return inside(bbox(o))}
const THEME_DARK=()=>({ink:getComputedStyle(document.body).color||'#ddd',card:getComputedStyle(document.body).getPropertyValue('--card').trim()||'#2a2a2e',line:getComputedStyle(document.body).getPropertyValue('--line').trim()||'#555'}),THEME_LIGHT={ink:'#111',card:'#f6f6f8',line:'#bbb'};
function embedInfo(o){const it=o.ref&&items.get(o.ref);
  if(o.kind==='link'){let host=o.url;try{host=new URL(o.url).hostname}catch{}return{icon:'🔗',title:o.title||host,sub:o.url}}
  if(o.kind==='video'){const v=o.ref&&items.get(o.ref);return{icon:'▶️',title:o.title||v?.title||'YouTube video',sub:'from '+clock(o.at||0)}}
  if(!it||it.deleted)return{icon:'⚠️',title:'(deleted)',sub:''};
  if(o.kind==='todo')return{icon:it.done?'☑':'☐',title:it.text,sub:[it.due&&(it.due===ymd(new Date)?'Today':it.due),it.time,it.dur&&it.dur+' min'].filter(Boolean).join(' · '),done:it.done};
  return{icon:{page:'📝',pdf:'📕',web:'🌐'}[it.type]||'📄',title:nameOf(it),sub:it.type==='pdf'?'PDF'+(o.page?' · page '+o.page:''):it.type==='web'?(it.fmt==='pptx'?'Slides':it.fmt==='docx'?'Word':'Web page')+(o.secText?' · '+o.secText:o.pos?' · '+o.pos+'%':''):{page:'Paper'}[it.type]||''}}
const fitText=(ctx,t,w)=>{t=String(t||'');if(ctx.measureText(t).width<=w)return t;while(t.length>1&&ctx.measureText(t+'…').width>w)t=t.slice(0,-1);return t+'…'};
const pdfDocs=new Map,pdfPages=new Map;
function pdfThumb(o){const key=o.ref+'|'+o.page+'|'+Math.ceil(o.w/150);if(pdfPages.has(key))return pdfPages.get(key)||null;pdfPages.set(key,null);
  (async()=>{try{if(!globalThis.pdfjsLib)return;pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';let doc=pdfDocs.get(o.ref);
    if(!doc){const d=await fileData(items.get(o.ref)?.src);if(!d)return;doc=await pdfjsLib.getDocument({data:await(await fetch(d)).arrayBuffer(),isEvalSupported:false}).promise;pdfDocs.set(o.ref,doc)}
    const pg=await doc.getPage(Math.min(Math.max(1,o.page||1),doc.numPages)),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:Math.min(1400,Math.max(300,o.w*2))/v0.width}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;
    await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;pdfPages.set(key,c);if(o.fit){o.h=o.w*v0.height/v0.width;delete o.fit}window.dispatchEvent(new Event('kintsu-draw'))}catch{}})();return null}
const parseClock=t=>{t=String(t).trim();if(/^\d+$/.test(t))return+t;const p=t.split(':').map(Number);return p.some(isNaN)?0:p.reduce((a,x)=>a*60+x,0)};
const ytId=u=>{const m=String(u).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);return m?m[1]:/^[\w-]{11}$/.test(String(u).trim())?String(u).trim():null};
function paintDraw(ctx,objs,v,d,T,sel){if(!ctx)return;if(typeof T==='string')T={ink:T,card:'#2a2a2e',line:'#555'};ctx.save();ctx.setTransform(v.z*d,0,0,v.z*d,-v.x*v.z*d,-v.y*v.z*d);ctx.lineCap='round';ctx.lineJoin='round';
  for(const o of objs){const col=!o.c||o.c==='ink'?T.ink:o.c;ctx.strokeStyle=ctx.fillStyle=col;ctx.lineWidth=o.w||3;ctx.globalAlpha=1;ctx.beginPath();
    if(o.k==='pen'){o.pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(o.pts.length===1)ctx.lineTo(o.pts[0][0]+.1,o.pts[0][1]);ctx.stroke()}
    else if(o.k==='line'||o.k==='arrow'){const[a,b]=[o.a,o.b];ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);if(o.k==='arrow'){const t=Math.atan2(b[1]-a[1],b[0]-a[0]),s=10+o.w*2;ctx.moveTo(b[0]-s*Math.cos(t-.45),b[1]-s*Math.sin(t-.45));ctx.lineTo(b[0],b[1]);ctx.lineTo(b[0]-s*Math.cos(t+.45),b[1]-s*Math.sin(t+.45))}ctx.stroke()}
    else if(o.k==='rect'||o.k==='diamond'||o.k==='ellipse'){const b=bbox(o),cx=(b.x1+b.x2)/2,cy=(b.y1+b.y2)/2;
      if(o.k==='rect'){if(ctx.roundRect)ctx.roundRect(b.x1,b.y1,b.x2-b.x1,b.y2-b.y1,Math.min(10,(b.x2-b.x1)/4,(b.y2-b.y1)/4));else ctx.rect(b.x1,b.y1,b.x2-b.x1,b.y2-b.y1)}
      else if(o.k==='diamond'){ctx.moveTo(cx,b.y1);ctx.lineTo(b.x2,cy);ctx.lineTo(cx,b.y2);ctx.lineTo(b.x1,cy);ctx.closePath()}
      else ctx.ellipse(cx,cy,(b.x2-b.x1)/2||.1,(b.y2-b.y1)/2||.1,0,0,6.2832);
      if(o.f){ctx.globalAlpha=.16;ctx.fill();ctx.globalAlpha=1}ctx.stroke()}
    else if(o.k==='text'){ctx.font=(o.s||20)+'px '+HAND;ctx.textBaseline='top';o.t.split('\n').forEach((l,i)=>ctx.fillText(l,o.x,o.y+i*(o.s||20)*1.25))}
    else if(o.k==='sticky'){ctx.fillStyle=o.c&&o.c!=='ink'?o.c:'#ffe58a';ctx.globalAlpha=.95;ctx.shadowColor='#0004';ctx.shadowBlur=8;ctx.fillRect(o.x,o.y,o.w,o.h);ctx.shadowBlur=0;ctx.globalAlpha=1;ctx.fillStyle='#222';ctx.font='17px '+HAND;ctx.textBaseline='top';
      wrapText(ctx,o.t,o.w-20).slice(0,Math.floor((o.h-16)/22)).forEach((l,i)=>ctx.fillText(l,o.x+10,o.y+10+i*22))}
    else if(o.k==='image'){const im=imgCache.get(o.ref);if(im&&im.complete&&im.naturalWidth)ctx.drawImage(im,o.x,o.y,o.w,o.h);else{ctx.strokeRect(o.x,o.y,o.w,o.h);if(!im&&items.get(o.ref)?.data){const n=new Image;n.onload=()=>window.dispatchEvent(new Event('kintsu-draw'));n.src=items.get(o.ref).data;imgCache.set(o.ref,n)}}}
    else if(o.k==='embed'){const e=embedInfo(o),pg=o.kind==='pdf'&&o.page&&!T.noPdf?pdfThumb(o):null;ctx.fillStyle=T.card;ctx.strokeStyle=T.line;ctx.lineWidth=1.5;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(o.x,o.y,o.w,o.h,12);else ctx.rect(o.x,o.y,o.w,o.h);ctx.fill();ctx.stroke();
      if(pg){ctx.save();ctx.beginPath();if(ctx.roundRect)ctx.roundRect(o.x+1,o.y+1,o.w-2,o.h-2,11);else ctx.rect(o.x,o.y,o.w,o.h);ctx.clip();ctx.drawImage(pg,o.x,o.y,o.w,o.h);ctx.restore();ctx.fillStyle='#000a';ctx.fillRect(o.x,o.y+o.h-24,o.w,24);ctx.fillStyle='#fff';ctx.font='12px system-ui,sans-serif';ctx.textBaseline='middle';ctx.fillText(fitText(ctx,e.title+' · page '+o.page,o.w-16),o.x+8,o.y+o.h-12)}
      else{ctx.fillStyle=T.ink;ctx.textBaseline='middle';ctx.font='22px system-ui,sans-serif';ctx.fillText(e.icon,o.x+12,o.y+o.h/2);ctx.font='600 15px system-ui,sans-serif';ctx.globalAlpha=e.done?.5:1;const tw=o.w-62,ty=o.y+o.h/2-(e.sub?9:0),title=fitText(ctx,e.title,tw);ctx.fillText(title,o.x+46,ty);
        if(e.done){ctx.strokeStyle=T.ink;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(o.x+46,ty);ctx.lineTo(o.x+46+ctx.measureText(title).width,ty);ctx.stroke()}
        ctx.globalAlpha=.6;ctx.font='12px system-ui,sans-serif';if(e.sub)ctx.fillText(fitText(ctx,e.sub,tw),o.x+46,o.y+o.h/2+11);ctx.globalAlpha=1;ctx.textBaseline='alphabetic'}}}
  if(sel){const b=bbox(sel),p=6/v.z;ctx.strokeStyle='#6c8cff';ctx.fillStyle='#6c8cff';ctx.lineWidth=1.5/v.z;ctx.setLineDash([5/v.z,4/v.z]);ctx.strokeRect(b.x1-p,b.y1-p,b.x2-b.x1+p*2,b.y2-b.y1+p*2);ctx.setLineDash([]);ctx.beginPath();ctx.arc(b.x2+p,b.y2+p,8/v.z,0,6.2832);ctx.fill()}
  ctx.restore()}
function drawPng(it,max=1600,bg='#fff'){const b=boundsOf(it.objs||[]);if(!b)return null;const pad=24,w=b.x2-b.x1+pad*2,hh=b.y2-b.y1+pad*2,z=Math.min(2,max/Math.max(w,hh)),c=document.createElement('canvas');c.width=Math.ceil(w*z);c.height=Math.ceil(hh*z);
  const x=c.getContext('2d');if(!x)return null;x.fillStyle=bg;x.fillRect(0,0,c.width,c.height);paintDraw(x,it.objs,{x:b.x1-pad,y:b.y1-pad,z},1,THEME_LIGHT);return c}
function drawing(it){it.objs||=[];it.view||={x:0,y:0,z:1};keepAwake();
  const cv=h('canvas',{className:'dcv'}),ctx=cv.getContext?.('2d'),objs=it.objs,V=it.view,COL={ink:'',red:'#e5484d',orange:'#f5a524',green:'#30a46c',blue:'#3e8cf0',purple:'#8e4ec6'},WID=[2,4,7];
  let tool=PG('dtool','select'),color=PG('dcolor','ink'),wid=PG('dwid',4),fill=PG('dfill',false),cur=null,sel=null,hist=[],redo=[],pinch=null;const ptrs=new Map;
  if(tool==='hand')tool='select';
  const dpr=()=>devicePixelRatio||1;
  const liveBox=h('div',{className:'dlive'}),els=new Map,active=new Set,isLive=o=>o&&o.k==='embed'&&(o.kind==='video'||o.kind==='web');
  const makeLive=o=>{const e=h('div',{className:'live'}),fr=h('iframe',{allow:'autoplay; encrypted-media; fullscreen; picture-in-picture',allowFullscreen:true,referrerPolicy:'strict-origin-when-cross-origin'}),hd=h('div',{className:'lh'});e.append(hd,fr);e._fr=fr;e._hd=hd;return e};
  const fillLive=(o,e)=>{const key=o.kind==='video'?o.yt+'|'+o.at:o.ref+'|'+o.pos+'|'+o.sec;if(e.dataset.k===key)return;e.dataset.k=key;const info=embedInfo(o);e._hd.textContent=info.icon+' '+info.title+(info.sub?' · '+info.sub:'');
    if(o.kind==='video'){if(location.protocol.startsWith('http'))e._fr.src='https://www.youtube.com/embed/'+o.yt+'?start='+Math.floor(o.at||0)+'&playsinline=1&rel=0&enablejsapi=1&origin='+encodeURIComponent(location.origin);else e._fr.srcdoc='<body style="font:14px sans-serif;padding:12px">Videos play when Kintsu is opened from a web address, not as a file.</body>'}
    else{e._fr.setAttribute('sandbox','allow-same-origin');
      fileData(items.get(o.ref)?.src).then(d=>{if(!d){e._fr.srcdoc='<body>The file has not reached this device yet.</body>';throw 0}return fetch(d)}).then(r=>r.text()).then(html=>{e._fr.onload=()=>{try{const doc=e._fr.contentDocument,el=doc.scrollingElement;if(o.sec!=null)doc.querySelectorAll('h1,h2,h3')[o.sec]?.scrollIntoView();else if(o.pos)el.scrollTop=(el.scrollHeight-el.clientHeight)*o.pos/100}catch{}};
        e._fr.srcdoc=html.replace(/<head[^>]*>/i,m=>m+'<meta http-equiv="Content-Security-Policy" content="script-src \'none\'"><base target="_blank">')}).catch(()=>{})}};
  const mountLive=()=>{const want=new Set(objs.filter(isLive));for(const[o,e]of els)if(!want.has(o)){e.remove();els.delete(o);active.delete(o)}
    for(const o of want){let e=els.get(o);if(!e){e=makeLive(o);els.set(o,e);liveBox.append(e)}fillLive(o,e);e.style.width=o.w+'px';e.style.height=o.h+'px';e.style.transform='translate('+(o.x-V.x)*V.z+'px,'+(o.y-V.y)*V.z+'px) scale('+V.z+')';e.classList.toggle('act',active.has(o))}};
  const bindAt=(p,not)=>{let best=null,area=1e18;for(const o of objs){if(o===not||!BINDABLE.includes(o.k))continue;const b=bbox(o),m=14/V.z;if(p[0]>=b.x1-m&&p[0]<=b.x2+m&&p[1]>=b.y1-m&&p[1]<=b.y2+m){const a=(b.x2-b.x1)*(b.y2-b.y1);if(a<=area){area=a;best=o}}}return best};
  const reflow=()=>{for(const o of objs){if((o.k!=='arrow'&&o.k!=='line')||(!o.ia&&!o.ib))continue;const A=o.ia&&objs.find(x=>x.id===o.ia),B=o.ib&&objs.find(x=>x.id===o.ib);if(o.ia&&!A)delete o.ia;if(o.ib&&!B)delete o.ib;
    if(A&&B){const ca=ctrOf(A),cb=ctrOf(B);o.a=edgePt(A,cb);o.b=edgePt(B,ca)}else if(A)o.a=edgePt(A,o.b);else if(B)o.b=edgePt(B,o.a)}};
  const redraw=()=>{reflow();if(sel&&!isLive(sel))active.clear();else for(const o of[...active])if(o!==sel)active.delete(o);mountLive();if(!ctx)return;ctx.clearRect(0,0,cv.width,cv.height);paintDraw(ctx,cur&&cur.k?[...objs,cur]:objs,V,dpr(),THEME_DARK(),sel);cv.dataset.objs=objs.length},
    fit=()=>{const r=cv.getBoundingClientRect(),d=dpr();if(r.width&&(cv.width!==Math.round(r.width*d)||cv.height!==Math.round(r.height*d))){cv.width=Math.round(r.width*d);cv.height=Math.round(r.height*d)}redraw()};
  const onImg=()=>{save(it);redraw()};window.addEventListener('kintsu-draw',onImg);
  const world=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/V.z+V.x,(e.clientY-r.top)/V.z+V.y]};
  const center=()=>{const r=cv.getBoundingClientRect(),n=objs.length%6*18;return[(r.width/2)/V.z+V.x-100+n,(r.height/2)/V.z+V.y-40+n]};
  const zoomAt=(cx,cy,f)=>{const r=cv.getBoundingClientRect(),wx=(cx-r.left)/V.z+V.x,wy=(cy-r.top)/V.z+V.y,z=Math.min(8,Math.max(.1,V.z*f));V.z=z;V.x=wx-(cx-r.left)/z;V.y=wy-(cy-r.top)/z;save(it);redraw()};
  const commit=o=>{objs.push(o);hist.push({add:o});redo.length=0;save(it);redraw();syncUi()};
  const undo=()=>{const op=hist.pop();if(!op)return;if(op.add){const i=objs.indexOf(op.add);if(i>=0)objs.splice(i,1);if(sel===op.add)sel=null}else if(op.mod)restoreObj(op.mod,op.before);else[...op.del].reverse().forEach(r=>objs.splice(r[0],0,r[1]));redo.push(op);save(it);redraw();syncUi()};
  const redoIt=()=>{const op=redo.pop();if(!op)return;if(op.add)objs.push(op.add);else if(op.mod)restoreObj(op.mod,op.after);else op.del.forEach(r=>{const i=objs.indexOf(r[1]);if(i>=0)objs.splice(i,1)});hist.push(op);save(it);redraw();syncUi()};
  const change=(o,fn)=>{const before=snapOf(o);fn(o);hist.push({mod:o,before,after:snapOf(o)});redo.length=0;save(it);redraw();syncUi()};
  const erase=p=>{for(let i=objs.length-1;i>=0;i--)if(nearObj(objs[i],p[0],p[1],10/V.z)){cur.removed.push([i,objs[i]]);if(sel===objs[i])sel=null;objs.splice(i,1)}redraw()};
  const pick=p=>{for(let i=objs.length-1;i>=0;i--)if(nearObj(objs[i],p[0],p[1],9/V.z))return objs[i];return null};
  const onHandle=p=>{if(!sel)return false;const b=bbox(sel),pd=6/V.z;return Math.hypot(p[0]-(b.x2+pd),p[1]-(b.y2+pd))<20/V.z};
  const startAsk=(yt,title,at,ref,fn)=>askText('Start at (m:ss or seconds)',clock(at||0),t=>fn({yt,title,ref,at:parseClock(t)}),false);
  const webPick=async(w,done)=>{let html='';try{html=await(await fetch(await fileData(w.src))).text()}catch{}const heads=[...new DOMParser().parseFromString(html,'text/html').querySelectorAll('h1,h2,h3')].map((x,i)=>({t:x.textContent.trim(),i})).filter(x=>x.t);
    menuDialog('Which part?',[{icon:'file',label:'From the start',fn:()=>done({pos:0,sec:null,secText:''})},{icon:'list',label:'Position in the page (%)',fn:()=>askText('Position, 0 to 100 %','50',v=>done({pos:Math.min(100,Math.max(0,+v||0)),sec:null,secText:''}),false)},...heads.slice(0,40).map(x=>({icon:'list',label:x.t.slice(0,48),fn:()=>done({sec:x.i,secText:x.t.slice(0,40),pos:0})}))])};
  const openObj=o=>{if(o.kind==='video'){const v=o.ref&&items.get(o.ref);if(v&&!v.deleted)video(v,o.at);else window.open('https://youtu.be/'+o.yt+'?t='+Math.floor(o.at||0),'_blank','noopener')}else if(o.kind==='pdf'&&items.get(o.ref)&&!items.get(o.ref).deleted)reader(items.get(o.ref),{at:o.page||1});else if(o.kind==='web'&&items.get(o.ref)&&!items.get(o.ref).deleted)webreader(items.get(o.ref),{at:o.pos||undefined,sec:o.sec??undefined});else if(o.kind==='todo'){const t=items.get(o.ref);if(t&&!t.deleted)todoSheet(t,()=>{redraw();syncUi()})}else if(o.kind==='link')window.open(o.url,'_blank','noopener');else if(o.ref){const x=items.get(o.ref);if(x&&!x.deleted)open(x)}};
  const editObj=o=>{if(o.k==='embed'){if(o.kind==='video')return startAsk(o.yt,o.title,o.at,o.ref,v=>change(o,q=>q.at=v.at));if(o.kind==='pdf')return askText('Page number',String(o.page||1),v=>change(o,q=>{q.page=Math.max(1,parseInt(v)||1)}),false);if(o.kind==='web'){const w=items.get(o.ref);if(w)webPick(w,v=>change(o,q=>Object.assign(q,v)))}return}
    if(o.k==='text'||o.k==='sticky')askText(o.k==='text'?'Text':'Note',o.t,v=>change(o,q=>q.t=v))};
  cv.onpointerdown=e=>{try{cv.setPointerCapture?.(e.pointerId)}catch{}ptrs.set(e.pointerId,[e.clientX,e.clientY]);e.preventDefault();
    if(ptrs.size>1){cur=null;pinch=null;redraw();return}
    const p=world(e);
    if(tool==='hand'){cur={pan:1,sx:e.clientX,sy:e.clientY,vx:V.x,vy:V.y};return}
    if(tool==='select'){if(onHandle(p)){cur={rs:1,o:sel,before:snapOf(sel),b:bbox(sel)};return}
      const hit=pick(p);const was=sel;sel=hit;if(hit){cur={mv:1,o:hit,before:snapOf(hit),sp:p,moved:false,wasSel:was===hit}}else cur={pan:1,sx:e.clientX,sy:e.clientY,vx:V.x,vy:V.y};redraw();syncUi();return}
    sel=null;
    if(tool==='text'){ptrs.delete(e.pointerId);askText('Text','',t=>commit({k:'text',x:p[0],y:p[1],t,c:color,s:[16,24,36][WID.indexOf(wid)]||24}));return}
    if(tool==='sticky'){ptrs.delete(e.pointerId);askText('Note','',t=>commit({k:'sticky',x:p[0]-80,y:p[1]-50,w:180,h:120,t,c:color==='ink'?'':color}));return}
    if(tool==='eraser'){cur={removed:[]};erase(p);return}
    cur=tool==='pen'?{k:'pen',pts:[p],c:color,w:wid}:{k:tool,a:p,b:p,c:color,w:wid,f:fill&&['rect','diamond','ellipse'].includes(tool)};redraw()};
  cv.onpointermove=e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,[e.clientX,e.clientY]);e.preventDefault();
    if(ptrs.size>1){const[a,b]=[...ptrs.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(!pinch)pinch={d,m};else{const r=cv.getBoundingClientRect(),wx=(pinch.m[0]-r.left)/V.z+V.x,wy=(pinch.m[1]-r.top)/V.z+V.y,z=Math.min(8,Math.max(.1,V.z*d/pinch.d));V.z=z;V.x=wx-(m[0]-r.left)/z;V.y=wy-(m[1]-r.top)/z;pinch={d,m};redraw()}return}
    if(!cur)return;if(cur.pan){V.x=cur.vx-(e.clientX-cur.sx)/V.z;V.y=cur.vy-(e.clientY-cur.sy)/V.z;redraw();return}
    const p=world(e);
    if(cur.mv){const dx=p[0]-cur.sp[0],dy=p[1]-cur.sp[1];if(Math.hypot(dx,dy)*V.z>3)cur.moved=true;if(cur.moved){if((cur.o.k==='arrow'||cur.o.k==='line')&&(cur.o.ia||cur.o.ib)){delete cur.o.ia;delete cur.o.ib}moveObj(cur.o,dx,dy);cur.sp=p;redraw()}return}
    if(cur.rs){const b=cur.b,w=Math.max(1,b.x2-b.x1),hh=Math.max(1,b.y2-b.y1);restoreObj(cur.o,cur.before);delete cur.o.ia;delete cur.o.ib;scaleObj(cur.o,b.x1,b.y1,Math.max(.1,(p[0]-b.x1)/w),Math.max(.1,(p[1]-b.y1)/hh));redraw();return}
    if(cur.removed)return erase(p);if(cur.k==='pen')cur.pts.push(p);else cur.b=p;redraw()};
  cv.onpointerup=cv.onpointercancel=e=>{ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;if(!cur||ptrs.size)return;const c=cur;cur=null;
    if(c.pan){save(it);return}
    if(c.mv||c.rs){const o=c.o;if(c.rs)delete o.fit;const after=snapOf(o);if(JSON.stringify(after)!==JSON.stringify(c.before)){hist.push({mod:o,before:c.before,after});redo.length=0;save(it)}
      else if(c.mv&&c.wasSel){if(isBox(o)&&o.k!=='image'&&o.k!=='embed')editObj(o);else if(o.k==='text')editObj(o);else if((o.k==='embed'&&!isLive(o))||o.k==='image')openObj(o)}
      redraw();syncUi();return}
    if(c.removed){if(c.removed.length){hist.push({del:c.removed});redo.length=0;save(it)}redraw();syncUi();return}
    if(c.k!=='pen'&&Math.hypot(c.b[0]-c.a[0],c.b[1]-c.a[1])<2){redraw();return}
    if(c.k==='arrow'||c.k==='line'){const A=bindAt(c.a,null),B=bindAt(c.b,A);if(A)c.ia=idOf(A);if(B)c.ib=idOf(B)}
    commit(c);if(PG('dkeep',false)===false){tool='select';sel=c;PS('dtool','select');mark();redraw()}};
  cv.onwheel=e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,e.deltaY<0?1.1:1/1.1)};
  // insert things onto the board
  const place=o=>{const c=center();commit({...o,x:c[0],y:c[1]});sel=objs.at(-1);tool='select';mark();redraw();syncUi()};
  const insert=()=>menuDialog('Add to board',[
    {icon:'file',label:'Sticky note',fn:()=>askText('Note','',t=>place({k:'sticky',w:180,h:120,t,c:''}))},
    {icon:'check',label:'Task',fn:()=>menuDialog('Task',[{icon:'plus',label:'New task',fn:()=>askText('New task','',t=>{const x=add({type:'todo',text:t,done:false,due:'',made:Date.now()});place({k:'embed',kind:'todo',ref:x.id,w:230,h:64})},false)},
      ...live('todo').filter(t=>!t.done).slice(0,14).map(t=>({icon:'check',label:t.text.slice(0,40),fn:()=>place({k:'embed',kind:'todo',ref:t.id,w:230,h:64})}))])},
    {icon:'file',label:'Paper (note)',fn:()=>menuDialog('Paper',[{icon:'plus',label:'New paper',fn:()=>{const p=add({type:'page',title:'Untitled',folder:it.folder||'',blocks:[{t:'',d:0}]});place({k:'embed',kind:'page',ref:p.id,w:230,h:64})}},...live('page').slice(0,20).map(p=>({icon:'file',label:nameOf(p).slice(0,40),fn:()=>place({k:'embed',kind:'page',ref:p.id,w:230,h:64})}))])},
    {icon:'book',label:'PDF page, web or Word/PowerPoint section',fn:()=>menuDialog('Library',live('pdf').concat(live('web')).slice(0,40).map(p=>({icon:p.type==='pdf'?'book':'globe',label:nameOf(p).slice(0,40),fn:()=>{
      if(p.type==='pdf')askText('Which page?','1',v=>place({k:'embed',kind:'pdf',ref:p.id,page:Math.max(1,parseInt(v)||1),w:300,h:400,fit:true}),false);
      else webPick(p,v=>place({k:'embed',kind:'web',ref:p.id,w:420,h:300,...v}))}})))},
    {icon:'play',label:'YouTube video from a time',fn:()=>menuDialog('Video',[{icon:'external',label:'Paste a YouTube link',fn:()=>askText('YouTube link','https://',u=>{const id=ytId(u);if(!id)return alert('That is not a YouTube link.');const t=String(u).match(/[?&]t=(\d+)/);startAsk(id,'',t?+t[1]:0,'',v=>place({k:'embed',kind:'video',w:420,h:270,...v}))},false)},
      ...live('video').slice(0,30).map(v=>({icon:'play',label:(v.title||'Video').slice(0,40),fn:()=>startAsk(v.yt,v.title,0,v.id,x=>place({k:'embed',kind:'video',w:420,h:270,...x}))}))])},
    {icon:'external',label:'Link',fn:()=>askText('Web address','https://',u=>{if(!/^https?:\/\//i.test(u))u='https://'+u;place({k:'embed',kind:'link',url:u,w:230,h:64})},false)},
    {icon:'image',label:'Picture',fn:()=>pickImage(putPic)},{icon:'paste',label:'Paste picture',fn:pasteInto(d=>putPic(d,{name:'pasted picture'}))}]);
  async function putPic(data,f){const fi=add({type:'file',name:f.name,data}),im=new Image;im.src=data;await im.decode?.().catch(()=>{});const r=Math.min(1,320/(im.naturalWidth||320));place({k:'image',ref:fi.id,w:(im.naturalWidth||320)*r,h:(im.naturalHeight||240)*r})}
  // toolbars
  const TL=[['dhand','Move canvas (H)','hand'],['dsel','Select (V)','select'],['drect','Rectangle (R)','rect'],['ddiamond','Diamond (D)','diamond'],['dcircle','Ellipse (O)','ellipse'],['darrow','Arrow (A)','arrow'],['dline','Line (L)','line'],['pen','Pen (P)','pen'],['dtext','Text (T)','text'],['file','Sticky note (N)','sticky'],['eraser','Eraser (E)','eraser']];
  const tl=TL.map(([ic,lb,k])=>{const b=I(ic,lb,()=>{tool=k;PS('dtool',k);if(k!=='select')sel=null;mark();redraw()});b.dataset.tool=k;return b});
  const dots=Object.keys(COL).map(c=>{const b=h('button',{className:'wbc',title:c,onclick:()=>{color=c;PS('dcolor',c);if(sel&&!isBox(sel)||sel&&sel.k==='sticky')change(sel,o=>o.c=c);mark()}});b.dataset.col=c;b.style.background=COL[c]||'var(--text,#ddd)';return b});
  const fb=I('drect','Fill shape',()=>{fill=!fill;PS('dfill',fill);if(sel&&['rect','diamond','ellipse'].includes(sel.k))change(sel,o=>o.f=fill);mark()}),wb=B('',()=>{wid=WID[(WID.indexOf(wid)+1)%3];PS('dwid',wid);if(sel&&sel.w&&!isBox(sel))change(sel,o=>o.w=wid);mark()},'wbw');
  const un=I('undo','Undo',undo),re=I('redo','Redo',redoIt),ad=I('plus','Add to board',insert);
  const drawFs=()=>{const on=!document.body.classList.contains('focus');document.body.classList.toggle('focus',on);if(on)document.documentElement.requestFullscreen?.().catch(()=>{});else if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});setTimeout(fit,150)},
    onFs=()=>{if(!document.fullscreenElement)document.body.classList.remove('focus');setTimeout(fit,150)};document.addEventListener('fullscreenchange',onFs);
  const fsB=I('maximize','Full screen',drawFs);
  const del=I('trash','Delete selected',()=>{if(!sel)return;const i=objs.indexOf(sel);hist.push({del:[[i,sel]]});objs.splice(i,1);sel=null;redo.length=0;save(it);redraw();syncUi()}),
    dup=I('copy','Duplicate',()=>{if(!sel)return;const c=snapOf(sel);delete c.id;delete c.ia;delete c.ib;moveObj(c,24,24);commit(c);sel=c;redraw();syncUi()}),
    front=I('up','Bring to front',()=>{if(!sel)return;const i=objs.indexOf(sel);objs.splice(i,1);objs.push(sel);save(it);redraw()}),
    openB=B('Open',()=>sel&&openObj(sel),'go'),editB=B('Edit',()=>sel&&editObj(sel)),playB=B('Interact',()=>{if(!sel)return;active.has(sel)?active.delete(sel):active.add(sel);redraw();syncUi()}),
    fullB=I('maximize','Play full screen',()=>{if(!sel||sel.k!=='embed'||sel.kind!=='video')return;let v=sel.ref&&items.get(sel.ref);if(!v||v.deleted){v=add({type:'video',title:sel.title||'Video',yt:sel.yt,notes:'',folder:it.folder||'',dur:0,last:0});sel.ref=v.id;save(it)}video(v,sel.at,{theater:true})});
  const mark=()=>{tl.forEach(b=>b.classList.toggle('go',b.dataset.tool===tool));dots.forEach(b=>b.classList.toggle('on',b.dataset.col===color));fb.classList.toggle('go',fill);wb.textContent=['Thin','Medium','Thick'][WID.indexOf(wid)]||'Medium';cv.style.cursor=tool==='hand'?'grab':tool==='select'?'default':'crosshair';syncUi()};
  const syncUi=()=>{un.style.opacity=hist.length?1:.4;re.style.opacity=redo.length?1:.4;for(const b of [del,dup,front])b.hidden=!sel;openB.hidden=!sel||!(sel.k==='embed'||sel.k==='image');editB.hidden=!sel||!(sel.k==='text'||sel.k==='sticky'||(sel.k==='embed'&&['video','pdf','web'].includes(sel.kind)));playB.hidden=!isLive(sel);fullB.hidden=!sel||sel.k!=='embed'||sel.kind!=='video';playB.textContent=sel&&active.has(sel)?'Lock':'Interact'};
  const fitAll=()=>{const b=boundsOf(objs),r=cv.getBoundingClientRect();if(!b||!r.width)return;const w=b.x2-b.x1+80,hh=b.y2-b.y1+80,z=Math.min(2,r.width/w,r.height/hh);V.z=z;V.x=b.x1-40-(r.width/z-w)/2;V.y=b.y1-40-(r.height/z-hh)/2;save(it);redraw()};
  const key=e=>{if(!cv.isConnected||/INPUT|TEXTAREA/.test(e.target.tagName))return;const k=e.key.toLowerCase(),map={h:'hand',v:'select',r:'rect',d:'diamond',o:'ellipse',a:'arrow',l:'line',p:'pen',t:'text',n:'sticky',e:'eraser'};
    if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();e.shiftKey?redoIt():undo()}else if(k==='delete'||k==='backspace'){del.click()}else if(!e.ctrlKey&&!e.metaKey&&map[k]){tool=map[k];PS('dtool',tool);if(tool!=='select')sel=null;mark();redraw()}};
  document.addEventListener('keydown',key);
  const name=h('input',{className:'dname',value:it.name||'',placeholder:'Untitled drawing',oninput:e=>{it.name=e.target.value;save(it)}});
  const box=h('div',{className:'reader drawsheet'},tools(it,[name],()=>[{icon:'dfit',label:'Fit drawing to screen',fn:fitAll},{icon:'trash',label:'Clear drawing',fn:()=>{if(objs.length&&confirm('Erase everything in this drawing?')){hist.push({del:objs.map((o,i)=>[i,o]).reverse()});objs.length=0;sel=null;redo.length=0;save(it);redraw();syncUi()}}}]),
    h('div',{className:'dwrap'},cv,liveBox,h('div',{className:'dtop'},...tl,h('i',{className:'dsep'}),ad,fsB)),
    h('div',{className:'dtools'},un,re,I('zoom-out','Zoom out',()=>{const r=cv.getBoundingClientRect();zoomAt(r.left+r.width/2,r.top+r.height/2,1/1.25)}),I('zoom-in','Zoom in',()=>{const r=cv.getBoundingClientRect();zoomAt(r.left+r.width/2,r.top+r.height/2,1.25)}),I('dfit','Fit',fitAll),h('i',{className:'dsep'}),...dots,fb,wb,h('i',{className:'dsep'}),openB,editB,playB,fullB,dup,front,del));
  // where Ctrl+V puts a picture on the board
  const sink=h('span',{className:'pastebtn pastesink'});sink.takePic=d=>putPic(d,{name:'pasted picture'});box.append(sink);
  show(box);cleanup=()=>{document.removeEventListener('keydown',key);window.removeEventListener('kintsu-draw',onImg);document.removeEventListener('fullscreenchange',onFs);document.body.classList.remove('focus');if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})};mark();if(window.ResizeObserver)new ResizeObserver(fit).observe(cv);requestAnimationFrame(()=>{fit();if(objs.length&&V.z===1&&!V.x&&!V.y)fitAll()})}
// ---- Tasks: Inbox / Today / Upcoming / All, overdue, time, duration, project, priority, labels, subtasks, notes, focus timer
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dshort=d=>d?new Date(d+'T00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'}):'';
const hue=s=>{let n=0;for(const c of String(s||''))n=(n*31+c.charCodeAt(0))%360;return n};
const PRIO=['None','Low','Medium','High'];
// the running timer is noted on this device, so a refresh carries on from the same place
let dropTimer;
function restoreTimer(){const v=PG('ftimer',null),t=v&&items.get(v.id);if(t&&!t.deleted)focusTimer(t,v);else localStorage.removeItem('ftimer')}
// "60 min", or what is still to do once some has been focused
const durText=t=>{const left=Math.max(0,Math.ceil(t.dur-(t.focus||0)));return!t.focus||t.done?t.dur+' min':left?left+' of '+t.dur+' min left':t.dur+' min · time done'};
function focusTimer(t,saved){dropTimer?.();keepAwake(true);// pomodoro: 25 min focus, 5 min break, 15 after every fourth; pom is null for a plain timer
  let pom=saved?saved.pom||null:PG('pomo',false)?{n:0,brk:false}:null;const cfg=()=>({f:25,s:5,l:15,n:4,...PG('pomoCfg',{})}),span=()=>{const c=cfg();if(pom)return(!pom.brk?c.f:pom.n%c.n?c.s:c.l)*60;const need=(t.dur||25)*60,used=t.dur?Math.round((t.focus||0)*60):0;return used<need?need-used:need};
  let total=saved?.total||span(),left=saved?.left??total,run=saved?.run??true,mini=false;
  const keep=()=>PS('ftimer',{id:t.id,total,left,run,mini,pom}),forget=()=>{clearInterval(tm);localStorage.removeItem('ftimer');dropTimer=null};const disp=h('div',{className:'fclock'}),pt=h('b'),
    clock_=()=>left>0?String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0'):'Time is up',
    // the small pill counts whole minutes, so nothing moves on screen until the last minute
    short_=()=>left>60?Math.ceil(left/60)+'m':left>0?left+'s':'Time is up',
    show_=()=>{disp.textContent=clock_();const v=short_();if(pt.textContent!==v)pt.textContent=v},
    log=()=>{const mins=(total-left)/60;if(left<total&&!pom?.brk){t.focus=Math.round(((t.focus||0)+mins)*100)/100;save(t,1)}left=total};
  const ib=(icon,label,fn,cls)=>{const b=B('',fn,cls),sp=h('span',{textContent:label});b.append(ico(icon,16),sp);b.sp=sp;b.ic=()=>b.firstChild;return b};
  const pb=ib('pause','Pause',()=>toggle()),
    toggle=()=>{run=!run;pb.sp.textContent=run?'Pause':'Resume';pb.firstChild.replaceWith(ico(run?'pause':'play',16));pill.classList.toggle('paused',!run);keep()};
  const pill=h('button',{className:'fpill',title:'Focus timer: '+t.text,ariaLabel:'Open the focus timer',onclick:()=>expand()},ico('pause',12),pt);
  const phase=h('small'),setRun=v=>{if(run!==v)toggle()},
    label_=()=>{const n=cfg().n;phase.textContent=!pom?'Focus':pom.brk?(pom.n%n?'Short break':'Long break'):'Focus · Pomodoro '+(pom.n%n+1)+' of '+n;cfgBox.hidden=!pom;pill.classList.toggle('brk',!!pom?.brk);skip.hidden=!pom?.brk;pomB.classList.toggle('go',!!pom)},
    load=()=>{total=left=span();disp.classList.remove('end');pill.classList.remove('end');label_();show_();keep()},
    // a break starts by itself; the next focus round waits for Resume
    advance=()=>{if(pom.brk){pom.brk=false;load();setRun(false)}else{log();pom.n++;pom.brk=true;load();setRun(true)}},
    beep=()=>{try{const a=new AudioContext,g=a.createGain();g.gain.value=.15;g.connect(a.destination);[0,.35,.7].forEach(at=>{const o=a.createOscillator();o.frequency.value=880;o.connect(g);o.start(a.currentTime+at);o.stop(a.currentTime+at+.2)});setTimeout(()=>a.close(),1500)}catch{}},
    // five more minutes, also after the time is up; only the time actually spent gets logged
    more=ib('plus','5 min',()=>{const was=left<=0;total+=300;left+=300;disp.classList.remove('end');pill.classList.remove('end');show_();if(was)setRun(true);keep()},'fmore'),
    skip=ib('play','Skip break',()=>{advance();setRun(true)}),
    pomB=ib('refresh','Pomodoro',()=>{log();pom=pom?null:{n:0,brk:false};PS('pomo',!!pom);load()}),
    // own lengths: a round that has not started takes them at once, otherwise from the next one
    sum=h('small'),sumUp=()=>{const c=cfg();sum.textContent=c.f+' / '+c.s+' min · '+c.l+' after '+c.n},
    stepper=([k,name,max])=>{const inp=h('input',{type:'number',inputMode:'numeric',min:1,max,value:cfg()[k],ariaLabel:name}),set=x=>{const fresh=left===total,v=Math.min(max,Math.max(1,Math.round(+x)||cfg()[k]));inp.value=v;PS('pomoCfg',{...cfg(),[k]:v});sumUp();if(fresh)load();else label_()};
      inp.onchange=()=>set(inp.value);const key=(txt,d)=>h('button',{type:'button',textContent:txt,ariaLabel:(d<0?'Less: ':'More: ')+name,onclick:()=>set(cfg()[k]+d)});
      return h('div',{className:'pstep'},h('span',{textContent:name}),h('div',{},key('−',-1),inp,key('+',1)))},
    cfgBox=(sumUp(),h('details',{className:'pomcfg'},h('summary',{},h('span',{textContent:'Lengths'}),sum),h('div',{},[['f','Focus',180],['s','Short break',60],['l','Long break',120],['n','Rounds',12]].map(stepper))));
  show_();const tm=setInterval(()=>{if(!run||left<=0)return;left--;show_();keep();if(left===0){navigator.vibrate?.([300,150,300]);if(pom){beep();return advance()}disp.classList.add('end');pill.classList.add('end')}},1000);
  const minimize=()=>{mini=true;keep();m.close();document.body.append(pill)},expand=()=>{mini=false;keep();pill.remove();document.body.append(m);m.showModal()};
  const fill=h('i'),plab=h('small'),subsBox=h('div',{className:'fsubs'}),
    pct=()=>{const tp=taskProg(t),sb=t.subs||[];return tp!=null?tp:sb.length?sb.filter(x=>x.done).length/sb.length:t.done?1:0},
    upd=()=>{const p=Math.round(pct()*100),sb=t.subs||[];fill.style.width=p+'%';const none=taskProg(t)==null&&!sb.length;plab.hidden=none;plab.textContent=p+'% complete'+(sb.length?' · '+sb.filter(x=>x.done).length+'/'+sb.length+' subtasks':'')},
    drawSubs=()=>{subsBox.replaceChildren(...(t.subs||[]).map(x=>h('label',{className:'opt'+(x.done?' done':'')},h('input',{type:'checkbox',checked:!!x.done,onchange:e=>{x.done=e.target.checked;save(t,1);drawSubs();upd()}}),h('span',{textContent:x.t}))))};
  const finish=()=>{log();t.done=true;t.at=Date.now();save(t,1);m.close()};
  const tick=h('button',{className:'ftick',title:'Mark task complete',ariaLabel:'Mark task complete',onclick:finish},ico('check',22));
  const notes=h('textarea',{rows:3,placeholder:'Notes',value:t.notes||'',oninput:e=>{t.notes=e.target.value;save(t,1)}});
  upd();drawSubs();
  const m=modal(h('div',{className:'fhead'},h('div',{},phase,h('h2',{textContent:t.text}),t.first&&h('small',{textContent:'First step: '+t.first})),tick),disp,more,
    h('div',{className:'pbar fprog'},fill),plab,bar(pb,ib('minimize','Minimize',minimize),ib('stop','Stop',()=>m.close()),pomB,skip),cfgBox,
    (t.subs||[]).length?h('div',{className:'fsec'},h('b',{textContent:'Subtasks'}),subsBox):null,h('div',{className:'fsec'},h('b',{textContent:'Notes'}),notes));
  m.addEventListener('cancel',e=>{e.preventDefault();minimize()});
  // a tap or click on the dimmed area minimises; it must start there too, so a drag out of Notes does not
  m.classList.add('fdlg');const outside=e=>{const r=m.getBoundingClientRect();return e.target===m&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)};let downOut=false;
  m.addEventListener('pointerdown',e=>downOut=outside(e));m.addEventListener('click',e=>{if(downOut&&outside(e))minimize();downOut=false});
  m.addEventListener('close',()=>{if(mini)return;forget();log();pill.remove()});
  dropTimer=()=>{forget();log();mini=false;pill.remove();if(m.open)m.close()};
  if(saved){if(!run){pb.sp.textContent='Resume';pb.firstChild.replaceWith(ico('play',16));pill.classList.add('paused')}if(left<=0){disp.classList.add('end');pill.classList.add('end')}if(saved.mini)minimize()}label_();keep();return m}
// ---------- task resources: files, pages and videos attached to a task, with progress
const progOf=i=>!i||i.deleted?0:i.type==='page'?(PG('paperat',{})[i.id]||0)/100:i.type==='pdf'?(i.pages&&i.last?Math.min(1,i.last/i.pages):0):i.type==='video'?(i.dur&&i.last?Math.min(1,i.last/i.dur):0):Math.min(1,(i.last||0)/100);
const taskProg=t=>{const r=(t.res||[]).map(id=>items.get(id)).filter(i=>i&&!i.deleted);return r.length?r.reduce((a,i)=>a+progOf(i),0)/r.length:null};
let quietImport=false;
async function importQuiet(x){if(/\.pdf$/i.test(x.name)){const sv=add({type:'file',name:x.name,data:await read(x)});return[addTo('',{type:'pdf',name:x.name,src:sv.id,marks:[],hl:[]}).id]}
  const seen=new Set(items.keys());quietImport=true;try{await importOffice('',x)}finally{quietImport=false}return[...items.values()].filter(i=>!seen.has(i.id)&&i.type==='web').map(i=>i.id)}
function resPicker(t,done){const have=new Set(t.res||[]),chosen=new Set,q=h('input',{type:'search',placeholder:'Search your library'}),list=h('div',{className:'rlist'});
  const cand=()=>live().filter(i=>['pdf','web','video'].includes(i.type)&&!have.has(i.id)&&nameOf(i).toLowerCase().includes(q.value.toLowerCase()));
  const draw=()=>{const c=cand();list.replaceChildren(...(c.length?c.map(i=>h('label',{className:'opt'},h('input',{type:'checkbox',checked:chosen.has(i.id),onchange:e=>e.target.checked?chosen.add(i.id):chosen.delete(i.id)}),h('span',{textContent:nameOf(i)+' · '+typeName(i)}))):[h('small',{textContent:'Nothing here. Upload a file or add a YouTube link.'})]))};
  const attach=ids=>{ids.forEach(id=>have.add(id));t.res=[...have];done();draw()};q.oninput=draw;
  const m=modal(h('h3',{textContent:'Add resources'}),q,list,bar(B('Upload files…',()=>pick('application/pdf,'+OFFICE_ACCEPT,async x=>attach(await importQuiet(x)))),
    B('YouTube link',()=>{const u=prompt('YouTube link'),mm=u?.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/);if(!mm)return u&&alert('That is not a YouTube video link.');attach([addTo('',{type:'video',title:prompt('Title','Video')||'Video',yt:mm[1],notes:''}).id])}),
    B('Add selected',()=>{attach([...chosen]);m.close()},'go'),B('Cancel',()=>m.close())));draw();return m}
function todoSheet(t,after){const fire=()=>{save(t,1);after?.()},row=(l,el)=>h('label',{className:'trw'},h('span',{textContent:l}),el),
    selectOf=(vals,cur,fn)=>h('select',{onchange:e=>fn(e.target.value)},vals.map(([v,l])=>h('option',{value:v,textContent:l,selected:String(v)===String(cur)}))),
    projects=[...new Set(live('todo').map(x=>x.project).filter(Boolean))];
  const subs=h('div',{className:'tsubs'}),drawSubs=()=>{subs.replaceChildren(...(t.subs||[]).map((s,i)=>h('div',{className:'trow'+(s.done?' done':'')},h('input',{type:'checkbox',checked:!!s.done,onchange:e=>{s.done=e.target.checked;fire();drawSubs()}}),h('span',{className:'ttext',textContent:s.t}),h('button',{className:'tdel',ariaLabel:'Remove',onclick:()=>{t.subs.splice(i,1);fire();drawSubs()}},ico('x',14)))))};
  const resBox=h('div',{className:'tres'}),drawRes=()=>{const r=(t.res||[]).map(id=>items.get(id)).filter(i=>i&&!i.deleted),pr=taskProg(t);
    resBox.replaceChildren(...(r.length?[h('small',{textContent:'Progress '+Math.round(pr*100)+'% · it finishes the task when every resource is done'}),...r.map(i=>h('div',{className:'trow'},h('button',{className:'ttext',onclick:()=>{m.close();open(i)}},h('span',{textContent:nameOf(i)}),h('small',{textContent:typeName(i)+' · '+Math.round(progOf(i)*100)+'%'}),h('div',{className:'pbar'},h('i',{style:'width:'+Math.round(progOf(i)*100)+'%'}))),
      h('button',{className:'tdel',ariaLabel:'Remove',onclick:()=>{t.res=t.res.filter(x=>x!==i.id);fire();drawRes()}},ico('x',14))))]:[h('small',{textContent:'Attach PDFs, pages or videos. Your progress in them becomes the task\'s progress.'})]))};
  const subIn=h('input',{placeholder:'Add a subtask',enterKeyHint:'done',onkeydown:e=>{if(e.key==='Enter'&&subIn.value.trim()){(t.subs||=[]).push({t:subIn.value.trim(),done:false});subIn.value='';fire();drawSubs()}}});
  const done=B(t.done?'Mark not done':'Done',()=>{t.done=!t.done;t.at=Date.now();fire();m.close()},'go');
  const m=modal(h('div',{className:'tsheet'},
    t.project&&h('small',{className:'tproj',textContent:'● '+t.project}),
    h('input',{className:'ttitle',value:t.text,oninput:e=>{t.text=e.target.value;fire()}}),
    h('input',{className:'tfirst',placeholder:'First step — the smallest thing that counts',value:t.first||'',oninput:e=>{t.first=e.target.value;fire()}}),
    row('Date',h('input',{type:'date',value:t.due||'',onchange:e=>{t.due=e.target.value;fire()}})),
    row('Time',h('input',{type:'time',value:t.time||'',onchange:e=>{t.time=e.target.value;fire()}})),
    row('Duration',selectOf([[0,'None'],...[5,10,15,20,25,30,45,60,90,120].map(n=>[n,n+' min'])],t.dur||0,v=>{t.dur=+v;fire()})),
    t.focus>0&&row('Focused',(()=>{const b=B(Math.round(t.focus)+' min · Reset',()=>{t.focus=0;fire();b.closest('.trow, label, div').remove()});return b})()),
    row('Project',(()=>{const i=h('input',{value:t.project||'',placeholder:'None',onchange:e=>{t.project=e.target.value.trim();fire()}});i.setAttribute('list','tprojects');return i})()),h('datalist',{id:'tprojects'},projects.map(p=>h('option',{value:p}))),
    row('Priority',selectOf(PRIO.map((l,i)=>[i,l]),t.prio||0,v=>{t.prio=+v;fire()})),
    row('Labels',h('input',{value:(t.labels||[]).join(', '),placeholder:'None',onchange:e=>{t.labels=e.target.value.split(',').map(x=>x.trim()).filter(Boolean);fire()}})),
    h('h3',{className:'sec',textContent:'Resources'}),resBox,bar(B('+ Add resources',()=>resPicker(t,()=>{fire();drawRes()}))),
    h('h3',{className:'sec',textContent:'Subtasks'}),subs,subIn,
    h('h3',{className:'sec',textContent:'Notes'}),h('textarea',{rows:4,placeholder:'Add a note',value:t.notes||'',oninput:e=>{t.notes=e.target.value;fire()}}),
    bar(done,B('Start focus',()=>{m.close();focusTimer(t)}),B('Delete',()=>{if(confirm('Delete this task?')){t.deleted=true;fire();m.close()}}),B('Close',()=>m.close()))));
  m.classList.add('tmodal');m.addEventListener('close',()=>after?.());
  const outside=e=>{const r=m.getBoundingClientRect();return e.target===m&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)};let downOut=false;
  m.addEventListener('pointerdown',e=>downOut=outside(e));m.addEventListener('click',e=>{if(downOut&&outside(e))m.close();downOut=false});drawSubs();drawRes();return m}
const calSt={};
function todoPage(){let f=PG('tfilter','today');const input=h('input',{className:'pill',placeholder:'Add a task…',enterKeyHint:'done'}),list=h('div',{className:'tasks'}),tabs=h('div',{className:'tabs2'}),head=h('div',{className:'thead'});
  const T=()=>ymd(new Date),mine=()=>live('todo'),paper=()=>live('page').flatMap(p=>p.blocks.filter(b=>/^\s*(?:[-*+]\s+)?\[( |x)\]/.test(b.t)).map(b=>({p,b})));
  const addIt=()=>{const t=input.value.trim();if(!t)return;add({type:'todo',text:t,done:false,due:f==='today'?T():f==='cal'?(calSt.sel||T()):'',made:Date.now()});input.value='';fill()};
  input.onkeydown=e=>{if(e.key==='Enter')addIt()};
  const byTime=(a,b)=>(a.time||'99').localeCompare(b.time||'99')||(b.prio||0)-(a.prio||0)||a.made-b.made;
  const row=(t,late)=>{const mins=t.dur?durText(t):'',proj=t.project&&h('span',{className:'tp'},h('i',{className:'pdot'}),t.project),sub=(t.subs||[]).length&&(t.subs.filter(s=>s.done).length+'/'+t.subs.length);
    const meta=h('small',{className:'tmeta'},...[late&&t.due&&h('span',{className:'late',textContent:'Since '+dshort(t.due)}),f!=='today'&&f!=='cal'&&!late&&t.due&&h('span',{textContent:dshort(t.due)}),mins&&h('span',{textContent:mins}),sub&&h('span',{textContent:'☑ '+sub}),taskProg(t)!=null&&h('span',{textContent:'📎 '+t.res.length+' · '+Math.round(taskProg(t)*100)+'%'}),(t.prio>0)&&h('span',{className:'pr'+t.prio,textContent:PRIO[t.prio]}),proj].filter(Boolean).flatMap((x,i)=>i?[' · ',x]:[x]));
    if(proj)proj.firstChild.style.background='hsl('+hue(t.project)+' 65% 55%)';
    return h('div',{className:'trow tcard'+(t.done?' done':'')+(late?' over':'')},h('input',{type:'checkbox',className:'tcheck',checked:!!t.done,onchange:e=>{t.done=e.target.checked;t.at=Date.now();save(t,1);fill()}}),
      h('button',{className:'ttext',onclick:()=>todoSheet(t,fill)},h('span',{textContent:t.text}),meta),t.time&&h('span',{className:'ttime',textContent:t.time}))};
  const calView=row=>{const today=T(),now=new Date();calSt.m??=new Date(now.getFullYear(),now.getMonth(),1);calSt.sel??=today;const M=calSt.m,y=M.getFullYear(),mo=M.getMonth(),lead=(new Date(y,mo,1).getDay()+6)%7,days=new Date(y,mo+1,0).getDate(),key=d=>y+'-'+String(mo+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
    const due={},ex={};mine().filter(t=>!t.done&&t.due).forEach(t=>(due[t.due]||=[]).push(t));live('folder').filter(x=>x.exam).forEach(x=>(ex[x.exam]||=[]).push(x));
    const go=d=>{calSt.m=new Date(y,mo+d,1);fill()},cells=[...Array(lead)].map(()=>h('i'));
    for(let d=1;d<=days;d++){const k=key(d),n=(due[k]||[]).length;cells.push(h('button',{className:'cd'+(k===today?' today':'')+(k===calSt.sel?' sel':''),onclick:()=>{calSt.sel=k;fill()}},h('span',{textContent:d}),h('span',{className:'dots'},ex[k]&&h('u',{className:'ex'}),...[...Array(Math.min(n,3))].map(()=>h('u')))))}
    const sel=calSt.sel,sd=new Date(sel+'T00:00:00'),dayTasks=mine().filter(t=>t.due===sel&&(!t.done||(t.at&&ymd(new Date(t.at))===sel))),dayEx=ex[sel]||[];
    return[h('div',{className:'calhead'},I('arrow-left','Previous month',()=>go(-1)),h('b',{textContent:M.toLocaleDateString(undefined,{month:'long',year:'numeric'})}),I('arrow-right','Next month',()=>go(1)),B('Today',()=>{calSt.m=new Date(now.getFullYear(),now.getMonth(),1);calSt.sel=today;fill()})),
      h('div',{className:'cal'},...['M','T','W','T','F','S','S'].map(x=>h('small',{className:'cw',textContent:x})),...cells),
      h('div',{className:'tsec'},h('b',{textContent:sd.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'}).toUpperCase()}),B('Set exam',()=>{const fs=live('folder').sort((a,b)=>nameOf(a).localeCompare(nameOf(b)));if(!fs.length)return alert('Make a deck (folder) first, then set its exam date.');menuDialog('Exam on '+dshort(sel),fs.map(x=>({icon:'folder',label:nameOf(x)+(x.exam?' · '+dshort(x.exam):''),fn:()=>examDialog(x,sel,()=>todoPage())})))})),
      ...dayEx.map(x=>h('div',{className:'trow tcard exrow'},ico('calendar',18),h('button',{className:'ttext',onclick:()=>examDialog(x,null,()=>todoPage())},h('span',{textContent:x.examName||nameOf(x)+' exam'}),h('small',{className:'tmeta',textContent:x.examName?nameOf(x):'Exam'})))),
      ...dayTasks.sort(byTime).map(t=>row(t)),
      !dayTasks.length&&!dayEx.length?h('small',{className:'navl',textContent:'Nothing on this day. Type a task above to add it here.'}):null].filter(Boolean)};
  function fill(){mine().forEach(t=>{if(!t.done&&taskProg(t)>=.98){t.done=true;t.at=Date.now();save(t,1)}});const today=T(),all=mine(),open=all.filter(t=>!t.done),over=open.filter(t=>t.due&&t.due<today),todays=open.filter(t=>t.due===today),inbox=open.filter(t=>!t.due),up=open.filter(t=>t.due>today);
    const doneToday=all.filter(t=>t.done&&t.at&&ymd(new Date(t.at))===today),scope=over.length+todays.length+doneToday.length,left=[...over,...todays].reduce((a,t)=>a+(t.dur||0),0);
    head.hidden=!scope;if(scope)head.replaceChildren(h('small',{},'Done '+doneToday.length+' of '+scope,left?' · '+(left>=60?Math.floor(left/60)+' h '+(left%60?left%60+' min':''):left+' min')+' left':'',over.length?[' · ',h('span',{className:'late',textContent:'● '+over.length+' overdue'})]:''),h('div',{className:'pbar'},h('i',{style:'width:'+Math.round(doneToday.length/Math.max(scope,1)*100)+'%'})));
    tabs.replaceChildren(...[['inbox','Inbox',inbox.length],['today','Today',over.length+todays.length],['up','Upcoming',up.length],['all','All',all.length],['cal','Calendar',0]].map(([k,l,n])=>h('button',{className:f===k?'on':'',onclick:()=>{f=k;PS('tfilter',k);fill()}},l,h('sup',{textContent:n?' '+n:''}))));
    const out=[];
    if(f==='cal')out.push(...calView(row));
    else if(f==='today'){if(over.length)out.push(h('div',{className:'tsec'},h('b',{textContent:'OVERDUE '+over.length}),B('Move to today',()=>{over.forEach(t=>{t.due=today;save(t,1)});fill()})),...over.sort((a,b)=>a.due.localeCompare(b.due)||byTime(a,b)).map(t=>row(t,1)));
      out.push(h('div',{className:'tsec'},h('b',{textContent:'TODAY '+(todays.length+doneToday.filter(t=>t.due===today||!t.due).length)})),...todays.sort(byTime).map(t=>row(t)),...doneToday.map(t=>row(t)))}
    else if(f==='inbox')out.push(...inbox.sort(byTime).map(t=>row(t)));
    else if(f==='up')out.push(...up.sort((a,b)=>a.due.localeCompare(b.due)||byTime(a,b)).map(t=>row(t)));
    else out.push(...[...open.sort((a,b)=>(a.due||'9').localeCompare(b.due||'9')||byTime(a,b)),...all.filter(t=>t.done).sort((a,b)=>b.at-a.at)].map(t=>row(t,t.due&&t.due<today&&!t.done)));
    if(f==='all'||f==='inbox'){const fp=paper().filter(({b})=>f==='all'||!/^\s*(?:[-*+]\s+)?\[x\]/i.test(b.t));if(fp.length)out.push(h('div',{className:'tsec'},h('b',{textContent:'FROM YOUR PAPERS'})),...fp.map(({p,b})=>{const d=/^\s*(?:[-*+]\s+)?\[x\]/i.test(b.t);return h('div',{className:'trow tcard'+(d?' done':'')},h('input',{type:'checkbox',className:'tcheck',checked:d,onchange:e=>{b.t=b.t.replace(/^(\s*(?:[-*+]\s+)?)\[( |x)\]/,'$1['+(e.target.checked?'x':' ')+']');p.md=p.blocks.map(x=>x.t).join('\n');save(p,1);fill()}}),
      h('button',{className:'ttext',onclick:()=>note(p)},h('span',{textContent:b.t.replace(/^\s*(?:[-*+]\s+)?\[( |x)\]\s?/,'')}),h('small',{className:'tmeta',textContent:(p.title||'Untitled')})))}))}
    if(!out.some(x=>x.classList?.contains('trow')))out.push(h('small',{className:'navl',textContent:f==='today'?'Nothing planned for today.':'No tasks here.'}));
    if(f==='all'&&all.some(t=>t.done))out.push(bar(B('Clear completed',()=>{all.filter(t=>t.done).forEach(t=>{t.deleted=true;save(t,1)});fill()})));
    list.replaceChildren(...out)}
  show(h('div',{className:'sheet tpage'},h('div',{className:'bar top'},menuBtn(),h('h2',{textContent:'Tasks'})),head,tabs,h('div',{className:'bar tadd'},input,B('Add',addIt,'go')),list));fill()}
for(const n of ['drawing','todoPage']){const f=globalThis[n];globalThis[n]=function(...a){if(!restoring){const i=navStack.findLastIndex(e=>e[0]===n&&sameArgs(e[1],a));if(i>=0)navStack.length=i+1;else{navStack.push([n,a]);if(navStack.length>40)navStack.shift()}}return f.apply(this,a)}}
for(const n of ['note','reader','webreader']){const f=globalThis[n];globalThis[n]=function(...a){const r=f.apply(this,a);Promise.resolve(r).then(()=>(a[1]?dueMark:reviewChip)(a[0]));return r}}
NAVS.splice(4,0,['Tasks','tasks',()=>todoPage()]);
Object.assign(ICONS,{dsel:'M5 3l14 8-6 2-3 6z',ddiamond:'M12 3l9 9-9 9-9-9z',copy:'M9 9h11v11H9zM5 15V9'});

// ---- remove cards that are not linked to any file (choose which ones)
function cleanupCards(){const gone=c=>c.ref&&(!items.get(c.ref)||items.get(c.ref).deleted),cards=live('card'),groups=[['Their file was deleted','Made from a PDF, web page or paper that no longer exists.',cards.filter(gone),true],['Not linked to any file','Typed into a deck by hand or imported from Anki.',cards.filter(c=>!c.ref),false]];
  const picked=new Set(groups.filter(g=>g[3]).flatMap(g=>g[2].map(c=>c.id))),body=h('div'),go=B('',()=>{});
  const path=f=>f?(items.get(f.folder)?path(items.get(f.folder))+' › ':'')+f.name:'No deck';
  const upd=()=>{go.textContent='Remove '+picked.size+' selected';go.disabled=!picked.size};
  const draw=()=>{body.replaceChildren(...groups.flatMap(([title,sub,list])=>{if(!list.length)return[h('h3',{className:'sec',textContent:title+': 0'})];
      const byDeck=new Map;list.forEach(c=>{const k=c.folder||'';(byDeck.get(k)||byDeck.set(k,[]).get(k)).push(c)});
      const all=h('input',{type:'checkbox',checked:list.every(c=>picked.has(c.id)),onchange:e=>{list.forEach(c=>e.target.checked?picked.add(c.id):picked.delete(c.id));draw()}});
      return[h('label',{className:'cuh'},all,h('b',{textContent:title+': '+list.length})),h('small',{textContent:sub}),
        ...[...byDeck].map(([k,cs])=>h('details',{open:byDeck.size<3},h('summary',{},h('input',{type:'checkbox',checked:cs.every(c=>picked.has(c.id)),onclick:e=>e.stopPropagation(),onchange:e=>{cs.forEach(c=>e.target.checked?picked.add(c.id):picked.delete(c.id));draw()}}),' '+path(items.get(k))+' ('+cs.length+')'),
          ...cs.map(c=>h('label',{className:'cur'},h('input',{type:'checkbox',checked:picked.has(c.id),onchange:e=>{e.target.checked?picked.add(c.id):picked.delete(c.id);upd()}}),h('span',{textContent:stripMarks(c.front||'').slice(0,80)||'Image card'})))))]}));upd()};
  go.onclick=()=>{if(!picked.size||!confirm('Remove '+picked.size+' cards? They go to the Recycle bin.'))return;const n=picked.size;cards.filter(c=>picked.has(c.id)).forEach(drop);m.close();drawNav();alert('Removed '+n+' cards.')};go.className='go';
  const m=modal(h('h2',{textContent:'Remove unlinked cards'}),h('small',{textContent:'Tick the cards to remove. Removed cards go to the Recycle bin first, so you can restore them.'}),body,bar(go,B('Select none',()=>{picked.clear();draw()}),B('Close',()=>m.close())));draw();return m}

Object.assign(ICONS,{grid:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'});

// ---- settings follow you: every preference is saved as one synced item, so a new device (or a wiped browser) gets them back
const PREF_SKIP=/^(cid|signed|syncedAt|recent|trayMin|gateAt|settingsTab|dtool|dcolor|dwid|dfill|dkeep|tfilter|libtab|outline|wbOn|prefsRev|ftimer|paperpos|nav_.*)$/;
const prefsNow=()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!PREF_SKIP.test(k))o[k]=localStorage.getItem(k)}return o};
function savePrefs(){const o=prefsNow(),cur=items.get('prefs');if(cur&&!cur.deleted&&JSON.stringify(cur.vals)===JSON.stringify(o))return;
  const it=cur||{id:'prefs',type:'prefs'};it.vals=o;it.deleted=false;save(it,1);localStorage.setItem('prefsRev',it.rev)}
function applyPrefs(startup){const it=items.get('prefs');if(!it||it.deleted||!it.vals||it.rev<=+(localStorage.getItem('prefsRev')||0))return false;let changed=false;
  for(const [k,v] of Object.entries(it.vals))if(localStorage.getItem(k)!==v){localStorage.setItem(k,v);changed=true}
  for(const k of Object.keys(prefsNow()))if(!(k in it.vals)){localStorage.removeItem(k);changed=true}
  localStorage.setItem('prefsRev',it.rev);if(changed&&!startup)updateBanner('Settings changed on another device','Reload',()=>location.reload());return startup&&changed}
setInterval(()=>{try{if(!document.hidden&&items.size)savePrefs()}catch{}},15000);

// ---- ReadEra style: book rows with a cover, size and progress; reader with Contents / Bookmarks / Quotes
Object.assign(ICONS,{translate:'M4 5h8M8 3v2M6 5c0 4 3 7 6 8M12 5c0 4-3 7-6 8M13 21l4-10 4 10M14.5 18h5',quote:'M7 7h4v4c0 3-1 5-4 6M15 7h4v4c0 3-1 5-4 6'});
let coverChain=Promise.resolve();
const doCover=async(i,cover)=>{if(i.cover||i.deleted||!globalThis.pdfjsLib)return;try{const d=await fileData(i.src);if(!d)return;pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf=await pdfjsLib.getDocument({data:await(await fetch(d)).arrayBuffer(),isEvalSupported:false}).promise,pg=await pdf.getPage(1),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:170/v0.width}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;
    await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;i.cover=c.toDataURL('image/jpeg',.7);i.pages=pdf.numPages;save(i,1);pdf.destroy();if(cover.isConnected)cover.replaceChildren(h('img',{src:i.cover,alt:''}))}catch{}};
function bookRow(i,refresh){const isV=i.type==='video',bytes=sizeOf(items.get(i.src))*.75,size=isV?'':bytes>1e6?(bytes/1e6).toFixed(1)+' MB':Math.max(1,Math.round(bytes/1e3))+' KB',fmt=isV?'YouTube':i.type==='pdf'?'PDF':i.fmt==='pptx'?'PPTX':i.fmt==='docx'?'DOCX':'HTML',
    pct=isV?Math.round(progOf(i)*100):i.type==='pdf'?(i.pages&&i.last?Math.min(100,Math.round(i.last/i.pages*100)):0):i.type==='page'?Math.round(progOf(i)*100):(i.last||0),cover=isV?thumbEl(i,'cover wide'):h('div',{className:'cover t-'+i.type});
  if(!isV){if(i.cover)cover.append(h('img',{src:i.cover,alt:''}));else{cover.append(h('span',{className:'cx',textContent:fmt}));if(i.type==='pdf')coverChain=coverChain.then(()=>doCover(i,cover))}}
  const star=I('star','Favorite',()=>{i.fav=!i.fav;save(i,1);drawNav();refresh()});star.classList.toggle('on',!!i.fav);
  return h('div',{className:'tile book'+(isV?' wide':'')},h('button',{className:'cvb',onclick:()=>open(i),ariaLabel:'Open'},cover),h('button',{className:'name',onclick:()=>open(i)},h('b',{textContent:nameOf(i)}),h('small',{textContent:fmt+(size?', '+size:'')+(pct?' · '+pct+'%':'')}),pct>0&&h('div',{className:'pbar'},h('i',{style:'width:'+pct+'%'}))),
    h('span',{className:'bacts'},star,moreBtn(()=>itemActions(i))))}

// ---- v46: Decks, Browse cards and Statistics share one tab row
{const segs=on=>h('div',{className:'segs'},...[['decks','Decks',()=>decks()],['browse','Browse cards',()=>browser()],['stats','Statistics',()=>stats()]].map(([k,l,f])=>h('button',{className:on===k?'on':'',textContent:l,onclick:f})));
  const wrap=(fn,k)=>function(...a){const r=fn.apply(this,a),tab=()=>{const m=document.querySelector('main');if(m&&!m.querySelector(':scope>.segs'))m.prepend(segs(k))};tab();Promise.resolve(r).then(tab);return r};
  decks=wrap(decks,'decks');browser=wrap(browser,'browse');stats=wrap(stats,'stats')}

// ---- v49: Home, sync dot
function streakInfo(){const by=new Map(live('stat').map(x=>[x.day,x.n])),day=studyDate;let cur=0,i=by.get(day(0))>0?0:1;while(by.get(day(-i))>0){cur++;i++}
  const days=[...by.entries()].filter(([,n])=>n>0).map(([d])=>d).sort();let best=0,run=0,prev=null;for(const d of days){run=prev&&Math.round((Date.parse(d)-Date.parse(prev))/864e5)===1?run+1:1;best=Math.max(best,run);prev=d}
  return{cur,best:Math.max(best,cur),by,day}}
const tmk=n=>{n=Math.floor(n||0);const m=Math.floor(n/60),sec=String(n%60).padStart(2,'0');return m>=60?Math.floor(m/60)+':'+String(m%60).padStart(2,'0')+':'+sec:m+':'+sec};
function home(){let rowEl;const edge=d=>{const e=h('div',{className:'hedge '+(d<0?'l':'r')});let raf=0;const go=()=>{if(!rowEl)return;rowEl.scrollLeft+=d*7;raf=requestAnimationFrame(go)};
    e.hidden=true;(edge.all||=[]).push([d,e]);e.onmouseenter=()=>{rowEl.style.scrollBehavior='auto';rowEl.style.scrollSnapType='none';cancelAnimationFrame(raf);raf=requestAnimationFrame(go)};e.onmouseleave=()=>{cancelAnimationFrame(raf);rowEl.style.scrollBehavior='';rowEl.style.scrollSnapType=''};return e};const slide=d=>rowEl?.scrollBy({left:d*rowEl.clientWidth*.8,behavior:'smooth'}),now=Date.now(),td=ymd(new Date),hr=new Date().getHours(),greet=hr<12?'Good morning':hr<17?'Good afternoon':'Good evening',
    due=unburied(cardsIn('')).filter(({c,key})=>{const v=c.s[key];return !later(v,now)||(v.ivl===0&&v.due<=now+LEARN_AHEAD)}).length,
    todo=live('todo').filter(t=>!t.done&&t.due&&t.due<=td),recent=PG('recent',[]).map(id=>items.get(id)).filter(i=>i&&!i.deleted&&i.type!=='folder'&&look[i.type]);
  const where=i=>i.type==='pdf'&&i.pages?'Page '+(i.last||1)+' of '+i.pages:progOf(i)>0?Math.round(progOf(i)*100)+'% done':typeName(i);
  const cont=recent.find(i=>['pdf','video','web'].includes(i.type)),rest=recent.filter(i=>i!==cont),
    spot=i=>i.type==='video'?(i.last?tmk(i.last)+(i.dur?' of '+tmk(i.dur):''):'Not started'):i.type==='pdf'?(i.pages?'Page '+Math.max(1,i.last||1)+' of '+i.pages:'Page '+Math.max(1,i.last||1)):Math.round(i.last||0)+'% read',
    contCard=cont&&h('section',{className:'hsecw'},h('div',{className:'contcard'},thumbEl(cont,'contth'),h('div',{className:'contb'},h('small',{textContent:'Continue where you left off'}),h('b',{textContent:(nameOf(cont)||'Untitled').replace(/\.(pdf|docx|pptx)$/i,'').slice(0,80)}),h('small',{textContent:typeName(cont)+' · '+spot(cont)}),progOf(cont)>0&&h('div',{className:'pbar'},h('i',{style:'width:'+Math.round(progOf(cont)*100)+'%'}))),B('Continue',()=>open(cont),'go')));
  const sk=streakInfo(),weeks=17,cellsH=[];
  {const wd=(new Date(day0()).getDay()+6)%7,first=-(weeks-1)*7-wd;for(let k=0;k<weeks*7;k++){const o=first+k;if(o>0){cellsH.push(h('i',{className:'hm0 off'}));continue}const d=sk.day(o),n=sk.by.get(d)||0,lv=n>=50?4:n>=25?3:n>=10?2:n>0?1:0;cellsH.push(h('i',{className:'hm'+lv+(o===0?' now':''),title:dshort(d)+': '+n+(n===1?' review':' reviews')}))}}
  const act=h('section',{className:'hsecw'},h('b',{className:'hsec'},ico('chart',14),h('span',{textContent:'Activity'})),h('div',{className:'hact'},h('div',{className:'hstreak'},h('b',{textContent:sk.cur}),h('small',{textContent:sk.cur===1?'day streak':'day streak'}),h('small',{className:'hbest',textContent:'Best '+sk.best+(sk.by.get(studyDate())?' · '+sk.by.get(studyDate())+' today':'')})),h('div',{className:'heat'},...cellsH)));
  const rc=(i,n)=>h('button',{className:'rcard',style:'--i:'+n,onclick:()=>open(i)},thumbEl(i),h('div',{className:'rcb'},h('div',{className:'rct'},tico(i,15),h('b',{textContent:(nameOf(i)||'Untitled').replace(/\.(pdf|docx|pptx)$/i,'').slice(0,60)})),h('small',{textContent:where(i)})),progOf(i)>0&&h('div',{className:'pbar'},h('i',{style:'width:'+Math.round(progOf(i)*100)+'%'})));
  const card=(cls,ic,big,sub,btn,fn)=>h('div',{className:'hcard '+cls},h('div',{className:'hic'},ico(ic,22)),h('b',{className:'hbig',textContent:big}),h('small',{textContent:sub}),btn&&B(btn,fn,'go'));
  show(h('div',{className:'sheet home'},h('div',{className:'meta head1'},h('div',{className:'hl'},menuBtn()),h('div',{className:'acts'},I('search','Search',quickSwitch))),
    h('h1',{className:'hgreet',textContent:greet}),contCard,
    rest.length?h('section',{className:'hsecw'},h('b',{className:'hsec'},ico('clock',14),h('span',{textContent:'Recently visited'}),h('span',{className:'hnav'},I('arrow-left','Slide left',()=>slide(-1)),I('arrow-right','Slide right',()=>slide(1)))),h('div',{className:'hwrap'},(rowEl=h('div',{className:'hrow'},...rest.slice(0,8).map(rc))),edge(-1),edge(1))):recent.length?null:h('section',{className:'hsecw'},h('div',{className:'hcard'},h('small',{textContent:'Open a PDF, page or video from your Library and it will show up here.'}),B('Open Library',()=>library(),'go'))),
    h('section',{className:'hsecw'},h('b',{className:'hsec'},ico('check',14),h('span',{textContent:'Today'})),h('div',{className:'hgrid'},
      card('rev','refresh',due?due+' to review':'All caught up',due?'Cards due or new':'Nothing due right now',due?'Start':null,()=>study('',true)),
      card('tsk','check',todo.length?todo.length+(todo.length>1?' tasks':' task')+' today':'No tasks today',todo.slice(0,3).map(t=>t.text).join(' · ')||'Nothing planned',null))),act));
  const t=document.querySelector('.hcard.tsk');if(t){t.classList.add('tap');t.onclick=()=>todoPage()}
  if(rowEl){const ed=edge.all.splice(0).slice(-2),upd=()=>{for(const[d,e]of ed)e.hidden=d<0?rowEl.scrollLeft<4:rowEl.scrollLeft+rowEl.clientWidth>=rowEl.scrollWidth-4};rowEl.addEventListener('scroll',upd,{passive:true});requestAnimationFrame(()=>requestAnimationFrame(upd));setTimeout(upd,700)}}
{const _sync=sync;sync=async function(q){if(syncing)return;const t0=localStorage.getItem('syncedAt');if(localStorage.getItem('cid')&&!(q&&syncSt.s==='warn'))setDot('busy','Syncing…');
  try{await _sync.call(this,q)}finally{const bad=[...tasks].find(x=>x.bad);
    if(asked&&syncSt.s==='warn')return;
    if(bad)setDot('bad','Sync failed. Tap to retry.');
    else if(localStorage.getItem('syncedAt')!==t0)setDot('ok','Synced '+new Date(+localStorage.getItem('syncedAt')).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}));
    else setDot(localStorage.getItem('syncedAt')?'ok':'ok',syncSt.msg==='Syncing…'?'Google Drive sync':syncSt.msg)}}}
Object.assign(ICONS,{home:'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10'});
