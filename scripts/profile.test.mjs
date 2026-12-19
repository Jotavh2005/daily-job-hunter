import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {profile,plan,latam} from './profile.mjs';
import {permitted,select} from './hunt.mjs';
const us=profile(JSON.parse(readFileSync(new URL('us-example.json',import.meta.url))));
const job={mode:'onsite',residence:'United States',languageOK:true,experienceOK:true,adult:false,open:true,source:'employer',kind:'Empleo con sueldo fijo',statusEvidence:'Accepting applicants',countryEvidence:'Chicago, Illinois',requirementsEvidence:'RN license',payEvidence:'Hourly base'};
test('US nursing profile omits Venezuela-specific sources',()=>{
 const q=plan(us).queries.join(' ');
 assert.match(q,/Registered Nurse/);assert.match(q,/jobs.nm.org/);
 assert.doesNotMatch(q,/Venezuela|call center|computrabajo/i);assert.equal(us.useVE,false);
 assert.ok(permitted(job,us));
 for(const field of [{residence:'Canada'},{mode:'remote'},{adult:true},{adult:undefined},{languageOK:false},{experienceOK:false},{title:'OnlyFans'}])assert.ok(!permitted({...job,...field},us));
});
test('LATAM expands markets without changing residence',()=>{
 const p=profile({...us,country:'Venezuela',markets:['LATAM'],mode:'remote',venezuelaSales:true});
 const q=plan(p).queries.join(' ');
 assert.ok(latam.every(c=>q.includes(c)));assert.equal(p.country,'Venezuela');assert.ok(p.useVE);
});
test('Japanese roles retain separate deduplication keys',()=>{
 const row={verified:true,eligible:true,company:'東京',location:'京都',reason:'経験',gap:'勤務',score:7,published:new Date().toISOString()};
 assert.equal(select(['看護師','教員'].map((title,i)=>({...row,title,url:'https://example.com/'+i}))).length,2);
});
test('invalid time zone and empty roles fail closed',()=>{
 assert.throws(()=>profile({...us,zone:'x/no'}));assert.throws(()=>profile({...us,roles:[]}));
});
