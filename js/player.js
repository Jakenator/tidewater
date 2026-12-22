// Your hands and scratching, collision, and update(): one step of a dive.
const ind=new THREE.Group(),indMat=new THREE.MeshBasicMaterial({color:0xf2e6cf,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false,depthTest:false,fog:false});
ind.add(new THREE.Mesh(new THREE.RingGeometry(.034,.046,16),indMat),new THREE.Mesh(new THREE.CircleGeometry(.01,8),indMat));ind.children.forEach(m=>m.renderOrder=20);ind.visible=false;scene.add(ind);
const SHR=new THREE.Vector3(.3,-.5,.05);
const spB=new Float32Array(260);const SPN=260,spP=new Float32Array(SPN*3).fill(-999),spC=new Float32Array(SPN*3),spV=new Float32Array(SPN*3),spL=new Float32Array(SPN),spM=new Float32Array(SPN);let spI=0,sparkGlow=0;
const spGeo=new THREE.BufferGeometry();spGeo.setAttribute('position',new THREE.BufferAttribute(spP,3).setUsage(THREE.DynamicDrawUsage));spGeo.setAttribute('color',new THREE.BufferAttribute(spC,3).setUsage(THREE.DynamicDrawUsage));
const sparks=new THREE.Points(spGeo,new THREE.PointsMaterial({size:.03,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));sparks.frustumCulled=false;scene.add(sparks);
const sparkLight=new THREE.PointLight(0xffb45a,0,2.8,2);scene.add(sparkLight);
function emitSparks(p,n,count){for(let k=0;k<count;k++){const i=spI;spI=(spI+1)%SPN;
  const rx=Math.random()*2-1,ry=Math.random()*2-1,rz=Math.random()*2-1,sp=(1.2+Math.random()*2.2)*(.35+.65*SCR.stone);spB[i]=.35+.65*SCR.stone;
  spP[i*3]=p.x;spP[i*3+1]=p.y;spP[i*3+2]=p.z;spV[i*3]=(n.x*.9+rx)*sp;spV[i*3+1]=(n.y*.9+ry+.4)*sp;spV[i*3+2]=(n.z*.9+rz)*sp;spL[i]=spM[i]=.15+Math.random()*.4}
  sparkGlow=Math.min(.25+.75*SCR.stone,sparkGlow+count*.09*(.3+.7*SCR.stone));sparkLight.position.copy(p).addScaledVector(n,.12)}
function updateSparks(dt){
  for(let i=0;i<SPN;i++){if(spL[i]<=0)continue;spL[i]-=dt;const o=i*3;
    if(spL[i]<=0){spP[o+1]=-999;spC[o]=spC[o+1]=spC[o+2]=0;continue}
    spV[o+1]-=9.8*dt;spV[o]*=1-dt*1.5;spV[o+2]*=1-dt*1.5;spP[o]+=spV[o]*dt;spP[o+1]+=spV[o+1]*dt;spP[o+2]+=spV[o+2]*dt;
    const t=spL[i]/spM[i],b=1.7*t*spB[i];spC[o]=b;spC[o+1]=b*(.45+.45*t);spC[o+2]=b*(.12+.45*t*t)}
  spGeo.attributes.position.needsUpdate=true;spGeo.attributes.color.needsUpdate=true;
  sparkGlow=Math.max(0,sparkGlow-dt*4);sparkLight.intensity=sparkGlow*(1.1+Math.random()*.9)}

function updateHands(dt){
  const play=G.phase==='play',aim=play&&MB.r,write=aim&&MB.l&&SCR.stone>0;
  HS.ruse+=((aim?1:0)-HS.ruse)*Math.min(1,dt*8);
  HS.raise+=((G.phase==='menu'||(play&&MB.l&&!MB.r)?1:0)-HS.raise)*Math.min(1,dt*6);
  const r=HS.raise,e=r*r*(3-2*r),bob=Math.sin(G.bobT)*.012;
  _a.set(-.19,-.06+bob,-.5);_b.set(-.32,-.98,-.12);_a.lerp(_b,1-e);LA.w.lerp(_a,Math.min(1,dt*14));LA.hd.set(.12,.12,-1).normalize();poseArm(LA);
  let wantR=null,hitP=null,hitN=null;SCR.contact=false;
  if(aim){const ty=Math.tan(camera.fov*Math.PI/360);_c.set(SCR.cx*ty*camera.aspect,SCR.cy*ty,-1).normalize();
    const wd=_c.clone().applyQuaternion(camera.quaternion);ray.set(EYEV,wd);ray.far=G.crouchOn?1.3:REACH;
    const h=ray.intersectObjects(nearMeshes(),false)[0];if(h)HS.aimW.copy(h.point);else HS.aimW.copy(EYEV).addScaledVector(wd,.7);
    if(h){const n=h.face.normal.clone();if(n.dot(wd)>0)n.negate();hitP=h.point;hitN=n;
      const tip=_c.clone().multiplyScalar(Math.max(.4,h.distance-(write?0:.05)));RA.hd.subVectors(tip,SHR).normalize();wantR=tip.addScaledVector(RA.hd,-TIP);
      if(write&&RA.w.distanceTo(wantR)<.08){SCR.contact=true;const p=h.point.clone().addScaledVector(n,.01);
        if(SCR.last&&SCR.last.distanceTo(p)<.35&&SCR.lastN.dot(n)>.55){if(SCR.last.distanceTo(p)>.018){scrAdd(SCR.last,p,n);SCR.last.copy(p);SCR.lastN.copy(n)}}
        else{SCR.last=p;SCR.lastN.copy(n)}}
      else SCR.last=null}
    else{SCR.last=null;const tip=_c.clone().multiplyScalar(.72);RA.hd.subVectors(tip,SHR).normalize();wantR=tip.addScaledVector(RA.hd,-TIP)}
    const ex=Math.abs(SCR.cx)-.75,ey=Math.abs(SCR.cy)-.75;
    if(ex>0)G.yaw-=Math.sign(SCR.cx)*ex*6*dt;if(ey>0)G.pitch=clamp(G.pitch+Math.sign(SCR.cy)*ey*5*dt,-1.45,1.45);
    $('cur').hidden=true}
  else{$('cur').hidden=true;RA.hd.set(0,.3,-1).normalize();wantR=_c.set(.34,-1,-.1)}
  if(hitP&&SCR.stone>0){ind.visible=true;ind.position.copy(hitP).addScaledVector(hitN,.008);_b.copy(ind.position).add(hitN);ind.lookAt(_b);
    indMat.color.setHex(SCR.contact?0xffb070:0xf2e6cf);ind.scale.setScalar(SCR.contact?.8:1+Math.sin(T*6)*.08)}else ind.visible=false;
  RA.w.lerp(wantR,Math.min(1,dt*(aim?24:9)));poseArm(RA);
  scrFlush();
  if(SCR.contact&&SCR.last&&SCR.moved>0)emitSparks(SCR.last,SCR.lastN,Math.floor(Math.min(9,SCR.moved*110+Math.random()*2)*(.25+.75*SCR.stone)));
  updateSparks(dt);
  const yv=(G.yaw-HS.pyaw)/Math.max(dt,.001),pv=(G.pitch-HS.ppitch)/Math.max(dt,.001);HS.pyaw=G.yaw;HS.ppitch=G.pitch;
  HS.vz+=(-38*HS.az-3.5*HS.vz+clamp(yv,-8,8)*1.6)*dt;HS.az=clamp(HS.az+HS.vz*dt,-.9,.9);
  HS.vx+=(-38*HS.ax-3.5*HS.vx-clamp(pv,-8,8)*1.2+Math.cos(G.bobT)*.8)*dt;HS.ax=clamp(HS.ax+HS.vx*dt,-.9,.9);
  lant.position.copy(LA.w).addScaledVector(LA.hd,.075);lant.position.y-=.012;lant.rotation.set(-G.pitch+HS.ax,0,HS.az);
  if(play){const v=SCR.contact?clamp(SCR.moved/Math.max(dt,.001)*.12,0,.3)*(.4+.6*SCR.stone):0;scratchSound(v)}SCR.moved=0;
  const ss=.3+.7*SCR.stone;stone.scale.set(ss,.8*ss,1.25*ss);stone.visible=SCR.stone>0;
}
const ray=new THREE.Raycaster();

function hits(x,z,r,noProps){r=r||RAD;
  if(MOUTH){loc(x,z);if(inCove(LU,LV)){if(LU>WALKU||colO(LU,LV)<r+.05)return true;if(!noProps)for(const p of PROPS)if(Math.hypot(x-p.x,z-p.z)<p.r+r)return true;return false}
    if(!NF&&LU>-.7&&LU<0&&Math.abs(LV)<2.2)return Math.abs(LV)>1-r}
  if(NF)return NF.f(x,z)<r+.05;for(let bz=Math.floor((z-r)/B);bz<=Math.floor((z+r)/B);bz++)for(let bx=Math.floor((x-r)/B);bx<=Math.floor((x+r)/B);bx++){
  if(!solid(bx,bz))continue;const nx=clamp(x,bx*B,bx*B+B),nz=clamp(z,bz*B,bz*B+B);if((x-nx)*(x-nx)+(z-nz)*(z-nz)<r*r)return true}return false}

// signed clearance (metres to the nearest wall or prop, minus radius r): used for smooth player collision
function clearance(x,z,r){let c=99;
  if(MON.ready&&MON.obj.visible&&!GRAB.on)c=Math.hypot(x-MON.x,z-MON.z)-.55-r;
  if(MOUTH){loc(x,z);if(inCove(LU,LV)){c=Math.min(c,WALKU-LU-r,colO(LU,LV)-.05-r);for(const p of PROPS)c=Math.min(c,Math.hypot(x-p.x,z-p.z)-p.r-r);return c}
    if(!NF&&LU>-.7&&LU<0&&Math.abs(LV)<2.2)return Math.min(c,1-Math.abs(LV)-r)}
  if(NF)return Math.min(c,NF.f(x,z)-.05-r);
  let d=9;const x0=Math.floor(x/B)-2,z0=Math.floor(z/B)-2;
  for(let bz=z0;bz<=z0+4;bz++)for(let bx=x0;bx<=x0+4;bx++){if(!solid(bx,bz))continue;const ax=bx*B,az=bz*B,dx=Math.max(ax-x,0,x-ax-B),dz=Math.max(az-z,0,z-az-B);
    const dd=dx||dz?Math.hypot(dx,dz):-Math.min(x-ax,ax+B-x,z-az,az+B-z);if(dd<d)d=dd}
  return Math.min(c,d-r)}
function clrGrad(x,z,r){const e=.04,gx=clearance(x+e,z,r)-clearance(x-e,z,r),gz=clearance(x,z+e,r)-clearance(x,z-e,r),l=Math.hypot(gx,gz)||1;return[gx/l,gz/l]}
function resolve(p,r){let hit=false;for(let i=0;i<4;i++){const c=clearance(p.x,p.z,r);if(c>=0)break;hit=true;const g=clrGrad(p.x,p.z,r),k=Math.min(-c+.002,.25);p.x+=g[0]*k;p.z+=g[1]*k}return hit}
const depthName=lv=>lv<.04?'':lv<.25?'Water: ankle-deep':lv<.5?'Water: shin-deep':lv<.75?'Water: knee-deep':lv<WAIST?'Water: thigh-deep':lv<1.45?'Water: waist-deep':lv<AIR-.25?'Water: over your head':'Water: at the ceiling';

function update(dt){
  if(GRAB.on){updateMonster(dt);return}
  if(DEATH.on){deathUpdate(dt);return}
  G.t+=dt;
  const lv=G.t<G.grace?-.06:Math.min(CEIL+.3,-.06+(G.t-G.grace)*G.rate);G.level=lv;
  const F=G.flags,once=(k,cond,s)=>{if(!F[k]&&cond){F[k]=1;say(s)}};
  once('tide',G.t>=G.grace,'A low rush from somewhere behind the rock. The tide has turned.');
  once('shin',lv>.3,'Cold water around your shins.');
  once('knee',lv>.7,'Knee-deep and still rising.');
  once('waist',lv>=WAIST,'Waist-deep. Wade on, or press Space to swim.');once('sit',MON.state==='sit'&&MON.sitK>.9,'Somewhere the lantern light has stopped moving. It sits in the water, waiting.');once('deep',lv>=1.42,'Too deep to stand. You have to swim now.');
  once('air',lv>AIR-.6,'Only a pocket of air left under the ceiling.');
  $('hint').style.opacity=G.t>25?0:1;

  let mx=(keys.KeyD?1:0)-(keys.KeyA?1:0),mz=(keys.KeyS?1:0)-(keys.KeyW?1:0);const ml=Math.hypot(mx,mz);if(ml){mx/=ml;mz/=ml}
  const run=keys.ShiftLeft||keys.ShiftRight,deep=lv>=WAIST,STAND_MAX=1.42,canStand=lv<STAND_MAX;
  if(!deep)G.swim=false;else if(!canStand)G.swim=true;else if((keys.Space||G.swimReq)&&!G.exhausted)G.swim=true;G.swimReq=false;
  if(G.swim&&canStand){if(ml)G.stillT=0;else{G.stillT=(G.stillT||0)+dt;if(G.stillT>.6)G.swim=false}}
  if(G.exhausted&&canStand)G.swim=false;
  G.mode=G.swim?(G.exhausted?'sink':'swim'):'stand';
  if(G.mode!=='stand')G.crouch=false;
  const crouch=G.mode==='stand'&&G.crouch;G.crouchOn=crouch;
  let spd;
  if(G.mode==='stand'){spd=run&&!crouch?5.2:3.0;if(lv>.02)spd*=1-.65*clamp(lv/WAIST,0,1);if(deep)spd*=1-.5*clamp((lv-WAIST)/(STAND_MAX-WAIST),0,1);if(G.exhausted&&deep)spd=Math.min(spd,.6);if(crouch)spd*=.45;if(CHEST.held)spd*=run&&!crouch?CARRY.run:CARRY.walk}
  else if(G.mode==='swim'){spd=run&&G.str>.05?2.6:1.8;if(CHEST.held)spd*=CARRY.swim}else spd=.8;
  const sy=Math.sin(G.yaw),cy=Math.cos(G.yaw),vx=(mx*cy+mz*sy)*spd,vz=(-mx*sy+mz*cy)*spd;
  // move, then push back out of anything we walked into, along the surface: this turns the into-wall part
  // of the step into a smooth glide along it and rounds off corners. Walking straight into a wall eases sideways.
  const ox=P.x,oz=P.z,sdx=vx*dt,sdz=vz*dt,L=Math.hypot(sdx,sdz);
  if(L>0){P.x+=sdx;P.z+=sdz;const hit=resolve(P,.3);
    const ax=P.x,az=P.z,moved=Math.hypot(ax-ox,az-oz);
    if(hit&&moved<L*.4){const g=clrGrad(ax,az,.3),tx=-g[1],tz=g[0];
      const side=sgn=>clearance(ax+tx*sgn*.7,az+tz*sgn*.7,.3);let sg=G.slideSg||1;if(side(sg)<0&&side(-sg)>side(sg)+.15)sg=-sg;
      P.x+=tx*sg*L*.4;P.z+=tz*sg*L*.4;resolve(P,.3);
      if(Math.hypot(P.x-ax,P.z-az)<L*.15){P.x=ax;P.z=az}else G.slideSg=sg}   // the drift got nowhere (an inside corner): don't force it
    if(hit&&Math.hypot(P.x-ox,P.z-oz)<L*.12){P.x=ox;P.z=oz}}   // wedged: stand still rather than shuffle
  const cc=cellAt(P.x,P.z);if(cc>=0&&M.foot[cc])G.visited.add(cc);
  if(Math.hypot(P.x-G.lastTrail[0],P.z-G.lastTrail[1])>.6&&G.trail.length<16000){G.trail.push(P.x,P.z);G.lastTrail=[P.x,P.z]}
  const moved=Math.hypot(P.x-ox,P.z-oz);G.spdNow+=(moved/Math.max(dt,.001)-G.spdNow)*Math.min(1,dt*10);
  G.velX+=((P.x-ox)/Math.max(dt,.001)-G.velX)*Math.min(1,dt*6);G.velZ+=((P.z-oz)/Math.max(dt,.001)-G.velZ)*Math.min(1,dt*6);
  {const H=MC.hear,mv=G.spdNow>.5;let nz=0;if(G.mode==='stand'){if(mv)nz=crouch?H.crouch:(G.spdNow>3.6?H.run:H.walk)}else nz=mv?H.swim:H.swim*.4;if(SCR.contact)nz=Math.max(nz,H.scratch);if(CHEST.held&&mv)nz=Math.max(nz,crouch?CARRY.clank*.4:CARRY.clank);if(NET.on)nz=Math.max(nz,VO.r,parNoise());if(camY<lv-.02)nz*=.4;G.noise=nz}
  if(G.mode==='stand'){G.bobT+=moved*2.4;camY+=((crouch?.98:EYE)+Math.sin(G.bobT)*(crouch?.025:.045)-camY)*Math.min(1,dt*8)}
  const airL=ceilingAt(P.x,P.z)-.25;
  if(G.mode==='swim'){const surf=Math.min(lv+.22,airL)+Math.sin(G.t*1.7)*.035;
    if(keys.KeyC)camY-=1.8*dt;else if(camY<surf)camY=Math.min(surf,camY+(keys.Space?2.4:1.3)*dt);else camY+=(surf-camY)*Math.min(1,dt*4)}
  else if(G.mode!=='stand')camY-=.6*dt;
  camY=clamp(camY,.35,airL);
  const under=camY<lv-.02;
  const onBottom=G.mode!=='stand'&&camY<=.42;
  if(onBottom){G.str=Math.min(1,G.str+dt/24);if(G.exhausted&&G.str>=.35)G.exhausted=false}
  else if(G.mode==='swim'){G.str-=dt*(under?1/70:(run&&ml?1/24:1/42))*(CHEST.held?CARRY.drain:1);if(G.str<=0){G.str=0;G.exhausted=true;say(canStand?'Your arms give out. You find your footing.':'Your arms give out.')}}
  else if(G.mode==='stand'){G.str=Math.min(1,G.str+dt*(deep?1/16:1/7));if(G.exhausted&&G.str>=.35)G.exhausted=false}
  if(under)G.br-=dt/22;else G.br=Math.min(1,G.br+dt/3);
  if(G.br<=0){endGame(false);return}
  if(updateChest(dt,G.spdNow>.4,run&&ml>0))return;

  $('depth').textContent=[depthName(lv),crouch?'Crouching':''].filter(Boolean).join(' · ');
  const sS=$('mStr'),sB=$('mBr');sS.hidden=!(G.mode!=='stand'||G.str<.999);sB.hidden=!(under||G.br<.999);
  sS.querySelector('b').style.width=(G.str*100).toFixed(1)+'%';sB.querySelector('b').style.width=(Math.max(0,G.br)*100).toFixed(1)+'%';
  if(G.msgT>0){G.msgT-=dt;if(G.msgT<=0)$('msg').style.opacity=0}
  G.dripT-=dt;if(G.dripT<=0){drip();G.dripT=1.5+Math.random()*5}
  sound(under?.4:G.t<G.grace?.015:.03+.2*clamp((lv+.06)/1.5,0,1)+(lv>.05&&ml?.05:0),under?240:520);
  if(!ANG.spawned&&lv>=WAIST&&!(NET.on&&!NET.host)){spawnAngler();if(!G.flags.ang){G.flags.ang=1;say('Something heavy turns over in the water, far off. A small yellow light moves just above the surface.')}}
  updateMonster(dt);updateRats(dt);updateAngler(dt);
  if(MON.ready&&MON.obj.visible&&(MON.state==='chase'||MON.state==='alert')){const k=clamp(1-MON.dist/18,0,1);G.hbT=(G.hbT||0)-dt;if(G.hbT<=0){heartbeat(.35+.65*k);G.hbT=.95-.5*k}G.chaseK=k}else G.chaseK=Math.max(0,(G.chaseK||0)-dt);
}

