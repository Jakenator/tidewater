// The chest: carrying, dropping and loading it. Tuning: CARRY.
// ================= The captain's chest =================
// sits in the shaft of light. Carry it back to the rowboat to win. It's heavy: slower on foot and in the water,
// swimming with it burns strength three times as fast, and it clanks with every step.
const CARRY={walk:.7,run:.6,swim:.6,drain:3,clank:6};   // speed multipliers while carrying, swim strength drain x, how far the clank carries (m)
const CHEST={o:new THREE.Group(),held:false,x:0,z:0,y:0,vy:0,yaw:0,step:-1,swT:0,warnT:0,promptT:0};
{const g=CHEST.o,wood=new THREE.MeshPhongMaterial({map:texPlank,color:0x9a6c45,shininess:6,flatShading:true}),
   inner=new THREE.MeshPhongMaterial({color:0x3a2616,shininess:2,flatShading:true,side:THREE.DoubleSide}),
   iron=new THREE.MeshPhongMaterial({color:0x3b3631,shininess:45,specular:0x777068,flatShading:true}),
   gold=new THREE.MeshPhongMaterial({color:0xe2b246,emissive:0x4a320a,shininess:95,specular:0xfff2b8,flatShading:true}),
   gem=new THREE.MeshPhongMaterial({color:0xb0182a,emissive:0x2a0308,shininess:120,specular:0xffffff,flatShading:true});
  const W=.7,H=.34,D=.44,R=D/2,t=.035,mk=(geo,m,par,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;par.add(o);return o};
  // the box: four walls and a floor, so it's hollow with the gold sitting inside
  mk(new THREE.BoxGeometry(W,t,D),wood,g,0,t/2,0);
  for(const sz of[-1,1])mk(new THREE.BoxGeometry(W,H,t),wood,g,0,H/2,sz*(D/2-t/2));
  for(const sx of[-1,1])mk(new THREE.BoxGeometry(t,H,D-2*t),wood,g,sx*(W/2-t/2),H/2,0);
  // iron: a base rim, a top rim, corner brackets and two straps that run over the box
  mk(new THREE.BoxGeometry(W+.012,.035,D+.012),iron,g,0,.0175,0);for(const sz of[-1,1])mk(new THREE.BoxGeometry(W+.012,.025,.045),iron,g,0,H-.0125,sz*(D/2-.0165));for(const sx of[-1,1])mk(new THREE.BoxGeometry(.045,.025,D+.012),iron,g,sx*(W/2-.0165),H-.0125,0);
  for(const sx of[-1,1])for(const sz of[-1,1])mk(new THREE.BoxGeometry(.06,H,.06),iron,g,sx*(W/2-.024),H/2,sz*(D/2-.024));
  for(const sx of[-.2,.2]){mk(new THREE.BoxGeometry(.05,H,.012),iron,g,sx,H/2,D/2+.004);mk(new THREE.BoxGeometry(.05,H,.012),iron,g,sx,H/2,-D/2-.004)}
  for(const sx of[-1,1]){const h=mk(new THREE.TorusGeometry(.045,.009,5,10),iron,g,sx*(W/2+.012),H*.62,0);h.rotation.y=Math.PI/2;mk(new THREE.BoxGeometry(.012,.05,.09),iron,g,sx*(W/2+.006),H*.72,0)}
  mk(new THREE.BoxGeometry(.1,.08,.014),iron,g,0,H-.06,D/2+.007);   // lock plate
  // the gold: a bed of coins filling the box, heaped in the middle, with a few gems
  mk(new THREE.BoxGeometry(W-2*t,.02,D-2*t),gold,g,0,H-.05,0);
  for(const [x,z,s] of[[-.12,.02,1],[.1,-.03,1.15],[.0,.06,.8],[.2,.07,.7],[-.22,-.06,.75]]){const m=mk(new THREE.SphereGeometry(.085*s,7,4,0,6.29,0,1.3),gold,g,x,H-.055,z);m.scale.set(1.5,.5,1.1)}
  for(let i=0;i<16;i++){const c=mk(new THREE.CylinderGeometry(.026,.026,.007,8),gold,g,(Math.random()-.5)*(W-.14),H-.02+Math.random()*.035,(Math.random()-.5)*(D-.12));c.rotation.set((Math.random()-.5)*.9,0,(Math.random()-.5)*.9)}
  for(const [x,z] of[[-.05,-.05],[.15,.04]])mk(new THREE.OctahedronGeometry(.025,0),gem,g,x,H+.005,z).scale.set(1,1.3,1);
  // the lid: a closed half-barrel hinged at the back edge, with straps that follow its curve and a hasp at the front
  const lid=new THREE.Group();lid.position.set(0,H,-D/2);g.add(lid);
  const arc=(r,len)=>new THREE.CylinderGeometry(r,r,len,12,1,false,0,Math.PI).rotateZ(Math.PI/2);
  mk(arc(R,W-.004),wood,lid,0,0,R);mk(new THREE.BoxGeometry(W-.03,.004,D-.03),inner,lid,0,.002,R);
  for(const sx of[-1,1]){mk(arc(R+.006,.04),iron,lid,sx*.2,0,R);mk(arc(R+.005,.03),iron,lid,sx*(W/2-.012),0,R)}
  mk(new THREE.BoxGeometry(.05,.09,.012),iron,lid,0,-.02,D+.004);
  for(const sx of[-.2,.2])mk(new THREE.CylinderGeometry(.012,.012,.06,6).rotateZ(Math.PI/2),iron,g,sx,H,-D/2-.006);   // hinges
  CHEST.lid=lid;lid.rotation.x=-1.95;
  scene.add(g)}
function chestPlace(x,z,yaw){const C=CHEST;C.held=false;C.loadT=0;C.lid.rotation.x=-1.95;if(C.o.parent!==scene)scene.add(C.o);C.x=x;C.z=z;C.y=0;C.vy=0;C.yaw=yaw||0;C.o.scale.setScalar(1);C.o.position.set(x,0,z);C.o.rotation.set(0,C.yaw,0)}
function chestPick(){const C=CHEST;C.held=true;C.lid.rotation.x=0;G.crouch=false;if(G.view!=='tp'){camera.add(C.o)}else if(C.o.parent!==scene)scene.add(C.o);MB.r=false;SCR.last=null;clank(1.2);say('You heave the chest up. It\'s heavy.')}
function chestDrop(soft){const C=CHEST;if(!C.held)return;C.held=false;if(C.o.parent!==scene)scene.add(C.o);
  const fx=-Math.sin(G.yaw),fz=-Math.cos(G.yaw);let x=P.x+fx*.6,z=P.z+fz*.6;if(hits(x,z,.3,true)){x=P.x;z=P.z}
  C.x=x;C.z=z;C.y=Math.max(0,camY-.55);C.vy=soft?0:-.5;C.yaw=G.yaw;C.o.scale.setScalar(1);C.o.position.set(x,C.y,z);C.o.rotation.set(0,C.yaw,0);clank(soft?.7:1.3);if(NET.on)netChestReq({k:'drop',x:C.x,z:C.z,y:C.y,yaw:C.yaw})}
function clank(a){return;   // no chest sounds for now
  if(!AC)return;try{const t=AC.currentTime,d=AC.destination,v=a*(camY<G.level-.02?.35:1);
  noiseHit(t,d,2900,3,.18*v,.1);noiseHit(t+.03+Math.random()*.03,d,4200,5,.1*v,.08);
  bell(t+.004,d,540+Math.random()*90,.05*v,.4);bell(t+.025+Math.random()*.03,d,830+Math.random()*140,.035*v,.3);bell(t+.06+Math.random()*.04,d,1240+Math.random()*200,.022*v,.22);
  const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(55,t+.09);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.14*v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.12);o.connect(g).connect(d);o.start(t);o.stop(t+.14)}catch(e){}}
function chestLoad(){const C=CHEST;C.held=false;OUT.boat.g.add(C.o);C.o.position.set(0,.06,.35);C.o.rotation.set(0,Math.PI/2+.15,0);C.o.scale.setScalar(1);C.x=C.z=1e9;C.loadT=1.4;say('You heave the chest over the side. It thumps into the boat.')}
function chestNear(){const C=CHEST;return !C.held&&Math.hypot(P.x-C.x,P.z-C.z)<1.5&&Math.abs(camY-(C.y+.3))<2.1}
function chestKey(){if(GRAB.on||DEATH.on||G.phase!=='play'||CHEST.loadT>0)return;if(NET.on){netChestKey();return}if(CHEST.held){const [bx,bz]=boatPos();if(Math.hypot(P.x-bx,P.z-bz)<2.4){chestLoad();return}chestDrop(true);return}else if(chestNear())chestPick()}
function boatPos(){return MOUTH?toW(7.25,2.0):[1e9,1e9]}
function updateChest(dt,moving,running){const C=CHEST,pr=$('prompt');let msg='';
  if(C.held){if(G.view==='tp'){if(C.o.parent!==scene)scene.add(C.o);const fx=-Math.sin(G.yaw),fz=-Math.cos(G.yaw);C.o.position.set(P.x+fx*.42,.78+(camY-EYE)*.9,P.z+fz*.42);C.o.rotation.set(0,G.yaw,0);C.o.scale.setScalar(.85)}
    else{if(C.o.parent!==camera)camera.add(C.o);const sw=Math.sin(G.bobT*.5)*.012;C.o.position.set(sw,-.47+Math.abs(Math.sin(G.bobT))*.012,-.72);C.o.rotation.set(.5,sw*2,sw*1.5);C.o.scale.setScalar(.6)}
    // a clank on every footstep, softer when you're careful
    if(G.mode==='stand'){const st=Math.floor(G.bobT/Math.PI);if(st!==C.step){C.step=st;if(moving)clank(running?1.1:G.crouchOn?.35:.75)}}
    else{C.swT-=dt;if(moving&&C.swT<=0){C.swT=.8+Math.random()*.5;clank(.4)}}
    const [bx,bz]=boatPos();msg=Math.hypot(P.x-bx,P.z-bz)<2.4?'Load chest into boat : [E]':'Drop chest : [E]'}
  else if(C.loadT>0){C.loadT-=dt;if(C.loadT<=0){endGame(true);return true}}
  else{if(C.y>0||C.vy){C.vy-=(C.y<G.level?3:9.8)*dt;C.y=Math.max(0,C.y+C.vy*dt);if(C.y<=0){if(C.vy<-1.5)clank(.8);C.vy=0}C.o.position.y=C.y}
    if(chestNear())msg='Pick up chest : [E]';
    C.warnT-=dt;const [bx,bz]=boatPos();if(Math.hypot(P.x-bx,P.z-bz)<2.3&&C.warnT<=0&&G.t>20){C.warnT=12;say('Not without the captain\'s chest.')}}
  if(pr.textContent!==msg)pr.textContent=msg;pr.style.opacity=msg?1:0;return false}

