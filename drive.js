const SPEED = 50 / 3.6;
const BRAKING = 6.5;
const BALL_DISTANCE = 24;
const FASTEST_REACTION = 0.1;

const VIEW_WIDTH = 32;
const CAR_LENGTH = 4.2;
const CAR_FRONT = 6;

const canvas = document.getElementById("road");
const pen = canvas.getContext("2d");
const pedal = document.getElementById("pedal");
const message = document.getElementById("message");
const result = document.getElementById("result");

let state = "ready";
let startedAt = 0;
let ballAt = 0;
let ballDelay = 0;
let reaction = null;
let finishedAt = 0;
let scrolled = 0;
let travelled = 0;

function distanceAfter(time, reactionTime) {
  if (reactionTime === null || time <= reactionTime) return SPEED * time;
  const brakingTime = Math.min(time - reactionTime, SPEED / BRAKING);
  return SPEED * reactionTime + SPEED * brakingTime - (BRAKING * brakingTime ** 2) / 2;
}

function stoppingDistance(reactionTime) {
  return SPEED * reactionTime + SPEED ** 2 / (2 * BRAKING);
}

function speedAtBall(reactionTime) {
  const brakingRoom = BALL_DISTANCE - SPEED * reactionTime;
  if (brakingRoom <= 0) return SPEED;
  return Math.sqrt(Math.max(0, SPEED ** 2 - 2 * BRAKING * brakingRoom));
}

function startDriving(now) {
  state = "driving";
  startedAt = now;
  ballDelay = 1.5 + Math.random() * 3;
  reaction = null;
  scrolled = 0;
  travelled = 0;
  result.hidden = true;
  pedal.textContent = "BRAKE";
  pedal.classList.add("brake");
  message.textContent = "Watch the road...";
  requestAnimationFrame(update);
}

function finish(text) {
  state = "finished";
  finishedAt = performance.now();
  pedal.textContent = "Drive again";
  pedal.classList.remove("brake");
  message.textContent = text;
}

function showResult() {
  const reactDistance = Math.min(SPEED * reaction, BALL_DISTANCE);
  document.getElementById("reactDistance").textContent = reactDistance.toFixed(1) + " m";
  document.getElementById("brakeDistance").textContent = (travelled - reactDistance).toFixed(1) + " m";
  document.getElementById("reactTime").textContent = reaction.toFixed(2) + " s";
  result.hidden = false;
}

function stopCar() {
  travelled = stoppingDistance(reaction);
  const gap = BALL_DISTANCE - travelled;
  finish(`You stopped ${gap.toFixed(1)} m before the ball.`);
  showResult();
}

function hitBall() {
  travelled = BALL_DISTANCE;
  if (reaction === null) {
    finish("You hit the ball without braking.");
    return;
  }
  const speed = Math.max(1, Math.round(speedAtBall(reaction) * 3.6));
  finish(`Too late. You hit the ball at ${speed} km/h.`);
  showResult();
}

function press(now) {
  if (state === "ready" || state === "finished") {
    if (state === "finished" && now - finishedAt < 600) return;
    startDriving(now);
  } else if (state === "driving") {
    finish("Too early! Wait until you see the ball.");
  } else if (state === "ball" && reaction === null) {
    const time = (now - ballAt) / 1000;
    if (time < FASTEST_REACTION) {
      finish("Too early! That was a guess. Wait until you see the ball.");
      return;
    }
    reaction = time;
    pedal.textContent = "Braking...";
  }
}

function update(now) {
  if (state === "driving") {
    const time = Math.max(0, now - startedAt) / 1000;
    scrolled = SPEED * time;
    if (time >= ballDelay) {
      state = "ball";
      ballAt = now;
    }
  } else if (state === "ball") {
    const time = (now - ballAt) / 1000;
    travelled = distanceAfter(time, reaction);
    if (travelled >= BALL_DISTANCE) {
      hitBall();
    } else if (reaction !== null && time >= reaction + SPEED / BRAKING) {
      stopCar();
    }
  }
  draw(now);
  if (state === "driving" || state === "ball") requestAnimationFrame(update);
}

function drawTree(x, ground, metre) {
  pen.fillStyle = "#7f5539";
  pen.fillRect(x - metre * 0.2, ground - metre * 2.5, metre * 0.4, metre * 2.5);
  pen.fillStyle = "#2b8a3e";
  pen.beginPath();
  pen.arc(x, ground - metre * 3.6, metre * 1.7, 0, Math.PI * 2);
  pen.fill();
}

function drawCar(front, ground, metre) {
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
  if (reaction !== null) {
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

function drawBall(now, roadTop, ground, metre) {
  const rolled = state === "finished" ? 1 : Math.min(1, (now - ballAt) / 400);
  const size = Math.max(6, metre * 0.5);
  const x = (CAR_FRONT + BALL_DISTANCE) * metre + size;
  const y = roadTop + (ground - roadTop) * rolled - size;
  pen.fillStyle = "#7048e8";
  pen.strokeStyle = "#fff";
  pen.lineWidth = 2;
  pen.beginPath();
  pen.arc(x, y, size, 0, Math.PI * 2);
  pen.fill();
  pen.stroke();
}

function drawTrail(top, metre) {
  const reacted = reaction === null ? travelled : Math.min(travelled, SPEED * reaction);
  pen.fillStyle = "#f76707";
  pen.fillRect(CAR_FRONT * metre, top, reacted * metre, 12);
  pen.fillStyle = "#1c7ed6";
  pen.fillRect((CAR_FRONT + reacted) * metre, top, (travelled - reacted) * metre, 12);
}

function draw(now) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const metre = width / VIEW_WIDTH;
  const roadTop = height * 0.6;
  const ground = height * 0.76;

  pen.fillStyle = "#a5d8ff";
  pen.fillRect(0, 0, width, roadTop);
  pen.fillStyle = "#8ce99a";
  pen.fillRect(0, roadTop - height * 0.08, width, height * 0.08);
  for (let i = 0; i < 4; i++) {
    const spacing = 11;
    const x = ((i * spacing - scrolled) % (4 * spacing) + 4 * spacing) % (4 * spacing) - 4;
    drawTree(x * metre, roadTop - height * 0.03, metre);
  }

  pen.fillStyle = "#495057";
  pen.fillRect(0, roadTop, width, height - roadTop);
  pen.fillStyle = "#fff";
  for (let x = -(scrolled % 4); x < VIEW_WIDTH; x += 4) {
    pen.fillRect(x * metre, height * 0.93, metre * 2, 4);
  }

  const ballVisible = ballAt > startedAt;
  if (ballVisible) {
    drawTrail(ground + 6, metre);
    drawBall(now, roadTop, ground, metre);
  }
  drawCar((CAR_FRONT + travelled) * metre, ground, metre);
}

function resize() {
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(canvas.clientWidth * scale);
  canvas.height = Math.round(canvas.clientHeight * scale);
  pen.setTransform(scale, 0, 0, scale, 0, 0);
  draw(performance.now());
}

for (const target of [canvas, pedal]) {
  target.addEventListener("pointerdown", (event) => {
    if (event.button === 0) press(event.timeStamp);
  });
}

pedal.addEventListener("click", (event) => {
  if (event.detail === 0) press(event.timeStamp);
});

document.addEventListener("keydown", (event) => {
  if (event.code !== "Space") return;
  event.preventDefault();
  if (!event.repeat) press(event.timeStamp);
});

document.addEventListener("keyup", (event) => {
  if (event.code === "Space") event.preventDefault();
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && (state === "driving" || state === "ball")) {
    finish("Paused because you left the page. Try again when you're ready.");
  }
});

window.addEventListener("resize", resize);
resize();
