// SEIKKA photo field editor UI 01 — local-only image workflow and contextual helper.
import {analyzeSeikkaPhoto,setSeikkaPhotoEndpoints,setSeikkaPhotoWaterDepth,editSeikkaPhotoCell,buildSeikkaPhotoField} from "./seikka-photo-field-editor01.mjs";

const root=document.getElementById("seikka-photo-editor");
if(root&&!root.dataset.ready){
 root.dataset.ready="1";
 root.innerHTML=`
 <style>
 #seikka-photo-editor{position:absolute;inset:0;z-index:12;display:none;background:#101f29f5;color:#f5f2e9;overflow:auto;padding:12px;font:14px system-ui,sans-serif}
 #seikka-photo-editor.open{display:block}
 #seikka-photo-editor *{box-sizing:border-box}
 #seikka-photo-editor .spe-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;position:sticky;top:-12px;background:#101f29f5;padding:8px 0;z-index:2}
 #seikka-photo-editor button,#seikka-photo-editor select,#seikka-photo-editor input{font:inherit}
 #seikka-photo-editor button,#seikka-photo-editor select{border:1px solid #718b91;border-radius:9px;padding:8px;background:#203944;color:#fff}
 #seikka-photo-editor button[aria-pressed=true]{background:#76543d;border-color:#f0c98e}
 #seikka-photo-editor .spe-layout{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(230px,.8fr);gap:12px;max-width:1100px;margin:8px auto}
 #seikka-photo-editor .spe-panel{background:#1a303a;border:1px solid #ffffff24;border-radius:12px;padding:12px;min-width:0}
 #seikka-photo-editor canvas{width:100%;height:auto;display:block;background:#263b42;border-radius:8px;touch-action:pan-y;image-rendering:pixelated}
 #seikka-photo-editor .spe-tools{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
 #seikka-photo-editor .spe-muted{color:#c0d0d0;font-size:12px}
 #seikka-photo-editor .spe-help{position:sticky;top:56px;align-self:start}
 #seikka-photo-editor .spe-status{min-height:2.5em;color:#f0d7a8}
 #seikka-photo-editor label{display:block;margin:8px 0}
 #seikka-photo-editor input[type=range]{width:100%}
 @media(max-width:700px){#seikka-photo-editor .spe-layout{grid-template-columns:1fr}#seikka-photo-editor .spe-help{position:static}#seikka-photo-editor{padding:9px}}
 </style>
 <div class="spe-top"><strong>Seikka · kenttäeditori</strong><span class="spe-muted">Kuva käsitellään vain tässä selaimessa.</span><button type="button" data-close>Sulje</button></div>
 <div class="spe-layout">
  <section class="spe-panel">
   <label>Kentän pohjakuva <input id="spe-file" type="file" accept="image/*"></label>
   <div class="spe-tools"><label>Reitin väri <select id="spe-mode"><option value="light-paths">Vaalea reitti</option><option value="dark-paths">Tumma reitti</option></select></label><label>Vesialueet <input id="spe-water" type="checkbox" checked></label><label>Laava-alueet <input id="spe-lava" type="checkbox" checked></label></div>
   <label>Kuvan tulkinnan raja <input id="spe-threshold" type="range" min="0" max="255" value="127"><span id="spe-threshold-value">127</span></label>\n   <label>Vesiruudun uintisyvyys (m) <input id="spe-water-depth" type="number" min="0.1" max="20" step="0.1" value="1.2"></label><button type="button" id="spe-set-water-depth" disabled>Aseta syvyys valittuun vesiruutuun</button>\n   <label>Korkeuseron voimakkuus <input id="spe-elevation" type="range" min="0" max="8" step="0.1" value="2.4"><span id="spe-elevation-value">2.4</span></label>
   <div class="spe-tools"><button type="button" id="spe-analyze">Tulkinta: analysoi kuva</button><button type="button" id="spe-undo" disabled>Peruuta muutos</button></div>
   <canvas id="spe-grid" width="640" height="480" aria-label="Muokattava kenttäruudukko"></canvas>
   <div class="spe-tools" id="spe-palette"><button data-tile="." aria-pressed="true">Kuljettava</button><button data-tile="#">Seinä</button><button data-tile="W">Vesi</button><button data-tile="L">Laava</button><button data-point="start">Aseta alku</button><button data-point="exit">Aseta maali</button></div>
   <p class="spe-muted">Valitse ruutu kuvasta. Alku ja maali asetetaan vain kuljettavaan ruutuun. Valitse vesiruutu ja aseta sen syvyys metreinä; syvyyttä ei päätellä kuvan väristä. Jokainen muutos voidaan perua.</p>
   <div class="spe-tools"><button type="button" id="spe-build">Tarkista ja rakenna kenttäluonnos</button><button type="button" id="spe-playtest" disabled>Käynnistä kenttätesti</button><button type="button" id="spe-export" disabled>Vie kenttäluonnos JSON-tiedostona</button></div>
   <p id="spe-status" class="spe-status" role="status">Valitse ensin pohjakuva.</p>
  </section>
  <aside class="spe-panel spe-help" aria-label="Apuikkuna">
   <h3>Apuikkuna · kentän rakentaja</h3>
   <p id="spe-helper">Apuikkuna seuraa valittua ruutua ja kentän reittitarkistusta. Se ehdottaa korjauksia, mutta ei muuta kenttää ilman hyväksyntääsi.</p>
   <div id="spe-selection" class="spe-muted">Ei valittua ruutua.</div>
   <div class="spe-tools"><button type="button" id="spe-propose" disabled>Ehdota ruudun avausta</button><button type="button" id="spe-route-propose" disabled>Ehdota reitin korjausta</button><button type="button" id="spe-accept" disabled>Hyväksy ehdotus</button></div>
   <p class="spe-muted">Ehdotus näkyy ensin. Hyväksyminen lisää sen muutoshistoriaan, joten voit perua sen.</p>
   <hr>
   <p class="spe-muted">Värit, varjot ja perspektiivi voivat johtaa väärään tulkintaan. Tarkista erityisesti seinien aukot, veden ja laavan reunat sekä korkeuserot ennen kentän hyväksymistä.</p>
  </aside>
 </div>`;
 const $=id=>root.querySelector("#"+id),canvas=$("spe-grid"),ctx=canvas.getContext("2d");
 let sourceImage=null,draft=null,selected=null,tool=".",pointMode=null,proposal=null,history=[],built=null;
 const say=t=>$("spe-status").textContent=t;
 const copy=d=>({...d,grid:d.grid.map(r=>[...r]),waterDepths:d.waterDepths?.map(r=>[...r])||null,start:d.start?{...d.start}:null,exit:d.exit?{...d.exit}:null});
 const push=next=>{history.push(copy(draft));if(history.length>80)history.shift();draft=next;$("spe-undo").disabled=!history.length;proposal=null;$("spe-accept").disabled=true;$("spe-export").disabled=true;$("spe-playtest").disabled=true;draw();updateHelper();};
 const routeText=()=>draft?.start&&draft?.exit?(draft.routeExists?"Alku ja maali ovat yhteydessä.":"Reitti ei ole yhtenäinen."):"Aseta alku ja maali.";
 function draw(){
  ctx.clearRect(0,0,canvas.width,canvas.height);if(!draft){ctx.fillStyle="#263b42";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#dbe4dc";ctx.fillText("Valitse kuva",20,30);return;}
  const cw=canvas.width/draft.cols,ch=canvas.height/draft.rows;
  for(let r=0;r<draft.rows;r++)for(let c=0;c<draft.cols;c++){const t=draft.grid[r][c];ctx.fillStyle=t==="."?"#d6d3bc":t==="#"?"#28343b":t==="W"?"#247fc0":"#df642b";ctx.fillRect(c*cw,r*ch,cw+.5,ch+.5);}
  if(draft.start){ctx.fillStyle="#1d8b54";ctx.fillRect(draft.start.col*cw,draft.start.row*ch,cw,ch);}
  if(draft.exit){ctx.fillStyle="#e9c54a";ctx.fillRect(draft.exit.col*cw,draft.exit.row*ch,cw,ch);}
  if(selected){ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.strokeRect(selected.col*cw+1,selected.row*ch+1,cw-2,ch-2);}
 }
 function updateHelper(){
  const selectedWater=!!(selected&&draft&&draft.grid[selected.row][selected.col]==="W");$("spe-set-water-depth").disabled=!selectedWater;
  $("spe-selection").textContent=selected?("Valittu ruutu: rivi "+(selected.row+1)+", sarake "+(selected.col+1)+(draft?" · tyyppi "+draft.grid[selected.row][selected.col]+(draft.grid[selected.row][selected.col]==="W"?" · syvyys "+(draft.waterDepths?.[selected.row]?.[selected.col]??"ei määritetty")+" m":""):"")):"Ei valittua ruutua.";
  $("spe-helper").textContent=!draft?"Tuo kuva. Apuikkuna auttaa tulkitsemaan ruudukkoa ja tarkistamaan reitin.":(selected?"Valitun ruudun korkeusnäyte: "+draft.heights[selected.row][selected.col].toFixed(2)+". "+(draft.grid[selected.row][selected.col]==="#"?"Seinä estää kulun.":draft.grid[selected.row][selected.col]==="W"?"Vesiruutu ei ole kuljettava.":draft.grid[selected.row][selected.col]==="L"?"Laavaruutu ei ole kuljettava.":"Ruutu on tulkittu kuljettavaksi.")+" "+routeText():"Koko kenttä: "+draft.cols+" × "+draft.rows+" ruutua. "+routeText());
  $("spe-propose").disabled=!selected||!draft||draft.grid[selected.row][selected.col]===".";$("spe-route-propose").disabled=!draft?.start||!draft?.exit||!!draft?.routeExists;
 }
 function analyze(){
  if(!sourceImage){say("Valitse ensin pohjakuva.");return;}
  const tmp=document.createElement("canvas");tmp.width=sourceImage.width;tmp.height=sourceImage.height;const c=tmp.getContext("2d",{willReadFrequently:true});c.drawImage(sourceImage,0,0);
  try{const threshold=Number($("spe-threshold").value);draft=analyzeSeikkaPhoto(c.getImageData(0,0,tmp.width,tmp.height),{mode:$("spe-mode").value,threshold,elevationScale:Number($("spe-elevation").value),waterColor:$("spe-water").checked,lavaColor:$("spe-lava").checked});history=[];selected=null;built=null;$("spe-undo").disabled=true;$("spe-export").disabled=true;say("Kuva tulkittu. Tarkista värit ja aseta alku sekä maali.");draw();updateHelper();}
  catch(e){say("Kuvan tulkinta epäonnistui: "+e.message);}
 }
 $("spe-file").addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;if(!file.type.startsWith("image/")){say("Valitse kuvatiedosto.");return;}try{sourceImage=await createImageBitmap(file);say("Kuva ladattu paikallisesti. Käynnistä tulkinta.");}catch(_){say("Kuvaa ei voitu avata.");}});
 $("spe-threshold").addEventListener("input",e=>$("spe-threshold-value").textContent=e.target.value);
 $("spe-elevation").addEventListener("input",e=>$("spe-elevation-value").textContent=Number(e.target.value).toFixed(1));
 $("spe-analyze").addEventListener("click",analyze);
 $("spe-set-water-depth").addEventListener("click",()=>{if(!selected||!draft||draft.grid[selected.row][selected.col]!=="W")return;try{const depth=Number($("spe-water-depth").value);push(setSeikkaPhotoWaterDepth(draft,selected,depth));say("Vesiruudun uintisyvyys asetettu: "+depth.toFixed(1)+" m. Jokainen vesiruutu määritetään erikseen.");}catch(e){say("Syvyyttä ei voitu asettaa: "+e.message);}});
 $("spe-undo").addEventListener("click",()=>{if(!history.length)return;draft=history.pop();$("spe-undo").disabled=!history.length;proposal=null;built=null;draw();updateHelper();say("Viimeisin muutos peruttu.");});
 $("spe-palette").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.tile){tool=b.dataset.tile;pointMode=null;root.querySelectorAll("[data-tile]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));}if(b.dataset.point)pointMode=b.dataset.point;});
 canvas.addEventListener("click",e=>{if(!draft)return;const rect=canvas.getBoundingClientRect(),cell={col:Math.max(0,Math.min(draft.cols-1,Math.floor((e.clientX-rect.left)/rect.width*draft.cols))),row:Math.max(0,Math.min(draft.rows-1,Math.floor((e.clientY-rect.top)/rect.height*draft.rows)))};selected=cell;proposal=null;$("spe-accept").disabled=true;
  try{if(pointMode){if(draft.grid[cell.row][cell.col]!=="."){say("Alku ja maali täytyy asettaa kuljettavaan ruutuun.");draw();updateHelper();return;}const start=pointMode==="start"?cell:draft.start,exit=pointMode==="exit"?cell:draft.exit;if(start&&exit)push(setSeikkaPhotoEndpoints(draft,start,exit));else{history.push(copy(draft));draft={...draft,[pointMode]:cell};draw();updateHelper();}pointMode=null;say("Piste asetettu. "+routeText());}
  else if(draft.grid[cell.row][cell.col]!==tool){push(editSeikkaPhotoCell(draft,cell,tool));say("Ruutua muokattu. "+routeText());}
  else{draw();updateHelper();}
  }catch(err){say("Muutos ei onnistunut: "+err.message);}
 });
 function routeRepairChanges(){
  if(!draft?.start||!draft?.exit||draft.routeExists)return [];
  const rows=draft.rows,cols=draft.cols,start=draft.start,goal=draft.exit,key=p=>p.row*cols+p.col;
  const queue=[start],seen=new Set([key(start)]),from=new Map();
  while(queue.length){const p=queue.shift();if(p.row===goal.row&&p.col===goal.col)break;
   for(const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={row:p.row+dr,col:p.col+dc};if(n.row<0||n.row>=rows||n.col<0||n.col>=cols)continue;const tile=draft.grid[n.row][n.col];if(tile==="W"||tile==="L"||seen.has(key(n)))continue;seen.add(key(n));from.set(key(n),key(p));queue.push(n);}
  }
  if(!seen.has(key(goal)))return [];
  const changes=[];let cursor=key(goal);while(cursor!==key(start)){const row=Math.floor(cursor/cols),col=cursor%cols;if(draft.grid[row][col]==="#")changes.push({row,col,tile:"."});cursor=from.get(cursor);if(cursor===undefined)return [];}
  return changes.reverse();
 }
 $("spe-route-propose").addEventListener("click",()=>{const changes=routeRepairChanges();if(!changes.length){say("Apuikkuna ei löytänyt turvallista korjausehdotusta. Vesi ja laava säilyvät esteinä.");return;}proposal={kind:"route",changes};$("spe-accept").disabled=false;$("spe-helper").textContent="Reittiehdotus: avataan "+changes.length+" seinäruutua lyhyimmältä mahdolliselta reitiltä. Vesi ja laava säilyvät esteinä. Mitään ei muuteta ennen hyväksyntääsi.";});
 $("spe-propose").addEventListener("click",()=>{if(!selected||!draft)return;proposal={kind:"cell",changes:[{...selected,tile:"."}]};$("spe-accept").disabled=false;$("spe-helper").textContent="Ehdotus: muuta valittu ruutu kuljettavaksi. Tämä voi avata reitin. Hyväksy vasta, kun muutos vastaa pohjakuvaa.";});
 $("spe-accept").addEventListener("click",()=>{if(!proposal)return;let next=draft;for(const change of proposal.changes||[])next=editSeikkaPhotoCell(next,{row:change.row,col:change.col},change.tile);const count=proposal.changes?.length||0;push(next);say("Apuikkunan ehdotus hyväksyttiin ("+count+" ruutua) ja kirjattiin historiaan.");});
 $("spe-build").addEventListener("click",()=>{try{if(!draft?.start||!draft?.exit)throw new Error("Aseta ensin alku ja maali.");built=buildSeikkaPhotoField(draft);$("spe-export").disabled=false;$("spe-playtest").disabled=false;say("Kenttäluonnos tarkistettu. Mukana kaikki kahdeksan hahmoa: UFO, lohikäärme, hai, avustaja, taikuri, pupu, kettu ja käärme. Lentotila: "+built.actorField.airspace.cells.length+" avointa 3D-solua ja "+built.actorField.flightBlockers.length+" korkeudellista seinäestettä; "+built.actorField.flightCorridors.length+" lentokäytäväaluetta. Laskeutumispaikkoja "+built.actorField.landingCandidates.length+" (ehdokkaita, eivät vielä hyväksyttyjä). Hain vesialueita "+built.actorField.waterBodies.length+" yhtenäistä kokonaisuutta; syvyys määritelty "+(built.actorField.waterDepthAuthored?"kaikille vesiruuduille":"vain osalle tai ei lainkaan")+". Rantasiirtymä vaatii vielä määrityksen. "+built.actorSupport.map(a=>a.name+": "+(a.actorId==="shark"&&a.status==="needs-water-route"?"tarvitsee vesireitin":a.status==="needs-altitude-aware-collision"?"tarvitsee lentokorkeuden törmäystarkistuksen":a.status==="needs-airspace-and-landing-validation"?"tarvitsee lentotilan ja laskeutumispaikat":"vaatii uimareitin tarkistuksen")).join("; ")+". Voit käynnistää erillisen pelitestin.");}catch(e){built=null;$("spe-export").disabled=true;$("spe-playtest").disabled=true;say("Kentän tarkistus ei mennyt läpi: "+e.message);}});
 $("spe-playtest").addEventListener("click",()=>{if(!built)return;window.dispatchEvent(new CustomEvent("seikka:field-draft-ready",{detail:{field:built,draft}}));say("Kenttätesti käynnistettiin. Sulje editori palataksesi peliin.");});
 $("spe-export").addEventListener("click",()=>{if(!built)return;const data={schema:built.schema,grid:built.grid,start:built.start,exit:built.exit,route:built.route,cellSize:built.cellSize,bounds:built.bounds,waterZones:built.waterZones,lavaZones:built.lavaZones,waterDepths:draft.waterDepths,sourceThreshold:built.sourceThreshold};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="seikka-kenttaluonnos.json";a.click();URL.revokeObjectURL(url);say("Kenttäluonnos viety JSON-tiedostona.");});
 root.querySelector("[data-close]").addEventListener("click",()=>root.classList.remove("open"));
 draw();
}
document.getElementById("seikka-photo-editor-open")?.addEventListener("click",()=>document.getElementById("seikka-photo-editor")?.classList.add("open"));
