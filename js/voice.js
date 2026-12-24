// Proximity voice, your voice meter, volumes, devices, and the F8 and F9 readouts. Tuning: VOX and VOC.
// ---------- proximity voice ----------
// Each voice: lowpass (rock, water) -> gain (+ tremolo) -> HRTF panner (direction only: distance is done by hand) -> out,
// plus sends into two shared spaces: the cave (a long stone echo) and the water (short, dull and close).
// Out by the boat there's no echo at all: open air. Sound goes round the tunnels, not through rock.
const VOX={range:15,ref:1.5,cell:6,maxBends:3,waterRange:8,airBleed:.05,selfEcho:.22};
// range: furthest you can hear anyone (m, measured along the tunnels). ref: full volume inside this.
// cell: metres of tunnel per maze cell when the voice has to go round. maxBends: more corners than this and it's gone.
// waterRange: underwater-to-underwater range. airBleed: how much of an underwater voice reaches someone in the air.
// selfEcho: how loud the cave's echo of your own voice is.
let _verb=null,_wverb=null;
function irBuf(sec,decay,smooth,fadeIn){const sr=AC.sampleRate,len=Math.floor(sr*sec),b=AC.createBuffer(2,len,sr);
  for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let l=0;for(let i=0;i<len;i++){const t=i/sr;l+=(Math.random()*2-1-l)*smooth;d[i]=l*Math.pow(1-i/len,2.2)*Math.exp(-t*decay)*(t<fadeIn?t/fadeIn:1)}}return b}
// a cave, not a tiled room: a gap before the rock answers (pre), a few separate slaps off the nearer walls (taps: [seconds, level]),
// then a long dark wash where the highs die first (the cutoff slides from f0 down to f1 Hz). A shower is the opposite: instant, dense and bright.
function caveIR(o){const sr=AC.sampleRate,len=Math.floor(sr*o.sec),b=AC.createBuffer(2,len,sr),TAU=Math.PI*2;
  for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);
    for(const [t0,a] of o.taps){const at=t0*(1+(ch?.06:-.04)*Math.random()),i0=Math.floor(at*sr),n=Math.floor(sr*.012);let l1=0,l2=0;const k=1-Math.exp(-TAU*o.tapF/sr);
      for(let i=0;i<n*3&&i0+i<len;i++){const x=i<n?(Math.random()*2-1)*(1-i/n):0;l1+=(x-l1)*k;l2+=(l1-l2)*k;d[i0+i]+=l2*a*3.2}}
    const s0=Math.floor(sr*o.tail);let l1=0,l2=0;
    for(let i=s0;i<len;i++){const t=(i-s0)/sr,u=(i-s0)/(len-s0),fc=o.f1+(o.f0-o.f1)*Math.exp(-t*o.fall),k=1-Math.exp(-TAU*fc/sr);
      l1+=(Math.random()*2-1-l1)*k;l2+=(l1-l2)*k;d[i]+=l2*o.wash*Math.exp(-t*o.decay)*Math.pow(1-u,1.5)*Math.min(1,t/o.swell)*(1+.25*Math.sin(t*TAU*.7+ch))}}
  return b}
const CAVE_IR={sec:3.4,taps:[[.055,.9],[.083,.55],[.121,.7],[.164,.4],[.212,.5],[.287,.32],[.371,.25],[.48,.16]],tapF:1700,tail:.07,wash:1.6,decay:1.15,f0:1900,f1:380,fall:2.2,swell:.18};
const SELF_IR={sec:1.5,taps:[[.07,.8],[.112,.45],[.168,.55],[.245,.3],[.34,.2]],tapF:1500,tail:.09,wash:.9,decay:2.6,f0:1500,f1:360,fall:3,swell:.15};
// the cave: long stone reverb
function netVerb(){if(_verb)return _verb;const cv=AC.createConvolver();cv.buffer=caveIR(CAVE_IR);const out=AC.createGain();out.gain.value=.9;const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=110;cv.connect(hp).connect(out);frontOut(out);_verb=cv;return cv}
// the water: short, dense, muffled
function netWVerb(){if(_wverb)return _wverb;const cv=AC.createConvolver();cv.buffer=irBuf(.8,4.5,.12,.004);const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=650;lp.Q.value=2;const out=AC.createGain();out.gain.value=1.1;cv.connect(lp).connect(out).connect(AC.destination);_wverb=cv;return cv}
function netChain(p){if(p.ch)return p.ch.nodes;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=16000;lp.Q.value=.8;
  const g=AC.createGain(),pan=AC.createPanner();pan.panningModel='HRTF';pan.distanceModel='linear';pan.rolloffFactor=0;pan.maxDistance=1e4;
  const send=AC.createGain(),wsend=AC.createGain();send.gain.value=wsend.gain.value=0;pan.connect(send);send.connect(netVerb());pan.connect(wsend);wsend.connect(netWVerb());
  const lfo=AC.createOscillator();lfo.frequency.value=5.5;const lf=AC.createGain(),lt=AC.createGain();lf.gain.value=lt.gain.value=0;lfo.connect(lf);lf.connect(lp.frequency);lfo.connect(lt);lt.connect(g.gain);lfo.start();
  p.ch={lp,g,pan,send,wsend,lf,lt,lfo,nodes:[lp,g,pan],occT:0,los:true,cells:0};return p.ch.nodes}
const _nv=new THREE.Vector3();
function setPos(n,x,y,z){if(n.positionX){n.positionX.value=x;n.positionY.value=y;n.positionZ.value=z}else n.setPosition(x,y,z)}
// how far out of the cave a spot is: 0 inside, 1 out by the boat
function oFAt(x,z){if(!MOUTH)return 0;loc(x,z);if(LU>=30||Math.abs(LV)>=16)return 0;const dIn=LU>-1?-LU:-LU+(Math.max(-LU,oDistAt(x,z))+LU)*clamp((-1-LU)/2,0,1),t=clamp((9-dIn)/8,0,1);return t*t*(3-2*t)}
// the cave's answer comes back from in front of you: the reverb's left and right halves are each placed with HRTF a few metres
// ahead, out to either side of where you look (a plain stereo reverb sits around and behind your head). A little presence near 3 kHz
// helps too: the ear hears sounds from behind as duller, because the back of the ear shades the highs.
const FRONT={d:3,ang:.55,list:[]};
function frontOut(node){const pk=AC.createBiquadFilter();pk.type='peaking';pk.frequency.value=3200;pk.Q.value=.9;pk.gain.value=3;const sp=AC.createChannelSplitter(2);node.connect(pk).connect(sp);
  for(const [i,side] of[[0,-1],[1,1]]){const p=AC.createPanner();p.panningModel='HRTF';p.distanceModel='linear';p.rolloffFactor=0;p.maxDistance=1e4;sp.connect(p,i);p.connect(AC.destination);FRONT.list.push({p,side})}}
function frontTick(cp,fw){if(!FRONT.list.length)return;let fx=fw.x,fz=fw.z;const l=Math.hypot(fx,fz)||1;fx/=l;fz/=l;
  for(const o of FRONT.list){const a=o.side*FRONT.ang,c=Math.cos(a),sn=Math.sin(a);setPos(o.p,cp.x+(fx*c-fz*sn)*FRONT.d,cp.y,cp.z+(fz*c+fx*sn)*FRONT.d)}}
// your own voice: you hear the space answer you back (the echo only, never your dry voice)
const SELF={src:null,track:null,g:null,wg:null,on:true};
function selfEcho(inCave,lUnder){const t=micTrack();if(!AC||!t)return;
  if(SELF.track!==t){if(SELF.src)try{SELF.src.disconnect()}catch(e){}SELF.track=t;SELF.src=AC.createMediaStreamSource(new MediaStream([t]));
    const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=220;const dl=AC.createDelay(.5);dl.delayTime.value=.01;
    if(!SELF.g){SELF.g=AC.createGain();SELF.wg=AC.createGain();SELF.g.gain.value=SELF.wg.gain.value=0;const cv=AC.createConvolver();cv.buffer=caveIR(SELF_IR);const hp2=AC.createBiquadFilter();hp2.type='highpass';hp2.frequency.value=160;const lp2=AC.createBiquadFilter();lp2.type='lowpass';lp2.frequency.value=3800;SELF.g.connect(cv);cv.connect(hp2).connect(lp2);frontOut(lp2);SELF.wg.connect(netWVerb())}
    SELF.src.connect(hp).connect(dl);dl.connect(SELF.g);dl.connect(SELF.wg)}
  const on=SELF.on&&inCave&&G.phase==='play'&&!NET.muted&&!DEATH.on,now=AC.currentTime;
  SELF.g.gain.setTargetAtTime(on&&!lUnder?VOX.selfEcho*(1-G.oF):0,now,.15);SELF.wg.gain.setTargetAtTime(on&&lUnder?VOX.selfEcho*.8:0,now,.15)}
function netAudio(dt){if(!AC)return;const L=AC.listener,cp=camera.position;camera.getWorldDirection(_nv);
  if(L.positionX){L.positionX.value=cp.x;L.positionY.value=cp.y;L.positionZ.value=cp.z;L.forwardX.value=_nv.x;L.forwardY.value=_nv.y;L.forwardZ.value=_nv.z;L.upX.value=0;L.upY.value=1;L.upZ.value=0}
  else{L.setPosition(cp.x,cp.y,cp.z);L.setOrientation(_nv.x,_nv.y,_nv.z,0,1,0)}
  frontTick(cp,_nv);
  const now=AC.currentTime,inCave=(G.phase==='play'||G.phase==='paused')&&M,lUnder=camY<G.level-.02&&G.phase==='play',myCell=M?cellOf(P.x,P.z):-1;
  selfEcho(inCave,lUnder);
  for(const p of NET.peers.values()){const c=p.ch;if(!c)continue;const s=p.st;let f=16000,gain=1,send=0,ws=0,lf=0,lt=0;
    if(inCave&&(!s||s.r<NET.round)&&(NET.loading||performance.now()-NET.rT0<20000))setPos(c.pan,camera.position.x,camera.position.y,camera.position.z+.01);   // still loading in (theirs or ours): plain voice, never silence
    else if(inCave&&!(s&&s.r===NET.round&&s.a))gain=0;   // the lost (and anyone not in this dive) can't be heard in the cave: only through the parrot
    else if(inCave){setPos(c.pan,p.x,p.y,p.z);const d=Math.hypot(p.x-P.x,p.z-P.z);
      c.occT-=dt;if(c.occT<=0){c.occT=.2;c.los=d<VOX.range&&clearPath(P.x,P.z,p.x,p.z,.05);
        // how many cells of tunnel the voice has to travel round: each corner dims and dulls it, and the long way round counts as distance
        const pc=cellOf(p.x,p.z);if(myCell>=0&&pc>=0){const n=voiceDist(myCell)[pc];c.cells=n>=0?n:9}else c.cells=c.los?0:2}
      const bends=c.los?0:Math.max(1,c.cells),de=c.los?d:Math.max(d,bends*VOX.cell*.85);
      gain=(de<=VOX.ref?1:Math.pow(VOX.ref/de,1.1))*clamp((VOX.range-de)/(VOX.range*.3),0,1);
      if(bends){f=clamp(1300/Math.pow(bends,1.4),220,1300);gain*=bends>VOX.maxBends?0:.55*Math.pow(.45,bends-1)}
      const out=(G.oF+oFAt(p.x,p.z))/2;
      if(s.u&&lUnder){                                              // both under: you hear each other through the water, close up, muffled
        f=Math.min(f,520);gain*=clamp((VOX.waterRange-de)/3,0,1)*.9;ws=.55;lf=180;lt=.22*gain}
      else if(s.u){f=Math.min(f,300);gain*=VOX.airBleed;ws=.05}        // they're under, you're not: a faint burble at most
      else if(lUnder){f=Math.min(f,550);gain*=.3;ws=.3}               // you're under, they're not: dull, through the surface
      else{send=(.16+.3*clamp(de/12,0,1))*(bends?1.4:1)*(1-out);       // the cave answers back; outside it doesn't
        if(out>.2)f=Math.min(f,16000-7000*out*clamp(d/12,0,1))}         // open air: far voices lose a little top, nothing more
      gain=Math.max(0,gain)}
    else setPos(c.pan,camera.position.x,camera.position.y,camera.position.z+.01);   // lobby / end screen: plain voice
    gain*=pVol(p);c.dbg=[gain,f,send,ws];c.lp.frequency.setTargetAtTime(f,now,.08);c.g.gain.setTargetAtTime(gain,now,.08);c.send.gain.setTargetAtTime(send*Math.min(1,gain*2+.0),now,.12);c.wsend.gain.setTargetAtTime(ws*Math.min(1,gain*3),now,.12);c.lf.gain.setTargetAtTime(lf,now,.1);c.lt.gain.setTargetAtTime(lt,now,.1)}}
// ---------- your voice: how loud you are, how far the monsters hear it, the HUD meter ----------
// talkDb: below this you're silent. loudDb: at or over it you're shouting (the tick on the meter).
// talkR / loudR: how far the Lamplighter hears you (m); the angler hears the same when your head is above water.
const VOC={talkDb:-46,loudDb:-24,talkR:2.5,loudR:9,hold:.45,overFloor:10};   // overFloor: dB over the room's steady noise before it counts as talking
const VO={floor:-70,fl:[],flT:0,flMin:0,an:null,src:null,track:null,buf:new Float32Array(1024),db:-90,r:0,hold:0,loud:false,fake:null,chk:0};
function micTrack(){if(NET.room){const LK=window.LivekitClient,pub=LK&&NET.room.localParticipant.getTrackPublication(LK.Track.Source.Microphone);return pub&&pub.track&&pub.track.mediaStreamTrack||null}return VO.fake}
// ?net=local has no LiveKit: use the browser's microphone directly, or a test tone with &tone=1
async function voLocalMic(){if(!NET.local||VO.fake)return;try{const s=await navigator.mediaDevices.getUserMedia({audio:true});VO.fake=s.getAudioTracks()[0]}
  catch(e){if(NET.tone&&AC){const o=AC.createOscillator(),g=AC.createGain(),d=AC.createMediaStreamDestination();o.frequency.value=220;g.gain.value=.05;o.connect(g).connect(d);o.start();VO.fake=d.stream.getAudioTracks()[0];VO.fakeG=g}}}
function voInit(){const t=micTrack();if(!AC||!t||VO.track===t)return;if(VO.src)try{VO.src.disconnect()}catch(e){}
  VO.track=t;VO.src=AC.createMediaStreamSource(new MediaStream([t]));VO.an=AC.createAnalyser();VO.an.fftSize=1024;VO.src.connect(VO.an)}
function voUpdate(dt){VO.chk-=dt;if(VO.chk<=0){VO.chk=.5;voInit()}
  let db=-90;if(VO.an&&!NET.muted&&VO.track&&VO.track.enabled&&VO.track.readyState==='live'){VO.an.getFloatTimeDomainData(VO.buf);let s=0;for(let i=0;i<VO.buf.length;i++)s+=VO.buf[i]*VO.buf[i];db=10*Math.log10(s/VO.buf.length+1e-12)}
  if(VO.testDb!=null)db=VO.testDb;   // tests
  VO.db=db>VO.db?db:Math.max(db,VO.db-dt*40);
  // the room's own noise: the quietest moment of each quarter second, and the quietest of the last 4 s. Speech always has
  // pauses in it, so this only climbs for a sound that never stops; talking then has to rise clearly above it.
  VO.flMin=VO.flT>0?Math.min(VO.flMin,db):db;VO.flT+=dt;if(VO.flT>=.25){VO.fl.push(VO.flMin);if(VO.fl.length>16)VO.fl.shift();VO.flT=0;VO.floor=Math.min(...VO.fl)}
  const talkAt=Math.min(VOC.loudDb-6,Math.max(VOC.talkDb,VO.floor+VOC.overFloor));VO.talkAt=talkAt;
  const live=G.phase==='play'&&!DEATH.on&&!GRAB.on,want=!live?0:VO.db>=VOC.loudDb?VOC.loudR:VO.db>=talkAt?VOC.talkR:0;
  if(want>=VO.r){VO.r=want;VO.hold=VOC.hold}else{VO.hold-=dt;if(VO.hold<=0)VO.r=want}
  VO.loud=VO.r>=VOC.loudR;NET.talk=VO.r>0;voHud()}
// a chunky retro level meter: lit blocks, a white peak block that hangs a moment, and a notch at the loud mark
const VOB={n:16,el:[],pk:0,pkT:0,cut:0};
{const box=$('mVo').querySelector('.vb');VOB.cut=Math.round((VOC.loudDb+60)/60*VOB.n);
  for(let i=0;i<VOB.n;i++){if(i===VOB.cut){const c=document.createElement('b');c.className='cut';box.append(c)}const e=document.createElement('b');e.className=i>=VOB.cut?'hi':'';box.append(e);VOB.el.push(e)}}
function voHud(){const el=$('mVo'),on=NET.on&&(G.phase==='play'||G.phase==='paused');el.hidden=!on;if(!on)return;
  const off=NET.muted||!VO.an,lit=off?0:Math.round(clamp((VO.db+60)/60,0,1)*VOB.n),now=performance.now();
  if(lit>=VOB.pk||now>VOB.pkT){VOB.pk=lit;VOB.pkT=now+650}
  VOB.el.forEach((e,i)=>{const c=(i>=VOB.cut?'hi':'')+(i<lit?' on':'')+(i===VOB.pk-1&&VOB.pk>lit?' pk':'');if(e.className!==c)e.className=c});
  const cl=off?'off':VO.loud?'loud':VO.r>0?'talk':'';if(el.className!==cl)el.className=cl;const t=off?'Mic off':VO.loud?'Loud':'Voice';if(el.firstChild.textContent!==t)el.firstChild.textContent=t}

// ---------- how loud each crewmate is to you (saved by name) ----------
function pVol(p){const v=p&&NET.vol[p.name];return v==null?1:v}
function volInput(id){const r=document.createElement('input');r.type='range';r.min=0;r.max=150;r.step=5;r.className='vol';
  const p=()=>NET.peers.get(id);r.value=Math.round(pVol(p())*100);r.setAttribute('aria-label','Voice volume of '+(p()||{}).name);r.title='Their voice volume';
  r.addEventListener('input',()=>{const q=p();if(!q)return;NET.vol[q.name]=r.value/100;saveNet({vol:NET.vol});document.querySelectorAll('input.vol[data-id="'+id+'"]').forEach(o=>{if(o!==r)o.value=r.value})});
  r.dataset.id=id;return r}
function volPanel(){$('echoRow').hidden=!NET.on;devPanel();$('echoChk').checked=SELF.on;const box=$('pVol'),ul=$('pVolL');box.hidden=!NET.on||!NET.peers.size;if(box.hidden)return;ul.textContent='';
  for(const p of NET.peers.values()){const li=document.createElement('li'),nm=document.createElement('span');nm.textContent=p.name;li.append(nm,volInput(p.id));ul.append(li)}}

// ---------- which mic and speakers (pause menu; saved for next time) ----------
async function devPanel(){const R=NET.room,LK=window.LivekitClient,row=$('devRow');row.hidden=!R||!LK;if(row.hidden)return;
  const fill=async(kind,sel)=>{let list=[];try{list=await LK.Room.getLocalDevices(kind,false)}catch(e){}const cur=R.getActiveDevice(kind)||'default';sel.textContent='';
    for(const d of list){const o=document.createElement('option');o.value=d.deviceId;o.textContent=d.label||(kind==='audioinput'?'Microphone':'Speakers');if(d.deviceId===cur)o.selected=true;sel.append(o)}
    sel.disabled=list.length<2;return list.length};
  await fill('audioinput',$('devMic'));
  const canOut=AC&&'setSinkId'in AC;$('devSpkL').hidden=!canOut;if(canOut)await fill('audiooutput',$('devSpk'))}
for(const [id,kind,key] of[['devMic','audioinput','mic'],['devSpk','audiooutput','spk']])$(id).addEventListener('change',async e=>{const R=NET.room,v=e.target.value;if(!R)return;
  try{await R.switchActiveDevice(kind,v);saveNet({[key]:v});vlog(kind+' → '+e.target.selectedOptions[0].textContent);if(kind==='audioinput')setTimeout(micLog,300)}
  catch(err){say('Couldn\'t switch to that device: '+(err&&err.message||err));devPanel()}});
// ---------- voice check (F8) ----------
// A live readout of every crewmate's voice: is the track there, is audio flowing in (kB/s), how much is lost or patched over by the
// browser (conceal %), how far behind it plays (buf ms), and what the game does to it (gain, muffle, walls). The first 20 s of each dive
// are also written to the console as [voice] lines, so a bad start can be copied and sent.
const VDBG={on:false,el:null,t:0,prev:new Map(),rows:[],log:[]};
function vlog(m,quiet){const t=NET.rT0?((performance.now()-NET.rT0)/1000).toFixed(1)+'s':'';const l='[voice] '+t+' '+m;console.log(l);if(quiet)return;VDBG.log.push(l);if(VDBG.log.length>12)VDBG.log.shift()}
async function vdbgSample(){const R=NET.room,now=performance.now(),rows=[];
  for(const p of NET.peers.values()){const c=p.ch,s=p.st,r={id:p.id,n:p.name,trk:!!p.track,mu:p.track?p.track.isMuted:null,kbs:null,loss:null,conc:null,buf:null,
      g:c&&c.dbg?c.dbg[0]:null,f:c&&c.dbg?c.dbg[1]:null,los:c?c.los:null,cells:c?c.cells:null,r:s?s.r:null,a:s?s.a:null,age:Math.round(now-p.seen)};
    if(p.track&&p.track.getRTCStatsReport)try{const rep=await p.track.getRTCStatsReport();rep&&rep.forEach(x=>{if(x.type!=='inbound-rtp'||x.kind!=='audio')return;
        const q=VDBG.prev.get(p.id),dt=q?(x.timestamp-q.ts)/1000:0;
        if(x.jitter!=null)r.jit=x.jitter*1000;r.byTot=x.bytesReceived||0;
        if(q&&dt>0){r.kbs=(x.bytesReceived-q.by)/dt/1000;const tot=(x.totalSamplesReceived-q.sm)||0;r.conc=tot>0?100*(x.concealedSamples-q.cs)/tot:null;
          const em=(x.jitterBufferEmittedCount-q.em)||0;r.buf=em>0?1000*(x.jitterBufferDelay-q.jd)/em:null;r.loss=(x.packetsLost-q.pl)||0;
          r.pr=((x.packetsReceived||0)-q.pr)||0;r.lossP=r.loss+r.pr>0?clamp(100*r.loss/(r.loss+r.pr),0,100):0;
          // gaps: audio the browser had to make up because packets were missing, not counting made-up silence while they're quiet
          r.gap=tot>0?clamp(100*((x.concealedSamples-q.cs)-((x.silentConcealedSamples||0)-q.scs))/tot,0,100):null;
          const dd=(x.totalSamplesDuration||0)-q.sd;r.talk=dd>0&&Math.sqrt(Math.max(0,((x.totalAudioEnergy||0)-q.en)/dd))>.01}
        VDBG.prev.set(p.id,{ts:x.timestamp,by:x.bytesReceived||0,sm:x.totalSamplesReceived||0,cs:x.concealedSamples||0,em:x.jitterBufferEmittedCount||0,jd:x.jitterBufferDelay||0,pl:x.packetsLost||0,
          pr:x.packetsReceived||0,scs:x.silentConcealedSamples||0,sd:x.totalSamplesDuration||0,en:x.totalAudioEnergy||0})})}catch(e){}
    if(NET.local)r.talk=true
    rows.push(r)}
  VDBG.rows=rows;VDBG.head='audio '+(AC?AC.state:'none')+(R?' · playback '+(R.canPlaybackAudio?'ok':'BLOCKED')+' · '+R.state:NET.local?' · local test':'')+(NET.loading?' · loading':'')+' · round '+NET.round+' · mic floor '+Math.round(VO.floor)+' dB, talk at '+Math.round(VO.talkAt||VOC.talkDb);
  const f=v=>v==null?'-':typeof v==='number'?(Math.abs(v)<10?v.toFixed(2):Math.round(v)):v;
  if(NET.rT0&&now-NET.rT0<20000&&G.phase!=='menu')for(const r of rows)vlog(r.n+' trk '+f(r.trk)+(r.mu?' MUTED':'')+' in '+f(r.kbs)+'kB/s conceal '+f(r.conc)+'% buf '+f(r.buf)+'ms gain '+f(r.g)+' f '+f(r.f)+' los '+r.los+' r '+r.r+'/'+NET.round+' a '+r.a+' age '+r.age+'ms · '+VDBG.head,true)
  vdbgDraw();if(NET.on){await lqMe();lqTick(rows)}else lqDraw([])}
function vdbgDraw(){if(!VDBG.el){VDBG.el=document.createElement('pre');VDBG.el.style.cssText='position:fixed;left:8px;top:8px;z-index:60;margin:0;padding:6px 8px;background:rgba(0,0,0,.72);color:#e8d9b0;font:12px/1.35 monospace;pointer-events:none;white-space:pre;max-width:70vw';document.body.append(VDBG.el)}
  VDBG.el.hidden=!VDBG.on;if(!VDBG.on)return;const f=(v,d)=>v==null?'-':v.toFixed(d);
  VDBG.el.textContent='VOICE CHECK (F8)  '+(VDBG.head||'')+'\n'+(VDBG.rows.length?VDBG.rows.map(r=>r.n.padEnd(12).slice(0,12)+(r.trk?r.mu?' MUTED ':' track ':' NO TRACK')+' in '+f(r.kbs,1)+' kB/s  lost '+(r.loss??'-')+'  conceal '+f(r.conc,0)+'%  buf '+f(r.buf,0)+' ms  gain '+f(r.g,2)+'  muffle '+(r.f==null?'-':Math.round(r.f))+' Hz  '+(r.los?'clear':'walls '+r.cells)+'  '+THEME.round+' '+r.r+(r.a?' in':' out')+'  last '+r.age+' ms').join('\n'):'no crewmates')+'\n'+VDBG.log.slice(-6).join('\n')}
// ---------- voice link readout (top right, in the lobby and the dive; hidden until F9) ----------
// Once a second: can you reach the voice server (ping), is your own voice getting out (up kB/s, the loss the server reports back),
// and for each crewmate, is their voice reaching you: LiveKit's own rating, packets lost, gaps the browser had to patch over,
// jitter and delay, and how loud the game itself lets them be (distance, walls, water, the lost). The strip is the last 40 s,
// one block a second, newest on the right. Hidden until F9, but it keeps sampling, so the strip has history when you open it, so a drop you hear can be matched to a colour: was it the network or the cave?
const LQ={on:false,rows:[],el:null,hist:new Map(),st:new Map(),me:null,mePrev:null,drops:{net:0,game:0},rec:0,N:40};
const LQC={ok:['#7fbf6a','voice ok'],quiet:['#4a443a','quiet'],chop:['#ffb070','choppy'],drop:['#ff3b24','dropped'],game:['#5f86c4','game turned down'],none:['#6a1e12','no voice yet']};
const LQQ={excellent:4,good:3,poor:1,lost:0,unknown:-1};
function lqQual(id){const R=NET.room;if(!R)return'';const p=id?R.remoteParticipants.get(id):R.localParticipant;return p&&p.connectionQuality||'unknown'}
async function lqMe(){const R=NET.room;LQ.me=null;if(!R)return;const LK=window.LivekitClient,pub=LK&&R.localParticipant.getTrackPublication(LK.Track.Source.Microphone),t=pub&&pub.track;
  const m={q:lqQual(null),kbs:null,loss:null,rtt:null,ping:null,mic:!!t&&!NET.muted};
  if(t&&t.getRTCStatsReport)try{const rep=await t.getRTCStatsReport(),o={};rep&&rep.forEach(x=>{
      if(x.type==='outbound-rtp'&&x.kind==='audio'){o.by=x.bytesSent||0;o.pk=x.packetsSent||0;o.ts=x.timestamp}
      else if(x.type==='remote-inbound-rtp'&&x.kind==='audio'){o.pl=x.packetsLost||0;if(x.roundTripTime!=null)m.rtt=x.roundTripTime*1000}
      else if(x.type==='candidate-pair'&&x.nominated&&x.state==='succeeded'&&x.currentRoundTripTime!=null)m.ping=x.currentRoundTripTime*1000});
    const q=LQ.mePrev,dt=q&&o.ts?(o.ts-q.ts)/1000:0;
    if(dt>0){m.kbs=(o.by-q.by)/dt/1000;const sent=o.pk-q.pk,lost=(o.pl||0)-(q.pl||0);m.loss=sent>0?clamp(100*lost/sent,0,100):0}
    if(o.ts)LQ.mePrev=o}catch(e){}
  if(m.ping==null)m.ping=m.rtt;LQ.me=m}
// one second of one crewmate, boiled down to a colour
function lqState(p,r){if(NET.local)return r.g!=null&&r.g<.1?'game':'ok';
  if(!r.trk||!r.byTot)return'none';if(r.mu)return'quiet';
  if(r.kbs!=null&&r.kbs<.05&&r.pr===0)return'drop';            // not even the silence packets are arriving
  if((r.lossP||0)>15||(r.gap||0)>15)return'drop';
  if((r.lossP||0)>3||(r.gap||0)>3)return'chop';
  if(!r.talk)return'quiet';
  return r.g!=null&&r.g<.1?'game':'ok'}
function lqTick(rows){if(!NET.on){LQ.hist.clear();LQ.st.clear();return}
  for(const r of rows){const s=lqState(NET.peers.get(r.id)||{},r),h=LQ.hist.get(r.id)||[],was=LQ.st.get(r.id);h.push(s);if(h.length>LQ.N)h.shift();LQ.hist.set(r.id,h);r.s=s;
    if(s!==was){if(s==='drop'){LQ.drops.net++;vlog(r.n+' voice dropped (lost '+Math.round(r.lossP||0)+'%, gaps '+Math.round(r.gap||0)+'%, in '+(r.kbs==null?'-':r.kbs.toFixed(1))+' kB/s)')}
      else if(s==='game'){LQ.drops.game++;vlog(r.n+' turned down by the game (vol '+Math.round(100*(r.g||0))+'%'+(r.los?'':' walls '+r.cells)+')',true)}
      else if(was==='drop')vlog(r.n+' voice back ('+LQC[s][1]+')')}
    LQ.st.set(r.id,s)}
  for(const id of[...LQ.hist.keys()])if(!NET.peers.has(id)){LQ.hist.delete(id);LQ.st.delete(id)}
  lqDraw(rows)}
function lqDraw(rows){LQ.rows=rows;if(!LQ.el)LQ.el=$('lq');const el=LQ.el,show=LQ.on&&NET.on;el.hidden=!show;lqPrompt();if(!show)return;
  const R=NET.room,me=LQ.me,f=(v,d=0)=>v==null?'-':v.toFixed(d),pc=v=>v==null?'-':Math.round(v)+'%';
  const bars=q=>{const n=LQQ[q]??-1;let s='<span class="lqb">';for(let i=0;i<4;i++)s+='<b class="'+(i<n?n>=3?'g':n>=1?'a':'r':'')+'"></b>';return s+'</span><span class="lqw '+(n>=3?'g':n>=1?'a':n===0?'r':'')+'">'+(q||'-')+'</span>'};
  let h='<div class="lqh">Voice link <i>F9 hide</i></div>';
  const blocked=AC&&AC.state!=='running'||R&&!R.canPlaybackAudio;
  if(NET.local)h+='<div class="lqr">Server <span class="lqw">local test · no network</span></div>';
  else{const st=R?R.state:'-',ok=st==='connected';
    h+='<div class="lqr">Server <span class="lqw '+(ok?'g':'r')+'">'+st+'</span><span class="lqv">ping '+f(me&&me.ping)+' ms</span></div>';
    h+='<div class="lqr"><span class="lqn">You</span>'+bars(me&&me.q)+'</div><div class="lqs">'+(me&&!me.mic?'mic off':'up '+f(me&&me.kbs,1)+' kB/s · lost '+pc(me&&me.loss))+'</div>'}
  if(blocked)h+='<div class="lqr"><span class="lqw r">Sound blocked: click the page</span></div>';
  if(!rows.length)h+='<div class="lqs">No crewmates yet</div>';
  for(const r of rows){const hs=LQ.hist.get(r.id)||[],c=LQC[r.s||'quiet'];
    h+='<div class="lqp"><div class="lqr"><span class="lqn">'+esc(r.n)+'</span>'+(NET.local?'':bars(lqQual(r.id)))+'<span class="lqv" style="color:'+(r.s==='quiet'?'':c[0])+'">'+c[1]+'</span></div>';
    if(!NET.local)h+='<div class="lqs">in '+f(r.kbs,1)+' kB/s · lost '+pc(r.lossP)+' · gaps '+pc(r.gap)+' · jitter '+f(r.jit)+' ms · delay '+f(r.buf)+' ms</div>';
    h+='<div class="lqs">game vol '+(r.g==null?'-':Math.round(100*r.g)+'%')+(r.los===false?' · walls '+r.cells:'')+(r.talk?' · talking':'')+'</div><div class="lqst">';
    for(let i=0;i<LQ.N-hs.length;i++)h+='<b></b>';for(const s of hs)h+='<b style="background:'+LQC[s][0]+'"></b>';h+='</div></div>'}
  h+='<div class="lqf">Drops: network '+LQ.drops.net+' · game '+LQ.drops.game+(NET.local?'':' · reconnects '+LQ.rec)+'</div>';
  h+='<div class="lqk">'+['ok','quiet','chop','drop','game'].map(k=>'<span><b style="background:'+LQC[k][0]+'"></b>'+LQC[k][1]+'</span>').join('')+'</div>';
  el.innerHTML=h;lqPrompt()}
// the key prompts also live top right: keep them under the readout
function lqPrompt(){const pr=$('prompt');if(LQ.el&&!LQ.el.hidden){const b=LQ.el.getBoundingClientRect().bottom;pr.style.top=Math.max(70,b+16)+'px'}else pr.style.top=''}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
