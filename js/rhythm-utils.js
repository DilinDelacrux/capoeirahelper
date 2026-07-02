export function transformSteps(steps, defaultMeter, targetMeter) {
  if (defaultMeter === targetMeter) return steps;
  const ratio = parseInt(defaultMeter, 10) / parseInt(targetMeter, 10);
  if (ratio === 1) return steps;

  const result = [];
  const newLength = Math.round(steps.length / ratio);
  for (let index = 0; index < newLength; index += 1) {
    const start = index * ratio;
    const end = Math.min(Math.ceil((index + 1) * ratio), steps.length);
    result.push(steps.slice(Math.floor(start), end).find((step) => step !== "-") || "-");
  }
  return result;
}

export function countLabels(rhythm, meter, offset = 0) {
  if (rhythm.stepLabels?.length) return rhythm.stepLabels;
  const beats = Number((meter || rhythm.meter).split("/")[0]);
  const parts = rhythm.subdivision === 4
    ? ["", "e", "&", "a"]
    : rhythm.subdivision === 3 ? ["", "&", "a"] : ["", "&"];
  const labels = [];
  for (let beat = 1; beat <= beats; beat += 1) {
    parts.forEach((part) => labels.push(`${beat}${part}`));
  }
  if (!offset) return labels;
  const shift = offset * rhythm.subdivision;
  return [...labels.slice(shift), ...labels.slice(0, shift)];
}

export function prepareRhythm(rhythm, meter = rhythm.meter) {
  if (rhythm.stepDurations?.length) return rhythm.tracks;
  const rawSteps = rhythm.tracks[0].steps.length;
  const beatUnit = (rhythm.meter || "4/4").split("/")[1];
  const sourceMeter = `${rawSteps / rhythm.subdivision}/${beatUnit}`;
  return rhythm.tracks.map((track) => ({
    ...track,
    steps: transformSteps(track.steps, sourceMeter, meter),
  }));
}
