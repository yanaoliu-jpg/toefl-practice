const form=document.querySelector('#access'), pass=form.querySelector('input')
const feedback=form.querySelector('#feedback'), submit=form.querySelector('button')
const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const dots=form.querySelector('.secret span')
function mask(){dots.textContent='•'.repeat(Math.min(pass.value.length,24))}
pass.oninput=()=>{mask();feedback.textContent=''}
pass.onchange=mask
mask()
const reveal=form.querySelector('#reveal')
function showPassword(visible){
 reveal.checked=visible
 pass.type=visible?'text':'password'
 dots.hidden=visible
 mask()
}
reveal.onchange=()=>showPassword(reveal.checked)
showPassword(false)
form.onsubmit=async event=>{
 event.preventDefault()
 if(submit.disabled)return
 showPassword(false)
 submit.disabled=true
 feedback.textContent='正在验证…'
 try{
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass.value),'PBKDF2',false,['deriveKey'])
  const aes=await crypto.subtle.deriveKey({name:'PBKDF2',salt:decode(pack.salt),iterations:600000,hash:'SHA-256'},key,{name:'AES-GCM',length:256},false,['decrypt'])
  const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(pack.iv)},aes,decode(pack.data))
  const library=JSON.parse(new TextDecoder().decode(data))
  pass.value='';mask()
  form.remove()
  document.body.classList.remove('locked')
  startPractice(library)
 }catch(error){
  feedback.textContent=error.name==='OperationError'?'密码不正确，请重新输入':'加载失败，请刷新页面后重试'
  pass.value='';mask()
  submit.disabled=false
  pass.focus()
 }
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})

function startPractice(library){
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
// Paper membership uses stable source numbers. Shared recordings may belong to several papers.
const papers={"1": [115, 61, 136, 101],
 "2": [115, 87, 58, 23],
 "3": [137, 115],
 "4": [165, 73, 7, 110],
 "5": [20, 75, 140, 141],
 "6": [50, 75, 74, 125],
 "7": [83, 73, 30, 14],
 "8": [71, 82, 57, 62],
 "9": [97, 126, 132, 16],
 "10": [96, 144, 70, 133],
 "11": [147, 12, 89, 103],
 "12": [46, 21, 142, 103],
 "13": [99, 26, 108, 65],
 "14": [13, 1, 64, 56],
 "15": [49, 143, 63, 45],
 "16": [134, 47, 66, 148],
 "17": [138, 117, 106, 123],
 "18": [145, 27, 19, 149],
 "19": [29, 28, 112, 145],
 "20": [31, 2, 102, 17],
 "21": [150, 25, 88, 118],
 "22": [3, 111, 48, 86],
 "23": [18, 151, 127, 24],
 "24": [32, 100, 121, 128],
 "25": [152, 90, 153, 129],
 "26": [33, 55, 85, 166],
 "27": [34, 124, 35, 36],
 "28": [119, 116, 120, 4],
 "29": [5, 6, 139, 154],
 "30": [130, 91, 76, 109],
 "31": [92, 77, 155, 68],
 "32": [37, 15, 51, 156],
 "33": [78, 107, 157, 93],
 "34": [158, 94, 95, 38],
 "35": [131, 39, 146, 104],
 "36": [72, 59, 60, 56],
 "37": [57, 26, 22, 129],
 "38": [113, 160, 159, 40],
 "39": [114, 116, 52, 161],
 "40": [162, 67, 53, 54],
 "41": [98, 122, 77, 8],
 "42": [41, 80, 163, 9],
 "43": [164, 81, 84, 42],
 "44": [43, 44, 10, 11],
 "45": [14, 33, 69, 105],
 "46": [167, 168, 169, 170],
 "47": [171, 172, 173, 174],
 "48": [175, 176, 177, 178],
 "49": [179, 180, 181, 182],
 "50": [183, 184, 185, 186],
 "51": [188, 189, 190],
 "52": [191, 192, 193],
 "53": [195, 196, 197, 198],
 "54": [199, 200, 201, 202],
 "55": [203, 204, 205, 206],
 "56": [207, 208, 209, 210]}
let recentOnly=false
const paperSelect=el('paper')
for(const n of Object.keys(papers).reverse()){
 paperSelect.add(new Option('真题第 '+n+' 套',n))
}
paperSelect.add(new Option('未归套','0'))
papers[0]=[135]
library.forEach((x,i)=>{
 // Assign once before filtering so the same talk always has the same display number.
 x.num=String(i+1).padStart(3,'0')
 x.sets=Object.keys(papers).map(Number).filter(n=>n&&papers[n].includes(x.number))
 x.test=x.sets.length?'真题'+x.sets.join('、'):'未归套'
 x.isNew=x.number>=167&&x.number<=210
})
const badge=x=>x.isNew?'<em class="fresh">新增</em>':''
paperSelect.onchange=()=>{
 recentOnly=false
 list()
 el('list').scrollTop=0
}
el('recent').onclick=()=>{
 recentOnly=!recentOnly
 paperSelect.value=''
 list()
 el('list').scrollTop=0
}
// Shared links open the matching list and its first talk.
const entry=new URLSearchParams(location.search)
if(Object.hasOwn(papers,entry.get('paper'))){
 paperSelect.value=entry.get('paper')
 current=library.find(x=>x.number===papers[paperSelect.value][0])||current
}else if(entry.get('new')==='1'){
 recentOnly=true
 current=library.find(x=>x.isNew)||current
}
function subjects(){
 el('cats').innerHTML=['全部','人文','社科','自然科学'].map(c=>`<button class="${category===c?'on':''}">${c}</button>`).join('')
 const subs=library.filter(x=>category==='全部'||x.cat===category).map(x=>x.sub)
 el('subject').innerHTML=['全部学科',...new Set(subs)].map(x=>'<option>'+esc(x)+'</option>').join('')
}
function list(){
 const q=el('query').value.trim().toLowerCase(),sub=el('subject'),status=el('status').selectedIndex
 const paper=el('paper').value, members=papers[paper]
 const exact=q.match(/^真题\s*0*(\d+)$/)
 const talk=q.match(/^talk\s*0*(\d+)$/)
 filtered=library.filter(x=>(!members||members.includes(x.number))&&(!recentOnly||x.isNew)&&(!fav||record(x).star)&&(category==='全部'||x.cat===category)&&(!sub.selectedIndex||sub.value===x.sub)&&(!status||Boolean(record(x).done)===(status===2))&&(talk?Number(x.num)===Number(talk[1]):exact?x.sets.includes(+exact[1]):[x.title,x.file,x.sub,x.cat,x.num,...x.body].join(' ').toLowerCase().includes(q)))
 if(members)filtered.sort((a,b)=>members.indexOf(a.number)-members.indexOf(b.number))
 el('recent').setAttribute('aria-pressed',String(recentOnly))
 el('paper').classList.toggle('on',!!paper)
 el('total').textContent=filtered.length
 el('list').innerHTML=filtered.map(x=>`<button class="item ${current===x?'active':''}" data-id="${x.id}"><b>${x.num}</b><span>${esc(x.title)}<small>${esc(x.sub)}　·　${x.textOnly?'暂无音频':clock(x.d)}　${x.test}${badge(x)}</small></span>${record(x).star?icon('star'):''}${record(x).done?icon('check'):''}</button>`).join('')||'<div class="empty">没有符合条件的讲座<button id="clear">查看全部</button></div>'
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
 el('content').innerHTML=state.hide&&!x.textOnly?'<div class="empty">正在盲听，逐字稿已隐藏<button id="show">显示原文</button></div>':`${x.intro?'<div class="intro">'+icon('head')+esc(x.intro)+'</div>':''}${x.note?'<small class="versionNote">'+esc(x.note)+'</small>':''}`+x.body.map((s,i)=>`<p class="paragraph"><small>${pad(i+1)}</small><span>${esc(s)}</span></p>`).join('')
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
 el('meta').innerHTML=`<b>TALK ${x.num}</b><span class="details">${esc([x.cat,x.sub,x.test].filter(Boolean).join('　/　'))}</span>${badge(x)}`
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
 if(e.target.id==='clear'){category='全部';fav=false;recentOnly=false;el('paper').value='';el('query').value='';el('status').selectedIndex=0;subjects();list();return}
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

}
