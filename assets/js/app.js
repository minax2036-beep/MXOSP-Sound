const playButton = document.getElementById("playButton");
const stopButton = document.getElementById("stopButton");
const recordButton = document.getElementById("recordButton");
const playhead = document.getElementById("playhead");
const timeDisplay = document.getElementById("timeDisplay");
const tempoInput = document.getElementById("tempoInput");
const saveButton = document.getElementById("saveButton");
const saveStatus = document.getElementById("saveStatus");
const pianoGrid = document.getElementById("pianoGrid");
const pianoStatus = document.getElementById("pianoStatus");

let playing = false;
let recording = false;
let elapsedSeconds = 0;
let animationFrame = null;
let lastFrame = 0;
const GRID_STEPS = 32;
const PITCH_ROWS = 8;
const STEP_WIDTH = 100 / GRID_STEPS;
let notes = [
  { id: 1, step: 1, pitch: 7, length: 2 },
  { id: 2, step: 5, pitch: 5, length: 2 },
  { id: 3, step: 9, pitch: 6, length: 2 },
  { id: 4, step: 13, pitch: 4, length: 2 }
];
let nextNoteId = 5;
let dragState = null;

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
playButton.addEventListener("click", () => {
  if (playing) {
    playing = false;
    cancelAnimationFrame(animationFrame);
    playButton.textContent = "▶";
    playButton.classList.remove("is-playing");
  } else startPlayback();
});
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

function gridPosition(event) {
  const rect = pianoGrid.getBoundingClientRect();
  const x = Math.max(0, Math.min(rect.width - 1, event.clientX - rect.left));
  const y = Math.max(0, Math.min(rect.height - 1, event.clientY - rect.top));
  return {
    step: Math.min(GRID_STEPS - 1, Math.floor(x / rect.width * GRID_STEPS)),
    pitch: Math.min(PITCH_ROWS - 1, Math.floor(y / rect.height * PITCH_ROWS))
  };
}
function renderNotes() {
  pianoGrid.querySelectorAll(".note").forEach(note => note.remove());
  notes.forEach(note => {
    const element = document.createElement("div");
    element.className = "note note-purple";
    element.dataset.noteId = String(note.id);
    element.style.left = `${note.step * STEP_WIDTH}%`;
    element.style.top = `${note.pitch * (100 / PITCH_ROWS) + 1}%`;
    element.style.width = `${note.length * STEP_WIDTH - 0.35}%`;
    element.title = `音程行 ${PITCH_ROWS - note.pitch} / ステップ ${note.step + 1}`;
    pianoGrid.appendChild(element);
  });
}
function markChanged(message) {
  saveStatus.textContent = "変更あり";
  pianoStatus.textContent = message;
}
pianoGrid.addEventListener("pointerdown", event => {
  if (event.button !== 0) return;
  const noteElement = event.target.closest(".note");
  if (noteElement) {
    const note = notes.find(item => item.id === Number(noteElement.dataset.noteId));
    if (!note) return;
    dragState = { id: note.id, moved: false };
    pianoGrid.setPointerCapture(event.pointerId);
    return;
  }
  const position = gridPosition(event);
  notes.push({ id: nextNoteId++, step: position.step, pitch: position.pitch, length: 2 });
  renderNotes();
  markChanged("音符を追加しました");
});
pianoGrid.addEventListener("pointermove", event => {
  if (!dragState) return;
  const note = notes.find(item => item.id === dragState.id);
  if (!note) return;
  const position = gridPosition(event);
  if (note.step !== position.step || note.pitch !== position.pitch) {
    note.step = Math.min(GRID_STEPS - note.length, position.step);
    note.pitch = position.pitch;
    dragState.moved = true;
    renderNotes();
  }
});
function finishNoteDrag() {
  if (dragState && dragState.moved) markChanged("音符を移動しました");
  dragState = null;
}
pianoGrid.addEventListener("pointerup", finishNoteDrag);
pianoGrid.addEventListener("pointercancel", finishNoteDrag);
pianoGrid.addEventListener("contextmenu", event => {
  const noteElement = event.target.closest(".note");
  if (!noteElement) return;
  event.preventDefault();
  const id = Number(noteElement.dataset.noteId);
  notes = notes.filter(note => note.id !== id);
  renderNotes();
  markChanged("音符を削除しました");
});

saveButton.addEventListener("click", () => {
  const project = {
    name: "Untitled",
    tempo: Number(tempoInput.value),
    timeSignature: document.getElementById("timeSignature").value,
    notes,
    savedAt: new Date().toISOString()
  };
  try {
    localStorage.setItem("mxosp-sound-project", JSON.stringify(project));
    saveStatus.textContent = "保存済み";
    pianoStatus.textContent = "プロジェクトを保存しました";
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
    if (Array.isArray(project.notes)) {
      notes = project.notes.filter(note =>
        Number.isInteger(note.step) && note.step >= 0 && note.step < GRID_STEPS &&
        Number.isInteger(note.pitch) && note.pitch >= 0 && note.pitch < PITCH_ROWS &&
        Number.isInteger(note.length) && note.length > 0
      );
      nextNoteId = notes.reduce((max, note) => Math.max(max, Number(note.id) || 0), 0) + 1;
    }
    saveStatus.textContent = "保存データあり";
  } catch {
    localStorage.removeItem("mxosp-sound-project");
  }
}
renderNotes();
renderTransport();
