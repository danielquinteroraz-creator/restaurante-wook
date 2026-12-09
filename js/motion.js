(() => {
  gsap.registerPlugin(ScrollTrigger, SplitText, Flip, CustomEase, MorphSVGPlugin, DrawSVGPlugin,
    InertiaPlugin, Draggable, Observer, ScrambleTextPlugin);
  CustomEase.create('wook', '.18,.72,.23,1');
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const media = gsap.matchMedia();
  const main = $('main');
  let lenis;
  const refresh = gsap.delayedCall(.15, () => ScrollTrigger.refresh()).pause();
  document.fonts.ready.then(() => refresh.restart(true));
  document.addEventListener('load', event => { if (event.target instanceof HTMLImageElement) refresh.restart(true); }, true);

  const curtain = document.createElement('div');
  curtain.className = 'wook-curtain';
  curtain.hidden = true;
  curtain.setAttribute('aria-hidden', 'true');
  curtain.innerHTML = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18"/><path class="curtain-wok" d="M9 20h22m-20 0q9 17 18 0"/><path class="curtain-spark" d="M20 7Q17 12 20 15Q24 12 20 7Z"/></svg>';
  document.body.append(curtain);
  let seen = false;
  let transit = false;
  try {
    seen = sessionStorage.getItem('wook-ignition') === '1';
    transit = sessionStorage.getItem('wook-transit') === '1';
    sessionStorage.removeItem('wook-transit');
    if ($('.ignition')) sessionStorage.setItem('wook-ignition', '1');
  } catch {}
  let introDelay = 0;
  function unveil() {
    curtain.hidden = true;
    main.removeAttribute('data-igniting');
    document.dispatchEvent(new Event('wook:ignite'));
  }
  if (!reduce.matches && ((!seen && $('.ignition')) || transit)) {
    curtain.hidden = false;
    const first = !seen && $('.ignition') && !transit;
    introDelay = first ? .55 : .2;
    if (first) main.dataset.igniting = '';
    const timeline = gsap.timeline({ onComplete: unveil });
    const mark = curtain.querySelector('svg');
    const wok = curtain.querySelector('.curtain-wok');
    if (first) {
      timeline.from(mark, { scale: .6, opacity: 0, duration: .22, ease: 'wook' })
        .to(wok, { morphSVG: 'M11 20Q20 8 29 20Q20 32 11 20Z', duration: .28, ease: 'wook' }, .18)
        .to(mark, { rotation: 135, scale: .62, duration: .36, ease: 'wook' }, .24)
        .to(wok, { morphSVG: 'M20 15L22 20L20 25L18 20Z', duration: .2 }, .61)
        .to(mark, { scale: .17, opacity: .25, y: 55, duration: .32, ease: 'wook' }, .66);
    }
    timeline.to(curtain, { yPercent: -102, duration: .45, ease: 'wook' }, first ? .72 : .04);
    window.addEventListener('keydown', event => {
      if (!curtain.hidden && (event.key === 'Escape' || event.key === 'Tab')) timeline.progress(1);
    });
  }
  document.addEventListener('click', event => {
    const anchor = event.target.closest('a[href]');
    if (!anchor || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || anchor.target || anchor.download || reduce.matches) return;
    const url = new URL(anchor.href);
    if (url.origin !== location.origin || !url.pathname.endsWith('.html') || url.pathname === location.pathname) return;
    event.preventDefault();
    if (transit) return;
    transit = true;
    curtain.hidden = false;
    gsap.fromTo(curtain, { yPercent: -102 }, {
      yPercent: 0, duration: .36, ease: 'wook', onComplete() {
        try { sessionStorage.setItem('wook-transit', '1'); } catch {}
        location.assign(url.href);
      }
    });
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    transit = false;
    unveil();
  });
  transit = false;

  // Re-split translated nodes after the language handler replaces their text.
  function splitGroup(elements, options, build) {
    if (!elements.length) return () => {};
    let splits = [];
    let animation;
    const setup = () => {
      splits = elements.map(el => SplitText.create(el, options));
      animation = build(splits);
    };
    const reset = () => {
      const translated = elements.map(el => el.textContent);
      animation?.scrollTrigger?.kill();
      animation?.kill();
      splits.forEach(split => split.revert());
      elements.forEach((el, index) => { el.textContent = translated[index]; });
      setup();
      refresh.restart(true);
    };
    setup();
    document.addEventListener('wook:language', reset);
    return () => {
      document.removeEventListener('wook:language', reset);
      animation?.scrollTrigger?.kill();
      animation?.revert();
      splits.forEach(split => split.revert());
    };
  }

  media.add('(prefers-reduced-motion: no-preference)', () => {
    document.documentElement.classList.add('motion-on');
    lenis = new Lenis({
      duration: .78,
      smoothWheel: true,
      prevent: node => node.matches?.('.order-rail,.menu-nav,.nav-open #main-nav')
    });
    lenis.on('scroll', ScrollTrigger.update);
    const tick = time => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    const clean = [];
    const headings = $$('.page-head h1, .page-head .lede, .ignition .hero-inner .weight-title > span, .ignition .hero-inner .lede');
    clean.push(splitGroup(headings, { type: 'lines', mask: 'lines' }, splits =>
      gsap.from(splits.flatMap(split => split.lines), { yPercent: 104, duration: .74, stagger: .095, ease: 'wook', delay: introDelay })));

    for (const figure of $$('.about-knife, .about-room-plan, .chef-editorial figure')) {
      if (figure.closest('.chef-editorial')) continue;
      gsap.from(figure, { clipPath: 'inset(8% 0 22% 0)', duration: .9, ease: 'wook', scrollTrigger: { trigger: figure, start: 'top 92%', once: true } });
      gsap.fromTo(figure.querySelector('img'), { yPercent: -2, scale: 1.05 }, {
        yPercent: 2, ease: 'none', scrollTrigger: { trigger: figure, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }

    const manifesto = $('.manifesto');
    if (manifesto) {
      clean.push(splitGroup($$('.manifesto-phrase'), { type: 'words', aria: 'none' }, splits =>
        gsap.from(splits.flatMap(split => split.words), {
          opacity: .3, fontWeight: 280, yPercent: 10, stagger: .11, ease: 'none',
          scrollTrigger: { trigger: manifesto, start: 'top 85%', end: 'bottom 50%', scrub: .6 }
        })));
      for (const pin of $$('.about-pin')) {
        function pop() {
          if (pin.getAttribute('aria-pressed') === 'true' || pin.matches(':hover,:focus-visible')) {
            gsap.fromTo(pin.querySelector('.pin-label'), { scale: .91 }, { scale: 1, duration: .22, ease: 'wook', overwrite: 'auto' });
          }
        }
        for (const type of ['click', 'pointerenter', 'focus']) pin.addEventListener(type, pop);
        clean.push(() => {
          for (const type of ['click', 'pointerenter', 'focus']) pin.removeEventListener(type, pop);
        });
      }
      gsap.from('.about-clippings li', { y: 30, opacity: .35, rotate: -3, duration: .72, stagger: .15, ease: 'wook',
        scrollTrigger: { trigger: '.about-clippings', start: 'top 87%', once: true } });
      clean.push(splitGroup([$('#chef-title')], { type: 'chars' }, splits =>
        gsap.from(splits[0].chars, { fontWeight: 340, stagger: .09, ease: 'none',
          scrollTrigger: { trigger: '#chef-title', start: 'top 87%', end: 'bottom 48%', scrub: true } })));
    }

    const chef = $('.chef-editorial');
    if (chef) {
      const knife = chef.querySelector('figure');
      clean.push(splitGroup([...chef.querySelectorAll('blockquote > *')], { type: 'words', aria: 'none' }, splits => {
        const timeline = gsap.timeline({ scrollTrigger: {
          trigger: chef, start: 'top top', end: '+=80%', pin: true, scrub: .5, anticipatePin: 1
        } });
        return timeline
          .from(knife, { clipPath: 'inset(48% 0 48% 0)', duration: .9, ease: 'wook' }, 0)
          .from(splits.flatMap(split => split.words), { opacity: .18, fontWeight: 350, y: 8, stagger: .09, duration: .34, ease: 'none' }, .2);
      }));
    }

    const hours = $('.hours-receipt');
    if (hours) {
      const stamp = hours.querySelector('.hours-stamp');
      gsap.timeline({ scrollTrigger: { trigger: hours, start: 'top 88%', once: true } })
        .from(hours, { y: -20, clipPath: 'inset(0 0 100% 0)', duration: .65, ease: 'wook', clearProps: 'clipPath,transform' })
        .from(stamp, { scale: 1.55, opacity: 0, duration: .32, ease: 'back.out(2)' }, '-=.22');
    }

    const booking = $('#booking-form');
    if (booking) {
      const button = booking.querySelector('.booking-submit');
      const receipt = $('#confirmation');
      const observer = new MutationObserver(entries => {
        if (entries.some(entry => entry.oldValue !== button.className && entry.target === button)) {
          const icon = button.querySelector(button.classList.contains('checked') ? '.check-mark' : 'svg');
          if (button.matches('.loading,.checked')) gsap.fromTo(icon, { scale: .45 }, { scale: 1, duration: .26, ease: 'wook', overwrite: 'auto' });
        }
        if (entries.some(entry => entry.target === receipt) && !receipt.hidden) {
          gsap.fromTo(receipt, { clipPath: 'inset(0 0 100% 0)', y: -12 },
            { clipPath: 'inset(0 0 -8px 0)', y: 0, duration: .47, ease: 'wook', clearProps: 'clipPath,transform' });
        }
      });
      observer.observe(button, { attributes: true, attributeOldValue: true, attributeFilter: ['class'] });
      observer.observe(receipt, { attributes: true, attributeFilter: ['hidden'] });
      clean.push(() => observer.disconnect());
    }

    return () => {
      document.documentElement.classList.remove('motion-on');
      clean.forEach(remove => remove());
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  });

  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  if (mouse.matches && !reduce.matches) {
    const cursor = document.createElement('div');
    cursor.className = 'wook-cursor';
    cursor.hidden = true;
    cursor.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    cursor.append(label);
    document.body.append(cursor);
    const x = gsap.quickTo(cursor, 'x', { duration: .23, ease: 'wook' });
    const y = gsap.quickTo(cursor, 'y', { duration: .23, ease: 'wook' });
    document.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch') return;
      cursor.hidden = false;
      x(event.clientX - 19);
      y(event.clientY - 19);
      const context = event.target.closest('.order-rail') ? ['Arrastrar','Drag']
        : event.target.closest('a[href*="reservas"],.booking-submit') ? ['Reservar','Book']
          : event.target.closest('.dish,.about-pin,.manifesto-inset') ? ['Ver','View'] : null;
      cursor.classList.toggle('context', Boolean(context));
      const text = context ? WookLanguage.text(...context) : '';
      if (label.textContent !== text) label.textContent = text;
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { cursor.hidden = true; });
  }
})();
