import {existsSync, readFileSync, mkdirSync, writeFileSync, renameSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {meter} from './usage.mjs';
import {regional} from './venezuela.mjs';
import {prepare} from './profile.mjs';

const dir = import.meta.dirname;
const engine = process.env.DJH_ENGINE?resolve(process.env.DJH_ENGINE):resolve(dir,'../../../../herramientas-empleo/career-ops');
const day = 86400000;
const read = file => JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const norm = s => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
function keys(j) {
  const url = new URL(j.url);
  if(url.protocol !== 'https:' || url.username || url.password) throw Error('URL inválida');
  url.hash='';
  for(const k of [...url.searchParams.keys()]) if(/^(utm_.*|trk|fbclid|gclid|referrer)$/i.test(k)) url.searchParams.delete(k);
  url.searchParams.sort();
  url.pathname=url.pathname.replace(/\/+$/,'');
  const ids=[url.href];
  if(!/^(confidencial|anonim[ao]|sin identificar|confidential)$/.test(norm(j.company)))
    ids.push([j.company,j.title,j.location].map(norm).join('|'));
  return ids;
}
export function select(rows,history=[],now=Date.now()){
  const seen=new Set(history.flatMap(h=>h.keys));
  const candidates=[];
  for(const j of rows){
    if(!j || j.verified!==true || j.eligible!==true || !Number.isInteger(j.score) || j.score<1 || j.score>10) continue;
    if(!['title','company','location','reason','gap','url','published'].every(k=>typeof j[k]==='string' && j[k].trim())) continue;
    if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/.test(j.published)) continue;
    const age=now-Date.parse(j.published);
    if(!(age>=0 && age<=7*day)) continue;
    try { candidates.push({...j,age,keys:keys(j)}); } catch { continue; }
  }
  candidates.sort((a,b)=>Number(a.age>day)-Number(b.age>day)||b.score-a.score||a.age-b.age);
  const top=[];
  for(const j of candidates){
    if(j.keys.some(k=>seen.has(k))) continue;
    j.keys.forEach(k=>seen.add(k));
    top.push(j);
    if(top.length===10) break;
  }
  return top;
}
const kinds=['Empleo con sueldo fijo','Comisiones','Freelance','Remuneración por confirmar'];
export function evidence(j){
  return kinds.includes(j.kind) && ['countryEvidence','statusEvidence','payEvidence','requirementsEvidence'].every(key=>typeof j[key]==='string'&&j[key].trim().length>=8)
    && ['employer','client'].includes(j.source) && j.open===true;
}
export function permitted(j,p){
  if(!j||!evidence(j)||j.adult!==false||/onlyfans|contenido (para )?adulto|adult content|nsfw/i.test([j.company,j.title,j.reason,j.gap].join(' ')))return false;
  return norm(j.residence||'')===norm(p.country)&&['remote','hybrid','onsite'].includes(j.mode)
    &&(p.mode==='any'||p.mode===j.mode)&&j.languageOK===true&&j.experienceOK===true;
}
async function main(){
  const [cmd,file,flag]=process.argv.slice(2);
  const {p,out,boardFile}=prepare(engine,dir);
  if(cmd==='plan')return console.log(join(out,'plan.json'));
  if(cmd==='finish')return meter(out,'end');
  if(cmd==='scan'){
    meter(out,'start');
    const env={...process.env,CAREER_OPS_CLI:'codex',CAREER_OPS_PORTALS:boardFile,CAREER_OPS_SCAN_CONCURRENCY:'3',CAREER_OPS_SCAN_HOST_CONCURRENCY:'2'};
    const run=args=>spawnSync(process.execPath,args,{cwd:engine,env,encoding:'utf8',timeout:240000,maxBuffer:16000000});
    const check=run(['doctor.mjs','--json']);
    if(check.error || check.status!==0) throw Error(check.error?.message || check.stderr || check.stdout);
    const info=JSON.parse(check.stdout);
    if(info.onboardingNeeded || info.dataRootError || info.unpersonalized.length) throw Error(JSON.stringify([info.missing,info.unpersonalized,info.dataRootError]));
    const scan=run(['scan.mjs','--json','--quiet','--dry-run','--since','7']);
    // Start the regional workers after the synchronous scan so their pipes can drain.
    const local=p.useVE?regional(out).catch(e=>({error:e.message})):{enabled:false};
    let receipt;
    try{receipt=JSON.parse(scan.stdout)}catch{receipt={error:scan.error?.message||scan.stderr?.slice(-300)||'Sin respuesta'};}
    writeFileSync(join(out,'scan.json'),JSON.stringify(receipt,null,2));
    const {added_urls,filtered,version,dry_run,...summary}=receipt;
    const regionalResult=await local;
    console.log(JSON.stringify({careerOps:summary,regional:regionalResult}));
    if(scan.status||receipt.error||!receipt.scanned||receipt.partial?.length||regionalResult.error||regionalResult.errors)process.exitCode=2;
    return;
  }
  if(cmd!=='report'||!file|| (flag && flag!=='--save')) throw Error('scan | report archivo.json [--save]');
  const {jobs,coverage}=read(file);
  if(!Array.isArray(jobs)||typeof coverage!=='string'||!coverage.trim()) throw Error('Faltan jobs o coverage');
  const hist=join(out,'history.json');
  const history=existsSync(hist)?read(hist):[];
  const now=Date.now();
  const top=select(jobs.filter(j=>permitted(j,p)),history,now);
  const stamp=new Date(now).toISOString();
  const es=p.locale.toLowerCase().startsWith('es');
  const labels=p.labels??(es?kinds:['Fixed salary','Commission','Freelance','Pay to confirm']);
  const lines=['# Daily Job Hunter · '+new Date(now).toLocaleString(p.locale,{timeZone:p.zone}),'',coverage,'',top.length+' '+(p.countLabel??(es?'oportunidades nuevas verificadas.':'verified new openings.'))];
  for(const kind of kinds){
    const group=top.filter(j=>j.kind===kind);
    if(!group.length)continue;
    lines.push('','## '+labels[kinds.indexOf(kind)]);
    for(const j of group) lines.push('', '### '+(top.indexOf(j)+1)+'. '+j.title+' — '+j.company,'',
    [j.location,j.salary||j.payEvidence,j.published,j.score+'/10'].join(' · '),'',
    j.reason,'',j.countryEvidence+' · '+j.statusEvidence,'',j.payEvidence+' · '+j.requirementsEvidence,'',j.gap,'','<'+j.url+'>');
  }
  const report=lines.join('\n');
  if(flag==='--save'){
    mkdirSync(out,{recursive:true});
    const path=join(out,stamp.replace(/:/g,'-')+'.md');
    writeFileSync(path,report,{flag:'wx'});
    history.push(...top.map(j=>({keys:j.keys,reported:stamp})));
    const tmp=hist+'.'+process.pid;
    writeFileSync(tmp,JSON.stringify(history,null,2));
    renameSync(tmp,hist);
    console.error(path);
    meter(out,'end');
  }
  console.log(report);
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await main();
