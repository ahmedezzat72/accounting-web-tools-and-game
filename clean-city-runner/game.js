/* Clean City Runner - canvas rendering + input. All art drawn in code. */
(function () {
  'use strict';
  var L = window.CleanCityLogic;
  var W = 480, H = 640;
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var els = {};
  ['score','coins','speed','distance','best','overlay','overlayTitle','overlayText',
   'startBtn','pauseBtn','restartBtn','leftBtn','rightBtn'].forEach(function (id) {
    els[id] = document.getElementById(id);
  });

  var state = L.createState();
  var displayLane = 1, lastTs = 0, raf = 0, best = 0;
  try { best = Number(localStorage.getItem('clean-city-best') || 0) || 0; } catch (e) { best = 0; }

  function fitCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  // Deterministic building skyline (seeded, original shapes only).
  var buildings = [];
  (function () {
    var seed = 42;
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    var palette = ['#f6e7c8','#d9ecf5','#f9dcc4','#e2f0d9','#f3e2ee','#dfe9fb'];
    for (var i = 0; i < 14; i++) {
      buildings.push({ h: 90 + rnd() * 130, c: palette[i % palette.length],
        roof: rnd() < 0.4, windowsSeed: Math.floor(rnd() * 1000) });
    }
  })();

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBuildings(sideX, offset) {
    var bw = 78, seg = 150;
    for (var i = -1; i < 6; i++) {
      var b = buildings[((i + Math.floor(offset / seg)) % buildings.length + buildings.length) % buildings.length];
      var y = i * seg + (offset % seg) - 40;
      ctx.fillStyle = b.c;
      roundRect(sideX, y, bw, seg - 14, 8); ctx.fill();
      ctx.fillStyle = 'rgba(18,63,72,.18)';
      ctx.fillRect(sideX, y, bw, 10);
      if (b.roof) { ctx.fillStyle = '#2e8b7a'; roundRect(sideX + 10, y + 16, bw - 20, 14, 7); ctx.fill(); }
      for (var r = 0; r < 4; r++) for (var c = 0; c < 3; c++) {
        var lit = ((b.windowsSeed + r * 7 + c * 13) % 5) < 2;
        ctx.fillStyle = lit ? '#ffe9a3' : '#9fc6d4';
        roundRect(sideX + 10 + c * 22, y + 40 + r * 24, 14, 16, 3); ctx.fill();
      }
    }
  }

  function drawTree(x, y) {
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(x - 3, y, 6, 16);
    ctx.fillStyle = '#3da35d';
    ctx.beginPath(); ctx.arc(x, y - 8, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#57bb77';
    ctx.beginPath(); ctx.arc(x - 8, y - 2, 10, 0, Math.PI * 2); ctx.fill();
  }

  function drawCar(cx, cy) {
    ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath(); ctx.ellipse(0, 48, 38, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#22252a';
    [[-34,-30],[26,-30],[-34,26],[26,26]].forEach(function (p) { roundRect(p[0], p[1], 9, 20, 4); ctx.fill(); });
    var grad = ctx.createLinearGradient(-34, 0, 34, 0);
    grad.addColorStop(0, '#15917b'); grad.addColorStop(0.5, '#22b795'); grad.addColorStop(1, '#0f7a66');
    ctx.fillStyle = grad; roundRect(-34, -46, 68, 94, 20); ctx.fill();
    ctx.fillStyle = '#bfeaf2'; roundRect(-25, -30, 50, 26, 10); ctx.fill();   // windshield
    ctx.fillStyle = '#0e6b5a'; roundRect(-27, -2, 54, 30, 10); ctx.fill();    // roof
    ctx.fillStyle = '#bfeaf2'; roundRect(-24, 30, 48, 14, 7); ctx.fill();     // rear window
    ctx.fillStyle = '#fff6bf';
    ctx.beginPath(); ctx.arc(-22, -42, 6, 0, Math.PI * 2); ctx.arc(22, -42, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff6b5e'; roundRect(-27, 42, 14, 6, 3); ctx.fill(); roundRect(13, 42, 14, 6, 3); ctx.fill();
    ctx.fillStyle = '#ffffff'; roundRect(-13, 12, 26, 10, 3); ctx.fill();     // plate (blank)
    ctx.restore();
  }

  function drawCone(cx, y) {
    ctx.save(); ctx.translate(cx, y);
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(0, 50, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2762e';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(20, 48); ctx.lineTo(-20, 48); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-11, 26, 22, 9);
    ctx.fillStyle = '#d95d1e'; roundRect(-26, 46, 52, 8, 3); ctx.fill();
    ctx.restore();
  }

  function drawBarrier(cx, y) {
    ctx.save(); ctx.translate(cx, y);
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(0, 44, 40, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5b7a80'; ctx.fillRect(-36, 18, 8, 24); ctx.fillRect(28, 18, 8, 24);
    for (var i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#f2b705';
      ctx.save(); ctx.beginPath(); ctx.rect(-42 + i * 21, 0, 21, 22); ctx.clip();
      ctx.translate(-42 + i * 21, 0); ctx.rotate(0.5); ctx.fillRect(-6, -8, 30, 40); ctx.restore();
    }
    ctx.strokeStyle = '#c98f04'; ctx.lineWidth = 2; ctx.strokeRect(-42, 0, 84, 22);
    ctx.restore();
  }

  function drawCoin(cx, y, t) {
    var squash = Math.abs(Math.cos(t / 260 + y / 60)) * 0.7 + 0.3;
    ctx.save(); ctx.translate(cx, y); ctx.scale(squash, 1);
    ctx.fillStyle = '#f2b705'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(0, 0, 12.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c98f04'; ctx.font = 'bold 15px Tahoma, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', 0, 1);
    ctx.restore();
  }

  function draw() {
    var t = performance.now();
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#aee3f2'); sky.addColorStop(1, '#e8f7ef');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffdf6b'; ctx.beginPath(); ctx.arc(432, 52, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    [[70, 46], [210, 30], [340, 66]].forEach(function (p, i) {
      var x = ((p[0] + t / (90 + i * 40)) % (W + 120)) - 60;
      ctx.beginPath(); ctx.ellipse(x, p[1], 34, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 24, p[1] + 4, 24, 10, 0, 0, Math.PI * 2); ctx.fill();
    });

    var roadLeft = W * 0.18, roadWidth = W * 0.64, roadRight = roadLeft + roadWidth;
    drawBuildings(2, state.distance * 0.35);
    drawBuildings(W - 80, state.distance * 0.35 + 75);
    ctx.fillStyle = '#cfe8d8'; ctx.fillRect(roadLeft - 16, 0, 16, H); ctx.fillRect(roadRight, 0, 16, H);
    for (var i = 0; i < 6; i++) {
      var ty = ((i * 130 + state.distance) % (H + 130)) - 65;
      drawTree(roadLeft - 8, ty); drawTree(roadRight + 8, ty + 60);
    }
    ctx.fillStyle = '#46545c'; ctx.fillRect(roadLeft, 0, roadWidth, H);
    ctx.fillStyle = '#f7f7f2'; ctx.fillRect(roadLeft + 4, 0, 5, H); ctx.fillRect(roadRight - 9, 0, 5, H);
    ctx.fillStyle = '#ffd94d';
    [1, 2].forEach(function (laneLine) {
      var x = roadLeft + roadWidth * laneLine / 3 - 3;
      for (var y = -60 + (state.distance % 64); y < H; y += 64) roundRect(x, y, 6, 36, 3), ctx.fill();
    });

    state.pickups.forEach(function (c) { drawCoin(L.laneCenter(c.lane, W), c.y, t); });
    state.obstacles.forEach(function (o) {
      if (o.kind === 'cone') drawCone(L.laneCenter(o.lane, W), o.y);
      else drawBarrier(L.laneCenter(o.lane, W), o.y);
    });
    drawCar(L.laneCenter(displayLane, W), H - 104);
  }

  function updateHud() {
    var score = L.scoreFor(state.distance, state.coins);
    els.score.textContent = score;
    els.coins.textContent = state.coins;
    els.speed.textContent = state.running ? Math.round(state.speed / 4) + ' كم/س' : '0';
    els.distance.textContent = Math.floor(state.distance / 12) + ' م';
    els.best.textContent = Math.max(best, score);
    els.pauseBtn.textContent = state.paused ? '▶ استئناف' : '⏸ إيقاف مؤقت';
  }

  function showOverlay(title, text, btn) {
    els.overlayTitle.textContent = title;
    els.overlayText.textContent = text;
    els.startBtn.textContent = btn;
    els.overlay.hidden = false;
  }
  function hideOverlay() { els.overlay.hidden = true; }

  function start() {
    state = L.createState(); state.running = true;
    displayLane = 1; lastTs = 0; hideOverlay(); updateHud();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function togglePause() {
    if (state.over || (!state.running && !state.paused)) { start(); return; }
    state.paused = !state.paused;
    if (state.paused) showOverlay('استراحة ☕', 'اللعبة واقفة مؤقتا. دوس استئناف لما تكون جاهز.', '▶ استئناف');
    else { hideOverlay(); lastTs = 0; }
    updateHud();
  }
  function gameOver() {
    var score = L.scoreFor(state.distance, state.coins);
    if (score > best) {
      best = score;
      try { localStorage.setItem('clean-city-best', String(best)); } catch (e) {}
    }
    showOverlay('خلصت الجولة! 🏁',
      'نقاطك ' + score + ' — جمعت ' + state.coins + ' عملة ومشيت ' +
      Math.floor(state.distance / 12) + ' متر. الأفضل: ' + best, 'العب تاني ↻');
    updateHud();
  }

  function loop(ts) {
    if (!lastTs) lastTs = ts;
    var dt = (ts - lastTs) / 1000; lastTs = ts;
    var events = L.step(state, dt, H, Math.random);
    displayLane += (state.lane - displayLane) * Math.min(1, dt * 14);
    if (Math.abs(state.lane - displayLane) < 0.001) displayLane = state.lane;
    draw(); updateHud();
    if (events.hit) { gameOver(); return; }
    if (state.running || state.paused) raf = requestAnimationFrame(loop);
  }

  function steer(dir) {
    if (!state.running || state.paused) return;
    L.moveLane(state, dir);
  }

  document.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { steer(-1); e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { steer(1); e.preventDefault(); }
    else if (k === ' ' || k === 'p' || k === 'P') { togglePause(); e.preventDefault(); }
    else if (k === 'r' || k === 'R') start();
    else if (k === 'Enter' && !els.overlay.hidden) start();
  });

  var touchX = null;
  canvas.addEventListener('pointerdown', function (e) { touchX = e.clientX; });
  canvas.addEventListener('pointerup', function (e) {
    if (touchX === null) return;
    var dx = e.clientX - touchX; touchX = null;
    if (Math.abs(dx) > 24) steer(dx > 0 ? 1 : -1);
    else { // tap a side of the road to steer that way
      var rect = canvas.getBoundingClientRect();
      steer(e.clientX - rect.left > rect.width / 2 ? 1 : -1);
    }
  });

  els.startBtn.addEventListener('click', function () {
    if (state.paused) togglePause(); else start();
  });
  els.pauseBtn.addEventListener('click', togglePause);
  els.restartBtn.addEventListener('click', start);
  els.leftBtn.addEventListener('click', function () { steer(-1); });
  els.rightBtn.addEventListener('click', function () { steer(1); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && state.running && !state.paused) togglePause();
  });
  window.addEventListener('resize', fitCanvas);

  fitCanvas(); updateHud();
})();
