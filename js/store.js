const STORAGE_KEY = "roda-completed";

export const store = {
  completed: JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"),
};

export function isCompleted(key) {
  return Boolean(store.completed[key]);
}

export function toggleCompleted(key) {
  store.completed[key] = !store.completed[key];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store.completed));
  return store.completed[key];
}
