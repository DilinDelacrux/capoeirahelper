import { bindCompletionButtons, completionButton } from "../completion.js";

const FEATURE_CARDS = [
  { type: "knowledge", sourceKey: "intro-capoeira" },
  {
    type: "action",
    href: "#action/ginga",
    category: "动作",
    title: "Ginga",
    body: "从最基础的摇摆步开始，理解重心切换、三角步伐和上身防护，这是多数进攻、防守与移动的共同入口。",
    completionKey: "action-ginga",
    actionLabel: "标记为已练习",
    doneLabel: "已练习",
  },
  {
    type: "song",
    href: "#song/oi-sim-sim-sim-oi-nao-nao-nao",
    category: "歌曲",
    title: "Oi Sim, Sim, Sim",
    body: "短句清晰、重复度高，适合第一次练习领唱与合唱的呼应关系。",
    completionKey: "song-oi-sim-sim-sim-oi-nao-nao-nao",
    actionLabel: "收藏这首歌",
    doneLabel: "已收藏",
  },
  {
    type: "rhythm",
    href: "#rhythm/angola",
    category: "节奏",
    title: "Angola 基础节奏",
    body: "使用分轨播放和 BPM 调节理解基本脉冲。",
    completionKey: "rhythm-angola",
    actionLabel: "标记为已掌握",
    doneLabel: "已掌握",
  },
];

const TOOL_CARDS = [
  {
    href: "#berimbauTuner",
    label: "打开 Berimbau 调音器",
    icon: "♪",
    title: "Berimbau 调音器",
    body: "按同 toque 选和弦、不同 toque 选相邻的规则，播放三把 berimbau 的参考音并做听感检查。",
  },
  {
    href: "#metronome",
    label: "打开节拍器",
    icon: "♩",
    title: "节拍器",
    body: "用于设定稳定 BPM、重拍提示和基础拍号，辅助 Ginga、踢腿、唱歌和节奏练习。",
  },
  {
    href: "#lessonPlanner",
    label: "打开课程清单",
    icon: "▤",
    title: "课程清单",
    body: "用于预设一节课的时间结构，训练时逐项勾选并自动统计总时长。",
  },
  {
    href: "#rodaTimer",
    label: "打开 Roda 换人计时",
    icon: "↻",
    title: "Roda 换人计时",
    body: "设置每轮游戏时长、换人间隔和结束提醒，适合小组 roda 或课堂轮换。",
  },
  {
    href: "#warmupChecklist",
    label: "打开热身动作清单",
    icon: "✓",
    title: "热身动作清单",
    body: "按手腕、肩背、髋腿、膝踝、核心和专项启动逐项检查，适合训练前完整热身。",
  }
];

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getKnowledgeCard(data, key) {
  return data.knowledgeCards?.cards?.find((card) => card.key === key);
}

function getKnowledgeChapter(data, key) {
  return data.knowledge?.chapters?.find((chapter) => chapter.key === key);
}

function resolveFeatureCard(card, data) {
  if (card.type !== "knowledge") return card;
  const source = getKnowledgeCard(data, card.sourceKey);
  if (!source) {
    return {
      type: "knowledge",
      href: "#knowledge",
      category: "知识",
      title: "知识卡片",
      body: "知识卡片内容暂未配置。",
      completionKey: `knowledge-${card.sourceKey}`,
      actionLabel: "标记为已读",
      doneLabel: "已读",
    };
  }

  const chapter = getKnowledgeChapter(data, source.chapterKey || source.key);

  return {
    type: "knowledge",
    href: chapter ? `#knowledge/${encodeURIComponent(chapter.key)}` : source.href,
    category: chapter?.category || source.category,
    title: chapter?.title || source.title,
    body: chapter?.summary || source.body,
    completionKey: source.completionKey || chapter?.key,
    actionLabel: source.actionLabel || "标记为已读完",
    doneLabel: source.doneLabel || "已读完",
  };
}

function renderFeatureCard(card) {
  const className = ["feature-card"];
  if (card.type === "song") className.push("song-feature-card");
  if (card.type === "rhythm") className.push("rhythm-card");

  return `
        <article class="${className.join(" ")}">
          <a class="card-link" href="${escapeHtml(card.href)}">
            <span class="tag">${escapeHtml(card.category)}</span>
            <h3>${escapeHtml(card.title)}</h3>
            <p>${escapeHtml(card.body)}</p>
            ${card.type === "song" ? `<div class="song-wave" aria-hidden="true">♪ · ♪♪ · ♪</div>` : ""}
            ${card.type === "rhythm" ? `<div class="mini-grid"></div>` : ""}
          </a>
          ${completionButton(card.completionKey, {
            actionLabel: card.actionLabel,
            doneLabel: card.doneLabel,
          })}
        </article>`;
}

function renderToolCard(card) {
  return `
        <a class="learning-card" href="${escapeHtml(card.href || "#home")}" aria-label="${escapeHtml(card.label)}">
          <span class="learning-icon">${escapeHtml(card.icon)}</span>
          <h3>${escapeHtml(card.title)}</h3>
          <p>${escapeHtml(card.body)}</p>
        </a>`;
}

export function renderHome({ app, data }) {
  const featureCards = FEATURE_CARDS
    .map((card) => resolveFeatureCard(card, data))
    .map(renderFeatureCard)
    .join("");
  const toolCards = TOOL_CARDS.map(renderToolCard).join("");

  app.innerHTML = `
    <section class="hero">
      <div>
        <p class="eyebrow">认识文化 · 理解音乐 · 辅助练习</p>
        <h1>从认识卡波耶拉开始</h1>
        <p>学习必要的历史、音乐、礼仪与术语，并使用节奏工具辅助日常练习。</p>
        <div class="hero-actions">
          <a class="button primary" href="#songs">开始歌曲练习</a>
          <a class="button secondary" href="#rhythms">打开节奏工具</a>
        </div>
      </div>
      <div class="hero-orbit" aria-hidden="true"><span>APRENDER</span></div>
    </section>

    <section>
      <div class="section-heading">
        <div><p class="eyebrow">开始练习</p><h2>从一项具体内容开始</h2></div>
      </div>
      <div class="feature-grid">${featureCards}
      </div>
    </section>

    <section class="learning-section">
      <div class="section-heading">
        <div><p class="eyebrow">额外工具</p><h2>辅助练习</h2></div>
      </div>
      <div class="learning-grid">${toolCards}
      </div>
    </section>`;

  bindCompletionButtons(app);
}
