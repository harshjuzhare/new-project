(() => {
  "use strict";
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const $ = (id) => document.getElementById(id);
  const W = canvas.width, H = canvas.height;
  const LANES = [W * .25, W * .5, W * .75];
  const BEST_KEY = "lumen-loop-best-v1";
  let state = "ready", score = 0, best = Number(localStorage.getItem(BEST_KEY) || 0);
  let lane = 1, shields = 2, speed = 360, spawnTimer = 0, lastTime = 0, elapsed = 0;
  let objects = [], particles = [], stars = [], soundOn = true, audioCtx = null;
  let flash = 0, shake = 0, runCount = 0;
  $("best").textContent = format(best);
  for (let i=0;i<85;i++) stars.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.6+.3,a:Math.random()*.65+.15,s:20+Math.random()*55});

  function format(n){return String(Math.floor(n)).padStart(4,"0")}
  function tone(freq=440,duration=.07,type="sine",volume=.035){
    if(!soundOn)return;
    try{
      audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();
      const osc=audioCtx.createOscillator(), gain=audioCtx.createGain();
      osc.type=type;osc.frequency.value=freq;gain.gain.setValueAtTime(volume,audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);
      osc.connect(gain);gain.connect(audioCtx.destination);osc.start();osc.stop(audioCtx.currentTime+duration);
    }catch(_){}
  }
  function updateHud(){
    $("score").textContent=format(score);
    $("shields").textContent="◆".repeat(shields)+"◇".repeat(2-shields);
  }
  function start(){
    state="playing";score=0;lane=1;shields=2;speed=360;spawnTimer=.45;elapsed=0;objects=[];particles=[];flash=0;shake=0;
    $("overlay").classList.add("hidden");$("pauseBadge").hidden=true;$("runMessage").textContent="STAY IN THE FLOW";
    updateHud();tone(540,.12,"triangle");
    lastTime=performance.now();requestAnimationFrame(loop);
  }
  function endRun(){
    state="over";tone(110,.35,"sawtooth",.05);$("overlay").classList.remove("hidden");
    const isBest=score>best;if(isBest){best=score;localStorage.setItem(BEST_KEY,String(best));$("best").textContent=format(best)}
    $("overlay").innerHTML=`<div class="eyebrow">${isBest?"NEW PERSONAL BEST":"RUN COMPLETE"}</div><div class="logo-title">${format(score)}<br><span>POINTS</span></div><p class="intro">${isBest?"You found a new high score. Keep the signal alive.":"Every run makes the next one better."}</p><div class="howto">BEST RUN &nbsp; ${format(best)}</div><button id="startBtn" class="primary-btn">RUN IT BACK <b>↗</b></button><p class="micro">Tap left or right · Arrow keys · A / D</p>`;
    $("startBtn").addEventListener("click",start);
    $("runMessage").textContent=isBest?"NEW BEST — NICE RUN":"SIGNAL RESTORED. TRY AGAIN.";
  }
  function move(dir){if(state!=="playing")return;lane=Math.max(0,Math.min(2,lane+dir));tone(260+lane*100,.045,"sine",.018)}
  function spawn(){
    const obstacle=Math.random()<.58;
    const l=Math.floor(Math.random()*3);
    objects.push({lane:l,y:-35,type:obstacle?"glitch":"spark",r:obstacle?23:12,spin:Math.random()*6.28,passed:false});
    if(obstacle&&Math.random()<.23){const other=(l+1+Math.floor(Math.random()*2))%3;objects.push({lane:other,y:-190,type:"spark",r:12,spin:0,passed:false})}
  }
  function burst(x,y,color,count=12){
    for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,v=50+Math.random()*210;particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.45+Math.random()*.45,max:.9,r:2+Math.random()*3,color})}
  }
  function roundedRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
  function drawBackground(dt){
    ctx.fillStyle="#080d1b";ctx.fillRect(0,0,W,H);
    const grad=ctx.createRadialGradient(W/2,H*.42,20,W/2,H*.42,W*.75);grad.addColorStop(0,"#17294a");grad.addColorStop(1,"#080d1b");ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
    for(const s of stars){s.y+=s.s*dt;if(s.y>H){s.y=0;s.x=Math.random()*W}ctx.globalAlpha=s.a;ctx.fillStyle="#a6c8ff";ctx.fillRect(s.x,s.y,s.r,s.r)}
    ctx.globalAlpha=1;
    const offset=(elapsed*speed*.55)%90;
    for(let i=0;i<3;i++){const x=LANES[i];ctx.strokeStyle="#9ab6e51c";ctx.lineWidth=2;ctx.setLineDash([8,17]);ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();ctx.setLineDash([])}
    ctx.strokeStyle="#6cf4ed20";ctx.lineWidth=2;
    for(let y=-90+offset;y<H;y+=90){ctx.beginPath();ctx.moveTo(W*.12,y);ctx.lineTo(W*.88,y);ctx.stroke()}
    const edge=ctx.createLinearGradient(0,0,W,0);edge.addColorStop(0,"#6cf4ed00");edge.addColorStop(.5,"#6cf4ed12");edge.addColorStop(1,"#ff5e9c00");ctx.fillStyle=edge;ctx.fillRect(0,0,W,H);
  }
  function drawPlayer(){
    const x=LANES[lane],y=H-145;
    ctx.save();ctx.translate(x,y);
    ctx.shadowBlur=30;ctx.shadowColor="#6cf4ed";
    ctx.fillStyle="#6cf4ed";ctx.beginPath();ctx.moveTo(0,-27);ctx.lineTo(21,15);ctx.lineTo(0,8);ctx.lineTo(-21,15);ctx.closePath();ctx.fill();
    ctx.shadowBlur=0;ctx.fillStyle="#eaffff";ctx.beginPath();ctx.arc(0,-5,5,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#6cf4ed88";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,31,40,0,0,Math.PI*2);ctx.stroke();
    ctx.restore();
  }
  function drawObject(o){
    const x=LANES[o.lane],y=o.y;
    ctx.save();ctx.translate(x,y);o.spin+=.025;
    if(o.type==="spark"){
      ctx.rotate(o.spin);ctx.shadowBlur=22;ctx.shadowColor="#6cf4ed";ctx.fillStyle="#6cf4ed";ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(10,0);ctx.lineTo(0,15);ctx.lineTo(-10,0);ctx.closePath();ctx.fill();
      ctx.fillStyle="#eaffff";ctx.beginPath();ctx.arc(0,0,3,0,Math.PI*2);ctx.fill();
    }else{
      ctx.rotate(Math.sin(o.spin)*.12);ctx.shadowBlur=22;ctx.shadowColor="#ff5e9c";ctx.strokeStyle="#ff5e9c";ctx.lineWidth=4;roundedRect(-23,-23,46,46,9);ctx.stroke();ctx.fillStyle="#ff5e9c22";ctx.fill();ctx.strokeStyle="#ff9fbd";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-10,-9);ctx.lineTo(9,9);ctx.moveTo(9,-9);ctx.lineTo(-10,9);ctx.stroke();
    }
    ctx.restore();
  }
  function loop(now){
    if(state!=="playing")return;
    const dt=Math.min((now-lastTime)/1000,.035);lastTime=now;elapsed+=dt;
    speed=Math.min(690,360+elapsed*7);spawnTimer-=dt;
    if(spawnTimer<=0){spawn();spawnTimer=Math.max(.43,1.02-elapsed*.009)*(0.8+Math.random()*.35)}
    score+=Math.floor(dt*(10+speed/70));flash=Math.max(0,flash-dt*2.5);shake=Math.max(0,shake-dt*25);
    drawBackground(dt);
    for(let i=objects.length-1;i>=0;i--){
      const o=objects[i];o.y+=speed*dt;drawObject(o);
      const hitY=H-145;
      if(!o.passed&&o.y>hitY-24&&o.y<hitY+26&&o.lane===lane){
        o.passed=true;
        if(o.type==="spark"){score+=50;burst(LANES[lane],o.y,"#6cf4ed",15);tone(740,.09,"triangle",.04);objects.splice(i,1);continue}
        else{shields--;flash=.8;shake=9;burst(LANES[lane],o.y,"#ff5e9c",18);tone(150,.22,"square",.045);if(shields<=0){updateHud();endRun();return}}
      }
      if(o.y>H+50){if(o.type==="spark"&&!o.passed){}objects.splice(i,1)}
    }
    for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.97;p.vy*=.97;if(p.life<=0){particles.splice(i,1);continue}ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()}
    ctx.globalAlpha=1;
    if(flash>0){ctx.fillStyle=`rgba(255,70,140,${flash*.15})`;ctx.fillRect(0,0,W,H)}
    ctx.save();if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);drawPlayer();ctx.restore();
    updateHud();requestAnimationFrame(loop);
  }
  $("startBtn").addEventListener("click",start);
  $("soundToggle").addEventListener("click",()=>{soundOn=!soundOn;$("soundToggle").innerHTML=soundOn?'♫ <span>ON</span>':'♫ <span>OFF</span>';if(soundOn)tone(500,.08)});
  window.addEventListener("keydown",e=>{
    if(["ArrowLeft","ArrowRight"," ","a","d","A","D"].includes(e.key))e.preventDefault();
    if(e.key==="ArrowLeft"||e.key.toLowerCase()==="a")move(-1);
    if(e.key==="ArrowRight"||e.key.toLowerCase()==="d")move(1);
    if(e.key===" "&&state!=="playing")start();
    if(e.key==="Escape"&&state==="playing"){state="paused";$("pauseBadge").hidden=false}
    else if(e.key==="Escape"&&state==="paused"){state="playing";$("pauseBadge").hidden=true;lastTime=performance.now();requestAnimationFrame(loop)}
  });
  canvas.addEventListener("pointerdown",e=>{
    if(state!=="playing")return;const rect=canvas.getBoundingClientRect();const x=(e.clientX-rect.left)/rect.width;
    move(x<.5?-1:1);
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&state==="playing"){state="paused";$("pauseBadge").hidden=false}else if(!document.hidden&&state==="paused"){state="playing";$("pauseBadge").hidden=true;lastTime=performance.now();requestAnimationFrame(loop)}});
  if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
  drawBackground(0);drawPlayer();
})();