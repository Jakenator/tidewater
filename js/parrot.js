// The parrot messenger. Tuning: PARC.
// ---------- the parrot ----------
// It rides on one diver's shoulder (the host's, at the start of each dive). Hold Tab and it stretches over to listen;
// let go and it flies to the nearest crewmate who isn't right beside you and says it back to them in a parrot's pitch.
// A diver who's been lost can still hold Tab: the parrot speaks for them wherever it is.
const PARC={near:3,speed:9.5,flyY:2.4,maxRec:10,rate:1.5,speakR:4,sr:12000,chunk:9000};
// near: closer than this (m) is "right next to you", so it refuses. speed: m/s (a run is 5.2). rate: playback speed, which is the pitch-up.
// speakR: how far the monsters hear the parrot talking on your shoulder (m). sr: recording sample rate. maxRec: seconds.
function makeParrot(){const mat=c=>new THREE.MeshPhongMaterial({color:c,shininess:12,flatShading:true});
  const C={red:mat(0xc8261e),yel:mat(0xe8b530),blu:mat(0x2a5bb8),face:mat(0xeee6d6),beak:mat(0xd9cfb8),dark:mat(0x221c18),eye:mat(0x0c0a09),foot:mat(0x5a4a40),rim:mat(0xf08a5c)};
  const Bx=(w,h,d,m,x,y,z,p,rx,ry,rz)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,rz||0);p.add(o);return o};
  const J=(p,x,y,z)=>{const o=new THREE.Object3D();o.position.set(x,y,z);p.add(o);return o};
  const root=new THREE.Object3D();root.rotation.order='YXZ';const body=J(root,0,.02,0);body.rotation.x=-.25;
  Bx(.085,.15,.09,C.red,0,.08,0,body);Bx(.07,.1,.02,C.red,0,.07,.045,body);Bx(.02,.02,.02,C.foot,.025,-.005,.02,body);Bx(.02,.02,.02,C.foot,-.025,-.005,.02,body);
  const tail=J(body,0,.02,-.04);Bx(.045,.2,.012,C.red,0,-.1,-.01,tail,-.35);Bx(.03,.17,.012,C.blu,0,-.1,-.02,tail,-.3);
  const wings=[];for(const s of[1,-1]){const w=J(body,.046*s,.14,0);Bx(.014,.13,.085,C.red,.004*s,-.045,-.005,w);Bx(.012,.07,.08,C.yel,.006*s,-.09,-.008,w);Bx(.01,.08,.07,C.blu,.007*s,-.14,-.012,w);wings.push({w,s})}
  const neck=J(body,0,.155,.012),nk=Bx(.05,1,.05,C.red,0,.5,0,neck);
  const head=new THREE.Object3D();root.add(head);
  Bx(.07,.07,.08,C.red,0,0,0,head);for(const s of[1,-1]){Bx(.008,.04,.045,C.face,.036*s,-.002,.012,head);Bx(.01,.014,.014,C.eye,.041*s,.006,.016,head)}
  const ears=[];for(const s of[1,-1]){const e=new THREE.Object3D();e.position.set(.0355*s,-.004,-.022);head.add(e);Bx(.005,.028,.028,C.rim,0,0,0,e);Bx(.006,.018,.018,C.red,.0005*s,0,0,e);const hole=Bx(.007,.011,.011,C.eye,.0012*s,0,0,e);ears.push({e,hole,s})}
  const up=new THREE.Mesh(new THREE.CylinderGeometry(0,.024,.055,4),C.beak);up.rotation.set(Math.PI/2+.45,Math.PI/4,0);up.position.set(0,-.004,.058);head.add(up);
  const jaw=J(head,0,-.018,.03);Bx(.03,.018,.035,C.dark,0,-.008,.016,jaw);
  root.scale.setScalar(1.3);root.traverse(o=>{if(o.isMesh)o.receiveShadow=true});
  return{root,body,tail,wings,neck,nk,head,jaw,ears,k:0,kv:0,len:.05,ev:0}}
const PAR={o:makeParrot(),st:'off',h:null,to:null,clip:null,pos:new THREE.Vector3(),vel:new THREE.Vector3(),yaw:0,roll:0,pitch:0,fT:0,shake:0,tilt:0,tiltT:1,q:[],cur:null,flow:null,flowKey:-1,gone:0};
scene.add(PAR.o.root);PAR.o.root.visible=false;
const CLIPS=new Map(),REC={on:false,ghost:false,t:0,n:0,out:null};let _clipN=0;
const _pa=new THREE.Vector3(),_pb=new THREE.Vector3(),_pc=new THREE.Vector3(),_pq=new THREE.Quaternion(),_pq2=new THREE.Quaternion(),_pm=new THREE.Matrix4(),_pU=new THREE.Vector3(0,1,0);
const meAlive=()=>(G.phase==='play'||G.phase==='paused')&&!DEATH.on&&!GRAB.on;
const crewAlive=()=>{for(const p of NET.peers.values())if(peerOn(p))return true;return false};
const lostNow=()=>NET.on&&NET.round>0&&G.phase==='end'&&!NET.loaded&&crewAlive();
// where the holder's shoulder is; also gives their facing
function shoulderOf(id,out){if(id===NET.id){ME.chest.localToWorld(out.set(-.19,.31,-.01));return ME.root.rotation.y}
  const p=NET.peers.get(id);if(!p)return null;if(p.body&&p.body.root.visible){p.body.chest.localToWorld(out.set(-.19,.31,-.01));return p.body.root.rotation.y}
  if(!p.st)return null;out.set(p.st.x,(p.st.m==='stand'?0:p.st.y-1.62)+1.58,p.st.z);return(p.st.yaw||0)+Math.PI}
function livingNear(x,z,minD,skip){let best=null,bd=1e9;
  if(meAlive()&&skip!==NET.id){const d=Math.hypot(P.x-x,P.z-z);if(d>=minD&&d<bd){bd=d;best=NET.id}}
  for(const p of NET.peers.values()){if(p.id===skip||!peerOn(p)||(p.dyingT&&T-p.dyingT<8))continue;const d=Math.hypot(p.x-x,p.z-z);if(d>=minD&&d<bd){bd=d;best=p.id}}
  return best}
function parReset(h){Object.assign(PAR,{st:h?'perch':'off',h:h||null,to:null,clip:null,q:[],shake:0,gone:0});if(PAR.cur)parStop();if(h&&shoulderOf(h,PAR.pos)===null)PAR.pos.set(P.x,1.6,P.z);REC.on&&recStop()}

// recording: the mic, averaged down to 12 kHz, 8-bit mu-law (about 12 KB a second)
const muEnc=x=>{const s=clamp(x,-1,1);return Math.round((Math.sign(s)*Math.log1p(255*Math.abs(s))/Math.log(256)+1)*127.5)},muDec=b=>{const m=b/127.5-1;return Math.sign(m)*(Math.pow(256,Math.abs(m))-1)/255};
function recStart(ghost){const t=micTrack();if(!AC||!t){say('The parrot can\'t hear you: no microphone.');return false}if(NET.muted){say('Your microphone is off (N). The parrot can\'t hear you.');return false}
  REC.src=AC.createMediaStreamSource(new MediaStream([t]));REC.sp=AC.createScriptProcessor(4096,1,1);REC.z=AC.createGain();REC.z.gain.value=0;REC.src.connect(REC.sp);REC.sp.connect(REC.z);REC.z.connect(AC.destination);
  Object.assign(REC,{on:true,ghost:!!ghost,t:0,n:0,out:new Uint8Array(PARC.sr*PARC.maxRec),step:AC.sampleRate/PARC.sr,ph:0,acc:0,cnt:0});
  REC.sp.onaudioprocess=e=>{if(!REC.on)return;const d=e.inputBuffer.getChannelData(0);for(let i=0;i<d.length;i++){REC.acc+=d[i];REC.cnt++;if(++REC.ph>=REC.step){REC.ph-=REC.step;if(REC.n<REC.out.length)REC.out[REC.n++]=muEnc(REC.acc/REC.cnt);REC.acc=REC.cnt=0}}};
  parHud();return true}
function recStop(){if(!REC.on)return null;REC.on=false;try{REC.src.disconnect();REC.sp.disconnect();REC.z.disconnect()}catch(e){}REC.sp.onaudioprocess=null;parHud();return REC.out.slice(0,REC.n)}
function clipBuf(bytes){const n=bytes.length;if(n<PARC.sr*.15||!AC)return null;const b=AC.createBuffer(1,n,PARC.sr),d=b.getChannelData(0);let pk=0;
  for(let i=0;i<n;i++){d[i]=muDec(bytes[i]);pk=Math.max(pk,Math.abs(d[i]))}const g=Math.min(8,.9/Math.max(pk,1e-4));for(let i=0;i<n;i++)d[i]*=g;return b}
function clipSend(bytes){const id=NET.id+'-'+(++_clipN),n=Math.max(1,Math.ceil(bytes.length/PARC.chunk));
  for(let i=0;i<n;i++){const c=bytes.subarray(i*PARC.chunk,(i+1)*PARC.chunk);let s='';for(let j=0;j<c.length;j+=4096)s+=String.fromCharCode.apply(null,c.subarray(j,j+4096));netSend({k:'pa',id,i,n,d:btoa(s)},true)}
  CLIPS.set(id,{buf:clipBuf(bytes),from:NET.id});return id}
function clipRecv(m,from){let c=CLIPS.get(m.id);if(!c){c={parts:[],got:0,from};CLIPS.set(m.id,c)}if(c.buf||c.parts[m.i])return;c.parts[m.i]=m.d;
  if(++c.got===m.n){const bin=atob(c.parts.join('')),u=new Uint8Array(bin.length);for(let i=0;i<u.length;i++)u[i]=bin.charCodeAt(i);c.buf=clipBuf(u);c.parts=null}
  if(CLIPS.size>12)CLIPS.delete(CLIPS.keys().next().value)}

// Tab: the holder records, then sends the parrot; a lost diver records, and the parrot speaks for them where it is
function parKey(down){if(!NET.on||NET.round<1)return;
  const ghost=lostNow();
  if(down){if(REC.on)return;
    if(ghost){recStart(true);return}
    if(G.phase!=='play'||!meAlive())return;
    if(PAR.h!==NET.id){if(PAR.st==='fly'&&PAR.to===NET.id)return;say(PAR.st==='fly'?'The parrot is off delivering a message.':'The parrot is on someone else\'s shoulder.');return}
    if(PAR.st!=='perch'){if(PAR.st==='speak')say('Let the parrot finish first.');return}
    recStart(false);return}
  if(!REC.on)return;const g=REC.ghost,bytes=recStop();
  if(g){const c=bytes&&bytes.length>=PARC.sr*.15?bytes:null;if(!c)return;const id=clipSend(c);netSend({k:'pg',r:NET.round,id},true);parQueue(id,true);say('The parrot will say it for you.');return}
  if(PAR.h!==NET.id||PAR.st!=='perch')return;
  const to=livingNear(P.x,P.z,PARC.near,NET.id);
  if(!to){parNo();netSend({k:'pn',r:NET.round},true);return}
  const id=bytes&&bytes.length>=PARC.sr*.15?clipSend(bytes):null;parFly(NET.id,to,id);netSend({k:'pf',r:NET.round,from:NET.id,to,id},true)}
addEventListener('keydown',e=>{if(e.code==='Tab'&&!e.repeat)parKey(true)});
addEventListener('keyup',e=>{if(e.code==='Tab')parKey(false)});
addEventListener('blur',()=>parKey(false));
function parHud(){const el=$('parHud'),eg=$('ghostNote');const lost=lostNow();
  el.hidden=!(REC.on&&!REC.ghost);if(!el.hidden)el.textContent='● The parrot is listening · '+Math.max(0,Math.ceil(PARC.maxRec-REC.t))+'s · let go of Tab to send it';
  eg.hidden=!lost;if(lost)eg.textContent=REC.on?'● The parrot is listening… let go of Tab to have it speak for you.':'You can still speak through the parrot: hold Tab to talk, let go and it says it in its own voice.'}

function parFly(from,to,id){if(PAR.cur&&PAR.st==='speak'){parStop()}PAR.st='fly';PAR.to=to;PAR.clip=id||null;PAR.h=null;PAR.fT=0;PAR.flowKey=-1;
  PAR.vel.set(-Math.sin(PAR.o.root.rotation.y)*1.5,3.2,-Math.cos(PAR.o.root.rotation.y)*1.5);flutter()}
function parNo(){PAR.shake=1.1;squawk(Math.random()<.5?'nuuh':'no');if(PAR.h===NET.id)say(Math.random()<.5?'The parrot: "Nu-uh."':'The parrot: "No."')}
function parQueue(id,ghost){PAR.q.push({id,ghost,at:T});if(!PAR.cur)parNext()}
function parNext(){while(PAR.q.length){const it=PAR.q[0],c=CLIPS.get(it.id);if(c&&c.buf){PAR.q.shift();parPlay(c,it.ghost);return}if(T-it.at>6){PAR.q.shift();continue}return}}
function parPlay(c,ghost){if(!AC)return;const s=AC.createBufferSource();s.buffer=c.buf;s.playbackRate.value=PARC.rate*(ghost?.94:1);
  const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=260;const pk=AC.createBiquadFilter();pk.type='peaking';pk.frequency.value=2600;pk.gain.value=5;pk.Q.value=1.2;
  const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=16000;const g=AC.createGain(),an=AC.createAnalyser();an.fftSize=256;
  const pan=AC.createPanner();pan.panningModel='HRTF';pan.distanceModel='inverse';pan.refDistance=1.2;pan.maxDistance=80;pan.rolloffFactor=1.1;
  const peer=NET.peers.get(c.from);g.gain.value=1.4*(peer?pVol(peer):1);const send=AC.createGain();send.gain.value=(ghost?.5:.15)*(1-oFAt(PAR.pos.x,PAR.pos.z));
  s.connect(hp).connect(pk).connect(lp).connect(g).connect(an).connect(pan).connect(AC.destination);pan.connect(send);send.connect(netVerb());
  setPos(pan,PAR.pos.x,PAR.pos.y,PAR.pos.z);PAR.cur={s,pan,lp,an,buf:new Uint8Array(an.fftSize),occT:0,ghost};
  s.onended=()=>{if(PAR.cur&&PAR.cur.s===s){PAR.cur=null;if(PAR.st==='speak')PAR.st=PAR.h?'perch':'idle';parNext()}};s.start();
  if(PAR.st==='perch')PAR.st='speak';
  const who=peer?peer.name:c.from===NET.id?'you':'someone',d=Math.hypot(PAR.pos.x-P.x,PAR.pos.z-P.z);
  if(G.phase==='play'&&d<14)say(ghost?'The parrot speaks for '+who+', from somewhere you can\'t follow.':PAR.h===NET.id&&c.from!==NET.id?'The parrot brings a message from '+who+'.':'')}
function parStop(){const c=PAR.cur;PAR.cur=null;if(c)try{c.s.onended=null;c.s.stop()}catch(e){}}
function flutter(){if(!AC||!NB)return;try{const t=AC.currentTime,d=panTo(PAR.pos.x,PAR.pos.z),v=.22/(1+Math.hypot(PAR.pos.x-P.x,PAR.pos.z-P.z)*.25);for(let i=0;i<9;i++)noiseHit(t+i*.055,d,700+Math.random()*500,1.5,v*(1-i/12),.05)}catch(e){}}
// a parrot's "nu-uh" or "no": a sawtooth through two formants, pitch sliding
function squawk(w){if(!AC)return;try{const t=AC.currentTime,dist=Math.hypot(PAR.pos.x-P.x,PAR.pos.z-P.z),v=.32/(1+dist*.2),dest=panTo(PAR.pos.x,PAR.pos.z);
  const syl=w==='no'?[[0,.34,1250,800,700,1150]]:[[0,.16,1150,1000,450,1700],[.24,.3,950,1250,750,1200]];
  for(const [st,du,f0,f1,fa,fb] of syl){const o=AC.createOscillator(),vib=AC.createOscillator(),vg=AC.createGain(),b1=AC.createBiquadFilter(),b2=AC.createBiquadFilter(),g=AC.createGain(),s0=t+st;
    o.type='sawtooth';o.frequency.setValueAtTime(f0,s0);o.frequency.exponentialRampToValueAtTime(f1,s0+du);vib.frequency.value=31;vg.gain.value=40;vib.connect(vg).connect(o.frequency);
    b1.type=b2.type='bandpass';b1.Q.value=b2.Q.value=5;b1.frequency.setValueAtTime(fa,s0);b1.frequency.linearRampToValueAtTime(fa*1.2,s0+du);b2.frequency.value=fb*1.6;
    g.gain.setValueAtTime(.0001,s0);g.gain.exponentialRampToValueAtTime(v,s0+.03);g.gain.setValueAtTime(v,s0+du-.06);g.gain.exponentialRampToValueAtTime(.0001,s0+du);
    o.connect(b1).connect(g);o.connect(b2).connect(g);g.connect(dest);o.start(s0);vib.start(s0);o.stop(s0+du+.05);vib.stop(s0+du+.05)}}catch(e){}}
// the monsters hear the parrot talking on your shoulder
const parNoise=()=>PAR.cur&&PAR.h===NET.id&&!PAR.cur.ghost?PARC.speakR:PAR.cur&&PAR.h===NET.id?PARC.speakR*.6:0;

function parRecv(m,from){if(m.r!==NET.round)return;
  if(m.k==='pf'){if(REC.on&&!REC.ghost)recStop();parFly(m.from,m.to,m.id)}
  else if(m.k==='pn'){parNo()}
  else if(m.k==='pg'){parQueue(m.id,true)}
  else if(m.k==='ph'){if(PAR.st!=='fly'){PAR.h=m.h;PAR.st=m.h?'perch':'idle'}}}
// who decides: the holder sends it away when they die; a target who dies mid-flight sends it on; the host covers anyone who left
function parTick(dt){if(!NET.on||NET.round<1||PAR.st==='off')return;
  if(REC.on){REC.t+=dt;if(REC.t>=PARC.maxRec)parKey(false);else if(!REC.ghost&&!meAlive())recStop();if(REC.on&&Math.floor(REC.t*4)!==Math.floor((REC.t-dt)*4))parHud()}
  const won=NET.loaded;if(won)return;
  const mine=(PAR.h===NET.id&&(PAR.st==='perch'||PAR.st==='speak'))||(PAR.st==='fly'&&PAR.to===NET.id);
  if(mine&&!meAlive()){const to=livingNear(PAR.pos.x,PAR.pos.z,0,NET.id);if(to){parFly(NET.id,to,PAR.st==='fly'?PAR.clip:null);netSend({k:'pf',r:NET.round,from:NET.id,to,id:PAR.clip},true)}
    else if(PAR.h===NET.id||PAR.to===NET.id){PAR.h=null;PAR.st='idle'}}
  if(NET.host){const who=PAR.st==='fly'?PAR.to:PAR.h;if(who&&who!==NET.id&&!NET.peers.has(who)){PAR.gone+=dt;if(PAR.gone>1){PAR.gone=0;const to=livingNear(PAR.pos.x,PAR.pos.z,0,who);
      if(to){parFly(who,to,null);netSend({k:'pf',r:NET.round,from:who,to,id:null},true)}else{PAR.h=null;PAR.st='idle';netSend({k:'ph',r:NET.round,h:null},true)}}}else PAR.gone=0}}

function parRender(dt){const o=PAR.o,show=NET.on&&NET.round>0&&PAR.st!=='off'&&(G.phase==='play'||G.phase==='paused'||G.phase==='end');o.root.visible=show;if(!show)return;
  const R=o.root;let perchYaw=null,listen=false;
  if(PAR.st==='fly'){PAR.fT+=dt;const ty=shoulderOf(PAR.to,_pa);if(ty===null){if(PAR.to!==NET.id&&!NET.peers.has(PAR.to)){PAR.st='idle';PAR.to=null}PAR.vel.multiplyScalar(Math.max(0,1-dt*4));PAR.pos.addScaledVector(PAR.vel,dt)}
    else{const tg=_pa,dx=tg.x-PAR.pos.x,dz=tg.z-PAR.pos.z,dh=Math.hypot(dx,dz),d3=PAR.pos.distanceTo(tg);_pb.copy(tg);
      if(dh>2.2&&M&&!clearPath(PAR.pos.x,PAR.pos.z,tg.x,tg.z,.12)){const ti=Math.floor(tg.x/2),tj=Math.floor(tg.z/2),key=tj*GW+ti;if(key!==PAR.flowKey){PAR.flowKey=key;PAR.flow=subFlow(ti,tj)}
        const f=PAR.flow&&flowTarget({x:PAR.pos.x,z:PAR.pos.z,ox:0,oz:0},PAR.flow);if(f)_pb.set(f.x,PARC.flyY,f.z)}
      if(dh>3)_pb.y=Math.max(_pb.y,PARC.flyY+Math.sin(PAR.fT*7)*.12);
      const sp=PARC.speed*Math.min(1,.25+d3/2.2);_pc.subVectors(_pb,PAR.pos);const L=_pc.length();if(L>1e-3)_pc.multiplyScalar(sp/L);
      PAR.vel.lerp(_pc,Math.min(1,dt*(d3<2?10:5.5)));PAR.pos.addScaledVector(PAR.vel,dt);if(!isFinite(PAR.pos.x+PAR.pos.z+PAR.pos.y)){PAR.pos.copy(tg);PAR.vel.set(0,0,0)}
      if(d3<.22||PAR.fT>14){PAR.pos.copy(tg);PAR.h=PAR.to;PAR.to=null;PAR.st='perch';flutter();if(PAR.clip)parQueue(PAR.clip,false);PAR.clip=null}}
    const hv=Math.hypot(PAR.vel.x,PAR.vel.z);if(hv>.4){let w=Math.atan2(PAR.vel.x,PAR.vel.z),da=Math.atan2(Math.sin(w-PAR.yaw),Math.cos(w-PAR.yaw));PAR.yaw+=da*Math.min(1,dt*10);PAR.roll+=(clamp(-da*1.6,-.8,.8)-PAR.roll)*Math.min(1,dt*8)}
    PAR.pitch+=(clamp(.25+hv*.11,0,1.25)-PAR.pitch)*Math.min(1,dt*8)}
  else if(PAR.h){const y=shoulderOf(PAR.h,_pa);if(y!==null){PAR.pos.lerp(_pa,PAR.st==='perch'||PAR.st==='speak'?Math.min(1,dt*30):1);perchYaw=y}
    listen=PAR.h===NET.id?REC.on&&!REC.ghost:!!(NET.peers.get(PAR.h)?.st?.pl)}
  else{PAR.pos.y+=(.05-PAR.pos.y)*Math.min(1,dt*3)}
  if(PAR.st!=='fly'){if(perchYaw!==null){let da=Math.atan2(Math.sin(perchYaw-PAR.yaw),Math.cos(perchYaw-PAR.yaw));PAR.yaw+=da*Math.min(1,dt*12)}PAR.roll*=Math.max(0,1-dt*8);PAR.pitch+=(0-PAR.pitch)*Math.min(1,dt*8)}
  if(PAR.cur){setPos(PAR.cur.pan,PAR.pos.x,PAR.pos.y,PAR.pos.z);PAR.cur.occT-=dt;if(PAR.cur.occT<=0&&M){PAR.cur.occT=.3;const op=clearPath(P.x,P.z,PAR.pos.x,PAR.pos.z,.05);PAR.cur.lp.frequency.setTargetAtTime(op?16000:1300,AC.currentTime,.1)}}
  R.position.copy(PAR.pos);R.rotation.set(PAR.pitch,PAR.yaw,PAR.roll);
  // listening: the whole bird leans off the shoulder towards your face (same proportions), so you see it from your own view
  const kT=listen?1:0;o.kv+=((kT-o.k)*55-o.kv*10)*dt;o.k+=o.kv*dt;const k=clamp(o.k,0,1.08);
  let mouth=null;if(PAR.h===NET.id){mouth=camera.localToWorld(_pc.set(0,-.07,-.05));_pa.copy(camera.localToWorld(new THREE.Vector3(.2,-.24,-.6)))}
  else{const p=NET.peers.get(PAR.h),s=p&&p.st;if(s){const cp=Math.cos(s.p||0),fx=-Math.sin(s.yaw||0)*cp,fz=-Math.cos(s.yaw||0)*cp;mouth=_pc.set(p.x,p.y-.08,p.z);_pa.set(p.x+fx*.32,p.y-.2+Math.sin(s.p||0)*.3,p.z+fz*.32)}}
  const fpMe=PAR.h===NET.id&&G.view!=='tp';
  if(k>.01&&fpMe){camera.localToWorld(_pa.set(.34,-.42,-.8));R.position.lerpVectors(PAR.pos,_pa,Math.min(1,k));camera.getWorldQuaternion(_pq2);
    _pq2.multiply(_pq.setFromEuler(new THREE.Euler(.1,-Math.PI/2+.25,.32+Math.sin(T*3)*.03,'ZYX')));R.quaternion.slerp(_pq2,Math.min(1,k))}
  else if(k>.01&&mouth){_pb.subVectors(_pa,PAR.pos);const L=_pb.length();_pb.normalize();
    _pq2.setFromUnitVectors(_pU,_pb).multiply(_pq.setFromAxisAngle(_pU,PAR.yaw));R.quaternion.slerp(_pq2,Math.min(1,k)*.8);
    R.position.addScaledVector(_pb,Math.max(0,L-.3)*k*.35)}
  R.updateMatrixWorld(true);
  // wings: fast beats in flight, folded on a shoulder, a little balance flap while listening or talking
  const fly=PAR.st==='fly'||PAR.st==='idle'&&PAR.pos.y>.3,talk=!!PAR.cur;
  for(const W of o.wings){const s=W.s,beat=fly?.9+Math.sin(T*34)*.95:listen?.25+Math.sin(T*18)*.2:talk?.12+Math.max(0,Math.sin(T*11))*.25:.04;W.w.rotation.set(fly?.3:0,0,beat*s)}
  o.tail.rotation.x=fly?-.7:(talk?Math.sin(T*9)*.12:Math.sin(T*1.3)*.05);
  o.neck.quaternion.set(0,0,0,1);o.len=.05;const wob=listen?Math.sin(T*17)*.006*k:0;o.nk.scale.set(1,o.len,1);o.nk.position.y=o.len/2;
  o.neck.updateMatrixWorld(true);o.head.position.copy(o.neck.localToWorld(_pb.set(wob,o.len+.03,0)));R.worldToLocal(o.head.position);
  // head: faces forward, or turns its side (its ear) to the speaker's mouth; shakes for "no"; bobs while talking
  PAR.tiltT-=dt;if(PAR.tiltT<=0){PAR.tiltT=.6+Math.random()*2.2;PAR.tilt=(Math.random()-.5)*1.1}
  let hy=PAR.tilt*.6,hz=PAR.tilt*.4,hx=0;
  if(PAR.shake>0){PAR.shake-=dt;hy=Math.sin(PAR.shake*26)*.7*Math.min(1,PAR.shake*2);hz=0}
  if(talk){PAR.cur.an.getByteTimeDomainData(PAR.cur.buf);let a=0;for(const b of PAR.cur.buf)a=Math.max(a,Math.abs(b-128));const op=clamp(a/60,0,1);o.jaw.rotation.x=op*.65;hx=-op*.25+Math.sin(T*14)*.05;hy*=.3}
  else o.jaw.rotation.x+=(0-o.jaw.rotation.x)*Math.min(1,dt*12);
  // the ear takes your words in: it swells and shivers with your voice while it listens
  {const db=!listen?-90:PAR.h===NET.id?VO.db:(NET.peers.get(PAR.h)?.st?.vd??-90),a=clamp((db+55)/40,0,1)*Math.min(1,k);o.ev+=(a-o.ev)*Math.min(1,dt*(a>o.ev?30:8));
    for(const E of o.ears){const v=o.ev,j=Math.sin(T*70+E.s)*.35*v;E.e.scale.set(1,1+v*.35+j*.25,1+v*.35-j*.25);E.hole.scale.set(1,1+v*.8+j*.5,1+v*.8-j*.5);E.e.position.x=.0355*E.s+(v*.004+Math.sin(T*90)*.0015*v)*E.s}}
  o.head.quaternion.setFromEuler(new THREE.Euler(hx,hy,hz,'YXZ'));
  if(k>.05&&mouth&&!fpMe){o.head.getWorldPosition(_pb);const toM=mouth.clone().sub(_pb).normalize(),side=new THREE.Vector3().crossVectors(_pU,toM).normalize();
    _pm.lookAt(_pb,_pb.clone().add(side),_pU);_pq2.setFromRotationMatrix(_pm);_pq2.multiply(new THREE.Quaternion().setFromAxisAngle(_pU,Math.PI));
    R.getWorldQuaternion(_pq);_pq2.premultiply(_pq.invert());o.head.quaternion.slerp(_pq2,Math.min(1,k))}}

