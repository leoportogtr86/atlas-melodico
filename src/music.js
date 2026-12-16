const TUNING = [64, 59, 55, 50, 45, 40]; // Da 1ª à 6ª corda.
export const STRINGS = ['E', 'B', 'G', 'D', 'A', 'E'];
export const KEYS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
export const keyLabel = ['Dó', 'Ré♭', 'Ré', 'Mi♭', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Lá♭', 'Lá', 'Si♭', 'Si'];
export const noteName = midi => KEYS[midi % 12] + (Math.floor(midi / 12) - 1);
export const frequency = midi => 440 * 2 ** ((midi - 69) / 12);
export function transpose(offsets, key) {
  const root = 60 + key;
  const octave = root + Math.max(...offsets) > TUNING[0] + 17 ? -12 : 0;
  return offsets.map(offset => root + octave + offset);
}

export function events(notes, beats, bpm) {
  let time = 0;
  return notes.map((midi, index) => {
    const duration = beats[index] * 60 / bpm;
    const event = {midi, time, duration};
    time += duration;
    return event;
  });
}

export function fingering(notes) {
  // Busca o melhor caminho global por custo de trocas de corda e deslocamento.
  // Trabalha só com casas 0–17; em empate, favorece a região das casas 3–9.
  const layers = notes.map(midi => TUNING.flatMap((open, string) => {
    const fret = midi - open;
    return fret >= 0 && fret <= 17 ? [{string, fret}] : [];
  }));
  let states = [{cost: 0, path: []}];
  for (const layer of layers) {
    states = layer.map(position => states.reduce((best, state) => {
      const prev = state.path.at(-1);
      const shift = prev ? Math.abs(prev.fret - position.fret) : 0;
      const cross = prev ? Math.abs(prev.string - position.string) : 0;
      const cost = state.cost + shift * 1.3 + cross * 0.75 + Math.max(0, position.fret - 9) * 0.15;
      return cost < best.cost ? {cost, path: [...state.path, position]} : best;
    }, {cost: Infinity, path: []}));
  }
  return states.reduce((best, state) => state.cost < best.cost ? state : best, {cost: Infinity, path: []}).path;
}

export function contour(pitches, beats, width, height, pad) {
  const low = Math.min(...pitches), high = Math.max(...pitches);
  const range = Math.max(4, high - low);
  const center = (low + high) / 2;
  const span = beats.slice(0, -1).reduce((a,b) => a + b, 0) || 1;
  let elapsed = 0;
  return pitches.map((pitch, i) => {
    const point = {x: pad + elapsed / span * (width - pad * 2),
      y: height / 2 + (center - pitch) / range * (height - pad * 2)};
    elapsed += beats[i];
    return point;
  });
}
