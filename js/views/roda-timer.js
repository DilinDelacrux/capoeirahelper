const RODA_TIMER_STATE_KEY = "roda-lab-roda-timer";

const TEXT = {
  title: "\u0052\u006f\u0064\u0061 \u6362\u4eba\u8ba1\u65f6",
  intro: "\u8bbe\u7f6e\u6bcf\u8f6e\u6e38\u620f\u65f6\u957f\u3001\u6362\u4eba\u95f4\u9694\u548c\u603b\u8f6e\u6570\uff0c\u9002\u5408\u5c0f\u7ec4 roda \u6216\u8bfe\u5802\u8f6e\u6362\u3002",
  ready: "\u51c6\u5907\u5f00\u59cb",
  round: "\u6e38\u620f\u4e2d",
  change: "\u6362\u4eba",
  done: "\u5df2\u5b8c\u6210",
  start: "\u5f00\u59cb",
  pause: "\u6682\u505c",
  resume: "\u7ee7\u7eed",
  reset: "\u91cd\u7f6e",
  next: "\u4e0b\u4e00\u8f6e",
  roundLength: "\u6bcf\u8f6e\u65f6\u957f",
  changeLength: "\u6362\u4eba\u95f4\u9694",
  warning: "\u7ed3\u675f\u524d\u63d0\u9192",
  rounds: "\u603b\u8f6e\u6570",
  sound: "\u58f0\u97f3\u63d0\u793a",
  minutes: "\u5206",
  seconds: "\u79d2",
  roundLabel: "\u7b2c",
  roundSuffix: "\u8f6e",
  of: " / ",
};

function readState() {
  try {
    return {
      roundSeconds: 120,
      changeSeconds: 10,
      warningSeconds: 15,
      rounds: 8,
      sound: true,
      ...JSON.parse(localStorage.getItem(RODA_TIMER_STATE_KEY) || "{}"),
    };
  } catch {
    return { roundSeconds: 120, changeSeconds: 10, warningSeconds: 15, rounds: 8, sound: true };
  }
}

function writeState(state) {
  localStorage.setItem(RODA_TIMER_STATE_KEY, JSON.stringify(state));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number(value) || min));
}

function formatTime(totalSeconds) {
  const seconds = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return String(minutes).padStart(2, "0") + ":" + String(rest).padStart(2, "0");
}

function optionRange(start, end, selected, suffix, step = 1) {
  const options = [];
  for (let value = start; value <= end; value += step) {
    options.push("<option value=\"" + value + "\"" + (value === selected ? " selected" : "") + ">" + value + " " + suffix + "</option>");
  }
  return options.join("");
}

export function renderRodaTimer({ app, setCleanup }) {
  const saved = readState();
  let settings = { ...saved };
  let phase = "idle";
  let currentRound = 1;
  let remaining = settings.roundSeconds;
  let targetTime = 0;
  let timer = null;
  let paused = false;
  let warned = false;
  let audioContext = null;

  app.innerHTML = `
    <div class="section-heading">
      <div>
        <p class="eyebrow">RODA TIMER</p>
        <h1>${TEXT.title}</h1>
        <p>${TEXT.intro}</p>
      </div>
    </div>
    <section class="roda-timer-layout">
      <div class="panel roda-timer-panel">
        <div class="roda-timer-ring" id="rodaTimerRing">
          <div>
            <span id="rodaTimerPhase">${TEXT.ready}</span>
            <strong id="rodaTimerTime">${formatTime(remaining)}</strong>
            <small id="rodaTimerRound">${TEXT.roundLabel} 1 ${TEXT.roundSuffix}${TEXT.of}${settings.rounds}</small>
          </div>
        </div>
        <div class="roda-timer-actions">
          <button class="button primary" id="rodaTimerStart" type="button">${TEXT.start}</button>
          <button class="ghost" id="rodaTimerNext" type="button">${TEXT.next}</button>
          <button class="ghost" id="rodaTimerReset" type="button">${TEXT.reset}</button>
        </div>
      </div>
      <aside class="panel roda-timer-controls">
        <label class="roda-timer-field">
          <span>${TEXT.roundLength}</span>
          <div class="roda-timer-pair">
            <select id="rodaRoundMinutes">${optionRange(0, 10, Math.floor(settings.roundSeconds / 60), TEXT.minutes)}</select>
            <select id="rodaRoundSeconds">${optionRange(0, 55, settings.roundSeconds % 60, TEXT.seconds, 5)}</select>
          </div>
        </label>
        <label class="roda-timer-field">
          <span>${TEXT.changeLength}</span>
          <select id="rodaChangeSeconds">${optionRange(0, 60, settings.changeSeconds, TEXT.seconds, 5)}</select>
        </label>
        <label class="roda-timer-field">
          <span>${TEXT.warning}</span>
          <select id="rodaWarningSeconds">${optionRange(0, 30, settings.warningSeconds, TEXT.seconds, 5)}</select>
        </label>
        <label class="roda-timer-field">
          <span>${TEXT.rounds}</span>
          <input id="rodaRounds" type="number" min="1" max="30" value="${settings.rounds}">
        </label>
        <label class="roda-timer-toggle">
          <input id="rodaSound" type="checkbox"${settings.sound ? " checked" : ""}>
          <span>${TEXT.sound}</span>
        </label>
      </aside>
    </section>`;

  const ring = app.querySelector("#rodaTimerRing");
  const phaseLabel = app.querySelector("#rodaTimerPhase");
  const timeLabel = app.querySelector("#rodaTimerTime");
  const roundLabel = app.querySelector("#rodaTimerRound");
  const startButton = app.querySelector("#rodaTimerStart");
  const nextButton = app.querySelector("#rodaTimerNext");
  const resetButton = app.querySelector("#rodaTimerReset");
  const roundMinutes = app.querySelector("#rodaRoundMinutes");
  const roundSeconds = app.querySelector("#rodaRoundSeconds");
  const changeSeconds = app.querySelector("#rodaChangeSeconds");
  const warningSeconds = app.querySelector("#rodaWarningSeconds");
  const roundsInput = app.querySelector("#rodaRounds");
  const soundInput = app.querySelector("#rodaSound");

  const getSettings = () => {
    const roundLength = clamp(Number(roundMinutes.value) * 60 + Number(roundSeconds.value), 10, 600);
    return {
      roundSeconds: roundLength,
      changeSeconds: clamp(changeSeconds.value, 0, 60),
      warningSeconds: clamp(warningSeconds.value, 0, 30),
      rounds: clamp(roundsInput.value, 1, 30),
      sound: soundInput.checked,
    };
  };

  const beep = (kind) => {
    if (!settings.sound) return;
    audioContext ||= new AudioContext();
    audioContext.resume?.().catch(() => {});
    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = kind === "warning" ? 880 : kind === "done" ? 1320 : 1040;
    gain.gain.setValueAtTime(kind === "warning" ? 0.1 : 0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.18);
  };

  const totalForPhase = () => phase === "change" ? Math.max(1, settings.changeSeconds) : settings.roundSeconds;

  const render = () => {
    const total = Math.max(1, totalForPhase());
    const progress = phase === "idle" ? 0 : Math.max(0, Math.min(1, 1 - remaining / total));
    ring.style.setProperty("--timer-progress", Math.round(progress * 360) + "deg");
    ring.dataset.phase = phase;
    phaseLabel.textContent = phase === "round" ? TEXT.round : phase === "change" ? TEXT.change : phase === "done" ? TEXT.done : TEXT.ready;
    timeLabel.textContent = formatTime(remaining);
    roundLabel.textContent = TEXT.roundLabel + " " + currentRound + " " + TEXT.roundSuffix + TEXT.of + settings.rounds;
    startButton.textContent = timer ? TEXT.pause : paused ? TEXT.resume : TEXT.start;
    nextButton.disabled = phase === "idle" || phase === "done";
  };

  const stopInterval = () => {
    if (timer) window.clearInterval(timer);
    timer = null;
  };

  const persistSettings = () => {
    settings = getSettings();
    writeState(settings);
    if (phase === "idle") remaining = settings.roundSeconds;
    currentRound = Math.min(currentRound, settings.rounds);
    render();
  };

  const finish = () => {
    phase = "done";
    remaining = 0;
    stopInterval();
    beep("done");
    render();
  };

  const enterPhase = (nextPhase) => {
    phase = nextPhase;
    warned = false;
    remaining = totalForPhase();
    targetTime = Date.now() + remaining * 1000;
    beep("start");
    render();
  };

  const completePhase = () => {
    if (phase === "round" && settings.changeSeconds > 0) {
      enterPhase("change");
      return;
    }
    currentRound += 1;
    if (currentRound > settings.rounds) {
      finish();
      return;
    }
    enterPhase("round");
  };

  const tick = () => {
    remaining = Math.max(0, (targetTime - Date.now()) / 1000);
    if (phase === "round" && settings.warningSeconds > 0 && !warned && remaining <= settings.warningSeconds) {
      warned = true;
      beep("warning");
    }
    if (remaining <= 0) completePhase();
    render();
  };

  const start = () => {
    persistSettings();
    if (phase === "idle" || phase === "done") {
      currentRound = 1;
      paused = false;
      enterPhase("round");
    } else if (paused) {
      targetTime = Date.now() + remaining * 1000;
      paused = false;
    }
    stopInterval();
    timer = window.setInterval(tick, 250);
    render();
  };

  const pause = () => {
    stopInterval();
    paused = true;
    render();
  };

  const reset = () => {
    stopInterval();
    settings = getSettings();
    writeState(settings);
    phase = "idle";
    paused = false;
    warned = false;
    currentRound = 1;
    remaining = settings.roundSeconds;
    render();
  };

  const next = () => {
    if (phase === "idle" || phase === "done") return;
    completePhase();
    if (!timer && phase !== "done") {
      targetTime = Date.now() + remaining * 1000;
      timer = window.setInterval(tick, 250);
    }
    render();
  };

  startButton.onclick = () => timer ? pause() : start();
  nextButton.onclick = next;
  resetButton.onclick = reset;
  [roundMinutes, roundSeconds, changeSeconds, warningSeconds, roundsInput, soundInput].forEach((input) => {
    input.onchange = persistSettings;
  });

  render();

  setCleanup(() => {
    stopInterval();
    audioContext?.close();
  });
}