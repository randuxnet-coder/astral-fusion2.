import questions from '../tarot-questions.mjs';
import {combineReflection,spreadReflection} from './tarot-combination.mjs';
export function patchQuestions(body){const binary=Buffer.isBuffer(body),s=binary?body.toString('utf8'):body;if(typeof s!=='string'||!s.includes('const D=['))return body;const m=s.match(/const D=(\[[\s\S]*?\]);/);if(!m)throw Error('TAROT_DECK_ANCHOR');const cards=JSON.parse(m[1]);if(cards.length!==78||questions.length!==78||new Set(cards.map(c=>c.id)).size!==78)throw Error('TAROT_DECK_COUNT');for(const c of cards){const expected=c.id<22?['major',c.id]:[['wands','cups','swords','pentacles'][Math.floor((c.id-22)/14)],(c.id-22)%14+1];if(c.suit!==expected[0]||c.rank!==expected[1]||!questions[c.id])throw Error('TAROT_CARD_ID '+c.id);[c.fi.question,c.en.question]=questions[c.id];}const out=s.slice(0,m.index)+'const D='+JSON.stringify(cards).replace(/</g,'\\u003c')+';'+s.slice(m.index+m[0].length);return binary?Buffer.from(out):out;}
export function patchCombination(body){const binary=Buffer.isBuffer(body);let out=binary?body.toString('utf8'):body;if(typeof out!=='string')return body;
const anchor="function makeReading(inLang){";
const ending="lines.push(t.synthesis,'',syn);return {text:lines.join('\\n'),syn};";
if(!out.includes('function spreadReflection(ids') && out.includes(anchor) && out.includes(ending)){
 const runtime='const questions='+JSON.stringify(questions).replace(/</g,'\\u003c')+';\n'+combineReflection.toString()+'\n'+spreadReflection.toString()+'\n';
 out=out.replace(anchor,()=>runtime+anchor).replace(ending,()=> "const combined=syn+'\\n\\n'+spreadReflection(drawn,inLang).text;lines.push(t.synthesis,'',combined);return {text:lines.join('\\n'),syn:combined};");
}
return binary?Buffer.from(out):out;}
