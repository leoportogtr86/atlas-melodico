export const SCALES = [
  ['Maior', [0, 2, 4, 5, 7, 9, 11]],
  ['Menor natural', [0, 2, 3, 5, 7, 8, 10]],
  ['Dórico', [0, 2, 3, 5, 7, 9, 10]],
  ['Mixolídio', [0, 2, 4, 5, 7, 9, 10]],
  ['Pentatônica maior', [0, 2, 4, 7, 9]],
  ['Pentatônica menor', [0, 3, 5, 7, 10]],
  ['Blues menor', [0, 3, 5, 6, 7, 10]],
];

const majorFamily = [
  ['Degraus', 'Siga os graus vizinhos e mantenha o ataque regular ao trocar de corda.', [
    [0, 1, 2, 3, 4, 3, 2, 1], [0, 1, 2, 3, 2, 3, 4, 5], [0, -1, -2, -3, -2, -1, 0, 1],
  ]],
  ['Saltos', 'Ouça o intervalo antes de tocar. Não deixe a corda anterior soar junto com a próxima.', [
    [0, 2, 1, 3, 2, 4, 3, 5], [0, 3, 1, 4, 2, 5, 3, 2], [0, 4, 2, 5, 3, 1, -1, 0],
  ]],
  ['Células', 'Pense em pequenos grupos de notas. Acentue a primeira nota de cada grupo.', [
    [0, 1, 2, 1, 2, 3, 2, 3, 4], [0, 2, 1, 1, 3, 2, 2, 4, 3], [0, -1, -2, 0, -1, -2, 1, 0, -1],
  ]],
  ['Nota pedal', 'Faça a nota repetida soar como um ponto de apoio. Destaque as notas que mudam.', [
    [0, 2, 0, 3, 0, 4, 0, 2], [0, 3, 0, 2, 0, -1, 0, 1], [0, -2, 0, -3, 0, -1, 0, 2],
  ]],
  ['Arcos', 'Imagine a frase subindo até um pico. Cresça no ataque e alivie na descida.', [
    [0, 1, 3, 5, 4, 2, 1, 0], [0, 2, 5, 4, 3, 2, 1, 0], [0, 1, 2, 4, 6, 4, 2, 0],
  ]],
  ['Aproximações', 'Trate a nota a um semitom do alvo como passagem. Faça o repouso ficar claro.', [
    [0, 2, 2, 4, 4, 3, 3, 2], [0, 1, 1, 3, 3, 4, 4, 3], [0, -2, -2, -1, -1, 2, 2, 0],
  ]],
  ['Resoluções', 'Experimente segurar a última nota. Ouça como voltar à tônica muda a sensação da frase.', [
    [0, 1, 3, 4, 3, 2, 1, 0], [0, 2, 4, 2, -2, -1, 1, 0], [0, 3, 2, 5, 3, 1, -1, 0],
  ]],
];

export const FAMILIES = majorFamily.map(([label, tip]) => ({label, tip}));

// Durações em tempos; o eixo horizontal dos diagramas acompanha esses valores.
const rhythms = [
  ['Colcheias', [0.5]],
  ['Longa–curta', [0.75, 0.25, 0.5, 0.5]],
  ['Curta–longa', [0.25, 0.75, 0.5, 0.5]],
  ['Pulso em grupos', [0.5, 0.25, 0.25]],
  ['Repouso final', [0.5]],
];
const directions = ['Ida e volta', 'Espelho', 'Retorno'];
const degree = (steps, i) => steps[(i % steps.length + steps.length) % steps.length]
  + 12 * Math.floor(i / steps.length);

function phrase(steps, family, shape, direction, start, rhythm) {
  const input = majorFamily[family][2][shape];
  const degrees = direction === 0 ? input : direction === 1 ? input.map(n => -n) : [...input].reverse();
  const deduced = degrees.map((n, i) => {
    if (family === 6 && i === degrees.length - 1) return 0;
    const resolved = degree(steps, n + start);
    if (family !== 5) return resolved;
    return i % 2 ? resolved : degree(steps, (degrees[i + 1] ?? n) + start) + (direction === 1 ? 1 : -1);
  });
  const [groove, pulses] = rhythms[rhythm];
  const beats = deduced.map((_, i) => rhythm === 4 && i === deduced.length - 1 ? 1.5 : pulses[i % pulses.length]);
  return {offsets: deduced, beats, groove};
}

function createCatalog() {
  const used = new Set();
  const buckets = SCALES.flatMap(([scale, steps], scaleIndex) => FAMILIES.map(({label, tip}, family) => {
    const result = [];
    const target = family < 3 ? 21 : 20;
    for (let i = 0; i < 45 && result.length < target; i++) {
      // Mudam-se os contornos antes de repetir a mesma célula com outro ritmo.
      const shape = i % 3;
      const direction = Math.floor(i / 3) % 3;
      const start = [0, 1, 2, -1, 3][Math.floor(i / 9) % 5];
      const rhythm = result.length % rhythms.length;
      const data = phrase(steps, family, shape, direction, start, rhythm);
      const key = data.offsets.join(',');
      if (used.has(key)) continue;
      used.add(key);
      const number = result.length + 1;
      const name = scaleIndex === 0 && family === 1 && number === 1
        ? 'Degraus em terças' : label + ' · ' + directions[direction] + ' ' + String(number).padStart(2, '0');
      result.push({name, scale, family: label, tip, ...data});
    }
    if (result.length !== target) throw new Error('Catálogo incompleto: ' + scale + ' / ' + label);
    return result;
  }));
  // Intercala famílias e escalas no início, deixando as variações mais adiante.
  const order = [1, 0, 2, 3, 4, 5, 6];
  const catalog = [];
  for (let i = 0; i < 21; i++) {
    for (let s = 0; s < SCALES.length; s++) {
      for (const f of order) {
        const entry = buckets[s * FAMILIES.length + f][i];
        if (entry) catalog.push({...entry, id: catalog.length + 1});
      }
    }
  }
  return catalog;
}

export const CATALOG = createCatalog();
