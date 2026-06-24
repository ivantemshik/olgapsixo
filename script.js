/* =====================================================
   Olga Rudneva site — interactions
   ===================================================== */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFine  = matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* ---------- Topbar shadow on scroll ---------- */
  const topbar = document.getElementById('topbar');
  const onScroll = () => {
    topbar.classList.toggle('is-stuck', window.scrollY > 24);
    updateRail();
  };
  window.addEventListener('scroll', onScroll, { passive:true });

  /* ---------- Mobile menu ---------- */
  const burger = document.getElementById('burger');
  const nav = document.getElementById('nav');
  burger?.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    burger.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  });
  nav?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('is-open');
    burger.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }));

  /* ---------- Hero word reveal (on load) ---------- */
  requestAnimationFrame(() => {
    document.querySelectorAll('.hero-title .word').forEach(w => w.classList.add('is-in'));
  });

  /* ---------- Intersection reveals ---------- */
  if (!reduced && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin:'0px 0px -8% 0px', threshold:0.08 });

    document.querySelectorAll('.reveal, [data-card], [data-event]').forEach((el, i) => {
      el.style.transitionDelay = `${Math.min(i % 8, 6) * 60}ms`;
      io.observe(el);
    });
  } else {
    document.querySelectorAll('.reveal, [data-card], [data-event]').forEach(el => el.classList.add('is-in'));
  }

  /* ---------- Left rail: chapter + fill ---------- */
  const railNum = document.getElementById('railNum');
  const railFill = document.querySelector('.rail-fill');
  const chapters = [...document.querySelectorAll('.chapter')];

  function updateRail(){
    if (!railFill) return;
    const h = document.documentElement;
    const scrolled = h.scrollTop || document.body.scrollTop;
    const max = h.scrollHeight - h.clientHeight;
    const pct = Math.min(100, Math.max(0, (scrolled / max) * 100));
    railFill.style.height = pct + '%';

    // active chapter
    const y = scrolled + window.innerHeight * 0.4;
    let active = '01';
    for (const c of chapters) {
      if (c.offsetTop <= y) active = c.dataset.num || active;
    }
    railNum.textContent = active;
  }
  updateRail();

  /* ---------- Custom cursor (desktop only) ---------- */
  if (isFine && !reduced) {
    const cur = document.querySelector('.cursor');
    let mx = 0, my = 0, cx = 0, cy = 0;
    let on = false;
    const move = (e) => {
      mx = e.clientX; my = e.clientY;
      if (!on) { cur.classList.add('is-on'); on = true; }
    };
    window.addEventListener('mousemove', move, { passive:true });
    window.addEventListener('mouseleave', () => { cur.classList.remove('is-on'); on = false; });

    const loop = () => {
      cx += (mx - cx) * 0.22;
      cy += (my - cy) * 0.22;
      cur.style.left = cx + 'px';
      cur.style.top  = cy + 'px';
      requestAnimationFrame(loop);
    };
    loop();

    // hover state on links/buttons/cards
    const hoverSel = 'a, button, .card, .event, .np, .channels li';
    document.querySelectorAll(hoverSel).forEach(el => {
      el.addEventListener('mouseenter', () => cur.classList.add('is-hover'));
      el.addEventListener('mouseleave', () => cur.classList.remove('is-hover'));
    });
  }

  /* ---------- Magnetic CTAs (subtle) ---------- */
  if (isFine && !reduced) {
    document.querySelectorAll('.cta').forEach(btn => {
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - r.left - r.width/2) * 0.15;
        const dy = (e.clientY - r.top  - r.height/2) * 0.15;
        btn.style.transform = `translate(${dx}px, ${dy}px)`;
      });
      btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
    });
  }

  /* ---------- Sigil parallax: rotate slightly with scroll ---------- */
  const sigil = document.querySelector('.sigil');
  if (sigil && !reduced) {
    let raf = 0;
    window.addEventListener('scroll', () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY * 0.04;
        sigil.style.setProperty('--nudge', y + 'deg');
      });
    }, { passive:true });
  }

  /* ---------- Numbers count-up ---------- */
  const nItems = document.querySelectorAll('.n-item');
  if (nItems.length && 'IntersectionObserver' in window) {
    const io2 = new IntersectionObserver((es) => {
      es.forEach(e => {
        if (!e.isIntersecting) return;
        const item = e.target;
        const target = +item.dataset.count;
        const b = item.querySelector('.n-val b');
        if (!b || item.dataset.done) return;
        item.dataset.done = '1';
        const dur = 1400; const start = performance.now();
        const tick = (t) => {
          const p = Math.min(1, (t - start) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          b.textContent = Math.round(target * eased);
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        io2.unobserve(item);
      });
    }, { threshold:0.4 });
    nItems.forEach(i => io2.observe(i));
  }

  /* ---------- Highlight "today" or next event ---------- */
  // small bonus: mark the closest upcoming event with subtle pulse
  try {
    const today = new Date();
    const dd = today.getDate();
    const month = today.getMonth() + 1; // 1-12
    document.querySelectorAll('.cal-month').forEach(m => {
      const label = m.querySelector('.month-label span')?.textContent.trim();
      if (!label) return;
      const monthNum = +label;
      if (monthNum !== month) return;
      const events = [...m.querySelectorAll('.event')];
      const upcoming = events.find(ev => +ev.querySelector('time b').textContent >= dd);
      if (upcoming) upcoming.classList.add('is-next');
    });
  } catch(_) {}
})();
