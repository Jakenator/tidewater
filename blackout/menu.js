// Facility settings and the main, pause and end screen buttons.
function readCfg(){const v=id=>+$(id).querySelector('[aria-pressed=true]').dataset.v;return{N:v('sizeSeg'),cx:v('cxSeg'),test:v('testSeg'),seed:($('seed').value.trim()||'annex-1')}}
function menuPreview(){const cfg=readCfg();G.cfg=cfg;try{localStorage.setItem('blackout-cfg',JSON.stringify(cfg))}catch(e){}
  PW.on=GT.on=false;buildWorld(genFacility(cfg.N,cfg.seed));MENUR.r=null;MENUR.t=3;P.x=MENUCAM.x;P.z=MENUCAM.z;camY=1.45}
function setSeg(id,v){$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.v===v)))}
for(const id of['sizeSeg','cxSeg','testSeg'])$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;setSeg(id,+b.dataset.v);if(id==='sizeSeg')menuPreview()});
$('reroll').addEventListener('click',()=>{$('seed').value=newSeed();menuPreview()});$('seed').addEventListener('change',menuPreview);
$('go').addEventListener('click',()=>{if(NET.on&&!NET.host)return;audioOn();menuPreviewSave();startGame(readCfg(),true)});
function menuPreviewSave(){try{localStorage.setItem('blackout-cfg',JSON.stringify(readCfg()))}catch(e){}}
$('crewBtn').addEventListener('click',()=>openCrew());
function crewBack(){$('crew').hidden=true;if(NET.on){showLobby();return}G.phase='menu';showScr('sMain')}
$('crewBack').addEventListener('click',crewBack);addEventListener('keydown',e=>{if(e.code==='Escape'&&G.phase==='crew')crewBack()});
$('dbgChk').addEventListener('change',()=>{G.debug=$('dbgChk').checked});
$('poseSeg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;V.pose=b.dataset.p;$('poseSeg').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});
$('resume').addEventListener('click',e=>{e.stopPropagation();audioOn();lock()});
let pauseCtl=false;const isCtl=e=>!!e.target.closest('button,label,input,select');   // a click on the pause screen steps back in, unless it's on a control
$('pause').addEventListener('pointerdown',e=>{pauseCtl=isCtl(e)});$('pause').addEventListener('click',e=>{if(pauseCtl||isCtl(e))return;lock()});
function toMenu(){if(NET.on&&NET.host&&NET.live)netSend({k:'end',r:NET.round},true);NET.live=false;DEATH.on=false;G.hide=null;G.phase='menu';for(const id of['lobby','pause','end','hud','slats'])$(id).hidden=true;$('menu').hidden=false;humTick(false,false);scratchSound(0);if(document.pointerLockElement)document.exitPointerLock();
  setSeg('sizeSeg',G.cfg.N);setSeg('cxSeg',G.cfg.cx);$('seed').value=G.cfg.seed;menuPreview();if(NET.on)showLobby();else showScr('sMain')}
$('quit').addEventListener('click',e=>{e.stopPropagation();if(NET.on)netLeave(NET.host?'You left, and the crew ended with you.':'You left the crew.');toMenu()});
$('noLockBtn').addEventListener('click',e=>{e.stopPropagation();noLock=true;$('lockNote').hidden=true;audioOn();resume()});
$('toMenu').addEventListener('click',toMenu);
$('again').addEventListener('click',()=>{if(NET.on&&!NET.host)return;audioOn();startGame(Object.assign({test:readCfg().test},G.cfg),true)});
$('fresh').addEventListener('click',()=>{if(NET.on&&!NET.host)return;audioOn();startGame({N:G.cfg.N,cx:G.cfg.cx,test:readCfg().test,seed:newSeed()},true)});
if(matchMedia('(pointer:coarse)').matches&&!matchMedia('(pointer:fine)').matches)$('touchNote').hidden=false;
addEventListener('resize',resize);
