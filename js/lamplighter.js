// The Lamplighter: loading, senses, behaviour, the grab, and the debug view. Tuning: MC and MJ.
const cellC=c=>({x:((c%M.N)*3+1.5)*B,z:((c/M.N|0)*3+1.5)*B});
const cellAt=(x,z)=>{const N=M.N,i=Math.floor(x/(3*B)),j=Math.floor(z/(3*B));return(i<0||j<0||i>=N||j>=N)?-1:j*N+i};
function nearMeshes(){const N=M.N,ci=Math.floor(P.x/(3*B)),cj=Math.floor(P.z/(3*B)),out=[];
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const x=ci+i,z=cj+j;if(x<0||z<0||x>=N||z>=N)continue;out.push(...cellMeshes[z*N+x])}
  if(MOUTH&&Math.hypot(P.x-MOUTH.ex,P.z-MOUTH.ez)<20)out.push(...outMeshes);return out}
function bfsFrom(mz,s){const N=mz.N,D=new Int16Array(N*N).fill(-1),q=[s];D[s]=0;for(let h=0;h<q.length;h++){const c=q[h];for(let d=0;d<4;d++)if(mz.mask[c]>>d&1){const n=c+DX[d]+DY[d]*N;if(D[n]<0){D[n]=D[c]+1;q.push(n)}}}return D}

function loadMonster(){
  if(!THREE.GLTFLoader){console.warn('GLTFLoader missing');return}
  const onLoad=gl=>{
    const o=gl.scene;o.scale.setScalar(.92);
    o.traverse(m=>{if(!m.isMesh)return;m.frustumCulled=false;m.receiveShadow=true;const mt=m.material;
      if(mt.map){mt.map.magFilter=THREE.NearestFilter;mt.map.minFilter=THREE.NearestFilter;mt.map.needsUpdate=true}
      if(mt.name==='LanternGlow'){mt.emissive=new THREE.Color(0xffb04a);mt.emissiveIntensity=2.4}});
    o.updateMatrixWorld(true);
    const head=o.getObjectByName('head'),gp=o.localToWorld(new THREE.Vector3(0,2.39,.68));
    const L=new THREE.PointLight(0xffb866,1.5,7,1.8);L.castShadow=true;L.shadow.mapSize.set(256,256);L.shadow.camera.near=.1;L.shadow.camera.far=8;L.shadow.bias=-.005;L.shadow.normalBias=.05;
    if(head){head.worldToLocal(gp);L.position.copy(gp);head.add(L)}else{L.position.set(0,2.39,.68);o.add(L)}
    const bn=n=>o.getObjectByName(n)||o.getObjectByName(n.replace(/[.]/g,''))||o.getObjectByName(n.replace(/[.]/g,'_'));MON.bones={hips:bn('hips'),spine:bn('spine'),chest:bn('chest'),neck:bn('neck'),head:bn('head'),uaL:bn('upper_arm.L'),faL:bn('forearm.L'),hdL:bn('hand.L'),uaR:bn('upper_arm.R'),faR:bn('forearm.R'),hdR:bn('hand.R'),thL:bn('thigh.L'),shL:bn('shin.L'),thR:bn('thigh.R'),shR:bn('shin.R')};
    MON.rest={};MON.base={};for(const k in MON.bones)if(MON.bones[k]){MON.rest[k]=MON.bones[k].quaternion.clone();MON.base[k]=MON.bones[k].quaternion.clone()}MON.hipY=MON.bones.hips?MON.bones.hips.position.y:1.22;
    MON.light=L;MON.mixer=new THREE.AnimationMixer(o);gl.animations.forEach(c=>MON.acts[c.name]=MON.mixer.clipAction(c));
    MON.obj=o;o.visible=false;scene.add(o);MON.ready=true;
    if(G.phase==='play'||G.phase==='paused')spawnMonster();
  };
  fetch('lamplighter.glb.txt').then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.text()}).then(t=>{
    const bin=atob(t.trim()),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
    new THREE.GLTFLoader().parse(u.buffer,'',onLoad,err=>console.warn('Monster failed to parse',err))}).catch(err=>console.warn('Monster failed to load',err));
}
// ================= the Lamplighter: senses and behaviour =================
// Tuning. Player speeds for reference: walk 3.0 m/s, run 5.2, crouch 1.35.
const MC={
  walk:1.15,                 // stalking pace (m/s)
  huntSpeed:2.3,             // searching pace he settles into
  huntDecay:12,              // seconds to slow from chase speed down to huntSpeed
  chaseStart:1.8,chaseMax:4.3,chaseAccel:.75,  // chase ramps up but stays below a running player
  sight:8.5,                 // how far he sees you by your lantern's glow (m)
  fov:55*Math.PI/180,        // half-angle of his vision cone
  lanternMul:1.6,crouchMul:.6,underMul:.35,
  near:2.6,                  // inside this he notices you whichever way he faces
  instant:1.5,               // inside this (with a clear line) he knows at once
  beamAngle:16*Math.PI/180,beamRange:16,  // pointing a raised lantern at him
  hear:{run:8,walk:4,crouch:1.2,swim:5,scratch:6},
  underSee:4,                // while you're underwater he can only see you this close, even mid-chase
  roarCD:40,                 // seconds before he roars again
  alertTime:1.8,loseTime:5,huntTime:28,investigateTime:14,
  guess:.55,                 // chance he takes the right branch at a junction while hunting
  grab:1.55                  // reach (m)
};
function monPlay(n,fade){if(MON.cur===n||!MON.acts[n])return;const a=MON.acts[n],f=fade??.35;a.reset().setEffectiveWeight(1).fadeIn(f).play();if(MON.cur&&MON.acts[MON.cur])MON.acts[MON.cur].fadeOut(f);MON.cur=n}
const cellOf=(x,z)=>{if(!M)return -1;if(MOUTH){loc(x,z);if(inCove(LU,LV))return M.start}const c=cellAt(x,z);return c>=0&&M.foot[c]?c:-1};
const nbrs=c=>{const N=M.N,o=[];for(let d=0;d<4;d++)if(M.mask[c]>>d&1)o.push(c+DX[d]+DY[d]*N);return o};
// walking distances from a cell, kept until the cell or the cave changes
const distCache=()=>{let m=null,c=-1,D=null;return s=>{if(m!==M||c!==s){m=M;c=s;D=bfsFrom(M,s)}return D}};
const distTo=distCache(),voiceDist=distCache();
function clearPath(ax,az,bx,bz,r){const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),n=Math.max(1,Math.ceil(L/.28));for(let i=1;i<=n;i++){const t=i/n;if(hits(ax+dx*t,az+dz*t,r,true))return false}return true}
function setState(s){if(MON.state!==s){MON.state=s;MON.stT=0;MON.looks=null}}
// at a fork he usually just picks a way and keeps walking; now and then he stops, looks down each open way, then goes
const MJ={lookChance:.3,huntLookChance:.35,lookEach:.42,flow:1.1};
// lookChance / huntLookChance: how often he stops to look at a fork (wandering / hunting). lookEach: seconds per way. flow: how early (m) he turns for the next tunnel
function monLooks(c,opts,pick){const cc=cellC(c),ang=n=>{const p=cellC(n);return Math.atan2(p.x-cc.x,p.z-cc.z)};
  MON.looks=opts.filter(n=>n!==pick).sort(()=>Math.random()-.5).map(ang);MON.looks.push(ang(pick));MON.lookT=MJ.lookEach}
function monLookStep(dt){if(!MON.looks||!MON.looks.length)return false;MON.spd=0;MON.want=MON.looks[0];MON.lookT-=dt;
  if(MON.lookT<=0){MON.looks.shift();MON.lookT=MJ.lookEach*(.8+Math.random()*.4)}return true}
function monSpawnAt(c){const p=cellC(c);Object.assign(MON,{cell:c,prev:-1,next:c,x:p.x,z:p.z,wait:0,pause:0,state:'stalk',sus:0,lost:0,stT:0,spd:0,y:0,sitT:0,sitK:0,look:0,heard:0,path:[],listen:0,af:0,lastCell:c,trailNext:-1,grabT:0,rg:false,looks:null});MON.obj.visible=true;MON.cur='';monPlay('Walk',0);monNext();const t=cellC(MON.next);MON.yaw=MON.want=Math.atan2(t.x-p.x,t.z-p.z);placeMonster()}
function monNext(){const o=nbrs(MON.cell).filter(n=>n!==MON.prev);MON.next=o.length?o[Math.floor(Math.random()*o.length)]:(MON.prev>=0?MON.prev:MON.cell)}
function spawnMonster(){if(!MON.ready||!M)return;const D=bfsFrom(M,M.start),N=M.N,min=Math.max(4,Math.floor(M.pathLen*.5));let cs=[];
  for(let c=0;c<N*N;c++)if(c!==M.finish&&D[c]>=min)cs.push(c);if(!cs.length)cs=[M.finish];MON.roarCD=0;monSpawnAt(cs[Math.floor(Math.random()*cs.length)])}
function placeMonster(){MON.obj.position.set(MON.x,MON.y||0,MON.z);MON.obj.rotation.y=MON.yaw}
function monMove(dx,dz){const r=.42,nx=MON.x+dx,nz=MON.z+dz;if(!hits(nx,nz,r,true)){MON.x=nx;MON.z=nz;return 1}
  if(!hits(nx,MON.z,r,true)){MON.x=nx;return .5}if(!hits(MON.x,nz,r,true)){MON.z=nz;return .5}return 0}
function steer(wx,wz,spd,dt){const dx=wx-MON.x,dz=wz-MON.z,L=Math.hypot(dx,dz);if(L<1e-3)return 0;MON.want=Math.atan2(dx,dz);const s=Math.min(L,spd*dt);
  // only move at full pace once roughly facing the way
  let da=MON.want-MON.yaw;da=Math.abs(Math.atan2(Math.sin(da),Math.cos(da)));const k=da>1.6?.25:da>.8?.6:1;return monMove(dx/L*s*k,dz/L*s*k)}
function navigate(tx,tz,spd,dt,direct){let wx=tx,wz=tz;const mc=cellOf(MON.x,MON.z);MON.path.length=0;
  if(!(direct&&clearPath(MON.x,MON.z,tx,tz,.4))){const tc=cellOf(tx,tz);if(tc<0&&mc>=0){const c=cellC(mc);wx=c.x;wz=c.z}
    if(mc>=0&&tc>=0&&tc!==mc){const D=distTo(tc);let best=-1,bd=1e9;for(const n of nbrs(mc))if(D[n]>=0&&D[n]<bd){bd=D[n];best=n}
      if(best>=0){const c=cellC(best);wx=c.x;wz=c.z;let k=best;MON.path.push(cellC(mc),c);for(let i=0;i<40&&k!==tc;i++){let nb=-1;for(const n of nbrs(k))if(D[n]===D[k]-1){nb=n;break}if(nb<0)break;k=nb;MON.path.push(cellC(k))}}}
    if(mc>=0&&!clearPath(MON.x,MON.z,wx,wz,.4)){const c=cellC(mc);if(Math.hypot(c.x-MON.x,c.z-MON.z)>.35){wx=c.x;wz=c.z}}}
  MON.wp={x:wx,z:wz};const mv=steer(wx,wz,spd,dt);
  MON.stuck=mv?Math.max(0,MON.stuck-dt):MON.stuck+dt;if(MON.stuck>.8&&mc>=0){const c=cellC(mc);steer(c.x,c.z,spd,dt);if(MON.stuck>2.5){MON.x=c.x;MON.z=c.z;MON.stuck=0}}}
function waterSlow(){return 1-.67*Math.pow(clamp(G.level/1.25,0,1),.8)}
function detect(){MON.lkp.x=P.x;MON.lkp.z=P.z;MON.investigating=false;
  if(MON.roarCD<=0){setState('alert');MON.roarCD=MC.roarCD;MON.spd=0;roar(MON.dist)}else{setState('chase');MON.spd=Math.max(MON.spd,MC.chaseStart)}}
function startHunt(t,inv){setState('hunt');MON.huntV0=inv?MC.huntSpeed*.8:MC.chaseMax;MON.huntLeft=t;MON.reached=false;MON.trailNext=-1;MON.firstJ=true;MON.investigating=!!inv;MON.listen=0}
function toStalk(){setState('stalk');MON.sus=Math.min(MON.sus,.2);let c=cellOf(MON.x,MON.z);if(c<0)c=M.start;MON.cell=c;MON.prev=-1;MON.next=c;MON.investigating=false}
function sense(dt){const dx=P.x-MON.x,dz=P.z-MON.z,d=Math.hypot(dx,dz);MON.dist=d;
  const fx=Math.sin(MON.yaw),fz=Math.cos(MON.yaw),ang=Math.acos(clamp((dx*fx+dz*fz)/Math.max(d,1e-3),-1,1));MON.ang=ang;
  const under=camY<G.level-.02,lantern=HS.raise>.55,hunting=MON.state==='hunt';
  const range=MC.sight*(G.crouchOn?MC.crouchMul:1)*(lantern?MC.lanternMul:1)*(under?MC.underMul:1)*(hunting?1.15:1);MON.range=range;
  const nz=G.noise||0,reach=MON.state==='chase'||MON.state==='alert'?40:Math.max(range,lantern?MC.beamRange:0,nz*1.1,MC.near)+1;
  MON.under=under;const losOK=d<reach&&(!under||d<MC.underSee)&&clearPath(MON.x,MON.z,P.x,P.z,.08);MON.los=losOK;
  MON.inCone=losOK&&ang<MC.fov&&d<range;
  let beam=false;if(lantern&&losOK&&d<MC.beamRange){netLookDir(_fw);const hx=MON.x-EYEV.x,hy=2.1-EYEV.y,hz=MON.z-EYEV.z,hl=Math.hypot(hx,hy,hz);beam=Math.acos(clamp((_fw.x*hx+_fw.y*hy+_fw.z*hz)/hl,-1,1))<MC.beamAngle}
  MON.beam=beam;const pathD=losOK?d:d*1.6;MON.heard=nz>0&&pathD<nz?1-pathD/nz:0;
  let rate=0;if(MON.inCone)rate+=(1+3*(1-d/range))*(hunting?1.5:1);if(losOK&&d<MC.near)rate+=3;if(beam)rate+=2.6;if(losOK&&d<MC.instant)rate+=99;
  const visual=rate>0;if(MON.heard>0)rate+=.5+1.3*MON.heard;
  if(rate>0)MON.sus=Math.min(1.25,MON.sus+rate*dt);else MON.sus=Math.max(0,MON.sus-.3*dt);
  MON.seen=visual;
  if(visual||(MON.state==='chase'&&losOK)){MON.lkp.x=P.x;MON.lkp.z=P.z;MON.lkv.x=G.velX||0;MON.lkv.z=G.velZ||0;MON.lost=0}}
function chooseNext(){const c=MON.trailCell,opts=nbrs(c).filter(n=>n!==MON.trailPrev);
  if(!opts.length){MON.trailNext=MON.trailPrev>=0?MON.trailPrev:c;return}
  MON.listen=0;
  const pc=cellOf(P.x,P.z),D=pc>=0?distTo(pc):null,cc=cellC(c);let pick=null;
  if(D&&Math.random()<MC.guess)pick=opts.reduce((a,b)=>D[b]<D[a]?b:a);
  else if(MON.firstJ&&Math.hypot(MON.lkv.x,MON.lkv.z)>.3){const vl=Math.hypot(MON.lkv.x,MON.lkv.z),al=n=>{const p=cellC(n);return((p.x-cc.x)*MON.lkv.x+(p.z-cc.z)*MON.lkv.z)/vl};pick=opts.reduce((a,b)=>al(b)>al(a)?b:a)}
  else pick=opts[Math.floor(Math.random()*opts.length)];
  if(opts.length>1&&Math.random()<MJ.huntLookChance)monLooks(c,opts,pick);
  MON.firstJ=false;MON.trailNext=pick;MON.guessRight=D?D[pick]<=Math.min(...opts.map(o=>D[o])):null}
function stalkUpdate(dt){
  if(MON.sus>=1&&MON.seen){detect();return}
  if(MON.sus>=.8&&MON.heard>0){MON.lkp.x=P.x+(Math.random()-.5)*3;MON.lkp.z=P.z+(Math.random()-.5)*3;MON.lkv.x=MON.lkv.z=0;startHunt(MC.investigateTime,true);return}
  if(MON.sus>.35){MON.want=Math.atan2(P.x-MON.x,P.z-MON.z);MON.spd=0;return}   // something caught his attention: he stops and looks
  if(monLookStep(dt))return;
  MON.spd=MC.walk*waterSlow();const t=cellC(MON.next);
  if(Math.hypot(t.x-MON.x,t.z-MON.z)<MJ.flow){MON.prev=MON.cell;MON.cell=MON.next;monNext();const o=nbrs(MON.cell).filter(n=>n!==MON.prev);if(o.length>1&&Math.random()<MJ.lookChance)monLooks(MON.cell,o,MON.next)}
  else navigate(t.x,t.z,MON.spd,dt,true)}
function alertUpdate(dt){MON.spd=0;MON.want=Math.atan2(P.x-MON.x,P.z-MON.z);if(MON.stT>MC.alertTime){setState('chase');MON.spd=MC.chaseStart}}
function chaseUpdate(dt){
  if(MON.los&&MON.dist<MC.grab&&!MON.harmless){if(!netKill('grab'))startGrab();return}
  if(!MON.los){MON.lost+=dt;if(MON.lost>MC.loseTime){startHunt(MC.huntTime);return}}   // gives up the chase only after running to where he last saw you
  MON.spd=Math.min(MC.chaseMax,MON.spd+MC.chaseAccel*dt);const s=MON.spd*waterSlow();
  if(MON.harmless&&MON.los&&MON.dist<1.3){MON.want=Math.atan2(P.x-MON.x,P.z-MON.z);return}
  const tx=MON.los?P.x:MON.lkp.x,tz=MON.los?P.z:MON.lkp.z;navigate(tx,tz,s,dt,true);
  if(!MON.los&&Math.hypot(MON.lkp.x-MON.x,MON.lkp.z-MON.z)<.8)startHunt(MC.huntTime)}
function huntUpdate(dt){
  if(MON.sus>=1&&MON.seen){detect();return}
  MON.huntLeft-=dt;if(MON.huntLeft<=0){toStalk();return}
  if(monLookStep(dt))return;
  const hk=clamp(MON.stT/MC.huntDecay,0,1),hv=MON.investigating?MC.huntSpeed*.8:MC.huntSpeed+(MON.huntV0-MC.huntSpeed)*(1-hk*hk*(3-2*hk));
  MON.spd+=(hv-MON.spd)*Math.min(1,dt*3);const s=MON.spd*waterSlow();
  if(!MON.reached){navigate(MON.lkp.x,MON.lkp.z,s,dt,true);
    if(Math.hypot(MON.lkp.x-MON.x,MON.lkp.z-MON.z)<.9||cellOf(MON.lkp.x,MON.lkp.z)<0){MON.reached=true;MON.trailCell=cellOf(MON.x,MON.z);if(MON.trailCell<0)MON.trailCell=M.start;MON.trailPrev=MON.lastCell!==MON.trailCell?MON.lastCell:-1;chooseNext()}}
  else{const c=cellC(MON.trailNext);navigate(c.x,c.z,s,dt,false);
    if(Math.hypot(c.x-MON.x,c.z-MON.z)<MJ.flow*.8){MON.trailPrev=MON.trailCell;MON.trailCell=MON.trailNext;chooseNext()}}}
function updateMonster(dt){
  if(!MON.ready)return;
  if(NET.on&&!NET.host&&!GRAB.on&&!(DEATH.on&&DEATH.kind==='drown')){monFromNet(dt);return}   // a crewmate: the host runs him
  if(!MON.obj.visible)return;
  if(MON.state==='grab'&&MON.rg){rgUpdate(dt);return}
  const sw=NET.on&&NET.host&&!GRAB.on&&!(DEATH.on&&DEATH.kind==='drown')?netSwapIn(netPick(MON.x,MON.z)):false;
  MON.roarCD=Math.max(0,MON.roarCD-dt);MON.stT+=dt;
  if(G.level>WAIST+.02&&!['sit','drown','grab'].includes(MON.state))startSit();
  if(!['grab','sit','drown'].includes(MON.state))sense(dt);
  const s=MON.state;
  if(s==='stalk')stalkUpdate(dt);else if(s==='alert')alertUpdate(dt);else if(s==='chase')chaseUpdate(dt);else if(s==='hunt')huntUpdate(dt);else if(s==='grab'){if(sw)netSwapOut();grabUpdate(dt);return}else if(s==='sit')sitUpdate(dt);else if(s==='drown'){MON.spd=0;MON.dist=Math.hypot(P.x-MON.x,P.z-MON.z);MON.want=Math.atan2(P.x-MON.x,P.z-MON.z)}
  const mc=cellOf(MON.x,MON.z);if(mc>=0&&mc!==MON.curCell){MON.lastCell=MON.curCell??mc;MON.curCell=mc}
  let da=MON.want-MON.yaw;da=Math.atan2(Math.sin(da),Math.cos(da));MON.yaw+=da*Math.min(1,dt*(s==='chase'?7:s==='alert'?6:4));
  MON.af+=((s==='alert'&&MON.stT>.15&&MON.stT<MC.alertTime-.2?1:0)-MON.af)*Math.min(1,dt*6);
  MON.rf+=((s==='chase'?clamp((MON.spd-1.6)/2.4,0,1):0)-MON.rf)*Math.min(1,dt*4);
  if(sw)netSwapOut();MON.dist=Math.hypot(P.x-MON.x,P.z-MON.z);
  monVisual(dt)}
function monVisual(dt){const s=MON.state,moving=MON.spd>.15;
  if(moving){monPlay('Walk');MON.acts.Walk.timeScale=clamp(MON.spd/MC.walk*(1-.32*MON.rf),.6,3.2)}else monPlay('Idle');
  monMix(dt);monPose(dt);sitPose();if(s==='drown')drownPose();
  const pd=Math.hypot(P.x-MON.x,P.z-MON.z);
  if(moving){MON.stepT+=dt*MON.acts.Walk.timeScale;if(MON.stepT>.52){MON.stepT=0;thump(pd,1+MON.rf*.8);if(MON.rf>.3)rattle(pd)}}
  if(MON.light){const base=s==='chase'?2.1:s==='hunt'?1.25:1.5,fl=s==='chase'?.22:.05;MON.light.intensity=(base+MON.af*2.2)*(1+Math.sin(T*11)*fl+(Math.random()-.5)*fl*1.6);
    MON.light.color.setRGB(1,.72-.2*MON.af-.08*MON.rf,.4-.25*MON.af-.1*MON.rf);MON.light.shadow.autoUpdate=pd<22;
    if(s==='sit'||s==='drown'){const dim=s==='drown'?1.8:.8+.25*Math.sin(T*.7);MON.light.intensity=dim*(1+(Math.random()-.5)*.06);MON.light.color.setRGB(1,s==='drown'?.42:.66,s==='drown'?.2:.36)}}
  placeMonster();
}
// procedural layer on top of the clips: running lean, the roar, the grab
const _q1=new THREE.Quaternion(),_ax=new THREE.Vector3(),_qa=new THREE.Quaternion(),_qb=new THREE.Quaternion(),_qm=new THREE.Quaternion(),_va=new THREE.Vector3(),_vb=new THREE.Vector3();
function qrot(bone,x,y,z,a){if(!bone||!a)return;_q1.setFromAxisAngle(_ax.set(x,y,z),a);bone.quaternion.premultiply(_q1)}
function bend(bone,a){if(!bone||!a)return;_q1.setFromAxisAngle(_ax.set(1,0,0),a);bone.quaternion.multiply(_q1)}
// point a limb bone along a direction given in the monster's own frame (x = his left, y = up, z = forward)
function aimBone(k,x,y,z,w){const b=MON.bones[k];if(!b||w<=0)return;b.parent.updateMatrixWorld(true);
  b.parent.getWorldQuaternion(_qa);MON.obj.getWorldQuaternion(_qm);_qa.premultiply(_qm.invert()).invert();
  _vb.set(x,y,z).normalize().applyQuaternion(_qa);_va.set(0,1,0).applyQuaternion(MON.rest[k]);
  _qb.setFromUnitVectors(_va,_vb).multiply(MON.rest[k]);b.quaternion.slerp(_qb,Math.min(1,w))}
// three.js only rewrites a bone when its clip value changes, so constant tracks would keep our edits and compound them.
// Restore last frame's clip pose before mixing, snapshot it after, then layer the procedural pose on top.
function monMix(dt){const b=MON.bones,B=MON.base;if(b)for(const k in B)b[k].quaternion.copy(B[k]);MON.mixer.update(dt);if(b)for(const k in B)B[k].copy(b[k].quaternion)}
function monPose(dt){const b=MON.bones;if(!b)return;const rf=MON.rf,af=MON.af;
  if(rf>0){for(const k of['thL','thR','shL','shR','uaL','uaR','faL','faR'])if(b[k])b[k].quaternion.slerp(MON.rest[k],-.55*rf);
    qrot(b.spine,1,0,0,.28*rf);qrot(b.chest,1,0,0,.12*rf);qrot(b.head,1,0,0,-.25*rf);b.hips.position.y=MON.hipY-.07*rf;
    if(MON.state==='chase'){const ph=MON.acts.Walk?MON.acts.Walk.time/1.04*6.283:0,sw=Math.sin(ph)*.35;aimBone('uaL',.3,-.5+sw,1,.6*rf);aimBone('uaR',-.3,-.5-sw,1,.6*rf);bend(b.faL,-.35*rf);bend(b.faR,-.35*rf)}}
  else b.hips.position.y=MON.hipY;
  if(af>0){const sh=Math.sin(T*38)*.06*af,br=Math.sin(T*2.2)*.08*af;qrot(b.spine,1,0,0,-.2*af);qrot(b.chest,1,0,0,-.45*af+br);qrot(b.neck,1,0,0,-.35*af);qrot(b.head,1,0,0,-.55*af+sh);
    const fl=Math.sin(T*9)*.06;aimBone('uaL',.9,.42+fl,.3,af);aimBone('uaR',-.9,.42-fl,.3,af);bend(b.faL,-.9*af);bend(b.faR,-.9*af);bend(b.hdL,-.7*af);bend(b.hdR,-.7*af)}
  if(MON.state==='grab')grabPose(dt);
  if(MON.state==='stalk'&&MON.sus>.35&&MON.spd===0)qrot(b.head,0,1,0,Math.sin(T*1.3)*.15)}
// ================= the grab: reach, lift, shake, slam =================
const GT={reach:.36,lift0:.4,lift1:1.05,slam0:1.9,slam1:2.12,cam:2.95,end:4.1};
const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const GRAB={on:false,t:0,dir:new THREE.Vector3(),p:new THREE.Vector3(),p0:new THREE.Vector3(),hL:new THREE.Vector3(),hR:new THREE.Vector3(),hm:new THREE.Vector3(),lan:new THREE.Vector3(),lanV:0,lanR:0,caught:false,hit:false,yaw0:0,cam0:new THREE.Vector3(),look0:new THREE.Vector3(),orbit:0};
const dropLan=ME.lan.clone(true);dropLan.visible=false;scene.add(dropLan);
function startGrab(){if(CHEST.held)chestDrop(false);setState('grab');MON.rg=false;MON.spd=0;MON.grabT=0;const g=GRAB;g.on=true;g.show=true;g.t=0;g.caught=g.hit=false;MB.l=MB.r=false;
  g.dir.set(P.x-MON.x,0,P.z-MON.z);if(g.dir.lengthSq()<1e-4)g.dir.set(Math.sin(MON.yaw),0,Math.cos(MON.yaw));g.dir.normalize();
  MON.yaw=MON.want=Math.atan2(g.dir.x,g.dir.z);g.p0.set(P.x,0,P.z);g.p.copy(g.p0);g.yaw0=Math.atan2(-g.dir.x,-g.dir.z);
  (G.view==='tp'?ME.glass:glass).getWorldPosition(g.lan);g.lanV=1.2;g.lanR=0;g.cam0.copy(camera.position);camera.getWorldDirection(g.look0);
  g.orbit=Math.atan2(g.dir.x,g.dir.z)+1.1;monPlay('Idle',.15);noiseHit0()}
function noiseHit0(){if(!AC||!NB)return;try{const t=AC.currentTime,d=panTo(MON.x,MON.z);noiseHit(t,d,1800,2,.5,.25);bell(t,d,260,.22,1.1)}catch(e){}}
function grabPose(){const b=MON.bones,t=GRAB.t,re=sm(0,GT.reach,t),li=sm(GT.lift0,GT.lift1,t),s0=clamp((t-GT.slam0)/(GT.slam1-GT.slam0),0,1),sl=s0*s0,hold=li*(1-sl);
  const sh=t>GT.lift1&&t<GT.slam0?Math.sin(T*24)*.13*Math.min(1,(t-GT.lift1)*4):0,sw=Math.sin(T*10.5)*.06*hold,after=t>GT.slam1?Math.sin((t-GT.slam1)*5)*.04:0;
  qrot(b.spine,1,0,0,.34*re*(1-li)-.1*hold+.9*sl);qrot(b.chest,1,0,0,.12*re*(1-li)-.06*hold+.35*sl);qrot(b.neck,1,0,0,-.12*hold+.25*sl);qrot(b.head,1,0,0,-.38*hold+.5*sl+sh*.4+after);
  const lerp3=(a,c,k)=>[a[0]+(c[0]-a[0])*k,a[1]+(c[1]-a[1])*k,a[2]+(c[2]-a[2])*k];
  let d=lerp3([.17,-.6,.82],ceilingAt(MON.x,MON.z)<CEIL?[.1,.05,1]:[.11,.36,.93],li);d=lerp3(d,[.13,-.92,.42],sl);d[1]+=sh;d[0]+=sw;
  aimBone('uaL',d[0],d[1],d[2],re);aimBone('uaR',-d[0],d[1],d[2],re);
  bend(b.faL,-.45*re*(1-li)-.2*sl);bend(b.faR,-.45*re*(1-li)-.2*sl);bend(b.hdL,-.7*re);bend(b.hdR,-.7*re)}
function grabUpdate(dt){const g=GRAB;g.t+=dt;MON.grabT=g.t;const t=g.t;MON.rf=Math.max(0,MON.rf-dt*5);MON.af=Math.max(0,MON.af-dt*6);
  monMix(dt);monPose(dt);placeMonster();MON.obj.updateMatrixWorld(true);
  MON.bones.hdL.getWorldPosition(g.hL);MON.bones.hdR.getWorldPosition(g.hR);g.hm.addVectors(g.hL,g.hR).multiplyScalar(.5);
  if(!g.caught&&t>GT.reach*.8){g.caught=true;screech(GT.slam1-t+.15);G.shake=Math.max(G.shake||0,.5)}
  if(t>GT.lift1&&t<GT.slam0){G.hbT=(G.hbT||0)-dt;if(G.hbT<=0){heartbeat(1);G.hbT=.42}}
  if(!g.hit&&t>=GT.slam1){g.hit=true;slamSound();G.shake=1.4;G.flash=1;slamDust()}
  // the dropped lantern
  g.lanV-=9.8*dt;g.lan.y+=g.lanV*dt;if(g.lan.y<.08){g.lan.y=.08;g.lanV=g.lanV<-1.2?-g.lanV*.28:0;g.lanR=Math.min(1.35,g.lanR+dt*6)}
  if(MON.light){const k=t>GT.reach?1:0;MON.light.intensity=(1.9+1.6*k*(1+Math.sin(T*17)*.25))*(t>GT.slam1?.75+Math.sin(T*3)*.2:1);MON.light.color.setRGB(1,.62,.3)}
  if(t>=GT.end&&G.phase==='play'){g.on=false;endGame(false,'The Lamplighter took you')}}
const _gv=new THREE.Vector3(),_gw=new THREE.Vector3(),_gc=new THREE.Vector3();
// places the player's body and camera during the grab; called from render()
function grabRender(dt){const g=GRAB,t=g.t,c=sm(.2,.48,t),s0=clamp((t-GT.slam0)/(GT.slam1-GT.slam0),0,1),sl=s0*s0,gb=c*(1-sl),lie=t>GT.slam1?1:sl;
  // body root: standing → hanging from his hands → slammed flat on its back, head towards him
  _gv.set(g.hm.x+g.dir.x*.1,g.hm.y-1.44,g.hm.z+g.dir.z*.1);g.p.lerpVectors(g.p0,_gv,c);
  _gw.set(g.hm.x,0,g.hm.z).addScaledVector(g.dir,1.42);_gw.y=.06;if(t<GT.slam1)g.lie=_gw.clone();
  const root=ME.root;root.position.lerpVectors(g.p,g.lie||_gw,lie);root.position.y=Math.max(0,root.position.y);
  root.rotation.set(-Math.PI/2*lie,g.yaw0+Math.PI*lie,0);
  const thirdP=t>=GT.cam;ME.setFP(!thirdP);
  ME.update(dt,{speed:0,crouch:0,swim:0,lantern:0,aimW:null,pitch:0,t:T,grab:gb,slam:lie,handsW:[g.hL,g.hR]});
  for(const o of[LA.upper,LA.fore,LA.hand.g,lant,RA.upper,RA.fore,RA.hand.g])o.visible=false;
  const a0=ME.arms[0],a1=ME.arms[1];a0.up.visible=a0.fo.visible=a0.hand.visible=a1.up.visible=a1.fo.visible=a1.hand.visible=true;ME.lan.visible=false;ME.stone.visible=SCR.stone>0;
  dropLan.visible=true;dropLan.position.copy(g.lan);dropLan.rotation.set(0,0,g.lanR);
  // camera
  G.shake=Math.max(0,(G.shake||0)-dt*1.6);const sk=G.shake*G.shake*.09;
  const mh=_gc;MON.light?MON.light.getWorldPosition(mh):mh.set(MON.x,2.2,MON.z);
  if(!thirdP){ME.root.updateMatrixWorld(true);ME.head.localToWorld(_gv.set(0,.14,.07));const k=sm(0,.25,t);camera.position.lerpVectors(g.cam0,_gv,k);
    _gw.copy(camera.position).add(g.look0);_gw.lerp(mh,sm(0,.3,t));camera.lookAt(_gw)}
  else{const ch=_gv.copy(ME.root.position).addScaledVector(g.dir,-1.1);ch.y=.6;g.orbit+=dt*.32;const R=3.4;
    _gw.set(ch.x+Math.sin(g.orbit)*R,2.7,ch.z+Math.cos(g.orbit)*R);
    _t3v.subVectors(_gw,ch);let L=_t3v.length();_t3v.normalize();ray.set(ch,_t3v);ray.far=L;const hh=ray.intersectObjects(nearMeshes(),false)[0];if(hh)L=Math.max(.6,hh.distance-.25);
    camera.position.copy(ch).addScaledVector(_t3v,L);camera.lookAt(ch.x,.7,ch.z)}
  camera.position.x+=(Math.random()-.5)*sk;camera.position.y+=(Math.random()-.5)*sk;camera.position.z+=(Math.random()-.5)*sk;camera.updateMatrixWorld(true);
  lamp.position.copy(g.lan);lamp.position.y+=.12;lamp.intensity=1.25*(1+Math.sin(T*13)*.04);lamp.distance=6;spot.intensity=0;handFill.intensity=0;
  G.flash=Math.max(0,(G.flash||0)-dt*.9);$('fade').style.opacity=clamp((t-GT.end+.75)/.7,0,1)*.85}
// dust kicked up by the slam
const sdN=60,sdP=new Float32Array(sdN*3).fill(-99),sdV=new Float32Array(sdN*3);let sdL=0;
const sdGeo=new THREE.BufferGeometry();sdGeo.setAttribute('position',new THREE.BufferAttribute(sdP,3).setUsage(THREE.DynamicDrawUsage));
const sdust=new THREE.Points(sdGeo,new THREE.PointsMaterial({color:0x9a8e7a,size:.035,transparent:true,opacity:.6,depthWrite:false}));sdust.frustumCulled=false;scene.add(sdust);
function slamDust(){const c=ME.root.position;sdL=1.6;for(let i=0;i<sdN;i++){const a=Math.random()*6.28,r=Math.random()*.7;sdP[i*3]=c.x-GRAB.dir.x*.55+Math.cos(a)*r;sdP[i*3+1]=.05;sdP[i*3+2]=c.z-GRAB.dir.z*.55+Math.sin(a)*r;sdV[i*3]=Math.cos(a)*(.6+Math.random()*1.4);sdV[i*3+1]=.4+Math.random()*1.3;sdV[i*3+2]=Math.sin(a)*(.6+Math.random()*1.4)}}
function updateSlamDust(dt){if(sdL<=0)return;sdL-=dt;for(let i=0;i<sdN;i++){const o=i*3;sdV[o+1]-=1.6*dt;sdV[o]*=1-dt*2;sdV[o+2]*=1-dt*2;sdP[o]+=sdV[o]*dt;sdP[o+1]=Math.max(.02,sdP[o+1]+sdV[o+1]*dt);sdP[o+2]+=sdV[o+2]*dt;if(Math.hypot(sdP[o]-camera.position.x,sdP[o+1]-camera.position.y,sdP[o+2]-camera.position.z)<.7)sdP[o+1]=-99}
  sdust.material.opacity=.7*clamp(sdL/1.2,0,1);sdGeo.attributes.position.needsUpdate=true;if(sdL<=0)sdP.fill(-99)}
// ================= Lamplighter debug view =================
const DBGC={stalk:0x6cff8a,alert:0xffe14a,chase:0xff3b30,hunt:0xff9a2e,grab:0xff40ff,sit:0x6ca0ff,drown:0xff40ff};
const DBG={g:new THREE.Group(),t:0,txt:0};DBG.g.visible=false;scene.add(DBG.g);
{const ov=(m)=>{m.depthTest=false;m.depthWrite=false;m.transparent=true;m.fog=false;return m};
  const NF_=33,fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.BufferAttribute(new Float32Array((NF_+1)*3),3).setUsage(THREE.DynamicDrawUsage));
  const idx=[];for(let i=1;i<NF_;i++)idx.push(0,i,i+1);fg.setIndex(idx);
  DBG.fan=new THREE.Mesh(fg,ov(new THREE.MeshBasicMaterial({color:0x6cff8a,opacity:.22,side:THREE.DoubleSide})));DBG.fan.frustumCulled=false;DBG.fan.renderOrder=30;
  const ed=new THREE.BufferGeometry();ed.setAttribute('position',new THREE.BufferAttribute(new Float32Array((NF_+2)*3),3).setUsage(THREE.DynamicDrawUsage));
  DBG.edge=new THREE.Line(ed,ov(new THREE.LineBasicMaterial({color:0x6cff8a,opacity:.9})));DBG.edge.frustumCulled=false;DBG.edge.renderOrder=31;
  const circ=n=>{const a=[];for(let i=0;i<=n;i++){const t=i/n*6.2832;a.push(Math.sin(t),0,Math.cos(t))}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));return g};
  DBG.near=new THREE.Line(circ(48),ov(new THREE.LineBasicMaterial({color:0xffffff,opacity:.35})));DBG.near.renderOrder=31;
  DBG.hear=new THREE.Line(circ(48),ov(new THREE.LineBasicMaterial({color:0x7fd3ff,opacity:.6})));DBG.hear.renderOrder=31;
  DBG.mark=new THREE.Mesh(new THREE.OctahedronGeometry(.22,0),ov(new THREE.MeshBasicMaterial({color:0x6cff8a,opacity:.95})));DBG.mark.renderOrder=32;
  const lk=new THREE.BufferGeometry();lk.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,0,2.6,0,-.45,.05,-.45,.45,.05,.45,-.45,.05,.45,.45,.05,-.45],3));
  DBG.lkp=new THREE.LineSegments(lk,ov(new THREE.LineBasicMaterial({color:0xffe14a,opacity:.95})));DBG.lkp.renderOrder=31;
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(48*3),3).setUsage(THREE.DynamicDrawUsage));
  DBG.path=new THREE.Line(pg,ov(new THREE.LineBasicMaterial({color:0xff9a2e,opacity:.85})));DBG.path.frustumCulled=false;DBG.path.renderOrder=31;
  DBG.angH=new THREE.Line(circ(64),ov(new THREE.LineBasicMaterial({color:0xffd36a,opacity:.85})));DBG.angH.renderOrder=31;
  DBG.angM=new THREE.Line(circ(64),ov(new THREE.LineBasicMaterial({color:0xffd36a,opacity:.35})));DBG.angM.renderOrder=31;
  DBG.g.add(DBG.fan,DBG.edge,DBG.near,DBG.hear,DBG.mark,DBG.lkp,DBG.path,DBG.angH,DBG.angM)}
function summonMonster(){if(!MON.ready||!M)return;const pc=cellOf(P.x,P.z),c0=pc>=0?pc:M.start;let best=c0;const D=bfsFrom(M,c0);
  for(let c=0;c<D.length;c++)if(D[c]===2){best=c;break}if(best===c0)for(let c=0;c<D.length;c++)if(D[c]===1){best=c;break}
  monSpawnAt(best);MON.roarCD=0;MON.yaw=MON.want=Math.atan2(P.x-MON.x,P.z-MON.z);say('Debug: the Lamplighter is two rooms away.')}
const bar=v=>{const n=Math.round(clamp(v,0,1)*12);return'█'.repeat(n)+'░'.repeat(12-n)};
function updateDebug(dt){const on=G.debug&&G.phase==='play'&&MON.ready&&MON.obj.visible;DBG.g.visible=on;$('dbg').hidden=!on;if(!on)return;
  const col=DBGC[MON.state]||0xffffff,y=.06;DBG.t-=dt;DBG.txt-=dt;
  if(DBG.t<=0){DBG.t=.08;const pa=DBG.fan.geometry.attributes.position,ea=DBG.edge.geometry.attributes.position,n=32,R=MON.range||MC.sight;
    pa.setXYZ(0,MON.x,y,MON.z);ea.setXYZ(0,MON.x,y,MON.z);
    for(let i=0;i<=n;i++){const a=MON.yaw-MC.fov+2*MC.fov*i/n,sx=Math.sin(a),sz=Math.cos(a);let r=.25;for(;r<R;r+=.25)if(hits(MON.x+sx*r,MON.z+sz*r,.08,true))break;r=Math.min(r,R);
      pa.setXYZ(i+1,MON.x+sx*r,y,MON.z+sz*r);ea.setXYZ(i+1,MON.x+sx*r,y,MON.z+sz*r)}
    ea.setXYZ(n+2,MON.x,y,MON.z);pa.needsUpdate=ea.needsUpdate=true;
    const pp=DBG.path.geometry.attributes.position,pts=MON.path.length?MON.path:(MON.wp&&MON.state!=='stalk'?[{x:MON.x,z:MON.z},MON.wp]:[]);let k=0;
    for(const q of pts.slice(0,47)){pp.setXYZ(k++,q.x,.12,q.z)}if(MON.wp&&k<48&&pts.length){pp.setXYZ(k++,MON.wp.x,.12,MON.wp.z)}DBG.path.geometry.setDrawRange(0,k);pp.needsUpdate=true}
  DBG.fan.material.color.setHex(col);DBG.edge.material.color.setHex(col);DBG.fan.material.opacity=MON.inCone?.36:.2;
  DBG.near.position.set(MON.x,y,MON.z);DBG.near.scale.setScalar(MC.near);
  DBG.hear.position.set(P.x,y+.01,P.z);DBG.hear.scale.setScalar(Math.max(.01,G.noise||0));DBG.hear.visible=(G.noise||0)>0;
  DBG.mark.position.set(MON.x,3.25+Math.sin(T*4)*.08,MON.z);DBG.mark.rotation.y=T*2;DBG.mark.material.color.setHex(MON.beam?0xffffff:col);
  {const r=ANG.hearR||0,on=ANG.on&&r>0,c=ANG.heard>0||ANG.state==='charge'?0xff3b30:0xffd36a,wy=Math.max(y,G.level)+.03;DBG.angH.visible=DBG.angM.visible=on;
   if(on){DBG.angH.position.set(ANG.x,wy,ANG.z);DBG.angH.scale.setScalar(r);DBG.angM.position.set(ANG.x,wy,ANG.z);DBG.angM.scale.setScalar(r*.65);DBG.angH.material.color.setHex(c);DBG.angM.material.color.setHex(c)}}
  DBG.lkp.position.set(MON.lkp.x,0,MON.lkp.z);DBG.lkp.visible=MON.state==='chase'||MON.state==='hunt';
  if(DBG.txt<=0){DBG.txt=.12;const yn=b=>b?'yes':'no ',st=MON.state.toUpperCase(),f=v=>v.toFixed(1);
    const lines=['LAMPLIGHTER  '+st+(MON.investigating?' (investigating a sound)':''),
      'suspicion '+bar(MON.sus)+' '+MON.sus.toFixed(2),
      'distance  '+f(MON.dist)+' m   line of sight '+yn(MON.los)+'   in cone '+yn(MON.inCone),
      (MON.under?'you are underwater: he only sees within '+MC.underSee+' m\n':'')+'lantern on him '+yn(MON.beam)+'   heard you '+(MON.heard||0).toFixed(2)+'   your noise '+f(G.noise||0)+' m',
      'speed '+f(MON.spd)+' m/s   vision '+f(MON.range)+' m   roar '+(MON.roarCD>0?'in '+Math.ceil(MON.roarCD)+' s':'ready'),
      MON.state==='chase'?'lost sight for '+f(MON.lost)+' s (hunts on reaching your last spot)':MON.state==='hunt'?'hunting for '+Math.ceil(MON.huntLeft)+' s more'+(MON.reached?'   last guess '+(MON.guessRight==null?'-':MON.guessRight?'right':'wrong'):'   heading to last sighting'):MON.state==='alert'?'roaring':MON.state==='sit'?'sitting in the water, grabs within '+SITC.reach+' m':MON.state==='drown'?'holding you under':'trudging the caves',
      'rats: '+Object.entries(RATS.cnt||{}).filter(e=>e[1]).map(e=>e[1]+' '+e[0]).join(', ')+'   (eyes: green wander, yellow stare, red flee, pink slip past, blue leaving)',
      'ANGLER  '+(ANG.on?ANG.state+'   distance '+f(Math.hypot(P.x-ANG.x,P.z-ANG.z))+' m   hears you within '+f(ANG.hearR)+' m (outer ring; inner ring = through rock)':'not yet (arrives at waist depth)'),
      'keys: ` debug   M summon   F angler near   T chest to you   H harmless '+(MON.harmless?'(ON)':'(off)')];
    $('dbg').textContent=lines.join('\n')}}

