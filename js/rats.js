// The rat packs. Tuning: RC.
// ================= Rats =================
// packs that scurry the tunnels in bursts. 360 degree sight blocked only by rock: they stare at you from a distance,
// bolt when you get close (or slip past you if you've cornered them), shy away from the Lamplighter,
// and when the tide turns they all run for the mouth and swim out to sea.
const RC={sight:14,flee:6,fleeRun:9,monFear:6,dart:3.4,bolt:8,leave:3.0,swim:1.3,r:.12,calm:22};   // bolt: scatter speed (your run is 5.2)
const RATS={list:[],g:new THREE.Group(),Ds:null,sqT:0,cnt:{}};scene.add(RATS.g);
const ratMat=new THREE.MeshPhongMaterial({color:0x3b2f28,shininess:6,flatShading:true});
const ratTailMat=new THREE.MeshPhongMaterial({color:0x7a5a4e,shininess:4,flatShading:true});
const RATGEO=(()=>{const parts=[],add=(g,m)=>{g=g.index?g.toNonIndexed():g;g.applyMatrix4(m);parts.push(g)},M4=()=>new THREE.Matrix4();
  add(new THREE.SphereGeometry(.07,7,5),M4().compose(new THREE.Vector3(0,.07,0),new THREE.Quaternion(),new THREE.Vector3(1,.82,2.1)));
  add(new THREE.ConeGeometry(.046,.13,6).rotateX(Math.PI/2),M4().makeTranslation(0,.072,.2));
  for(const sx of[-1,1])add(new THREE.SphereGeometry(.022,4,3),M4().compose(new THREE.Vector3(sx*.032,.112,.152),new THREE.Quaternion(),new THREE.Vector3(1,1,.45)));
  for(const sx of[-1,1])for(const sz of[-1,1])add(new THREE.BoxGeometry(.022,.05,.03),M4().makeTranslation(sx*.045,.022,sz*.085));
  let n=0;for(const g of parts)n+=g.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3);let o=0;
  for(const g of parts){pos.set(g.attributes.position.array,o*3);nor.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));return g})();
const RATTAIL=new THREE.CylinderGeometry(.006,.014,.3,4).rotateX(Math.PI/2).translate(0,0,-.15);
const RAT_EYES=(()=>{const n=2*80,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setDrawRange(0,0);
  const m=new THREE.PointsMaterial({size:1,sizeAttenuation:false,vertexColors:true,fog:false,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  const p=new THREE.Points(g,m);p.frustumCulled=false;p.renderOrder=5;scene.add(p);return p})();
const RATDBG={wander:[.42,1,.54],stare:[1,.88,.29],flee:[1,.23,.19],dash:[1,.25,1],leave:[.3,.75,1]};
const players=()=>[P];   // one player for now; rats look at whoever is closest
function clearRats(){for(const r of RATS.list)RATS.g.remove(r.o);RATS.list=[];RAT_EYES.geometry.setDrawRange(0,0)}
function ratFree(x,z,r){if(RATS.sea&&MOUTH){loc(x,z);if(LU>WALKU-.6&&Math.abs(LV)<9)return true}return !hits(x,z,r||RC.r)}
// walking distances over the 2 m sub-grid (8-way, no corner cutting): a flow field rats follow so they never wedge on rock
function subFlow(ti,tj){const n=GW*GW,D=new Int32Array(n).fill(-1),q=new Int32Array(n);let h=0,t=0;const s0=tj*GW+ti;if(ti<0||tj<0||ti>=GW||tj>=GW||!open[s0])return D;D[s0]=0;q[t++]=s0;
  while(h<t){const c=q[h++],i=c%GW,j=c/GW|0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=GW||nj>=GW)continue;const nc=nj*GW+ni;
    if(!open[nc]||D[nc]>=0||(di&&dj&&(!open[j*GW+ni]||!open[nj*GW+i])))continue;D[nc]=D[c]+1;q[t++]=nc}}return D}
function nearOpen(x,z,D){const i0=Math.floor(x/2),j0=Math.floor(z/2);let b=-1,bd=1e9;
  for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){const i=i0+di,j=j0+dj;if(i<0||j<0||i>=GW||j>=GW)continue;const c=j*GW+i;if(!open[c]||(D&&D[c]<0))continue;const d=Math.hypot(x-(i+.5)*2,z-(j+.5)*2);if(d<bd){bd=d;b=c}}return b}
// next point to head for along a flow field; null once at the goal sub-cell
function flowTarget(r,D){const i=Math.floor(r.x/2),j=Math.floor(r.z/2),c=j*GW+i;
  if(i<0||j<0||i>=GW||j>=GW||!open[c]||D[c]<0){const n=nearOpen(r.x,r.z,D);if(n<0)return null;return{x:(n%GW+.5)*2,z:((n/GW|0)+.5)*2}}
  if(D[c]===0)return null;let b=-1,bd=1e9;
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=GW||nj>=GW)continue;const nc=nj*GW+ni;
    if(!open[nc]||D[nc]!==D[c]-1||(di&&dj&&(!open[j*GW+ni]||!open[nj*GW+i])))continue;const d=Math.hypot(r.x-(ni+.5)*2,r.z-(nj+.5)*2);if(d<bd){bd=d;b=nc}}
  if(b<0)return null;return{x:(b%GW+.5)*2+r.ox*.35,z:((b/GW|0)+.5)*2+r.oz*.35}}
// step then push back out of rock along the surface, so they slide round bulges in natural tunnels instead of stopping
const _rpt={x:0,z:0};
function ratStep(r,tx,tz,spd,dt){const dx=tx-r.x,dz=tz-r.z,L=Math.hypot(dx,dz);if(L<.02)return;const st=Math.min(L,spd*dt);
  _rpt.x=r.x+dx/L*st;_rpt.z=r.z+dz/L*st;resolve(_rpt,RC.r);if(clearance(_rpt.x,_rpt.z,RC.r)>=-.01){r.x=_rpt.x;r.z=_rpt.z;r.want=Math.atan2(dx,dz)}else ratMove(r,dx/L*st,dz/L*st);r.spd=spd}
function spawnRats(){clearRats();if(!M)return;const N=M.N,D=bfsFrom(M,M.start);RATS.Ds=D;{const sb=M.start;RATS.flowMouth=subFlow((sb%N)*3+1+DX[MOUTH.d],(sb/N|0)*3+1+DY[MOUTH.d])}const cs=[];
  for(let c=0;c<N*N;c++)if(M.foot[c]&&D[c]>=2&&c!==M.finish)cs.push(c);
  const packs=clamp(Math.round(cs.length/70),1,4);
  for(let p=0;p<packs&&cs.length&&RATS.list.length<76;p++){const c=cs.splice(Math.floor(Math.random()*cs.length),1)[0],cc=cellC(c),n=7+Math.floor(Math.random()*6);
    const pk={cell:c,prev:-1,tx:cc.x,tz:cc.z,t:4+Math.random()*6};
    for(let i=0;i<n;i++){let x=cc.x,z=cc.z;for(let k=0;k<20;k++){const tx=cc.x+(Math.random()-.5)*1.6,tz=cc.z+(Math.random()-.5)*1.6;if(ratFree(tx,tz)){x=tx;z=tz;break}}
      const o=new THREE.Group();o.rotation.order='YXZ';const body=new THREE.Mesh(RATGEO,ratMat),tail=new THREE.Mesh(RATTAIL,ratTailMat);tail.position.set(0,.06,-.13);o.add(body,tail);
      const sc=.8+Math.random()*.45;o.scale.setScalar(sc);RATS.g.add(o);
      RATS.list.push({o,tail,x,z,y:0,yaw:Math.random()*6.28,want:0,pitch:0,st:'wander',pk,ox:(Math.random()-.5)*1.1,oz:(Math.random()-.5)*1.1,
        burst:0,rest:Math.random()*1.5,stT:0,losT:Math.random()*.2,los:false,seeD:99,thr:null,fleeCell:-1,dash:null,leaveD:Math.random()*7,lv:(Math.random()-.5)*1.4,
        sq:0,ph:Math.random()*6,fade:1,swim:false,spd:0,gone:false,sc})}}
  RATS.g.visible=true}
function squeak(x,z,a){if(!AC||RATS.sqT>0)return;const d=Math.hypot(x-P.x,z-P.z);if(d>16)return;RATS.sqT=.12;
  try{const t=AC.currentTime,dest=panTo(x,z),n=1+Math.floor(Math.random()*3),v=a/(1+d*.35);
    for(let i=0;i<n;i++){const o=AC.createOscillator(),g=AC.createGain(),t0=t+i*(.05+Math.random()*.04),f=3200+Math.random()*2600;o.type='triangle';
      o.frequency.setValueAtTime(f,t0);o.frequency.exponentialRampToValueAtTime(f*(1.15+Math.random()*.4),t0+.025);o.frequency.exponentialRampToValueAtTime(f*.8,t0+.06);
      g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(.05*v,t0+.006);g.gain.exponentialRampToValueAtTime(.0001,t0+.07);o.connect(g).connect(dest);o.start(t0);o.stop(t0+.09)}}catch(e){}}
// step with scatter: if straight is blocked, try angled steps so they skitter round things instead of stopping
function ratMove(r,dx,dz){const L=Math.hypot(dx,dz);if(L<1e-5)return true;
  if(!ratFree(r.x,r.z)){const c0=clearance(r.x,r.z,RC.r);let best=null,bc=c0;for(let a=0;a<6.28;a+=.785){const nx=r.x+Math.sin(a)*L,nz=r.z+Math.cos(a)*L,c=clearance(nx,nz,RC.r)+((Math.sin(a)*dx+Math.cos(a)*dz)/L)*.02;if(c>bc){bc=c;best=[nx,nz]}}if(best){r.x=best[0];r.z=best[1];return false}}
  for(const a of[0,.45,-.45,.9,-.9,1.4,-1.4]){const c=Math.cos(a),s=Math.sin(a),mx=dx*c-dz*s,mz=dx*s+dz*c,nx=r.x+mx,nz=r.z+mz;
    if(ratFree(nx,nz)){r.x=nx;r.z=nz;r.want=Math.atan2(mx,mz);return a===0}}
  return false}
// head for a point, routing through cell centres when rock is in the way
function ratGoto(r,tx,tz,spd,dt){let wx=tx,wz=tz;if(!clearPath(r.x,r.z,tx,tz,.1)){const mc=cellOf(r.x,r.z);if(mc>=0){const c=cellC(mc);if(Math.hypot(c.x-r.x,c.z-r.z)>.3){wx=c.x;wz=c.z}}}
  const dx=wx-r.x,dz=wz-r.z,L=Math.hypot(dx,dz);if(L<.02)return L;const s=Math.min(L,spd*dt);ratMove(r,dx/L*s,dz/L*s);r.spd=s/Math.max(dt,1e-3);return L}
function pickFlee(r,T){const mc=cellOf(r.x,r.z);if(mc<0)return -1;const tdx=T.x-r.x,tdz=T.z-r.z,td=Math.hypot(tdx,tdz);let best=-1,bs=-1e9;
  for(const n of [mc,...nbrs(mc)]){const c=cellC(n),cx=c.x-r.x,cz=c.z-r.z,cl=Math.hypot(cx,cz);
    const away=Math.hypot(c.x-T.x,c.z-T.z);if(n!==mc&&cl>.3){const t=clamp(((T.x-r.x)*cx+(T.z-r.z)*cz)/(cl*cl),0,1);if(Math.hypot(r.x+cx*t-T.x,r.z+cz*t-T.z)<1.1)continue}   // that way runs into the threat
    if(n===mc&&away<td+.5)continue;const sc=away+(n===mc?-2:0);if(sc>bs){bs=sc;best=n}}
  return best}
function ratThreat(r){let best=null,bd=1e9;
  for(const p of players()){const d=Math.hypot(p.x-r.x,p.z-r.z);if(d<bd){bd=d;best={x:p.x,z:p.z,d,mon:false,run:G.spdNow>3.6}}}
  if(MON.ready&&MON.obj.visible){const d=Math.hypot(MON.x-r.x,MON.z-r.z);if(d<RC.monFear&&(d<bd||d<2.5))best={x:MON.x,z:MON.z,d,mon:true,run:MON.spd>2.5}}
  return best}
function startFlee(r,T){r.thr={x:T.x,z:T.z};r.st='flee';r.stT=0;r.fleeCell=pickFlee(r,T);r.dash=null;
  if(r.fleeCell<0){const px=-(T.z-r.z),pz=T.x-r.x,pl=Math.hypot(px,pz)||1,side=clearance(r.x+px/pl*.6,r.z+pz/pl*.6,.1)>clearance(r.x-px/pl*.6,r.z-pz/pl*.6,.1)?1:-1;
    r.st='dash';r.dash={sx:r.x,sz:r.z,side}}
  if(Math.random()<.7)squeak(r.x,r.z,1)}
function updateRats(dt){if(!RATS.list.length)return;RATS.sqT=Math.max(0,RATS.sqT-dt);const lv=G.level,tide=G.t>=G.grace,cnt={wander:0,stare:0,flee:0,dash:0,leave:0,gone:0};
  // packs drift from cell to cell
  const pks=new Set();for(const r of RATS.list)if(r.st==='wander')pks.add(r.pk);
  for(const pk of pks){pk.t-=dt;if(pk.t<=0){const o=nbrs(pk.cell).filter(n=>n!==pk.prev),nx=o.length?o[Math.floor(Math.random()*o.length)]:pk.prev>=0?pk.prev:pk.cell;
      pk.prev=pk.cell;pk.cell=nx;const c=cellC(nx);pk.tx=c.x;pk.tz=c.z;pk.t=5+Math.random()*9}}
  for(const r of RATS.list){if(r.gone){cnt.gone++;continue}r.stT+=dt;r.sq=Math.max(0,r.sq-dt);r.spd=0;
    const T=ratThreat(r);r.losT-=dt;if(r.losT<=0){r.losT=.18+Math.random()*.08;r.los=!!T&&T.d<(T.mon?RC.monFear:RC.sight)&&clearPath(r.x,r.z,T.x,T.z,.05)}
    if(tide&&r.st!=='leave'&&G.t>=G.grace+r.leaveD){r.st='leave';r.stT=0;if(Math.random()<.5)squeak(r.x,r.z,.8)}
    const scary=T&&(T.d<1.3||(r.los&&(T.mon?T.d<RC.monFear:T.d<(T.run?RC.fleeRun:RC.flee))));
    if(r.st==='wander'||r.st==='stare'){
      if(scary)startFlee(r,T);
      else if(T&&!T.mon&&r.los){if(r.st!=='stare'){r.st='stare';r.stT=0}}
      else if(r.st==='stare'&&r.stT>1.5&&!r.los){r.st='wander';r.stT=0}}
    if(r.st==='wander'){const gx=r.pk.tx+r.ox,gz=r.pk.tz+r.oz,gd=Math.hypot(gx-r.x,gz-r.z);
      if(r.rest>0){r.rest-=dt;if(Math.random()<dt*.8)r.want=r.yaw+(Math.random()-.5)*1.6}
      else{r.burst-=dt;const pk=r.pk;if(pk.flowC!==pk.cell){pk.flowC=pk.cell;pk.flow=subFlow(Math.floor(pk.tx/2),Math.floor(pk.tz/2))}
        const f=pk.flow?flowTarget(r,pk.flow):null,sp=RC.dart*(.75+.35*Math.sin(r.ph*3));if(f)ratStep(r,f.x,f.z,sp,dt);else ratStep(r,gx,gz,sp,dt);if(r.burst<=0||gd<.25){r.rest=gd<.4?.6+Math.random()*2.2:.15+Math.random()*.9;r.burst=.25+Math.random()*.7}}}
    else if(r.st==='stare'){r.want=Math.atan2(T.x-r.x,T.z-r.z);if(r.sq<=0&&Math.random()<dt*.15){squeak(r.x,r.z,.35);r.sq=3}}
    else if(r.st==='flee'){if(T&&r.los){r.thr.x=T.x;r.thr.z=T.z}
      const mc=cellOf(r.x,r.z);let tx,tz;if(r.fleeCell>=0){const c=cellC(r.fleeCell);tx=c.x+r.ox*.6;tz=c.z+r.oz*.6;if(Math.hypot(tx-r.x,tz-r.z)<.5||(mc===r.fleeCell&&r.stT>.4)){r.fleeCell=pickFlee(r,r.thr)}}
      if(r.fleeCell<0){if(Math.hypot(r.thr.x-r.x,r.thr.z-r.z)>RC.flee){r.st='wander';r.stT=0;r.rest=1;continue}startFlee(r,r.thr)}else ratGoto(r,tx,tz,RC.bolt*(.9+.2*Math.sin(r.ph)),dt);
      const d=Math.hypot(r.thr.x-r.x,r.thr.z-r.z);if(((r.stT>4&&d>RC.calm)||(r.stT>8&&!r.los&&d>RC.calm*.6))&&!(T&&T.d<RC.flee)){r.st='wander';r.stT=0;r.rest=.8+Math.random();if(cellOf(r.x,r.z)>=0){r.pk.cell=cellOf(r.x,r.z);const c=cellC(r.pk.cell);r.pk.tx=c.x;r.pk.tz=c.z;r.pk.t=6+Math.random()*5}}}
    else if(r.st==='dash'){const th=T&&!T.mon?T:r.thr,ax=th.x-r.dash.sx,az=th.z-r.dash.sz,al=Math.hypot(ax,az)||1,ux=ax/al,uz=az/al,px=-uz*r.dash.side,pz=ux*r.dash.side;
      const along=(r.x-th.x)*ux+(r.z-th.z)*uz;   // >0 once we're past them
      const tight=(r.dash.stuck||0)>.5,off=tight?.38:.75,mind=tight?.28:.45;   // no room? brush right past your legs
      const tx=along<-.2?th.x+px*off-ux*.15:th.x+px*.6+ux*2.2,tz=along<-.2?th.z+pz*off-uz*.15:th.z+pz*.6+uz*2.2;
      {const dx=tx-r.x,dz=tz-r.z,L=Math.hypot(dx,dz)||1,st=Math.min(L,RC.bolt*.85*dt);ratMove(r,dx/L*st,dz/L*st);r.spd=RC.bolt*.85}const dd=Math.hypot(r.x-th.x,r.z-th.z);if(dd<mind){const nx=th.x+(r.x-th.x)/dd*mind,nz=th.z+(r.z-th.z)/dd*mind;if(ratFree(nx,nz)){r.x=nx;r.z=nz}}
      r.dash.pt=(r.dash.pt||0)+dt;if(r.dash.pt>.4){if(along-(r.dash.pa??-9)<.12){r.dash.stuck=(r.dash.stuck||0)+.4;if(r.dash.stuck>1.3){r.dash.side=-r.dash.side;r.dash.stuck=.5}}r.dash.pt=0;r.dash.pa=along}
      if(along>1.2||r.stT>4){r.thr={x:th.x,z:th.z};r.st='flee';r.stT=0;r.fleeCell=pickFlee(r,r.thr)}}
    else if(r.st==='leave'){loc(r.x,r.z);const u=LU,v=LV,spd=r.swim?RC.swim:RC.leave,outside=(u>-.6&&Math.abs(v)<2.5)||inCove(u,v)||(u>WALKU-.4&&Math.abs(v)<12);let tx,tz;
      if(outside&&u>WALKU-.4){const w=toW(u+3,v+r.lv*.8);tx=w[0];tz=w[1];const dx=tx-r.x,dz=tz-r.z,L=Math.hypot(dx,dz);r.x+=dx/L*spd*dt;r.z+=dz/L*spd*dt;r.want=Math.atan2(dx,dz);r.spd=spd;
        if(u>WALKU+2)r.fade-=dt*.35;if(r.fade<=0){r.gone=true;r.o.visible=false;cnt.gone++;continue}}
      else{if(outside){const w=toW(WALKU+1,clamp(v*.5+r.lv,-2.5,2.5));tx=w[0];tz=w[1]}
        else{const f=flowTarget(r,RATS.flowMouth);if(f){tx=f.x;tz=f.z}else{const w=toW(.5,r.lv*.5);tx=w[0];tz=w[1]}}
        // slip round the player or the Lamplighter if they're in the way
        if(T&&T.d<1.4){const dx=tx-r.x,dz=tz-r.z,L=Math.hypot(dx,dz)||1,ahead=((T.x-r.x)*dx+(T.z-r.z)*dz)/L;if(ahead>0){const px=-dz/L,pz=dx/L,sd=((T.x-r.x)*px+(T.z-r.z)*pz)>0?-1:1;tx=T.x+px*sd*.7+dx/L*1.2;tz=T.z+pz*sd*.7+dz/L*1.2}}
        if(outside){RATS.sea=true;const dx=tx-r.x,dz=tz-r.z,L=Math.hypot(dx,dz)||1,st=Math.min(L,spd*dt);ratMove(r,dx/L*st,dz/L*st);r.spd=spd;RATS.sea=false}else ratStep(r,tx,tz,spd,dt);if(r.stT>.2&&r.spd<.05&&Math.random()<dt*2)r.ox=(Math.random()-.5)*1.1}}
    // watchdog: a rat that should be moving but hasn't for a few seconds gets eased back onto open ground
    r.wdT=(r.wdT||0)+dt;if(r.wdT>1.2){const mv=Math.hypot(r.x-(r.wdX??r.x+1),r.z-(r.wdZ??0)),busy=r.st==='leave'||r.st==='flee'||r.st==='dash'||(r.st==='wander'&&r.rest<=0);
      r.wdN=busy&&mv<.15?(r.wdN||0)+1:0;r.wdT=0;r.wdX=r.x;r.wdZ=r.z;
      if(r.wdN>=2){r.wdN=0;const n=nearOpen(r.x,r.z,RATS.flowMouth);if(n>=0){const cx=(n%GW+.5)*2,cz=((n/GW|0)+.5)*2,d=Math.hypot(cx-r.x,cz-r.z);if(d>.05){const k=Math.min(1,.6/d);r.x+=(cx-r.x)*k;r.z+=(cz-r.z)*k}}
        if(r.st==='flee'||r.st==='dash'){r.st='wander';r.stT=0;r.rest=.5}}}
    // keep a little space from packmates
    for(const q of RATS.list){if(q===r||q.gone||q.pk!==r.pk)continue;const dx=r.x-q.x,dz=r.z-q.z,d=Math.hypot(dx,dz);if(d<.24&&d>1e-4){const k=(.24-d)*.5;const nx=r.x+dx/d*k,nz=r.z+dz/d*k;if(ratFree(nx,nz)){r.x=nx;r.z=nz}}}
    cnt[r.st]++;
    // water: tread on the surface once it's deeper than their legs
    loc(r.x,r.z);const sea=MOUTH&&LU>WALKU-.4&&Math.abs(LV)<12;r.swim=lv>.09||sea;const gy=r.swim?Math.max(lv,sea?lv:0)-.045-(sea&&LU>WALKU+2?(1-r.fade)*.25:0):0;r.y+=(gy-r.y)*Math.min(1,dt*6);
    let da=r.want-r.yaw;da=Math.atan2(Math.sin(da),Math.cos(da));r.yaw+=da*Math.min(1,dt*(r.st==='stare'?6:14));
    const close=r.st==='stare'&&T?clamp(1-(T.d-RC.flee)/4,0,1):0;r.pitch+=((r.swim?-.05:-.55*close)-r.pitch)*Math.min(1,dt*5);
    r.ph+=dt*(r.spd>.1?r.spd*9:1);const bob=r.swim?Math.sin(r.ph*.7)*.01:r.spd>.1?Math.abs(Math.sin(r.ph))*.014:0;
    r.o.position.set(r.x,r.y+bob,r.z);r.o.rotation.set(r.pitch,r.yaw,0);r.tail.rotation.y=Math.sin(T*(r.spd>.1||r.swim?13:3)+r.ph)*(r.spd>.1||r.swim?.45:.18);r.tail.rotation.x=r.pitch*-.8;
    r.o.visible=Math.abs(r.x-P.x)<34&&Math.abs(r.z-P.z)<34}
  RATS.cnt=cnt;
  // eyes: eyeshine is brightest when a rat faces you, and isn't dimmed by fog
  const pa=RAT_EYES.geometry.attributes.position,ca=RAT_EYES.geometry.attributes.color;let k=0;
  for(const r of RATS.list){if(r.gone||!r.o.visible)continue;const sy=Math.sin(r.yaw),cy=Math.cos(r.yaw),cp=Math.cos(r.pitch),sp=Math.sin(r.pitch),s=r.sc;
    const fwd=.2*s,up=.095*s;const ex=r.x+sy*(fwd*cp),ez=r.z+cy*(fwd*cp),ey=r.y+up-fwd*sp;
    const vx=camera.position.x-ex,vy=camera.position.y-ey,vz=camera.position.z-ez,vl=Math.hypot(vx,vy,vz)||1,face=Math.max(0,(sy*cp*vx-sp*vy+cy*cp*vz)/vl);
    let b=(.22+.78*Math.pow(face,1.5))*r.fade;if(r.st==='stare')b=Math.max(b,.85*r.fade);
    const c=G.debug?RATDBG[r.st]||[1,1,1]:[1,.42,.12];
    for(const sx of[-1,1]){const lx=cy*sx*.024*s,lz=-sy*sx*.024*s;pa.setXYZ(k,ex+lx,ey,ez+lz);ca.setXYZ(k,c[0]*b,c[1]*b,c[2]*b);k++}}
  pa.needsUpdate=true;ca.needsUpdate=true;RAT_EYES.geometry.setDrawRange(0,k)}

