// The 3D facility: textures, the light grid, buildWorld(), sliding doors, the gate, the breaker, and finding a way round.
// smooth random noise, 0..1
const h3=(x,y,z,s)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647)^Math.imul(s,1274126177);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
function fbm(x,y,z,s){let v=0,a=.5;for(let o=0;o<3;o++){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),f=x-i,g=y-j,h=z-k,u=f*f*(3-2*f),w=g*g*(3-2*g),q=h*h*(3-2*h),L=(p,r,t)=>p+(r-p)*t,c=(a1,b1,c1)=>h3(i+a1,j+b1,k+c1,s+o);
    v+=a*L(L(L(c(0,0,0),c(1,0,0),u),L(c(0,1,0),c(1,1,0),u),w),L(L(c(0,0,1),c(1,0,1),u),L(c(0,1,1),c(1,1,1),u),w),q);a*=.5;x*=2.03;y*=2.03;z*=2.03}return v/.875}
// ================= the light grid =================
// Light is worked out on the floor plan, not with dozens of real lights: every lamp spreads over the cells it can see, stopped by walls,
// tall furniture and closed doors. The result is a small texture that every material samples, so walls, raptors and people are all lit
// alike, and light spills into a corridor the moment a door slides open. Four channels: red beacons, yellow beacons, tubes, bad tubes.
const LG={W:1,D:1,data:null,acc:null,per:[],tex:null,u:{lgT:{value:null},lgS:{value:new THREE.Vector2(1,1)},lgA:{value:new THREE.Vector4()},lgW:{value:new THREE.Vector3(0,0,-1)}}};
const LGC={reach:9.5,beacon:1.15,tube:1.05,base:[.020,.021,.027]};   // reach: how far a lamp carries (m)
function litMat(m){m.onBeforeCompile=s=>{Object.assign(s.uniforms,LG.u);
    s.vertexShader='varying vec3 vWP;varying vec3 vWN;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 lgP=vec4(transformed,1.);vec3 lgN=objectNormal;
      #ifdef USE_INSTANCING
      lgP=instanceMatrix*lgP;lgN=mat3(instanceMatrix)*lgN;
      #endif
      vWP=(modelMatrix*lgP).xyz;vWN=normalize(mat3(modelMatrix)*lgN);`);
    s.fragmentShader=`uniform sampler2D lgT;uniform vec2 lgS;uniform vec4 lgA;uniform vec3 lgW;varying vec3 vWP;varying vec3 vWN;
      vec3 lgLight(){vec3 n=normalize(vWN);vec4 g=texture2D(lgT,(vWP.xz+n.xz*.5)/lgS)*2.;float on=step(length(vWP.xz-lgW.xy),lgW.z);
        float up=.78+.22*n.y-.1*abs(n.x);
        vec3 e=g.r*lgA.x*vec3(1.,.13,.06)*(.75+.25*clamp(vWP.y/3.,0.,1.))+g.g*lgA.y*vec3(1.,.6,.1)*(.75+.25*clamp(vWP.y/3.,0.,1.));
        return (e+on*(g.b*lgA.z+g.a*lgA.w)*vec3(.93,1.,.98))*up+vec3(${LGC.base.join(',')});}
      `+s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=lgLight()*diffuseColor.rgb;')};
  m.customProgramCacheKey=()=>'lit';return m}
// can light (or a look) pass between two spots on the plan? tall: does tall furniture block it
function planClear(ax,az,bx,bz,tall){const F=M,dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),n=Math.ceil(L/.24);for(let i=1;i<n;i++){const x=ax+dx*i/n,z=az+dz*i/n,c=(z|0)*F.W+(x|0);if(!F.open[c])return false;if(tall&&F.cov[c]===2)return false;
    const d=F.dcell[c];if(d>=0){const D=F.doors[d];if(D.k<.5&&Math.abs(D.ax?x-D.cx:z-D.cz)<.2)return false}if(F.reg[c]===-3&&GATEO.k<.4)return false}return true}
function lampBake(l){const F=M,R=LGC.reach,out=[],ch=l.k,x0=Math.max(0,Math.floor(l.x-R)),x1=Math.min(F.W-1,Math.ceil(l.x+R)),z0=Math.max(0,Math.floor(l.z-R)),z1=Math.min(F.D-1,Math.ceil(l.z+R)),I=(ch<2?LGC.beacon:LGC.tube)*(l.s||1);
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const c=z*F.W+x;if(!F.open[c])continue;const px=x+.5,pz=z+.5,d=Math.hypot(px-l.x,pz-l.z);if(d>R)continue;
    let v=I*Math.pow(1-d/R,1.5)/(1+d*d*.05);if(v<.01)continue;if(!planClear(l.x,l.z,px,pz,false))continue;if(!planClear(l.x,l.z,px,pz,true))v*=.45;out.push(c*4+ch,v)}
  return out}
function lampAdd(o,s){for(let i=0;i<o.length;i+=2)LG.acc[o[i]]+=o[i+1]*s}
function lgFlush(){const a=LG.acc,d=LG.data;for(let i=0;i<a.length;i++)d[i]=Math.min(255,Math.max(0,a[i])*127);LG.tex.needsUpdate=true}
function lgBuild(){const F=M;LG.W=F.W;LG.D=F.D;LG.acc=new Float32Array(F.W*F.D*4);LG.data=new Uint8Array(F.W*F.D*4);if(LG.tex)LG.tex.dispose();
  LG.tex=new THREE.DataTexture(LG.data,F.W,F.D,THREE.RGBAFormat);LG.tex.magFilter=LG.tex.minFilter=THREE.LinearFilter;LG.per=F.lamps.map(l=>{const o=lampBake(l);lampAdd(o,1);return o});
  LG.u.lgT.value=LG.tex;LG.u.lgS.value.set(F.W,F.D);lgFlush()}
// a door moved: only the lamps that could shine through it change
function lgDoor(x,z){M.lamps.forEach((l,i)=>{if(Math.hypot(l.x-x,l.z-z)>LGC.reach)return;lampAdd(LG.per[i],-1);LG.per[i]=lampBake(l);lampAdd(LG.per[i],1)});lgFlush()}
// how bright it is at a spot right now (0 dark .. 1 bright)
function lightAt(x,z){if(!M)return 0;const c=((z|0)*M.W+(x|0))*4,a=LG.acc,u=LG.u.lgA.value,w=LG.u.lgW.value;return clamp(((a[c]||0)*u.x*.4+(a[c+1]||0)*u.y*.6+(Math.hypot(x-w.x,z-w.y)<w.z?(a[c+2]||0)*u.z+(a[c+3]||0)*u.w:0)),0,1)}

// ================= textures and materials =================
const tr=rng(2026);
function tex2(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestMipmapLinearFilter;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
const speck=(g,w,h,n,cs,mx)=>{for(let i=0;i<n;i++){g.fillStyle=cs[Math.floor(tr()*cs.length)];g.fillRect(Math.floor(tr()*w),Math.floor(tr()*h),1+Math.floor(tr()*(mx||2)),1+Math.floor(tr()*(mx||2)))}};
// white wall panels, 2 m wide and FH tall: seams, a coloured band at waist height, scuffs near the floor, a cable tray up top
const texWall=tex2(128,256,(g,w,h)=>{g.fillStyle='#d9dbd6';g.fillRect(0,0,w,h);speck(g,w,h,700,['#d2d4cf','#dfe1dc','#cfd1cb','#e2e4e0'],3);
  g.fillStyle='#a9aca8';for(const x of[0,64])g.fillRect(x,0,2,h);g.fillStyle='#eceeea';for(const x of[2,66])g.fillRect(x,0,1,h);
  g.fillStyle='#a4a7a3';g.fillRect(0,166,w,2);g.fillStyle='#50666e';g.fillRect(0,150,w,9);g.fillStyle='#c98b2a';g.fillRect(0,160,w,3);
  g.fillStyle='#4b5054';g.fillRect(0,244,w,12);g.fillStyle='#6a7074';g.fillRect(0,243,w,1);
  g.fillStyle='#8d9290';g.fillRect(0,18,w,10);g.fillStyle='#6f7472';g.fillRect(0,27,w,2);for(let x=6;x<w;x+=16){g.fillStyle='#5c615f';g.fillRect(x,17,3,12)}
  for(const x of[8,56,72,120])for(const y of[40,142,176,236]){g.fillStyle='#9b9e9a';g.fillRect(x,y,2,2)}
  for(let i=0;i<46;i++){const x=tr()*w,y=200+tr()*42;g.fillStyle='rgba(60,58,52,'+(.05+tr()*.13).toFixed(2)+')';g.fillRect(x,y,2+tr()*14,1+tr()*3)}
  for(let i=0;i<9;i++){const x=tr()*w,y=30+tr()*30;g.fillStyle='rgba(96,82,56,.13)';g.fillRect(x,y,1+tr()*2,20+tr()*70)}});
// diamond-plate metal floor, 2 m square
const texDeck=tex2(128,128,(g,w,h)=>{g.fillStyle='#6d7377';g.fillRect(0,0,w,h);speck(g,w,h,520,['#666c70','#747a7e','#62686c'],3);
  for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=8){const o=((x+y)/8)&1;g.fillStyle='#8b9296';if(o){g.fillRect(x+1,y+3,5,1);g.fillRect(x+2,y+4,5,1)}else{g.fillRect(x+3,y+1,1,5);g.fillRect(x+4,y+2,1,5)}g.fillStyle='#50565a';if(o)g.fillRect(x+2,y+5,5,1);else g.fillRect(x+5,y+2,1,5)}
  g.fillStyle='#3d4246';g.fillRect(0,0,w,2);g.fillRect(0,0,2,h);for(const [x,y] of[[6,6],[120,6],[6,120],[120,120]]){g.fillStyle='#a2a9ad';g.fillRect(x,y,3,3)}
  for(let i=0;i<10;i++){g.fillStyle='rgba(30,28,24,.2)';g.beginPath();g.ellipse(tr()*w,tr()*h,4+tr()*13,3+tr()*7,tr()*3,0,7);g.fill()}});
const texCeil=tex2(128,128,(g,w,h)=>{g.fillStyle='#9a9d9b';g.fillRect(0,0,w,h);speck(g,w,h,900,['#8e918f','#a5a8a6','#848785'],2);g.fillStyle='#5b5e5d';for(const q of[0,64]){g.fillRect(q,0,3,h);g.fillRect(0,q,w,3)}
  g.fillStyle='#3d403f';g.fillRect(74,74,44,44);for(let y=78;y<116;y+=6){g.fillStyle='#6d706f';g.fillRect(76,y,40,3)}});
const texDoor=tex2(64,128,(g,w,h)=>{g.fillStyle='#8f979b';g.fillRect(0,0,w,h);speck(g,w,h,260,['#889094','#979fa3','#7f878b'],3);
  g.fillStyle='#6b7276';g.fillRect(4,8,w-8,2);g.fillRect(4,58,w-8,2);g.fillRect(4,118,w-8,2);g.fillStyle='#a9b1b5';g.fillRect(4,10,w-8,1);g.fillRect(4,60,w-8,1);
  for(let i=-2;i<14;i++){g.fillStyle=i&1?'#1c1c1c':'#d6a01e';g.beginPath();g.moveTo(i*8,78);g.lineTo(i*8+8,78);g.lineTo(i*8+2,90);g.lineTo(i*8-6,90);g.fill()}
  for(let i=0;i<7;i++){g.strokeStyle='rgba(40,40,40,.4)';g.beginPath();const x=tr()*w,y=20+tr()*90;g.moveTo(x,y);g.lineTo(x+tr()*16-8,y+tr()*10);g.stroke()}});
const texProp=tex2(64,64,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);speck(g,w,h,420,['#f1f1f1','#e4e4e4','#fafafa','#d8d8d8'],3);g.fillStyle='rgba(0,0,0,.22)';g.fillRect(0,0,w,1);g.fillRect(0,0,1,h)});
const phong=(o)=>litMat(new THREE.MeshPhongMaterial(o));
const matWall=phong({map:texWall,shininess:12,specular:0x1a1a1a}),matFloor=phong({map:texDeck,shininess:55,specular:0x3a3d40}),matCeil=phong({map:texCeil,shininess:4}),matDoor=phong({map:texDoor,shininess:40,specular:0x333333}),
  matProp=phong({map:texProp,vertexColors:true,shininess:30,specular:0x262626});
const matRock=matProp,matWater=new THREE.MeshBasicMaterial({visible:false});   // names the shared lobby and viewer scenes expect
for(const m of[matWall,matFloor,matCeil,matProp,matDoor])m.shadowSide=THREE.FrontSide;
const glow=(c,o)=>new THREE.MeshBasicMaterial(Object.assign({color:c,fog:true},o||{}));

// ================= world state the other files read =================
let world=null,M=null,cellMeshes=[],START={x:0,z:0,yaw:0},MENUCAM={x:0,z:0,yaw:0};
const MOUTH=null,CHUNK=8;   // MOUTH: the sea cave's way out, which the shared voice code asks about. There isn't one here
let doorVer=0,doorMeshes=[];   // doorVer goes up whenever a door opens or shuts, so cached routes know to refresh
const GATEO={k:0,g:null,lamps:null},FX={beaconR:null,beaconY:null,tubes:null,tubeOn:[],wins:[],btn:null,brk:null,led:null};
function disposeTree(root){root.traverse(o=>{if(o.geometry&&!o.isSprite&&!o.userData.keep)o.geometry.dispose();if(o.isInstancedMesh||(o.isLight&&o.dispose))o.dispose()})}
// a growing pile of coloured quads that becomes one mesh
function pile(){const P=[],N=[],U=[],C=[];const q=(a,b,c,d,n,uv,col)=>{for(const k of[0,1,2,0,2,3]){const v=[a,b,c,d][k];P.push(v[0],v[1],v[2]);N.push(n[0],n[1],n[2]);U.push(uv[k][0],uv[k][1]);if(col)C.push(col[0],col[1],col[2])}};
  const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
  // a box from its corners; skip lists faces nobody sees ('d' bottom...)
  const box=(x0,y0,z0,x1,y1,z1,h,skip)=>{const c=hex(h),s=skip||'',w=x1-x0,e=z1-z0,t=y1-y0,uv=(a,b)=>[[0,0],[a,0],[a,b],[0,b]];
    if(!s.includes('n'))q([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],uv(w,t),c);if(!s.includes('s'))q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],uv(w,t),c);
    if(!s.includes('e'))q([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],uv(e,t),c);if(!s.includes('w'))q([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],uv(e,t),c);
    if(!s.includes('u'))q([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],uv(w,e),c);if(!s.includes('d'))q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0],uv(w,e),c)};
  // a box placed against a wall: r = across (centre), y0..y1, out0..out1 = distance out from the wall, f = facing
  const fbox=(cx,cz,f,r0,r1,y0,y1,o0,o1,h)=>{const nx=DX[f],nz=DY[f],rx=-nz,rz=nx,a=[cx+rx*r0+nx*o0,cz+rz*r0+nz*o0],b=[cx+rx*r1+nx*o1,cz+rz*r1+nz*o1];box(Math.min(a[0],b[0]),y0,Math.min(a[1],b[1]),Math.max(a[0],b[0]),y1,Math.max(a[1],b[1]),h)};
  const geo=()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));if(C.length)g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeBoundingSphere();return g};
  return{q,box,fbox,geo,n:()=>P.length}}

function buildWorld(F){M=F;F.N=1;   // N: the shared code thinks in maze sizes; unused here
  if(world){scene.remove(world);disposeTree(world)}world=new THREE.Group();scene.add(world);scrReset();if(typeof rapClear==='function')rapClear();
  doorVer++;flowCache.clear();doorMeshes=[];const {W,D,open,cov,dcell,reg}=F;
  for(const d of F.doors){d.open=!!d.open0;d.k=d.open?1:0;d.busy=0}
  GATEO.k=0;FX.wins=[];
  const cw=Math.ceil(W/CHUNK),cd=Math.ceil(D/CHUNK),ch=Array.from({length:cw*cd},()=>({w:pile(),f:pile(),c:pile(),p:pile()})),at=(x,z)=>ch[Math.floor(z/CHUNK)*cw+Math.floor(x/CHUNK)];
  const out=c=>reg[c]>=0&&F.regs[reg[c]].k==='out',uv1=(a,b)=>[[a,0],[a+.5,0],[a+.5,b],[a,b]];
  for(let z=1;z<D-1;z++)for(let x=1;x<W-1;x++){const c=z*W+x;if(!open[c])continue;const T=at(x,z),y1=dcell[c]>=0?DH:reg[c]===-3?3.4:FH;
    T.f.q([x,0,z+1],[x+1,0,z+1],[x+1,0,z],[x,0,z],[0,1,0],[[x/2,-z/2-.5],[x/2+.5,-z/2-.5],[x/2+.5,-z/2],[x/2,-z/2]]);
    if(!out(c))T.c.q([x,y1,z],[x+1,y1,z],[x+1,y1,z+1],[x,y1,z+1],[0,-1,0],[[x/2,z/2],[x/2+.5,z/2],[x/2+.5,z/2+.5],[x/2,z/2+.5]]);
    const wall=(a,b,n,u,y0)=>T.w.q([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],FH,b[1]],[a[0],FH,a[1]],n,[[u,y0/FH],[u+.5,y0/FH],[u+.5,1],[u,1]]);
    const side=(nc,a,b,n,u)=>{if(!open[nc])wall(a,b,n,u,0);else if((dcell[nc]>=0&&dcell[c]<0))wall(a,b,n,u,DH);else if(reg[nc]===-3&&reg[c]!==-3)wall(a,b,n,u,3.4)};
    side(c-W,[x,z],[x+1,z],[0,0,1],x/2);side(c+W,[x+1,z+1],[x,z+1],[0,0,-1],-x/2);side(c-1,[x,z+1],[x,z],[1,0,0],-z/2);side(c+1,[x+1,z],[x+1,z+1],[-1,0,0],z/2)}
  for(const p of F.props)buildProp(F,p,at(p.cells[0][0],p.cells[0][1]).p);
  // door frames and the button either side
  FX.btn=[];for(const d of F.doors){const T=at(d.cx|0,d.cz|0).p,h=d.w/2,fr=0x3b4246;
    if(d.ax){for(const s of[-1,1])T.box(d.cx-.54,0,d.cz+s*h-(s>0?.09:0),d.cx+.54,DH,d.cz+s*h+(s>0?0:.09),fr);T.box(d.cx-.54,DH-.09,d.cz-h,d.cx+.54,DH,d.cz+h,fr)}
    else{for(const s of[-1,1])T.box(d.cx+s*h-(s>0?.09:0),0,d.cz-.54,d.cx+s*h+(s>0?0:.09),DH,d.cz+.54,fr);T.box(d.cx-h,DH-.09,d.cz-.54,d.cx+h,DH,d.cz+.54,fr)}
    d.pan=[];for(const s of[-1,1]){let best=null;for(const e of[1,-1]){   // beside the door if there's wall there, else on the side wall just before it
        const off=e*(h+.32),px=d.ax?d.cx+s*.5:d.cx+off,pz=d.ax?d.cz+off:d.cz+s*.5,fx=Math.floor(px+(d.ax?s*.3:0)),fz=Math.floor(pz+(d.ax?0:s*.3)),fc=fz*W+fx,wc=Math.floor(pz-(d.ax?0:s*.3))*W+Math.floor(px-(d.ax?s*.3:0));
        if(open[fc]&&cov[fc]<2&&!open[wc]){best={x:px,z:pz,f:d.ax?(s>0?1:3):(s>0?2:0)};break}}
      if(!best){const e=1,bx=d.ax?d.cx+s*.95:d.cx+e*h,bz=d.ax?d.cz+e*h:d.cz+s*.95;best={x:bx,z:bz,f:d.ax?0:3}}
      T.fbox(best.x,best.z,best.f,-.1,.1,1.12,1.46,0,.05,0x2b3033);d.pan.push(best);FX.btn.push({d:d.i,x:best.x+DX[best.f]*.055,z:best.z+DY[best.f]*.055,f:best.f})}}
  buildGateFrame(F,at);buildWindows(F);
  cellMeshes=ch.map(o=>[[o.w,matWall],[o.f,matFloor],[o.c,matCeil],[o.p,matProp]].filter(([p])=>p.n()).map(([p,m])=>{const me=new THREE.Mesh(p.geo(),m);me.receiveShadow=true;me.castShadow=m===matProp||m===matWall;me.matrixAutoUpdate=false;world.add(me);return me}));F.cw=cw;F.cd=cd;
  lgBuild();buildDoors(F);buildLamps(F);buildSigns(F);
  const S=F.regs[F.start];{let bx=S.x+S.w/2,bz=S.z+S.d/2,b=99;for(let z=S.z;z<S.z+S.d;z++)for(let x=S.x;x<S.x+S.w;x++){const q=Math.hypot(x+.5-S.x-S.w/2,z+.5-S.z-S.d/2);if(!cov[z*W+x]&&q<b){b=q;bx=x+.5;bz=z+.5}}
    const d=F.doors[S.doors[0]];START={x:bx,z:bz,yaw:Math.atan2(-(d.cx-bx),-(d.cz-bz))}}
  // the menu looks down the longest corridor
  {let b=null,bl=0;for(const R of F.regs)if(R.k==='hall'&&R.seg){const L=Math.max(R.w,R.d);if(L>bl&&!F.windows.every(w=>w.reg!==R.i)){bl=L;b=R}}b=b||F.regs.find(R=>R.k==='hall'&&R.seg);const al=b.w>b.d;MENUCAM={x:al?b.x+.6:b.x+1.1,z:al?b.z+1.1:b.z+.6,yaw:al?-Math.PI/2:Math.PI,al,len:bl}}
  powerFx(false,0);FX.shadow=true}

// ---------- furniture ----------
function buildProp(F,p,T){const xs=p.cells.map(c=>c[0]),zs=p.cells.map(c=>c[1]),x0=Math.min(...xs),z0=Math.min(...zs),x1=Math.max(...xs)+1,z1=Math.max(...zs)+1,r=rng((p.s*1e9)|0),f=p.f||0,cx=x0+.5,cz=z0+.5,bx=cx-DX[f]*.5,bz=cz-DY[f]*.5,al=x1-x0>=z1-z0,k=p.kind,led=(x,y,z,c)=>F.leds.push([x,y,z,c]);F.leds=F.leds||[];
  const fb=(r0,r1,y0,y1,o0,o1,h)=>T.fbox(bx,bz,f,r0,r1,y0,y1,o0,o1,h);
  const island=(top,body,h,in_)=>{T.box(x0+in_,0,z0+in_,x1-in_,h-.05,z1-in_,body,'d');T.box(x0+.03,h-.05,z0+.03,x1-.03,h,z1-.03,top)};
  if(k==='counter'){island(0xb9c1c5,0x7d868b,1.05,.09);for(let x=x0;x<x1;x++)for(let z=z0;z<z1;z++){const u=r();if(u<.3){T.box(x+.3,1.05,z+.3,x+.62,1.05+.12+r()*.12,z+.62,0x9aa2a6)}else if(u<.5)T.box(x+.2,1.05,z+.25,x+.75,1.08,z+.7,0x5a6165);
        T.box(x+.12,.2,z+.06,x+.88,.24,z+.94,0x596166)}
      const m=al?[(x0+x1)/2,(z0+z1)/2]:[(x0+x1)/2,(z0+z1)/2];T.box(al?x0+.1:m[0]-.03,2.35,al?m[1]-.03:z0+.1,al?x1-.1:m[0]+.03,2.4,al?m[1]+.03:z1-.1,0x4b5256);   // a rail of hanging pans
      for(let i=0;i<(x1-x0+z1-z0-1)*2;i++){const u=.2+i*.5,a=al?x0+u:m[0],b=al?m[1]:z0+u;if((al?a<x1-.1:b<z1-.1)&&r()<.8){T.box(a-.015,2.1,b-.015,a+.015,2.36,b+.015,0x2d3235);T.box(a-.1,1.98,b-.1,a+.1,2.1,b+.1,r()<.5?0x3c4246:0x8b7355)}}}
  else if(k==='bench'||k==='sidebench'){island(0xe6e8e4,0xa8b0b0,1.02,.1);for(let x=x0;x<x1;x++)for(let z=z0;z<z1;z++){const u=r(),a=x+.5,b=z+.5;
        if(u<.35){T.box(a-.12,1.02,b-.14,a+.12,1.1,b+.14,0x30363a);T.box(a-.04,1.1,b-.1,a+.04,1.4,b-.02,0xc9cdca);T.box(a-.05,1.3,b-.08,a+.05,1.38,b+.12,0xc9cdca)}
        else if(u<.7){for(let i=0;i<4;i++){const q=a-.27+i*.18;T.box(q-.035,1.02,b-.035,q+.035,1.02+.14+r()*.1,b+.035,[0x5fae8c,0xb5a44a,0x7f9fc0,0x9a5a78][Math.floor(r()*4)])}led(a+.3,1.2,b,[.25,1,.7])}
        else if(u<.85){T.box(a-.2,1.02,b-.05,a+.2,1.34,b+.02,0x2b3033);led(a,1.18,b+.03,[.3,.8,1])}}}
  else if(k==='desk'||k==='desks'||k==='table'){const h=.98;T.box(x0+.06,h-.06,z0+.06,x1-.06,h,z1-.06,k==='table'?0xc9c2b0:0x9c8566);T.box(x0+.1,0,z0+.1,x0+.2,h-.06,z1-.1,0x5d6468,'d');T.box(x1-.2,0,z0+.1,x1-.1,h-.06,z1-.1,0x5d6468,'d');T.box(x0+.2,.3,(z0+z1)/2-.03,x1-.2,h-.06,(z0+z1)/2+.03,0x6b7276);
      for(let x=x0;x<x1;x++)for(let z=z0;z<z1;z++){if(k==='table'){T.box(x+.35,h,z+.35,x+.5,h+.1,z+.5,0xd8dad6);continue}if(r()<.75){T.box(x+.25,h,z+.4,x+.75,h+.36,z+.46,0x22272a);T.box(x+.45,h,z+.36,x+.55,h+.05,z+.5,0x22272a)}T.box(x+.15,h,z+.6,x+.38,h+.02,z+.85,0xe8e6dc);if(r()<.4)T.box(x+.6,h,z+.65,x+.8,h+.18,z+.8,0x7a3b2e)}}
  else if(k==='seat'){T.box(x0+.15,.42,z0+.3,x1-.15,.5,z1-.3,0x9c8566);T.box(x0+.25,0,z0+.4,x0+.35,.42,z1-.4,0x4b5256,'d');T.box(x1-.35,0,z0+.4,x1-.25,.42,z1-.4,0x4b5256,'d');T.box(x0+.3,.5,z0+.34,x0+.62,.92,z1-.34,0x39444a);T.box(x1-.6,.5,z0+.36,x1-.3,.8,z1-.36,0x6a5a3a)}
  else if(k==='crate'){const c=[0x8a7446,0x6f7a5c,0x76685a][Math.floor(r()*3)],h=.95+r()*.15;T.box(x0+.08,0,z0+.08,x1-.08,h,z1-.08,c,'d');for(const y of[.08,h-.14])T.box(x0+.05,y,z0+.05,x1-.05,y+.07,z1-.05,0x4a4234);T.box(x0+.3,h,z0+.25,x0+.75,h+.02,z0+.6,0xd6a01e)}
  else if(k==='locker'){fb(-.44,.44,0,2.12,0,.8,0x5d7a80);for(const q of[-.22,.22]){fb(q-.2,q+.2,.08,2.04,.8,.83,0x6d8b91);for(let i=0;i<4;i++)fb(q-.12,q+.12,1.62+i*.08,1.65+i*.08,.83,.84,0x1c2427);fb(q+.11,q+.14,1,1.16,.83,.87,0xc4cacc)}}
  else if(k==='fridge'||k==='cabinet'){const c=k==='fridge'?0xc7cdd0:0x9aa3a5;fb(-.45,.45,0,2.05,0,.78,c);fb(-.42,-.01,.08,1.98,.78,.81,c+0x080808);fb(.01,.42,.08,1.98,.78,.81,c+0x080808);fb(-.09,-.05,.9,1.25,.81,.86,0x3a4144);fb(.05,.09,.9,1.25,.81,.86,0x3a4144)}
  else if(k==='shelf'||k==='shelfrow'){const n=al?x1-x0:z1-z0;for(const y of[.12,.72,1.32,1.92])T.box(x0+.06,y,z0+.06,x1-.06,y+.05,z1-.06,0x5b6367);
      for(const [a,b] of[[x0+.06,z0+.06],[x1-.12,z0+.06],[x0+.06,z1-.12],[x1-.12,z1-.12]])T.box(a,0,b,a+.06,2.1,b+.06,0x3f464a,'d');
      for(let x=x0;x<x1;x++)for(let z=z0;z<z1;z++)for(const y of[.17,.77,1.37]){const m=1+Math.floor(r()*2);for(let i=0;i<m;i++){const w=.3+r()*.3,a=x+.12+i*.45*(al?1:0),b=z+.12+i*.45*(al?0:1);T.box(a,y,b,Math.min(x1-.1,a+w),y+.26+r()*.26,Math.min(z1-.1,b+(al?.7:w)),[0x8a7446,0x6c7f86,0x9c9484,0x56635a][Math.floor(r()*4)])}}
      T.box(al?x0+.1:(x0+x1)/2-.01,.1,al?(z0+z1)/2-.01:z0+.1,al?x1-.1:(x0+x1)/2+.01,1.95,al?(z0+z1)/2+.01:z1-.1,0x474e52)}
  else if(k==='nest'){T.box(x0+.05,0,z0+.05,x1-.05,.72,z1-.05,0x868f92,'d');T.box(x0+.1,.72,z0+.1,x1-.1,.78,z1-.1,0x7a6544);
      for(let x=x0;x<x1;x++)for(let z=z0;z<z1;z++)for(const [a,b] of[[.3,.3],[.7,.35],[.33,.72],[.72,.7]])if(r()<.85)F.eggs=(F.eggs||[]),F.eggs.push([x+a,.88,z+b,r()]);for(let x=x0;x<x1;x++)for(let z=z0;z<z1;z++)led(x+.5,.84,z+.5,[1,.55,.2])}
  else if(k==='tank'){fb(-.42,.42,0,.4,.05,.85,0x434a4e);fb(-.42,.42,2.05,2.4,.05,.85,0x434a4e);fb(-.34,.34,.4,2.05,.12,.78,0x2f6e5c);fb(-.12,.1,.7,1.7,.78,.785,0x1d3f38);led(cx,1.2,cz,[.2,.9,.6])}
  else if(k==='rack'){T.box(x0+.08,0,z0+.08,x1-.08,2.15,z1-.08,0x23282b,'d');for(let x=x0;x<x1;x++)for(let z=z0;z<z1;z++)for(let i=0;i<7;i++){const y=.25+i*.27;for(const s of[-1,1]){const u=[.2,.5,.8][Math.floor(r()*3)],c=r()<.7?[.2,1,.45]:r()<.6?[1,.6,.1]:[.3,.7,1];al?led(x+u,y,s>0?z1-.07:z0+.07,c):led(s>0?x1-.07:x0+.07,y,z+u,c)}}
      for(let i=0;i<8;i++)T.box(x0+.06,.12+i*.27,z0+.06,x1-.06,.14+i*.27,z1-.06,0x3a4145)}
  else if(k==='cage'){fb(-.48,.48,0,.12,.02,.95,0x3a4144);fb(-.48,.48,2.2,2.32,.02,.95,0x3a4144);for(let i=0;i<7;i++){const q=-.45+i*.15;if(r()<.8)fb(q-.02,q+.02,.12,2.2,.9,.94,0x6b7276)}for(const s of[-.46,.46])for(let i=0;i<5;i++)fb(s-.02,s+.02,.12,2.2,.08+i*.2,.12+i*.2,0x6b7276);fb(-.3,.25,.12,.2,.2,.7,0x7a6544)}
  else if(k==='breaker'){fb(-.48,.48,.25,2.15,0,.5,0x4a5358);fb(-.42,.42,.35,2.05,.5,.54,0x5f6a70);fb(-.36,.36,1.75,1.98,.54,.55,0xd6a01e);for(let i=0;i<6;i++)fb(-.34+(i%3)*.12,-.27+(i%3)*.12,.5+(i/3|0)*.18,.62+(i/3|0)*.18,.54,.58,0x22272a);fb(.08,.34,.85,1.55,.54,.56,0x1f2426);led(cx-DX[f]*.5+DX[f]*.57+-DY[f]*-.2,1.66,cz-DY[f]*.5+DY[f]*.57+DX[f]*-.2,[1,.2,.1])}
  else if(k==='generator'){T.box(x0+.1,0,z0+.1,x1-.1,.3,z1-.1,0x33393c,'d');T.box(x0+.18,.3,z0+.18,x1-.18,1.55,z1-.18,0x6d7a4e);for(let i=0;i<4;i++)T.box(x0+.15,.45+i*.26,z0+.15,x1-.15,.52+i*.26,z1-.15,0x4d5738);T.box((x0+x1)/2-.16,1.55,(z0+z1)/2-.16,(x0+x1)/2+.16,FH,(z0+z1)/2+.16,0x555d61);T.box(x0+.3,1.55,z0+.3,x1-.3,1.85,z1-.3,0x3f464a)}
  else if(k==='pipes'){for(const q of[-.3,0,.3])fb(q-.09,q+.09,0,FH,.12,.3,[0x8a5a3a,0x6b7276,0x4f6b74][Math.round((q+.3)/.3)]);fb(-.42,.42,1.1,1.25,.08,.36,0x3a4144);fb(-.1,.1,1.4,1.6,.3,.42,0xb03a2a)}}

// ---------- the gate ----------
const GCOL=0x5e686d;
function buildGateFrame(F,at){const g=F.gate,T=at(g.cx|0,g.cz|0).p,rx=g.al?1:0,rz=g.al?0:1,y=3.4;
  const bar=(r0,r1,y0,y1,o0,o1,h)=>{const a=[g.cx+rx*r0+Math.abs(g.dx)*o0,g.cz+rz*r0+Math.abs(g.dz)*o0],b=[g.cx+rx*r1+Math.abs(g.dx)*o1,g.cz+rz*r1+Math.abs(g.dz)*o1];T.box(Math.min(a[0],b[0]),y0,Math.min(a[1],b[1]),Math.max(a[0],b[0]),y1,Math.max(a[1],b[1]),h)};
  bar(-2.02,-1.86,0,y,-.62,.62,0x2b3033);bar(1.86,2.02,0,y,-.62,.62,0x2b3033);bar(-2,2,y-.14,y,-.62,.62,0x2b3033);
  for(let i=0;i<8;i++){bar(-2.3,-2.02,i*.42,i*.42+.21,-.56,.56,i&1?0xd6a01e:0x1c1c1c);bar(2.02,2.3,i*.42,i*.42+.21,-.56,.56,i&1?0xd6a01e:0x1c1c1c)}
  // the control post beside it, inside
  g.px=g.cx+rx*2.75-g.dx*.5;g.pz=g.cz+rz*2.75-g.dz*.5;const f=g.dz<0?2:g.dz>0?0:g.dx>0?3:1;T.fbox(g.px,g.pz,f,-.2,.2,.95,1.65,0,.12,0x2b3033);T.fbox(g.px,g.pz,f,-.15,.15,1.32,1.6,.12,.13,0xd6a01e);g.f=f;
  const G_=new THREE.Group();G_.position.set(g.cx,0,g.cz);G_.rotation.y=g.al?0:Math.PI/2;world.add(G_);GATEO.g=G_;
  const P=pile();for(let i=0;i<5;i++){P.box(-1.9,i*.66+.03,-.13,1.9,i*.66+.63,.13,GCOL);P.box(-1.9,i*.66+.26,-.17,1.9,i*.66+.4,.17,0x444c50)}for(const x of[-1.2,0,1.2])P.box(x-.09,0,-.2,x+.09,3.3,.2,0x39403f);for(let i=0;i<14;i++)P.box(-1.9+i*.27,.03,-.19,-1.9+i*.27+.135,.26,.19,i&1?0x1c1c1c:0xd6a01e);
  const m=new THREE.Mesh(P.geo(),matProp);m.castShadow=m.receiveShadow=true;G_.add(m);GATEO.m=m;m.userData.gate=true;
  // outside: a loading apron under a night sky, seen once it's open
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(g.sky*2,13),new THREE.MeshBasicMaterial({map:texNight,fog:false}));sky.position.set(g.cx+g.dx*7.6,4.6,g.cz+g.dz*7.6);sky.rotation.y=Math.atan2(-g.dx,-g.dz);world.add(sky);
  const L=new THREE.PointLight(0x9fc0ff,0,13,1.2);L.position.set(g.cx+g.dx*4,3.2,g.cz+g.dz*4);world.add(L);GATEO.L=L;
  const lm=new THREE.MeshBasicMaterial({color:0x501008});GATEO.lm=lm;for(const s of[-1,1]){const b=new THREE.Mesh(new THREE.BoxGeometry(.24,.16,.2),lm);b.position.set(g.cx+rx*s*1.4-g.dx*.6,3.62,g.cz+rz*s*1.4-g.dz*.6);world.add(b)}
  const pb=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,.06),lm);pb.position.set(g.px+DX[f]*.15,1.15,g.pz+DY[f]*.15);pb.rotation.y=DX[f]?Math.PI/2:0;world.add(pb)}
const texNight=tex2(256,128,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#0b1530');q.addColorStop(.6,'#3c5a86');q.addColorStop(1,'#8fb0cc');g.fillStyle=q;g.fillRect(0,0,w,h);for(let i=0;i<70;i++){g.fillStyle='rgba(230,240,255,'+(.3+tr()*.6).toFixed(2)+')';g.fillRect(tr()*w|0,tr()*h*.5|0,1,1)}
  g.fillStyle='#eef4ff';g.beginPath();g.arc(176,26,9,0,7);g.fill();for(let k=0;k<3;k++){g.fillStyle=['#24405a','#14283a','#070f16'][k];const b=70+k*16;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=4)g.lineTo(x,b-tr()*14-10*Math.sin(x*.05+k*2)*Math.sin(x*.021+k));g.lineTo(w,h);g.fill();
    for(let i=0;i<7-k;i++){const x=tr()*w,t=b-14-tr()*20;g.fillRect(x,t,2+k,h);for(let a=0;a<7;a++){const s=a/6*Math.PI*2;g.beginPath();g.moveTo(x+1,t);g.lineTo(x+Math.cos(s)*(12+k*4),t+Math.sin(s)*6+4);g.lineTo(x+1,t+3);g.fill()}}}});

// ---------- high windows (they break) ----------
const winGlass=new THREE.MeshBasicMaterial({color:0x2b4566,transparent:true,opacity:.95}),winHole=new THREE.MeshBasicMaterial({color:0x05080d}),winG=new THREE.PlaneGeometry(1.7,.95),shardG=new THREE.CircleGeometry(.16,3);winG.userData={};
function buildWindows(F){const P=pile();F.windows.forEach(w=>{const f=w.f;for(const [r0,r1,y0,y1] of[[-.95,.95,2.5,2.62],[-.95,.95,3.55,3.67],[-.95,-.85,2.5,3.67],[.85,.95,2.5,3.67],[-.03,.03,2.62,3.55]])P.fbox(w.x,w.z,f,r0,r1,y0,y1,0,.09,0x3b4246);
    const m=new THREE.Mesh(winG,winGlass);m.userData.keep=true;m.position.set(w.x+DX[f]*.03,3.08,w.z+DY[f]*.03);m.rotation.y=Math.atan2(DX[f],DY[f]);world.add(m);FX.wins.push({m,w,broken:false,sh:null})});
  const g=new THREE.Mesh(P.geo(),matProp);g.receiveShadow=true;world.add(g)}
// smash window i: the glass goes dark and shards rain down
function winBreak(i,quiet){const o=FX.wins[i];if(!o||o.broken)return;o.broken=true;o.m.material=winHole;const {w}=o,nx=DX[w.f],nz=DY[w.f];
  for(let k=0;k<7;k++){const s=new THREE.Mesh(shardG,winGlass);s.userData.keep=true;const e=k/7*6.28;s.position.set(w.x+nx*.04+-nz*Math.cos(e)*.74,3.08+Math.sin(e)*.4,w.z+nz*.04+nx*Math.cos(e)*.74);s.rotation.set(0,Math.atan2(nx,nz),0);s.rotateZ(e+2);world.add(s)}
  if(quiet)return;const n=46,p=new Float32Array(n*3),v=[];for(let k=0;k<n;k++){const a=(Math.random()-.5)*1.5;p[k*3]=w.x+nx*.1-nz*a;p[k*3+1]=2.7+Math.random()*.9;p[k*3+2]=w.z+nz*.1+nx*a;const sp=1+Math.random()*3.4;v.push(nx*sp+(Math.random()-.5)*1.6,Math.random()*1.6,nz*sp+(Math.random()-.5)*1.6)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const pt=new THREE.Points(g,new THREE.PointsMaterial({color:0xb8d4f0,size:.035}));pt.frustumCulled=false;world.add(pt);SHARDS.push({pt,p,v,t:0})}
const SHARDS=[];
function shardTick(dt){for(let i=SHARDS.length-1;i>=0;i--){const s=SHARDS[i];s.t+=dt;if(s.t>9){if(s.pt.parent)s.pt.parent.remove(s.pt);s.pt.geometry.dispose();SHARDS.splice(i,1);continue}if(s.t>2)continue;for(let k=0;k<s.v.length;k+=3){if(s.p[k+1]<=.03)continue;s.v[k+1]-=9.8*dt;s.p[k]+=s.v[k]*dt;s.p[k+1]=Math.max(.02,s.p[k+1]+s.v[k+1]*dt);s.p[k+2]+=s.v[k+2]*dt}s.pt.geometry.attributes.position.needsUpdate=true}}

// ---------- sliding doors ----------
function buildDoors(F){const mk=(w)=>{const h=w/2,g=new THREE.BoxGeometry(h,DH-.1,.15),uv=g.attributes.uv;return g};const G2={2:mk(2),3:mk(3)};
  for(const d of F.doors){d.leaf=[];for(const s of[-1,1]){const m=new THREE.Mesh(G2[d.w],matDoor);m.castShadow=m.receiveShadow=true;m.rotation.y=d.ax?Math.PI/2:0;m.userData.door=d.i;world.add(m);d.leaf.push(m);doorMeshes.push(m)}doorPose(d)}
  const im=new THREE.InstancedMesh(new THREE.BoxGeometry(.11,.11,.05),new THREE.MeshBasicMaterial(),FX.btn.length),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();FX.btn.forEach((b,i)=>{e.set(0,DX[b.f]?Math.PI/2:0,0);m4.compose(new THREE.Vector3(b.x,1.3,b.z),q.setFromEuler(e),new THREE.Vector3(1,1,1));im.setMatrixAt(i,m4);im.setColorAt(i,BTNC[F.doors[b.d].open?1:0])});im.frustumCulled=false;world.add(im);FX.btnM=im}
const BTNC=[new THREE.Color(0xff3a1e),new THREE.Color(0x4dff7a),new THREE.Color(0xffc23a)];
function doorPose(d){const h=d.w/2,o=h/2+(h-.06)*sm(0,1,d.k);d.leaf.forEach((m,j)=>{const s=j?1:-1;m.position.set(d.ax?d.cx:d.cx+s*o,(DH-.1)/2,d.ax?d.cz+s*o:d.cz)})}
function doorBtn(d,c){FX.btn.forEach((b,i)=>{if(b.d===d.i)FX.btnM.setColorAt(i,BTNC[c])});FX.btnM.instanceColor.needsUpdate=true}
const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
// is someone or something standing in the doorway?
function doorBlocked(d){const inD=(x,z,r)=>Math.abs(x-d.cx)<(d.ax?.5+r*.3:d.w/2)&&Math.abs(z-d.cz)<(d.ax?d.w/2:.5+r*.3);if((G.phase==='play'||G.phase==='paused')&&!G.hide&&inD(P.x,P.z,.3))return true;
  for(const p of NET.peers.values())if(peerOn(p)&&inD(p.st.x,p.st.z,.3))return true;return RAPS.some(r=>r.on&&inD(r.x,r.z,.9))}
function doorSet(i,o,quiet){const d=M.doors[i];if(!d||d.open===o)return false;d.open=o;d.t0=T;doorVer++;doorBtn(d,o?1:0);if(!quiet)sfx(o?'doorOpen':'doorShut',d.cx,1.3,d.cz,{vol:.75});return true}
function doorsTick(dt){for(const d of M.doors){const t=d.open?1:0;if(d.k===t)continue;const was=d.k>=.5;d.k=clamp(d.k+Math.sign(t-d.k)*DOOR.speed*dt,0,1);doorPose(d);if(d.k>=.5!==was)lgDoor(d.cx,d.cz)}}

// ---------- lamps ----------
function buildLamps(F){const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),one=new THREE.Vector3(1,1,1),v=new THREE.Vector3(),by=k=>F.lamps.filter(l=>k.includes(l.k));
  const inst=(g,m,L,y,rot)=>{const im=new THREE.InstancedMesh(g,m,Math.max(1,L.length));im.count=L.length;L.forEach((l,i)=>{e.set(0,rot&&!l.al?Math.PI/2:0,0);m4.compose(v.set(l.x,y,l.z),q.setFromEuler(e),one);im.setMatrixAt(i,m4)});im.frustumCulled=false;world.add(im);return im};
  const dome=new THREE.CylinderGeometry(.1,.15,.17,8),base=new THREE.CylinderGeometry(.2,.2,.05,8);
  FX.beaconR=new THREE.MeshBasicMaterial({color:0x300402});FX.beaconY=new THREE.MeshBasicMaterial({color:0x302002});inst(dome,FX.beaconR,by([0]),FH-.14);inst(dome,FX.beaconY,by([1]),FH-.14);inst(base,matProp0,by([0,1]),FH-.03);
  FX.tl=by([2,3]);FX.tubes=inst(new THREE.BoxGeometry(1.3,.05,.2),new THREE.MeshBasicMaterial({fog:true}),FX.tl,FH-.05,true);FX.tl.forEach((l,i)=>FX.tubes.setColorAt(i,TUBEC[0]));inst(new THREE.BoxGeometry(1.4,.05,.3),matProp0,FX.tl,FH-.01,true);FX.wave=0;
  // little lights on machines
  const L=F.leds||[],n=L.length;if(n){const p=new Float32Array(n*3),c=new Float32Array(n*3);L.forEach((l,i)=>{p.set(l.slice(0,3),i*3);c.set(l[3],i*3)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));world.add(new THREE.Points(g,new THREE.PointsMaterial({size:.035,vertexColors:true})))}
  const E=F.eggs||[];if(E.length){const im=new THREE.InstancedMesh(new THREE.SphereGeometry(.13,7,6),matEgg,E.length);E.forEach((g,i)=>{e.set(g[3]-.5,g[3]*6,(g[3]*7%1)-.5);m4.compose(v.set(g[0],g[1],g[2]),q.setFromEuler(e),new THREE.Vector3(1,1.32,1));im.setMatrixAt(i,m4)});im.frustumCulled=false;world.add(im)}}
const TUBEC=[new THREE.Color(0x2a2e2e),new THREE.Color(0xf4fffb)],matProp0=phong({color:0x6b7276,shininess:20}),matEgg=phong({color:0xd8cba6,shininess:30,flatShading:true,emissive:0x2a1404});
// beacons flash while the power's out; once it's on, light spreads out from the power room
function powerFx(on,since){const A=LG.u.lgA.value,w=LG.u.lgW.value;
  if(!on){const a=Math.pow(Math.max(0,Math.sin(T*2.7)),1.6),b=Math.pow(Math.max(0,Math.sin(T*2.7+Math.PI)),1.6);A.set(.1+1.05*a,.09+.8*b,0,0);w.z=-1;FX.beaconR.color.setRGB(.2+a,.02+.12*a,.01+.05*a);FX.beaconY.color.setRGB(.2+b,.12+.6*b,.02+.1*b);return}
  const b=M.breaker;w.set(b.x,b.z,since*POWER.wave);const st=since<.5?0:1,buzz=.96+.04*Math.sin(T*53),bad=Math.sin(T*1.7)+Math.sin(T*4.3+1)>.9?(Math.random()<.5?.15:.9):1;A.set(.1*Math.max(0,1-since),.1*Math.max(0,1-since),st*buzz,st*bad);
  FX.beaconR.color.setRGB(.16,.02,.01);FX.beaconY.color.setRGB(.16,.1,.02);
  const R=since*POWER.wave;if(FX.wave<200||bad!==FX.bad){const o=FX.wave;FX.wave=R;let heard=0;FX.tl.forEach((l,i)=>{const d=Math.hypot(l.x-b.x,l.z-b.z),lit=d<R;if(lit&&d>=o&&heard<3&&Math.hypot(l.x-P.x,l.z-P.z)<14&&since<12){heard++;sfx('tubeOn',l.x,FH,l.z,{vol:.5})}FX.tubes.setColorAt(i,TUBEC[lit&&(l.k===2||bad>.5)?1:0])});FX.tubes.instanceColor.needsUpdate=true;FX.bad=bad}}

// ---------- signs over the doors ----------
function buildSigns(F){const L=[];for(const d of F.doors)for(const s of[-1,1]){const x=Math.floor(d.ax?d.cx+s:d.cx),z=Math.floor(d.ax?d.cz:d.cz+s),mine=F.reg[z*F.W+x],o=mine===d.a?d.b:d.a,R=F.regs[o];if(!R||!R.sign)continue;L.push({t:R.sign,x:d.ax?d.cx+s*.52:d.cx,z:d.ax?d.cz:d.cz+s*.52,r:d.ax?(s>0?Math.PI/2:-Math.PI/2):(s>0?0:Math.PI),pw:R.t==='power'})}
  {const g=F.gate;L.push({t:'EXIT',x:g.cx-g.dx*.52,z:g.cz-g.dz*.52,r:Math.atan2(-g.dx,-g.dz),y:3.74,ex:1})}
  const names=[...new Set(L.map(l=>l.t))],rows=Math.max(1,names.length),c=document.createElement('canvas');c.width=128;c.height=rows*24;const g=c.getContext('2d');
  names.forEach((n,i)=>{const pw=n==='POWER',ex=n==='EXIT';g.fillStyle=pw?'#d6a01e':ex?'#1f7a45':'#23323a';g.fillRect(0,i*24,128,24);g.fillStyle=pw?'#15130c':'#e8eee9';g.fillRect(3,i*24+2,122,1);g.fillRect(3,i*24+21,122,1);g.font='bold 15px monospace';g.textAlign='center';g.fillText(n,64,i*24+17)});
  const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;
  const P=pile();for(const l of L){const i=names.indexOf(l.t),y=l.y||DH+.28,rx=Math.cos(l.r),rz=-Math.sin(l.r),nx=Math.sin(l.r),nz=Math.cos(l.r),w=.72,h=.135,v0=1-(i+1)/rows,v1=1-i/rows,p=(a,b)=>[l.x+rx*a+nx*.01,y+b,l.z+rz*a+nz*.01];P.q(p(-w,-h),p(w,-h),p(w,h),p(-w,h),[nx,0,nz],[[0,v0],[1,v0],[1,v1],[0,v1]])}
  const m=new THREE.Mesh(P.geo(),phong({map:t,emissiveMap:t,emissive:0x3a3a3a,shininess:5}));world.add(m)}

// ================= walking into things =================
const cellAt=(x,z)=>{const i=Math.floor(x),j=Math.floor(z);return !M||i<0||j<0||i>=M.W||j>=M.D?-1:j*M.W+i};
const solidC=(i,j)=>{const c=j*M.W+i;return i<0||j<0||i>=M.W||j>=M.D||!M.open[c]||M.cov[c]>0||(M.reg[c]===-3&&GATEO.k<.55)};
function ceilingAt(x,z){const c=cellAt(x,z);return c>=0&&M.dcell[c]>=0?DH:FH}
// how far the nearest solid thing is, minus your own radius (negative: you're inside it)
function clearance(x,z,r){let d=9;const i0=Math.floor(x),j0=Math.floor(z);
  for(let j=j0-1;j<=j0+1;j++)for(let i=i0-1;i<=i0+1;i++){if(solidC(i,j)){const dx=Math.max(i-x,0,x-i-1),dz=Math.max(j-z,0,z-j-1),dd=dx||dz?Math.hypot(dx,dz):-Math.min(x-i,i+1-x,z-j,j+1-z);if(dd<d)d=dd}
      else{const k=M.dcell[j*M.W+i];if(k>=0&&M.doors[k].k<.8){const D=M.doors[k],x0=D.ax?D.cx-.1:i,x1=D.ax?D.cx+.1:i+1,z0=D.ax?j:D.cz-.1,z1=D.ax?j+1:D.cz+.1,dx=Math.max(x0-x,0,x-x1),dz=Math.max(z0-z,0,z-z1),dd=dx||dz?Math.hypot(dx,dz):-Math.min(x-x0,x1-x,z-z0,z1-z);if(dd<d)d=dd}}}
  return d-r}
const hits=(x,z,r)=>clearance(x,z,r||.3)<0;
function clrGrad(x,z,r){const e=.04,gx=clearance(x+e,z,r)-clearance(x-e,z,r),gz=clearance(x,z+e,r)-clearance(x,z-e,r),l=Math.hypot(gx,gz)||1;return[gx/l,gz/l]}
function resolve(p,r){let hit=false;for(let i=0;i<4;i++){const c=clearance(p.x,p.z,r);if(c>=0)break;hit=true;const g=clrGrad(p.x,p.z,r),k=Math.min(-c+.002,.25);p.x+=g[0]*k;p.z+=g[1]*k}return hit}
// sound and sight for the shared voice code: walls and shut doors stop it, furniture doesn't
const clearPath=(ax,az,bx,bz)=>planClear(ax,az,bx,bz,false);
function nearMeshes(){const F=M,i=Math.floor(P.x/CHUNK),j=Math.floor(P.z/CHUNK),out=[];for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const x=i+a,z=j+b;if(x>=0&&z>=0&&x<F.cw&&z<F.cd)out.push(...cellMeshes[z*F.cw+x])}for(const m of doorMeshes)if(Math.abs(m.position.x-P.x)<4&&Math.abs(m.position.z-P.z)<4)out.push(m);if(GATEO.m)out.push(GATEO.m);return out}

// ================= finding a way: walking distance from every cell to one spot =================
// Raptors walk downhill on this map. A shut door counts as a few extra metres, since they can open it.
const NAV={door:7,edge:.55};
const flowCache=new Map();
function flowTo(c){const F=M,key=c+'|'+doorVer;let f=flowCache.get(key);if(f)return f;const W=F.W,n=F.open.length;f=new Float32Array(n).fill(1e9);
  if(!NAV.cost||NAV.for!==F){NAV.for=F;NAV.cost=new Float32Array(n);for(let i=0;i<n;i++){if(!F.open[i]||F.cov[i])continue;let w=1;for(const m of[i-1,i+1,i-W,i+W])if(!F.open[m]||F.cov[m])w+=NAV.edge*(F.dcell[i]>=0?.2:1);NAV.cost[i]=w}}
  const cost=i=>{let w=NAV.cost[i];if(!w)return 0;if(F.reg[i]===-3&&GATEO.k<.55)return 0;const d=F.dcell[i];if(d>=0&&!F.doors[d].open)w+=NAV.door;return w};
  // buckets of quarter metres: a quick Dijkstra
  const Q=[],push=(i,v)=>{const b=Math.floor(v*4);(Q[b]||(Q[b]=[])).push(i)};if(c>=0){f[c]=0;push(c,0)}
  for(let b=0;b<Q.length;b++){const L=Q[b];if(!L)continue;for(let k=0;k<L.length;k++){const i=L[k],v=f[i];if(Math.floor(v*4)<b)continue;
      for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const m=i+dz*W+dx,w=cost(m);if(!w)continue;if(dx&&dz&&(!cost(i+dx)||!cost(i+dz*W)))continue;const nv=v+w*(dx&&dz?1.414:1);if(nv<f[m]-1e-4){f[m]=nv;push(m,nv)}}}}
  if(flowCache.size>28)flowCache.delete(flowCache.keys().next().value);flowCache.set(key,f);return f}
// the nearest cell you could stand in
function standCell(x,z){const c=cellAt(x,z);if(c<0)return -1;const ok=i=>M.open[i]&&!M.cov[i]&&!(M.reg[i]===-3&&GATEO.k<.55);if(ok(c))return c;let b=-1,bd=9;for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){const m=c+dz*M.W+dx;if(m<0||m>=M.open.length||!ok(m))continue;const d=Math.hypot(m%M.W+.5-x,(m/M.W|0)+.5-z);if(d<bd){bd=d;b=m}}return b}
const cellOf=(x,z)=>standCell(x,z);
// for the shared voice code: corners' worth of corridor between you and every cell (6 m each, shut doors count extra)
let _vd={k:'',a:null};function voiceDist(c){const k=c+'|'+doorVer;if(_vd.k===k)return _vd.a;const f=flowTo(c);_vd={k,a:new Proxy(f,{get:(t,i)=>{const v=t[i];return v>1e8?-1:Math.max(1,Math.round(v*.72/6))}})};return _vd.a}
