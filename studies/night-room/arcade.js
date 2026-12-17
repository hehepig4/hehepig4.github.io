'use strict';

(() => {
  const dialog = document.getElementById('pig-arcade');
  const trigger = document.getElementById('arcade-trigger');
  const guestTrigger = document.querySelector('.welcome-art');
  const host = dialog.querySelector('.arcade-case');
  const screen = dialog.querySelector('.arcade-screen');
  const canvas = screen.querySelector('canvas');
  const g = canvas.getContext('2d');
  const score = screen.querySelector('.arcade-score');
  const start = screen.querySelector('.arcade-start');
  const pauseButton = screen.querySelector('.arcade-pause');
  const result = screen.querySelector('.arcade-finish');
  const bestLabel = screen.querySelector('.arcade-best');
  const bestKey = 'night-room.garden.best';
  let best = 0;
  try { best = Math.max(0, parseInt(localStorage.getItem(bestKey),10) || 0); } catch { /* Session only. */ }
  const status = screen.querySelector('[role=status]');
  const duckButton = screen.querySelector('[data-move=duck]');
  const jumpButton = screen.querySelector('[data-move=jump]');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const size = canvas.width;
  const floor = 233, pigX = 55;
  const openingSpeed = 88, cruisingSpeed = 210, accelerationTime = 45;
  const physicsStep = 1/120;
  const carrotHeights = [20,32,46];
  const firstHazards = ['carrot','drumstick','carrot','carrot'];
  // Fast initial lift and extra impulse only during the first part of a held press.
  const takeoffSpeed = 338, riseGravity = 1320, fallGravity = 920;
  const holdAssist = 680, holdLimit = .18, fastFallSpeed = 430;
  const jumpBuffer = .125, landingTime = .115;
  const jumpInputs = new Set(), downInputs = new Set();
  const poseHeights = [26,25,26,25,25,27,26,15];
  const poses = {run:[0,1,2,3], takeoff:4, air:5, landing:6, duck:7};
  const artwork = {};
  let artReady, flight, returningPose, sceneFrame = 0, lastFrame = 0;
  let height, speedY, heldRise, queuedJump, landing;
  let runTime, distance, obstacles, spawned, grownCarrots, elapsedRemainder;
  let state = 'ready';
  let entranceVersion = 0;

  function loadArt() {
    if (!artReady) {
      const assets = {pig:'pig-poses.png',garden:'moonlit-garden.webp',carrot:'garden-carrot.png',drumstick:'garden-drumstick.png'};
      artReady = Promise.all(Object.entries(assets).map(async ([key,name]) => {
        const img = new Image();
        img.src = dialog.dataset.assets + name;
        await img.decode();
        artwork[key] = img;
      })).catch(() => { artReady = null; throw new Error('Garden artwork unavailable'); });
    }
    return artReady;
  }

  function setState(next) {
    state = next;
    dialog.dataset.state = next;
    pauseButton.hidden = next !== 'running';
    if (next === 'over') {
      result.textContent = Number(score.value);
      if (Number(score.value) > best) {
        best = Number(score.value);
        try { localStorage.setItem(bestKey, String(best)); } catch { /* Session only. */ }
      }
    }
    bestLabel.hidden = !best;
    bestLabel.querySelector('b').textContent = best;
    if (next === 'running') status.textContent = '';
    else {
      const label = dialog.querySelector('strong[data-state="'+next+'"]');
      status.textContent = next === 'over' ? label.textContent + ' · ' + score.value : label.textContent;
    }
  }

  function clearInputs() {
    jumpInputs.clear();
    jumpButton.setAttribute('aria-pressed','false');
    queuedJump = 0;
    heldRise = holdLimit;
    downInputs.clear();
    duckButton.setAttribute('aria-pressed','false');
  }

  function reset() {
    clearInputs();
    height = 0; speedY = 0; heldRise = 0; landing = 0;
    runTime = 0; distance = 0; spawned = 0; grownCarrots = 0; elapsedRemainder = 0;
    obstacles = [];
    score.value = '0000';
    lastFrame = 0;
  }

  function drawPig(ctx, frame, x, foot) {
    if (artwork.pig) ctx.drawImage(artwork.pig,frame*40,0,40,36,Math.round(x),Math.round(foot)-36,40,36);
  }

  function currentPose() {
    if (height > 0 || speedY > 0) {
      if (speedY > 190) return poses.takeoff;
      return speedY < -185 ? poses.landing : poses.air;
    }
    if (downInputs.size) return poses.duck;
    if (landing > landingTime-.045) return poses.landing;
    return poses.run[Math.floor(distance/12)%4];
  }

  function draw(withPig = true) {
    g.imageSmoothingEnabled = false;
    g.clearRect(0,0,size,size);
    if (!artwork.garden) return;
    // The skyline moves slowly while the soil slides at the runner's speed.
    // Mirrored adjoining strips keep both edges of the painting continuous.
    const garden = artwork.garden;
    function strip(sourceY, stripHeight, offset) {
      const period = garden.width*2;
      const startX = -Math.floor(offset%period);
      for (let i=0;i<3;i++) {
        const x = startX+i*garden.width;
        if (x >= size || x+garden.width <= 0) continue;
        g.save();
        if (i%2) { g.translate(x+garden.width,0); g.scale(-1,1); }
        else g.translate(x,0);
        g.drawImage(garden,0,sourceY,garden.width,stripHeight,0,sourceY,garden.width,stripHeight);
        g.restore();
      }
    }
    strip(0,214,12+distance*.09);
    strip(214,106,12+distance);
    for (const ob of obstacles) {
      const x = Math.round(ob.x);
      if (ob.kind === 'carrot') {
        g.drawImage(artwork.carrot,x,floor-ob.h+1,ob.w,ob.h);
      } else {
        const bob = Math.round(Math.sin(runTime*3.3+ob.phase));
        const y = floor-19-ob.h+bob;
        g.fillStyle='#58303c';g.fillRect(x+Math.floor(ob.w*.59),0,3,y+4);
        g.fillStyle='#e5b499';g.fillRect(x+Math.floor(ob.w*.59)+1,0,1,y+4);
        g.drawImage(artwork.drumstick,x,y,ob.w,ob.h);
      }
    }
    if (withPig) {
      // A stable contact point makes a high arc and a fast landing easier to judge.
      const half = Math.max(7, 16-Math.round(height/8));
      g.fillStyle = height > 30 ? '#42203875' : '#37192d9c';
      g.fillRect(pigX+20-half,floor,half*2,2);
      g.fillRect(pigX+23-half,floor+2,half*2-6,1);
      if (landing > 0 && !still.matches) {
        const progress = 1-landing/landingTime;
        const lift = Math.round(Math.sin(Math.PI*progress)*4);
        const span = Math.round(14+12*progress);
        g.fillStyle = '#e3a45d';
        for (const sign of [-1,1]) {
          const x = pigX+20+span*sign;
          g.fillRect(x,floor-2-lift,2,2);
          g.fillRect(x-sign*5,floor-lift,2,1);
        }
      }
      drawPig(g,currentPose(),pigX,floor-height);
    }
  }

  function spawnObstacle() {
    // Introduce a short jump, a duck, then medium and tall carrots before mixing hazards.
    const kind = firstHazards[spawned] || (Math.random() < .56 ? 'carrot' : 'drumstick');
    let width = 22, height = 49;
    if (kind === 'carrot') {
      const tier = grownCarrots < carrotHeights.length ? grownCarrots : Math.floor(Math.random()*carrotHeights.length);
      grownCarrots++;
      height = carrotHeights[tier];
      width = Math.round(height*artwork.carrot.width/artwork.carrot.height);
    }
    obstacles.push({kind,x:size+8,w:width,h:height,phase:spawned});
    spawned++;
  }

  function hasHit(ob) {
    // Loose leaves and the pig's tail aren't solid. Keep a comfortable timing window at walking pace.
    const carrot = ob.kind === 'carrot';
    const inset = carrot ? Math.round(ob.w*.3) : 4;
    if (pigX+29 <= ob.x+inset || pigX+11 >= ob.x+ob.w-inset) return false;
    if (carrot) return height < Math.round(ob.h*.72);
    const foot = floor-height;
    // The hanging cord continues above the drumstick. Passing underneath is the safe route.
    return foot-(!height && downInputs.size ? 13 : 23) < floor-19+Math.round(Math.sin(runTime*3.3+ob.phase))-1;
  }

  function takeOff() {
    speedY = takeoffSpeed;
    heldRise = jumpInputs.size ? 0 : holdLimit;
    queuedJump = 0;
    landing = 0;
  }

  function advance(dt) {
    runTime += dt;
    // Smoothly approach cruising speed using active play time. Pausing never advances the ramp.
    const speed = openingSpeed + (cruisingSpeed-openingSpeed) * -Math.expm1(-runTime/accelerationTime);
    distance += speed*dt;
    landing = Math.max(0,landing-dt);
    if (height > 0 || speedY !== 0) {
      let gravity = speedY > 0 ? riseGravity : fallGravity;
      if (speedY > 0 && jumpInputs.size && heldRise < holdLimit) {
        const assist = Math.min(dt,holdLimit-heldRise);
        gravity -= holdAssist * assist/dt;
        heldRise += assist;
      }
      // A softer apex leaves room to read the next obstacle, without delaying takeoff or diving.
      if (Math.abs(speedY) < 95) gravity *= .62;
      height += speedY*dt - .5*gravity*dt*dt;
      speedY -= gravity*dt;
      if (height <= 0) {
        height = 0; speedY = 0;
        landing = landingTime;
        if (queuedJump > 0) takeOff();
      }
    }
    queuedJump = Math.max(0,queuedJump-dt);
    const last = obstacles[obstacles.length-1];
    if (!last || last.x < size-Math.max(159,speed*1.32)) spawnObstacle();
    for (const ob of obstacles) ob.x -= speed*dt;
    if (obstacles[0].x+obstacles[0].w < 0) obstacles.shift();
    return obstacles.some(hasHit);
  }

  function tick(now) {
    if (!dialog.open || state !== 'running' || dialog.dataset.phase !== 'playing') return;
    // A short hitch may skip wall time but never skips a collision or changes the jump arc.
    elapsedRemainder += Math.min((now-(lastFrame||now))/1000,.08);
    lastFrame = now;
    let hit = false;
    while (elapsedRemainder >= physicsStep && !hit) {
      hit = advance(physicsStep);
      elapsedRemainder -= physicsStep;
    }
    const value = String(Math.floor(distance/12)).padStart(4,'0');
    if (value !== score.value) score.value = value;
    draw();
    if (hit) {
      clearInputs(); setState('over'); start.focus({preventScroll:true}); return;
    }
    sceneFrame = requestAnimationFrame(tick);
  }

  function startRun() {
    if (dialog.dataset.phase !== 'playing' || state === 'running' || !artwork.garden) return;
    if (state !== 'paused') reset();
    lastFrame = 0;
    setState('running');
    dialog.focus({preventScroll:true});
    sceneFrame = requestAnimationFrame(tick);
  }

  function pressJump(source) {
    if (state === 'paused') { startRun(); return; }
    if (state !== 'running') startRun();
    if (state !== 'running' || jumpInputs.has(source)) return;
    jumpInputs.add(source);
    jumpButton.setAttribute('aria-pressed','true');
    if (height === 0 && speedY === 0) takeOff();
    // Only a fresh press just before landing can chain another jump.
    else if (speedY < 0) queuedJump = jumpBuffer;
  }

  function pressDown(source) {
    if (state !== 'running' || downInputs.has(source)) return;
    downInputs.add(source);
    queuedJump = 0;
    duckButton.setAttribute('aria-pressed','true');
    if (height > 0 || speedY > 0) speedY = Math.min(speedY,-fastFallSpeed);
  }

  function release(source) {
    if (jumpInputs.delete(source) && !jumpInputs.size) {
      heldRise = holdLimit;
      jumpButton.setAttribute('aria-pressed','false');
    }
    if (downInputs.delete(source)) duckButton.setAttribute('aria-pressed',String(downInputs.size > 0));
  }

  function pause() {
    if (state !== 'running') return;
    cancelAnimationFrame(sceneFrame);
    clearInputs(); setState('paused');
    start.focus({preventScroll:true});
  }

  function flightGeometry() {
    const from = document.querySelector('.board-shell').getBoundingClientRect();
    const to = host.getBoundingClientRect();
    const art = trigger.querySelector('img').getBoundingClientRect();
    const field = canvas.getBoundingClientRect();
    const unit = field.width/size;
    // The avatar file includes transparent margins. Its painted bounds meet the first running frame.
    const startPig = {x:art.x+art.width*9/144,y:art.y+art.height*20/144,w:art.width*129/144,h:art.height*110/144};
    const poseHeight = returningPose == null ? 26 : poseHeights[returningPose];
    const endPig = {x:field.x+(pigX+1)*unit,y:field.y+(floor-height-poseHeight)*unit,w:37*unit,h:poseHeight*unit};
    return {from,to,startPig,endPig};
  }

  function animateCabinet(opening, geometry) {
    const {from,to,startPig,endPig} = geometry;
    if (!flight) {
      flight = document.createElement('div');
      flight.className = 'flight-pig';
      flight.setAttribute('aria-hidden','true');
      const avatar = document.createElement('canvas'), runner = document.createElement('canvas');
      avatar.width=129; avatar.height=110;
      avatar.getContext('2d').drawImage(trigger.querySelector('img'),9,20,129,110,0,0,129,110);
      const frame = opening ? 0 : returningPose;
      runner.width=37; runner.height=poseHeights[frame];
      runner.getContext('2d').drawImage(artwork.pig,40*frame+1,36-runner.height,37,runner.height,0,0,37,runner.height);
      flight.append(avatar,runner); dialog.append(flight);
    }
    const duration = still.matches ? 0 : (opening ? 700 : 500);
    const options = {duration,easing:'cubic-bezier(.4,.06,.22,1)',direction:opening?'normal':'reverse',fill:'both'};
    const rect = b => ({left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px',translate:'0 0'});
    const at = (v,t) => startPig[v]+(endPig[v]-startPig[v])*t;
    const pigFrames = [0,.44,1].map(t => ({left:at('x',t)+'px',top:(at('y',t)-22*Math.sin(Math.PI*t))+'px',
      width:at('w',t)+'px',height:at('h',t)+'px',offset:t}));
    const animations = [
      host.animate([rect(from),{...rect(from),offset:.12},rect(to)],options),
      host.animate([{opacity:0},{opacity:1,offset:.16},{opacity:1}],options),
      trigger.closest('.board-shell').animate([{opacity:1},{opacity:0,offset:.16},{opacity:0}],options),
      screen.animate([{opacity:0,offset:0},{opacity:0,offset:.25},{opacity:1,offset:.88},{opacity:1}],options),
      flight.animate(pigFrames,options),
      flight.firstChild.animate([{opacity:1,transform:'scaleX(1)'},{opacity:1,transform:'scaleX(1)',offset:.40},
        {opacity:0,transform:'scaleX(.16)',offset:.63},{opacity:0,transform:'scaleX(.16)'}],options),
      flight.lastChild.animate([{opacity:0,transform:'scaleX(.12)'},{opacity:0,transform:'scaleX(.12)',offset:.47},
        {opacity:1,transform:'scaleX(1)',offset:.70},{opacity:1,transform:'scaleX(1)'}],options)
    ];
    return animations;
  }

  let motion = [];
  async function transition(opening) {
    const version = ++entranceVersion;
    // Reversing an in-flight opening keeps the very same frames and pixel coordinates.
    if (!opening && dialog.dataset.phase === 'opening' && motion.length) {
      dialog.dataset.phase = 'closing';
      motion.forEach(a=>a.reverse());
    } else {
      motion.forEach(a=>a.cancel()); motion = [];
      dialog.dataset.phase = opening?'opening':'closing';
      const geometry = flightGeometry();
      if (!opening) draw(false);
      motion = animateCabinet(opening,geometry);
    }
    const settled = await Promise.allSettled(motion.map(a=>a.finished));
    if (version !== entranceVersion || settled.some(s=>s.status==='rejected')) return;
    motion.forEach(a=>a.cancel()); motion=[];
    flight?.remove(); flight=null;
    if (opening) {
      dialog.dataset.phase = 'playing'; draw(); start.focus({preventScroll:true});
    } else {
      dialog.close(); dialog.removeAttribute('data-phase');
      document.body.classList.remove('has-arcade');
      updateWeather(); trigger.focus({preventScroll:true});
    }
  }

  async function open() {
    if (dialog.open || trigger.disabled) return;
    const view = location.href;
    trigger.disabled = true;
    try {
      await Promise.all([loadArt(),trigger.querySelector('img').decode()]);
      trigger.removeAttribute('title');
      if (dialog.open || view !== location.href || document.querySelector('dialog[open]')) return;
      dismissPanel(); showNotes(false); stopPassage(); stopCamera(); clearPointer();
      returningPose = null; reset(); setState('ready'); dialog.showModal();
      document.body.classList.add('has-arcade'); updateWeather(); draw(false);
      await transition(true);
    } catch {
      if (dialog.open) dialog.close();
      document.body.classList.remove('has-arcade'); updateWeather();
      status.textContent = dialog.dataset.error;
      trigger.title = dialog.dataset.error;
      trigger.focus({preventScroll:true});
    } finally {trigger.disabled = false;}
  }
  function close() {
    if (!dialog.open || dialog.dataset.phase === 'closing') return;
    trigger.disabled = false;
    cancelAnimationFrame(sceneFrame); returningPose = currentPose(); clearInputs();
    transition(false);
  }

  guestTrigger.addEventListener('click',() => {
    closeWelcome();
    open();
  });
  guestTrigger.addEventListener('pointerenter',()=>loadArt().catch(()=>{}),{once:true});
  trigger.addEventListener('click',open);
  trigger.addEventListener('pointerenter',()=>loadArt().catch(()=>{}),{once:true});
  trigger.addEventListener('focus',()=>loadArt().catch(()=>{}),{once:true});
  dialog.querySelector('.arcade-close').addEventListener('click',close);
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
  start.addEventListener('click',startRun);
  pauseButton.addEventListener('click',pause);
  // Pointer capture keeps press duration accurate if the thumb slides off the control.
  function bindControl(control, action) {
    control.addEventListener('pointerdown', e => {
      if (e.button !== 0 || dialog.dataset.phase !== 'playing') return;
      control.setPointerCapture(e.pointerId);
      action('pointer-'+e.pointerId);
    });
    for (const eventName of ['pointerup','pointercancel','lostpointercapture']) {
      control.addEventListener(eventName, e => release('pointer-'+e.pointerId));
    }
    // Native keyboard/assistive activation may emit a click without any pointer.
    control.addEventListener('click', e => {
      if (e.detail || dialog.dataset.phase !== 'playing') return;
      action('activation'); release('activation');
    });
  }
  bindControl(jumpButton,pressJump);
  bindControl(canvas,pressJump);
  bindControl(duckButton,pressDown);
  dialog.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || dialog.dataset.phase !== 'playing') return;
    const key = e.key.toLowerCase();
    if (key === 'p') {
      e.preventDefault();
      if (!e.repeat && state === 'running') pause();
      else if (!e.repeat && state === 'paused') startRun();
      return;
    }
    let action;
    if (key === 'arrowdown' || key === 's') action = pressDown;
    else if (key === 'arrowup' || key === 'w') action = pressJump;
    else if (key === ' ' || key === 'enter') {
      if (e.target === start && key === ' ' && state !== 'paused') action = pressJump;
      else if (e.target === duckButton) action = pressDown;
      else if (e.target === jumpButton || (key === ' ' && !e.target.closest('button'))) action = pressJump;
    }
    if (!action) return;
    e.preventDefault();
    if (!e.repeat) action('key-'+(e.code || key));
  });
  dialog.addEventListener('keyup', e => release('key-'+(e.code || e.key.toLowerCase())));
  document.addEventListener('visibilitychange',()=>{if(document.hidden && dialog.open) pause();});
  window.addEventListener('blur',()=>{if (dialog.open) pause();});
  window.addEventListener('hashchange',close);
})();
