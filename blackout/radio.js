// The walkie-talkie: hold Tab and everyone in the crew hears you wherever they are, live, through a tinny little speaker.
// The catch: it's their radio that makes the noise, so anything near them hears it too. Someone who's out can still use it.
const RADIO={near:4,vol:.95,on:false};   // near: how far raptors hear a crackling radio (m)
const PAR={h:null,st:'off',o:null},REC={on:false,ghost:false};
const lostNow=()=>NET.on&&NET.round>0&&G.phase==='end'&&!NET.over&&[...NET.peers.values()].some(p=>peerOn(p));
function parReset(){RADIO.on=REC.on=false}
function radioKey(down){if(down===RADIO.on)return;if(down){if(!NET.on||!(G.phase==='play'&&!DEATH.on||lostNow()))return;if(NET.muted||!micTrack()){say(NET.muted?'Your microphone is off (N).':'No microphone, so the radio stays quiet.');return}}
  RADIO.on=REC.on=down;sfxMe('squelch',down?.6:.8);NET.sT=0;parHud()}
addEventListener('keydown',e=>{if(e.code==='Tab'&&!e.repeat)radioKey(true)});addEventListener('keyup',e=>{if(e.code==='Tab')radioKey(false)});addEventListener('blur',()=>radioKey(false));
const parNoise=()=>{for(const p of NET.peers.values())if(p.tx&&p.st&&p.st.vd>-46)return RADIO.near;return RADIO.on?RADIO.near*.5:0};
function parHud(){const el=$('parHud'),eg=$('ghostNote'),l=lostNow();el.hidden=!(RADIO.on&&G.phase==='play');if(!el.hidden)el.textContent='● On the radio · everyone can hear you';eg.hidden=!l;if(l)eg.textContent=RADIO.on?'● On the radio…':'You can still reach your crew: hold Tab to talk on the radio.'}
// every crewmate's voice gets a second way out: band-limited, a little crushed, and close to your ear
{const base=netChain;netChain=function(p){const had=!!p.ch,n=base(p);if(had)return p.ch.nodes;const tap=AC.createGain(),hp=AC.createBiquadFilter(),lp=AC.createBiquadFilter(),pk=AC.createBiquadFilter(),ws=AC.createWaveShaper(),g=AC.createGain();
    hp.type='highpass';hp.frequency.value=480;lp.type='lowpass';lp.frequency.value=2700;pk.type='peaking';pk.frequency.value=1500;pk.gain.value=8;const c=new Float32Array(513);for(let i=0;i<513;i++)c[i]=Math.tanh((i/256-1)*3.2)*.72;ws.curve=c;g.gain.value=0;
    tap.connect(hp).connect(pk).connect(ws).connect(lp).connect(g).connect(AC.destination);p.ch.rg=g;p.ch.nodes=[tap,...n];return p.ch.nodes}}
function parTick(){if(RADIO.on&&!(G.phase==='play'&&!DEATH.on||lostNow()))radioKey(false);
  const hear=G.phase==='play'||G.phase==='paused'||G.phase==='end';for(const p of NET.peers.values()){const tx=!!(p.st&&p.st.r===NET.round&&p.st.tx&&hear);if(tx!==!!p.tx){p.tx=tx;if(hear)sfxMe('squelch',tx?.5:.7)}
    if(p.ch&&p.ch.rg)p.ch.rg.gain.setTargetAtTime(tx?RADIO.vol*pVol(p):0,AC.currentTime,.02);if(p.body&&p.body.led)p.body.led.color.setHex(tx?0xff4020:0x203020)}
  if(ME.led)ME.led.color.setHex(RADIO.on?0xff4020:0x203020)}
function parRender(){}function parRecv(){}function clipRecv(){}
