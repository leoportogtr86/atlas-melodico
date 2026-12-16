import {events, frequency} from './music.js';

export function createPlayer(onFrame, onEnd) {
  let context, current, animationFrame;
  const stop = () => {
    cancelAnimationFrame(animationFrame);
    if (!current) return;
    current.master.disconnect();
    for (const voice of current.voices) {
      try { voice.stop(); } catch { /* Voice already ended. */ }
    }
    current = undefined;
  };
  const start = async ({notes, beats, bpm, loop}) => {
    stop();
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw new Error('Este navegador não oferece áudio Web. Você ainda pode usar os diagramas.');
    context ??= new Audio();
    const master = context.createGain();
    master.gain.value = 0.42;
    master.connect(context.destination);
    const run = {master, voices:new Set()};
    current = run;
    try { await context.resume(); }
    catch (error) { if (current === run) stop(); throw error; }
    if (current !== run) return;
    const plan = events(notes, beats, bpm);
    const duration = plan.at(-1).time + plan.at(-1).duration;
    const cycle = duration + 60 / bpm / 2;
    const origin = context.currentTime + 0.07;
    let round = 0, cursor = 0, previous = -2;

    function voice(event, time) {
      const amp = context.createGain();
      const sample = context.createOscillator();
      const release = Math.min(0.10, event.duration * 0.45);
      sample.type = 'triangle';
      sample.frequency.value = frequency(event.midi);
      amp.gain.setValueAtTime(0.0001, time);
      amp.gain.linearRampToValueAtTime(0.52, time + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.0001, time + event.duration - release * 0.2);
      sample.connect(amp).connect(master);
      run.voices.add(sample);
      sample.onended = () => { run.voices.delete(sample); sample.disconnect(); amp.disconnect(); };
      sample.start(time);
      sample.stop(time + event.duration);
    }

    function tick() {
      if (current !== run) return;
      const now = context.currentTime;
      // Não dispara eventos acumulados quando uma aba volta do segundo plano.
      if (loop && now - (origin + round * cycle) > cycle * 2) {
        round = Math.max(0, Math.floor((now - origin) / cycle));
        cursor = 0;
      }
      while ((loop || round === 0) && origin + round * cycle + plan[cursor].time < now + 0.12) {
        const time = origin + round * cycle + plan[cursor].time;
        if (time >= now - 0.045) voice(plan[cursor], Math.max(time, now));
        cursor += 1;
        if (cursor === plan.length) { cursor = 0; round += 1; }
      }
      const elapsed = now - origin;
      if (!loop && elapsed >= duration) { stop(); onEnd(); return; }
      const t = loop && elapsed >= 0 ? elapsed % cycle : elapsed;
      const index = plan.findIndex(e => t >= e.time && t < e.time + e.duration);
      if (index !== previous) { previous = index; onFrame(index); }
      animationFrame = requestAnimationFrame(tick);
    }
    tick();
  };
  return {start, stop};
}
