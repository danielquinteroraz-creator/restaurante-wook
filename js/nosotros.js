(() => {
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
