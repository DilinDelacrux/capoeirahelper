const TRACK_PREFIX = {
  Gunga: "berimbau-gunga",
  Médio: "berimbau-medio",
  Viola: "berimbau-viola",
  Pandeiro: "pandeiro",
  Caxixi: "caxixi",
  Clap: "clap",
  Agogô: "agogo",
  "金属Agogô": "agogom",
  "Reco-reco": "reco-reco",
  Atabaque: "atabaque",
};

export class PatternPlayer {
  constructor(sampleConfig) {
    this.sampleConfig = sampleConfig;
    this.buffers = {};
    this.timer = null;
    this.context = null;
    this.currentStep = -1;
    this.onStep = null;
    this.sampleLookup = {};

    Object.entries(sampleConfig).forEach(([key, config]) => {
      const prefix = key.replace(/-[^-]+$/, "");
      const trackName = Object.entries(TRACK_PREFIX)
        .find(([, value]) => value === prefix)?.[0];
      if (trackName && config.token) {
        this.sampleLookup[`${trackName}:${config.token}`] = key;
      }
    });
    this.sampleLookup["Pandeiro:MB"] = this.sampleLookup["Pandeiro:DB"];
  }

  async load() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    this.context ||= new AudioContext();
    await Promise.all(Object.entries(this.sampleConfig).map(async ([key, config]) => {
      if (!config.path || this.buffers[key]) return;
      const response = await fetch(config.path);
      if (!response.ok) throw new Error(`无法加载音频：${config.path}`);
      this.buffers[key] = await this.context.decodeAudioData(await response.arrayBuffer());
    }));
    if (this.context.state === "suspended") await this.context.resume();
  }

  playHit(track, token, when) {
    const sampleKey = this.sampleLookup[`${track.name}:${token}`] || "clap";
    const buffer = this.buffers[sampleKey];
    if (!buffer) return;
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    gain.gain.value = this.sampleConfig[sampleKey]?.gain ?? 0.72;
    source.buffer = buffer;
    source.connect(gain).connect(this.context.destination);
    source.start(when);
  }

  async play({ tracks, bpm, subdivision, stepDurations, enabledTracks }) {
    await this.load();
    this.stop();
    const steps = tracks[0].steps.length;

    const tick = () => {
      this.currentStep = (this.currentStep + 1) % steps;
      const now = this.context.currentTime;
      tracks.forEach((track, index) => {
        const token = track.steps[this.currentStep];
        if (enabledTracks[index] && token !== "-") this.playHit(track, token, now);
      });
      this.onStep?.(this.currentStep);
    };

    const stepDuration = (step) => (
      stepDurations?.[step] ?? (1 / subdivision)
    );

    const schedule = () => {
      const delay = 60000 / bpm * stepDuration(this.currentStep);
      this.timer = window.setTimeout(() => {
        tick();
        schedule();
      }, delay);
    };

    tick();
    schedule();
  }

  stop() {
    if (this.timer) window.clearTimeout(this.timer);
    this.timer = null;
    this.currentStep = -1;
    this.onStep?.(-1);
  }

  get playing() {
    return Boolean(this.timer);
  }
}
