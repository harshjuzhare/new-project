import { createState, startRun, moveLane, tick } from "./game-core.js";

(() => {
  "use strict";
  const canvas = document.getElementById("game");
  const ctx = canvas?.getContext("2d");
  const $ = id => document.getElementById(id);
  if (!canvas || !ctx) return;
  const W = canvas.width, H = canvas.height, LANES = [W*.25,W*.5,W*.75];
  const BEST_KEY = "lumen-loop-best-v1";
  let game = createState(), best = readBest(), lastTime = 0, raf = 0;
  let particles = [], stars = [], soundOn = true, audioCtx = null, flash = 0, shake = 0;
  const overlay = $("overlay"), startBtn = $("startBtn");
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  function readBest(){try{return Math.max(0,Number(localStorage.getItem(BEST_KEY))||0)}catch{return 0}}
  function saveBest(value){try{localStorage.setItem(BEST_KEY,String(value))}catch{/* storage may be unavailable */}}
  function format(value){return String(Math.floor(value)).padStart(4,"0")}
  function tone(freq=440,duration=.07,type="sine",volume=.03){
    if(!soundOn)return;
    try{
      audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();
      if(audioCtx.state==="suspended") audioCtx.resume();
      const osc=audioCtx.createOscillator(), gain=audioCtx.createGain();
      osc.type=type;osc.frequency.value=freq;gain.gain.setValueAtTime(volume,audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);
      osc.connect(gain);gain.connect(audioCtx.destination);osc.start();osc.stop(audioCtx.currentTime+duration);
    }catch{/* audio is an enhancement; gameplay remains available */}
  }
  function hud(){
    $("score").textContent=format(game.score);
    $("best").textContent=format(best);
    $("shields").textContent="◆".repeat(game.shields)+"◇".repeat(2-game.shields);
  }
  for(let i=0;i<85;i++)stars.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.5+.3,a:Math.random()*.55+.12,s:20+Math.random()*55});
  function start(){
    cancelAnimationFrame(raf);game=startRun(best);particles=[];flash=0;shake=0;
    overlay.classList.add("hidden");$("pauseBadge").hidden=true;$("runMessage").textContent="STAY IN THE FLOW";
    hud();tone(540,.12,"triangle");lastTime=performance.now();raf=requestAnimationFrame(loop);
  }
  function endRun(){
    game={...game,status:"over"};cancelAnimationFrame(raf);tone(110,.3,"sawtooth",.045);
    const isBest=game.score>best;if(isBest){best=game.score;saveBest(best)}
    overlay.classList.remove("hidden");
    overlay.innerHTML=`<div class="eyebrow">${isBest?"NEW PERSONAL BEST":"RUN COMPLETE"}</div><div class="logo-title">${format(game.score)}<br><span>POINTS</span></div><p class="intro">${isBest?"A new high score. Keep the signal alive.":"Every run makes the next one better."}</p><div class="howto">BEST RUN &nbsp; ${format(best)}</div><button id="startBtn" class="primary-btn">RUN IT BACK <b>↗</b></button><p class="micro">Tap left or right · Arrow keys · A / D</p>`;
    $("startBtn").addEventListener("click",start,{once:true});$("runMessage").textContent=isBest?"NEW BEST — NICE RUN":"SIGNAL RESTORED. TRY AGAIN.";hud();
  }
  function move(direction){const next=moveLane(game,direction);if(next!==game){game=next;tone(260+game.lane*100,.045,"sine",.018)}}
  function burst(x,y,color,count=12){
    for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,v=50+Math.random()*190;particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.45+Math.random()*.35,max:.8,r:2+Math.random()*2.5,color})}
  }
  function background(dt){
    ctx.fillStyle="#080d1b";ctx.fillRect(0,0,W,H);
    const grad=ctx.createRadialGradient(W/2,H*.42,20,W/2,H*.42,W*.75);grad.addColorStop(0,"#17294a");grad.addColorStop(1,"#080d1b");ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
    for(const star of stars){star.y+=star.s*dt;if(star.y>H){star.y=0;star.x=Math.random()*W}ctx.globalAlpha=star.a;ctx.fillStyle="#a6c8ff";ctx.fillRect(star.x,star.y,star.r,star.r)}
    ctx.globalAlpha=1;
    for(const x of LANES){ctx.strokeStyle="#9ab6e51c";ctx.lineWidth=2;ctx.setLineDash([8,17]);ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
    ctx.setLineDash([]);const offset=(game.elapsed*game.speed*.55)%90;ctx.strokeStyle="#6cf4ed20";
    for(let y=-90+offset;y<H;y+=90){ctx.beginPath();ctx.moveTo(W*.12,y);ctx.lineTo(W*.88,y);ctx.stroke()}
  }
  function player(){
    ctx.save();ctx.translate(LANES[game.lane],H-145);ctx.shadowBlur=30;ctx.shadowColor="#6cf4ed";ctx.fillStyle="#6cf4ed";
    ctx.beginPath();ctx.moveTo(0,-27);ctx.lineTo(21,15);ctx.lineTo(0,8);ctx.lineTo(-21,15);ctx.closePath();ctx.fill();
    ctx.shadowBlur=0;ctx.fillStyle="#eaffff";ctx.beginPath();ctx.arc(0,-5,5,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#6cf4ed88";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,31,40,0,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  function drawObject(o){
    const x=LANES[o.lane],y=o.y;ctx.save();ctx.translate(x,y);ctx.rotate(o.spin);
    if(o.type==="spark"){ctx.shadowBlur=22;ctx.shadowColor="#6cf4ed";ctx.fillStyle="#6cf4ed";ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(10,0);ctx.lineTo(0,15);ctx.lineTo(-10,0);ctx.closePath();ctx.fill();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(0,0,3,0,Math.PI*2);ctx.fill()}
    else{ctx.shadowBlur=22;ctx.shadowColor="#ff5e9c";ctx.strokeStyle="#ff5e9c";ctx.lineWidth=4;ctx.beginPath();ctx.roundRect(-23,-23,46,46,9);ctx.stroke();ctx.strokeStyle="#ff9fbd";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-10,-9);ctx.lineTo(9,9);ctx.moveTo(9,-9);ctx.lineTo(-10,9);ctx.stroke()}
    ctx.restore();
  }
  function render(dt){
    background(dt);
    for(const object of game.objects)drawObject(object);
    for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.97;p.vy*=.97;if(p.life<=0){particles.splice(i,1);continue}ctx.globalAlpha=p.life/p.max;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()}
    ctx.globalAlpha=1;if(flash>0){ctx.fillStyle=`rgba(255,70,140,${flash*.15})`;ctx.fillRect(0,0,W,H)}
    ctx.save();if(shake>0&&!reducedMotion)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);player();ctx.restore();
  }
  function loop(now){
    if(game.status!=="playing")return;
    const dt=Math.min(Math.max((now-lastTime)/1000,0),.05);lastTime=now;
    const previous=game;const result=tick(game,dt);game=result.state;
    for(const event of result.events){
      if(event.type==="collect"){burst(LANES[event.lane],event.y,"#6cf4ed",12);tone(740,.08,"triangle",.035)}
      if(event.type==="hit"){flash=.8;shake=8;burst(LANES[event.lane],event.y,"#ff5e9c",16);tone(150,.2,"square",.04)}
    }
    flash=Math.max(0,flash-dt*2.5);shake=Math.max(0,shake-dt*25);
    render(dt);hud();
    if(previous.status==="playing"&&game.status==="over"){endRun();return}
    raf=requestAnimationFrame(loop);
  }
  function togglePause(){
    if(game.status==="playing"){game={...game,status:"paused"};cancelAnimationFrame(raf);$("pauseBadge").hidden=false}
    else if(game.status==="paused"){game={...game,status:"playing"};$("pauseBadge").hidden=true;lastTime=performance.now();raf=requestAnimationFrame(loop)}
  }
  startBtn?.addEventListener("click",start);
  $("soundToggle")?.addEventListener("click",()=>{soundOn=!soundOn;$("soundToggle").innerHTML=soundOn?'♫ <span>ON</span>':'♫ <span>OFF</span>';if(soundOn)tone(500,.08)});
  window.addEventListener("keydown",event=>{
    if(["ArrowLeft","ArrowRight"," ","a","d","A","D","Escape"].includes(event.key))event.preventDefault();
    if(event.repeat)return;
    if(event.key==="ArrowLeft"||event.key.toLowerCase()==="a")move(-1);
    if(event.key==="ArrowRight"||event.key.toLowerCase()==="d")move(1);
    if(event.key===" "&&game.status!=="playing")start();
    if(event.key==="Escape")togglePause();
  });
  canvas.addEventListener("pointerdown",event=>{
    if(game.status!=="playing")return;const rect=canvas.getBoundingClientRect();move((event.clientX-rect.left)/rect.width<.5?-1:1);
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&game.status==="playing")togglePause()});
  if("serviceWorker" in navigator&&location.protocol!=="file:")window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
  hud();background(0);player();
})();