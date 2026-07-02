async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response.json();
}

async function loadKnowledge() {
  const index = await loadJson("./assets/data/knowledge.json?v=10");
  const chapters = await Promise.all(index.chapters.map(async (chapter) => {
    if (!chapter.bodyAsset) return chapter;
    const article = await loadJson(`${chapter.bodyAsset}?v=1`);
    return {
      ...chapter,
      body: article.body,
    };
  }));

  return {
    ...index,
    chapters,
  };
}

export async function loadAppData() {
  const [rhythms, sampleConfig, songs, actions, knowledge, knowledgeCards] = await Promise.all([
    loadJson("./assets/data/rhythms.json?v=10"),
    loadJson("./assets/data/samples.json?v=10"),
    loadJson("./assets/data/songs.json?v=10"),
    loadJson("./assets/data/actions.json?v=3"),
    loadKnowledge(),
    loadJson("./assets/data/knowledge-cards.json?v=1"),
  ]);

  return {
    rhythms: rhythms.filter((rhythm) => rhythm.family !== "Hidden"),
    accompaniments: rhythms.filter((rhythm) => rhythm.family === "Hidden"),
    sampleConfig,
    songs,
    actions,
    knowledge,
    knowledgeCards,
  };
}