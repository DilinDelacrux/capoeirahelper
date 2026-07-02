import { PatternPlayer } from "./js/audio.js";
import { loadAppData } from "./js/data.js";
import { createRouter } from "./js/router.js";

const app = document.querySelector("#app");
const installButton = document.querySelector("#installButton");

async function start() {
  try {
    const data = await loadAppData();
    const audio = new PatternPlayer(data.sampleConfig);
    const route = createRouter({ app, data, audio });
    addEventListener("hashchange", route);
    route();
  } catch (error) {
    console.error(error);
    app.innerHTML = `
      <div class="empty">
        <h2>数据加载失败</h2>
        <p>${error.message}</p>
        <button class="chip" type="button" onclick="location.reload()">重新加载</button>
      </div>`;
  }
}

addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  window.deferredInstallPrompt = event;
  installButton.classList.remove("hidden");
});

installButton.onclick = async () => {
  if (!window.deferredInstallPrompt) return;
  window.deferredInstallPrompt.prompt();
  await window.deferredInstallPrompt.userChoice;
  window.deferredInstallPrompt = null;
  installButton.classList.add("hidden");
};

if ("serviceWorker" in navigator) {
  const isLocal = ["127.0.0.1", "localhost"].includes(location.hostname);
  if (isLocal) {
    navigator.serviceWorker.getRegistrations()
      .then((registrations) => registrations.forEach((registration) => registration.unregister()));
    if ("caches" in window) caches.keys().then((keys) => keys.forEach((key) => caches.delete(key)));
  } else {
    navigator.serviceWorker.register("./sw.js").then((registration) => registration.update());
  }
}

start();
