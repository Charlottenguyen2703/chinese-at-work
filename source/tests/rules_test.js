const fs=require('fs'),vm=require('vm');const src=fs.readFileSync(__dirname+'/../../check.js','utf8').replace("const SOLO=!!window.CAW_SOLO;",'');
const ctx={window:{},console,require};vm.createContext(ctx);vm.runInContext(src.split('// ---------- speaking')[0]+';this.scan=scan;this.RULES=RULES',ctx);
const D=__dirname+'/../../data/';const J=n=>JSON.parse(fs.readFileSync(D+n+'.json','utf8'));const S=[];const add=z=>{if(Array.isArray(z)&&typeof z[0]==='string'&&/[\u4e00-\u9fff]/.test(z[0]))S.push(z[0].replace(/\|/g,''))};
const walk=o=>{if(!o||typeof o!=='object')return;if(Array.isArray(o)&&o.length===2&&typeof o[0]==='string'&&typeof o[1]==='string'&&o[0].includes('|')){add(o);return}for(const k in o)walk(o[k])};
for(const f of ['ex','ex2','ex4','ex5','ex6','ex7','ph7','work','read','prompts','drill'])walk(J(f));
const U=[...new Set(S)].filter(s=>!/_/.test(s));console.log('sentences',U.length);const cnt={};let bad=0;
for(const s of U){const r=ctx.scan(s);if(r.length)bad++;for(const x of r){(cnt[x.en]??=[]).push(x.at+' :: '+s.slice(0,40))}}
console.log('flagged',bad,(bad/U.length*100).toFixed(2)+'%');for(const k in cnt)console.log(cnt[k].length,k,'\n   ',cnt[k].slice(0,7).join('\n    '));
const W=`我明天见面客户。|他常常帮忙我。|我打电话他了。|我生气他。|他结婚一个老师。|我毕业外贸大学。|我有二个朋友。|我不有时间。|他非常很高兴。|今天是很冷。|她比我很高。|这个一点贵。|我有三个朋友们。|我工作在工厂。|我们吃饭一起。|也我喜欢咖啡。|我去公司明天。|昨天我没去上班了。|我每天喝了咖啡。|他跑的很快。|我认真的学习。|我不知道他。|我感兴趣中文。|我有三客户。|虽然很贵，我买了。|我去super market。|这個很好。|我很忙,不去。|周末我想看电影一起。|我见面我的朋友在咖啡店。|我们公司是很大。|我要买二本书。`.split('|');
let hit=0;for(const s of W){const r=ctx.scan(s);if(r.length)hit++;else console.log('MISSED',s)}console.log('wrong sentences caught',hit,'of',W.length);
