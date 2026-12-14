/* Comfort Zone: stop the moving temperature needle inside the comfort band.
   5 rounds. Each round scores higher the closer you stop to the 24 °C target.
   Controls: click/tap the game, or press Space / Enter while it has focus. */
(function () {
  var canvas = document.getElementById("comfort-canvas");
  if (!canvas || !canvas.getContext) return;

  var ctx = canvas.getContext("2d");
  var W = canvas.width;
  var H = canvas.height;
  var btn = document.getElementById("comfort-start");
  var roundEl = document.getElementById("comfort-round");
  var scoreEl = document.getElementById("comfort-score");
  var bestEl = document.getElementById("comfort-best");
  var KEY = "comfortZoneBest";
  var ROUNDS = 5;
  var MIN = 16, MAX = 34, ZONE_LO = 22, ZONE_HI = 26, TARGET = 24;

  var best = 0;
  try { best = parseInt(localStorage.getItem(KEY), 10) || 0; } catch (e) { best = 0; }

  var state = "idle"; // idle | running | stopped | over
  var round = 0, total = 0, phase = 0, speed = 0, stopValue = null, lastResult = null, resultTimer = 0, lastT = 0;

  function valueAt(p) {
    var tri = 1 - Math.abs(2 * (p % 1) - 1); // triangle wave 0..1..0
    return MIN + (MAX - MIN) * tri;
  }

  function xFor(v) {
    var left = 44, right = W - 44;
    return left + (v - MIN) / (MAX - MIN) * (right - left);
  }

  function updateHud() {
    roundEl.textContent = state === "idle" ? "0 / " + ROUNDS : Math.min(round, ROUNDS) + " / " + ROUNDS;
    scoreEl.textContent = total;
    bestEl.textContent = best;
  }

  function startRound() {
    state = "running";
    phase = Math.random();
    speed = 0.0007 + round * 0.00014; // gets faster each round
    stopValue = null;
    lastResult = null;
    resultTimer = 0;
  }

  function start() {
    round = 1;
    total = 0;
    btn.textContent = "Restart";
    startRound();
    updateHud();
    canvas.focus({ preventScroll: true });
  }

  function stop() {
    if (state !== "running") return;
    var v = valueAt(phase);
    stopValue = v;
    var diff = Math.abs(v - TARGET);
    var pts = Math.round(Math.max(0, 1 - diff / 4) * 100);
    lastResult = { value: v, pts: pts, inZone: v >= ZONE_LO && v <= ZONE_HI };
    total += pts;
    state = "stopped";
    resultTimer = 0;
    updateHud();
  }

  function endGame() {
    state = "over";
    if (total > best) {
      best = total;
      try { localStorage.setItem(KEY, String(best)); } catch (e) { /* storage unavailable */ }
    }
    btn.textContent = "Play again";
    updateHud();
  }

  function update(dt) {
    if (state === "running") {
      phase += speed * dt;
    } else if (state === "stopped") {
      resultTimer += dt;
      if (resultTimer > 1400) {
        if (round >= ROUNDS) {
          endGame();
        } else {
          round += 1;
          startRound();
          updateHud();
        }
      }
    }
  }

  function draw() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0c1a2e");
    g.addColorStop(1, "#05070b");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    var trackY = H / 2 + 10, trackH = 46;

    // Track
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    roundRect(xFor(MIN), trackY - trackH / 2, xFor(MAX) - xFor(MIN), trackH, 12);
    ctx.fill();

    // Cool-to-warm gradient inside the track
    var tg = ctx.createLinearGradient(xFor(MIN), 0, xFor(MAX), 0);
    tg.addColorStop(0, "rgba(95,211,255,0.35)");
    tg.addColorStop(0.5, "rgba(120,200,140,0.18)");
    tg.addColorStop(1, "rgba(255,122,89,0.35)");
    ctx.fillStyle = tg;
    roundRect(xFor(MIN), trackY - trackH / 2, xFor(MAX) - xFor(MIN), trackH, 12);
    ctx.fill();

    // Comfort zone
    ctx.fillStyle = "rgba(120, 230, 150, 0.35)";
    ctx.fillRect(xFor(ZONE_LO), trackY - trackH / 2, xFor(ZONE_HI) - xFor(ZONE_LO), trackH);
    ctx.strokeStyle = "rgba(120, 230, 150, 0.9)";
    ctx.lineWidth = 2;
    ctx.strokeRect(xFor(ZONE_LO), trackY - trackH / 2, xFor(ZONE_HI) - xFor(ZONE_LO), trackH);

    // Ticks and labels
    ctx.fillStyle = "#98a2b3";
    ctx.font = "12px system-ui, sans-serif";
    ctx.textAlign = "center";
    for (var t = MIN; t <= MAX; t += 2) {
      var x = xFor(t);
      ctx.fillRect(x - 0.5, trackY + trackH / 2 + 6, 1, 8);
      ctx.fillText(t + "°", x, trackY + trackH / 2 + 26);
    }

    // Target marker
    ctx.fillStyle = "#eef1f7";
    ctx.fillRect(xFor(TARGET) - 1, trackY - trackH / 2 - 14, 2, 10);
    ctx.fillText("target 24°", xFor(TARGET), trackY - trackH / 2 - 20);

    // Needle
    var v = state === "stopped" && stopValue !== null ? stopValue : valueAt(phase);
    var nx = xFor(v);
    var needleColor = state === "stopped"
      ? (lastResult && lastResult.inZone ? "#78e696" : "#ff7a59")
      : "#5fd3ff";
    ctx.shadowColor = needleColor;
    ctx.shadowBlur = 16;
    ctx.fillStyle = needleColor;
    ctx.fillRect(nx - 2, trackY - trackH / 2 - 6, 4, trackH + 12);
    ctx.beginPath();
    ctx.arc(nx, trackY + trackH / 2 + 6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Readout
    ctx.textAlign = "center";
    ctx.fillStyle = "#eef1f7";
    ctx.font = "bold 34px system-ui, sans-serif";
    ctx.fillText(v.toFixed(1) + " °C", W / 2, 120);

    if (state === "running") {
      ctx.fillStyle = "#98a2b3";
      ctx.font = "15px system-ui, sans-serif";
      ctx.fillText("Round " + round + " · tap to stop in the green zone", W / 2, 150);
    } else if (state === "stopped" && lastResult) {
      ctx.fillStyle = lastResult.inZone ? "#78e696" : "#ff7a59";
      ctx.font = "bold 18px system-ui, sans-serif";
      ctx.fillText((lastResult.inZone ? "In the zone" : "Outside the zone") + " · +" + lastResult.pts, W / 2, 150);
    }

    if (state === "idle" || state === "over") {
      ctx.fillStyle = "rgba(5, 8, 14, 0.6)";
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = "center";
      ctx.fillStyle = "#eef1f7";
      ctx.font = "bold 26px system-ui, sans-serif";
      ctx.fillText(state === "over" ? "Round complete" : "Comfort Zone", W / 2, H / 2 - 40);
      ctx.font = "15px system-ui, sans-serif";
      ctx.fillStyle = "#98a2b3";
      if (state === "over") {
        ctx.fillText("Score " + total + " out of " + ROUNDS * 100 + "  ·  Best " + best, W / 2, H / 2 - 12);
      } else {
        ctx.fillText("Stop the needle as close to 24 °C as you can", W / 2, H / 2 - 12);
      }
      ctx.fillText("Press Start or Space", W / 2, H / 2 + 16);
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function loop(t) {
    var dt = lastT ? Math.min(t - lastT, 50) : 16;
    lastT = t;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  btn.addEventListener("click", function () {
    if (state === "running" || state === "stopped") { stop(); return; }
    start();
  });

  canvas.addEventListener("pointerdown", function () {
    canvas.focus({ preventScroll: true });
    if (state === "running") stop();
    else if (state !== "stopped") start();
  });

  canvas.addEventListener("keydown", function (e) {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (state === "running") stop();
      else if (state !== "stopped") start();
    }
  });

  state = "idle";
  updateHud();
  requestAnimationFrame(loop);
})();
