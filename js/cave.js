// Textures, noise, the natural-tunnel shape and buildWorld(), which turns a maze into the cave.
function canvasTex(size,draw){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=false;return t}
const sr=rng(99);
const texRock=canvasTex(64,(g,s)=>{g.fillStyle='#5a534b';g.fillRect(0,0,s,s);const cs=['#6b635a','#4a443e','#3b3631','#787066','#544d45'];
  for(let i=0;i<520;i++){g.fillStyle=cs[Math.floor(sr()*cs.length)];g.fillRect(Math.floor(sr()*s),Math.floor(sr()*s),1+Math.floor(sr()*4),1+Math.floor(sr()*3))}
  g.strokeStyle='#26221f';for(let i=0;i<6;i++){g.beginPath();let x=sr()*s,y=sr()*s;g.moveTo(x,y);for(let j=0;j<5;j++){x+=(sr()-.5)*14;y+=sr()*9;g.lineTo(x,y)}g.stroke()}});
const texFloor=canvasTex(64,(g,s)=>{g.fillStyle='#3d3934';g.fillRect(0,0,s,s);
  for(let i=0;i<14;i++){g.fillStyle='rgba(20,22,22,.45)';g.beginPath();g.ellipse(sr()*s,sr()*s,4+sr()*10,3+sr()*6,0,0,7);g.fill()}
  const cs=['#57514a','#2f2c29','#6a645b','#46423d'];for(let i=0;i<260;i++){g.fillStyle=cs[Math.floor(sr()*cs.length)];g.fillRect(Math.floor(sr()*s),Math.floor(sr()*s),1+Math.floor(sr()*3),1+Math.floor(sr()*2))}});
const texWater=canvasTex(64,(g,s)=>{g.fillStyle='#4d8a84';g.fillRect(0,0,s,s);for(let i=0;i<90;i++){g.fillStyle=sr()<.5?'#6fb3aa':'#2f625e';g.fillRect(Math.floor(sr()*s),Math.floor(sr()*s),2+Math.floor(sr()*8),1)}});
texWater.generateMipmaps=true;texWater.minFilter=THREE.NearestMipmapLinearFilter;
const matRock=new THREE.MeshPhongMaterial({map:texRock,color:0x9c9284,shininess:8,specular:0x161412});
const matFloor=new THREE.MeshPhongMaterial({map:texFloor,color:0xa29a8e,shininess:42,specular:0x2e2e2a});
const matWater=new THREE.MeshPhongMaterial({map:texWater,color:0x7fb7ae,specular:0x9bbcb8,shininess:90,transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false});
matRock.shadowSide=matFloor.shadowSide=THREE.FrontSide;

function h3(x,y,z,s){let h=(Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1274126177)+Math.imul(s,2246822519))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296}
function vn(x,y,z,s){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z);let fx=x-xi,fy=y-yi,fz=z-zi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);fz=fz*fz*(3-2*fz);
  const L=(a,b,t)=>a+(b-a)*t,H=(i,j,k)=>h3(xi+i,yi+j,zi+k,s);
  return L(L(L(H(0,0,0),H(1,0,0),fx),L(H(0,1,0),H(1,1,0),fx),fy),L(L(H(0,0,1),H(1,0,1),fx),L(H(0,1,1),H(1,1,1),fx),fy),fz)}
const fbm=(x,y,z,s)=>vn(x,y,z,s)*.65+vn(x*2.3+11,y*2.3,z*2.3,s+3)*.35;

let NF=null;
function makeField(mz,seedNum){
  const N=mz.N,S=6,byCell=Array.from({length:N*N},()=>[]),o=(seedNum%997)*1.37,rooms=[];
  const ctr=c=>[(c%N+.5)*S,((c/N|0)+.5)*S],isJ=c=>pc(mz.mask[c])>=3&&!mz.room[c];
  for(let c=0;c<N*N;c++){for(const d of[1,2])if(mz.mask[c]>>d&1){const n=c+DX[d]+DY[d]*N,a=ctr(c),b=ctr(n),sg={ax:a[0],az:a[1],bx:b[0],bz:b[1],ja:isJ(c),jb:isJ(n)};byCell[c].push(sg);byCell[n].push(sg)}
    if(mz.room[c]){const a=ctr(c);rooms[c]={x:a[0],z:a[1],ph:h3(c,7,1,seedNum%9973)*6.28}}}
  const hw=(x,z,sd)=>{const t=clamp((fbm(x*.13+o+sd*17.3,0,z*.13-sd*9.1,31+sd)-.3)/.4,0,1);return .62+1.58*t*t*(3-2*t)};
  function f(x,z){const i=Math.floor(x/S),j=Math.floor(z/S);let best=-9;
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ci=i+di,cj=j+dj;if(ci<0||cj<0||ci>=N||cj>=N)continue;const c=cj*N+ci;
      for(const s of byCell[c]){const ex=s.bx-s.ax,ez=s.bz-s.az,t=clamp(((x-s.ax)*ex+(z-s.az)*ez)/(ex*ex+ez*ez),0,1),px=s.ax+ex*t,pz=s.az+ez*t,d=Math.hypot(x-px,z-pz);
        if(2.2-d<=best)continue;const sd=((x-s.ax)*ez-(z-s.az)*ex)>0?1:0;let w=Math.max(hw(px,pz,sd),.78*(d<.01?1:0));if(s.ja)w+=.4*Math.max(0,1-t*S/2.6);if(s.jb)w+=.4*Math.max(0,1-(1-t)*S/2.6);w=Math.min(w,2.2);if(w-d>best)best=w-d}
      const R=rooms[c];if(R){const dx=x-R.x,dz=z-R.z,a=Math.atan2(dz,dx),v=2.35+.22*Math.sin(a*3+R.ph)+.15*Math.sin(a*5+R.ph*2)-Math.hypot(dx,dz);if(v>best)best=v}}
    {const ex=cap.bx-cap.ax,ez=cap.bz-cap.az,t=clamp(((x-cap.ax)*ex+(z-cap.az)*ez)/(ex*ex+ez*ez),0,1),v=1.35-Math.hypot(x-cap.ax-ex*t,z-cap.az-ez*t);if(v>best)best=v}
    return best}
  const c0=mz.start,d0=mz.mouth||0,a0=ctr(c0),cap={ax:a0[0],az:a0[1],bx:a0[0]+DX[d0]*4.6,bz:a0[1]+DY[d0]*4.6};
  return{f}}

// ---- the cave mouth: local frame u (out of the cave), v (across) ----
let MOUTH=null,LU=0,LV=0;
// how far the outside light reaches in: distance walked from the mouth through open 2 m sub-cells,
// with extra cost for every turn, so light dies around corners instead of shining through rock
let ODIST=null;const OTURN=4;
function buildODist(mbx,mbz){const n=GW*GW,D8=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
  const best=new Float32Array(n*8).fill(1e9);ODIST=new Float32Array(n).fill(1e9);
  const d0=[[0,-1],[1,0],[0,1],[-1,0]][MOUTH.d],k0=D8.findIndex(q=>q[0]===-d0[0]&&q[1]===-d0[1]);
  const Q=[[1,mbz*GW+mbx,k0]];best[(mbz*GW+mbx)*8+k0]=1;
  const ok=(i,j)=>i>=0&&j>=0&&i<GW&&j<GW&&open[j*GW+i];
  while(Q.length){let bi=0;for(let q=1;q<Q.length;q++)if(Q[q][0]<Q[bi][0])bi=q;const [c,id,k]=Q[bi];Q[bi]=Q[Q.length-1];Q.pop();
    if(c>best[id*8+k]||c>40)continue;if(c<ODIST[id])ODIST[id]=c;const i=id%GW,j=id/GW|0;
    for(let nk=0;nk<8;nk++){const [di,dj]=D8[nk],ni=i+di,nj=j+dj;if(!ok(ni,nj))continue;
      if(di&&dj&&(!ok(i+di,j)||!ok(i,j+dj)))continue;
      const turn=Math.min((nk-k+8)%8,(k-nk+8)%8),nc=c+(di&&dj?2.83:2)+(turn>=2?OTURN*(turn/2):turn*.5),nid=nj*GW+ni;
      if(nc<best[nid*8+nk]){best[nid*8+nk]=nc;Q.push([nc,nid,nk])}}}}
function oDistAt(x,z){if(!ODIST)return 1e9;const gx=x/2-.5,gz=z/2-.5,i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j,v=[0,0,0,0];let hi=-1;
  for(let k=0;k<4;k++){const ci=i+(k&1),cj=j+(k>>1);let d=1e9;if(ci>=0&&cj>=0&&ci<GW&&cj<GW&&open[cj*GW+ci])d=Math.min(ODIST[cj*GW+ci],60);v[k]=d;if(d<1e8&&d>hi)hi=d}
  if(hi<0)return 1e9;for(let k=0;k<4;k++)if(v[k]>1e8)v[k]=hi;
  return (v[0]*(1-fx)+v[1]*fx)*(1-fz)+(v[2]*(1-fx)+v[3]*fx)*fz}const WALKU=6.6,PROPS=[];
function mouthOf(mz){const N=mz.N,c=mz.start,d=mz.mouth||0,cx=((c%N)+.5)*6,cz=((c/N|0)+.5)*6,ox=DX[d],oz=DY[d];
  return{d,ox,oz,lx:-oz,lz:ox,ex:cx+ox*3,ez:cz+oz*3,ph:(h3(c,d,3,mz.N)*40),th:Math.atan2(-oz,ox),ml:-1,mr:1,hw:1,pts:[-1,-1/3,1/3,1]}}
function loc(x,z){const m=MOUTH,dx=x-m.ex,dz=z-m.ez;LU=dx*m.ox+dz*m.oz;LV=dx*m.lx+dz*m.lz}
const toW=(u,v)=>[MOUTH.ex+MOUTH.ox*u+MOUTH.lx*v,MOUTH.ez+MOUTH.oz*u+MOUTH.lz*v];
const inCove=(u,v)=>u>-.05&&u<19&&Math.abs(v)<9;
function coveF(u,v){const ph=MOUTH.ph,e=(1-Math.hypot((u-4.2)/6,v/6.2))*5.5;let ch=-9;
  if(u>3){const wig=u>8?Math.sin(u*.21+ph)*1.4*Math.min(1,(u-8)/5):0;ch=3.6+.16*(u-3)+(fbm(u*.11+ph,0,1.7,61)-.5)*2-Math.abs(v-wig)}
  return Math.max(e,ch)+(fbm(u*.3+ph,0,v*.3,62)-.5)*1.2}
function footDist(x,z){const N=M.N,i=Math.floor(x/6),j=Math.floor(z/6);let b=9;
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ci=i+di,cj=j+dj;if(ci<0||cj<0||ci>=N||cj>=N||!M.foot[cj*N+ci])continue;
    const dx=Math.max(ci*6-x,0,x-(ci+1)*6),dz=Math.max(cj*6-z,0,z-(cj+1)*6),d=Math.hypot(dx,dz);if(d<b)b=d}return b}
function landF(u,v){const ph=MOUTH.ph,[x,z]=toW(u,v);
  const hd=Math.min(18.5+(fbm(v*.08+3,0,ph,56)-.5)*6-u,14.5+(fbm(u*.07,0,ph+(v>0?5:0),57)-.5)*5-Math.abs(v));
  return Math.max(hd,2.6+(fbm(x*.09,0,z*.09,55)-.5)*2.4-footDist(x,z))}
const openO=(u,v)=>Math.max(Math.min(coveF(u,v),u),-landF(u,v));
const mouthCap=(u,v)=>u<1.6?Math.min(v-MOUTH.ml,MOUTH.mr-v):-9;
const colO=(u,v)=>Math.max(Math.min(coveF(u,v),u),mouthCap(u,v));
function beachY(u,v){const t=coveF(u,v)>0?(u-5.8)/5.2:1,s=clamp(t,0,1),a=clamp(u/2,0,1);return .12*a*a*(3-2*a)-.018*Math.max(u,0)-2.6*s*s*(3-2*s)}
function cliffH(x,z){return 10.5+(fbm(x*.06,0,z*.06,63)-.5)*8+(fbm(x*.5,0,z*.5,64)-.5)*1.6}
let DSEED=0,DAMP=.45;
function dispArr(P,out){const s=DSEED;for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2],ys=y<.01?.28:y>CEIL-.01?1.4:1;let k=1;
    if(MOUTH&&y<.01){loc(x,z);if(Math.abs(LU)<1.3&&Math.abs(LV)<MOUTH.hw+1.6)k=Math.abs(LU)/1.3}
    const A=DAMP*k;let dx=(fbm(x*.8,y*.8,z*.8,s)-.5)*A,dy=(fbm(x*.8,y*.8,z*.8,s+7)-.5)*A*ys,dz=(fbm(x*.8,y*.8,z*.8,s+13)-.5)*A;
    if(out&&y>1.2){loc(x,z);const fd=clamp((Math.max(Math.abs(LV)-MOUTH.hw,0)+Math.max(LU,0)-.5)/3.5,0,1),hk=clamp((y-1.2)/5,0,1)*fd*2.6;
      if(hk>0){dx+=(fbm(x*.13,y*.13,z*.13,s+21)-.5)*hk;dz+=(fbm(x*.13,y*.13,z*.13,s+29)-.5)*hk}}
    P[i]=x+dx;P[i+1]=y+dy;P[i+2]=z+dz}}
let world=null,M=null,open=null,GW=0,water=null,beam=null,dust=null,FIN={x:0,z:0},START={x:0,z:0,yaw:0},MENUCAM={x:0,z:0,yaw:0},cellMeshes=[],outMeshes=[],OUT=null;
const MAXQ=16000,scrPos=new Float32Array(MAXQ*12),scrNrm=new Float32Array(MAXQ*12),scrIdx=new Uint32Array(MAXQ*6);
for(let q=0;q<MAXQ;q++){const v=q*4;scrIdx.set([v,v+1,v+2,v+2,v+1,v+3],q*6)}
const scrGeo=new THREE.BufferGeometry();
scrGeo.setAttribute('position',new THREE.BufferAttribute(scrPos,3).setUsage(THREE.DynamicDrawUsage));
scrGeo.setAttribute('normal',new THREE.BufferAttribute(scrNrm,3).setUsage(THREE.DynamicDrawUsage));
scrGeo.setIndex(new THREE.BufferAttribute(scrIdx,1));scrGeo.setDrawRange(0,0);
const scrMesh=new THREE.Mesh(scrGeo,new THREE.MeshLambertMaterial({color:0xe4ddcc,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));
scrMesh.frustumCulled=false;scene.add(scrMesh);
const STONE_LIFE=26;
const SCR={stone:1,n:0,len:0,last:null,lastN:new THREE.Vector3(),cx:0,cy:0,contact:false,moved:0,dirty:-1};
function scrReset(){SCR.n=0;SCR.len=0;SCR.last=null;SCR.dirty=-1;scrGeo.setDrawRange(0,0)}
const _s1=new THREE.Vector3(),_s2=new THREE.Vector3();
function scrAdd(a,b,n){if(SCR.n>=MAXQ)return;_s1.subVectors(b,a);const L=_s1.length();if(L<1e-4)return;
  const sz=.25+.75*SCR.stone,w=(.011+Math.random()*.006)*sz;scrQuad(a,b,n,w);if(NET.on)netScr(a,b,n,w);
  SCR.len+=L;SCR.moved+=L;SCR.stone=Math.max(0,SCR.stone-L*sz/STONE_LIFE)}
// one scratch segment into the shared mesh (yours or a crewmate's)
function scrQuad(a,b,n,w){if(SCR.n>=MAXQ)return;_s1.subVectors(b,a);_s2.crossVectors(_s1,n).normalize().multiplyScalar(w);
  const o=SCR.n*12,put=(k,p,sg)=>{const i=o+k*3;scrPos[i]=p.x+_s2.x*sg;scrPos[i+1]=p.y+_s2.y*sg;scrPos[i+2]=p.z+_s2.z*sg;scrNrm[i]=n.x;scrNrm[i+1]=n.y;scrNrm[i+2]=n.z};
  put(0,a,-1);put(1,a,1);put(2,b,-1);put(3,b,1);
  if(SCR.dirty<0)SCR.dirty=SCR.n;SCR.n++;scrGeo.setDrawRange(0,SCR.n*6)}
function scrFlush(){if(SCR.dirty<0)return;for(const k of['position','normal']){const at=scrGeo.attributes[k];at.updateRange.offset=SCR.dirty*12;at.updateRange.count=(SCR.n-SCR.dirty)*12;at.needsUpdate=true}SCR.dirty=-1}
const MON={ready:false,obj:null,mixer:null,acts:{},cur:'',cell:-1,prev:-1,next:-1,x:0,z:0,yaw:0,want:0,wait:0,pause:0,stepT:0,light:null,state:'stalk',sus:0,lkp:{x:0,z:0},lkv:{x:0,z:0},lost:0,stT:0,roarCD:0,spd:0,path:[],stuck:0,listen:0,af:0,rf:0,dist:99,range:0,harmless:false};
const solid=(bx,bz)=>bx<0||bz<0||bx>=GW||bz>=GW||!open[bz*GW+bx];

const SKYTEX=(()=>{const c=document.createElement('canvas');c.width=c.height=40;const g=c.getContext('2d'),gr=g.createRadialGradient(27,13,1,20,20,28);
  gr.addColorStop(0,'#5a73a8');gr.addColorStop(.4,'#26365e');gr.addColorStop(1,'#0e1630');g.fillStyle=gr;g.fillRect(0,0,40,40);
  for(let i=0;i<34;i++){const b=Math.random();g.fillStyle=`rgba(${225+b*30|0},${230+b*25|0},255,${(.55+b*.45).toFixed(2)})`;g.fillRect(Math.random()*40|0,Math.random()*40|0,1,1)}
  const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;return t})();
// free what a discarded part of the scene holds on the graphics card: shapes, instance buffers and lights' shadow maps
function disposeTree(root){root.traverse(o=>{if(o.geometry&&!o.isSprite)o.geometry.dispose();if(o.isInstancedMesh||o.isLight)o.dispose()})}
function buildWorld(maze,seedNum,shape){
  NF=shape?makeField(maze,seedNum):null;
  if(world){scene.remove(world);disposeTree(world)}
  world=new THREE.Group();scene.add(world);scrReset();if(typeof clearRats==='function')clearRats();if(typeof angHide==='function')angHide();
  M=maze;const N=maze.N;GW=N*3;open=new Uint8Array(GW*GW);
  MOUTH=mouthOf(maze);DSEED=seedNum%9973;DAMP=NF?.45:.8;
  for(let c=0;c<N*N;c++){if(!maze.foot[c])continue;const bx=(c%N)*3,by=(c/N|0)*3;
    if(maze.room[c]){for(let j=0;j<3;j++)for(let i=0;i<3;i++)open[(by+j)*GW+bx+i]=1}
    else{open[(by+1)*GW+bx+1]=1;for(let d=0;d<4;d++)if(maze.mask[c]>>d&1)open[(by+1+DY[d])*GW+bx+1+DX[d]]=1}}
  const sb=maze.start,mbx=(sb%N)*3+1+DX[MOUTH.d],mbz=(sb/N|0)*3+1+DY[MOUTH.d];open[mbz*GW+mbx]=1;
  const skipF=(bx,bz,d)=>bx===mbx&&bz===mbz&&d===MOUTH.d;
  buildODist(mbx,mbz);
  // every so often a straight tunnel gets a low section: when the tide is high its entrance goes under
  LOW=new Uint8Array(N*N);{const rl=rng(seedNum^0x10e5);for(let c=0;c<N*N;c++){if(!maze.foot[c]||maze.room[c]||c===maze.start||c===maze.finish)continue;const mk2=maze.mask[c];if((mk2===5||mk2===10)&&rl()<.18)LOW[c]=mk2===10?1:2}}
  const hx=((maze.finish%N)*3+1.5)*B,hz=((maze.finish/N|0)*3+1.5)*B,HOLE_R=1.0,inHole=(x,z)=>Math.hypot(x-hx,z-hz)<HOLE_R;   // a hole in the roof over the chest
  const CW=[],CF=[];for(let c=0;c<N*N;c++){CW.push({P:[],U:[]});CF.push({P:[],U:[]})}
  const faceLv=(T,o,u,su,kind,lv)=>{lv=lv||WL;const pt=(i,y)=>[o[0]+u[0]*i/su,y,o[2]+u[2]*i/su];
    for(let j=0;j<lv.length-1;j++)for(let i=0;i<su;i++){const a=pt(i,lv[j]),b=pt(i+1,lv[j]),c=pt(i+1,lv[j+1]),d=pt(i,lv[j+1]);for(const q of[a,b,c,a,c,d]){T.P.push(q[0],q[1],q[2]);T.U.push(kind===2?q[2]/3:q[0]/3,q[1]/3)}}};
  const quadCol=(T,p,q,n,lv)=>{const dx=q[0]-p[0],dz=q[1]-p[1],fw=dx*n[1]-dz*n[0]>0,o=fw?p:q,e=fw?q:p,kind=Math.abs(dx)>Math.abs(dz)?1:2;
    for(let j=0;j<lv.length-1;j++){const a=[o[0],lv[j],o[1]],b=[e[0],lv[j],e[1]],c=[e[0],lv[j+1],e[1]],d=[o[0],lv[j+1],o[1]];for(const v of[a,b,c,a,c,d]){T.P.push(v[0],v[1],v[2]);T.U.push(kind===2?v[2]/3:v[0]/3,v[1]/3)}}};
  const LINT=[LOWC,CEIL*4/5,CEIL];
  const face=(T,o,u,v,su,sv,kind)=>{const P=T.P,U=T.U;
    const pt=(i,j)=>[o[0]+u[0]*i/su+v[0]*j/sv,o[1]+u[1]*i/su+v[1]*j/sv,o[2]+u[2]*i/su+v[2]*j/sv];
    for(let j=0;j<sv;j++)for(let i=0;i<su;i++){const a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1);
      for(const q of [a,b,c,a,c,d]){P.push(q[0],q[1],q[2]);U.push(kind===2?q[2]/3:q[0]/3,kind===0?q[2]/3:q[1]/3)}}};
  if(!NF)for(let bz=0;bz<GW;bz++)for(let bx=0;bx<GW;bx++){if(!open[bz*GW+bx])continue;const x0=bx*B,z0=bz*B,ci=((bz/3)|0)*N+((bx/3)|0),w=CW[ci],f=CF[ci];
    face(f,[x0,0,z0+B],[B,0,0],[0,0,-B],3,3,0);
    const lowB=LOW[ci]&&bx%3===1&&bz%3===1;
    if(!(ci===maze.finish&&bx%3===1&&bz%3===1))face(w,[x0,lowB?LOWC:CEIL,z0],[B,0,0],[0,0,B],3,3,0);
    if(lowB){if(LOW[ci]===1){faceLv(w,[x0,0,z0],[0,0,B],3,2,LINT);faceLv(w,[x0+B,0,z0+B],[0,0,-B],3,2,LINT)}else{faceLv(w,[x0+B,0,z0],[-B,0,0],3,1,LINT);faceLv(w,[x0,0,z0+B],[B,0,0],3,1,LINT)}}
    if(solid(bx,bz-1)&&!skipF(bx,bz,0))faceLv(w,[x0,0,z0],[B,0,0],3,1);
    if(solid(bx,bz+1)&&!skipF(bx,bz,2))faceLv(w,[x0+B,0,z0+B],[-B,0,0],3,1);
    if(solid(bx+1,bz)&&!skipF(bx,bz,1))faceLv(w,[x0+B,0,z0],[0,0,B],3,2);
    if(solid(bx-1,bz)&&!skipF(bx,bz,3))faceLv(w,[x0,0,z0+B],[0,0,-B],3,2)}
  else{const h=.5,n=Math.round(N*6/h),n1=n+1,F=new Float32Array(n1*n1);for(let j=0;j<n1;j++)for(let i=0;i<n1;i++)F[j*n1+i]=NF.f(i*h,j*h);
    const triY=(T,p,q,r2,y,up)=>{const cy=(q[1]-p[1])*(r2[0]-p[0])-(q[0]-p[0])*(r2[1]-p[1]);if((cy>0)!==up){const t=q;q=r2;r2=t}for(const a of[p,q,r2]){T.P.push(a[0],y,a[1]);T.U.push(a[0]/3,a[1]/3)}};
    const wallSeg=(T,p,q)=>{let nx=-(q[1]-p[1]),nz=q[0]-p[0];const L=Math.hypot(nx,nz)||1;nx/=L;nz/=L;const mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2;
      if(NF.f(mx+nx*.12,mz+nz*.12)<NF.f(mx-nx*.12,mz-nz*.12)){nx=-nx;nz=-nz}
      const dx=q[0]-p[0],dz=q[1]-p[1],fw=dx*nz-dz*nx>0,o=fw?p:q,u=fw?[dx,0,dz]:[-dx,0,-dz];
      faceLv(T,[o[0],0,o[1]],u,1,Math.abs(dx)>Math.abs(dz)?1:2)};
    {const sv=[];for(let k=-24;k<=24;k++){const [x,z]=toW(0,k*h);sv.push([k*h,NF.f(x,z)])}
      let a=24,b=24;while(a>0&&sv[a-1][1]>0)a--;while(b<48&&sv[b+1][1]>0)b++;
      const cr=(p,q)=>{const t=p[1]/(p[1]-q[1]);return p[0]+(q[0]-p[0])*t};
      MOUTH.ml=cr(sv[a],sv[a-1]);MOUTH.mr=cr(sv[b],sv[b+1]);MOUTH.hw=Math.max(-MOUTH.ml,MOUTH.mr);
      MOUTH.pts=[MOUTH.ml];for(let k=a;k<=b;k++)MOUTH.pts.push(sv[k][0]);MOUTH.pts.push(MOUTH.mr)}
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const K=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],v=K.map(([a,b])=>F[b*n1+a]);if(v[0]<=0&&v[1]<=0&&v[2]<=0&&v[3]<=0)continue;
      loc((i+.5)*h,(j+.5)*h);if(inCove(LU,LV)&&LU>0)continue;
      const ci=Math.min(N-1,Math.floor((i+.5)*h/6)),cj=Math.min(N-1,Math.floor((j+.5)*h/6)),T=CW[cj*N+ci],Fl=CF[cj*N+ci],poly=[],isX=[];
      for(let qd=0;qd<4;qd++){const q2=(qd+1)%4,[ax,az]=K[qd],[bx,bz]=K[q2];if(v[qd]>0){poly.push([ax*h,az*h]);isX.push(0)}
        if((v[qd]>0)!==(v[q2]>0)){const t=v[qd]/(v[qd]-v[q2]);poly.push([(ax+(bx-ax)*t)*h,(az+(bz-az)*t)*h]);isX.push(1)}}
      const cy=ceilingAt((i+.5)*h,(j+.5)*h);
      const hole=inHole((i+.5)*h,(j+.5)*h);for(let k=1;k<poly.length-1;k++){triY(Fl,poly[0],poly[k],poly[k+1],0,true);if(!hole)triY(T,poly[0],poly[k],poly[k+1],cy,false)}
      for(let k=0;k<poly.length;k++){const k2=(k+1)%poly.length;if(isX[k]&&isX[k2])wallSeg(T,poly[k],poly[k2])}}
    // the rock face above each low section's entrance, built on the same points as the ceilings either side of it
    for(let c=0;c<N*N;c++){if(!LOW[c])continue;const cx=((c%N)+.5)*6,cz=((c/N|0)+.5)*6,ax=LOW[c]===1;
      for(const sg of[-1,1]){const P=k=>ax?[cx+sg,cz+k*h]:[cx+k*h,cz+sg],val=k=>{const q=P(k);return F[Math.round(q[1]/h)*n1+Math.round(q[0]/h)]};if(val(0)<=0)continue;
        let a=0,b=0;while(a>-6&&val(a-1)>0)a--;while(b<6&&val(b+1)>0)b++;
        const cr=(k1,k2)=>{const v1=val(k1),v2=val(k2),t=v1/(v1-v2),p1=P(k1),p2=P(k2);return[p1[0]+(p2[0]-p1[0])*t,p1[1]+(p2[1]-p1[1])*t]};
        const pts=[];if(a>-6)pts.push(cr(a,a-1));for(let k=a;k<=b;k++)pts.push(P(k));if(b<6)pts.push(cr(b,b+1));
        for(let k=0;k<pts.length-1;k++)quadCol(CW[c],pts[k],pts[k+1],ax?[sg,0]:[0,sg],LINT)}}}
  const mk=(T,mat)=>{if(!T.P.length)return null;dispArr(T.P,false);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(T.P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T.U,2));g.computeVertexNormals();g.computeBoundingSphere();const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;world.add(m);return m};
  cellMeshes=[];for(let c=0;c<N*N;c++)cellMeshes.push([mk(CW[c],matRock),mk(CF[c],matFloor)].filter(Boolean));

  const r=rng(seedNum^0x5bd1),blocks=[];for(let i=0;i<GW*GW;i++)if(open[i])blocks.push(i);
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),sc=new THREE.Vector3(),ps=new THREE.Vector3();
  const rocks=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),matRock,blocks.length);let rc=0;
  const stal=new THREE.ConeGeometry(1,1,5);stal.rotateX(Math.PI);stal.translate(0,-.5,0);
  const stals=new THREE.InstancedMesh(stal,matRock,blocks.length);let sc2=0;
  if(NF){const cap=blocks.length,W6=N*6;for(let k=0;k<cap*3;k++){const x=r()*W6,z=r()*W6,f=NF.f(x,z);
    if(f>.05&&f<.4&&r()<.5&&rc<cap){const rad=.1+r()*.22;e.set(r()*3,r()*3,r()*3);q.setFromEuler(e);sc.set(rad,rad*(.6+r()*.5),rad);ps.set(x,rad*.2,z);m4.compose(ps,q,sc);rocks.setMatrixAt(rc++,m4)}
    else if(f>.5&&r()<.3&&sc2<cap&&Math.hypot(x-hx,z-hz)>1.8){e.set(0,r()*3,0);q.setFromEuler(e);const rr=.06+r()*.1;sc.set(rr,.35+r()*.75,rr);ps.set(x,CEIL+.3,z);m4.compose(ps,q,sc);stals.setMatrixAt(sc2++,m4)}}}
  else for(const b of blocks){const bx=b%GW,bz=b/GW|0;
    const sides=[0,1,2,3].filter(d=>solid(bx+DX[d],bz+DY[d]));
    if(sides.length&&r()<.45){const d=sides[Math.floor(r()*sides.length)],rad=.1+r()*.2;
      const along=(r()-.5)*1.4,px=bx*B+B/2+DX[d]*(B/2-rad*.6)+(DX[d]?0:along),pz=bz*B+B/2+DY[d]*(B/2-rad*.6)+(DY[d]?0:along);
      e.set(r()*3,r()*3,r()*3);q.setFromEuler(e);sc.set(rad,rad*(.6+r()*.5),rad);ps.set(px,rad*.2,pz);m4.compose(ps,q,sc);rocks.setMatrixAt(rc++,m4)}
    if(r()<.35&&Math.hypot(bx*B+1-hx,bz*B+1-hz)>1.8){e.set(0,r()*3,0);q.setFromEuler(e);const rr=.06+r()*.1;sc.set(rr,.35+r()*.75,rr);ps.set(bx*B+.4+r()*1.2,CEIL+.3,bz*B+.4+r()*1.2);m4.compose(ps,q,sc);stals.setMatrixAt(sc2++,m4)}}
  rocks.count=rc;stals.count=sc2;rocks.castShadow=rocks.receiveShadow=stals.castShadow=stals.receiveShadow=true;world.add(rocks,stals);

  water=new THREE.Mesh(new THREE.PlaneGeometry(1600,1600),matWater);water.rotation.x=-Math.PI/2;water.position.set(MOUTH.ex,-.06,MOUTH.ez);texWater.repeat.set(400,400);water.receiveShadow=true;world.add(water);

  const cc=c=>({x:((c%N)*3+1.5)*B,z:((c/N|0)*3+1.5)*B});
  FIN=cc(maze.finish);
  {const [sx,sz]=toW(4.6,-.5),[mx,mz]=toW(.9,-.7);START={x:sx,z:sz,yaw:Math.atan2(MOUTH.ox,MOUTH.oz)};MENUCAM={x:mx,z:mz,yaw:Math.atan2(-MOUTH.ox,-MOUTH.oz)}}
  buildOutside(seedNum);
  beam=new THREE.Mesh(new THREE.CylinderGeometry(.8,1.3,CEIL,14,1,true),new THREE.MeshBasicMaterial({color:0xbcd6ff,transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  beam.position.set(FIN.x,CEIL/2,FIN.z);world.add(beam);
  {// the shaft up through the rock and a patch of night sky at the top
    const SH=2.5,cg=new THREE.CylinderGeometry(1.45,1.85,SH+.35,14,5,true),pa=cg.attributes.position;
    for(let k=0;k<pa.count;k++){const x=pa.getX(k),y=pa.getY(k),z=pa.getZ(k),a=Math.atan2(z,x),j=1+(fbm(a*2.3+seedNum%50,y*.9,1.3,71)-.5)*.25;pa.setXYZ(k,x*j,y,z*j)}
    cg.computeVertexNormals();const ch=new THREE.Mesh(cg,matRock.clone());ch.material.side=THREE.BackSide;ch.position.set(FIN.x,CEIL+(SH-.35)/2,FIN.z);ch.receiveShadow=true;world.add(ch);
    const sky=new THREE.Mesh(new THREE.CircleGeometry(1.75,20),new THREE.MeshBasicMaterial({map:SKYTEX,fog:false}));sky.rotation.x=Math.PI/2;sky.position.set(FIN.x,CEIL+SH-.05,FIN.z);world.add(sky)
    const ml=new THREE.PointLight(0x8fa8e0,1.9,6,1.1);ml.position.set(FIN.x+.2,CEIL+1.3,FIN.z-.15);world.add(ml)}
  const exitLight=new THREE.PointLight(0x9cc0ff,2.2,11,1.4);exitLight.position.set(FIN.x,2.7,FIN.z);
  exitLight.castShadow=true;exitLight.shadow.mapSize.set(512,512);exitLight.shadow.camera.near=.1;exitLight.shadow.camera.far=12;exitLight.shadow.bias=-.004;exitLight.shadow.normalBias=.05;exitLight.shadow.autoUpdate=false;exitLight.shadow.needsUpdate=true;world.add(exitLight);
  {let fd=0;for(let d=0;d<4;d++)if(maze.mask[maze.finish]>>d&1){fd=d;break}chestPlace(FIN.x-DX[fd]*.35,FIN.z-DY[fd]*.35,Math.atan2(DX[fd],DY[fd])+(h3(maze.finish,7,7,seedNum%997)-.5)*.6)}   // facing the way in, lid open
  const dg=new THREE.BufferGeometry(),dp=new Float32Array(240);for(let i=0;i<80;i++){const a=r()*7,rr=r()*.9;dp[i*3]=FIN.x+Math.cos(a)*rr;dp[i*3+1]=r()*CEIL;dp[i*3+2]=FIN.z+Math.sin(a)*rr}
  dg.setAttribute('position',new THREE.BufferAttribute(dp,3));dust=new THREE.Points(dg,new THREE.PointsMaterial({color:0xd6e6ff,size:.045,transparent:true,opacity:.7}));world.add(dust);
}

