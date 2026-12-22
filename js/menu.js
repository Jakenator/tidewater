// Cave settings and the main, pause and end screen buttons.
function readCfg(){const v=id=>+$(id).querySelector('[aria-pressed=true]').dataset.v;return{N:v('sizeSeg'),cx:v('cxSeg'),shape:v('shapeSeg'),form:v('formSeg'),test:v('testSeg'),seed:($('seed').value.trim()||'cove-1')}}
function menuPreview(){const cfg=readCfg();G.cfg=cfg;try{localStorage.setItem('tidewater-scratch-cfg',JSON.stringify(cfg))}catch(e){}
  const maze=mazeFor(cfg);buildWorld(maze,hashStr(cfg.seed),cfg.shape??1);P.x=MENUCAM.x;P.z=MENUCAM.z;camY=EYE;if(MON.ready)MON.obj.visible=false}
function setSeg(id,v){$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.v===v)))}
['sizeSeg','cxSeg'].forEach(id=>$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;setSeg(id,+b.dataset.v);menuPreview()}));
$('reroll').addEventListener('click',()=>{$('seed').value=newSeed();menuPreview()});
$('seed').addEventListener('change',menuPreview);
$('go').addEventListener('click',()=>{if(NET.on&&!NET.host)return;audioOn();startGame(readCfg(),true)});
$('preview').addEventListener('click',()=>{$('gen').hidden=false;drawGen()});
$('crewBtn').addEventListener('click',()=>openCrew());   // openCrew lives in lobby.js, which loads later
function crewBack(){$('crew').hidden=true;if(NET.on){showLobby();return}G.phase='menu';showScr('sMain')}
$('crewBack').addEventListener('click',crewBack);
addEventListener('keydown',e=>{if(e.code==='Escape'&&G.phase==='crew')crewBack()});
$('dbgChk').addEventListener('change',()=>{G.debug=$('dbgChk').checked});
$('testSeg').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setSeg('testSeg',+b.dataset.v)});
$('poseSeg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;V.pose=b.dataset.p;$('poseSeg').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});
$('genClose').addEventListener('click',()=>{$('gen').hidden=true});
addEventListener('keydown',e=>{if(e.code==='Escape'&&!$('gen').hidden){$('gen').hidden=true;e.stopImmediatePropagation()}});   // closes the preview only, not the menu under it
$('gSize').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;setSeg('sizeSeg',+b.dataset.v);genChange()});
$('gForm').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;setSeg('formSeg',+b.dataset.v);genChange()});
$('formSeg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;setSeg('formSeg',+b.dataset.v);menuPreview()});
$('gShape').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;setSeg('shapeSeg',+b.dataset.v);genChange()});
$('shapeSeg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;setSeg('shapeSeg',+b.dataset.v);menuPreview()});
$('gCx').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;setSeg('cxSeg',+b.dataset.v);genChange()});
document.querySelector('.thumbs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;setSeg('cxSeg',+b.dataset.v);genChange()});
$('gReroll').addEventListener('click',()=>{$('seed').value=newSeed();genChange()});
$('gSeed').addEventListener('change',()=>{$('seed').value=$('gSeed').value.trim()||newSeed();genChange()});
$('gRoute').addEventListener('change',drawGen);
$('genPlay').addEventListener('click',()=>{if(NET.on&&!NET.host)return;$('gen').hidden=true;audioOn();startGame(readCfg(),true)});
addEventListener('resize',()=>{if(!$('gen').hidden)drawGen()});
$('resume').addEventListener('click',e=>{e.stopPropagation();audioOn();lock()});
// a click on the pause screen steps back in, unless it's on (or a slider drag that began on) one of its controls
let pauseCtl=false;const isCtl=e=>!!e.target.closest('button,label,input,select');
$('pause').addEventListener('pointerdown',e=>{pauseCtl=isCtl(e)});
$('pause').addEventListener('click',e=>{if(pauseCtl||isCtl(e))return;lock()});
function toMenu(){if(NET.on&&NET.host&&NET.live)netSend({k:'end',r:NET.round},true);NET.live=false;G.phase='menu';$('lobby').hidden=true;GRAB.on=GRAB.show=false;$('pause').hidden=true;$('end').hidden=true;$('hud').hidden=true;$('menu').hidden=false;sound(0,400);if(document.pointerLockElement)document.exitPointerLock();setSeg('sizeSeg',G.cfg.N);setSeg('cxSeg',G.cfg.cx);setSeg('shapeSeg',G.cfg.shape??1);setSeg('formSeg',G.cfg.form??1);$('seed').value=G.cfg.seed;menuPreview();if(NET.on)showLobby();else showScr('sMain')}
$('quit').addEventListener('click',e=>{e.stopPropagation();if(NET.on)netLeave(NET.host?'You left, and the crew ended with you.':'You left the crew.');toMenu()});
$('noLockBtn').addEventListener('click',e=>{e.stopPropagation();noLock=true;$('lockNote').hidden=true;audioOn();resume()});
$('toMenu').addEventListener('click',toMenu);
$('again').addEventListener('click',()=>{if(NET.on&&!NET.host)return;audioOn();startGame(G.cfg,true)});
$('fresh').addEventListener('click',()=>{if(NET.on&&!NET.host)return;audioOn();startGame({N:G.cfg.N,cx:G.cfg.cx,shape:G.cfg.shape,form:G.cfg.form,seed:newSeed()},true)});
if(matchMedia('(pointer:coarse)').matches&&!matchMedia('(pointer:fine)').matches)$('touchNote').hidden=false;
addEventListener('resize',resize);

