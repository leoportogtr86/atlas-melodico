import {animate} from 'motion';
import {contour, STRINGS} from './music.js';

const ns = 'http://www.w3.org/2000/svg';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const add = (parent, name, attrs, content) => {
  const node = document.createElementNS(ns, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (content !== undefined) node.textContent = content;
  parent.append(node);
  return node;
};
function svg(width, height) {
  const element = document.createElementNS(ns, 'svg');
  element.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
  element.setAttribute('aria-hidden', 'true');
  element.setAttribute('focusable', 'false');
  return element;
}

export function melodyDiagram(pitches, beats, mini = false) {
  const width = mini ? 174 : 560;
  const height = mini ? 25 : 74;
  const diagram = svg(width, height);
  const points = contour(pitches, beats, width, height, mini ? 5 : 13);
  if (!mini) {
    for (const y of [13, 37, 61]) add(diagram, 'line', {x1:0, y1:y, x2:width, y2:y, class:'guide'});
  }
  const path = points.map(({x,y}) => x + ',' + y).join(' ');
  add(diagram, 'polyline', {points:path, class:'contour'});
  const dots = points.map(({x,y}) => add(diagram, 'circle', {cx:x, cy:y, r:mini? 2.5 : 5, class:'dot'}));
  return {diagram, dots};
}

export function fretboard(positions) {
  const diagram = svg(560, 131);
  const min = Math.min(...positions.map(p => p.fret));
  const max = Math.max(...positions.map(p => p.fret));
  const first = Math.max(0, min - 1);
  const last = Math.max(first + 7, max + 1);
  const spacing = 516 / (last - first + 1);
  const y = string => 12 + string * 17;
  for (const [index, string] of STRINGS.entries()) {
    add(diagram, 'text', {x:3, y:y(index)+4, class:'string-name'}, string);
    add(diagram, 'line', {x1:28,x2:544,y1:y(index),y2:y(index),class:'string-line'});
  }
  for (let fret = first; fret <= last + 1; fret++) {
    const x = 28 + (fret - first) * spacing;
    add(diagram, 'line', {x1:x,x2:x,y1:y(0),y2:y(5),class:'fret-line'});
    if (fret <= last) add(diagram, 'text', {x:x+spacing/2,y:122,class:'fret-number','text-anchor':'middle'}, fret);
  }
  const markers = positions.map(({fret,string}, index) => {
    const x = 28 + (fret - first + 0.5) * spacing;
    const group = add(diagram, 'g', {class:'marker', transform:'translate('+x+' '+y(string)+')'});
    add(group, 'circle', {r:8.5});
    add(group, 'text', {y:3.5,'text-anchor':'middle'}, index + 1);
    return group;
  });
  // Casas repetidas mostram o primeiro passo em repouso; o passo tocado vai para a frente.
  for (const marker of [...markers].reverse()) diagram.append(marker);
  return {diagram, markers};
}

export function highlight(nodes, current, root) {
  for (const [index, node] of nodes.entries()) node.classList.toggle('active', index === current);
  const active = nodes[current];
  if (!active) return;
  if (active.tagName === 'g') root.append(active);
  if (!reduced.matches) {
    const target = active.tagName === 'g' ? active.firstElementChild : active;
    if (typeof target.animate === 'function') animate(target, {scale:[0.9,1.34,1]}, {duration:0.24, ease:'easeOut'});
  }
}
