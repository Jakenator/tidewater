// High tide: the sitting Lamplighter, the angler, and the two death scenes. Tuning: SITC and ANGC.
// ================= Deep water: the Lamplighter sits, the angler hunts =================
// Once the water is above your waist the Lamplighter sits down where he is and waits. Come within arm's reach and he
// grabs you and holds you under. At the same moment a large angler fish arrives somewhere far from you. It's blind:
// it hears the surface (wading, swimming on top, breaking the surface) but nothing below it.
const SITC={reach:2.0,sitTime:2.2,drownTime:4.6};
const ANGC={swim:6,swimHard:10,tread:1.5,wade:4,wadeRun:7,splash:5,patrol:1.3,charge:3.0,search:1.9,searchTime:5,growlCD:3.5,S:1.3};
const DEATH={on:false,kind:'',t:0,x0:0,z0:0,y0:0,fade:0,yaw0:0,pitch0:0};

// ---------- the Lamplighter sits ----------
function startSit(){setState('sit');MON.spd=0;MON.sitT=0;MON.sitK=0;MON.look=0;MON.want=MON.yaw;MON.path.length=0;
  if(MON.obj){MON.obj.updateMatrixWorld(true);const v=new THREE.Vector3();MON.bones.hips.getWorldPosition(v);MON.hipW=v.y-(MON.y||0)}
  monPlay('Idle',.6)}
function sitUpdate(dt){MON.spd=0;MON.sitT+=dt;MON.sitK=sm(0,SITC.sitTime,MON.sitT);MON.y=-Math.max(0,(MON.hipW||1.05)-.5)*MON.sitK;
  const dx=P.x-MON.x,dz=P.z-MON.z,d=Math.hypot(dx,dz);MON.dist=d;
  // the head follows you when you're near
  let a=Math.atan2(dx,dz)-MON.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));MON.look+=((d<6?clamp(a,-1.1,1.1):0)-MON.look)*Math.min(1,dt*1.5);
  if(MON.sitK>.6&&d<SITC.reach&&(NET.tgt?NET.tgt!==NET.none:!DEATH.on&&G.phase==='play')&&!MON.harmless&&Math.abs(camY-G.level)<2.2&&!netKill('drown'))startDrown()}
function sitPose(){const b=MON.bones,k=MON.sitK||0;if(!b||!k)return;
  // legs along the floor with the knees up, hunched over them, arms draped across, head hanging
  aimBone('thL',.2,.3,1,k);aimBone('thR',-.2,.3,1,k);aimBone('shL',.06,-1,.3,k);aimBone('shR',-.06,-1,.3,k);
  const br=Math.sin(T*1.05)*.03*k;qrot(b.spine,1,0,0,.38*k);qrot(b.chest,1,0,0,.22*k+br);qrot(b.neck,1,0,0,.22*k);qrot(b.head,1,0,0,.28*k-br);
  if(MON.state==='sit'){qrot(b.neck,0,1,0,(MON.look||0)*.45*k);qrot(b.head,0,1,0,(MON.look||0)*.5*k);
    aimBone('uaL',.45,-.7,.6,k);aimBone('uaR',-.45,-.7,.6,k);bend(b.faL,-.55*k);bend(b.faR,-.55*k);bend(b.hdL,-.3*k);bend(b.hdR,-.3*k)}}
// arm's reach: snap the arms out to you, then haul you down into his lap and hold you there
function drownPose(){const b=MON.bones,t=DEATH.t;if(!b)return;const re=sm(0,.32,t),pl=sm(.35,1.5,t),sy=Math.sin(MON.yaw),cy=Math.cos(MON.yaw);
  const dx=P.x-MON.x,dz=P.z-MON.z,dy=(camY-.35)-((MON.y||0)+1.35),lx=dx*cy-dz*sy,lz=dx*sy+dz*cy;
  const st=Math.sin(T*21)*.06*pl;qrot(b.spine,1,0,0,.2*re+.15*pl);qrot(b.head,1,0,0,-.25*re+st);
  aimBone('uaL',lx+.22,dy+st,Math.max(.2,lz),1);aimBone('uaR',lx-.22,dy-st,Math.max(.2,lz),1);
  bend(b.faL,-.15-.7*pl);bend(b.faR,-.15-.7*pl);bend(b.hdL,-.8*re);bend(b.hdR,-.8*re)}
function startDrown(){if(CHEST.held)chestDrop(false);setState('drown');Object.assign(DEATH,{on:true,kind:'drown',t:0,x0:P.x,z0:P.z,y0:camY,fade:0});G.view='fp';MB.l=MB.r=false;
  screech(1.6);G.shake=.7;G.flash=.6;G.swim=false}

// ---------- the angler ----------
const ANG={o:null,on:false,spawned:false,x:0,z:0,y:.62,yaw:0,state:'patrol',stT:0,tx:0,tz:0,flow:null,flowKey:-1,red:0,jaw:.15,ph:0,heard:0,hearR:0,hearD:99,gcd:0,wd:0,wdx:0,wdz:0,lunge:0,spd:0,parts:{}};
{const S=ANGC.S,g=new THREE.Group(),P_=ANG.parts;g.visible=false;scene.add(g);ANG.o=g;const root=new THREE.Group();root.scale.setScalar(S);g.add(root);P_.root=root;
  const skin=new THREE.MeshPhongMaterial({color:0x34302a,shininess:22,specular:0x2a2a22,flatShading:true,vertexColors:true}),
    tooth=new THREE.MeshPhongMaterial({color:0xe6dfc6,shininess:70,specular:0x888070,flatShading:true}),
    maw=new THREE.MeshBasicMaterial({color:0x140405,side:THREE.DoubleSide}),gum=new THREE.MeshPhongMaterial({color:0x4a1418,shininess:30,flatShading:true,side:THREE.DoubleSide}),
    fin=new THREE.MeshPhongMaterial({color:0x2a2622,shininess:10,flatShading:true,side:THREE.DoubleSide,transparent:true,opacity:.92}),
    eye=new THREE.MeshPhongMaterial({color:0xbfc8b8,emissive:0x1c2420,shininess:90,flatShading:true});
  const lumpy=(geo,amt,seed)=>{const p=geo.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=fbm(x*4+seed,y*4,z*4,77)-.5,k=1+n*amt;p.setXYZ(i,x*k,y*k,z*k);
      const belly=clamp(-y*2.2,0,1),sp=fbm(x*9,y*9+seed,z*9,78)>.62?.55:1;c[i*3]=(.9+.5*belly)*sp;c[i*3+1]=(.86+.42*belly)*sp;c[i*3+2]=(.78+.3*belly)*sp}
    geo.setAttribute('color',new THREE.BufferAttribute(c,3));geo.computeVertexNormals();return geo};
  const mk=(geo,m,par,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x||0,y||0,z||0);par.add(o);return o};
  // body: a bulbous head-heavy lump, flattened underneath
  const bg=new THREE.SphereGeometry(.55,16,12);bg.scale(1,.82,1.25);{const p=bg.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),z=p.getZ(i);if(y<0)p.setY(i,y*.8);if(z<0)p.setX(i,p.getX(i)*(1+z*.35))}}
  const body=mk(lumpy(bg,.22,3),skin,root,0,0,0);P_.body=body;
  // the gaping maw: dark inside, gums, an upper row of needle teeth
  const mawD=mk(new THREE.CircleGeometry(.4,14),maw,root,0,-.1,.6);mawD.scale.set(1.05,.55,1);
  const upper=new THREE.Group();upper.position.set(0,-.02,.52);root.add(upper);mk(new THREE.TorusGeometry(.4,.045,5,18,Math.PI),gum,upper,0,0,.05).rotation.set(0,0,Math.PI);
  for(let i=0;i<15;i++){const a=Math.PI*(.06+.88*i/14),L=.09+.12*Math.pow(Math.sin(a),2)*(i%2?.6:1),t=mk(new THREE.ConeGeometry(.018,L,5),tooth,upper,Math.cos(a)*.38,-Math.sin(a)*.03-L/2+.01,.06+Math.sin(a)*.1);t.rotation.set(Math.PI+.25,0,0)}
  // lower jaw, hinged at the back of the mouth, jutting forward past the head, with longer fangs
  const jaw=new THREE.Group();jaw.position.set(0,-.18,.1);root.add(jaw);P_.jaw=jaw;
  const jg=new THREE.SphereGeometry(.46,14,8,0,Math.PI*2,Math.PI/2,Math.PI/2);jg.scale(1,.55,1.35);mk(lumpy(jg,.15,9),skin,jaw,0,0,.38);
  mk(new THREE.CircleGeometry(.44,14).rotateX(-Math.PI/2),gum,jaw,0,-.005,.38).scale.set(1,1.32,1);
  for(let i=0;i<13;i++){const a=Math.PI*(.04+.92*i/12),L=.12+.2*Math.pow(Math.sin(a),3)*(i%3===1?.55:1),t=mk(new THREE.ConeGeometry(.022,L,5),tooth,jaw,Math.cos(a)*.42,L/2-.01,.38+Math.sin(a)*.58);t.rotation.set(-.35-.25*Math.sin(a),0,0)}
  // eyes: small, milky, set high and back
  for(const sx of[-1,1]){const e=mk(new THREE.SphereGeometry(.055,8,6),eye,root,sx*.33,.2,.38);mk(new THREE.SphereGeometry(.022,6,4),new THREE.MeshBasicMaterial({color:0x050505}),e,sx*.01,0,.04)}
  // pectoral fins and a ragged dorsal crest
  for(const sx of[-1,1]){const fg=new THREE.Group();fg.position.set(sx*.5,-.12,-.05);root.add(fg);const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(.42,.12);sh.lineTo(.5,-.08);sh.lineTo(.38,-.22);sh.lineTo(.12,-.18);sh.lineTo(0,0);
    const f=mk(new THREE.ShapeGeometry(sh),fin,fg,0,0,0);f.rotation.set(-Math.PI/2,0,sx>0?-.2:Math.PI+.2);P_['fin'+(sx>0?'L':'R')]=fg}
  for(let i=0;i<5;i++)mk(new THREE.ConeGeometry(.02,.14+.06*Math.sin(i),4),fin,root,0,.42-i*.05,.05-i*.14).rotation.set(-.5,0,0);
  // tail: a chain of three tapering segments and a ragged fin, all swayed by a travelling wave
  let par=root,zz=-.62;P_.tail=[];for(let i=0;i<3;i++){const sg=new THREE.Group();sg.position.set(0,i?0:-.02,zz);par.add(sg);const r0=.34-i*.1,r1=r0-.1,L=.36;
    const cg=new THREE.CylinderGeometry(r1,r0,L,10,2).rotateX(-Math.PI/2);cg.translate(0,0,-L/2);cg.scale(1,1.15,1);mk(lumpy(cg,.18,i*5),skin,sg,0,0,0);P_.tail.push(sg);par=sg;zz=-L}
  {const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(-.05,.42);sh.lineTo(-.48,.55);sh.lineTo(-.3,.05);sh.lineTo(-.52,-.45);sh.lineTo(-.06,-.32);sh.lineTo(0,0);
    const tf=mk(new THREE.ShapeGeometry(sh),fin,par,0,0,-.33);tf.rotation.set(0,-Math.PI/2,0)}
  // the lure: a jointed rod from the brow, arching up and forward, ending in the glowing bulb
  let lp=new THREE.Group();lp.position.set(0,.4,.28);root.add(lp);P_.rod=[];const rodM=new THREE.MeshPhongMaterial({color:0x3a342c,shininess:10,flatShading:true});
  const bends=[-.15,.32,.38,.42,.5];for(let i=0;i<5;i++){const sg=new THREE.Group();if(i)sg.position.set(0,.2,0);sg.rotation.x=bends[i];lp.add(sg);mk(new THREE.CylinderGeometry(.012,.018,.2,5).translate(0,.1,0),rodM,sg,0,0,0);P_.rod.push(sg);lp=sg}
  const bulb=new THREE.Group();bulb.position.set(0,.22,0);lp.add(bulb);P_.bulb=bulb;
  P_.bulbM=new THREE.MeshBasicMaterial({color:0xffd36a,fog:false});mk(new THREE.SphereGeometry(.065,10,8),P_.bulbM,bulb,0,0,0);
  const hc=document.createElement('canvas');hc.width=hc.height=64;{const x=hc.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64)}
  P_.halo=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(hc),color:0xffcc55,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,transparent:true}));P_.halo.scale.setScalar(.9);bulb.add(P_.halo);
  P_.light=new THREE.PointLight(0xffc860,0,8,1.5);{const L=P_.light;L.castShadow=true;L.shadow.mapSize.set(256,256);L.shadow.camera.near=.1;L.shadow.camera.far=8;L.shadow.bias=-.005;L.shadow.normalBias=.05}bulb.add(P_.light);
  g.traverse(o=>{if(o.isMesh)o.castShadow=false})}
function angHide(){ANG.on=false;ANG.spawned=false;ANG.o.visible=false;ANG.parts.light.intensity=0;ANG.state='patrol';ANG.red=0;ANG.rc=false}
function spawnAngler(nearDist){if(!M)return;const N=M.N,pc=cellOf(P.x,P.z),D=bfsFrom(M,pc>=0?pc:M.start);let best=[],far=0;
  for(let c=0;c<N*N;c++)if(M.foot[c]&&D[c]>far)far=D[c];const want=nearDist!=null?nearDist:Math.max(3,Math.floor(far*.6));
  for(let c=0;c<N*N;c++)if(M.foot[c]&&D[c]>=want&&(nearDist==null||D[c]<=want+1))best.push(c);if(!best.length)for(let c=0;c<N*N;c++)if(M.foot[c]&&D[c]===far)best.push(c);
  const c=best[Math.floor(Math.random()*best.length)],p=cellC(c);Object.assign(ANG,{on:true,spawned:true,x:p.x,z:p.z,yaw:Math.random()*6.28,state:'patrol',stT:0,red:0,jaw:.15,heard:0,flowKey:-1,lunge:0,wd:0,gcd:0});
  angPickPatrol();ANG.o.visible=true}
function angPickPatrol(){const N=M.N,cs=[];for(let c=0;c<N*N;c++)if(M.foot[c])cs.push(c);const c=cs[Math.floor(Math.random()*cs.length)],p=cellC(c);ANG.tx=p.x;ANG.tz=p.z}
// how far the player's surface noise carries this frame (0 when silent or underwater)
function surfaceNoise(dt){const lv=G.level;if(lv<.3)return 0;const under=camY<lv-.02,mv=G.spdNow>.35;let r=0;
  if(!under){if(G.mode==='swim'||G.mode==='sink')r=mv?(G.spdNow>2.1?ANGC.swimHard:ANGC.swim):ANGC.tread;else if(mv)r=(G.spdNow>3.6||(keys.ShiftLeft||keys.ShiftRight)?ANGC.wadeRun:ANGC.wade)*clamp(lv/WAIST,.4,1.2)}
  if(G.wasUnder&&!under)G.splashT=.35;G.wasUnder=under;if(G.splashT>0){G.splashT-=dt;r=Math.max(r,ANGC.splash)}
  if(NET.on&&!under)r=Math.max(r,VO.r,parNoise());   // your voice (and the parrot's) above water
  return r}
function angStep(tx,tz,spd,dt){const dx=tx-ANG.x,dz=tz-ANG.z,L=Math.hypot(dx,dz);if(L<.05)return L;let want=Math.atan2(dx,dz),da=want-ANG.yaw;da=Math.atan2(Math.sin(da),Math.cos(da));
  ANG.yaw+=clamp(da,-2.4*dt,2.4*dt);const k=Math.abs(da)>1.4?.35:1,s=Math.min(L,spd*dt*k);_rpt.x=ANG.x+dx/L*s;_rpt.z=ANG.z+dz/L*s;
  for(let i=0;i<3;i++){const c=angClr(_rpt.x,_rpt.z);if(c>=0)break;const gg=clrGrad(_rpt.x,_rpt.z,.5);_rpt.x+=gg[0]*Math.min(-c+.01,.2);_rpt.z+=gg[1]*Math.min(-c+.01,.2)}
  if(angClr(_rpt.x,_rpt.z)>=-.05){ANG.x=_rpt.x;ANG.z=_rpt.z}ANG.spd=s/Math.max(dt,1e-3);return L}
function angClr(x,z){let c=99;if(MOUTH){loc(x,z);if(inCove(LU,LV))return Math.min(WALKU+4-LU,colO(LU,LV)-.5)}if(NF)return NF.f(x,z)-.5;const i=Math.floor(x/2),j=Math.floor(z/2);
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const a=i+di,b=j+dj;if(a>=0&&b>=0&&a<GW&&b<GW&&open[b*GW+a])continue;const nx=clamp(x,a*2,a*2+2),nz=clamp(z,b*2,b*2+2);c=Math.min(c,Math.hypot(x-nx,z-nz)-.5)}return c}
function angGoto(tx,tz,spd,dt){const ti=Math.floor(tx/2),tj=Math.floor(tz/2),key=tj*GW+ti;if(key!==ANG.flowKey){ANG.flowKey=key;ANG.flow=subFlow(ti,tj)}
  const f=ANG.flow?flowTarget({x:ANG.x,z:ANG.z,ox:0,oz:0},ANG.flow):null;return f?angStep(f.x,f.z,spd,dt)+Math.hypot(tx-f.x,tz-f.z):angStep(tx,tz,spd,dt)}
function growl(k){if(!AC||ANG.gcd>0)return;ANG.gcd=ANGC.growlCD;try{const t=AC.currentTime,d=Math.hypot(ANG.x-P.x,ANG.z-P.z),v=k*.55/(1+d*.12),dest=panTo(ANG.x,ANG.z);
  const o=AC.createOscillator(),o2=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';o2.type='square';o.frequency.setValueAtTime(48,t);o.frequency.linearRampToValueAtTime(38,t+1.3);o2.frequency.setValueAtTime(71,t);o2.frequency.linearRampToValueAtTime(52,t+1.3);
  f.type='lowpass';f.frequency.value=260;f.Q.value=6;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.25);g.gain.exponentialRampToValueAtTime(.0001,t+1.5);o.connect(f);o2.connect(f);f.connect(g).connect(dest);o.start(t);o2.start(t);o.stop(t+1.6);o2.stop(t+1.6);
  for(let i=0;i<6;i++)noiseHit(t+.1+i*.17,dest,300+Math.random()*500,4,v*.35,.12)}catch(e){}}
function crunch(){if(!AC)return;try{const t=AC.currentTime,d=AC.destination;noiseHit(t,d,900,1.5,.9,.25);noiseHit(t+.03,d,2600,3,.5,.12);bell(t,d,190,.2,.5);bell(t+.02,d,460,.12,.35);
  const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(70,t);o.frequency.exponentialRampToValueAtTime(30,t+.4);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.6,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+.5);o.connect(g).connect(d);o.start(t);o.stop(t+.55)}catch(e){}}
function updateAngler(dt){if(NET.on&&!NET.host&&!(DEATH.on&&DEATH.kind==='angler')){angFromNet(dt);return}   // a crewmate: the host runs it
  if(!ANG.on)return;const sw=NET.on&&NET.host&&!(DEATH.on&&DEATH.kind==='angler')&&ANG.state!=='chomp'?netSwapIn(netPick(ANG.x,ANG.z)):false;ANG.stT+=dt;ANG.gcd=Math.max(0,ANG.gcd-dt);const lv=G.level;
  if(ANG.state!=='chomp'){
    // hearing: only what breaks or churns the surface, and rock muffles it
    const r=NET.on?(NET.tgt?NET.tgt.st.sn||0:G.sn||0):surfaceNoise(dt),d=Math.hypot(P.x-ANG.x,P.z-ANG.z),eff=r*(d<r&&clearPath(ANG.x,ANG.z,P.x,P.z,.2)?1:.65);ANG.hearR=r;ANG.hearD=d;
    if(r>0&&d<eff&&!DEATH.on){ANG.tx=P.x+(Math.random()-.5)*1.2;ANG.tz=P.z+(Math.random()-.5)*1.2;ANG.heard=1;if(ANG.state!=='charge'){ANG.state='charge';ANG.stT=0;growl(1)}}else ANG.heard=Math.max(0,ANG.heard-dt*2);
    if(ANG.state==='patrol'){if(angGoto(ANG.tx,ANG.tz,ANGC.patrol,dt)<1.2)angPickPatrol()}
    else if(ANG.state==='charge'){if(angGoto(ANG.tx,ANG.tz,ANGC.charge,dt)<1.1){ANG.state='search';ANG.stT=0;ANG.sx=ANG.x;ANG.sz=ANG.z;ANG.sT=0}}
    else if(ANG.state==='search'){ANG.sT-=dt;if(ANG.sT<=0){ANG.sT=1.4;const a=Math.random()*6.28;ANG.tx=ANG.sx+Math.sin(a)*2.5;ANG.tz=ANG.sz+Math.cos(a)*2.5}angGoto(ANG.tx,ANG.tz,ANGC.search,dt);if(ANG.stT>ANGC.searchTime){ANG.state='patrol';ANG.stT=0;angPickPatrol()}}
    // watchdog
    ANG.wd+=dt;if(ANG.wd>1.5){if(Math.hypot(ANG.x-ANG.wdx,ANG.z-ANG.wdz)<.2&&ANG.state!=='search'){const n=nearOpen(ANG.x,ANG.z,null);if(n>=0){ANG.x+=((n%GW+.5)*2-ANG.x)*.5;ANG.z+=(((n/GW|0)+.5)*2-ANG.z)*.5}if(ANG.state==='patrol')angPickPatrol()}ANG.wd=0;ANG.wdx=ANG.x;ANG.wdz=ANG.z}
    // a bump is a bite
    const fx=Math.sin(ANG.yaw),fz=Math.cos(ANG.yaw),S=ANGC.S,hx=ANG.x+fx*.85*S,hz=ANG.z+fz*.85*S;
    if((NET.tgt?NET.tgt!==NET.none:G.phase==='play'&&!DEATH.on)&&!MON.harmless&&(Math.hypot(P.x-hx,P.z-hz)<.8||Math.hypot(P.x-ANG.x,P.z-ANG.z)<.95)&&Math.abs(camY-ANG.y)<1.7&&!netKill('chomp'))startChomp()}
  else{ANG.cT+=dt;if(ANG.rc&&ANG.cT>2.2){ANG.rc=false;ANG.state='patrol';ANG.stT=0;angPickPatrol()}}
  if(sw)netSwapOut();
  ANG.red+=((ANG.state==='charge'||ANG.state==='search'||ANG.state==='chomp'?1:0)-ANG.red)*Math.min(1,dt*(ANG.red<.5?5:1.2));
  ANG.y=Math.max(.62,lv-.55)+Math.sin(T*.9)*.03;anglerPose(dt)}
function anglerPose(dt){const P_=ANG.parts,st=ANG.state,sp=clamp(ANG.spd/Math.max(1,ANGC.charge),0,1),red=ANG.red;
  ANG.ph+=dt*(2.2+7*sp+(st==='chomp'?6:0));const ph=ANG.ph,amp=.22+.25*sp;
  P_.tail.forEach((s,i)=>s.rotation.y=Math.sin(ph-i*.9)*amp*(1+i*.35));P_.finL.rotation.z=Math.sin(ph*1.3)*.35;P_.finR.rotation.z=-Math.sin(ph*1.3)*.35;
  // the jaw: slow gape while cruising, wider and twitching when it has heard you, ripped wide then slammed shut on a bite
  let jw=.14+Math.sin(T*.8)*.06+red*(.28+Math.sin(T*9)*.05);let thr=0,lunge=0;
  if(st==='chomp'){const t=ANG.cT;jw=t<.28?sm(0,.28,t)*1.25:t<.42?1.25*(1-sm(.28,.42,t))+.02:.04+Math.max(0,Math.sin(t*14))*.12*Math.max(0,1-(t-.42)/1.4);
    lunge=sm(0,.4,t)*.7;thr=t>.42?Math.sin(t*19)*.28*Math.max(0,1-(t-.42)/1.6):0}
  ANG.jaw+=(jw-ANG.jaw)*Math.min(1,dt*(st==='chomp'?30:6));P_.jaw.rotation.x=ANG.jaw;
  P_.root.rotation.set(-.08*ANG.jaw+Math.sin(T*.9)*.02,Math.sin(ph*.5)*.05*amp+thr,Math.sin(T*.7)*.03+thr*.3);
  // the lure trails behind turns and bobs; it shivers when it's hunting
  P_.rod.forEach((s,i)=>{s.rotation.z=Math.sin(T*1.3-i*.6)*.05+(Math.random()-.5)*.04*red});P_.bulb.position.x=(Math.random()-.5)*.01*red;
  const c=P_.bulbM.color;c.setRGB(1,.83-.65*red,.42-.36*red);P_.halo.material.color.copy(c);P_.halo.scale.setScalar(.85+.25*red+Math.sin(T*(3+9*red))*.08);
  P_.light.color.copy(c);P_.light.shadow.autoUpdate=ANG.on&&Math.hypot(ANG.x-P.x,ANG.z-P.z)<24;P_.light.intensity=(1.5+.9*red)*(1+Math.sin(T*(2+11*red))*.1);
  const fx=Math.sin(ANG.yaw),fz=Math.cos(ANG.yaw);ANG.o.position.set(ANG.x+fx*lunge,ANG.y,ANG.z+fz*lunge);ANG.o.rotation.y=ANG.yaw}
function startChomp(){if(CHEST.held)chestDrop(false);ANG.state='chomp';ANG.cT=0;ANG.red=1;ANG.rc=false;
  // swing round to face you
  ANG.yaw=Math.atan2(P.x-ANG.x,P.z-ANG.z);Object.assign(DEATH,{on:true,kind:'angler',t:0,x0:P.x,z0:P.z,y0:camY,fade:0,hit:false});G.view='fp';MB.l=MB.r=false;growl(1.4);G.shake=.5}

// ---------- the two death sequences (first person) ----------
const _dv=new THREE.Vector3();
function lookAtPt(x,y,z,k){const dx=x-P.x,dy=y-camY,dz=z-P.z,yaw=Math.atan2(-dx,-dz),pit=Math.atan2(dy,Math.hypot(dx,dz));let da=yaw-G.yaw;da=Math.atan2(Math.sin(da),Math.cos(da));G.yaw+=da*k;G.pitch+=(pit-G.pitch)*k}
function deathUpdate(dt){const D=DEATH;D.t+=dt;const t=D.t,lv=G.level;G.t+=dt;G.shake=Math.max(0,(G.shake||0)-dt*.8);
  if(D.kind==='drown'){updateMonster(dt);updateAngler(dt);const sy=Math.sin(MON.yaw),cy=Math.cos(MON.yaw),hx=MON.x+sy*.95,hz=MON.z+cy*.95,pl=sm(.35,1.5,t);
    P.x=D.x0+(hx-D.x0)*pl;P.z=D.z0+(hz-D.z0)*pl;camY=D.y0+(Math.min(.42,lv-.5)-D.y0)*sm(.4,1.7,t)+Math.sin(T*17)*.03*pl;
    if(MON.light)MON.light.getWorldPosition(_dv);else _dv.set(MON.x,1.6,MON.z);lookAtPt(_dv.x,_dv.y,_dv.z,Math.min(1,dt*(t<.4?14:5)));
    G.yaw+=(Math.random()-.5)*.05*pl;G.pitch+=(Math.random()-.5)*.04*pl;
    if(camY<lv-.02){G.br=Math.max(0,G.br-dt/2.6);G.hbT=(G.hbT||0)-dt;if(G.hbT<=0){heartbeat(1);G.hbT=.5};if(Math.random()<dt*3)noiseHit&&AC&&noiseHit(AC.currentTime,AC.destination,1400+Math.random()*1800,6,.12,.08)}
    D.fade=clamp((t-SITC.drownTime+.9)/.9,0,1);if(t>=SITC.drownTime){D.on=false;endGame(false,'The Lamplighter held you under')}}
  else{updateMonster(dt);updateAngler(dt);const t2=ANG.cT,fx=Math.sin(ANG.yaw),fz=Math.cos(ANG.yaw),S=ANGC.S,mx=ANG.o.position.x+fx*.75*S,mz=ANG.o.position.z+fz*.75*S,my=ANG.y-.05*S;
    // yanked down to meet it: you see into the mouth as it closes
    const k=sm(0,.35,t2);P.x=D.x0+(mx+fx*.55-D.x0)*k;P.z=D.z0+(mz+fz*.55-D.z0)*k;camY=D.y0+(my-D.y0)*k;lookAtPt(mx,my,mz,Math.min(1,dt*16));
    if(t2>=.42&&!D.hit){D.hit=true;crunch();G.flash=1;G.shake=1.3}
    G.yaw+=(Math.random()-.5)*.12*G.shake;G.pitch+=(Math.random()-.5)*.1*G.shake;D.fade=clamp((t2-.5)/.6,0,1)*.97;
    if(t2>=2.2){D.on=false;ANG.state='patrol';endGame(false,'The angler took you')}}}

