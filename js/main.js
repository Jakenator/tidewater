// Starts the game. Loaded last.
window.claude?.hot?.snapshot?.(()=>(G.phase==='play'||G.phase==='paused')?{phase:'play',cfg:G.cfg,t:G.t,p:[P.x,P.z,camY,G.yaw,G.pitch],str:G.str,br:G.br,ex:G.exhausted,fl:G.flags,st:SCR.stone}:{phase:'menu',cfg:G.cfg});

function boot(data){
  let cfg=data&&data.cfg;
  if(!cfg){try{cfg=JSON.parse(localStorage.getItem('tidewater-scratch-cfg')||'null')}catch(e){cfg=null}}
  cfg=cfg&&[6,9,12,15].includes(cfg.N)?cfg:{N:9,cx:1,shape:1,form:1,seed:newSeed()};if(cfg.shape==null)cfg.shape=1;if(cfg.form==null)cfg.form=1;
  setSeg('sizeSeg',cfg.N);setSeg('cxSeg',cfg.cx);setSeg('shapeSeg',cfg.shape);setSeg('formSeg',cfg.form);$('seed').value=cfg.seed||newSeed();
  resize();menuPreview();
  if(data&&data.phase==='play'&&data.p){startGame(cfg,false);
    G.t=data.t;[P.x,P.z,camY,G.yaw,G.pitch]=data.p;G.str=data.str;G.br=data.br;G.exhausted=data.ex;G.flags=data.fl||{};if(data.st!=null)SCR.stone=data.st;
    G.phase='play';pause()}
  loadMonster();requestAnimationFrame(frame);
}
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{});
