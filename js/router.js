import { renderHome } from "./views/home.js";
import { renderActions } from "./views/actions.js";
import { renderKnowledge } from "./views/knowledge.js";
import { renderMetronome } from "./views/metronome.js";
import { renderRodaTimer } from "./views/roda-timer.js";
import { renderLessonPlanner } from "./views/lesson-planner.js";
import { renderWarmupChecklist } from "./views/warmup-checklist.js";
import { renderBerimbauTuner } from "./views/berimbau-tuner.js";
import { renderRhythm, renderRhythms } from "./views/rhythms.js";
import { renderSong, renderSongs } from "./views/songs.js";

function parseHash() {
  const hash = location.hash.replace(/^#/, "");
  const separator = hash.indexOf("/");
  return separator < 0
    ? { route: hash || "home", id: "" }
    : { route: hash.slice(0, separator), id: hash.slice(separator + 1) };
}

export function createRouter(context) {
  let cleanupView = null;
  const viewContext = {
    ...context,
    setCleanup(cleanup) {
      cleanupView = cleanup;
    },
  };

  const routes = {
    home: () => renderHome(viewContext),
    knowledge: (id) => renderKnowledge({ ...viewContext, id }),
    actions: () => renderActions(viewContext),
    action: (id) => renderActions({ ...viewContext, id }),
    metronome: () => renderMetronome(viewContext),
    rodaTimer: () => renderRodaTimer(viewContext),
    lessonPlanner: () => renderLessonPlanner(viewContext),
    warmupChecklist: () => renderWarmupChecklist(viewContext),
    berimbauTuner: (id) => renderBerimbauTuner({ ...viewContext, id }),
    culture: () => location.replace("#knowledge"),
    rhythms: () => renderRhythms(viewContext),
    rhythm: (id) => renderRhythm({ ...viewContext, id }),
    songs: () => renderSongs(viewContext),
    song: (id) => renderSong({ ...viewContext, id }),
  };

  return () => {
    if (cleanupView) cleanupView();
    cleanupView = null;
    context.audio.stop();
    context.app.classList.remove("hide-english", "hide-chinese");
    const { route, id } = parseHash();
    document.querySelectorAll(".bottom-nav a").forEach((link) => {
      const activeRoute = route === "song" ? "songs" : route === "rhythm" ? "rhythms" : route === "action" ? "actions" : (route === "metronome" || route === "rodaTimer") ? "home" : route;
      link.classList.toggle("active", link.dataset.route === activeRoute);
    });
    (routes[route] || routes.home)(id);
    scrollTo({ top: 0, behavior: "instant" });
  };
}
