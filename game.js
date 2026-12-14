/* Cool Catch — a small HVAC-themed mini game.
   Move the duct to catch cool air (+1) and dodge hot air (-1 life).
   Controls: arrow keys / A-D, drag or touch, Space to start. */
(function () {
  var canvas = document.getElementById("game");
  if (!canvas || !canvas.getContext) return;

  var ctx = canvas.getContext("2d");
  var W = canvas.width;
  var H = canvas.height;
  var btn = document.getElementById("game-start");
  var scoreEl = document.getElementById("game-score");
  var livesEl = document.getElementById("game-lives");
  var bestEl = document.getElementById("game-best");
  var KEY = "coolCatchBest";

  var best = 0;
  try { best = parseInt(localStorage.getItem(KEY), 10) || 0; } catch (e) { best = 0; }

  var state = "idle"; // idle | playing | over
  var player, items, score, lives, spawnTimer, keys, pointerX, lastTime, flash;

  function reset() {
    player = { w: 74, h: 14, x: W / 2 - 37, y: H - 42 };
    items = [];
    score = 0;
    lives = 3;
    spawnTimer = 0;
    keys = { left: false, right: false };
    pointerX = null;
    flash = 0;
  }

  function updateHud() {
    scoreEl.textContent = score;
    livesEl.textContent = lives;
    bestEl.textContent = best;
  }

  function start() {
    reset();
    state = "playing";
    lastTime = 0;
    btn.textContent = "Restart";
    updateHud();
    canvas.focus({ preventScroll: true });
  }

  function endGame() {
    state = "over";
    if (score > best) {
      best = score;
      try { localStorage.setItem(KEY, String(best)); } catch (e) { /* storage unavailable */ }
    }
    btn.textContent = "Play again";
    updateHud();
  }

  function update(dt) {
    var step = dt / 16.67;

    if (keys.left) player.x -= 7 * step;
    if (keys.right) player.x += 7 * step;
    if (pointerX !== null) {
      var target = pointerX - player.w / 2;
      player.x += (target - player.x) * Math.min(1, 0.3 * step);
    }
    player.x = Math.max(0, Math.min(W - player.w, player.x));

    spawnTimer += dt;
    var interval = Math.max(380, 950 - score * 22);
    if (spawnTimer >= interval) {
      spawnTimer = 0;
      var hotChance = Math.min(0.3 + score * 0.01, 0.55);
      items.push({
        x: 16 + Math.random() * (W - 32),
        y: -16,
        r: 12,
        hot: Math.random() < hotChance,
        vy: 1.6 + Math.min(score * 0.07, 3.2) + Math.random() * 0.8
      });
    }

    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      it.y += it.vy * step;

      var hitY = it.y + it.r >= player.y && it.y - it.r <= player.y + player.h;
      var hitX = it.x >= player.x - it.r && it.x <= player.x + player.w + it.r;
      if (hitY && hitX) {
        items.splice(i, 1);
        if (it.hot) {
          lives -= 1;
          flash = 1;
        } else {
          score += 1;
        }
        updateHud();
        if (lives <= 0) { endGame(); return; }
        continue;
      }
      if (it.y - it.r > H) items.splice(i, 1);
    }

    flash = Math.max(0, flash - 0.06 * step);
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

  function draw() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0c1a2e");
    g.addColorStop(1, "#05070b");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(95, 211, 255, 0.06)";
    ctx.lineWidth = 1;
    var x, y;
    for (x = 0; x <= W; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (y = 0; y <= H; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    if (state === "playing" || state === "over") {
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var col = it.hot ? "#ff7a59" : "#5fd3ff";
        ctx.beginPath();
        ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 16;
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      ctx.fillStyle = "#4f8cff";
      ctx.shadowColor = "#4f8cff";
      ctx.shadowBlur = 18;
      roundRect(player.x, player.y, player.w, player.h, 7);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    if (flash > 0) {
      ctx.fillStyle = "rgba(255, 80, 60, " + (flash * 0.25).toFixed(3) + ")";
      ctx.fillRect(0, 0, W, H);
    }

    if (state !== "playing") {
      ctx.fillStyle = "rgba(5, 8, 14, 0.6)";
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = "center";
      ctx.fillStyle = "#eef1f7";
      ctx.font = "bold 28px system-ui, sans-serif";
      ctx.fillText(state === "over" ? "Game over" : "Cool Catch", W / 2, H / 2 - 22);
      ctx.font = "15px system-ui, sans-serif";
      ctx.fillStyle = "#98a2b3";
      if (state === "over") {
        ctx.fillText("Score " + score + "  ·  Best " + best, W / 2, H / 2 + 12);
      } else {
        ctx.fillText("Catch the cool air, dodge the heat", W / 2, H / 2 + 12);
      }
      ctx.fillText("Press Start or Space", W / 2, H / 2 + 40);
    }
  }

  function loop(t) {
    var dt = lastTime ? Math.min(t - lastTime, 50) : 16;
    lastTime = t;
    if (state === "playing") update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function toCanvasX(e) {
    var r = canvas.getBoundingClientRect();
    return (e.clientX - r.left) * (W / r.width);
  }

  function setKey(e, down) {
    var k = e.key;
    if (k === "ArrowLeft" || k === "a" || k === "A") keys.left = down;
    else if (k === "ArrowRight" || k === "d" || k === "D") keys.right = down;
    else return false;
    return true;
  }

  btn.addEventListener("click", start);

  canvas.addEventListener("keydown", function (e) {
    if (e.key === " " && state !== "playing") { e.preventDefault(); start(); return; }
    if (setKey(e, true) && state === "playing") e.preventDefault();
  });
  canvas.addEventListener("keyup", function (e) { setKey(e, false); });
  canvas.addEventListener("blur", function () { keys.left = false; keys.right = false; });

  canvas.addEventListener("pointerdown", function (e) {
    canvas.focus({ preventScroll: true });
    pointerX = toCanvasX(e);
    if (state !== "playing") start();
  });
  canvas.addEventListener("pointermove", function (e) {
    if (e.pointerType === "mouse" || e.buttons > 0 || pointerX !== null) {
      pointerX = toCanvasX(e);
    }
  });
  canvas.addEventListener("pointerup", function (e) {
    if (e.pointerType === "touch") pointerX = null;
  });
  canvas.addEventListener("pointerleave", function () { pointerX = null; });

  reset();
  state = "idle";
  updateHud();
  requestAnimationFrame(loop);
})();
