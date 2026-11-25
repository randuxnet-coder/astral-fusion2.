/* UI02a — one contextual quick bar. The providers delegate to existing controls. */
(function(root){'use strict';
function choose(providers){for(const p of providers){const s=p.read();if(s?.visible)return s;}return null;}
function normalize(s){if(!s?.visible)return null;return {context:String(s.context||''),title:String(s.title||''),actions:(s.actions||[]).filter(a=>a&&a.id&&a.label&&typeof a.run==='function').map(a=>({id:String(a.id),label:String(a.label),disabled:!!a.disabled,pressed:!!a.pressed,run:a.run}))};}
function signature(s){return JSON.stringify(s?{context:s.context,title:s.title,actions:s.actions.map(({id,label,disabled,pressed})=>({id,label,disabled,pressed}))}:null);}
root.AstralQuickPolicyUI02a=Object.freeze({choose,normalize,signature});
})(typeof window==='undefined'?globalThis:window);