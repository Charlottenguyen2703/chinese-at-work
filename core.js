// Data, saving, spaced repetition, plan dates, audio and shared helpers.
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pickN=(a,n)=>shuffle(a).slice(0,n);
const T=(en,vi)=>core.set.ui==='vi'?vi:en;
// ---------- dates (local calendar days) ----------
const pad=n=>String(n).padStart(2,'0');
const dstr=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const dnum=s=>{const[y,m,d]=s.split('-').map(Number);return Math.round(Date.UTC(y,m-1,d)/864e5)};
const nstr=n=>{const d=new Date(n*864e5);return`${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`};
const today=()=>dstr(),tnum=()=>dnum(today());
const dfmt=(s,o={weekday:'short',day:'numeric',month:'short'})=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString(core.set.ui==='vi'?'vi-VN':'en-GB',o)};
// ---------- state ----------
const LS='caw1';
// text with an English and a Vietnamese half, split by ~
const bi=s=>{const a=String(s??'').split('~');return a[1]&&(core.set.ui==='vi'||VIQ)?a[1]:a[0]};
const blankCore=()=>({v:1,u:0,set:{ui:'en',py:1,vi:0,rate:1,early:0},log:{},done:{},mist:{},custom:{},exams:{},wb:{},pr:{},qc:0,seen:0});
let core=blankCore(),cards={};
try{const s=JSON.parse(localStorage.getItem(LS)||'null');if(s&&s.core){core={...blankCore(),...s.core,set:{...blankCore().set,...s.core.set}};cards=s.cards||{}}}catch(e){}
if(core.seen&&!core.set.path)core.set.path='h3';
const VIQ=core.set.gl==='vi';
const NSH=8,shard=id=>{let h=0;for(const c of id)h=(h*31+c.codePointAt(0))>>>0;return h%NSH};
let dbc=null,uid=null,dirty=new Set,saving=false,timer=0,syncState='local';
function save(id){core.u=Date.now();dirty.add('core');if(id!=null)dirty.add('c'+shard(id));
  try{localStorage.setItem(LS,JSON.stringify({core,cards}))}catch(e){}
  clearTimeout(timer);timer=setTimeout(flush,2500)}
let lastPull=0;
async function flush(){if(!dbc||saving||!dirty.size)return;saving=true;
  try{if(Date.now()-lastPull>60000)await pull()}catch(e){syncState='error';saving=false;clearTimeout(timer);timer=setTimeout(flush,15000);return}
  const todo=[...dirty];dirty.clear();
  for(const k of todo){try{const val=k==='core'?core:Object.fromEntries(Object.entries(cards).filter(([i])=>'c'+shard(i)===k));
    await dbc.doc(`data/users/${uid}/${k}`).set({json:JSON.stringify(val),u:Date.now()});syncState='saved'}catch(e){dirty.add(k);syncState='error';console.warn('save',k,e&&e.code)}}
  saving=false;if(dirty.size){clearTimeout(timer);timer=setTimeout(flush,15000)}}
addEventListener('visibilitychange',()=>{if(document.hidden)flush();else if(dbc&&Date.now()-lastPull>60000)pull().then(c=>{if(c&&!busy())render()}).catch(()=>{})});
const mergeDeep=(a,b)=>{const o={...b,...a};for(const k in b)if(a[k]&&b[k]&&typeof a[k]==='object'&&typeof b[k]==='object'&&!Array.isArray(a[k]))o[k]=mergeDeep(a[k],b[k]);else if(typeof a[k]==='number'&&typeof b[k]==='number'&&k!=='u')o[k]=Math.max(a[k],b[k]);return o};
// read what other devices saved and merge it; a cached or failed read never counts as "nothing saved"
async function pull(){let changed=false;
  const got=await Promise.all(['core',...Array.from({length:NSH},(_,i)=>'c'+i)].map(async k=>[k,await dbc.doc(`data/users/${uid}/${k}`).get()]));
  if(got.some(([,s])=>s.metadata&&s.metadata.fromCache))throw{code:'cached'};
  for(const[k,s]of got){if(!s.exists){dirty.add(k);continue}const r=JSON.parse(s.data().json||'{}');
    if(k==='core'){const mine=core,newer=(r.u||0)>(mine.u||0);const set=newer?{...mine.set,...r.set}:{...r.set,...mine.set};
      const m=newer?mergeDeep(r,mine):mergeDeep(mine,r);m.set=set;m.mist=(newer?r:mine).mist||{};
      if((r.u||0)!==(mine.u||0)){core={...blankCore(),...m};changed=true}if((mine.u||0)>(r.u||0))dirty.add('core')}
    else for(const id in r){const a=cards[id],b=r[id];if(!a||(b.u||0)>(a.u||0)){cards[id]=b;changed=true}else if((a.u||0)>(b.u||0))dirty.add(k)}}
  // cards that exist only here still need saving
  const have={};for(const[k,s]of got)if(k!=='core'&&s.exists)have[k]=JSON.parse(s.data().json||'{}');for(const id in cards){const k='c'+shard(id);if(have[k]&&!(id in have[k]))dirty.add(k)}
  lastPull=Date.now();try{localStorage.setItem(LS,JSON.stringify({core,cards}))}catch(e){}return changed}
async function initDb(n=0){if(!window.claude||!claude.use)return;
  try{const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return;uid=await user.id();if(!uid)return;
    dbc=db;let changed;try{changed=await pull()}catch(e){dbc=null;throw e}
    syncState='saved';if(core.seen&&!core.set.path)core.set.path='h3';if((core.set.gl==='vi')!==VIQ){localStorage.setItem(LS,JSON.stringify({core,cards}));return location.reload()}setPlan();if(dirty.size)flush();if(changed&&!busy())render();
  }catch(e){syncState='error';console.warn('db',e&&e.code||e);if(n<6)setTimeout(()=>initDb(n+1),5000*(n+1))}}
// ---------- daily log ----------
const logDay=(d=today())=>core.log[d]??={steps:{},n:0,r:0,sk:{}};
function score(skill,ok){const l=logDay();const a=l.sk[skill]??={o:0,t:0};a.t++;if(ok)a.o++}
function streak(){let n=tnum(),c=0;const act=d=>{const l=core.log[nstr(d)];return l&&(Object.keys(l.steps).length||l.r||l.n)};if(!act(n))n--;while(act(n)){c++;n--}return c}
function addMistake(key,item){core.mist[key]={at:tnum(),n:(core.mist[key]?.n||0)+1,it:item};const k=Object.keys(core.mist);if(k.length>200)k.sort((a,b)=>core.mist[a].at-core.mist[b].at).slice(0,k.length-200).forEach(x=>delete core.mist[x])}
// ---------- course data ----------
let TK=[],YL=[],ORD=new Map;let WORDS=[],W=new Map,EX=[],GR=[],WK=[],RD=[],EXAMS=[],XTESTS=[],PROMPTS=[],AIDX=new Map,EXBY=new Map,STROKES=null,maxLen=1;
const VQ=n=>window.CAW_V?.[n]?'?v='+CAW_V[n]:'';
const getJ=async n=>{const r=await fetch('data/'+n+'.json'+VQ('data/'+n+'.json'));if(!r.ok)throw Error(n);return r.json()};
async function loadData(){
  const[w,e,g,k,r,m,a,x,pr,tk,yl,e1,e2]=await Promise.all(['words','ex','grammar','work','read','exam','audio','tests','prompts','talk','pinyin','ex1','ex2'].map(getJ));XTESTS=x.sort((p,q)=>p.lv-q.lv);PROMPTS=pr;TK=tk;YL=yl;TK.forEach(t=>t.w.forEach(h=>ORD.set(h,ORD.size)));
  WORDS=w.map(x=>({h:x[0],p:x[1],lv:x[2],en:x[3],vi:x[4],hv:x[5]}));
  for(const x of WORDS)if(!W.has(x.h)){W.set(x.h,x);if(x.lv<5)maxLen=Math.max(maxLen,x.h.length)}
  EX=e;GR=g;WK=k;RD=r;EXAMS=m;e1.forEach(s=>s.lv=1);e2.forEach(s=>s.lv=2);EX.push(...e1,...e2);GR.forEach(q=>q.x.forEach(s=>s.lv=q.lv));TK.forEach(t=>t.d.forEach(s=>s.lv=t.lv));
  if(VIQ)swapLang();for(const x of a)AIDX.set(x[0],x.slice(1));
  for(const s of WK)for(const t of s.t)AIDX.has(t[4])&&!AIDX.has('w:'+t[0])&&AIDX.set('w:'+t[0],AIDX.get(t[4]));
  const add=(s,main)=>{for(const t of new Set(s.z[0].split('|')))if(W.has(t)){const l=EXBY.get(t)||[];main===t?l.unshift(s):l.push(s);EXBY.set(t,l)}};
  EX.forEach(s=>add(s,s.w));WK.forEach(s=>s.d.forEach(x=>add(x)));GR.forEach(s=>s.x.forEach(x=>add(x)));TK.forEach(t=>t.d.forEach(x=>add(x)));addEx=add;sortEx();setPlan();loadMore()}
// easier sentences first for beginner words
const sortEx=()=>{for(const w of WORDS)if(w.lv>0&&w.lv<3){const l=EXBY.get(w.h);if(l)l.sort((a,b)=>(b.w===w.h)-(a.w===w.h)||(a.lv||3)-(b.lv||3))}};
// Vietnamese as the main language: the two meanings trade places
const swapOne=s=>{if(s.vi&&s.en)[s.en,s.vi]=[s.vi,s.en]};
function swapLang(){WORDS.forEach(swapOne);EX.forEach(swapOne);GR.forEach(g=>g.x.forEach(swapOne));WK.forEach(w=>{w.d.forEach(swapOne);w.t.forEach(t=>[t[2],t[3]]=[t[3],t[2]])});TK.forEach(t=>t.d.forEach(swapOne))}
// example sentences for HSK 4-9 arrive after the first page is on screen
let addEx,moreEx;const PHR=[];const loadMore=()=>moreEx??=(async()=>{for(const l of[4,5,6,7]){try{const r=await getJ('ex'+l);for(const s of r){s.lv=l;if(VIQ)swapOne(s);EX.push(s);addEx(s,s.w)}}catch(e){console.warn('ex',l)}}try{for(const s of await getJ('ph7')){s.ph=1;s.lv=7;if(VIQ)swapOne(s);PHR.push(s);addEx(s,s.w)}}catch(e){console.warn('ph7')}sortEx()})();
const word=id=>W.get(id)||(core.custom[id]?{h:id,...core.custom[id]}:null);
// split free Chinese text into known words (longest match)
function seg(t){const out=[];let i=0;while(i<t.length){if(!/[\u4e00-\u9fff]/.test(t[i])){let j=i+1;while(j<t.length&&!/[\u4e00-\u9fff]/.test(t[j]))j++;out.push(t.slice(i,j));i=j;continue}
  let n=Math.min(6,t.length-i);while(n>1&&!W.has(t.slice(i,i+n)))n--;out.push(t.slice(i,i+n));i+=n}return out}
const segZ=t=>{const a=seg(t);return[a.join('|'),a.map(x=>W.get(x)?.p||'').join('|')]};
// ---------- Chinese text ----------
function zh(z,o={}){const t=z[0].split('|'),p=z[1].split('|');const py=o.py??core.set.py;
  return t.map((x,i)=>/^_+$/.test(x)?`<span class="blank">${o.fill?esc(o.fill):'&nbsp;'}</span>`:!/[\u4e00-\u9fff]/.test(x)?esc(x):
    `<span class="tk${o.hl===x?' hl':''}${py&&x.length>2&&p[i]?.length>10?' lg':''}"${o.plain?'':` data-w="${esc(x)}" tabindex="-1"`}>${py&&p[i]?`<ruby>${esc(x)}<rt>${esc(p[i])}</rt></ruby>`:esc(x)}</span>`).join('')}
const zs=(z,o={})=>`<span lang="zh-CN" class="zs ${o.cls||''}${(o.py??core.set.py)?' py':''}" data-en="${esc(o.en||'')}" data-vi="${esc(o.vi||'')}">${zh(z,o)}</span>`;
const raw=z=>z[0].replace(/\|/g,'');
const viBox=(t,l)=>t?(core.set.vi?`<p class="muted small">${esc(t)}</p>`:`<details class="vi"><summary>${l||(VIQ?'English':'Tiếng Việt')}</summary><p>${esc(t)}</p></details>`):'';
const spk='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 010 6M18 6.5a8 8 0 010 11"/></svg>';
const sayBtn=(attr,cls='')=>`<button type="button" class="say ${cls}" ${attr} aria-label="${T('Listen','Nghe')}">${spk}</button>`;
const sent=(s,o={})=>`<div class="row" style="flex-wrap:nowrap;align-items:flex-start">${s.a?sayBtn(`data-a="${s.a}"`,'sm'):sayBtn(`data-t="${esc(raw(s.z))}"`,'sm')}<div class="grow">${zs(s.z,{en:s.en,vi:s.vi,...o})}<p>${esc(s.en)}</p>${viBox(s.vi)}</div></div>`;
// ---------- audio ----------
const BUN={};let au=new Audio,playTok=0;
const bundle=n=>BUN[n]??=fetch(`data/${n}.mp3${VQ(`data/${n}.mp3`)}`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(e=>{delete BUN[n];throw e});
function stopAudio(){playTok++;au.pause();try{speechSynthesis.cancel()}catch(e){}$$('.say.on').forEach(b=>b.classList.remove('on'))}
async function playKey(k,rate){const x=AIDX.get(k);if(!x)return false;const my=playTok;const b=await bundle(x[0]);if(my!==playTok)return false;
  const url=URL.createObjectURL(new Blob([b.slice(x[1],x[1]+x[2])],{type:'audio/mpeg'}));
  au.src=url;au.playbackRate=rate||core.set.rate||1;au.preservesPitch=true;
  return new Promise(res=>{const end=v=>{URL.revokeObjectURL(url);res(v)};au.onended=()=>end(true);au.onerror=()=>end(false);au.onpause=()=>{if(my!==playTok)end(false)};au.play().catch(e=>{if(e&&e.name==='NotAllowedError')toast(T('Tap the speaker button to play sound.','Bấm nút loa để nghe.'));end(false)})})}
let zhVoice=null;const findVoice=()=>{try{const v=speechSynthesis.getVoices();zhVoice=v.find(x=>/zh[-_]CN|cmn/i.test(x.lang))||v.find(x=>/^zh/i.test(x.lang))||null}catch(e){}};findVoice();try{speechSynthesis.onvoiceschanged=findVoice}catch(e){}
async function speakText(t,lang='zh-CN'){const my=playTok;findVoice();
  if(window.speechSynthesis&&(lang!=='zh-CN'||zhVoice)){return new Promise(res=>{const u=new SpeechSynthesisUtterance(t);u.lang=lang;if(lang==='zh-CN')u.voice=zhVoice;u.rate=.85*(core.set.rate||1);u.onend=()=>res(true);u.onerror=()=>res(false);speechSynthesis.speak(u)})}
  try{const s=window.claude&&await claude.use('tts');if(s&&my===playTok){await s.speak(t,{language:lang,rate:.85});return true}}catch(e){}
  toast(T('This device has no Chinese voice for this text.','Thiết bị này chưa có giọng đọc tiếng Trung cho đoạn này.'));return false}
async function play(list,btn){stopAudio();const my=playTok;btn&&btn.classList.add('on');for(const x of[].concat(list)){if(my!==playTok)break;
    const ok=typeof x==='string'&&AIDX.has(x)?await playKey(x).catch(()=>false):false;if(!ok&&my===playTok&&typeof x==='object')await speakText(x.t,x.l);if(my===playTok&&[].concat(list).length>1)await new Promise(r=>setTimeout(r,350))}
  btn&&btn.classList.remove('on');return my===playTok}
const playWord=(h,btn)=>AIDX.has('w:'+h)?play('w:'+h,btn):play({t:h},btn);
// ---------- spaced repetition ----------
const GAP=[0,1,2,4,8,16,35,80];
const isKnown=id=>cards[id]?.b===-1;
function addCard(id,ctx){if(cards[id]&&cards[id].b>=0)return false;cards[id]={b:0,d:tnum(),n:0,l:0,u:Date.now(),...(ctx?{x:ctx}:{})};save(id);return true}
function markKnown(id){cards[id]={...(cards[id]||{n:0,l:0}),b:-1,d:0,u:Date.now()};save(id)}
function grade(id,g){const c=cards[id]||(cards[id]={b:0,d:0,n:0,l:0});if(c.b<0)c.b=5;c.n++;if(g===0){if(c.b>1)c.l++;c.b=0}else c.b=Math.min(GAP.length-1,Math.max(1,c.b+(g===1?0:g===2?1:2)));c.d=tnum()+GAP[c.b];c.u=Date.now();logDay().r++;save(id);return c}
const nextGap=(id,g)=>{const b=Math.max(0,cards[id]?.b??0);return g===0?0:GAP[Math.min(GAP.length-1,Math.max(1,b+(g===1?0:g===2?1:2)))]};
const due=()=>{const t=tnum();return Object.keys(cards).filter(i=>cards[i].b>=0&&cards[i].d<=t&&word(i)).sort((a,b)=>cards[a].d-cards[b].d||cards[a].b-cards[b].b)};
const learned=()=>Object.keys(cards).filter(i=>W.get(i)?.lv>0);
// new-word queue: words she was unsure of in the quick check first, then level by level
const queue=()=>{const q=quickList(),k=q.length?Math.max(...q.map(w=>w.lv)):0;const L=WORDS.filter(w=>w.lv>0&&w.lv<=9&&!cards[w.h]&&(w.lv>k||core.qc>=q.length));return newbie()?L.sort((a,b)=>(ORD.get(a.h)??1e6)-(ORD.get(b.h)??1e6)):L};
const quickList=()=>{const k={zero:0,h1:0,h2:1}[core.set.path]??2;return k?WORDS.filter(w=>w.lv>0&&w.lv<=k):[]};
// the learner follows a plan counted from their own first day
const relPlan=()=>core.set.path&&core.set.path!=='h3';
const newbie=()=>['zero','h1','h2'].includes(core.set.path);
// ---------- study plan ----------
const FIXED=[
 {id:'p0',from:'2026-12-20',to:'2026-12-27',en:'Warm-up',vi:'Khởi động',ge:'Check the words you already know and get used to the app.',gv:'Kiểm tra từ đã biết và làm quen với web.'},
 {id:'p1',from:'2026-12-28',to:'2027-02-04',lv:3,en:'HSK 3 words and grammar',vi:'Từ và ngữ pháp HSK 3',ge:'Fix the gaps, then finish all new HSK 3 words.',gv:'Vá nền, học hết từ HSK 3 mới.'},
 {id:'tet',from:'2027-02-05',to:'2027-02-10',en:'New Year break',vi:'Nghỉ Tết',ge:'Light review only, about 20 minutes a day.',gv:'Chỉ ôn nhẹ, khoảng 20 phút/ngày.'},
 {id:'p2',from:'2027-02-11',to:'2027-03-13',lv:4,cap:10,en:'HSK 3 mock tests',vi:'Luyện đề HSK 3',ge:'Practise full tests and start HSK 4 words.',gv:'Luyện đề và bắt đầu từ HSK 4.'},
 {id:'e3',from:'2027-03-14',to:'2027-03-14',exam:1,en:'HSK 3 exam',vi:'Thi HSK 3',ge:'Check the date and place with your test centre.',gv:'Xác nhận ngày giờ với điểm thi.'},
 {id:'p3',from:'2027-03-15',to:'2027-04-28',lv:4,cap:16,en:'HSK 4 words and grammar',vi:'Từ và ngữ pháp HSK 4',ge:'Finish the new HSK 4 words.',gv:'Học hết từ HSK 4 mới.'},
 {id:'p4',from:'2027-04-29',to:'2027-05-15',en:'HSK 4 mock tests',vi:'Luyện đề HSK 4',ge:'Review and practise tests.',gv:'Ôn tập và luyện đề.'},
 {id:'e4',from:'2027-05-16',to:'2027-05-16',exam:1,en:'HSK 4 exam',vi:'Thi HSK 4',ge:'Check the date and place with your test centre.',gv:'Xác nhận ngày giờ với điểm thi.'},
 {id:'p5',from:'2027-05-17',to:'2027-09-12',lv:5,cap:15,en:'HSK 5',vi:'HSK 5',ge:'About 14 new words a day, with HSK 5 grammar, texts and a mock test.',gv:'Khoảng 14 từ mới/ngày, kèm ngữ pháp, bài đọc và đề thử HSK 5.'},
 {id:'p6',from:'2027-09-13',to:'2028-01-23',lv:6,cap:15,en:'HSK 6',vi:'HSK 6',ge:'About 14 new words a day, longer texts and essays.',gv:'Khoảng 14 từ mới/ngày, bài đọc dài và viết luận.'},
 {id:'p7',from:'2028-01-24',to:'2029-02-04',lv:7,cap:16,en:'HSK 7–9',vi:'HSK 7–9',ge:'About 15 new words a day, translation and long texts.',gv:'Khoảng 15 từ mới/ngày, luyện dịch và bài đọc dài.'},
 {id:'p8',from:'2029-02-05',to:'2099-12-31',en:'Keep it up',vi:'Duy trì',ge:'Review and use your Chinese.',gv:'Ôn tập và dùng tiếng Trung hằng ngày.'}];
// the same course for someone who starts on their own date: [id, days, level, new words a day at most, names, goals]
const REL=[['z0','z0',1,4,'Pinyin and first words','Pinyin và những từ đầu tiên','Sounds, tones, strokes and simple greetings.','Âm, thanh điệu, nét chữ và câu chào hỏi.'],
 ['z1','z1',1,0,'HSK 1','HSK 1','300 words and the basic sentence patterns.','300 từ và các mẫu câu cơ bản.'],
 ['z2','z2',2,0,'HSK 2','HSK 2','200 more words, comparing, telling what happened.','Thêm 200 từ, so sánh, kể việc đã xảy ra.'],
 ['p1',50,3,0,'HSK 3 words and grammar','Từ và ngữ pháp HSK 3','500 more words. This level is about daily life and work.','Thêm 500 từ, chủ đề đời sống và công việc.'],
 ['p2',31,4,10,'HSK 3 mock tests','Luyện đề HSK 3','Practise full tests and start HSK 4 words.','Luyện đề và bắt đầu từ HSK 4.'],
 ['p3',45,4,16,'HSK 4 words and grammar','Từ và ngữ pháp HSK 4','Finish the new HSK 4 words.','Học hết từ HSK 4 mới.'],
 ['p4',17,0,0,'HSK 4 mock tests','Luyện đề HSK 4','Review and practise tests.','Ôn tập và luyện đề.'],
 ['p5',119,5,15,'HSK 5','HSK 5','About 14 new words a day.','Khoảng 14 từ mới/ngày.'],['p6',133,6,15,'HSK 6','HSK 6','About 14 new words a day, longer texts and essays.','Khoảng 14 từ mới/ngày, bài đọc dài và viết luận.'],['p7',378,7,16,'HSK 7–9','HSK 7–9','About 15 new words a day, translation and long texts.','Khoảng 15 từ mới/ngày, luyện dịch và bài đọc dài.']];
let PH=FIXED;
function setPlan(){if(relPlan()){const at={zero:0,h1:1,h2:2,r3:3}[core.set.path]??0;let n=dnum(core.set.start||today());PH=REL.slice(at).map(([id,days,lv,cap,en,vi,ge,gv])=>{const k=typeof days==='string'?SEQ[days].length:days,p={id,from:nstr(n),to:nstr(n+k-1),en,vi,ge,gv};if(lv)p.lv=lv;if(cap)p.cap=cap;n+=k;return p});PH.push({...FIXED.at(-1),from:nstr(n)})}else PH=FIXED;buildSeq()}
const phase=d=>{const p=PH.find(p=>d>=p.from&&d<=p.to)||PH[0];return p.id==='p0'&&core.set.early?PH[1]:p};
const mix='mix',chk='check';
// one lesson per study day: grammar, reading, checkpoint, mixed review or a test section
const SEQ={z0:'y01 y02 y03 y04 y05 y06 y07 y08 y09 y10 y11 y12'.split(' '),
 z1:'g128 g129 g130 g131 r91 g132 g133 g134 r92 check g135 g136 g137 r93 g138 g139 g140 r94 g141 g142 mix g143 g144 r95 g145 check g146 g147 r96 g148 g149 r97 g150 g151 r98 g152 g153 check g154 r99 g155 r100 mix h1L h1R check x1L x1R'.split(' '),
 z2:'g167 g168 r101 g175 g160 g158 r102 g159 check g161 g166 g165 r103 g171 g172 g156 r104 g164 mix g162 g163 r105 g157 check g169 g174 r106 g170 g173 r107 g176 g177 r108 g178 g179 r109 check r110 mix h2L h2R h2W check x2L x2R x2W mix'.split(' '),
 p1:'g01 r01 g02 r02 g03 r03 g04 r04 g05 check g06 r05 g07 r06 g08 r07 g09 mix g10 r08 g11 r09 g12 r10 check g13 g14 r11 g15 r12 g16 g17 mix g18 g19 g20 g21 g22 check'.split(' '),
 p2:'g23 m1L g24 m1R g25 m1W m1S g26 mix g27 check g28 m2L g29 m2R g30 m2W m2S mix m1L m1R mix m1W m1S mix m2L m2R mix m2W check mix'.split(' ')};
// later phases: spread the level's lessons over the days, with mixed review, a weekly checkpoint and tests at the end
function buildSeq(){const mk=(id,lv,days,first=[])=>{const g=GR.filter(x=>x.lv===lv&&+x.id.slice(1)>30).map(x=>x.id),r=RD.filter(x=>x.lv===lv).map(x=>x.id),tests=id==='p3'?[]:XTESTS.filter(x=>x.lv===lv).flatMap(x=>[...new Set(x.parts.map(p=>p.s))].map(q=>x.id+q));
    const L=[];const every=r.length?Math.max(1,Math.round(g.length/r.length)):99;g.forEach((x,i)=>{L.push(x);if((i+1)%every===0&&r.length)L.push(r.shift())});L.push(...r);const room=Math.max(L.length,days-tests.length*2);const s=Array(days).fill(null);
    L.forEach((x,i)=>{let d=Math.floor(i*room/L.length);while(s[d])d++;if(d<days)s[d]=x});tests.forEach((x,i)=>{const d=days-tests.length*2+i*2;if(d>=0)s[d]=x});let c=0;SEQ[id]=s.map(x=>x||(++c%3===0?chk:mix))};
  const len=id=>{const p=PH.find(x=>x.id===id)||FIXED.find(x=>x.id===id);return dnum(p.to)-dnum(p.from)+1};mk('p3',4,len('p3'));mk('p5',5,len('p5'));mk('p6',6,len('p6'));mk('p7',7,len('p7'));
  const t=XTESTS.filter(x=>x.lv===4).flatMap(x=>[...new Set(x.parts.map(p=>p.s))].map(q=>x.id+q));SEQ.p4=Array.from({length:len('p4')},(_,i)=>i%2===0&&t[i/2]?t[i/2]:i%4===1?chk:mix)}
const WSEQ=['w01','w03','w07','w08','w06','w09','w02','w04','w10','w11','w05','w12','w16','w13','w14','w15'];
function dayPlan(d){const p=phase(d),o={p};if(p.exam)return o;
  const i=dnum(d)-dnum(p.id==='p1'&&d<p.from?d:p.from);
  if(p.id==='p0'){o.quick=1;o.lesson=['r01','g01','g02'][Math.max(0,dnum(d)-dnum('2026-12-24'))%3];return o}
  if(p.id==='tet'){o.light=1;o.work=['w16',i%3];return o}
  const s=SEQ[p.id];o.lesson=s&&s[i]||(i%7===6?chk:mix);
  if(p.id[0]==='z'){const L=TK.map(t=>t.id).filter(k=>{const n=+k.slice(1);return p.id==='z0'?n<=4:p.id==='z1'?n>(core.set.path==='zero'?4:0)&&n<=22:n>22}),k=p.id==='z0'?i-4:i,N=p.id==='z0'?8:p.id==='z1'?42:36;if(k>=0){const at=x=>Math.floor(x*L.length/N);o.work=k<N?[L[at(k)],k===0||at(k)!==at(k-1)?0:2]:[L[(k*5)%L.length],2]}o.new=1;return o}
  const n=p.id==='p1'?i:p.id==='p2'?39+i:70+i;o.work=[WSEQ[Math.floor(n/3)%WSEQ.length],n%3];o.new=1;return o}
function newTarget(d=today()){const p=phase(d);if(!p.lv)return 0;const left=queue().filter(w=>w.lv<=p.lv).length;const days=Math.max(1,dnum(p.to)-dnum(d)+1);
  const done=logDay().n||0;return p.cap?Math.min(p.cap,left+done):Math.min(20,Math.max(left?(p.id[0]==='z'?4:6):0,Math.ceil((left+done)/days)))}
const lessonInfo=k=>/^[hx]\w[LRWST]?$/.test(k)?(()=>{const m=XTESTS.find(x=>k.startsWith(x.id)),q=k.slice(m.id.length);const i=XTESTS.filter(x=>x.lv===m.lv).indexOf(m)+1,L='HSK '+lvName(m.lv);return{en:`${L}, test ${i}`+(q?': '+XSEC[q][0].toLowerCase():''),vi:`${L}, đề ${i}`+(q?': '+XSEC[q][1].toLowerCase():''),kind:'m'}})():k===mix?{en:'Mixed review',vi:'Ôn tổng hợp',kind:'mix'}:k===chk?{en:'Checkpoint test',vi:'Bài kiểm tra chặng',kind:'check'}:
  k[0]==='y'?{...YL.find(x=>x.id===k),kind:'y'}:k[0]==='g'?{...GR.find(x=>x.id===k),kind:'g'}:k[0]==='r'?{...RD.find(x=>x.id===k),kind:'r'}:
  {en:`HSK 3 test ${k[1]}: ${{L:'listening',R:'reading',W:'writing',S:'speaking'}[k[2]]}`,vi:`Đề HSK 3 số ${k[1]}: ${{L:'nghe',R:'đọc',W:'viết',S:'nói'}[k[2]]}`,kind:'m'};
// start the next day early, or carry on from the first unfinished lesson after a break
function planAhead(){core.set.start=nstr(dnum(core.set.start)-1);const l=logDay();l.steps={};delete l.lesson;setPlan();save()}
function firstOpen(){for(const p of PH){const s=SEQ[p.id];if(!s||p.exam)continue;for(let i=0;i<s.length;i++)if(/^[ygr]\d/.test(s[i])&&core.done[s[i]]==null)return dnum(p.from)+i}return null}
function planHold(){const f=firstOpen();if(f==null||f>=tnum())return;core.set.start=nstr(dnum(core.set.start)+tnum()-f);delete logDay().lesson;setPlan();save()}
const STAGE=[['Learn the dialogue','Học hội thoại'],['Practise and shadow','Luyện tập, nói theo'],['Role-play','Đóng vai']];
// ---------- small UI ----------
let toastT;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2600)}
let busyFlag=false;const busy=()=>busyFlag;
