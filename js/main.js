(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var body = document.body, gate = $('#gate'), main = $('#main');
  var music = $('#music'), musicBtn = $('#musicBtn');

  // ---- temple gate: play the opening film, then fade into the same view ----
  var film = $('#film'), tall = matchMedia('(max-aspect-ratio:4/5)').matches;
  body.classList.add('locked');
  main.inert = true;
  window.scrollTo(0, 0);
  if (!calm) film.src = (tall ? 'media/gate-tall.mp4?v=1bd4858e' : 'media/gate-wide.mp4?v=e89db7f0');
  function enter() {
    if (gate.classList.contains('done')) return;
    gate.classList.add('done');
    main.inert = false;
    body.classList.remove('locked');
    if (!calm) startPetals();
    autoScroll();
    setTimeout(function () { gate.remove(); }, 1000);
  }
  $('#openBtn').addEventListener('click', function () {
    gate.classList.add('open');
    music.volume = 0.5;
    musicBtn.hidden = false;
    setMusic(true);
    if (calm) { enter(); return; }
    film.addEventListener('playing', function () { gate.classList.add('playing'); });
    film.addEventListener('ended', enter);
    film.addEventListener('error', enter);
    var p = film.play();
    if (p) p.catch(enter);
    // never leave a guest waiting on a slow connection
    setTimeout(function () { if (!gate.classList.contains('playing')) enter(); }, 3500);
    setTimeout(enter, 11000);
  }, { once: true });

  // ---- music ----
  function showMusic(on) {
    musicBtn.setAttribute('aria-pressed', on);
    musicBtn.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
  }
  function setMusic(on) {
    if (!on) { music.pause(); return; }
    var p = music.play();
    if (p) p.catch(function () { showMusic(false); });
  }
  music.addEventListener('play', function () { showMusic(true); });
  music.addEventListener('pause', function () { showMusic(false); });
  musicBtn.addEventListener('click', function () { setMusic(music.paused); });

  // ---- countdown to 7:00 PM IST, 22 February 2027 ----
  var target = Date.parse('2027-02-22T19:00:00+05:30'), box = $('#countdown');
  var cells = {};
  box.querySelectorAll('b').forEach(function (b) { cells[b.dataset.u] = b; });
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function tick() {
    var s = Math.floor((target - Date.now()) / 1000);
    if (s < 0) { box.hidden = true; clearInterval(timer); return; }
    cells.d.textContent = Math.floor(s / 86400);
    cells.h.textContent = pad(Math.floor(s / 3600) % 24);
    cells.m.textContent = pad(Math.floor(s / 60) % 60);
    cells.s.textContent = pad(s % 60);
  }
  var timer = setInterval(tick, 1000);
  tick();

  // ---- reveal on scroll ----
  var rises = document.querySelectorAll('.rise');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    rises.forEach(function (r) { io.observe(r); });
  } else {
    rises.forEach(function (r) { r.classList.add('in'); });
  }

  // ---- 3D ring of photos ----
  var ring = $('#ring'), cards = [].slice.call(ring.children), n = cards.length, cur = 0, auto = null, px = null, moved = false;
  function place() {
    var small = innerWidth < 641, w = Math.min(innerWidth, 1500), step = small ? cards[0].offsetWidth * 0.98 : w * 0.34;
    cards.forEach(function (c, i) {
      var d = ((i - cur) % n + n) % n; if (d > n / 2) d -= n;
      var a = Math.abs(d), s = d < 0 ? -1 : 1;
      c.style.transform = 'translate(-50%,-50%) translateX(' + (s * step * (a ? 0.35 + a * 0.75 : 0)).toFixed(0) + 'px) translateZ(' + (a ? -120 - 190 * a : 40) + 'px) rotateY(' + (a ? -s * (34 + a * 8) : 0) + 'deg)';
      c.style.zIndex = 10 - a;
      c.style.opacity = a > 2 ? 0 : 1;
      c.style.filter = a && !small ? 'brightness(' + (0.82 - a * 0.16) + ')' : 'none';
      c.querySelector('img').style.opacity = small && a ? 0.6 : ''; // cheaper than a filter on phones
      c.classList.toggle('front', !a);
      c.tabIndex = a ? -1 : 0;
      c.setAttribute('aria-hidden', a ? 'true' : 'false');
    });
    $('#ringCount').textContent = (cur + 1) + ' / ' + n;
  }
  function turn(k) { cur = ((cur + k) % n + n) % n; place(); }
  function stopAuto() { clearInterval(auto); auto = 0; }
  ring.classList.add('three');
  place();
  addEventListener('resize', place);
  // Safari does not lazy-load photos waiting at the side of the ring: fetch all as the gallery comes near
  function loadRing() { ring.querySelectorAll('img').forEach(function (i) { i.loading = 'eager'; }); }
  if ('IntersectionObserver' in window) {
    var near = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { loadRing(); near.disconnect(); }
    }, { rootMargin: '1500px 0px' });
    near.observe(ring);
  } else { loadRing(); }
  $('#ringPrev').addEventListener('click', function () { stopAuto(); turn(-1); });
  $('#ringNext').addEventListener('click', function () { stopAuto(); turn(1); });
  ring.addEventListener('dragstart', function (e) { e.preventDefault(); });
  ring.addEventListener('pointerdown', function (e) { px = e.clientX; moved = false; });
  addEventListener('pointerup', function (e) {
    if (px === null) return;
    var dx = e.clientX - px; px = null;
    if (Math.abs(dx) > 40) { moved = true; stopAuto(); turn(dx < 0 ? 1 : -1); }
  });
  addEventListener('pointercancel', function () { px = null; });
  if (!calm && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      if (auto === 0) return;
      clearInterval(auto); auto = null;
      if (es[0].isIntersecting) auto = setInterval(function () { if (!lb.open) turn(1); }, 4200);
    }, { threshold: 0.35 }).observe(ring);
  }

  // ---- timeline line follows the scroll ----
  var tl = $('#timeline'), queued = false;
  function draw() {
    queued = false;
    // also reveal anything a very fast scroll jumped over
    rises.forEach(function (e) {
      if (!e.classList.contains('in') && e.getBoundingClientRect().top < innerHeight * 0.85) e.classList.add('in');
    });
    var r = tl.getBoundingClientRect();
    tl.style.setProperty('--p', Math.max(0, Math.min(1, (innerHeight * 0.65 - r.top) / r.height)));
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  draw();

  // ---- lightbox ----
  var links = [].slice.call(cards);
  var lb = $('#lightbox'), img = $('#lbImg'), count = $('#lbCount'), at = 0, x0 = null;
  function show(i) {
    at = (i + links.length) % links.length;
    img.src = links[at].href;
    img.alt = links[at].querySelector('img').alt;
    count.textContent = (at + 1) + ' / ' + links.length;
  }
  if (lb.showModal) {
    links.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        if (moved) { moved = false; return; }
        stopAuto();
        if (i !== cur) { cur = i; place(); return; }
        show(i); lb.showModal(); body.classList.add('locked');
      });
    });
    lb.addEventListener('close', function () { body.classList.remove('locked'); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(at - 1);
      if (e.key === 'ArrowRight') show(at + 1);
    });
    $('.lb-prev').addEventListener('click', function () { show(at - 1); });
    $('.lb-next').addEventListener('click', function () { show(at + 1); });
    $('.lb-close').addEventListener('click', function () { lb.close(); });
    lb.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 45) show(at + (dx < 0 ? 1 : -1));
    });
  }

  // ---- slow auto scroll: waits while the guest touches or scrolls, ends at the footer.
  // It also runs with "reduce motion" on, because battery saver turns that on for many
  // phones; the button beside the music stops and starts it. ----
  function autoScroll() {
    var btn = $('#scrollBtn'), on = false, wait = 0, held = false, pos = 0, seen = 0, last = 0;
    function atEnd() { return scrollY + innerHeight >= document.documentElement.scrollHeight - 2; }
    function rest() { wait = performance.now() + 4000; }
    function set(v) {
      btn.setAttribute('aria-pressed', v);
      btn.setAttribute('aria-label', v ? 'Pause auto scroll' : 'Start auto scroll');
      if (v && !on) requestAnimationFrame(step);
      on = v;
    }
    function step(t) {
      if (!on) return;
      var dt = Math.min(Math.max(t - last, 0) / 1000, 0.1), y = scrollY; last = t;
      if (held || lb.open || t < wait) {
        if (Math.abs(y - seen) > 1) wait = Math.max(wait, t + 2000); // the page is still gliding after a swipe
        pos = seen = y;
      } else {
        if (atEnd()) { on = false; set(false); return; }
        if (Math.abs(y - pos) > 3) pos = y;
        pos += innerHeight / 14 * dt; // one screen in about 14 seconds
        scrollTo(0, pos); seen = scrollY;
      }
      requestAnimationFrame(step);
    }
    ['wheel', 'keydown', 'pointerdown', 'touchmove'].forEach(function (e) { addEventListener(e, rest, { passive: true }); });
    addEventListener('touchstart', function () { held = true; rest(); }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (e) {
      addEventListener(e, function (ev) { held = ev.touches.length > 0; rest(); }, { passive: true });
    });
    btn.addEventListener('click', function () {
      if (on) { set(false); return; }
      if (atEnd()) scrollTo(0, 0);
      pos = seen = scrollY; held = false; wait = 0; set(true);
    });
    btn.hidden = false;
    wait = performance.now() + 1500;
    set(true);
  }

  // ---- falling petals (one canvas) ----
  function startPetals() {
    var c = $('#petals'), g = c.getContext('2d'), W, H, last = 0;
    var tones = ['#d4af37', '#fadd80', '#a81c1c', '#c0392b'];
    function size() {
      var d = Math.min(devicePixelRatio || 1, innerWidth < 641 ? 1.5 : 2);
      W = innerWidth; H = innerHeight; c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    }
    function make(top) {
      return { x: Math.random() * W, y: top ? -20 : Math.random() * -H, r: 4 + Math.random() * 5,
        v: 22 + Math.random() * 30, a: Math.random() * 6.3, w: 0.4 + Math.random(), s: Math.random() * 6.3,
        c: tones[Math.floor(Math.random() * tones.length)] };
    }
    size(); addEventListener('resize', size);
    var list = [], few = Math.min(innerWidth, innerHeight) < 641, n = few ? 9 : 26;
    for (var i = 0; i < n; i++) list.push(make(false));
    function frame(t) {
      var dt = Math.min((t - last) / 1000, 0.05); last = t;
      g.clearRect(0, 0, W, H);
      list.forEach(function (p, i) {
        p.y += p.v * dt; p.s += dt; p.a += p.w * dt; p.x += Math.sin(p.s) * 16 * dt;
        if (p.y > H + 20) { list[i] = make(true); return; }
        g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, 0.55 + 0.4 * Math.sin(p.s * 1.3));
        g.globalAlpha = few ? 0.5 : 0.7; g.fillStyle = p.c; g.beginPath();
        g.moveTo(0, -p.r); g.bezierCurveTo(p.r * 1.1, -p.r * 0.6, p.r * 0.8, p.r, 0, p.r);
        g.bezierCurveTo(-p.r * 0.8, p.r, -p.r * 1.1, -p.r * 0.6, 0, -p.r); g.fill(); g.restore();
      });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
})();
