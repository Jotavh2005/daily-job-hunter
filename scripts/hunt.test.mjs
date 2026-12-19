import {select} from './hunt.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
const now=Date.parse('2026-12-19T12:00:00Z');
const job=(i,h=1)=>({company:'Company '+i,title:'Sales',url:'https://example.org/job?id='+i,location:'VE',score:8,verified:true,eligible:true,reason:'ventas',gap:'turno',published:new Date(now-h*3600000).toISOString()});
test('Ventanas y prioridad',()=>{
  const top=select([job(1,168),job(2,169),job(3,-1),{...job(4,24),score:6},job(5,24.01)],[],now);
  assert.deepEqual(top.map(j=>j.company),['Company 4','Company 5','Company 1']);
});
test('Duplicados, historial y máximo',()=>{
  const rows=[job(1),{...job(2),url:job(1).url+'&utm_medium=abc'},{...job(1),url:job(3).url}];
  const top=select(rows,[],now);
  assert.equal(top.length,1);
  assert.equal(select(rows,top,now).length,0);
  assert.equal(select(Array.from({length:14},(_,i)=>job(i)),[],now).length,10);
});
test('Excluir no verificadas, fechas ambiguas y enlaces inválidos',()=>{
  const bad=[{eligible:false},{verified:false},{published:'ayer'},{published:'2026-12-19T10:00:00'},{url:'javascript:void(0)'},{score:11}];
  assert.equal(select(bad.map(x=>({...job(1),...x})),[],now).length,0);
});
