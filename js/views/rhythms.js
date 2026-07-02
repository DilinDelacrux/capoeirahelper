import { bindCompletionButtons, completionButton } from "../completion.js";
import { countLabels, prepareRhythm } from "../rhythm-utils.js";

const RHYTHM_FILTER_STATE_KEY = "roda-lab-rhythm-filters";
const RHYTHM_CATEGORIES = [
  ["全部", "全部"],
  ["Basic", "Basic"],
  ["Variation", "Variation"],
  ["Samba", "Samba"],
  ["Maculele", "Maculele"],
  ["Misc", "Misc"],
];

const RHYTHM_BOOKMARK_FILTERS = [
  ["all", "全部"],
  ["bookmarked", "已收藏"],
  ["unbookmarked", "未收藏"],
];

function readFilterState(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch {
    return {};
  }
}

function writeFilterState(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function rhythmCategory(rhythm) {
  if (rhythm.family === "Capoeira Basic") return "Basic";
  if (rhythm.family === "Capoeira Variation") return "Variation";
  if (rhythm.family === "Maculele") return "Maculele";
  if (rhythm.family === "Samba") return "Samba";
  return "Misc";
}

function setSelectValue(select, value, fallback = "all") {
  const optionValues = Array.from(select.options).map((option) => option.value);
  select.value = optionValues.includes(value) ? value : fallback;
}

function rhythmCard(rhythm) {
  const category = rhythmCategory(rhythm);
  return `
    <article class="library-card" data-family="${category}">
      <a class="card-link" href="#rhythm/${rhythm.id}">
        <span class="tag">${category}</span>
        <h3>${rhythm.title}</h3>
        <p>${rhythm.description}</p>
        <div class="meta"><span>♩ ${rhythm.bpm}</span><span>${rhythm.tracks.length} 声部</span></div>
      </a>
      ${completionButton(`rhythm-${rhythm.id}`, {
        actionLabel: "收藏这个节奏",
        doneLabel: "已收藏",
      })}
    </article>`;
}

export function renderRhythms({ app, data }) {
  const savedFilters = readFilterState(RHYTHM_FILTER_STATE_KEY);
  const savedCategory = RHYTHM_CATEGORIES.some(([value]) => value === savedFilters.family) ? savedFilters.family : "全部";
  app.innerHTML = `
    <div class="section-heading">
      <div><p class="eyebrow">BATERIA</p><h1>节奏谱库</h1><p>选择节奏进入分轨播放和 BPM 练习。</p></div>
    </div>
    <div class="song-filter-panel rhythm-filter-panel">
      <div class="filters">
        ${RHYTHM_CATEGORIES.map(([value, label]) => `<button class="chip${savedCategory === value ? " active" : ""}" type="button" data-family-filter="${value}">${label}</button>`).join("")}
      </div>
      <div class="song-filter-fields rhythm-filter-fields">
        <label>
          <span>收藏状态</span>
          <select id="rhythmBookmarkFilter">
            ${RHYTHM_BOOKMARK_FILTERS.map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}
          </select>
        </label>
      </div>
      <div class="song-filter-summary">
        <span id="rhythmResultCount">${data.rhythms.length} 个节奏</span>
        <button id="resetRhythmFilters" type="button">清除筛选</button>
      </div>
    </div>
    <div class="library-grid" style="margin-top:18px">${data.rhythms.slice().sort((a, b) => a.title.localeCompare(b.title)).map(rhythmCard).join("")}</div>`;

  const familyChips = Array.from(document.querySelectorAll("[data-family-filter]"));
  const bookmarkFilter = document.querySelector("#rhythmBookmarkFilter");
  const resultCount = document.querySelector("#rhythmResultCount");
  const resetButton = document.querySelector("#resetRhythmFilters");
  let activeFamily = savedCategory;
  setSelectValue(bookmarkFilter, savedFilters.bookmark, "all");

  const syncFamilyChips = () => {
    familyChips.forEach((item) => {
      item.classList.toggle("active", item.dataset.familyFilter === activeFamily);
    });
  };

  const applyFamilyFilter = (saveState = true) => {
    const visibleCards = [];
    document.querySelectorAll("[data-family-filter]").forEach((item) => {
      item.classList.toggle("active", item.dataset.familyFilter === activeFamily);
    });
    document.querySelectorAll("[data-family]").forEach((card) => {
      const matchesFamily = activeFamily === "全部" || card.dataset.family === activeFamily;
      const bookmarkButton = card.querySelector("[data-completion-key]");
      const isBookmarked = bookmarkButton?.getAttribute("aria-pressed") === "true";
      const matchesBookmark = bookmarkFilter.value === "all"
        || (bookmarkFilter.value === "bookmarked" && isBookmarked)
        || (bookmarkFilter.value === "unbookmarked" && !isBookmarked);
      const visible = matchesFamily && matchesBookmark;
      card.hidden = !visible;
      if (visible) visibleCards.push(card);
    });
    resultCount.textContent = `${visibleCards.length} 个节奏`;
    if (saveState) {
      writeFilterState(RHYTHM_FILTER_STATE_KEY, {
        family: activeFamily,
        bookmark: bookmarkFilter.value,
      });
    }
  };

  familyChips.forEach((chip) => {
    chip.onclick = () => {
      activeFamily = chip.dataset.familyFilter;
      syncFamilyChips();
      applyFamilyFilter();
    };
  });
  bookmarkFilter.onchange = () => applyFamilyFilter();
  resetButton.onclick = () => {
    activeFamily = "全部";
    bookmarkFilter.value = "all";
    syncFamilyChips();
    localStorage.removeItem(RHYTHM_FILTER_STATE_KEY);
    applyFamilyFilter();
  };
  bindCompletionButtons(app);
  app.querySelectorAll(".library-card [data-completion-key]").forEach((button) => {
    button.addEventListener("click", () => setTimeout(() => applyFamilyFilter(), 0));
  });
  syncFamilyChips();
  applyFamilyFilter(false);
}

function scoreSystem(rhythm, tracks, start, end, offset) {
  const labels = countLabels(rhythm, rhythm.meter, offset).slice(start, end);
  const durations = rhythm.stepDurations?.slice(start, end);
  const beatColumns = durations
    ? durations.map((duration) => `minmax(28px, ${Math.round(duration / 0.5 * 100)}fr)`).join(" ")
    : `repeat(${end - start}, minmax(28px, 1fr))`;
  return `
    <div class="score-system" style="--score-columns: var(--track-name-width) ${beatColumns}">
      ${start === 0 && rhythm.tripletGroups ? `
        <div class="triplet-brackets">
          ${Array.from({ length: rhythm.tripletGroups }, () => `<span><b>3</b></span>`).join("")}
        </div>` : ""}
      <div class="beat-label">
        <span class="track-name">拍点</span>
        ${labels.map((label, index) => `<span data-step="${start + index}">${label}</span>`).join("")}
      </div>
      ${tracks.map((track) => `
        <div class="track-row">
          <span class="track-name">${track.displayName || track.name}</span>
          ${track.steps.slice(start, end).map((token, index) => `
            <span class="${token !== "-" ? "hit" : ""}" data-step="${start + index}">${token}</span>`).join("")}
        </div>`).join("")}
    </div>`;
}

export function renderRhythm({ app, data, audio, id }) {
  const rhythm = data.rhythms.find((item) => item.id === decodeURIComponent(id || ""));
  if (!rhythm) {
    app.innerHTML = `<div class="empty"><h2>没有找到这个节奏</h2><p><a class="button primary" href="#rhythms">返回节奏谱库</a></p></div>`;
    return;
  }

  const tracks = prepareRhythm(rhythm, rhythm.meter);
  const enabledTracks = Object.fromEntries(tracks.map((track, index) => [
    index, track.defaultEnabled !== false,
  ]));
  const total = tracks[0].steps.length;
  const systems = [];
  if (rhythm.systemBreaks?.length) {
    let start = 0;
    rhythm.systemBreaks.forEach((end) => {
      systems.push(scoreSystem(rhythm, tracks, start, Math.min(end, total), rhythm.offset || 0));
      start = end;
    });
  } else {
    const split = rhythm.subdivision === 3 ? Math.min(total, 12) : Math.min(total, 8);
    for (let start = 0; start < total; start += split) {
      systems.push(scoreSystem(rhythm, tracks, start, Math.min(start + split, total), rhythm.offset || 0));
    }
  }

  app.innerHTML = `
    <div class="section-heading">
      <div><p class="eyebrow">${rhythmCategory(rhythm)}</p><h1>${rhythm.title}</h1><p>${rhythm.description}</p></div>
    </div>
    <div class="detail-layout">
      <section class="panel">
        <div class="score-toolbar">
          <button class="play" id="playRhythm" type="button" aria-label="播放">▶</button>
          <div class="range-wrap"><input id="bpmRange" type="range" min="40" max="180" value="${rhythm.bpm}"></div>
          <div class="tempo"><span id="bpmValue">${rhythm.bpm}</span> BPM</div>
        </div>
        ${systems.join("")}
        <div class="legend"><span>X 沙音/摇铃</span><span>L 低音</span><span>H 高音</span><span>DB 拇指低音</span><span>O 开音</span><span>4F 四指</span><span>UH 掌根</span><span>- 空拍</span></div>
      </section>
      <aside class="panel side-list">
        <h3>播放音轨</h3>
        <div class="track-mixer">
          ${tracks.map((track, index) => `
            <label class="mixer-row">
              <span>${track.displayName || track.name}</span>
              <input type="checkbox" data-track="${index}" ${enabledTracks[index] ? "checked" : ""}>
            </label>`).join("")}
        </div>
        ${completionButton(`rhythm-${rhythm.id}`, {
          actionLabel: "收藏这个节奏",
          doneLabel: "已收藏",
        })}
      </aside>
    </div>`;

  const playButton = document.querySelector("#playRhythm");
  const bpmRange = document.querySelector("#bpmRange");
  const bpmValue = document.querySelector("#bpmValue");

  const setLabel = () => {
    playButton.textContent = audio.playing ? "■" : "▶";
  };
  const start = async () => {
    audio.onStep = (step) => {
      document.querySelectorAll("[data-step]").forEach((cell) => {
        cell.classList.toggle("current", step >= 0 && Number(cell.dataset.step) === step);
      });
      if (step < 0) setLabel();
    };
    await audio.play({
      tracks,
      bpm: Number(bpmRange.value),
      subdivision: rhythm.subdivision,
      stepDurations: rhythm.stepDurations,
      enabledTracks,
    });
    setLabel();
  };

  bpmRange.oninput = () => {
    bpmValue.textContent = bpmRange.value;
    if (audio.playing) start();
  };
  document.querySelectorAll("[data-track]").forEach((checkbox) => {
    checkbox.onchange = () => {
      enabledTracks[Number(checkbox.dataset.track)] = checkbox.checked;
    };
  });
  playButton.onclick = () => audio.playing ? audio.stop() : start();
  bindCompletionButtons(app);
}
