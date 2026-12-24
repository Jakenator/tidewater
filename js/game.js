// Game state (G, P, NET), starting, pausing, and keyboard and mouse input.
const G={phase:'menu',cfg:{N:9,cx:1,seed:''},t:0,level:-.06,yaw:0,pitch:0,str:1,br:1,exhausted:false,mode:'stand',bobT:0,flags:{},dripT:2,msgT:0,trail:[],lastTrail:[0,0],visited:new Set()};
G.view='fp';G.spdNow=0;G.crouchOn=false;G.cAmt=0;G.velX=0;G.velZ=0;G.noise=0;G.debug=false;
const P={x:0,z:0};let camY=EYE,T=0,keys={},locked=false,noLock=false;
const MB={l:false,r:false};
const NET={scrOut:[],scrT:[],scrAll:[],wib:null,on:false,host:false,id:'',name:'',code:'',round:0,peers:new Map(),tgt:null,live:false,muted:false,talk:false,mon:null,ang:null,chest:{h:null,ld:0,mv:0},hostId:''};

function say(s){const m=$('msg');m.textContent=s;m.style.opacity=1;G.msgT=5}

function startGame(cfg,lockNow){
  G.cfg={N:cfg.N,cx:cfg.cx,shape:cfg.shape??1,form:cfg.form??1,seed:cfg.seed};
  const maze=mazeFor(cfg);buildWorld(maze,hashStr(cfg.seed),cfg.shape??1);
  P.x=START.x;P.z=START.z;G.yaw=START.yaw;G.pitch=0;camY=EYE;
  Object.assign(G,{t:0,level:-.06,str:1,br:1,exhausted:false,mode:'stand',bobT:0,flags:{},dripT:2});
  const ft=floodTimes(maze.cells,cfg.cx,maze.pathLen);G.grace=ft.grace;G.rate=(WAIST+.06)/ft.tw;
  {const tl=[0,.35,1.12,1.3,1.8][cfg.test||0];if(tl)G.t=G.grace+(tl+.06)/G.rate}G.swim=false;G.stillT=0;
  G.crouch=false;SCR.stone=1;GRAB.on=false;GRAB.show=false;GRAB.t=0;G.flash=0;G.shake=0;G.chaseK=0;G.trail=[P.x,P.z];G.lastTrail=[P.x,P.z];G.visited=new Set();MB.l=MB.r=false;HS.pyaw=G.yaw;HS.ppitch=G.pitch;DEATH.on=false;angHide();spawnMonster();spawnRats();
  $('menu').hidden=true;$('lobby').hidden=true;$('crew').hidden=true;$('end').hidden=true;$('pause').hidden=true;$('hud').hidden=false;$('hint').style.opacity=1;$('hint').textContent='Left click: lantern · right click: ready the stone, then left click to scratch · E: pick up or put down'+(NET.on?' · hold Tab: talk to the parrot':'');
  G.phase='play';say('Somewhere inside, a shaft of light falls on the captain\'s chest. Bring it back to the boat. Scratch the rock so you know where you\'ve been.');
  netOnStart();
  if(lockNow)lock();
}

function lockFailed(){if(document.pointerLockElement)return;if(G.phase==='play')pause();$('lockNote').hidden=false}
function lock(){if(noLock){resume();return}try{const p=canvas.requestPointerLock();if(p&&p.catch)p.catch(lockFailed)}catch(e){lockFailed()}}
function resume(){if(G.phase==='play'||G.phase==='paused'){G.phase='play';$('pause').hidden=true;last=performance.now()}}
function pause(){if(G.phase!=='play')return;G.phase='paused';volPanel();MB.l=MB.r=false;$('cur').hidden=true;$('pause').hidden=false;sound(0,400);scratchSound(0)}
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===canvas;if(locked){$('lockNote').hidden=true;resume()}else if(G.phase==='play'&&!noLock)pause()});
document.addEventListener('pointerlockerror',lockFailed);
addEventListener('blur',()=>{keys={};MB.l=MB.r=false;pause()});

// the keys that belong to this game only (Blackout Site swaps in its own)
let gameKeys=function(e){
  if(e.code==='KeyE')chestKey();
  if(G.debug&&e.code==='KeyT'){if(CHEST.held)chestDrop(true);chestPlace(P.x-Math.sin(G.yaw)*.9,P.z-Math.cos(G.yaw)*.9,G.yaw);say('Debug: the chest is in front of you.')}
  if(G.debug&&e.code==='KeyM')summonMonster();
  if(G.debug&&e.code==='KeyF'){spawnAngler(2);say('Debug: the angler is two rooms away.')}
  if(G.debug&&e.code==='KeyH'){MON.harmless=!MON.harmless;say(MON.harmless?'Debug: the Lamplighter can\'t hurt you.':'Debug: the Lamplighter is dangerous again.')}
};
addEventListener('keydown',e=>{
  // take over Space, Tab and Ctrl combos only in a dive (and Tab for a lost diver talking to the parrot): menus and text boxes need them
  if(G.phase==='play'?e.code==='Space'||e.code==='Tab'||e.ctrlKey:e.code==='Tab'&&lostNow())e.preventDefault();
  // the voice checks work in the lobby too
  if(e.code==='F8'&&!e.repeat){e.preventDefault();VDBG.on=!VDBG.on;vdbgDraw()}
  if(e.code==='F9'&&!e.repeat){e.preventDefault();LQ.on=!LQ.on;lqDraw(LQ.rows)}
  if(G.phase!=='play')return;
  keys[e.code]=true;
  if(e.code==='Escape'&&noLock)pause();
  // C: a tap toggles crouch, a long hold crouches until it's let go. Ctrl is no longer a crouch key: Ctrl+W (walking) closes the tab in Chrome and the page can't stop it.
  if(e.code==='KeyC'&&!e.repeat&&G.mode==='stand'){G.cDown=performance.now();G.cWas=G.crouch;G.crouch=true}
  if(e.code==='Space'&&!e.repeat)G.swimReq=true;
  if(e.code==='KeyV'&&!e.repeat)G.view=G.view==='fp'?'tp':'fp';
  if(e.code==='KeyN'&&!e.repeat&&NET.on)netMute();
  if(!e.repeat)gameKeys(e);
  if(e.code==='Backquote'&&!e.repeat){G.debug=!G.debug;$('dbgChk').checked=G.debug}
});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='KeyC'&&G.cDown){const held=performance.now()-G.cDown>300;G.cDown=0;if(G.mode==='stand')G.crouch=held?false:!G.cWas}});
// a stray Ctrl+W or Ctrl+R mid-dive asks before the tab goes (and, for a host, before the crew ends)
addEventListener('beforeunload',e=>{if(NET.on||G.phase==='play'||G.phase==='paused'){e.preventDefault();e.returnValue=''}});
// browsers only let sound start from a click or key press: every press re-checks that crew voices and our own sound are actually playing
function audioKick(){if(AC&&AC.state!=='running')AC.resume().catch(()=>{});const R=NET.room;if(R&&!R.canPlaybackAudio)R.startAudio().catch(()=>{});
  for(const p of NET.peers.values())for(const el of p.els||[])if(el.paused)el.play().catch(()=>{})}
addEventListener('pointerdown',audioKick,true);addEventListener('keydown',audioKick,true);
addEventListener('mousemove',e=>{
  if(G.phase!=='play'||(!locked&&!noLock)||GRAB.on||DEATH.on)return;
  const mx=e.movementX||0,my=e.movementY||0;
  if(MB.r){SCR.cx=clamp(SCR.cx+mx*2/innerWidth,-.92,.92);SCR.cy=clamp(SCR.cy-my*2/innerHeight,-.92,.92);return}
  G.yaw-=mx*.0022;G.pitch=clamp(G.pitch-my*.0022,-1.45,1.45);
});
addEventListener('contextmenu',e=>{if(G.phase==='play'||G.phase==='paused')e.preventDefault()});
canvas.addEventListener('mousedown',e=>{
  if(G.phase==='paused'){lock();return}
  if(G.phase!=='play')return;
  if(!locked&&!noLock){lock();return}
  if(GRAB.on||DEATH.on)return;
  if(e.button===0){MB.l=true;SCR.last=null}
  if(e.button===2&&CHEST.held){say('Your hands are full. Put the chest down (E) to scratch.');return}
  if(e.button===2){MB.r=true;SCR.cx=.08;SCR.cy=-.06;SCR.last=null}
});
addEventListener('mouseup',e=>{if(e.button===0){MB.l=false;SCR.last=null}if(e.button===2){MB.r=false;SCR.last=null}});

