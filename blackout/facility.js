// The facility: laying out winding corridors, rooms and doors from a seed, the light that fills it, and buildWorld(), which turns a layout into 3D.
// Everything sits on a 1 m grid. A cell is solid or open; props fill whole cells, so walking, seeing and finding a way all read the same grid.
WORDS.splice(0,WORDS.length,'annex','sector','helix','amber','talon','relay','bunker','quarry','fern','cobalt','vault','sable');   // crew codes and seeds

// ================= tuning =================
const FH=4,DH=2.55;                     // ceiling height, door height (m)
const FCFG={
  sizes:{1:8,2:11,3:13},                // how many maze squares across (about half of them get used)
  maze:1,                               // which of Tidewater's maze styles: 0 calm, 1 twisting, 2 labyrinth
  cell:[7,10],                          // how wide a square is, wall to wall (m)
  rooms:.36,longRoom:.4,hugeRoom:.07,   // share of squares that are rooms, and how often a room takes up two or four of them
  big:100,                              // a room larger than this is furnished as a big hall (m²)
  roomDoor:.5,                          // door straight through to the next room, where the maze has none
  hallDoors:.26,narrow:.35,straight:.3, // how often a corridor has a door across it, is only 2 m wide, or runs on without a jog
  pocket:.75,pocketRoom:.5,pocketHall:.4,// how often a leftover pocket becomes a small room, opens into the next room, and gets extra doors to corridors
  startOpen:.12,                        // doors that were left open
  windowEvery:8,                        // roughly one high window per this many metres of wall
};
const DOOR={speed:2.6,reach:1.9,noise:4};   // how fast a door slides (1 = fully open per second), how close you must be, how far raptors hear it (m)
const GATE={openTime:11,noise:0,call:34};   // seconds the gate takes to grind open, and how far away raptors hear it start
const POWER={hold:3,call:30,wave:16};       // seconds to hold the breaker, how far raptors hear the generators start, how fast the lights spread (m/s)

// ================= layout =================
const RT={   // room kinds: n is the sign, w how often, min the smallest floor (m²)
  lab:{n:'LAB',w:3,min:0},kitchen:{n:'KITCHEN',w:1.6,min:48,max:2},storage:{n:'STORAGE',w:2,min:0},lockers:{n:'LOCKERS',w:2,min:0},office:{n:'OFFICE',w:2,min:0},
  hatchery:{n:'HATCHERY',w:1.3,min:36,max:2},servers:{n:'SERVERS',w:1.2,min:24,max:2},holding:{n:'HOLDING',w:1.4,min:36,max:2},
  power:{n:'POWER',w:0,min:0},start:{n:'BREAK ROOM',w:0,min:0}};
// The plan starts as one of Tidewater's wild mazes (genMaze in js/core.js): a ragged outline with winding, looping ways through it.
// Each maze square becomes a stretch of crooked corridor or part of a room, rows and columns get uneven widths so nothing lines up,
// and the leftover pockets between corridors become small rooms that open onto whatever is next to them.
function genFacility(size,seed){for(let k=0;;k++){const F=planFacility(size,seed,k);if(F)return F}}
function planFacility(size,seed,salt){
  const r=rng(hashStr('blackout|'+seed+'|'+size+'|'+salt)),PAD=10,ri=(a,b)=>a+Math.floor(r()*(b-a+1)),mz=genMaze(FCFG.sizes[size]||FCFG.sizes[2],FCFG.maze,'blackout|'+seed+'|'+salt,1),N=mz.N,cells=[];
  let i0=N,i1=0,j0=N,j1=0;for(let c=0;c<N*N;c++)if(mz.foot[c]){cells.push(c);i0=Math.min(i0,c%N);i1=Math.max(i1,c%N);j0=Math.min(j0,c/N|0);j1=Math.max(j1,c/N|0)}
  // the lines between maze squares: walls stand on them. Square (i,j) is everything between lines i and i+1, j and j+1
  const lines=(a,b)=>{const at=[];at[a]=PAD;for(let i=a;i<=b;i++)at[i+1]=at[i]+ri(...FCFG.cell);return at},X=lines(i0,i1),Z=lines(j0,j1),W=X[i1+1]+PAD+1,D=Z[j1+1]+PAD+1;
  const open=new Uint8Array(W*D),reg=new Int16Array(W*D).fill(-1),cov=new Uint8Array(W*D),dcell=new Int16Array(W*D).fill(-1),regs=[],doors=[],id=(x,z)=>z*W+x;
  const carve=(x,z,w,d,k,o)=>{const R=Object.assign({i:regs.length,k,x,z,w,d,doors:[],links:[]},o);regs.push(R);for(let j=0;j<d;j++)for(let i=0;i<w;i++){open[id(x+i,z+j)]=1;reg[id(x+i,z+j)]=R.i}return R};
  // a doorway: cells across the opening, which way it runs, and the two regions it joins
  const addDoor=(x,z,w,ax,a,b)=>{const d={i:doors.length,x,z,w,ax,a,b,cx:ax?x+.5:x+w/2,cz:ax?z+w/2:z+.5,open:false,k:0};   // ax 0: the opening runs along x (you walk through along z); 1: along z
    for(let i=0;i<w;i++){const c=ax?id(x,z+i):id(x+i,z);open[c]=1;dcell[c]=d.i;reg[c]=-2}doors.push(d);regs[a].doors.push(d.i);regs[b].doors.push(d.i);return d};
  const step=(c,d)=>{const x=c%N+DX[d],y=(c/N|0)+DY[d];return x<0||y<0||x>=N||y>=N||!mz.foot[y*N+x]?-1:y*N+x};

  // the exit: a loading bay against an outside wall, with 7 clear metres beyond it
  const spots=[];for(const c of cells)for(let d=0;d<4;d++){if(step(c,d)>=0)continue;const i=c%N,j=c/N|0,al=d===0||d===2,lo=al?X[i]:Z[j],hi=al?X[i+1]:Z[j+1];if(hi-lo<8)continue;
    const e=d===0?Z[j]:d===2?Z[j+1]:d===3?X[i]:X[i+1],s=d===0||d===3?-1:1,m=lo+1+((hi-lo-1-4)>>1),foot=(u,v)=>{const x=al?u:v,z=al?v:u;for(const q of cells)if(x>=X[q%N]&&x<=X[q%N+1]&&z>=Z[q/N|0]&&z<=Z[(q/N|0)+1])return true;return false};
    let ok=true;for(let k=1;k<=9&&ok;k++)for(let u=m-1;u<=m+4;u++)if(foot(u,e+s*k))ok=false;if(!ok)continue;
    let sky=3;while(sky<13&&!foot(m+2+sky,e+s*7)&&!foot(m+1-sky,e+s*7)&&!foot(m+2+sky,e+s*8)&&!foot(m+1-sky,e+s*8))sky++;spots.push({c,d,al,e,m,sky})}   // sky: how far the night sky can stretch before it would cut into another corridor
  if(!spots.length)return null;const gs=spots[Math.floor(r()*spots.length)];

  // rooms take over one, two or four squares. Dead ends go first, then anywhere; the rest stays corridor
  const own=new Int16Array(N*N).fill(-1),RM=[],want=Math.round(cells.length*FCFG.rooms);let got=0;
  for(const {c} of shuffle(cells.slice(),r).map(c=>({c,s:(pc(mz.mask[c])===1?1:0)+r()})).sort((a,b)=>b.s-a.s)){if(got>=want)break;
    const free=q=>q>=0&&mz.foot[q]&&own[q]<0&&q!==gs.c,i=c%N,j=c/N|0,at=(a,b)=>a<0||b<0||a>=N||b>=N?-1:b*N+a,u=r(),sx=r()<.5?-1:1,sz=r()<.5?-1:1;if(!free(c))continue;
    let L=[c];const quad=[c,at(i+sx,j),at(i,j+sz),at(i+sx,j+sz)],pair=[[c,at(i+sx,j)],[c,at(i,j+sz)]].filter(p=>p.every(free));
    if(u<FCFG.hugeRoom&&quad.every(free))L=quad;else if(u<FCFG.hugeRoom+FCFG.longRoom&&pair.length)L=pair[Math.floor(r()*pair.length)];
    for(const q of L)own[q]=RM.length;got+=L.length;const is=L.map(q=>q%N),js=L.map(q=>q/N|0);RM.push({a:Math.min(...is),b:Math.max(...is),c:Math.min(...js),d:Math.max(...js),flush:[0,0,0,0]})}
  // ways between neighbouring squares: the maze's own, plus a door through to the next room now and then
  const ways=[];for(const c of cells)for(const d of[1,2]){const n=step(c,d);if(n<0||own[c]>=0&&own[c]===own[n])continue;if(!(mz.mask[c]>>d&1)&&!(own[c]>=0&&own[n]>=0&&r()<FCFG.roomDoor))continue;
    ways.push({c,n,d});if(own[c]>=0)RM[own[c]].flush[d]=1;if(own[n]>=0)RM[own[n]].flush[OPP[d]]=1}
  // a room reaches the wall line where something joins it, and stops short of it elsewhere
  for(const R of RM){const x0=X[R.a]+1,x1=X[R.b+1]-1,z0=Z[R.c]+1,z1=Z[R.d+1]-1,gx=Math.min(2,(x1-x0+1-5)>>1),gz=Math.min(2,(z1-z0+1-5)>>1),f=R.flush,l=f[3]?0:ri(0,gx),t=f[0]?0:ri(0,gz),w=x1-x0+1-l-(f[1]?0:ri(0,gx)),d=z1-z0+1-t-(f[2]?0:ri(0,gz));
    R.R=carve(x0+l,z0+t,w,d,'room',{big:w*d>FCFG.big?1:0})}
  // corridors: every other square gets a hub somewhere inside it, and each way crosses the wall line at its own spot, so the runs between jog about
  const hall=new Uint8Array(W*D),hub={},box=(c)=>[X[c%N]+1,Z[c/N|0]+1,X[c%N+1]-1,Z[(c/N|0)+1]-1];
  const dig=(c,x0,z0,x1,z1)=>{const b=box(c);for(let z=Math.max(b[1],Math.min(z0,z1));z<=Math.min(b[3],Math.max(z0,z1));z++)for(let x=Math.max(b[0],Math.min(x0,x1));x<=Math.min(b[2],Math.max(x0,x1));x++){open[id(x,z)]=1;hall[id(x,z)]=1}};
  for(const c of cells)if(own[c]<0){const b=box(c);hub[c]=[ri(b[0],b[2]-2),ri(b[1],b[3]-2)];dig(c,hub[c][0],hub[c][1],hub[c][0]+2,hub[c][1]+2)}
  // from square c's hub to the spot [t, t+w) on its side d
  const run=(c,d,t,w)=>{const b=box(c),h=hub[c],al=d===1||d===3,e=d===1?b[2]:d===3?b[0]:d===2?b[3]:b[1],s=d===1||d===2?1:-1,ha=al?h[0]:h[1],hl=al?h[1]:h[0],put=(a0,l0,a1,l1)=>al?dig(c,a0,l0,a1,l1):dig(c,l0,a0,l1,a1);
    const from=s>0?ha:ha+2,lim=e-s*(w+1),j=(lim-from)*s>0?from+s*ri(0,(lim-from)*s):from,far=s>0?Math.min(j,lim):Math.max(j,lim);   // j: where it turns, always leaving the last two metres straight
    put(from,hl,j+s*(w-1),hl+w-1);put(far,Math.min(hl,t),far+s*(w-1),Math.max(hl,t)+w-1);put(far,t,e,t+w-1)};
  const later=[];for(const {c,n,d} of ways){const al=d===1,L=al?X[c%N+1]:Z[(c/N|0)+1],lo=(al?Z[c/N|0]:X[c%N])+1,hi=(al?Z[(c/N|0)+1]:X[c%N+1])-1,A=own[c],Bm=own[n],side=al?1:0;
    if(A>=0||Bm>=0){let a=lo,b=hi;for(const q of[A,Bm])if(q>=0){const R=RM[q].R;a=Math.max(a,al?R.z:R.x);b=Math.min(b,(al?R.z+R.d:R.x+R.w)-1)}const t=ri(a,b-1);
      if(A<0)run(c,d,t,2);if(Bm<0)run(n,OPP[d],t,2);later.push({L,t,w:2,side,A,Bm});continue}
    const w=r()<FCFG.narrow?2:3,h=al?hub[c][1]:hub[c][0],t=r()<FCFG.straight?clamp(h,lo,hi-w+1):ri(lo,hi-w+1);run(c,d,t,w);run(n,OPP[d],t,w);
    if(r()<FCFG.hallDoors)later.push({L,t,w,side,A,Bm});else for(let q=0;q<w;q++){const k=al?id(L,t+q):id(t+q,L);open[k]=1;hall[k]=1}}
  // the loading bay
  {const {c,d,al,e}=gs,b=box(c),s=d===0||d===3?1:-1,h=hub[c];if(al){dig(c,b[0],e+s,b[2],e+s*4);dig(c,h[0],h[1],h[0]+2,e+s*4)}else{dig(c,e+s,b[1],e+s*4,b[3]);dig(c,h[0],h[1],e+s*4,h[1]+2)}}
  // corridor floor is cut into rectangles, biggest first, so furniture and the walls' windows know what they belong to
  const cut=new Set();for(const o of later)for(let q=0;q<o.w;q++)cut.add(o.side?id(o.L,o.t+q):id(o.t+q,o.L));
  for(let up=new Int16Array(W);;){let best=0,bx=0,bz=0,bw=0,bd=0;up.fill(0);
    for(let z=0;z<D;z++)for(let x=0;x<W;x++)up[x]=hall[id(x,z)]&&reg[id(x,z)]<0?up[x]+1:0,x===W-1&&(()=>{for(let a=0;a<W;a++){let h=up[a];for(let b=a;b<W&&up[b];b++){h=Math.min(h,up[b]);const s=h*(b-a+1);if(s>best){best=s;bx=a;bw=b-a+1;bd=h;bz=z-h+1}}}})();
    if(!best)break;carve(bx,bz,bw,bd,'hall',{seg:Math.min(bw,bd)>1&&Math.max(bw,bd)>4?1:0})}
  for(const o of later)o.side?addDoor(o.L,o.t,o.w,1,reg[id(o.L-1,o.t)],reg[id(o.L+1,o.t)]):addDoor(o.t,o.L,o.w,0,reg[id(o.t,o.L-1)],reg[id(o.t,o.L+1)]);
  for(let z=1;z<D-1;z++)for(let x=1;x<W-1;x++){const a=reg[id(x,z)];if(a>=0)for(const b of[reg[id(x+1,z)],reg[id(x,z+1)]])if(b>=0&&b!==a&&!regs[a].links.includes(b)){regs[a].links.push(b);regs[b].links.push(a)}}
  // the gate itself: 4 m wide, in the bay's outside wall
  const F={size,seed,W,D,open,reg,cov,dcell,regs,doors,props:[],lockers:[],lamps:[],windows:[]};
  {const {d,al,e,m}=gs,dx=DX[d],dz=DY[d],x=al?m:e,z=al?e:m,k0=al?id(m,e-dz):id(e-dx,m);F.gate={side:d,dx,dz,x,z,w:4,al,cx:al?x+2:x+.5,cz:al?z+.5:z+2,reg:reg[k0],sky:gs.sky};
    const out=regs.length;regs.push({i:out,k:'out',x:al?x:Math.min(x+dx,x+dx*7),z:al?Math.min(z+dz,z+dz*7):z,w:al?4:7,d:al?7:4,doors:[],links:[]});
    for(let q=0;q<4;q++)for(let k=0;k<=7;k++){const c=id(x+(al?q:dx*k),z+(al?dz*k:q));open[c]=1;reg[c]=k?out:-3}}

  // pockets: small rooms in the solid parts left over, one wall away from their neighbours
  const inside=new Uint8Array(W*D);for(const c of cells)for(let z=Z[c/N|0]-1;z<=Z[(c/N|0)+1]+1;z++)for(let x=X[c%N]-1;x<=X[c%N+1]+1;x++)inside[id(x,z)]=1;
  const clear=(x0,z0,x1,z1)=>{for(let z=z0-1;z<=z1+1;z++)for(let x=x0-1;x<=x1+1;x++){if(open[id(x,z)]||Math.abs(x+.5-F.gate.cx)<4&&Math.abs(z+.5-F.gate.cz)<4&&!inside[id(x,z)])return false;if(x>=x0&&x<=x1&&z>=z0&&z<=z1&&!inside[id(x,z)])return false}return true};
  const first=regs.length;for(const c of shuffle([...inside.keys()].filter(c=>inside[c]&&!open[c]),r)){const x=c%W,z=c/W|0;if(!clear(x-1,z-1,x+1,z+1))continue;const b=[x-1,z-1,x+1,z+1],mx=[ri(4,8),ri(4,8)],go=[0,1,2,3];
    while(go.length){const g=Math.floor(r()*go.length),d=go[g],t=b.slice();t[[1,2,3,0][d]]+=[-1,1,1,-1][d];if(t[2]-t[0]+1>mx[0]||t[3]-t[1]+1>mx[1]||!clear(...t))go.splice(g,1);else b.splice(0,4,...t)}
    const w=b[2]-b[0]+1,d=b[3]-b[1]+1;if(w*d>=12&&r()<FCFG.pocket)carve(b[0],b[1],w,d,'room',{pocket:1})}
  // every place a 2 m door would fit between two regions
  const cand=new Map(),put=(a,b,x,z,ax)=>{const k=a<b?a+','+b:b+','+a;(cand.get(k)||cand.set(k,[]).get(k)).push([x,z,ax])},shut=(x,z)=>!open[id(x,z)];
  for(let z=1;z<D-2;z++)for(let x=1;x<W-2;x++){
    if(shut(x-1,z)&&shut(x,z)&&shut(x+1,z)&&shut(x+2,z)){const a=reg[id(x,z-1)],b=reg[id(x,z+1)];if(a>=0&&b>=0&&a!==b&&reg[id(x+1,z-1)]===a&&reg[id(x+1,z+1)]===b)put(a,b,x,z,0)}
    if(shut(x,z-1)&&shut(x,z)&&shut(x,z+1)&&shut(x,z+2)){const a=reg[id(x-1,z)],b=reg[id(x+1,z)];if(a>=0&&b>=0&&a!==b&&reg[id(x-1,z+1)]===a&&reg[id(x+1,z+1)]===b)put(a,b,x,z,1)}}
  const tryDoor=(a,b)=>{const L=cand.get(a<b?a+','+b:b+','+a);if(!L)return false;for(const [x,z,ax] of shuffle(L.slice(),r)){
      let ok=true;for(let i=-1;i<3;i++)if(ax?!shut(x,z+i):!shut(x+i,z))ok=false;if(!ok)continue;const A=ax?reg[id(x-1,z)]:reg[id(x,z-1)];addDoor(x,z,2,ax,A,A===a?b:a);return true}return false};
  const near=i=>[...cand.keys()].map(k=>k.split(',').map(Number)).filter(p=>p.includes(i)).map(p=>p[0]===i?p[1]:p[0]).filter(n=>regs[n].k==='room'||regs[n].k==='hall');
  for(const R of regs.slice(first)){const nb=shuffle(near(R.i),r),halls=nb.filter(n=>regs[n].k==='hall'),rooms=nb.filter(n=>regs[n].k==='room');let n=0;
    for(const o of rooms)if(n<2&&r()<FCFG.pocketRoom&&tryDoor(R.i,o))n++;for(const h of halls)if((!n||n<3&&r()<FCFG.pocketHall)&&tryDoor(R.i,h))n++;if(!n)for(const o of rooms)if(tryDoor(R.i,o))break}
  // whatever still can't be reached is filled back in
  {const seen=new Set([F.gate.reg]),q=[F.gate.reg];while(q.length){const R=regs[q.pop()];for(const n of[...R.links,...R.doors.map(d=>doors[d].a===R.i?doors[d].b:doors[d].a)])if(!seen.has(n)){seen.add(n);q.push(n)}}
    for(const R of regs)if(R.k!=='out'&&!seen.has(R.i)){if(R.doors.length)return null;R.k='void';for(let j=0;j<R.d;j++)for(let i=0;i<R.w;i++){open[id(R.x+i,R.z+j)]=0;reg[id(R.x+i,R.z+j)]=-1}}}
  // where you start and where the power is: far from the gate, and far from each other
  const fc=R=>id(Math.floor(R.x+R.w/2),Math.floor(R.z+R.d/2)),flood=s=>{const q=[s],E=new Int16Array(W*D).fill(-1);E[s]=0;for(let h=0;h<q.length;h++){const c=q[h];for(const n of[c-1,c+1,c-W,c+W])if(open[n]&&E[n]<0){E[n]=E[c]+1;q.push(n)}}return E};
  const gc=id(Math.floor(F.gate.cx)-F.gate.dx*2,Math.floor(F.gate.cz)-F.gate.dz*2),Dg=flood(gc),rooms=regs.filter(R=>R.k==='room'&&!R.seg&&!R.big&&R.w*R.d>=20&&R.w>=4&&R.d>=4);
  let far=0;for(const R of rooms)far=Math.max(far,Dg[fc(R)]);
  const st=rooms.filter(R=>Dg[fc(R)]>far*.45&&Dg[fc(R)]<far*.9),S0=st.length?st[Math.floor(r()*st.length)]:rooms[0];S0.t='start';
  const Ds=flood(fc(S0));let bp=null,bs=-1;for(const R of rooms){if(R===S0)continue;const s=Math.min(Ds[fc(R)],Dg[fc(R)]*.9)*(.75+r()*.4);if(s>bs){bs=s;bp=R}}bp.t='power';F.start=S0.i;F.power=bp.i;F.gateDist=Dg[fc(S0)];
  // the other rooms' kinds
  const cnt={},num={};for(const R of shuffle(regs.filter(R=>R.k==='room'),r)){if(!R.t){const ks=Object.keys(RT).filter(k=>RT[k].w&&R.w*R.d>=RT[k].min&&!(RT[k].max&&cnt[k]>=RT[k].max)&&!(R.seg&&!['storage','lockers','servers'].includes(k)));
      let tot=ks.reduce((a,k)=>a+RT[k].w*(R.big&&RT[k].min?3:1)/(1+(cnt[k]||0)*.35),0)*r();for(const k of ks){tot-=RT[k].w*(R.big&&RT[k].min?3:1)/(1+(cnt[k]||0)*.35);if(tot<=0){R.t=k;break}}R.t=R.t||'storage'}
    cnt[R.t]=(cnt[R.t]||0)+1;num[R.t]=(num[R.t]||0)+1;R.sign=RT[R.t].n+(RT[R.t].w?' '+num[R.t]:'')}
  for(const d of doors)if(r()<FCFG.startOpen){d.open0=true}
  furnish(F,r);lampsAndWindows(F,r);
  F.cells=0;for(let c=0;c<W*D;c++)if(open[c]&&!cov[c]&&reg[c]!==-3)F.cells++;
  return F}

// ---------- furniture: one prop per cell (cov 1 = waist-high: crouch behind it; 2 = tall: hides anyone) ----------
function furnish(F,r){const {W,open,reg,cov,dcell,regs}=F,id=(x,z)=>z*W+x;
  for(const R of regs){if(R.k!=='room')continue;
    const keep=new Set();for(const di of R.doors){const d=F.doors[di];for(let i=-1;i<=d.w;i++)for(const s of[-2,-1,1,2])keep.add(d.ax?id(d.x+s,d.z+i):id(d.x+i,d.z+s))}
    const inR=(x,z)=>x>=R.x&&z>=R.z&&x<R.x+R.w&&z<R.z+R.d,free=(x,z)=>inR(x,z)&&!cov[id(x,z)]&&!keep.has(id(x,z));
    // after each prop, the rest of the floor must still be one piece
    const whole=()=>{let s=-1,n=0;for(let z=R.z;z<R.z+R.d;z++)for(let x=R.x;x<R.x+R.w;x++)if(!cov[id(x,z)]){n++;s=id(x,z)}if(s<0)return false;const seen=new Set([s]),q=[s];while(q.length){const c=q.pop();for(const m of[c-1,c+1,c-W,c+W]){const x=m%W,z=m/W|0;if(inR(x,z)&&!cov[m]&&!seen.has(m)){seen.add(m);q.push(m)}}}return seen.size===n};
    const put=(cells,h,kind,o)=>{for(const [x,z] of cells)if(!free(x,z))return false;for(const [x,z] of cells)cov[id(x,z)]=h;if(!whole()){for(const [x,z] of cells)cov[id(x,z)]=0;return false}
      const p=Object.assign({kind,cells,h,reg:R.i,s:r()},o);F.props.push(p);return p};
    // wall slots: a cell against a real wall, and the way it faces
    const slots=shuffle((()=>{const o=[];for(let z=R.z;z<R.z+R.d;z++)for(let x=R.x;x<R.x+R.w;x++)for(let d=0;d<4;d++)if(!open[id(x+DX[d],z+DY[d])])o.push([x,z,(d+2)%4]);return o})(),r);
    const along=(kind,h,n,o)=>{for(const [x,z,f] of slots){if(n<=0)break;if(put([[x,z]],h,kind,Object.assign({f},o)))n--}};
    // things you use keep the floor in front of them clear
    const front=(x,z,f)=>[x+DX[f],z+DY[f]],putF=(x,z,f,kind)=>{const [a,b]=front(x,z,f);if(!inR(a,b)||cov[id(a,b)])return null;const p=put([[x,z]],2,kind,{f});if(p)keep.add(id(a,b));return p};
    const lockers=n=>{for(const [x,z,f] of slots){if(n<=0)break;const p=putF(x,z,f,'locker');if(p){p.i=F.lockers.length;F.lockers.push({i:p.i,x:x+.5,z:z+.5,f,fx:x+.5+DX[f]*.95,fz:z+.5+DY[f]*.95});n--}}};
    // rows of long counters with walkways between: the kitchen
    const rows=(kind,h,gap,len,o)=>{const al=R.w>=R.d,L=al?R.w:R.d,N=al?R.d:R.w;for(let a=2;a<N-2;a+=gap)for(let s=1;s<L-1;){const n=Math.min(len,L-1-s),cs=[];for(let i=0;i<n;i++)cs.push(al?[R.x+s+i,R.z+a]:[R.x+a,R.z+s+i]);
        if(n>=2)if(!put(cs,h,kind,Object.assign({al},o))&&n>2)put(cs.slice(0,-1),h,kind,Object.assign({al},o));s+=len+1+(r()<.4?1:0)}};
    const A=R.w*R.d,t=R.t;
    if(t==='kitchen'){rows('counter',1,2+(r()<.5?1:0),4,{});along('fridge',2,2);lockers(1)}
    else if(t==='lab'){if(Math.min(R.w,R.d)>=5)rows('bench',1,3,3,{});along('cabinet',2,1+A/30|0);along('sidebench',1,1+A/26|0);if(r()<.6)lockers(1)}
    else if(t==='storage'){along('crate',1,1+A/14|0);along('shelf',2,1+A/12|0);if(R.big||A>60)rows('shelfrow',2,3,4,{});if(r()<.5)lockers(1)}
    else if(t==='lockers'){lockers(3+A/12|0);if(Math.min(R.w,R.d)>=5)rows('seat',1,4,3,{})}
    else if(t==='office'){along('desk',1,1+A/12|0);along('cabinet',2,1+A/26|0);if(Math.min(R.w,R.d)>=6)rows('desks',1,4,2,{});if(r()<.5)lockers(1)}
    else if(t==='hatchery'){rows('nest',1,3,2,{});along('tank',2,1+A/36|0);if(r()<.4)lockers(1)}
    else if(t==='servers'){if(Math.min(R.w,R.d)>=5)rows('rack',2,3,4,{});else along('rack',2,2+A/9|0,{});}
    else if(t==='holding'){along('cage',2,2+A/16|0);along('crate',1,1+A/40|0);lockers(1)}
    else if(t==='power'){if(!slots.some(([x,z,f])=>free(x,z))||R.w*R.d<30){keep.clear();for(const di of R.doors){const d=F.doors[di];for(let i=0;i<d.w;i++)for(const s of[-1,1])keep.add(d.ax?id(d.x+s,d.z+i):id(d.x+i,d.z+s))}}   // a small room full of doors: only the doorways themselves stay clear
      for(const [x,z,f] of slots)if(putF(x,z,f,'breaker')){F.breaker={x:x+.5,z:z+.5,f,fx:x+.5+DX[f]*1.05,fz:z+.5+DY[f]*1.05};break}
      rows('generator',2,3,2,{});along('pipes',2,2);lockers(1)}
    else if(t==='start'){along('desk',1,1);along('fridge',2,1);if(Math.min(R.w,R.d)>=5)rows('table',1,3,2,{});lockers(2)}
    // a hall that's only furnished round the edge gets rows of crates to hide behind, and no room is left bare
    if(R.big&&['holding','power'].includes(t))rows('crate',1,4,2,{});
    if(F.props.reduce((a,p)=>a+(p.reg===R.i?p.cells.length:0),0)<A*.05){along('crate',1,1+A/30|0);along('shelf',2,1+A/40|0);if(R.big)rows('shelfrow',2,4,4,{})}}
  // corridors: the odd crate or locker against the wall
  for(const R of regs){if(R.k!=='hall'||!R.seg||Math.min(R.w,R.d)<3)continue;const al=R.w>R.d,L=al?R.w:R.d;for(let s=2;s<L-2;s+=3)if(r()<.16){const side=r()<.5,x=al?R.x+s:R.x+(side?0:R.w-1),z=al?R.z+(side?0:R.d-1):R.z+s,f=al?(side?2:0):(side?1:3),c=id(x,z),bk=id(x-DX[f],z-DY[f]);
      const lx=DY[f]?1:0,lz=1-lx,tight=[[lx,lz],[-lx,-lz],[DX[f],DY[f]],[DX[f]+lx,DY[f]+lz],[DX[f]-lx,DY[f]-lz]].some(([a,b])=>{const q=id(x+a,z+b);return !open[q]||cov[q]||dcell[q]>=0});   // there must be room to walk round it
      if(tight||cov[c]||open[bk]||!open[c]||F.doors.some(d=>Math.hypot(d.cx-x-.5,d.cz-z-.5)<3)||Math.hypot(F.gate.cx-x,F.gate.cz-z)<6)continue;
      cov[c]=r()<.55?1:2;if(cov[c]===1)F.props.push({kind:'crate',cells:[[x,z]],h:1,reg:R.i,f,s:r()});else{F.props.push({kind:'locker',cells:[[x,z]],h:2,reg:R.i,f,s:r(),i:F.lockers.length});F.lockers.push({i:F.lockers.length,x:x+.5,z:z+.5,f,fx:x+.5+DX[f]*.95,fz:z+.5+DY[f]*.95})}}}}

// ---------- lamps and high windows ----------
function lampsAndWindows(F,r){const {W,D,open,regs}=F,id=(x,z)=>z*W+x;let alt=0;
  const add=(x,z,k,s)=>F.lamps.push({x,z,k,s:s||1});   // k 0 red beacon, 1 yellow beacon, 2 tube light, 3 tube light that flickers
  const tube=(x,z,al)=>{add(x,z,r()<.13?3:2);F.lamps[F.lamps.length-1].al=al};
  for(const R of regs){if(R.k==='void'||R.k==='out')continue;const cx=R.x+R.w/2,cz=R.z+R.d/2;
    if(R.k==='hall')continue;
    const nx=Math.max(1,Math.round(R.w/4.6)),nz=Math.max(1,Math.round(R.d/4.6));for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)tube(R.x+R.w*(i+.5)/nx,R.z+R.d*(j+.5)/nz+(nx*nz===1?.8:0),R.w>=R.d);
    {const n=R.w*R.d>70?2:1;for(let i=0;i<n;i++)add(R.w>=R.d?R.x+R.w*(i+.5)/n:cx,R.w>=R.d?cz:R.z+R.d*(i+.5)/n,alt++&1)}}
  // corridors wind, so their lamps go wherever the last one is out of sight or far enough back
  const seen=(ax,az,bx,bz)=>{const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.4);for(let i=1;i<n;i++)if(!open[id(Math.floor(ax+(bx-ax)*i/n),Math.floor(az+(bz-az)*i/n))])return false;return true},mid=[];
  for(let c=0;c<W*D;c++){const R=regs[F.reg[c]];if(!R||R.k!=='hall')continue;const run=s=>{let a=0,b=0;while(a<9&&open[c-s*(a+1)])a++;while(b<9&&open[c+s*(b+1)])b++;return[a,b]},[a,b]=run(1),[p,q]=run(W),al=a+b>p+q,x=c%W+.5,z=(c/W|0)+.5;   // the middle of the corridor, and which way it runs
    mid.push(al?{x,z:z+(q-p)/2,al}:{x:x+(b-a)/2,z,al})}
  const T0=[],B0=[];for(const m of shuffle(mid,r)){const far=(L,d)=>!L.some(o=>Math.hypot(o.x-m.x,o.z-m.z)<d&&seen(o.x,o.z,m.x,m.z));if(far(T0,4.4)&&far(B0,1)){T0.push(m);tube(m.x,m.z,m.al)}else if(far(B0,6.5)&&far(T0,1)){B0.push(m);add(m.x,m.z,alt++&1)}}
  // windows sit high in a wall, 2 m wide, with somewhere clear to land below
  const all=[];for(let z=2;z<D-2;z++)for(let x=2;x<W-2;x++)for(let f=0;f<4;f++){const dx=DX[f],dz=DY[f],lx=dz?1:0,lz=dx?1:0,ok=(k,s)=>open[id(x+dx*k+lx*s,z+dz*k+lz*s)];
      if(ok(0,0)||ok(0,1)||ok(0,-1)||ok(0,2))continue;if(!ok(1,0)||!ok(1,1)||!ok(2,0)||!ok(2,1))continue;
      if([1,2].some(k=>[0,1].some(s=>F.cov[id(x+dx*k+lx*s,z+dz*k+lz*s)]||F.dcell[id(x+dx*k+lx*s,z+dz*k+lz*s)]>=0)))continue;const rg=F.reg[id(x+dx,z+dz)];if(rg<0||rg!==F.reg[id(x+dx+lx,z+dz+lz)]||regs[rg].k==='out')continue;
      all.push({x:x+.5+lx*.5+dx*.5,z:z+.5+lz*.5+dz*.5,f,reg:rg})}
  const gap=FCFG.windowEvery*.6;for(const w of shuffle(all,r)){if(F.windows.some(o=>Math.hypot(o.x-w.x,o.z-w.z)<(o.reg===w.reg?gap:2.2)))continue;if(F.doors.some(d=>Math.hypot(d.cx-w.x,d.cz-w.z)<2.4)||Math.hypot(F.gate.cx-w.x,F.gate.cz-w.z)<4)continue;w.i=F.windows.length;F.windows.push(w)}}
