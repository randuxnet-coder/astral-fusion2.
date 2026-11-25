/* PLACE01b: axis-aligned orthographic projection in the native XYZ world. */
(function(root){'use strict';
const V=Object.freeze({top:[0,Math.PI/2,1],bottom:[0,-Math.PI/2,1],front:[0,0,2],back:[Math.PI,0,2],left:[Math.PI/2,0,0],right:[-Math.PI/2,0,0]});
function axes(view){const a=V[view];if(!a)return null;const [yaw,pitch,hidden]=a,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);return {yaw,pitch,hidden,right:[cy,0,sy],up:[sy*sp,cp,-cy*sp],back:[-sy*cp,sp,cy*cp]};}
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
function project(point,focus,view,scale,w,h){const a=axes(view);if(!a||![scale,w,h].every(Number.isFinite)||scale<=0||w<=0||h<=0)return null;const p=point.map((v,i)=>v-focus[i]),k=h*1.6*scale;return [w/2+dot(a.right,p)*k,h/2-dot(a.up,p)*k,dot(a.back,p)];}
function pick(px,py,focus,previous,view,scale,w,h){const a=axes(view);if(!a||![px,py,scale,w,h,...focus,...previous].every(Number.isFinite)||scale<=0||w<=0||h<=0)return null;const x=(px-w/2)/(h*1.6*scale),y=(h/2-py)/(h*1.6*scale),z=dot(a.back,previous.map((v,i)=>v-focus[i]));const p=focus.map((v,i)=>v+a.right[i]*x+a.up[i]*y+a.back[i]*z);p[a.hidden]=previous[a.hidden];return p;}
root.AstralPlace01Ortho=Object.freeze({axes,project,pick});
})(typeof window==='undefined'?globalThis:window);