// Multiplayer: joining a crew, messages, crewmates, shared scratches, and the host running the monsters and chest.
// ================= Together: multiplayer over LiveKit (data + proximity voice) =================
// One player hosts. The host runs the Lamplighter, the angler, the tide clock and owns the chest; everyone else
// applies the host's snapshots. Each player sends their own position. Voices are placed in 3D at each diver's head,
// muffled through rock, washed in cave reverb, and gurgled when the speaker is underwater.
// ?net=local swaps LiveKit for a BroadcastChannel between tabs of one browser (testing; add &tone=1 for test tones).
const NETC={sendHz:15,worldHz:12,timeout:8};   // crew size limit: MAX_CREW in api/token.js. How far the monsters hear your voice: VOC, below
const _enc=new TextEncoder(),_dec=new TextDecoder(),_nq=new URLSearchParams(location.search);
NET.local=_nq.get('net')==='local';NET.tone=_nq.get('tone')==='1';
NET.none={id:'',name:'',st:{x:-1e4,z:-1e4,y:EYE,n:0,sn:0,c:0,vx:0,vz:0,l:0,m:'stand',s:0,yaw:0,p:0}};
const r3=v=>Math.round(v*1000)/1000;
function netStatus(s){(NET.stEl||$('mainNote')).textContent=s}
function netUI(){const cl=NET.on&&!NET.host;$('again').hidden=$('fresh').hidden=cl;$('toMenu').textContent=NET.on?'Back to the lobby':'Menu';
  $('lStart').hidden=!NET.host;$('lCaveBtn').hidden=!NET.host;$('hOpen').textContent=NET.on?'Back to the lobby':'Open the crew';$('hNew').hidden=NET.on}
function netSend(o,reliable,to){if(!NET.on&&o.k!=='hello')return;const data=JSON.stringify(o);
  if(NET.bc){NET.bc.postMessage({from:NET.id,name:NET.name,to:to||null,data});return}
  if(NET.room)NET.room.localParticipant.publishData(_enc.encode(data),{reliable:!!reliable,topic:'tw',destinationIdentities:to}).catch(()=>{})}
// ---------- voice set-up: who you are, how your mic is captured, how your voice is sent ----------
// One id per browser tab (it survives a reload): rejoining after a reload replaces your old self in the crew instead of leaving a ghost.
function netPid(){let v='';try{v=sessionStorage.getItem('tidewater-pid')||''}catch(e){}
  if(!/^[a-z0-9]{10}$/.test(v)){v=Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>'abcdefghijklmnopqrstuvwxyz0123456789'[b%36]).join('');try{sessionStorage.setItem('tidewater-pid',v)}catch(e){}}return v}
// Echo cancellation: in Chrome, plain 'true' already takes everything the browser plays out of the mic (Web Audio included, so the
// cave echo, the monsters and the crew's voices). Firefox and Safari only cancel the other callers' voices, so on speakers some of our
// sound can leak back: that's why your own echo is off until you say you're wearing headphones.
function netRoomOpts(LK){const s=netSaved();
  return{adaptiveStream:false,dynacast:false,webAudioMix:AC?{audioContext:AC}:true,
    audioCaptureDefaults:{deviceId:s.mic||undefined,echoCancellation:true,noiseSuppression:true,autoGainControl:true},
    audioOutput:s.spk?{deviceId:s.spk}:undefined,
    // speech: 24 kbps is plenty for voices that the cave muffles anyway, and half the upload of the default. DTX (send almost
    // nothing while you're quiet) and RED (each packet carries a spare copy of the last one, so a lost packet isn't a gap) stay on.
    publishDefaults:{audioPreset:LK.AudioPresets.speech,dtx:true,red:true}}}
function micLog(){const t=micTrack();if(!t)return;const g=t.getSettings?t.getSettings():{};vlog('mic: '+(t.label||'?')+' · echo cancel '+g.echoCancellation+' · noise '+g.noiseSuppression+' · gain '+g.autoGainControl)}
// why the voice server let you go, in words
function netGoneWhy(LK,why){const D=LK.DisconnectReason||{};
  if(why===D.DUPLICATE_IDENTITY)return'You joined this crew again from another tab or window, so this one left.';
  if(why===D.PARTICIPANT_REMOVED)return'You were removed from the crew.';
  if(why===D.ROOM_DELETED||why===D.ROOM_CLOSED)return'The crew\'s voice room was closed.';
  if(why===D.SERVER_SHUTDOWN||why===D.MIGRATION)return'The voice server restarted. Join again with the same code.';
  return'Lost the connection to the voice server, so you left the crew. Join again with the same code.'}
function netSaved(){try{return JSON.parse(localStorage.getItem('tidewater-net')||'{}')||{}}catch(e){return{}}}
// ---------- joining a crew: a loading screen until voice really works, and a plain message for whatever doesn't ----------
// Steps: a pass for the voice server, the server itself, your microphone, your voice reaching the server, the host answering
// (joiners), every crewmate's voice reaching you, and the browser letting sound play. Each one that fails says what went wrong
// and what to try. Until you're through, everyone else sees "Loading" under your name (vc:0 in your 'p' packets).
const CONN={id:0};
const CONN_LBL={pass:'Getting a pass for the voice server',server:'Connecting to the voice server',mic:'Turning on your microphone',out:'Sending your voice',host:'Finding the host',hear:'Hearing your crew',sound:'Turning on sound'};
function connOpen(title){CONN.steps=[];$('connH').textContent=title;$('connMsg').textContent='';$('connB').textContent='';$('conn').hidden=false;connDraw()}
function connStep(k,st,note){let s=CONN.steps.find(x=>x.k===k);if(!s){s={k};CONN.steps.push(s)}s.st=st;s.note=note||'';connDraw()}
function connDraw(){const ul=$('connL');ul.textContent='';for(const s of CONN.steps){const li=document.createElement('li'),b=document.createElement('b');li.className=s.st;
  b.textContent=s.st==='ok'?'OK':s.st==='fail'?'!!':s.st==='skip'?'--':'..';li.append(b,CONN_LBL[s.k]+(s.note?' · '+s.note:''));ul.append(li)}}
// show what went wrong and wait for the player to pick what to do; resolves with the key of the button pressed
function connAsk(msg,btns){$('connMsg').textContent=msg;const box=$('connB');box.textContent='';
  return new Promise(res=>{for(const [k,label,go] of btns){const e=document.createElement('button');e.className=go?'go':'small';e.textContent=label;
    e.onclick=()=>{audioOn();$('connMsg').textContent='';box.textContent='';res(k)};box.append(e)}})}
function connClose(){$('conn').hidden=true}
const sleepMs=ms=>new Promise(r=>setTimeout(r,ms));
function withTimeout(p,ms,what){return Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error(what+' took too long')),ms))])}
async function connConnect(asHost){if(NET.on||NET.busy)return;NET.stEl=$(asHost?'hStatus':'jStatus');
  const name=myName(),room=(asHost?$('hCode').textContent:$('jCode').value).trim().toLowerCase().replace(/[^\w\-]/g,'').slice(0,24);
  if(!room){netStatus('Type or paste the crew code first.');return}
  saveNet({room});audioOn();NET.busy=true;netStatus('');const id=++CONN.id,live=()=>CONN.id===id;
  connOpen(asHost?'Opening the crew':'Joining the crew');
  const back=msg=>{if(!live())return;CONN.id++;NET.busy=false;netReset(msg||'');connClose()};
  // wait for check() to come true; on a timeout ask, and keep waiting while they pick "wait"
  const wait=async(k,check,ms,msg,btns)=>{for(;;){connStep(k,'wait');const t0=performance.now();let ok=false;
      while(live()&&performance.now()-t0<ms){if(await check()){ok=true;break}await sleepMs(250)}
      if(!live())return'gone';if(ok){connStep(k,'ok');return'ok'}connStep(k,'fail');
      const a=await connAsk(typeof msg==='function'?msg():msg,btns);if(!live())return'gone';if(a!=='wait'){if(a==='go')connStep(k,'skip','carried on');return a}}};
  const KEEP=['wait','Keep waiting',1],GO=['go','Carry on anyway'],BACK=['back','Back to the menu'];
  try{
    let R=null,LK=null;
    if(NET.local){NET.id='p'+Math.random().toString(36).slice(2,8);NET.bc=new BroadcastChannel(THEME.local+room);
      NET.bc.onmessage=e=>{const d=e.data;if(d.to&&!d.to.includes(NET.id))return;netRecv(d.data,d.from,d.name)};connStep('server','ok','local test')}
    else{LK=window.LivekitClient;if(!LK){connStep('pass','fail');await connAsk('The voice library didn\'t load. Reload the page and try again.',[BACK]);return back()}
      // 1. a pass (token) from our own server
      let j=null;for(;;){connStep('pass','wait');let why;
        try{const r=await withTimeout(fetch('/api/token?room='+encodeURIComponent(THEME.room+room)+'&name='+encodeURIComponent(name)+'&id='+encodeURIComponent(netPid())),12000,'The game server');j=await r.json().catch(()=>({}));
          if(r.ok&&j.token)break;if(j.full){if(!live())return;connStep('pass','fail','crew full');await connAsk(j.error+' Ask the host to start another crew.',[BACK]);return back()}why='The game server couldn\'t hand out a voice pass ('+(j.error||'it answered '+r.status)+').'}
        catch(e){why='Couldn\'t reach the game server. Check your internet connection. ('+(e&&e.message||e)+')'}
        if(!live())return;connStep('pass','fail');if(await connAsk(why,[['retry','Try again',1],BACK])==='back')return back()}
      if(!live())return;connStep('pass','ok');
      // 2. the voice server
      R=new LK.Room(netRoomOpts(LK));netRoomEvents(R,LK);
      for(;;){connStep('server','wait');const t0=performance.now();
        try{await withTimeout(R.connect(j.url,j.token),15000,'Connecting');connStep('server','ok',Math.round(performance.now()-t0)+' ms');break}
        catch(e){try{await R.disconnect()}catch(_){}if(!live())return;connStep('server','fail');
          if(await connAsk('Couldn\'t connect to the voice server ('+(e&&e.message||e)+'). Check your internet. Some work, school and public networks block voice chat; a phone hotspot is a quick test.',[['retry','Try again',1],BACK])==='back')return back()}}
      if(!live()){try{R.disconnect()}catch(_){}return}
      NET.room=R;NET.id=R.localParticipant.identity;R.remoteParticipants.forEach(p=>netPeer(p.identity,p.name))}
    Object.assign(NET,{on:true,host:asHost,name,code:room,round:0,hostId:asHost?NET.id:'',live:false,muted:false,ready:false,vc:false,noMic:false,cave:asHost?caveDesc():'',sT:0,wTk:0,hT:0});
    netUI();netSend({k:'hello',ld:1},true);
    if(R){
      // 3. your microphone
      for(;;){connStep('mic','wait');
        try{await withTimeout(R.localParticipant.setMicrophoneEnabled(true),20000,'The microphone');break}
        catch(e){if(!live())return;connStep('mic','fail');let n=e&&e.name;
          // the voice library sometimes wraps the browser's reason, so ask the browser directly too
          const perm=await navigator.permissions?.query({name:'microphone'}).then(x=>x.state).catch(()=>'');
          const mics=await navigator.mediaDevices?.enumerateDevices().then(d=>d.filter(x=>x.kind==='audioinput').length).catch(()=>1);
          if(perm==='denied'||/permission|denied|not allowed/i.test(e&&e.message||''))n='NotAllowedError';else if(mics===0)n='NotFoundError';
          const msg=n==='NotAllowedError'?'Your browser blocked the microphone. Click the microphone or lock icon in the address bar, allow it, then try again.':n==='NotFoundError'?'No microphone was found. Plug one in and try again, or join without talking.':n==='NotReadableError'?'Your microphone is busy in another app or tab (a call, maybe). Close that and try again.':'The microphone wouldn\'t start ('+(e&&e.message||n)+').';
          const a=await connAsk(msg,[['retry','Try again',1],['nomic','Join without talking'],BACK]);if(!live())return;if(a==='back')return back();
          if(a==='nomic'){NET.noMic=true;connStep('mic','skip','listening only');break}}}
      if(!live())return;
      if(!NET.noMic){connStep('mic','ok');micLog();const mt=micTrack();if(mt)mt.addEventListener('ended',()=>{if(NET.room===R)say('Your microphone stopped. Check it\'s plugged in, then leave the crew and join again.')});
        // 4. your voice reaching the server
        const a=await wait('out',async()=>{const pub=R.localParticipant.getTrackPublication(LK.Track.Source.Microphone),t=pub&&pub.track;if(!t)return false;let sent=0;
            const rep=await t.getRTCStatsReport().catch(()=>null);rep&&rep.forEach(x=>{if(x.type==='outbound-rtp'&&x.kind==='audio')sent=x.bytesSent||0});return sent>0},8000,
          'Your microphone is on, but your voice isn\'t reaching the server yet. The connection may be blocked or very slow.',[KEEP,GO,BACK]);
        if(a==='gone')return;if(a==='back')return back()}}
    // 5. the host answering (joiners)
    if(!asHost){let hT=0;const a=await wait('host',()=>{if(NET.hostId)return true;if((hT+=1)%8===0)netSend({k:'hello',ld:1},true);return false},10000,
        ()=>'Nobody answered on crew code "'+room+'". Check the code, or ask the host to open the crew again.',[KEEP,BACK]);
      if(a==='gone')return;if(a==='back')return back()}
    // 6. every crewmate's voice reaching you (anyone still loading in is shown as Loading in the lobby instead)
    if(R&&R.remoteParticipants.size){const t0=performance.now(),missing=[];
      const a=await wait('hear',async()=>{if(performance.now()-t0<1200)return false;missing.length=0;
          for(const rp of R.remoteParticipants.values()){const p=NET.peers.get(rp.identity),s=p&&p.st;if(s&&(s.vc===0||s.nm))continue;
            let ok=false;if(p&&p.track&&p.track.getRTCStatsReport){const rep=await p.track.getRTCStatsReport().catch(()=>null);rep&&rep.forEach(x=>{if(x.type==='inbound-rtp'&&x.kind==='audio'&&x.bytesReceived>0)ok=true})}
            if(!ok)missing.push(rp.name||'a crewmate')}
          return!missing.length},10000,()=>'Can\'t hear '+missing.join(', ')+' yet: their voice hasn\'t arrived.',[KEEP,GO,BACK]);
      if(a==='gone')return;if(a==='back')return back()}
    else if(R)connStep('hear','skip','nobody else here yet');
    // 7. the browser letting sound play
    if(R&&(!R.canPlaybackAudio||(AC&&AC.state!=='running'))){connStep('sound','wait');
      await connAsk('Your browser holds back sound until you click.',[['go','Turn on sound',1]]);if(!live())return;audioKick();try{await R.startAudio()}catch(e){}}
    if(R)connStep('sound',R.canPlaybackAudio?'ok':'fail');
    if(!live())return;
    NET.vc=true;NET.busy=false;connClose();NET.stEl=$('lStatus');showLobby();voLocalMic();netSend({k:'hello'},true);
    if(NET.noMic)say('No microphone: you can listen but not talk.');
  }catch(e){if(!live())return;await connAsk('Something went wrong while joining: '+(e&&e.message||e),[BACK]);back()}}
// the voice room's events: crewmates coming and going, their voices, and anything that breaks once you're in
function netRoomEvents(R,LK){const E=LK.RoomEvent;
  R.on(E.DataReceived,(payload,p,kind,topic)=>{if(topic==='tw'&&p)netRecv(_dec.decode(payload),p.identity,p.name)});
  R.on(E.ParticipantConnected,p=>netPeer(p.identity,p.name));
  R.on(E.ParticipantDisconnected,p=>netGone(p.identity));
  R.on(E.TrackSubscribed,(track,pub,p)=>{if(track.kind!=='audio')return;vlog(p.name+' voice subscribed');const peer=netPeer(p.identity,p.name),el=track.attach();el.hidden=true;document.body.append(el);peer.track=track;peer.els=[el];if(AC)track.setWebAudioPlugins(netChain(peer))});
  R.on(E.TrackUnsubscribed,(track,pub,p)=>{track.detach().forEach(e=>e.remove());const peer=NET.peers.get(p.identity);if(peer)peer.track=null});
  R.on(E.TrackSubscriptionFailed,(sid,p)=>{vlog((p&&p.name)+' voice failed to subscribe');if(NET.vc)say('Couldn\'t get '+(p&&p.name||'a crewmate')+'\'s voice. Ask them to leave and join again.')});
  R.on(E.Disconnected,why=>{if(NET.room===R){const inGame=G.phase==='play'||G.phase==='paused'||G.phase==='end',msg=netGoneWhy(LK,why);vlog('disconnected: '+(LK.DisconnectReason[why]||why));netReset(msg);if(inGame){GRAB.on=DEATH.on=false;toMenu();$('mainNote').textContent=msg}}});
  R.on(E.MediaDevicesChanged,()=>{vlog('audio devices changed');if(!$('pause').hidden)devPanel()});
  R.on(E.AudioPlaybackStatusChanged,()=>{vlog('playback allowed: '+R.canPlaybackAudio);if(!R.canPlaybackAudio)say('Click to hear your crew.')});
  R.on(E.MediaDevicesError,e=>{vlog('mic error '+(e&&e.message));if(NET.vc)say('Microphone problem: '+(e&&e.message||'it stopped')+'.')});
  R.on(E.TrackMuted,(pub,p)=>vlog((p&&p.name)+' muted '+pub.kind));R.on(E.TrackUnmuted,(pub,p)=>vlog((p&&p.name)+' unmuted '+pub.kind));
  R.on(E.Reconnecting,()=>{LQ.rec++;vlog('reconnecting…');if(NET.vc){say('Voice connection lost. Reconnecting…');if(G.phase==='lobby')netStatus('Voice connection lost. Reconnecting…')}});
  R.on(E.Reconnected,()=>{vlog('reconnected');if(NET.vc){say('Voice reconnected.');if(G.phase==='lobby')lobbyUI()}});
  R.on(E.ConnectionQualityChanged,(q,p)=>vlog((p&&p.name)+' link '+q))}
function netLeave(msg){if(NET.host)netSend({k:'bye'},true);netReset(msg||'Left the crew.')}
addEventListener('pagehide',()=>{if(NET.on&&NET.host)netSend({k:'bye'},true)});
// the host is the crew: when they go, everyone else is sent back to the main menu
function netHostGone(){const msg='The host left, so the crew has ended.';NET.hostId='';netReset(msg);if(G.phase==='crew')crewBack();
  if(G.phase==='play'||G.phase==='paused'||G.phase==='end'){GRAB.on=DEATH.on=false;toMenu()}$('mainNote').textContent=msg}
function netReset(msg){const r=NET.room,wasHost=NET.host;if(NET.busy&&!$('conn').hidden){CONN.id++;NET.busy=false}connClose();NET.vc=false;NET.room=null;NET.loading=null;$('netLoad').hidden=true;if(NET.bc){NET.bc.close();NET.bc=null}
  for(const id of[...NET.peers.keys()])netGone(id);Object.assign(NET,{on:false,host:false,live:false,tgt:null,mon:null,ang:null,wAt:0,talk:false,round:0,rT0:0});parReset(null);
  if(r){const go=()=>{try{r.disconnect()}catch(e){}};if(wasHost)setTimeout(go,250);else go()}   // the host lingers a moment so its goodbye gets out
  netUI();$('netHud').textContent='';Object.assign(LQ,{drops:{net:0,game:0},rec:0,mePrev:null});LQ.hist.clear();LQ.st.clear();VDBG.prev.clear();lqDraw([]);
  if(G.phase==='lobby'||NET.stEl===$('lStatus')){NET.stEl=null;if(G.phase==='lobby'){G.phase='menu';$('lobby').hidden=true;showScr('sMain')}}netStatus(msg||'')}
function netMute(){NET.muted=!NET.muted;if(NET.room)NET.room.localParticipant.setMicrophoneEnabled(!NET.muted).catch(()=>{});say(NET.muted?'Your microphone is off (N).':'Your microphone is on.');netHud()}

// ---------- smoothing: everyone else is drawn a moment in the past, between two packets ----------
// Packets arrive unevenly (Wi-Fi, the voice server, the odd lost one), so moving a crewmate each time one lands looks jerky. Instead
// each crewmate, and the host's monsters, keep a short queue of time-stamped snapshots, and we draw them where they were a short
// `delay` ago, sliding evenly between the two snapshots either side of that moment (entity interpolation, as most online games do).
// The delay grows by itself when packets come in lumpy and slowly shrinks back when the line is steady. If the next packet is late
// they carry on along their last heading for a moment rather than freezing.
let _ibFr=0;   // frame counter, so a queue shared by the Lamplighter and the angler only steps once a frame
const SMOOTH={min:60,max:350,pad:25,monPad:0,extrap:100,snap:4};
// min/max: bounds on the delay (ms). pad: added to the packet gap plus their worst recent lateness. extrap: how long (ms) to keep
// moving past the newest packet before standing still. monPad: the monsters' pad (their paths are steadier, so less margin). snap: a jump bigger than this (m) between packets is a teleport, not a walk.
function ibNew(pad){return{buf:[],off:null,offs:[],late:0,gap:66,delay:120,lastT:0,a:null,b:null,f:0,pad:pad==null?SMOOTH.pad:pad}}
function ibPush(b,m){const now=performance.now(),t=m.ts!=null?m.ts:now,L=b.buf;m._t=t;
  if(L.length&&t<=L[L.length-1]._t){if(L.some(x=>x._t===t))return;let i=L.length;while(i>0&&L[i-1]._t>t)i--;L.splice(i,0,m)}
  else{if(b.lastT)b.gap+=(clamp(t-b.lastT,5,500)-b.gap)*.1;b.lastT=t;L.push(m)}
  if(L.length>60)L.splice(0,L.length-60);
  // two clocks: the quickest trip of the last 5 s (arrival minus stamp) is our offset; anything slower than that is lateness
  const o=now-t;b.offs.push(now,o);while(b.offs.length>2&&now-b.offs[0]>5000)b.offs.splice(0,2);let lo=1e15;for(let i=1;i<b.offs.length;i+=2)if(b.offs[i]<lo)lo=b.offs[i];
  b.off=b.off==null?lo:b.off+(lo-b.off)*.2;const late=Math.max(0,o-b.off);b.late+=(late-b.late)*(late>b.late?.15:.03)}
function ibStep(b,dt){const L=b.buf;if(!L.length||b.fr===_ibFr)return;b.fr=_ibFr;
  const want=clamp(b.gap+b.late+b.pad,SMOOTH.min,SMOOTH.max);b.delay+=(want-b.delay)*Math.min(1,dt*(want>b.delay?3:.3));
  const rt=performance.now()-b.off-b.delay;let i=0;while(i<L.length-1&&L[i+1]._t<=rt)i++;if(i>1){L.splice(0,i-1);i=1}
  const a=L[i],c=L[i+1];
  if(c&&rt>=a._t){b.a=a;b.b=c;b.f=clamp((rt-a._t)/Math.max(1,c._t-a._t),0,1)}
  else if(!c&&rt>a._t&&L[i-1]){const pv=L[i-1];b.a=pv;b.b=a;b.f=1+Math.min(rt-a._t,SMOOTH.extrap)/Math.max(1,a._t-pv._t)}
  else{b.a=b.b=a;b.f=0}
  if(b.a!==b.b&&b.a.x!=null&&Math.hypot(b.b.x-b.a.x,b.b.z-b.a.z)>SMOOTH.snap)b.f=b.f<.5?0:1}
const lerpS=(a,b,f)=>(a||0)+((b||0)-(a||0))*f,lerpA=(a,b,f)=>{a=a||0;let d=(b||0)-a;d=Math.atan2(Math.sin(d),Math.cos(d));return a+d*f};
const ibL=(b,k)=>lerpS(b.a[k],b.b[k],b.f),ibA=(b,k)=>lerpA(b.a[k],b.b[k],b.f),ibD=b=>b.f<1?b.a:b.b;
// ---------- crewmates ----------
function netPeer(id,name){let p=NET.peers.get(id);if(!p){p={id,name:name||THEME.who,st:null,seen:performance.now(),t0:performance.now(),x:0,z:0,y:EYE,yaw:0,c:0,body:null,dyingT:0};NET.peers.set(id,p);
    if(NET.tone&&AC){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=150+Math.random()*120;const ch=netChain(p);[o,...ch,AC.destination].reduce((a,b)=>(a.connect(b),b));o.start();p.osc=o}}
  else if(name&&p.name!==name){p.name=name;if(p.label)netLabel(p)}
  return p}
function netGone(id){if(NET.on&&!NET.host&&id&&id===NET.hostId){netHostGone();return}const p=NET.peers.get(id);if(!p)return;NET.peers.delete(id);if(p.body){scene.remove(p.body.root);disposeTree(p.body.root)}if(p.label){scene.remove(p.label);p.label.material.map.dispose();p.label.material.dispose()}
  if(p.els)p.els.forEach(e=>e.remove());if(p.osc)try{p.osc.stop()}catch(e){}if(p.ch)try{p.ch.lfo.stop();p.ch.send.disconnect();p.ch.wsend.disconnect()}catch(e){}
  if(NET.host&&NET.chest.h===id){hostChest({k:'drop',x:p.x,z:p.z,y:0,yaw:p.yaw},id)}}
function netLabel(p){const c=document.createElement('canvas');c.width=256;c.height=48;const g=c.getContext('2d');g.font='28px Georgia,serif';g.textAlign='center';g.fillStyle='rgba(236,230,216,.9)';g.shadowColor='#000';g.shadowBlur=6;g.fillText(p.name,128,34);
  if(!p.label){p.label=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthWrite:false}));p.label.scale.set(1.1,.21,1);scene.add(p.label)}
  if(p.label.material.map)p.label.material.map.dispose();p.label.material.map=new THREE.CanvasTexture(c);p.label.material.needsUpdate=true}
function netBody(p){const b=makeBody();b.setFP(false);b.root.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=true}});scene.add(b.root);
  // their lantern lights the rock around them (no shadows: cheap)
  const L=new THREE.PointLight(0xffb866,0,6.5,2);L.position.set(0,.05,0);b.glass.add(L);p.light=L;p.body=b;p.lkA=-1;netLabel(p)}
const peerOn=p=>p.st&&p.st.r===NET.round&&p.st.a&&performance.now()-p.seen<NETC.timeout*1000;
function netRender(dt){if(!NET.on){if(PAR.o&&PAR.o.root.visible)PAR.o.root.visible=false;return}const inGame=G.phase==='play'||G.phase==='paused'||G.phase==='end';
  for(const p of NET.peers.values()){const s=p.st,vis=inGame&&peerOn(p);if(inGame&&p.scrQ&&p.ib)scrPlay(p);if(vis&&!p.body)netBody(p);if(!p.body)continue;p.body.root.visible=p.label.visible=vis;p.light.intensity=0;if(!vis)continue;
    const ib=p.ib;ibStep(ib,dt);const d=ibD(ib);
    p.x=ibL(ib,'x');p.z=ibL(ib,'z');p.y=ibL(ib,'y');p.yaw=ibA(ib,'yaw');p.c+=((d.c?1:0)-p.c)*Math.min(1,dt*8);
    const B=p.body;if(p.lkA!==(d.lk||0)){p.lkA=d.lk||0;B.look(p.lkA)}B.root.position.set(p.x,d.m==='stand'?0:p.y-1.62,p.z);B.root.rotation.set(0,p.yaw+Math.PI,0);
    // the scratching arm: reaches for the same spot on the rock they're aiming at, and eases in and out of the pose
    const wa=ib.a.aw,wb=ib.b.aw,aw=ib.f<1?wa:wb;
    if(wa&&wb){const f=Math.min(ib.f,1);(p.aim||(p.aim=new THREE.Vector3())).set(wa[0]+(wb[0]-wa[0])*f,wa[1]+(wb[1]-wa[1])*f,wa[2]+(wb[2]-wa[2])*f)}else if(aw)(p.aim||(p.aim=new THREE.Vector3())).set(aw[0],aw[1],aw[2]);
    p.aimK=(p.aimK||0)+((aw?1:0)-(p.aimK||0))*Math.min(1,dt*8);
    B.update(dt,{speed:ibL(ib,'s'),crouch:p.c,swim:d.m!=='stand'?1:0,lantern:ibL(ib,'l'),aimW:p.aim&&p.aimK>.01?p.aim:null,aimK:p.aimK,pitch:ibA(ib,'p'),t:T});
    {const sk=d.sk!=null?d.sk:1,ss=.3+.7*sk;B.stone.visible=sk>0&&NET.chest.h!==p.id;B.stone.scale.set(ss,.8*ss,1.25*ss)}
    const under=d.u;p.light.intensity=(1.1+.6*ibL(ib,'l'))*(under?.5:1)*(1+Math.sin(T*13+p.x)*.03);p.light.distance=under?4:6.5;
    p.label.position.set(p.x,(d.m==='stand'?0:p.y-1.62)+(d.c?1.45:2.02),p.z);
    if(NET.chest.h===p.id&&!NET.chest.ld){const C=CHEST,fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw);if(C.o.parent!==scene)scene.add(C.o);C.o.position.set(p.x+fx*.42,.78+(p.y-EYE)*.9,p.z+fz*.42);C.o.rotation.set(0,p.yaw,0);C.o.scale.setScalar(.85)}}
  parRender(dt)}
function netHud(){if(!NET.on){$('netHud').textContent='';return}const L=['Crew "'+NET.code+'"'+(NET.host?' · you host':'')];
  L.push(NET.name+' (you)'+(NET.muted||NET.noMic?' · mic off [N]':VO.loud?' · loud':NET.talk?' · talking':'')+(PAR.h===NET.id&&PAR.st!=='off'?' · parrot':''));
  for(const p of NET.peers.values()){const sp=NET.room&&NET.room.remoteParticipants.get(p.id),dead=p.st&&p.st.r===NET.round&&!p.st.a&&G.phase!=='menu';
    L.push(p.name+(p.id===NET.hostId?' (host)':'')+(dead?(p.st.ex?' · out':' · lost'):'')+(sp&&sp.isSpeaking&&!dead?' · talking':'')+(PAR.h===p.id&&PAR.st!=='off'?' · parrot':''))}
  $('netHud').textContent=L.join('\n')}

// ---------- messages ----------
function netRecv(data,from,name){let m;try{m=JSON.parse(data)}catch(e){return}if(!m||from===NET.id)return;const p=netPeer(from,name);p.seen=performance.now();
  switch(m.k){
    case 'p':if(p.st&&m.r===p.st.r&&m.q!=null&&p.st.q!=null&&m.q<=p.st.q)break;if(p.st&&m.r<p.st.r)break;p.st=m;ibPush(p.ib||(p.ib=ibNew()),m);break;
    case 'hello':if(NET.host){netSend({k:'host',cave:NET.cave},true,[from]);if(NET.live&&!m.ld){netSend(netStartMsg(),true,[from]);scrSendAll(NET.scrAll,[from])}}break;
    case 'bye':if(!NET.host&&from===NET.hostId)netHostGone();break;
    case 'host':if(!NET.host){NET.hostId=from;NET.cave=m.cave||''}break;
    case 'start':if(!NET.host)netStartClient(m,from);break;
    case 'end':if(!NET.host&&from===NET.hostId&&m.r===NET.round)netDiveOver();break;
    case 'w':if(!NET.host&&from===NET.hostId&&m.r===NET.round){NET.wT=m.t;NET.wAt=performance.now();NET.mon=m.m;NET.ang=m.a;ibPush(NET.wib||(NET.wib=ibNew(SMOOTH.monPad)),m)}break;
    case 'kill':if(!NET.host&&from===NET.hostId){NET.kp=null;netKilled(m.kind)}break;
    case 'kp':if(!NET.host&&from===NET.hostId)NET.kp={kind:m.kind,at:performance.now(),sent:NET.kp&&NET.kp.kind===m.kind?NET.kp.sent:0};break;
    case 'hit':if(NET.host&&p.kp&&p.kp.kind===m.kind&&T-p.kp.last<KILLC.hold)p.kp.ok=true;break;
    case 'creq':if(NET.host)hostChest(m.q,from);break;
    case 'chest':if(!NET.host&&from===NET.hostId)chestApply(m.c);break;
    case 'pa':clipRecv(m,from);break;
    case 'pf':case 'pn':case 'pg':case 'ph':parRecv(m,from);break;
    case 's':if(m.r===NET.round&&(G.phase==='play'||G.phase==='paused'||G.phase==='end'))scrRecv(m.q,m.ts,p);break;
    default:if(typeof netGameMsg==='function')netGameMsg(m,from,p);   // messages only one game uses
  }}
// ---------- scratches: everyone's marks on the rock are shared ----------
// each segment is 10 numbers: a.xyz, b.xyz, normal.xyz, half-width. The host keeps the whole round's marks for late joiners.
function netScr(a,b,n,w){NET.scrT.push(Math.round(performance.now()));NET.scrOut.push(r3(a.x),r3(a.y),r3(a.z),r3(b.x),r3(b.y),r3(b.z),r3(n.x),r3(n.y),r3(n.z),Math.round(w*1e4)/1e4)}
const _sa=new THREE.Vector3(),_sb=new THREE.Vector3(),_sn=new THREE.Vector3();
// A live mark comes with the time each bit was cut (ts), so it's drawn stroke by stroke in step with their arm, not in lumps as the
// packets land. Old marks (a late joiner catching up) have no times and appear at once.
function scrRecv(q,ts,p){if(!Array.isArray(q))return;if(NET.host)for(const v of q)NET.scrAll.push(v);
  const live=Array.isArray(ts)&&p&&p.ib&&p.ib.off!=null;
  for(let i=0,j=0;i+9<q.length;i+=10,j++){const seg=q.slice(i,i+10);if(live){(p.scrQ||(p.scrQ=[])).push([ts[j]!=null?ts[j]:0,seg,performance.now()])}else scrSeg(seg,false)}}
function scrSeg(q,fx){_sa.set(q[0],q[1],q[2]);_sb.set(q[3],q[4],q[5]);_sn.set(q[6],q[7],q[8]);scrQuad(_sa,_sb,_sn,q[9]);
  if(fx&&_sb.distanceToSquared(camera.position)<200)emitSparks(_sb,_sn,1+(Math.random()*3|0))}
// draw a crewmate's queued strokes up to the moment we're showing them at (never more than 1.5 s late)
function scrPlay(p){const Q=p.scrQ;if(!Q||!Q.length)return;const now=performance.now(),rt=now-p.ib.off-p.ib.delay;let n=0;
  while(n<Q.length&&(Q[n][0]<=rt||now-Q[n][2]>1500||Q.length-n>400))scrSeg(Q[n++][1],true);if(n)Q.splice(0,n)}
function scrSendAll(q,to,ts){for(let i=0;i<q.length;i+=1200){const o={k:'s',r:NET.round,q:q.slice(i,i+1200)};if(ts)o.ts=ts.slice(i/10,(i+1200)/10);netSend(o,true,to)}}
function netStartMsg(){return{k:'start',cfg:G.cfg,t:G.t,r:NET.round,c:NET.chest,ph:PAR.st==='fly'?PAR.to:PAR.h}}
// called from startGame()
function netOnStart(){if(!NET.on)return;const t0=performance.now();NET.rT0=t0;NET.peers.forEach(p=>{if(p.ch){p.ch.occT=0;p.ch.los=true;p.ch.cells=0}});NET.loading={min:t0+1500,until:t0+9000};$('netLoad').hidden=false;$('netLoadP').textContent=THEME.loading;NET.ready=false;$('lobby').hidden=true;NET.scrOut=[];NET.scrT=[];NET.scrAll=[];NET.peers.forEach(p=>p.scrQ=null);NET.mon=NET.ang=null;NET.wib=null;NET.wAt=0;NET.loaded=false;NET.over=false;NET.tgt=null;
  if(NET.host){NET.round++;NET.live=true;NET.chest={h:null,ld:0,mv:0};NET.peers.forEach(p=>p.dyingT=0);parReset(NET.id);netSend(netStartMsg(),true)}
  $('netEnd').textContent=''}
function netStartClient(m,from){NET.hostId=from;NET.round=m.r;audioOn();startGame(m.cfg,false);G.t=m.t;NET.wT=m.t;NET.wAt=performance.now();
  parReset(m.ph||from);$('seed').value=m.cfg.seed;if(m.c&&(m.c.mv||m.c.h||m.c.ld))chestApply(m.c);else NET.chest=m.c||{h:null,ld:0,mv:0};
  pause();say('Your crew is going in. Click to join them.')}
// the host went back to the lobby mid-dive: nobody is left to run the monsters and the tide, so the dive ends for everyone
function netDiveOver(){if(NET.loaded||NET.over)return;NET.over=true;NET.loading=null;$('netLoad').hidden=true;NET.kp=null;
  if(G.phase==='play'||G.phase==='paused'){$('pause').hidden=true;endGame(false,THEME.hostEnded)}else if(G.phase==='end')netOnEnd(false)}
function netOnEnd(won){if(!NET.on)return;
  if(NET.host){if(won)NET.live=false;
    // the round goes on for the others: free the monsters from the host's own death
    if(MON.state==='grab'&&!MON.rg)toStalk();if(MON.state==='drown'){setState('sit');MON.sitT=SITC.sitTime}if(ANG.state==='chomp'&&!ANG.rc){ANG.state='patrol';angPickPatrol()}}
  $('netEnd').textContent=won?'':NET.over?'The host went back to the lobby, so the dive is over for everyone. Meet them there for the next one.':NET.host?'Your crew is still down there. You can listen in, or start a new dive. Going back to the lobby ends this dive for everyone.':'Your crew is still down there. You can listen in until the host starts the next dive.'}
function netKilled(kind){if(G.phase==='paused'){G.phase='play';$('pause').hidden=true}if(G.phase!=='play'||GRAB.on||DEATH.on)return;
  if(kind==='grab')startGrab();else if(kind==='drown')startDrown();else startChomp()}
function playerMsg(){const a=G.phase==='play'||G.phase==='paused'?1:0;
  const aim=G.phase==='play'&&MB.r&&!CHEST.held;
  return{k:'p',q:(NET.pq=(NET.pq||0)+1),ts:Math.round(performance.now()),r:NET.round,a,aw:aim?[r3(HS.aimW.x),r3(HS.aimW.y),r3(HS.aimW.z)]:0,sk:Math.round(SCR.stone*100)/100,lk:LOOK,rd:NET.ready?1:0,vc:NET.vc?1:0,nm:NET.noMic?1:0,x:r3(P.x),z:r3(P.z),y:r3(camY),yaw:r3(G.yaw),p:r3(G.pitch),m:G.mode,c:G.crouchOn?1:0,s:r3(G.spdNow||0),l:r3(HS.raise),n:r3(G.noise||0),vx:r3(G.velX||0),vz:r3(G.velZ||0),sn:r3(G.sn||0),u:camY<G.level-.02?1:0,vd:Math.round(VO.db),pl:REC.on&&!REC.ghost?1:0}}
function worldMsg(){const m=MON.ready?{v:MON.obj.visible?1:0,x:r3(MON.x),z:r3(MON.z),y:r3(MON.y||0),yaw:r3(MON.yaw),st:MON.state,sp:r3(MON.spd),af:r3(MON.af||0),rf:r3(MON.rf||0),sk:r3(MON.sitK||0),lk:r3(MON.look||0),gt:r3(MON.grabT||0)}:null;
  return{k:'w',ts:Math.round(performance.now()),t:r3(G.t),r:NET.round,m,a:{on:ANG.on?1:0,x:r3(ANG.x),z:r3(ANG.z),yaw:r3(ANG.yaw),st:ANG.state,red:r3(ANG.red),cT:r3(ANG.cT||0),sp:r3(ANG.spd||0),hd:r3(ANG.heard||0),hr:r3(ANG.hearR||0)}}}
function netTick(dt){
  if(G.phase==='play')G.sn=surfaceNoise(dt);
  voUpdate(dt);parTick(dt);netLoadTick();netHitCheck();
  // the tide clock follows the host's
  if(!NET.host&&NET.wAt&&(G.phase==='play'||G.phase==='paused')&&!DEATH.on&&!GRAB.on){const tgt=NET.wT+(performance.now()-NET.wAt)/1000,e=tgt-G.t;if(Math.abs(e)>1.5)G.t=tgt;else G.t+=e*Math.min(1,dt*2)}
  NET.sT-=dt;if(NET.sT<=0){NET.sT=1/NETC.sendHz;netSend(playerMsg(),false)}
  NET.scT=(NET.scT||0)-dt;if(NET.scT<=0&&NET.scrOut.length){NET.scT=1/NETC.sendHz;const q=NET.scrOut,ts=NET.scrT;NET.scrOut=[];NET.scrT=[];if(NET.host)for(const v of q)NET.scrAll.push(v);scrSendAll(q,null,ts)}
  if(NET.host&&NET.live){NET.wTk-=dt;if(NET.wTk<=0){NET.wTk=1/NETC.worldHz;netSend(worldMsg(),false)}}
  {const nw=performance.now();if(nw-VDBG.t>=1000){VDBG.t=nw;if(VDBG.on||NET.on||(NET.rT0&&performance.now()-NET.rT0<20000))vdbgSample()}}
  NET.hT-=dt;if(NET.hT<=0){NET.hT=.4;netHud();parHud();const now=performance.now();for(const p of[...NET.peers.values()])if(NET.local&&now-p.seen>NETC.timeout*1000&&p.id!==NET.hostId)netGone(p.id)}
  netAudio(dt)}
// a crewmate: the host says its monster is touching us. Say yes once it reaches us here, where we draw it.
function netHitCheck(){const o=NET.kp;if(!o||NET.host)return;const now=performance.now();if(now-o.at>400||G.phase!=='play'||GRAB.on||DEATH.on){NET.kp=null;return}
  const sl=KILLC.slack;let hit=false;
  if(o.kind==='grab')hit=MON.obj.visible&&Math.hypot(P.x-MON.x,P.z-MON.z)<MC.grab+sl;
  else if(o.kind==='drown')hit=MON.obj.visible&&Math.hypot(P.x-MON.x,P.z-MON.z)<SITC.reach+sl;
  else if(o.kind==='chomp'&&ANG.on){const S=ANGC.S,hx=ANG.x+Math.sin(ANG.yaw)*.85*S,hz=ANG.z+Math.cos(ANG.yaw)*.85*S;hit=Math.hypot(P.x-hx,P.z-hz)<.8+sl||Math.hypot(P.x-ANG.x,P.z-ANG.z)<.95+sl}
  if(hit&&now-o.sent>120){o.sent=now;netSend({k:'hit',kind:o.kind},true,[NET.hostId])}}
// the loading screen at the start of a dive: the world waits until every crewmate has built the cave and checked in (or 9 s pass)
function netLoadTick(){const L=NET.loading;if(!L)return;const now=performance.now();let n=1,ok=1;
  for(const p of NET.peers.values()){if(now-p.seen>NETC.timeout*1000)continue;n++;if(p.st&&p.st.r===NET.round)ok++}   // someone already lost in this dive counts too
  if(NET.host||NET.round)$('netLoadP').textContent=THEME.loading+' '+ok+' of '+n+' '+THEME.whoN+' ready';
  if((now>L.min&&ok>=n)||now>L.until){NET.loading=null;$('netLoad').hidden=true}}
// the host keeps the cave alive while it is paused or dead
function hostWorld(dt){G.t+=dt;const lv=G.t<G.grace?-.06:Math.min(CEIL+.3,-.06+(G.t-G.grace)*G.rate);G.level=lv;
  if(!ANG.spawned&&lv>=WAIST)spawnAngler();if(GRAB.on||DEATH.on)return;updateMonster(dt);updateAngler(dt)}

// ---------- the host's monsters chase whoever is closest ----------
// The AI was written against the local player (P, camY, G.noise ...). For a crewmate, swap their reported state in, run the AI, swap back.
function netPick(x,z){let best=null,bd=1e9;
  if(G.phase==='play'&&!GRAB.on&&!DEATH.on){best='me';bd=Math.hypot(P.x-x,P.z-z)}
  for(const p of NET.peers.values()){if(!peerOn(p)||(p.dyingT&&T-p.dyingT<8))continue;const d=Math.hypot(p.st.x-x,p.st.z-z);if(d<bd){bd=d;best=p}}
  return best==='me'?null:best||NET.none}
const _sv={};
function netSwapIn(p){if(!p)return false;const s=p.st;
  Object.assign(_sv,{x:P.x,z:P.z,y:camY,n:G.noise,c:G.crouchOn,vx:G.velX,vz:G.velZ,l:HS.raise,m:G.mode,s:G.spdNow,ex:EYEV.x,ey:EYEV.y,ez:EYEV.z});
  P.x=s.x;P.z=s.z;netLead(p);camY=s.y;G.noise=s.n||0;G.crouchOn=!!s.c;G.velX=s.vx||0;G.velZ=s.vz||0;HS.raise=s.l||0;G.mode=s.m||'stand';G.spdNow=s.s||0;EYEV.set(s.x,s.y,s.z);NET.tgt=p;return true}
// their last packet is a little old by the time the monsters think: move them on by their speed to where they likely are now
// (packet age plus a guessed 50 ms trip, at most a quarter second), unless that would put them in rock
function netLead(p){const s=p.st,t=Math.min(.25,(performance.now()-p.seen)/1000+.05),x=s.x+(s.vx||0)*t,z=s.z+(s.vz||0)*t;if(clearance(x,z,.25)>=0){P.x=x;P.z=z}}
function netSwapOut(){const v=_sv;P.x=v.x;P.z=v.z;camY=v.y;G.noise=v.n;G.crouchOn=v.c;G.velX=v.vx;G.velZ=v.vz;HS.raise=v.l;G.mode=v.m;G.spdNow=v.s;EYEV.set(v.ex,v.ey,v.ez);NET.tgt=null}
function netLookDir(v){const p=NET.tgt;if(p){const s=p.st,cp=Math.cos(s.p||0);return v.set(-Math.sin(s.yaw||0)*cp,Math.sin(s.p||0),-Math.cos(s.yaw||0)*cp)}return camera.getWorldDirection(v)}
// true if the kill went to a crewmate (or to nobody), so the local one must not run
// Fair hits: the host's monster only *offers* a kill on a crewmate ('kp', resent while it's touching them). Their own game says yes
// ('hit') once the monster reaches them on their screen, which draws it a moment in the past, so they are never caught by a monster
// that still looks a stride away. The host then plays the kill for everyone. If their screen never agrees (a frozen tab, a dropped
// line) the host's word stands after KILLC.backstop seconds of touching.
const KILLC={backstop:.8,slack:.3,hold:.3};
// backstop: seconds of touching before the host decides alone. slack: extra reach (m) allowed on the victim's screen.
// hold: an offer lapses this long (s) after the host's monster stops touching them.
function netKill(kind){const p=NET.tgt;if(!p)return false;if(p===NET.none)return true;
  const o=p.kp;if(!o||o.kind!==kind||T-o.last>KILLC.hold){p.kp={kind,t0:T,last:T,sent:-1,ok:false}}else o.last=T;const k=p.kp;
  if(!k.ok&&T-k.t0<KILLC.backstop){if(T-k.sent>.1){k.sent=T;netSend({k:'kp',kind},false,[p.id])}return true}
  p.kp=null;p.dyingT=T;netSend({k:'kill',kind},true,[p.id]);
  if(kind==='grab'){setState('grab');MON.rg=true;MON.spd=0;MON.grabT=0;MON.yaw=MON.want=Math.atan2(P.x-MON.x,P.z-MON.z);monPlay('Idle',.15)}
  else if(kind==='chomp'){ANG.state='chomp';ANG.cT=0;ANG.red=1;ANG.rc=true;ANG.yaw=Math.atan2(P.x-ANG.x,P.z-ANG.z)}
  return true}
// the Lamplighter's grab of a crewmate, as everyone else sees it
function rgUpdate(dt){MON.grabT+=dt;if(!GRAB.on)GRAB.t=MON.grabT;MON.spd=0;MON.rf=Math.max(0,MON.rf-dt*5);MON.af=Math.max(0,MON.af-dt*6);
  monMix(dt);monPose(dt);placeMonster();if(MON.grabT>=GT.end){MON.rg=false;toStalk();MON.sus=0}}
// a client draws the host's Lamplighter and angler
function monFromNet(dt){const ib=NET.wib;if(!NET.mon||!ib||!ib.buf.length){if(MON.obj.visible)monVisual(dt);return}ibStep(ib,dt);
  const A=ib.a.m||ib.b.m,Bm=ib.b.m||A,s=(ib.f<1?A:Bm);if(!s){if(MON.obj.visible)monVisual(dt);return}MON.obj.visible=!!s.v;if(!s.v)return;
  const f=Math.hypot(Bm.x-A.x,Bm.z-A.z)>SMOOTH.snap||!A.v?(ib.f<.5?0:1):ib.f;
  MON.x=lerpS(A.x,Bm.x,f);MON.z=lerpS(A.z,Bm.z,f);MON.y=lerpS(A.y||0,Bm.y||0,f);MON.yaw=lerpA(A.yaw,Bm.yaw,f);MON.dist=Math.hypot(P.x-MON.x,P.z-MON.z);
  if(s.st==='alert'&&MON.state!=='alert')roar(MON.dist);
  if(MON.state!==s.st){MON.state=s.st;MON.stT=0}const g=Math.min(f,1);MON.spd=lerpS(A.sp,Bm.sp,g);MON.af=lerpS(A.af,Bm.af,g);MON.rf=lerpS(A.rf,Bm.rf,g);MON.sitK=lerpS(A.sk,Bm.sk,g);MON.look=lerpS(A.lk,Bm.lk,g);if(s.st==='grab'&&!GRAB.on)GRAB.t=s.gt;
  monVisual(dt)}
function angFromNet(dt){const ib=NET.wib,s0=NET.ang;if(!s0||!s0.on||!ib||!ib.buf.length){if(ANG.on)angHide();return}ibStep(ib,dt);
  const A=ib.a.a&&ib.a.a.on?ib.a.a:s0,Ba=ib.b.a&&ib.b.a.on?ib.b.a:A,s=ib.f<1?A:Ba;
  if(!ANG.on){ANG.on=ANG.spawned=true;ANG.o.visible=true;ANG.x=s.x;ANG.z=s.z;ANG.yaw=s.yaw;ANG.state=s.st;
    if(!G.flags.ang&&G.phase==='play'){G.flags.ang=1;say('Something heavy turns over in the water, far off. A small yellow light moves just above the surface.')}}
  const f=Math.hypot(Ba.x-A.x,Ba.z-A.z)>SMOOTH.snap?(ib.f<.5?0:1):ib.f,g=Math.min(f,1);
  ANG.x=lerpS(A.x,Ba.x,f);ANG.z=lerpS(A.z,Ba.z,f);ANG.yaw=lerpA(A.yaw,Ba.yaw,f);
  if(s.st==='charge'&&ANG.state!=='charge')growl(1);
  ANG.state=s.st;ANG.red=lerpS(A.red,Ba.red,g);ANG.cT=s.cT;ANG.spd=lerpS(A.sp,Ba.sp,g);ANG.heard=s.hd;ANG.hearR=s.hr;ANG.hearD=Math.hypot(P.x-ANG.x,P.z-ANG.z);
  ANG.y=Math.max(.62,G.level-.55)+Math.sin(T*.9)*.03;anglerPose(dt)}

// ---------- the chest belongs to the host ----------
function netChestReq(q){if(NET.host)hostChest(q,NET.id);else netSend({k:'creq',q},true)}
function hostChest(q,from){if(!NET.live)return;const c=NET.chest;
  if(q.k==='pick'){if(c.h||c.ld)return;c.h=from;c.mv=1}
  else if(q.k==='drop'){if(c.h!==from)return;c.h=null;c.x=q.x;c.z=q.z;c.y=q.y;c.yaw=q.yaw}
  else if(q.k==='load'){if(c.h!==from)return;c.ld=1;c.h=null;NET.live=false;netSend(worldMsg(),true)}
  else return;
  netSend({k:'chest',c},true);chestApply(c)}
function chestApply(c){NET.chest=c;const C=CHEST;
  if(c.ld){if(NET.loaded)return;NET.loaded=true;const mine=C.held;C.held=false;chestLoad();if(!mine)say('Your crew heaves the chest into the boat. You\'re rowing out.');
    if(G.phase==='end'){$('endTitle').textContent='Your crew made it out with the treasure';$('netEnd').textContent=''}return}
  if(c.h===NET.id){if(!C.held)chestPick();return}
  C.held=false;if(C.o.parent!==scene)scene.add(C.o);
  if(c.h){C.x=C.z=1e9;C.y=C.vy=0;C.lid.rotation.x=0;C.o.scale.setScalar(.85);return}   // a crewmate carries it: drawn at their body
  if(c.x!=null&&(Math.abs(C.x-c.x)>.01||Math.abs(C.z-c.z)>.01)){chestPlace(c.x,c.z,c.yaw);C.y=c.y;C.vy=c.y>0?-.01:0;C.o.position.y=c.y;C.lid.rotation.x=0}}
function netChestKey(){const C=CHEST;if(C.held){const [bx,bz]=boatPos();if(Math.hypot(P.x-bx,P.z-bz)<2.4){netChestReq({k:'load'});return}chestDrop(true);return}
  if(chestNear())netChestReq({k:'pick'})}

