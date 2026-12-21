/* ============================================================
   HUSTLE MUSIC GROUP — "Manifesto" interactions
   Lenis smooth scroll + GSAP/ScrollTrigger. Progressive:
   without JS or with reduced motion, all content stays visible.
   ============================================================ */
(() => {
  'use strict';

  const root = document.documentElement;
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mqDesk = matchMedia('(min-width: 901px)');
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (!hasGsap) root.classList.add('no-gsap');

  /* ---------- hero video: vertical cut on phones, live timecode, pause ---------- */
  const video = document.querySelector('[data-hero-video]');
  const tc = document.querySelector('[data-timecode]');
  const pauseBtn = document.querySelector('[data-pause]');
  if (video) {
    const pick = () => {
      const base = matchMedia('(max-aspect-ratio: 4/5)').matches ? video.dataset.mobile : video.dataset.desktop;
      if (video.dataset.current === base) return;
      video.dataset.current = base;
      video.poster = base + '-poster.jpg';
      video.innerHTML = `<source src="${base}.webm" type="video/webm"><source src="${base}.mp4" type="video/mp4">`;
      video.load();
      if (!mqReduce.matches) video.play().catch(() => {});
    };
    pick();
    addEventListener('resize', debounce(pick, 250));
    if (mqReduce.matches) { video.removeAttribute('autoplay'); video.pause(); pauseBtn?.classList.add('is-paused'); pauseBtn?.setAttribute('aria-pressed', 'true'); pauseBtn?.setAttribute('aria-label', 'Riproduci showreel'); }
    const fmt = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    video.addEventListener('timeupdate', () => { if (tc) tc.textContent = fmt(video.currentTime); });
    pauseBtn?.addEventListener('click', () => {
      if (video.paused) { video.play(); pauseBtn.classList.remove('is-paused'); pauseBtn.setAttribute('aria-pressed', 'false'); pauseBtn.setAttribute('aria-label', 'Pausa showreel'); }
      else { video.pause(); pauseBtn.classList.add('is-paused'); pauseBtn.setAttribute('aria-pressed', 'true'); pauseBtn.setAttribute('aria-label', 'Riproduci showreel'); }
    });
    // don't decode video while it's off-screen
    new IntersectionObserver(([e]) => {
      if (pauseBtn?.classList.contains('is-paused')) return;
      e.isIntersecting ? video.play().catch(() => {}) : video.pause();
    }).observe(video);
  }

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (window.Lenis && !mqReduce.matches) {
    lenis = new Lenis({ duration: 1.1, easing: t => 1 - Math.pow(1 - t, 4), smoothWheel: true });
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  /* ---------- anchor nav + mobile menu ---------- */
  const hd = document.querySelector('[data-hd]');
  const menu = document.querySelector('[data-menu]');
  const toggle = document.querySelector('[data-toggle]');
  const setMenu = open => {
    if (!menu || !toggle) return;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('is-open')); lenis?.stop(); }
    else { menu.classList.remove('is-open'); lenis?.start(); setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 500); }
  };
  toggle?.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  document.querySelectorAll('a[data-scroll]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const target = id === '#top' ? 0 : document.querySelector(id);
    if (target === null) return;
    e.preventDefault();
    setMenu(false);
    if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
    else if (target === 0) scrollTo({ top: 0, behavior: mqReduce.matches ? 'auto' : 'smooth' });
    else target.scrollIntoView({ behavior: mqReduce.matches ? 'auto' : 'smooth' });
    history.replaceState(null, '', id === '#top' ? location.pathname : id);
  }));

  /* header: hide on scroll down, show on scroll up */
  let lastY = scrollY;
  const onScroll = y => {
    if (!hd || menu?.classList.contains('is-open')) return;
    const down = y > lastY && y > 200;
    hd.classList.toggle('is-hidden', down);
    lastY = y;
  };
  if (lenis) lenis.on('scroll', ({ scroll }) => onScroll(scroll));
  else addEventListener('scroll', () => onScroll(scrollY), { passive: true });

  /* active nav link */
  const links = [...document.querySelectorAll('.hd__nav a')];
  const sections = links.map(l => document.querySelector(l.getAttribute('href'))).filter(Boolean);
  const navIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(l => l.classList.toggle('is-active', l.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => navIO.observe(s));

  /* ---------- generic reveals (stagger siblings 60ms) ---------- */
  const revIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    revIO.unobserve(e.target);
  }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('[data-reveal]').forEach(el => {
    const sibs = [...el.parentElement.children].filter(c => c.hasAttribute('data-reveal'));
    el.style.setProperty('--d', Math.min(sibs.indexOf(el), 5) * 60 + 'ms');
    revIO.observe(el);
  });

  /* touch: tap a poster to toggle its panel */
  document.querySelectorAll('.poster').forEach(p => p.addEventListener('click', e => {
    if (e.target.closest('a') || matchMedia('(hover: hover)').matches) return;
    p.classList.toggle('is-open');
  }));

  /* ---------- principles odometer (works with or without GSAP) ---------- */
  const odo = document.querySelector('[data-odo]');
  const odoBar = document.querySelector('[data-odo-bar]');
  const principles = [...document.querySelectorAll('[data-principle]')];
  const odoIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const n = +e.target.dataset.principle;
    if (odo) odo.style.transform = `translateY(${-n * 20}%)`;
    if (odoBar) odoBar.style.transform = `scaleX(${(n + 1) / principles.length})`;
  }), { rootMargin: '-40% 0px -55% 0px' });
  principles.forEach(p => odoIO.observe(p));

  if (!hasGsap) { document.querySelectorAll('[data-hero-title] .ln > span').forEach(s => s.style.transform = 'none'); return; }

  /* ============================================================
     GSAP layer
     ============================================================ */
  gsap.registerPlugin(ScrollTrigger);
  const EXPO = 'expo.out';

  // split headings into words for masked reveals
  document.querySelectorAll('[data-split]').forEach(h => {
    h.innerHTML = h.textContent.trim().split(/\s+/).map(w => `<span class="split-w"><span>${w}</span></span>`).join(' ');
  });
  // catalogue title: words light up as you read down the page
  document.querySelectorAll('[data-read]').forEach(h => {
    h.innerHTML = h.textContent.trim().split(/\s+/).map(w => `<span class="rw">${w}</span>`).join(' ');
  });

  const mm = gsap.matchMedia();

  mm.add({ motion: '(prefers-reduced-motion: no-preference)', desk: '(min-width: 901px)' }, ctx => {
    const { motion, desk } = ctx.conditions;

    /* hero intro */
    const lines = gsap.utils.toArray('[data-hero-title] .ln > span');
    if (motion) {
      gsap.timeline({ defaults: { ease: EXPO } })
        .from('[data-hero-media]', { scale: 1.12, duration: 2.2 }, 0)
        .from(lines, { yPercent: 110, duration: 1.3, stagger: .09 }, .15)
        .from('[data-hero-row] > *, .hero__foot, .hero__meta', { autoAlpha: 0, y: 14, filter: 'blur(6px)', duration: 1, stagger: .07 }, .55)
        .from('.hd', { autoAlpha: 0, duration: .8 }, .4);

      /* hero parallax out */
      gsap.to('[data-hero-media]', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.hero__in', { yPercent: -12, autoAlpha: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    }

    /* marquee: constant linear drift; scroll velocity pushes it and flips direction */
    const track = document.querySelector('[data-band-track]');
    if (track) {
      const loop = gsap.to(track, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
      if (motion) {
        let dir = 1;
        ScrollTrigger.create({
          onUpdate: self => {
            if (self.direction !== dir) { dir = self.direction; }
            const v = gsap.utils.clamp(-6, 6, self.getVelocity() / 320);
            gsap.to(loop, { timeScale: dir * (1 + Math.abs(v)), duration: .25, ease: 'power2.out', overwrite: true });
            gsap.to(loop, { timeScale: dir, duration: 1.2, delay: .25, ease: 'power2.out' });
          }
        });
      } else loop.pause();
    }

    /* section titles: masked word rise */
    if (motion) {
      gsap.utils.toArray('[data-split]').forEach(h => {
        gsap.from(h.querySelectorAll('.split-w > span'), {
          yPercent: 105, duration: 1.1, ease: EXPO, stagger: .06,
          scrollTrigger: { trigger: h, start: 'top 88%', once: true }
        });
      });
    }

    /* catalogue: read-along */
    gsap.utils.toArray('[data-read]').forEach(h => {
      const words = h.querySelectorAll('.rw');
      if (!motion) { gsap.set(words, { opacity: 1 }); return; }
      gsap.to(words, { opacity: 1, stagger: .5, ease: 'none',
        scrollTrigger: { trigger: h, start: 'top 80%', end: 'bottom 45%', scrub: .6 } });
    });

    /* artists: pinned horizontal run on desktop */
    const pin = document.querySelector('[data-artists-pin]');
    const run = document.querySelector('[data-artists-track]');
    const bar = document.querySelector('[data-artists-bar]');
    if (pin && run && desk) {
      const dist = () => Math.max(0, run.scrollWidth - innerWidth);
      const tween = gsap.to(run, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: pin, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: motion ? .8 : true,
          invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: self => bar && gsap.set(bar, { scaleX: self.progress })
        }
      });
      if (motion) {
        gsap.utils.toArray('.poster__big').forEach(b => gsap.fromTo(b, { xPercent: 18 }, {
          xPercent: -18, ease: 'none',
          scrollTrigger: { trigger: b.closest('.poster'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true }
        }));
      }
    } else if (run && bar) {
      run.addEventListener('scroll', () => {
        const max = run.scrollWidth - run.clientWidth;
        gsap.set(bar, { scaleX: max > 0 ? run.scrollLeft / max : 0 });
      }, { passive: true });
    }

    /* footer wordmark rises in */
    if (motion) {
      gsap.from('[data-ft-logo]', { yPercent: 30, autoAlpha: 0, duration: 1.4, ease: EXPO,
        scrollTrigger: { trigger: '[data-ft-logo]', start: 'top 95%', once: true } });
    }
  });

  // reflow pinned measurements once fonts/video metadata settle
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
  document.querySelectorAll('details').forEach(d => d.addEventListener('toggle', () => setTimeout(() => ScrollTrigger.refresh(), 520)));

  function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
})();
