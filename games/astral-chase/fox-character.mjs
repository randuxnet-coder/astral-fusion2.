// Shared editable Astral fox model for the Liitutaulu character library.
import {buildFoxRig} from "./fox-rig.mjs";
const ID="astral-fox-01",SCHEMA="astral.character.fox.v1";
const multiply=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const identity=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function compose(t){const [x,y,z]=t.position,[rx,ry,rz]=t.rotation,[sx,sy,sz]=t.scale,cx=Math.cos(rx),xx=Math.sin(rx),cy=Math.cos(ry),xy=Math.sin(ry),cz=Math.cos(rz),xz=Math.sin(rz);const r=new Float32Array([cz*cy, xz*cy, -xy,0,cz*xy*xx-xz*cx,xz*xy*xx+cz*cx,cy*xx,0,cz*xy*cx+xz*xx,xz*xy*cx-cz*xx,cy*cx,0,0,0,0,1]);r[0]*=sx;r[1]*=sx;r[2]*=sx;r[4]*=sy;r[5]*=sy;r[6]*=sy;r[8]*=sz;r[9]*=sz;r[10]*=sz;r[12]=x;r[13]=y;r[14]=z;return r}
const point=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const LABELS={pelvis:"Lantio",spine_lower:"Alaselkä",spine_mid:"Selkä",chest:"Rintakehä",neck:"Kaula",head:"Pää",muzzle_upper:"Yläkuono",muzzle_lower:"Alakuono",nose:"Nenä",cheek_left:"Vasen poski",cheek_right:"Oikea poski",eye_left:"Vasen silmä",eye_right:"Oikea silmä",eye_glint_left:"Vasemman silmän valo",eye_glint_right:"Oikean silmän valo",ear_left:"Vasen korva",ear_right:"Oikea korva",ear_inner_left:"Vasemman korvan sisus",ear_inner_right:"Oikean korvan sisus",tail_base:"Hännän tyvi",tail_mid:"Hännän keskiosa",tail_tip:"Hännän kärki"};
const MATERIALS=[
 {id:"fox-fur",name:"Ketun oranssi turkki",color:"#d96b24",texture:"procedural-fur"},
 {id:"fox-cream",name:"Kermanvaalea turkki",color:"#f5e4c8",texture:"procedural-fur"},
 {id:"fox-white",name:"Hännän valkoinen kärki",color:"#fffaf0"},
 {id:"fox-dark",name:"Tumma tassu ja nenä",color:"#302723"},
 {id:"fox-pink",name:"Korvan vaaleanpunainen",color:"#d98791"},
 {id:"fox-black",name:"Silmä ja yksityiskohta",color:"#17191d"}
];
const colorBy=Object.freeze({"fox":"#d96b24","cream":"#f5e4c8","white":"#fffaf0","dark":"#302723","pink":"#d98791"});
const materialBy=Object.freeze({"fox":"fox-fur","cream":"fox-cream","white":"fox-white","dark":"fox-dark","pink":"fox-pink"});
export const FOX_CHARACTER_ID=ID,FOX_CHARACTER_SCHEMA=SCHEMA,FOX_LIBRARY_KEY="astral.character.library.fox.v1";
export function buildFoxCharacter(state={}){const rig=buildFoxRig(state);return Object.freeze({schema:SCHEMA,id:ID,name:"Astralin kettu",version:1,rig,materials:MATERIALS,metadata:{editable:true,rigType:"parented-quadruped-skeleton",jointCount:rig.length,source:"Astral Liitutaulu"}})}
function rings(matrix,segments=12){const points=[],edges=[];for(const plane of [0,1,2]){const start=points.length;for(let i=0;i<segments;i++){const a=i*Math.PI*2/segments,c=Math.cos(a),s=Math.sin(a),p=plane===0?[c,s,0]:plane===1?[c,0,s]:[0,c,s];points.push(point(matrix,p));edges.push([start+i,start+(i+1)%segments])}}return{points,edges}}
export function toLiitutauluFoxStrokes(characterOrState={},options={}){const character=characterOrState?.schema===SCHEMA?characterOrState:buildFoxCharacter(characterOrState),factor=Number.isFinite(options.scale)&&options.scale>0?options.scale:.43,origin=Array.isArray(options.origin)&&options.origin.length===3?options.origin:[0,0,0],world=new Map(),strokes=[];for(const bone of character.rig){const local=compose(bone.transform),parent=bone.parent?world.get(bone.parent):identity(),matrix=multiply(parent,local);world.set(bone.name,matrix);if(bone.shape==="none")continue;const geometry=rings(matrix),points=geometry.points.map(p=>p.map((v,i)=>+(v*factor+origin[i]).toFixed(6))),label=LABELS[bone.name]||bone.name.replaceAll("_"," ");const material=materialBy[bone.color]||"fox-fur";strokes.push({name:label+" · Kettu",shape:"sphere",points,edges:geometry.edges,color:colorBy[bone.color]||"#d96b24",actorName:character.name,sourceId:ID+":"+bone.name,libraryModel:ID,jointName:bone.name,parentJoint:bone.parent,material,editable:true})}return strokes}
