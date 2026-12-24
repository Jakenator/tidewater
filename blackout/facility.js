// The facility: laying out corridors, rooms and doors from a seed, the light that fills it, and buildWorld(), which turns a layout into 3D.
// Everything sits on a 1 m grid. A cell is solid or open; props fill whole cells, so walking, seeing and finding a way all read the same grid.
WORDS.splice(0,WORDS.length,'annex','sector','helix','amber','talon','relay','bunker','quarry','fern','cobalt','vault','sable');   // crew codes and seeds

// ================= tuning =================
const FH=4,DH=2.55;                     // ceiling height, door height (m)
const FCFG={
  sizes:{1:[3,2],2:[4,3],3:[5,4]},     // blocks of rooms across and down
  block:[10,14],                        // how wide a block is (m)
  hallRoom:.2,hallDoors:.42,hallShut:.1,// how often a stretch of corridor is a room, has doors at its ends, or is walled off
  bigRoom:.2,                           // how often a whole block is one big hall
  extraDoor:.6,roomDoor:.4,             // second door to a corridor; door straight through to the next room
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
function genFacility(size,seed){
  const r=rng(hashStr('blackout|'+seed+'|'+size)),[bx,bz]=FCFG.sizes[size]||FCFG.sizes[2],PAD=9,ri=(a,b)=>a+Math.floor(r()*(b-a+1));
  // corridor lines and the blocks between them
  const line=n=>{const at=[PAD+1];for(let i=0;i<n;i++)at.push(at[i]+3+1+ri(...FCFG.block)+1);return at};
  const X=line(bx),Z=line(bz),W=X[bx]+3+1+PAD,D=Z[bz]+3+1+PAD;
  const open=new Uint8Array(W*D),reg=new Int16Array(W*D).fill(-1),cov=new Uint8Array(W*D),dcell=new Int16Array(W*D).fill(-1),regs=[],doors=[],id=(x,z)=>z*W+x;
  const carve=(x,z,w,d,k,o)=>{const R=Object.assign({i:regs.length,k,x,z,w,d,doors:[],links:[]},o);regs.push(R);for(let j=0;j<d;j++)for(let i=0;i<w;i++){open[id(x+i,z+j)]=1;reg[id(x+i,z+j)]=R.i}return R};
  const J=[];for(let j=0;j<=bz;j++)for(let i=0;i<=bx;i++)J.push(carve(X[i],Z[j],3,3,'hall',{}));
  const jn=(i,j)=>J[j*(bx+1)+i];
  // a doorway: cells across the opening, which way it runs, and the two regions it joins
  const addDoor=(x,z,w,ax,a,b)=>{const d={i:doors.length,x,z,w,ax,a,b,cx:ax?x+.5:x+w/2,cz:ax?z+w/2:z+.5,open:false,k:0};   // ax 0: the opening runs along x (you walk through along z); 1: along z
    for(let i=0;i<w;i++){const c=ax?id(x,z+i):id(x+i,z);open[c]=1;dcell[c]=d.i;reg[c]=-2}doors.push(d);regs[a].doors.push(d.i);regs[b].doors.push(d.i);return d};
  const join=(a,b)=>{regs[a].links.push(b);regs[b].links.push(a)};
  // corridor stretches between crossings
  const segs=[];for(let j=0;j<=bz;j++)for(let i=0;i<bx;i++)segs.push([jn(i,j),jn(i+1,j),0]);for(let j=0;j<bz;j++)for(let i=0;i<=bx;i++)segs.push([jn(i,j),jn(i,j+1),1]);
  // which crossings still reach each other without some stretches: used so walling one off never splits the place
  const alive=segs.map(()=>true),whole=()=>{const seen=new Set([J[0].i]),q=[J[0].i];while(q.length){const c=q.pop();segs.forEach(([a,b],k)=>{if(!alive[k])return;const n=a.i===c?b.i:b.i===c?a.i:-1;if(n>=0&&!seen.has(n)){seen.add(n);q.push(n)}})}return seen.size===J.length};
  const order=shuffle(segs.map((_,k)=>k),r),kind=segs.map(()=>'hall');
  for(const k of order){if(r()<FCFG.hallShut){alive[k]=false;if(!whole())alive[k]=true;else{kind[k]='shut';continue}}
    const u=r();kind[k]=u<FCFG.hallRoom?'room':u<FCFG.hallRoom+FCFG.hallDoors?'doors':'hall'}
  segs.forEach(([a,b,ax],k)=>{if(kind[k]==='shut')return;const x=ax?a.x:a.x+3,z=ax?a.z+3:a.z,L=ax?b.z-a.z-3:b.x-a.x-3,isRoom=kind[k]==='room';
    // the stretch runs wall to wall; its first and last cells are where a door can stand
    const S=ax?carve(x,z+1,3,L-2,isRoom?'room':'hall',{seg:1}):carve(x+1,z,L-2,3,isRoom?'room':'hall',{seg:1});
    const end=(e,j)=>{const ex=ax?x:(e?x+L-1:x),ez=ax?(e?z+L-1:z):z;
      if(isRoom){const o=ri(0,1);ax?addDoor(ex+o,ez,2,0,j.i,S.i):addDoor(ex,ez+o,2,1,j.i,S.i)}
      else if(kind[k]==='doors'&&(e===(k&1)||r()<.45)){ax?addDoor(ex,ez,3,0,j.i,S.i):addDoor(ex,ez,3,1,j.i,S.i)}
      else{for(let q=0;q<3;q++){const c=ax?id(ex+q,ez):id(ex,ez+q);open[c]=1;reg[c]=S.i}join(j.i,S.i);if(ax){S.d++;if(!e)S.z--}else{S.w++;if(!e)S.x--}}};
    end(0,a);end(1,b)});
  // rooms: each block is one big hall, or gets cut up
  const split=(x,z,w,d,n)=>{const L=Math.max(w,d);if(n>=3||L<9||(L<11&&r()<.35)){carve(x,z,w,d,'room',{});return}
    const s=ri(4,L-5);if(w>=d){split(x,z,s,d,n+1);split(x+s+1,z,w-s-1,d,n+1)}else{split(x,z,w,s,n+1);split(x,z+s+1,w,d-s-1,n+1)}};
  for(let j=0;j<bz;j++)for(let i=0;i<bx;i++){const x=X[i]+4,z=Z[j]+4,w=X[i+1]-1-x,d=Z[j+1]-1-z;if(r()<FCFG.bigRoom)carve(x,z,w,d,'room',{big:1});else split(x,z,w,d,0)}
  // every place a 2 m door would fit between two regions
  const cand=new Map(),solidAt=c=>!open[c],put=(a,b,x,z,ax)=>{const k=a<b?a+','+b:b+','+a;(cand.get(k)||cand.set(k,[]).get(k)).push([x,z,ax])};
  for(let z=1;z<D-2;z++)for(let x=1;x<W-2;x++){
    if(solidAt(id(x-1,z))&&solidAt(id(x,z))&&solidAt(id(x+1,z))&&solidAt(id(x+2,z))){const a=reg[id(x,z-1)],b=reg[id(x,z+1)];if(a>=0&&b>=0&&a!==b&&reg[id(x+1,z-1)]===a&&reg[id(x+1,z+1)]===b)put(a,b,x,z,0)}
    if(solidAt(id(x,z-1))&&solidAt(id(x,z))&&solidAt(id(x,z+1))&&solidAt(id(x,z+2))){const a=reg[id(x-1,z)],b=reg[id(x+1,z)];if(a>=0&&b>=0&&a!==b&&reg[id(x-1,z+1)]===a&&reg[id(x+1,z+1)]===b)put(a,b,x,z,1)}}
  const tryDoor=(a,b)=>{const L=cand.get(a<b?a+','+b:b+','+a);if(!L)return false;for(const [x,z,ax] of shuffle(L.slice(),r)){
      let ok=true;for(let i=-1;i<3;i++){const c=ax?id(x,z+i):id(x+i,z);if(open[c])ok=false}if(!ok)continue;
      const A=ax?reg[id(x-1,z)]:reg[id(x,z-1)],B=A===a?b:a;addDoor(x,z,2,ax,A,B);return true}return false};
  const near=i=>[...cand.keys()].map(k=>k.split(',').map(Number)).filter(p=>p.includes(i)).map(p=>p[0]===i?p[1]:p[0]);
  for(const R of regs.slice()){if(R.k!=='room'||R.seg)continue;const nb=shuffle(near(R.i),r),halls=nb.filter(n=>regs[n].k==='hall'),rooms=nb.filter(n=>regs[n].k==='room');
    let n=0;const want=1+(r()<FCFG.extraDoor?1:0)+(R.big?1:0);for(const h of halls)if(n<want&&tryDoor(R.i,h))n++;
    for(const o of rooms)if(o>R.i&&(r()<FCFG.roomDoor||!n)&&tryDoor(R.i,o))n++}
  // anything still cut off gets a door to something that isn't
  const reach=()=>{const seen=new Set([J[0].i]),q=[J[0].i];while(q.length){const R=regs[q.pop()];for(const n of[...R.links,...R.doors.map(d=>doors[d].a===R.i?doors[d].b:doors[d].a)])if(!seen.has(n)){seen.add(n);q.push(n)}}return seen};
  for(let g=0;g<60;g++){const ok=reach(),lost=regs.filter(R=>!ok.has(R.i));if(!lost.length)break;let done=false;for(const R of lost){for(const n of near(R.i))if(ok.has(n)&&tryDoor(R.i,n)){done=true;break}if(done)break}if(!done)break}
  {const ok=reach();for(const R of regs)if(!ok.has(R.i)){R.k='void';for(let j=0;j<R.d;j++)for(let i=0;i<R.w;i++)open[id(R.x+i,R.z+j)]=0}}
  const F={size,seed,W,D,open,reg,cov,dcell,regs,doors,props:[],lockers:[],lamps:[],windows:[]};
  // the gate: 4 m wide, in the outer wall of an outside corridor
  const spots=[];for(const S of regs){if(!S.seg||S.k!=='hall')continue;for(const [side,dx,dz] of[[0,0,-1],[1,1,0],[2,0,1],[3,-1,0]]){const al=dz!==0;if((al?S.w:S.d)<8||(al?S.d:S.w)!==3)continue;
      const edge=side===0?S.z-1:side===2?S.z+S.d:side===3?S.x-1:S.x+S.w;if(!(side===0&&edge===PAD||side===3&&edge===PAD||side===2&&edge===D-PAD-1||side===1&&edge===W-PAD-1))continue;spots.push({S,side,dx,dz,edge})}}
  const gs=spots[Math.floor(r()*spots.length)]||null;
  {const {S,side,dx,dz,edge}=gs,al=dz!==0,o=Math.floor((al?S.w:S.d)/2)-2,x=al?S.x+o:edge,z=al?edge:S.z+o;
    F.gate={side,dx,dz,x,z,w:4,al,cx:al?x+2:x+.5,cz:al?z+.5:z+2,reg:S.i};
    const out=regs.length;regs.push({i:out,k:'out',x:al?x:Math.min(x+dx,x+dx*7),z:al?Math.min(z+dz,z+dz*7):z,w:al?4:7,d:al?7:4,doors:[],links:[]});
    for(let q=0;q<4;q++)for(let k=0;k<=7;k++){const c=id(x+(al?q:dx*k),z+(al?dz*k:q));open[c]=1;reg[c]=k?out:-3}}
  F.stage=1;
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
    else if(t==='start'){along('desk',1,1);along('fridge',2,1);if(Math.min(R.w,R.d)>=5)rows('table',1,3,2,{});lockers(2)}}
  // corridors: the odd crate or locker against the wall
  for(const R of regs){if(R.k!=='hall'||!R.seg)continue;const al=R.w>R.d,L=al?R.w:R.d;for(let s=2;s<L-2;s+=3)if(r()<.16){const side=r()<.5,x=al?R.x+s:R.x+(side?0:R.w-1),z=al?R.z+(side?0:R.d-1):R.z+s,f=al?(side?2:0):(side?1:3),c=id(x,z),bk=id(x-DX[f],z-DY[f]);
      if(cov[c]||open[bk]||!open[c]||F.doors.some(d=>Math.hypot(d.cx-x-.5,d.cz-z-.5)<3)||Math.hypot(F.gate.cx-x,F.gate.cz-z)<6)continue;
      cov[c]=r()<.55?1:2;if(cov[c]===1)F.props.push({kind:'crate',cells:[[x,z]],h:1,reg:R.i,f,s:r()});else{F.props.push({kind:'locker',cells:[[x,z]],h:2,reg:R.i,f,s:r(),i:F.lockers.length});F.lockers.push({i:F.lockers.length,x:x+.5,z:z+.5,f,fx:x+.5+DX[f]*.95,fz:z+.5+DY[f]*.95})}}}}

// ---------- lamps and high windows ----------
function lampsAndWindows(F,r){const {W,D,open,regs}=F,id=(x,z)=>z*W+x;let alt=0;
  const add=(x,z,k,s)=>F.lamps.push({x,z,k,s:s||1});   // k 0 red beacon, 1 yellow beacon, 2 tube light, 3 tube light that flickers
  const tube=(x,z,al)=>{add(x,z,r()<.13?3:2);F.lamps[F.lamps.length-1].al=al};
  for(const R of regs){if(R.k==='void'||R.k==='out')continue;const cx=R.x+R.w/2,cz=R.z+R.d/2;
    if(R.k==='hall'&&!R.seg){add(cx,cz,alt++&1);tube(cx,cz+.8,true);continue}
    const nx=Math.max(1,Math.round(R.w/4.6)),nz=Math.max(1,Math.round(R.d/4.6));for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)tube(R.x+R.w*(i+.5)/nx,R.z+R.d*(j+.5)/nz+(nx*nz===1?.8:0),R.w>=R.d);
    if(R.k==='hall'){const L=Math.max(R.w,R.d),n=Math.max(1,Math.round(L/8));for(let i=0;i<n;i++)add(R.w>R.d?R.x+R.w*(i+.5)/n:cx,R.w>R.d?cz:R.z+R.d*(i+.5)/n,alt++&1)}
    else{const n=R.w*R.d>70?2:1;for(let i=0;i<n;i++)add(R.w>=R.d?R.x+R.w*(i+.5)/n:cx,R.w>=R.d?cz:R.z+R.d*(i+.5)/n,alt++&1)}}
  // windows sit high in a wall, 2 m wide, with somewhere clear to land below
  const all=[];for(let z=2;z<D-2;z++)for(let x=2;x<W-2;x++)for(let f=0;f<4;f++){const dx=DX[f],dz=DY[f],lx=dz?1:0,lz=dx?1:0,ok=(k,s)=>open[id(x+dx*k+lx*s,z+dz*k+lz*s)];
      if(ok(0,0)||ok(0,1)||ok(0,-1)||ok(0,2))continue;if(!ok(1,0)||!ok(1,1)||!ok(2,0)||!ok(2,1))continue;
      if([1,2].some(k=>[0,1].some(s=>F.cov[id(x+dx*k+lx*s,z+dz*k+lz*s)]||F.dcell[id(x+dx*k+lx*s,z+dz*k+lz*s)]>=0)))continue;const rg=F.reg[id(x+dx,z+dz)];if(rg<0||rg!==F.reg[id(x+dx+lx,z+dz+lz)]||regs[rg].k==='out')continue;
      all.push({x:x+.5+lx*.5+dx*.5,z:z+.5+lz*.5+dz*.5,f,reg:rg})}
  const gap=FCFG.windowEvery*.6;for(const w of shuffle(all,r)){if(F.windows.some(o=>Math.hypot(o.x-w.x,o.z-w.z)<(o.reg===w.reg?gap:2.2)))continue;if(F.doors.some(d=>Math.hypot(d.cx-w.x,d.cz-w.z)<2.4)||Math.hypot(F.gate.cx-w.x,F.gate.cz-w.z)<4)continue;w.i=F.windows.length;F.windows.push(w)}}
