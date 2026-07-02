const ACTION_FILTER_STATE_KEY = "roda-lab-action-filters";
const ACTIONS_FAVORITES_KEY = "roda-lab-action-favorites";

// ── Favorites helpers ──

function getFavorites() {
  try {
    return new Set(JSON.parse(localStorage.getItem(ACTIONS_FAVORITES_KEY) || "[]"));
  } catch {
    return new Set();
  }
}

function saveFavorites(favorites) {
  localStorage.setItem(ACTIONS_FAVORITES_KEY, JSON.stringify([...favorites]));
}

function isFavorited(actionKey) {
  return getFavorites().has(actionKey);
}

function toggleFavorite(actionKey) {
  const favs = getFavorites();
  favs.has(actionKey) ? favs.delete(actionKey) : favs.add(actionKey);
  saveFavorites(favs);
  return favs.has(actionKey);
}

// ── GIF path mapping: converts GLB model path → GIF path ──
function normalizeGifPath(gifPath) {
  if (!gifPath) return "";
  return gifPath.startsWith("./") ? gifPath : `./assets/gif/${gifPath}`;
}

function getActionSummary(spec) {
  return spec.group ? `${spec.category} · ${spec.group}` : spec.category;
}

function getFilterCategory(action) {
  return action.summary.split(" · ")[0];
}

function getActionForm(prototypeKeys, action) {
  return prototypeKeys.has(action.key) ? "prototype" : "variant";
}

function getActionFormLabel(action) {
  return action.form === "prototype" ? "原型" : "变体";
}

function normalizeSearchText(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

function escapeAttribute(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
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

function makePlaceholderAction(spec, categoryDescriptions) {
  const summary = getActionSummary(spec);
  const categoryDescription = categoryDescriptions[summary] || categoryDescriptions[spec.category];
  const intro = `${spec.name} 属于"${summary}"。${categoryDescription}`;

  return {
    key: spec.key,
    name: spec.name,
    summary,
    intro,
    variants: [
      {
        key: "placeholder",
        name: "占位",
        description: `${spec.name} 的动画待制作。当前先用于确认分类、名称与教学描述：${categoryDescription}后续会替换为对应动作动画。`,
        gif: "",
      },
    ],
  };
}

function buildActions(data) {
  const { baseActions, actionNameZh, prototypeActionKeys, categoryDescriptions, placeholderActionSpecs, actionOrder } = data;
  const prototypeKeys = new Set(prototypeActionKeys);
  const actionsByKey = new Map();

  baseActions.forEach((action) => {
    actionsByKey.set(action.key, action);
  });

  placeholderActionSpecs.forEach((spec) => {
    const action = makePlaceholderAction(spec, categoryDescriptions);
    if (!actionsByKey.has(action.key)) {
      actionsByKey.set(action.key, action);
    }
  });

  return actionOrder
    .map((key) => actionsByKey.get(key))
    .filter(Boolean)
    .map((action) => ({
      ...action,
      nameZh: actionNameZh[action.key] || "",
      filterCategory: getFilterCategory(action),
      form: getActionForm(prototypeKeys, action),
    }));
}

// ── Public entry ──

export function renderActions({ app, data, id }) {
  const actions = buildActions(data.actions);
  const { actionCategoryFilters, actionFormFilters } = data.actions;

  const showList = () => {
    app.innerHTML = renderActionList(actions, actionCategoryFilters, actionFormFilters);
    bindActionFilters(app, actions, actionCategoryFilters, actionFormFilters);
  };

  const showDetail = (action) => {
    app.innerHTML = renderActionDetail(action);
  };

  if (id) {
    const action = actions.find((item) => item.key === decodeURIComponent(id));
    if (action) {
      showDetail(action);
      return;
    }

    app.innerHTML = `<div class="empty"><h2>没有找到这个动作</h2><p><a class="button primary" href="#actions">返回动作列表</a></p></div>`;
    return;
  }

  showList();
}

// ── List view ──

function renderActionList(actions, categoryFilters, formFilters) {
  const favs = getFavorites();
  return `
    <div class="section-heading">
      <div>
        <p class="eyebrow">MOVIMENTOS</p>
        <h1>动作</h1>
        <p>先选择动作，再进入动画卡片查看 GIF 演示与说明。</p>
        <p class="action-source-credit">动作 GIF 来源：<a href="https://www.youtube.com/watch?v=dmNnFFCZkiw&t=336s" target="_blank" rel="noopener">YouTube @Capoeira Tutorials</a></p>
      </div>
    </div>
    <div class="song-filter-panel action-filter-panel">
      <label class="song-search">
        <span>按动作搜索</span>
        <input id="actionSearch" type="search" placeholder="输入动作名或中文翻译" autocomplete="off">
      </label>
      <div class="filters action-category-filters" aria-label="动作常规分类">
        ${categoryFilters.map(([value, label], index) => `<button class="chip${index === 0 ? " active" : ""}" type="button" data-action-category-filter="${value}">${label}</button>`).join("")}
      </div>
      <div class="filters action-form-filters" aria-label="原型/变体">
        ${formFilters.map(([value, label], index) => `<button class="chip${index === 0 ? " active" : ""}" type="button" data-action-form-filter="${value}">${label}</button>`).join("")}
      </div>
      <div class="filters action-fav-filters" aria-label="收藏筛选">
        <button class="chip" type="button" data-action-fav-filter="all">全部</button>
        <button class="chip" type="button" data-action-fav-filter="favorites">★ 收藏</button>
      </div>
      <div class="song-filter-summary">
        <span id="actionResultCount">${actions.length} 个动作</span>
        <button id="resetActionFilters" type="button">清除筛选</button>
      </div>
    </div>
    <div id="actionResults" class="action-menu" aria-label="动作列表">
      ${actions.map((action) => {
        const favorited = favs.has(action.key);
        return `
        <article class="panel action-list-button" data-action="${action.key}" data-action-category="${escapeAttribute(action.filterCategory)}" data-action-form="${action.form}" data-action-favorited="${favorited ? "1" : "0"}" data-action-search="${escapeAttribute(normalizeSearchText([action.name, action.nameZh, action.summary, action.intro].join(" ")))}">
          <a class="card-link" href="#action/${encodeURIComponent(action.key)}">
            <div class="action-card-topline">
              <span class="tag">${action.summary}</span>
              <span class="tag action-form-tag">${getActionFormLabel(action)}</span>
            </div>
            <strong>${action.name}</strong>
            ${action.nameZh ? `<small class="action-title-zh">${action.nameZh}</small>` : ""}
            <span>${action.intro}</span>
          </a>
          <button class="action-fav-btn${favorited ? " favorited" : ""}" type="button" data-action-key="${action.key}">${favorited ? "★ 已收藏" : "☆ 收藏此动作"}</button>
        </article>`;
      }).join("")}
    </div>
    <div id="actionEmptyState" class="empty song-empty-state" hidden>
      <h2>没有符合条件的动作</h2>
      <p>可以更换分类，或清除搜索词。</p>
    </div>`;
}

// ── Filter binding ──

function bindActionFilters(root, actions, categoryFilters, formFilters) {
  const search = root.querySelector("#actionSearch");
  const categoryChips = Array.from(root.querySelectorAll("[data-action-category-filter]"));
  const formChips = Array.from(root.querySelectorAll("[data-action-form-filter]"));
  const favChips = Array.from(root.querySelectorAll("[data-action-fav-filter]"));
  const resultCount = root.querySelector("#actionResultCount");
  const resultsContainer = root.querySelector("#actionResults");
  const emptyState = root.querySelector("#actionEmptyState");
  const resetButton = root.querySelector("#resetActionFilters");
  const cards = Array.from(root.querySelectorAll(".action-list-button"));
  const savedFilters = readFilterState(ACTION_FILTER_STATE_KEY);

  search.value = savedFilters.query || "";
  const savedCategory = categoryFilters.some(([value]) => value === savedFilters.category)
    ? savedFilters.category
    : "all";
  let activeCategory = savedCategory;
  let activeForm = savedFilters.form || "all";
  let activeFav = "all";

  const syncCategoryChips = () => {
    categoryChips.forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.actionCategoryFilter === activeCategory);
    });
  };
  const syncFormChips = () => {
    formChips.forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.actionFormFilter === activeForm);
    });
  };
  const syncFavChips = () => {
    favChips.forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.actionFavFilter === activeFav);
    });
  };
  syncCategoryChips();
  syncFormChips();
  syncFavChips();

  const applyFilters = (saveState = true) => {
    const query = normalizeSearchText(search.value.trim());
    const currentFavs = getFavorites();
    const visibleCards = cards.filter((card) => {
      const matchesSearch = !query || card.dataset.actionSearch.includes(query);
      const matchesCategory = activeCategory === "all" || card.dataset.actionCategory === activeCategory;
      const matchesForm = activeForm === "all" || card.dataset.actionForm === activeForm;
      const isFav = currentFavs.has(card.dataset.action);
      const matchesFavorites = activeFav !== "favorites" || isFav;
      const visible = matchesSearch && matchesCategory && matchesForm && matchesFavorites;
      card.hidden = !visible;
      // Update fav button state
      const favBtn = card.querySelector(".action-fav-btn");
      if (favBtn) {
        favBtn.textContent = isFav ? "★ 已收藏" : "☆ 收藏此动作";
        favBtn.classList.toggle("favorited", isFav);
      }
      return visible;
    });

    if (saveState) {
      writeFilterState(ACTION_FILTER_STATE_KEY, {
        query: search.value,
        category: activeCategory,
        form: activeForm,
      });
    }

    visibleCards.sort((a, b) => a.querySelector("strong").textContent.localeCompare(b.querySelector("strong").textContent));
    visibleCards.forEach((card) => resultsContainer.appendChild(card));

    resultCount.textContent = `${visibleCards.length} 个动作`;
    emptyState.hidden = visibleCards.length !== 0;
  };

  search.oninput = applyFilters;
  categoryChips.forEach((chip) => {
    chip.onclick = () => {
      activeCategory = chip.dataset.actionCategoryFilter;
      syncCategoryChips();
      applyFilters();
    };
  });
  formChips.forEach((chip) => {
    chip.onclick = () => {
      activeForm = chip.dataset.actionFormFilter;
      syncFormChips();
      applyFilters();
    };
  });
  favChips.forEach((chip) => {
    chip.onclick = () => {
      activeFav = chip.dataset.actionFavFilter;
      syncFavChips();
      applyFilters();
    };
  });
  resetButton.onclick = () => {
    search.value = "";
    activeCategory = "all";
    activeForm = "all";
    activeFav = "all";
    syncCategoryChips();
    syncFormChips();
    syncFavChips();
    localStorage.removeItem(ACTION_FILTER_STATE_KEY);
    applyFilters();
  };

  // Bind star clicks for favorites
  resultsContainer.addEventListener("click", (e) => {
    const favBtn = e.target.closest(".action-fav-btn");
    if (!favBtn) return;
    e.stopPropagation();
    e.preventDefault();
    const actionKey = favBtn.dataset.actionKey;
    const nowFavorited = toggleFavorite(actionKey);
    favBtn.textContent = nowFavorited ? "★ 已收藏" : "☆ 收藏此动作";
    favBtn.classList.toggle("favorited", nowFavorited);
    applyFilters();
  });

  applyFilters(false);
}

// ── Detail view ──

function renderActionDetail(action) {
  const firstVariant = action.variants[0];
  const gifPath = normalizeGifPath(firstVariant.gif);
  return `
    <div class="section-heading action-detail-heading">
      <div>
        <p class="eyebrow">MOVIMENTOS &middot; ${action.summary}</p>
        <h1>${action.name}</h1>
        ${action.nameZh ? `<p class="action-title-zh action-detail-zh">${action.nameZh}</p>` : ""}
        <p>${action.intro}</p>
      </div>
      <a class="button secondary action-back" href="#actions">返回动作列表</a>
    </div>
    <div class="action-grid">
      <article class="panel action-card" data-action="${action.key}" data-gif="${escapeAttribute(gifPath || "")}">
        <div class="action-title-row">
          <div>
            <span class="tag">GIF 演示</span>
            <h2>${action.name}</h2>
            ${action.nameZh ? `<p class="action-title-zh action-card-zh">${action.nameZh}</p>` : ""}
          </div>
          <span class="tag action-form-tag">${getActionFormLabel(action)}</span>
        </div>
        <p class="action-description">${firstVariant.description}</p>
        <div class="action-viewer">
          ${gifPath
            ? `<img src="${gifPath}" alt="${action.name} GIF" class="action-gif" />`
            : `<div class="action-no-gif">暂无 GIF 动画，该动作使用 3D 占位模型。</div>`
          }
          <span class="viewer-badge">${gifPath ? "GIF" : "PLACEHOLDER"}</span>
          ${gifPath ? "" : `<div class="action-loading">GIF 待制作</div>`}
        </div>
      </article>
    </div>`;
}

// ── GIF viewer (replaces Three.js 3D viewer) ──
