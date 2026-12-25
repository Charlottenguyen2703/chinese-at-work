// Question engine, question makers, flashcards and the word sheet.
// item: {t:'mc',ask,z?,fill?,o:[text or z],a:index,why,vi?,en?,snd?,skill,key?,auto?} or {t:'order',s:sentence,skill}
const LET='ABCDEF';
const optText=o=>Array.isArray(o)?`<span lang="zh-CN" class="han" style="font-size:20px">${zh(o,{plain:1,py:0})}</span>`:/[\u4e00-\u9fff]/.test(o)?`<span lang="zh-CN" class="han" style="font-size:20px">${esc(o)}</span>`:esc(o);
function runQuiz(el,items,{title='',done,skill}={}){
  busyFlag=true;let i=0,ok=0;const wrong=[];
  const step=()=>{if(i>=items.length){busyFlag=false;stopAudio();return done(ok,items.length,wrong)}
    const q=items[i],sk=q.skill||skill||'g';stopAudio();
    el.innerHTML=`<div class="stage"><div class="qtop"><span class="small muted">${i+1} / ${items.length}</span><div class="bar"><i style="width:${i/items.length*100}%"></i></div><button class="link small" type="button" id="qx">${T('Stop','Dừng')}</button></div><div id="qb"></div><div id="qf" aria-live="polite"></div></div>`;
    $('#qx',el).onclick=()=>{busyFlag=false;stopAudio();done(ok,i,wrong,true)};
    const b=$('#qb',el),f=$('#qf',el);
    const fin=(good,extra='',alt=q.t==='order'&&!good)=>{score(sk,good);const k0=q.key||(q.z?raw(q.z):q.s&&q.s.z?raw(q.s.z):q.ask);if(good)ok++;else{wrong.push(q);if(!q.noSave&&q.t!=='say')addMistake(k0,q)}
      if(good&&q.fromMist){delete core.mist[q.fromMist]}save();
      f.innerHTML=`<div class="fb ${good?'ok':'no'}"><h3>${good?T('Correct','Đúng'):T('Not quite','Chưa đúng')}</h3>${extra}${q.why?`<p>${esc(bi(q.why))}</p>`:''}${q.en?`<p>${esc(q.en)}</p>`:''}${q.vi?viBox(q.vi):''}<div class="row sp"><button class="btn p" id="qn" type="button">${i+1<items.length?T('Next','Tiếp'):T('Finish','Xong')}</button><button class="link small" type="button" data-report="${esc(q.key||raw(q.z||q.x?.z||q.s?.z||['','']))}">${T('Report a mistake','Báo lỗi')}</button></div>${alt?altBtn():''}</div>`;const qo=$('#qo',f);if(qo)qo.onclick=()=>{ok++;wrong.pop();delete core.mist[k0];const k=logDay().sk[sk];if(k)k.o++;save();qo.remove();toast(T('Counted as correct','Đã tính là đúng'))};
      const n=$('#qn',f);n.onclick=()=>{i++;step()};n.focus({preventScroll:true});f.scrollIntoView({block:'nearest'})};
    if(q.t==='order'){orderQ(b,q.s,fin,q.listen);return}
    const F={type:typeQ,own:ownQ,match:matchQ,bank:bankQ,sort:sortQ,say:sayQ}[q.t];if(F)return F(b,q,fin);
    const ord=q.keep?q.o.map((_,x)=>x):shuffle(q.o.map((_,x)=>x));
    b.innerHTML=`<p class="muted small">${esc(q.ask)}</p>${q.pz?`<div class="ptext">${zs(q.pz)}</div>`:''}${q.snd?`<div style="margin:16px 0">${sayBtn('id="qs"')}</div>`:''}${q.z?`<div style="margin-top:10px">${zs(q.z,{cls:'big',en:q.en,vi:q.vi})}</div>`:''}${q.txt?`<p class="${/[\u4e00-\u9fff]/.test(q.txt)?'han':''}" style="font-size:28px;margin-top:10px">${esc(q.txt)}</p>`:''}
      <div class="opts ${q.pyo?'pyo ':''}${q.o.every(o=>typeof o==='string'&&o.length<14)?'c2':''}">${ord.map((x,n)=>`<button type="button" class="opt" data-i="${x}"><b>${LET[n]}</b><span>${optText(q.o[x])}</span></button>`).join('')}</div><button type="button" class="link small" id="qd">${T('Not sure','Chưa biết')}</button>`;
    if(q.snd){const s=$('#qs',b);s.onclick=()=>play(q.snd,s);if(!q.quiet)play(q.snd,s)}
    const trs=[...(q.tr||[]).map(z=>`<div>${zs(z,{py:1})}</div>`),...(q.dl||[]).map(d=>`<p>${d[0]==='M'?T('Man: ','Nam: '):d[0]==='F'?T('Woman: ','Nữ: '):''}${zs(d[1])}</p>`)].join('');
    const ans=x=>{$$('.opt',b).forEach(o=>{o.disabled=true;if(+o.dataset.i===q.a)o.classList.add('ok');else if(+o.dataset.i===x)o.classList.add('no')});$('#qd',b).remove();
      const bl=$('.blank',b);if(bl)bl.textContent=typeof q.o[q.a]==='string'?q.o[q.a]:raw(q.o[q.a]);
      fin(x===q.a,(q.after?q.after():'')+trs);if(q.say)play(q.say)};
    $$('.opt',b).forEach(o=>o.onclick=()=>ans(+o.dataset.i));$('#qd',b).onclick=()=>ans(-1)};
  step()}
addEventListener('keydown',e=>{if(e.target.matches('input,textarea,select')||e.ctrlKey||e.metaKey)return;const n='1234'.indexOf(e.key);if(n>=0){const o=$$('.opt:not([disabled])')[n]||$$('.grades .btn')[n];if(o){o.click();e.preventDefault()}}if(e.key==='Escape'&&!$('#sheet').hidden)closeSheet()});
// a time word may stand before or after the subject
const TIMEW=new Set('今天 昨天 明天 后天 前天 现在 每天 早上 上午 中午 下午 晚上 今年 去年 明年 最近 以前 以后 周末 星期一 星期二 星期三 星期四 星期五 星期六 星期日 星期天 下周 上周 这周 平时 刚才 将来 当时 有时候'.split(' '));
function sameOrder(a,b){if(a.join('')===b.join(''))return true;const f=x=>{let i=0;const tw=[];const r=x.slice();for(let k=0;k<Math.min(2,r.length);k++)if(TIMEW.has(r[k])){while(TIMEW.has(r[k]))tw.push(...r.splice(k,1));break}return[tw.join(''),r.join('')]};const p=f(a),q=f(b);return!!p[0]&&p[0]===q[0]&&p[1]===q[1]}
// build a sentence from tiles
function orderQ(b,s,fin,listen){const t=s.z[0].split('|').filter(x=>/[\u4e00-\u9fff0-9A-Z]/.test(x));let got=[],pool=shuffle(t.map((x,i)=>i));
  const draw=()=>{b.innerHTML=`<p class="muted small">${listen?T('Listen and build the sentence','Nghe rồi ghép câu'):T('Put the words in order','Sắp xếp thành câu')}</p>${listen?`<div style="margin:14px 0">${sayBtn('id="qs"')}</div>`:`<h2 style="margin:10px 0 14px">${esc(s.en)}</h2>${viBox(s.vi)}`}
    <div class="tiles ans" aria-label="${T('Your sentence','Câu của bạn')}">${got.map((x,n)=>`<button class="tile han" type="button" data-r="${n}">${esc(t[x])}</button>`).join('')}</div><div class="tiles">${pool.map((x,n)=>`<button class="tile han" type="button" data-p="${n}">${esc(t[x])}</button>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn p" id="oc" type="button">${T('Check','Kiểm tra')}</button><button class="link small" type="button" id="od">${T('Not sure','Chưa biết')}</button></div><p class="small" id="oe" aria-live="polite"></p>`;
    $$('[data-p]',b).forEach(x=>x.onclick=()=>{got.push(...pool.splice(+x.dataset.p,1));draw()});$$('[data-r]',b).forEach(x=>x.onclick=()=>{pool.push(...got.splice(+x.dataset.r,1));draw()});
    if(listen)$('#qs',b).onclick=e=>play(s.a||{t:raw(s.z)},e.currentTarget);
    $('#oc',b).onclick=()=>{if(pool.length){$('#oe',b).textContent=T('Use every word first.','Hãy dùng hết các từ.');return}end(sameOrder(got.map(x=>t[x]),t))};$('#od',b).onclick=()=>end(false)};
  const end=ok=>{$$('button',b).forEach(x=>x.disabled=true);fin(ok,`<div>${zs(s.z,{en:s.en,vi:s.vi})}</div><p>${esc(s.en)}</p>${viBox(s.vi)}`);play(s.a||{t:raw(s.z)})};
  draw();if(listen)play(s.a||{t:raw(s.z)})}
// ---------- question makers ----------
const near=(w,n)=>{const pt=e=>e.toLowerCase().replace(/\([^)]*\)/g,'').split(/[;,]/).map(x=>x.replace(/^\s*(to |a |an |the )/,'').trim()).filter(Boolean),mine=new Set(pt(w.en)),seen=new Set(mine);const p=shuffle(WORDS.filter(x=>x.lv&&Math.abs(x.lv-(w.lv||3))<=1&&x.h!==w.h&&x.en)),out=[];for(const x of p){const k=pt(x.en);if(k.some(y=>seen.has(y)))continue;k.forEach(y=>seen.add(y));out.push(x);if(out.length===n)break}return out};
const hvBox=w=>w.hv?VIQ?`<p class="muted small">Hán Việt: ${esc(w.hv)}</p>${viBox(w.vi)}`:viBox(w.vi+` (Hán Việt: ${w.hv})`):viBox(w.vi);
const gloss=w=>w.en.split(';').slice(0,2).join(';');
const exOf=h=>EX.find(e=>e.w===h)||(EXBY.get(h)||[]).find(e=>!e.ph);
// short phrases (HSK 7-9) are shown as examples but not used as exercise sentences
const exShow=h=>exOf(h)||(EXBY.get(h)||[])[0];
const Qx={
 mean:h=>{const w=word(h),d=near(w,3);return{t:'mc',auto:1,ask:T('What does this word mean?','Từ này nghĩa là gì?'),z:[h,w.p],o:[gloss(w),...d.map(gloss)],a:0,skill:'v',key:'mean:'+h,say:'w:'+h,vi:w.vi}},
 han:h=>{const w=word(h),d=near(w,3);return{t:'mc',auto:1,ask:T('Which Chinese word is this?','Từ tiếng Trung nào?'),txt:gloss(w),o:[h,...d.map(x=>x.h)],a:0,skill:'v',key:'han:'+h,say:'w:'+h,vi:w.vi,after:()=>`<p>${zs([h,w.p],{py:1})}</p>`}},
 hear:h=>{const w=word(h),d=near(w,3);return{t:'mc',auto:1,ask:T('Listen. What does it mean?','Nghe rồi chọn nghĩa.'),snd:AIDX.has('w:'+h)?'w:'+h:{t:h},o:[gloss(w),...d.map(gloss)],a:0,skill:'l',key:'hear:'+h,vi:w.vi,after:()=>`<p>${zs([h,w.p],{py:1})}</p>`}},
 gap:h=>{const s=exOf(h),w=word(h);if(!s||!s.z[0].split('|').includes(h)||h.length<1)return Qx.mean(h);const t=s.z[0].split('|'),p=s.z[1].split('|'),i=t.indexOf(h);const z=[t.map((x,n)=>n===i?'____':x).join('|'),p.map((x,n)=>n===i?'':x).join('|')];
   const same=WORDS.filter(x=>x.lv&&(w.lv<=3?x.lv<=3:Math.abs(x.lv-w.lv)<=1)&&x.h.length===h.length&&x.h!==h&&!t.includes(x.h)&&(!w.pos||!x.pos||w.pos[0]===x.pos[0]));return{t:'mc',auto:1,ask:T('Fill in the blank','Điền vào chỗ trống')+' ('+gloss(w)+')',z,o:[h,...pickN(same,3).map(x=>x.h)],a:0,skill:'r',key:'gap:'+h,say:s.a||{t:raw(s.z)},en:s.en,vi:s.vi}},
 sent:s=>{const d=pickN(EX.filter(x=>x!==s&&Math.abs(x.en.length-s.en.length)<14),2);return{t:'mc',auto:1,ask:T('Listen. What did you hear?','Nghe rồi chọn nghĩa đúng.'),snd:s.a||{t:raw(s.z)},o:[s.en,...d.map(x=>x.en)],a:0,skill:'l',key:'sent:'+raw(s.z),vi:s.vi,after:()=>`<div>${zs(s.z,{en:s.en,vi:s.vi})}</div>`}},
 order:(s,l)=>({t:'order',s,listen:l,skill:l?'l':'w',key:'ord:'+raw(s.z)}),
 g:(g,i)=>{const q=g.q[i],key=`${g.id}:${i}`;return q.fix?{t:'mc',ask:T('Which sentence is correct?','Câu nào đúng?'),o:q.o,a:0,why:q.why,skill:'g',key}:{t:'mc',ask:T('Fill in the blank','Điền vào chỗ trống'),z:q.z,o:q.o,a:0,why:q.why,skill:'g',key}},
 w:(k,i)=>({t:'mc',ask:T('Fill in the blank','Điền vào chỗ trống'),z:k.q[i].z,o:k.q[i].o,a:0,why:k.q[i].why,skill:'b',key:`${k.id}:${i}`}),
 term:(k,i)=>{const t=k.t[i],o=pickN(WK.flatMap(x=>x.t).filter(x=>x[2]!==t[2]&&x[0]!==t[0]),3);return{t:'mc',ask:VIQ?T('Which meaning matches?','Nghĩa nào đúng?'):T('Which English term matches?','Thuật ngữ tiếng Anh nào đúng?'),z:[t[0],t[1]],o:[t[2],...o.map(x=>x[2])],a:0,skill:'b',key:'term:'+t[0],say:t[4],vi:t[3]}}};
// words she has met (or all HSK 1-3 before that)
const curLv=()=>{const p=phase(today());return newbie()?p.lv||(p.id==='p4'?4:7):Math.max(3,p.lv||0,...(p.id==='p4'?[4]:[]))};
function pool(lv){if(lv){const s=EX.filter(e=>(e.lv||3)===lv&&e.w).map(e=>e.w);if(s.length)return s}const l=learned().filter(h=>W.get(h).lv<=Math.max(4,curLv())&&EXBY.has(h));return l.length>=20?l:newbie()?(l.length>=8?l:TK.slice(0,3).flatMap(t=>t.w).filter(h=>EXBY.has(h))):EX.slice(0,60).map(e=>e.w)}
function mixItems(n=16){const p=pickN(pool(),n),out=[];p.forEach((h,i)=>{const s=exOf(h);out.push(i%5===0?Qx.gap(h):i%5===1?Qx.hear(h):i%5===2&&s?Qx.order(s):i%5===3?Qx.han(h):Qx.gap(h))});
  const gs=GR.filter(g=>core.done[g.id]!=null),src=gs.length?gs:GR.filter(g=>g.lv===Math.max(1,curLv())).slice(0,3);for(let i=0;i<6;i++){const g=src[Math.floor(Math.random()*src.length)];out.push(Qx.g(g,Math.floor(Math.random()*g.q.length)))}
  const ms=Object.entries(core.mist).sort((a,b)=>b[1].n-a[1].n).slice(0,4).map(([k,m])=>({...m.it,fromMist:k,key:k}));return shuffle([...out,...ms]).slice(0,n+6)}
// ---------- flashcards ----------
function runCards(el,ids,{done,cap=60}={}){busyFlag=true;let q=ids.slice(0,cap),n=0,again=0;const total=q.length;
  const step=()=>{stopAudio();if(!q.length){busyFlag=false;return done(n)}const id=q[0],w=word(id),c=cards[id]||{b:0};const en=id.startsWith('E:');
    // cards change direction as you get better at them
    const mode=en?'en':c.b<=1?'read':c.b%3===2?'recall':c.b%3===0&&(AIDX.has('w:'+id)||zhVoice)?'hear':c.b>3&&exOf(id)?'gap':'read';const s=exShow(id);
    const front=mode==='en'?`<p class="h" style="font-family:var(--ui);font-size:34px">${esc(w.h.slice(2))}</p>`:mode==='recall'?`<p class="m">${esc(gloss(w))}</p><p class="muted small">${T('Say it in Chinese','Nói bằng tiếng Trung')}</p>`:mode==='hear'?`${sayBtn(`data-wd="${esc(id)}"`)}<p class="muted small">${T('Listen and say the meaning','Nghe rồi nói nghĩa')}</p>`:mode==='gap'?`<div>${zs([s.z[0].split('|').map(x=>x===id?'____':x).join('|'),s.z[1]],{cls:'big',py:0})}</div><p class="muted">${esc(s.en)}</p>`:`<p class="h" lang="zh-CN">${esc(id)}</p>`;
    el.innerHTML=`<div class="stage"><div class="qtop"><span class="small muted">${T(`${q.length} left`,`Còn ${q.length}`)}</span><div class="bar"><i style="width:${Math.min(100,(total-q.length)/total*100)}%"></i></div><button class="link small" type="button" id="qx">${T('Stop','Dừng')}</button></div><div class="card" id="cd">${front}</div><div id="gr"><button class="btn p wide" id="show" type="button" style="margin-top:14px">${T('Show answer','Hiện đáp án')}</button></div></div>`;
    $('#qx',el).onclick=()=>{busyFlag=false;stopAudio();done(n,true)};if(mode==='hear')playWord(id);
    $('#show',el).onclick=()=>{if(!en)playWord(id);$('#cd',el).innerHTML=en?`<p class="m">${esc(w.h.slice(2))}</p><p>${esc(w.vi||'')}</p>${w.x?`<p class="muted">${esc(w.x)}</p>`:''}${sayBtn(`data-en="${esc(w.h.slice(2))}"`)}`:
        `<p class="h" lang="zh-CN">${esc(id)}</p><p class="pyt" style="font-size:20px">${esc(w.p)}</p><p class="m">${esc(w.en)}</p>${hvBox(w)}<div class="row">${sayBtn(`data-wd="${esc(id)}"`)}</div>${c.x?`<div>${zs(c.x.z,{en:c.x.en,vi:c.x.vi,hl:id,py:0})}<p class="muted small">${esc(c.x.en||'')}</p></div>`:s?`<div>${zs(s.z,{en:s.en,vi:s.vi,hl:id,py:0})}<p class="muted small">${esc(s.en)}</p></div>`:''}`;
      const L=[T('Again','Quên'),T('Hard','Khó'),T('Good','Nhớ'),T('Easy','Dễ')];$('#gr',el).innerHTML=`<div class="grades">${L.map((x,g)=>`<button class="btn" type="button" data-g="${g}">${x}<small>${g===0?T('today','hôm nay'):T(nextGap(id,g)+'d',nextGap(id,g)+' ngày')}</small></button>`).join('')}</div>`;
      $$('[data-g]',el).forEach(b=>b.onclick=()=>{const g=+b.dataset.g;grade(id,g);score('v',g>0);q.shift();if(g===0){q.splice(Math.min(q.length,4),0,id);again++}else n++;step()});$$('[data-g]',el)[2].focus({preventScroll:true})};$('#show',el).focus({preventScroll:true})};
  if(!q.length){busyFlag=false;return done(0)}step()}
// ---------- new words ----------
function runNew(el,n,done){busyFlag=true;const got=[];
  const step=()=>{stopAudio();const w=got.length<n&&queue()[0];if(!w){if(!got.length){busyFlag=false;return done(0)}
      const items=[...shuffle(got).map(Qx.mean),...shuffle(got).map(h=>EX.some(e=>e.w===h)?Qx.gap(h):Qx.hear(h))].map(q=>({...q,noSave:1}));
      return runQuiz(el,items,{done:(ok,t,wr)=>{const bad=new Set(wr.map(q=>q.key.split(':')[1]));got.forEach(h=>{const c=cards[h];if(c&&c.b<1){c.b=bad.has(h)?0:1;c.d=tnum()+(bad.has(h)?0:1);c.u=Date.now();save(h)}});done(got.length)}})}
    const s=exShow(w.h);
    el.innerHTML=`<div class="stage"><div class="qtop"><span class="small muted">${got.length+1} / ${n}</span><div class="bar"><i style="width:${got.length/n*100}%"></i></div><button class="link small" type="button" id="qx">${T('Stop','Dừng')}</button></div>
     <div class="card"><p class="h" lang="zh-CN">${esc(w.h)}</p><p class="pyt" style="font-size:20px">${esc(w.p)}</p><p class="m">${esc(w.en)}</p>${hvBox(w)}${sayBtn(`data-wd="${esc(w.h)}"`)}</div>
     <div style="margin-top:18px">${s?sent(s,{hl:w.h}):`<button class="btn" type="button" data-aiex="${esc(w.h)}">${T('Ask Claude for an example','Nhờ Claude cho ví dụ')}</button><div id="aiex"></div>`}</div>
     <div class="row" style="margin-top:20px"><button class="btn p grow" id="ad" type="button">${T('Learn this word','Học từ này')}</button><button class="btn" id="kn" type="button">${T('I know it already','Mình biết rồi')}</button></div></div>`;
    playWord(w.h);$('#qx',el).onclick=()=>{busyFlag=false;stopAudio();done(got.length,true)};
    $('#ad',el).onclick=()=>{addCard(w.h);got.push(w.h);logDay().n++;save();step()};$('#kn',el).onclick=()=>{markKnown(w.h);step()};$('#ad',el).focus({preventScroll:true})};
  step()}
// quick check of HSK 1-2 words
function runQuick(el,n,done){busyFlag=true;const L=quickList();let c=0;const end=()=>{busyFlag=false;done(c)};
  const step=()=>{const w=L[core.qc];if(!w||c>=n)return end();
    el.innerHTML=`<div class="stage"><div class="qtop"><span class="small muted">${c+1} / ${Math.min(n,L.length-core.qc+c)}</span><div class="bar"><i style="width:${c/n*100}%"></i></div><button class="link small" id="qx" type="button">${T('Stop','Dừng')}</button></div><div class="card"><p class="h" lang="zh-CN">${esc(w.h)}</p><div id="qa"></div></div><div class="row" style="margin-top:14px"><button class="btn p grow" id="k1" type="button">${T('I know it','Mình biết')}</button><button class="btn grow" id="k0" type="button">${T('Not sure','Không chắc')}</button></div><p class="small muted" style="margin-top:12px">${T('Know = you can say it and give the meaning. Everything else goes into your cards.','Biết = đọc được và nói được nghĩa. Từ còn lại sẽ vào flashcard.')}</p></div>`;
    $('#qx',el).onclick=end;$('#k1',el).onclick=()=>{core.qc++;c++;if(!cards[w.h])markKnown(w.h);else save();step()};
    $('#k0',el).onclick=()=>{core.qc++;c++;addCard(w.h);save();playWord(w.h);$('#qa',el).innerHTML=`<p class="pyt" style="font-size:20px">${esc(w.p)}</p><p class="m">${esc(w.en)}</p>${viBox(w.vi)}`;$('#k0',el).remove();const k=$('#k1',el);k.textContent=T('Next','Tiếp');k.onclick=step;k.focus()}};step()}
// ---------- word sheet ----------
let sheetBack=null;
function closeSheet(){$('#sheet').hidden=true;$('#sheet').innerHTML='';sheetBack&&sheetBack.focus?.({preventScroll:true})}
function openWord(h,ctx){sheetBack=document.activeElement;let w=word(h);const parts=w?null:seg(h).filter(x=>W.has(x));if(!w&&parts.length===1&&parts[0]===h)return;
  const S=$('#sheet'),c=cards[h];const ex=(EXBY.get(h)||[]).slice(0,3);const chars=[...h].filter(x=>/[\u4e00-\u9fff]/.test(x));
  S.innerHTML=`<div><div class="row sp" style="flex-wrap:nowrap;align-items:flex-start"><div class="wh ${chars.length>2?'long':''}"><div class="grids">${chars.slice(0,4).map(x=>`<span class="grid" lang="zh-CN">${x}</span>`).join('')}</div></div><button class="iconbtn" type="button" id="sx" aria-label="${T('Close','Đóng')}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
   ${w?`<div class="row" style="margin-top:14px;flex-wrap:nowrap">${sayBtn(`data-wd="${esc(h)}"`)}<div><p class="pyt" style="font-size:22px">${esc(w.p)}</p>${w.lv?`<span class="tag">HSK ${w.lv===7?'7–9':w.lv}</span>`:''}</div></div>
     <p style="font-size:19px;font-weight:500;margin-top:10px">${esc(w.en)}</p>${hvBox(w)}
     <div class="row" style="margin-top:14px"><button class="btn p" id="sa" type="button" ${c&&c.b>=0?'disabled':''}>${c&&c.b>=0?T('In your flashcards','Đã có trong flashcard'):T('Add to flashcards','Thêm vào flashcard')}</button>${c?.b===-1?'':`<button class="btn" id="sk" type="button">${T('I know it','Mình biết rồi')}</button>`}<button class="btn" id="sw" type="button">${T('Write it','Tập viết')}</button></div>
     ${ctx&&ctx.z?`<h3 style="margin-top:20px">${T('In this sentence','Trong câu này')}</h3><div>${zs(ctx.z,{en:ctx.en,vi:ctx.vi,hl:h})}</div>`:''}
     ${ex.length?`<h3 style="margin-top:20px">${T('Examples','Ví dụ')}</h3><ul class="ex">${ex.map(s=>`<li>${sent(s,{hl:h})}</li>`).join('')}</ul>`:''}<div style="margin-top:14px"><button class="btn s" type="button" data-aiex="${esc(h)}">${T('More examples from Claude','Thêm ví dụ từ Claude')}</button><div id="aiex"></div></div><button class="link small" type="button" data-report="word:${esc(h)}">${T('Report a mistake','Báo lỗi')}</button>`:
    `<p style="margin-top:14px">${T('This is made of smaller words:','Cụm này gồm các từ:')}</p><ul class="list">${parts.map(x=>`<li><button class="li" type="button" data-w="${esc(x)}"><span class="han" style="font-size:26px">${esc(x)}</span><span><h3 class="pyt">${esc(W.get(x).p)}</h3><span>${esc(gloss(W.get(x)))}</span></span></button></li>`).join('')}</ul>`}</div>`;
  S.hidden=false;$('#sx').onclick=closeSheet;$('#sx').focus({preventScroll:true});
  if(w){$('#sa').onclick=e=>{addCard(h,ctx&&ctx.z?ctx:null);e.currentTarget.disabled=true;e.currentTarget.textContent=T('In your flashcards','Đã có trong flashcard');toast(T('Added to flashcards','Đã thêm vào flashcard'))};
    const k=$('#sk');if(k)k.onclick=()=>{markKnown(h);toast(T('Marked as known','Đã đánh dấu là biết'));closeSheet()};$('#sw').onclick=()=>{closeSheet();location.hash='write-'+[...h].map(x=>x.codePointAt(0).toString(16)).join('-')}}}
document.addEventListener('click',e=>{const t=e.target;
  if(t.id==='sheet')return closeSheet();
  const tk=t.closest('[data-w]');if(tk&&!tk.closest('.opt,.li,.sylb')){const s=tk.closest('.zs');let ctx=null;if(s&&!s.closest('#sheet .ex')){const w=$$('.tk,.blank',s);const a=[],b=[];s.childNodes.forEach(n=>{if(n.nodeType===3)[...n.data].forEach(c=>{a.push(c);b.push('')});else if(n.classList.contains('tk')){const h=n.dataset.w||n.textContent;a.push(h);b.push($('rt',n)?.textContent||W.get(h)?.p||'')}else{a.push(n.textContent.trim()||'__');b.push('')}});ctx={z:[a.join('|'),b.join('|')],en:s.dataset.en,vi:s.dataset.vi}}return openWord(tk.dataset.w,ctx)}
  const b=t.closest('button');if(!b)return;
  if(b.dataset.a)return play(b.dataset.a.split(','),b);if(b.dataset.wd)return playWord(b.dataset.wd,b);if(b.dataset.t)return play({t:b.dataset.t},b);if(b.dataset.en&&b.classList.contains('say'))return play({t:b.dataset.en,l:'en-US'},b);
  if(b.dataset.aiex)return aiExample(b.dataset.aiex,b);if(b.dataset.report!=null)return reportBox(b)});
function reportBox(b){const d=document.createElement('div');d.className='stack';d.style.marginTop='10px';d.innerHTML=`<label class="field"><span>${T('What is wrong?','Sai ở đâu?')}</span><textarea class="in" id="rpt"></textarea></label><button class="btn" type="button">${T('Save report','Lưu báo lỗi')}</button>`;b.replaceWith(d);const ta=$('textarea',d);ta.focus();
  $('button',d).onclick=async()=>{const v=ta.value.trim();if(!v){ta.focus();return}const rec={where:b.dataset.report,text:v,at:new Date().toISOString()};(core.rep??=[]).push(rec);save();if(dbc)try{await dbc.doc('reports/'+Date.now()).set(rec)}catch(e){}d.innerHTML=`<p>${T('Saved. All reports are listed on the Progress page.','Đã lưu. Xem tất cả báo lỗi ở trang Tiến độ.')}</p>`}}
// ---------- Claude inside the page ----------
let sampler;const getSample=async()=>sampler??=(window.claude?await claude.use('sample'):null);
const aiErr=e=>({not_granted:T('Claude is turned off for this page. Allow it in the page permissions to use this.','Trang chưa được phép dùng Claude. Hãy cho phép trong phần quyền của trang.'),rate_limited:T('You have reached a usage limit. Try again later.','Đã tới hạn mức sử dụng. Thử lại sau nhé.')}[e?.code]||T('Claude could not answer. Try again.','Claude chưa trả lời được. Thử lại nhé.'));
async function aiExample(h,b){const box=b.nextElementSibling;b.disabled=true;box.innerHTML=`<p class="muted small">${T('Writing…','Đang viết…')}</p>`;
  try{const s=await getSample();if(!s)throw{code:'not_granted'};const w=word(h);const r=await s.json(`Write 3 short, natural Mandarin sentences (max 14 characters each, simplified, HSK 3-4 vocabulary, office or logistics setting when it fits) that use the word "${h}" (${w?.en||''}). Return only JSON: [{"zh":"...","en":"natural English","vi":"natural Vietnamese"}]`,{modelTier:'default'});
    box.innerHTML='<ul class="ex">'+[].concat(r).slice(0,3).map(x=>{const z=segZ(String(x.zh||''));return`<li>${sent({z,en:x.en,vi:x.vi},{hl:h})}</li>`}).join('')+`</ul><p class="muted small">${T('Written by Claude just now, not checked by a teacher.','Claude vừa viết, chưa có giáo viên kiểm tra.')}</p>`}
  catch(e){box.innerHTML=`<p class="small">${esc(aiErr(e))}</p>`;b.disabled=false}}
