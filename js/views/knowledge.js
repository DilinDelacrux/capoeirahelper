import { bindCompletionButtons, completionButton } from "../completion.js";

const KNOWLEDGE_CATEGORIES = [
  "全部",
  "历史",
  "文化",
  "Roda",
  "葡语入门",
  "歌曲与音乐",
];

const KNOWLEDGE_FILTER_STATE_KEY = "roda-lab-knowledge-filters";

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

export function renderKnowledge({ app, data, id }) {
  const chapters = data.knowledge.chapters;
  const savedFilters = readFilterState(KNOWLEDGE_FILTER_STATE_KEY);
  let activeCategory = savedFilters.category || "全部";
  let activeReadFilter = savedFilters.readFilter || "all";

  const showList = () => {
    app.innerHTML = renderKnowledgeList(chapters, activeCategory, activeReadFilter);

    const categoryChips = Array.from(app.querySelectorAll("[data-knowledge-category]"));
    categoryChips.forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.knowledgeCategory === activeCategory);
      chip.onclick = () => {
        activeCategory = chip.dataset.knowledgeCategory;
        writeFilterState(KNOWLEDGE_FILTER_STATE_KEY, { category: activeCategory, readFilter: activeReadFilter });
        showList();
      };
    });

    const readChips = Array.from(app.querySelectorAll("[data-knowledge-read-filter]"));
    readChips.forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.knowledgeReadFilter === activeReadFilter);
      chip.onclick = () => {
        activeReadFilter = chip.dataset.knowledgeReadFilter;
        writeFilterState(KNOWLEDGE_FILTER_STATE_KEY, { category: activeCategory, readFilter: activeReadFilter });
        showList();
      };
    });

    // Filter visibility
    app.querySelectorAll(".knowledge-list-button").forEach((card) => {
      const matchesCategory = activeCategory === "全部" || card.dataset.category === activeCategory;
      const isRead = card.querySelector("[data-completion-key]")?.getAttribute("aria-pressed") === "true";
      const matchesRead = activeReadFilter === "all"
        || (activeReadFilter === "read" && isRead)
        || (activeReadFilter === "unread" && !isRead);
      card.hidden = !matchesCategory || !matchesRead;
    });


    bindCompletionButtons(app);
    // Re-apply read filter after completion buttons synced
    app.querySelectorAll("[data-completion-key]").forEach((button) => {
      button.addEventListener("click", () => {
        setTimeout(() => {
          app.querySelectorAll(".knowledge-list-button").forEach((card) => {
            const matchesCategory = activeCategory === "全部" || card.dataset.category === activeCategory;
            const isRead = card.querySelector("[data-completion-key]")?.getAttribute("aria-pressed") === "true";
            const matchesRead = activeReadFilter === "all"
              || (activeReadFilter === "read" && isRead)
              || (activeReadFilter === "unread" && !isRead);
            card.hidden = !matchesCategory || !matchesRead;
          });
        }, 0);
      });
    });
  };

  const showDetail = (chapter) => {
    app.innerHTML = renderKnowledgeDetail(chapter);
    bindCompletionButtons(app);
  };

  // If a specific chapter key is provided via URL, open it directly
  if (id) {
    const chapter = chapters.find((item) => item.key === id);
    if (chapter) {
      showDetail(chapter);
      return;
    }
  }

  showList();
}

function renderKnowledgeList(chapters, activeCategory, activeReadFilter) {
  return `
    <div class="section-heading">
      <div>
        <p class="eyebrow">CONHECIMENTO</p>
        <h1>知识</h1>
        <p>先选择知识主题，再进入具体卡片阅读。这里将逐步整理历史、文化、Roda 与训练等内容。</p>
      </div>
    </div>
    <div class="filters knowledge-categories" aria-label="知识分类">
      ${KNOWLEDGE_CATEGORIES.map((cat) => `<button class="chip${cat === activeCategory ? " active" : ""}" type="button" data-knowledge-category="${cat}">${cat}</button>`).join("")}
    </div>
    <div class="filters knowledge-read-filters" aria-label="阅读状态" style="margin-top:10px">
      <button class="chip${activeReadFilter === "all" ? " active" : ""}" type="button" data-knowledge-read-filter="all">全部</button>
      <button class="chip${activeReadFilter === "read" ? " active" : ""}" type="button" data-knowledge-read-filter="read">已读完</button>
      <button class="chip${activeReadFilter === "unread" ? " active" : ""}" type="button" data-knowledge-read-filter="unread">未读</button>
    </div>
    <div class="song-filter-summary" style="margin-top:14px">
      <span id="knowledgeResultCount">${chapters.length} 篇文章</span>
    </div>
    <div class="knowledge-menu" aria-label="知识主题列表">
      ${chapters.map((chapter) => `
        <div class="panel knowledge-list-button" data-chapter="${chapter.key}" data-category="${chapter.category}">
          <a class="knowledge-card-link" href="#knowledge/${encodeURIComponent(chapter.key)}">
            <span class="tag">${chapter.category}</span>
          <strong>${chapter.title}</strong>
            <span>${chapter.summary}</span>
          </a>
          ${completionButton(chapter.key, {
            actionLabel: "标记为已读完",
            doneLabel: "已读完",
          })}
        </div>`).join("")}
    </div>`;
}

function renderKnowledgeDetail(chapter) {
  return `
    <div class="section-heading knowledge-detail-heading">
      <div>
        <p class="eyebrow">CONHECIMENTO · ${chapter.category}</p>
        <h1>${chapter.title}</h1>
        <p>${chapter.summary}</p>
      </div>
      <a class="ghost knowledge-back" href="#knowledge">返回知识列表</a>
    </div>
    <article class="panel learning-article knowledge-detail-card">
      <span class="tag">${chapter.category}</span>
      <h2>${chapter.title}</h2>
      <div class="chapter-body">${chapter.body}</div>
      ${completionButton(chapter.key, {
        actionLabel: "标记为已读完",
        doneLabel: "已读完",
      })}
    </article>`;
}
