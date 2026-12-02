
(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("game-overlay");
  const startButton = document.getElementById("start-button");
  const audioContext = new (window.AudioContext || window.webkitAudioContext)();
  let soundEnabled = true;  

function playSound(frequency, duration, type = "sine") {
    if (!soundEnabled) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = type;
  oscillator.frequency.value = frequency;

  gain.gain.setValueAtTime(0.15, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    audioContext.currentTime + duration
  );

  oscillator.connect(gain);
  gain.connect(audioContext.destination);

  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}
let musicInterval = null;
let musicNote = 0;

const musicNotes = [
  261.63, 329.63, 392.00, 329.63,
  293.66, 349.23, 440.00, 349.23
];
function startBackgroundMusic() {
  if (musicInterval) return;

  musicNote = 0;

  musicInterval = setInterval(() => {
    if (state !== "playing" || isPaused) return;

    playSound(musicNotes[musicNote], 0.3, "sine");

    musicNote = (musicNote + 1) % musicNotes.length;
  }, 350);
}

function stopBackgroundMusic() {
  if (musicInterval) {
    clearInterval(musicInterval);
    musicInterval = null;
  }
}
  const pauseButton = document.getElementById("pause-button");
  const soundButton = document.getElementById("sound-button");
  const restartButton = document.getElementById("restart-button");
  const helpButton = document.getElementById("help-button");
  const countdownDisplay = document.getElementById("countdown-display");
  const overlayIcon = document.getElementById("overlay-icon");
  const overlayEyebrow = document.getElementById("overlay-eyebrow");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayCopy = document.getElementById("overlay-copy");
  const levelValue = document.getElementById("level-value");
  const scoreValue = document.getElementById("score-value");
  const timerValue = document.getElementById("timer-value");
  const targetsValue = document.getElementById("targets-value");
  const progressFill = document.getElementById("progress-fill");
  const livesValue = document.getElementById("lives-value");
  const hintText = document.getElementById("hint-text");

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const GRAVITY = 1500;
  const MOVE_SPEED = 270;
  const JUMP_SPEED = 610;
  const LEVEL_TIME = 90;
  const keys = new Set();

  const levelData = [
    {
      name: "Frostbite Fields",
      platforms: [
        { x: 0, y: 500, w: 960, h: 40 },
        { x: 160, y: 405, w: 190, h: 18 },
        { x: 430, y: 325, w: 190, h: 18 },
        { x: 690, y: 410, w: 170, h: 18 }
      ],
      enemies: [
        { x: 520, y: 475, minX: 460, maxX: 810, speed: 68, dir: 1 }
      ],
      hazards: [
        { x: 370, y: 482, w: 56, h: 18, minX: 370, maxX: 426, speed: 0, dir: 1 }
      ],
      exit: { x: 875, y: 442, w: 42, h: 58 }
    },
    {
      name: "Shiver Station",
      platforms: [
        { x: 0, y: 500, w: 960, h: 40 },
        { x: 110, y: 405, w: 160, h: 18 },
        { x: 350, y: 330, w: 170, h: 18 },
        { x: 625, y: 400, w: 160, h: 18 }
      ],
      enemies: [
        { x: 320, y: 475, minX: 80, maxX: 430, speed: 83, dir: 1 },
        { x: 690, y: 475, minX: 540, maxX: 860, speed: 98, dir: -1 }
      ],
      hazards: [
        { x: 210, y: 470, w: 68, h: 18, minX: 150, maxX: 470, speed: 130, dir: 1 },
        { x: 590, y: 470, w: 68, h: 18, minX: 500, maxX: 850, speed: 165, dir: -1 }
      ],
      exit: { x: 875, y: 442, w: 42, h: 58 }
    }
  ];

  let state = "ready";
  let isPaused = false;
  let countdownInterval = null;
  let levelIndex = 0;
  let score = 0;
  let timeLeft = LEVEL_TIME;
  let lives = 3;
  let invulnerableTime = 0;
  let player;
  let level;
  let lastFrame = 0;
  let freezeCooldown = 0;
  let toast = "";
  let toastUntil = 0;

  function makeLevel(index) {
    const data = levelData[index];

    level = {
      name: data.name,
      platforms: data.platforms.map((platform) => ({ ...platform })),
      enemies: data.enemies.map((enemy, id) => ({
        ...enemy,
        id,
        w: 34,
        h: 38,
        frozen: false,
        freezeTime: 0
      })),
      hazards: data.hazards.map((hazard) => ({ ...hazard })),
      exit: { ...data.exit }
    };

    player = {
      x: 46,
      y: 438,
      w: 28,
      h: 42,
      vx: 0,
      vy: 0,
      grounded: false,
      facing: 1
    };

    freezeCooldown = 0;
    updateHud();
  }

  function updateHud() {
    levelValue.textContent = `${levelIndex + 1} / ${levelData.length}`;
    scoreValue.textContent = String(score).padStart(4, "0");

    timerValue.textContent = String(
      Math.max(0, Math.ceil(timeLeft))
    ).padStart(2, "0");

    const frozen = level
      ? level.enemies.filter((enemy) => enemy.frozen).length
      : 0;

    const total = level
      ? level.enemies.length
      : levelData[0].enemies.length;

    targetsValue.textContent = `${frozen} / ${total}`;

    const progress = total > 0 ? (frozen / total) * 100 : 0;
progressFill.style.width = `${progress}%`;

    livesValue.textContent = "♥ ".repeat(lives).trim();

    timerValue.classList.toggle("time-low", timeLeft <= 15);
  }

    function showOverlay(kind) {
      const messages = {
        ready: {
          icon: "❄",
          eyebrow: "A COOL LITTLE PLATFORMER",
          title: "Freeze Fighter",
          copy: "Freeze every chaser, use them as platforms, and reach the exit before time runs out.",
          button: "Start game"
        },

        level: {
          icon: "✦",
          eyebrow: "LEVEL COMPLETE",
          title: "Nice and icy!",
          copy: `You cleared ${level.name}. The next course is waiting.`,
          button: "Next level"
        },

        won: {
          icon: "🏆",
          eyebrow: "YOU BEAT THE COLD",
          title: "Frost-tastic!",
          copy: `Both levels cleared. Final score: ${String(score).padStart(4, "0")}.`,
          button: "Play again"
        },

        lost: {
          icon: "💨",
          eyebrow: "GAME OVER",
          title: "The cold got you!",
          copy: "Avoid the chasers and hazards, freeze every enemy, and keep an eye on the clock.",
          button: "Try again"
        },
              help: {
        icon: "🎮",
        eyebrow: "HOW TO PLAY",
        title: "Game controls",
      copy: "← / → or A / D: Move | ↑ / W / Space: Jump | E: Freeze nearby enemies. Freeze every chaser and reach the exit!",
        button: "Back to game"
      }
      };

      const message = messages[kind];

      overlayIcon.textContent = message.icon;
      overlayEyebrow.textContent = message.eyebrow;
      overlayTitle.textContent = message.title;
      overlayCopy.textContent = message.copy;

      startButton.innerHTML =
        `${message.button} <span aria-hidden="true">→</span>`;

      overlay.hidden = false;
    }
function startCountdown() {
  let count = 3;

  countdownDisplay.hidden = false;
  countdownDisplay.textContent = count;

  const countdownElements = [
    overlayIcon,
    overlayEyebrow,
    overlayTitle,
    overlayCopy,
    startButton
  ];

  countdownElements.forEach((element) => {
    element.hidden = true;
  });

  overlay.hidden = false;

  countdownInterval = setInterval(() => {
    count--;

    if (count > 0) {
      countdownDisplay.textContent = count;
    } else {
      clearInterval(countdownInterval);
      countdownInterval = null;

      countdownDisplay.hidden = true;
      overlay.hidden = true;

      countdownElements.forEach((element) => {
        element.hidden = false;
      });

      isPaused = false;
      pauseButton.textContent = "Pause";
      audioContext.resume();
      startBackgroundMusic();
    }
  }, 1000);
}
  function startGame() {
    if (
      state === "ready" ||
      state === "lost" ||
      state === "won"
    ) {
      levelIndex = 0;
      score = 0;
      timeLeft = LEVEL_TIME;
      lives = 3;
      invulnerableTime = 0;

      makeLevel(levelIndex);

    } else if (state === "level-complete") {
      levelIndex += 1;
      timeLeft = LEVEL_TIME;

      makeLevel(levelIndex);
    }
isPaused = false;
pauseButton.textContent = "Pause";
    state = "playing";
overlay.hidden = true;

audioContext.resume();
startCountdown();

    hintText.textContent = levelIndex === 1
      ? "Two chasers and moving hazards—freeze both, then make your escape."
      : "Freeze enemies from nearby to turn them into icy platforms.";

    lastFrame = performance.now();

    requestAnimationFrame(gameLoop);
  }

  function finishGame(result) {
    if (state !== "playing") return;
     if (result === "won") {
    playSound(700, 0.2, "triangle");
    playSound(900, 0.2, "triangle");
    playSound(1200, 0.4, "sine");
  }

  stopBackgroundMusic();

    state = result;
    showOverlay(result);
  }

  function overlaps(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function allEnemiesFrozen() {
    return level.enemies.every((enemy) => enemy.frozen);
  }

  function freezeNearestEnemy() {
    if (state !== "playing" || freezeCooldown > 0) return;

    let nearest = null;
    let nearestDistance = 150;

    for (const enemy of level.enemies) {
      if (enemy.frozen) continue;

      const dx =
        (enemy.x + enemy.w / 2) -
        (player.x + player.w / 2);

      const dy =
        (enemy.y + enemy.h / 2) -
        (player.y + player.h / 2);

      const distance = Math.hypot(dx, dy);

      if (distance < nearestDistance) {
        nearest = enemy;
        nearestDistance = distance;
      }
    }

    if (!nearest) {
      toast = "Get closer to a chaser!";
      toastUntil = performance.now() + 1100;
      freezeCooldown = 0.25;
      return;
    }

    nearest.frozen = true;
    nearest.freezeTime = performance.now() / 1000;
    playSound(750, 0.25, "triangle");

    score += 100;
    freezeCooldown = 0.4;

    toast = "FROZEN! Use it as a platform";
    toastUntil = performance.now() + 1300;

    updateHud();
  }

  // THREE-LIFE DAMAGE SYSTEM

  function takeDamage() {
    if (invulnerableTime > 0 || state !== "playing") {
      return;
    }

    lives -= 1;
    invulnerableTime = 1.5;
    playSound(180, 0.3, "sawtooth");

    // Return the player to the starting position.
    player.x = 46;
    player.y = 438;
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;

    updateHud();

    toast = `Ouch! ${lives} lives left`;
    toastUntil = performance.now() + 1100;

    if (lives <= 0) {
      finishGame("lost");
    }
  }

  function update(dt, now) {
    if (state !== "playing" || isPaused || countdownInterval !== null) return;

    timeLeft -= dt;

    if (timeLeft <= 0) {
      timeLeft = 0;
      updateHud();
      finishGame("lost");
      return;
    }

    freezeCooldown = Math.max(0, freezeCooldown - dt);
    invulnerableTime = Math.max(0, invulnerableTime - dt);

    player.vx = 0;

    if (keys.has("ArrowLeft") || keys.has("a")) {
      player.vx = -MOVE_SPEED;
      player.facing = -1;
    }

    if (keys.has("ArrowRight") || keys.has("d")) {
      player.vx = MOVE_SPEED;
      player.facing = 1;
    }

    if (
      (keys.has(" ") || keys.has("ArrowUp") || keys.has("w")) &&
      player.grounded
    ) {
      player.vy = -JUMP_SPEED;
      player.grounded = false;
      playSound(450, 0.12, "sine");
    }

    const previousBottom = player.y + player.h;

    player.x += player.vx * dt;
    player.x = Math.max(0, Math.min(WIDTH - player.w, player.x));

    player.y += player.vy * dt;
    player.vy += GRAVITY * dt;

    player.grounded = false;

    const solidPlatforms = level.platforms.concat(
      level.enemies
        .filter((enemy) => enemy.frozen)
        .map((enemy) => ({
          x: enemy.x - 4,
          y: enemy.y + 9,
          w: enemy.w + 8,
          h: 12
        }))
    );

    if (player.vy >= 0) {
      for (const platform of solidPlatforms) {
        if (
          previousBottom <= platform.y + 5 &&
          player.y + player.h >= platform.y &&
          player.x + player.w > platform.x &&
          player.x < platform.x + platform.w
        ) {
          player.y = platform.y - player.h;
          player.vy = 0;
          player.grounded = true;
        }
      }
    }

    // ENEMY MOVEMENT AND COLLISION

    for (const enemy of level.enemies) {
      if (enemy.frozen) continue;

      enemy.x += enemy.speed * enemy.dir * dt;

      if (
        enemy.x < enemy.minX ||
        enemy.x + enemy.w > enemy.maxX
      ) {
        enemy.dir *= -1;

        enemy.x = Math.max(
          enemy.minX,
          Math.min(enemy.maxX - enemy.w, enemy.x)
        );
      }

      if (overlaps(player, enemy)) {
        takeDamage();

        if (state !== "playing") return;
      }
    }

    // HAZARD MOVEMENT AND COLLISION

    for (const hazard of level.hazards) {
      hazard.x += hazard.speed * hazard.dir * dt;

      if (
        hazard.x < hazard.minX ||
        hazard.x + hazard.w > hazard.maxX
      ) {
        hazard.dir *= -1;

        hazard.x = Math.max(
          hazard.minX,
          Math.min(hazard.maxX - hazard.w, hazard.x)
        );
      }

      if (overlaps(player, hazard)) {
        takeDamage();

        if (state !== "playing") return;
      }
    }

    // FALLING OUT OF THE GAME AREA

    if (player.y > HEIGHT + 60) {
      finishGame("lost");
      return;
    }

    // EXIT AND LEVEL COMPLETION

    if (allEnemiesFrozen() && overlaps(player, level.exit)) {
      if (levelIndex === levelData.length - 1) {
        score += Math.ceil(timeLeft) * 5;

        updateHud();
        finishGame("won");

      } else {
        playSound(900, 0.2, "triangle");
  playSound(1100, 0.3, "sine");
        state = "level-complete";
        showOverlay("level");
      }

      return;
    }

    if (toast && now > toastUntil) {
      toast = "";
    }

    updateHud();
  }

  function drawBackground(now) {
    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);

    gradient.addColorStop(
      0,
      levelIndex === 0 ? "#183858" : "#182b4b"
    );

    gradient.addColorStop(1, "#315579");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = "rgba(187, 225, 255, .12)";

    for (let i = 0; i < 7; i += 1) {
      const x = (i * 181 + 55) % WIDTH;
      const y = 62 + (i % 3) * 44;

      ctx.beginPath();
      ctx.arc(x, y, 16 + (i % 3) * 8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "rgba(11, 28, 52, .26)";

    ctx.beginPath();
    ctx.moveTo(0, 427);

    for (let x = 0; x <= WIDTH; x += 80) {
      ctx.lineTo(
        x,
        336 + Math.sin(x * 0.014 + now * 0.00015) * 27
      );
    }

    ctx.lineTo(WIDTH, HEIGHT);
    ctx.lineTo(0, HEIGHT);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(198, 236, 255, .65)";

    for (let i = 0; i < 28; i += 1) {
      const x = (i * 137 + 41) % WIDTH;

      const y =
        (i * 79 + Math.floor(now / 70) % HEIGHT) % HEIGHT;

      ctx.fillRect(x, y, 2, 2);
    }
  }

  function drawPlatforms() {
    for (const platform of level.platforms) {
      ctx.fillStyle = "#294965";
      ctx.fillRect(
        platform.x,
        platform.y,
        platform.w,
        platform.h
      );

      ctx.fillStyle = "#8ee7f4";
      ctx.fillRect(platform.x, platform.y, platform.w, 5);

      ctx.fillStyle = "rgba(255,255,255,.16)";

      for (
        let x = platform.x + 14;
        x < platform.x + platform.w;
        x += 37
      ) {
        ctx.fillRect(x, platform.y + 10, 13, 2);
      }
    }
  }

  function drawExit() {
    const open = allEnemiesFrozen();

    const { x, y, w, h } = level.exit;

    ctx.fillStyle = open
      ? "rgba(114,231,242,.23)"
      : "rgba(93,117,148,.22)";

    ctx.fillRect(x - 7, y - 5, w + 14, h + 5);

    ctx.fillStyle = open ? "#72e7f2" : "#8392a8";

    ctx.fillRect(x, y, 5, h);
    ctx.fillRect(x + w - 5, y, 5, h);
    ctx.fillRect(x, y, w, 5);

    ctx.fillStyle = open ? "#d9fbff" : "#a8b6c8";

    ctx.font = "700 10px 'DM Mono', monospace";
    ctx.textAlign = "center";

    ctx.fillText(
      open ? "EXIT" : "LOCKED",
      x + w / 2,
      y - 12
    );

    if (open) {
      ctx.fillStyle = "rgba(114,231,242,.15)";
      ctx.fillRect(x + 5, y + 5, w - 10, h - 5);
    }
  }

  function drawEnemy(enemy, now) {
    if (enemy.frozen) {
      const bob = Math.sin(now / 280 + enemy.id) * 2;

      ctx.fillStyle = "rgba(122, 232, 255, .26)";

      ctx.fillRect(
        enemy.x - 7,
        enemy.y + 5 + bob,
        enemy.w + 14,
        enemy.h - 1
      );

      ctx.fillStyle = "#b9f5ff";

      ctx.fillRect(
        enemy.x - 4,
        enemy.y + 10 + bob,
        enemy.w + 8,
        10
      );

      ctx.fillStyle = "#74cfe5";

      ctx.fillRect(
        enemy.x,
        enemy.y + 20 + bob,
        enemy.w,
        15
      );

      ctx.fillStyle = "#f4feff";

      ctx.fillRect(enemy.x + 7, enemy.y + 14 + bob, 5, 5);
      ctx.fillRect(enemy.x + 22, enemy.y + 14 + bob, 5, 5);

      ctx.fillStyle = "#407f9c";

      ctx.fillRect(enemy.x + 9, enemy.y + 16 + bob, 2, 2);
      ctx.fillRect(enemy.x + 24, enemy.y + 16 + bob, 2, 2);

      return;
    }

    const step = Math.sin(now / 80 + enemy.id) * 2;

    ctx.fillStyle = "#ed7787";

    ctx.fillRect(
      enemy.x + 3,
      enemy.y + 7,
      enemy.w - 6,
      enemy.h - 8
    );

    ctx.fillStyle = "#ffb0aa";

    ctx.fillRect(
      enemy.x + 4,
      enemy.y + 2,
      enemy.w - 8,
      14
    );

    ctx.fillStyle = "#fff4e8";

    ctx.fillRect(enemy.x + 8, enemy.y + 8, 6, 6);
    ctx.fillRect(enemy.x + 21, enemy.y + 8, 6, 6);

    ctx.fillStyle = "#4a344d";

    ctx.fillRect(enemy.x + 10, enemy.y + 10, 3, 3);
    ctx.fillRect(enemy.x + 23, enemy.y + 10, 3, 3);

    ctx.fillStyle = "#b74d69";

    ctx.fillRect(enemy.x + 7, enemy.y + 32, 7, 6 + step);
    ctx.fillRect(enemy.x + 21, enemy.y + 32, 7, 6 - step);
  }

  function drawPlayer() {
    const { x, y, w, h, facing } = player;
    if (invulnerableTime > 0 && Math.floor(invulnerableTime * 10) % 2 === 0) {
  ctx.globalAlpha = 0.35;
}

    ctx.fillStyle = "rgba(7, 18, 35, .28)";
    ctx.fillRect(x + 2, y + h - 1, w - 1, 4);

    ctx.fillStyle = "#f4c66d";
    ctx.fillRect(x + 4, y + 14, w - 8, 22);

    ctx.fillStyle = "#f8dfaa";
    ctx.fillRect(x + 5, y + 4, w - 10, 16);

    ctx.fillStyle = "#445c89";
    ctx.fillRect(x + 3, y + 1, w - 6, 8);

    ctx.fillStyle = "#e9f8ff";

    ctx.fillRect(
      x + (facing > 0 ? 17 : 7),
      y + 10,
      4,
      5
    );

    ctx.fillStyle = "#304169";

    ctx.fillRect(x + 4, y + 34, 8, 8);
    ctx.fillRect(x + 17, y + 34, 8, 8);

    ctx.fillStyle = "#94d5e8";

    ctx.fillRect(
      x + (facing > 0 ? 22 : 0),
      y + 20,
      7,
      5
    );
    ctx.globalAlpha = 1;
  }

  function drawHazards() {
    for (const hazard of level.hazards) {
      ctx.fillStyle = "#ffcd71";

      for (
        let x = hazard.x;
        x < hazard.x + hazard.w;
        x += 16
      ) {
        ctx.beginPath();

        ctx.moveTo(x, hazard.y + hazard.h);
        ctx.lineTo(x + 8, hazard.y);
        ctx.lineTo(x + 16, hazard.y + hazard.h);

        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = "#ff7d76";

      ctx.fillRect(
        hazard.x,
        hazard.y + hazard.h - 4,
        hazard.w,
        4
      );
    }
  }

  function draw(now) {
    drawBackground(now);
    drawExit();
    drawPlatforms();
    drawHazards();

    for (const enemy of level.enemies) {
      drawEnemy(enemy, now);
    }

    drawPlayer();

    ctx.textAlign = "left";
    ctx.font = "500 12px 'DM Mono', monospace";
    ctx.fillStyle = "rgba(236, 247, 255, .78)";

    ctx.fillText(level.name, 20, 28);

    if (toast && now < toastUntil) {
      ctx.textAlign = "center";
      ctx.font = "700 12px 'DM Mono', monospace";
      ctx.fillStyle = "#d9fbff";

      ctx.fillText(toast, WIDTH / 2, 58);
    }
  }

  function gameLoop(now) {
    if (state !== "playing") {
      draw(now);
      return;
    }

    const dt = Math.min((now - lastFrame) / 1000, 0.033);

    lastFrame = now;

    update(dt, now);
    draw(now);

    if (state === "playing") {
      requestAnimationFrame(gameLoop);
    }
  }

  // BUTTON AND KEYBOARD CONTROLS
// BUTTON AND KEYBOARD CONTROLS

startButton.addEventListener("click", () => {
  if (state === "playing" && isPaused) {
    isPaused = false;
    pauseButton.textContent = "Pause";
    overlay.hidden = true;
    return;
  }

  startGame();
});

helpButton.addEventListener("click", () => {
  if (state !== "playing") return;

  isPaused = true;
  pauseButton.textContent = "Resume";

  showOverlay("help");
});

soundButton.addEventListener("click", () => {
  soundEnabled = !soundEnabled;

  soundButton.textContent = soundEnabled
    ? "Sound: ON"
    : "Sound: OFF";
});

pauseButton.addEventListener("click", () => {
  if (state !== "playing") return;

  isPaused = !isPaused;
  pauseButton.textContent = isPaused ? "Resume" : "Pause";

  if (isPaused) {
    keys.clear();
  }
});

restartButton.addEventListener("click", () => {
  if (state === "ready") return;

  state = "ready";
  stopBackgroundMusic();
  startGame();
});
 
    window.addEventListener("keydown", (event) => {
      const key = event.key.length === 1
        ? event.key.toLowerCase()
        : event.key;

      if (
        ["ArrowLeft", "ArrowRight", "ArrowUp", " "].includes(key)
      ) {
        event.preventDefault();
      }

      keys.add(key);

      if (key === "e") {
        freezeNearestEnemy();
      }
    });

  window.addEventListener("keyup", (event) => {
    const key = event.key.length === 1
      ? event.key.toLowerCase()
      : event.key;

    keys.delete(key);
  });

  window.addEventListener("blur", () => keys.clear());

  // INITIALIZE GAME

  makeLevel(0);
  showOverlay("ready");
  draw(performance.now());
  })();


