import {createRequire} from 'node:module';
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const text=p=>readFileSync(p,'utf8').replace(/^\uFEFF/,'');
export const latam='Argentina Bolivia Brasil Chile Colombia Costa_Rica Cuba Ecuador El_Salvador Guatemala Haití Honduras México Nicaragua Panamá Paraguay Perú República_Dominicana Uruguay Venezuela Puerto_Rico'.split(' ').map(x=>x.replaceAll('_',' '));
const list=(values,name)=>{
 if(!Array.isArray(values)||!values.length||values.some(x=>typeof x!=='string'||!x.trim()||/[\r\n]/.test(x)))throw Error(name+' must be a nonempty list of strings');
 return [...new Set(values.map(x=>x.trim()))];
};
export function profile(input){
 const p={...input};
 if(!p.country?.trim()||!p.zone||!p.locale)throw Error('Missing residence, time zone or locale');
 new Intl.DateTimeFormat(p.locale,{timeZone:p.zone});
 p.roles=list(p.roles,'roles');
 p.markets=list(p.markets??[p.country],'markets');
 p.languages=list(p.languages??[p.locale.split('-')[0]],'languages');
 p.sources=list(p.sources??['linkedin.com','indeed.com'],'sources');
 if(!p.sources.every(d=>/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(d)))throw Error('Use public domain names');
 p.countries=[...new Set(p.markets.flatMap(m=>m.toUpperCase()==='LATAM'?latam:[m]))];
 p.mode=p.mode??'any';
 if(!['remote','hybrid','onsite','any'].includes(p.mode))throw Error('Invalid work mode');
 p.useVE=p.venezuelaSales===true&&/^venezuela$/i.test(p.country)&&p.mode==='remote';
 return p;
}
export function plan(p){
 const roles=p.roles.map(x=>'"'+x+'"');
 const groups=(a,n)=>Array.from({length:Math.ceil(a.length/n)},(_,i)=>a.slice(i*n,i*n+n));
 const where=p.mode==='any'?'':({remote:'(remote OR remoto OR teletrabajo)',hybrid:'(hybrid OR híbrido)',onsite:'(onsite OR presencial)'})[p.mode];
 const core=roles.slice(0,3).join(' OR ');
 const area=p.markets.join(' OR ');
 const queries=[
  ...groups(roles,4).map(r=>'('+r.join(' OR ')+') '+where+' ('+area+')'),
  ...groups(p.countries,4).map(c=>'('+core+') '+where+' ('+c.join(' OR ')+')'),
  ...p.sources.map(d=>'site:'+d+' ('+core+') '+where+' ('+area+')'),
  ...(p.extraQueries??[])];
 return {roles:p.roles,country:p.country,languages:p.languages,countries:p.countries,mode:p.mode,preferences:p.preferences,queries:[...new Set(queries)]};
}
export function prepare(engine,dir){
 const yaml=createRequire(join(engine,'package.json'))('js-yaml');
 const config=join(engine,'config');
 const base=yaml.load(text(process.env.CAREER_OPS_PROFILE||join(config,'profile.yml')));
 const id=process.env.DJH_PROFILE||'default';
 if(!/^[a-zA-Z0-9_-]+$/.test(id))throw Error('Invalid profile id');
 const name=join(engine,'reports','daily-job-hunter','hunter-'+id+'.json');
 if(id!=='default'&&!existsSync(name))throw Error('Missing '+name);
 const override=existsSync(name)?JSON.parse(text(name)):{};
 const p=profile({country:base.location?.country,zone:base.location?.timezone,locale:base.language?.output||'en',roles:base.target_roles?.primary,...override});
 const out=join(engine,'reports','daily-job-hunter',id==='default'?'':id);
 mkdirSync(out,{recursive:true});
 const boards=yaml.load(text(join(dir,'boards.yml')));
 boards.title_filter={positive:p.roles};
 if(p.companies){
   boards.tracked_companies=list(p.companies,'companies').map(url=>{
     const u=new URL(url);
     if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||!['apply.workable.com','jobs.ashbyhq.com','jobs.lever.co','job-boards.greenhouse.io'].includes(u.hostname)||!/^\/[\w.-]+\/?$/.test(u.pathname))throw Error('Expected public ATS board URL');
     return {name:u.pathname.split('/')[1],careers_url:u.href,enabled:true};
   });
 }
 const boardFile=join(out,'active-boards.yml');
 writeFileSync(boardFile,yaml.dump(boards));
 writeFileSync(join(out,'plan.json'),JSON.stringify(plan(p),null,2));
 return {p,out,boardFile};
}
