// The "Customize your pirate" viewer, the pixel/dither pass and window resizing.
const vScene=new THREE.Scene();vScene.background=new THREE.Color(0x060504);vScene.fog=new THREE.FogExp2(0x060504,.11);
const vCam=new THREE.PerspectiveCamera(38,1,.05,40);
vScene.add(new THREE.AmbientLight(0x2c2822,.9));
const vKey=new THREE.PointLight(0xffb070,1.7,9,1.3);vKey.position.set(1.5,2.3,2);vScene.add(vKey);
const vRim=new THREE.PointLight(0x7f9fc0,1.3,9,1.3);vRim.position.set(-1.7,2,-1.8);vScene.add(vRim);
const vLamp=new THREE.PointLight(0xffa25a,0,5,1.8);vScene.add(vLamp);
const vFloor=new THREE.Mesh(new THREE.CylinderGeometry(1.9,2.1,.12,14),matFloor);vFloor.position.y=-.06;vScene.add(vFloor);
{
 const rr=rng(31);for(let i=0;i<9;i++){const a=i/9*7+rr(),rk=new THREE.Mesh(new THREE.DodecahedronGeometry(.25+rr()*.45,0),matRock);rk.position.set(Math.cos(a)*(2.2+rr()*.6),.1,Math.sin(a)*(2.2+rr()*.6));rk.rotation.set(rr()*3,rr()*3,0);vScene.add(rk)}}
const vWater=new THREE.Mesh(new THREE.CircleGeometry(1.9,20),matWater);vWater.rotation.x=-Math.PI/2;vWater.position.y=1.12;vScene.add(vWater);
const VP=makePirate();VP.look(LOOK);vScene.add(VP.root);VP.setFP(false);
const V={ang:.55,el:.12,drag:false,lx:0,ly:0,pose:'idle',t:0},_vA=new THREE.Vector3();
function updateViewer(dt){V.t+=dt;if(!V.drag)V.ang+=dt*.22;const p=V.pose;
  const st={speed:p==='walk'?1.4:p==='run'?4.4:0,crouch:p==='crouch'?1:0,swim:p==='swim'?1:0,lantern:p==='lantern'?1:0,aimW:p==='scratch'?_vA.set(-.18,1.3+Math.sin(V.t*3)*.06,.72+Math.cos(V.t*3)*.04):null,pitch:0,t:V.t};
  VP.root.position.y=p==='swim'?-.25:0;VP.root.rotation.set(0,0,0);
  if(p==='caught'){const c=V.t%3.6,up=sm(0,.3,c)*(1-sm(1.55,1.62,c)),sl=clamp((c-1.55)/.22,0,1)**2,sh=c>.4&&c<1.55?Math.sin(V.t*24)*.06:0;
    VP.root.position.y=.95*up+.06*sl+sh;VP.root.rotation.x=-Math.PI/2*sl;st.grab=sm(0,.25,c)*(1-sl);st.slam=sl;st.handsW=[_vA.set(.15,2.78+sh,.3).clone(),new THREE.Vector3(-.15,2.78+sh,.3)];
    if(c<.05)V.slammed=false;if(sl>=1&&!V.slammed){V.slammed=true}}
  VP.root.visible=true;LOB.g.visible=false;vFloor.scale.set(1,1,1);
  VP.update(dt,st);vWater.visible=p==='swim';vFloor.visible=p!=='swim';
  VP.root.updateMatrixWorld(true);VP.glass.getWorldPosition(vLamp.position);vLamp.intensity=p==='lantern'?1.5:.55;
  const off=innerWidth>760?.75:0,ly=p==='caught'?.98+VP.root.position.y*.8-(VP.root.rotation.x<-.5?.55:0):.98,lz=p==='caught'&&VP.root.rotation.x<-.5?-.8:0,cr=p==='caught'?3.9:3.3;
  vCam.position.set(Math.sin(V.ang)*cr,ly+.27+V.el*3,Math.cos(V.ang)*cr+lz);vCam.lookAt(-Math.cos(V.ang)*off,ly,Math.sin(V.ang)*off+lz);
  postMat.uniforms.uw.value=0;postMat.uniforms.danger.value=0;postMat.uniforms.time.value=T;
  renderer.setRenderTarget(rt);renderer.render(vScene,vCam);renderer.setRenderTarget(null);renderer.render(postScene,postCam)}
canvas.addEventListener('pointerdown',e=>{if(G.phase!=='crew')return;V.drag=true;V.lx=e.clientX;V.ly=e.clientY;try{canvas.setPointerCapture(e.pointerId)}catch(_){}});
canvas.addEventListener('pointermove',e=>{if(G.phase!=='crew'||!V.drag)return;V.ang-=(e.clientX-V.lx)*.01;V.el=clamp(V.el-(e.clientY-V.ly)*.004,-.15,.45);V.lx=e.clientX;V.ly=e.clientY});
addEventListener('pointerup',()=>{V.drag=false});

const rt=new THREE.WebGLRenderTarget(2,2,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
const postMat=new THREE.ShaderMaterial({uniforms:{t:{value:rt.texture},res:{value:new THREE.Vector2(2,2)},uw:{value:0},time:{value:0},danger:{value:0}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`precision mediump float;uniform sampler2D t;uniform vec2 res;uniform float uw,time,danger;varying vec2 vUv;
  float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
  float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
  void main(){vec2 uv=vUv;
    if(uw>.5){uv+=vec2(sin(uv.y*24.+time*2.1),cos(uv.x*19.+time*1.6))*.004;}
    vec3 c=texture2D(t,uv).rgb;
    float l=dot(c,vec3(.299,.587,.114));
    c=mix(vec3(l),c,.8);
    c=pow(max(c,0.),vec3(.92))*vec3(1.04,1.,.9);
    if(uw>.5)c=c*vec3(.38,.62,.46)+vec3(.015,.02,.01);
    float d=b4(floor(vUv*res))-.5;
    c=floor(c*12.+d*.9+.5)/12.;
    vec2 q=vUv-.5;c*=1.-dot(q,q)*1.3;
    c=mix(c,c*vec3(.55,.12,.1),danger*smoothstep(.2,.8,length(q)*1.4));
    gl_FragColor=vec4(max(c,0.),1.);}`});
const postScene=new THREE.Scene();postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),postMat));
const postCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);

function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);const lh=clamp(Math.round(h/3),160,300),lw=Math.round(lh*w/h);
  rt.setSize(lw,lh);postMat.uniforms.res.value.set(lw,lh);camera.aspect=w/h;camera.updateProjectionMatrix();vCam.aspect=w/h;vCam.updateProjectionMatrix()}

