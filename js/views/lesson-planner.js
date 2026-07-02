const LESSON_PLAN_KEY = "roda-lab-lesson-plan";

const DEFAULT_ITEMS = [
  { title: "热身与关节活动", minutes: 10, note: "手腕、肩、髋、膝、踝和核心。", done: false },
  { title: "Ginga 基础", minutes: 10, note: "保持三角步、护脸和重心切换。", done: false },
  { title: "两人 sequence", minutes: 15, note: "用慢速配合进攻、防守和退出。", done: false },
  { title: "节奏与唱歌", minutes: 10, note: "跟随固定节拍练习领唱与回应。", done: false },
  { title: "Roda 与复盘", minutes: 15, note: "短轮换，结束后记录一个观察。", done: false },
];

function readPlan() {
  try {
    const saved = JSON.parse(localStorage.getItem(LESSON_PLAN_KEY) || "[]");
    return saved.length ? saved : DEFAULT_ITEMS;
  } catch {
    return DEFAULT_ITEMS;
  }
}

function savePlan(items) {
  localStorage.setItem(LESSON_PLAN_KEY, JSON.stringify(items));
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatTime(totalSeconds) {
  const seconds = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function itemCard(item, index, activeIndex) {
  return `
    <article class="lesson-item${item.done ? " is-done" : ""}${index === activeIndex ? " is-active" : ""}" data-index="${index}" draggable="true">
      <button class="lesson-drag" type="button" aria-label="拖动排序">☰</button>
      <label class="lesson-check">
        <input type="checkbox" data-lesson-done ${item.done ? "checked" : ""}>
        <span></span>
      </label>
      <div>
        <div class="lesson-item-topline">
          <input class="lesson-title" type="text" value="${escapeHtml(item.title)}" data-lesson-title aria-label="项目名称">
          <input class="lesson-minutes" type="number" min="1" max="180" value="${Number(item.minutes) || 1}" data-lesson-minutes aria-label="分钟">
        </div>
        <textarea class="lesson-note" rows="2" data-lesson-note aria-label="备注">${escapeHtml(item.note)}</textarea>
      </div>
      <button class="lesson-delete" type="button" data-lesson-delete aria-label="删除">×</button>
    </article>`;
}

export function renderLessonPlanner({ app, setCleanup }) {
  let items = readPlan().map((item) => ({ ...item }));
  let running = false;
  let activeIndex = 0;
  let remaining = 0;
  let timer = null;
  let draggedIndex = null;

  const persist = () => savePlan(items);
  const currentItem = () => items[activeIndex];
  const totalMinutes = () => items.reduce((sum, item) => sum + (Number(item.minutes) || 0), 0);

  const stopTimer = () => {
    if (timer) window.clearInterval(timer);
    timer = null;
  };

  const setActive = (index) => {
    activeIndex = Math.max(0, Math.min(index, items.length - 1));
    remaining = (Number(currentItem()?.minutes) || 0) * 60;
  };

  const finishCurrent = () => {
    if (!currentItem()) return;
    currentItem().done = true;
    if (activeIndex < items.length - 1) {
      setActive(activeIndex + 1);
      persist();
      render();
      return;
    }
    running = false;
    stopTimer();
    persist();
    render();
  };

  const tick = () => {
    remaining -= 1;
    if (remaining <= 0) finishCurrent();
    else updateRunner();
  };

  const start = () => {
    if (!items.length) return;
    if (!currentItem()) setActive(0);
    if (!remaining) setActive(activeIndex);
    running = true;
    stopTimer();
    timer = window.setInterval(tick, 1000);
    render();
  };

  const pause = () => {
    running = false;
    stopTimer();
    render();
  };

  const resetRun = () => {
    running = false;
    stopTimer();
    activeIndex = 0;
    remaining = items.length ? (Number(items[0].minutes) || 0) * 60 : 0;
    render();
  };

  const updateRunner = () => {
    const time = app.querySelector("#lessonRunTime");
    const title = app.querySelector("#lessonRunTitle");
    const progress = app.querySelector("#lessonRunProgress");
    if (time) time.textContent = formatTime(remaining);
    if (title) title.textContent = currentItem()?.title || "无项目";
    if (progress) progress.textContent = items.length ? `${activeIndex + 1} / ${items.length}` : "0 / 0";
  };

  const render = () => {
    const done = items.filter((item) => item.done).length;
    const item = currentItem();
    app.innerHTML = `
      <div class="section-heading lesson-heading">
        <div>
          <p class="eyebrow">LESSON PLAN</p>
          <h1>课程清单</h1>
          <p>拖动调整顺序，点击开始后按每项时长自动推进。</p>
        </div>
        <div class="lesson-summary"><strong>${totalMinutes()}</strong><span>分钟</span><small>${done}/${items.length} 完成</small></div>
      </div>

      <section class="lesson-layout">
        <div class="panel lesson-panel">
          <div class="lesson-runner">
            <div><span id="lessonRunProgress">${items.length ? `${activeIndex + 1} / ${items.length}` : "0 / 0"}</span><strong id="lessonRunTitle">${escapeHtml(item?.title || "无项目")}</strong></div>
            <time id="lessonRunTime">${formatTime(remaining || (Number(item?.minutes) || 0) * 60)}</time>
            <div class="lesson-run-actions">
              <button class="button primary" id="startLessonRun" type="button">${running ? "暂停" : "开始"}</button>
              <button class="ghost" id="resetLessonRun" type="button">重置计时</button>
            </div>
          </div>
          <div class="lesson-toolbar">
            <button class="button primary" id="addLessonItem" type="button">添加项目</button>
            <button class="ghost" id="resetLessonPlan" type="button">恢复默认</button>
            <button class="ghost" id="clearDoneLessonItems" type="button">清除已完成</button>
          </div>
          <div class="lesson-list" id="lessonList">
            ${items.length ? items.map((entry, index) => itemCard(entry, index, activeIndex)).join("") : `<div class="empty">暂无项目</div>`}
          </div>
        </div>
        <aside class="panel lesson-presets">
          <h2>快速添加</h2>
          <button type="button" data-preset="热身" data-minutes="8">热身 8 分钟</button>
          <button type="button" data-preset="动作技术" data-minutes="12">动作技术 12 分钟</button>
          <button type="button" data-preset="音乐练习" data-minutes="10">音乐练习 10 分钟</button>
          <button type="button" data-preset="Roda" data-minutes="15">Roda 15 分钟</button>
        </aside>
      </section>`;
  };

  const rerender = () => {
    persist();
    render();
  };

  const onInput = (event) => {
    const card = event.target.closest("[data-index]");
    if (!card) return;
    const item = items[Number(card.dataset.index)];
    if (!item) return;
    if (event.target.matches("[data-lesson-title]")) item.title = event.target.value;
    if (event.target.matches("[data-lesson-note]")) item.note = event.target.value;
    if (event.target.matches("[data-lesson-minutes]")) {
      item.minutes = Math.max(1, Number(event.target.value) || 1);
      if (Number(card.dataset.index) === activeIndex && !running) remaining = item.minutes * 60;
    }
    persist();
    updateRunner();
  };

  const onChange = (event) => {
    const card = event.target.closest("[data-index]");
    if (!card || !event.target.matches("[data-lesson-done]")) return;
    items[Number(card.dataset.index)].done = event.target.checked;
    rerender();
  };

  const onClick = (event) => {
    if (event.target.id === "startLessonRun") {
      running ? pause() : start();
      return;
    }
    if (event.target.id === "resetLessonRun") {
      resetRun();
      return;
    }
    if (event.target.id === "addLessonItem") {
      items.push({ title: "自定义练习", minutes: 10, note: "", done: false });
      if (items.length === 1) setActive(0);
      rerender();
      return;
    }
    if (event.target.id === "resetLessonPlan") {
      items = DEFAULT_ITEMS.map((entry) => ({ ...entry }));
      setActive(0);
      rerender();
      return;
    }
    if (event.target.id === "clearDoneLessonItems") {
      items = items.filter((entry) => !entry.done);
      setActive(Math.min(activeIndex, items.length - 1));
      rerender();
      return;
    }
    const preset = event.target.dataset.preset;
    if (preset) {
      items.push({ title: preset, minutes: Number(event.target.dataset.minutes) || 10, note: "", done: false });
      if (items.length === 1) setActive(0);
      rerender();
      return;
    }
    const deleteButton = event.target.closest("[data-lesson-delete]");
    if (deleteButton) {
      const card = deleteButton.closest("[data-index]");
      items.splice(Number(card.dataset.index), 1);
      setActive(Math.min(activeIndex, items.length - 1));
      rerender();
    }
  };

  const onDragStart = (event) => {
    const card = event.target.closest("[data-index]");
    if (!card) return;
    draggedIndex = Number(card.dataset.index);
    event.dataTransfer.effectAllowed = "move";
  };

  const onDragOver = (event) => {
    if (event.target.closest(".lesson-item")) event.preventDefault();
  };

  const onDrop = (event) => {
    const card = event.target.closest("[data-index]");
    if (!card || draggedIndex === null) return;
    event.preventDefault();
    const dropIndex = Number(card.dataset.index);
    if (dropIndex === draggedIndex) return;
    const [moved] = items.splice(draggedIndex, 1);
    items.splice(dropIndex, 0, moved);
    if (activeIndex === draggedIndex) activeIndex = dropIndex;
    else if (draggedIndex < activeIndex && dropIndex >= activeIndex) activeIndex -= 1;
    else if (draggedIndex > activeIndex && dropIndex <= activeIndex) activeIndex += 1;
    draggedIndex = null;
    rerender();
  };

  setActive(0);
  app.addEventListener("input", onInput);
  app.addEventListener("change", onChange);
  app.addEventListener("click", onClick);
  app.addEventListener("dragstart", onDragStart);
  app.addEventListener("dragover", onDragOver);
  app.addEventListener("drop", onDrop);
  setCleanup(() => {
    stopTimer();
    app.removeEventListener("input", onInput);
    app.removeEventListener("change", onChange);
    app.removeEventListener("click", onClick);
    app.removeEventListener("dragstart", onDragStart);
    app.removeEventListener("dragover", onDragOver);
    app.removeEventListener("drop", onDrop);
  });

  render();
}
