const music=new Audio('./assets/audio/Anomaly.mp3');
music.loop=true;music.autoplay=false;music.preload='auto';music.volume=.4;
let muted=false,started=false;
try{const saved=JSON.parse(localStorage.getItem('tower-music')||'null');if(saved){muted=!!saved.muted;music.volume=Math.max(0,Math.min(1,Number(saved.volume)||0));}}catch{}
const toggle=document.getElementById('musicToggle'),checkbox=document.getElementById('musicMute'),volume=document.getElementById('musicVolume');
function sync(){music.muted=muted;toggle.textContent=muted?'♫ OFF':'♫ ON';toggle.setAttribute('aria-label',muted?'Unmute music':'Mute music');toggle.setAttribute('aria-pressed',String(muted));checkbox.checked=muted;volume.value=music.volume;try{localStorage.setItem('tower-music',JSON.stringify({muted,volume:music.volume}));}catch{}}
function play(){if(started&&!document.hidden&&music.paused)music.play().catch(()=>{});}
export function startSoundtrack(){started=true;play();}
// Retry a blocked playback request only after entering the game.
for(const event of ['pointerdown','keydown'])document.addEventListener(event,()=>{if(music.paused)play();},{capture:true});
music.addEventListener('ended',()=>{music.currentTime=0;play();});
toggle.onclick=()=>{muted=!muted;sync();play();};checkbox.onchange=()=>{muted=checkbox.checked;sync();play();};volume.oninput=()=>{music.volume=Number(volume.value);sync();};
document.addEventListener('visibilitychange',()=>{if(document.hidden)music.pause();else play();});
sync();
