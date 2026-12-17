const $=s=>document.querySelector(s), el=id=>$('#'+id)
const audio=$('audio'), slider=$('#wave input'), canvas=$('canvas')
const paths={
 head:'M3 16v-4a9 9 0 0 1 18 0v4M3 14h4v7H5a2 2 0 0 1-2-2zM21 14h-4v7h2a2 2 0 0 0 2-2z',
 sound:'M2 10v4m5-9v14M12 2v20m5-16v12m5-9v6',
 star:'M12 2l3 6.5 7 1-5 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5-5 7-1z',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
 check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7',
 keys:'M2 5h20v14H2zM6 9h.1m4 0h.1m4 0h.1m4 0h.1M6 12h.1m4 0h.1m4 0h.1m4 0h.1M8 15h8',
 play:'M6 3l14 9-14 9z',pause:'M6 4h3v16H6zM15 4h3v16h-3z',
 next:'M5 5l10 7-10 7zM19 5v14',prev:'M19 5L9 12l10 7zM5 5v14',
 back:'M7 2v5H2M6 6a9 9 0 1 1-3 8M14 9h-4v3h2a2.2 2.2 0 1 1-2 3',
 forward:'M17 2v5h5M18 6a9 9 0 1 0 3 8M14 9h-4v3h2a2.2 2.2 0 1 1-2 3',
 loop:'M3 11V9a3 3 0 0 1 3-3h14l-3-3m0 6 3-3M21 13v2a3 3 0 0 1-3 3H4l3 3m0-6-3 3',
 hide:'M2 12q10-15 20 0-10 15-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 text:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 quiz:'M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h3'
}
function icon(k){return `<svg aria-hidden="true" class="${k}" viewBox="0 0 24 24" fill="${['prev','next','play','pause'].includes(k)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`}
for(const [id,k] of Object.entries({keys:'keys',search:'search',favorites:'star',star:'star',prev:'prev',next:'next',play:'play',back:'back',forward:'forward',loop:'loop',textTab:'text',hide:'hide'}))el(id).insertAdjacentHTML('afterbegin',icon(k))
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;')
const pad=n=>String(n).padStart(2,'0'),clock=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60))
let state={records:{}}
try{state=JSON.parse(localStorage.talkV1)||state}catch{}
let current=library.find(x=>x.id===state.last)||library[0], category='全部',fav=false,mode='text',filtered=[]
const record=x=>state.records[x.id]??={answers:{},quizVersion:x.quizVersion}
// A different quiz used to be attached to the fish recording.
for(const x of library){
 const r=state.records[x.id]
 if(!x.quizVersion||!r||r.quizVersion===x.quizVersion)continue
 if(Object.keys(r.answers||{}).length)r.previousAnswers={...r.answers}
 r.answers={}
 r.quizVersion=x.quizVersion
}
function save(){try{localStorage.talkV1=JSON.stringify(state)}catch{$('[role=alert]').textContent='浏览器未允许保存进度'}}
library.forEach((x,i)=>{x.num=String(x.number??i+1).padStart(3,'0');x.test=x.file.match(/真题[\d&]+/)?.[0]||''})
function subjects(){
 el('cats').innerHTML=['全部','人文','社科','自然科学'].map(c=>`<button class="${category===c?'on':''}">${c}</button>`).join('')
 const subs=library.filter(x=>category==='全部'||x.cat===category).map(x=>x.sub)
 el('subject').innerHTML=['全部学科',...new Set(subs)].map(x=>'<option>'+esc(x)+'</option>').join('')
}
function list(){
 const q=el('query').value.trim().toLowerCase(),sub=el('subject'),status=el('status').selectedIndex
 filtered=library.filter(x=>(!fav||record(x).star)&&(category==='全部'||x.cat===category)&&(!sub.selectedIndex||sub.value===x.sub)&&(!status||Boolean(record(x).done)===(status===2))&&[x.title,x.file,x.sub,x.cat,x.num,...x.body].join(' ').toLowerCase().includes(q))
 el('total').textContent=filtered.length
 el('list').innerHTML=filtered.map(x=>`<button class="item ${current===x?'active':''}" data-id="${x.id}"><b>${current===x?icon(x.textOnly?'text':'sound'):x.num}</b><span>${esc(x.title)}<small>${esc(x.sub)}　·　${x.textOnly?'暂无音频':clock(x.d)}　${x.test}</small></span>${record(x).star?icon('star'):''}${record(x).done?icon('check'):''}</button>`).join('')||'<div class="empty">没有符合条件的讲座<button id="clear">查看全部</button></div>'
 const i=filtered.indexOf(current)
 el('prev').disabled=i<=0;el('next').disabled=!filtered.length||i===filtered.length-1
 el('favorites').classList.toggle('on',fav)
 el('star').classList.toggle('on',!!record(current).star)
 el('star').title=record(current).star?'取消收藏':'收藏讲座'
 el('done').classList.toggle('on',!!record(current).done)
 el('done').innerHTML=icon('check')+(record(current).done?'已完成':'标记完成')
 el('meter').max=library.length;el('meter').value=library.filter(x=>record(x).done).length
 el('count').textContent='已完成 '+el('meter').value+' / '+library.length
}
let answersOnly=false, quizScroll=0
function quizView(x,r){
 const questions=x.quiz, total=questions.length
 if(!total)return '<div class="empty">这篇原稿未附练习题</div>'
 const count=questions.filter((_,i)=>Number.isInteger(r.answers[i])).length
 const graded=count===total
 const known=questions.filter(t=>t[2]!=null).length
 const score=questions.filter((t,i)=>t[2]!=null&&r.answers[i]===t[2]).length
 const label=answersOnly?'参考答案 · 不计入作答':!graded?'已答 '+count+' / '+total+' · 答完自动批改':known?'答对 '+score+' / '+known+' 题'+(known<total?' · 另 '+(total-known)+' 题无答案':''):'已答完 · 原稿未标答案'
 const head='<div class="quizInfo"><span role="status">'+label+'</span>'+(graded&&!answersOnly?'<button id="retry">重新练习</button>':'')+'</div>'
 if(answersOnly)return head+questions.map(([,opts,key],i)=>`<div class="keyRow"><small>${i+1}</small><b>${key==null?'—':'ABCD'[key]}</b><span>${key==null?'原稿未标明答案':esc(opts[key])}</span></div>`).join('')
 return head+questions.map(([q,opts,key],i)=>{
  const a=r.answers[i]
  const result=!graded?'':key==null?'已记录 · 原稿未标明答案':(key===a?'回答正确':'回答有误')+' · 参考答案 '+'ABCD'[key]
  return `<div class="question"><b>${i+1}. ${esc(q)}</b>`+opts.map((s,j)=>{
   const selected=a===j
   const cls=graded&&key!=null?(key===j?'good':selected?'bad':''):selected?'picked':''
   const mark=cls==='good'?'✓':cls==='bad'?'✕':''
   return `<button class="choice ${cls}" data-q="${i}" data-option="${j}" aria-pressed="${selected}" ${graded?'disabled':''}><b>${'ABCD'[j]}</b><span>${esc(s)}</span>${mark}</button>`
  }).join('')+(result?'<small>'+result+'</small>':'')+'</div>'
 }).join('')
}
function render(){
 const x=current,r=record(x),quiz=mode==='quiz'
 el('textTab').classList.toggle('on',!quiz);el('quizTab').classList.toggle('on',quiz)
 el('quizTab').innerHTML=icon('quiz')+'练习题'+(x.quiz.length?' ('+x.quiz.length+')':'')
 el('answers').hidden=!quiz||!x.quiz.length
 el('answers').textContent=answersOnly?'返回练习':'只看答案'
 el('hide').hidden=quiz||!!x.textOnly;el('hide').innerHTML=icon('hide')+(state.hide?'显示原文':'隐藏原文')
 el('content').style.setProperty('--font',state.size?state.size+'px':'')
 if(!quiz){
 el('content').innerHTML=state.hide&&!x.textOnly?'<div class="empty">正在盲听，逐字稿已隐藏<button id="show">显示原文</button></div>':`<div class="intro">${icon('head')}${esc(x.intro)}</div>${x.note?'<small class="versionNote">'+esc(x.note)+'</small>':''}`+x.body.map((s,i)=>`<p class="paragraph"><small>${pad(i+1)}</small><span>${esc(s)}</span></p>`).join('')
 }else{
 el('content').innerHTML=quizView(x,r)
 }
}
function draw(){if(current.textOnly)return;
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w)return
 const ratio=devicePixelRatio||1
 canvas.width=w*ratio;canvas.height=h*ratio
 const ctx=canvas.getContext('2d');ctx.scale(ratio,ratio)
 const n=Math.min(240,Math.floor(w/4)),step=w/n,pos=audio.currentTime/current.d*w
 ctx.lineCap='round';ctx.lineWidth=step*.6
 for(let i=0;i<n;i++){
 const x=(i+.5)*step,v=current.w[Math.floor(i*240/n)],y=Math.max(1,v/128*h*.46)
 ctx.strokeStyle=x<pos?'#2056bf':'#83a9e8'
 ctx.beginPath();ctx.moveTo(x,h/2-y);ctx.lineTo(x,h/2+y);ctx.stroke()
 }
 ctx.fillStyle='#215bcb';ctx.fillRect(pos,0,2,h)
}
function tick(){if(current.textOnly)return;slider.value=audio.currentTime;el('now').textContent=clock(audio.currentTime);draw()}
function sync(){el('play').innerHTML=icon(audio.paused?'play':'pause');el('play').title=audio.paused?'播放':'暂停'}
function load(x){
 audio.pause();answersOnly=false;current=x;state.last=x.id;save()
 $('main').classList.remove('open')
 $('[role=alert]').textContent=''
 $('h1').textContent=x.title
 el('meta').innerHTML=`<b>TALK ${x.num}</b>${esc([x.cat,x.sub,x.test].filter(Boolean).join('　/　'))}`
 $('.player').classList.toggle('textOnly',!!x.textOnly)
 el('noAudio').hidden=!x.textOnly
 if(x.textOnly){
   audio.removeAttribute('src')
   audio.load()
 }else{
 slider.max=x.d;el('length').textContent=clock(x.d)
 audio.src='audio/'+String(x.id).padStart(3,'0')+'.mp3'+(x.audioVersion&&location.protocol!=='file:'?'?v='+x.audioVersion:'')
 audio.playbackRate=parseFloat(el('rate').value)
 }
 list();render();tick();sync()
 el('content').scrollTop=0
 $('.active')?.scrollIntoView({block:'nearest'})
}
function toggle(){if(current.textOnly)return;if(audio.paused)audio.play().catch(e=>{if(e.name!=='AbortError')$('[role=alert]').textContent='无法播放，请检查 audio 文件夹是否完整。'});else audio.pause()}
function seek(n){if(current.textOnly)return;audio.currentTime=Math.max(0,Math.min(current.d,audio.currentTime+n))}
function tab(m){answersOnly=false;mode=m;render();el('content').scrollTop=0}
function hide(){if(current.textOnly)return;state.hide=!state.hide;save();tab('text')}
el('list').onclick=e=>{
 if(e.target.id==='clear'){category='全部';fav=false;el('query').value='';el('status').selectedIndex=0;subjects();list();return}
 const b=e.target.closest('[data-id]')
 if(b){if(+b.dataset.id===current.id)$('main').classList.remove('open');else load(library.find(x=>x.id===+b.dataset.id))}
}
el('cats').onclick=e=>{if(e.target.tagName==='BUTTON'){category=e.target.textContent;subjects();list()}}
el('query').oninput=el('subject').onchange=el('status').onchange=list
el('favorites').onclick=()=>{fav=!fav;list()}
for(const k of ['done','star'])el(k).onclick=()=>{record(current)[k]=!record(current)[k];save();list()}
el('menu').onclick=()=>$('main').classList.toggle('open')
el('keys').onclick=()=>$('dialog').showModal()
el('play').onclick=toggle
el('prev').onclick=()=>load(filtered[filtered.indexOf(current)-1])
el('next').onclick=()=>load(filtered[filtered.indexOf(current)+1])
el('back').onclick=()=>seek(-5);el('forward').onclick=()=>seek(5)
el('loop').onclick=()=>{audio.loop=!audio.loop;el('loop').classList.toggle('on',audio.loop)}
el('rate').onchange=e=>audio.playbackRate=parseFloat(e.target.value)
slider.oninput=()=>{audio.currentTime=+slider.value;draw()}
audio.ontimeupdate=tick;audio.onpause=audio.onplay=sync
new ResizeObserver(draw).observe(canvas)
el('textTab').onclick=()=>tab('text');el('quizTab').onclick=()=>tab('quiz')
el('answers').onclick=()=>{
 if(!answersOnly)quizScroll=el('content').scrollTop
 answersOnly=!answersOnly;render()
 el('content').scrollTop=answersOnly?0:quizScroll
}
el('hide').onclick=hide
el('size').title='切换字号'
el('size').onclick=()=>{state.size=state.size===22?17:state.size===17?19:22;save();render()}
el('content').onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.id==='show')return hide()
 if(b.id==='retry'){record(current).answers={};save();return tab('quiz')}
 if(!b.matches('.choice')||b.disabled)return
 const r=record(current)
 r.answers[b.dataset.q]=+b.dataset.option;save();render()
 if(current.quiz.every((_,i)=>r.answers[i]!=null)){
  el('content').scrollTop=0;el('retry').focus({preventScroll:true})
 }else{
  el('content').querySelector('[data-q="'+b.dataset.q+'"][data-option="'+b.dataset.option+'"]').focus({preventScroll:true})
 }
}
document.onkeydown=e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select')||$('dialog').open)return
 if(e.key===' '&&!e.target.matches('button')){e.preventDefault();toggle()}
 if(e.key==='ArrowLeft')seek(-5)
 if(e.key==='ArrowRight')seek(5)
 if(e.key.toLowerCase()==='h')hide()
}
subjects();load(current)

// A fraction keeps the same reading preference across titles and viewport sizes.
const split=el('split'),clip=el('headingClip'),heading=el('heading')
let fraction=state.headingFraction??1, drag=null
function adjustHeading(value,commit=false){
 fraction=Math.max(0,Math.min(1,value))
 const height=heading.offsetHeight
 const titleHeight=height-$('h1').offsetTop+3
 if(fraction===.5 && !split.classList.contains('moving')) {
   clip.style.height=titleHeight+'px'
 }else
 clip.style.height=fraction===1?'auto':Math.round(height*fraction)+'px'
 heading.firstElementChild.inert=fraction<1
 split.setAttribute('aria-valuenow',Math.round(100*fraction))
 split.setAttribute('aria-valuetext',fraction===0?'标题已收起':fraction===.5?'仅显示标题':'标题区高度 '+Math.round(100*fraction)+'%')
 if(commit){state.headingFraction=fraction;save()}
}
new ResizeObserver(()=>adjustHeading(fraction)).observe(heading)
adjustHeading(fraction)
split.onpointerdown=e=>{
 if(e.button!==0||drag)return
 split.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,y:e.clientY,start:fraction,h:heading.offsetHeight||1,moved:false}
 split.classList.add('moving')
}
split.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return
 const dy=e.clientY-drag.y
 if(Math.abs(dy)>3)drag.moved=true
 if(drag.moved)adjustHeading(drag.start+dy/drag.h)
}
split.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return
 split.classList.remove('moving')
 const mid=(heading.offsetHeight-$('h1').offsetTop+3)/drag.h
 const stop=fraction<mid/2?0:fraction<(1+mid)/2?.5:1
 adjustHeading(drag.moved?stop:(fraction>0?0:1),true)
 drag=null
}
split.onlostpointercapture=()=>{
 split.classList.remove('moving')
 if(drag)adjustHeading(drag.start)
 drag=null
}
split.ondblclick=()=>adjustHeading(1,true)
split.onkeydown=e=>{
 const values={ArrowUp:fraction-.5,ArrowDown:fraction+.5,Home:0,End:1,Enter:fraction?0:1,' ':fraction?0:1}
 if(!Object.hasOwn(values,e.key))return
 e.preventDefault();e.stopPropagation()
 adjustHeading(values[e.key],true)
}
