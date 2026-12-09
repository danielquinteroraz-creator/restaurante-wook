(() => {
  const switcher = document.querySelector('.light-switch');
  const hint = document.querySelector('.light-hint');
  const categories = document.querySelector('#menu-nav');
  const menu = document.querySelector('#menu-sections');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(pointer: coarse)');
  const beam = document.createElement('div');
  beam.className = 'menu-shade';
  beam.setAttribute('aria-hidden', 'true');
  document.body.append(beam);
  let lightsOn = reduced.matches;
  let used = false;
  let active;
  let parked;
  let idle;
  let x = innerWidth * .55;
  let y = innerHeight * .52;
  const light = { x, y };
  function updateBeam() {
    beam.style.setProperty('--beam-x', light.x + 'px');
    beam.style.setProperty('--beam-y', light.y + 'px');
  }
  const xTo = gsap.quickTo(light, 'x', { duration: .27, ease: 'wook', onUpdate: updateBeam });
  const yTo = gsap.quickTo(light, 'y', { duration: .27, ease: 'wook', onUpdate: updateBeam });
  const size = new ResizeObserver(() => document.body.style.setProperty('--menu-height', categories.offsetHeight + 'px'));
  size.observe(categories);

  function setLights(value) {
    lightsOn = value;
    beam.hidden = lightsOn;
    switcher.setAttribute('aria-pressed', String(lightsOn));
    hint.hidden = lightsOn || used;
  }
  function firstUse() {
    if (used) return;
    used = true;
    clearTimeout(idle);
    hint.hidden = true;
  }
  if (touch.matches && !lightsOn) idle = setTimeout(() => { if (!used) setLights(true); }, 8000);
  setLights(lightsOn);
  switcher.addEventListener('click', () => {
    firstUse();
    setLights(!lightsOn);
  });
  reduced.addEventListener('change', () => { if (reduced.matches) setLights(true); });

  function setBeam(clientX, clientY) {
    x = clientX;
    y = clientY;
    if (reduced.matches) {
      light.x = x;
      light.y = y;
      updateBeam();
    } else {
      xTo(x);
      yTo(y);
    }
  }

  function animateDish(dish) {
    if (active === dish) return;
    active?.classList.remove('dish-lit');
    active = dish;
    if (!dish) return;
    dish.classList.add('dish-lit');
    if (reduced.matches) return;
    const title = dish.querySelector('h3');
    const price = dish.querySelector('strong');
    const finalText = price.dataset.text || price.textContent;
    price.dataset.text = finalText;
    gsap.fromTo(title, { fontWeight: 470 }, { fontWeight: 840, duration: .28, ease: 'wook', yoyo: true, repeat: 1, overwrite: 'auto', clearProps: 'fontWeight' });
    gsap.to(price, { scrambleText: { text: finalText, chars: '0123456789', speed: .6 }, duration: .39, overwrite: true });
  }
  function aimAt(element) {
    const bounds = element.getBoundingClientRect();
    setBeam(bounds.left + bounds.width * .46, Math.min(innerHeight - 30, Math.max(30, bounds.top + bounds.height / 2)));
    animateDish(element.closest('.dish'));
  }
  document.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' && !event.isPrimary) return;
    firstUse();
    parked = null;
    setBeam(event.clientX,event.clientY);
    animateDish(event.target.closest('.dish'));
  }, { passive: true });
  document.addEventListener('pointerup', event => {
    if (event.pointerType !== 'touch') return;
    firstUse();
    const dish = event.target.closest('.dish');
    if (dish) {
      parked = dish;
      aimAt(dish);
    } else setBeam(event.clientX,event.clientY);
  }, { passive: true });
  document.addEventListener('focusin', event => {
    const node = event.target.closest('.dish,.filter,.tasting');
    if (!node) return;
    firstUse();
    parked = node;
    requestAnimationFrame(() => aimAt(node));
  });
  let scrollFrame = 0;
  window.addEventListener('scroll', () => {
    if (parked && !parked.hidden && !parked.closest('section[hidden]') && !scrollFrame) scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      if (parked) aimAt(parked);
    });
  }, { passive: true });
  document.addEventListener('wook:language', () => {
    menu.querySelectorAll('.dish strong').forEach(price => {
      gsap.killTweensOf(price);
      delete price.dataset.text;
    });
    animateDish(null);
  });
})();
