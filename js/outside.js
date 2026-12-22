// The cove, the rowboat, the ship, the sea and the sky.
// ================= outside: cove, sea, sky =================
const texSand=canvasTex(64,(g,s)=>{g.fillStyle='#6a6354';g.fillRect(0,0,s,s);const cs=['#7a7262','#5a5447','#837b69','#4d483e','#6f6858'];
  for(let i=0;i<700;i++){g.fillStyle=cs[Math.floor(sr()*cs.length)];g.fillRect(Math.floor(sr()*s),Math.floor(sr()*s),1,1)}
  g.strokeStyle='rgba(40,38,34,.35)';for(let i=0;i<5;i++){g.beginPath();const y=sr()*s;g.moveTo(0,y);for(let x=0;x<=s;x+=8)g.lineTo(x,y+Math.sin(x*.2+i)*2);g.stroke()}});
const texPlank=canvasTex(64,(g,s)=>{g.fillStyle='#5b4330';g.fillRect(0,0,s,s);for(let y=0;y<s;y+=8){g.fillStyle=sr()<.5?'#6a4f39':'#4f3a29';g.fillRect(0,y,s,7);g.fillStyle='#2a1e15';g.fillRect(0,y+7,s,1)}
  for(let i=0;i<120;i++){g.fillStyle='rgba(30,22,15,.35)';g.fillRect(Math.floor(sr()*s),Math.floor(sr()*s),3+Math.floor(sr()*6),1)}});
const matCliff=matRock.clone();matCliff.shadowSide=THREE.DoubleSide;
const matSand=new THREE.MeshPhongMaterial({map:texSand,color:0xb3a68e,shininess:6,specular:0x111111});
const matRoof=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide});
const matBoat=new THREE.MeshPhongMaterial({map:texPlank,color:0xc0ab94,shininess:8,side:THREE.DoubleSide,flatShading:true,vertexColors:true});
const matIron=new THREE.MeshPhongMaterial({color:0x2a2622,shininess:30,flatShading:true});
const MOON={az:.27,el:.38},moonL=new THREE.Vector3(Math.cos(MOON.el)*Math.cos(MOON.az),Math.sin(MOON.el),Math.cos(MOON.el)*Math.sin(MOON.az));
const moon=new THREE.SpotLight(0xa9bde6,1.05,0,.34,.5,1);moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);moon.shadow.camera.near=35;moon.shadow.camera.far=125;
moon.shadow.bias=-.0012;moon.shadow.normalBias=.06;moon.shadow.autoUpdate=false;scene.add(moon,moon.target);
const hemi=new THREE.HemisphereLight(0x40567e,0x0c0e12,0);scene.add(hemi);
const GLSLN='float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}';
const skyG=new THREE.Group();skyG.visible=false;scene.add(skyG);
const skyMat=new THREE.ShaderMaterial({uniforms:{mDir:{value:moonL.clone()},time:{value:0},vis:{value:1}},side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 mDir;uniform float time,vis;varying vec3 vD;'+GLSLN+`
  void main(){vec3 d=normalize(vD);float y=d.y;
    vec3 c=mix(vec3(.075,.105,.175),vec3(.010,.016,.040),pow(clamp(y,0.,1.),.5));
    if(y<0.)c=mix(vec3(.05,.07,.12),vec3(.012,.018,.03),clamp(-y*5.,0.,1.));
    float ang=acos(clamp(dot(d,mDir),-1.,1.));
    c+=vec3(.50,.58,.72)*(exp(-ang*ang*60.)*.30+exp(-ang*5.)*.09+exp(-ang*1.6)*.03);
    vec3 up=normalize(vec3(0.,1.,0.)-mDir*mDir.y),sd=cross(mDir,up),m2=normalize(mDir+(up*.55+sd*.8)*.034);
    float R=.036,a2=acos(clamp(dot(d,m2),-1.,1.)),disc=smoothstep(R,R*.86,ang),shd=smoothstep(R*.97,R*.82,a2),mo=disc*(1.-shd);
    c=mix(c,vec3(.05,.06,.08),disc*shd*.85);c+=vec3(1.,.96,.84)*mo*1.35;
    vec2 cp=d.xz/max(y+.12,.04)*.9+vec2(time*.006,0.);
    float cl=n2(cp*1.2)*.55+n2(cp*2.9+3.1)*.3+n2(cp*6.7)*.15;cl=smoothstep(.5,.82,cl)*smoothstep(0.,.2,y);
    vec3 clc=vec3(.045,.06,.09)+vec3(.45,.5,.6)*(exp(-ang*2.5)*.45+exp(-ang*ang*30.)*.6);
    c=mix(c,clc,cl*.72);gl_FragColor=vec4(c*vis,1.);}`});
{const dome=new THREE.Mesh(new THREE.SphereGeometry(480,32,20),skyMat);dome.renderOrder=-3;dome.frustumCulled=false;skyG.add(dome);
  const n=1100,p=new Float32Array(n*3),c=new Float32Array(n*3),r=rng(31337);let k=0;
  for(let i=0;i<n*4&&k<n;i++){const y=r()*.97+.03,a=r()*6.283,s=Math.sqrt(1-y*y),dx=s*Math.cos(a),dz=s*Math.sin(a);if(dx*moonL.x+y*moonL.y+dz*moonL.z>.97)continue;
    const b=(Math.pow(r(),3)*.85+.14)*(.35+.65*Math.min(1,y*4)),t=r();p.set([dx*455,y*455,dz*455],k*3);c.set([b*(.85+.15*t),b*.92,b*(1.05-.2*t)],k*3);k++}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p.slice(0,k*3),3));g.setAttribute('color',new THREE.BufferAttribute(c.slice(0,k*3),3));
  const st=new THREE.Points(g,new THREE.PointsMaterial({size:1.5,sizeAttenuation:false,vertexColors:true,fog:false,depthWrite:false,transparent:true}));st.renderOrder=-2;st.frustumCulled=false;skyG.add(st)}
const gladeMat=new THREE.ShaderMaterial({uniforms:{time:{value:0},vis:{value:1}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,side:THREE.DoubleSide,
  vertexShader:'attribute vec2 st;varying vec2 vS;void main(){vS=st;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float time,vis;varying vec2 vS;'+GLSLN+`
  void main(){float ac=exp(-vS.y*vS.y*3.2);
    float sp=n2(vec2(vS.y*14.,vS.x*700.-time*.9))*.6+n2(vec2(vS.y*40.,vS.x*1900.+time*1.4))*.4;
    float s=smoothstep(.5,.74,sp)*ac*smoothstep(0.,.12,vS.x)*(1.-.6*smoothstep(.5,1.,vS.x));
    gl_FragColor=vec4(vec3(.72,.8,.95)*(s*.9+ac*.06*smoothstep(0.,.3,vS.x))*vis,1.);}`});

function hullGeo(L,W,D,sheer,ns,nk,paint){const P=[],I=[],C=[],U=[];
  for(let i=0;i<=ns;i++){const t=i/ns,z=(t-.5)*L,a=(t-.42)/(t<.42?.62:.58),w=W/2*Math.sqrt(Math.max(0,1-a*a)),dd=D*(1-.55*Math.pow(t,4))*(.82+.18*Math.sin(Math.PI*t)),sh=sheer*Math.pow((t-.45)*2,2);
    for(let k=0;k<=nk;k++){const an=k/nk*Math.PI,y=sh-dd*Math.pow(Math.sin(an),.6);P.push(Math.cos(an)*w,y,z);U.push(z/1.2,y/.3);const pt=paint&&(k===0||k===nk);C.push(pt?.62:1,pt?.3:1,pt?.26:1)}}
  const r=nk+1;for(let i=0;i<ns;i++)for(let k=0;k<nk;k++){const a=i*r+k,b=a+1,c=a+r,d=c+1;I.push(a,c,b,b,c,d)}
  const ci=P.length/3;let sy=0;for(let k=0;k<=nk;k++)sy+=P[k*3+1];P.push(0,sy/r,-L/2);U.push(-L/2.4,0);C.push(1,1,1);for(let k=0;k<nk;k++)I.push(ci,k,k+1);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g}
function makeBoat(){const g=new THREE.Group(),L=3.3,W=1.25;g.rotation.order='YXZ';
  const hull=new THREE.Mesh(hullGeo(L,W,.5,.12,12,6,true),matBoat);hull.castShadow=hull.receiveShadow=true;g.add(hull);
  const bx=(w,h,d,m,x,y,z,ry)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.y=ry||0;o.castShadow=o.receiveShadow=true;g.add(o);return o};
  const plank=new THREE.MeshPhongMaterial({map:texPlank,color:0xa08a72,shininess:6,flatShading:true});
  bx(1.12,.05,.26,plank,0,-.15,-.66);bx(1.06,.05,.24,plank,0,-.15,.42);bx(.86,.04,.22,plank,0,-.12,-1.28);bx(.5,.03,1.9,plank,0,-.4,-.1);
  for(const s of[1,-1]){const oar=new THREE.Group();const sh=new THREE.Mesh(new THREE.CylinderGeometry(.022,.026,2.5,6),plank);oar.add(sh);
    const bl=new THREE.Mesh(new THREE.BoxGeometry(.13,.02,.55),plank);bl.position.y=1.2;bl.rotation.y=Math.PI/2;oar.add(bl);
    oar.rotation.set(Math.PI/2,0,s*.12);oar.position.set(s*.28,-.08,-.1);g.add(oar)}
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.045,.01,4,10),matIron);ring.position.set(0,.12,L/2-.12);ring.rotation.y=Math.PI/2;g.add(ring);
  const lan=new THREE.Group();lan.position.set(.2,-.08,-1.28);g.add(lan);
  lan.add(new THREE.Mesh(new THREE.CylinderGeometry(.06,.07,.03,8),matIron));const lgl=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.11,8),new THREE.MeshBasicMaterial({color:0x3a2a18}));lgl.position.y=.07;lan.add(lgl);
  const ltop=new THREE.Mesh(new THREE.ConeGeometry(.065,.06,8),matIron);ltop.position.y=.155;lan.add(ltop);
  // an invisible lid just above the waterline inside the hull: drawn after the boat but before the sea, it stops the sea showing inside
  {const yl=-.13,P=[],ns=24;for(let i=0;i<=ns;i++){const t=i/ns,z=(t-.5)*L,a=(t-.42)/(t<.42?.62:.58),w=W/2*Math.sqrt(Math.max(0,1-a*a)),dd=.5*(1-.55*Math.pow(t,4))*(.82+.18*Math.sin(Math.PI*t)),sh=.12*Math.pow((t-.45)*2,2),k=(sh-yl)/dd;
      const xh=k>=1?0:w*Math.cos(Math.asin(Math.pow(Math.max(0,k),1/.6)))*.97;P.push([z,xh])}
    const v=[];for(let i=0;i<ns;i++){const [z0,a0]=P[i],[z1,a1]=P[i+1];v.push(-a0,yl,z0,a0,yl,z0,a1,yl,z1,-a0,yl,z0,a1,yl,z1,-a1,yl,z1)}
    const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
    const lid=new THREE.Mesh(lg,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:true,transparent:true,side:THREE.DoubleSide}));lid.renderOrder=-1;g.add(lid)}
  return{g,bow:new THREE.Vector3(0,.13,L/2-.12)}}
function makeShip(){const g=new THREE.Group();g.rotation.order='YXZ';
  const B=c=>new THREE.MeshBasicMaterial({color:c}),dark=B(0x06080c),deck=B(0x0b0e14),sail=new THREE.MeshBasicMaterial({color:0x2f3440,side:THREE.DoubleSide}),furl=B(0x1c1f27),win=B(0xffa24e);
  const add=(geo,m,x,y,z,rx,ry,rz)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,rz||0);g.add(o);return o};
  add(hullGeo(26,7.4,5.2,1.8,14,7),dark,0,3.2,0);
  add(new THREE.BoxGeometry(6.2,3.2,6),deck,0,5.1,-10.2);add(new THREE.BoxGeometry(6.6,.3,6.4),dark,0,6.8,-10.2);add(new THREE.BoxGeometry(5,1.6,4.6),deck,0,4.5,9.8);
  for(const s of[1,-1]){for(let i=0;i<4;i++)add(new THREE.BoxGeometry(.06,.55,.42),win,s*3.12,5.2,-12.1+i*1.15);for(let i=0;i<6;i++)add(new THREE.BoxGeometry(.06,.32,.32),win,s*3.66,3.0,-5.5+i*2.4)}
  for(let i=0;i<3;i++)add(new THREE.BoxGeometry(.6,.62,.06),win,-1.3+i*1.3,5.2,-13.22);
  const lant=add(new THREE.SphereGeometry(.28,6,4),B(0xffcf88),0,7.9,-13.4);
  const masts=[[8.2,19],[0,23.5],[-7,16]];
  for(const [z,h] of masts){add(new THREE.CylinderGeometry(.2,.32,h,6),dark,0,3.2+h/2,z);
    const yds=h>18?[[.5,10.5],[.78,8],[.95,5.5]]:[[.55,7],[.85,5]];
    yds.forEach(([f,w],i)=>{const y=3.2+h*f,br=.35;add(new THREE.CylinderGeometry(.1,.1,w,5),dark,0,y,z,0,br,Math.PI/2);
      if(i===0)add(new THREE.CylinderGeometry(.3,.3,w*.9,5),furl,0,y+.1,z,0,br,Math.PI/2);
      else{const hh=(yds[i-1][0]-f)*h*.92,pg=new THREE.PlaneGeometry(w*.92,hh,6,4),pa=pg.attributes.position;
        for(let k=0;k<pa.count;k++){const px=pa.getX(k)/(w*.46),py=pa.getY(k)/(hh/2);pa.setZ(k,(1-px*px)*(1-.4*py)*.9)}pg.computeVertexNormals();
        add(pg,sail,0,y-hh/2,z,0,br,0)}})}
  add(new THREE.CylinderGeometry(.14,.22,10,5),dark,0,7,16.5,-1.15,0,0);
  const jib=new THREE.BufferGeometry();jib.setAttribute('position',new THREE.Float32BufferAttribute([0,10.6,20.5,0,4.9,13.2,0,19.5,8.6],3));add(jib,sail,0,0,0);
  const gaff=new THREE.BufferGeometry();gaff.setAttribute('position',new THREE.Float32BufferAttribute([0,6.5,-7.4,0,17,-7.4,0,13.5,-14.2,0,6.5,-7.4,0,13.5,-14.2,0,6.6,-14],3));add(gaff,sail,0,0,0);
  const flag=add(new THREE.PlaneGeometry(2.2,1.4),new THREE.MeshBasicMaterial({color:0x030304,side:THREE.DoubleSide}),0,27.4,-1.1);
  const lp=[],tie=(a,b)=>lp.push(...a,...b);
  for(const [z,h] of masts){const top=[0,3.2+h-.6,z];tie(top,[3.5,3.6,z-2.4]);tie(top,[-3.5,3.6,z-2.4]);tie(top,[3.5,3.6,z-1]);tie(top,[-3.5,3.6,z-1])}
  tie([0,21.8,8.2],[0,10.6,20.5]);tie([0,26,0],[0,21.8,8.2]);tie([0,26,0],[0,18.6,-7]);tie([0,18.6,-7],[0,7,-13.6]);
  const lg2=new THREE.BufferGeometry();lg2.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));g.add(new THREE.LineSegments(lg2,new THREE.LineBasicMaterial({color:0x05070a})));
  return{g,flag,lant}}

function polyOf(K,vals,sg){const poly=[],isX=[];for(let q=0;q<4;q++){const q2=(q+1)&3,a=vals[q]*sg,b=vals[q2]*sg;if(a>0){poly.push(K[q]);isX.push(0)}
  if((a>0)!==(b>0)){const t=a/(a-b);poly.push([K[q][0]+(K[q2][0]-K[q][0])*t,K[q][1]+(K[q2][1]-K[q][1])*t]);isX.push(1)}}return[poly,isX]}
function buildOutside(seedNum){
  const m=MOUTH,h=.5,U1=72,V1=50,nU=U1/h,nV=2*V1/h,n1=nV+1,O=new Float32Array((nU+1)*n1);outMeshes=[];PROPS.length=0;
  for(let iu=0;iu<=nU;iu++)for(let iv=0;iv<=nV;iv++)O[iu*n1+iv]=openO(iu*h,-V1+iv*h);
  const lowY=[-3,-1.5,...WL];
  const lev=(u,v)=>{const [x,z]=toW(u,v),H=cliffH(x,z),o=lowY.slice();for(let k=1;k<=6;k++)o.push(CEIL+(H-CEIL)*k/6);return o};
  const chunks=new Map(),chunk=(u,v)=>{const key=Math.floor(u/16)*64+Math.floor((v+V1)/16);let c=chunks.get(key);if(!c){c={W:{P:[],U:[]},F:{P:[],U:[]}};chunks.set(key,c)}return c};
  const R=[],back=[],RY=CEIL+.45;
  const quad=(T,a,b,c2,d,kind)=>{for(const q of[a,b,c2,a,c2,d]){T.P.push(q[0],q[1],q[2]);T.U.push(kind===2?q[2]/3:q[0]/3,q[1]/3)}};
  function wallCol(T,p,q,bk,from){let nu=-(q[1]-p[1]),nv=q[0]-p[0];const L=Math.hypot(nu,nv)||1;nu/=L;nv/=L;
    if(bk){if(nu<0){nu=-nu;nv=-nv}}else{const mu=(p[0]+q[0])/2,mv=(p[1]+q[1])/2;if(openO(mu+nu*.12,mv+nv*.12)<openO(mu-nu*.12,mv-nv*.12)){nu=-nu;nv=-nv}}
    const P=toW(p[0],p[1]),Q=toW(q[0],q[1]),nx=m.ox*nu+m.lx*nv,nz=m.oz*nu+m.lz*nv,dx=Q[0]-P[0],dz=Q[1]-P[1],fw=dx*nz-dz*nx>0;
    const A=fw?P:Q,Bq=fw?Q:P,ya=lev(...(fw?p:q)).slice(from||0),yb=lev(...(fw?q:p)).slice(from||0),kind=Math.abs(dx)>Math.abs(dz)?1:2;
    for(let k=0;k<ya.length-1;k++)quad(T,[A[0],ya[k],A[1]],[Bq[0],yb[k],Bq[1]],[Bq[0],yb[k+1],Bq[1]],[A[0],ya[k+1],A[1]],kind)}
  const triF=(T,a,b,c2)=>{const pts=[a,b,c2].map(([u,v])=>{const [x,z]=toW(u,v);return[x,beachY(u,v),z]});
    const cy=(pts[1][2]-pts[0][2])*(pts[2][0]-pts[0][0])-(pts[1][0]-pts[0][0])*(pts[2][2]-pts[0][2]);if(cy<=0){const t=pts[1];pts[1]=pts[2];pts[2]=t}
    for(const q of pts){T.P.push(q[0],q[1],q[2]);T.U.push(q[0]/3,q[2]/3)}};
  const rq=(u0,u1,v0,v1)=>{const a=toW(u0,v0),b=toW(u1,v0),c2=toW(u1,v1),d=toW(u0,v1);R.push(a[0],RY,a[1],b[0],RY,b[1],c2[0],RY,c2[1],a[0],RY,a[1],c2[0],RY,c2[1],d[0],RY,d[1])};
  for(let iu=0;iu<nU;iu++){let run=-1;
    for(let iv=0;iv<nV;iv++){const vals=[O[iu*n1+iv],O[(iu+1)*n1+iv],O[(iu+1)*n1+iv+1],O[iu*n1+iv+1]],uc=(iu+.5)*h,vc=-V1+(iv+.5)*h,nearR=uc<34&&Math.abs(vc)<34;
      if(vals[0]<=0&&vals[1]<=0&&vals[2]<=0&&vals[3]<=0){if(nearR){if(run<0)run=iv}else if(run>=0){rq(iu*h,(iu+1)*h,-V1+run*h,-V1+iv*h);run=-1}continue}
      if(run>=0){rq(iu*h,(iu+1)*h,-V1+run*h,-V1+iv*h);run=-1}
      const K=[[iu*h,-V1+iv*h],[(iu+1)*h,-V1+iv*h],[(iu+1)*h,-V1+(iv+1)*h],[iu*h,-V1+(iv+1)*h]],c=chunk(uc,vc),[poly,isX]=polyOf(K,vals,1);
      if(uc<26&&Math.abs(vc)<22)for(let k=1;k<poly.length-1;k++)triF(c.F,poly[0],poly[k],poly[k+1]);
      for(let k=0;k<poly.length;k++){const k2=(k+1)%poly.length;if(!(isX[k]&&isX[k2]))continue;const p=poly[k],q=poly[k2];
        if(p[0]===0&&q[0]===0)back.push([p[1],q[1]]);else wallCol(c.W,p,q)}
      if(nearR&&!(vals[0]>0&&vals[1]>0&&vals[2]>0&&vals[3]>0)){const [rp]=polyOf(K,vals,-1);for(let k=1;k<rp.length-1;k++)for(const q of[rp[0],rp[k],rp[k+1]]){const w=toW(q[0],q[1]);R.push(w[0],RY,w[1])}}}
    if(run>=0)rq(iu*h,(iu+1)*h,-V1+run*h,-V1+nV*h)}
  for(let [a,b] of back){if(a>b)[a,b]=[b,a];const T=chunk(.1,(a+b)/2).W;
    if(b<=m.ml||a>=m.mr)wallCol(T,[0,a],[0,b],true);else{if(a<m.ml)wallCol(T,[0,a],[0,m.ml],true);if(b>m.mr)wallCol(T,[0,m.mr],[0,b],true)}}
  {const T=chunk(.1,0).W;for(let k=0;k<m.pts.length-1;k++)wallCol(T,[0,m.pts[k]],[0,m.pts[k+1]],true,lowY.length-1)}
  rq(-40,0,-V1,V1);
  const og=new THREE.Group();world.add(og);
  const mkO=(T,mat,out,cast)=>{if(!T.P.length)return null;dispArr(T.P,out);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(T.P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T.U,2));g.computeVertexNormals();g.computeBoundingSphere();const me=new THREE.Mesh(g,mat);me.castShadow=cast;me.receiveShadow=true;og.add(me);return me};
  for(const c of chunks.values()){const w=mkO(c.W,matCliff,true,true),f=mkO(c.F,matSand,false,false);if(w)outMeshes.push(w);if(f)outMeshes.push(f)}
  {const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(R,3));rg.computeBoundingSphere();const roof=new THREE.Mesh(rg,matRoof);roof.castShadow=true;og.add(roof)}
  const cw=toW(6,0),md=[m.ox*moonL.x+m.lx*moonL.z,moonL.y,m.oz*moonL.x+m.lz*moonL.z];
  moon.position.set(cw[0]+md[0]*75,md[1]*75,cw[1]+md[2]*75);moon.target.position.set(cw[0],0,cw[1]);moon.target.updateMatrixWorld();moon.shadow.needsUpdate=true;
  skyG.rotation.y=m.th;
  // ---- props, in the local frame (x = u out to sea, z = v across) ----
  const lg=new THREE.Group();lg.position.set(m.ex,0,m.ez);lg.rotation.y=m.th;og.add(lg);
  const r=rng(seedNum^0x77aa),prop=(u,v,rad)=>{const [x,z]=toW(u,v);PROPS.push({x,z,r:rad})};
  const boat=makeBoat(),bh=[-1,.45],bl=Math.hypot(...bh),bu=7.25,bv=2.0;boat.g.rotation.y=Math.atan2(bh[0]/bl,bh[1]/bl);boat.g.position.set(bu,.24,bv);lg.add(boat.g);
  for(const s of[-1.1,0,1.1])prop(bu+bh[0]/bl*s,bv+bh[1]/bl*s,.58);
  const stake=new THREE.Mesh(new THREE.CylinderGeometry(.05,.07,1,6),new THREE.MeshPhongMaterial({map:texPlank,color:0x8a7560,flatShading:true}));stake.position.set(4.5,.38,3.9);stake.rotation.set(.12,0,-.15);stake.castShadow=true;lg.add(stake);prop(4.5,3.9,.12);
  const rope=[];const ropeMat=new THREE.MeshPhongMaterial({color:0x8d7b5c,flatShading:true});for(let i=0;i<10;i++){const s=new THREE.Mesh(cylG,ropeMat);s.castShadow=true;og.add(s);rope.push(s)}
  const pm=new THREE.MeshPhongMaterial({map:texPlank,color:0x9c8466,shininess:5,flatShading:true});
  const barrel=new THREE.Group();barrel.position.set(2.3,0,-3.6);lg.add(barrel);{const bd=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.82,10),pm);bd.position.y=.41;bd.scale.set(1,1,1);barrel.add(bd);
    const mid=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.5,10),pm);mid.position.y=.41;barrel.add(mid);for(const y of[.14,.68]){const band=new THREE.Mesh(new THREE.CylinderGeometry(.325,.325,.05,10),matIron);band.position.y=y;barrel.add(band)}
    barrel.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})}prop(2.3,-3.6,.4);
  const crate=new THREE.Mesh(new THREE.BoxGeometry(.75,.6,.6),pm);crate.position.set(3.1,.3,-4.45);crate.rotation.y=.5;crate.castShadow=crate.receiveShadow=true;lg.add(crate);prop(3.1,-4.45,.45);
  const crate2=new THREE.Mesh(new THREE.BoxGeometry(.5,.42,.46),pm);crate2.position.set(3.0,.81,-4.4);crate2.rotation.y=.9;crate2.castShadow=true;lg.add(crate2);
  const log=new THREE.Mesh(new THREE.CylinderGeometry(.12,.17,2.6,7),new THREE.MeshPhongMaterial({map:texPlank,color:0x7a6e60,shininess:3,specular:0x050505,flatShading:true}));log.position.set(5.4,.12,-4.3);log.rotation.set(0,.8,Math.PI/2);log.castShadow=log.receiveShadow=true;lg.add(log);prop(5.0,-4.0,.2);prop(5.8,-4.6,.2);
  {const rk=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),matRock,26),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),sc=new THREE.Vector3(),ps=new THREE.Vector3();let n=0;
    for(let t=0;t<400&&n<26;t++){const u=.6+r()*10,v=(r()-.5)*15,c=coveF(u,v);if(c<.15||c>1.5||u<.5)continue;const rad=.18+r()*.5;if(c<rad*.6)continue;const [x,z]=toW(u,v);
      e.set(r()*3,r()*3,r()*3);q.setFromEuler(e);sc.set(rad,rad*(.55+r()*.4),rad*(.8+r()*.4));ps.set(x,beachY(u,v)+rad*.15,z);m4.compose(ps,q,sc);rk.setMatrixAt(n++,m4);if(u<WALKU+.6&&rad>.3)PROPS.push({x,z,r:rad*.85})}
    rk.count=n;rk.castShadow=rk.receiveShadow=true;og.add(rk)}
  const ship=makeShip(),sh=[-.55,1];ship.g.rotation.y=Math.atan2(sh[0],sh[1]);ship.g.position.set(124,0,-21);lg.add(ship.g);
  const isl=new THREE.MeshBasicMaterial({color:0x0b1220,fog:false});
  for(const [u,v,rr,hh] of[[430,-170,70,14],[400,230,90,20],[560,60,50,9]]){const o=new THREE.Mesh(new THREE.ConeGeometry(rr,hh,9,1),isl);o.scale.set(1,1,.45);o.position.set(u,hh/2-4,v);o.rotation.y=r()*3;lg.add(o)}
  const gl=new THREE.BufferGeometry(),gp=[],gs=[],gi=[],ca=Math.cos(MOON.az),sa=Math.sin(MOON.az);
  for(let i=0;i<=24;i++){const t=i/24,s=14+t*t*560,w=1+s*.085;for(const k of[-1,1]){gp.push(ca*s-sa*w*k,0,sa*s+ca*w*k);gs.push(t,k)}if(i<24){const a=i*2;gi.push(a,a+2,a+1,a+1,a+2,a+3)}}
  gl.setAttribute('position',new THREE.Float32BufferAttribute(gp,3));gl.setAttribute('st',new THREE.Float32BufferAttribute(gs,2));gl.setIndex(gi);
  const glade=new THREE.Mesh(gl,gladeMat);glade.renderOrder=3;glade.frustumCulled=false;lg.add(glade);
  OUT={boat,ship,glade,rope,stake,lg};
}
const _ra=new THREE.Vector3(),_rb=new THREE.Vector3(),_rp=new THREE.Vector3(),_rq=new THREE.Vector3();
function updateOutside(){if(!OUT)return;const lv=G.level,b=OUT.boat.g,s=OUT.ship.g;
  b.position.y=lv+.3+Math.sin(T*1.25)*.035;b.rotation.z=Math.sin(T*1.05)*.045;b.rotation.x=Math.sin(T*.8+1)*.025;
  s.position.y=lv+.06+Math.sin(T*.35)*.18;s.rotation.z=Math.sin(T*.4)*.025;s.rotation.x=Math.sin(T*.27+2)*.012;OUT.ship.flag.rotation.y=Math.sin(T*1.7)*.3;
  OUT.glade.position.y=lv+.02;gladeMat.uniforms.time.value=T;skyMat.uniforms.time.value=T;
  OUT.lg.updateMatrixWorld(true);b.localToWorld(_ra.copy(OUT.boat.bow));OUT.stake.localToWorld(_rb.set(0,.42,0));
  const n=OUT.rope.length,L=_ra.distanceTo(_rb);for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n;
    _rp.lerpVectors(_ra,_rb,t0);_rp.y-=Math.sin(Math.PI*t0)*L*.09;_rq.lerpVectors(_ra,_rb,t1);_rq.y-=Math.sin(Math.PI*t1)*L*.09;seg(OUT.rope[i],_rp,_rq,.018)}}

