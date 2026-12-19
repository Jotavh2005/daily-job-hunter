import {existsSync,readFileSync,readdirSync,writeFileSync,appendFileSync,unlinkSync,mkdirSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';

export function delta(a,b) {
  const input=b.input_tokens-a.input_tokens, cached=b.cached_input_tokens-a.cached_input_tokens;
  const output=b.output_tokens-a.output_tokens;
  if(![input,cached,output,input-cached].every(x=>Number.isSafeInteger(x)&&x>=0)) return null;
  return {input,cached,fresh:input-cached,output,total:input+output,uncachedPlusOutput:input-cached+output};
}

// Only the current thread. Never copy messages, tool arguments or credentials.
function counter(id) {
  if(!/^[a-f0-9-]{36}$/i.test(id))return null;
  const root=join(process.env.CODEX_HOME||join(homedir(),'.codex'),'sessions');
  const date=new Date(parseInt(id.replaceAll('-','').slice(0,12),16));
  for(const offset of [0,-1,1]){
    const dir=join(root,...new Date(+date+86400000*offset).toISOString().slice(0,10).split('-'));
    if(!existsSync(dir))continue;
    const file=readdirSync(dir).find(f=>f.endsWith(id+'.jsonl'));
    if(!file)continue;
    for(const line of readFileSync(join(dir,file),'utf8').split('\n').reverse()){
      if(!line.includes('token_count'))continue;
      try{
        const {payload,timestamp}=JSON.parse(line);
        if(payload?.type==='token_count'&&payload.info?.total_token_usage)
          return {timestamp,...payload.info.total_token_usage};
      }catch{}
    }
  }
  return null;
}
export function meter(out,action){
  const id=process.env.CODEX_THREAD_ID||'';
  let value=null;
  try{value=counter(id)}catch{}
  mkdirSync(out,{recursive:true});
  const marker=join(out,'.meter-'+(/^[a-f0-9-]{36}$/i.test(id)?id:'local')+'.json');
  const time=new Date().toISOString();
  if(action==='start'){
    if(existsSync(marker))console.error('Se reinicia una medición anterior sin cerrar.');
    writeFileSync(marker,JSON.stringify({time,value}));
    console.error(value?'Medición iniciada':'Telemetría local no disponible');
    return;
  }
  if(!existsSync(marker))return;
  const start=JSON.parse(readFileSync(marker,'utf8'));
  const usage=start.value&&value&&start.value.timestamp!==value.timestamp?delta(start.value,value):null;
  const record={version:'1.1.0',start:start.time,end:time,usage,cutoff:value?.timestamp??null};
  appendFileSync(join(out,'usage.jsonl'),JSON.stringify(record)+'\n');
  unlinkSync(marker);
  console.error(JSON.stringify(record));
}
