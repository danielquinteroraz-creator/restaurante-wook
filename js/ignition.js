(() => {
  const stage = document.querySelector('.ignition');
  const canvas = stage.querySelector('canvas');
  const media = gsap.matchMedia();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fallback = new URLSearchParams(location.search).get('renderer') === 'fallback';
  const state = { decay: 0, ignition: document.querySelector('[data-igniting]') ? 0 : 1 };
  const brand = stage.querySelector('.stage-wordmark');
  const letters = [...brand.children];
  const weights = [310, 770, 470, 840];
  const clamp = gsap.utils.clamp(0, 1);
  let visible = true;
  let x = .53;
  let y = .44;
  let aimX = x;
  let aimY = y;
  let touchTime = 0;
  let tick = 0;
  let ready = false;
  let lastMask = '';

  const vertex = `
    attribute vec2 p;
    void main(){ gl_Position=vec4(p,0.,1.); }
  `;
  const fragment = `
    precision mediump float;
    uniform vec2 resolution, heat;
    uniform float t, decay, ignition;
    uniform sampler2D word;
    float hash(vec2 p){
      p=fract(p*vec2(123.34,456.21));
      p+=dot(p,p+45.32);
      return fract(p.x*p.y);
    }
    float noise(vec2 p){
      vec2 i=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
    }
    float fbm(vec2 p){
      return noise(p)*.53+noise(p*2.07)*.27+noise(p*4.11)*.13+noise(p*8.3)*.07;
    }
    void main(){
      vec2 uv=gl_FragCoord.xy/resolution;
      vec2 shifted=uv;
      shifted.x-=(heat.x-.5)*uv.y*.42;
      float flare=exp(-10.*abs(shifted.x-heat.x))*(.12+heat.y*.12);
      vec2 p=vec2(shifted.x*7.8, uv.y*3.8-t*.56);
      float warp=fbm(p+vec2(.0,t*.18));
      float tongues=fbm(vec2(p.x+warp*1.9,p.y*1.22));
      float crest=(tongues*.57+warp*.35+.23+flare)*(1.-decay*.57);
      float flame=clamp((crest-uv.y)*3.7+.1,0.,1.)*ignition;
      flame*=smoothstep(.21,.58,tongues+.12);
      vec3 coal=vec3(.21,.025,.043), ember=vec3(1.,.18,.035), brass=vec3(1.,.73,.34);
      vec3 color=mix(coal,ember,smoothstep(.055,.51,flame));
      color=mix(color,brass,smoothstep(.46,.9,flame));
      color=mix(color,vec3(1.,.92,.69),smoothstep(.78,1.,flame));
      float smoke=fbm(vec2(uv.x*5.2,uv.y*3.2-t*.12)+warp*.8);
      vec3 haze=vec3(.115,.062,.12)*smoke*(.5+decay*.5);
      vec2 grid=vec2(uv.x*64., (uv.y-t*.08)*29.);
      vec2 seed=floor(grid), cell=fract(grid);
      float sparks=step(.91,hash(seed))*smoothstep(.095,.015,length(cell-vec2(.45,.47)))*(1.-uv.y)*ignition;
      float mask=texture2D(word,vec2(uv.x,1.-uv.y)).a;
      vec3 ash=vec3(.043,.027,.045);
      vec3 inside=mix(ash+haze,color,ignition*(1.-decay*.46));
      inside+=vec3(.16,.092,.054)*smoothstep(.26,.74,warp);
      vec3 outside=vec3(.019,.012,.019)+haze*.55+sparks*vec3(.8,.24,.044);
      gl_FragColor=vec4(mix(outside,inside,mask)+sparks*mask*.3,1.);
    }
  `;

  function initGL() {
    if (fallback) return null;
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) return null;
    function compile(type, code) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      return shader;
    }
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(program, 'p');
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(pos);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
    const loc = Object.fromEntries(['resolution','heat','t','decay','ignition','word'].map(key => [key, gl.getUniformLocation(program, key)]));
    gl.uniform1i(loc.word, 0);

    const mask = document.createElement('canvas');
    const context = mask.getContext('2d');
    function resize() {
      const ratio = innerWidth < 720 ? .69 : Math.min(1.5, devicePixelRatio) * .8;
      canvas.width = Math.max(1, Math.round(stage.clientWidth * ratio));
      canvas.height = Math.max(1, Math.round(stage.clientHeight * ratio));
      mask.width = canvas.width;
      mask.height = canvas.height;
      gl.viewport(0, 0, canvas.width, canvas.height);
      lastMask = '';
    }
    function drawMask() {
      const { width, height } = mask;
      const size = width * .225;
      const zones = [.157,.414,.646,.871];
      context.clearRect(0, 0, width, height);
      context.textAlign = 'center';
      context.textBaseline = 'alphabetic';
      context.fillStyle = '#fff';
      letters.forEach((letter, i) => {
        const scale = 1 - state.decay * .12;
        const weight = Math.round(weights[i] / 12) * 12;
        context.font = weight + ' ' + size * scale + 'px Unbounded';
        const posX = width * (zones[i] + (zones[i] - .5) * state.decay * .23);
        const posY = height * (.43 - state.decay * .035) + size * scale * .37;
        context.fillText(letter.textContent, posX, posY, width * (i === 0 ? .29 : .245));
      });
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
    }
    return {
      resize,
      draw(time) {
        const key = weights.map(weight => Math.round(weight / 12)).join(',') + ':' + Math.round(state.decay * 100);
        if (key !== lastMask) {
          drawMask();
          lastMask = key;
        }
        gl.uniform2f(loc.resolution, canvas.width, canvas.height);
        gl.uniform2f(loc.heat, x, y);
        gl.uniform1f(loc.t, time);
        gl.uniform1f(loc.decay, state.decay);
        gl.uniform1f(loc.ignition, state.ignition);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  }

  let renderer;
  try { renderer = initGL(); } catch { renderer = null; }
  function render(time) {
    const motion = !reduced.matches;
    x += (aimX - x) * .1;
    y += (aimY - y) * .1;
    letters.forEach((letter, i) => {
      const pos = [.157,.414,.646,.871][i];
      const target = !motion ? 700 : touchTime
        ? 240 + 655 * clamp(1 - Math.abs(x - pos) / .48)
        : [310,770,470,840][i] + Math.sin(time * 1.55 - i * .91) * 72;
      weights[i] = motion ? weights[i] + (target - weights[i]) * .14 : target;
      if (!renderer) letter.style.setProperty('--weight', Math.round(weights[i]));
    });
    if (renderer) renderer.draw(time + 4);
  }
  function frame(time) {
    tick = 0;
    if (!visible || document.hidden || reduced.matches || !ready) return;
    render(time / 1000);
    tick = requestAnimationFrame(frame);
  }
  function sync() {
    cancelAnimationFrame(tick);
    if (!visible || document.hidden || !ready) return;
    if (reduced.matches) render(0);
    else tick = requestAnimationFrame(frame);
  }
  const resize = () => {
    renderer?.resize();
    sync();
  };
  document.fonts.ready.then(() => {
    ready = true;
    resize();
    stage.dataset.renderer = renderer ? 'webgl' : 'fallback';
  });
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(stage);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', () => { if (reduced.matches) state.ignition = 1; sync(); });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderer = null;
    stage.dataset.renderer = 'fallback';
    sync();
  });
  stage.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const bounds = stage.getBoundingClientRect();
    aimX = clamp((event.clientX - bounds.left) / bounds.width);
    aimY = clamp(1 - (event.clientY - bounds.top) / bounds.height);
    touchTime = 1;
  }, { passive: true });
  stage.addEventListener('pointerleave', () => { touchTime = 0; aimX = .53; aimY = .44; });
  document.addEventListener('wook:ignite', () => gsap.to(state, { ignition: 1, duration: .55, ease: 'wook' }));
  if (!state.ignition) gsap.to(state, { ignition: 1, duration: .75, delay: .52, ease: 'wook' });

  media.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.timeline({ scrollTrigger: { trigger: stage, start: 'top top', end: '+=65%', pin: true, scrub: .65, anticipatePin: 1, refreshPriority: 10 } })
      .to(state, { decay: 1, ease: 'none' }, 0)
      .to(brand.children, { x: index => (index - 1.5) * 34, scale: .88, opacity: .45, ease: 'none' }, 0);
    // This module loads after motion.js, so its pin is created after the chef/night pins further down.
    // Re-sort and refresh so those later sections account for the hero's pin spacing.
    ScrollTrigger.sort();
    ScrollTrigger.refresh();

    const ticker = document.querySelector('.pass-ticker');
    const tape = ticker.querySelector('.ticker-track');
    let tapeX = 0;
    let pace = 1;
    let intended = 1;
    const speed = ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate(self) { intended = self.direction * (1 + Math.min(3.1, Math.abs(self.getVelocity()) / 520)); }
    });
    const writeTape = gsap.quickSetter(tape, 'x', 'px');
    let tapeWidth = tape.firstElementChild.offsetWidth;
    const trackSize = new ResizeObserver(() => { tapeWidth = tape.firstElementChild.offsetWidth; });
    trackSize.observe(tape.firstElementChild);
    let tapeVisible = false;
    const tapeObserver = new IntersectionObserver(([entry]) => { tapeVisible = entry.isIntersecting; });
    tapeObserver.observe(ticker);
    function moveTape(_time, delta) {
      if (!tapeVisible || document.hidden || ticker.matches(':hover,:focus-within,.paused') || !tapeWidth) return;
      intended += (Math.sign(intended) - intended) * .035;
      pace += (intended - pace) * .13;
      tapeX = gsap.utils.wrap(-tapeWidth, 0, tapeX - pace * Math.min(delta, 32) * .042);
      writeTape(tapeX);
    }
    gsap.ticker.add(moveTape);

    const rail = document.querySelector('.order-rail');
    const track = rail.firstElementChild;
    rail.classList.add('gsap-rail');
    rail.scrollLeft = 0;
    const swing = { angle: 0 };
    const swingTo = gsap.quickTo(swing, 'angle', { duration: .33, ease: 'back.out(1.3)',
      onUpdate: () => track.style.setProperty('--drag-angle', swing.angle + 'deg') });
    const limit = () => Math.min(0, rail.clientWidth - track.scrollWidth);
    const snaps = value => gsap.utils.clamp(limit(), 0, Math.round(value / 110) * 110);
    const [drag] = Draggable.create(track, {
      type: 'x', bounds: { minX: limit(), maxX: 0 }, inertia: true, snap: snaps, cursor: 'grab', allowNativeTouchScrolling: true,
      onDragStart() { rail.classList.add('moving'); },
      onDrag() { swingTo(gsap.utils.clamp(-11,11,InertiaPlugin.getVelocity(track,'x') / 120)); },
      onThrowUpdate() { swingTo(gsap.utils.clamp(-9,9,InertiaPlugin.getVelocity(track,'x') / 135)); },
      onDragEnd() { rail.classList.remove('moving'); swingTo(0); },
      onThrowComplete() { swingTo(0); }
    });
    function moveRail(x) { gsap.to(track, { x: gsap.utils.clamp(limit(), 0, x), duration: .42, ease: 'wook', overwrite: 'auto', onComplete: () => drag.update() }); }
    function onKey(event) {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const x = Number(gsap.getProperty(track,'x'));
      moveRail({ArrowLeft:x+290,ArrowRight:x-290,Home:0,End:limit()}[event.key]);
    }
    function onWheel(event) {
      if (!event.shiftKey && !event.deltaX) return;
      event.preventDefault();
      moveRail(Number(gsap.getProperty(track,'x')) - (event.deltaX || event.deltaY) * (event.deltaMode === 1 ? 18 : 1));
    }
    function onFocus(event) {
      const ticket = event.target.closest('.order-ticket');
      if (!ticket || !ticket.matches(':focus-visible')) return;
      const bounds = rail.getBoundingClientRect();
      const item = ticket.getBoundingClientRect();
      rail.scrollLeft = 0;
      if (item.left < bounds.left || item.right > bounds.right) moveRail(-ticket.offsetLeft + 22);
    }
    rail.addEventListener('keydown',onKey);
    rail.addEventListener('wheel',onWheel,{passive:false});
    rail.addEventListener('focusin',onFocus);
    const railSize = new ResizeObserver(() => drag.applyBounds({ minX: limit(), maxX: 0 }));
    railSize.observe(rail);
    railSize.observe(track);

    const night = document.querySelector('.night-section');
    const strip = night.querySelector('.night-timeline');
    const panels = [...strip.children];
    strip.classList.add('night-motion');
    const colors = ['#352213','#542419','#281429','#0b0a0c'];
    let hour = 0;
    const horizontal = gsap.timeline({ scrollTrigger: {
      trigger: night, pin: true, start: 'top top', end: '+=230%', scrub: .65, anticipatePin: 1,
      onUpdate(self) {
        const index = Math.min(3, Math.round(self.progress * 3));
        if (index === hour) return;
        hour = index;
        const time = panels[index].querySelector('time');
        gsap.to(time, { scrambleText: { text: time.dateTime, chars: '0123456789', speed: .5 }, duration: .42, overwrite: 'auto' });
      }
    } });
    horizontal.to(panels, { xPercent: -300, ease: 'none', duration: 3 }, 0);
    colors.slice(1).forEach((color,index) => horizontal.to(night, { backgroundColor: color, ease: 'none', duration: 1 }, index));
    panels.forEach((panel,index) => {
      const image = panel.querySelector('img');
      horizontal.fromTo(image, { xPercent: 4, scale: 1.1 }, { xPercent: -4, scale: 1.1, duration: 1.1, ease: 'none' }, Math.max(0,index-.55));
    });

    return () => {
      speed.kill();
      gsap.ticker.remove(moveTape);
      trackSize.disconnect();
      tapeObserver.disconnect();
      drag.kill();
      railSize.disconnect();
      rail.classList.remove('gsap-rail','moving');
      rail.removeEventListener('keydown',onKey);
      rail.removeEventListener('wheel',onWheel);
      rail.removeEventListener('focusin',onFocus);
      strip.classList.remove('night-motion');
      panels.forEach(panel => { const time = panel.querySelector('time'); gsap.killTweensOf(time); time.textContent = time.dateTime; });
      state.decay = 0;
      sync();
    };
  });
})();
