const TEXTING_SPEED = 50;
const TEXTS = [
  { question: "Quick! What is 7 + 5?", replies: ["11", "12", "13"], answer: "12" },
  { question: "Which day comes after Tuesday?", replies: ["Monday", "Friday", "Wednesday"], answer: "Wednesday" },
  { question: "Which one can you eat?", replies: ["Mango", "Chair", "Shoe"], answer: "Mango" },
  { question: "How many legs do 2 dogs have?", replies: ["4", "6", "8"], answer: "8" },
  { question: "Which one is the biggest?", replies: ["Ant", "Elephant", "Cat"], answer: "Elephant" },
  { question: "What is 20 - 6?", replies: ["14", "16", "12"], answer: "14" },
  { question: "Which month comes after June?", replies: ["May", "August", "July"], answer: "July" },
  { question: "Which one is a colour?", replies: ["Table", "Green", "Tiger"], answer: "Green" },
];

const textPedal = document.getElementById("textPedal");
const textMessage = document.getElementById("textMessage");
const phone = document.getElementById("phone");
const phoneText = document.getElementById("phoneText");
const replyButtons = [...document.querySelectorAll(".reply")];
const textDrives = {};
let phoneOn = false;
let switchPhone = false;
let textQueue = [];
let currentText = null;
let textsBeforeRed = 0;
let nextTextTimer = null;

function preparePhone(on) {
  phoneOn = on;
  switchPhone = false;
  phone.classList.toggle("on", on);
  phoneText.textContent = on ? "Your friend will text you soon..." : "Phone off";
  hideReplies();
  textMessage.textContent = on
    ? "Now with your phone. Answer every text, and brake when the light turns red."
    : "First, drive without your phone. Brake when the light turns red.";
}

function hideReplies() {
  currentText = null;
  replyButtons.forEach((button) => {
    button.disabled = true;
    button.textContent = "";
  });
}

function showNextText() {
  if (!textDrive.isMoving() || textDrive.run.reaction !== null) return;
  if (textQueue.length === 0) textQueue = shuffleTexts();
  currentText = textQueue.pop();
  phoneText.textContent = currentText.question;
  replyButtons.forEach((button, i) => {
    button.disabled = false;
    button.textContent = currentText.replies[i];
  });

  textsBeforeRed--;
  if (textsBeforeRed === 0) {
    const drivingTime = (performance.now() - textDrive.run.startedAt) / 1000;
    textDrive.run.delay = drivingTime + 0.3 + Math.random() * 0.7;
  }
}

function shuffleTexts() {
  const texts = [...TEXTS];
  for (let i = texts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [texts[i], texts[j]] = [texts[j], texts[i]];
  }
  return texts;
}

function reply(answer) {
  if (!currentText) return;
  if (answer !== currentText.answer) {
    phoneText.textContent = `Not ${answer}! ${currentText.question}`;
    return;
  }
  phoneText.textContent = "Sent!";
  hideReplies();
  nextTextTimer = setTimeout(showNextText, 400);
}

function showTextDrives() {
  const { off, on } = textDrives;
  const longest = Math.max(50, ...Object.values(textDrives).map((drive) => drive.total));
  for (const [name, drive] of Object.entries(textDrives)) {
    const row = document.getElementById(name === "on" ? "drivePhone" : "driveNoPhone");
    showBars(row, drive, longest);
    row.querySelector(".total").textContent = `${drive.reaction.toFixed(2)} s, ${Math.round(drive.total)} m`;
  }
  if (!off || !on) return;

  const later = on.reaction.toFixed(2) - off.reaction.toFixed(2);
  const farther = Math.round(on.total) - Math.round(off.total);
  document.getElementById("textSummary").textContent = later > 0.05
    ? `With the phone, you braked ${later.toFixed(2)} seconds later. The car went ${farther} m farther.`
    : "The phone didn't slow you down this time. Try both drives again and see if you were lucky.";
  document.getElementById("realDrivers").hidden = false;
}

const textDrive = makeDrive({
  canvas: document.getElementById("textRoad"),
  pedal: textPedal,
  message: textMessage,
  early: "Wait for the red light.",
  getSpeed: () => TEXTING_SPEED,
  getDelay: () => (phoneOn ? Infinity : randomDelay()),
  canStart() {
    if (!switchPhone) return true;
    preparePhone(!phoneOn);
    textDrive.reset();
    return false;
  },
  onStart() {
    clearTimeout(nextTextTimer);
    hideReplies();
    if (!phoneOn) {
      textMessage.textContent = "Wait for the red light...";
      return;
    }
    textMessage.textContent = "Answer every text, and watch for the red light.";
    phoneText.textContent = "Your friend is typing...";
    textsBeforeRed = 2 + Math.floor(Math.random() * 3);
    nextTextTimer = setTimeout(showNextText, 1000);
  },
  onFinish(outcome, run) {
    clearTimeout(nextTextTimer);
    hideReplies();
    if (phoneOn) phoneText.textContent = "Your friend is waiting...";
    if (outcome === "missed") {
      textMessage.textContent = `You missed the red light! The car went ${Math.round(run.travelled)} m and you never braked. Try again.`;
    }
    if (outcome !== "stopped") return;

    textDrives[phoneOn ? "on" : "off"] = {
      reaction: run.reaction,
      reacting: run.speed * run.reaction,
      total: run.travelled,
    };
    textMessage.textContent = `You braked after ${run.reaction.toFixed(2)} seconds. The car needed ${Math.round(run.travelled)} m to stop.`;
    showTextDrives();
    switchPhone = true;
    textPedal.textContent = phoneOn ? "Try both again" : "Now with your phone";
  },
  draw(pen, view, run) {
    drawLightTrack(pen, view, run);
  },
});

replyButtons.forEach((button) => {
  button.addEventListener("click", () => reply(button.textContent));
});

preparePhone(false);
