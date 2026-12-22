// Sound effects, all made in code with Web Audio.
let AC=null,wGain=null,wFilt=null,sGain=null,NB=null;
function audioOn(){if(AC){AC.resume&&AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)();
  const len=AC.sampleRate*3,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);let l=0;for(let i=0;i<len;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l*3.5}
  const src=AC.createBufferSource();src.buffer=buf;src.loop=true;wFilt=AC.createBiquadFilter();wFilt.type='lowpass';wFilt.frequency.value=500;wGain=AC.createGain();wGain.gain.value=0;
  src.connect(wFilt).connect(wGain).connect(AC.destination);src.start();
  const wl=AC.sampleRate,wb=AC.createBuffer(1,wl,wl),wd=wb.getChannelData(0);for(let i=0;i<wl;i++)wd[i]=Math.random()*2-1;NB=wb;
  const s2=AC.createBufferSource();s2.buffer=wb;s2.loop=true;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=2300;bp.Q.value=.9;sGain=AC.createGain();sGain.gain.value=0;
  s2.connect(bp).connect(sGain).connect(AC.destination);s2.start()}catch(e){AC=null}}
function scratchSound(v){if(AC&&sGain)sGain.gain.setTargetAtTime(v,AC.currentTime,.03)}
function thump(d,k){if(!AC||d>26)return;k=k||1;try{const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime,v=Math.max(.0002,.34*k/(1+d*d*.045));
  o.frequency.setValueAtTime(85,t);o.frequency.exponentialRampToValueAtTime(36,t+.2);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.min(.8,v),t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.3);
  o.connect(g).connect(AC.destination);o.start(t);o.stop(t+.32)}catch(e){}}
const _pv=new THREE.Vector3();
function panTo(x,z){if(!AC||!AC.createStereoPanner)return AC.destination;_pv.set(x,1.6,z).applyMatrix4(camera.matrixWorldInverse);const p=AC.createStereoPanner();p.pan.value=clamp(_pv.x/Math.max(1,Math.hypot(_pv.x,_pv.z)),-1,1)*.8;p.connect(AC.destination);return p}
function noiseHit(t,dest,f,q,a,dur){const n=AC.createBufferSource();n.buffer=NB;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=f;bp.Q.value=q;const g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(a,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);n.connect(bp).connect(g).connect(dest);n.start(t,Math.random()*.5);n.stop(t+dur+.05)}
function bell(t,dest,f0,a,len){for(const [r,k] of[[1,1],[2.76,.62],[5.4,.38],[8.93,.22]]){const o=AC.createOscillator();o.frequency.value=f0*r;const g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(a*k,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+len/Math.pow(r,.35));o.connect(g).connect(dest);o.start(t);o.stop(t+len+.1)}}
let _dc=null;function distCurve(){if(_dc)return _dc;const n=1024,c=new Float32Array(n),k=38;for(let i=0;i<n;i++){const x=i*2/n-1;c[i]=(3+k)*x*.35/(Math.PI+k*Math.abs(x))}return _dc=c}
function roar(d){if(!AC||!NB)return;try{const t=AC.currentTime+.02,out=AC.createGain();out.gain.value=.62*Math.max(.12,1/(1+d*d*.01));out.connect(panTo(MON.x,MON.z));
  const ws=AC.createWaveShaper();ws.curve=distCurve();const bp=AC.createBiquadFilter();bp.type='bandpass';bp.Q.value=1.8;bp.frequency.setValueAtTime(480,t);bp.frequency.exponentialRampToValueAtTime(1650,t+.45);bp.frequency.exponentialRampToValueAtTime(600,t+2.3);
  const env=AC.createGain();env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(1,t+.1);env.gain.setValueAtTime(1,t+1.3);env.gain.exponentialRampToValueAtTime(.0001,t+2.4);ws.connect(bp).connect(env).connect(out);
  for(const f of[76,79.3,113]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f*.78,t);o.frequency.exponentialRampToValueAtTime(f*1.3,t+.35);o.frequency.exponentialRampToValueAtTime(f*.66,t+2.4);
    const rm=AC.createGain();rm.gain.value=.25;const mo=AC.createOscillator();mo.frequency.setValueAtTime(f*2.71,t);mo.frequency.exponentialRampToValueAtTime(f*3.4,t+.4);mo.connect(rm.gain);o.connect(rm).connect(ws);o.start(t);o.stop(t+2.5);mo.start(t);mo.stop(t+2.5)}
  const sq=AC.createOscillator();sq.type='square';sq.frequency.setValueAtTime(520,t);sq.frequency.exponentialRampToValueAtTime(900,t+.42);sq.frequency.exponentialRampToValueAtTime(400,t+2.2);
  const vib=AC.createOscillator(),vg=AC.createGain();vib.frequency.value=27;vg.gain.value=48;vib.connect(vg).connect(sq.frequency);
  const sb=AC.createBiquadFilter();sb.type='bandpass';sb.frequency.value=1900;sb.Q.value=5;const sg=AC.createGain();sg.gain.setValueAtTime(.0001,t);sg.gain.exponentialRampToValueAtTime(.3,t+.22);sg.gain.exponentialRampToValueAtTime(.0001,t+2.2);
  sq.connect(sb).connect(sg).connect(out);sq.start(t);sq.stop(t+2.3);vib.start(t);vib.stop(t+2.3);
  noiseHit(t,out,3200,4,.55,.6);noiseHit(t+.05,out,900,1.2,.35,1.4);bell(t,out,196,.28,1.7)}catch(e){}}
function rattle(d){if(!AC||!NB||d>20)return;try{const t=AC.currentTime,dest=panTo(MON.x,MON.z),a=.16/(1+d*d*.04);noiseHit(t,dest,2600,6,a,.09);noiseHit(t+.05,dest,3900,8,a*.6,.07)}catch(e){}}
function heartbeat(k){if(!AC)return;try{const t=AC.currentTime;for(const [dt,a] of[[0,1],[.17,.6]]){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(58,t+dt);o.frequency.exponentialRampToValueAtTime(38,t+dt+.12);g.gain.setValueAtTime(.0001,t+dt);g.gain.exponentialRampToValueAtTime(.32*k*a,t+dt+.015);g.gain.exponentialRampToValueAtTime(.0001,t+dt+.16);o.connect(g).connect(AC.destination);o.start(t+dt);o.stop(t+dt+.2)}}catch(e){}}
function screech(len){if(!AC||!NB)return;try{const t=AC.currentTime,out=AC.createGain();out.gain.value=.5;out.connect(AC.destination);const ws=AC.createWaveShaper();ws.curve=distCurve();
  for(const f of[310,317,465]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f,t);o.frequency.linearRampToValueAtTime(f*1.35,t+len*.6);o.frequency.exponentialRampToValueAtTime(f*.8,t+len);const g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3,t+.08);g.gain.setValueAtTime(.3,t+len-.15);g.gain.exponentialRampToValueAtTime(.0001,t+len);
    const vib=AC.createOscillator(),vg=AC.createGain();vib.frequency.value=18+Math.random()*9;vg.gain.value=f*.06;vib.connect(vg).connect(o.frequency);o.connect(g).connect(ws);o.start(t);o.stop(t+len+.05);vib.start(t);vib.stop(t+len+.05)}
  const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1500;bp.Q.value=1.4;ws.connect(bp).connect(out);noiseHit(t,out,4200,3,.25,len*.8)}catch(e){}}
function slamSound(){if(!AC||!NB)return;try{const t=AC.currentTime,out=AC.createGain();out.gain.value=.9;out.connect(AC.destination);const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(28,t+.35);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(1,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.6);o.connect(g).connect(out);o.start(t);o.stop(t+.65);
  noiseHit(t,out,700,.8,.9,.35);noiseHit(t+.01,out,2400,2,.5,.18);bell(t+.02,out,150,.15,.9)}catch(e){}}
function drip(){if(!AC)return;try{const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime,f=900+Math.random()*1400;
  o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.45,t+.09);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.05,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+.14);
  o.connect(g).connect(AC.destination);o.start(t);o.stop(t+.16)}catch(e){}}
function sound(gain,freq){if(!AC||!wGain)return;const t=AC.currentTime;wGain.gain.setTargetAtTime(gain,t,.4);wFilt.frequency.setTargetAtTime(freq,t,.3)}

