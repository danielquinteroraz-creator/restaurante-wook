(() => {
  document.documentElement.classList.add('js');
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const copy = window.WookLanguage;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 719px)');
  const header = $('.site-header');
  const toggle = $('.nav-toggle');
  const nav = $('#main-nav');
  const main = $('main');
  const footer = $('footer');
  new ResizeObserver(() => {
    document.body.style.setProperty('--header-offset', header.getBoundingClientRect().height + 'px');
  }).observe(header);

  function track(container) {
    const line = document.createElement('span');
    line.className = 'track-indicator';
    line.setAttribute('aria-hidden', 'true');
    container.append(line);
    const update = (target = $('a[aria-current]', container)) => {
      if (!target) return;
      const bounds = target.getBoundingClientRect();
      line.style.setProperty('--indicator-x', bounds.left - container.getBoundingClientRect().left + container.scrollLeft + 'px');
      line.style.setProperty('--indicator-width', bounds.width + 'px');
    };
    container.addEventListener('pointerover', event => {
      const link = event.target.closest('a');
      if (link) update(link);
    });
    container.addEventListener('pointerleave', () => update());
    container.addEventListener('focusin', event => update(event.target.closest('a') || undefined));
    container.addEventListener('focusout', () => update());
    new ResizeObserver(() => update()).observe(container);
    document.fonts.ready.then(() => update());
    document.addEventListener('wook:language', () => requestAnimationFrame(() => update()));
    return update;
  }
  const updateNav = track(nav);
  function setMenu(open, restore = false) {
    header.classList.toggle('nav-open', open);
    document.body.classList.toggle('sheet-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    main.inert = footer.inert = open;
    $('.to-top').inert = open;
    if (open) $('a[aria-current]', nav)?.focus();
    if (restore) toggle.focus();
    updateNav();
  }
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    setMenu(open, !open);
  });
  nav.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
  mobile.addEventListener('change', () => setMenu(false));
  document.addEventListener('keydown', event => {
    if (!header.classList.contains('nav-open')) return;
    if (event.key === 'Escape') setMenu(false, true);
    if (event.key !== 'Tab') return;
    const items = $$('a, button', header);
    const first = items[0];
    const last = items.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  const top = $('.to-top');
  function scroll() {
    const y = window.scrollY;
    header.classList.toggle('scrolled', header.classList.contains('scrolled') ? y > 12 : y > 28);
    top.hidden = y < 260;
    top.style.setProperty('--progress', (100 * y / Math.max(1, document.documentElement.scrollHeight - innerHeight)) + '%');
  }
  window.addEventListener('scroll', scroll, { passive: true });
  window.addEventListener('resize', scroll);
  top.addEventListener('click', () => {
    header.querySelector('.brand').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' });
  });
  scroll();

  function replay(node, className) {
    node.classList.remove(className);
    void node.offsetWidth;
    node.classList.add(className);
  }
  $$('[data-lang]').forEach(button => button.addEventListener('click', () => replay(button, 'flip')));

  const toast = $('.toast');
  let toastTimer;
  $$('.copy-button').forEach(button => button.addEventListener('click', async () => {
    let message;
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      message = copy.text('Copiado', 'Copied');
    } catch {
      message = copy.text('No se pudo copiar', 'Could not copy');
    }
    clearTimeout(toastTimer);
    toast.textContent = '';
    requestAnimationFrame(() => { toast.textContent = message; });
    toastTimer = setTimeout(() => { toast.textContent = ''; }, 2200);
  }));

  const reveal = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      reveal.unobserve(target);
      if (reduced.matches) return;
      target.classList.add('entered');
      if (!target.dataset.count) return;
      const end = Number(target.dataset.count);
      const started = performance.now();
      const count = time => {
        const progress = Math.min(1, (time - started) / 330);
        target.textContent = String(document.hidden ? end : Math.floor(end * progress)).padStart(2, '0');
        if (progress < 1 && !document.hidden) requestAnimationFrame(count);
      };
      requestAnimationFrame(count);
    });
  }, { threshold: .14 });
  $$('.reveal, [data-count]').forEach(node => reveal.observe(node));

  if ($('.ignition')) {
    const clock = $('#madrid-clock');
    const stamp = $('.hours-stamp');
    const madrid = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Madrid', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    });
    function serviceTime() {
      const { weekday, hour, minute } = Object.fromEntries(madrid.formatToParts(new Date()).map(({ type, value }) => [type, value]));
      clock.textContent = 'MAD ' + hour + ':' + minute;
      clock.dateTime = hour + ':' + minute;
      stamp.hidden = false;
      stamp.classList.toggle('closed-today', weekday === 'Mon');
    }
    serviceTime();
    setInterval(() => { if (!document.hidden) serviceTime(); }, 1000);
    document.addEventListener('visibilitychange', serviceTime);

    const ticker = $('.pass-ticker');
    const printer = $('.ticker-orders', ticker);
    const tickerButton = $('.ticker-toggle', ticker);
    const copyOfOrders = printer.cloneNode(true);
    copyOfOrders.setAttribute('aria-hidden', 'true');
    printer.after(copyOfOrders);
    function translateTicker() { copyOfOrders.innerHTML = printer.innerHTML; }
    document.addEventListener('wook:language', translateTicker);
    tickerButton.addEventListener('click', () => {
      const paused = ticker.classList.toggle('paused');
      tickerButton.setAttribute('aria-pressed', String(paused));
      tickerButton.firstElementChild.textContent = paused ? '▷' : 'Ⅱ';
    });

  }

  const menu = $('#menu-sections');
  const rail = $('#order-rail');
  if (!menu && !rail) return;
  const data = window.WookMenu;
  const dishes = data.flatMap(section => section.items);
  const price = value => copy.text(value + ' €', '€' + value);
  const read = pair => copy.text(...pair);
  const tags = {
    v: ['Vegetariano', 'Vegetarian'],
    hot: ['Picante', 'Spicy'],
    gf: ['Sin gluten', 'Gluten-free']
  };
  const peek = document.createElement('div');
  const photo = document.createElement('img');
  photo.loading = 'lazy';
  peek.className = 'photo-peek';
  peek.id = 'dish-preview';
  peek.hidden = true;
  peek.append(photo);
  document.body.append(peek);
  let peekOwner;
  let peekDish;
  let pinned = false;
  function closePeek() {
    if (peekOwner) peekOwner.setAttribute('aria-expanded', 'false');
    peekOwner = null;
    peekDish = null;
    pinned = false;
    peek.hidden = true;
  }
  function preview(owner, dish, event) {
    if (peekOwner !== owner) closePeek();
    if (!peekOwner) {
      peekOwner = owner;
      peekDish = dish;
      owner.setAttribute('aria-expanded', 'true');
      photo.alt = read(dish.name);
      photo.src = 'assets/img/' + dish.image + '.jpg';
    }
    peek.hidden = false;
    const bounds = owner.getBoundingClientRect();
    const px = event ? event.clientX + 15 : bounds.right + 8;
    const py = event ? event.clientY + 16 : bounds.top;
    peek.style.left = Math.max(8, Math.min(innerWidth - peek.offsetWidth - 8, px)) + 'px';
    peek.style.top = Math.max(8, Math.min(innerHeight - peek.offsetHeight - 8, py)) + 'px';
  }
  function bindPreview(owner, surface, dish) {
    owner.setAttribute('aria-expanded', 'false');
    owner.setAttribute('aria-controls', peek.id);
    surface.addEventListener('pointermove', event => {
      if (event.pointerType !== 'touch' && !rail?.classList.contains('moving')) preview(owner, dish, reduced.matches ? null : event);
    });
    surface.addEventListener('pointerleave', () => {
      if (peekOwner === owner && !pinned && !owner.matches(':focus-visible')) closePeek();
    });
    owner.addEventListener('focus', () => {
      if (owner.matches(':focus-visible')) preview(owner, dish);
    });
    owner.addEventListener('blur', () => { if (peekOwner === owner) closePeek(); });
    owner.addEventListener('click', () => {
      if (peekOwner === owner && pinned) closePeek();
      else {
        preview(owner, dish);
        pinned = true;
      }
    });
  }
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closePeek(); });
  document.addEventListener('pointerdown', event => { if (peekOwner && !peekOwner.contains(event.target)) closePeek(); });
  document.addEventListener('scroll', () => {
    if (!peekOwner) return;
    const bounds = peekOwner.getBoundingClientRect();
    if ((pinned || peekOwner.matches(':focus-visible')) && bounds.bottom > 0 && bounds.top < innerHeight) {
      preview(peekOwner, peekDish);
    } else closePeek();
  }, { passive: true, capture: true });
  window.addEventListener('resize', closePeek);

  if (rail) {
    const featured = [...dishes.filter(dish => dish.image)];
    featured.splice(2, 0, dishes.find(dish => dish.name[0] === 'Pepino machacado'));
    featured.splice(5, 0, dishes.find(dish => dish.name[0] === 'Arroz salteado con cangrejo'));
    const track = $('.rail-track', rail);
    const tickets = featured.map((dish, index) => {
      const ticket = document.createElement(dish.image ? 'button' : 'article');
      if (dish.image) ticket.type = 'button';
      ticket.className = 'order-ticket';
      ticket.innerHTML = '<span class="ticket-meta"><span>#' + (412 + index).toString().padStart(4, '0') + '</span><span></span></span><span class="ticket-name"></span><span class="ticket-note"></span>';
      if (dish.image && [0, 3, 6, 8].includes(index)) {
        const photo = document.createElement('img');
        photo.className = 'ticket-print';
        photo.loading = 'lazy';
        photo.src = 'assets/img/' + dish.image + '.jpg';
        photo.alt = '';
        photo.draggable = false;
        ticket.append(photo);
      }
      if (dish.tags.includes('hot') || index === 4 || index === 7) {
        const stamp = document.createElement('span');
        stamp.className = 'ticket-stamp';
        ticket.append(stamp);
      }
      track.append(ticket);
      if (dish.image) bindPreview(ticket, ticket, dish);
      return ticket;
    });
    function render() {
      closePeek();
      featured.forEach((dish, index) => {
        const ticket = tickets[index];
        $('.ticket-meta span + span', ticket).textContent = price(dish.price);
        $('.ticket-name', ticket).textContent = read(dish.name);
        $('.ticket-note', ticket).textContent = read(dish.description);
        const stamp = $('.ticket-stamp', ticket);
        if (stamp) stamp.textContent = dish.tags.includes('hot') ? copy.text('FUEGO', 'FIRE') : copy.text('AL PASE', 'TO THE PASS');
      });
    }
    document.addEventListener('wook:language', render);
    render();

    return;
  }

  const categoryNav = $('#menu-nav');
  const legend = $('#diet-legend');
  const results = document.createElement('output');
  results.className = 'filter-results';
  const filters = Object.keys(tags);
  let filter = '';
  const filterItems = ['', ...filters].map(key => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'filter';
    button.innerHTML = '<span></span> <span class="filter-count"></span>';
    button.addEventListener('click', () => {
      const state = !reduced.matches && window.Flip ? Flip.getState(menu.querySelectorAll('.dish:not([hidden])')) : null;
      filter = key;
      renderMenu(true);
      if (state) Flip.from(state, { duration: .52, ease: 'wook', absolute: false, onEnter: nodes => gsap.fromTo(nodes, { opacity: .1 }, { opacity: 1, duration: .35 }) });
      window.ScrollTrigger?.refresh();
    });
    legend.append(button);
    return { key, button, title: button.firstElementChild, count: button.lastElementChild };
  });

  legend.after(results);

  const sections = data.map(category => {
    const link = document.createElement('a');
    link.href = '#' + category.id;
    categoryNav.append(link);
    const section = document.createElement('section');
    section.id = category.id;
    const heading = document.createElement('h2');
    section.append(heading);
    const rows = category.items.map(dish => {
      const row = document.createElement('article');
      row.tabIndex = 0;
      row.className = dish.image ? 'dish dish-photographic' : 'dish dish-type';
      row.innerHTML = '<div class="dish-copy"><div class="dish-top"><h3></h3><strong></strong></div><p></p><div class="tags"></div></div>';
      const title = $('h3', row);
      const label = title;
      if (dish.image) {
        const frame = document.createElement('figure');
        frame.className = 'dish-frame';
        const image = document.createElement('img');
        image.src = 'assets/img/' + dish.image + '.jpg';
        image.loading = 'lazy';
        image.alt = read(dish.name);
        frame.append(image);
        row.prepend(frame);
      }
      const badges = dish.tags.map(() => {
        const badge = document.createElement('span');
        badge.className = 'tag';
        $('.tags', row).append(badge);
        return badge;
      });
      section.append(row);
      return { dish, row, label, badges };
    });
    menu.append(section);
    return { category, link, section, heading, rows };
  });
  const updateCategory = track(categoryNav);
  function selectCategory(active, scrollTabs = false) {
    sections.forEach(({ link }) => {
      if (link === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    updateCategory(active);
    if (scrollTabs && active) {
      const bounds = active.getBoundingClientRect();
      const navBounds = categoryNav.getBoundingClientRect();
      if (bounds.left < navBounds.left || bounds.right > navBounds.right) {
        categoryNav.scrollTo({
          left: categoryNav.scrollLeft + bounds.left - navBounds.left - 16,
          behavior: reduced.matches ? 'auto' : 'smooth'
        });
      }
    }
  }
  sections.forEach(({ link }) => link.addEventListener('click', () => selectCategory(link, true)));
  const categoryObserver = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting);
    if (visible.length) selectCategory(sections.find(item => item.section === visible[0].target)?.link, true);
  }, { rootMargin: '-125px 0px -55% 0px' });
  sections.forEach(({ section }) => categoryObserver.observe(section));

  function renderMenu(animate = false) {
    closePeek();
    filterItems.forEach(({ key, button, title, count }) => {
      title.textContent = key ? read(tags[key]) : copy.text('Todo', 'All');
      count.textContent = key ? dishes.filter(dish => dish.tags.includes(key)).length : dishes.length;
      button.setAttribute('aria-pressed', String(key === filter));
      if (animate) replay(count, 'bump');
    });
    for (const { category, link, section, heading, rows } of sections) {
      link.textContent = heading.textContent = read(category.title);
      for (const { dish, row, label, badges } of rows) {
        label.textContent = read(dish.name);
        row.setAttribute('aria-label', read(dish.name));
        if (dish.image) $('img', row).alt = read(dish.name);
        $('strong', row).textContent = price(dish.price);
        $('p', row).textContent = read(dish.description);
        badges.forEach((badge, index) => { badge.textContent = read(tags[dish.tags[index]]); });
        row.hidden = Boolean(filter && !dish.tags.includes(filter));
      }
      section.hidden = link.hidden = rows.every(({ row }) => row.hidden);
    }
    const visible = dishes.filter(dish => !filter || dish.tags.includes(filter)).length;
    results.textContent = copy.text(visible + ' platos', visible + ' dishes');
    if (animate) replay(results, 'bump');
    const current = sections.find(({ link }) => !link.hidden && link.hasAttribute('aria-current'))
      || sections.find(({ link }) => !link.hidden);
    selectCategory(current?.link, animate);
  }
  document.addEventListener('wook:language', () => renderMenu());
  renderMenu();
})();
