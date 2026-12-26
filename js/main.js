(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var body = document.body, curtain = $('#curtain'), main = $('#main');
  var music = $('#music'), musicBtn = $('#musicBtn');

  // ---- curtain ----
  body.classList.add('locked');
  main.inert = true;
  window.scrollTo(0, 0);
  $('#openBtn').addEventListener('click', function () {
    curtain.classList.add('open');
    main.inert = false;
    body.classList.remove('locked');
    music.volume = 0.5;
    musicBtn.hidden = false;
    setMusic(true);
    if (!calm) startPetals();
    setTimeout(function () { curtain.remove(); }, calm ? 100 : 2800);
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
  var links = [].slice.call(document.querySelectorAll('#mosaic a'));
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
        e.preventDefault(); show(i); lb.showModal(); body.classList.add('locked');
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

  // ---- falling petals (one canvas) ----
  function startPetals() {
    var c = $('#petals'), g = c.getContext('2d'), W, H, last = 0;
    var tones = ['#d4af37', '#fadd80', '#a81c1c', '#c0392b'];
    function size() {
      var d = Math.min(devicePixelRatio || 1, 2);
      W = innerWidth; H = innerHeight; c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    }
    function make(top) {
      return { x: Math.random() * W, y: top ? -20 : Math.random() * -H, r: 4 + Math.random() * 5,
        v: 22 + Math.random() * 30, a: Math.random() * 6.3, w: 0.4 + Math.random(), s: Math.random() * 6.3,
        c: tones[Math.floor(Math.random() * tones.length)] };
    }
    size(); addEventListener('resize', size);
    var list = [], n = innerWidth < 700 ? 14 : 26;
    for (var i = 0; i < n; i++) list.push(make(false));
    function frame(t) {
      var dt = Math.min((t - last) / 1000, 0.05); last = t;
      g.clearRect(0, 0, W, H);
      list.forEach(function (p, i) {
        p.y += p.v * dt; p.s += dt; p.a += p.w * dt; p.x += Math.sin(p.s) * 16 * dt;
        if (p.y > H + 20) { list[i] = make(true); return; }
        g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, 0.55 + 0.4 * Math.sin(p.s * 1.3));
        g.globalAlpha = 0.7; g.fillStyle = p.c; g.beginPath();
        g.moveTo(0, -p.r); g.bezierCurveTo(p.r * 1.1, -p.r * 0.6, p.r * 0.8, p.r, 0, p.r);
        g.bezierCurveTo(-p.r * 0.8, p.r, -p.r * 1.1, -p.r * 0.6, 0, -p.r); g.fill(); g.restore();
      });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
})();
