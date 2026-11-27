(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // Hamburger menu
  const btn = $('#menu-btn'), menu = $('#menu'), icon = $('#menu-icon');
  const setMenu = open => {
    menu.toggleAttribute('data-open', open);
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    icon.setAttribute('d', open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16');
  };
  btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', e => { if (!e.target.closest('header')) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setMenu(false); btn.focus(); }
  });
  matchMedia('(min-width: 768px)').addEventListener('change', () => setMenu(false));

  // Highlight the current section in the menu
  const links = $$('.navlink');
  let ticking = false;
  const spy = () => {
    let current = '';
    $$('main section[id]').forEach(s => { if (s.getBoundingClientRect().top <= innerHeight * 0.4) current = s.id; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = 'contact';
    links.forEach(a => a.setAttribute('aria-current', a.hash === '#' + current));
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });
  spy();

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => Math.min(1, Math.max(0, n));

  // Hero: photo follows the cursor, with colour showing under it
  const portrait = $('#portrait'), frame = $('.frame', portrait);
  if (matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', e => {
      const r = frame.getBoundingClientRect();
      frame.style.setProperty('--mx', `${e.clientX - r.left}px`);
      frame.style.setProperty('--my', `${e.clientY - r.top}px`);
      if (calm.matches) return;
      portrait.style.setProperty('--x', (e.clientX / innerWidth - 0.5).toFixed(3));
      portrait.style.setProperty('--y', (e.clientY / innerHeight - 0.5).toFixed(3));
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => {
      portrait.style.setProperty('--x', 0);
      portrait.style.setProperty('--y', 0);
    });
  }

  // Scroll: sections fade in and out; on touch and small screens the About photo
  // recedes while its text comes forward
  const fades = $$('main > section > .wrap');
  const aboutPhoto = $('.about-photo'), aboutText = $('.about-text');
  const stacked = matchMedia('(max-width: 767px), (hover: none)');
  const onScroll = () => {
    const vh = innerHeight, edge = vh * 0.28;
    fades.forEach(el => {
      const isAbout = el.classList.contains('about');
      if (calm.matches || (isAbout && stacked.matches)) { el.style.opacity = ''; return; }
      const r = el.getBoundingClientRect();
      const o = Math.min(clamp((vh - r.top) / edge), clamp((r.bottom - 64) / edge));
      el.style.opacity = o.toFixed(3);
    });
    if (stacked.matches && !calm.matches) {
      const start = 64 + aboutPhoto.offsetHeight;
      const p = clamp((start - aboutText.getBoundingClientRect().top) / (start - vh * 0.35));
      aboutPhoto.style.opacity = (1 - p).toFixed(3);
      aboutPhoto.style.scale = (1 - p * 0.18).toFixed(3);
      aboutText.style.opacity = clamp(p * 1.5).toFixed(3);
      aboutText.style.scale = (0.92 + p * 0.08).toFixed(3);
    } else {
      [aboutPhoto, aboutText].forEach(el => { el.style.opacity = ''; el.style.scale = ''; });
    }
  };
  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { onScroll(); queued = false; });
  };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  new ResizeObserver(queue).observe(document.body);
  onScroll();

  // Project tabs
  const tabs = $$('[role="tab"]');
  const select = (tab, focus) => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.type = 'button';
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', e => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (step) { e.preventDefault(); select(tabs[(i + step + tabs.length) % tabs.length], true); }
    });
  });
  select(tabs[0]);

  // Before/after and admin/student switches
  $$('[data-media]').forEach(box => {
    const views = $$('[data-view]', box), sw = $('[data-switch]', box);
    if (!sw) return;
    const buttons = $$('button', sw);
    const show = i => {
      views.forEach((v, n) => v.classList.toggle('hidden', n !== i));
      buttons.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
    };
    buttons.forEach((b, i) => b.addEventListener('click', () => show(i)));
    sw.classList.replace('hidden', 'flex');
    show(0);
  });

  // Gallery: show 8 first
  const more = $('#more'), extras = $$('#gallery .extra');
  const setGallery = all => {
    extras.forEach(li => li.classList.toggle('hidden', !all));
    more.textContent = all ? 'Show fewer photos' : 'Show all 16 photos';
    more.setAttribute('aria-expanded', all);
  };
  more.classList.remove('hidden');
  more.addEventListener('click', () => setGallery(more.getAttribute('aria-expanded') !== 'true'));
  setGallery(false);

  // Image viewer
  const box = $('#lightbox'), big = $('#lb-img'), cap = $('#lb-cap');
  if (box.showModal) {
    document.addEventListener('click', e => {
      const a = e.target.closest('a[data-zoom]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      const img = $('img', a);
      big.src = img.currentSrc || img.src;
      big.alt = cap.textContent = img.alt;
      box.showModal();
    });
    $('#lb-close').addEventListener('click', () => box.close());
    box.addEventListener('click', e => { if (e.target === box) box.close(); });
  }

  // Hide the CV button if the file has not been uploaded
  const cv = $('#cv');
  if (location.protocol.startsWith('http')) {
    fetch(cv.href, { method: 'HEAD' }).then(r => { if (!r.ok) cv.remove(); }).catch(() => {});
  }

  // Contact form (Netlify Forms)
  const form = $('#contact-form'), status = $('#form-status');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const send = $('[type="submit"]', form);
    send.disabled = true;
    status.textContent = 'Sending your message…';
    try {
      const res = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString()
      });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      status.textContent = 'Message sent. Thank you, I’ll get back to you soon.';
    } catch {
      status.textContent = 'Your message was not sent. Please try again, or reach me on LinkedIn.';
    }
    send.disabled = false;
  });

  // Skills and Projects slide in from the left each time you reach them
  if ('IntersectionObserver' in window && !calm.matches) {
    $$('#skills, #projects').forEach(section => {
      const heading = $('.h2', section);
      const rest = section.id === 'skills'
        ? $$('.wrap > div > div', section)
        : $$('#tabs, [role="tabpanel"]', section);
      [heading, ...rest].forEach((el, i) => {
        el.classList.add('slide');
        el.style.setProperty('--d', `${Math.min(i, 6) * 90}ms`);
      });
      // show once the section is well into view; reset only after it has fully left
      new IntersectionObserver(([e]) => { if (e.isIntersecting) section.classList.add('is-in'); },
        { rootMargin: '0px 0px -20% 0px' }).observe(section);
      new IntersectionObserver(([e]) => { if (!e.isIntersecting) section.classList.remove('is-in'); }).observe(section);
    });
  }

  $('#year').textContent = new Date().getFullYear();
})();
