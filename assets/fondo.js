/* Fondo animado de Fitness Lógico.
   Luces azules que se mueven lento + partículas finas que se conectan,
   con un leve desplazamiento al hacer scroll. Usa solo los colores de la marca.
   Se detiene si la pestaña no está visible y queda quieto si el sistema
   pide reducir el movimiento. */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var canvas = document.createElement('canvas');
  canvas.className = 'fondo-animado';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(canvas, document.body.firstChild);
  document.documentElement.classList.add('con-fondo');

  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var W = 0, H = 0, dpr = 1, scrollY = window.scrollY, running = false, last = 0;
  var orbs = [], dots = [];

  // Colores de la marca (los mismos de site.css).
  var ORB_COLORS = ['49,89,217', '145,172,255', '24,60,119'];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  function build() {
    orbs = []; dots = [];
    if (!W || !H) return;
    var small = W < 760;
    var base = Math.max(W, H);
    orbs = [];
    for (var i = 0; i < (small ? 3 : 4); i++) {
      orbs.push({
        x: rand(0, W), y: rand(0, H),
        r: rand(base * 0.22, base * 0.38),
        vx: rand(-0.12, 0.12), vy: rand(-0.08, 0.08),
        c: ORB_COLORS[i % ORB_COLORS.length],
        a: i === 1 ? 0.14 : 0.22,
        depth: rand(0.04, 0.12)
      });
    }
    var count = Math.round(Math.min(small ? 32 : 70, (W * H) / 22000));
    dots = [];
    for (var j = 0; j < count; j++) {
      dots.push({
        x: rand(0, W), y: rand(0, H),
        vx: rand(-0.15, 0.15), vy: rand(-0.25, -0.05),
        r: rand(0.6, 1.6), depth: rand(0.15, 0.45)
      });
    }
  }

  function draw(dt) {
    // Si la ventana aún no tiene tamaño (pestaña oculta), no se dibuja.
    if (!W || !H || !orbs.length) return;
    ctx.clearRect(0, 0, W, H);

    // Luces grandes y difusas.
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < orbs.length; i++) {
      var o = orbs[i];
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (o.x < -o.r * 0.5 || o.x > W + o.r * 0.5) o.vx *= -1;
      if (o.y < -o.r * 0.5 || o.y > H + o.r * 0.5) o.vy *= -1;
      var span = H + o.r * 2;
      var oy = ((o.y - scrollY * o.depth) % span + span) % span - o.r;
      var g = ctx.createRadialGradient(o.x, oy, 0, o.x, oy, o.r);
      g.addColorStop(0, 'rgba(' + o.c + ',' + o.a + ')');
      g.addColorStop(1, 'rgba(' + o.c + ',0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(o.x, oy, o.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    // Partículas finas que suben y se conectan cuando están cerca.
    var pts = [];
    for (var j = 0; j < dots.length; j++) {
      var d = dots[j];
      d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.y < -10) { d.y = H + 10; d.x = rand(0, W); }
      if (d.x < -10) d.x = W + 10; else if (d.x > W + 10) d.x = -10;
      var py = ((d.y - scrollY * d.depth) % (H + 20) + (H + 20)) % (H + 20) - 10;
      pts.push(d.x, py);
      ctx.fillStyle = 'rgba(145,172,255,0.7)';
      ctx.beginPath(); ctx.arc(d.x, py, d.r, 0, Math.PI * 2); ctx.fill();
    }
    var max = W < 760 ? 90 : 130, max2 = max * max;
    ctx.lineWidth = 0.6;
    for (var a = 0; a < pts.length; a += 2) {
      for (var b = a + 2; b < pts.length; b += 2) {
        var dx = pts[a] - pts[b], dy = pts[a + 1] - pts[b + 1], dd = dx * dx + dy * dy;
        if (dd < max2) {
          ctx.strokeStyle = 'rgba(145,172,255,' + (0.2 * (1 - dd / max2)).toFixed(3) + ')';
          ctx.beginPath(); ctx.moveTo(pts[a], pts[a + 1]); ctx.lineTo(pts[b], pts[b + 1]); ctx.stroke();
        }
      }
    }
  }

  function frame(t) {
    if (!running) return;
    var dt = last ? Math.min((t - last) / 16.67, 3) : 1;
    last = t;
    draw(dt);
    requestAnimationFrame(frame);
  }

  function start() {
    if (running || reduce.matches || document.hidden) return;
    running = true; last = 0;
    requestAnimationFrame(frame);
  }
  function stop() { running = false; }

  function update() {
    if (reduce.matches) { stop(); draw(0); } else { start(); }
  }

  window.addEventListener('resize', function () { resize(); if (!running) draw(0); });
  window.addEventListener('scroll', function () { scrollY = window.scrollY; if (!running) draw(0); }, { passive: true });
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
  if (reduce.addEventListener) reduce.addEventListener('change', update);

  resize();
  draw(0);
  update();

  // Aparición suave de tarjetas y pasos al hacer scroll.
  if (!reduce.matches && 'IntersectionObserver' in window) {
    var items = document.querySelectorAll('.pillar, .steps li, .resource, .transformation figure, .check-list li, .faq details, .day');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el, i) {
      el.classList.add('aparece');
      el.style.transitionDelay = ((i % 4) * 70) + 'ms';
      io.observe(el);
    });
  }
})();
