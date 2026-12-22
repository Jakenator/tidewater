// Menu screens, the crew lobby and the pirate colours.
// ---------- menus: main, solo, host, join, controls; the crew lobby; the pirate's colours ----------
function saveNet(o){const s=Object.assign(netSaved(),o);try{localStorage.setItem('tidewater-net',JSON.stringify(s))}catch(e){}}
function myName(){const el=[...document.querySelectorAll('.nameIn')].find(e=>e.offsetParent)||$('hName');return(el.value.trim().replace(/[^\w\- ]/g,'').slice(0,20))||'Diver'}
document.querySelectorAll('.nameIn').forEach(el=>el.addEventListener('input',()=>{document.querySelectorAll('.nameIn').forEach(o=>{if(o!==el)o.value=el.value});saveNet({name:el.value.trim()})}));
function showScr(id){if(G.phase!=='menu'&&G.phase!=='lobby')return;G.phase='menu';$('lobby').hidden=true;$('menu').hidden=false;
  document.querySelectorAll('#menu .scr').forEach(e=>e.hidden=e.id!==id);const sl=$(id).querySelector('.slot');if(sl)sl.append($('caveBox'));
  if(id==='sHost'&&!$('hCode').textContent)$('hCode').textContent=newSeed();
  const f=$(id).querySelector('input.nameIn:not([value=""]),.go,.mbtn');if(f&&id!=='sMain')setTimeout(()=>f.focus&&f.focus(),0)}
document.querySelectorAll('#menu [data-go]').forEach(b=>b.addEventListener('click',()=>{$('mainNote').textContent='';showScr(b.dataset.go)}));
document.querySelectorAll('#menu .back').forEach(b=>b.addEventListener('click',()=>{if(NET.on)showLobby();else showScr('sMain')}));
addEventListener('keydown',e=>{if(e.code==='Escape'&&G.phase==='menu'&&$('gen').hidden&&$('sMain').hidden){if(NET.on)showLobby();else showScr('sMain')}});
async function copyText(t,btn){try{await navigator.clipboard.writeText(t);const o=btn.dataset.label||(btn.dataset.label=btn.textContent);btn.textContent='Copied';clearTimeout(btn._t);btn._t=setTimeout(()=>btn.textContent=o,1400)}catch(e){prompt('Copy the crew code:',t)}}
$('hCopy').addEventListener('click',()=>copyText($('hCode').textContent,$('hCopy')));
$('hNew').addEventListener('click',()=>{$('hCode').textContent=newSeed()});
$('lCopy').addEventListener('click',()=>copyText(NET.code,$('lCopy')));
$('jPaste').addEventListener('click',async()=>{try{const t=(await navigator.clipboard.readText()).trim();if(t){$('jCode').value=t.slice(0,24);$('jStatus').textContent=''}}catch(e){$('jStatus').textContent='Your browser didn\'t allow pasting. Click the box and press Ctrl+V (Cmd+V on a Mac).';$('jCode').focus()}});
$('hOpen').addEventListener('click',()=>{if(NET.on){NET.cave=caveDesc();netSend({k:'host',cave:NET.cave},true);showLobby()}else connConnect(true)});
$('jGo').addEventListener('click',()=>connConnect(false));
$('jCode').addEventListener('keydown',e=>{if(e.key==='Enter')connConnect(false)});
$('lLeave').addEventListener('click',()=>netLeave());
$('lCustom').addEventListener('click',openCrew);
$('lCaveBtn').addEventListener('click',()=>{G.phase='menu';showScr('sHost')});
$('lReady').addEventListener('click',()=>{NET.ready=!NET.ready;NET.sT=0;lobbyUI()});
$('lStart').addEventListener('click',()=>{if(!NET.host||!lobbyAllReady())return;audioOn();startGame(readCfg(),true)});
function caveDesc(){const c=readCfg();return['Small','Medium','Large','Huge'][[6,9,12,15].indexOf(c.N)]+' cave · '+['calm','twisting','labyrinth'][c.cx]+' · '+(c.form?'wild':'square')+' · '+(c.shape?'natural':'carved')+' tunnels · seed '+c.seed}
function showLobby(){G.phase='lobby';$('menu').hidden=true;$('crew').hidden=true;$('end').hidden=true;$('pause').hidden=true;$('hud').hidden=true;$('lobby').hidden=false;
  if(document.pointerLockElement)document.exitPointerLock();sound(0,400);NET.stEl=$('lStatus');netUI();lobbyUI()}
function lobbyRoster(){const now=performance.now(),r=[{id:'me',name:NET.name,lk:LOOK,rd:NET.ready,host:NET.host,me:true}];
  for(const p of NET.peers.values()){const s=p.st,inRoom=NET.room&&NET.room.remoteParticipants.has(p.id);if(!(s&&now-p.seen<NETC.timeout*1000)&&!(!s&&inRoom))continue;
    // Loading: they haven't finished joining, or their voice hasn't reached you yet. After 15 s of no voice, say so instead
    const noVoice=!!s&&s.vc!==0&&!s.nm&&!p.track&&!NET.local,ld=!s||s.vc===0||(noVoice&&now-p.t0<15000);
    r.push({id:p.id,name:p.name,lk:s&&s.lk||0,rd:!ld&&!!(s&&s.rd),ld,nv:noVoice&&!ld,host:p.id===NET.hostId,inGame:!!s&&!!s.a&&s.r===NET.round&&NET.live})}
  return r}
function lobbyTag(x){return x.inGame?'in the cave':x.ld?'Loading':(x.rd?'Ready':'Not ready')+(x.nv?' · no voice':'')}
function lobbyAllReady(){return lobbyRoster().every(x=>x.rd)}
function lobbyUI(){if(G.phase!=='lobby')return;const R=lobbyRoster(),ul=$('lList');$('lCode').textContent=NET.code;$('lCave').textContent=NET.cave||'';
  const ids=R.map(x=>x.id).join(',');if(ul.dataset.ids!==ids){ul.dataset.ids=ids;ul.textContent='';
    for(const x of R){const li=document.createElement('li'),nm=document.createElement('span'),rd=document.createElement('span');nm.className='nm';li.append(document.createElement('i'),nm);if(!x.me)li.append(volInput(x.id));li.append(rd);ul.append(li)}}
  R.forEach((x,k)=>{const li=ul.children[k],sw=li.firstChild,nm=li.children[1],rd=li.lastChild;
    sw.style.background='#'+LOOKS[x.lk].coat.toString(16).padStart(6,'0');nm.textContent=x.name+(x.me?' (you)':'')+(x.host?' · host':'');rd.className='rd'+(x.rd?' on':'');rd.textContent=lobbyTag(x)});
  $('lReady').setAttribute('aria-pressed',String(!!NET.ready));$('lReady').textContent=NET.ready?'Ready ✓':'Ready';
  const all=R.every(x=>x.rd),hostName=(R.find(x=>x.host)||{}).name;$('lStart').disabled=!all;
  $('lStatus').textContent=NET.host?(R.length<2?'Waiting for your crew. Send them the code.':all?'Everyone is ready. Start when you like.':'Start opens up once everyone is ready.'):(NET.live?'The dive has already started; you\'ll be pulled in.':'Waiting for '+(hostName||'the host')+' to start the dive.')}
// the lobby scene: everyone's pirate in a row, lanterns up when ready
const LOB={g:new THREE.Group(),bodies:new Map(),uiT:0};vScene.add(LOB.g);
function updateLobby(dt){V.t+=dt;const R=lobbyRoster(),n=R.length,keep=new Set(R.map(x=>x.id));
  for(const [id,b] of LOB.bodies)if(!keep.has(id)){LOB.g.remove(b.p.root);disposeTree(b.p.root);b.tag.remove();LOB.bodies.delete(id)}
  R.forEach((x,i)=>{let b=LOB.bodies.get(x.id);if(!b){const p=makePirate();p.setFP(false);const tag=document.createElement('div');tag.className='ltag';tag.append(document.createElement('b'),document.createElement('span'));$('lTags').append(tag);LOB.g.add(p.root);b={p,tag,key:'',ph:Math.random()*6};LOB.bodies.set(x.id,b)}
    const key=[x.name,x.rd,x.lk,x.host,x.inGame,x.ld,x.nv].join('|');if(b.key!==key){b.key=key;b.p.look(x.lk);b.tag.firstChild.textContent=x.name;b.tag.lastChild.textContent=lobbyTag(x);b.tag.lastChild.className=x.rd?'on':''}
    const px=(i-(n-1)/2)*1.2;b.p.root.position.set(px,0,0);b.p.root.rotation.set(0,Math.sin(V.t*.35+b.ph)*.3,0);
    b.p.update(dt,{speed:0,crouch:0,swim:0,lantern:x.rd?1:0,aimW:null,pitch:0,t:V.t+b.ph});b.at=px});
  VP.root.visible=false;LOB.g.visible=true;vWater.visible=false;vFloor.visible=true;const span=Math.max(1,n)*1.2;vFloor.scale.set(Math.max(1,(span+1)/3.6),1,1);
  vLamp.intensity=1.1;vLamp.position.set(0,2.4,1.8);const off=innerWidth>760?span*.38+.7:0,d=Math.max(4.2,span*1.6+1.5);
  vCam.position.set(-off,1.5,d);vCam.lookAt(-off,1.1,0);
  lobParrot(dt,R);
  LOB.uiT-=dt;if(LOB.uiT<=0){LOB.uiT=.3;lobbyUI()}
  vCam.updateMatrixWorld(true);for(const b of LOB.bodies.values()){_lv.set(b.at,2.2,0).project(vCam);b.tag.style.left=((_lv.x+1)/2*innerWidth).toFixed(1)+'px';b.tag.style.top=((1-_lv.y)/2*innerHeight).toFixed(1)+'px'}
  // the lobby is drawn at full resolution (no pixelation pass) with lighter fog, so everyone reads clearly
  const fd=vScene.fog.density;vScene.fog.density=.03;renderer.setRenderTarget(null);renderer.render(vScene,vCam);vScene.fog.density=fd}
const _lv=new THREE.Vector3();
// the parrot waits on the host's shoulder in the lobby
function lobParrot(dt,R){if(!LOB.par){LOB.par=makeParrot();vScene.add(LOB.par.root);LOB.tilt=0;LOB.tT=0}const o=LOB.par,h=R.find(x=>x.host),b=h&&LOB.bodies.get(h.id);o.root.visible=!!b;if(!b)return;
  b.p.root.updateMatrixWorld(true);b.p.chest.localToWorld(o.root.position.set(-.19,.31,-.01));o.root.rotation.set(0,b.p.root.rotation.y,0);
  LOB.tT-=dt;if(LOB.tT<=0){LOB.tT=.5+Math.random()*2;LOB.tilt=(Math.random()-.5)*1.1}o.head.position.set(0,.215,.02);o.head.rotation.set(0,LOB.tilt*.6,LOB.tilt*.4,'YXZ');
  o.nk.scale.set(1,.05,1);o.nk.position.y=.025;o.tail.rotation.x=Math.sin(V.t*1.3)*.05;for(const W of o.wings)W.w.rotation.z=.04*W.s}
// customize: name and garb colour
function openCrew(){G.phase='crew';$('menu').hidden=true;$('lobby').hidden=true;$('crew').hidden=false;VP.look(LOOK);crewSw()}
function crewSw(){const box=$('cSw');if(!box.children.length)LOOKS.forEach((L,i)=>{const b=document.createElement('button');b.style.background='linear-gradient(135deg,#'+L.coat.toString(16).padStart(6,'0')+' 62%,#'+L.sash.toString(16).padStart(6,'0')+' 62%)';b.title=L.n;b.setAttribute('aria-label',L.n);
    b.addEventListener('click',()=>{LOOK=i;saveNet({look:i});VP.look(i);ME.look(i);crewSw()});box.append(b)});
  [...box.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===LOOK)));$('cLookName').textContent='· '+LOOKS[LOOK].n}
{const s=netSaved();
  NET.vol=s.vol||{};SELF.on=s.echo===true;   // off until they tick it: on speakers it can leak back into the mic
  $('echoChk').addEventListener('change',e=>{SELF.on=e.target.checked;saveNet({echo:SELF.on})});document.querySelectorAll('.nameIn').forEach(el=>el.value=s.name||'');$('jCode').value=_nq.get('crew')||'';if(_nq.get('crew'))setTimeout(()=>showScr('sJoin'),0)}

