// Compares a recording with the model clip: lines them up in time, then compares how the pitch moves on each syllable.
// Everything runs in the browser. Input: mono samples at 16 kHz.
const VX=(()=>{
  const SR=16000,HOP=160,WIN=640,NF=512,MEL=24,NC=12;
  const mel=f=>1127*Math.log(1+f/700),inv=m=>700*(Math.exp(m/1127)-1);
  const FB=(()=>{const lo=mel(80),hi=mel(7000),p=Array.from({length:MEL+2},(_,i)=>inv(lo+(hi-lo)*i/(MEL+1))*NF/SR);return Array.from({length:MEL},(_,m)=>{const w=[];for(let k=0;k<=NF/2;k++){const v=Math.min((k-p[m])/(p[m+1]-p[m]),(p[m+2]-k)/(p[m+2]-p[m+1]));if(v>0)w.push([k,v])}return w})})();
  const HAN=Float32Array.from({length:NF},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(NF-1)));
  function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
    for(let l=2;l<=n;l<<=1){const a=-2*Math.PI/l,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=l){let r=1,q=0;for(let k=0;k<l/2;k++){const u=i+k,v=u+l/2,x=re[v]*r-im[v]*q,y=re[v]*q+im[v]*r;re[v]=re[u]-x;im[v]=im[u]-y;re[u]+=x;im[u]+=y;const t=r*wr-q*wi;q=r*wi+q*wr;r=t}}}}
  // cut silence at both ends
  function trim(x){const n=Math.floor(x.length/HOP),e=[];for(let i=0;i<n;i++){let s=0;for(let k=i*HOP;k<(i+1)*HOP;k++)s+=x[k]*x[k];e.push(Math.sqrt(s/HOP))}const pk=[...e].sort((a,b)=>b-a)[Math.floor(n*.05)]||0,th=Math.max(pk*.06,.0015);let a=0,b=n-1;const on=i=>e[i]>th&&e[i+1]>th&&e[i+2]>th;while(a<n-3&&!on(a))a++;while(b>a+3&&!(e[b]>th&&e[b-1]>th&&e[b-2]>th))b--;return{x:x.subarray(Math.max(0,a-3)*HOP,Math.min(n,b+4)*HOP),loud:pk}}
  function feats(x){const n=Math.max(1,Math.floor((x.length-WIN)/HOP)+1),C=[],E=new Float32Array(n);for(let i=0;i<n;i++){const re=new Float32Array(NF),im=new Float32Array(NF),o=i*HOP+(WIN-NF)/2;let e=0,pv=x[o-1]||0;for(let k=0;k<NF;k++){const v=x[o+k]||0;e+=v*v;re[k]=(v-.95*pv)*HAN[k];pv=v}E[i]=Math.log(e/NF+1e-8);fft(re,im);
      const m=FB.map(w=>{let s=0;for(const[k,v]of w)s+=v*(re[k]*re[k]+im[k]*im[k]);return Math.log(s+1e-7)});C.push(Float32Array.from({length:NC},(_,c)=>{let s=0;for(let j=0;j<MEL;j++)s+=m[j]*Math.cos(Math.PI*(c+1)*(j+.5)/MEL);return s}))}
    for(let c=0;c<NC;c++){let a=0,b=0;for(const v of C)a+=v[c];a/=n;for(const v of C)b+=(v[c]-a)**2;b=Math.sqrt(b/n)||1;for(const v of C)v[c]=(v[c]-a)/b}return{C,E}}
  // pitch per frame in semitones, NaN where there is no voice
  function pitch(x,lo=70,hi=420){const n=Math.max(1,Math.floor((x.length-WIN)/HOP)+1),mn=Math.floor(SR/hi),mx=Math.ceil(SR/lo),F=new Float32Array(n).fill(NaN),cand=[];let pk=0;const en=[];for(let i=0;i<n;i++){let e=0;for(let k=0;k<WIN;k++)e+=x[i*HOP+k]**2;en.push(e);if(e>pk)pk=e}
    for(let i=0;i<n;i++){cand.push([]);if(en[i]<pk*.002)continue;const o=i*HOP,L=WIN-0;const r=new Float32Array(mx+2);for(let t=mn-1;t<=mx+1;t++){let s=0,a=0,b=0;for(let k=0;k<L-mx-1+160&&o+k+t<x.length;k++){const u=x[o+k],v=x[o+k+t];s+=u*v;a+=u*u;b+=v*v}r[t]=s/Math.sqrt(a*b+1e-12)}
      const c=[];for(let t=mn;t<=mx;t++)if(r[t]>.45&&r[t]>=r[t-1]&&r[t]>r[t+1]){const d=(r[t-1]-r[t+1])/(2*(r[t-1]-2*r[t]+r[t+1])||1);c.push([12*Math.log2(SR/(t+d)/100),r[t]-.0004*t])}c.sort((a,b)=>b[1]-a[1]);cand[i]=c.slice(0,6)}
    // best smooth path through the candidates
    let P=[],bk=[];for(let i=0;i<n;i++){const c=[...cand[i],null],q=c.map((v,j)=>{let best=1e9,b=0;const pr=i?P:[0];for(let k=0;k<pr.length;k++){const u=i?[...cand[i-1],null][k]:null;const tr=!i?0:u&&v?Math.min(1.2,.09*Math.abs(u[0]-v[0])):u||v?.25:0;if(pr[k]+tr<best){best=pr[k]+tr;b=k}}bk[i]??=[];bk[i][j]=b;return best+(v?1-v[1]:.5)});P=q}
    let j=P.indexOf(Math.min(...P));for(let i=n-1;i>=0;i--){const v=cand[i][j];if(v)F[i]=v[0];j=bk[i][j]}
    // drop very short voiced pieces
    for(let i=0;i<n;){if(isNaN(F[i])){i++;continue}let k=i;while(k<n&&!isNaN(F[k]))k++;if(k-i<4)for(let q=i;q<k;q++)F[q]=NaN;i=k}return F}
  const med=a=>{a=[...a].filter(v=>!isNaN(v)).sort((x,y)=>x-y);return a.length?a[a.length>>1]:NaN};
  function dtw(A,B){const n=A.length,m=B.length,D=new Float32Array((n+1)*(m+1)).fill(1e9),W=m+1;D[0]=0;const c=(a,b)=>{let s=0;for(let k=0;k<NC;k++)s+=(a[k]-b[k])**2;return Math.sqrt(s)};for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){const d=c(A[i-1],B[j-1]);D[i*W+j]=d+Math.min(D[(i-1)*W+j-1]+d*.0,D[(i-1)*W+j]+.35,D[i*W+j-1]+.35)}
    const path=[];let i=n,j=m;while(i>0&&j>0){path.push([i-1,j-1]);const a=D[(i-1)*W+j-1],b=D[(i-1)*W+j]+.35,d=D[i*W+j-1]+.35;if(a<=b&&a<=d){i--;j--}else if(b<=d)i--;else j--}return{path:path.reverse(),cost:D[n*W+m]/(n+m)}}
  // rough syllable borders in the model: even spacing moved to the nearest dip in loudness or change in sound
  function borders(E,C,N,pauses){const n=E.length;const mx=Math.max(...E),v=[];for(let i=0;i<n;i++)if(E[i]>mx-6.5)v.push(i);const at=k=>v[Math.min(v.length-1,Math.round(k/N*v.length))];const out=[v[0]];const r=Math.max(3,Math.round(v.length/N*.33));for(let s=1;s<N;s++){const c=at(s);let b=c,bs=-1e9;for(let i=Math.max(out[s-1]+5,c-r);i<=Math.min(n-3,c+r);i++){let ch=0;const a=C[Math.max(0,i-3)],d=C[Math.min(n-1,i+3)];for(let k=0;k<NC;k++)ch+=(a[k]-d[k])**2;const sc=(mx-E[i])*.6+Math.sqrt(ch)*.5-Math.abs(i-c)/r*1.2;if(sc>bs){bs=sc;b=i}}out.push(b)}out.push(v[v.length-1]+1);return out}
  // me and model are sample arrays, N is the number of characters
  function compare(me,mo,N){const A=trim(me),B=trim(mo);if(A.loud<.004||A.x.length<SR*.12*Math.min(N,4)||A.x.length<SR*.2)return{err:'quiet'};const fa=feats(A.x),fb=feats(B.x),pa=pitch(A.x),pb=pitch(B.x);const{path,cost}=dtw(fa.C,fb.C);
    const ma=med(pa),mb=med(pb);if(isNaN(ma)||isNaN(mb))return{err:'quiet'};const bd=borders(fb.E,fb.C,N);const map=Array.from({length:pb.length},()=>[]);for(const[i,j]of path)if(!isNaN(pa[i]))map[j].push(pa[i]-ma);const you=map.map(v=>v.length?v.reduce((a,b)=>a+b)/v.length:NaN),mod=Array.from(pb,v=>v-mb);
    const syl=[];for(let s=0;s<N;s++){const X=[],Y=[];for(let j=bd[s];j<bd[s+1];j++)if(!isNaN(you[j])&&!isNaN(mod[j])){X.push(you[j]);Y.push(mod[j])}if(X.length<4){syl.push(null);continue}const ax=X.reduce((a,b)=>a+b)/X.length,ay=Y.reduce((a,b)=>a+b)/Y.length;const sl=Z=>{const n=Z.length,mt=(n-1)/2;let a=0,b=0;const mz=Z.reduce((q,w)=>q+w)/n;Z.forEach((z,t)=>{a+=(t-mt)*(z-mz);b+=(t-mt)**2});return a/b*(n-1)};let sh=0;X.forEach((x,k)=>sh+=((x-ax)-(Y[k]-ay))**2);sh=Math.sqrt(sh/X.length);syl.push({lev:ax-ay,sl:sl(X)-sl(Y),sh,n:X.length})}
    // speakers drift down at different rates: remove a straight trend from the level differences
    const L=syl.map((s,i)=>s?[i,s.lev]:null).filter(Boolean);if(L.length>3){const mx=L.reduce((a,v)=>a+v[0],0)/L.length,my=med(L.map(v=>v[1]));let a=0,b=0;for(const[x,y]of L){a+=(x-mx)*(y-my);b+=(x-mx)**2}const g=Math.max(-.6,Math.min(.6,a/b));for(const[i]of L)syl[i].lev-=my+g*(i-mx)}else for(const[i]of L)syl[i].lev-=med(L.map(v=>v[1]));
    let X=[],Y=[];you.forEach((v,j)=>{if(!isNaN(v)&&!isNaN(mod[j])){X.push(v);Y.push(mod[j])}});const ax=X.reduce((a,b)=>a+b,0)/X.length,ay=Y.reduce((a,b)=>a+b,0)/Y.length;let xy=0,xx=0,yy=0;X.forEach((x,k)=>{xy+=(x-ax)*(Y[k]-ay);xx+=(x-ax)**2;yy+=(Y[k]-ay)**2});const r=xy/Math.sqrt(xx*yy+1e-9);
    return{r,cost,syl,you,mod,bd,ratio:A.x.length/B.x.length,range:Math.sqrt(xx/X.length)}}
  return{compare,trim,pitch,SR}})();
if(typeof module!=='undefined')module.exports=VX;
