import { Babylon } from "./BabylonRuntime.mjs";
import { createAstralGraphicsCore, attachAstralBrowserLifecycle } from "./AstralGraphicsCore.mjs";
import { buildSenaatintoriPreset } from "./SenaatintoriPreset.mjs";
import { createSenaatintoriDragonAdapter } from "./SenaatintoriDragonAdapter.mjs";
import { createNativeDragonParts, createNativeDragonPoseAtTime } from "./NativeDragonSource.mjs";
import { createSenaatintoriGraphicsScene } from "./SenaatintoriGraphicsScene.mjs";
import { createDragonMaterialFactory } from "./DragonSurfaceMaterials.mjs";
import { createDragonPerformanceGovernor } from "./DragonPerformanceGovernor.mjs";

const canvas=document.querySelector("#renderCanvas");
const status=document.querySelector("#status");
const errorBox=document.querySelector("#error");
if(!canvas||!status||!errorBox)throw new Error("Senaatintori-testin HTML-rakenne puuttuu.");

let core=null,runtime=null,detachLifecycle=null,dragonMaterials=null,governor=null;
try{
  const requestedBackend=new URLSearchParams(window.location.search).get("backend");
  const preferWebGPU=requestedBackend!=="webgl2";
  const preset=buildSenaatintoriPreset();
  const dragonParts=createNativeDragonParts();
  const poseAtTime=createNativeDragonPoseAtTime(dragonParts,{
    geometryScale:4,
    pathScale:18,
    updatesPerSecond:12,
  });
  const adapter=createSenaatintoriDragonAdapter({
    cityParts:preset.parts,
    dragonParts,
    poseAtTime,
  });

  let backendDetails="";
  core=await createAstralGraphicsCore({
    canvas,
    babylon:Babylon,
    preferWebGPU,
    onFrame:({fps,frameCount})=>{
      if(frameCount%30===0){
        status.textContent=`${backendDetails} · ${Math.round(fps)} FPS · ${preset.counts.parts} kaupunkiosaa + ${dragonParts.length} lohikäärmeosaa`;
      }
    },
    onError:(error,meta)=>{
      console.error("Astral Senaatintori core",meta.phase,error);
      errorBox.textContent=`Grafiikkamoottorin toiminta keskeytyi: ${error.message||error}`;
    },
  });
  governor=createDragonPerformanceGovernor({
    engine:core.engine,
    initialQuality:quality,
    onQualityChange:(next,previous,averageFps)=>{
      dragonMaterials?.setQuality(next.tier);
      status.textContent=`Puhelimen suorituskykytila: ${next.tier.toUpperCase()} (${Math.round(averageFps||0)} FPS)`.
        concat(` · lentopose ${next.updatesPerSecond} päivitystä/s`);
    },
  });
  const scene=core.createScene({
    id:"senatintori-dragon-first-test",
    clearColor:new Babylon.Color4(0.012,0.022,0.042,1),
  });
  runtime=createSenaatintoriGraphicsScene(Babylon,core.engine,canvas,scene);
  await core.mount(adapter);
  await core.mount({
    id:"senatintori-camera",
    unmount(){runtime?.dispose();},
  });
  backendDetails=`Grafiikkareitti: ${core.backend.toUpperCase()}${core.fallbackReason?` · WebGPU-varasyy: ${core.fallbackReason}`:""}`;
  status.textContent=`${backendDetails} · laatu ${quality.toUpperCase()} · lento ${updatesPerSecond} päivitystä/s · Senaatintori ${preset.counts.parts} osaa · lohikäärme ${dragonParts.length} osaa`;
  detachLifecycle=attachAstralBrowserLifecycle(core);
  if(!document.hidden)core.start();
}catch(error){
  console.error(error);
  detachLifecycle?.();
  core?.dispose();
  errorBox.textContent=`Senaatintorin ja lohikäärmeen testin käynnistys epäonnistui: ${error.message||error}`;
  status.textContent="Testi ei käynnistynyt. Tarkista selaimen WebGPU/WebGL2-tuki ja konsoli.";
}
