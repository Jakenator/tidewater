// Drawing a frame, and the main loop.
const MKN=900,mkSeed=new Float32Array(MKN*4),mkPos=new Float32Array(MKN*3),mkCol=new Float32Array(MKN*3),mkBase=new Float32Array(MKN*3);
{const rr=rng(4242),pal=[[.34,.3,.22],[.26,.29,.2],[.42,.37,.27],[.22,.22,.17]];for(let i=0;i<MKN;i++){for(let k=0;k<3;k++)mkSeed[i*4+k]=rr();mkSeed[i*4+3]=rr()*6.28;mkBase.set(pal[Math.floor(rr()*4)],i*3)}}
const mkGeo=new THREE.BufferGeometry();mkGeo.setAttribute('position',new THREE.BufferAttribute(mkPos,3).setUsage(THREE.DynamicDrawUsage));mkGeo.setAttribute('color',new THREE.BufferAttribute(mkCol,3).setUsage(THREE.DynamicDrawUsage));
const murk=new THREE.Points(mkGeo,new THREE.PointsMaterial({size:.016,vertexColors:true,transparent:true,opacity:.85,depthWrite:false}));murk.frustumCulled=false;murk.visible=false;scene.add(murk);
const fmod=(a,b)=>((a%b)+b)%b;
function updateMurk(under){murk.visible=under;if(!under)return;const S=8,top=Math.max(.15,Math.min(G.level,CEIL)-.04),cx=camera.position.x,cy=camera.position.y,cz=camera.position.z,lx=lamp.position.x,ly=lamp.position.y,lz=lamp.position.z;
  for(let i=0;i<MKN;i++){const a=mkSeed[i*4],b=mkSeed[i*4+1],c=mkSeed[i*4+2],ph=mkSeed[i*4+3];
    const x=cx+fmod(a*S+T*.05*Math.sin(ph)+Math.sin(T*.4+ph)*.15-cx,S)-S/2,z=cz+fmod(c*S+T*.04*Math.cos(ph)+Math.cos(T*.33+ph)*.15-cz,S)-S/2,y=.03+fmod(b*top-T*.015*(1+a)+Math.sin(T*.5+ph*2)*.05,top);
    const near=Math.hypot(x-cx,y-cy,z-cz)<.45;mkPos[i*3]=x;mkPos[i*3+1]=near?-50:y;mkPos[i*3+2]=z;const k=.1+.95*Math.max(0,1-Math.hypot(x-lx,y-ly,z-lz)/3.5);
    mkCol[i*3]=mkBase[i*3]*k;mkCol[i*3+1]=mkBase[i*3+1]*k;mkCol[i*3+2]=mkBase[i*3+2]*k}
  mkGeo.attributes.position.needsUpdate=true;mkGeo.attributes.color.needsUpdate=true}
const _t1v=new THREE.Vector3(),_t2v=new THREE.Vector3(),_t3v=new THREE.Vector3();
function render(dt){
  EYEV.set(P.x,camY,P.z);camera.rotation.set(G.pitch,G.yaw,0);
  const tp=G.view==='tp'&&G.phase==='play';
  if(tp&&M){_t1v.set(-Math.sin(G.yaw)*Math.cos(G.pitch),Math.sin(G.pitch),-Math.cos(G.yaw)*Math.cos(G.pitch));
    _t2v.copy(EYEV).addScaledVector(_t1v,-2.4).add(_t3v.set(Math.cos(G.yaw)*.45,.3,-Math.sin(G.yaw)*.45));
    _t3v.subVectors(_t2v,EYEV);let L=_t3v.length();_t3v.normalize();ray.set(EYEV,_t3v);ray.far=L;const hh=ray.intersectObjects(nearMeshes(),false)[0];if(hh)L=Math.max(.3,hh.distance-.2);
    camera.position.copy(EYEV).addScaledVector(_t3v,L)}
  else camera.position.copy(EYEV);
  camera.updateMatrixWorld(true);updateHands(dt);camera.updateMatrixWorld(true);
  updateSlamDust(dt);
  G.cAmt+=((G.crouchOn&&G.phase==='play'?1:0)-G.cAmt)*Math.min(1,dt*8);
  const fpv=!tp,inPlay=G.phase==='play',back=fpv?.06:0;
  const under=camY<G.level-.02&&!GRAB.on&&!GRAB.show;
  if(GRAB.on||GRAB.show){grabRender(GRAB.on?dt:0)}else{dropLan.visible=false;$('fade').style.opacity=0;
  ME.root.position.set(P.x+Math.sin(G.yaw)*back,(G.mode==='stand'||!inPlay)?0:camY-1.62,P.z+Math.cos(G.yaw)*back);ME.root.rotation.set(0,G.yaw+Math.PI,0);ME.setFP(fpv);
  ME.update(dt,{speed:inPlay?G.spdNow:0,crouch:G.cAmt,swim:inPlay&&G.mode!=='stand'?1:0,lantern:HS.raise,aimW:inPlay&&MB.r?HS.aimW:null,pitch:G.pitch,t:T});
  const vmL=fpv&&HS.raise>.03,vmR=fpv&&HS.ruse>.03,a0=ME.arms[0],a1=ME.arms[1];
  for(const o of[LA.upper,LA.fore,LA.hand.g,lant])o.visible=vmL;for(const o of[RA.upper,RA.fore,RA.hand.g])o.visible=vmR;
  a0.up.visible=a0.fo.visible=a0.hand.visible=ME.lan.visible=!vmL;a1.up.visible=a1.fo.visible=a1.hand.visible=!vmR;
  ME.stone.scale.copy(stone.scale);ME.stone.visible=SCR.stone>0;
  const fl=1+Math.sin(T*13)*.03+Math.sin(T*7.3)*.04+(Math.random()-.5)*.03;
  const rz=HS.raise;handFill.intensity=tp?.9:(.35+.75*rz)*fl*(under?.5:1);handFill.distance=tp?4.5:1.3;
  if(tp){ME.glass.getWorldPosition(_lp);lamp.position.copy(_lp)}else{glass.getWorldPosition(_lp);_lo.set(.24,-.3,-.35);camera.localToWorld(_lo);lamp.position.lerpVectors(_lo,_lp,rz)}
  lamp.intensity=(1.5-.45*rz)*(under?.55:1)*fl;lamp.distance=(under?.6:1)*7.5;
  camera.getWorldDirection(_fw);spot.position.copy(_lp);spot.target.position.copy(_lp).addScaledVector(_fw,6);spot.intensity=2.9*rz*(under?.5:1)*fl;spot.distance=under?7:14;}
  if(water){water.position.y=G.level;texWater.offset.set(T*.02,T*.013)}
  if(beam)beam.material.opacity=.13+Math.sin(T*.9)*.03;
  if(dust){const a=dust.geometry.attributes.position;for(let i=0;i<a.count;i++){let yy=a.getY(i)-.24*dt;if(yy<0)yy=CEIL;a.setY(i,yy)}a.needsUpdate=true}
  let oF=oFAt(camera.position.x,camera.position.z);
  G.oF=oF;const far=oF>.003?700:32;if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix()}
  skyG.visible=oF>.003;skyG.position.copy(camera.position);skyMat.uniforms.vis.value=.25+.75*oF;gladeMat.uniforms.vis.value=oF;
  fogDry.density=.13+(.0065-.13)*oF;fogDry.color.setRGB(.012+(.075-.012)*oF,.012+(.105-.012)*oF,.012+(.175-.012)*oF);scene.background.copy(fogDry.color);
  hemi.intensity=.95*oF;matWater.specular.setRGB(.61+(.02-.61)*oF,.74+(.026-.74)*oF,.72+(.034-.72)*oF);matWater.shininess=90+60*oF;matWater.color.setRGB(.5+(.13-.5)*oF,.72+(.2-.72)*oF,.68+(.28-.68)*oF);
  moon.shadow.autoUpdate=oF>.05;moon.intensity=1.05*oF;
  scene.fog=under?fogWet:fogDry;updateMurk(under&&G.phase==='play');
  postMat.uniforms.uw.value=under?1:0;postMat.uniforms.time.value=T;if(DEATH.on){$('fade').style.opacity=DEATH.fade;G.flash=Math.max(0,(G.flash||0)-dt*1.2)}
  postMat.uniforms.danger.value=DEATH.on?.45+.55*(G.flash||0):G.phase==='play'?Math.max(clamp(1-G.br/.6,0,1),(G.chaseK||0)*.55,GRAB.on?.35+.65*(G.flash||0):0):0;updateDebug(dt);
  netRender(dt);renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(postScene,postCam);
}

let last=performance.now();
function frame(now){requestAnimationFrame(frame);const dt=clamp((now-last)/1000,0,.05);last=now;T+=dt;_ibFr++;
  if(G.phase==='play'&&!NET.loading)update(dt);else if(NET.on&&NET.host&&NET.live&&!NET.loading&&(G.phase==='end'||G.phase==='paused'))hostWorld(dt);
  if(NET.on)netTick(dt);
  if(G.phase==='menu'){G.yaw=MENUCAM.yaw+Math.sin(T*.21)*.22;G.pitch=.04+Math.sin(T*.37)*.03;camY=EYE+Math.sin(T*.8)*.02;G.level=-.06}
  if(G.phase==='crew'){updateViewer(dt);return}
  if(G.phase==='lobby'){updateLobby(dt);return}
  updateOutside();
  render(dt)}

