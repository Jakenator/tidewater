// Tidewater's words and settings for the files both games share (net.js, lobby.js, voice.js, marks.js). Blackout Site has its own: blackout/theme.js.
const THEME={
  room:'',local:'tw-',          // put in front of a crew code, so crews of the two games never meet
  who:'Diver',whoN:'divers',round:'dive',
  loading:'Lighting the lanterns…',inGame:'in the cave',
  started:'The dive has already started; you\'ll be pulled in.',hostEnded:'The host ended the dive',
  mark:{color:0xe4ddcc,life:26}, // life: metres of scratching before the stone is worn away
};
