// AI-BRIDGE01A1 isolated catalog model. No editor, DOM, storage or command execution.
// Input: source menu descriptions plus the same draft definition used by validation.
import {parameterCatalog, validateDraft} from './parameter-draft.mjs';
const freezeData=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freezeData);Object.freeze(v);}return v;};
export function createCatalog(source) {
 if(!source || source.executionEnabled!==false || !Array.isArray(source.commands) || !Array.isArray(source.externalExecutableCommands) || source.externalExecutableCommands.length!==0) throw Error("unsafe catalog");
 const ids=new Set();
 const classify=r=>r.category==="camera"?"camera":r.category==="animate"?"animation":r.category==="project"?"project":r.category==="edit"&&["geometry","maintenance"].includes(r.group)?"mechanics":r.category==="edit"?"geometry":"models";
 const rows=source.commands.map(r=>{
  if(!r || typeof r.id!=="string" || !/^[a-z][a-zA-Z0-9.]+$/.test(r.id) || ids.has(r.id) || r.externallyCallable!==false || r.status!=="internal-menu-descriptor" || !["fi","en"].every(k=>typeof r.label?.[k]==="string"&&r.label[k].trim()))throw Error("invalid descriptor");
  ids.add(r.id);return Object.freeze({id:r.id,category:classify(r),sourceCategory:r.category,group:r.group,kind:r.kind,status:r.status,label:Object.freeze({fi:r.label.fi,en:r.label.en}),externallyCallable:false});
 });
 for(const d of parameterCatalog()){
  if(ids.has(d.id)||d.externallyCallable!==false||d.status!=="draft-validation-only")throw Error("invalid parameter descriptor");
  ids.add(d.id);rows.push(freezeData({...d,sourceCategory:d.category,group:"parameter-draft",kind:"draft"}));
 }
 const labels=Object.freeze({all:["Kaikki","All"],geometry:["Geometria ja muokkaus","Geometry and editing"],mechanics:["Mekaniikka ja rakenne","Mechanics and structure"],animation:["Animaatio","Animation"],camera:["Kamera","Camera"],models:["Mallit","Models"],project:["Projektit","Projects"],draft:["Parametriluonnokset","Parameter drafts"],own:["Omat työkalut","My tools"]});
 let selected=null,category="all",query="",lang="fi",draft=[];
 const norm=s=>s.normalize("NFC").toLocaleLowerCase("fi").trim();
 const visible=()=>rows.filter(r=>(category==="all"||category==="draft"&&r.status==="draft-validation-only"||r.category===category)&&(!query||norm([r.label.fi,r.label.en,r.id].join(" ")).includes(norm(query))));
 return Object.freeze({
  categories:()=>Object.keys(labels).map(id=>({id,label:labels[id][lang==="fi"?0:1]})),
  list:()=>visible().slice(),
  select(id){if(!visible().some(r=>r.id===id))return false;selected=id;return true;},
  detail:()=>rows.find(r=>r.id===selected)||null,
  setCategory(id){if(!Object.hasOwn(labels,id))return false;category=id;selected=null;return true;},
  search(value){if(typeof value!=="string"||value.length>120)return false;query=value;selected=null;return true;},
  language(value){if(!["fi","en"].includes(value))return false;lang=value;return true;},
  addDraftFavorite(id){if(!ids.has(id)||draft.includes(id))return false;draft=[...draft,id];return true;},
  removeDraftFavorite(id){if(!draft.includes(id))return false;draft=draft.filter(x=>x!==id);return true;},
  favorites:()=>draft.slice(),
  createToolStatus:()=>"planned-A2",
  status:()=>({category,query,lang,selected,executionEnabled:false})
 });
}

export function verifyCatalog(data){
 const c=createCatalog(data);let checks=0;const check=(v,m)=>{if(!v)throw Error(m);checks++;};
 check(c.list().length===50,"count");check(c.categories().length===9,"categories");check(c.list().filter(r=>r.status==="internal-menu-descriptor").length===46,"menu count");check(c.list().every(r=>!r.externallyCallable),"no execution");
 for(const r of c.list()){check(c.select(r.id)&&c.detail().id===r.id,"selection "+r.id);check(Object.isFrozen(c.detail())&&Object.isFrozen(c.detail().label),"immutable "+r.id);}
 check(c.search("KUMOA")&&c.list().some(r=>r.id==="edit.undo"),"Finnish search");check(c.search("Undo")&&c.list().some(r=>r.id==="edit.undo"),"English search");check(c.search("edit.undo")&&c.list().length===1,"ID search");check(c.search(""),"clear search");check(c.setCategory("mechanics")&&c.list().some(r=>r.id==="edit.joints")&&c.list().every(r=>r.category==="mechanics"),"mechanics");check(c.setCategory("own")&&c.list().length===0&&c.detail()===null,"own placeholder");check(c.createToolStatus()==="planned-A2","creation not claimed");check(c.setCategory("all"),"reset");check(c.addDraftFavorite("edit.undo")&&!c.addDraftFavorite("edit.undo")&&!c.addDraftFavorite("unknown"),"draft favorites");const f=c.favorites();f.push("unknown");check(c.favorites().length===1,"copy");check(c.removeDraftFavorite("edit.undo")&&c.favorites().length===0,"remove");check(c.language("en")&&c.categories()[0].label==="All","English");check(c.language("fi")&&c.categories()[0].label==="Kaikki","Finnish");check(!c.setCategory("__proto__")&&!c.select("unknown")&&!c.search("x".repeat(121)),"invalid input");let rejected=false;try{createCatalog({...data,executionEnabled:true});}catch{rejected=true;}check(rejected,"execution rejected");check(c.status().executionEnabled===false,"still disabled");
 check(c.setCategory("draft")&&c.list().length===4,"draft count");
 for(const r of c.list()){
  check(c.select(r.id)&&c.detail().status==="draft-validation-only","draft selection "+r.id);
  check(Object.isFrozen(r.parameters)&&Object.values(r.parameters).every(p=>Object.isFrozen(p)&&p.label.fi&&p.label.en),"frozen bilingual parameters "+r.id);
  check(!r.externallyCallable,"blocked "+r.id);
 }
 check(c.setCategory("all")&&c.search("group.transform")&&c.select("group.transform"),"shared draft search");
 const d=c.detail(),p=d.parameters;
 const context={project:"p",revision:1,targets:[{id:"g",type:"group"}]};
 const make=(scale)=>JSON.stringify({schema:"astral.tool.draft.0.1",project:"p",revision:1,steps:[{id:"s",operation:d.id,dependsOn:[],params:{target:{id:"g",type:"group"},unit:p.unit.values[0],dx:p.dx.min,dy:0,dz:p.dz.max,degrees:p.degrees.max,scale,axis:p.axis.values[0],scaleAxis:null}}]});
 check(validateDraft(make(p.scale.min),context).ok&&validateDraft(make(p.scale.max),context).ok,"catalog bounds accepted");
 check(!validateDraft(make(p.scale.max+.01),context).ok,"catalog bound enforced");
 const copy=parameterCatalog();copy.find(x=>x.id===d.id).parameters.scale.max=99;
 check(parameterCatalog().find(x=>x.id===d.id).parameters.scale.max===p.scale.max&&!validateDraft(make(99),context).ok,"metadata copy cannot alter validator");
 return checks;
}
