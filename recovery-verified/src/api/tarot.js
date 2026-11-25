import{readFileSync}from'node:fs';import{join}from'node:path';import{fileURLToPath}from'node:url';import{createHash}from'node:crypto';
let cache;
function html(){
 if(cache)return cache;let source;
 for(const p of[fileURLToPath(new URL('../tarot-original.html',import.meta.url)),join(process.cwd(),'tarot-original.html')]){try{source=readFileSync(p,'utf8');break}catch{}}
 if(!source)throw Error('SOURCE_MISSING');
 if(createHash('sha1').update(source).digest('hex')!=='195208c4f22055b9df775063ff8eec2c935a5d23')throw Error('SOURCE_MISMATCH');
 const a="renderSpread();status('drawn',{n:drawn.length});drawing=false;$('draw').disabled=false;}";
 if(source.split(a).length!==2)throw Error('DRAW_ANCHOR_MISMATCH');
 const b="renderSpread();try{const ritual=window.AstralTarotRitual;if(ritual&&ritual.version==='02CO'){await ritual.play({cards:drawn.map(id=>D[id]),count:n,language:lang,backUrl:'selkapuoli_02m_uusi.webp',dealerUrl:'taikuri.webp'});}else{console.warn('Astral 02CO runtime missing');}}catch(error){console.warn('Astral Tarot animation unavailable',error);}status('drawn',{n:drawn.length});drawing=false;$('draw').disabled=false;}";
 const css=['02cm-ritual.css','02cn-stage.css','02co-stage.css'],scripts=['02cm-ritual.js','02cn-stage.js','02co-stage.js'];
 if([...css,...scripts].some(x=>source.includes(x)))throw Error('DUPLICATE_STAGES');
 const patched=source.replace(a,b).replace('</head>',css.map(x=>'<link rel="stylesheet" href="./'+x+'">').join('')+'<meta name="astral-tarot-release" content="02CO-INTEGRATED"></head>').replace('</body>',scripts.map(x=>'<script defer src="./'+x+'"></script>').join('')+'</body>');
 if(createHash('sha256').update(patched).digest('hex')!=='067998f9b31467802882cc76e4430de81c20f5481215c0a41e52b018a3f378ff')throw Error('CONTENT_HASH_MISMATCH');
 cache=patched;return cache;
}
export default function handler(req,res){
 if(req.method!=='GET'&&req.method!=='HEAD'){res.statusCode=405;res.setHeader('Allow','GET, HEAD');return res.end()}
 try{const body=html();res.statusCode=200;res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Cache-Control','no-store, must-revalidate');res.setHeader('X-Astral-Tarot-Release','02CO-integrated');return res.end(req.method==='HEAD'?undefined:body)}
 catch(e){console.error('Astral Tarot integration error',e.message);res.statusCode=500;res.setHeader('Content-Type','text/plain; charset=utf-8');res.setHeader('Cache-Control','no-store');return res.end('Astral Tarot - julkaisun tarkistus epäonnistui.')}
}