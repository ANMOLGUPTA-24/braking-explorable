const SPEEDS = [30, 60, 90];
const TRACK_CAR_FRONT = 14;
const CHART_LENGTH = 100;

const speedPedal = document.getElementById("speedPedal");
const speedMessage = document.getElementById("speedMessage");
const guessSlider = document.getElementById("guess");
const speedInputs = [...document.querySelectorAll("input[name=speed]")];
const drives = {};
let speedChosen = SPEEDS[0];
let nextSpeed = null;

function showGuess() {
  document.getElementById("guessValue").textContent = guessSlider.value + " m";
}

function chooseSpeed(speed) {
  speedChosen = speed;
  nextSpeed = null;
  speedInputs.forEach((input) => {
    input.checked = Number(input.value) === speed;
  });
  speedMessage.textContent = `Set your guess for ${speed} km/h, then start driving.`;
  speedDrive.reset();
}

function lockChoices(locked) {
  guessSlider.disabled = locked;
  speedInputs.forEach((input) => {
    input.disabled = locked;
  });
}

function describeGuess(difference) {
  if (difference === 0) return "That is exactly where you put your flag!";
  if (difference > 0) return `It went ${difference} m past your flag.`;
  return `It stopped ${-difference} m before your flag.`;
}

function showDrives() {
  const longest = Math.max(CHART_LENGTH, ...Object.values(drives).map((drive) => drive.total));
  for (const speed of SPEEDS) {
    const drive = drives[speed];
    if (!drive) continue;
    const row = document.getElementById("drive" + speed);
    row.querySelector(".reactBar").style.width = (drive.reacting / longest) * 100 + "%";
    row.querySelector(".brakeBar").style.width = ((drive.total - drive.reacting) / longest) * 100 + "%";
    const flag = row.querySelector(".flag");
    flag.style.left = (drive.guess / longest) * 100 + "%";
    flag.hidden = false;
    row.querySelector(".total").textContent = `${Math.round(drive.total)} m (your guess: ${drive.guess} m)`;
  }

  if (SPEEDS.every((speed) => drives[speed])) {
    const times = drives[90].total / drives[30].total;
    document.getElementById("speedSummary").textContent =
      `90 km/h is only 3 times faster than 30 km/h. But your car needed ${times.toFixed(1)} times the distance to stop.`;
  }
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

function drawFlag(pen, x, { metre, ground }) {
  const height = metre * 4;
  pen.fillStyle = "#1d2327";
  pen.fillRect(x - 1.5, ground - height, 3, height);
  pen.fillStyle = "#ffd43b";
  pen.strokeStyle = "#1d2327";
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(x, ground - height);
  pen.lineTo(x + metre * 2, ground - height + metre * 0.7);
  pen.lineTo(x, ground - height + metre * 1.4);
  pen.closePath();
  pen.fill();
  pen.stroke();
}

const speedDrive = makeDrive({
  canvas: document.getElementById("track"),
  pedal: speedPedal,
  message: speedMessage,
  early: "Wait for the red light.",
  getSpeed: () => speedChosen,
  canStart() {
    if (nextSpeed === null) return true;
    chooseSpeed(nextSpeed);
    return false;
  },
  onStart() {
    speedMessage.textContent = "Wait for the red light...";
    lockChoices(true);
  },
  onFinish(outcome, run) {
    lockChoices(false);
    if (outcome === "missed") {
      speedMessage.textContent = "You didn't brake! Try again and brake at the red light.";
    }
    if (outcome !== "stopped") return;

    const guess = Number(guessSlider.value);
    drives[speedChosen] = { guess, total: run.travelled, reacting: run.speed * run.reaction };
    const total = Math.round(run.travelled);
    speedMessage.textContent = `The car needed ${total} m to stop. ${describeGuess(total - guess)}`;
    showDrives();
    nextSpeed = SPEEDS.find((speed) => !drives[speed]) ?? null;
    if (nextSpeed !== null) speedPedal.textContent = `Next: ${nextSpeed} km/h`;
  },
  draw(pen, view, run) {
    drawRoad(pen, view, run.scrolled + run.travelled, run.signalAt === null);
    if (run.signalAt !== null) {
      const start = (TRACK_CAR_FRONT - run.travelled) * view.metre;
      drawMetres(pen, view, start);
      drawTrail(pen, start, view, run);
      drawFlag(pen, start + Number(guessSlider.value) * view.metre, view);
    }
    drawLight(pen, view, run);
    drawCar(pen, TRACK_CAR_FRONT * view.metre, view, run.reaction !== null);
  },
});

guessSlider.addEventListener("input", () => {
  showGuess();
  if (speedDrive.run.state === "finished") chooseSpeed(nextSpeed ?? speedChosen);
});

speedInputs.forEach((input) => {
  input.addEventListener("change", () => chooseSpeed(Number(input.value)));
});

showGuess();
lockChoices(false);
chooseSpeed(SPEEDS[0]);
