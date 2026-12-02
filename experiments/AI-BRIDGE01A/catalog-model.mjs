// AI-BRIDGE01A1 isolated catalog model. No editor, DOM, storage or command execution.
// Input: docs/ai-bridge01a-catalog.draft.json; do not duplicate definitions.
export function createCatalog(source) {
 if(!source || source.executionEnabled!==false || !Array.isArray(source.commands) || !Array.isArray(source.externalExecutableCommands) || source.externalExecutableCommands.length!==0) throw Error("unsafe catalog");
 const ids=new Set();
 const classify=r=>r.category==="camera"?"camera":r.category==="animate"?"animation":r.category==="project"?"project":r.category==="edit"&&["geometry","maintenance"].includes(r.group)?"mechanics":r.category==="edit"?"geometry":"models";
 const rows=source.commands.map(r=>{
  if(!r || typeof r.id!=="string" || !/^[a-z][a-zA-Z0-9.]+$/.test(r.id) || ids.has(r.id) || r.externallyCallable!==false || r.status!=="internal-menu-descriptor" || !["fi","en"].every(k=>typeof r.label?.[k]==="string"&&r.label[k].trim()))throw Error("invalid descriptor");
  ids.add(r.id);return Object.freeze({id:r.id,category:classify(r),sourceCategory:r.category,group:r.group,kind:r.kind,status:r.status,label:Object.freeze({fi:r.label.fi,en:r.label.en}),externallyCallable:false});
 });
 const labels=Object.freeze({all:["Kaikki","All"],geometry:["Geometria ja muokkaus","Geometry and editing"],mechanics:["Mekaniikka ja rakenne","Mechanics and structure"],animation:["Animaatio","Animation"],camera:["Kamera","Camera"],models:["Mallit","Models"],project:["Projektit","Projects"],own:["Omat työkalut","My tools"]});
 let selected=null,category="all",query="",lang="fi",draft=[];
 const norm=s=>s.normalize("NFC").toLocaleLowerCase("fi").trim();
 const visible=()=>rows.filter(r=>(category==="all"||r.category===category)&&(!query||norm([r.label.fi,r.label.en,r.id].join(" ")).includes(norm(query))));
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
 check(c.list().length===46,"count");check(c.categories().length===8,"categories");check(c.list().every(r=>!r.externallyCallable),"no execution");
 for(const r of c.list()){check(c.select(r.id)&&c.detail().id===r.id,"selection "+r.id);check(Object.isFrozen(c.detail())&&Object.isFrozen(c.detail().label),"immutable "+r.id);}
 check(c.search("KUMOA")&&c.list().some(r=>r.id==="edit.undo"),"Finnish search");check(c.search("Undo")&&c.list().some(r=>r.id==="edit.undo"),"English search");check(c.search("edit.undo")&&c.list().length===1,"ID search");check(c.search(""),"clear search");check(c.setCategory("mechanics")&&c.list().some(r=>r.id==="edit.joints")&&c.list().every(r=>r.category==="mechanics"),"mechanics");check(c.setCategory("own")&&c.list().length===0&&c.detail()===null,"own placeholder");check(c.createToolStatus()==="planned-A2","creation not claimed");check(c.setCategory("all"),"reset");check(c.addDraftFavorite("edit.undo")&&!c.addDraftFavorite("edit.undo")&&!c.addDraftFavorite("unknown"),"draft favorites");const f=c.favorites();f.push("unknown");check(c.favorites().length===1,"copy");check(c.removeDraftFavorite("edit.undo")&&c.favorites().length===0,"remove");check(c.language("en")&&c.categories()[0].label==="All","English");check(c.language("fi")&&c.categories()[0].label==="Kaikki","Finnish");check(!c.setCategory("__proto__")&&!c.select("unknown")&&!c.search("x".repeat(121)),"invalid input");let rejected=false;try{createCatalog({...data,executionEnabled:true});}catch{rejected=true;}check(rejected,"execution rejected");check(c.status().executionEnabled===false,"still disabled");return checks;
}
