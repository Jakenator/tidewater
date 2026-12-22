// The renderer and lights, the first-person hands and lantern, and the pirate body everyone wears.
const canvas=$('gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.BasicShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x020202);
const fogDry=new THREE.FogExp2(0x030303,0.13),fogWet=new THREE.FogExp2(0x0c1610,0.46);scene.fog=fogDry;
const camera=new THREE.PerspectiveCamera(72,1,0.03,32);camera.rotation.order='YXZ';scene.add(camera);
scene.add(new THREE.AmbientLight(0x1c2024,0.55));
const lamp=new THREE.PointLight(0xffa25a,1.5,7.5,1.8);scene.add(lamp);
const spot=new THREE.SpotLight(0xffaa62,0,13,.62,.65,1.6);scene.add(spot,spot.target);
const _lp=new THREE.Vector3(),_lo=new THREE.Vector3(),_fw=new THREE.Vector3();

const gloveMat=new THREE.MeshPhongMaterial({color:0xc4946f,shininess:6});
const sleeveMat=new THREE.MeshPhongMaterial({color:0x6a2420,shininess:3});
const cuffMat=new THREE.MeshPhongMaterial({color:0xb89140,shininess:30});
const metal=new THREE.MeshPhongMaterial({color:0x2c2723,shininess:20});
const stoneMat=new THREE.MeshPhongMaterial({color:0x8d877c,shininess:10,flatShading:true});
const cylG=new THREE.CylinderGeometry(1,1,1,7);
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_c=new THREE.Vector3(),_up=new THREE.Vector3(0,1,0),_m=new THREE.Matrix4();
function makeHand(s){const g=new THREE.Group();
  const palm=new THREE.Mesh(new THREE.BoxGeometry(.078,.03,.085),gloveMat);palm.position.z=-.04;g.add(palm);
  const fingers=[];for(let i=0;i<4;i++){const f=new THREE.Group();f.position.set(-.028+i*.019,0,-.083);const k=new THREE.Mesh(new THREE.BoxGeometry(.016,.018,.05),gloveMat);k.position.z=-.022;f.add(k);g.add(f);fingers.push(f)}
  const th=new THREE.Group();th.position.set(-.04*s,-.006,-.03);th.rotation.y=.5*s;const tk=new THREE.Mesh(new THREE.BoxGeometry(.018,.018,.045),gloveMat);tk.position.z=-.02;th.add(tk);g.add(th);
  const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.05,.053,.05,7),cuffMat);cuff.rotation.x=Math.PI/2;cuff.position.z=.025;g.add(cuff);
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
  seg(A.upper,S,E,.046);seg(A.fore,E,W,.037);
  _c.copy(W).add(A.hd);_m.lookAt(W,_c,_up);A.hand.g.position.copy(W);A.hand.g.quaternion.setFromRotationMatrix(_m)}
const RA=makeArm(1,.9),LA=makeArm(-1,1.35);
LA.w.set(-.32,-.98,-.12);
const stone=new THREE.Mesh(new THREE.DodecahedronGeometry(.042,0),stoneMat);stone.scale.set(1,.8,1.25);stone.position.set(0,-.022,-.11);RA.hand.g.add(stone);
const lant=new THREE.Group();camera.add(lant);
const bail=new THREE.Mesh(new THREE.TorusGeometry(.042,.005,4,10,Math.PI),metal);bail.position.y=-.042;
const lcap=new THREE.Mesh(new THREE.CylinderGeometry(.03,.056,.03,8),metal);lcap.position.y=-.058;
const glass=new THREE.Mesh(new THREE.CylinderGeometry(.044,.044,.1,8),new THREE.MeshBasicMaterial({color:0xff9a3c,transparent:true,opacity:.82,fog:false}));glass.position.y=-.122;
const lbase=new THREE.Mesh(new THREE.CylinderGeometry(.056,.05,.026,8),metal);lbase.position.y=-.184;
lant.add(bail,lcap,glass,lbase);
for(let i=0;i<4;i++){const bar=new THREE.Mesh(new THREE.BoxGeometry(.008,.1,.008),metal),a=i*Math.PI/2+.4;bar.position.set(Math.cos(a)*.048,-.122,Math.sin(a)*.048);lant.add(bar)}
const handFill=new THREE.PointLight(0xffa25a,.8,1.3,2);handFill.position.set(0,-.12,-.18);camera.add(handFill);
const HS={raise:0,ax:0,vx:0,az:0,vz:0,pyaw:0,ppitch:0};
const TIP=.15,REACH=1.12;
HS.aimW=new THREE.Vector3();HS.ruse=0;const EYEV=new THREE.Vector3();

// garb presets: the coat, sash, trim, trousers, hat and cuffs change, the rest stays
const LOOKS=[
  {n:'Crimson',coat:0x6a2420,sash:0x93302a,trim:0xb89140,pants:0x4b4339,hat:0x1b1715,cuff:0x3a2b1e},
  {n:'Navy',coat:0x1e2c4c,sash:0xc9b48a,trim:0xc9a24a,pants:0x3b3a40,hat:0x14161c,cuff:0x2a2c38},
  {n:'Sea green',coat:0x1f4a3e,sash:0xb0503a,trim:0xa8a090,pants:0x45423a,hat:0x1a1a16,cuff:0x2a3a30},
  {n:'Mustard',coat:0x8a6820,sash:0x4a2a5a,trim:0x2a2218,pants:0x3a3026,hat:0x2a1e14,cuff:0x4a3a1e},
  {n:'Plum',coat:0x4a2048,sash:0xc4903a,trim:0xc9a24a,pants:0x2e2a30,hat:0x18121a,cuff:0x3a2234},
  {n:'Ash',coat:0x55524c,sash:0x7a1e1e,trim:0x8e8a80,pants:0x2e2c2a,hat:0x121212,cuff:0x34322e},
  {n:'Sailcloth',coat:0xb8ab8c,sash:0x2e4e74,trim:0x6a5a3a,pants:0x5a4a38,hat:0x3a2c1e,cuff:0x7a6a4e},
  {n:'Ember',coat:0xa04a1a,sash:0x2a2a2a,trim:0xd8b060,pants:0x3a2a1e,hat:0x1a1410,cuff:0x5a2a10}];
let LOOK=0;try{LOOK=clamp(+(JSON.parse(localStorage.getItem('tidewater-net')||'{}').look)||0,0,LOOKS.length-1)}catch(e){}
function makePirate(){
  const mat=(c,o)=>new THREE.MeshPhongMaterial(Object.assign({color:c,shininess:6,flatShading:true},o||{}));
  const C={skin:mat(0xc4946f),coat:mat(0x6a2420),trim:mat(0xb89140,{shininess:40}),shirt:mat(0xcbbfa6),sash:mat(0x93302a),belt:mat(0x2a1d13),brass:mat(0xc9a24a,{shininess:50}),
    pants:mat(0x4b4339),boot:mat(0x1d1713,{shininess:20}),cuff:mat(0x3a2b1e),hat:mat(0x1b1715),beard:mat(0x3a2c22),hair:mat(0x2c2219),patch:mat(0x0d0c0b),eye:mat(0xe8e0cc),pupil:mat(0x141210),bone:mat(0xe6dcc6),metal:mat(0x2c2723,{shininess:20})};
  const J=(n,p,x,y,z)=>{const o=new THREE.Object3D();o.name=n;o.position.set(x,y,z);if(p)p.add(o);return o};
  const Bx=(w,h,d,m,x,y,z,p,rx,ry,rz)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,rz||0);p.add(o);return o};
  const Cy=(rt,rb,h,m,x,y,z,p,sg)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,sg||7),m);o.position.set(x,y,z);p.add(o);return o};
  const root=J('root',null,0,0,0),hips=J('hips',root,0,.95,0),spine=J('spine',hips,0,.12,0),chest=J('chest',spine,0,.2,0),neck=J('neck',chest,0,.22,0),head=J('head',neck,0,.05,0);
  const fp=[],r=rng(1777);
  fp.push(Bx(.34,.2,.22,C.pants,0,-.03,0,hips),Bx(.36,.06,.24,C.belt,0,.07,0,hips),Bx(.07,.05,.02,C.brass,0,.07,.125,hips),
  Bx(.37,.05,.25,C.sash,0,.115,0,hips),Bx(.06,.2,.03,C.sash,.13,0,.12,hips,0,0,.15),Bx(.05,.16,.03,C.sash,.165,-.02,.115,hips,0,0,-.2));
  fp.push(Bx(.35,.23,.23,C.coat,0,.09,0,spine),Bx(.1,.22,.012,C.shirt,0,.09,.116,spine));
  fp.push(Bx(.4,.3,.25,C.coat,0,.13,0,chest),Bx(.11,.27,.012,C.shirt,0,.13,.126,chest),
    Bx(.035,.29,.014,C.trim,.077,.13,.128,chest,0,0,-.16),Bx(.035,.29,.014,C.trim,-.077,.13,.128,chest,0,0,.16),
    Bx(.24,.07,.23,C.coat,0,.3,-.01,chest),Bx(.13,.05,.22,C.coat,.2,.27,0,chest),Bx(.13,.05,.22,C.coat,-.2,.27,0,chest),
    Bx(.13,.015,.22,C.trim,.2,.297,0,chest),Bx(.13,.015,.22,C.trim,-.2,.297,0,chest));
  for(const y of[.05,.13,.21])for(const x of[.12,-.12])fp.push(Bx(.026,.026,.014,C.brass,x,y,.129,chest));
  fp.push(Cy(.055,.062,.1,C.skin,0,.03,0,neck),head);
  Bx(.2,.22,.21,C.skin,0,.11,0,head);Bx(.04,.07,.05,C.skin,0,.1,.12,head);
  Bx(.046,.028,.01,C.eye,-.05,.135,.106,head);Bx(.017,.022,.01,C.pupil,-.048,.135,.112,head);Bx(.05,.014,.016,C.hair,-.05,.158,.106,head,0,0,.15);
  Bx(.062,.052,.018,C.patch,.05,.135,.108,head);Bx(.012,.17,.012,C.patch,-.025,.17,.107,head,0,0,1.16);Bx(.012,.012,.21,C.patch,.104,.145,0,head);Bx(.21,.012,.012,C.patch,0,.15,-.106,head);
  Bx(.03,.05,.045,C.skin,.105,.11,0,head);Bx(.03,.05,.045,C.skin,-.105,.11,0,head);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.018,.004,4,10),C.brass);ring.position.set(-.115,.07,.005);ring.rotation.y=Math.PI/2;head.add(ring);
  Bx(.17,.035,.035,C.beard,0,.068,.115,head);Bx(.05,.04,.03,C.beard,.085,.05,.11,head,0,0,.5);Bx(.05,.04,.03,C.beard,-.085,.05,.11,head,0,0,-.5);
  Bx(.21,.08,.11,C.beard,0,.02,.065,head);
  for(let i=0;i<12;i++){const x=-.095+i*.0173,l=.07+r()*.16;Bx(.022,l,.024,C.beard,x,.01-l/2,.085+r()*.035,head,(r()-.3)*.4,0,(r()-.5)*.5)}
  Bx(.026,.11,.06,C.beard,.1,.07,.035,head);Bx(.026,.11,.06,C.beard,-.1,.07,.035,head);
  Bx(.21,.13,.035,C.hair,0,.13,-.1,head);Bx(.035,.1,.16,C.hair,.1,.15,-.03,head);Bx(.035,.1,.16,C.hair,-.1,.15,-.03,head);
  for(let i=0;i<10;i++){const a=(i/9-.5)*2.6,l=.12+r()*.18;Bx(.03,l,.03,C.hair,Math.sin(a)*.105,.16-l/2,-Math.cos(a)*.1,head,(r()-.2)*.35,0,(r()-.5)*.45)}
  const hat=J('hat',head,0,.215,0);
  Cy(.11,.122,.13,C.hat,0,.07,0,hat,8);Cy(.07,.11,.025,C.hat,0,.145,0,hat,8);
  Bx(.045,.04,.012,C.bone,0,.075,.12,hat);Bx(.075,.01,.01,C.bone,0,.075,.126,hat,0,0,.6);Bx(.075,.01,.01,C.bone,0,.075,.126,hat,0,0,-.6);
  hat.add(new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.02,3),C.hat));
  for(let k=0;k<3;k++){const a1=k*2*Math.PI/3,a2=(k+1)*2*Math.PI/3,x1=.28*Math.sin(a1),z1=.28*Math.cos(a1),x2=.28*Math.sin(a2),z2=.28*Math.cos(a2);
    const mx=(x1+x2)/2,mz=(z1+z2)/2,L=Math.hypot(x2-x1,z2-z1),g=J('brim',hat,mx,.005,mz);g.rotation.y=Math.atan2(-(z2-z1),x2-x1);
    const out=(Math.sin(g.rotation.y)*mx+Math.cos(g.rotation.y)*mz)>0?1:-1,w=J('wall',g,0,0,0);w.rotation.x=.42*out;
    Bx(L*.9,.1,.016,C.hat,0,.05,0,w);Bx(L*.9,.014,.022,C.trim,0,.1,0,w)}
  const legs=[];for(const s of[1,-1]){const th=J('thigh',hips,.1*s,-.04,0),sh=J('shin',th,0,-.45,0),ft=J('foot',sh,0,-.42,0);
    Cy(.08,.07,.45,C.pants,0,-.225,0,th);Cy(.07,.06,.42,C.boot,0,-.22,0,sh);Cy(.088,.082,.09,C.cuff,0,-.04,0,sh);
    Bx(.1,.075,.25,C.boot,0,0,.055,ft);Bx(.105,.025,.1,C.cuff,0,-.03,-.02,ft);legs.push({th,sh,ft,s})}
  const tails=[];[[.1,-.12,0],[-.1,-.12,0],[.2,-.02,Math.PI/2],[-.2,-.02,-Math.PI/2]].forEach(([x,z,ry],i)=>{const g=J('tail',hips,x,.02,z);g.rotation.y=ry;const tp=J('tp',g,0,0,0);
    Bx(.17,.5,.022,C.coat,0,-.25,0,tp);Bx(.17,.02,.026,C.trim,0,-.5,0,tp);tails.push({tp,back:i<2,s:x>0?1:-1});fp.push(g)});
  const arms=[];for(const s of[1,-1]){const up=new THREE.Mesh(cylG,C.coat),fo=new THREE.Mesh(cylG,C.coat),hand=new THREE.Group();root.add(up,fo,hand);
    const cf=new THREE.Mesh(new THREE.CylinderGeometry(.068,.075,.09,7),C.coat);cf.rotation.x=Math.PI/2;cf.position.z=.035;hand.add(cf);
    const ct=new THREE.Mesh(new THREE.CylinderGeometry(.077,.077,.016,7),C.trim);ct.rotation.x=Math.PI/2;ct.position.z=-.008;hand.add(ct);
    Bx(.072,.034,.085,C.skin,0,0,-.05,hand);Bx(.068,.03,.05,C.skin,0,-.018,-.1,hand,-.7,0,0);Bx(.022,.022,.05,C.skin,-.042*s,-.008,-.045,hand,0,.5*s,0);
    arms.push({s,up,fo,hand,hd:new THREE.Vector3(0,-1,.25).normalize(),W:new THREE.Vector3()})}
  const lan=new THREE.Group();root.add(lan);
  const lb=new THREE.Mesh(new THREE.TorusGeometry(.042,.005,4,10,Math.PI),C.metal);lb.position.y=-.042;
  const lc=new THREE.Mesh(new THREE.CylinderGeometry(.03,.056,.03,8),C.metal);lc.position.y=-.058;
  const lg=new THREE.Mesh(new THREE.CylinderGeometry(.044,.044,.1,8),new THREE.MeshBasicMaterial({color:0xff9a3c,transparent:true,opacity:.85}));lg.position.y=-.122;
  const lbs=new THREE.Mesh(new THREE.CylinderGeometry(.056,.05,.026,8),C.metal);lbs.position.y=-.184;lan.add(lb,lc,lg,lbs);
  for(let i=0;i<4;i++){const bar=new THREE.Mesh(new THREE.BoxGeometry(.008,.1,.008),C.metal),a=i*Math.PI/2+.4;bar.position.set(Math.cos(a)*.048,-.122,Math.sin(a)*.048);lan.add(bar)}
  const stn=new THREE.Mesh(new THREE.DodecahedronGeometry(.042,0),stoneMat);stn.scale.set(1,.8,1.25);stn.position.set(0,-.022,-.11);arms[1].hand.add(stn);
  const v=()=>new THREE.Vector3(),q1=v(),q2=v(),q3=v(),q4=v(),q5=v(),p1=v(),p2=v(),p3=v(),p4=v(),p5=v(),mm=new THREE.Matrix4(),UP=new THREE.Vector3(0,1,0),FW=new THREE.Vector3(0,0,1);
  function ik(A,S,W,pole){const L1=.3,L2=.29;q1.subVectors(W,S);const d=clamp(q1.length(),.08,L1+L2-.005);q1.normalize();
    const a=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-a*a));q2.copy(pole).addScaledVector(q1,-pole.dot(q1)).normalize();
    const E=q3.copy(S).addScaledVector(q1,a).addScaledVector(q2,h),Wc=q4.copy(S).addScaledVector(q1,d);
    seg(A.up,S,E,.06);seg(A.fo,E,Wc,.052);A.W.copy(Wc);
    q5.copy(Wc).add(A.hd);mm.lookAt(Wc,q5,Math.abs(A.hd.y)>.9?FW:UP);A.hand.position.copy(Wc);A.hand.quaternion.setFromRotationMatrix(mm)}
  const R={phase:0,ax:0,vx:0};
  function update(dt,st){
    R.phase+=st.speed*dt*Math.PI/.72;const ph=R.phase,amp=clamp(st.speed/3,0,1.3),c=st.crouch,sw=st.swim,t=st.t,sn=Math.sin(ph),cs=Math.cos(ph),kick=Math.sin(t*5.5)*.35*sw;
    for(const L of legs){const g=L.s,bend=Math.max(0,cs*g)*.95*amp*(1-sw);
      L.th.rotation.x=-sn*g*.55*amp*(1-sw)-1.25*c+kick*g-.25*sw;
      L.sh.rotation.x=bend+1.9*c+.35*sw+Math.max(0,-kick*g)*.6;
      L.ft.rotation.x=-.65*c-.1*bend+.5*sw}
    hips.position.set(0,.95-.42*c+Math.abs(cs)*.025*amp*(1-sw),-.1*c);hips.rotation.y=sn*.08*amp;
    spine.position.y=.12+Math.sin(t*1.6)*.004;spine.rotation.x=.32*c+.06*amp+.15*sw;chest.rotation.set(.12*c,-sn*.12*amp,0);
    neck.rotation.x=-.3*c;head.rotation.x=-clamp(st.pitch||0,-.9,.9)*.6-.15*sw;head.rotation.y=0;
    const gb=st.grab||0,sl=st.slam||0;
    if(gb>0||sl>0){const k1=Math.sin(t*9.5),k2=Math.sin(t*9.5+2.4),lim=Math.sin(t*1.7)*.04;
      for(const L of legs){const g=L.s,kk=g>0?k1:k2,th=-.3+kk*.6,shn=.45+Math.max(0,kk)*.6;
        L.th.rotation.x+=(th-L.th.rotation.x)*gb;L.sh.rotation.x+=(shn-L.sh.rotation.x)*gb;L.ft.rotation.x+=(.45-L.ft.rotation.x)*gb;
        L.th.rotation.x+=(-.04-L.th.rotation.x)*sl;L.sh.rotation.x+=(.1-L.sh.rotation.x)*sl;L.ft.rotation.x+=(.15-L.ft.rotation.x)*sl;L.th.rotation.z=.16*g*sl}
      hips.position.set(0,.95,0);hips.rotation.y=0;spine.rotation.x=-.12*gb+.02*sl;chest.rotation.set(-.1*gb+Math.sin(t*9.5)*.06*gb,0,0);
      head.rotation.x=-.45*gb+.15*sl;head.rotation.y=.65*sl+lim;neck.rotation.x=-.1*gb}
    else for(const L of legs)L.th.rotation.z=0;
    for(const T of tails){if(T.back)T.tp.rotation.x=.12+.3*c+.18*amp+.4*sw+Math.sin(ph*2)*.05*amp;
      else{const th=legs[T.s>0?0:1].th.rotation.x;T.tp.rotation.z=(Math.min(.1,th*.7)+.3*sw)*(T.s>0?1:-1)}}
    root.updateMatrixWorld(true);
    for(const A of arms){const g=A.s,S=root.worldToLocal(chest.localToWorld(p1.set(.22*g,.25,0)));
      const fz=-sn*g*.22*amp*(1-sw);p2.set(S.x+.05*g,S.y-.52+.12*c,S.z+.06+fz+.2*c);
      if(sw>0){p3.set(S.x+.2*g,S.y-.12,S.z+.28+Math.sin(t*3+g)*.12);p2.lerp(p3,sw)}
      A.hd.set(0,-1,.25).normalize();
      if(g>0&&st.lantern>0){p3.set(S.x-.06,S.y-.04,S.z+.42);p2.lerp(p3,st.lantern);p4.set(.1,.1,1).normalize();A.hd.lerp(p4,st.lantern).normalize()}
      if(g<0&&st.aimW){const Tg=root.worldToLocal(p3.copy(st.aimW)),ak=st.aimK==null?1:st.aimK;p4.subVectors(Tg,S).normalize();p2.lerp(p5.copy(Tg).addScaledVector(p4,-.15),ak);A.hd.lerp(p4,ak).normalize()}
      if(gb>0){if(st.handsW){root.worldToLocal(p3.copy(st.handsW[g>0?0:1]))}else p3.set(S.x+.12*g,S.y+.5,S.z+.28);p3.x+=Math.sin(t*13+g)*.03;p2.lerp(p3,gb);p4.subVectors(p3,S).normalize();A.hd.lerp(p4,gb).normalize()}
      if(sl>0){p3.set(S.x+.56*g,S.y-.12,S.z-.08+.05*g);p2.lerp(p3,sl);A.hd.lerp(p4.set(.6*g,-.2,-.8).normalize(),sl).normalize()}
      ik(A,S,p2,p5.set(.55*g,-.3,-1))}
    const g0=arms[0];lan.position.copy(g0.W).addScaledVector(g0.hd,.075);lan.position.y-=.012;
    R.vx+=(-30*R.ax-3*R.vx+cs*amp*1.2)*dt;R.ax+=R.vx*dt;lan.rotation.set(R.ax,0,0);
  }
  root.rotation.order='YXZ';
  return{root,arms,lan,glass:lg,stone:stn,head,chest,update,setFP:b=>fp.forEach(o=>o.visible=!b),look:i=>{const L=LOOKS[i]||LOOKS[0];for(const k in L)if(C[k])C[k].color.setHex(L[k])}};
}
const ME=makePirate();ME.look(LOOK);scene.add(ME.root);ME.setFP(true);ME.root.traverse(o=>{if(o.isMesh)o.receiveShadow=true});
camera.traverse(o=>{if(o.isMesh)o.receiveShadow=true});


