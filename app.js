(()=>{'use strict';
const data=JSON.parse(document.querySelector('#page-data').textContent),root=document.querySelector('#overlay-root');let activeModal=null,lastFocus=null,popup=null,photoIndex=0,heroIndex=0,popupTrigger=null,popupScroll=0;
const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function close(){root.innerHTML='';document.body.style.overflow='';activeModal=null;if(lastFocus?.isConnected)lastFocus.focus();}
function closePopup(){popup?.remove();popup=null;if(popupTrigger)popupTrigger.setAttribute('aria-expanded','false');popupTrigger=null;}
function modal(title,body,cls=''){closePopup();lastFocus=document.activeElement;root.innerHTML=`<div class="overlay ${cls}" role="presentation"><section class="panel" role="dialog" aria-modal="true" aria-label="${E(title)}"><button class="close" type="button" aria-label="关闭">×</button>${title?`<h2>${E(title)}</h2>`:''}${body}</section></div>`;activeModal=root.firstElementChild;document.body.style.overflow='hidden';root.querySelector('.close').addEventListener('click',close);activeModal.addEventListener('click',e=>{if(e.target===activeModal)close()});root.querySelector('button,input,a')?.focus();}
function toast(t){document.querySelector('.toast')?.remove();const d=document.createElement('div');d.className='toast';d.setAttribute('role','status');d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),3000)}
function toY(y){if(y===0){window.scrollTo({top:0,behavior:motionAllowed()?'smooth':'instant'});return}const scale=document.querySelector('.design').getBoundingClientRect().width/1440;window.scrollTo({top:y*scale,behavior:'smooth'})}
function pages(){
 modal('浏览这座山谷',`<div class="reading-summary">正在阅读：${E(data.title)}</div><div class="tabs reader-tabs"><button class="active" data-directory="sections">本页目录</button><button data-directory="all">全部21页</button><button data-directory="routes">小九推荐路线</button></div><div id="directory-body"></div>`);
 const target=root.querySelector('#directory-body');
 function show(kind){
  root.querySelectorAll('[data-directory]').forEach(b=>b.classList.toggle('active',b.dataset.directory===kind));
  if(kind==='all'){target.innerHTML=`<div class="page-grid">${PAGES.map(p=>`<a class="${p.slug===data.slug?'current':''}" href="${p.slug}.html" ${p.slug===data.slug?'aria-current="page"':''}><small>${String(p.number).padStart(2,'0')}</small>${E(p.title)}</a>`).join('')}</div>`;}
  else if(kind==='routes'){renderRoutes(target);}
  else{const sections=data.sections||[];target.innerHTML=`<div class="section-list">${sections.map((t,i)=>`<button type="button" data-section-y="${t.y}" ${t.selector?`data-section-selector="${E(t.selector)}"`:""}><small>${String(i+1).padStart(2,'0')}</small><span>${E(t.title)}</span></button>`).join('')}</div><div class="modal-links"><button type="button" class="secondary" id="directory-top">回到本页开头</button></div>`;target.querySelectorAll('[data-section-y]').forEach(b=>b.onclick=()=>{const y=+b.dataset.sectionY,selector=b.dataset.sectionSelector;close();if(selector)document.querySelector(selector)?.scrollIntoView({behavior:motionAllowed()?"smooth":"instant",block:"start"});else toY(y-65)});target.querySelector('#directory-top').onclick=()=>{close();toY(0)};}
 }
 root.querySelectorAll('[data-directory]').forEach(b=>b.onclick=()=>show(b.dataset.directory));show('sections');
}
const menus={index:['index','intro','history','sites','people','digital'],intro:['intro','education','directory'],history:['history','construction','milestone'],sites:['sites','office','command','residence'],people:['people','directory','peng','zhao','sun','arrival','together','letters'],digital:['digital','collection','education']};
function navMenu(el){
 if(popup&&popupTrigger===el){closePopup();return}
 closePopup();popupTrigger=el;popupScroll=window.scrollY;el.setAttribute('aria-expanded','true');el.setAttribute('aria-controls','current-nav-popup');
 const k=el.dataset.menu,rect=(el.closest('.nav-item')||el).getBoundingClientRect();popup=document.createElement('nav');popup.id='current-nav-popup';popup.className='nav-popup';popup.setAttribute('aria-label','栏目导航');
 popup.innerHTML=(menus[k]||menus.index).map(slug=>{const p=PAGES.find(p=>p.slug===slug);return `<a class="${slug===data.slug?'current':''}" href="${slug}.html"${slug===data.slug?' aria-current="page"':''}>${E(p.title)}</a>`}).join('');
 document.body.append(popup);popup.style.left=Math.max(10,Math.min(rect.left,innerWidth-popup.offsetWidth-12))+'px';popup.style.top=Math.max(8,Math.min(rect.bottom+14,innerHeight-popup.offsetHeight-12))+'px';popup.querySelector('a')?.focus();
}
function search(q=''){modal('搜索九〇九',`<form class="search-big"><input type="search" name="query" value="${E(q)}" aria-label="输入关键词" placeholder="输入人物、建筑或年份"/><button class="primary">搜索</button></form><div class="results" aria-live="polite"></div>`);const f=root.querySelector('form');f.addEventListener('submit',e=>{e.preventDefault();showResults(new FormData(f).get('query'))});showResults(q);root.querySelector('input').focus()}
function showResults(q){smartResults(q)}
function lightbox(src,onlySources=null){
 const items=data.photos.filter(p=>p.w>120&&p.h>100&&(!onlySources||onlySources.includes(p.src)));if(onlySources)items.sort((a,b)=>onlySources.indexOf(a.src)-onlySources.indexOf(b.src));if(!items.some(p=>p.src===src))items.unshift({src,name:data.title,w:1000,h:700,x:0,y:-1000});photoIndex=Math.max(0,items.findIndex(p=>p.src===src));
 function draw(){
  const p=items[photoIndex];if(!p)return;
  modal('',`<button class="lightbox-nav lightbox-prev" aria-label="上一张照片">‹</button><div class="photo-stage"><img src="${E(p.src)}" alt="${E(caption(p))}" draggable="false"/></div><button class="lightbox-nav lightbox-next" aria-label="下一张照片">›</button><div class="photo-toolbar"><button data-photo-command="out" aria-label="缩小照片">−</button><output aria-label="照片缩放比例">100%</output><button data-photo-command="in" aria-label="放大照片">＋</button><button data-photo-command="fit">适应窗口</button><button data-photo-command="actual">原始尺寸</button><a href="${E(p.src)}" download="${E(data.slug)}-photo-${photoIndex+1}.webp">保存图片</a></div><p class="lightbox-caption">${E(caption(p))}　${photoIndex+1} / ${items.length}</p>`,'lightbox');
  const stage=root.querySelector('.photo-stage'),im=stage.querySelector('img'),out=root.querySelector('output');let scale=1,px=0,py=0,drag=null;
  function update(){const maxX=Math.max(0,(im.offsetWidth*scale-stage.clientWidth)/2),maxY=Math.max(0,(im.offsetHeight*scale-stage.clientHeight)/2);px=Math.max(-maxX,Math.min(maxX,px));py=Math.max(-maxY,Math.min(maxY,py));im.style.transform=`translate(${px}px,${py}px) scale(${scale})`;out.value=Math.round(scale*100)+'%';out.textContent=out.value;stage.style.cursor=scale>1?'grab':'zoom-in';}
  function zoom(next){scale=Math.max(.5,Math.min(8,next));if(scale<=1)px=py=0;update()}
  root.querySelectorAll('[data-photo-command]').forEach(b=>b.onclick=()=>{const cmd=b.dataset.photoCommand;if(cmd==='in')zoom(scale*1.25);if(cmd==='out')zoom(scale/1.25);if(cmd==='fit'){scale=1;px=py=0;update()}if(cmd==='actual')zoom(im.naturalWidth/(im.offsetWidth||1))});
  stage.addEventListener('wheel',e=>{e.preventDefault();zoom(scale*(e.deltaY<0?1.12:1/1.12))},{passive:false});
  stage.addEventListener('dblclick',()=>zoom(scale>1?1:2));
  stage.addEventListener('pointerdown',e=>{if(scale<=1)return;drag={x:e.clientX,y:e.clientY,px,py};stage.setPointerCapture(e.pointerId);stage.classList.add('dragging')});
  stage.addEventListener('pointermove',e=>{if(!drag)return;px=drag.px+e.clientX-drag.x;py=drag.py+e.clientY-drag.y;update()});
  for(const event of ['pointerup','pointercancel'])stage.addEventListener(event,()=>{drag=null;stage.classList.remove('dragging')});
  root.querySelector('.lightbox-prev').onclick=()=>{photoIndex=(photoIndex-1+items.length)%items.length;draw()};root.querySelector('.lightbox-next').onclick=()=>{photoIndex=(photoIndex+1)%items.length;draw()};im.onload=update;
 }
 draw();
}
function caption(p){if(p.caption)return p.caption;const nearby=data.texts.filter(t=>t.y>=p.y+p.h-8&&t.y<p.y+p.h+70&&Math.abs(t.x-p.x)<p.w+70).sort((a,b)=>a.y-b.y);return nearby[0]?.text.trim()||data.title+' · 影像资料'}
function guide(){
 modal('小九带你探索',`<div class="guide-heading jiuHost"><button type="button" class="jiuActor" aria-label="点点小九，换一条探索线索"><svg aria-hidden="true" viewBox="-20 57 740 684" overflow="hidden" data-pose="0">
<defs>
<clipPath id="jiuTorso"><path d="M0 60H700V390H548L536 564L558 720H140L161 564L150 390H0Z"/></clipPath>
<clipPath id="jiuThinking"><path d="M0 60H700V390H548L536 564L510 599H700V740H0Z"/></clipPath>
<g id="jiuMitt" stroke="#081526" stroke-width="8" stroke-linejoin="round" fill="#fff1df"><path d="M-25 36Q-53 20-42-16Q-31-50 1-43Q24-41 30-17C61-6 39 23 24 11Q20 44-25 36Z"/></g>
<g id="jiuArm" stroke="#091629" stroke-width="9"><path d="M166 400Q87 423 71 316L9 339Q24 504 159 481Z" fill="#104675"/><use href="#jiuMitt" transform="translate(42 310) rotate(-8) scale(1.2)"/></g>
</defs>
<image class="jiuFigure" x="58" y="77" width="582" height="640" href="assets/xiaojiu-full.webp"/>
<g fill="none" stroke="#091629" stroke-width="10" stroke-linejoin="round" stroke-linecap="round">
<g class="jiuHappy"><path fill="#0d4070" stroke="none" d="M246 249H450V340H246Z"/><path d="M263 302Q288 243 319 301M379 302Q406 243 434 301" stroke-width="16"/></g>
<g class="jiuLift"><use href="#jiuArm"/><use href="#jiuArm" transform="translate(698 0) scale(-1 1)"/></g>
<g class="jiuHold">
<path d="M151 405Q75 418 102 514L197 523L200 465Q132 472 151 405ZM547 405Q623 418 596 514L501 523L498 465Q566 472 547 405Z" fill="#154e80"/>
<g class="jiuEnvelope"><rect x="182" y="414" width="334" height="166" rx="12" fill="#fff3db"/><path d="M186 427L348 531L511 427M189 571L300 502M510 571L401 502" stroke-width="6"/><circle cx="349" cy="523" r="18" fill="#c44030" stroke="none"/></g>
<g class="jiuPhoto" transform="rotate(-5 349 495)"><rect x="190" y="405" width="318" height="196" rx="6" fill="#fff7e8"/><image x="202" y="417" width="294" height="168" href="assets/0749bf847eb47e0f650bd29053fb87cf1c298f60.webp" preserveAspectRatio="xMidYMid slice"/></g>
<g class="jiuBook"><path d="M173 410Q270 396 349 448Q428 396 525 410V568Q433 561 349 603Q265 561 173 568Z" fill="#fff4de"/><path d="M166 432L349 475L532 432V579L349 615L166 579Z" fill="#915139"/><path d="M349 475V609M391 516L470 500M391 540L451 528" stroke="#f8cc95" stroke-width="7"/></g>
<use href="#jiuMitt" transform="translate(177 504) scale(1.15)"/><use href="#jiuMitt" transform="translate(521 504) scale(-1.15 1.15)"/>
</g>
<g class="jiuTicket" transform="rotate(12 643 236)"><rect x="590" y="121" width="104" height="187" rx="6" fill="#fff0d4"/><path d="M615 123V209L641 188L667 209V123" stroke="none" fill="#c53529"/><use href="#jiuMitt" transform="translate(665 308) scale(-1 1)"/></g>
<path class="jiuWonder" d="M604 183C585 106 708 112 675 172Q664 187 640 201L638 216M637 248V250" stroke="#ac392a" stroke-width="17"/>
<g class="jiuThink"><path d="M521 543Q620 542 587 411L527 419Q555 465 491 465Z" fill="#154e80"/><use href="#jiuMitt" transform="translate(507 416) scale(-1.2 1.2)"/><path d="M609 216h2M639 184h4M667 141h8" stroke="#164975" stroke-width="26"/></g>
</g></svg></button><div class="jiuCopy"><div aria-live="polite" aria-atomic="true"><h3>你好，我是小九。</h3><p>${E(contextHint())}</p></div><div class="jiuActions"><button type="button" class="jiuNext">点点小九，找条线索</button><a hidden></a></div></div></div><div class="jiuBar"><button id="guide-mailbox"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 5H22V19H2Z M2 6L12 13L22 6"/></svg>记忆信箱</button><button id="passport"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 2H20V22H5Z M5 2V22 M9 2V22 M12 8H17 M12 12H15"/></svg>纪念册</button><button id="jiuMore" aria-expanded="false" aria-controls="jiuExtra">更多导览<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 9L12 15L18 9"/></svg></button></div><div id="jiuExtra" hidden>${contextLinks()}<div id="guide-routes"></div><button class="secondary" id="guide-directory">看看本页目录</button></div>`,'jiuSolo');
 const more=root.querySelector('#jiuMore'),extra=root.querySelector('#jiuExtra');
 more.onclick=()=>{
  extra.hidden=!extra.hidden;
  more.setAttribute('aria-expanded',String(!extra.hidden));
  if(!extra.hidden)more.scrollIntoView({block:'start',behavior:motionAllowed()?'smooth':'instant'});
 };
 const prevJiu=PAGES.find(p=>p.slug===prior909?.slug);
 const lineJiu=document.createElement('div');lineJiu.className='passline';
 lineJiu.innerHTML='<span>山谷印章 '+stampCount()+' / 6</span>'+(prevJiu&&prevJiu.slug!==data.slug?'<a href="'+prevJiu.slug+'.html?resume='+Number(prior909.y)+'">接着读 · '+E(prevJiu.title)+'</a>':'<span>已到访 '+[...seen909()].filter(x=>x!=='mail').length+' / 21 页</span>');
 extra.prepend(lineJiu);
 root.querySelector('#passport').onclick=passport909;
 renderRoutes(root.querySelector('#guide-routes'));root.querySelector('#guide-mailbox').onclick=mailbox;root.querySelector('#guide-directory').onclick=pages;
 const tips=[
 [1,'一封寄往山谷的信','信封上的“成都291信箱”，连着建设者和远方的家人。','letters','走进通信故事'],
 [2,'看看我手里的照片','院部旧址的房屋围成一座院落。一起去看看当年的办公地点吧。','office','走进院部旧址'],
 [3,'翻到故事的第一页','刚来到山谷时，大家住在哪里，吃些什么？听听亲历者的讲述。','arrival','初到山谷'],
 [4,'送你一张参观票！','打开山谷纪念册，看看你收集了几枚印章，还能预览参观纪念票。','pass','查看纪念册'],
 [5,'山谷里也有学校吗？','跟着孙吉荣老师，去看看九〇九子弟学校的课堂和合影。','sun','认识孙吉荣'],
 [6,'认识一下我的朋友们吧！','从建设者的名字出发，看看他们在山谷里做过哪些工作。','directory','翻开人物名录'],
 [7,'这一年发生了什么？','时间线从 1965 年开始。点选不同年份，就能读到当年的故事。','history','前往时间线']
 ].filter(t=>t[3]!==data.slug);
 const box=root.querySelector('.jiuHost'),actor=box.querySelector('.jiuActor'),svg=actor.querySelector('svg'),next=box.querySelector('.jiuNext'),link=box.querySelector('a');
 let current=0,step=-1,anim;
 function pose(id){
  svg.dataset.pose=String(id);
  anim?.cancel();
  if(motionAllowed())anim=svg.animate([{transform:'translateY(3px) scale(.94)'},{transform:'translateY(-3px) rotate('+([0,6,4].includes(id)?'-4':'2')+'deg)'},{transform:'none'}],{duration:390,easing:'ease-out'})
 }
 pose(0);
 actor.onclick=next.onclick=()=>{
  step=(step+1)%tips.length;
  const [id,title,body,slug,label]=tips[step];current=id;pose(id);
  box.querySelector('h3').textContent=title;box.querySelector('p').textContent=body;
  next.textContent='换条线索';link.hidden=false;link.textContent=label+' ↗';
  link.href=slug==='pass'?'#passport':slug+'.html';
  link.onclick=slug==='pass'?e=>{e.preventDefault();e.stopPropagation();passport909()}:null;
 };
 function reaction(node,id){
  if(!node)return;
  node.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')pose(id)});
  node.addEventListener('pointerleave',()=>pose(current));
  node.addEventListener('focus',()=>pose(id));node.addEventListener('blur',()=>pose(current));
 }
 root.querySelectorAll('#guide-routes [data-route]').forEach((b,i)=>reaction(b,[7,2,3][i]));
 reaction(root.querySelector('#passport'),4);reaction(root.querySelector('#guide-mailbox'),1);reaction(root.querySelector('#guide-directory'),5);
}
const readingRoutes=[
 {title:'沿着时间',tag:'HISTORY',desc:'从基地概况读到建设与试验。',pages:['intro','construction','milestone','history']},
 {title:'走进旧址',tag:'PLACES',desc:'从办公院落走近工作与生活空间。',pages:['sites','office','command','residence']},
 {title:'认识这群人',tag:'PEOPLE',desc:'从人物经历，读到山谷中的日子。',pages:['people','peng','zhao','sun','arrival','together','letters']}
];
function renderRoutes(target){target.innerHTML=`<div class="route-choices">${readingRoutes.map((r,i)=>`<button class="route-choice" data-route="${i}"><small>${r.tag}</small><strong>${r.title} · ${r.pages.filter(s=>seen909().has(s)).length}/${r.pages.length}</strong><span>${r.desc}</span></button>`).join('')}</div>`;target.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>routeDetail(+b.dataset.route));}
function routeDetail(index){const r=readingRoutes[index];modal(r.title,`<p>${E(r.desc)}</p><div class="route-list">${r.pages.map((slug,i)=>{const p=PAGES.find(p=>p.slug===slug);const cover=window.COVERS?.[slug];return `<a class="route-stop" href="${slug}.html"><small>${String(i+1).padStart(2,'0')}</small>${cover?`<img src="${E(cover)}" alt=""/>`:''}<div><strong>${E(p.title)}</strong><span>${slug===data.slug?'你正在这里':seen909().has(slug)?'已到访':'打开这一页'}</span></div></a>`}).join('')}</div><div class="modal-links"><button class="secondary" id="back-guide">换一条阅读路线</button></div>`);root.querySelector('#back-guide').onclick=guide;}

const memories=[{title:'初到山谷',tag:'进山 · 落脚',text:'先来到山里的人，面对住宿、道路和饮水等生活问题。有人借住在当地群众家中，也有人搭起草棚和简易房屋。',href:'arrival'},{title:'一起工作的日子',tag:'岗位 · 协作',text:'从设计、施工到设备安装和运行，不同岗位围绕同一项工程衔接工作。走进建设与试验的现场，认识这些具体的协作。',href:'together'},{title:'写给远方的信',tag:'家书 · 牵挂',text:'“成都291信箱”连接山谷与远方。沿着这个通信代号，认识建设者与家人之间的往来。',href:'letters'}];
function mailbox(){if(data.slug!=='people'){location.href='people.html#mailbox';return}modal('小九的记忆信箱',`<span class="small-kicker">909 MEMORY MAILBOX</span><p>打开一封记忆，走进山谷中的日子。</p><div class="tabs">${memories.map((m,i)=>`<button data-memory="${i}" class="${i===0?'active':''}">${E(m.title)}</button>`).join('')}<button data-memory="write">写下我的记忆</button></div><div id="memory-body"></div>`);const panel=root.querySelector('#memory-body');function show(v){root.querySelectorAll('[data-memory]').forEach(b=>b.classList.toggle('active',b.dataset.memory===String(v)));if(v==='write'){panel.innerHTML=`<form id="memory-form"><label class="field">称呼<input name="name" required maxlength="30" placeholder="你希望小九怎样称呼你"/></label><label class="field">想留下的话<textarea name="message" required maxlength="1500" placeholder="写下一段与你、家人或这次参观有关的记忆"></textarea></label><button class="primary">保存这封信</button><p class="note">信件保存在当前浏览器，可导出留存。</p></form><div id="saved-memories"></div>`;root.querySelector('#memory-form').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);let list=readLocal('xiaojiu-letters');list.push({name:f.get('name'),message:f.get('message'),time:new Date().toLocaleString('zh-CN')});try{localStorage.setItem('xiaojiu-letters',JSON.stringify(list));e.target.reset();saved();posted909()}catch{toast('请导出信件留存');exportJSON(list,'小九的记忆信件.json')}};function saved(){const list=readLocal('xiaojiu-letters');root.querySelector('#saved-memories').innerHTML=list.map((l,i)=>`<article class="memory"><span class="stamp">${E(l.name)} · ${E(l.time)}</span><p>${E(l.message)}</p></article>`).join('')+(list.length?'<button class="secondary" id="export-memories">导出信件</button>':'');root.querySelector('#export-memories')?.addEventListener('click',()=>exportJSON(list,'小九的记忆信件.json'))}saved();draft909()}else{const m=memories[+v];panel.innerHTML=`<article class="memory-flip"><div class="memory-card-inner"><button class="memory-face memory-front" aria-label="打开这封记忆" aria-expanded="false"><span class="envelope-seal">909</span><span class="front-content"><small>一封来自山谷的记忆 · ${String(+v+1).padStart(2,'0')}</small><strong>${E(m.title)}</strong><em>点击拆开这封记忆</em></span></button><div class="memory-face memory-back" inert aria-hidden="true"><span class="stamp">${E(m.tag)}</span><h3>${E(m.title)}</h3><p>${E(m.text)}</p><div class="modal-links"><a class="primary" href="${m.href}.html">继续读这段故事</a><button type="button" class="secondary" aria-label="收起这封记忆">收起信件</button></div></div></div></article><button class="mailbox-next" id="next-memory">再看看下一封记忆</button>`;const flip=panel.querySelector('.memory-flip'),front=panel.querySelector('.memory-front'),back=panel.querySelector('.memory-back');function turn(open){flip.classList.toggle('open',open);front.setAttribute('aria-expanded',String(open));front.inert=open;back.inert=!open;back.setAttribute('aria-hidden',String(!open));setTimeout(()=>{(open?back.querySelector('a'):front)?.focus()},180)}front.onclick=()=>turn(true);back.querySelector('button').onclick=()=>turn(false);panel.querySelector('#next-memory').onclick=()=>show((+v+1)%memories.length)}}root.querySelectorAll('[data-memory]').forEach(b=>b.onclick=()=>show(b.dataset.memory));show(0)}
function readLocal(k){try{return JSON.parse(localStorage.getItem(k)||'[]')}catch{return[]}}
function exportJSON(v,name){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(v,null,2)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function contribute(kind='物品征集'){if(data.slug!=='collection'){location.href='collection.html#contribute';return}modal(kind==='更多'?'记忆资料征集':kind,`<p>记录老照片、物件或文字背后的故事。</p><form id="contribute-form"><label class="field">资料类型<select name="type"><option>老照片</option><option>物件</option><option>视频</option><option>文字回忆</option></select></label><label class="field">资料名称<input name="title" required maxlength="80"/></label><label class="field">资料说明<textarea name="story" required placeholder="时间、地点、人物，以及你知道的故事"></textarea></label><label class="field">称呼<input name="name" maxlength="40"/></label><button class="primary">保存资料记录</button> <button type="button" class="secondary" id="export-records">导出记录</button><p class="note">资料记录保存在当前浏览器。</p><div id="contribute-status" role="status"></div></form>`);if(kind&&[...root.querySelector('select').options].some(o=>o.value===kind))root.querySelector('select').value=kind;root.querySelector('form').onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));const list=readLocal('909-contributions');list.push({...v,time:new Date().toISOString()});try{localStorage.setItem('909-contributions',JSON.stringify(list));root.querySelector('#contribute-status').innerHTML='<p class="success">这份资料记录已保存。</p>'}catch{exportJSON(list,'九〇九资料记录.json')}};root.querySelector('#export-records').onclick=()=>exportJSON(readLocal('909-contributions'),'九〇九资料记录.json')}
function exhibit(){const cards=[['intro','认识九〇九'],['construction','走进建设现场'],['milestone','1970年的重要节点'],['office','观察院部旧址'],['command','探访山头指挥部'],['people','认识山谷里的人']];modal('山谷中的九〇九',`<p>选择一个展览章节，沿着真实的人、事件与场所继续阅读。</p><div class="gallery-grid">${cards.map(([slug,title])=>{const cover=window.COVERS?.[slug];return `<a href="${slug}.html">${cover?`<img src="${E(cover)}" alt="${E(title)}"/>`:''}<strong>${E(title)}</strong></a>`}).join('')}</div>`)}
const siteNames=['401 反应堆厂房','地下指挥所','设计大楼','专家楼','原一号门','基地石匾','机关红砖楼','山头指挥部','旧居院门','院士展廊'];
function siteDetail(name){const t=data.texts.find(t=>t.text.trim()===name);if(!t)return;const photos=data.photos.filter(p=>Math.abs(p.x-t.x)<140&&t.y-(p.y+p.h)>0&&t.y-(p.y+p.h)<150&&p.w<600);const photo=photos.sort((a,b)=>b.y-a.y)[0];const details=data.texts.filter(q=>Math.abs(q.x-t.x)<30&&q.y>t.y&&q.y<t.y+200&&q.text.trim().length>12);let target=name.includes('401')?'milestone':name.includes('指挥')?'command':name.includes('旧居')||name.includes('专家')?'residence':'office';modal(name,`${photo?`<img src="${E(photo.src)}" alt="${E(name)}" style="width:100%;max-height:380px;object-fit:cover;border-radius:10px;margin-top:15px"/>`:''}${details.map(q=>`<p>${E(q.text)}</p>`).join('')}<div class="modal-links"><a href="${target}.html">继续阅读相关页面</a><a href="history.html">查看历史沿革</a></div>`)}
function siteFilter(category){const groups={'生产设施':['401 反应堆厂房'],'洞库':['地下指挥所'],'办公':['设计大楼','机关红砖楼','山头指挥部'],'生活区':['专家楼','旧居院门']};const names=groups[category]||siteNames;modal('选择一处旧址',`<div class="tabs">${['全部23处','生产设施','洞库','办公','生活区'].map(c=>`<button class="${c===category?'active':''}" data-filter="${E(c)}">${c==='全部23处'?'全部点位':c}</button>`).join('')}</div><div class="page-grid">${names.map(n=>`<a href="#" data-site-choice="${E(n)}">${E(n)}</a>`).join('')}</div>`);root.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>siteFilter(b.dataset.filter));root.querySelectorAll('[data-site-choice]').forEach(a=>a.onclick=e=>{e.preventDefault();siteDetail(a.dataset.siteChoice)})}
function readCard(y){const parts=data.texts.filter(t=>t.y>y-260&&t.y<y&&t.x>200&&t.text.trim()&&t.text.trim()!=='读这一段').sort((a,b)=>a.y-b.y);modal('一起工作的日子',parts.map(t=>`<p>${E(t.text)}</p>`).join('')+'<div class="modal-links"><a href="peng.html">彭士禄</a><a href="zhao.html">赵仁恺</a><a href="milestone.html">了解试验节点</a></div>')}
function workRole(name){const matched=data.texts.filter(t=>t.y>800&&t.text.length>55);modal(name,matched.slice(0,3).map(t=>`<p>${E(t.text)}</p>`).join('')+'<div class="modal-links"><a href="construction.html">建设现场</a><a href="milestone.html">运行与试验</a></div>')}
const info={hours:['参观与开放信息','<p>查看基地的开放时间、交通方式与预约信息。</p><div class="modal-links"><a href="index.html#visit">查看首页参观信息 →</a></div>'],about:['青江铸核 · 九〇九基地博物馆','<p>通过建筑、历史与人物记忆，认识四川夹江九〇九基地。</p><div class="modal-links"><a href="intro.html">走进九〇九</a><a href="directory.html">认识建设者</a></div>'],sources:['资料与相关阅读','<p>从资料出处继续阅读基地建设、试验与人物记忆。</p><div class="modal-links"><a href="construction.html">基地建设</a><a href="milestone.html">重要试验节点</a><a href="letters.html">成都291信箱</a></div>'],contact:['留下资料线索','<p>你可以写下记忆，或记录一份照片、老物件的资料。</p><div class="modal-links"><button class="primary" data-modal="mailbox">写给小九</button><button class="secondary" data-modal="contribute">记录资料</button></div>'],help:['使用说明','<p>点击顶部栏目进入不同页面；栏目旁的箭头可展开详情入口。点击照片查看大图，使用搜索查找人物、建筑或年份。</p><p>右下角目录可以查看全部21页。小九信箱与资料征集支持本地保存、导出。</p>'],education:['社教传播','<p>从历史、旧址和人物三个方向，组织一次主题阅读。</p><div class="guide-options"><a href="history.html"><strong>沿时间理解工程</strong><span>查看基地建设、试验与遗产保护节点</span></a><a href="sites.html"><strong>在建筑中观察历史</strong><span>认识院落、工作地点和生活空间</span></a><a href="people.html"><strong>从人的经历出发</strong><span>阅读建设者与师生的故事</span></a><a href="collection.html"><strong>整理一份记忆资料</strong><span>记录照片和物件背后的线索</span></a></div>']};
function motionAllowed(){return !matchMedia('(prefers-reduced-motion: reduce)').matches}
let heroAnimationId=0;
const heroTitles=[["记载", "传承"], ["初心", "使命"], ["院落", "往事"], ["开拓", "求索"], ["山谷", "记忆"]];
function updateHeroTitle(index){
 const words=heroTitles[index];
 if(!words)return;
 ['7:383','7:384'].forEach((key,i)=>{
  const word=document.querySelector('.original-page-body [data-node="'+key+'"] .copy span');
  if(word && word.textContent!==words[i]){word.textContent=words[i];if(motionAllowed())word.parentElement.animate([{opacity:.1},{opacity:1}],{duration:360})}
 });
}

function setHero(index){const image=document.querySelector('.original-page-body image[data-photo]');const slides=[...new Set([data.photos.find(p=>p.y<800&&p.w>500)?.src,...['intro','office','command','people'].map(s=>window.COVERS?.[s])].filter(Boolean))];if(!image||!slides.length)return;heroIndex=(index+slides.length)%slides.length;const id=++heroAnimationId;
 const replace=()=>{if(id!==heroAnimationId)return;image.setAttribute('href',slides[heroIndex]);image.dataset.photo=slides[heroIndex];updateHeroTitle(heroIndex);if(motionAllowed())image.animate([{opacity:.25},{opacity:1}],{duration:360,easing:'ease-out'})};
 if(motionAllowed()){image.getAnimations().forEach(a=>a.cancel());image.animate([{opacity:1},{opacity:.25}],{duration:130,fill:'forwards'}).finished.then(()=>{image.getAnimations().forEach(a=>a.cancel());replace()}).catch(()=>{})}else replace();
 document.querySelectorAll('[data-action=hero-select]').forEach((b,i)=>{b.classList.toggle('active',i===heroIndex);b.setAttribute('aria-pressed',String(i===heroIndex))})}
function personDetail(id){const p=(window.PEOPLE_DETAILS||[]).find(p=>p.id===id||p.name===id);if(!p)return;modal(p.name,`<div class="profile-heading"><span class="profile-monogram" aria-hidden="true">${E(p.name[0])}</span><div><span class="small-kicker">九〇九 · 人物记忆</span><h3>${E(p.role)}</h3></div></div><div class="profile-biography">${p.bio.map(t=>`<p>${E(t)}</p>`).join('')}</div><h3 class="profile-subtitle">沿着这些线索继续阅读</h3><div class="modal-links">${p.page?`<a href="${p.page}.html">打开${E(p.name)}人物页</a>`:''}${p.related.map(slug=>`<a href="${slug}.html">${E(PAGES.find(p=>p.slug===slug)?.title||slug)}</a>`).join('')}</div>${p.sources.length?`<details class="profile-sources"><summary>资料出处</summary><ul>${p.sources.map(s=>`<li><a href="${E(s.url)}" target="_blank" rel="noopener noreferrer">${E(s.title)}</a></li>`).join('')}</ul></details>`:''}`,'person-profile')}
function setupPeopleDirectory(){const form=document.querySelector('.people-search');if(!form)return;let group=readSession('909-directory-filter')?.group||'all';const input=form.querySelector('input'),entries=[...document.querySelectorAll('[data-person-entry]')];function update(){const query=input.value.trim();writeSession('909-directory-filter',{group,query});let n=0;for(const card of entries){const show=(group==='all'||card.dataset.personGroup===group)&&card.dataset.personSearch.includes(query);card.hidden=!show;if(show)n++}document.querySelectorAll('[data-directory-section]').forEach(section=>section.hidden=!section.querySelector('.person-entry:not([hidden])'));document.querySelector('.people-empty').hidden=n>0;document.querySelectorAll('[data-person-filter]').forEach(b=>{const active=b.dataset.personFilter===group;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))})}form.onsubmit=e=>{e.preventDefault();update()};input.oninput=update;document.querySelectorAll('[data-person-filter]').forEach(b=>b.onclick=()=>{group=b.dataset.personFilter;update()});document.querySelector('[data-reset-people]').onclick=()=>{group='all';input.value='';update();input.focus()};const savedDirectory=readSession('909-directory-filter');if(savedDirectory?.query)input.value=savedDirectory.query;const initialQuery=new URLSearchParams(location.search).get('q');if(!initialQuery)update();if(initialQuery){input.value=initialQuery;update();requestAnimationFrame(()=>document.querySelector('.people-toolbar').scrollIntoView({block:'start'}))}}
const stripIndices=new Map();
function galleryStrip(el){let sources=[];try{sources=JSON.parse(el.dataset.gallery)}catch{return}if(!sources.length)return;const key=sources.join('|'),index=((stripIndices.get(key)||0)+Number(el.dataset.direction)+sources.length)%sources.length;stripIndices.set(key,index);lightbox(sources[index],sources)}
setupPeopleDirectory();
if(motionAllowed())document.querySelector('#page')?.animate([{opacity:0,transform:'translateY(15px)'},{opacity:1,transform:'translateY(0)'}],{duration:440,easing:'ease-out'});

function action(el){const a=el.dataset.action;if(a==='education-topic')return educationTopic(el.dataset.topic);if(a==='photo-view')return lightbox(el.dataset.source);if(a==='clear-local')return clearLocalRecords();if(a==='person-detail')return personDetail(el.dataset.person);if(a==='gallery-strip')return galleryStrip(el);if(a==='read-card')return readCard(+el.dataset.y);if(a==='work-role')return workRole(el.dataset.role);if(a==='site-detail')return siteDetail(el.dataset.site);if(a==='site-filter')return siteFilter(el.dataset.category);if(a==='nav-menu')return navMenu(el);if(a==='guide')return guide();if(a==='mailbox')return mailbox();if(a==='exhibit')return exhibit();if(a==='contribute')return contribute(el.dataset.kind);if(a==='scroll')return toY(+el.dataset.y);if(a==='year'){const same=data.texts.filter(t=>t.text.trim()===el.dataset.year&&t.x>300);if(same[0]){toY(same[0].y-80);const node=document.querySelector(`[data-node="${CSS.escape(same[0].id)}"]`);node?.classList.add('history-marker');setTimeout(()=>node?.classList.remove('history-marker'),2200)}return}if(a==='hero-select')return setHero(+el.dataset.slide);if(a==='hero-next'||a==='hero-prev')return setHero(heroIndex+(a==='hero-next'?1:-1));if(a==='memory')return modal('进山的记忆','<p>沿着初到山谷与人物经历，继续阅读他们来到基地后的工作和生活。</p><div class="modal-links"><a href="peng.html">彭士禄</a><a href="sun.html">孙吉荣</a><a href="construction.html">基地建设</a></div>');if(info[a]){modal(...info[a]);root.querySelector('[data-modal="mailbox"]')?.addEventListener('click',mailbox);root.querySelector('[data-modal="contribute"]')?.addEventListener('click',()=>contribute())}}
document.addEventListener('click',e=>{const button=e.target.closest('[data-action]');if(button){e.preventDefault();action(button);return}const photo=e.target.closest('image[data-photo]');if(photo)lightbox(photo.dataset.photo);if(popup&&!e.target.closest('.nav-popup'))closePopup()});
document.querySelectorAll('.search-form').forEach(f=>f.onsubmit=e=>{e.preventDefault();search(new FormData(f).get('q'))});document.querySelector('.page-tools').onclick=pages;document.querySelector('.backtop').onclick=()=>window.scrollTo({top:0,behavior:'smooth'});
document.querySelectorAll('image[data-photo]').forEach(im=>{const p=data.photos.find(p=>p.id===im.closest('[data-node]')?.dataset.node);if(p){im.setAttribute('tabindex','0');im.setAttribute('role','button');im.setAttribute('aria-label','放大照片：'+caption(p));im.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();lightbox(im.dataset.photo)}})}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(activeModal)close();closePopup()}if(e.key==='Tab'&&activeModal){const fs=[...activeModal.querySelectorAll('button,a,input,textarea,select,[tabindex="0"]')].filter(n=>n.offsetParent!==null);if(!fs.length)return;const a=fs[0],b=fs[fs.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus()}else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}}});

let readTick=false;
function updateReading(){const available=Math.max(1,document.documentElement.scrollHeight-innerHeight),percent=Math.max(0,Math.min(100,Math.round(scrollY/available*100)));document.querySelector('.reading-progress span').style.width=percent+'%';const label=document.querySelector('.read-percent');label.textContent='已读 '+percent+'%';label.classList.toggle('visible',scrollY>300);document.querySelector('.floating-guide').classList.toggle('visible',scrollY>120);readTick=false;}
addEventListener('scroll',()=>{if(popup&&Math.abs(scrollY-popupScroll)>12)closePopup();if(!readTick){readTick=true;requestAnimationFrame(updateReading)}},{passive:true});addEventListener('resize',()=>{closePopup();updateReading()});updateReading();
document.addEventListener('keydown',e=>{if(e.key==='ArrowDown'&&e.target.matches('.nav-toggle')){e.preventDefault();if(popupTrigger===e.target)popup?.querySelector('a')?.focus();else navMenu(e.target)}if(activeModal?.classList.contains('lightbox')){const command={'ArrowLeft':'.lightbox-prev','ArrowRight':'.lightbox-next','+':'[data-photo-command=in]','=':'[data-photo-command=in]','-':'[data-photo-command=out]'}[e.key];if(command){e.preventDefault();root.querySelector(command)?.click()}}});

if(location.hash.startsWith('#person-'))setTimeout(()=>personDetail(decodeURIComponent(location.hash.slice(8))),100);
const query=new URLSearchParams(location.search).get('q');if(query&&data.slug!=='directory'&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward'){const t=data.texts.find(t=>t.y>100&&norm909(t.text).includes(norm909(query)));if(document.body.classList.contains('flow-body')){const hit=[...document.querySelectorAll('.flow-page h1,.flow-page h2,.flow-page h3,.flow-page p')].find(n=>norm909(n.textContent).includes(norm909(query)));if(hit)setTimeout(()=>hit.scrollIntoView({block:'center'}),350)}else if(t)setTimeout(()=>toY(t.y-50),350)}if(location.hash==='#mailbox')setTimeout(mailbox,200);if(location.hash==='#contribute')setTimeout(()=>contribute(),200);if(location.hash==='#visit')setTimeout(()=>toY(1380),350);
function readSession(key){try{return JSON.parse(sessionStorage.getItem(key))}catch{return null}}
function writeSession(key,value){try{sessionStorage.setItem(key,JSON.stringify(value))}catch{}}
function contextHint(){return ({peng:'从山头指挥部到旧居，看看彭士禄在山谷里工作和生活的地方。',people:'这里可以从照片、人物和生活记忆三条线索出发。',arrival:'先展开一位亲历者的讲述，再看看房屋与通信的线索。',history:'沿着年份阅读，再走进建设与试验的具体故事。',sites:'从一处旧址出发，把建筑与人物经历联系起来。',collection:'先整理一份资料的时间、地点与人物，再保存或导出记录。',directory:'试着按工作分类，或直接输入一个名字。',office:'观察院落、墙体和空间，再读它与科研工作的联系。',command:'从这处工作地点，继续了解工程建设与人物。'})[data.slug]||'沿着这一页的线索，继续认识九〇九。'}
function contextLinks(){const slugs=({peng:['residence','command','together'],people:['directory','arrival','sun'],arrival:['construction','letters','people'],history:['construction','milestone','intro'],sites:['office','command','residence'],collection:['people','letters'],directory:['peng','zhao','together'],office:['command','construction'],command:['peng','milestone']})[data.slug]||['history','sites','people'];return `<div class="guide-context"><strong>从这一页继续看</strong><div class="modal-links">${slugs.map(slug=>`<a href="${slug}.html">${E(PAGES.find(p=>p.slug===slug)?.title||slug)} ↗</a>`).join('')}</div></div>`}
function clearLocalRecords(){const letters=readLocal('xiaojiu-letters'),records=readLocal('909-contributions');modal('管理本地记录',`<p>当前浏览器保存了${letters.length}封记忆信件、${records.length}条资料记录。</p><p>确认清除后，信件、资料、草稿、纪念章、阅读位置和名录筛选将从当前浏览器删除。</p><div class="modal-links"><button class="primary" id="confirm-clear-records">确认清除</button><button class="secondary" id="cancel-clear-records">保留记录</button></div>`);root.querySelector('#cancel-clear-records').onclick=close;root.querySelector('#confirm-clear-records').onclick=()=>{try{['909-draft','909-seen','909-last'].forEach(k=>localStorage.removeItem(k));localStorage.removeItem('xiaojiu-letters');localStorage.removeItem('909-contributions');Object.keys(sessionStorage).filter(k=>k.startsWith('909-')).forEach(k=>sessionStorage.removeItem(k));close();toast('本站本地记录已清除')}catch{toast('请在浏览器设置中管理本地记录')}}}
function setupCarousels(){document.querySelectorAll('.memory-carousel').forEach(c=>{const slides=[...c.querySelectorAll('[data-slide]')],dots=[...c.querySelectorAll('[data-carousel-dot]')],play=c.querySelector('[data-carousel-play]');let index=0,playing=false,timer=null;const show=n=>{index=(n+slides.length)%slides.length;slides.forEach((slide,i)=>{slide.hidden=i!==index;if(i===index&&motionAllowed())slide.animate([{opacity:.25,transform:'translateX(10px)'},{opacity:1,transform:'translateX(0)'}],{duration:380,easing:'ease-out'})});dots.forEach((dot,i)=>{dot.classList.toggle('active',i===index);dot.setAttribute('aria-pressed',String(i===index))});c.querySelector('output').textContent=String(index+1).padStart(2,'0')+' / '+String(slides.length).padStart(2,'0')};const stop=()=>{clearInterval(timer);timer=null};const start=(force=false)=>{stop();if(playing&&!document.hidden&&(force===true||!c.matches(':hover')))timer=setInterval(()=>show(index+1),4500)};c.querySelectorAll('[data-carousel-step]').forEach(b=>b.onclick=()=>{show(index+Number(b.dataset.carouselStep));start()});dots.forEach(b=>b.onclick=()=>{show(+b.dataset.carouselDot);start()});play.onclick=()=>{playing=!playing;play.textContent=playing?'暂停':'播放';play.setAttribute('aria-pressed',String(playing));if(playing){show(index+1);start(true)}else stop()};c.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();show(e.key==='Home'?0:e.key==='End'?slides.length-1:index+(e.key==='ArrowRight'?1:-1));start()}});c.addEventListener('pointerenter',stop);c.addEventListener('pointerleave',start);c.addEventListener('focusin',stop);c.addEventListener('focusout',()=>setTimeout(start,0));document.addEventListener('visibilitychange',()=>document.hidden?stop():start());let touchX=0;c.querySelector('.carousel-stage').addEventListener('pointerdown',e=>{touchX=e.clientX});c.querySelector('.carousel-stage').addEventListener('pointerup',e=>{if(e.pointerType==='touch'&&Math.abs(e.clientX-touchX)>45){show(index+(e.clientX<touchX?1:-1));start()}});show(0)})}
setupCarousels();

document.querySelectorAll('[data-flow-site-filter]').forEach(b=>b.onclick=()=>{const value=b.dataset.flowSiteFilter;document.querySelectorAll('[data-site-category]').forEach(card=>card.hidden=value!=='all'&&card.dataset.siteCategory!==value);document.querySelectorAll('[data-flow-site-filter]').forEach(btn=>{const on=btn===b;btn.classList.toggle('active',on);btn.setAttribute('aria-pressed',String(on))})});
// Resume only browser back/forward navigation, so normal new visits begin at the top.
if(data.slug==='history'){const markers=[...document.querySelectorAll('[data-action="year"]')];
for(const m of markers){
 const t=data.texts.find(t=>t.x<300&&t.text.trim()===m.dataset.year);
 if(!t)continue;
 m.labelNode=document.querySelector('[data-node="'+t.id+'"]');
 for(const event of ['pointerenter','pointerleave','focus','blur'])m.addEventListener(event,()=>m.labelNode?.classList.toggle('year-over',m.matches(':hover,:focus-visible')))
}
let scheduled=false;const sync=()=>{let current=markers[0];const scale=document.querySelector('.design').getBoundingClientRect().width/1440;for(const marker of markers){const t=data.texts.find(t=>t.text.trim()===marker.dataset.year&&t.x>300);if(t&&t.y*scale<scrollY+innerHeight*.45)current=marker}markers.forEach(m=>{const active=m===current;m.labelNode?.classList.toggle('year-selected',active);if(active)m.setAttribute('aria-current','step');else m.removeAttribute('aria-current')});scheduled=false};addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(sync)}},{passive:true});sync()}

function educationTopic(topic){const sets={'公益讲解':{intro:'从基地概况、历史时间线与旧址照片开始，认识青衣江畔这段核动力探索历程。',links:[['intro','先认识九〇九'],['history','沿时间阅读历史'],['sites','走进旧址建筑']]},'专家讲解':{intro:'围绕基地建设、陆上模式堆与试验节点，从具体的工程任务走近核动力科研。',links:[['construction','基地怎样建起来'],['milestone','1970年的重要节点'],['office','科研与办公空间']]},'外语讲解':{intro:'从中英文关键词出发，认识九〇九基地的历史与空间。',english:true,links:[['intro','About the 909 Base · 基地概况'],['history','History · 历史沿革'],['people','People in the Valley · 人物记忆']]}};const item=sets[topic];if(!item)return;modal(topic,`<p class="education-topic-intro">${E(item.intro)}</p>${item.english?'<div class="bilingual-guide"><p><strong>The 909 Base</strong><br>A place in Jiajiang, Sichuan, connected with the early development of China’s nuclear propulsion technology.</p><p><strong>Explore the valley</strong><br>Follow its history, visit its buildings, and discover the people who worked and lived here.</p></div>':''}<div class="site-guide-links">${item.links.map(([page,label])=>`<a href="${page}.html">${E(label)} ↗</a>`).join('')}</div>`)}
const routeTabs=[...document.querySelectorAll('[data-route-tab]')];
function selectSourceRoute(tab){const key=tab.dataset.routeTab;routeTabs.forEach(t=>{const on=t===tab;t.setAttribute('aria-selected',String(on));t.classList.toggle('active',on);t.tabIndex=on?0:-1});document.querySelectorAll('[data-route-panel]').forEach(p=>p.hidden=p.dataset.routePanel!==key)}
routeTabs.forEach((tab,i)=>{tab.onclick=()=>selectSourceRoute(tab);tab.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const next=routeTabs[(i+(e.key==='ArrowRight'?1:-1)+routeTabs.length)%routeTabs.length];selectSourceRoute(next);next.focus()}})});if(routeTabs[0])selectSourceRoute(routeTabs[0]);

function norm909(t){return String(t).toLowerCase().replace(/九[〇零○0Ｏ]九|９０９/g,'909').replace(/故居/g,'旧居').replace(/\s+/g,'')}
function highlight909(t,q){
 let clean='',idx=[];for(const m of t.matchAll(/九[〇零○0Ｏ]九|９０９|故居|./gs)){const v=norm909(m[0]);clean+=v;for(let j=0;j<v.length;j++)idx.push(m.index+j)}
 let i=clean.indexOf(q);if(i<0)return E(t.slice(0,74));
 let a=idx[i],b=idx[i+q.length-1]+1;
 return (a>22?'…':'')+E(t.slice(Math.max(0,a-22),a))+'<mark>'+E(t.slice(a,b))+'</mark>'+E(t.slice(b,b+48))+(b+48<t.length?'…':'')
}
function smartResults(q){
 const k=norm909(q), box=root.querySelector('.results');
 if(!k){box.innerHTML='<p>试试“1970”“彭士禄”“院部旧址”。</p>';return}
 const rank=p=>norm909(p.title)===k?0:norm909(p.title).includes(k)?1:2;
 box.innerHTML=PAGES.filter(p=>rank(p)<2||norm909(window.SEARCH_TEXT[p.slug]).includes(k)).sort((a,b)=>rank(a)-rank(b)).map(p=>'<a class="search-result" href="'+p.slug+'.html?q='+encodeURIComponent(q.trim())+'"><strong>'+highlight909(p.title,k)+'</strong><p>'+highlight909(window.SEARCH_TEXT[p.slug],k)+'</p></a>').join('')||'<p>没有匹配的记录，试试人名、旧址名或年份。</p>'
}
function keep909(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
function seen909(){return new Set(readLocal('909-seen'))}
function visit909(s){const seen=seen909();seen.add(s);keep909('909-seen',[...seen])}
const badges909=[['初识山谷',['intro'],'走进九〇九'],['岁月留痕',['history'],'浏览历史沿革'],['旧址寻踪',['office','command','residence'],'探访三处旧址'],['人物记忆',['peng','zhao','sun'],'阅读三位人物故事'],['山谷来信',['mail'],'保存一封记忆信件'],['青江铸核',['intro','history','office','command','residence','peng','zhao','sun','mail'],'集齐前五枚章']];
visit909(data.slug);
if(readLocal('xiaojiu-letters').length)visit909('mail')
const prior909=readLocal('909-last');
function record909(){keep909('909-last',{slug:data.slug,y:scrollY});writeSession('909-last-'+data.slug,{y:scrollY,hero:heroIndex,slides:Array.from(document.querySelectorAll('.memory-carousel'),c=>[...c.querySelectorAll('[data-slide]')].findIndex(x=>!x.hidden))})}
let debounce909;addEventListener('scroll',()=>{clearTimeout(debounce909);debounce909=setTimeout(record909,200)},{passive:true});
window.__save909=record909;window.addEventListener('pagehide',record909);
const returning909=performance.getEntriesByType('navigation')[0]?.type==='back_forward';
const resume909=new URLSearchParams(location.search).get('resume');
const saved909=readSession('909-last-'+data.slug)
if((returning909&&saved909)||resume909){
 if(saved909?.hero)setHero(saved909.hero)
 saved909?.slides?.forEach((i,j)=>document.querySelectorAll('.memory-carousel')[j]?.querySelectorAll('[data-carousel-dot]')[i]?.click())
 document.fonts.ready.then(()=>requestAnimationFrame(()=>scrollTo({top:Math.max(0,Number(resume909||saved909.y)),behavior:'instant'})))
}
function stampCount(){return badges909.filter(b=>b[1].every(x=>seen909().has(x))).length}
function passport909(){
 const seen=seen909(),count=stampCount()
 modal('山谷纪念册','<p>已收集 '+count+' / 6 枚纪念章</p><div class="sealgrid">'+badges909.map(([name,list,desc],i)=>{
 const next=list.find(s=>!seen.has(s)),done=list.filter(s=>seen.has(s)).length;
 return '<button class="sealbtn '+(!next?'earned':'')+'" data-seal="'+i+'"><b>'+name+'</b><span>'+desc+'</span><small>'+(!next?'已盖章':i===5?'继续探索':done+' / '+list.length+'　去完成')+'</small></button>'
 }).join('')+'</div><div class="modal-links"><button class="secondary" id="return-guide">小九导览</button><button class="primary" id="make-pass">'+(count===6?'领取全程纪念票':'预览参观纪念票')+'</button></div>')
 root.querySelector('#return-guide').onclick=guide;root.querySelector('#make-pass').onclick=()=>art909()
 root.querySelectorAll('[data-seal]').forEach(btn=>btn.onclick=()=>{
 const [name,list]=badges909[+btn.dataset.seal],next=list.find(x=>!seen.has(x));
 if(+btn.dataset.seal===5&&!next)return art909()
 if(next==='mail'||list.length===1&&list[0]==='mail')return write909()
 modal(name,'<div class="route-list">'+list.filter(x=>x!=='mail').map(s=>'<a class="route-stop" href="'+s+'.html"><strong>'+PAGES.find(p=>p.slug===s).title+'</strong><span>'+(seen.has(s)?'已到访':'去看看')+'</span></a>').join('')+'</div><button class="secondary" id="passback">返回纪念册</button>')
 root.querySelector('#passback').onclick=passport909
 })
}
function write909(){if(data.slug!=='people')return window.__museumGo('people.html#write');mailbox();root.querySelector('[data-memory="write"]').click()}
if(location.hash==='#write')setTimeout(write909,200)
function extendGuide(){
 const prev=PAGES.find(p=>p.slug===prior909?.slug);
 root.querySelector('.guide-heading').insertAdjacentHTML('afterend','<div class="passline"><button id="passport">山谷纪念册　'+stampCount()+' / 6</button>'+(prev&&prev.slug!==data.slug?'<a href="'+prev.slug+'.html?resume='+Number(prior909.y)+'">接着读 · '+E(prev.title)+'</a>':'<span>已到访 '+[...seen909()].filter(x=>x!=='mail').length+' / 21 页</span>')+'</div>');
 root.querySelector('#passport').onclick=passport909
}
function draft909(){
 const form=root.querySelector('#memory-form'),d=readLocal('909-draft')
 const [n,m]=[form.elements.namedItem('name'),form.elements.namedItem('message')]
 n.value=d.name||'';m.value=d.message||'';
 form.oninput=()=>{m.setCustomValidity('');n.setCustomValidity('');keep909('909-draft',{name:n.value,message:m.value})}
 form.addEventListener('submit',e=>{for(const f of [n,m])if(!f.value.trim()){e.preventDefault();e.stopImmediatePropagation();f.setCustomValidity('请填写内容');f.reportValidity();break}},true)
 const letters=readLocal('xiaojiu-letters')
 root.querySelectorAll('#saved-memories .memory').forEach((el,i)=>{
 el.insertAdjacentHTML('beforeend','<div class="modal-links"><button class="secondary postcard">生成明信片</button><button class="erase909">删除这封信</button></div>')
 el.querySelector('.postcard').onclick=()=>art909(letters[i])
 el.querySelector('.erase909').onclick=()=>{modal('删除这封信？','<p>'+E(letters[i].message.slice(0,60))+'</p><div class="modal-links"><button class="secondary" id="keep909">保留</button><button class="primary" id="erase909">确认删除</button></div>');root.querySelector('#keep909').onclick=write909;root.querySelector('#erase909').onclick=()=>{letters.splice(i,1);if(keep909('xiaojiu-letters',letters))write909();else toast('未能更新本地记录')}}
 })
}
function posted909(){
 try{localStorage.removeItem('909-draft')}catch{}
 visit909('mail');draft909()
 const el=root.querySelector('#saved-memories .memory:last-of-type')
 if(el){el.insertAdjacentHTML('afterbegin','<strong class="seal291">成都 · 291</strong>');el.scrollIntoView({block:'nearest'})}
 toast('信件已保存 · 山谷来信已盖章')
}
async function art909(letter){
 const blue='#103857',red='#b04732',cream='#fffaf0',s=seen909(),count=stampCount()
 const date=new Date().toLocaleDateString('zh-CN').replaceAll('/','.')
 const c=document.createElement('canvas'),g=c.getContext('2d')
 const img=new Image();img.src='assets/xiaojiu-full.webp'
 await Promise.all([img.decode(),document.fonts.ready])
 const lines=[];g.font='400 35px Harmony, sans-serif'
 if(letter)for(const para of letter.message.replace(/\n{3,}/g,'\n\n').split('\n')){let l='';for(const ch of para){if(g.measureText(l+ch).width>1060){lines.push(l);l=''}l+=ch}lines.push(l)}
 if(lines.length>460){const compact=letter.message.replace(/\n/g,'　');lines.length=0;for(let i=0;i<compact.length;i+=29)lines.push(compact.slice(i,i+29))}
 c.width=1800;c.height=letter?Math.max(1060,600+lines.length*59):930
 const H=c.height
 const txt=(t,x,y,z,w=700,col=blue,m=1700)=>{g.fillStyle=col;g.font=w+' '+z+'px Harmony, sans-serif';g.fillText(t,x,y,m)}
 const line=(x,y,X,Y,color,width=2)=>{g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
 g.fillStyle=cream;g.fillRect(0,0,c.width,H)
 for(let x=0;x<1800;x+=60){g.fillStyle=x%120?blue:red;g.fillRect(x,0,60,16);g.fillRect(x,H-16,60,16)}
 g.fillStyle=blue;g.fillRect(1290,16,510,H-32)
 txt('青江铸核    /    九〇九基地博物馆',85,119,34)
 txt(letter?'写给山谷的信':count===6?'山谷巡游 · 全程纪念票':'山谷巡游 · 参观纪念票',80,255,82,900)
 line(85,315,1190,315,blue,4)
 if(letter){
 lines.forEach((l,i)=>{txt(l,90,397+i*59,35,400,blue,1080);line(90,414+i*59,1190,414+i*59,'#dbd6c9')})
 txt(letter.name,85,H-103,39,700,blue,590);txt(letter.time,740,H-103,30,400)
 }else{
 badges909.forEach(([name,req],i)=>{const col=req.every(x=>s.has(x))?red:'#a9b2b4'
 g.save();g.translate(176+182*i,525);g.rotate((i%3-1)*.075);g.strokeStyle=col
 for(const r of [78,69]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.lineWidth=r===78?5:2;g.stroke()}
 g.textAlign='center';txt('909',0,-34,18,700,col);txt(name.slice(0,2),0,4,35,900,col);txt(name.slice(2),0,43,35,900,col);g.restore()})
 txt('四川 · 夹江',85,H-123,38);txt(date,515,H-123,34);txt('纪念章    0'+count+' / 06',897,H-123,34)
 }
 txt('QINGJIANG   /   909',1370,123,32,700,cream)
 g.drawImage(img,1360,212,370,406)
 g.save();g.translate(1545,H-173);g.rotate(-.12);g.textAlign='center';line(-164,-59,164,-59,cream);line(-164,49,164,49,cream);txt('成都  291  信箱',0,12,40,700,cream);g.restore()
 modal(letter?'记忆明信片':'电子纪念票','<div class="art909"></div><div class="modal-links"><button class="secondary" id="artback">返回'+(letter?'信箱':'纪念册')+'</button><a class="primary" id="saveart" download>保存 PNG</a></div>')
 const png=c.toDataURL('image/png'),picture=new Image()
 picture.src=png;picture.alt=letter?'记忆明信片':'电子纪念票'
 root.querySelector('.art909').append(picture)
 root.querySelector('#artback').onclick=letter?write909:passport909
 const download=root.querySelector('#saveart');download.download=letter?'青江铸核_记忆明信片.png':'青江铸核_参观纪念票.png';download.href=png

}

if(data.slug==='index'){
 let timer;
 function schedule(){clearTimeout(timer);timer=setTimeout(()=>{
 if(!document.hidden&&!popup&&!activeModal&&scrollY<=120&&motionAllowed()&&!document.activeElement?.matches('.hero-dots :focus-visible,.home-arrow-control:focus-visible'))setHero(heroIndex+1);
 schedule()
 },4000)}
 schedule();document.addEventListener('click',schedule);document.addEventListener('visibilitychange',schedule)
}
if(motionAllowed()){
 const ns='http://www.w3.org/2000/svg';
 const first=document.querySelector('.original-page-body image[data-photo]');
 for(const img of document.querySelectorAll('.original-page-body image[data-photo][clip-path]')){
  if(+img.getAttribute('width')<180||img.hasAttribute('transform'))continue;
  const frame=document.createElementNS(ns,'g'),zoom=document.createElementNS(ns,'g');
  frame.setAttribute('clip-path',img.getAttribute('clip-path'));img.removeAttribute('clip-path');
  frame.classList.add('museumFrame');zoom.classList.add('museumZoom');
  img.before(frame);frame.append(zoom);zoom.append(img);
  if(data.slug==='index'&&img===first){
   const design=document.querySelector('.design');
   document.addEventListener('pointermove',e=>{const r=design.getBoundingClientRect(),y=(e.clientY-r.top)*1440/r.width;frame.classList.toggle('zoomOn',e.pointerType==='mouse'&&y>=76&&y<=764)},{passive:true});
   document.addEventListener('pointerout',e=>{if(!e.relatedTarget)frame.classList.remove('zoomOn')})
  }
 }
 for(const link of document.querySelectorAll('.flow-page a,.flow-link,.directory-content a,.inline-link,.command-place-panel a')){
  const n=link.lastChild;
  if(n?.nodeType!==3||!/[↗→]\s*$/.test(n.data))continue;
  const arrow=document.createElement('span');arrow.className='museumArrow';const tail=n.splitText(n.data.search(/[↗→]\s*$/));arrow.textContent=tail.data;tail.replaceWith(arrow);
 }
 if('IntersectionObserver' in window){
  const io=new IntersectionObserver(entries=>{for(const {target,isIntersecting} of entries)if(isIntersecting){
   io.unobserve(target);
   if(motionAllowed()&&target.getBoundingClientRect().top>0)target.animate([{opacity:.18,translate:'0 15px'},{opacity:1,translate:'0 0'}],{duration:590,easing:'ease-out'})
  }});
  document.querySelectorAll('.museumFrame,.original-page-body .copy,.flow-section>h2,.exhibit-photo,.person-entry,.photo-button,.story-image,.section-title').forEach(el=>{if(el.getBoundingClientRect().top>=innerHeight)io.observe(el)})
 }
}
})();
