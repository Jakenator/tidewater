// Every sound in the facility, made in code: sample by sample into short buffers the first time each is needed, then played from a
// spot in the world. sfx('claw',x,y,z) places a sound; walls and shut doors muffle it, and the corridors echo.
const SND={buf:{},bus:null,wet:null,n:0,master:.95,echo:.3,max:44};
const TAU=Math.PI*2,nz=()=>Math.random()*2-1,rnd=(a,b)=>a+Math.random()*(b-a);
// ---------- building blocks ----------
// a resonance: rings at f with a given bandwidth (Hz)
const reso=(f,bw,sr)=>{const r=Math.exp(-Math.PI*bw/sr);let y1=0,y2=0;return(x,ff)=>{const c=2*r*Math.cos(TAU*(ff||f)/sr),y=(1-r)*x+c*y1-r*r*y2;y2=y1;y1=y;return y}};
const lpf=(fc,sr)=>{let y=0;return(x,f)=>{y+=(x-y)*(1-Math.exp(-TAU*(f||fc)/sr));return y}};
const env=(t,a,h,d)=>t<0?0:t<a?t/a:t<a+h?1:Math.exp(-(t-a-h)/d);
// a curve through [time,value] points, eased
const curve=P=>t=>{if(t<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(t<P[i][0]){const u=(t-P[i-1][0])/(P[i][0]-P[i-1][0]),s=u*u*(3-2*u);return P[i-1][1]+(P[i][1]-P[i-1][1])*s}return P[P.length-1][1]};
// struck metal: a handful of ringing modes
const modes=(M,t)=>{let v=0;for(const [f,a,d] of M)v+=a*Math.sin(TAU*f*t)*Math.exp(-t/d);return v};
// A throat. A buzzing source with jitter (f: pitch over time) through mouth resonances that open and close, with growl laid over it.
// rough: [Hz, depth] of the flutter that makes a cry sound harsh; sub: an octave-down voice; two: a second, clashing voice
function throat(d,sr,o){const n=d.length;let p1=0,p2=0,ps=0,jt=0;const j=lpf(o.jf||70,sr),R=o.form.map(([f,bw])=>reso(f,bw,sr)),br=lpf(o.breathF||6000,sr),hp=lpf(300,sr);
  for(let i=0;i<n;i++){const t=i/sr;jt=j(nz())*(o.jit||.1)*9;const f=o.f(t)*(1+jt);p1+=f/sr;p2+=f*(o.twoR||1.19)/sr;ps+=f*.5/sr;
    const saw=x=>{x-=Math.floor(x);return Math.pow(1-x,3)*2.2-.55},a=o.a(t);let s=saw(p1)+(o.two||0)*saw(p2)+(o.sub||0)*saw(ps)+(o.breath||.1)*br(nz())*2.2;
    s*=a*(1-o.rough[1]*(.5+.5*Math.sin(TAU*o.rough[0]*t+3*Math.sin(t*31))));const op=o.open?o.open(t):1;let y=0;for(let k=0;k<R.length;k++)y+=R[k](s,o.form[k][0]*(k<2?.72+.28*op:1))*o.form[k][2];
    y=y*(o.gain||6)+s*(o.dry||.1);y-=hp(y)*.8;d[i]=y}
  // even it out before it's pushed: how hard drive bites no longer depends on the resonances, so it stays a voice and not a buzzer
  let e=0,m=0;for(let i=0;i<n;i++){const v=d[i]*d[i];e+=v;if(v>1e-9)m++}const g=.3*(o.drive||2)/Math.sqrt(e/Math.max(1,m)+1e-12);for(let i=0;i<n;i++)d[i]=Math.tanh(d[i]*g)}
// ---------- the library: name -> [seconds, how many versions, loudness, fill(d,sr)] ----------
const LIB={
  // a hard claw on steel plate: a bright click, a short ring, and the plate answering underneath
  claw:[.16,6,.8,(d,sr)=>{const k=rnd(.9,1.12),M=[[1930*k,.5,.011],[2870*k,.6,.015],[4420*k,.5,.010],[6130*k,.34,.007],[8300*k,.2,.004]],L=[[168*k,.5,.022],[331*k,.26,.016]],g2=rnd(.011,.02);for(let i=0;i<d.length;i++){const t=i/sr;d[i]=modes(M,t)+modes(L,t)*.7+nz()*Math.exp(-t/.0012)*.8+(t>g2?modes(M,t-g2)*.35:0)}}],
  // the big toe claw, tapped while it stands thinking
  tap:[.2,4,.7,(d,sr)=>{const k=rnd(.95,1.06),M=[[1480*k,.8,.02],[2340*k,.6,.024],[3710*k,.4,.014],[5600*k,.25,.008]];for(let i=0;i<d.length;i++){const t=i/sr;d[i]=modes(M,t)+nz()*Math.exp(-t/.001)*.6+Math.sin(TAU*190*t)*Math.exp(-t/.02)*.35}}],
  pad:[.22,3,.8,(d,sr)=>{const l=lpf(420,sr),k=rnd(.9,1.1);for(let i=0;i<d.length;i++){const t=i/sr;d[i]=Math.sin(TAU*(62*k*t+7*(1-Math.exp(-t*30))))*Math.exp(-t/.05)+l(nz())*Math.exp(-t/.03)*2}}],
  // "heard something": a rough, rising two-or-three-beat caw
  caw:[1.25,4,.95,(d,sr)=>{const b=rnd(.92,1.1),three=Math.random()<.5,S=three?[[0,.2],[.26,.2],[.54,.42]]:[[0,.24],[.36,.5]];const at=t=>{for(const [s,l] of S)if(t>=s&&t<s+l)return[(t-s)/l,l];return null};
    throat(d,sr,{f:t=>{const q=at(t);return q?b*(270+190*Math.sin(Math.min(1,q[0]*1.25)*Math.PI*.8)-70*q[0]):250},a:t=>{const q=at(t);return q?Math.min(1,q[0]*q[1]/.018)*Math.pow(1-q[0],.55):0},open:t=>{const q=at(t);return q?Math.sin(Math.min(1,q[0]*1.4)*Math.PI):0},
      form:[[880,170,1],[1720,240,.8],[3050,420,.5]],rough:[38,.55],sub:.7,breath:.35,jit:.13,gain:7,drive:1.25})}],
  // "sees you": the screech. A yelp that rips upward, two voices that clash, fluttering at the rate ears find hardest to bear
  screech:[1.75,3,1,(d,sr)=>{const b=rnd(.94,1.08),f=curve([[0,520*b],[.09,980*b],[.24,1840*b],[.62,1720*b],[.95,1980*b],[1.25,1320*b],[1.6,560*b]]);
    throat(d,sr,{f:t=>f(t)*(1+.035*Math.sin(TAU*11*t)),a:t=>Math.min(1,t/.02)*(t<1.15?1:Math.exp(-(t-1.15)/.14)),open:t=>Math.min(1,t/.2),form:[[1500,300,1],[2950,420,1],[4700,700,.75],[760,200,.35]],rough:[57,.72],two:.8,twoR:1.187,sub:.55,breath:.75,breathF:9000,jit:.16,jf:120,gain:5,dry:.22,drive:2.3});
    const c=curve([[0,90],[.2,170],[1.2,120],[1.7,70]]);let p=0;const l=lpf(900,sr);for(let i=0;i<d.length;i++){const t=i/sr;p+=c(t)/sr;d[i]=d[i]*.9+l(Math.sign(Math.sin(TAU*p)))*.28*Math.min(1,t/.05)*Math.exp(-Math.max(0,t-1.1)/.15)}}],
  // starting a hunt: a short bark down in the chest
  bark:[.7,3,.9,(d,sr)=>{const b=rnd(.9,1.1);throat(d,sr,{f:t=>b*(150+130*Math.exp(-t*7)),a:t=>env(t,.012,.12,.11),open:t=>Math.exp(-t*4),form:[[620,150,1],[1240,200,.8],[2600,400,.4]],rough:[31,.6],sub:.9,breath:.5,jit:.16,gain:8,drive:1.4})}],
  // throat clicks, the sound it makes while it thinks
  chitter:[1.1,4,.7,(d,sr)=>{const r1=reso(720,110,sr),r2=reso(1480,160,sr),r3=reso(2700,300,sr),n=8+Math.floor(Math.random()*6),at=[];let t0=.02;for(let i=0;i<n;i++){at.push(t0);t0+=rnd(.038,.052)*(1+i*.055)}
    let k=0;for(let i=0;i<d.length;i++){const t=i/sr;let x=0;while(k<n&&t>=at[k])k++;const u=k?t-at[k-1]:1;x=(nz()*.6+1)*Math.exp(-u/.0022)*(.55+.45*Math.sin(k*1.7));d[i]=Math.tanh((r1(x)*1+r2(x)*.9+r3(x)*.5)*26)}}],
  snarl:[1.3,3,.95,(d,sr)=>{const b=rnd(.9,1.1);throat(d,sr,{f:t=>b*(74+34*Math.sin(t*4)),a:t=>env(t,.06,.5,.25),open:t=>.5+.5*Math.sin(t*7),form:[[480,120,1],[1050,180,.9],[2300,380,.5]],rough:[27,.8],sub:.5,breath:.9,jit:.2,gain:9,drive:1.4})}],
  sniff:[.9,3,.55,(d,sr)=>{const a=reso(1300,500,sr),b=reso(2900,900,sr);for(let i=0;i<d.length;i++){const t=i/sr,q=(t%.3)/.3,e=t<.85?Math.pow(Math.sin(Math.min(1,q*1.5)*Math.PI),2):0,x=nz()*e;d[i]=a(x)*5+b(x)*3}}],
  // claws dragged down a steel door
  scratch:[.62,5,.9,(d,sr)=>{const n=3,R=[];for(let k=0;k<n;k++)R.push([reso(rnd(1700,2600),50,sr),reso(rnd(3300,5200),80,sr),rnd(.0,.04),rnd(60,130)]);const l=rnd(.3,.45);for(let i=0;i<d.length;i++){const t=i/sr;let v=0;for(const [a,b,s,g] of R){const u=t-s;if(u<0||u>l)continue;const e=Math.sin(Math.PI*u/l),x=nz()*e*(.35+.65*Math.pow(Math.abs(Math.sin(TAU*g*u)),5));v+=a(x,1900+700*u/l)*9+b(x)*7}d[i]=v+Math.sin(TAU*120*t)*Math.exp(-t/.04)*.3}}],
  bang:[.7,3,1,(d,sr)=>{const k=rnd(.9,1.1),l=lpf(700,sr);for(let i=0;i<d.length;i++){const t=i/sr;d[i]=Math.sin(TAU*(70*k*t+3*(1-Math.exp(-t*40))))*Math.exp(-t/.09)*1.2+modes([[214*k,.5,.13],[347*k,.4,.1],[586*k,.3,.07],[911*k,.2,.05]],t)+l(nz())*Math.exp(-t/.03)*2.4}}],
  rattle:[.5,3,.7,(d,sr)=>{const at=[0,.07,.13,.22,.28].map(v=>v+rnd(0,.02)),k=rnd(.9,1.1);for(let i=0;i<d.length;i++){const t=i/sr;let v=0;for(const a of at)if(t>a)v+=modes([[1260*k,.5,.02],[2210*k,.5,.016],[3480*k,.3,.01]],t-a)+nz()*Math.exp(-(t-a)/.0015)*.5;d[i]=v}}],
  doorOpen:[.75,2,.8,(d,sr)=>{const a=lpf(5200,sr),b=lpf(900,sr);let p=0;for(let i=0;i<d.length;i++){const t=i/sr;p+=(130+190*Math.min(1,t/.3))/sr;const x=nz();d[i]=(a(x)-b(x))*(t<.42?Math.min(1,t/.02)*(1-t/.5):0)*.9+Math.sin(TAU*p)*.16*env(t-.03,.04,.28,.03)+(t>.38?modes([[96,.9,.06],[240,.5,.05],[720,.25,.03]],t-.38):0)}}],
  doorShut:[.8,2,.95,(d,sr)=>{const a=lpf(4200,sr),b=lpf(700,sr);let p=0;for(let i=0;i<d.length;i++){const t=i/sr;p+=(330-170*Math.min(1,t/.33))/sr;const x=nz();d[i]=(a(x)-b(x))*(t<.38?Math.min(1,t/.02):Math.exp(-(t-.38)/.04))*.5+Math.sin(TAU*p)*.16*(t<.36?1:0)+(t>.36?modes([[74,1.6,.09],[188,.9,.07],[430,.5,.05],[1310,.25,.025]],t-.36)+nz()*Math.exp(-(t-.36)/.004)*.7:0)}}],
  beep:[.16,1,.35,(d,sr)=>{for(let i=0;i<d.length;i++){const t=i/sr;d[i]=Math.sign(Math.sin(TAU*1240*t))*.5*env(t,.003,.06,.012)}}],
  deny:[.42,1,.4,(d,sr)=>{const l=lpf(1500,sr);for(let i=0;i<d.length;i++){const t=i/sr,q=t%.2;d[i]=l(Math.sign(Math.sin(TAU*185*t)))*(t<.38?env(q,.004,.1,.015):0)}}],
  // an upper window giving way: the blow, the burst, then pieces raining onto the plate floor
  glassHit:[.6,2,.95,(d,sr)=>{const k=rnd(.9,1.1);for(let i=0;i<d.length;i++){const t=i/sr;d[i]=Math.sin(TAU*(92*k*t+2*(1-Math.exp(-t*50))))*Math.exp(-t/.08)*1.1+modes([[517*k,.4,.09],[1130*k,.3,.07],[2470*k,.2,.05],[3900*k,.14,.03]],t)*(1+.6*Math.sin(TAU*47*t))+nz()*Math.exp(-t/.003)*.6}}],
  smash:[2.1,2,1,(d,sr)=>{const n=130,Q=[];for(let i=0;i<n;i++){const s=Math.pow(Math.random(),2.1)*1.35;Q.push([Math.floor(s*sr),rnd(2300,9800),rnd(.1,.6)*(1-s*.45),rnd(.008,.05)])}const h=lpf(1800,sr);for(let i=0;i<d.length;i++){const t=i/sr,x=nz();d[i]=(x-h(x))*(Math.exp(-t/.07)*1.7+Math.exp(-t/.3)*.35)+Math.sin(TAU*80*t)*Math.exp(-t/.1)}
    for(const [s,f,a,dc] of Q)for(let i=0;i<dc*7*sr&&s+i<d.length;i++){const t=i/sr;d[s+i]+=a*(Math.sin(TAU*f*t)+.5*Math.sin(TAU*f*1.51*t))*Math.exp(-t/dc)}}],
  land:[.6,2,1,(d,sr)=>{const l=lpf(500,sr);for(let i=0;i<d.length;i++){const t=i/sr;d[i]=Math.sin(TAU*(48*t+4*(1-Math.exp(-t*28))))*Math.exp(-t/.12)*1.4+l(nz())*Math.exp(-t/.05)*2.6+modes([[1900,.3,.02],[3100,.3,.016],[143,.6,.12],[287,.3,.09]],t)}}],
  lever:[.7,1,.9,(d,sr)=>{for(let i=0;i<d.length;i++){const t=i/sr;d[i]=modes([[410,.4,.03],[1700,.3,.02]],t)+(t>.22?modes([[82,1.4,.09],[233,.8,.08],[640,.5,.05],[2100,.3,.02]],t-.22)+nz()*Math.exp(-(t-.22)/.006)*.8:0)}}],
  // the generators catching: a cough, then a climb to a steady 50 Hz growl with a turbine whine on top
  power:[6.5,1,1,(d,sr)=>{const f=curve([[0,9],[.5,16],[.9,11],[3.6,50],[6.5,50]]),w=curve([[0,60],[1,120],[4,1180],[6.5,1240]]),l=lpf(520,sr);let p=0,q=0;for(let i=0;i<d.length;i++){const t=i/sr;p+=f(t)/sr;q+=w(t)/sr;const a=Math.min(1,.3+t/3)*(t>5?Math.max(0,1-(t-5)/1.5):1);d[i]=(l(Math.sign(Math.sin(TAU*p))+.6*Math.sign(Math.sin(TAU*p*2.01))+nz()*.5)*.8+Math.sin(TAU*q)*.12*Math.min(1,t/3)+Math.sin(TAU*q*1.5)*.05)*a}}],
  tubeOn:[.5,3,.7,(d,sr)=>{const l=lpf(3000,sr);for(let i=0;i<d.length;i++){const t=i/sr;d[i]=modes([[130,1.2,.05],[390,.5,.04],[2300,.3,.012]],t)+nz()*Math.exp(-t/.002)*.7+l(Math.sign(Math.sin(TAU*120*t)))*.16*((t>.05&&t<.09)||(t>.15&&t<.3)?1:0)}}],
  klaxon:[1.5,1,.8,(d,sr)=>{const a=reso(620,160,sr),b=reso(1500,300,sr);let p=0;for(let i=0;i<d.length;i++){const t=i/sr;p+=(t<.62?392:294)/sr;const x=Math.sign(Math.sin(TAU*p)+.3*Math.sin(TAU*p*2))*(t<1.25?Math.min(1,t/.02):Math.exp(-(t-1.25)/.05));d[i]=Math.tanh((a(x)*8+b(x)*5)*1.2)}}],
  // the gate: chain links ticking over a deep steel groan
  gate:[4,1,.95,(d,sr)=>{const a=reso(73,14,sr),b=reso(151,22,sr),c=reso(329,40,sr),g=lpf(220,sr);for(let i=0;i<d.length;i++){const t=i/sr,q=t%.25,x=nz();d[i]=a(x)*14+b(x)*9*(1+.4*Math.sin(TAU*t*.5))+c(x)*3+modes([[640,.35,.03],[1490,.25,.02],[2600,.16,.012]],q)+g(Math.sign(Math.sin(TAU*31*t)))*.4}}],
  gateEnd:[1.4,1,1,(d,sr)=>{for(let i=0;i<d.length;i++){const t=i/sr;d[i]=modes([[43,1.8,.25],[97,1,.2],[213,.7,.16],[488,.4,.1],[1210,.2,.04]],t)+nz()*Math.exp(-t/.01)}}],
  locker:[.55,2,.75,(d,sr)=>{const k=rnd(.93,1.08);for(let i=0;i<d.length;i++){const t=i/sr;d[i]=modes([[312*k,.6,.05],[587*k,.5,.06],[1240*k,.4,.04],[2110*k,.25,.03]],t)+nz()*Math.exp(-t/.004)*.6+(t>.2?modes([[261*k,.6,.06],[733*k,.4,.05]],t-.2):0)}}],
  click:[.06,1,.4,(d,sr)=>{for(let i=0;i<d.length;i++){const t=i/sr;d[i]=modes([[2100,.6,.004],[3900,.4,.003]],t)+(t>.02?modes([[1700,.4,.004]],t-.02):0)}}],
  squelch:[.2,2,.35,(d,sr)=>{const a=reso(1700,900,sr);for(let i=0;i<d.length;i++){const t=i/sr;d[i]=a(nz())*5*(t<.13?1:Math.exp(-(t-.13)/.01))+(t<.004?nz():0)}}],
  bite:[.8,2,1,(d,sr)=>{const l=lpf(1600,sr),at=[0,.13,.31];for(let i=0;i<d.length;i++){const t=i/sr;let v=0;for(const a of at)if(t>a){const u=t-a;v+=l(nz())*Math.exp(-u/.03)*(1.6)*(Math.random()<.5?1:.3)+Math.sin(TAU*70*u)*Math.exp(-u/.07)}d[i]=Math.tanh(v*1.6)}}],
  step:[.13,4,.5,(d,sr)=>{const l=lpf(900,sr),k=rnd(.9,1.1);for(let i=0;i<d.length;i++){const t=i/sr;d[i]=l(nz())*Math.exp(-t/.012)*1.6+Math.sin(TAU*118*k*t)*Math.exp(-t/.025)*.6+modes([[423*k,.12,.03],[911*k,.08,.02]],t)}}],
};
function sndMake(name,sr){const [sec,n,lv,fill]=LIB[name],o=[];for(let k=0;k<n;k++){const d=new Float32Array(Math.floor(sec*sr));fill(d,sr);let pk=0,m=0;for(let i=0;i<d.length;i++)m+=d[i];m/=d.length;for(let i=0;i<d.length;i++){d[i]-=m;pk=Math.max(pk,Math.abs(d[i]))}const g=lv/Math.max(pk,1e-6),e=Math.min(200,d.length>>3);for(let i=0;i<d.length;i++)d[i]*=g*Math.min(1,(d.length-i)/e);o.push(d)}return o}
function sndGet(name){let b=SND.buf[name];if(!b){b=SND.buf[name]=sndMake(name,AC.sampleRate).map(d=>{const a=AC.createBuffer(1,d.length,AC.sampleRate);a.copyToChannel(d,0);return a})}return b[Math.floor(Math.random()*b.length)]}
function sndBus(){if(SND.bus)return;const c=AC.createDynamicsCompressor();c.threshold.value=-14;c.knee.value=10;c.ratio.value=5;c.attack.value=.002;c.release.value=.18;SND.bus=AC.createGain();SND.bus.gain.value=SND.master;SND.bus.connect(c).connect(AC.destination);SND.wet=AC.createGain();SND.wet.gain.value=.8;SND.wet.connect(netVerb())}
// build everything a few at a time once sound is allowed, so nothing stutters when it's first heard
{const base=audioOn;audioOn=function(){base();if(!AC||SND.pre)return;SND.pre=true;const L=Object.keys(LIB);const go=()=>{const k=L.shift();if(!k)return;try{sndGet(k)}catch(e){}setTimeout(go,30)};setTimeout(go,200)}}
// how a spot sounds from where you stand: [loudness distance, muffle in Hz]
function sndPath(x,z){const d=Math.hypot(x-P.x,z-P.z);if(!M||d>70)return[d,16000];if(clearPath(P.x,P.z,x,z))return[d,16000];const a=cellOf(P.x,P.z),b=standCell(x,z);if(a<0||b<0)return[d*1.6,700];
  const w=flowTo(a)[b],r=w>1e8?d*2.2:Math.max(d,w*.7);return[Math.min(r,d*2.4+2),clamp(5200/(1+r*.13),380,2600)]}
// o: vol, rate, ref (full volume inside this many metres), far (gone beyond), dry (no echo), loop
function sfx(name,x,y,z,o){if(!AC||AC.state!=='running'||SND.n>SND.max)return null;o=o||{};const [d,f]=sndPath(x,z),far=o.far||34;if(d>far)return null;try{sndBus();
    const s=AC.createBufferSource(),g=AC.createGain(),p=AC.createPanner(),lp=AC.createBiquadFilter(),w=AC.createGain(),ref=o.ref||3;s.buffer=sndGet(name);s.playbackRate.value=(o.rate||1)*(o.loop?1:rnd(.96,1.04));if(o.loop)s.loop=true;
    lp.type='lowpass';lp.frequency.value=f;p.panningModel='HRTF';p.distanceModel='linear';p.rolloffFactor=0;setPos(p,x,y,z);
    const v=(o.vol==null?1:o.vol)*(d<ref?1:Math.pow(ref/d,1.05))*clamp((far-d)/(far*.25),0,1);g.gain.value=v;w.gain.value=o.dry?0:SND.echo*(.5+Math.min(1,d/12));
    s.connect(lp).connect(g).connect(p).connect(SND.bus);g.connect(w).connect(SND.wet);SND.n++;s.onended=()=>{SND.n--;p.disconnect();w.disconnect()};s.start();return{s,g,p,lp,v}}catch(e){return null}}
// a sound with no place: in your hands or your head
function sfxMe(name,vol,rate){if(!AC||AC.state!=='running')return;try{sndBus();const s=AC.createBufferSource(),g=AC.createGain();s.buffer=sndGet(name);s.playbackRate.value=rate||1;g.gain.value=vol==null?1:vol;s.connect(g).connect(SND.bus);s.start()}catch(e){}}
// ---------- the room itself: a low electrical hum that changes when the power comes back, and air in the vents ----------
const HUM={o:null};
function humTick(on,lit){if(!AC||AC.state!=='running')return;if(!HUM.o){HUM.g=AC.createGain();HUM.g.gain.value=0;HUM.h=AC.createGain();HUM.h.gain.value=0;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;HUM.o=[50,100.4].map((f,i)=>{const o=AC.createOscillator();o.type=i?'triangle':'sawtooth';o.frequency.value=f;o.connect(lp);o.start();return o});lp.connect(HUM.g).connect(AC.destination);
    const bz=AC.createOscillator(),bp=AC.createBiquadFilter();bz.type='sawtooth';bz.frequency.value=120;bp.type='bandpass';bp.frequency.value=2900;bp.Q.value=1.2;bz.connect(bp).connect(HUM.h).connect(AC.destination);bz.start()}
  const t=AC.currentTime;HUM.g.gain.setTargetAtTime(on?(lit?.02:.03):0,t,.5);HUM.h.gain.setTargetAtTime(on&&lit?.012:0,t,.8);sound(on?(lit?.03:.018):0,lit?700:240)}
// your ears: in a crew the voice code moves them; alone, this does
function earsTick(){if(!AC||NET.on)return;const L=AC.listener,c=camera.position;camera.getWorldDirection(_nv);
  if(L.positionX){L.positionX.value=c.x;L.positionY.value=c.y;L.positionZ.value=c.z;L.forwardX.value=_nv.x;L.forwardY.value=_nv.y;L.forwardZ.value=_nv.z;L.upX.value=0;L.upY.value=1;L.upZ.value=0}else{L.setPosition(c.x,c.y,c.z);L.setOrientation(_nv.x,_nv.y,_nv.z,0,1,0)}frontTick(c,_nv)}
