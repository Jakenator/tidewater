// The raptor: one skinned mesh built in code (body, legs, arms, jaws, teeth, claws and a crest of quills), and the pose it takes each frame.
// The legs are worked out from where the feet should be on the floor, so they plant and push instead of skating, and each footfall is
// reported back (onStep) so the claw clicks land with the foot.
const RM={hip:1.1,scale:1,coat:[.30,.235,.15],belly:[.60,.50,.35],stripe:[.05,.038,.032],claw:[.045,.042,.045],mouth:[.36,.06,.07],tooth:[.86,.82,.68],quill:[.20,.07,.045]};
const RBN=['hips','t0','t1','t2','t3','t4','chest','n0','n1','n2','head','jaw','uaL','faL','haL','uaR','faR','haR','thL','shL','meL','toL','siL','thR','shR','meR','toR','siR','q0','q1','q2','q3'];
// where each bone sits in the bind pose (x left, y up, z forward) and what it hangs from
const RBP={hips:[0,1.1,0],t0:[0,1.12,-.24,'hips'],t1:[0,1.14,-.58,'t0'],t2:[0,1.15,-.96,'t1'],t3:[0,1.155,-1.36,'t2'],t4:[0,1.16,-1.76,'t3'],chest:[0,1.13,.3,'hips'],n0:[0,1.23,.6,'chest'],n1:[0,1.40,.77,'n0'],n2:[0,1.55,.84,'n1'],head:[0,1.68,.90,'n2'],jaw:[0,1.645,.925,'head'],
  uaL:[.135,1.06,.5,'chest'],faL:[.165,.87,.44,'uaL'],haL:[.155,.80,.62,'faL'],uaR:[-.135,1.06,.5,'chest'],faR:[-.165,.87,.44,'uaR'],haR:[-.155,.80,.62,'faR'],
  thL:[.14,1.07,-.02,'hips'],shL:[.17,.74,.2,'thL'],meL:[.17,.42,-.17,'shL'],toL:[.17,.07,.0,'meL'],siL:[.115,.12,.03,'toL'],thR:[-.14,1.07,-.02,'hips'],shR:[-.17,.74,.2,'thR'],meR:[-.17,.42,-.17,'shR'],toR:[-.17,.07,.0,'meR'],siR:[-.115,.12,.03,'toR'],
  q0:[0,1.77,.88,'head'],q1:[0,1.64,.79,'n2'],q2:[0,1.48,.70,'n1'],q3:[0,1.34,.52,'n0']};
const raptorGeo=(()=>{const P=[],C=[],SI=[],SW=[],idx=[],bi=n=>RBN.indexOf(n),rr=rng(5150);
  const vert=(p,c,b)=>{P.push(p[0],p[1],p[2]);C.push(c[0],c[1],c[2]);SI.push(b[0],b[1]||0,0,0);SW.push(1-(b[2]||0),b[2]||0,0,0);return P.length/3-1};
  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  // the hide: pale belly, dark broken stripes over the back, a little noise everywhere
  const hide=(p,n,o)=>{const up=clamp((n+.55)/.7,0,1),z=p[2],w=Math.sin(z*17+Math.sin(p[0]*9+z*3)*1.1+fbm(p[0]*5,p[1]*5,z*5,7)*3.2),st=clamp((w+.12)*2.6,0,1)*clamp((n+.32)*1.5,0,1)*(o==null?1:o),k=.82+fbm(p[0]*22,p[1]*22,z*22,3)*.36;
    const c=mix(mix(RM.belly,RM.coat,up),RM.stripe,st*.88);return[c[0]*k,c[1]*k,c[2]*k]};
  // a tube through rings: {c centre, w half-width, h half-height, b [boneA, boneB, weight of B]}. flat: squash the underside
  // turn the triangles from i0 on to face away from the middle line mid(vertex)
  const outward=(i0,mid)=>{for(let i=i0;i<idx.length;i+=3){const [a,b,c]=[idx[i]*3,idx[i+1]*3,idx[i+2]*3],e=[0,1,2].map(q=>P[b+q]-P[a+q]),f=[0,1,2].map(q=>P[c+q]-P[a+q]),n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],m=mid(idx[i],idx[i+1],idx[i+2]);let d=0;for(let q=0;q<3;q++)d+=n[q]*((P[a+q]+P[b+q]+P[c+q])/3-m[q]);if(d<0){const t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t}}};
  const tube=(R,seg,col,o)=>{o=o||{};const i0=idx.length,own=new Map(),cen=R.reduce((s,r)=>s.map((v,q)=>v+r.c[q]/R.length),[0,0,0]);const rows=[];for(let i=0;i<R.length;i++){const a=R[Math.max(0,i-1)].c,b=R[Math.min(R.length-1,i+1)].c,t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...t)||1,T=t.map(v=>v/l);
      // side vector across the body, up vector square to the path
      let S=o.side||[1,0,0];const U=[T[1]*S[2]-T[2]*S[1],T[2]*S[0]-T[0]*S[2],T[0]*S[1]-T[1]*S[0]],ul=Math.hypot(...U)||1,u=U.map(v=>v/ul),row=[];
      for(let k=0;k<seg;k++){const an=k/seg*Math.PI*2,x=Math.cos(an)*R[i].w,yy=Math.sin(an),y=yy*R[i].h*(yy<0&&R[i].f?R[i].f:1);const p=[R[i].c[0]+S[0]*x+u[0]*y,R[i].c[1]+S[1]*x+u[1]*y,R[i].c[2]+S[2]*x+u[2]*y];const id=vert(p,col(p,yy,i),R[i].b);own.set(id,R[i].c);row.push(id)}rows.push(row)}
    for(let i=0;i<rows.length-1;i++)for(let k=0;k<seg;k++){const k2=(k+1)%seg,a=rows[i][k],b=rows[i][k2],c=rows[i+1][k2],d=rows[i+1][k];idx.push(a,c,b,a,d,c)}
    for(const [row,rv,R0] of[[rows[0],0,R[0]],[rows[rows.length-1],1,R[R.length-1]]]){const m=vert(R0.c,col(R0.c,0,0),R0.b);for(let k=0;k<seg;k++){const a=row[k],b=row[(k+1)%seg];rv?idx.push(m,a,b):idx.push(m,b,a)}}
    outward(i0,(a,b,c)=>{const L=[a,b,c].map(v=>own.get(v));if(L.every(Boolean))return[0,1,2].map(q=>(L[0][q]+L[1][q]+L[2][q])/3);return cen})};
  // smooth a short list of rings into many
  const fine=(K,n)=>{const o=[];const cr=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);for(let i=0;i<K.length-1;i++){const a=K[Math.max(0,i-1)],b=K[i],c=K[i+1],d=K[Math.min(K.length-1,i+2)];for(let s=0;s<n;s++){const t=s/n;o.push({c:[0,1,2].map(q=>cr(a.c[q],b.c[q],c.c[q],d.c[q],t)),w:Math.max(.004,cr(a.w,b.w,c.w,d.w,t)),h:Math.max(.004,cr(a.h,b.h,c.h,d.h,t)),f:b.f?b.f+(((c.f||1)-b.f)*t):c.f?1+(c.f-1)*t:0,b:blend(b.b,c.b,t)})}}o.push(K[K.length-1]);return o.map(r=>Array.isArray(r.b)?r:Object.assign({},r,{b:[bi(r.b),0,0]}))};
  const blend=(a,b,t)=>a===b?[bi(a),0,0]:[bi(a),bi(b),t];
  const k=(y,z,w,h,b,f,x)=>({c:[x||0,y,z],w,h,b,f});
  // tail to neck, in one piece
  tube(fine([k(1.165,-2.2,.007,.009,'t4'),k(1.16,-1.76,.026,.032,'t4'),k(1.155,-1.36,.045,.056,'t3'),k(1.15,-.96,.068,.086,'t2'),k(1.14,-.58,.102,.132,'t1'),k(1.12,-.26,.146,.196,'t0'),k(1.09,.0,.172,.236,'hips'),k(1.08,.2,.178,.25,'hips'),k(1.10,.4,.166,.235,'chest'),k(1.17,.57,.132,.182,'chest'),k(1.28,.69,.106,.138,'n0'),k(1.40,.77,.086,.11,'n1'),k(1.53,.835,.075,.096,'n2'),k(1.63,.875,.073,.09,'n2'),k(1.70,.91,.066,.07,'head')],4),12,(p,n)=>hide(p,n));
  // skull: brow ridge, a long narrow snout with a slight dip, flat underneath
  const H=(y,z,w,h,f)=>({c:[0,1.70+y,.91+z],w,h,b:'head',f});
  tube(fine([H(.0,-.085,.05,.06,.8),H(.024,-.03,.08,.088,.6),H(.042,.045,.088,.09,.45),H(.04,.11,.078,.082,.4),H(.022,.17,.063,.068,.4),H(.014,.24,.054,.06,.4),H(.006,.31,.044,.052,.45),H(-.008,.355,.028,.034,.6),H(-.018,.372,.008,.01,1)],3),14,(p,n)=>n<-.55?RM.mouth:hide(p,n,.75).map((v,i)=>v*(p[2]>1.22?.78:1)));
  // lower jaw, and the tongue
  const W=(y,z,w,h)=>({c:[0,1.645+y,.925+z],w,h,b:'jaw'});
  tube(fine([W(.0,-.04,.06,.042),W(-.018,.045,.066,.04),W(-.024,.13,.054,.034),W(-.02,.22,.043,.028),W(-.012,.30,.031,.022),W(-.004,.335,.01,.01)],3),12,(p,n)=>n>.5?RM.mouth:hide(p,n,.4));
  tube([W(.02,.04,.028,.009),W(.026,.16,.025,.009),W(.03,.26,.01,.005)],6,()=>[.5,.16,.17]);
  // a spike from p, pointing along v
  const cone=(p,v,r,col,b,seg)=>{const L=Math.hypot(...v),T=v.map(q=>q/L),S0=Math.abs(T[1])>.9?[1,0,0]:[0,1,0],S=[T[1]*S0[2]-T[2]*S0[1],T[2]*S0[0]-T[0]*S0[2],T[0]*S0[1]-T[1]*S0[0]],sl=Math.hypot(...S),s=S.map(q=>q/sl),u=[T[1]*s[2]-T[2]*s[1],T[2]*s[0]-T[0]*s[2],T[0]*s[1]-T[1]*s[0]],n=seg||4,a=[],i0=idx.length;
    for(let i=0;i<n;i++){const e=i/n*6.2832;a.push(vert([0,1,2].map(q=>p[q]+s[q]*Math.cos(e)*r+u[q]*Math.sin(e)*r),col,[bi(b),0,0]))}const t=vert([0,1,2].map(q=>p[q]+v[q]),col.map(q=>q*1.15),[bi(b),0,0]);for(let i=0;i<n;i++)idx.push(a[i],a[(i+1)%n],t);outward(i0,()=>p)};
  for(const s of[1,-1]){
    for(let i=0;i<11;i++){const z=.07+i*.027,w=(z<.15?.066:.058-(z-.15)*.14)*s,L=.026+.022*Math.abs(Math.sin(i*2.3+1));cone([w,1.692-(z>.31?.012:0),.91+z],[.003*s,-L,-.007],.0088,RM.tooth,'head')}
    for(let i=0;i<10;i++){const z=.07+i*.026,w=(.056-Math.max(0,z-.1)*.14)*s;cone([w,1.652,.925+z],[.002*s,.021+.015*Math.abs(Math.sin(i*1.9)),-.004],.0065,RM.tooth,'jaw')}
    // brow horn, nostril, ear hole, cheek
    tube([{c:[.056*s,1.80,.92],w:.014,h:.01,b:[bi('head'),0,0]},{c:[.078*s,1.812,.975],w:.024,h:.017,b:[bi('head'),0,0]},{c:[.062*s,1.782,1.045],w:.012,h:.009,b:[bi('head'),0,0]}],6,(p)=>RM.stripe.map(v=>v*2.2));
    cone([.034*s,1.735,1.235],[.012*s,.003,.006],.008,[.02,.015,.015],'head');cone([.08*s,1.71,.885],[.006*s,0,0],.011,[.03,.02,.02],'head',5);
    const S=s>0?'L':'R',q=(n)=>n+S,x=.14*s;
    // hind leg: heavy thigh, lean shin, long foot
    tube(fine([{c:[x*.5,1.2,-.02],w:.02,h:.05,b:q('th')},{c:[x*.82,1.12,-.01],w:.078,h:.13,b:q('th')},{c:[x*1.04,1.0,.03],w:.092,h:.155,b:q('th')},{c:[x*1.18,.86,.12],w:.076,h:.115,b:q('th')},{c:[.17*s,.75,.195],w:.055,h:.07,b:q('sh')},{c:[.17*s,.64,.09],w:.05,h:.068,b:q('sh')},{c:[.17*s,.52,-.06],w:.033,h:.04,b:q('sh')},{c:[.17*s,.42,-.165],w:.031,h:.036,b:q('me')},{c:[.17*s,.26,-.09],w:.026,h:.03,b:q('me')},{c:[.17*s,.1,-.015],w:.032,h:.03,b:q('to')}],3),9,(p,n)=>hide(p,p[1]>.5?.55:.7,.9).map(v=>v*(p[1]<.4?.62:1)));
    // three toes with claws, and the big curved one held clear of the floor
    for(const [dx,dz,L] of[[.0,1,.2],[.05,.9,.17],[-.045,.9,.15]]){const a=[(.17+dx*.3)*s,.05,.0],e=[(.17+dx)*s,.03,L*dz];tube([{c:a,w:.024,h:.024,b:[bi(q('to')),0,0]},{c:[(a[0]+e[0])/2,.05,L*dz*.55],w:.02,h:.02,b:[bi(q('to')),0,0]},{c:e,w:.014,h:.014,b:[bi(q('to')),0,0]}],6,()=>RM.stripe.map(v=>v*1.7));cone([e[0],.034,e[2]-.01],[dx*.12*s,-.03,.062],.012,RM.claw,q('to'),5)}
    {const b=[bi(q('si')),0,0],X=.115*s;tube([{c:[X,.115,.02],w:.018,h:.018,b},{c:[X,.165,.075],w:.017,h:.018,b},{c:[X,.165,.125],w:.013,h:.016,b},{c:[X,.125,.165],w:.008,h:.011,b},{c:[X,.075,.172],w:.002,h:.003,b}],6,(p,n,i)=>i<1?RM.stripe.map(v=>v*1.7):RM.claw)}
    // arm, folded under the chest, with three long claws
    tube(fine([{c:[.125*s,1.09,.5],w:.036,h:.05,b:q('ua')},{c:[.152*s,.97,.465],w:.034,h:.042,b:q('ua')},{c:[.165*s,.87,.44],w:.026,h:.03,b:q('fa')},{c:[.162*s,.835,.53],w:.025,h:.027,b:q('fa')},{c:[.155*s,.80,.62],w:.02,h:.02,b:q('ha')},{c:[.15*s,.78,.67],w:.022,h:.016,b:q('ha')}],2),7,(p)=>hide(p,.6,.8));
    for(const o of[-.018,.002,.022])  {const a=[(.15+o)*s,.778,.67];tube([{c:a,w:.009,h:.009,b:[bi(q('ha')),0,0]},{c:[(.15+o*1.5)*s,.762,.735],w:.007,h:.007,b:[bi(q('ha')),0,0]}],5,()=>RM.stripe.map(v=>v*1.6));cone([(.15+o*1.5)*s,.764,.73],[o*.2*s,-.055,.04],.008,RM.claw,q('ha'),5)}
    // short quills along the forearm
    for(let i=0;i<5;i++)cone([.17*s,.862-i*.012,.45+i*.035],[.03*s,-.02,-.085-rr()*.03],.006,RM.quill,q('fa'),3)}
  // the crest: quills down the back of the head and neck, on their own bones so they can rise
  for(const [b,y,z,n,L] of[['q0',1.77,.88,5,.13],['q1',1.64,.79,6,.15],['q2',1.48,.70,5,.13],['q3',1.34,.52,4,.10]])for(let i=0;i<n;i++){const a=(i-(n-1)/2),l=L*(.75+rr()*.5);cone([a*.014,y-.012*Math.abs(a)+(i&1?.0:-.02),z+(i&1?.012:-.02)],[a*.013,l*.42,-l],.0085,i&1?RM.quill:RM.stripe,b,4)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(SI,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(SW,4));g.setIndex(idx);g.computeVertexNormals();g.userData={};return g})();
const matRaptor=litMat(new THREE.MeshPhongMaterial({vertexColors:true,skinning:true,shininess:34,specular:0x2c2a24,side:THREE.DoubleSide}));
const eyeG=new THREE.SphereGeometry(.024,9,7),pupG=new THREE.BoxGeometry(.004,.03,.012),eyeM=litMat(new THREE.MeshPhongMaterial({color:0xffa21a,emissive:0xb85a00,shininess:110})),pupM=new THREE.MeshBasicMaterial({color:0x050302});

function makeRaptor(){const o=new THREE.Group(),bones=RBN.map(n=>{const b=new THREE.Bone();b.name=n;return b}),B={};RBN.forEach((n,i)=>B[n]=bones[i]);
  for(const n of RBN){const p=RBP[n],par=p[3];if(par){const q=RBP[par];B[par].add(B[n]);B[n].position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2])}else B[n].position.set(p[0],p[1],p[2])}
  const m=new THREE.SkinnedMesh(raptorGeo,matRaptor);m.userData.keep=true;m.add(B.hips);o.add(m);o.updateMatrixWorld(true);m.bind(new THREE.Skeleton(bones));m.frustumCulled=false;m.castShadow=m.receiveShadow=true;
  for(const s of[1,-1]){const e=new THREE.Mesh(eyeG,eyeM);e.userData.keep=true;e.position.set(.073*s,.082,.078);B.head.add(e);const p=new THREE.Mesh(pupG,pupM);p.userData.keep=true;p.position.set(.0175*s,0,.007);p.rotation.y=.6*s;e.add(p)}
  // pose memory
  const R={o,m,B,ph:Math.random(),run:0,al:0,scr:0,snf:0,scratch:0,air:0,maul:0,crest:0,jaw:0,hy:0,hp:0,hr:0,ty:0,tp:0,tr:0,sacT:0,turn:0,y0:0,breath:Math.random()*6,tapT:1,tap:0,tapS:1,pit:0,steps:[false,false],onStep:null,onTap:null};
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
      fz+=.02-.05*run;
      // ball of the foot -> ankle -> knee -> hip, solved in the side view
      const am=A3+(-.12-ph3*-1)*-1*0+(-ph3),ty=.07+fy,ay=ty-Math.cos(am)*l3,az=fz-Math.sin(am)*l3,hy=B.hips.position.y-.03,hz=-.02,dy=ay-hy,dz=az-hz,d=clamp(Math.hypot(dy,dz),Math.abs(l1-l2)+.02,l1+l2-.006),base=dir(dy,dz),c1=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)),th=base-c1,ky=hy+Math.cos(th)*l1,kz=hz+Math.sin(th)*l1,sh=dir(hy+Math.cos(base)*d-ky,hz+Math.sin(base)*d-kz);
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
    // --- jaws, crest, arms
    const chat=mode==='sniff'||(!moving&&al<.2)?Math.max(0,Math.sin(t*9)*Math.sin(t*1.3))*.07:0;ease('jaw',mode==='screech'?.92+Math.sin(t*47)*.06:mode==='caw'||(mode==='alert'&&st.voice)?.5:mode==='maul'?.35+.4*Math.abs(Math.sin(t*13)):run*.16+.03+chat,18,dt);B.jaw.rotation.x=R.jaw;
    ease('crest',Math.max(al,sc,ma,dr*.4,run*.3),8,dt);for(const n of['q0','q1','q2','q3'])B[n].rotation.x=.12-R.crest*1.0+Math.sin(t*21+n.charCodeAt(1))*.03*R.crest;
    for(const [S,s] of[['L',1],['R',-1]]){const cl=Math.sin(t*15+(s>0?0:Math.PI)),sw=moving?Math.sin(R.ph*Math.PI*2+(s>0?0:Math.PI))*.12:0;B['ua'+S].rotation.set(.1*run+sw-.3*al-.75*sc-1.35*dr+cl*.45*dr-.9*ma-.8*air,0,(.1+.5*sc+.1*al+.35*ma)*s);B['fa'+S].rotation.set(.15*run-.2*sc-.55*dr-cl*.3*dr-.3*ma,0,0);B['ha'+S].rotation.set(.35-.6*sc-.4*dr+Math.sin(t*3+s)*.07-.4*ma,0,0)}}
  o.visible=false;scene.add(o);return{o,R,update,B}}
