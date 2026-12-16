import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CATALOG,FAMILIES,SCALES} from '../src/catalog.js';
import {transpose,fingering,frequency,noteName,contour,events} from '../src/music.js';

test('1.001 IDs consecutivos e 1.001 contornos únicos, sem contar transposições do player',()=>{
  assert.equal(CATALOG.length,1001);
  assert.equal(new Set(CATALOG.map(p=>p.offsets.join(','))).size,1001);
  CATALOG.forEach((p,i)=>assert.equal(p.id,i+1));
});
test('todas as combinações de família e escala têm repertório e ritmos válidos',()=>{
  for(const {label} of FAMILIES) for(const [name,steps] of SCALES){
    const group=CATALOG.filter(p=>p.family===label && p.scale===name);
    assert.ok(group.length>=20);
    for(const {offsets,beats} of group){
      assert.equal(offsets.length,beats.length);
      assert.ok(beats.every(b=>b>0));
      if(label!=='Aproximações') assert.ok(offsets.every(x=>steps.includes((x%12+12)%12)));
      if(label==='Resoluções') assert.equal(offsets.at(-1),0);
    }
  }
  assert.equal(new Set(CATALOG.map(p=>p.groove)).size,5);
});
test('as 12 transposições de todos os padrões têm posições válidas na guitarra',()=>{
  const open=[64,59,55,50,45,40];
  for(const p of CATALOG) for(let key=0;key<12;key++){
    const notes=transpose(p.offsets,key), positions=fingering(notes);
    assert.equal(positions.length,notes.length,'Padrão '+p.id+' tom '+key);
    positions.forEach(({string,fret},i)=>{
      assert.equal(open[string]+fret,notes[i]);
      assert.ok(fret>=0&&fret<=17);
    });
  }
});
test('Lá4 tem 440 Hz, e transposição preserva intervalos',()=>{
  assert.equal(noteName(69),'A4');assert.equal(frequency(69),440);
  assert.deepEqual(transpose([0,4,7],9),[69,73,76]);
});
test('contorno coloca cada nota horizontalmente pela duração e verticalmente pela altura',()=>{
  const points=contour([0,4,1],[0.5,1.5,1],100,80,10);
  assert.deepEqual(points.map(p=>p.x),[10,30,90]);
  assert.ok(points[1].y<points[0].y);
});
test('sequenciador converte duração em segundos e preserva os ataques',()=>{
  assert.deepEqual(events([60,64,67],[1,0.5,0.5],120),[
    {midi:60,time:0,duration:0.5},{midi:64,time:0.5,duration:0.25},{midi:67,time:0.75,duration:0.25},
  ]);
});
