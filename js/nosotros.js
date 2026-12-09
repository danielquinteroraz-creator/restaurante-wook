(() => {
  const stage = document.querySelector('.about-stage');
  const stageTitle = document.querySelector('#about-title');
  const chef = document.querySelector('.about-chef');
  const chefTitle = document.querySelector('#chef-title');
  const light = document.querySelector('.about-stage-light');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const idleWeights = [305, 800, 460, 870, 650, 300, 795];
  let stageLetters = [];
  let chefLetters = [];
  let stageVisible = false;
  let chefVisible = false;
  let geometry;
  let pointer;
  let frame = 0;
  let x = 65;
  let y = 43;

  function split(title) {
    const text = title.textContent;
    const letters = [];
    title.setAttribute('aria-label', text);
    title.replaceChildren();
    text.split(' ').forEach((word, index) => {
      if (index) title.append(' ');
      const group = document.createElement('span');
      group.className = 'about-word';
      group.setAttribute('aria-hidden', 'true');
      for (const char of word) {
        const letter = document.createElement('span');
        letter.className = 'about-letter';
        letter.textContent = char;
        letters.push(letter);
        group.append(letter);
      }
      title.append(group);
    });
    return letters;
  }

  function measureStage() {
    geometry = {
      bounds: stage.getBoundingClientRect(),
      letters: stageLetters.map(letter => {
        const box = letter.getBoundingClientRect();
        return [box.left + box.width / 2, box.top + box.height / 2];
      })
    };
  }

  function weight(letter, target) {
    const next = (letter.weight ?? target) * .8 + target * .2;
    letter.weight = next;
    letter.style.setProperty('--about-weight', Math.round(Math.max(200, Math.min(900, next))));
    return Math.abs(next - target) > 1;
  }

  function paint(time) {
    frame = 0;
    if (document.hidden || reduced.matches) return;
    let moving = false;

    if (stageVisible) {
      if (!geometry) measureStage();
      const { bounds, letters } = geometry;
      const targetX = pointer ? (pointer.x - bounds.left) / bounds.width * 100 : 65 + Math.sin(time / 3500) * 19;
      const targetY = pointer ? (pointer.y - bounds.top) / bounds.height * 100 : 43 + Math.cos(time / 4200) * 13;
      x += (targetX - x) * .12;
      y += (targetY - y) * .12;
      light.style.setProperty('--room-x', x.toFixed(2) + '%');
      light.style.setProperty('--room-y', y.toFixed(2) + '%');
      const reach = Math.max(bounds.width * .51, 180);
      stageLetters.forEach((letter, index) => {
        const [cx, cy] = letters[index];
        const target = pointer
          ? 225 + 675 * Math.max(0, 1 - Math.hypot(pointer.x - cx, (pointer.y - cy) * .66) / reach)
          : idleWeights[index % idleWeights.length] + 65 * Math.sin(time / 1010 - index * .73);
        weight(letter, target);
      });
      moving = true;
    }

    if (chefVisible) {
      const bounds = chefTitle.getBoundingClientRect();
      const progress = (innerHeight * .88 - bounds.top) / (innerHeight * .82);
      const center = progress * (chefLetters.length + 2) - 1;
      chefLetters.forEach((letter, index) => {
        const target = 555 + 345 * Math.max(0, 1 - Math.abs(index - center) / 2.8);
        moving = weight(letter, target) || moving;
      });
    }

    if (moving) frame = requestAnimationFrame(paint);
  }

  function schedule() {
    if (!frame && !document.hidden && !reduced.matches && (stageVisible || chefVisible)) {
      frame = requestAnimationFrame(paint);
    }
  }

  function invalidate() {
    geometry = null;
    schedule();
  }

  function translateHeadings() {
    stageLetters = split(stageTitle);
    chefLetters = split(chefTitle);
    invalidate();
  }
  translateHeadings();
  document.addEventListener('wook:language', translateHeadings);
  stage.addEventListener('pointermove', event => {
    if (finePointer.matches && event.pointerType !== 'touch') pointer = { x: event.clientX, y: event.clientY };
  });
  stage.addEventListener('pointerleave', () => { pointer = null; });
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === stage) stageVisible = entry.isIntersecting;
      else chefVisible = entry.isIntersecting;
    }
    invalidate();
  });
  visibility.observe(stage);
  visibility.observe(chef);
  new ResizeObserver(invalidate).observe(stage);
  document.fonts.ready.then(invalidate);
  window.addEventListener('scroll', invalidate, { passive: true });
  document.addEventListener('visibilitychange', invalidate);
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      light.style.removeProperty('--room-x');
      light.style.removeProperty('--room-y');
    }
    invalidate();
  });

  const roomPlan = document.querySelector('.about-room-plan');
  const pins = [...roomPlan.querySelectorAll('.about-pin')];
  function setPin(active) {
    pins.forEach(pin => pin.setAttribute('aria-pressed', String(pin === active)));
  }
  pins.forEach(pin => pin.addEventListener('click', () => {
    setPin(pin.getAttribute('aria-pressed') === 'true' ? null : pin);
  }));
  roomPlan.addEventListener('keydown', event => {
    if (event.key === 'Escape') setPin(null);
  });
  document.addEventListener('pointerdown', event => {
    if (!roomPlan.contains(event.target)) setPin(null);
  });

  const receipt = document.querySelector('.hours-receipt');
  const stamp = receipt.querySelector('.hours-stamp');
  const madridDay = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', weekday: 'short' });
  function updateHours() {
    stamp.classList.toggle('closed-today', madridDay.format(new Date()) === 'Mon');
    stamp.hidden = false;
  }
  updateHours();
  document.addEventListener('visibilitychange', updateHours);
  setInterval(() => { if (!document.hidden) updateHours(); }, 60_000);
  const print = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    receipt.classList.add('print-in');
    print.disconnect();
  }, { threshold: .2 });
  print.observe(receipt);
})();
