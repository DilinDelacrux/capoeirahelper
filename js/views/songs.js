import { bindCompletionButtons, completionButton } from "../completion.js";
import { prepareRhythm } from "../rhythm-utils.js";

const SONG_TYPES = [
  ["all", "全部"],
  ["Corridos", "Corridos"],
];

const SONG_LENGTHS = [
  ["all", "全部"],
  ["入门", "入门"],
  ["短篇", "短篇"],
  ["长篇", "长篇"],
];

const SONG_TITLE_ZH = {
  "quem-vem-la": "谁来了？是我",
  "marinheiro-so": "孤独的水手",
  "sabia-cantou": "画眉鸟歌唱",
  "canarinho-da-alemanha": "德国小金丝雀",
  "a-manteiga-derramou": "黄油洒了",
  "mandei-caia-meu-sobrado": "我让人粉刷我的楼房",
  "adeus-povo-bom": "再见，善良的人们",
  "samba-le-le": "Samba Lê Lê",
  "sai-sai-catarina": "出来吧，Catarina",
  "santo-antonio-eu-quero-agua": "圣安东尼奥，我要水",
  "na-beira-do-mar": "就在海边",
  "gunga-e-meu": "Gunga 是我的",
  "ai-meu-navio-vai-navegar": "哎呀，我的船要启航",
  "ai-ai-aide": "Ai, Ai, Aidê",
  "beira-mar-ioio": "海边，Ioiô",
  "vim-no-balanco-do-mar": "我随着海浪而来",
  "parana-e": "Paraná Ê",
  "folha-seca": "我踩在干叶上",
  "a-bananeira-caiu": "砍刀在下面敲响",
  "eu-vi-o-sol-e-a-lua": "我看见太阳，也看见月亮照亮",
  "vadeia-sinha-sinho": "玩起来吧，小姐先生",
  "zum-zum-zum": "嗡嗡嗡，卡波耶拉击倒一人",
  "cajue": "Cajuê",
  "mandei-quebrar-o-coco": "我叫人敲开椰子",
  "la-laue": "Lá Lauê",
  "dona-maria-como-vai-voce": "Dona Maria，你好吗",
  "dona-maria-do-camboa-ta": "Camboatá 的 Dona Maria",
  "oi-sim-sim-sim-oi-nao-nao-nao": "噢，是是是；噢，不不不",
  "luanda-e-meu-boi": "Luanda Ê，我的牛",
  "e-da-nossa-cor": "这是我们的颜色",
  "a-hora-e-essa": "就是现在",
};

const SONG_FILTER_STATE_KEY = "roda-lab-song-filters";

function songType(song) {
  return "Corridos";
}

function songLength(song) {
  if (song.length) return song.length;
  if (song.level === "入门") return "入门";
  if (song.level === "短篇") return "短篇";
  return "长篇";
}

function songTitleZh(song) {
  return song.titleZh || song.zhTitle || SONG_TITLE_ZH[song.id] || "";
}

function normalizeSearchText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function normalizeLyricPhrase(value) {
  return normalizeSearchText(value)
    .replace(/\(x\d+\)/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function songRepeatType(song) {
  const counts = new Map();
  (song.lines || []).forEach((line) => {
    if (line.kind === "section") return;
    const phrase = normalizeLyricPhrase(line.pt);
    if (!phrase) return;
    const repeatCount = /\(x\d+\)/i.test(line.pt || "") ? 2 : 1;
    counts.set(phrase, (counts.get(phrase) || 0) + repeatCount);
  });

  const shortRepeats = [];
  const longRepeats = [];
  counts.forEach((count, phrase) => {
    if (count < 2) return;
    if (phrase.length <= 34) shortRepeats.push(phrase);
    else longRepeats.push(phrase);
  });

  const meaningfulShortRepeats = shortRepeats.filter((phrase) => (
    !longRepeats.some((longPhrase) => longPhrase.includes(phrase))
  ));
  const hasShortRepeat = meaningfulShortRepeats.length > 0;
  const hasLongRepeat = longRepeats.length > 0;

  if (hasShortRepeat && hasLongRepeat) return "混合重复";
  if (hasLongRepeat) return "长句重复";
  if (hasShortRepeat) return "短句重复";
  return "混合重复";
}

function escapeAttribute(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("\"", "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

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

function songTitleSearchText(song) {
  return normalizeSearchText([song.title, songTitleZh(song), song.sourceTitle].join(" "));
}

function songLyricSearchText(song) {
  const lyricText = (song.lines || [])
    .flatMap((line) => [line.pt, line.en, line.zh])
    .join(" ");
  return normalizeSearchText([
    song.category,
    songLength(song),
    songRepeatType(song),
    song.description,
    song.note,
    lyricText,
  ].join(" "));
}

function songCard(song) {
  const hasAudio = Boolean(song.audioUrl);
  const category = songType(song);
  const length = songLength(song);
  const repeatType = songRepeatType(song);
  const titleZh = songTitleZh(song);
  return `
    <article class="song-card" data-song-title-search="${escapeAttribute(songTitleSearchText(song))}" data-song-lyric-search="${escapeAttribute(songLyricSearchText(song))}" data-song-type="${category}" data-song-length="${length}">
      <a class="card-link" href="#song/${song.id}">
        <div class="song-card-topline">
          <span class="tag">${category}</span>
          <div class="meta"><span>${length}</span><span>${repeatType}</span></div>
        </div>
        <h3>${song.title}</h3>
        ${titleZh ? `<p class="song-title-zh">${titleZh}</p>` : ""}
      </a>
      <div class="song-resource-row">
        ${hasAudio
          ? `<a class="song-audio-link" href="${song.audioUrl}" target="_blank" rel="noopener noreferrer">▶ 参考录音</a>`
          : `<span class="song-audio-missing">暂无音频</span>`}
        ${song.sourceUrl
          ? `<a class="song-source-link" href="${song.sourceUrl}" target="_blank" rel="noopener noreferrer">资料来源</a>`
          : ""}
      </div>
      ${completionButton(`song-${song.id}`, {
        actionLabel: "收藏这首歌",
        doneLabel: "已收藏",
      })}
    </article>`;
}

export function renderSongs({ app, data }) {
  app.innerHTML = `
    <div class="section-heading">
      <div>
        <p class="eyebrow">CANTIGAS</p>
        <h1>歌曲练习</h1>
        <p>搜索歌曲，进入详情后配合固定节奏反复练习领唱与回应。</p>
      </div>
    </div>
    <div class="song-filter-panel">
      <label class="song-search">
        <span>按歌名搜索</span>
        <input id="songTitleSearch" type="search" placeholder="输入歌名" autocomplete="off">
      </label>
      <label class="song-search">
        <span>按歌词搜索</span>
        <input id="songLyricSearch" type="search" placeholder="输入歌词、类型或关键词" autocomplete="off">
      </label>
      <div class="song-filter-fields">
        <div>
          <span class="song-filter-label">歌曲类型</span>
          <div class="filters" id="songTypeChips">
            ${SONG_TYPES.map(([value, label], i) => `<button class="chip${i === 0 ? " active" : ""}" type="button" data-song-type-chip="${value}">${label}</button>`).join("")}
          </div>
        </div>
        <div>
          <span class="song-filter-label">篇幅</span>
          <div class="filters" id="songLengthChips">
            ${SONG_LENGTHS.map(([value, label], i) => `<button class="chip${i === 0 ? " active" : ""}" type="button" data-song-length-chip="${value}">${label}</button>`).join("")}
          </div>
        </div>
      </div>
      <div class="song-bookmark-row">
        <label class="song-bookmark-toggle">
          <input type="checkbox" id="songBookmarkCheck">
          <span>仅显示已收藏</span>
        </label>
      </div>
      <div class="song-filter-summary">
        <span id="songResultCount">${data.songs.length} 首歌曲</span>
        <button id="resetSongFilters" type="button">清除筛选</button>
      </div>
    </div>
    <div id="songResults" class="song-grid">
      ${data.songs.slice().sort((a, b) => a.title.localeCompare(b.title)).map(songCard).join("")}
    </div>
    <div id="songEmptyState" class="empty song-empty-state" hidden>
      <h2>没有符合条件的歌曲</h2>
      <p>可以更换类型、篇幅，或清除搜索词。</p>
    </div>`;

  const titleSearch = document.querySelector("#songTitleSearch");
  const lyricSearch = document.querySelector("#songLyricSearch");
  const typeChips = Array.from(document.querySelectorAll("[data-song-type-chip]"));
  const lengthChips = Array.from(document.querySelectorAll("[data-song-length-chip]"));
  const bookmarkCheck = document.querySelector("#songBookmarkCheck");
  const resultCount = document.querySelector("#songResultCount");
  const resultsContainer = document.querySelector("#songResults");
  const emptyState = document.querySelector("#songEmptyState");
  const resetButton = document.querySelector("#resetSongFilters");
  const savedFilters = readFilterState(SONG_FILTER_STATE_KEY);

  let activeType = savedFilters.type || "all";
  let activeLength = savedFilters.length || "all";

  const syncTypeChips = () => {
    typeChips.forEach((chip) => chip.classList.toggle("active", chip.dataset.songTypeChip === activeType));
  };
  const syncLengthChips = () => {
    lengthChips.forEach((chip) => chip.classList.toggle("active", chip.dataset.songLengthChip === activeLength));
  };
  syncTypeChips();
  syncLengthChips();
  if (savedFilters.onlyBookmarked) bookmarkCheck.checked = true;

  const applyFilters = (saveState = true) => {
    const titleQuery = normalizeSearchText(titleSearch.value.trim());
    const lyricQuery = normalizeSearchText(lyricSearch.value.trim());
    const onlyBookmarked = bookmarkCheck.checked;

    if (saveState) {
      writeFilterState(SONG_FILTER_STATE_KEY, {
        titleQuery: titleSearch.value,
        lyricQuery: lyricSearch.value,
        type: activeType,
        length: activeLength,
        onlyBookmarked,
      });
    }

    const visibleCards = [];
    document.querySelectorAll(".song-card").forEach((card) => {
      const matchesTitle = !titleQuery || card.dataset.songTitleSearch.includes(titleQuery);
      const matchesLyric = !lyricQuery || card.dataset.songLyricSearch.includes(lyricQuery);
      const matchesType = activeType === "all" || card.dataset.songType === activeType;
      const matchesLength = activeLength === "all" || card.dataset.songLength === activeLength;

      // Bookmark filter
      const isBookmarked = card.querySelector("[data-completion-key]")?.getAttribute("aria-pressed") === "true";
      const matchesBookmark = !onlyBookmarked || isBookmarked;

      const visible = matchesTitle && matchesLyric && matchesType && matchesLength && matchesBookmark;
      card.hidden = !visible;
      if (visible) visibleCards.push(card);
    });

    // Always sort A-Z
    visibleCards.sort((a, b) => a.querySelector("h3").textContent.localeCompare(b.querySelector("h3").textContent));
    visibleCards.forEach((card) => resultsContainer.appendChild(card));

    resultCount.textContent = `${visibleCards.length} 首歌曲`;
    emptyState.hidden = visibleCards.length !== 0;
  };

  titleSearch.oninput = () => applyFilters();
  lyricSearch.oninput = () => applyFilters();
  typeChips.forEach((chip) => {
    chip.onclick = () => {
      activeType = chip.dataset.songTypeChip;
      syncTypeChips();
      applyFilters();
    };
  });
  lengthChips.forEach((chip) => {
    chip.onclick = () => {
      activeLength = chip.dataset.songLengthChip;
      syncLengthChips();
      applyFilters();
    };
  });
  bookmarkCheck.onchange = () => applyFilters();
  resetButton.onclick = () => {
    titleSearch.value = "";
    lyricSearch.value = "";
    activeType = "all";
    activeLength = "all";
    bookmarkCheck.checked = false;
    syncTypeChips();
    syncLengthChips();
    localStorage.removeItem(SONG_FILTER_STATE_KEY);
    applyFilters();
  };
  bindCompletionButtons(app);
  applyFilters(false);
}

function accompanimentOptions(data, selectedId) {
  return [
    `<option value="">关闭固定伴奏</option>`,
    ...data.accompaniments
      .map((rhythm) => `<option value="${rhythm.id}" ${rhythm.id === selectedId ? "selected" : ""}>简化 Angola 伴奏（Gunga + Caxixi）</option>`),
  ].join("");
}

export function renderSong({ app, data, audio, id }) {
  const song = data.songs.find((item) => item.id === decodeURIComponent(id || ""));
  if (!song) {
    app.innerHTML = `<div class="empty"><h2>没有找到这首歌</h2><p><a class="button primary" href="#songs">返回歌曲列表</a></p></div>`;
    return;
  }
  const defaultBpm = song.defaultBpm ?? 72;
  const defaultToque = song.defaultToque ?? "";

  app.innerHTML = `
    <div class="section-heading song-heading">
      <div>
        <p class="eyebrow">${songType(song)} · ${songLength(song)}</p>
        <h1>${song.title}</h1>
        <p>${song.description}</p>
      </div>
      ${completionButton(`song-${song.id}`, {
        actionLabel: "收藏这首歌",
        doneLabel: "已收藏",
      })}
    </div>

    <div class="song-practice-layout">
      <section class="panel lyric-panel">
        <div class="lyrics-toolbar">
          <div class="translation-controls">
            <strong>歌词显示</strong>
            <label><input id="showEnglish" type="checkbox" checked> English</label>
            <label><input id="showChinese" type="checkbox" checked> 中文</label>
          </div>
          <div class="lyric-legend" aria-label="歌词角色图例">
            <span><i class="lead-color"></i>主唱</span>
            <span><i class="response-color"></i>合唱</span>
          </div>
        </div>
        <div class="lyrics-card">
          ${song.lines.length ? song.lines.map((line) => `
            <div class="lyric-row ${line.role}${line.kind === "section" ? " section-line" : ""}">
              <div class="lyric-content">
                <p class="lyric-pt">${line.pt}</p>
                <p class="lyric-translation lyric-en">${line.en}</p>
                <p class="lyric-translation lyric-zh">${line.zh}</p>
              </div>
            </div>`).join("") : `
            <div class="lyrics-pending">
              <strong>歌词正在核对</strong>
              <p>歌曲已进入目录，但目前没有把不确定的歌词或录音版本直接发布。</p>
            </div>`}
        </div>
        <div class="note">${song.note || "不同团体的歌词与演唱方式可能不同，请以教师与团体传统为准。"}</div>
        ${song.audioUrl ? `<p><a class="button ghost detail-audio-link" href="${song.audioUrl}" target="_blank" rel="noopener noreferrer">▶ 打开参考录音</a></p>` : ""}
      </section>

      <aside class="panel song-backing-panel">
        <p class="eyebrow">SIMPLE BACKING LOOP</p>
        <h2>简化固定伴奏</h2>
        <label class="field-label" for="songAccompaniment">选择节奏</label>
        <select id="songAccompaniment">${accompanimentOptions(data, defaultToque)}</select>
        <label class="field-label" for="songBpm">速度 <span id="songBpmValue">${defaultBpm}</span> BPM</label>
        <input id="songBpm" type="range" min="40" max="120" value="${defaultBpm}">
        <button id="playSongBacking" class="button primary song-play-button" type="button">▶ 播放伴奏</button>
        <p class="helper-text">只保留 Gunga 与 Caxixi，提供稳定而不抢夺注意力的练唱底层。</p>
      </aside>
    </div>`;

  const englishToggle = document.querySelector("#showEnglish");
  const chineseToggle = document.querySelector("#showChinese");
  const accompaniment = document.querySelector("#songAccompaniment");
  const bpm = document.querySelector("#songBpm");
  const bpmValue = document.querySelector("#songBpmValue");
  const playButton = document.querySelector("#playSongBacking");

  englishToggle.onchange = () => app.classList.toggle("hide-english", !englishToggle.checked);
  chineseToggle.onchange = () => app.classList.toggle("hide-chinese", !chineseToggle.checked);
  bpm.oninput = () => {
    bpmValue.textContent = bpm.value;
    if (audio.playing) startBacking();
  };

  const setPlayingLabel = () => {
    playButton.textContent = audio.playing ? "■ 停止伴奏" : "▶ 播放伴奏";
  };

  const startBacking = async () => {
    const rhythm = data.accompaniments.find((item) => item.id === accompaniment.value);
    if (!rhythm) {
      audio.stop();
      setPlayingLabel();
      return;
    }
    const tracks = prepareRhythm(rhythm, rhythm.meter);
    const enabledTracks = Object.fromEntries(tracks.map((track, index) => [
      index, track.defaultEnabled !== false,
    ]));
    audio.onStep = (step) => {
      if (step < 0) setPlayingLabel();
    };
    await audio.play({
      tracks,
      bpm: Number(bpm.value),
      subdivision: rhythm.subdivision,
      enabledTracks,
    });
    setPlayingLabel();
  };

  accompaniment.onchange = () => {
    audio.stop();
    setPlayingLabel();
  };
  playButton.onclick = () => audio.playing ? audio.stop() : startBacking();
  bindCompletionButtons(app);
}
