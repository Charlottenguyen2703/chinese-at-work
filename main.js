// Navigation and start-up.
const NAV=[['today','Today','Hôm nay'],['plan','Plan','Lộ trình'],['library','Library','Thư viện'],['practice','Practice','Luyện tập'],['cards','Cards','Thẻ từ'],['tests','Tests','Đề thi'],['progress','Progress','Tiến độ']];
const LIB=TABS.map(t=>t[0]);
function nav(){const r=location.hash.slice(1)||'today';const cur=LIB.includes(r)||/^[grwyc]\d+$/.test(r)||/^(write|speak|role|chat|compose|task-)/.test(r)?'library':/^p-/.test(r)?'practice':/^([mhx]\d[LRWST]?$|papers)/.test(r)?'tests':/^(do-|guide|start)/.test(r)?'today':r==='progress-move'?'progress':r;
  $('#nav').innerHTML=NAV.map(n=>`<a href="#${n[0]}" ${n[0]===cur?'aria-current="page"':''}>${T(n[1],n[2])}</a>`).join('');document.documentElement.lang=core.set.ui;document.documentElement.classList.toggle('noai',SOLO||!core.set.ai)}
let ready=false;
function render(){if(!ready)return;busyFlag=false;stopTick();stopAudio();if(!$('#sheet').hidden)closeSheet();nav();const r=location.hash.slice(1)||'today';let m;
  if(r==='today')return core.seen?viewToday():viewStart();if(r==='plan')return viewPlan();if(r==='library')return viewLib(viewLib.last||(core.set.path==='zero'?'pinyin':'grammar'));if(LIB.includes(r)){viewLib.last=r;return viewLib(r)}
  if(r==='practice')return viewPractice();if(m=r.match(/^p-([a-z]+)-(\w)$/))return viewP(m[1],m[2]);if(r==='cards')return viewCards();if(r==='tests')return viewTests();if(r==='progress')return viewMe();if(r==='progress-move'){viewMe();return $('#move').scrollIntoView()}if(r==='guide')return core.seen?viewGuide():viewStart();if(r==='start'){stp=null;return viewStart()}if(/^y\d\d$/.test(r))return viewY(r);if(/^c\d\d$/.test(r))return viewTalk(r);if(r==='papers')return viewPapers();
  if(m=r.match(/^do-(\w+)$/))return doStep(m[1]);if(/^g\d+$/.test(r))return viewG(r);if(/^r\d+$/.test(r))return viewR(r);if(/^w\d\d$/.test(r))return viewWork(r);
  if(m=r.match(/^(m\d)([LRWS])?$/))return viewTest(m[1],m[2]);if(/^[hx]\d[LRWST]?$/.test(r))return openX(r);if(m=r.match(/^task-(\d+)$/))return viewTask(+m[1]);if(r==='speak')return viewSpeak(()=>go('speaking'));if(r==='role')return viewRole();if(SOLO&&r==='chat')return viewRole();if(SOLO&&r==='compose')return go('practice');if(r==='chat')return viewChat();if(r==='compose')return viewCompose();
  if(r==='write')return viewWrite();if(m=r.match(/^write-([0-9a-f-]+)$/))return viewWrite(m[1].split('-').map(x=>String.fromCodePoint(parseInt(x,16))));go('today')}
addEventListener('hashchange',render);
$('#findbtn').onclick=()=>{viewLib.last='words';go('words');setTimeout(()=>$('#wq')?.focus(),30)};
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('figure[data-w]')){e.preventDefault();openWord(e.target.dataset.w)}});
nav();
loadData().then(()=>{ready=true;render();initDb()}).catch(e=>{console.error(e);$('#load').innerHTML=`The course did not load. Check your connection. <button class="btn" type="button" onclick="location.reload()">Try again</button>`});
// a new version of the page keeps your place
try{const h=self.claude?.hot;h?.snapshot?.(()=>({r:location.hash}));h?.ready?.(d=>{if(d?.r&&d.r!==location.hash)location.hash=d.r})}catch(e){}
