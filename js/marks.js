// Marks drawn on the walls (scratches in Tidewater, marker pen in Blackout Site): one shared mesh, yours and your crew's. Used by both games.
const MAXQ=16000,scrPos=new Float32Array(MAXQ*12),scrNrm=new Float32Array(MAXQ*12),scrIdx=new Uint32Array(MAXQ*6);
for(let q=0;q<MAXQ;q++){const v=q*4;scrIdx.set([v,v+1,v+2,v+2,v+1,v+3],q*6)}
const scrGeo=new THREE.BufferGeometry();
scrGeo.setAttribute('position',new THREE.BufferAttribute(scrPos,3).setUsage(THREE.DynamicDrawUsage));
scrGeo.setAttribute('normal',new THREE.BufferAttribute(scrNrm,3).setUsage(THREE.DynamicDrawUsage));
scrGeo.setIndex(new THREE.BufferAttribute(scrIdx,1));scrGeo.setDrawRange(0,0);
const scrMesh=new THREE.Mesh(scrGeo,new THREE.MeshLambertMaterial({color:THEME.mark.color,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));
scrMesh.frustumCulled=false;scene.add(scrMesh);
const STONE_LIFE=THEME.mark.life;
const SCR={stone:1,n:0,len:0,last:null,lastN:new THREE.Vector3(),cx:0,cy:0,contact:false,moved:0,dirty:-1};
function scrReset(){SCR.n=0;SCR.len=0;SCR.last=null;SCR.dirty=-1;scrGeo.setDrawRange(0,0)}
const _s1=new THREE.Vector3(),_s2=new THREE.Vector3();
function scrAdd(a,b,n){if(SCR.n>=MAXQ)return;_s1.subVectors(b,a);const L=_s1.length();if(L<1e-4)return;
  const sz=.25+.75*SCR.stone,w=(.011+Math.random()*.006)*sz;scrQuad(a,b,n,w);if(NET.on)netScr(a,b,n,w);
  SCR.len+=L;SCR.moved+=L;SCR.stone=Math.max(0,SCR.stone-L*sz/STONE_LIFE)}
// one scratch segment into the shared mesh (yours or a crewmate's)
function scrQuad(a,b,n,w){if(SCR.n>=MAXQ)return;_s1.subVectors(b,a);_s2.crossVectors(_s1,n).normalize().multiplyScalar(w);
  const o=SCR.n*12,put=(k,p,sg)=>{const i=o+k*3;scrPos[i]=p.x+_s2.x*sg;scrPos[i+1]=p.y+_s2.y*sg;scrPos[i+2]=p.z+_s2.z*sg;scrNrm[i]=n.x;scrNrm[i+1]=n.y;scrNrm[i+2]=n.z};
  put(0,a,-1);put(1,a,1);put(2,b,-1);put(3,b,1);
  if(SCR.dirty<0)SCR.dirty=SCR.n;SCR.n++;scrGeo.setDrawRange(0,SCR.n*6)}
function scrFlush(){if(SCR.dirty<0)return;for(const k of['position','normal']){const at=scrGeo.attributes[k];at.updateRange.offset=SCR.dirty*12;at.updateRange.count=(SCR.n-SCR.dirty)*12;at.needsUpdate=true}SCR.dirty=-1}
