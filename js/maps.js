// The end screen, the drawn maps and the cave preview.
function endGame(won,why){GRAB.on=false;DEATH.on=false;if(!won&&CHEST.held)chestDrop(false);
  G.phase='end';MB.l=MB.r=false;sound(0,400);scratchSound(0);if(document.pointerLockElement)document.exitPointerLock();
  $('hud').hidden=true;$('cur').hidden=true;$('end').hidden=false;
  $('endTitle').textContent=won?'You made it out with the treasure':(why||'The tide took you');
  $('endStats').textContent='';$('netEnd').textContent='';
  const parts=[['Time underground',fmt(G.t)],['Scratched',SCR.len.toFixed(1)+' m of rock'],['Squares explored',G.visited.size+' of '+M.cells]];
  parts.forEach(([k,v],i)=>{const s=document.createElement('span');s.textContent=k+' ';const b=document.createElement('span');b.className='stat';b.textContent=v;$('endStats').append(s,b,document.createTextNode(i<2?'  ·  ':''))});
  netOnEnd(won);
  requestAnimationFrame(()=>{const tf=c=>M.room[c]?5:typeOf(M.mask[c]);
    drawMap($('mapYou'),tf,c=>M.mask[c],{trail:G.trail,dim:true,field:NF?NF.f:null});
    drawMap($('mapTrue'),tf,c=>M.mask[c],{finish:M.finish,route:routeOf(M),field:NF?NF.f:null})});
}

const smudge=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');for(let i=0;i<60;i++){g.fillStyle='rgba(235,230,216,'+(Math.random()*.035).toFixed(3)+')';g.beginPath();g.ellipse(Math.random()*256,Math.random()*256,20+Math.random()*70,8+Math.random()*30,Math.random()*3,0,7);g.fill()}return c})();

function drawTile(g,x,y,cs,type,mask,alpha,col){
  g.save();g.globalAlpha=alpha;g.strokeStyle=g.fillStyle=col||CHALK;const lw=cs*.3,cx=x+cs/2,cy=y+cs/2;g.lineCap='butt';
  if(type===5){const s=cs*.72;g.lineWidth=Math.max(2,cs*.07);g.globalAlpha=alpha*.3;g.fillRect(cx-s/2,cy-s/2,s,s);g.globalAlpha=alpha;g.strokeRect(cx-s/2,cy-s/2,s,s);
    g.lineWidth=lw;g.beginPath();for(let d=0;d<4;d++)if(mask>>d&1){g.moveTo(cx+DX[d]*s/2,cy+DY[d]*s/2);g.lineTo(cx+DX[d]*cs/2,cy+DY[d]*cs/2)}g.stroke()}
  else{g.lineWidth=lw;g.beginPath();for(let d=0;d<4;d++)if(mask>>d&1){g.moveTo(cx,cy);g.lineTo(cx+DX[d]*cs/2,cy+DY[d]*cs/2)}g.stroke();
    if(pc(mask)===1){g.beginPath();g.arc(cx,cy,lw/2,0,7);g.fill()}else g.fillRect(cx-lw/2,cy-lw/2,lw,lw)}
  g.restore()}

function drawMap(cv,getT,getM,opt){
  const MZ=opt.maze||M,d=Math.min(2,devicePixelRatio||1),W=cv.clientWidth||300;cv.width=cv.height=Math.round(W*d);const g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);
  const N=MZ.N,pad=Math.max(5,Math.round(W*.03));g.fillStyle='#1d2420';g.fillRect(0,0,W,W);g.drawImage(smudge,0,0,W,W);
  let x0=N,y0=N,x1=0,y1=0;for(let c=0;c<N*N;c++)if(!MZ.foot||MZ.foot[c]){const x=c%N,y=c/N|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  const span=Math.max(x1-x0+1,y1-y0+1),cs=(W-2*pad)/span;g.translate(((span-(x1-x0+1))/2-x0)*cs,((span-(y1-y0+1))/2-y0)*cs);
  if(opt.correct)for(let c=0;c<N*N;c++)if(opt.correct[c]){g.fillStyle=opt.correct[c]>0?'rgba(110,200,130,.22)':'rgba(230,80,60,.22)';g.fillRect(pad+(c%N)*cs,pad+(c/N|0)*cs,cs,cs)}
  if(opt.field)drawField(g,opt.field,N,pad,cs,opt.dim);else for(let c=0;c<N*N;c++){const t=getT(c);if(t>=0&&getM(c))drawTile(g,pad+(c%N)*cs,pad+(c/N|0)*cs,cs,t,getM(c),opt.dim?.4:.92)}
  if(opt.trail&&opt.trail.length>3){const k=cs/(3*B);g.strokeStyle='rgba(255,123,46,.95)';g.lineWidth=Math.max(1.5,cs*.07);g.lineJoin='round';g.lineCap='round';g.beginPath();
    for(let i=0;i<opt.trail.length;i+=2){const x=pad+opt.trail[i]*k,y=pad+opt.trail[i+1]*k;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
  if(opt.route){g.strokeStyle='rgba(255,123,46,.9)';g.lineWidth=Math.max(1.5,cs*.09);g.lineJoin='round';g.setLineDash([Math.max(2,cs*.14),Math.max(2,cs*.1)]);g.beginPath();
    opt.route.forEach((c,i)=>{const x=pad+(c%N+.5)*cs,y=pad+((c/N|0)+.5)*cs;i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke();g.setLineDash([])}
  g.fillStyle=HOT;g.font=Math.round(clamp(cs*.42,10,20))+'px VT323, monospace';g.textBaseline='top';g.fillText('X',pad+(MZ.start%N)*cs+2,pad+(MZ.start/N|0)*cs+1);
  if(opt.finish!=null){const fx=pad+(opt.finish%N)*cs+cs/2,fy=pad+(opt.finish/N|0)*cs+cs/2;g.strokeStyle=SEA;g.lineWidth=2;g.beginPath();g.arc(fx,fy,cs*.26,0,7);g.stroke();if(cs>22){g.fillStyle=SEA;g.fillText('out',fx-cs*.2,fy+cs*.3)}}
}
function drawField(g,F,N,pad,cs,dim){const res=clamp(9/cs,.25,1.5),n=Math.ceil(N*6/res),c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),id=x.createImageData(n,n),D=id.data;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const f=F((i+.5)*res,(j+.5)*res),o=(j*n+i)*4;if(f>-.3){D[o]=235;D[o+1]=230;D[o+2]=216;D[o+3]=f>0?(dim?95:205):30}}
  x.putImageData(id,0,0);g.imageSmoothingEnabled=false;g.drawImage(c,pad,pad,cs*N,cs*N);g.imageSmoothingEnabled=true}
function floodTimes(cells,cx,pathLen){return{grace:Math.round(40+Math.sqrt(cells)*8),tw:clamp(pathLen*14+60,150,1500)*[1,1.1,1.2][cx]*.8}}
function routeOf(mz){const N=mz.N,par=new Int32Array(N*N).fill(-2),q=[mz.start];par[mz.start]=-1;
  for(let h=0;h<q.length;h++){const c=q[h];for(let d=0;d<4;d++)if(mz.mask[c]>>d&1){const n=c+DX[d]+DY[d]*N;if(par[n]===-2){par[n]=c;q.push(n)}}}
  const out=[];for(let c=mz.finish;c>=0;c=par[c])out.push(c);return out.reverse()}
function mazeStats(mz){const N=mz.N;let de=0,jn=0,rm=0,e=0;for(let c=0;c<N*N;c++){const p=pc(mz.mask[c]);e+=p;if(mz.room[c])rm++;else if(p===1)de++;else if(p>=3)jn++}return{de,jn,rm,loops:e/2-((mz.cells||N*N)-1),path:mz.pathLen}}
const CXDESC=['Long winding tunnels that loop back on themselves. Almost no dead ends.','Winding tunnels with some side passages and a few dead ends.','Lots of branches, short passages and dead ends. Easy to get turned around.'];
function drawGen(){
  const cfg=readCfg(),mz=mazeFor(cfg),st=mazeStats(mz),ft=floodTimes(mz.cells,cfg.cx,mz.pathLen);
  setSeg('gSize',cfg.N);setSeg('gCx',cfg.cx);setSeg('gShape',cfg.shape);setSeg('gForm',cfg.form);if(document.activeElement!==$('gSeed'))$('gSeed').value=cfg.seed;$('gDesc').textContent=CXDESC[cfg.cx];
  const tf=c=>mz.room[c]?5:typeOf(mz.mask[c]);
  drawMap($('genMap'),tf,c=>mz.mask[c],{maze:mz,finish:mz.finish,route:$('gRoute').checked?routeOf(mz):null,field:cfg.shape?makeField(mz,hashStr(cfg.seed)).f:null});
  const rows=[['Way out',st.path+' squares'],['Dead ends',st.de],['Junctions',st.jn],['Loops',st.loops],['Rooms',st.rm],['Tide turns',fmt(ft.grace)],['Waist-deep',fmt(ft.grace+ft.tw)],['Squares',mz.cells]];
  const box=$('gStats');box.textContent='';rows.forEach(([k,v])=>{const dv=document.createElement('div'),a=document.createElement('span'),b=document.createElement('b');a.textContent=k;b.textContent=String(v);dv.append(a,b);box.append(dv)});
  [0,1,2].forEach(cx=>{const m=cx===cfg.cx?mz:mazeFor(cfg,cx),s2=mazeStats(m);
    drawMap($('gT'+cx),c=>m.room[c]?5:typeOf(m.mask[c]),c=>m.mask[c],{maze:m,finish:m.finish,field:cfg.shape?makeField(m,hashStr(cfg.seed)).f:null});
    $('gC'+cx).textContent=['Calm','Twisting','Labyrinth'][cx]+' · '+s2.de+' dead ends';
    $('gT'+cx).parentElement.setAttribute('aria-pressed',String(cx===cfg.cx))});
}
function genChange(){menuPreview();drawGen()}

