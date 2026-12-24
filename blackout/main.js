// Starts the game. Loaded last.
{let c=null;try{c=JSON.parse(localStorage.getItem('blackout-cfg')||'null')}catch(e){}c=c&&[1,2,3].includes(c.N)&&[0,1,2].includes(c.cx)?c:{N:2,cx:1,seed:newSeed()};
  setSeg('sizeSeg',c.N);setSeg('cxSeg',c.cx);$('seed').value=c.seed||newSeed();resize();menuPreview();requestAnimationFrame(frame)}
