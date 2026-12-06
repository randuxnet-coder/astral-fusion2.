(() => {
  'use strict';
  const sub=(a,b)=>a.map((x,i)=>x-b[i]);
  const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
  const unit=a=>a.map(x=>x/Math.hypot(...a));
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  function frame(part) {
    const [a,b,c]=part.shape==='sphere'?[0,20,10]:[0,1,2];
    if(!part.points[c]||!part.points[b])return null;
    const origin=part.points[a], along=sub(part.points[b],origin), normal=cross(along,sub(part.points[c],origin));
    if(Math.hypot(...normal)<1e-10)return null;
    const x=unit(along), z=unit(normal);
    return {origin,scale:Math.hypot(...along),axes:[x,cross(z,x),z]};
  }
  const model='astral-dragon-d01';
  const instance=p=>p?.libraryModel===model && /^dragon-[a-f0-9-]{36}-/.test(p.sourceId)?p.sourceId.slice(0,43):null;
  const key=p=>p.sourceId.slice(44);
  let definition, sceneReader=null, selectedReader=null;
  function bindings(){
    if(definition)return definition;
    const template=new Map(window.AstralDragonParts(false).map(p=>[key(p),p]));
    const joints=new Map(), owners=new Map();
    function joint(id,parent,axis=[0,0,1],pivot=null,limit=65){
      const part=template.get(id),basis=frame(part);
      const offset=sub(pivot||basis.origin,basis.origin);
      joints.set(id,{id,parent,limit,axis:basis.axes.map(a=>dot(a,axis)),offset:basis.axes.map(a=>dot(a,offset)/basis.scale)});
      owners.set(id,id);
    }
    joint('spine',null,[0,1,0],[.11,.02,0],30);
    owners.set('chest','spine');
    for(let i=0;i<6;i++)for(const base of ['crest','plate'])owners.set(base+i,i<4?'spine':null);
    for(let i=1;i<=3;i++)joint('neck'+i,i===1?'spine':'neck'+(i-1));
    joint('skull','neck3',[0,0,1],[-.61,.38,0]);
    joint('jaw','skull',[0,0,1],[-.68,.31,0],40);
    owners.set('snout','skull');
    for(const s of ['L','R']){
      const sign=s==='L'?1:-1;
      for(const base of ['horn','eye'])owners.set(base+s,'skull');
      for(let i=0;i<3;i++)owners.set('tooth'+s+i,'skull');
      joint('humerus'+s,'spine',[sign,0,0]);
      joint('forearm'+s,'humerus'+s,[sign,0,0]);
      for(let i=1;i<=2;i++)joint('digit'+s+i,'forearm'+s,[0,sign,0]);
      for(const leg of ['fore','hind']){
        const id=leg+s;
        joint(id+'upper',leg==='fore'?'spine':null);
        joint(id+'lower',id+'upper');joint(id+'foot',id+'lower');
        for(let i=-1;i<=1;i++)owners.set(id+'toe'+i,id+'foot');
      }
    }
    for(let i=1;i<=6;i++)joint('tail'+i,i===1?null:'tail'+(i-1),[0,1,0]);
    definition={joints,owners};return definition;
  }
  function prepare(parts,id,degrees,rotate){
    const {joints,owners}=bindings(),spec=joints.get(id),part=parts.find(p=>key(p)===id);
    if(!spec||!part||!Number.isFinite(degrees))return null;
    const next=Math.max(-spec.limit,Math.min(spec.limit,degrees));
    const delta=next-(part.jointDegrees||0);
    if(!delta)return null;
    return transform(parts,part,spec,spec.axis,delta*Math.PI/180,rotate,next);
  }
  function world(basis,local){
    return [0,1,2].map(k=>basis.axes.reduce((sum,a,i)=>sum+a[k]*local[i],0));
  }
  function pivotOf(basis,spec){
    return world(basis,spec.offset).map((v,k)=>basis.origin[k]+basis.scale*v);
  }
  function quaternion(axis,angle){
    return [...axis.map(v=>v*Math.sin(angle/2)),Math.cos(angle/2)];
  }
  function compose(a,b){
    const v=cross(a,b).map((n,i)=>n+a[3]*b[i]+b[3]*a[i]);
    return unit([...v,a[3]*b[3]-dot(a.slice(0,3),b)]);
  }
  function orientation(part,spec){
    const saved=part.jointQuaternion;
    if(Array.isArray(saved)&&saved.length===4&&saved.every(Number.isFinite)&&Math.hypot(...saved)>1e-9)return unit(saved);
    return quaternion(spec.axis,(part.jointDegrees||0)*Math.PI/180);
  }
  function prepareFree(parts,id,axis,angle,rotate){
    const spec=bindings().joints.get(id),part=parts.find(p=>key(p)===id);
    if(!spec||!part||id==='jaw')return null;
    const q=orientation(part,spec);
    if(!axis){
      const length=Math.hypot(...q.slice(0,3));
      if(length<1e-10)return null;
      axis=q.slice(0,3).map(v=>-v/length);
      angle=2*Math.atan2(length,q[3]);
    }
    if(!Number.isFinite(angle)||Math.abs(angle)<1e-10||!axis.every(Number.isFinite)||Math.hypot(...axis)<1e-10)return null;
    axis=unit(axis);
    const change=transform(parts,part,spec,axis,angle,rotate,0);
    if(change)change.orientation=compose(q,quaternion(axis,angle));
    return change;
  }
  function transform(parts,part,spec,localAxis,angle,rotate,next){
    const {joints,owners}=bindings(), id=spec.id, basis=frame(part);
    if(!basis)return null;
    const pivot=pivotOf(basis,spec),axis=world(basis,localAxis);
    const changes=[];
    for(const p of parts){
      let owner=owners.get(key(p));
      while(owner&&owner!==id)owner=joints.get(owner)?.parent;
      if(owner!==id)continue;
      const points=p.points.map(q=>rotate(q,pivot,axis,angle));
      if(!points.every(q=>q.every(Number.isFinite)))return null;
      changes.push({p,points});
    }
    const moved=new Map(changes.map(change=>[key(change.p),change]));
    for(const membrane of parts){
      const links=membrane.wingAttachments;
      if(!Array.isArray(links)||links.length!==membrane.points.length)continue;
      let follows=false;
      const points=membrane.points.map((point,i)=>{
        const link=links[i];
        if(!Array.isArray(link))return point.slice();
        const bone=moved.get(link[0]),index=link[1];
        if(!bone||!Number.isInteger(index)||!bone.points[index])return point.slice();
        follows=true;
        return point.map((v,k)=>v+(bone.points[index][k]-bone.p.points[index][k]));
      });
      if(follows)changes.push({p:membrane,points});
    }
    for(const parent of parts){
      const seam=parent.tailSeam;
      if(!seam)continue;
      const child=moved.get(seam.child),self=moved.get(key(parent));
      if(!child||seam.count!==24||!Number.isInteger(seam.start)||
         seam.start<0||seam.start+seam.count!==parent.points.length||child.points.length<26)continue;
      const points=self?.points||parent.points.slice();
      for(let j=0;j<seam.count;j++)points[seam.start+j]=child.points[2+j].slice();
      if(!self)changes.push({p:parent,points});
    }
    return {part,next,changes};
  }
  function tipChain(id){
    const leg=/^(fore|hind)([LR])foot$/.exec(id);
    if(leg)return ['upper','lower','foot'].map(part=>leg[1]+leg[2]+part);
    const wing=/^digit([LR])[12]$/.exec(id);
    if(wing)return ['humerus'+wing[1],'forearm'+wing[1],id];
    return null;
  }
  function solveTip(parts,id,target,rotate){
    const chain=tipChain(id);
    if(!chain||!target.every(Number.isFinite))return null;
    const copies=parts.map(p=>({...p})), byId=new Map(copies.map(p=>[key(p),p]));
    const bones=chain.map(k=>byId.get(k));
    if(bones.some(p=>!p))return null;
    const positions=[...bones.map(p=>p.points[0]),bones[2].points[1]].map(p=>p.slice());
    const root=positions[0],lengths=bones.map(p=>Math.hypot(...sub(p.points[1],p.points[0])));
    if(lengths.some(n=>n<1e-8))return null;
    const reach=lengths.reduce((a,b)=>a+b),tolerance=reach*1e-5;
    const distance=(a,b)=>Math.hypot(...sub(a,b));
    if(distance(positions[3],target)<tolerance)return null;
    function extend(origin,toward,length,fallback){
      let v=sub(toward,origin);
      if(Math.hypot(...v)<1e-10)v=fallback;
      const direction=unit(v);
      return origin.map((x,k)=>x+direction[k]*length);
    }
    const initial=bones.map(p=>sub(p.points[1],p.points[0]));
    if(distance(root,target)>=reach){
      for(let i=0;i<3;i++)positions[i+1]=extend(positions[i],target,lengths[i],initial[i]);
    }else{
      // Give a fully straight chain a bend direction when the target lies on its axis.
      const line=unit(sub(positions[3],root));
      if(Math.hypot(...cross(line,initial[0]))<tolerance && Math.hypot(...cross(line,sub(target,root)))<tolerance){
        const normal=frame(bones[0]).axes[1];
        positions[1]=positions[1].map((v,k)=>v+normal[k]*reach*.05);
      }
      for(let pass=0;pass<40;pass++){
        positions[3]=target;
        for(let i=2;i>=0;i--)positions[i]=extend(positions[i+1],positions[i],lengths[i],initial[i].map(n=>-n));
        positions[0]=root;
        for(let i=0;i<3;i++)positions[i+1]=extend(positions[i],positions[i+1],lengths[i],initial[i]);
        if(distance(positions[3],target)<tolerance)break;
      }
    }
    const poses=[];
    for(const [i,bone] of bones.entries()){
      const basis=frame(bone),direction=unit(sub(positions[i+1],positions[i]));
      const perpendicular=cross(basis.axes[0],direction),sin=Math.hypot(...perpendicular);
      const angle=Math.atan2(sin,dot(basis.axes[0],direction));
      if(angle<1e-9)continue;
      const axis=sin<1e-9?basis.axes[1]:unit(perpendicular);
      const turn=prepareFree(copies,chain[i],basis.axes.map(a=>dot(a,axis)),angle,rotate);
      if(!turn)return null;
      for(const {p,points} of turn.changes)p.points=points;
      poses.push({part:parts[copies.indexOf(bone)],orientation:turn.orientation});
    }
    if(!poses.length)return null;
    return {poses,changes:copies.flatMap((p,i)=>p.points===parts[i].points?[]:[{p:parts[i],points:p.points}])};
  }
  function install({getScene,getSelected,remember,changed,attach,rotate,en,active,canvas,project,camera,orbit,preview,insertParts}){
    sceneReader=getScene;selectedReader=getSelected;
    const tr=(fi,eng)=>en?eng:fi;
    const bar=document.createElement('div');
    bar.id='dragon-pose-bar';bar.setAttribute('role','group');
    bar.setAttribute('aria-label',tr('Lohikäärmeen nivelet','Dragon joints'));
    const style=document.createElement('style');
    style.textContent=`
      #k055g-tools:has(>#dragon-pose-bar)>:not(#dragon-pose-bar){display:none!important}
      #k055g-tools:has(>#dragon-pose-bar){display:flex!important;box-sizing:border-box;max-width:100%}
      #dragon-pose-bar{display:flex;align-items:center;gap:2px;width:100%;min-width:0}
      #dragon-pose-bar select{flex:1 1 110px;min-width:0;width:0}
      #dragon-pose-bar button,#dragon-pose-bar select{box-sizing:border-box;min-height:44px;margin:0;padding:2px 4px;font:inherit}
      #dragon-pose-bar button{flex:0 0 auto;min-width:44px;width:auto}
      #dragon-pose-bar [hidden]{display:none!important}
      #dragon-pose-bar output{flex:0 0 3ch;text-align:center;font-variant-numeric:tabular-nums}
    `;
    document.head.append(style);
    const select=document.createElement('select');
    select.setAttribute('aria-label',tr('Nivel','Joint'));
    const output=document.createElement('output');
    output.setAttribute('aria-label',tr('Nivelkulma','Joint angle'));
    let opener;
    const mode=document.createElement('select');
    mode.setAttribute('aria-label',tr('Kiertosuunta','Rotation mode'));
    for(const [value,label] of [['free',tr('Vapaa','Free')],['tip',tr('Tartu kärkeen','Grab tip')],['0','X'],['1','Y'],['2','Z']])
      mode.add(new Option(label,value));
    mode.style.flex='0 0 4.8em';mode.style.width='4.8em';
    const handle=button('⟳',()=>{});
    handle.setAttribute('aria-label',tr('Kierrä osan pituusakselia vetämällä','Drag to twist the part'));
    const marker=document.createElement('span');
    marker.setAttribute('aria-hidden','true');
    marker.style.cssText='position:fixed;pointer-events:none;border:2px solid gold;border-radius:50%;width:12px;height:12px;transform:translate(-50%,-50%);z-index:8000';
    handle.style.cssText='position:fixed;touch-action:none;transform:translate(-50%,-50%);width:44px;height:44px;border:2px solid gold;border-radius:50%;background:#14293f;color:white;z-index:8000;font-size:23px';
    const highlight=document.createElement('span');
    highlight.setAttribute('aria-hidden','true');
    highlight.style.cssText='position:fixed;pointer-events:none;transform-origin:left center;border-top:2px solid gold;z-index:7999';
    function indicate(){
      if(!bar.isConnected)return;
      const p=current(),basis=p&&frame(p);
      const visible=bar.isConnected && active() && basis;
      highlight.hidden=handle.hidden=marker.hidden=!visible;
      if(!visible)return;
      const spec=bindings().joints.get(key(p)),pivot=project(pivotOf(basis,spec));
      const tip=project(p.points[p.shape==='sphere'?20:1]),r=canvas.getBoundingClientRect();
      const inside=(x,y)=>x>=r.left && x<=r.right && y>=r.top && y<=r.bottom;
      highlight.hidden=!inside(pivot.x,pivot.y)||!inside(tip.x,tip.y);
      highlight.style.left=pivot.x+'px';highlight.style.top=pivot.y+'px';
      highlight.style.width=Math.hypot(tip.x-pivot.x,tip.y-pivot.y)+'px';
      highlight.style.transform='rotate('+Math.atan2(tip.y-pivot.y,tip.x-pivot.x)+'rad)';
      marker.hidden=!inside(pivot.x,pivot.y);
      marker.style.left=pivot.x+'px';marker.style.top=pivot.y+'px';
      handle.hidden=key(p)==='jaw'||!inside(tip.x,tip.y)||r.width<44||r.height<44;
      handle.style.left=Math.max(r.left+22,Math.min(r.right-22,tip.x))+'px';
      handle.style.top=Math.max(r.top+22,Math.min(r.bottom-22,tip.y))+'px';
    }
    const pointers=new Map();
    let gesture=null, cameraOnly=false;
    function restore(){
      if(!gesture?.change)return;
      for(const [p,points] of gesture.before)p.points=points;
      gesture.change=null;
    }
    function cancelInput(){
      restore();gesture=null;pointers.clear();cameraOnly=false;
    }
    function interrupt(){
      if(!pointers.size)return;
      cancelInput();preview();indicate();
    }
    window.addEventListener('blur',interrupt);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt();});
    function close(focus=false){
      cancelInput();
      bar.remove();handle.remove();marker.remove();highlight.remove();preview();
      if(focus)opener?.focus();
    }
    let target;
    const parts=()=>getScene().filter(p=>instance(p)===target);
    const current=()=>parts().find(p=>key(p)===select.value);
    function refresh(){
      const hinge=select.value==='jaw';
      const grabbing=mode.value==='tip';
      mode.style.flexBasis=grabbing?'8em':'4.8em';
      mode.hidden=hinge;
      output.hidden=reset.hidden=grabbing;
      handle.textContent=grabbing?'✥':'⟳';
      handle.setAttribute('aria-label',grabbing?tr('Vedä kärkeä','Drag tip'):tr('Kierrä osan pituusakselia vetämällä','Drag to twist the part'));
      minus.title=grabbing?tr('Kauemmas','Farther'):tr('Vähennä 5°','Subtract 5°');
      plus.title=grabbing?tr('Lähemmäs','Closer'):tr('Lisää 5°','Add 5°');
      for(const b of [minus,plus])b.setAttribute('aria-label',b.title);
      minus.textContent=grabbing?'Z−':'−';plus.textContent=grabbing?'Z+':'+';
      for(const option of select.options)option.disabled=grabbing&&!tipChain(option.value);
      minus.hidden=plus.hidden=!hinge&&mode.value==='free';
      const p=current();
      const q=p&&orientation(p,bindings().joints.get(select.value));
      output.textContent=(hinge?(p?.jointDegrees||0):q?Math.round(2*Math.atan2(Math.hypot(...q.slice(0,3)),Math.abs(q[3]))*180/Math.PI):0)+'°';
      indicate();
    }
    function allowed(change){
      const moving=new Set(change.changes.map(item=>item.p));
      const ids=new Map(getScene().filter(p=>p._b13cUID).map(p=>[p._b13cUID,p]));
      return !getScene().some(p=>[p._b13cLink?.A,p._b13cLink?.B].some(link=>
        link?.uid && moving.has(p)!==moving.has(ids.get(link.uid))));
    }
    function commit(change){
      if(!change)return;
      if(!allowed(change)){window.alert(tr('Liike estetty: lukittu liitos toiseen osaan.','Motion blocked by a locked link to another part.'));return;}
      remember();
      for(const {p,points} of change.changes){p.points=points;attach(p);}
      if(change.poses){
        for(const pose of change.poses){pose.part.jointDegrees=0;pose.part.jointQuaternion=pose.orientation;}
      }else change.part.jointDegrees=change.next;
      if(change.orientation)change.part.jointQuaternion=change.orientation;
      changed();refresh();
    }
    function axisOfMode(){return [0,1,2].map(i=>Number(mode.value)===i?1:0);}
    function tipTarget(p,dx,dy,depth){
      const [yaw,pitch]=camera(),right=[Math.cos(yaw),0,Math.sin(yaw)];
      const up=[Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch)];
      const forward=cross(right,up),tip=p.points[1];
      const scale=project(tip.map((v,k)=>v+right[k])).x-project(tip).x;
      return tip.map((v,k)=>v+(dx*right[k]-dy*up[k])/scale+depth*forward[k]);
    }
    function move(step){
      const p=current();if(!p)return;
      if(mode.value==='tip'){
        const depth=Math.sign(step)*frame(p).scale*.15;
        commit(solveTip(parts(),select.value,tipTarget(p,0,0,depth),rotate));return;
      }
      commit(select.value==='jaw'?prepare(parts(),'jaw',step?(p.jointDegrees||0)+step:0,rotate):
        prepareFree(parts(),select.value,step?axisOfMode():null,step*Math.PI/180,rotate));
    }
    function hit(x,y){
      let picked,depth=-Infinity;
      const {owners}=bindings();
      for(const p of parts()){
        const owner=owners.get(key(p));
        if(!owner||(mode.value==='tip'&&!tipChain(owner)))continue;
        const projected=p.points.map(project);
        for(const face of p.skin?.faces||[]){
          const [a,b,c]=face.map(i=>projected[i]);
          if(!a||!b||!c)continue;
          const den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
          if(Math.abs(den)<1e-8)continue;
          const u=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/den;
          const v=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/den;
          const z=u*a.depth+v*b.depth+(1-u-v)*c.depth;
          if(u>=0&&v>=0&&u+v<=1&&z>depth){picked=owner;depth=z;}
        }
      }
      return picked;
    }
    function input(e){
      if(!bar.isConnected)return;
      const down=e.type==='pointerdown',id=e.pointerId;
      if(down ? (e.target!==canvas&&e.target!==handle) : !pointers.has(id))return;
      e.preventDefault();e.stopImmediatePropagation();
      const point=[e.clientX,e.clientY],old=pointers.get(id);
      if(down){
        e.target.setPointerCapture(id);pointers.set(id,point);
        if(pointers.size>1){restore();gesture=null;cameraOnly=true;preview();indicate();return;}
        const owner=e.target===handle?select.value:hit(...point);
        if(owner){
          select.value=owner;refresh();
          gesture={start:point,twist:e.target===handle,before:new Map(parts().map(p=>[p,p.points]))};
        }
        return;
      }
      if(e.type!=='pointermove'){
        const change=gesture?.change;
        restore();gesture=null;pointers.delete(id);
        if(!pointers.size)cameraOnly=false;
        if(change&&e.type==='pointerup')commit(change);
        else {preview();indicate();}
        return;
      }
      pointers.set(id,point);
      // Zoom belongs to the pair. A lifted finger must not turn the
      // trailing touch into a camera orbit or start a second pose.
      if(cameraOnly && pointers.size!==2)return;
      if(!gesture||cameraOnly){
        const other=[...pointers].find(([key])=>key!==id)?.[1];
        const span=p=>Math.hypot(p[0]-other[0],p[1]-other[1]);
        const factor=other?0.5:1;
        orbit((point[0]-old[0])*factor,(point[1]-old[1])*factor,other&&span(old)>1?span(point)/span(old):1);
        indicate();return;
      }
      const dx=point[0]-gesture.start[0],dy=point[1]-gesture.start[1];
      restore();
      if(Math.hypot(dx,dy)<3){preview();indicate();return;}
      const p=current();if(!p)return;
      const rad=Math.PI/180;
      let change;
      if(mode.value==='tip')change=solveTip(parts(),select.value,tipTarget(p,dx,dy,0),rotate);
      else if(select.value==='jaw')change=prepare(parts(),'jaw',(p.jointDegrees||0)+(dx-dy)*.55,rotate);
      else{
        let axis,angle;
        if(gesture.twist||mode.value!=='free'){
          axis=gesture.twist?[1,0,0]:axisOfMode();angle=(dx-dy)*.55*rad;
        }else{
          const [yaw,pitch]=camera();
          const right=[Math.cos(yaw),0,Math.sin(yaw)];
          const up=[Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch)];
          const worldAxis=unit(right.map((v,k)=>dy*v+dx*up[k]));
          axis=frame(p).axes.map(a=>dot(a,worldAxis));angle=Math.hypot(dx,dy)*.55*rad;
        }
        change=prepareFree(parts(),select.value,axis,angle,rotate);
      }
      if(change&&allowed(change)){
        for(const item of change.changes)item.p.points=item.points;
        gesture.change=change;
      }
      preview();indicate();
    }
    for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])
      window.addEventListener(type,input,{capture:true,passive:false});
    window.addEventListener('resize',indicate);
    window.addEventListener('scroll',()=>{if(bar.isConnected)indicate();},true);
    function button(text,action){
      const el=document.createElement('button');el.type='button';el.textContent=text;
      el.onclick=action;return el;
    }
    const dismiss=button('×',()=>close(true));
    dismiss.setAttribute('aria-label',tr('Sulje nivelpalkki','Close joint controls'));
    const reset=button('0°',()=>move(0));
    reset.title=tr('Palauta nivel nollaan','Reset joint to zero');
    const minus=button('−',()=>move(-5)),plus=button('+',()=>move(5));
    minus.title=tr('Vähennä 5°','Subtract 5°');plus.title=tr('Lisää 5°','Add 5°');
    bar.append(select,mode,minus,output,plus,reset,dismiss);mode.onchange=()=>{
      if(mode.value==='tip'&&!tipChain(select.value)){
        const wing=/^(?:humerus|forearm)([LR])$/.exec(select.value);
        const leg=/^((?:fore|hind)[LR])/.exec(select.value);
        select.value=wing?'digit'+wing[1]+'1':(leg?.[1]||'foreL')+'foot';
      }
      refresh();
    };
    select.onchange=refresh;
    document.addEventListener('keydown',e=>{
      if(bar.isConnected && e.key==='Escape' && !document.querySelector('dialog[open]'))close(true);
    });
    document.addEventListener('click',e=>{
      const b=e.target.closest?.('button');
      if(!b||bar.contains(b))return;
      if(!active()||!b.closest('#k055g-tools')||!['Nivelet','Joints'].includes(b.textContent.trim())){
        if(bar.isConnected && (b.closest('#board-3d-choice')||b.closest('#k055g-tools')||
          /^(× )?(Sulje valikot|Close menus)$/i.test(b.textContent.trim())))close();
        else if(bar.isConnected)queueMicrotask(refresh);
        return;
      }
      const selected=getSelected(), ids=[...new Set(getScene().map(instance).filter(Boolean))];
      target=instance(selected)||(!selected&&ids.length===1?ids[0]:null);
      if(!target)return;
      e.preventDefault();e.stopImmediatePropagation();
      const {joints,owners}=bindings();
      select.replaceChildren(...parts().filter(p=>joints.has(key(p))).map(p=>new Option(p.name,key(p))));
      if(!select.length)return;
      const owner=selected&&owners.get(key(selected));
      if(owner&&[...select.options].some(o=>o.value===owner))select.value=owner;
      mode.value='free';opener=b;b.closest('#k055g-tools').append(bar);document.body.append(highlight,marker,handle);refresh();
    },true);
  }
  async function importPacket(packet){
    try{
      const module=await import('/games/astral-chase/dragon-character-package.mjs');
      const validation=module.validateDragonCharacterPacket(packet);
      if(!validation.ok)return {ok:false,errors:validation.errors};
      if(typeof sceneReader!=='function'||typeof insertParts!=='function')return {ok:false,errors:['dragon-scene-not-ready']};
      const scene=sceneReader();
      if(!Array.isArray(scene))return {ok:false,errors:['dragon-scene-unavailable']};
      const existing=[...new Set(scene.map(instance).filter(Boolean))];
      if(existing.length===1){
        const current=scene.filter(part=>instance(part)===existing[0]);
        if(current.length<50)return {ok:false,errors:['dragon-existing-scene-incomplete']};
        const rig={joints:new Map(packet.joints.map(joint=>[joint.id,{...joint}])),
          owners:new Map(packet.owners.map(binding=>[binding.part.slice('astral-dragon-01:'.length),binding.joint]))};
        definition=rig;
        return {ok:true,existing:true,instance:existing[0],parts:current.length};
      }
      if(existing.length>1)return {ok:false,errors:['select-one-dragon-instance']};
      const restored=module.toLiitutauluDragonParts(packet,crypto.randomUUID());
      if(!restored.ok)return {ok:false,errors:restored.errors};
      const rig={joints:new Map(restored.joints.map(joint=>[joint.id,{...joint}])),
        owners:new Map(restored.owners.map(binding=>[binding.part.slice('astral-dragon-01:'.length),binding.joint]))};
      const inserted=insertParts(restored.parts);
      if(!inserted?.ok)return inserted||{ok:false,errors:['dragon-scene-insert-failed']};
      definition=rig;
      return {ok:true,existing:false,instance:inserted.instance,parts:restored.parts.length};
    }catch(error){return {ok:false,errors:[error?.message||'dragon-import-failed']};}
  }
  function exportScene(){
    if(typeof sceneReader!=='function')return {ok:false,errors:['dragon-scene-not-ready']};
    const scene=sceneReader();
    if(!Array.isArray(scene))return {ok:false,errors:['dragon-scene-unavailable']};
    const ids=[...new Set(scene.map(instance).filter(Boolean))];
    const selected=typeof selectedReader==='function'?selectedReader():null;
    const target=instance(selected)||(ids.length===1?ids[0]:null);
    if(!target)return {ok:false,errors:[ids.length?'select-one-dragon-instance':'dragon-not-in-scene']};
    const parts=scene.filter(part=>instance(part)===target);
    if(parts.length<50)return {ok:false,errors:['dragon-scene-incomplete']};
    const copies=parts.map(part=>JSON.parse(JSON.stringify(part)));
    return {ok:true,parts:copies,rig:bindings(),instance:target};
  }
  window.AstralDragonJoints={bindings,instance,prepare,prepareFree,solveTip,install,importPacket,exportScene};
})();
