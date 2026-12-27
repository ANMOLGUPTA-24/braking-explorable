const BALL_DISTANCE = 24;
const BALL_CAR_FRONT = 6;

const ballMessage = document.getElementById("message");
const ballResult = document.getElementById("result");

function drawBall(pen, { metre, roadTop, ground }, run, now) {
  const rolled = run.state === "finished" ? 1 : Math.min(1, (now - run.signalAt) / 400);
  const size = Math.max(6, metre * 0.5);
  const x = (BALL_CAR_FRONT + BALL_DISTANCE) * metre + size;
  const y = roadTop + (ground - roadTop) * rolled - size;
  pen.fillStyle = "#7048e8";
  pen.strokeStyle = "#fff";
  pen.lineWidth = 2;
  pen.beginPath();
  pen.arc(x, y, size, 0, Math.PI * 2);
  pen.fill();
  pen.stroke();
}

function showBallResult(run) {
  const reactDistance = Math.min(run.speed * run.reaction, run.travelled);
  document.getElementById("reactDistance").textContent = reactDistance.toFixed(1) + " m";
  document.getElementById("brakeDistance").textContent = (run.travelled - reactDistance).toFixed(1) + " m";
  document.getElementById("reactTime").textContent = run.reaction.toFixed(2) + " s";
  ballResult.hidden = false;
}

const ballDrive = makeDrive({
  canvas: document.getElementById("road"),
  pedal: document.getElementById("pedal"),
  message: ballMessage,
  obstacle: BALL_DISTANCE,
  early: "Wait until you see the ball.",
  getSpeed: () => 50,
  canStart: () => true,
  onStart() {
    ballResult.hidden = true;
  },
  onFinish(outcome, run) {
    if (outcome === "stopped") {
      ballMessage.textContent = `You stopped ${(BALL_DISTANCE - run.travelled).toFixed(1)} m before the ball.`;
      showBallResult(run);
    } else if (outcome === "crashed" && run.reaction === null) {
      ballMessage.textContent = "You hit the ball without braking.";
    } else if (outcome === "crashed") {
      const speed = Math.max(1, Math.round(speedAtObstacle(BALL_DISTANCE, run.speed, run.reaction) * 3.6));
      ballMessage.textContent = `Too late. You hit the ball at ${speed} km/h.`;
      showBallResult(run);
    }
  },
  draw(pen, view, run, now) {
    drawRoad(pen, view, run.scrolled);
    if (run.signalAt !== null) {
      drawTrail(pen, BALL_CAR_FRONT * view.metre, view, run);
      drawBall(pen, view, run, now);
    }
    drawCar(pen, (BALL_CAR_FRONT + run.travelled) * view.metre, view, run.reaction !== null);
  },
});
