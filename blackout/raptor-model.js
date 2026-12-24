// The raptor: one skinned, low-poly mesh built in code, with a blocky striped hide painted into a small texture, and the pose it takes each frame.
// The legs are worked out from where the feet should be on the floor, so they plant and push instead of skating, and each footfall is
// reported back (onStep) so the claw clicks land with the foot.
const RM={hip:1.17,coat:[.41,.372,.30],pale:[.585,.545,.45],under:[.285,.262,.22],stripe:[.18,.168,.145],face:[.63,.385,.315],socket:[.05,.045,.04],claw:[.10,.085,.075],mouth:[.24,.07,.065],tooth:[.80,.75,.62],tile:.019};   // tile: size of one block of hide colour (m)
const RBN=['hips','t0','t1','t2','t3','t4','chest','n0','n1','n2','head','jaw','uaL','faL','haL','uaR','faR','haR','thL','shL','meL','toL','siL','thR','shR','meR','toR','siR'];
// the head is built level, then tipped nose-down onto the neck: x left, y up from the mouth line, z forward from the jaw hinge
const RHD={y:1.53,z:.80,tilt:.17,len:.87},rhd=(x,y,z)=>[x,RHD.y+y*Math.cos(RHD.tilt)-z*RHD.len*Math.sin(RHD.tilt),RHD.z+z*RHD.len*Math.cos(RHD.tilt)+y*Math.sin(RHD.tilt)];
// where each bone sits in the bind pose (x left, y up, z forward) and what it hangs from
const RBP={hips:[0,1.17,0],t0:[0,1.17,-.22,'hips'],t1:[0,1.15,-.52,'t0'],t2:[0,1.135,-.85,'t1'],t3:[0,1.11,-1.16,'t2'],t4:[0,1.085,-1.43,'t3'],chest:[0,1.21,.24,'hips'],n0:[0,1.29,.46,'chest'],n1:[0,1.43,.56,'n0'],n2:[0,1.55,.66,'n1'],head:[...rhd(0,.09,-.05),'n2'],jaw:[...rhd(0,-.005,.015),'head']};
for(const [S,s] of[['L',1],['R',-1]])Object.assign(RBP,{['ua'+S]:[.165*s,1.20,.40,'chest'],['fa'+S]:[.205*s,1.0,.33,'ua'+S],['ha'+S]:[.185*s,.90,.53,'fa'+S],
  ['th'+S]:[.14*s,1.14,0,'hips'],['sh'+S]:[.20*s,.76,.05,'th'+S],['me'+S]:[.205*s,.50,-.31,'sh'+S],['to'+S]:[.205*s,.075,-.14,'me'+S],['si'+S]:[.15*s,.13,-.09,'to'+S]});
const REYE=[.109,.158,.165];   // on the head, level
const raptorSkin=(()=>{const P=[],UV=[],SI=[],SW=[],bi=n=>RBN.indexOf(n),rr=rng(5150),TS=512,cv=document.createElement('canvas');cv.width=cv.height=TS;const cx=cv.getContext('2d'),im=cx.createImageData(TS,TS);let ax=0,ay=0,ah=0;
  const mix=(a,b,t)=>[0,1,2].map(i=>a[i]+(b[i]-a[i])*t),sm=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
  // a patch of the texture, painted by at(u,v) -> colour. Each texel is one flat block of hide
  const patch=(w,h,at)=>{w=Math.max(2,Math.round(w));h=Math.max(2,Math.round(h));if(ax+w>TS){ax=0;ay+=ah+1;ah=0}const X=ax,Y=ay;ax+=w+1;ah=Math.max(ah,h);if(Y+h>TS)throw new Error('raptor hide: texture full');
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){const c=at((i+.5)/w,(j+.5)/h),o=((Y+j)*TS+X+i)*4;for(let q=0;q<3;q++)im.data[o+q]=clamp(c[q],0,1)*255;im.data[o+3]=255}
    const e=.04;return(u,v)=>[(X+e+u*(w-2*e))/TS,(Y+e+v*(h-2*e))/TS]};
  const blotch=()=>.87+rr()*.26;
  // the hide. up: 1 along the spine, -1 under the belly
  const hide=(p,up,o)=>{o=o||{};const [x,y,z]=p,big=fbm(x*7+3,y*7,z*7,7),fine=fbm(x*24,y*24,z*24,3),back=sm(-.35,.75,up);
    let c=mix(RM.under,RM.coat,sm(-.75,-.1,up));c=mix(c,RM.pale,clamp((big-.42)*2.1,0,.75)*(.45+.55*back));
    const w=Math.sin((z*(o.f||68)-Math.abs(x)*14)+(big-.5)*5),st=sm(-.1,.9,w)*sm(.18,.5,fbm(x*5+9,y*5,z*9,11))*(o.s==null?1:o.s)*(.22+.78*back);c=mix(c,RM.stripe,st*.72);c=mix(c,RM.stripe,sm(.52,.78,1-fine)*.4);
    const k=blotch()*(.86+big*.3);return c.map(v=>v*k)};
  const tri=(a,b,c)=>{for(const v of[a,b,c]){P.push(...v.p);UV.push(...v.t);SI.push(v.b[0],v.b[1]||0,0,0);SW.push(1-(v.b[2]||0),v.b[2]||0,0,0)}};
  // a triangle, turned so it faces away from m
  const face=(a,b,c,m)=>{const e=[0,1,2].map(q=>b.p[q]-a.p[q]),f=[0,1,2].map(q=>c.p[q]-a.p[q]),n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];let d=0;for(let q=0;q<3;q++)d+=n[q]*((a.p[q]+b.p[q]+c.p[q])/3-m[q]);d<0?tri(a,c,b):tri(a,b,c)};
  const OCT=[[0,1],[.64,.76],[1,.08],[.74,-.62],[0,-1]],HEX=[[0,1],[.88,.52],[.88,-.48],[0,-1]],full=h=>[...h,...h.slice(1,-1).reverse().map(([x,y])=>[-x,y])];
  // a faceted tube through rings {c centre, w half-width, h half-height, b bone or [A,B,weight of B], pr half outline if it isn't the usual one}
  // col(p, up, i ring, ang round) paints it. o.px: blocks per metre
  const tube=(R,shape,col,o)=>{o=o||{};const rows=R.map((r,i)=>{const a=R[Math.max(0,i-1)].c,b=R[Math.min(R.length-1,i+1)].c,t=[0,1,2].map(q=>b[q]-a[q]),l=Math.hypot(...t)||1,T=t.map(v=>v/l),pr=full(r.pr||shape);
      let U=o.up||[0,T[2],-T[1]];const ul=Math.hypot(...U)||1;U=U.map(v=>v/ul);const bb=Array.isArray(r.b)?[bi(r.b[0]),bi(r.b[1]),r.b[2]]:[bi(r.b),0,0];
      return pr.map(([x,y])=>({p:[r.c[0]+x*r.w,r.c[1]+U[1]*y*r.h,r.c[2]+U[2]*y*r.h],b:bb,y}))}),n=rows[0].length,px=o.px||1/RM.tile;
    let L=[0];for(let i=1;i<R.length;i++)L.push(L[i-1]+Math.max(.01,Math.hypot(...[0,1,2].map(q=>R[i].c[q]-R[i-1].c[q]))));const tot=L[L.length-1],gir=Math.max(...rows.map(r=>r.reduce((q,v,i)=>q+Math.hypot(...[0,1,2].map(j=>v.p[j]-r[(i+1)%n].p[j])),0)));
    const rl=rows[Math.floor(rows.length/2)],us=[0];for(let j=0;j<n;j++)us.push(us[j]+Math.hypot(...[0,1,2].map(q=>rl[j].p[q]-rl[(j+1)%n].p[q])));for(let j=0;j<=n;j++)us[j]/=j<n?us[n]:1;us[n]=1;
    const at=(u,v)=>{const d=v*tot;let i=0;while(i<R.length-2&&d>L[i+1])i++;const f=clamp((d-L[i])/(L[i+1]-L[i]),0,1),k=Math.max(0,us.findIndex((q,j)=>j<n&&u<=us[j+1])),e=clamp((u-us[k])/(us[k+1]-us[k]),0,1),A=rows[i][k],B=rows[i][(k+1)%n],C=rows[i+1][k],D=rows[i+1][(k+1)%n],m=(a,b,c,d)=>(a+(b-a)*e)*(1-f)+(c+(d-c)*e)*f;
      return col([0,1,2].map(q=>m(A.p[q],B.p[q],C.p[q],D.p[q])),m(A.y,B.y,C.y,D.y),i+f,u)};
    const uv=patch(gir*px,tot*px,at),V=(i,k)=>Object.assign({},rows[i][k%n],{t:uv(us[k],L[i]/tot)});
    for(let i=0;i<rows.length-1;i++){const m=[0,1,2].map(q=>(R[i].c[q]+R[i+1].c[q])/2);for(let k=0;k<n;k++){const a=V(i,k),b=V(i,k+1),c=V(i+1,k+1),d=V(i+1,k);face(a,b,c,m);face(a,c,d,m)}}
    for(const i of[0,rows.length-1]){const j=i?i-1:1,m=R[j].c,z=Object.assign({},rows[i][0],{p:[0,1,2].map(q=>rows[i].reduce((v,e)=>v+e.p[q]/n,0)),t:uv(0,i?1:0)});for(let k=0;k<n;k++)face(V(i,k),V(i,k+1),z,m)}};
  const k=(y,z,w,h,b,x)=>({c:[x||0,y,z],w,h,b});
  // tail, body and neck in one piece: deep chest, narrow belly, a thick upright neck
  tube([k(1.06,-1.72,.005,.007,'t4'),k(1.085,-1.43,.028,.034,['t3','t4',.5]),k(1.11,-1.16,.046,.056,['t2','t3',.5]),k(1.13,-.85,.068,.084,['t1','t2',.5]),k(1.14,-.54,.098,.12,['t0','t1',.5]),k(1.135,-.27,.138,.165,['hips','t0',.5]),k(1.18,-.10,.175,.215,'hips'),k(1.20,.08,.188,.24,'hips'),k(1.22,.24,.202,.25,['hips','chest',.5]),k(1.245,.38,.192,.226,'chest'),k(1.30,.485,.152,.186,['chest','n0',.5]),k(1.41,.55,.116,.142,['n0','n1',.4]),k(1.53,.63,.103,.126,['n1','n2',.5]),k(1.62,.70,.10,.12,['n2','head',.4]),k(1.67,.79,.08,.085,'head')],OCT,(p,n)=>hide(p,n));
  // the skull: a flat-topped wedge with a hard brow line running from the nose to the back corner of the head. half outlines: crown, brow, cheek, lip, palate
  const HB=(z,top,brow,bw,ck,cy,lip)=>({c:rhd(0,0,z),w:1,h:1,b:'head',pr:[[0,top],[bw,brow],[ck,cy],[lip,0],[0,.004]]}),hUp=[0,Math.cos(RHD.tilt),Math.sin(RHD.tilt)];
  const loc=p=>{const y=p[1]-RHD.y,z=p[2]-RHD.z,c=Math.cos(RHD.tilt),s=Math.sin(RHD.tilt);return[p[0],y*c+z*s,(z*c-y*s)/RHD.len]};
  const headCol=(p,jaw)=>{const [x,y,z]=loc(p),sd=Math.abs(x),brow=.226-(z-.10)*.33,red=sm(.13,.33,z+(rr()-.5)*.05)*Math.max(sm(.03,-.035,y-brow+.035),sm(.36,.48,z)*.85);
    let c=hide(p,jaw?-.2:.35,{s:.35});if(!jaw&&y>brow-.012)c=mix(c,RM.pale.map(v=>v*blotch()),.45);c=mix(c,RM.face.map(v=>v*(.78+rr()*.44)),red*(jaw?.45:.92));
    if(!jaw&&y<brow+.004){const e=Math.hypot((z-REYE[2]-.012+(y-REYE[1])*-.55)*.78,(y-REYE[1])*1.15);c=mix(c,RM.socket,sm(.088,.038,e)*.94)}
    if(!jaw&&y<.012&&z<.5&&sd>.02)c=mix(c,RM.mouth,.45);if(!jaw&&Math.hypot(z-.492,(y-.05)*1.2)<.0145&&sd>.02)c=RM.socket;return c};
  tube([HB(-.09,.18,.165,.084,.094,.07,.06),HB(.0,.246,.236,.104,.118,.10,.086),HB(.09,.248,.238,.124,.12,.105,.094),HB(.19,.214,.206,.12,.098,.115,.09),HB(.30,.165,.158,.092,.090,.075,.080),HB(.42,.122,.112,.062,.072,.048,.067),HB(.51,.090,.078,.046,.056,.038,.052),HB(.545,.062,.052,.034,.042,.026,.036)],HEX,(p,n)=>n<.004&&Math.abs(p[0])<(loc(p)[2]>.5?.03:.05)?RM.mouth:headCol(p),{up:hUp,px:92});
  const JB=(z,d,w)=>({c:rhd(0,-.006,z),w:1,h:1,b:'jaw',pr:[[0,.0],[w*.92,.002],[w,-d*.45],[w*.55,-d],[0,-d*1.04]]});
  tube([JB(-.05,.07,.068),JB(.05,.084,.090),JB(.17,.064,.085),JB(.31,.050,.073),JB(.43,.046,.06),JB(.50,.038,.046),JB(.525,.02,.032)],OCT,(p,n)=>n>-.001?RM.mouth:headCol(p,1),{up:hUp,px:92});
  // flat colours for claws, teeth and tongue
  const flat=c=>{const f=patch(6,6,()=>c.map(v=>v*(.8+rr()*.4)));return f},fClaw=flat(RM.claw),fTooth=flat(RM.tooth),fTong=flat([.38,.14,.13]);
  // a thin curved spike through points, thickness r at the root, no texture detail
  const spike=(pts,r,uv,b,n)=>{n=n||4;const B=[bi(b),0,0],V=pts.map((c,i)=>{const a=pts[Math.max(0,i-1)],e=pts[Math.min(pts.length-1,i+1)],t=[0,1,2].map(q=>e[q]-a[q]),l=Math.hypot(...t),T=t.map(v=>v/l),X=Math.abs(T[0])>.8?[0,1,0]:[1,0,0],S=[T[1]*X[2]-T[2]*X[1],T[2]*X[0]-T[0]*X[2],T[0]*X[1]-T[1]*X[0]],sl=Math.hypot(...S),s=S.map(v=>v/sl),u=[T[1]*s[2]-T[2]*s[1],T[2]*s[0]-T[0]*s[2],T[0]*s[1]-T[1]*s[0]],R=r*(1-i/(pts.length-1)*.98);
      return Array.from({length:n},(_,j)=>{const g=j/n*6.2832+.785;return{p:[0,1,2].map(q=>c[q]+(s[q]*Math.cos(g)+u[q]*Math.sin(g))*R),b:B,t:uv(j/n,i/(pts.length-1))}})});
    for(let i=0;i<V.length-1;i++){const m=[0,1,2].map(q=>(pts[i][q]+pts[i+1][q])/2);for(let j=0;j<n;j++){const j2=(j+1)%n;face(V[i][j],V[i][j2],V[i+1][j2],m);face(V[i][j],V[i+1][j2],V[i+1][j],m)}}};
  spike([rhd(0,.0,.04),rhd(0,.006,.2),rhd(0,.004,.36)],.026,fTong,'jaw',5);
  const lipAt=(z,T)=>{for(let i=0;i<T.length-1;i++)if(z<=T[i+1][0])return T[i][1]+(T[i+1][1]-T[i][1])*(z-T[i][0])/(T[i+1][0]-T[i][0]);return T[T.length-1][1]};
  const LU=[[.09,.094],[.19,.09],[.30,.08],[.42,.067],[.51,.052],[.545,.036]],LD=[[.05,.082],[.17,.078],[.31,.067],[.43,.055],[.50,.042],[.525,.029]];
  for(const s of[1,-1]){
    for(let i=0;i<15;i++){const z=.13+i*.0285,l=.017+.013*Math.abs(Math.sin(i*2.1+.6));if(z>.54)break;const w=(lipAt(z,LU)-.006)*s;spike([rhd(w,.004,z),rhd(w,-l,z-.005)],.011,fTooth,'head',3)}
    for(let i=0;i<14;i++){const z=.13+i*.0285,l=.014+.011*Math.abs(Math.sin(i*1.7+1)),w=(lipAt(z,LD)-.008)*s;spike([rhd(w,-.012,z+.012),rhd(w,l-.004,z+.009)],.0095,fTooth,'jaw',3)}
    const S=s>0?'L':'R',q=n=>n+S,g=(x,y,z,w,h,b)=>({c:[x*s,y,z],w,h,b}),limb=(p,n)=>hide(p,p[1]>.45?.12:-.12,{s:.5,f:52});
    // hind leg: a big flat thigh, a full calf, a long shank down to a wide foot
    tube([g(.085,1.34,-.04,.04,.08,q('th')),g(.128,1.24,-.03,.088,.165,q('th')),g(.18,1.07,-.005,.112,.186,q('th')),g(.20,.90,.025,.10,.145,q('th')),g(.205,.775,.05,.084,.105,[q('th'),q('sh'),.5]),g(.207,.68,-.055,.084,.108,q('sh')),g(.206,.585,-.20,.057,.073,q('sh')),g(.205,.50,-.305,.064,.07,[q('sh'),q('me'),.5]),g(.205,.40,-.268,.055,.062,q('me')),g(.205,.23,-.20,.053,.06,q('me')),g(.205,.11,-.155,.064,.07,[q('me'),q('to'),.5]),g(.205,.025,-.135,.075,.078,q('to'))],HEX,limb);
    // three broad toes, each ending in a dark claw
    for(const [x0,x1,L] of[[0,.004,.235],[.036,.085,.185],[-.036,-.07,.18]]){const Z=-.14,b=q('to');tube([g(.205+x0,.055,Z,.044,.052,b),g(.205+(x0+x1)/2,.056,Z+L*.5,.039,.045,b),g(.205+x1*.95,.046,Z+L*.82,.036,.042,b),g(.205+x1,.036,Z+L,.026,.03,b)],HEX,(p,n)=>hide(p,-.2,{s:.4}).map(v=>v*.8));
      spike([[(.205+x1)*s,.042,Z+L-.012],[(.205+x1*1.12)*s,.042,Z+L+.035],[(.205+x1*1.2)*s,.008,Z+L+.08]],.029,fClaw,b)}
    // the big hooked claw on the inside toe, always held up off the floor
    {const b=q('si'),X=.148;tube([g(X+.02,.11,-.13,.03,.036,b),g(X,.15,-.10,.027,.032,b),g(X,.185,-.075,.022,.026,b)],HEX,p=>hide(p,-.2,{s:.4}).map(v=>v*.8));spike([[X*s,.17,-.085],[X*s,.235,-.055],[X*s,.262,.0],[X*s,.24,.05],[X*s,.185,.075]],.036,fClaw,b,5)}
    // arm: held forward and bent, wrist dropped
    tube([g(.10,1.29,.37,.03,.05,q('ua')),g(.165,1.21,.40,.056,.082,q('ua')),g(.197,1.10,.362,.05,.062,q('ua')),g(.205,1.005,.335,.046,.05,[q('ua'),q('fa'),.5]),g(.20,.965,.42,.041,.043,q('fa')),g(.187,.905,.52,.031,.032,[q('fa'),q('ha'),.5]),g(.182,.865,.575,.036,.03,q('ha')),g(.18,.835,.60,.03,.024,q('ha'))],HEX,limb);
    for(const [o,l] of[[-.026,.9],[.002,1.1],[.028,1]]){const b=q('ha'),X=(.18+o)*s,X2=(.18+o*1.7)*s;tube([g(.18+o,.85,.595,.014,.015,b),g(.18+o*1.4,.80,.635*1,.013,.014,b),g(.18+o*1.7,.80-.052*l,.642,.011,.012,b)],HEX,p=>hide(p,-.3,{s:.3}).map(v=>v*.85));
      spike([[X2,.808-.052*l,.642],[X2,.775-.06*l,.648],[X2,.745-.066*l,.618]],.013,fClaw,b)}}
  cx.putImageData(im,0,0);const tex=new THREE.CanvasTexture(cv);tex.flipY=false;tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(SI,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(SW,4));g.computeVertexNormals();
  // shade each facet a little by the way it faces, so the flat planes read even in the dim, even light of the corridors
  const N=g.attributes.normal,C=[];for(let i=0;i<N.count;i++){const v=.84+.20*N.getY(i)+.05*N.getZ(i)+(P[i*3+1]<.95?-.03:0);C.push(v,v,v)}g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return{geo:g,tex}})();
const matRaptor=litMat(new THREE.MeshPhongMaterial({map:raptorSkin.tex,vertexColors:true,skinning:true,shininess:12,specular:0x14130f,side:THREE.DoubleSide}));
const eyeG=new THREE.SphereGeometry(.0175,8,6),pupG=new THREE.BoxGeometry(.004,.023,.008),eyeM=litMat(new THREE.MeshPhongMaterial({color:0xc8740f,emissive:0x7a3c00,shininess:110})),pupM=new THREE.MeshBasicMaterial({color:0x050302});

function makeRaptor(){const o=new THREE.Group(),bones=RBN.map(n=>{const b=new THREE.Bone();b.name=n;return b}),B={};RBN.forEach((n,i)=>B[n]=bones[i]);
  for(const n of RBN){const p=RBP[n],par=p[3];if(par){const q=RBP[par];B[par].add(B[n]);B[n].position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2])}else B[n].position.set(p[0],p[1],p[2])}
  const m=new THREE.SkinnedMesh(raptorSkin.geo,matRaptor);m.userData.keep=true;m.add(B.hips);o.add(m);o.updateMatrixWorld(true);m.bind(new THREE.Skeleton(bones));m.frustumCulled=false;m.castShadow=m.receiveShadow=true;
  const eye=rhd(...REYE).map((v,i)=>v-RBP.head[i]);for(const s of[1,-1]){const e=new THREE.Mesh(eyeG,eyeM);e.userData.keep=true;e.position.set(REYE[0]*s-.008*s,eye[1],eye[2]);B.head.add(e);const p=new THREE.Mesh(pupG,pupM);p.userData.keep=true;p.position.set(.0142*s,0,.006);p.rotation.y=.3*s;e.add(p)}
  // pose memory
  const R={o,m,B,ph:Math.random(),run:0,al:0,scr:0,snf:0,scratch:0,air:0,maul:0,jaw:0,hy:0,hp:0,hr:0,ty:0,tp:0,tr:0,sacT:0,turn:0,y0:0,breath:Math.random()*6,tapT:1,tap:0,tapS:1,pit:0,steps:[false,false],onStep:null,onTap:null};
  const ease=(k,t,s,dt)=>{R[k]+=(t-R[k])*Math.min(1,dt*s)};
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),dir=(y,z)=>Math.atan2(z,y);   // angle of a direction in the side view: 0 up, +90 forward
  const bd=(a,b)=>dir(RBP[b][1]-RBP[a][1],RBP[b][2]-RBP[a][2]),len=(a,b)=>Math.hypot(RBP[b][1]-RBP[a][1],RBP[b][2]-RBP[a][2]),LL=['thL','shL','meL','toL'];
  const A1=bd('thL','shL'),A2=bd('shL','meL'),A3=bd('meL','toL'),l1=len('thL','shL'),l2=len('shL','meL'),l3=len('meL','toL');
  // st: speed (m/s), turn (rad/s), look (head yaw towards something, or null), mode, t
  function update(dt,st){const sp=st.speed,mode=st.mode||'';R.breath+=dt*(1.6+sp*.7);
    ease('run',clamp((sp-2.2)/3.2,0,1),6,dt);ease('al',mode==='alert'?1:0,7,dt);ease('scr',mode==='screech'?1:0,11,dt);ease('snf',mode==='sniff'?1:0,3.5,dt);ease('scratch',mode==='door'?1:0,6,dt);ease('air',mode==='air'?1:0,14,dt);ease('maul',mode==='maul'?1:0,9,dt);ease('turn',clamp(st.turn||0,-5,5),5,dt);
    const run=R.run,al=R.al,sc=R.scr,sn=R.snf,dr=R.scratch,air=R.air,ma=R.maul,t=st.t;
    // --- the walk: each foot stays put on the floor for the first part of its cycle, then swings forward
    const duty=.62-.2*run,stride=.62+.62*run*clamp(sp/7,.6,1.15),T0=stride/(duty*Math.max(sp,.01)),moving=sp>.12;if(moving)R.ph=(R.ph+dt/T0)%1;
    const hipY=RM.hip-.05-.07*run-.1*sn-.06*al*0+.03*al-.02*dr-.12*air*0-.16*ma+(moving?Math.cos(R.ph*Math.PI*4)*(.016+.022*run):Math.sin(R.breath)*.006);
    const pitch=-.04+.10*run-.16*al-.26*sc-.62*dr+.12*sn+.22*ma-.25*air;R.pit+=(pitch-R.pit)*Math.min(1,dt*9);
    B.hips.position.set(moving?Math.sin(R.ph*Math.PI*2)*.022*(1-run*.5):0,hipY+.12*dr,0);B.hips.rotation.set(-R.pit*-1,moving?Math.sin(R.ph*Math.PI*2)*.07:0,clamp(-R.turn*.05*run,-.25,.25)+(moving?Math.sin(R.ph*Math.PI*2)*.03:0),'YXZ');
    for(const [j,S] of[[0,'L'],[1,'R']]){const f=(R.ph+j*.5)%1;let fz,fy,ph3;
      if(!moving){fz=j?.1:-.08;fy=0;ph3=.0;R.steps[j]=true}
      else if(f<duty){const q=f/duty;fz=stride*(.5-q);fy=0;ph3=-.1+.55*Math.pow(q,2);if(!R.steps[j]){R.steps[j]=true;if(R.onStep&&air<.5)R.onStep(j,sp)}}
      else{const q=(f-duty)/(1-duty),e=q*q*(3-2*q);fz=stride*(-.5+e);fy=Math.sin(q*Math.PI)*(.13+.2*run);ph3=.75*Math.sin(q*Math.PI)*(1-q*.4);R.steps[j]=false}
      if(air>.01){fz+=(.42-fz)*air;fy+=(.5+j*.06-fy)*air;ph3+=(-.5-ph3)*air}
      if(ma>.01&&j===0){fz+=(.42-fz)*ma;fy+=(.1-fy)*ma}
      fz-=.09;
      // ball of the foot -> ankle -> knee -> hip, solved in the side view
      const am=A3+(-.12-ph3*-1)*-1*0+(-ph3),ty=RBP.toL[1]+fy,ay=ty-Math.cos(am)*l3,az=fz-Math.sin(am)*l3,hy=B.hips.position.y+RBP.thL[1]-RBP.hips[1],hz=RBP.thL[2],dy=ay-hy,dz=az-hz,d=clamp(Math.hypot(dy,dz),Math.abs(l1-l2)+.02,l1+l2-.006),base=dir(dy,dz),c1=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)),th=base-c1,ky=hy+Math.cos(th)*l1,kz=hz+Math.sin(th)*l1,sh=dir(hy+Math.cos(base)*d-ky,hz+Math.sin(base)*d-kz);
      const w1=wrap(th-A1),w2=wrap(sh-A2),w3=wrap(am-A3),pz=B.hips.rotation.x;B['th'+S].rotation.x=w1-pz;B['sh'+S].rotation.x=w2-w1;B['me'+S].rotation.x=w3-w2;B['to'+S].rotation.x=-w3+(fy>.01?.55*Math.min(1,fy*6):0);
      B['si'+S].rotation.x=-.25-.15*run+(R.tapS===(j?-1:1)?R.tap*1.0:0)}
    // --- the killing claw taps on the floor while it stands and thinks
    if(!moving&&air<.1&&ma<.1&&sc<.1){R.tapT-=dt;if(R.tapT<=0){R.tap=1;if(R.onTap)R.onTap(R.tapS);R.tapN=(R.tapN||0)+1;R.tapT=R.tapN%3?.22:1.1+Math.random()*2.2;if(!(R.tapN%3)&&Math.random()<.4)R.tapS*=-1}}R.tap=Math.max(0,R.tap-dt*7);
    // --- tail: a slow wave, and it swings against the turn
    const wv=moving?R.ph*Math.PI*2:t*1.1,am2=.05+.05*run;['t0','t1','t2','t3','t4'].forEach((n,i)=>{B[n].rotation.set(.03*Math.sin(t*.9+i)+(i===0?.06-.1*run+.24*dr+.16*sc-.1*ma:.02+.03*sc)+(.1*air),Math.sin(wv-i*.75)*am2*(1+i*.25)-R.turn*.045,0)});
    // --- neck and head: held level and steady like a bird's, with quick darting looks
    R.sacT-=dt;if(R.sacT<=0){R.sacT=.35+Math.random()*(run>.5?.9:1.9);R.ty=(Math.random()-.5)*(run>.5?.35:1.15);R.tp=(Math.random()-.5)*.28;R.tr=Math.random()<.4?(Math.random()-.5)*.75:0}
    let wy=st.look!=null?clamp(st.look,-1.25,1.25):R.ty,wp=R.tp,wr=st.look!=null&&sc<.5&&run<.5?(R.tr||.22):R.tr*(1-run);if(sc>.3){wp=-.1;wr=Math.sin(t*31)*.05}if(dr>.4){wy=Math.sin(t*2.3)*.5;wr=Math.sin(t*1.7)*.5}
    const q=Math.min(1,dt*15);R.hy+=(wy-R.hy)*q;R.hp+=(wp-R.hp)*q;R.hr+=(wr-R.hr)*q;
    const nod=moving?Math.sin(R.ph*Math.PI*4+.6)*(.05*(1-run)+.02):0,lift=.32*al+.1*sc-1.05*sn-.42*run-1.25*ma+.12*dr,comp=-B.hips.rotation.x;
    B.chest.rotation.set(comp*.35+Math.sin(R.breath)*.012-.12*al-.05*sc,R.hy*.1-R.turn*.03,0);
    B.n0.rotation.set(comp*.3-lift*.34+nod,R.hy*.22,0);B.n1.rotation.set(-lift*.34-nod*.5+.1*run+.45*sc*.4,R.hy*.24,R.hr*.2);B.n2.rotation.set(-lift*.3+.1*run+.2*sc,R.hy*.2,R.hr*.25);
    B.head.rotation.set(comp*.35+lift*.92-nod*.5+R.hp*(1-sn)-.06*al-.34*sc+.25*sn*0+(ma?Math.sin(t*23)*.13*ma:0),R.hy*.28,R.hr*.55+(ma?Math.sin(t*17)*.25*ma:0),'YXZ');
    // --- jaws and arms
    const chat=mode==='sniff'||(!moving&&al<.2)?Math.max(0,Math.sin(t*9)*Math.sin(t*1.3))*.07:0;ease('jaw',mode==='screech'?.8+Math.sin(t*47)*.06:mode==='caw'||(mode==='alert'&&st.voice)?.5:mode==='maul'?.35+.4*Math.abs(Math.sin(t*13)):run*.16+.03+chat,18,dt);B.jaw.rotation.x=R.jaw;
    for(const [S,s] of[['L',1],['R',-1]]){const cl=Math.sin(t*15+(s>0?0:Math.PI)),sw=moving?Math.sin(R.ph*Math.PI*2+(s>0?0:Math.PI))*.12:0;B['ua'+S].rotation.set(.1*run+sw-.3*al-.75*sc-1.05*dr+cl*.4*dr-.9*ma-.8*air,0,(.1+.5*sc+.1*al+.35*ma)*s);B['fa'+S].rotation.set(.15*run+.1*sc+.42*dr-cl*.3*dr-.3*ma,0,0);B['ha'+S].rotation.set(.1-.35*sc-.45*dr+Math.sin(t*3+s)*.07-.4*ma,0,0)}}
  o.visible=false;scene.add(o);return{o,R,update,B}}
