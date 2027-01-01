/* Clean City Runner - pure game logic (original, no external assets).
   Works in browser (window.CleanCityLogic) and Node (module.exports) for tests. */
(function (global) {
  'use strict';
  var LANES = 3;
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function laneCenter(lane, width) {
    var roadLeft = width * 0.18, roadWidth = width * 0.64;
    return roadLeft + roadWidth * (clamp(lane, 0, LANES - 1) + 0.5) / LANES;
  }
  function speedForDistance(distance) {
    // Starts gentle, caps so it stays playable.
    return clamp(260 + distance * 0.012, 260, 640);
  }
  function scoreFor(distance, coins) {
    return Math.floor(distance / 10) + coins * 25;
  }
  function overlaps(a, b, pad) {
    pad = pad || 0;
    return a.x + pad < b.x + b.w - pad && a.x + a.w - pad > b.x + pad &&
           a.y + pad < b.y + b.h - pad && a.y + a.h - pad > b.y + pad;
  }
  function createState() {
    return { lane: 1, distance: 0, coins: 0, speed: 260, running: false,
             paused: false, over: false, obstacles: [], pickups: [], spawnIn: 0.7, coinIn: 0.4 };
  }
  function moveLane(state, dir) {
    if (state.over) return state.lane;
    state.lane = clamp(state.lane + (dir > 0 ? 1 : -1), 0, LANES - 1);
    return state.lane;
  }
  // Deterministic spawn choice given an rng() in [0,1). Never blocks all lanes at once:
  // a single obstacle per spawn row, by design.
  function spawnObstacle(state, rng) {
    var lane = Math.floor(clamp(rng(), 0, 0.999) * LANES);
    var kind = rng() < 0.5 ? 'cone' : 'barrier';
    var ob = { lane: lane, y: -90, kind: kind };
    state.obstacles.push(ob);
    return ob;
  }
  function spawnCoin(state, rng) {
    var lane = Math.floor(clamp(rng(), 0, 0.999) * LANES);
    var coin = { lane: lane, y: -50 };
    state.pickups.push(coin);
    return coin;
  }
  // Advance world by dt seconds. height = canvas height in px.
  // Returns events: {hit:boolean, collected:number}
  function step(state, dt, height, rng) {
    var events = { hit: false, collected: 0 };
    if (!state.running || state.paused || state.over || dt <= 0) return events;
    dt = Math.min(dt, 0.05);
    state.speed = speedForDistance(state.distance);
    state.distance += state.speed * dt;
    var dy = state.speed * dt;
    state.spawnIn -= dt; state.coinIn -= dt;
    if (state.spawnIn <= 0) {
      spawnObstacle(state, rng);
      // Tighter gaps as speed rises, but always leave reaction room.
      state.spawnIn = clamp(1.15 - state.speed / 1400, 0.62, 1.15) * (0.8 + rng() * 0.5);
    }
    if (state.coinIn <= 0) {
      spawnCoin(state, rng);
      state.coinIn = 0.9 + rng() * 1.4;
    }
    var car = { x: state.lane, y: height - 150, w: 0.62, h: 92 }; // x in lane units
    state.obstacles.forEach(function (o) { o.y += dy; });
    state.pickups.forEach(function (c) { c.y += dy; });
    state.obstacles = state.obstacles.filter(function (o) { return o.y < height + 110; });
    state.pickups = state.pickups.filter(function (c) {
      if (c.y >= height + 60) return false;
      var box = { x: c.lane + 0.28, y: c.y - 18, w: 0.44, h: 36 };
      var carBox = { x: state.lane + 0.19, y: car.y, w: 0.62, h: 92 };
      if (overlaps(carBox, box, 0)) { state.coins += 1; events.collected += 1; return false; }
      return true;
    });
    for (var i = 0; i < state.obstacles.length; i++) {
      var o = state.obstacles[i];
      var obBox = { x: o.lane + 0.22, y: o.y, w: 0.56, h: o.kind === 'cone' ? 52 : 42 };
      var carBox2 = { x: state.lane + 0.2, y: car.y + 6, w: 0.6, h: 82 };
      if (overlaps(carBox2, obBox, 0)) { state.over = true; state.running = false; events.hit = true; break; }
    }
    return events;
  }
  var api = { LANES: LANES, clamp: clamp, laneCenter: laneCenter,
    speedForDistance: speedForDistance, scoreFor: scoreFor, overlaps: overlaps,
    createState: createState, moveLane: moveLane, spawnObstacle: spawnObstacle,
    spawnCoin: spawnCoin, step: step };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.CleanCityLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
