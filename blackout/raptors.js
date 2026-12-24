// The raptors: what they sense, what they decide, how they move, and how they arrive. Tuning: RAP and WAVES.
const RAP={
  walk:1.35,hunt:5.4,look:5.0,chase:7.8,     // speeds (m/s). You walk at 3.0 and run at 5.2
  acc:8,brake:15,turn:3.1,                    // it can't corner as tightly as you: turn is how fast it can swing round at speed (rad/s)
  fov:62,sightDark:8,torch:1.8,low:.6,        // half its field of view (degrees); how far it sees by the red lights (m), times these if your flashlight is on / you crouch
  near:2.2,nearLow:1.1,                       // closer than this it knows you're there whichever way it faces (standing / crouched)
  hear:{run:12,walk:3.5,crouch:.5,mark:1.5,torch:1.2},   // how far each carries, along the corridors (m)
  door:4,doorJit:1,                           // seconds to work out a closed door, give or take
  huntEvery:[22,45],huntFor:[10,18],          // it breaks into a hunting run by itself this often, for this long (s)
  lose:4.5,search:13,                         // seconds without a sign of you before it starts searching, and how long it searches
  screech:1.35,caw:1.0,pack:20,grace:45,       // (grace: for this long at the start of a run it doesn't drift your way) it stands and screams this long before it charges; others this near come running
  reach:1.25,eye:1.55,r:.36,                  // bite reach, eye height, body radius (m)
};
const WAVES={first:1,every:[120,70],max:6,near:12,far:38,by:[1.35,1,.72],cap:[-2,0,2]};
// every: seconds between new raptors, before and after the power is on. max: most at once. near/far: how close to someone they break in.
// by / cap: how the Danger setting stretches the gap and changes the most at once (Low, Normal, High)
const RAPS=[],RST=['walk','hunt','alert','look','screech','chase','search','door','enter','maul','sniff'];   // the order is what goes over the network
const RW={t:0,harmless:false,n:0};
const _w=a=>Math.atan2(Math.sin(a),Math.cos(a));
function rapClear(){for(const r of RAPS){r.on=false;r.v.o.visible=false}RW.n=0}
function rapNew(i){let r=RAPS[i];if(!r){const v=makeRaptor();r=RAPS[i]={i,v};v.R.onStep=(j,sp)=>rapStep(r,j,sp);v.R.onTap=()=>{if(r.on)sfx('tap',r.x,.05,r.z,{vol:.55,ref:2.4,far:20})}}
  Object.assign(r,{on:true,x:0,z:0,y:0,yaw:0,spd:0,turn:0,st:'walk',stT:0,goal:-1,wait:0,sus:0,last:null,lastT:-99,tgt:null,cawT:-9,huntT:rnd(...RAP.huntEvery),door:-1,look:null,win:-1,stuck:0,sx:0,sz:0,sT:0,snd:rnd(2,6),dl:rnd(.0,.2),hush:0,sh:0,back:'walk'});RW.n=Math.max(RW.n,i+1);return r}
const rapFree=()=>{for(let i=0;i<WAVES.max+3;i++)if(!RAPS[i]||!RAPS[i].on)return i;return -1};
const rapCount=()=>RAPS.reduce((n,r)=>n+(r.on?1:0),0);
function rapStep(r,j,sp){if(!r.on)return;const s=Math.sin(r.yaw),c=Math.cos(r.yaw),k=j?-1:1,x=r.x+c*.17*k,z=r.z-s*.17*k,v=clamp(.42+sp*.075,.4,1);
  // three claws land a hair apart; at a run the weight of it lands too
  sfx('claw',x,.03,z,{vol:v,ref:3,far:30});if(sp<3)setTimeout(()=>r.on&&sfx('claw',x,.03,z,{vol:v*.5,ref:2.4,far:16,rate:1.12}),34+Math.random()*22);if(sp>3)sfx('pad',x,.03,z,{vol:.65,ref:3,far:26})}

// ---------- who there is to hunt ----------
function prey(){const o=[];if(G.phase==='play'&&!DEATH.on&&!NET.loading)o.push({me:true,x:P.x,z:P.z,c:G.crouchOn,n:G.noise||0,t:HS.raise>.5,hid:!!G.hide,vx:G.velX,vz:G.velZ});
  for(const p of NET.peers.values()){if(!peerOn(p)||p.st.dd||(p.dyingT&&T-p.dyingT<8))continue;const s=p.st,q={x:s.x,z:s.z};{const t=Math.min(.25,(performance.now()-p.seen)/1000+.05),x=s.x+(s.vx||0)*t,z=s.z+(s.vz||0)*t;if(clearance(x,z,.25)>=0){q.x=x;q.z=z}}
    o.push({p,x:q.x,z:q.z,c:!!s.c,n:s.n||0,t:(s.l||0)>.5,hid:!!s.hd,vx:s.vx||0,vz:s.vz||0})}
  return o}
const pkey=q=>q.me?'me':q.p.id;
// can it see a spot at height h? Walls, shut doors and tall furniture hide you; a counter hides you only if you're below the line of sight
function sightTo(r,x,z,h){const F=M,ex=r.x+Math.sin(r.yaw)*.6,ez=r.z+Math.cos(r.yaw)*.6,dx=x-ex,dz=z-ez,L=Math.hypot(dx,dz),n=Math.ceil(L/.22);
  for(let i=1;i<n;i++){const k=i/n,X=ex+dx*k,Z=ez+dz*k,c=(Z|0)*F.W+(X|0);if(!F.open[c]||F.cov[c]===2)return false;if(F.cov[c]===1&&RAP.eye+(h-RAP.eye)*k<1.12)return false;const d=F.dcell[c];if(d>=0){const D=F.doors[d];if(D.k<.5&&Math.abs(D.ax?X-D.cx:Z-D.cz)<.2)return false}if(F.reg[c]===-3&&GATEO.k<.4)return false}return true}
const litAt=(x,z)=>PW.on&&Math.hypot(x-M.breaker.x,z-M.breaker.z)<(G.t-PW.t0)*POWER.wave;
// 0: no idea. Otherwise how quickly it's sure (per second)
function senses(r,q){if(q.hid)return 0;const dx=q.x-r.x,dz=q.z-r.z,d=Math.hypot(dx,dz);if(d<(q.c?RAP.nearLow:RAP.near)&&planClear(r.x,r.z,q.x,q.z,true))return 8;
  const lit=litAt(q.x,q.z)&&litAt(r.x,r.z),max=lit?1e3:RAP.sightDark*(q.t?RAP.torch:1)*(q.c?RAP.low:1);if(d>max)return 0;
  if(Math.abs(_w(Math.atan2(dx,dz)-r.yaw-(r.look||0)*.6))>RAP.fov*Math.PI/180)return 0;if(!sightTo(r,q.x,q.z,q.c?.72:1.45))return 0;return 1/(.12+d*(lit?.028:.06))}

// ---------- noises that aren't footsteps: doors, the generators, the gate ----------
function noiseAt(x,z,rad){if(NET.on&&!NET.host||!M)return;const c=standCell(x,z);if(c<0)return;const f=flowTo(c);for(const r of RAPS){if(!r.on)continue;const m=standCell(r.x,r.z);if(m>=0&&f[m]*.75<=rad)rapHear(r,x,z)}}
function rapHear(r,x,z){if(['screech','chase','enter','maul'].includes(r.st))return;r.last={x,z};r.lastT=T;
  if(r.st==='look'||r.st==='alert'){if(T-r.hush>.4){r.hush=T;r.goal=standCell(x,z)}return}
  if(r.st==='door'&&r.back!=='walk')return;if(T-r.cawT>5){rapGo(r,'alert')}else{r.goal=standCell(x,z);rapGo(r,'look')}}
function rapGo(r,st){if(r.st===st)return;const was=r.st;r.st=st;r.stT=0;
  if(st==='alert'){r.cawT=T}if(st==='hunt'){r.huntT=rnd(...RAP.huntFor);r.goal=-1}if(st==='walk'){r.huntT=rnd(...RAP.huntEvery);r.goal=-1;r.tgt=null}if(st==='search'){r.goal=-1;r.wait=0}
  if(st==='look'&&r.last)r.goal=standCell(r.last.x,r.last.z);rapVoice(r,st,was)}
// what each change of mind sounds like: everyone in the crew hears it from their own copy
function rapVoice(r,st,was){const x=r.x+Math.sin(r.yaw)*.9,z=r.z+Math.cos(r.yaw)*.9;if(st==='alert')sfx('caw',x,1.7,z,{vol:1,ref:5,far:60});
  else if(st==='screech'){sfx('screech',x,1.75,z,{vol:1.15,ref:7,far:90});if(Math.hypot(r.x-P.x,r.z-P.z)<14)G.shake=Math.max(G.shake||0,.5)}
  else if(st==='hunt'&&was!=='enter')sfx('bark',x,1.6,z,{vol:.9,ref:4,far:45});else if(st==='search')sfx('snarl',x,1.5,z,{vol:.6,ref:3,far:24});
  else if(st==='maul'){sfx('bite',x,.6,z,{vol:1,ref:4});sfx('snarl',x,.8,z,{vol:1,ref:4})}}

// ---------- moving ----------
function rapGoalNear(cx,cz,a,b,toward){const F=M;let best=-1,bs=1e9;for(let k=0;k<26;k++){const an=Math.random()*TAU,d=rnd(a,b),c=cellAt(cx+Math.cos(an)*d,cz+Math.sin(an)*d);if(c<0||!F.open[c]||F.cov[c]||F.dcell[c]>=0||F.reg[c]<0||F.regs[F.reg[c]].k==='out')continue;if(!toward)return c;const s=Math.hypot(c%F.W-toward.x,(c/F.W|0)-toward.z)*(.6+Math.random()*.8);if(s<bs){bs=s;best=c}}return best}
// one step towards r.goal. Returns true on arrival
function rapMove(r,dt,speed,q){const F=M,me=standCell(r.x,r.z);let tx,tz,arr=false,door=-1;if(me<0||r.goal<0){r.spd=Math.max(0,r.spd-RAP.brake*dt);return r.goal<0}
  const direct=q&&planClear(r.x,r.z,q.x,q.z,true)&&wide(r.x,r.z,q.x,q.z);
  if(direct){tx=q.x;tz=q.z}
  else{const f=flowTo(r.goal);if(f[me]>1e8){r.spd=0;return true}
    // walk downhill a few cells, then aim for the furthest one in a clear straight line
    let c=me;const L=[];for(let k=0;k<9&&f[c]>0;k++){let b=c,bv=f[c];for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const m=c+dz*F.W+dx;if(f[m]<bv&&(!dx||!dz||(f[c+dx]<1e8&&f[c+dz*F.W]<1e8))){bv=f[m];b=m}}if(b===c)break;c=b;L.push(c);const D=F.dcell[c];if(D>=0&&!F.doors[D].open&&door<0){door=D;break}}
    if(!L.length)return true;let pick=L[0];for(let k=L.length-1;k>0;k--){const X=L[k]%F.W+.5,Z=(L[k]/F.W|0)+.5;if(planClear(r.x,r.z,X,Z,true)&&wide(r.x,r.z,X,Z)){pick=L[k];break}}
    tx=pick%F.W+.5;tz=(pick/F.W|0)+.5;if(f[me]<.5)arr=true;
    if(door>=0){const D=F.doors[door],off=Math.abs(D.ax?r.x-D.cx:r.z-D.cz);if(off<1.75){const s=Math.sign(D.ax?r.x-D.cx:r.z-D.cz)||1;tx=D.ax?D.cx+s*1.32:clamp(r.x,D.cx-D.w/2+.5,D.cx+D.w/2-.5);tz=D.ax?clamp(r.z,D.cz-D.w/2+.5,D.cz+D.w/2-.5):D.cz+s*1.32;
        const al=Math.hypot(tx-r.x,tz-r.z),face=D.ax?(s>0?-Math.PI/2:Math.PI/2):(s>0?Math.PI:0);if(al<.35||off<1.4){r.spd=Math.max(0,r.spd-RAP.brake*2*dt);const da=_w(face-r.yaw);r.turn=clamp(da*6,-5,5);r.yaw+=r.turn*dt;if(Math.abs(da)<.3){if(r.st!=='door'){r.back=r.st;r.door=door;r.dT=RAP.door+rnd(-RAP.doorJit,RAP.doorJit);r.scT=0;rapGo(r,'door')}}return false}}}}
  const want=Math.atan2(tx-r.x,tz-r.z),da=_w(want-r.yaw),rate=r.spd<2?4.4:RAP.turn+(direct?.9:.5);r.turn=clamp(da*(r.spd<2?5:8),-rate,rate);r.yaw+=r.turn*dt;
  const v=speed*clamp(1.3-Math.abs(da)/1.25,r.spd>3?.35:.12,1);r.spd+=clamp(v-r.spd,-RAP.brake*dt,RAP.acc*dt);
  // mostly it goes where it points, with a little skid at speed
  const h=r.yaw+clamp(da,-.5,.5)*.35;r.x+=Math.sin(h)*r.spd*dt;r.z+=Math.cos(h)*r.spd*dt;if(resolve(r,RAP.r)&&r.spd>3.5)r.spd*=1-dt*2.5;
  r.sT+=dt;if(r.sT>1.1){const m=Math.hypot(r.x-r.sx,r.z-r.sz);if(m<.28&&speed>.5){r.stuck++;const X=me%F.W+.5,Z=(me/F.W|0)+.5;r.x+=(X-r.x)*.7;r.z+=(Z-r.z)*.7;if(r.stuck>2){r.stuck=0;r.goal=-1}}else r.stuck=0;r.sT=0;r.sx=r.x;r.sz=r.z}
  return arr}
// room for its shoulders all the way along a line
function wide(ax,az,bx,bz){const d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/.45);for(let i=1;i<=n;i++)if(clearance(ax+(bx-ax)*i/n,az+(bz-az)*i/n,RAP.r*.8)<0&&i<n)return false;return true}

// ---------- thinking (the host's machine, or yours alone) ----------
function rapThink(r,dt,Q){r.stT+=dt;r.look=null;r.voice=false;
  if(r.st==='enter'){rapEnter(r,dt);return}
  if(r.st==='maul'){r.spd=0;if(r.stT>3.4)rapGo(r,'sniff');return}
  // eyes and ears
  let best=null,bs=0;for(const q of Q){const s=RW.harmless?0:senses(r,q);if(s>bs){bs=s;best=q}}
  if(best&&r.tgt!==pkey(best)&&r.st==='chase'){const cur=Q.find(q=>pkey(q)===r.tgt);if(cur&&senses(r,cur)>0&&Math.hypot(cur.x-r.x,cur.z-r.z)<Math.hypot(best.x-r.x,best.z-r.z)*1.3)best=cur}
  if(best){r.sus=Math.min(1.2,r.sus+bs*dt);r.last={x:best.x,z:best.z};r.look=_w(Math.atan2(best.x-r.x,best.z-r.z)-r.yaw)}else r.sus=Math.max(0,r.sus-dt*.5);
  r.dl-=dt;if(r.dl<=0&&!RW.harmless){r.dl=.18;for(const q of Q){if(q.hid||q.n<=0||Math.hypot(q.x-r.x,q.z-r.z)>q.n)continue;const c=standCell(q.x,q.z),m=standCell(r.x,r.z);if(c>=0&&m>=0&&flowTo(c)[m]*.72<=q.n)rapHear(r,q.x+rnd(-1,1),q.z+rnd(-1,1))}}
  if(r.sus>=1&&best&&!['chase','screech'].includes(r.st)){r.tgt=pkey(best);r.lastT=T;rapGo(r,'screech');for(const o of RAPS)if(o!==r&&o.on&&Math.hypot(o.x-r.x,o.z-r.z)<RAP.pack&&['walk','hunt','sniff','search'].includes(o.st)){o.last={x:best.x,z:best.z};o.lastT=T;rapGo(o,'look')}}
  const st=r.st;
  if(st==='walk'){if(r.goal<0){const near=Q.length&&G.t>RAP.grace&&Math.random()<.5?Q[Math.floor(Math.random()*Q.length)]:null;r.goal=rapGoalNear(r.x,r.z,6,26,near)}if(rapMove(r,dt,RAP.walk)){r.goal=-1;rapGo(r,'sniff')}r.huntT-=dt;if(r.huntT<=0&&r.st==='walk')rapGo(r,'hunt')}
  else if(st==='sniff'){r.spd=Math.max(0,r.spd-RAP.brake*dt);r.turn=0;if(r.stT>2.6+r.i%3*.7)rapGo(r,'walk')}
  else if(st==='hunt'){if(r.goal<0){const near=Q.length&&G.t>RAP.grace&&Math.random()<.55?Q[Math.floor(Math.random()*Q.length)]:null;r.goal=rapGoalNear(r.x,r.z,8,30,near)}if(rapMove(r,dt,RAP.hunt))r.goal=-1;r.huntT-=dt;if(r.huntT<=0&&r.st==='hunt')rapGo(r,'walk')}
  else if(st==='alert'){r.voice=r.stT<.85;r.spd=Math.max(0,r.spd-RAP.brake*dt);if(r.last){const a=_w(Math.atan2(r.last.x-r.x,r.last.z-r.z)-r.yaw);r.look=a;r.turn=clamp(a*3,-2.6,2.6);r.yaw+=r.turn*dt}if(r.stT>RAP.caw)rapGo(r,'look')}
  else if(st==='look'){if(rapMove(r,dt,RAP.look)||r.stT>16)rapGo(r,'search')}
  else if(st==='screech'){r.spd=Math.max(0,r.spd-RAP.brake*dt);const q=Q.find(q=>pkey(q)===r.tgt);if(q){const a=_w(Math.atan2(q.x-r.x,q.z-r.z)-r.yaw);r.turn=clamp(a*6,-4,4);r.yaw+=r.turn*dt;r.look=a}if(r.stT>RAP.screech)rapGo(r,'chase')}
  else if(st==='chase'){const q=Q.find(q=>pkey(q)===r.tgt);if(!q){rapGo(r,'search');return}const see=senses(r,q)>0;if(see)r.lastT=T;const ago=T-r.lastT;
    if(q.hid){if(ago<.9)r.saw=true}else r.saw=false;
    if(q.hid&&r.saw||!q.hid&&ago<1.1){r.last={x:q.x+q.vx*.12,z:q.z+q.vz*.12};r.goal=standCell(q.x,q.z)}
    const arr=rapMove(r,dt,RAP.chase,see&&!q.hid?r.last:null),d=Math.hypot(q.x-r.x,q.z-r.z);
    if(d<RAP.reach+(q.hid?.5:0)&&(!q.hid||r.saw)&&(q.hid||planClear(r.x,r.z,q.x,q.z,true))&&!RW.harmless){rapKill(r,q);return}
    if(!(q.hid&&r.saw)&&(ago>RAP.lose||arr&&ago>1.1))rapGo(r,'search')}
  else if(st==='search'){if(r.wait>0){r.wait-=dt;r.spd=Math.max(0,r.spd-RAP.brake*dt);r.turn=0}else if(r.goal<0){const o=r.last||r;r.goal=rapGoalNear(o.x,o.z,1.5,8);if(r.goal<0)r.goal=rapGoalNear(r.x,r.z,3,12)}else if(rapMove(r,dt,2.7)){r.goal=-1;r.wait=rnd(.8,2);if(Math.random()<.6)r.sn=1}if(r.stT>RAP.search)rapGo(r,'walk')}
  else if(st==='door'){const D=M.doors[r.door];r.spd=0;r.turn=0;if(!D||D.open){r.stT=0;rapGo(r,r.back);return}if(r.stT>r.dT){doorSet(r.door,true);stateBump();r.stT=0;const b=r.back;rapGo(r,b==='door'?'walk':b)}}
  // raptors don't stand inside each other
  for(const o of RAPS)if(o!==r&&o.on&&o.st!=='enter'){const dx=r.x-o.x,dz=r.z-o.z,d=Math.hypot(dx,dz);if(d<1.05&&d>.001){const k=(1.05-d)*Math.min(1,dt*5);r.x+=dx/d*k;r.z+=dz/d*k;resolve(r,RAP.r)}}}
function rapKill(r,q){if(q.me){startDeath(r);rapGo(r,'maul');return}NET.tgt=q.p;netKill('maul'+r.i);NET.tgt=null;if(q.p.dyingT===T){rapGo(r,'maul')}}

// ---------- breaking in ----------
const ENT={hits:[0,.62,1.2],smash:1.75,air:.72};   // thumps against the glass, when it gives, how long the leap takes (s)
function rapEnter(r,dt){const w=M.windows[r.win],t=r.stT,fx=DX[w.f],fz=DY[w.f];r.yaw=Math.atan2(fx,fz);r.turn=0;
  if(t<ENT.smash){r.x=w.x-fx*1.2;r.z=w.z-fz*1.2;r.y=2.45;r.spd=0;return}
  if(!FX.wins[r.win].broken){winBreak(r.win);stateBump()}
  const k=clamp((t-ENT.smash)/ENT.air,0,1);r.x=w.x+fx*(-1.2+3.2*k);r.z=w.z+fz*(-1.2+3.2*k);r.y=2.45*(1-k*k)+.45*Math.sin(k*Math.PI);r.spd=4;
  if(k>=1){r.y=0;resolve(r,RAP.r);r.spd=2;rapGo(r,'hunt')}}
// what everyone hears and sees of it, on every screen
function rapEnterFx(r,t0,t1){const w=M.windows[r.win];if(!w)return;for(const h of ENT.hits)if(t0<=h&&t1>h)sfx('glassHit',w.x,3,w.z,{vol:.9,ref:6,far:60});
  if(t0<=ENT.smash&&t1>ENT.smash){winBreak(r.win);sfx('smash',w.x,3,w.z,{vol:1.1,ref:8,far:90});sfx('screech',w.x,3,w.z,{vol:.5,ref:5,far:60,rate:1.1});if(G.phase==='play')say(RW.told?'Glass breaks. Another one is inside.':'Glass breaks somewhere high up. There\'s more than one now.');RW.told=1}
  const e=ENT.smash+ENT.air;if(t0<=e&&t1>e)sfx('land',r.x,0,r.z,{vol:1,ref:5,far:45})}
function rapWave(){const cap=WAVES.max+WAVES.cap[G.cfg.cx]||WAVES.max;if(rapCount()>=cap)return false;const Q=prey();let C=M.windows.map((w,i)=>({w,i})).filter(o=>!FX.wins[o.i].broken&&!RAPS.some(r=>r.on&&r.win===o.i&&r.st==='enter')).map(o=>{const c=standCell(o.w.x+DX[o.w.f]*2,o.w.z+DY[o.w.f]*2);let d=1e9;for(const q of Q)d=Math.min(d,Math.hypot(o.w.x-q.x,o.w.z-q.z));return Object.assign(o,{c,d})}).filter(o=>o.c>=0&&clearance(o.w.x+DX[o.w.f]*2,o.w.z+DY[o.w.f]*2,RAP.r)>=0);
  const near=C.filter(o=>o.d>WAVES.near&&o.d<WAVES.far);if(near.length)C=near;if(!C.length)return false;const o=C[Math.floor(Math.random()*C.length)],r=rapNew(rapFree());r.win=o.i;r.st='enter';r.stT=0;return true}
function rapFirst(){const s=flowTo(standCell(START.x,START.z)),C=[];let mx=0;for(let c=0;c<s.length;c++)if(s[c]<1e8&&M.reg[c]>=0&&M.regs[M.reg[c]].k==='hall'){mx=Math.max(mx,s[c]);C.push(c)}const far=C.filter(c=>s[c]>mx*.5);
  for(let i=0;i<WAVES.first;i++){const c=far[Math.floor(Math.random()*far.length)],r=rapNew(i);r.x=c%M.W+.5;r.z=(c/M.W|0)+.5;r.yaw=Math.random()*TAU;r.sx=r.x;r.sz=r.z}RW.t=WAVES.every[0]*WAVES.by[G.cfg.cx];RW.told=0}

// ---------- each frame ----------
function rapTick(dt){if(!M)return;const mine=!NET.on||NET.host;
  if(mine){const Q=prey();RW.t-=dt*(1);if(RW.t<=0){RW.t=WAVES.every[PW.on?1:0]*WAVES.by[G.cfg.cx]*rnd(.85,1.15);rapWave()}
    for(const r of RAPS)if(r.on){const a=r.st==='enter'?r.stT:-1;rapThink(r,dt,Q);if(a>=0)rapEnterFx(r,a,r.st==='enter'?r.stT:a+dt+.001)}}
  for(const r of RAPS)if(r.on)rapDraw(r,dt)}
const RMODE={alert:'alert',screech:'screech',door:'door',maul:'maul',sniff:'sniff'};
function rapDraw(r,dt){const o=r.v.o,d=Math.hypot(r.x-P.x,r.z-P.z);r.dist=d;o.visible=!(r.st==='enter'&&r.stT<ENT.smash-.05);
  // keep its snout out of walls: ease the body back when the head would poke through
  if(r.st!=='enter'){const hx=r.x+Math.sin(r.yaw)*1.05,hz=r.z+Math.cos(r.yaw)*1.05,c=clearance(hx,hz,.16),w=c<0?clamp(-c+.1,0,.75):0;r.sh+=(w-r.sh)*Math.min(1,dt*9)}else r.sh=0;
  o.position.set(r.x-Math.sin(r.yaw)*r.sh,r.y,r.z-Math.cos(r.yaw)*r.sh);o.rotation.y=r.yaw;
  let mode=RMODE[r.st]||'';if(r.st==='enter'&&r.stT>=ENT.smash)mode='air';if(r.st==='search'&&r.spd<.2)mode='sniff';if(r.st==='alert'&&r.stT<.85)r.voice=true;
  r.v.update(dt,{speed:mode==='air'?0:r.spd,turn:r.turn,look:r.look,mode,voice:r.voice,t:T+r.i*1.7});
  // working at a door: claws down the steel, the handle, a shoulder against it
  if(r.st==='door'){r.scT=(r.scT||0)-dt;if(r.scT<=0){r.scT=rnd(.38,.75);const D=M.doors[r.door>=0?r.door:0],x=r.x+Math.sin(r.yaw)*1.1,z=r.z+Math.cos(r.yaw)*1.1,u=Math.random();sfx(u<.62?'scratch':u<.85?'rattle':'bang',x,1.2,z,{vol:.85,ref:4,far:32})}}
  r.snd-=dt;if(r.snd<=0){r.snd=rnd(3.5,9);if(d<18){if(r.st==='walk'||r.st==='search')sfx('chitter',r.x,1.6,r.z,{vol:.6,ref:2.6,far:20});else if(r.st==='sniff')sfx('sniff',r.x,1,r.z,{vol:.7,ref:2.4,far:14});else if(r.st==='hunt'||r.st==='look')sfx(Math.random()<.5?'snarl':'chitter',r.x,1.5,r.z,{vol:.6,ref:3,far:24})}}}
function summonRaptor(){const c=rapGoalNear(P.x,P.z,4,7);const i=rapFree();if(c<0||i<0)return;const r=rapNew(i);r.x=c%M.W+.5;r.z=(c/M.W|0)+.5;r.yaw=Math.atan2(P.x-r.x,P.z-r.z);r.huntT=60}
