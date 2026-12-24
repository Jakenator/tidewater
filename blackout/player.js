// You: hands, marker and flashlight, walking, doors and lockers, the power, the gate, being caught, and update(): one step of a run.
const ME=makeBody();ME.look(LOOK);scene.add(ME.root);ME.setFP(true);ME.root.traverse(o=>{if(o.isMesh)o.receiveShadow=true});
const ray=new THREE.Raycaster();
const ind=new THREE.Group(),indMat=new THREE.MeshBasicMaterial({color:0x1a1a1a,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false,depthTest:false,fog:false});
ind.add(new THREE.Mesh(new THREE.RingGeometry(.034,.046,16),indMat),new THREE.Mesh(new THREE.CircleGeometry(.01,8),indMat));ind.children.forEach(m=>m.renderOrder=20);ind.visible=false;scene.add(ind);
const SHR=new THREE.Vector3(.3,-.5,.05);
function emitSparks(){}                                   // a marker doesn't spark (the shared marks code asks)
// the pieces of Tidewater the shared voice and crew code looks at. None of them are here
const GRAB={on:false,show:false},CHEST={held:false},MON={state:'',ready:false},ANG={state:''};
const DEATH={on:false,t:0,fade:0,r:null};
const surfaceNoise=()=>0;G.oF=0;   // oF: how far out in the open air you are. Never, here
const WALK={run:5.2,walk:3.0,crouch:.45};
// the run so far. t0: when (on the run's clock) the power came on, and when the gate was started
const PW={on:false,t0:0},GT={on:false,t0:0},ST={v:0,seen:-1,pend:new Map()};

function updateHands(dt){
  const play=G.phase==='play'&&!DEATH.on,aim=play&&MB.r&&!G.hide,write=aim&&MB.l&&SCR.stone>0;
  HS.ruse+=((aim?1:0)-HS.ruse)*Math.min(1,dt*8);
  HS.raise+=(((play||G.phase==='paused')&&G.torch&&!G.hide?1:0)-HS.raise)*Math.min(1,dt*9);
  const r=HS.raise,e=r*r*(3-2*r),bob=Math.sin(G.bobT)*.012;
  _a.set(-.2,-.2+bob,-.44);_b.set(-.32,-.98,-.12);_a.lerp(_b,1-e);LA.w.lerp(_a,Math.min(1,dt*14));LA.hd.set(.1,.12,-1).normalize();poseArm(LA);
  let wantR=null,hitP=null,hitN=null;SCR.contact=false;
  if(aim){const ty=Math.tan(camera.fov*Math.PI/360);_c.set(SCR.cx*ty*camera.aspect,SCR.cy*ty,-1).normalize();
    const wd=_c.clone().applyQuaternion(camera.quaternion);ray.set(EYEV,wd);ray.far=G.crouchOn?1.3:REACH;
    let h=ray.intersectObjects(nearMeshes(),false)[0];if(h)HS.aimW.copy(h.point);else HS.aimW.copy(EYEV).addScaledVector(wd,.7);
    if(h&&(h.object.userData.door!=null||h.object.userData.gate))h=null;   // doors move, so ink won't stay on them
    if(h){const n=h.face.normal.clone();if(n.dot(wd)>0)n.negate();hitP=h.point;hitN=n;
      const tip=_c.clone().multiplyScalar(Math.max(.4,h.distance-(write?0:.05)));RA.hd.subVectors(tip,SHR).normalize();wantR=tip.addScaledVector(RA.hd,-TIP);
      if(write&&RA.w.distanceTo(wantR)<.08){SCR.contact=true;const p=h.point.clone().addScaledVector(n,.01);
        if(SCR.last&&SCR.last.distanceTo(p)<.35&&SCR.lastN.dot(n)>.55){if(SCR.last.distanceTo(p)>.018){scrAdd(SCR.last,p,n);SCR.last.copy(p);SCR.lastN.copy(n)}}
        else{SCR.last=p;SCR.lastN.copy(n)}}
      else SCR.last=null}
    else{SCR.last=null;const tip=_c.clone().multiplyScalar(.72);RA.hd.subVectors(tip,SHR).normalize();wantR=tip.addScaledVector(RA.hd,-TIP)}
    const ex=Math.abs(SCR.cx)-.75,ey=Math.abs(SCR.cy)-.75;
    if(ex>0)G.yaw-=Math.sign(SCR.cx)*ex*6*dt;if(ey>0)G.pitch=clamp(G.pitch+Math.sign(SCR.cy)*ey*5*dt,-1.45,1.45)}
  else{const u=G.useK||0;RA.hd.set(0,.3,-1).normalize();wantR=_c.set(.34,-1,-.1);if(u>0){wantR.set(.2,-.22,-.52);RA.hd.set(-.15,.15,-1).normalize()}}   // a hand out to press a button
  $('cur').hidden=true;
  if(hitP&&SCR.stone>0){ind.visible=true;ind.position.copy(hitP).addScaledVector(hitN,.008);_b.copy(ind.position).add(hitN);ind.lookAt(_b);
    indMat.color.setHex(SCR.contact?0x000000:lightAt(hitP.x,hitP.z)>.35?0x202020:0xd8d8d8);ind.scale.setScalar(SCR.contact?.8:1+Math.sin(T*6)*.08)}else ind.visible=false;
  RA.w.lerp(wantR,Math.min(1,dt*(aim?24:G.useK>0?16:9)));poseArm(RA);
  scrFlush();
  const yv=(G.yaw-HS.pyaw)/Math.max(dt,.001),pv=(G.pitch-HS.ppitch)/Math.max(dt,.001);HS.pyaw=G.yaw;HS.ppitch=G.pitch;
  HS.vz+=(-60*HS.az-9*HS.vz+clamp(yv,-8,8)*.8)*dt;HS.az=clamp(HS.az+HS.vz*dt,-.5,.5);HS.vx+=(-60*HS.ax-9*HS.vx-clamp(pv,-8,8)*.8+Math.cos(G.bobT)*.5)*dt;HS.ax=clamp(HS.ax+HS.vx*dt,-.5,.5);
  lant.position.copy(LA.w).addScaledVector(LA.hd,.075);lant.position.y+=.008;lant.rotation.set(HS.ax*.35+.03,HS.az*.3,0);
  if(play){const v=SCR.contact?clamp(SCR.moved/Math.max(dt,.001)*.05,0,.11)*(.4+.6*SCR.stone):0;scratchSound(v)}SCR.moved=0;
  stone.visible=SCR.stone>0}

// ================= things you can use: door buttons, lockers, the breaker, the gate =================
const USE={k:'',i:-1,hold:0};
function useFind(){if(G.hide)return{k:'out',i:G.hide.i};const fx=-Math.sin(G.yaw),fz=-Math.cos(G.yaw),at=(x,z,r)=>{const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz);if(d>r)return 9;const dot=d<.35?1:(dx*fx+dz*fz)/d;return dot<.1?9:d+(1-dot)*1.2};
  let b=null,bs=8;const put=(s,k,i)=>{if(s<bs){bs=s;b={k,i}}};
  put(at(M.breaker.x,M.breaker.z,2)-.4,PW.on?'':'power',0);{const g=M.gate;put(at(g.px,g.pz,2.2),GT.on?'':'gate',0)}
  for(const l of M.lockers)put(at(l.x,l.z,1.65),'locker',l.i);
  for(const d of M.doors){if(Math.abs(d.cx-P.x)>3||Math.abs(d.cz-P.z)>3)continue;let s=Math.min(at(d.cx,d.cz,DOOR.reach)+.15,...d.pan.map(p=>(d.ax?(p.x-d.cx)*(P.x-d.cx):(p.z-d.cz)*(P.z-d.cz))>0?at(p.x,p.z,DOOR.reach):9));put(s,'door',d.i)}
  return b&&b.k?b:null}
function useText(u){if(!u)return'';if(u.k==='door')return'E  '+(M.doors[u.i].open?'Close':'Open')+' door';if(u.k==='locker')return'E  Hide in locker';if(u.k==='out')return'E  Step out';if(u.k==='power')return'Hold E  Turn on the power';if(u.k==='gate')return PW.on?'E  Open the gate':'E  Gate controls (no power)';return''}
gameKeys=function(e){
  if(e.code==='KeyE'&&!DEATH.on){const u=useFind();if(!u)return;G.useK=.28;
    if(u.k==='door')doorPress(u.i);else if(u.k==='locker')hideIn(u.i);else if(u.k==='out')hideOut();
    else if(u.k==='gate'){if(!PW.on){sfxMe('deny',.8);say('Dead. The gate needs the main generators. Find the power room.')}else act('gate',0)}}
  if(G.debug&&e.code==='KeyM'){summonRaptor();say('Debug: a raptor is close by.')}
  if(G.debug&&e.code==='KeyP'){act('power',0);say('Debug: power on.')}
  if(G.debug&&e.code==='KeyG'){const g=M.gate;P.x=g.cx-g.dx*3;P.z=g.cz-g.dz*3;say('Debug: at the gate.')}
  if(G.debug&&e.code==='KeyH'){RW.harmless=!RW.harmless;say(RW.harmless?'Debug: raptors ignore you.':'Debug: raptors are dangerous again.')}};
function doorPress(i){const d=M.doors[i];if(!d)return;if(d.open&&doorBlocked(d)){sfxMe('deny',.5);say('Something\'s in the doorway.');return}
  sfx('beep',d.cx,1.3,d.cz,{vol:.6});act('door',i,d.open?0:1)}
// everything that changes the facility goes through here: at once on your own screen, and decided by the host for the crew
function act(a,i,o){if(NET.on&&!NET.host){if(a==='door'){doorSet(i,!!o);ST.pend.set(i,T+.8)}netSend({k:'bq',r:NET.round,a,i,o},true,[NET.hostId]);return}doAct(a,i,o)}
function doAct(a,i,o){if(a==='door'){const d=M.doors[i];if(!d||(!o&&doorBlocked(d)))return stateBump();if(!doorSet(i,!!o))return;noiseAt(d.cx,d.cz,DOOR.noise)}
  else if(a==='power'){if(PW.on)return;powerOn(G.t)}else if(a==='gate'){if(!PW.on||GT.on)return;gateGo(G.t)}else return;stateBump()}
function powerOn(t0){PW.on=true;PW.t0=t0;FX.wave=0;const b=M.breaker;if(G.t-t0<3){sfx('power',b.x,1.2,b.z,{vol:1.2,ref:14,far:200});say('The generators catch. The lights are coming back, and now they can see you from anywhere. Get to the gate.');noiseAt(b.x,b.z,POWER.call);RW.t=Math.min(RW.t,WAVES.every[1]*.6)}GATEO.lm.color.setHex(0xffa020)}
function gateGo(t0){GT.on=true;GT.t0=t0;const g=M.gate;if(G.t-t0<3){say('The gate is grinding open. Everything in here just heard that.');noiseAt(g.cx-g.dx*2,g.cz-g.dz*2,GATE.call)}GATEO.lm.color.setHex(0x3cff7a);GATEO.snd=0}
function gateTick(){const g=M.gate,t=GT.on?G.t-GT.t0:-1,k=GT.on?clamp(t/GATE.openTime,0,1):0,was=GATEO.k;GATEO.k=k;if(GATEO.g)GATEO.g.position.y=k*3.3;if(GATEO.L)GATEO.L.intensity=k*1.6;
  if((was<.55)!==(k<.55)||(was<.4)!==(k<.4)){doorVer++;lgDoor(g.cx,g.cz)}
  if(GT.on&&k<1){if(t>=GATEO.snd){sfx('gate',g.cx,1.5,g.cz,{vol:1,ref:8,far:120});sfx('klaxon',g.cx,3.6,g.cz,{vol:.8,ref:8,far:120});GATEO.snd=t+2.6}GATEO.lm.color.setHex(Math.sin(T*9)>0?0xffc020:0x402004)}
  else if(GT.on&&was<1){sfx('gateEnd',g.cx,3,g.cz,{vol:1,ref:8,far:90});GATEO.lm.color.setHex(0x3cff7a)}}
// hiding
function hideIn(i){const l=M.lockers[i];if([...NET.peers.values()].some(p=>peerOn(p)&&p.st.hd&&Math.hypot(p.st.x-l.x,p.st.z-l.z)<.8)){sfxMe('deny',.4);say('Someone\'s already in there.');return}
  G.hide={i,l,px:P.x,pz:P.z};P.x=l.x+DX[l.f]*.42;P.z=l.z+DY[l.f]*.42;G.yaw=Math.atan2(-DX[l.f],-DY[l.f]);G.pitch=0;G.crouch=false;MB.l=MB.r=false;sfx('locker',l.x,1.2,l.z,{vol:.7});$('slats').hidden=false;
  if(!G.flags.hid){G.flags.hid=1;say('They won\'t find you in here unless they saw you climb in.')}}
function hideOut(){const l=G.hide&&G.hide.l;if(!l)return;G.hide=null;P.x=l.fx;P.z=l.fz;resolve(P,.3);sfx('locker',l.x,1.2,l.z,{vol:.7});$('slats').hidden=true}

// ================= caught =================
const DT={fall:.42,end:2.7};
function startDeath(r){if(DEATH.on)return;if(G.hide)hideOut();Object.assign(DEATH,{on:true,t:0,fade:0,r,yaw:G.yaw});MB.l=MB.r=false;scratchSound(0);G.flash=1;G.shake=1;sfxMe('screech',.95);sfxMe('bite',.8)}
function deathUpdate(dt){const D=DEATH,r=D.r;D.t+=dt;G.t+=dt;G.noise=0;G.spdNow=0;worldTick(dt);
  // it knocks you on your back and stands over you
  const k=sm(0,DT.fall,D.t),want=Math.atan2(-(r.x-P.x),-(r.z-P.z));G.yaw+=_w(want-G.yaw)*Math.min(1,dt*10);G.pitch=clamp(.05+.42*k+Math.sin(D.t*19)*.04*(D.t<1.8?1:0),-1.4,1.4);camY=EYE+(.42-EYE)*k;
  const d=1.62,fx=-Math.sin(G.yaw),fz=-Math.cos(G.yaw);if(!NET.on||NET.host){r.x+=(P.x+fx*d-r.x)*Math.min(1,dt*12);r.z+=(P.z+fz*d-r.z)*Math.min(1,dt*12)}
  r.yaw+=_w(Math.atan2(P.x-r.x,P.z-r.z)-r.yaw)*Math.min(1,dt*12);
  if(D.t>.55&&!D.b1){D.b1=1;sfxMe('snarl',.9)}if(D.t>1.25&&!D.b2){D.b2=1;G.shake=.8;G.flash=1;sfxMe('bite',1)}
  D.fade=sm(1.55,2.4,D.t);if(D.t>=DT.end){D.on=false;D.b1=D.b2=0;endGame(false)}}

// ================= one step of a run =================
function worldTick(dt){doorsTick(dt);gateTick();shardTick(dt);powerFx(PW.on,G.t-PW.t0);rapTick(dt)}
const objective=()=>!PW.on?'Find the power room':!GT.on?'Get to the exit gate':GATEO.k<.55?'Hold on until the gate is open':'Get out through the gate';
function update(dt){
  if(DEATH.on){deathUpdate(dt);return}
  G.t+=dt;G.level=-.06;$('hint').style.opacity=G.t>25?0:1;if(G.useK>0)G.useK-=dt;G.shake=Math.max(0,(G.shake||0)-dt*1.6);
  let mx=(keys.KeyD?1:0)-(keys.KeyA?1:0),mz=(keys.KeyS?1:0)-(keys.KeyW?1:0);const ml=Math.hypot(mx,mz);if(ml){mx/=ml;mz/=ml}
  const run=keys.ShiftLeft||keys.ShiftRight;G.mode='stand';if(run&&ml&&G.crouch&&!G.cDown)G.crouch=false;   // breaking into a run stands you up
  const crouch=G.crouch&&!G.hide;G.crouchOn=crouch;const ox=P.x,oz=P.z;
  if(G.hide){const l=G.hide.l,y0=Math.atan2(-DX[l.f],-DY[l.f]);G.yaw=y0+clamp(_w(G.yaw-y0),-.7,.7);G.pitch=clamp(G.pitch,-.5,.4)}
  else{const spd=crouch?WALK.walk*WALK.crouch:run?WALK.run:WALK.walk,sy=Math.sin(G.yaw),cy=Math.cos(G.yaw),sdx=(mx*cy+mz*sy)*spd*dt,sdz=(-mx*sy+mz*cy)*spd*dt,L=Math.hypot(sdx,sdz);
    if(L>0){P.x+=sdx;P.z+=sdz;const hit=resolve(P,.3),ax=P.x,az=P.z,moved=Math.hypot(ax-ox,az-oz);
      if(hit&&moved<L*.4){const g=clrGrad(ax,az,.3),tx=-g[1],tz=g[0],side=q=>clearance(ax+tx*q*.7,az+tz*q*.7,.3);let sg=G.slideSg||1;if(side(sg)<0&&side(-sg)>side(sg)+.15)sg=-sg;P.x+=tx*sg*L*.4;P.z+=tz*sg*L*.4;resolve(P,.3);if(Math.hypot(P.x-ax,P.z-az)<L*.15){P.x=ax;P.z=az}else G.slideSg=sg}
      if(hit&&Math.hypot(P.x-ox,P.z-oz)<L*.12){P.x=ox;P.z=oz}}else resolve(P,.3)}
  if(Math.hypot(P.x-G.lastTrail[0],P.z-G.lastTrail[1])>.6&&G.trail.length<16000){G.trail.push(P.x,P.z);G.lastTrail=[P.x,P.z]}
  const moved=G.hide?0:Math.hypot(P.x-ox,P.z-oz),iv=1/Math.max(dt,.001);G.spdNow+=(moved*iv-G.spdNow)*Math.min(1,dt*10);
  G.velX+=((P.x-ox)*iv*(G.hide?0:1)-G.velX)*Math.min(1,dt*6);G.velZ+=((P.z-oz)*iv*(G.hide?0:1)-G.velZ)*Math.min(1,dt*6);
  {const H=RAP.hear;let n=0;if(G.spdNow>.5)n=crouch?H.crouch:G.spdNow>3.6?H.run:H.walk;if(SCR.contact)n=Math.max(n,H.mark);if(NET.on)n=Math.max(n,VO.r,parNoise());G.noise=n}
  const b0=G.bobT;G.bobT+=moved*2.4;if(Math.floor(G.bobT/Math.PI)!==Math.floor(b0/Math.PI)&&moved)sfxMe('step',crouch?.05:G.spdNow>3.6?.34:.16,rnd(.92,1.08));
  camY+=((G.hide?1.56:crouch?.86:EYE)+Math.sin(G.bobT*2)*(crouch?.012:.028)*Math.min(1,G.spdNow/2)-camY)*Math.min(1,dt*9);
  // holding the breaker lever
  const u=useFind();if(u&&u.k==='power'&&keys.KeyE){G.useK=.2;USE.hold+=dt;USE.z=(USE.z||0)-dt;if(USE.z<=0){USE.z=.42;sfxMe(USE.hold<.3?'lever':'click',.6,rnd(.7,1))}if(USE.hold>=POWER.hold){USE.hold=0;sfxMe('lever',1);act('power',0)}}else USE.hold=Math.max(0,USE.hold-dt*2);
  $('mStr').hidden=USE.hold<=0;$('mStr').querySelector('b').style.width=(USE.hold/POWER.hold*100).toFixed(1)+'%';
  const pt=useText(u),pr=$('prompt');if(pr.textContent!==pt)pr.textContent=pt;pr.style.opacity=pt?1:0;
  $('depth').textContent=[objective(),G.hide?'Hidden':crouch?'Crouching':'',SCR.stone<=0?'Marker dry':''].filter(Boolean).join(' · ');
  if(G.msgT>0){G.msgT-=dt;if(G.msgT<=0)$('msg').style.opacity=0}
  worldTick(dt);humTick(true,PW.on);
  const F=G.flags,once=(k,c,s)=>{if(!F[k]&&c){F[k]=1;say(s)}};once('pr',!PW.on&&M.reg[cellAt(P.x,P.z)]===M.power,'The power room. Get to the breaker and hold E.');once('gt',!PW.on&&Math.hypot(P.x-M.gate.px,P.z-M.gate.pz)<5,'The way out. It won\'t move without power.');
  // your pulse, when one is after you or right beside your hiding place
  let nr=99;for(const r of RAPS)if(r.on&&(r.st==='chase'||r.st==='screech'||(r.dist<6&&(G.hide||G.crouchOn))))nr=Math.min(nr,r.dist);
  if(nr<20){const k=clamp(1-nr/20,0,1);G.hbT=(G.hbT||0)-dt;if(G.hbT<=0){heartbeat(.35+.65*k);G.hbT=.95-.5*k}G.chaseK=k}else G.chaseK=Math.max(0,(G.chaseK||0)-dt);
  const c=cellAt(P.x,P.z),g=M.gate;if(c>=0&&M.reg[c]>=0&&M.regs[M.reg[c]].k==='out'&&(P.x-g.cx)*g.dx+(P.z-g.cz)*g.dz>1.6){endGame(true)}}
canvas.addEventListener('mousedown',e=>{if(e.button===0&&G.phase==='play'&&(locked||noLock)&&!MB.r&&!DEATH.on&&!G.hide){G.torch=!G.torch;sfxMe('click',.5)}});

// ================= starting a run =================
startGame=function(cfg,lockNow){
  G.cfg={N:cfg.N,cx:cfg.cx,seed:cfg.seed};buildWorld(genFacility(cfg.N,cfg.seed));P.x=START.x;P.z=START.z;G.yaw=START.yaw;G.pitch=0;camY=EYE;
  Object.assign(G,{t:0,level:-.06,mode:'stand',bobT:0,flags:{},crouch:false,crouchOn:false,torch:true,hide:null,flash:0,shake:0,chaseK:0,trail:[P.x,P.z],lastTrail:[P.x,P.z],useK:0,noise:0,spdNow:0});
  PW.on=GT.on=false;ST.v=0;ST.seen=-1;ST.pend.clear();SCR.stone=1;MB.l=MB.r=false;HS.pyaw=G.yaw;HS.ppitch=0;DEATH.on=false;USE.hold=0;RW.harmless=false;
  if(!NET.on||NET.host)rapFirst();
  for(const id of['menu','lobby','crew','end','pause','slats'])$(id).hidden=true;$('hud').hidden=false;$('hint').style.opacity=1;$('hint').textContent='Left click: flashlight · right click: ready the marker, then left click to draw · E: doors and lockers · C: crouch'+(NET.on?' · hold Tab: radio':'');
  G.phase='play';say('The power is out, and something got loose. Find the power room, get the lights back on, then get to the exit gate.');
  if(cfg.test===1&&(!NET.on||NET.host)){PW.on=true;PW.t0=-9;GATEO.lm.color.setHex(0xffa020)}
  netOnStart();if(lockNow)lock()};
