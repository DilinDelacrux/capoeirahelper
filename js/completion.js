import { isCompleted, toggleCompleted } from "./store.js";

export function completionButton(key, {
  actionLabel = "标记为已完成",
  doneLabel = "已完成",
} = {}) {
  const done = isCompleted(key);
  return `
    <button
      class="completion-button${done ? " completed" : ""}"
      type="button"
      data-completion-key="${key}"
      data-action-label="${actionLabel}"
      data-done-label="${doneLabel}"
      aria-pressed="${done}"
    >${done ? `✓ ${doneLabel}` : actionLabel}</button>`;
}

export function bindCompletionButtons(root = document) {
  root.querySelectorAll("[data-completion-key]").forEach((button) => {
    const key = button.dataset.completionKey;
    const actionLabel = button.dataset.actionLabel;
    const doneLabel = button.dataset.doneLabel;

    const sync = () => {
      const done = isCompleted(key);
      button.classList.toggle("completed", done);
      button.textContent = done ? `✓ ${doneLabel}` : actionLabel;
      button.setAttribute("aria-pressed", String(done));
      button.closest(".feature-card,.library-card,.learning-article,.song-card")
        ?.classList.toggle("is-completed", done);
    };

    sync();
    button.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      toggleCompleted(key);
      sync();
    };
  });
}
