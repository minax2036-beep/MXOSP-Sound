const playButton = document.getElementById("playButton");
const stopButton = document.getElementById("stopButton");
const recordButton = document.getElementById("recordButton");
const playhead = document.getElementById("playhead");
const timeDisplay = document.getElementById("timeDisplay");
const tempoInput = document.getElementById("tempoInput");
const saveButton = document.getElementById("saveButton");
const saveStatus = document.getElementById("saveStatus");

let playing = false;
let recording = false;
let elapsedSeconds = 0;
let animationFrame = null;
let lastFrame = 0;

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const frames = Math.floor((totalSeconds % 1) * 24);
  return [minutes, seconds, frames].map(value => String(value).padStart(2, "0")).join(":");
}

function renderTransport() {
  timeDisplay.textContent = formatTime(elapsedSeconds);
  const progress = (elapsedSeconds % 16) / 16;
  playhead.style.left = `calc(112px + (100% - 112px) * ${progress})`;
}

function tick(timestamp) {
  if (!playing) return;
  if (lastFrame) elapsedSeconds += Math.min((timestamp - lastFrame) / 1000, 0.1);
  lastFrame = timestamp;
  renderTransport();
  animationFrame = requestAnimationFrame(tick);
}

function startPlayback() {
  if (playing) return;
  playing = true;
  lastFrame = 0;
  playButton.classList.add("is-playing");
  playButton.textContent = "Ⅱ";
  animationFrame = requestAnimationFrame(tick);
}

function stopPlayback() {
  playing = false;
  recording = false;
  cancelAnimationFrame(animationFrame);
  elapsedSeconds = 0;
  playButton.classList.remove("is-playing");
  playButton.textContent = "▶";
  recordButton.classList.remove("is-recording");
  renderTransport();
}

playButton.addEventListener("click", () => playing ? (playing = false, cancelAnimationFrame(animationFrame), playButton.textContent = "▶", playButton.classList.remove("is-playing")) : startPlayback());
stopButton.addEventListener("click", stopPlayback);
recordButton.addEventListener("click", () => {
  recording = !recording;
  recordButton.classList.toggle("is-recording", recording);
  if (recording && !playing) startPlayback();
});
tempoInput.addEventListener("change", () => {
  const value = Math.max(30, Math.min(300, Number(tempoInput.value) || 120));
  tempoInput.value = String(value);
  saveStatus.textContent = "変更あり";
});

saveButton.addEventListener("click", () => {
  const project = {
    name: "Untitled",
    tempo: Number(tempoInput.value),
    timeSignature: document.getElementById("timeSignature").value,
    savedAt: new Date().toISOString()
  };
  try {
    localStorage.setItem("mxosp-sound-project", JSON.stringify(project));
    saveStatus.textContent = "保存済み";
  } catch (error) {
    saveStatus.textContent = "保存できません";
  }
});

document.querySelectorAll(".browser-category").forEach(category => {
  category.addEventListener("click", () => {
    document.querySelector(".browser-category.active")?.classList.remove("active");
    category.classList.add("active");
  });
});

document.querySelectorAll(".tool-button").forEach(button => {
  button.addEventListener("click", () => {
    const group = button.parentElement;
    group.querySelector(".tool-button.active")?.classList.remove("active");
    button.classList.add("active");
  });
});

document.getElementById("settingsButton").addEventListener("click", () => {
  window.alert("設定画面は今後のアップデートで追加予定です。");
});

const savedProject = localStorage.getItem("mxosp-sound-project");
if (savedProject) {
  try {
    const project = JSON.parse(savedProject);
    if (project.tempo) tempoInput.value = String(project.tempo);
    if (project.timeSignature) document.getElementById("timeSignature").value = project.timeSignature;
    saveStatus.textContent = "保存データあり";
  } catch {
    localStorage.removeItem("mxosp-sound-project");
  }
}

renderTransport();