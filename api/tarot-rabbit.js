import originalHandler from './tarot.js';
/* Astral TAROT-RABBIT-01: preserve original 78-card renderer; attach first-rabbit gateway. */
const ADDON='<script defer src="/tarot/02bk-star.js?v=RABBIT-01"></script><script defer src="/tarot/02bk-board-target.js?v=RABBIT-01"></script>';
function patch(body,res){
 const binary=Buffer.isBuffer(body),plain=binary?body.toString('utf8'):body;
 if(typeof plain!=='string'||!plain.includes('</body>')||!plain.includes('diaryToggle')||plain.includes('02bk-board-target.js'))return body;
 try{res.removeHeader('Content-Length');res.removeHeader('ETag')}catch(_){}
 const patched=plain.replace('</body>',ADDON+'</body>');
 return binary?Buffer.from(patched,'utf8'):patched;
}
export default function handler(req,res){
 const end=res.end.bind(res),send=typeof res.send==='function'?res.send.bind(res):null;
 res.end=function(chunk,encoding,callback){return end(patch(chunk,res),encoding,callback)};
 if(send)res.send=function(chunk){return send(patch(chunk,res))};
 return originalHandler(req,res);
}
