// AI-BRIDGE01A1: isolated non-executable draft only; not an approved external schema.
// Bounds are conservative prototype checks, not final product limits.
const DEFINITIONS={
  "shape.create": {
    "label": {
      "fi": "Perusmuodon luonti",
      "en": "Create primitive"
    },
    "category": "geometry",
    "parameters": {
      "kind": {
        "type": "enum",
        "values": [
          "line",
          "circle",
          "plane",
          "cube",
          "sphere",
          "cylinder",
          "cone"
        ],
        "label": {
          "fi": "Muoto",
          "en": "Shape"
        }
      }
    }
  },
  "group.transform": {
    "label": {
      "fi": "Ryhmän XYZ-muunnos",
      "en": "Group XYZ transform"
    },
    "category": "mechanics",
    "parameters": {
      "target": {
        "type": "target",
        "targetType": "group",
        "label": {
          "fi": "Ryhmä",
          "en": "Group"
        }
      },
      "unit": {
        "type": "enum",
        "values": [
          "native-xyz"
        ],
        "label": {
          "fi": "Yksikkö",
          "en": "Unit"
        }
      },
      "dx": {
        "type": "number",
        "min": -10,
        "max": 10,
        "label": {
          "fi": "Siirto X",
          "en": "Move X"
        }
      },
      "dy": {
        "type": "number",
        "min": -10,
        "max": 10,
        "label": {
          "fi": "Siirto Y",
          "en": "Move Y"
        }
      },
      "dz": {
        "type": "number",
        "min": -10,
        "max": 10,
        "label": {
          "fi": "Siirto Z",
          "en": "Move Z"
        }
      },
      "degrees": {
        "type": "number",
        "min": -180,
        "max": 180,
        "label": {
          "fi": "Kiertokulma (°)",
          "en": "Rotation (°)"
        }
      },
      "scale": {
        "type": "number",
        "min": 0.25,
        "max": 2,
        "label": {
          "fi": "Mittakaava",
          "en": "Scale"
        }
      },
      "axis": {
        "type": "enum",
        "values": [
          "x",
          "y",
          "z"
        ],
        "label": {
          "fi": "Akseli",
          "en": "Axis"
        }
      },
      "scaleAxis": {
        "type": "enum",
        "values": [
          null,
          "x",
          "y",
          "z"
        ],
        "label": {
          "fi": "Skaalausakseli",
          "en": "Scale axis"
        }
      }
    }
  },
  "route.create": {
    "label": {
      "fi": "XYZ-liikerata",
      "en": "XYZ route"
    },
    "category": "animation",
    "parameters": {
      "owner": {
        "type": "target",
        "targetType": "actor",
        "label": {
          "fi": "Hahmo",
          "en": "Actor"
        }
      },
      "unit": {
        "type": "enum",
        "values": [
          "native-xyz"
        ],
        "label": {
          "fi": "Yksikkö",
          "en": "Unit"
        }
      },
      "points": {
        "type": "xyz-list",
        "minItems": 2,
        "maxItems": 64,
        "min": -12,
        "max": 12,
        "minDistance": 0.055,
        "label": {
          "fi": "Reittipisteet",
          "en": "Route points"
        }
      }
    }
  },
  "joint.track": {
    "label": {
      "fi": "Nivelen liikeraita",
      "en": "Joint motion track"
    },
    "category": "animation",
    "parameters": {
      "part": {
        "type": "target",
        "targetType": "part",
        "label": {
          "fi": "Osa",
          "en": "Part"
        }
      },
      "axis": {
        "type": "enum",
        "values": [
          "x",
          "y",
          "z"
        ],
        "label": {
          "fi": "Akseli",
          "en": "Axis"
        }
      },
      "keys": {
        "type": "key-list",
        "minItems": 2,
        "maxItems": 48,
        "timeMin": 0,
        "timeMax": 12,
        "angleMin": -100,
        "angleMax": 100,
        "label": {
          "fi": "Avainruudut",
          "en": "Keyframes"
        }
      },
      "loop": {
        "type": "boolean",
        "label": {
          "fi": "Toisto",
          "en": "Loop"
        }
      }
    }
  }
};
// Every caller receives a fresh copy. These are draft metadata, not callable commands.
export function parameterCatalog(){return Object.entries(DEFINITIONS).map(([id,d])=>({id,...JSON.parse(JSON.stringify(d)),status:"draft-validation-only",externallyCallable:false}));}

// Shared by the draft package validator and the transient catalog controls.
export function listParameterIssue(field,values){
  if(!Array.isArray(values)||values.length<field.minItems||values.length>field.maxItems)return "length";
  const bounded=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
  for(const [index,value] of values.entries()){
    if(field.type==="xyz-list"){
      if(!Array.isArray(value)||value.length!==3||!value.every(n=>bounded(n,field.min,field.max)))return "route-point";
      if(index&&Math.hypot(...value.map((n,k)=>n-values[index-1][k]))<field.minDistance)return "route-point";
    }else{
      if(!value||Object.getPrototypeOf(value)!==Object.prototype||Object.keys(value).length!==2||
         !Object.hasOwn(value,"t")||!Object.hasOwn(value,"deg")||
         !bounded(value.t,field.timeMin,field.timeMax)||!bounded(value.deg,field.angleMin,field.angleMax)||
         (index===0?value.t!==field.timeMin:value.t<=values[index-1].t))return "joint-key";
    }
  }
  return null;
}

export function validateDraft(raw, context, {nativeRevision=false}={}) {
  // Draft data-only prototype: nothing is executed or persisted.
  const fail=reason=>({ok:false,reason,executionEnabled:false});
  const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
  const exact=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
  const id=v=>typeof v==="string"&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(v)&&!["constructor","prototype","__proto__"].includes(v);
  const number=(v,min,max)=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max;
  if(typeof raw!=="string"||raw.length>65536)return fail("input-size");
  const revisionValid=v=>nativeRevision?typeof v==='string'&&/^native-packet-1:[0-9a-f]{64}$/.test(v):Number.isSafeInteger(v)&&v>=0;
  let d;try{d=JSON.parse(raw);}catch{return fail("invalid-json");}
  if(!exact(d,["schema","project","revision","steps"])||d.schema!=="astral.tool.draft.0.1"||!id(d.project)||!revisionValid(d.revision)||!Array.isArray(d.steps)||d.steps.length<1||d.steps.length>32)return fail("package");
  if(!exact(context,["project","revision","targets"])||d.project!==context.project||d.revision!==context.revision||!Array.isArray(context.targets)||context.targets.length>2048)return fail("project-revision");
  const targets=new Map();
  for(const t of context.targets){
    if(!exact(t,["id","type"])||!id(t.id)||!["group","actor","part"].includes(t.type)||targets.has(t.id))return fail("target-inventory");
    targets.set(t.id,t.type);
  }
  const known=new Set(),allowed=new Set(Object.keys(DEFINITIONS));
  const target=(v,type)=>exact(v,["id","type"])&&v.type===type&&id(v.id)&&targets.get(v.id)===type;
  for(const s of d.steps){
    if(!exact(s,["id","operation","dependsOn","params"])||!id(s.id)||known.has(s.id)||!Array.isArray(s.dependsOn)||s.dependsOn.length>32)return fail("step");
    if(!allowed.has(s.operation))return fail("unknown-operation");
    if(new Set(s.dependsOn).size!==s.dependsOn.length||s.dependsOn.some(k=>!id(k)||!known.has(k)))return fail("dependency-order");
    const p=s.params;
    const fields=DEFINITIONS[s.operation].parameters;
    const failure={"shape.create":"shape-parameters","group.transform":"transform-parameters","route.create":"route-parameters","joint.track":"joint-parameters"}[s.operation];
    if(!exact(p,Object.keys(fields)))return fail(failure);
    for(const [key,f] of Object.entries(fields)){
      const v=p[key];
      if(f.type==="enum"&&!f.values.includes(v)||f.type==="target"&&!target(v,f.targetType)||f.type==="number"&&!number(v,f.min,f.max)||f.type==="boolean"&&typeof v!=="boolean")return fail(failure);
      if(f.type==="xyz-list"||f.type==="key-list"){
        const issue=listParameterIssue(f,v);
        if(issue)return fail(issue==="length"?failure:issue);
      }
    }
    known.add(s.id);
  }
  return {ok:true,stepCount:d.steps.length,executionEnabled:false};
}

export function verifyParameterDraft(){
  let count=0;const check=(v,m)=>{if(!v)throw Error(m);count++;};
  const context={project:"project-a",revision:5,targets:[{id:"g1",type:"group"},{id:"actor1",type:"actor"},{id:"wing1",type:"part"}]};
  const data={schema:"astral.tool.draft.0.1",project:"project-a",revision:5,steps:[
    {id:"a",operation:"shape.create",dependsOn:[],params:{kind:"cube"}},
    {id:"b",operation:"group.transform",dependsOn:["a"],params:{target:{id:"g1",type:"group"},unit:"native-xyz",dx:1,dy:0,dz:0,degrees:90,scale:1,axis:"z",scaleAxis:null}},
    {id:"c",operation:"route.create",dependsOn:["b"],params:{owner:{id:"actor1",type:"actor"},unit:"native-xyz",points:[[0,0,0],[1,1,1]]}},
    {id:"d",operation:"joint.track",dependsOn:["c"],params:{part:{id:"wing1",type:"part"},axis:"x",keys:[{t:0,deg:0},{t:1,deg:20}],loop:true}}
  ]};
  const before=JSON.stringify(context);
  const valid=(d=data,c=context)=>validateDraft(JSON.stringify(d),c);
  check(valid().ok&&valid().stepCount===4&&!valid().executionEnabled,"valid draft");
  for(const kind of ["line","circle","plane","cube","sphere","cylinder","cone"]){const d=JSON.parse(JSON.stringify(data));d.steps[0].params.kind=kind;check(valid(d).ok,kind);}
  const bad=(name,edit,reason)=>{const d=JSON.parse(JSON.stringify(data));edit(d);const r=valid(d);check(!r.ok&&r.reason===reason&&!r.executionEnabled,name);};
  bad("schema",d=>d.schema="2","package");
  bad("empty",d=>d.steps=[],"package");
  bad("size",d=>d.steps=Array.from({length:33},()=>d.steps[0]),"package");
  bad("wrong project",d=>d.project="project-b","project-revision");
  bad("old revision",d=>d.revision=4,"project-revision");
  bad("extra field",d=>d.script="alert(1)","package");
  bad("unknown operation",d=>d.steps[0].operation="pipe.create","unknown-operation");
  bad("menu command",d=>d.steps[0].operation="project.clear","unknown-operation");
  bad("unknown shape",d=>d.steps[0].params.kind="tube","shape-parameters");
  bad("shape extra field",d=>d.steps[0].params.code="x","shape-parameters");
  bad("duplicate step",d=>d.steps[1].id="a","step");
  bad("unknown dependency",d=>d.steps[1].dependsOn=["missing"],"dependency-order");
  bad("cycle",d=>d.steps[0].dependsOn=["b"],"dependency-order");
  bad("self dependency",d=>d.steps[0].dependsOn=["a"],"dependency-order");
  bad("duplicate dependency",d=>d.steps[1].dependsOn=["a","a"],"dependency-order");
  bad("coercion",d=>d.steps[1].params.dx="1","transform-parameters");
  bad("null number",d=>d.steps[1].params.dx=null,"transform-parameters");
  bad("translation range",d=>d.steps[1].params.dx=10.01,"transform-parameters");
  bad("angle range",d=>d.steps[1].params.degrees=-181,"transform-parameters");
  bad("scale range",d=>d.steps[1].params.scale=0,"transform-parameters");
  bad("axis",d=>d.steps[1].params.axis="w","transform-parameters");
  bad("scale axis",d=>d.steps[1].params.scaleAxis=2,"transform-parameters");
  bad("unit",d=>d.steps[1].params.unit="mm","transform-parameters");
  bad("index fallback",d=>d.steps[1].params.target.id="index:0","transform-parameters");
  bad("missing target",d=>d.steps[1].params.target.id="lost","transform-parameters");
  bad("wrong target type",d=>d.steps[1].params.target={id:"wing1",type:"part"},"transform-parameters");
  bad("owner mismatch",d=>d.steps[2].params.owner.id="g1","route-parameters");
  bad("route length",d=>d.steps[2].params.points=[[0,0,0]],"route-parameters");
  bad("route count",d=>d.steps[2].params.points=Array.from({length:65},()=>[0,0,0]),"route-parameters");
  bad("route XYZ",d=>d.steps[2].params.points[0]=[0,0],"route-point");
  bad("route bound",d=>d.steps[2].params.points[0]=[13,0,0],"route-point");
  bad("route duplicate",d=>d.steps[2].params.points[1]=[0,0,0],"route-point");
  bad("joint part",d=>d.steps[3].params.part.id="actor1","joint-parameters");
  bad("loop type",d=>d.steps[3].params.loop=1,"joint-parameters");
  bad("key count",d=>d.steps[3].params.keys=[],"joint-parameters");
  bad("first key",d=>d.steps[3].params.keys[0].t=.1,"joint-key");
  bad("nonascending",d=>d.steps[3].params.keys[1].t=0,"joint-key");
  bad("key time",d=>d.steps[3].params.keys[1].t=13,"joint-key");
  bad("key angle",d=>d.steps[3].params.keys[1].deg=101,"joint-key");
  check(!validateDraft("{",context).ok,"invalid JSON");
  check(!validateDraft(" ".repeat(65537),context).ok,"input size");
  check(!valid(data,{...context,targets:[...context.targets,context.targets[0]]}).ok,"duplicate target");
  check(!validateDraft(JSON.stringify(data).replace('"dx":1','"dx":1e999'),context).ok,"infinite number");
  check(JSON.stringify(context)===before,"context unchanged");
  return count;
}
