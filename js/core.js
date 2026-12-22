// Constants, small helpers and the maze generator.
const $=id=>document.getElementById(id);
const DX=[0,1,0,-1],DY=[-1,0,1,0],OPP=[2,3,0,1];
const B=2,CEIL=3.6,EYE=1.6,WAIST=1.0,RAD=0.4,AIR=CEIL-0.25;
const LOWC=2.75,WL=[0,CEIL*1/5,CEIL*2/5,CEIL*3/5,LOWC,CEIL*4/5,CEIL];   // low passages: ceiling height, and wall levels that line up with it
let LOW=new Uint8Array(1);   // per cell: 0 normal, 1 low section along x, 2 low section along z
function ceilingAt(x,z){if(!M)return CEIL;const c=cellAt(x,z);if(c<0||!LOW[c])return CEIL;const cx=((c%M.N)+.5)*6,cz=((c/M.N|0)+.5)*6;return Math.abs(LOW[c]===1?x-cx:z-cz)<1?LOWC:CEIL}
const CHALK='#ebe6d8',HOT='#ff7b2e',SEA='#7fd3c6';
const pc=m=>(m&1)+(m>>1&1)+(m>>2&1)+(m>>3&1);
const typeOf=m=>{const p=pc(m);return p===1?0:p===2?((m===5||m===10)?1:2):p===3?3:4};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const fmt=t=>{t=Math.max(0,Math.floor(t));return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hashStr(s){let h=2166136261;for(const ch of String(s))h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0}
function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const WORDS=['cove','grotto','brine','sump','kelp','shoal','rill','cairn','gully','wrack','fathom','skerry'];
const newSeed=()=>WORDS[Math.floor(Math.random()*WORDS.length)]+'-'+(100+Math.floor(Math.random()*900));

const PRESETS=[{braid:.95,wind:.9,minLoop:6,rooms:.06},{braid:.78,wind:.75,minLoop:8,rooms:.07},{braid:.55,wind:.55,minLoop:10,rooms:.08}];

const gridN=cfg=>cfg.form?Math.round(cfg.N*2.1):cfg.N;
const mazeFor=(cfg,cx)=>genMaze(gridN(cfg),cx==null?cfg.cx:cx,cfg.seed,cfg.form?1:0);
function genMaze(N,cx,seed,form){
  const r=rng(hashStr(seed+'|'+N+'|'+cx+(form?'|wild':''))),P=PRESETS[cx],mask=new Uint8Array(N*N),foot=new Uint8Array(N*N);
  const inG=(c,d)=>{const x=c%N+DX[d],y=(c/N|0)+DY[d];return(x<0||y<0||x>=N||y>=N)?-1:y*N+x};
  const nb=(c,d)=>{const n=inG(c,d);return n>=0&&foot[n]?n:-1};
  const o1=r()*200,o2=r()*200,o3=r()*200,o4=r()*200;
  if(!form)foot.fill(1);
  else{const target=Math.round(N*N*.5),m=(N-1)/2,fr=new Map();
    const pri=c=>{const x=c%N,y=c/N|0;return fbm(x*.17+o1,0,y*.17+o2,77)-Math.hypot(x-m,y-m)/N*.8+r()*.22};
    const grow=c=>{foot[c]=1;for(let d=0;d<4;d++){const n=inG(c,d);if(n<0||foot[n]||fr.has(n))continue;const x=n%N,y=n/N|0;if(x&&y&&x<N-1&&y<N-1)fr.set(n,pri(n))}};
    grow(Math.round(m)*N+Math.round(m));let cnt=1;
    while(cnt<target&&fr.size){let best=-1,bv=-1e9;for(const [c,v] of fr)if(v>bv){bv=v;best=c}fr.delete(best);grow(best);cnt++}}
  const cells=[];for(let c=0;c<N*N;c++)if(foot[c])cells.push(c);
  const zone=(c,o)=>form?fbm((c%N)*.22+o,0,(c/N|0)*.22,91)-.5:0;
  const windOf=c=>clamp(P.wind+zone(c,o3)*1.3,.3,.97),braidOf=c=>clamp(P.braid+zone(c,o4)*1.1,.25,1);
  const link=(c,d)=>{mask[c]|=1<<d;mask[nb(c,d)]|=1<<OPP[d]};
  const vis=new Uint8Array(N*N),s0=cells[Math.floor(r()*cells.length)],act=[s0];vis[s0]=1;
  while(act.length){const i=r()<windOf(act[act.length-1])?act.length-1:Math.floor(r()*act.length),c=act[i],o=[];
    for(let d=0;d<4;d++){const n=nb(c,d);if(n>=0&&!vis[n])o.push(d)}
    if(!o.length){act.splice(i,1);continue}
    const d=o[Math.floor(r()*o.length)],n=nb(c,d);link(c,d);vis[n]=1;act.push(n)}
  const bfs=s=>{const D=new Int16Array(N*N).fill(-1),q=[s];D[s]=0;for(let h=0;h<q.length;h++){const c=q[h];for(let d=0;d<4;d++)if(mask[c]>>d&1){const n=nb(c,d);if(D[n]<0){D[n]=D[c]+1;q.push(n)}}}return D};
  const de=cells.filter(c=>pc(mask[c])===1);
  shuffle(de,r);
  const minLoop=Math.min(P.minLoop,N);
  for(const c of de){if(pc(mask[c])!==1||r()>=braidOf(c))continue;const D=bfs(c);let best=null;
    for(let d=0;d<4;d++){if(mask[c]>>d&1)continue;const n=nb(c,d);if(n<0)continue;const len=D[n]+1;if(len<minLoop)continue;
      const sc=(pc(mask[n])===1?1000:0)+len;if(!best||sc>best.sc)best={d,sc}}
    if(best)link(c,best.d)}
  const far=D=>{let b=0;for(let i=1;i<D.length;i++)if(D[i]>D[b])b=i;return b};
  const inner=c=>{let k=0;for(let d=0;d<4;d++)if(nb(c,d)>=0)k++;return k};
  let start,Df,finish,mouth=0;
  const clearOut=(c,d,K)=>{const x=c%N,y=c/N|0,lx=-DY[d],ly=DX[d];for(let k=1;k<=K;k++)for(let s=-1;s<=1;s++){const xx=x+DX[d]*k+lx*s,yy=y+DY[d]*k+ly*s;if(xx>=0&&yy>=0&&xx<N&&yy<N&&foot[yy*N+xx])return false}return true};
  const mouths=K=>{const o=[];for(const c of cells)for(let d=0;d<4;d++)if(!(mask[c]>>d&1)&&clearOut(c,d,K))o.push([c,d]);return o};
  let mc=mouths(3);if(!mc.length)mc=mouths(2);if(!mc.length)mc=mouths(1);
  if(!form){const Dr=bfs(cells[Math.floor(r()*cells.length)]);let best=mc[0];for(const m of mc)if(Dr[m[0]]>Dr[best[0]])best=m;[start,mouth]=best;Df=bfs(start);finish=far(Df)}
  else{[start,mouth]=mc[Math.floor(r()*mc.length)];
    Df=bfs(start);let dm=0;for(const c of cells)dm=Math.max(dm,Df[c]);
    const cand=cells.filter(c=>c!==start&&Df[c]>=dm*.55&&Df[c]<=dm*.85),wt=cand.map(c=>[.3,.5,1,2.2,5][inner(c)]);
    let tot=wt.reduce((a,b)=>a+b,0),pick=r()*tot;finish=cand.length?cand[cand.length-1]:far(Df);
    for(let i=0;i<cand.length;i++){pick-=wt[i];if(pick<=0){finish=cand[i];break}}}
  const room=new Uint8Array(N*N);room[finish]=1;
  const K=Math.max(1,Math.round(cells.length*P.rooms));let k=0;
  const cand=shuffle(cells.filter(c=>c!==start&&c!==finish),r).map(c=>({c,s:(pc(mask[c])===1?2:pc(mask[c])>=3?1:0)+r()})).sort((a,b)=>b.s-a.s);
  for(const {c} of cand){if(k>=K)break;let ok=true;for(let d=0;d<4;d++){const n=inG(c,d);if(n>=0&&room[n])ok=false}
    if(ok){room[c]=1;k++}}
  return {N,mask,room,start,finish,pathLen:Df[finish],foot,cells:cells.length,mouth};
}

