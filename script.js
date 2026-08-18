/* ==========================================================================
   AADI CAR TRANSPORT — site behaviour
   Vanilla JS, no dependencies.
   ========================================================================== */
(() => {
'use strict';

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const PHONE = '9990006312';
const WA    = '919990006312';

/* --------------------------------------------------------------------------
   Sticky nav: shadow state + read progress bar
   -------------------------------------------------------------------------- */
const nav = $('#nav'), bar = $('#scrollbar');

const onScroll = () => {
  nav.classList.toggle('is-stuck', window.scrollY > 12);
  const max = document.documentElement.scrollHeight - window.innerHeight;
  bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + '%';
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* --------------------------------------------------------------------------
   Mobile menu
   -------------------------------------------------------------------------- */
const burger = $('#burger'), menu = $('#menu');

const setMenu = open => {
  menu.classList.toggle('is-open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
};

burger.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

/* --------------------------------------------------------------------------
   Scroll reveal
   -------------------------------------------------------------------------- */
const revealIO = new IntersectionObserver((entries, io) => {
  entries.forEach((entry, i) => {
    if (!entry.isIntersecting) return;
    entry.target.style.transitionDelay = Math.min(i * 70, 350) + 'ms';
    entry.target.classList.add('is-in');
    io.unobserve(entry.target);
  });
}, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

$$('.reveal').forEach(el => revealIO.observe(el));

/* --------------------------------------------------------------------------
   Animated counters  (numbers live in index.html: data-count="…")
   -------------------------------------------------------------------------- */
const countUp = el => {
  const target = Number(el.dataset.count) || 0;
  const start = performance.now();
  const dur = 1800;
  const tick = now => {
    const p = Math.min((now - start) / dur, 1);
    el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))).toLocaleString('en-IN');
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

const countIO = new IntersectionObserver((entries, io) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    countUp(entry.target);
    io.unobserve(entry.target);
  });
}, { threshold: 0.5 });

$$('[data-count]').forEach(el => countIO.observe(el));

/* --------------------------------------------------------------------------
   "How it works" — animated progress line
   -------------------------------------------------------------------------- */
const steps = $('#steps');
if (steps) {
  new IntersectionObserver((entries, io) => {
    if (!entries[0].isIntersecting) return;
    steps.classList.add('is-on');
    io.disconnect();
  }, { threshold: 0.35 }).observe(steps);
}

/* --------------------------------------------------------------------------
   Scrollspy — highlight the section you are reading
   -------------------------------------------------------------------------- */
const links = $$('#menu a[href^="#"]');
const spied = links.map(a => $(a.getAttribute('href'))).filter(Boolean);

if (spied.length) {
  const spyIO = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + entry.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  spied.forEach(sec => spyIO.observe(sec));
}

/* --------------------------------------------------------------------------
   Reviews carousel — CSS scroll-snap + dots/arrows, autoplay until touched
   -------------------------------------------------------------------------- */
const track = $('#revTrack');
if (track) {
  const cards = $$('.rev__card', track);
  const dots  = $('#revDots');
  const step  = () => cards[0].getBoundingClientRect().width + 22;   // card + gap
  const pages = () => Math.max(1, cards.length - Math.round(track.clientWidth / step()) + 1);

  const buildDots = () => {
    dots.innerHTML = '';
    for (let i = 0; i < pages(); i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `Go to review ${i + 1}`);
      b.addEventListener('click', () => track.scrollTo({ left: i * step(), behavior: 'smooth' }));
      dots.appendChild(b);
    }
    syncDots();
  };

  const syncDots = () => {
    const i = Math.round(track.scrollLeft / step());
    $$('button', dots).forEach((b, n) => b.classList.toggle('is-on', n === i));
  };

  const go = dir => {
    const last = (pages() - 1) * step();
    let next = track.scrollLeft + dir * step();
    if (next > last + 4) next = 0;
    if (next < -4) next = last;
    track.scrollTo({ left: next, behavior: 'smooth' });
  };

  $('#revNext').addEventListener('click', () => { go(1); stop(); });
  $('#revPrev').addEventListener('click', () => { go(-1); stop(); });
  track.addEventListener('scroll', syncDots, { passive: true });
  addEventListener('resize', buildDots);

  let timer = setInterval(() => go(1), 5200);
  const stop = () => clearInterval(timer);
  ['pointerdown', 'touchstart', 'mouseenter'].forEach(ev => track.addEventListener(ev, stop, { passive: true, once: true }));

  buildDots();
}

/* --------------------------------------------------------------------------
   Quote form → confirmation + prefilled WhatsApp message
   -------------------------------------------------------------------------- */
const isPhone = v => /^[6-9]\d{9}$/.test(v.replace(/\D/g, ''));

const quoteMessage = d => [
  'Hello Aadi Car Transport, I want a quote for transporting my car.',
  '',
  `Name: ${d.name}`,
  `Mobile: ${d.phone}`,
  `Pickup: ${d.from}`,
  `Delivery: ${d.to}`,
  `Car Model: ${d.car}`,
  d.date ? `Preferred Pickup Date: ${d.date}` : null,
  d.note ? `Message: ${d.note}` : null
].filter(Boolean).join('\n');

const form = $('#quoteForm');
if (form) {
  const done = $('#formDone');

  /* no past dates */
  const dateInput = $('#pickupDate');
  if (dateInput) dateInput.min = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

  const flag = (input, msg) => {
    const field = input.closest('.field');
    field.classList.add('is-bad');
    if (!$('.err', field)) field.insertAdjacentHTML('beforeend', `<small class="err">${msg}</small>`);
  };

  const clear = field => {
    field.classList.remove('is-bad');
    $('.err', field)?.remove();
  };

  form.addEventListener('input', e => { const f = e.target.closest('.field'); if (f) clear(f); });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const data = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v).trim()]));

    $$('.field', form).forEach(clear);
    let bad = null;

    $$('[required]', form).forEach(input => {
      if (data[input.name]) return;
      flag(input, 'This field is required');
      bad ||= input;
    });

    const phoneInput = form.elements.phone;
    if (data.phone && !isPhone(data.phone)) {
      flag(phoneInput, 'Enter a valid 10-digit Indian mobile number');
      bad ||= phoneInput;
    }

    if (bad) { bad.focus(); return; }

    $('#waSend').href = `https://wa.me/${WA}?text=${encodeURIComponent(quoteMessage(data))}`;
    $('#doneMsg').textContent =
      `Thanks ${data.name.split(' ')[0]} — our team will call you on ${data.phone} with a transparent quote for moving your ${data.car} from ${data.from} to ${data.to}. For the fastest reply, send the details on WhatsApp.`;

    form.hidden = true;
    done.hidden = false;
    done.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  $('#formReset').addEventListener('click', () => {
    form.reset();
    $$('.field', form).forEach(clear);
    done.hidden = true;
    form.hidden = false;
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}

/* --------------------------------------------------------------------------
   Misc
   -------------------------------------------------------------------------- */
$('#year').textContent = new Date().getFullYear();

/* Self-check: open the site with ?selftest to verify validation + message build */
if (location.search.includes('selftest')) {
  console.assert(isPhone('9990006312') && isPhone('7011234567'), 'valid mobiles rejected');
  console.assert(!isPhone('1234567890') && !isPhone('99900063') && !isPhone('99900063123'), 'invalid mobiles accepted');
  console.assert(quoteMessage({ name: 'A', phone: PHONE, from: 'X', to: 'Y', car: 'Z', date: '', note: '' }).split('\n').length === 7,
    'message builder should drop empty optional lines');
  console.log('selftest done — check for assertion errors above');
}

})();
