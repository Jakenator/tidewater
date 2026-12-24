// Drawing a frame, the crew's flashlights, the debug view, and the main loop.
const _t1v=new THREE.Vector3(),_t2v=new THREE.Vector3(),_t3v=new THREE.Vector3();
// three real spotlights shared out among the nearest crewmates with their flashlights on (a fixed number, so nothing recompiles mid-run)
const PSP=[0,1,2].map(()=>{const s=new THREE.SpotLight(0xf3f6ff,0,18,BEAM.angle,.6,1.3);scene.add(s,s.target);return s});
function peerSpots(){const L=[...NET.peers.values()].filter(p=>p.body&&p.body.root.visible&&p.fl>.1).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z));
  PSP.forEach((s,i)=>{const p=L[i];s.intensity=0;if(!p||G.phase==='menu')return;p.body.glass.getWorldPosition(s.position);const cp=Math.cos(p.pt||0);s.target.position.set(s.position.x-Math.sin(p.yaw)*cp*5,s.position.y+Math.sin(p.pt||0)*5,s.position.z-Math.cos(p.yaw)*cp*5);s.intensity=BEAM.on*.8*p.fl})}
// the viewer room is a clean lab, not a cave
vScene.children.filter(o=>o.geometry&&o.geometry.type==='DodecahedronGeometry').forEach(o=>vScene.remove(o));vKey.color.setHex(0xf0f6ff);vRim.color.setHex(0xff4a2a);vLamp.color.setHex(0xe8f0ff);

function render(dt){
  EYEV.set(P.x,camY,P.z);const sh=(G.shake||0)*.03;camera.rotation.set(G.pitch+sh*Math.sin(T*61),G.yaw+sh*Math.sin(T*47),DEATH.on?.18*sm(0,.5,DEATH.t):sh*Math.sin(T*53));
  const tp=G.view==='tp'&&G.phase==='play'&&!DEATH.on&&!G.hide;
  if(tp&&M){_t1v.set(-Math.sin(G.yaw)*Math.cos(G.pitch),Math.sin(G.pitch),-Math.cos(G.yaw)*Math.cos(G.pitch));_t2v.copy(EYEV).addScaledVector(_t1v,-2.4).add(_t3v.set(Math.cos(G.yaw)*.45,.3,-Math.sin(G.yaw)*.45));
    _t3v.subVectors(_t2v,EYEV);let L=_t3v.length();_t3v.normalize();ray.set(EYEV,_t3v);ray.far=L;const h=ray.intersectObjects(nearMeshes(),false)[0];if(h)L=Math.max(.3,h.distance-.2);camera.position.copy(EYEV).addScaledVector(_t3v,L)}
  else camera.position.copy(EYEV);
  camera.updateMatrixWorld(true);updateHands(dt);camera.updateMatrixWorld(true);
  const inPlay=G.phase==='play',fpv=!tp;G.cAmt+=((G.crouchOn&&inPlay?1:0)-G.cAmt)*Math.min(1,dt*8);
  const show=(inPlay||G.phase==='paused')&&!G.hide&&!DEATH.on,back=fpv?.08:0;ME.root.visible=show;
  ME.root.position.set(P.x+Math.sin(G.yaw)*back,0,P.z+Math.cos(G.yaw)*back);ME.root.rotation.set(0,G.yaw+Math.PI,0);ME.setFP(fpv);
  ME.update(dt,{speed:inPlay?G.spdNow:0,crouch:G.cAmt,lantern:HS.raise,aimW:inPlay&&MB.r?HS.aimW:null,pitch:G.pitch,t:T});
  const vmL=fpv&&HS.raise>.03&&!DEATH.on&&!G.hide,vmR=fpv&&(HS.ruse>.03||G.useK>0)&&!DEATH.on&&!G.hide,a0=ME.arms[0],a1=ME.arms[1];
  for(const o of[LA.upper,LA.fore,LA.hand.g,lant])o.visible=vmL;for(const o of[RA.upper,RA.fore,RA.hand.g])o.visible=vmR;RA.hand.g.children.includes(stone)&&(stone.visible=HS.ruse>.03&&SCR.stone>0);
  a0.up.visible=a0.fo.visible=a0.hand.visible=ME.lan.visible=!vmL;a1.up.visible=a1.fo.visible=a1.hand.visible=!vmR;ME.stone.visible=MB.r&&SCR.stone>0;
  const rz=HS.raise,fl=1+(Math.random()-.5)*.02;handFill.intensity=tp?.5:.22+.5*lightAt(P.x,P.z)+.3*rz;handFill.distance=tp?4:1.3;
  if(tp){ME.glass.getWorldPosition(_lp)}else{glass.getWorldPosition(_lp);if(rz<.9){camera.localToWorld(_lo.set(-.18,-.2,-.4));_lp.lerpVectors(_lo,_lp,rz)}}
  lamp.position.copy(EYEV);lamp.intensity=.1+.32*rz;
  camera.getWorldDirection(_fw);spot.position.copy(_lp);spot.target.position.copy(EYEV).addScaledVector(_fw,7);
  // your eyes adjust: up close the beam would bleach everything white, so it eases down the nearer the thing you're lighting
  if(inPlay&&rz>.02){ray.set(EYEV,_fw);ray.far=9;const h=ray.intersectObjects(nearMeshes(),false)[0],d=h?h.distance:9;G.beam=(G.beam||1)+(clamp(.13+d*.12,.17,1)*(1-.45*lightAt(P.x,P.z))-(G.beam||1))*Math.min(1,dt*7)}
  spot.intensity=BEAM.on*rz*fl*(G.beam||1);spot.shadow.autoUpdate=rz>.02;
  // the air: thick and dark on emergency power, clearer once the lights are on
  const lit=PW.on&&M?clamp((G.t-PW.t0)*POWER.wave/14,0,1):0,A=LG.u.lgA.value;fogDry.density=.052+(.011-.052)*lit;fogDry.color.setRGB(.012+.03*A.x*(1-lit)+.12*lit,.008+.012*A.y*(1-lit)+.135*lit,.008+.135*lit);scene.background.copy(fogDry.color);
  $('fade').style.opacity=DEATH.on?DEATH.fade:0;G.flash=Math.max(0,(G.flash||0)-dt*1.2);
  postMat.uniforms.uw.value=0;postMat.uniforms.time.value=T;postMat.uniforms.danger.value=DEATH.on?.5+.5*G.flash:inPlay?(G.chaseK||0)*.6:0;
  updateDebug();netRender(dt);peerSpots();earsTick();renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(postScene,postCam)}
function updateDebug(){const el=$('dbg'),on=G.debug&&(G.phase==='play'||G.phase==='paused');if(el.hidden!==!on)el.hidden=!on;if(!on)return;
  el.textContent='RAPTORS '+rapCount()+'  next in '+RW.t.toFixed(0)+' s'+(RW.harmless?'  harmless':'')+'   noise '+(G.noise||0).toFixed(1)+' m   light '+lightAt(P.x,P.z).toFixed(2)+'\n'+RAPS.filter(r=>r.on).map(r=>'#'+r.i+' '+r.st.padEnd(8)+' '+(r.dist||0).toFixed(1).padStart(5)+' m  '+r.spd.toFixed(1)+' m/s  sure '+r.sus.toFixed(2)).join('\n')+'\nM summon · H harmless · P power · G gate'}

// the menu: down the longest corridor, with something walking past the end of it
const MENUR={r:null,t:4};
function menuRaptor(dt){const m=MENUCAM;MENUR.t-=dt;let r=MENUR.r;if(!r||!r.on){if(MENUR.t>0)return;r=MENUR.r=rapNew(0);const f=m.al?[1,0]:[0,1],far=Math.min(m.len*.72,17);r.x=m.x+f[0]*far;r.z=m.z+f[1]*far;r.yaw=Math.atan2(-f[0],-f[1]);MENUR.k=0;MENUR.go=far;MENUR.st='walk'}
  MENUR.k+=dt;const s=Math.sin(r.yaw),c=Math.cos(r.yaw),stop=MENUR.go>7.2;r.st=stop?'walk':'sniff';r.spd=stop?RAP.walk:Math.max(0,r.spd-dt*4);if(stop)MENUR.go-=r.spd*dt;r.x+=s*r.spd*dt;r.z+=c*r.spd*dt;r.look=stop?null:Math.sin(T*.4)*.3;rapDraw(r,dt)}
let last=performance.now();
function frame(now){requestAnimationFrame(frame);const dt=clamp((now-last)/1000,0,.05);last=now;T+=dt;_ibFr++;
  if(G.phase==='play'&&!NET.loading)update(dt);else if(NET.on&&NET.host&&NET.live&&!NET.loading&&(G.phase==='end'||G.phase==='paused'))hostWorld(dt);
  else if(NET.on&&!NET.host&&M&&(G.phase==='end'||G.phase==='paused')&&!NET.loading){G.t+=dt;worldTick(dt)}
  if(NET.on)netTick(dt);
  if(G.phase==='menu'){G.yaw=MENUCAM.yaw+Math.sin(T*.21)*.07;G.pitch=-.02+Math.sin(T*.37)*.02;camY=1.45+Math.sin(T*.8)*.02;powerFx(false,0);menuRaptor(dt)}
  if(G.phase==='crew'){updateViewer(dt);return}
  if(G.phase==='lobby'){updateLobby(dt);return}
  render(dt)}
