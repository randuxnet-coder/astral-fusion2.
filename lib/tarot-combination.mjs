import questions from '../tarot-questions.mjs';

// Ordered card pairs retain both original questions and distinguish theme from practice.
export function combineReflection(ids,lang='fi'){
 if(!['fi','en'].includes(lang)||!Array.isArray(ids)||![3,5,8].includes(ids.length)||new Set(ids).size!==ids.length||ids.some(id=>!Number.isInteger(id)||id<0||id>=78))throw Error('Invalid reflection spread');
 const majors=ids.filter(id=>id<22),minors=ids.filter(id=>id>=22);
 const pairs=majors.length&&minors.length?majors.flatMap(a=>minors.map(b=>[a,b])):ids.slice(1).map((b,i)=>[ids[i],b]);
 const l=lang==='fi'?0:1;
 return pairs.map(([a,b])=>({id:a+':'+b,cards:[a,b],theme:questions[a][l],practice:questions[b][l]}));
}

export function spreadReflection(ids,lang='fi'){
 const pairs=combineReflection(ids,lang);
 const fi=lang==='fi',l=fi?0:1;
 const major=ids.filter(id=>id<22),minor=ids.filter(id=>id>=22);
 const groups=major.length&&minor.length?[major,minor]:[ids.slice(0,1),ids.slice(1)];
 const prompts=groups.map(g=>g.map(id=>questions[id][l]).join(' '));
 return {signature:ids.join('-'),text:[fi?'Pohdinnan lähtökohdat:':'Starting perspectives:',prompts[0],fi?'Yhdistä nämä seuraaviin näkökulmiin:':'Connect these with the following perspectives:',prompts[1],fi?'Mikä havainto yhdistää näkökulmia, ja mitä haluat tehdä sen perusteella?':'What connects these perspectives, and what would you like to do about it?'].join(' '),pairs};
}
