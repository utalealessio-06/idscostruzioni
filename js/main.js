/* IDS Costruzioni — animazioni: GSAP + ScrollTrigger + Lenis + Three.js */
(function () {
  'use strict';

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  gsap.registerPlugin(ScrollTrigger);

  /* ---------------------------------------------------------
     1. HERO 3D — casa in wireframe che si "esplode" allo scroll
     --------------------------------------------------------- */
  const state = { p: 0, intro: 0, mx: 0, my: 0, visible: true };
  let renderHero = () => {};
  window.__state = state;

  function initHero3D() {
    const canvas = $('.hero__canvas');
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch (e) {
      canvas.style.display = 'none';
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    const root = new THREE.Group();
    scene.add(root);

    const white = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
    const dim = new THREE.LineBasicMaterial({ color: 0x808080, transparent: true, opacity: 0 });

    function prism(x0, x1, z0, z1, hL, hR, mat) {
      const g = new THREE.BoxGeometry(x1 - x0, 1, z1 - z0);
      g.translate((x0 + x1) / 2, 0.5, (z0 + z1) / 2);
      const pos = g.attributes.position;
      const mid = (x0 + x1) / 2;
      for (let i = 0; i < pos.count; i++) {
        if (pos.getY(i) > 0.5) pos.setY(i, pos.getX(i) < mid ? hL : hR);
      }
      return new THREE.LineSegments(new THREE.EdgesGeometry(g, 1), mat);
    }
    function frame(w, h, x, y, z, mat) {
      const m = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, h)), mat);
      m.position.set(x, y, z);
      return m;
    }
    function flat(w, d, x, z, mat) {
      const m = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, d)), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.01, z);
      return m;
    }

    const parts = [];
    const add = (obj, dir) => { root.add(obj); parts.push({ obj, base: obj.position.clone(), dir: new THREE.Vector3(...dir) }); return obj; };

    add(prism(-3.2, 0, -1.4, 1.4, 1.5, 2.2, white), [-1.1, 0.2, -0.3]);
    add(prism(0, 2.6, -1.4, 1.4, 3.1, 2.5, white), [1.0, 0.9, -0.2]);

    const f = 1.41;
    add(frame(2.0, 0.7, -1.9, 0.95, f, white), [-0.3, 0.1, 1.6]);
    add(frame(0.9, 1.9, 1.0, 0.95, f, white), [0.2, 0.2, 1.9]);
    add(frame(0.6, 1.2, 1.95, 1.7, f, dim), [0.5, 0.3, 2.2]);

    const slab = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(10, 0.14, 8.6)), dim);
    slab.position.set(-0.3, -0.07, 1.4);
    add(slab, [0, -1.1, 0]);
    const pool = new THREE.Group();
    pool.add(flat(4.6, 2.6, 0, 0, white));
    pool.add(flat(4.0, 2.0, 0, 0, dim));
    pool.add(flat(3.4, 1.4, 0, 0, dim));
    pool.position.set(-0.4, 0, 4.0);
    add(pool, [0, -0.2, 1.6]);

    const grid = new THREE.GridHelper(10, 20, 0x808080, 0x808080);
    grid.material.transparent = true;
    grid.material.opacity = 0;
    grid.position.set(-0.3, 0.005, 1.4);
    grid.scale.z = 0.86;
    add(grid, [0, -2.2, 0]);

    const gridBase = 0.22;
    function layout() {
      const el = $('.hero');
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const asp = camera.aspect;
      const wide = asp > 1.25;
      if (wide) {
        const d = Math.min(44, Math.max(19, 35 / asp));
        const up = Math.max(0, 1.78 - asp) * 2.2;
        camera.position.set(0, 5.2 + (d - 19) * 0.12, d);
        camera.lookAt(0, 1.4 - up * 0.5, 0);
        root.position.x = 0.2 * 0.573 * d * asp * 0.85;
        root.position.y = 0.2 + up;
      } else {
        camera.position.set(0, 7, 24);
        camera.lookAt(0, 2.2, 0);
        root.position.x = 0;
        root.position.y = 4.2;
      }
      camera.updateProjectionMatrix();
    }
    layout();
    window.addEventListener('resize', layout);
    window.__hero = { root, camera, layout };

    if (canHover) {
      window.addEventListener('pointermove', (e) => {
        gsap.to(state, { mx: e.clientX / innerWidth - 0.5, my: e.clientY / innerHeight - 0.5, duration: 1.4, ease: 'power3.out', overwrite: 'auto' });
      });
    }

    const ex = 1.7;
    renderHero = function () {
      if (!state.visible) return;
      const p = state.p, i = state.intro;
      const e = p * p * (3 - 2 * p);
      root.rotation.y = 0.62 - (1 - i) * 1.1 + e * 1.75 + state.mx * 0.25;
      root.rotation.x = e * 0.12 + state.my * 0.06;
      root.scale.setScalar(0.82 + i * 0.18 - e * 0.1);
      for (const { obj, base, dir } of parts) {
        obj.position.set(base.x + dir.x * e * ex, base.y + dir.y * e * ex, base.z + dir.z * e * ex);
      }
      white.opacity = i;
      dim.opacity = i * 0.55;
      grid.material.opacity = i * gridBase * (1 - e * 0.6);
      renderer.render(scene, camera);
    };
    renderHero();
  }

  /* ---------------------------------------------------------
     2. Utility di testo
     --------------------------------------------------------- */
  function splitLines(el) {
    const parts = el.innerHTML.split(/<br\s*\/?>/i);
    el.innerHTML = parts.map((t) => `<span class="sl"><span>${t.trim()}</span></span>`).join('');
    return $$('.sl > span', el);
  }
  function splitWords(el) {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w) => `<span class="w">${w}</span>`).join(' ');
    return $$('.w', el);
  }

  /* ---------------------------------------------------------
     3. Animazioni allo scroll
     --------------------------------------------------------- */
  function initScroll() {
    // — Lenis smooth scroll
    const lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    window.__lenis = lenis;

    $$('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (id.length < 2) return;
        const t = $(id);
        if (!t) return;
        e.preventDefault();
        lenis.scrollTo(t, { offset: id === '#lavori' ? 0 : 0, duration: 1.6 });
      });
    });

    // — Hero: dissolvenza testo (creata PRIMA del pin, altrimenti parte dopo lo spazio di pin)
    gsap.to('.hero__inner', {
      yPercent: -14, opacity: 0, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: () => '+=' + Math.round(innerHeight * 0.85), scrub: true },
    });
    gsap.to('.hero__scroll', { opacity: 0, scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=200', scrub: true } });

    // — Hero: dissolvenza testo (creata PRIMA del pin, altrimenti parte dopo lo spazio di pin)
    gsap.to('.hero__inner', {
      yPercent: -14, opacity: 0, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: () => '+=' + Math.round(innerHeight * 0.85), scrub: true },
    });
    gsap.to('.hero__scroll', { opacity: 0, scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=200', scrub: true } });

    // — Hero: pin + esplosione 3D
    ScrollTrigger.create({
      trigger: '.hero', start: 'top top', end: () => '+=' + Math.round(innerHeight * 1.6), pin: true, scrub: true, anticipatePin: 1,
      onUpdate: (s) => { state.p = s.progress; },
    });
    ScrollTrigger.create({
      trigger: '.about', start: 'top top',
      onEnter: () => { state.visible = false; },
      onLeaveBack: () => { state.visible = true; },
    });

    // — Titoli: riga per riga con leggera rotazione 3D
    $$('[data-split]').forEach((el) => {
      const spans = splitLines(el);
      gsap.set(spans, { yPercent: 118, rotate: 5, transformOrigin: '0% 100%' });
      gsap.to(spans, {
        yPercent: 0, rotate: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12,
        scrollTrigger: { trigger: el, start: 'top 86%', once: true },
      });
    });

    // — Chi siamo: parole che salgono da una maschera (nessun cambio colore)
    const stm = $('[data-lines]');
    if (stm) {
      const words = stm.textContent.trim().split(/\s+/);
      stm.innerHTML = words.map((w) => `<span class="ww"><span>${w}</span></span>`).join(' ');
      const inner = $$('.ww > span', stm);
      gsap.set(inner, { yPercent: 115, rotate: 6, transformOrigin: '0 100%' });
      gsap.to(inner, { yPercent: 0, rotate: 0, duration: 1.1, ease: 'expo.out', stagger: 0.025, scrollTrigger: { trigger: stm, start: 'top 80%', once: true } });
    }
    const fadeFrom = {
      left: { x: -110, rotationY: 30 },
      flip: { y: 40, rotationX: -75, transformOrigin: '50% 0%' },
      right: { x: 110, rotationY: -30 },
    };
    $$('[data-fade]').forEach((el) => gsap.set(el, { opacity: 0, transformPerspective: 900, ...(fadeFrom[el.dataset.fade] || { y: 50 }) }));
    ScrollTrigger.batch('[data-fade]', {
      start: 'top 90%', once: true,
      onEnter: (b) => gsap.to(b, { opacity: 1, x: 0, y: 0, rotationX: 0, rotationY: 0, duration: 1.2, ease: 'expo.out', stagger: 0.15 }),
    });

    // — Servizi: entrata con inclinazione 3D + tilt al mouse
    const cards = $$('.card');
    gsap.set(cards, { transformPerspective: 1000 });
    let tiltReady = false;
    const dirs = [
      { x: -180, rotationY: 55 },
      { y: 160, rotationX: -50 },
      { y: -140, rotationX: 50 },
      { x: 180, rotationY: -55 },
    ];
    const ctl = gsap.timeline({ scrollTrigger: { trigger: '.cards', start: 'top 82%', once: true }, onComplete: () => { tiltReady = true; } });
    cards.forEach((c, i) => ctl.from(c, { ...dirs[i], opacity: 0, duration: 1.3, ease: 'expo.out' }, i * 0.12));
    if (canHover) {
      cards.forEach((c) => {
        const rx = gsap.quickTo(c, 'rotationX', { duration: 0.6, ease: 'power3.out' });
        const ry = gsap.quickTo(c, 'rotationY', { duration: 0.6, ease: 'power3.out' });
        c.addEventListener('pointermove', (e) => {
          if (!tiltReady) return;
          const r = c.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          ry((x - 0.5) * 16); rx((0.5 - y) * 14);
          c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%');
        });
        c.addEventListener('pointerleave', () => { rx(0); ry(0); });
      });
    }

    // — Galleria orizzontale con rotazione 3D di ogni foto
    const hg = $('.hgal'), track = $('.hgal__track');
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    const hTween = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: hg, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: (s) => gsap.set('.hgal__progress i', { scaleX: s.progress }),
      },
    });
    $$('.hgal__item').forEach((item) => {
      const box = $('.tilt3d', item), img = $('img', item);
      const st = { trigger: item, containerAnimation: hTween, start: 'left right', end: 'right left', scrub: true };
      gsap.fromTo(box, { rotationY: 32, transformPerspective: 1100 }, { rotationY: -32, ease: 'none', scrollTrigger: st });
      gsap.fromTo(box, { scale: 0.88 }, { scale: 1, ease: 'sine.inOut', immediateRender: false, scrollTrigger: { ...st, end: 'center center', scrub: true } });
      gsap.fromTo(img, { xPercent: -9 }, { xPercent: 9, ease: 'none', scrollTrigger: st });
    });
    gsap.from('.hgal__intro > *', { y: 50, opacity: 0, stagger: 0.12, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: hg, start: 'top 70%', once: true } });

    // — Cilindro 3D (bagno): le foto ruotano attorno a un asse orizzontale
    const ringEl = $('.ring'), spin = $('.ring__spin'), faces = $$('.ring__face'), stage = $('.ring__stage'), count = $('.ring__count');
    const buildRing = () => {
      const fh = stage.clientHeight * 0.9, fw = fh * 0.75, R = fh * 0.6;
      faces.forEach((f, i) => {
        f.style.cssText = `width:${fw}px;height:${fh}px;margin:${-fh / 2}px 0 0 ${-fw / 2}px;transform:rotateX(${i * 90}deg) translateZ(${R}px)`;
      });
      gsap.set(spin, { z: -R });
    };
    buildRing();
    ScrollTrigger.addEventListener('refreshInit', buildRing);
    gsap.to(spin, {
      rotationX: -270, ease: 'none',
      scrollTrigger: {
        trigger: ringEl, start: 'top top', end: () => '+=' + Math.round(innerHeight * 2.6), pin: true, scrub: 0.9, anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: (s) => { count.textContent = '0' + (Math.round(s.progress * 3) + 1) + ' / 04'; },
      },
    });
    gsap.from('.ring__info > *', { y: 40, opacity: 0, stagger: 0.1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: ringEl, start: 'top 70%', once: true } });

    // — Metodo: linea che si disegna + step che si accendono
    gsap.to('.steps__line i', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.steps-wrap', start: 'top 60%', end: 'bottom 60%', scrub: true } });
    $$('.step').forEach((s) => {
      ScrollTrigger.create({ trigger: s, start: 'top 62%', end: 'bottom 40%', toggleClass: { targets: s, className: 'is-on' } });
    });

    // — CTA: logo che ruota in 3D, testo, bottone
    gsap.fromTo('.cta__logo img', { rotationY: -270, scale: 0.6, opacity: 0, transformPerspective: 900 }, {
      rotationY: 0, scale: 1, opacity: 1, ease: 'none',
      scrollTrigger: { trigger: '.cta', start: 'top 85%', end: 'top 25%', scrub: true },
    });
    gsap.from('.cta__lead, .cta .btn', { y: 40, opacity: 0, stagger: 0.12, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.cta__lead', start: 'top 90%', once: true } });
    gsap.from('.footer__in > *', { y: 30, opacity: 0, stagger: 0.08, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.footer', start: 'top 92%', once: true } });

    // — Bottoni magnetici
    if (canHover) {
      $$('.btn, .nav__cta').forEach((b) => {
        const qx = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3.out' });
        const qy = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3.out' });
        b.addEventListener('pointermove', (e) => {
          const r = b.getBoundingClientRect();
          qx((e.clientX - (r.left + r.width / 2)) * 0.25);
          qy((e.clientY - (r.top + r.height / 2)) * 0.35);
        });
        b.addEventListener('pointerleave', () => { qx(0); qy(0); });
      });
    }

    // dopo il caricamento delle immagini ricalcola le posizioni
    window.addEventListener('load', () => ScrollTrigger.refresh());
  }

  /* ---------------------------------------------------------
     4. Preloader + intro
     --------------------------------------------------------- */
  function intro() {
    const pre = $('.preloader');
    const counter = $('.preloader__count');
    const lines = $$('.hero__title .line > span');
    const rest = $$('.hero__lead, .hero__actions');
    gsap.set(lines, { yPercent: 115, rotate: 4, transformOrigin: '0 100%' });
    gsap.set(rest, { opacity: 0, y: 30 });
    gsap.set('.hero__scroll', { opacity: 0 });
    gsap.set('.nav', { opacity: 0, y: -20 });

    gsap.set('.preloader__logo', { opacity: 0, y: 12, scale: 0.9 });
    const n = { v: 0 };
    const tl = gsap.timeline();
    tl.to('.preloader__logo', { opacity: 1, y: 0, scale: 1, duration: 0.8, ease: 'power3.out' }, 0)
      .to(n, { v: 100, duration: 1.4, ease: 'power2.inOut', onUpdate: () => { counter.textContent = Math.round(n.v); } }, 0)
      .to(pre, { yPercent: -100, duration: 1, ease: 'expo.inOut' }, '+=0.15')
      .add(() => { document.body.classList.remove('is-loading'); }, '<0.5')
      .to(state, { intro: 1, duration: 2.4, ease: 'power3.out' }, '<0.1')
      .to(lines, { yPercent: 0, rotate: 0, duration: 1.3, ease: 'expo.out', stagger: 0.14 }, '<0.25')
      .to(rest, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.12 }, '<0.5')
      .to('.hero__scroll', { opacity: 1, duration: 1 }, '<0.3')
      .to('.nav', { opacity: 1, y: 0, duration: 1, ease: 'power3.out' }, '<')
      .add(() => { pre.remove(); ScrollTrigger.refresh(); });
  }

  /* ---------------------------------------------------------
     5. Avvio
     --------------------------------------------------------- */
  function start() {
    initHero3D();
    gsap.ticker.add(() => renderHero());

    if (reduce) {
      state.intro = 1;
      $('.preloader').remove();
      document.body.classList.remove('is-loading');
      renderHero();
      return;
    }
    initScroll();
    intro();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
