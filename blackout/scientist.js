// The renderer and lights, the first-person hands with flashlight and marker, and the scientist's body everyone wears.
// Tidewater's js/player-body.js does the same job there; the names both games' shared files use (scene, camera, ME, makeBody, LOOKS...) match.
const canvas=$('gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.BasicShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x040303);
const fogDry=new THREE.FogExp2(0x070404,.05);scene.fog=fogDry;
const camera=new THREE.PerspectiveCamera(72,1,.03,110);camera.rotation.order='YXZ';scene.add(camera);
scene.add(new THREE.AmbientLight(0x14161a,.5));
const lamp=new THREE.PointLight(0xdfe8ff,.25,3.2,1.8);scene.add(lamp);   // a little spill around you
const BEAM={on:3.1,dist:26,angle:.4};                                    // your flashlight: brightness, reach (m), half-angle
const spot=new THREE.SpotLight(0xf3f6ff,0,BEAM.dist,BEAM.angle,.55,1.25);scene.add(spot,spot.target);
spot.castShadow=true;spot.shadow.mapSize.set(512,512);spot.shadow.camera.near=.25;spot.shadow.camera.far=26;spot.shadow.bias=-.004;spot.shadow.normalBias=.03;
const _lp=new THREE.Vector3(),_lo=new THREE.Vector3(),_fw=new THREE.Vector3();

const gloveMat=new THREE.MeshPhongMaterial({color:0x9fc4d6,shininess:26});     // nitrile gloves
const sleeveMat=new THREE.MeshPhongMaterial({color:0xd9dcd8,shininess:4});
const cuffMat=new THREE.MeshPhongMaterial({color:0xbfc4c0,shininess:4});
const metal=new THREE.MeshPhongMaterial({color:0x23272a,shininess:50});
const stoneMat=new THREE.MeshPhongMaterial({color:0x15161a,shininess:40});
const cylG=new THREE.CylinderGeometry(1,1,1,7);
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_c=new THREE.Vector3(),_up=new THREE.Vector3(0,1,0),_m=new THREE.Matrix4();
function makeHand(s){const g=new THREE.Group();
  const palm=new THREE.Mesh(new THREE.BoxGeometry(.078,.03,.085),gloveMat);palm.position.z=-.04;g.add(palm);
  const fingers=[];for(let i=0;i<4;i++){const f=new THREE.Group();f.position.set(-.028+i*.019,0,-.083);const k=new THREE.Mesh(new THREE.BoxGeometry(.016,.018,.05),gloveMat);k.position.z=-.022;f.add(k);g.add(f);fingers.push(f)}
  const th=new THREE.Group();th.position.set(-.04*s,-.006,-.03);th.rotation.y=.5*s;const tk=new THREE.Mesh(new THREE.BoxGeometry(.018,.018,.045),gloveMat);tk.position.z=-.02;th.add(tk);g.add(th);
  const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.047,.05,.05,7),cuffMat);cuff.rotation.x=Math.PI/2;cuff.position.z=.025;g.add(cuff);
  return{g,fingers,th}}
function makeArm(s,curl){const upper=new THREE.Mesh(cylG,sleeveMat),fore=new THREE.Mesh(cylG,sleeveMat),hand=makeHand(s);
  camera.add(upper,fore,hand.g);hand.fingers.forEach(f=>f.rotation.x=-curl);hand.th.rotation.x=-curl*.5;
  return{s,upper,fore,hand,sh:new THREE.Vector3(.24*s,-.58,.16),w:new THREE.Vector3(.32*s,-.98,-.12),hd:new THREE.Vector3(0,0,-1)}}
const L1=.42,L2=.4;
function seg(mesh,a,b,r){_c.subVectors(b,a);const L=_c.length();mesh.position.addVectors(a,b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(_up,_c.normalize());mesh.scale.set(r,L,r)}
function poseArm(A){const S=A.sh,W=A.w;_a.subVectors(W,S);const d=clamp(_a.length(),.1,L1+L2-.002);_a.normalize();
  const a=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-a*a));
  _b.set(.6*A.s,-1,.3);_b.addScaledVector(_a,-_b.dot(_a)).normalize();
  const E=S.clone().addScaledVector(_a,a).addScaledVector(_b,h);
  seg(A.upper,S,E,.046);seg(A.fore,E,W,.038);
  _c.copy(W).add(A.hd);_m.lookAt(W,_c,_up);A.hand.g.position.copy(W);A.hand.g.quaternion.setFromRotationMatrix(_m)}
const RA=makeArm(1,.9),LA=makeArm(-1,1.35);LA.w.set(-.32,-.98,-.12);
// the marker pen and the flashlight, made once for your hands and once for each body. Both point along -z
function markerModel(){const g=new THREE.Group(),add=(rt,rb,h,m,z)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,8),m);o.rotation.x=-Math.PI/2;o.position.z=z;g.add(o)};add(.013,.013,.1,stoneMat,0);add(.0135,.0135,.03,new THREE.MeshPhongMaterial({color:0xd9dcd8}),.018);add(.004,.01,.022,new THREE.MeshPhongMaterial({color:0x4b5054}),-.06);add(.002,.005,.012,stoneMat,-.076);return g}
function torchModel(){const g=new THREE.Group(),add=(rt,rb,h,m,z)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,9),m);o.rotation.x=-Math.PI/2;o.position.z=z;g.add(o);return o};
  add(.02,.02,.15,metal,.01);add(.034,.021,.05,metal,-.085);add(.035,.035,.014,new THREE.MeshPhongMaterial({color:0xd6a01e,shininess:30}),-.112);const gl=add(.029,.029,.006,new THREE.MeshBasicMaterial({color:0xf6f8ff}),-.118);g.userData.lens=gl;return g}
const stone=new THREE.Group();stone.add(markerModel());stone.position.set(0,-.018,-.075);RA.hand.g.add(stone);   // "stone": what the shared code calls the thing you draw with
const lant=torchModel();camera.add(lant);const glass=lant.userData.lens;
const handFill=new THREE.PointLight(0xcfd8e8,.35,1.2,2);handFill.position.set(0,-.1,-.12);camera.add(handFill);
const HS={raise:0,ax:0,vx:0,az:0,vz:0,pyaw:0,ppitch:0};
const TIP=.15,REACH=1.2;
HS.aimW=new THREE.Vector3();HS.ruse=0;const EYEV=new THREE.Vector3();

// outfits: the coat, shirt, trim, trousers, hair and cuffs change
const LOOKS=[
  {n:'Lab white',coat:0xd9dcd8,sash:0x3f6f8a,trim:0xb8bdb9,pants:0x2f353b,hat:0x2a1c12,cuff:0x9fc4d6},
  {n:'Field teal',coat:0x3f7f7a,sash:0xd9dcd8,trim:0x2c5a56,pants:0x3a3f3c,hat:0x120f0d,cuff:0x9fc4d6},
  {n:'Hazard yellow',coat:0xd0a126,sash:0x2a2d30,trim:0x8a6a14,pants:0x3a3a34,hat:0x5a3a1c,cuff:0x2a2d30},
  {n:'Security navy',coat:0x27364f,sash:0xb8bdb9,trim:0x4b6286,pants:0x1d232c,hat:0x8a6a3a,cuff:0x1c1f24},
  {n:'Surgical green',coat:0x6fa083,sash:0x4f7a62,trim:0x4f7a62,pants:0x5d8a70,hat:0x1a1512,cuff:0xe6e2d6},
  {n:'Alarm red',coat:0x9a2c22,sash:0xd9dcd8,trim:0x5e1812,pants:0x2c2c2e,hat:0x2e2018,cuff:0x2a2d30},
  {n:'Ranger khaki',coat:0xa08c62,sash:0x4a5136,trim:0x6e5f3e,pants:0x5a513a,hat:0x9a4a22,cuff:0x6b4a2a},
  {n:'Night shift',coat:0x3a3d42,sash:0xc06a2a,trim:0x24262a,pants:0x222428,hat:0xb8b4a8,cuff:0x9fc4d6}];
let LOOK=0;try{LOOK=clamp(+(JSON.parse(localStorage.getItem('tidewater-net')||'{}').look)||0,0,LOOKS.length-1)}catch(e){}
function makeBody(){
  const mat=(c,o)=>new THREE.MeshPhongMaterial(Object.assign({color:c,shininess:6,flatShading:true},o||{})),lit=(c,o)=>typeof litMat==='function'?litMat(mat(c,o)):mat(c,o);
  const C={skin:lit(0xc4946f),coat:lit(0xd9dcd8),trim:lit(0xb8bdb9),sash:lit(0x3f6f8a),pants:lit(0x2f353b),boot:lit(0x1a1c1f,{shininess:30}),cuff:lit(0x9fc4d6,{shininess:26}),hat:lit(0x2a1c12),
    specs:lit(0x15171a,{shininess:60}),lens:lit(0xbfe0ea,{shininess:90}),eye:lit(0xe8e6e0),pupil:lit(0x141210),badge:lit(0xf0f0ea),strap:lit(0xd6a01e)};
  const J=(n,p,x,y,z)=>{const o=new THREE.Object3D();o.name=n;o.position.set(x,y,z);if(p)p.add(o);return o};
  const Bx=(w,h,d,m,x,y,z,p,rx,ry,rz)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,rz||0);p.add(o);return o};
  const Cy=(rt,rb,h,m,x,y,z,p,sg)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,sg||7),m);o.position.set(x,y,z);p.add(o);return o};
  const root=J('root',null,0,0,0),hips=J('hips',root,0,.95,0),spine=J('spine',hips,0,.12,0),chest=J('chest',spine,0,.2,0),neck=J('neck',chest,0,.22,0),head=J('head',neck,0,.05,0);
  const fp=[],r=rng(911);
  // hips and an open lab coat over a shirt, a lanyard with a badge, a pen pocket
  fp.push(Bx(.33,.2,.21,C.pants,0,-.03,0,hips),Bx(.34,.04,.22,C.boot,0,.07,0,hips));
  fp.push(Bx(.35,.23,.21,C.coat,0,.09,0,spine),Bx(.13,.23,.012,C.sash,0,.09,.108,spine));
  fp.push(Bx(.39,.3,.23,C.coat,0,.13,0,chest),Bx(.13,.28,.012,C.sash,0,.13,.118,chest),Bx(.05,.29,.018,C.trim,.085,.14,.12,chest,0,0,-.14),Bx(.05,.29,.018,C.trim,-.085,.14,.12,chest,0,0,.14),
    Bx(.22,.06,.2,C.coat,0,.3,-.01,chest),Bx(.12,.05,.2,C.coat,.19,.27,0,chest),Bx(.12,.05,.2,C.coat,-.19,.27,0,chest),
    Bx(.012,.2,.01,C.strap,.035,.2,.13,chest,0,0,.2),Bx(.012,.2,.01,C.strap,-.035,.2,.13,chest,0,0,-.2),Bx(.06,.08,.012,C.badge,0,.075,.132,chest),Bx(.03,.03,.014,C.skin,-.008,.085,.133,chest),
    Bx(.08,.08,.01,C.trim,.125,.1,.12,chest),Bx(.01,.05,.012,C.specs,.11,.155,.126,chest),Bx(.01,.05,.012,C.strap,.135,.155,.126,chest));
  const led=new THREE.MeshBasicMaterial({color:0x203020});fp.push(Bx(.055,.1,.035,C.specs,-.13,.17,.13,chest),Cy(.005,.006,.13,C.specs,-.15,.28,.13,chest,5),Bx(.012,.012,.01,led,-.115,.205,.15,chest));   // the radio, clipped to the coat
  fp.push(Cy(.05,.058,.1,C.skin,0,.03,0,neck),head);
  Bx(.19,.22,.2,C.skin,0,.11,0,head);Bx(.035,.06,.045,C.skin,0,.095,.112,head);Bx(.08,.016,.01,C.pupil,0,.04,.1,head);
  for(const s of[1,-1]){Bx(.04,.026,.01,C.eye,.048*s,.135,.101,head);Bx(.016,.02,.01,C.pupil,.046*s,.135,.106,head);Bx(.052,.012,.014,C.hat,.048*s,.17,.102,head,0,0,-.1*s);
    Bx(.066,.008,.01,C.specs,.048*s,.159,.116,head);Bx(.066,.008,.01,C.specs,.048*s,.112,.116,head);Bx(.008,.05,.01,C.specs,.081*s,.135,.116,head);Bx(.008,.05,.01,C.specs,.016*s,.135,.116,head);Bx(.008,.01,.12,C.specs,.099*s,.15,.055,head);Bx(.03,.05,.042,C.skin,.1*s,.11,0,head)}
  // hair
  const hat=J('hat',head,0,.215,0);Bx(.205,.05,.2,C.hat,0,.02,-.008,hat);Bx(.2,.15,.035,C.hat,0,-.055,-.1,hat);for(const s of[1,-1])Bx(.026,.1,.14,C.hat,.098*s,-.035,-.03,hat);
  for(let i=0;i<13;i++)Bx(.045+r()*.03,.04+r()*.03,.05+r()*.05,C.hat,(r()-.5)*.16,.045+r()*.012,(r()-.4)*.16,hat,(r()-.5)*.7,r()*3,(r()-.5)*.6);
  for(let i=0;i<6;i++)Bx(.035,.05,.03,C.hat,-.085+i*.034,.012+r()*.012,.095,hat,.35,0,(r()-.5)*.8);
  const legs=[];for(const s of[1,-1]){const th=J('thigh',hips,.09*s,-.04,0),sh=J('shin',th,0,-.45,0),ft=J('foot',sh,0,-.42,0);
    Cy(.078,.066,.45,C.pants,0,-.225,0,th);Cy(.064,.056,.42,C.pants,0,-.2,0,sh);Bx(.095,.07,.24,C.boot,0,0,.05,ft);Bx(.1,.02,.25,C.badge,0,-.036,.05,ft);legs.push({th,sh,ft,s})}
  const tails=[];[[.1,-.1,0],[-.1,-.1,0],[.185,-.01,Math.PI/2],[-.185,-.01,-Math.PI/2]].forEach(([x,z,ry],i)=>{const g=J('tail',hips,x,.04,z);g.rotation.y=ry;const tp=J('tp',g,0,0,0);
    Bx(.19,.52,.018,C.coat,0,-.26,0,tp);Bx(.19,.014,.022,C.trim,0,-.52,0,tp);tails.push({tp,back:i<2,s:x>0?1:-1});fp.push(g)});
  const arms=[];for(const s of[1,-1]){const up=new THREE.Mesh(cylG,C.coat),fo=new THREE.Mesh(cylG,C.coat),hand=new THREE.Group();root.add(up,fo,hand);
    const cf=new THREE.Mesh(new THREE.CylinderGeometry(.056,.06,.07,7),C.coat);cf.rotation.x=Math.PI/2;cf.position.z=.03;hand.add(cf);
    Bx(.072,.034,.085,C.cuff,0,0,-.05,hand);Bx(.068,.03,.05,C.cuff,0,-.018,-.1,hand,-.7,0,0);Bx(.022,.022,.05,C.cuff,-.042*s,-.008,-.045,hand,0,.5*s,0);
    arms.push({s,up,fo,hand,hd:new THREE.Vector3(0,-1,.25).normalize(),W:new THREE.Vector3()})}
  const lan=new THREE.Group();lan.add(torchModel());root.add(lan);const lg=lan.children[0].userData.lens;
  const stn=new THREE.Group();stn.add(markerModel());stn.position.set(0,-.018,-.075);arms[1].hand.add(stn);
  const v=()=>new THREE.Vector3(),q1=v(),q2=v(),q3=v(),q4=v(),q5=v(),p1=v(),p2=v(),p3=v(),p4=v(),p5=v(),mm=new THREE.Matrix4(),UP=new THREE.Vector3(0,1,0),FW=new THREE.Vector3(0,0,1);
  function ik(A,S,W,pole){const L1=.3,L2=.29;q1.subVectors(W,S);const d=clamp(q1.length(),.08,L1+L2-.005);q1.normalize();
    const a=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-a*a));q2.copy(pole).addScaledVector(q1,-pole.dot(q1)).normalize();
    const E=q3.copy(S).addScaledVector(q1,a).addScaledVector(q2,h),Wc=q4.copy(S).addScaledVector(q1,d);
    seg(A.up,S,E,.056);seg(A.fo,E,Wc,.048);A.W.copy(Wc);
    q5.copy(Wc).add(A.hd);mm.lookAt(Wc,q5,Math.abs(A.hd.y)>.9?FW:UP);A.hand.position.copy(Wc);A.hand.quaternion.setFromRotationMatrix(mm)}
  const R={phase:0};
  // st: speed, crouch, lantern (flashlight up), aimW (where the marker points), pitch, t, grab (struggling on the floor), lie (knocked flat)
  function update(dt,st){
    R.phase+=st.speed*dt*Math.PI/.72;const ph=R.phase,amp=clamp(st.speed/3,0,1.3),c=st.crouch,t=st.t,sn=Math.sin(ph),cs=Math.cos(ph);
    for(const L of legs){const g=L.s,bend=Math.max(0,cs*g)*.95*amp;L.th.rotation.x=-sn*g*.55*amp-1.25*c;L.sh.rotation.x=bend+1.9*c;L.ft.rotation.x=-.65*c-.1*bend;L.th.rotation.z=0}
    hips.position.set(0,.95-.42*c+Math.abs(cs)*.025*amp,-.1*c);hips.rotation.y=sn*.08*amp;
    spine.position.y=.12+Math.sin(t*1.6)*.004;spine.rotation.x=.32*c+.06*amp;chest.rotation.set(.12*c,-sn*.12*amp,0);
    neck.rotation.x=-.3*c;head.rotation.x=-clamp(st.pitch||0,-.9,.9)*.6;head.rotation.y=0;
    const gb=st.grab||0;if(gb>0){const k1=Math.sin(t*11),k2=Math.sin(t*11+2.4);for(const L of legs){const kk=L.s>0?k1:k2;L.th.rotation.x+=(-.5+kk*.55-L.th.rotation.x)*gb;L.sh.rotation.x+=(.8+Math.max(0,kk)*.6-L.sh.rotation.x)*gb;L.th.rotation.z=.14*L.s*gb}hips.position.set(0,.95,0);head.rotation.x=.35*gb;head.rotation.y=Math.sin(t*7)*.3*gb}
    for(const q of tails){if(q.back)q.tp.rotation.x=.1+.3*c+.2*amp+Math.sin(ph*2)*.05*amp;else{const th=legs[q.s>0?0:1].th.rotation.x;q.tp.rotation.z=Math.min(.1,th*.7)*(q.s>0?1:-1)}}
    root.updateMatrixWorld(true);
    for(const A of arms){const g=A.s,S=root.worldToLocal(chest.localToWorld(p1.set(.21*g,.25,0)));
      const fz=-sn*g*.22*amp;p2.set(S.x+.05*g,S.y-.52+.12*c,S.z+.06+fz+.2*c);
      A.hd.set(0,-1,.25).normalize();
      if(g>0&&st.lantern>0){p3.set(S.x-.05,S.y-.1,S.z+.36);p2.lerp(p3,st.lantern);p4.set(0,Math.sin((st.pitch||0)),1).normalize();A.hd.lerp(p4,st.lantern).normalize()}
      if(g<0&&st.aimW){const Tg=root.worldToLocal(p3.copy(st.aimW)),ak=st.aimK==null?1:st.aimK;p4.subVectors(Tg,S).normalize();p2.lerp(p5.copy(Tg).addScaledVector(p4,-.15),ak);A.hd.lerp(p4,ak).normalize()}
      if(gb>0){p3.set(S.x+.16*g,S.y+.02+Math.sin(t*13+g)*.06,S.z+.44);p2.lerp(p3,gb);p4.subVectors(p3,S).normalize();A.hd.lerp(p4,gb).normalize()}
      ik(A,S,p2,p5.set(.55*g,-.3,-1))}
    const g0=arms[0];lan.position.copy(g0.W).addScaledVector(g0.hd,.075);lan.quaternion.copy(g0.hand.quaternion);
  }
  root.rotation.order='YXZ';
  return{root,arms,lan,led,glass:lg,stone:stn,head,chest,update,setFP:b=>fp.forEach(o=>o.visible=!b),look:i=>{const L=LOOKS[i]||LOOKS[0];for(const k in L)if(C[k])C[k].color.setHex(L[k])}};
}
