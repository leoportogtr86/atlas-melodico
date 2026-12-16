import './style.css';
import {CATALOG, FAMILIES, SCALES} from './catalog.js';
import {KEYS, keyLabel, transpose, noteName, fingering} from './music.js';
import {createPlayer} from './audio.js';
import {melodyDiagram, fretboard, highlight} from './diagrams.js';

const byId = id => document.getElementById(id);
const ui = Object.fromEntries(['pattern-id','pattern-name','pattern-family','pattern-tip','star','melody','board',
  'note-list','play','loop','bpm','key','audio-status','search','family','scale','favorites',
  'page','page-max','prev','next','results','result-count','empty','practice','catalog','family-guide'].map(id => [id,byId(id)]));
const shownPerPage = 10;
const normalize = text => text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const labelId = id => '#' + String(id).padStart(3,'0');
const add = (parent, tag, text, className) => {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  if (className) item.className = className;
  parent.append(item);
  return item;
};
const option = (select,value,label) => select.add(new Option(label,value));
FAMILIES.forEach(({label}) => option(ui.family,label,label));
SCALES.forEach(([name]) => option(ui.scale,name,name));
KEYS.forEach((key,index) => option(ui.key,index,key + ' (' + keyLabel[index] + ')'));

const saveKey = 'atlas-melodico:favorites';
let favorites = new Set();
try { favorites = new Set((JSON.parse(localStorage.getItem(saveKey)) ?? []).filter(id => CATALOG[id-1])); }
catch { /* Browser storage is optional. */ }
let page = 1;
let pattern = CATALOG[0];
let notes, graph, board, playing = false, playbackToken = 0;
const indexed = CATALOG.map(p => ({p, search:normalize([p.id,labelId(p.id),p.name,p.family,p.scale,p.groove].join(' '))}));

function showFrame(index) {
  highlight(graph.dots,index,graph.diagram);
  highlight(board.markers,index,board.diagram);
}
const player = createPlayer(showFrame, () => stop('Fim da frase.'));
function setPlaying(value) {
  playing = value;
  ui.play.replaceChildren();
  const icon = add(ui.play,'span',playing?'■':'▶');
  icon.setAttribute('aria-hidden','true');
  ui.play.append(playing ? ' Parar' : ' Ouvir');
}
function stop(message = 'Toque em Ouvir para começar.') {
  playbackToken++;
  player.stop();
  setPlaying(false);
  if (graph) showFrame(-1);
  ui['audio-status'].textContent = message;
}
function setStar() {
  const saved = favorites.has(pattern.id);
  ui.star.setAttribute('aria-pressed',String(saved));
  ui.star.replaceChildren();
  add(ui.star,'span',saved?'★':'☆').setAttribute('aria-hidden','true');
  ui.star.append(saved?' Favoritado':' Favoritar');
}
function updateDiagrams() {
  notes = transpose(pattern.offsets,Number(ui.key.value));
  const positions = fingering(notes);
  graph = melodyDiagram(notes,pattern.beats);
  board = fretboard(positions);
  ui.melody.replaceChildren(graph.diagram);
  ui.board.replaceChildren(board.diagram);
  ui['note-list'].replaceChildren();
  for (const [i,{string,fret}] of positions.entries()) {
    add(ui['note-list'],'li',noteName(notes[i])+' · corda '+(string+1)+' · casa '+fret);
  }
}
function selectPattern(entry,{move=false,remember=true}={}) {
  stop();
  pattern = entry;
  ui['pattern-id'].textContent = 'Padrão atual · ' + labelId(entry.id);
  ui['pattern-name'].textContent = entry.name;
  ui['pattern-family'].textContent = entry.family+' · '+entry.scale;
  ui['pattern-tip'].textContent = entry.tip+' Ritmo: '+entry.groove.toLowerCase()+'.';
  setStar();
  updateDiagrams();
  renderCatalog();
  if (remember) {
    const url = new URL(location.href);
    url.searchParams.set('padrao',entry.id);
    history.replaceState(null,'',url);
  }
  if (move) {
    ui.practice.focus({preventScroll:true});
    ui.practice.scrollIntoView({behavior:'instant',block:'start'});
  }
}
function renderCatalog() {
  const query = normalize(ui.search.value.trim()).split(/\s+/).filter(Boolean);
  const found = indexed.filter(({p,search}) =>
    (!ui.family.value || p.family===ui.family.value) &&
    (!ui.scale.value || p.scale===ui.scale.value) &&
    (!ui.favorites.checked || favorites.has(p.id)) &&
    query.every(term => search.includes(term)));
  const max = Math.max(1,Math.ceil(found.length / shownPerPage));
  page = Math.max(1, Math.min(page,max));
  const start = (page-1)*shownPerPage;
  ui.page.value = page; ui.page.max = max;
  ui['page-max'].textContent = '/ ' + max;
  ui.prev.disabled = page===1; ui.next.disabled = page===max;
  ui['result-count'].textContent = found.length
    ? (start+1)+'–'+Math.min(start+shownPerPage,found.length)+' de '+found.length.toLocaleString('pt-BR')
    : '0 resultados';
  ui.empty.hidden = found.length>0;
  ui.results.replaceChildren();
  for (const {p} of found.slice(start,start+shownPerPage)) {
    const row = add(ui.results,'li');
    const open = add(row,'button',undefined,'pattern-row');
    open.type = 'button';
    if (p.id === pattern.id) open.setAttribute('aria-current','true');
    add(open,'span',labelId(p.id),'number');
    const title = add(open,'span',undefined,'row-name');
    add(title,'strong',p.name);
    add(title,'small',p.scale);
    add(open,'span',p.family,'row-family');
    const contourCell = add(open,'span',undefined,'spark');
    contourCell.append(melodyDiagram(p.offsets,p.beats,true).diagram);
    open.addEventListener('click',() => selectPattern(p,{move:true}));
  }
}
function validatedBpm() {
  const bpm = Math.max(35,Math.min(240,Math.round(ui.bpm.valueAsNumber || 80)));
  ui.bpm.value = bpm;
  return bpm;
}
async function play() {
  const token = ++playbackToken;
  const loop = ui.loop.getAttribute('aria-pressed')==='true';
  setPlaying(true);
  ui['audio-status'].textContent = loop?'Tocando em loop.':'Tocando a frase.';
  try { await player.start({notes,beats:pattern.beats,bpm:validatedBpm(),loop}); }
  catch (error) {
    if (token === playbackToken) stop(error.message || 'Não deu para iniciar o áudio. Tente novamente.');
  }
}
ui.play.addEventListener('click', () => { if (playing) stop('Reprodução parada.'); else void play(); });
ui.loop.addEventListener('click',() => {
  ui.loop.setAttribute('aria-pressed',String(ui.loop.getAttribute('aria-pressed')!=='true'));
  if (playing) void play();
});
ui.key.addEventListener('change',() => {
  const resume=playing;
  stop();
  updateDiagrams();
  if (resume) void play();
});
ui.bpm.addEventListener('change',() => { validatedBpm(); if (playing) void play(); });
ui.star.addEventListener('click',() => {
  if (favorites.has(pattern.id)) favorites.delete(pattern.id); else favorites.add(pattern.id);
  try { localStorage.setItem(saveKey,JSON.stringify([...favorites])); }
  catch { ui['audio-status'].textContent = 'Favorito salvo só nesta aba.'; }
  setStar();
  if (ui.favorites.checked) renderCatalog();
});
for (const control of [ui.search,ui.family,ui.scale,ui.favorites]) {
  control.addEventListener(control===ui.search?'input':'change',() => {page=1; renderCatalog();});
}
ui.prev.addEventListener('click',() => {page--; renderCatalog(); if (ui.prev.disabled) ui.page.focus();});
ui.next.addEventListener('click',() => {page++; renderCatalog(); if (ui.next.disabled) ui.page.focus();});
ui.page.addEventListener('change',() => {page=Math.trunc(ui.page.valueAsNumber)||1; renderCatalog();});
for (const {label,tip} of FAMILIES) {
  const item=add(ui['family-guide'],'li');
  const filter=add(item,'button',label);
  filter.type='button';
  add(item,'p',tip);
  filter.addEventListener('click',() => {
    ui.family.value=label; ui.search.value=''; ui.scale.value=''; ui.favorites.checked=false; page=1;
    renderCatalog(); ui.family.focus({preventScroll:true}); ui.catalog.scrollIntoView({block:'start'});
  });
}
document.addEventListener('visibilitychange',() => {
  if (document.hidden && playing) stop('Reprodução parada ao sair da aba.');
});

const initialId = Number(new URL(location.href).searchParams.get('padrao'));
selectPattern(CATALOG[initialId-1] || CATALOG[0],{remember:false});
