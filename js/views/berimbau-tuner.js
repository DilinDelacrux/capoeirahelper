const TUNINGS = {
  chord: {
    title: "和弦调音法",
    summary: "同 toque 或整体节奏统一时优先使用，目标是三把 berimbau 合起来形成稳定和声。",
    motto: "同 toque，和弦调音更稳。",
    notes: [
      { name: "Gunga", target: "B♭ / A#", frequency: 233.08, role: "最低音，稳定 roda 和主导 toque。" },
      { name: "Médio", target: "D", frequency: 293.66, role: "中音，和 gunga 形成呼应或补充。" },
      { name: "Viola", target: "F", frequency: 349.23, role: "最高音，负责变化、装饰和即兴。" },
    ],
    checks: [
      "三把一起响时是否像一个稳定整体，而不是互相抢位置。",
      "唱歌起音是否容易落进去。",
      "Gunga 是否仍然是最稳、最有重量的底部。",
    ],
  },
  adjacent: {
    title: "相邻调音法",
    summary: "先把 Gunga 调到 B♭，Médio 和 Viola 不再追固定音高，而是靠耳朵听相邻的 solto / preso 是否顺。这个调对歌曲起音更友好。",
    motto: "Gunga 先定 B♭，后面用耳朵找关系。",
    notes: [
      { name: "Gunga", target: "B♭ / A#", frequency: 233.08, sample: "./assets/audio/berimbau-gunga-open.wav", role: "只播放这一把的 Gunga 采样；Médio 和 Viola 按相邻关系听着调，不需要再给固定参考音。" },
    ],
    checks: [
      "Gunga 的 B♭ 是否舒服，唱歌起音是否容易落进去。",
      "Médio 的低音是否接近 Gunga 的高音。",
      "Viola 的低音是否接近 Médio 的高音，整体是否不打架。",
    ],
  },
};

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function noteCard(note, index) {
  return `
    <article class="tuner-note-card">
      <div>
        <span class="tag">${index + 1}</span>
        <h3>${escapeHtml(note.name)}</h3>
        <strong>${escapeHtml(note.target)}</strong>
        <p>${escapeHtml(note.role)}</p>
      </div>
      <button class="play" type="button" data-play-note="${index}" aria-label="播放参考音">▶</button>
    </article>`;
}

export function renderBerimbauTuner({ app, setCleanup, id }) {
  let mode = TUNINGS[id] ? id : "chord";
  let audioContext = null;

  const playSample = (path) => {
    const audio = new Audio(path);
    audio.play().catch(() => {});
  };

  const playTone = (frequency) => {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext ||= new AudioContextClass();
    audioContext.resume?.().catch(() => {});
    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 1.45);
  };

  const render = () => {
    const tuning = TUNINGS[mode];
    app.innerHTML = `
      <div class="section-heading tuner-heading">
        <div>
          <p class="eyebrow">BERIMBAU TUNER</p>
          <h1>Berimbau 调音器</h1>
          <p>按 roda 的声音关系选择调法。参考音只是辅助，最后以三把琴的共鸣和歌唱落点为准。</p>
        </div>
      </div>

      <div class="tuner-mode-switch" role="group" aria-label="调音模式">
        <a class="chip${mode === "chord" ? " active" : ""}" href="#berimbauTuner/chord" data-tuner-mode="chord">和弦调音</a>
        <a class="chip${mode === "adjacent" ? " active" : ""}" href="#berimbauTuner/adjacent" data-tuner-mode="adjacent">相邻调音</a>
        <a class="ghost" href="#knowledge/berimbau-bateria-tuning">查看知识卡片</a>
      </div>

      <section class="tuner-layout">
        <div class="panel tuner-panel">
          <p class="eyebrow">${escapeHtml(tuning.title)}</p>
          <h2>${escapeHtml(tuning.motto)}</h2>
          <p>${escapeHtml(tuning.summary)}</p>
          <div class="tuner-note-grid">
            ${tuning.notes.map(noteCard).join("")}
          </div>
        </div>
        <aside class="panel tuner-checks">
          <h2>听感检查</h2>
          <ol>
            ${tuning.checks.map((check) => `<li>${escapeHtml(check)}</li>`).join("")}
          </ol>
          <div class="note">Berimbau 的 preso 音不一定精确等于半音或全音。dobrão / pedra 的位置、cabaça、弦张力和演奏者手感都会影响音高。</div>
        </aside>
      </section>`;
  };

  const onClick = (event) => {
    const playButton = event.target.closest("[data-play-note]");
    const playIndex = playButton?.dataset.playNote;
    if (playIndex !== undefined) {
      const note = TUNINGS[mode].notes[Number(playIndex)];
      if (note?.sample) playSample(note.sample);
      else if (note) playTone(note.frequency);
    }
  };

  app.addEventListener("click", onClick);
  setCleanup(() => {
    app.removeEventListener("click", onClick);
    audioContext?.close();
  });

  render();
}
