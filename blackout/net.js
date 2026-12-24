// Multiplayer for this game: what the host sends about raptors, doors, power and the gate, and how the rest of the crew draws it.
// Joining, voices, positions and marks are Tidewater's js/net.js; here its game-specific pieces are swapped for ours.
Object.assign(CAVE_IR,{sec:1.7,taps:[[.018,.8],[.031,.6],[.047,.55],[.066,.4],[.092,.3],[.128,.2]],tapF:4200,tail:.03,wash:1.1,decay:3.1,f0:4200,f1:900,fall:2.6,swell:.03});   // hard panels and steel: short and bright, not a cave
Object.assign(SELF_IR,{sec:.9,taps:[[.03,.6],[.055,.4],[.085,.3]],tapF:3600,tail:.04,wash:.6,decay:5,f0:3600,f1:900,fall:3,swell:.04});
// the facility's state in one small message: v goes up with every change, so an old packet never undoes a new one
function stateMsg(){let d='';for(let i=0;i<M.doors.length;i+=4){let n=0;for(let k=0;k<4;k++)if(M.doors[i+k]&&M.doors[i+k].open)n|=1<<k;d+=n.toString(16)}const w=[];FX.wins.forEach((o,i)=>{if(o.broken)w.push(i)});return{v:ST.v,d,pw:PW.on?r3(PW.t0):null,gt:GT.on?r3(GT.t0):null,bw:w}}
function stateBump(){ST.v++;if(NET.on&&NET.host)netSend(Object.assign({k:'bs',r:NET.round},stateMsg()),true)}
function stateApply(s){if(!s||!M||s.v==null||s.v<ST.seen)return;const fresh=s.v>ST.seen;ST.seen=s.v;for(let i=0;i<M.doors.length;i++){const o=!!(parseInt(s.d[i>>2]||'0',16)>>(i&3)&1);if(M.doors[i].open===o)continue;const pd=ST.pend.get(i);if(pd&&T<pd)continue;doorSet(i,o)}
  if(!fresh)return;if(s.pw!=null&&!PW.on)powerOn(s.pw);if(s.gt!=null&&!GT.on)gateGo(s.gt);for(const i of s.bw||[])winBreak(i,true)}
netGameMsg=function(m,from,p){if(m.r!==NET.round)return;if(m.k==='bq'&&NET.host&&NET.live)doAct(m.a,m.i,m.o);else if(m.k==='bs'&&!NET.host&&from===NET.hostId)stateApply(m)};
worldMsg=function(){return Object.assign({k:'w',ts:Math.round(performance.now()),t:r3(G.t),r:NET.round,rs:RAPS.filter(r=>r.on).map(r=>[r.i,r3(r.x),r3(r.z),r3(r.y),r3(r.yaw),r3(r.spd),r3(r.turn),RST.indexOf(r.st),r3(r.stT),r.look==null?9:r3(r.look),r.st==='enter'?r.win:r.door])},stateMsg())};
netStartMsg=function(){return{k:'start',cfg:G.cfg,t:G.t,r:NET.round,st:stateMsg()}};
{const base=netStartClient;netStartClient=function(m,from){base(m,from);ST.seen=-1;stateApply(m.st)}}
{const base=playerMsg;playerMsg=function(){const m=base();m.hd=G.hide?1:0;m.dd=DEATH.on?1:0;m.tx=RADIO.on?1:0;m.ex=G.phase==='end'&&G.won?1:0;return m}}
// clients: raptors slide between the host's snapshots, and make their own noises when their state changes
{const base=rapTick;rapTick=function(dt){if(!NET.on||NET.host){base(dt);return}if(!M)return;const ib=NET.wib;if(!ib||!ib.buf.length){return}stateApply(ib.buf[ib.buf.length-1]);ibStep(ib,dt);const A=ib.a,Bm=ib.b,f=ib.f,g=Math.min(f,1);if(!A||!A.rs)return;
    const seen=new Set();for(const b of Bm.rs){const a=A.rs.find(q=>q[0]===b[0])||b,i=b[0];seen.add(i);let r=RAPS[i];if(!r||!r.on){r=rapNew(i);r.st=RST[a[7]]}
      const jump=Math.hypot(b[1]-a[1],b[2]-a[2])>SMOOTH.snap,k=jump?(g<.5?0:1):f,s=g<1?a:b;r.x=lerpS(a[1],b[1],k);r.z=lerpS(a[2],b[2],k);r.y=Math.max(0,lerpS(a[3],b[3],g));r.yaw=lerpA(a[4],b[4],k);r.spd=lerpS(a[5],b[5],g);r.turn=lerpS(a[6],b[6],g);r.look=s[9]===9?null:s[9];
      const st=RST[s[7]],was=r.st,t0=r.stT;if(st==='enter')r.win=s[10];else r.door=s[10];if(st!==was){r.st=st;r.stT=s[8];if(was==='enter')rapEnterFx(r,t0,9);else rapVoice(r,st,was);r.voice=false}else r.stT=st==='enter'?Math.max(r.stT,a[7]===b[7]?lerpS(a[8],b[8],g):s[8]):s[8];if(st==='enter'&&was==='enter')rapEnterFx(r,t0,r.stT)}
    for(const r of RAPS)if(r.on){if(!seen.has(r.i)){r.on=false;r.v.o.visible=false}else rapDraw(r,dt)}}}
hostWorld=function(dt){G.t+=dt;worldTick(dt)};
// a crewmate says yes to a bite once the raptor reaches them on their own screen
netHitCheck=function(){const o=NET.kp;if(!o||NET.host)return;const now=performance.now();if(now-o.at>400||G.phase!=='play'||DEATH.on){NET.kp=null;return}const r=RAPS[+String(o.kind).slice(4)];
  if(r&&r.on&&Math.hypot(P.x-r.x,P.z-r.z)<RAP.reach+KILLC.slack+(G.hide?.5:0)&&now-o.sent>120){o.sent=now;netSend({k:'hit',kind:o.kind},true,[NET.hostId])}};
netKilled=function(kind){if(G.phase==='paused'){G.phase='play';$('pause').hidden=true}if(G.phase!=='play'||DEATH.on)return;const r=RAPS[+String(kind).slice(4)]||RAPS.find(r=>r.on);if(r)startDeath(r);else endGame(false)};
netOnEnd=function(won){if(!NET.on)return;$('netEnd').textContent=NET.over?'The host went back to the lobby, so the run is over for everyone. Meet them there for the next one.':(won?'You\'re clear. ':'')+(NET.host?'Your crew may still be inside. You can listen in and talk on the radio. Going back to the lobby ends this run for everyone.':'Your crew may still be inside. You can listen in and talk on the radio until the host starts the next run.')};
// crewmates: no lantern glow (their flashlight is one of the shared spots), invisible in a locker, flat on the floor when caught
netBody=function(p){const b=makeBody();b.setFP(false);b.root.traverse(o=>{if(o.isMesh)o.receiveShadow=o.castShadow=true});scene.add(b.root);p.light={intensity:0,distance:0};p.body=b;p.lkA=-1;netLabel(p)};
{const base=netRender;netRender=function(dt){base(dt);for(const p of NET.peers.values()){p.fl=0;if(!p.body||!p.body.root.visible||!p.st)continue;if(p.st.hd){p.body.root.visible=p.label.visible=false;continue}const ib=p.ib;p.fl=ibL(ib,'l');p.pt=ibA(ib,'p');p.dn=(p.dn||0)+((p.st.dd?1:0)-(p.dn||0))*Math.min(1,dt*9);if(p.dn>.01){p.body.root.rotation.x=-Math.PI/2*p.dn;p.body.root.position.y=.14*p.dn}p.body.stone.visible=!!p.st.aw}}}
caveDesc=function(){const c=readCfg();return['','Small','Medium','Large'][c.N]+' facility · '+['low','normal','high'][c.cx]+' danger · seed '+c.seed};
lobParrot=function(){};
