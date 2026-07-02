const METRONOME_STATE_KEY = "roda-lab-metronome";

function readState() {
  try {
    return {
      bpm: 80,
      beats: 4,
      subdivision: 1,
      accent: true,
      ...JSON.parse(localStorage.getItem(METRONOME_STATE_KEY) || "{}"),
    };
  } catch {
    return { bpm: 80, beats: 4, subdivision: 1, accent: true };
  }
}

function writeState(state) {
  localStorage.setItem(METRONOME_STATE_KEY, JSON.stringify(state));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number(value) || min));
}

function renderBeatDots(beats) {
  return Array.from({ length: beats }, (_, index) => {
    const accentClass = index === 0 ? " accent" : "";
    return "<span class=\"metronome-dot" + accentClass + "\" data-beat-dot=\"" + (index + 1) + "\">" + (index + 1) + "</span>";
  }).join("");
}

export function renderMetronome({ app, setCleanup }) {
  const state = readState();
  let audioContext = null;
  let timer = null;
  let beat = 0;
  let subdivisionStep = 0;

  app.innerHTML = `
    <div class="section-heading">
      <div>
        <p class="eyebrow">PULSE</p>
        <h1>\u8282\u62cd\u5668</h1>
        <p>\u8bbe\u7f6e\u7a33\u5b9a BPM\u3001\u91cd\u62cd\u548c\u7ec6\u5206\uff0c\u7528\u4e8e Ginga\u3001\u5531\u6b4c\u3001\u52a8\u4f5c\u7ec4\u5408\u548c\u8282\u594f\u7ec3\u4e60\u3002</p>
      </div>
    </div>
    <section class="metronome-layout">
      <div class="panel metronome-panel">
        <div class="metronome-readout">
          <span id="metronomeBpmValue">${state.bpm}</span>
          <small>BPM</small>
        </div>
        <div class="metronome-dots" id="metronomeDots">${renderBeatDots(state.beats)}</div>
        <button class="button primary metronome-play" id="metronomePlay" type="button">\u5f00\u59cb</button>
      </div>
      <aside class="panel metronome-controls">
        <label class="metronome-field">
          <span>BPM</span>
          <input id="metronomeBpm" type="range" min="40" max="220" value="${state.bpm}">
        </label>
        <div class="metronome-stepper">
          <button type="button" data-bpm-step="-5">-5</button>
          <input id="metronomeBpmInput" type="number" min="40" max="220" value="${state.bpm}">
          <button type="button" data-bpm-step="5">+5</button>
        </div>
        <label class="metronome-field">
          <span>\u6bcf\u5c0f\u8282\u62cd\u6570</span>
          <select id="metronomeBeats">
            ${[1, 2, 3, 4, 5, 6, 7, 8].map((value) => `<option value="${value}"${value === state.beats ? " selected" : ""}>${value} \u62cd</option>`).join("")}
          </select>
        </label>
        <label class="metronome-field">
          <span>\u7ec6\u5206</span>
          <select id="metronomeSubdivision">
            ${[[1, "\u56db\u5206\u97f3\u7b26"], [2, "\u516b\u5206\u97f3\u7b26"], [3, "\u4e09\u8fde\u97f3"], [4, "\u5341\u516d\u5206\u97f3\u7b26"]].map(([value, label]) => `<option value="${value}"${value === state.subdivision ? " selected" : ""}>${label}</option>`).join("")}
          </select>
        </label>
        <label class="metronome-toggle">
          <input id="metronomeAccent" type="checkbox"${state.accent ? " checked" : ""}>
          <span>\u7b2c\u4e00\u62cd\u91cd\u97f3</span>
        </label>
      </aside>
    </section>`;

  const bpmRange = app.querySelector("#metronomeBpm");
  const bpmInput = app.querySelector("#metronomeBpmInput");
  const bpmValue = app.querySelector("#metronomeBpmValue");
  const beatsSelect = app.querySelector("#metronomeBeats");
  const subdivisionSelect = app.querySelector("#metronomeSubdivision");
  const accentInput = app.querySelector("#metronomeAccent");
  const playButton = app.querySelector("#metronomePlay");
  const dots = app.querySelector("#metronomeDots");

  const getSettings = () => ({
    bpm: clamp(bpmInput.value, 40, 220),
    beats: clamp(beatsSelect.value, 1, 8),
    subdivision: clamp(subdivisionSelect.value, 1, 4),
    accent: accentInput.checked,
  });

  const saveAndRender = () => {
    const next = getSettings();
    bpmRange.value = next.bpm;
    bpmInput.value = next.bpm;
    bpmValue.textContent = next.bpm;
    dots.innerHTML = renderBeatDots(next.beats);
    writeState(next);
  };

  const markBeat = (currentBeat) => {
    dots.querySelectorAll("[data-beat-dot]").forEach((dot) => {
      dot.classList.toggle("current", Number(dot.dataset.beatDot) === currentBeat);
    });
  };

  const playClick = (isAccent, isSubdivision) => {
    audioContext ||= new AudioContext();
    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = isSubdivision ? 880 : isAccent ? 1760 : 1175;
    gain.gain.setValueAtTime(isSubdivision ? 0.08 : 0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.09);
  };

  const stop = () => {
    if (timer) window.clearInterval(timer);
    timer = null;
    beat = 0;
    subdivisionStep = 0;
    markBeat(0);
    playButton.textContent = "\u5f00\u59cb";
  };

  const start = () => {
    audioContext ||= new AudioContext();
    audioContext.resume?.().catch(() => {});
    stop();
    const runStep = () => {
      const settings = getSettings();
      const isBeat = subdivisionStep % settings.subdivision === 0;
      if (isBeat) {
        beat = (beat % settings.beats) + 1;
        markBeat(beat);
      }
      playClick(settings.accent && beat === 1 && isBeat, !isBeat);
      subdivisionStep = (subdivisionStep + 1) % (settings.beats * settings.subdivision);
    };
    runStep();
    timer = window.setInterval(runStep, 60000 / (getSettings().bpm * getSettings().subdivision));
    playButton.textContent = "\u505c\u6b62";
  };

  const restartIfPlaying = () => {
    const wasPlaying = Boolean(timer);
    saveAndRender();
    if (wasPlaying) start();
  };

  bpmRange.oninput = () => {
    bpmInput.value = bpmRange.value;
    restartIfPlaying();
  };
  bpmInput.onchange = restartIfPlaying;
  beatsSelect.onchange = restartIfPlaying;
  subdivisionSelect.onchange = restartIfPlaying;
  accentInput.onchange = restartIfPlaying;
  app.querySelectorAll("[data-bpm-step]").forEach((button) => {
    button.onclick = () => {
      bpmInput.value = clamp(Number(bpmInput.value) + Number(button.dataset.bpmStep), 40, 220);
      restartIfPlaying();
    };
  });
  playButton.onclick = () => timer ? stop() : start();

  setCleanup(() => {
    stop();
    audioContext?.close();
  });
}
