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
import {delta} from './usage.mjs';
import {cards} from './venezuela.mjs';
import {evidence} from './hunt.mjs';
test('contadores acumulados y reinicio',()=>{
 const a={input_tokens:40,cached_input_tokens:10,output_tokens:2};
 const b={input_tokens:65,cached_input_tokens:30,output_tokens:6};
 assert.deepEqual(delta(a,b),{input:25,cached:20,fresh:5,output:4,total:29,uncachedPlusOutput:9});
 assert.equal(delta(b,a),null);
});
test('la empresa y la oferta deben ser del portal',()=>{
 const card='<article data-blind="false"><a href="/ofertas-de-trabajo/oferta-de-trabajo-ventas-remoto#id">ventas</a><a href="https://ve.computrabajo.com/empresas/ofertas-de-trabajo-de-agencia-123">A</a></article>';
 assert.equal(cards(card).length,1);
 assert.equal(cards(card.replace('false','true')).length,0);
 assert.equal(cards(card.replace('ve.computrabajo.com','example.com')).length,0);
});
test('sin fuente directa o país no se verifica',()=>{
 const j={open:true,source:'client',kind:'Freelance',statusEvidence:'Ficha activa',countryEvidence:'Venezuela',requirementsEvidence:'Excel básico',payEvidence:'Por proyecto'};
 assert.ok(evidence(j));
 for(const key of Object.keys(j)) assert.ok(!evidence({...j,[key]:undefined}));
});
