const BRAKING = 6.5;
const FASTEST_REACTION = 0.1;
const LONGEST_WAIT = 3;
const VIEW_WIDTH = 32;
const CAR_LENGTH = 4.2;
const TRACK_CAR_FRONT = 14;

let activeDrive = null;

function toMetresPerSecond(kmh) {
  return kmh / 3.6;
}

function brakingDistance(speed) {
  return speed ** 2 / (2 * BRAKING);
}

function stoppingDistance(speed, reaction) {
  return speed * reaction + brakingDistance(speed);
}

function distanceAfter(time, speed, reaction) {
  if (reaction === null || time <= reaction) return speed * time;
  const brakingTime = Math.min(time - reaction, speed / BRAKING);
  return speed * reaction + speed * brakingTime - (BRAKING * brakingTime ** 2) / 2;
}

function speedAtObstacle(distance, speed, reaction) {
  const brakingRoom = distance - speed * reaction;
  if (brakingRoom <= 0) return speed;
  return Math.sqrt(Math.max(0, speed ** 2 - 2 * BRAKING * brakingRoom));
}

function randomDelay() {
  return 1.5 + Math.random() * 3;
}

function makeDrive({ canvas, pedal, message, getSpeed, getDelay = randomDelay, obstacle = Infinity, early, canStart, onStart, onFinish, draw }) {
  const pen = canvas.getContext("2d");
  const run = {
    state: "ready",
    speed: 0,
    startedAt: 0,
    delay: 0,
    signalAt: null,
    reaction: null,
    scrolled: 0,
    travelled: 0,
    finishedAt: 0,
  };

  function isMoving() {
    return run.state === "driving" || run.state === "signal";
  }

  function reset() {
    Object.assign(run, { state: "ready", signalAt: null, reaction: null, scrolled: 0, travelled: 0 });
    pedal.textContent = "Start driving";
    pedal.classList.remove("brake");
    redraw();
  }

  function start(now) {
    reset();
    Object.assign(run, {
      state: "driving",
      speed: toMetresPerSecond(getSpeed()),
      startedAt: now,
      delay: getDelay(),
    });
    activeDrive = drive;
    pedal.textContent = "BRAKE";
    pedal.classList.add("brake");
    message.textContent = "Watch the road...";
    onStart();
    requestAnimationFrame(update);
  }

  function finish(outcome, text) {
    run.state = "finished";
    run.finishedAt = performance.now();
    pedal.textContent = "Drive again";
    pedal.classList.remove("brake");
    if (text) message.textContent = text;
    onFinish(outcome, run);
  }

  function press(now) {
    if (run.state === "ready" || run.state === "finished") {
      if (run.state === "finished" && now - run.finishedAt < 600) return;
      if (canStart()) start(now);
    } else if (run.state === "driving") {
      finish("early", "Too early! " + early);
    } else if (run.reaction === null) {
      const time = (now - run.signalAt) / 1000;
      if (time < FASTEST_REACTION) {
        finish("early", "Too early! That was a guess. " + early);
        return;
      }
      run.reaction = time;
      pedal.textContent = "Braking...";
    }
  }

  function update(now) {
    if (run.state === "driving") {
      const time = Math.max(0, now - run.startedAt) / 1000;
      run.scrolled = run.speed * time;
      if (time >= run.delay) {
        run.state = "signal";
        run.signalAt = now;
      }
    } else if (run.state === "signal") {
      const time = (now - run.signalAt) / 1000;
      run.travelled = distanceAfter(time, run.speed, run.reaction);
      if (run.travelled >= obstacle) {
        run.travelled = obstacle;
        finish("crashed");
      } else if (run.reaction === null && time > LONGEST_WAIT) {
        finish("missed");
      } else if (run.reaction !== null && time >= run.reaction + run.speed / BRAKING) {
        run.travelled = stoppingDistance(run.speed, run.reaction);
        finish("stopped");
      }
    }
    redraw(now);
    if (isMoving()) requestAnimationFrame(update);
  }

  function redraw(now = performance.now()) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    draw(pen, { width, height, metre: width / VIEW_WIDTH, roadTop: height * 0.6, ground: height * 0.76 }, run, now);
  }

  function resize() {
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(canvas.clientWidth * scale);
    canvas.height = Math.round(canvas.clientHeight * scale);
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    redraw();
  }

  for (const target of [canvas, pedal]) {
    target.addEventListener("pointerdown", (event) => {
      if (event.button === 0) press(event.timeStamp);
    });
  }

  pedal.addEventListener("click", (event) => {
    if (event.detail === 0) press(event.timeStamp);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && isMoving()) {
      finish("paused", "Paused because you left the page. Try again when you're ready.");
    }
  });

  window.addEventListener("resize", resize);

  const drive = { run, isMoving, press, redraw, reset };
  resize();
  return drive;
}

document.addEventListener("keydown", (event) => {
  if (event.code !== "Space" || !activeDrive || !activeDrive.isMoving()) return;
  event.preventDefault();
  if (!event.repeat) activeDrive.press(event.timeStamp);
});

document.addEventListener("keyup", (event) => {
  if (event.code === "Space" && activeDrive && performance.now() - activeDrive.run.finishedAt < 600) event.preventDefault();
});

function drawTree(pen, x, ground, metre) {
  pen.fillStyle = "#7f5539";
  pen.fillRect(x - metre * 0.2, ground - metre * 2.5, metre * 0.4, metre * 2.5);
  pen.fillStyle = "#2b8a3e";
  pen.beginPath();
  pen.arc(x, ground - metre * 3.6, metre * 1.7, 0, Math.PI * 2);
  pen.fill();
}

function drawRoad(pen, { width, height, metre, roadTop }, scrolled, showLines = true) {
  pen.fillStyle = "#a5d8ff";
  pen.fillRect(0, 0, width, roadTop);
  pen.fillStyle = "#8ce99a";
  pen.fillRect(0, roadTop - height * 0.08, width, height * 0.08);
  for (let i = 0; i < 4; i++) {
    const x = ((i * 11 - scrolled) % 44 + 44) % 44 - 4;
    drawTree(pen, x * metre, roadTop - height * 0.03, metre);
  }

  pen.fillStyle = "#495057";
  pen.fillRect(0, roadTop, width, height - roadTop);
  if (!showLines) return;
  pen.fillStyle = "#fff";
  for (let x = -(scrolled % 4); x < VIEW_WIDTH; x += 4) {
    pen.fillRect(x * metre, height * 0.93, metre * 2, 4);
  }
}

function drawCar(pen, front, { ground, metre }, braking) {
  const back = front - CAR_LENGTH * metre;
  pen.fillStyle = "#1d2327";
  pen.beginPath();
  pen.moveTo(back + metre * 0.5, ground - metre * 1);
  pen.lineTo(back + metre * 1.1, ground - metre * 1.75);
  pen.lineTo(back + metre * 2.5, ground - metre * 1.75);
  pen.lineTo(back + metre * 3.3, ground - metre * 1);
  pen.fill();
  pen.fillStyle = "#e03131";
  pen.beginPath();
  pen.roundRect(back, ground - metre * 1.1, CAR_LENGTH * metre, metre * 0.8, metre * 0.25);
  pen.fill();
  if (braking) {
    pen.fillStyle = "#ffe066";
    pen.fillRect(back, ground - metre * 0.95, metre * 0.25, metre * 0.3);
  }
  for (const wheel of [0.9, 3.3]) {
    pen.fillStyle = "#1d2327";
    pen.beginPath();
    pen.arc(back + metre * wheel, ground - metre * 0.36, metre * 0.36, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = "#ced4da";
    pen.beginPath();
    pen.arc(back + metre * wheel, ground - metre * 0.36, metre * 0.16, 0, Math.PI * 2);
    pen.fill();
  }
}

function drawTrail(pen, start, { ground, metre }, run) {
  const reacted = run.reaction === null ? run.travelled : Math.min(run.travelled, run.speed * run.reaction);
  pen.fillStyle = "#f76707";
  pen.fillRect(start, ground + 6, reacted * metre, 12);
  pen.fillStyle = "#1c7ed6";
  pen.fillRect(start + reacted * metre, ground + 6, (run.travelled - reacted) * metre, 12);
}

function drawLight(pen, { width, height }, run) {
  const size = height * 0.075;
  const x = width / 2;
  const red = run.signalAt !== null;
  pen.fillStyle = "#1d2327";
  pen.beginPath();
  pen.roundRect(x - size * 1.5, 8, size * 3, size * 5, size * 0.6);
  pen.fill();
  pen.fillStyle = red ? "#ff3b30" : "#5c2b2b";
  pen.beginPath();
  pen.arc(x, 8 + size * 1.4, size, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = red || run.state === "ready" ? "#23432b" : "#40c057";
  pen.beginPath();
  pen.arc(x, 8 + size * 3.6, size, 0, Math.PI * 2);
  pen.fill();
}

function drawMetres(pen, { width, metre, ground }, start) {
  pen.fillStyle = "#fff";
  pen.font = "700 13px system-ui, sans-serif";
  pen.textAlign = "center";
  for (let distance = 0; distance <= 200; distance += 10) {
    const x = start + distance * metre;
    if (x < -20 || x > width + 20) continue;
    pen.fillRect(x - 1, ground, 2, 18);
    pen.fillText(distance + " m", x, ground + 32);
  }
}

function drawLightTrack(pen, view, run) {
  const start = (TRACK_CAR_FRONT - run.travelled) * view.metre;
  drawRoad(pen, view, run.scrolled + run.travelled, run.signalAt === null);
  if (run.signalAt !== null) {
    drawMetres(pen, view, start);
    drawTrail(pen, start, view, run);
  }
  drawLight(pen, view, run);
  drawCar(pen, TRACK_CAR_FRONT * view.metre, view, run.reaction !== null);
  return start;
}

function showBars(row, drive, longest) {
  row.querySelector(".reactBar").style.width = (drive.reacting / longest) * 100 + "%";
  row.querySelector(".brakeBar").style.width = ((drive.total - drive.reacting) / longest) * 100 + "%";
}
