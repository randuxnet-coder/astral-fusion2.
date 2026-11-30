// UI-WORKSPACE03h: reconstructed native XYZ cat. One source for library and legacy asset.
export function catParts(en=false) {
 const parts=[], group='n3-cat-model', brown='#a56c43', cream='#e9cfaa', dark='#34302d';
 const add=(id,fi,eng,points,edges,color,faces=[])=>{
   parts.push({plane:1,shape:'polyline',name:en?eng:fi,sourceId:'cat-'+id,_n3:group,libraryModel:'astral-cat-rebuilt-01',catPart:id,
     points:points.map(p=>p.map(v=>+v.toFixed(7))),edges,color,width:.005,
     skin:{kind:'solid',layout:faces.length?'faces':'tube',faces}});
 };
 function ell(id,fi,eng,c,r,m,n,color){
  const points=[],edges=[],faces=[];
  for(let j=0;j<m;j++){const phi=-1.38+2.76*j/(m-1);for(let i=0;i<n;i++){const t=2*Math.PI*i/n;points.push([c[0]+r[0]*Math.cos(phi)*Math.cos(t),c[1]+r[1]*Math.sin(phi),c[2]+r[2]*Math.cos(phi)*Math.sin(t)]);}}
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){const k=j*n+i,l=j*n+(i+1)%n;edges.push([k,l]);if(j<m-1){edges.push([k,k+n]);faces.push([k,l,l+n,k+n]);}}
  faces.push(Array.from({length:n},(_,i)=>n-1-i),Array.from({length:n},(_,i)=>(m-1)*n+i));
  add(id,fi,eng,points,edges,color,faces);
 }
 function tetra(id,fi,eng,p,color){add(id,fi,eng,p,[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]],color,[[0,1,2],[0,3,1],[1,3,2],[2,3,0]]);}
 function line(id,fi,eng,p,color){add(id,fi,eng,p,p.slice(1).map((_,i)=>[i,i+1]),color);}
 ell('vartalo','Vartalo','Body',[0,-.29,-.065],[.28,.35,.24],6,12,brown);
 ell('pää','Pää','Head',[0,.245,.045],[.315,.275,.245],6,12,brown);
 for(const side of [-1,1]){
  const fi=side<0?'Vasen ':'Oikea ', eng=side<0?'Left ':'Right ';
  ell('etutassu-'+side,fi+'etutassu',eng+'front paw',[side*.13,-.55,.13],[.085,.18,.105],3,8,cream);
  ell('takatassu-'+side,fi+'takatassu',eng+'hind paw',[side*.25,-.52,-.16],[.125,.17,.13],3,8,brown);
  tetra('korva-'+side,fi+'korva',eng+'ear',[[side*.09,.43,.04],[side*.29,.43,.04],[side*.235,.73,.01],[side*.20,.46,-.085]],brown);
  tetra('korvan-sisä-'+side,fi+'sisäkorva',eng+'inner ear',[[side*.135,.48,.071],[side*.255,.48,.071],[side*.232,.665,.038],[side*.207,.49,.055]],'#db9b95');
  ell('silmä-'+side,fi+'silmä',eng+'eye',[side*.125,.285,.255],[.065,.077,.035],3,8,'#718b42');
  for(let j=0;j<3;j++){const y=.12+j*.027;line('viiksi-'+side+'-'+j,fi+'viiksi '+(j+1),eng+'whisker '+(j+1),[[side*.09,y,.284],[side*.25,y+.015*(j-1),.31],[side*.43,y+.055*(j-1),.28]],cream);}
 }
 line('häntä','Häntä','Tail',Array.from({length:12},(_,i)=>{const t=i/11;return [.245+.22*Math.sin(t*Math.PI*.85),-.49+.52*t,-.22-.31*Math.sin(t*Math.PI*.7)];}),brown);
 tetra('nenä','Nenä','Nose',[[-.053,.17,.292],[.053,.17,.292],[0,.115,.315],[0,.17,.332]],'#a45258');
 line('suu-1','Suu','Mouth',[[0,.115,.315],[0,.075,.29]],dark);
 line('suu-2','Suun vasen puoli','Left mouth',[[0,.075,.29],[-.065,.055,.274]],dark);
 line('suu-3','Suun oikea puoli','Right mouth',[[0,.075,.29],[.045,.055,.28],[.073,.07,.27]],dark);
 return parts;
}
