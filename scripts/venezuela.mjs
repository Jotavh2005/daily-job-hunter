import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const base='https://ve.computrabajo.com';
const terms=['ventas-remoto','atencion-al-cliente-remoto','teleoperador-remoto','asistente-virtual','call-center-remoto','trabajo-remoto','ventas-teletrabajo','soporte-remoto','teletrabajo','asesor-remoto','remoto','desde-casa'];
async function page(url){
 if(process.platform==='win32'){
   const {stdout}=await promisify(execFile)('pwsh',['-NoProfile','-NonInteractive','-Command',
    "$ErrorActionPreference='Stop'; (Invoke-WebRequest -Uri $env:DJH_URL -TimeoutSec 12 -MaximumRedirection 0).Content"],
    {env:{...process.env,DJH_URL:url},maxBuffer:4000000,timeout:16000,windowsHide:true});
   return stdout;
 }
 const r=await fetch(url,{signal:AbortSignal.timeout(10000),redirect:'error'});
 if(!r.ok) throw Error(String(r.status));
 return r.text();
}
async function pool(items,fn){
 const queue=[...items], errors=[];
 async function worker(){while(queue.length){
   const item=queue.shift();
   try{await fn(item)}catch(e){errors.push([item,e.message])}
 }}
 await Promise.all([worker(),worker()]);
 return errors;
}
export function cards(html){
 const rows=[];
 for(const m of html.matchAll(/<article\b[^>]*data-blind="false"[^>]*>([\s\S]*?)<\/article>/gi)){
  const block=m[1];
  const company=block.match(/href="(https:\/\/ve\.computrabajo\.com\/empresas\/ofertas-de-trabajo-de-[\w-]+)"/i)?.[1];
  const link=block.match(/href="(\/ofertas-de-trabajo\/oferta-de-trabajo-[\w-]+)/i)?.[1];
  if(!link||!company||!/remoto|teletrabajo|desde-casa/i.test(block))continue;
  rows.push({company,url:base+link});
 }
 return rows;
}
export async function regional(out,refresh=false){
 const catalog=join(import.meta.dirname,'employers.json');
 const directory=new Set(refresh?[]:JSON.parse(readFileSync(catalog,'utf8')));
 const links=new Map();
 const more=['ventas-remoto?p=2','remoto?p=2','remoto?p=3','teletrabajo?p=2','remoto-en-caracas','vendedor-remoto','asistente-remoto','call-center-teletrabajo'];
 const errors=await pool(refresh?[...terms,...more]:terms,async term=>{
  const html=await page(base+'/trabajo-de-'+term);
  for(const row of cards(html)){
   directory.add(row.company);
   if(!/biling|ingles|portugues|gerente|director|senior|coordinador|contador|disenador|programador|desarrollador/i.test(row.url))links.set(row.url,row.company);
  }
 });
 if(refresh){
   if(directory.size<30)throw Error('Directorio incompleto: '+directory.size+' '+JSON.stringify(errors.slice(0,2)));
   writeFileSync(catalog,JSON.stringify([...directory].sort(),null,2)+'\n');
   return {employers:directory.size,errors};
 }
 const found=[];
 const targets=[...links.keys()].sort((a,b)=>Number(directory.has(links.get(b)))-Number(directory.has(links.get(a)))||a.localeCompare(b)).slice(0,45);
 errors.push(...await pool(targets,async url=>{
   const html=await page(url);
   for(const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)){
    const data=JSON.parse(m[1]);
    const job=(data['@graph']||[data]).find(j=>j.datePosted&&j.title);
    if(!job)continue;
    const date=String(job.datePosted).slice(0,10);
    const age=Date.now()-Date.parse(date+'T00:00:00-04:00');
    if(age>=0&&age<=7*86400000)found.push({url,employer:links.get(url),date,title:job.title,company:job.hiringOrganization?.name,description:String(job.description).replace(/<[^>]+>/g,' ').slice(0,4200)});
    return;
   }
   throw Error('Sin ficha estructurada');
 }));
 writeFileSync(join(out,'regional.json'),JSON.stringify({found,errors},null,2));
 return {listed:links.size,checked:targets.length,errors:errors.length,recent:found.map(j=>[j.date,j.company,j.title])};
}
