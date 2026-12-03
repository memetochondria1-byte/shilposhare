import * as THREE from "three";
/* ShilpoShare Three.js r160 scene engine — visual layer. No external addons/build step. */
export const CONFIG={camera:{zoom:7.2,position:[8,7,9],target:[0,0,0],near:.1,far:100},speed:{gear:.22,conveyor:.32,float:.28,coin:.3},colors:{orange:0xD97757,darkOrange:0xCC785C,lightOrange:0xE8956F,paper:0xF4F1EC,grey:0xD8D2CA,black:0x0E0E0E},quality:{maxPixelRatio:1.5,desktopPixelRatio:1.5,maxActiveCanvases:1,mobileWidth:768},interaction:{maxTilt:8,dragLimit:.18,hoverColor:0xE8957F}};
const C=CONFIG.colors,PRESETS=["hero-machine","problem-split","connected-cable","conveyor-stations","coin-towers","revenue-streams","sdg-gears","lock-shield","final-product","robot-arm","laser-cutter","owner-earnings"],APP_PRESETS=["factory-mini","empty-state-box"],ALL_PRESETS=[...PRESETS,...APP_PRESETS],MATS=new Map(),GEOS=new Map();
let outlineMaterial=null,shadowTexture=null,shadowMaterial=null;
const sizeKey=a=>a.map(n=>Number(n).toFixed(3)).join(",");
function mat(color,kind="body"){
 const key=String(color)+":"+kind;if(MATS.has(key))return MATS.get(key);
 const isDark=color===C.black,isOrange=color===C.orange||color===C.darkOrange||color===C.lightOrange;
 const m=new THREE.MeshStandardMaterial({color,roughness:kind==="screen"?.42:isDark?.4:isOrange?.43:.55,metalness:kind==="screen"?.08:isDark?.2:isOrange?.15:.15,envMapIntensity:isDark?.55:.72,emissive:kind==="screen"?C.orange:isOrange?color:0x000000,emissiveIntensity:kind==="screen"?.2:isOrange?.025:0});
 MATS.set(key,m);return m;
}
function roundedGeometry(size,radius=.09,segments=4){
 const b=Math.min(radius*.42,size[2]*.18,size[0]*.18,size[1]*.18),id="rb:"+sizeKey(size)+":"+radius+":"+segments;
 if(GEOS.has(id))return GEOS.get(id);
 const w=size[0]-2*b,h=size[1]-2*b,d=Math.max(.025,size[2]-2*b),r=Math.max(.012,Math.min(radius-b,w*.48,h*.48));
 const sh=new THREE.Shape(),x=-w/2,y=-h/2;
 sh.moveTo(x+r,y);sh.lineTo(x+w-r,y);sh.quadraticCurveTo(x+w,y,x+w,y+r);sh.lineTo(x+w,y+h-r);sh.quadraticCurveTo(x+w,y+h,x+w-r,y+h);sh.lineTo(x+r,y+h);sh.quadraticCurveTo(x,y+h,x,y+h-r);sh.lineTo(x,y+r);sh.quadraticCurveTo(x,y,x+r,y);
 const g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelSegments:segments,steps:1,bevelSize:b,bevelThickness:b,curveSegments:segments});
 g.translate(0,0,-d/2+b);g.computeVertexNormals();GEOS.set(id,g);return g;
}
function geoBox(s){return roundedGeometry(s,.075,3);}
function geoCylinder(r,h,n=20){const id="c:"+[r,h,n];if(!GEOS.has(id))GEOS.set(id,new THREE.CylinderGeometry(r,r,h,n));return GEOS.get(id);}
function geoSphere(r){const id="s:"+r;if(!GEOS.has(id))GEOS.set(id,new THREE.SphereGeometry(r,14,10));return GEOS.get(id);}
function add(parent,g,c,p=[0,0,0],rot=[0,0,0],kind="body"){const m=new THREE.Mesh(g,mat(c,kind));m.position.set(...p);m.rotation.set(...rot);parent.add(m);return m;}
function rounded(parent,s,p,c,r=.09){const m=add(parent,roundedGeometry(s,r,4),c,p);return m;}
function tube(parent,pts,r,c){const path=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),g=new THREE.TubeGeometry(path,18,r,6,false);GEOS.set("tube:"+GEOS.size,g);return add(parent,g,c);}
function inst(parent,g,c,items,kind="body"){const im=new THREE.InstancedMesh(g,mat(c,kind),items.length),d=new THREE.Object3D();items.forEach((p,i)=>{d.position.set(...p.p);d.rotation.set(...(p.r||[0,0,0]));d.scale.set(...(p.s||[1,1,1]));d.updateMatrix();im.setMatrixAt(i,d.matrix);});im.instanceMatrix.needsUpdate=true;parent.add(im);return im;}
function gearGeo(r,teeth=10){const id="gear:"+r+":"+teeth;if(GEOS.has(id))return GEOS.get(id);const s=new THREE.Shape();for(let i=0;i<teeth*4;i++){const a=i*Math.PI*2/(teeth*4),rr=r*((i%4===1||i%4===2)?1:.84),x=Math.cos(a)*rr,y=Math.sin(a)*rr;if(!i)s.moveTo(x,y);else s.lineTo(x,y);}s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:.13,bevelEnabled:true,bevelSegments:2,bevelSize:.025,bevelThickness:.02});g.translate(0,0,-.065);GEOS.set(id,g);return g;}
function coinStack(root,x,count,color){const items=Array.from({length:count},(_,i)=>({p:[x,-.52+i*.125,0],s:[.88,.9,.88]}));return inst(root,geoCylinder(.5,.12,18),color,items);}
function concatGeometry(geometries){
 const list=geometries.map(g=>g.index?g.toNonIndexed():g),names=["position","normal","uv"],out=new THREE.BufferGeometry();
 for(const name of names){if(!list.every(g=>g.getAttribute(name)))continue;const item=list[0].getAttribute(name),total=list.reduce((n,g)=>n+g.getAttribute(name).array.length,0),arr=new item.array.constructor(total);let offset=0;for(const g of list){const a=g.getAttribute(name).array;arr.set(a,offset);offset+=a.length;}out.setAttribute(name,new THREE.BufferAttribute(arr,item.itemSize));}
 out.computeBoundingSphere();list.forEach((g,i)=>{if(g!==geometries[i])g.dispose();});return out;
}
function mergeStatic(root,motion){
 const moving=new Set(motion.map(m=>m.o)),parts=new Map(),all=[];
 root.updateMatrixWorld(true);
 root.traverse(obj=>{if(!obj.isMesh||obj.isInstancedMesh||obj.userData.noMerge)return;let p=obj;while(p&&p!==root){if(moving.has(p))return;p=p.parent;}const material=obj.material;if(Array.isArray(material))return;const key=material.uuid;if(!parts.has(key))parts.set(key,{material,geometries:[]});const g=obj.geometry.clone();g.applyMatrix4(obj.matrixWorld);parts.get(key).geometries.push(g);});
 const merged=[];
 for(const {material,geometries} of parts.values()){const g=concatGeometry(geometries);GEOS.set("merged:"+GEOS.size,g);const mesh=new THREE.Mesh(g,material);mesh.frustumCulled=true;root.add(mesh);merged.push(g);for(const source of geometries)source.dispose();}
 const doomed=[];root.traverse(obj=>{if(!obj.isMesh||obj.isInstancedMesh||obj.userData.noMerge||merged.includes(obj.geometry))return;let p=obj;while(p&&p!==root){if(moving.has(p))return;p=p.parent;}doomed.push(obj);});doomed.forEach(obj=>obj.parent&&obj.parent.remove(obj));
 if(merged.length){const silhouette=concatGeometry(merged),edges=new THREE.EdgesGeometry(silhouette,24);GEOS.set("silhouette:"+GEOS.size,edges);if(!outlineMaterial){outlineMaterial=new THREE.LineBasicMaterial({color:0x0E0E0E,transparent:true,opacity:.7,depthWrite:false});MATS.set("outline",outlineMaterial);}const lines=new THREE.LineSegments(edges,outlineMaterial);lines.renderOrder=3;root.add(lines);silhouette.dispose();}
}
function getShadowTexture(){
 if(shadowTexture)return shadowTexture;const canvas=document.createElement("canvas");canvas.width=canvas.height=128;const ctx=canvas.getContext("2d"),g=ctx.createRadialGradient(64,64,3,64,64,62);g.addColorStop(0,"rgba(0,0,0,.42)");g.addColorStop(.38,"rgba(0,0,0,.22)");g.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=g;ctx.fillRect(0,0,128,128);shadowTexture=new THREE.CanvasTexture(canvas);shadowTexture.colorSpace=THREE.SRGBColorSpace;return shadowTexture;
}
function addShadow(root){if(!shadowMaterial){shadowMaterial=new THREE.MeshBasicMaterial({map:getShadowTexture(),transparent:true,opacity:.35,depthWrite:false,toneMapped:false});MATS.set("soft-shadow",shadowMaterial);}let g=GEOS.get("shadow-plane");if(!g){g=new THREE.PlaneGeometry(1,1);GEOS.set("shadow-plane",g);}const m=new THREE.Mesh(g,shadowMaterial);m.rotation.x=-Math.PI/2;m.position.set(0,-1.28,-.08);m.scale.set(5.1,2.9,1);m.renderOrder=-1;m.userData.noMerge=true;root.add(m);}
function build(name,mobile=false){
 const root=new THREE.Group(),O=C.orange,D=C.darkOrange,G=C.grey,B=C.black,P=C.paper,L=C.lightOrange,motion=[];
 if(name==="hero-machine"){
  /* Iconic CNC / garment-production cell: broad shell, framed work bay and readable operator controls. */
  for(const x of [-1,1])for(const z of [-.72,.72])rounded(root,[.48,.25,.7],[x,-.94,z],B,.08);
  rounded(root,[4.05,.55,2.65],[0,-.72,0],B,.12);
  rounded(root,[3.42,2.15,2.12],[0,.58,-.08],G,.12);
  rounded(root,[2.58,1.42,.16],[0,.48,1.01],B,.1);
  rounded(root,[2.34,1.2,.12],[0,.48,1.12],D,.09);
  /* Operator screen and readable orange production graph. */
  rounded(root,[.88,.62,.09],[-.58,.75,1.22],P,.07);
  rounded(root,[.66,.075,.035],[-.58,.91,1.28],O,.025);
  [-.82,-.62,-.42].forEach((x,i)=>rounded(root,[.09,.2+i*.08,.035],[x,.57+(i%2)*.04,1.29],O,.02));
  inst(root,geoCylinder(.105,.09,16),D,[{p:[.36,.91,1.27],r:[Math.PI/2,0,0]},{p:[.65,.91,1.27],r:[Math.PI/2,0,0]},{p:[.94,.91,1.27],r:[Math.PI/2,0,0]}]);
  const emergency=add(root,geoCylinder(.19,.13,20),O,[1.15,.28,1.25],[Math.PI/2,0,0]);emergency.material=mat(O);
  /* Gantry and tool carriage. */
  for(const x of [-1.38,1.38])rounded(root,[.2,2.15,.24],[x,1.72,-.76],B,.055);
  rounded(root,[3.02,.24,.32],[0,2.76,-.76],D,.09);
  const head=new THREE.Group();head.position.set(.05,2.28,-.58);root.add(head);
  rounded(head,[.72,.42,.55],[0,0,0],O,.09);
  rounded(head,[.22,.6,.22],[0,-.43,.08],B,.06);
  add(head,geoCylinder(.075,.28,14),L,[0,-.82,.08]);
  add(head,geoCylinder(.12,.08,14),O,[0,-.99,.08]);
  head.updateMatrix();const headParts=[];for(const child of head.children){child.updateMatrix();const g=child.geometry.clone();g.applyMatrix4(child.matrix);headParts.push(g);}const headGeometry=concatGeometry(headParts);headParts.forEach(g=>g.dispose());head.clear();GEOS.set("hero-toolhead",headGeometry);head.add(new THREE.Mesh(headGeometry,mat(O)));
  motion.push({o:head,t:"arm"});
  /* Front table and three finished orange cartons. */
  rounded(root,[3.2,.2,1.08],[0,-.15,1.55],B,.08);
  const cartons=inst(root,roundedGeometry([.62,.52,.56],.075,3),O,[-1,0,1].map((x,i)=>({p:[x,.2,1.72],r:[0,(i-1)*.035,0]})));
  [-1,0,1].forEach(x=>rounded(root,[.62,.08,.56],[x,.5,1.72],D,.045));
  /* One instanced vent bank and a compact bolt row; kept bold for thumbnail legibility. */
  inst(root,roundedGeometry([.075,.72,.055],.025,2),B,Array.from({length:mobile?3:5},(_,i)=>({p:[1.52,.42,-.15+i*.28]})));
  inst(root,geoSphere(.055),D,(mobile?[-1.1,1.1]:[-1.25,-.85,.85,1.25]).map(x=>({p:[x,1.48,1.11]})));
  add(root,geoSphere(.13),O,[1.47,2.24,.5]);
  const gear=add(root,gearGeo(.39,10),O,[1.48,.25,1.16]);motion.push({o:gear,t:"gear"});
 }else if(name==="problem-split"){
  /* Industrial lockstitch sewing machine on a compact worktable. */
  rounded(root,[3.2,.22,1.75],[0,-.78,0],B,.08);
  for(const x of [-1.25,1.25])rounded(root,[.12,.82,.12],[x,-.25,-.48],D,.035);
  rounded(root,[2.85,.12,.2],[0,.2,-.48],B,.04);
  rounded(root,[1.72,.86,.72],[-.05,.45,-.02],G,.12);
  rounded(root,[1.22,.62,.76],[.35,.45,.18],P,.09);
  rounded(root,[.9,.28,.82],[.48,.75,.2],O,.07);
  rounded(root,[.18,.72,.18],[.82,.08,.27],B,.04);
  add(root,geoCylinder(.055,.62,14),D,[.82,-.32,.27]);
  add(root,geoCylinder(.2,.34,18),O,[-.78,1.02,-.12]);
  add(root,geoCylinder(.09,.48,16),P,[-.78,1.32,-.12]);
  tube(root,[[-.78,1.52,-.12],[-.45,1.2,-.1],[.28,1.16,.12],[.82,.92,.25]],.025,O);
  rounded(root,[.82,.08,.72],[.15,-.57,.2],D,.04);
 }else if(name==="connected-cable"){
  /* Wide-format industrial digital printer with feed rollers and control panel. */
  rounded(root,[3.55,.52,2.05],[0,-.72,0],B,.1);
  rounded(root,[3.12,1.62,1.82],[0,.35,-.12],G,.14);
  rounded(root,[2.5,.72,.12],[0,.28,.84],B,.08);
  rounded(root,[2.28,.48,.08],[0,.27,.93],D,.05);
  rounded(root,[.72,.52,.08],[-.92,.62,.98],P,.05);
  rounded(root,[.48,.055,.04],[-.92,.78,1.04],O,.02);
  for(let i=0;i<4;i++)rounded(root,[.09,.16,.04],[-1.12+i*.14,.52,1.04],O,.02);
  for(const x of [-1.12,-.38,.38,1.12])add(root,geoCylinder(.13,.16,18),D,[x,-.37,.92],[Math.PI/2,0,0]);
  rounded(root,[2.2,.045,1.18],[0,-.28,1.48],P,.025);
  rounded(root,[.42,.18,.3],[1.42,.25,.48],O,.045);
  inst(root,roundedGeometry([.07,.72,.055],.02,2),B,Array.from({length:5},(_,i)=>({p:[-1.25+i*.2,.25,-1.05]})));
 }else if(name==="conveyor-stations"){
  /* Industrial carton conveyor with inspection arch and packing station. */
  rounded(root,[6.8,.28,1.35],[0,-.86,0],B,.08);
  for(let i=0;i<13;i++)add(root,geoCylinder(.13,1.18,16),G,[-3+i*.5,-.62,0],[0,0,Math.PI/2]);
  for(const x of [-2.7,2.7])for(const z of [-.48,.48])rounded(root,[.16,.78,.16],[x,-.28,z],D,.035);
  rounded(root,[.2,1.5,1.25],[.1,.08,-.12],O,.06);
  rounded(root,[.12,.28,.12],[.1,-.68,-.12],B,.025);
  rounded(root,[.88,.12,.75],[-1.75,-.12,.12],O,.04);
  rounded(root,[.88,.12,.75],[.2,-.12,.12],P,.04);
  rounded(root,[.88,.12,.75],[1.85,-.12,.12],D,.04);
  for(const x of [-1.75,.2,1.85])rounded(root,[.12,.48,.12],[x,.18,.12],B,.025);
 }else if(name==="coin-towers"){
  /* Hydraulic press: heavy bed, twin columns and a central ram. */
  rounded(root,[3.7,.48,2.45],[0,-.82,0],B,.1);
  rounded(root,[3.25,.18,2.12],[0,-.48,0],D,.06);
  for(const x of [-1.28,1.28])rounded(root,[.22,2.55,.24],[x,.82,-.55],G,.06);
  rounded(root,[3.12,.42,.42],[0,2.05,-.55],B,.08);
  rounded(root,[1.72,.72,1.12],[0,1.35,-.18],O,.08);
  rounded(root,[1.28,.3,.86],[0,.78,.08],D,.06);
  rounded(root,[2.55,.12,1.42],[0,-.12,.18],G,.05);
  add(root,geoCylinder(.2,.7,20),B,[0,.28,.08]);
  rounded(root,[.55,.16,.55],[0,-.3,.08],O,.04);
  for(const x of [-1.45,1.45])add(root,geoCylinder(.1,.12,16),O,[x,-.2,.9],[Math.PI/2,0,0]);
 }else if(name==="revenue-streams"){
  /* Three rentable production assets: embroidery, digital print and packaging. */
  const xs=[-2.15,0,2.15];
  xs.forEach((x,i)=>{
   rounded(root,[1.62,.3,1.38],[x,-.82,0],B,.07);
   rounded(root,[1.35,1.35,1.12],[x,.05,-.12],i===1?G:P,.1);
   rounded(root,[1.05,.58,.1],[x,.12,.48],B,.05);
   rounded(root,[.7,.12,.08],[x,.32,.55],O,.025);
   rounded(root,[.18,.55,.18],[x+.36,-.42,.42],D,.035);
   if(i===0){add(root,geoCylinder(.17,.35,18),O,[x-.35,.92,-.1]);add(root,geoCylinder(.08,.4,14),P,[x-.35,1.25,-.1]);}
   if(i===1){rounded(root,[.65,.18,.52],[x,.82,-.12],O,.04);add(root,geoCylinder(.12,.22,18),D,[x-.42,-.22,.65],[Math.PI/2,0,0]);}
   if(i===2){rounded(root,[.92,.3,.68],[x,.88,-.1],O,.05);rounded(root,[.78,.08,.54],[x,1.08,-.1],D,.025);}
  });
 }else if(name==="sdg-gears"){
  /* Injection-moulding machine with hopper, clamping unit and control screen. */
  rounded(root,[4.2,.52,2.5],[0,-.82,0],B,.1);
  rounded(root,[2.05,1.82,1.72],[-.92,.42,-.12],G,.1);
  rounded(root,[1.25,1.52,1.62],[1.12,.28,-.12],D,.09);
  rounded(root,[.28,1.62,.32],[.12,.4,-.12],O,.05);
  rounded(root,[1.3,.2,1.4],[.42,-.42,.05],G,.05);
  add(root,new THREE.CylinderGeometry(.22,.52,.72,6),O,[-.65,1.72,-.12]);
  rounded(root,[.82,.62,.1],[-1.15,.78,.82],P,.05);
  rounded(root,[.58,.07,.04],[-1.15,.96,.9],O,.02);
  add(root,geoCylinder(.16,.5,18),B,[1.42,.72,.62],[Math.PI/2,0,0]);
  tube(root,[[-.65,1.4,-.12],[-.3,1.4,-.12],[.08,1.05,-.12]],.07,D);
 }else if(name==="lock-shield"){
  /* Quality-control optical inspection station with scan arch and monitor. */
  rounded(root,[3.7,.3,1.55],[0,-.82,0],B,.08);
  for(let i=0;i<9;i++)add(root,geoCylinder(.1,1.34,14),G,[-1.55+i*.39,-.62,0],[0,0,Math.PI/2]);
  for(const x of [-.82,.82])rounded(root,[.18,1.75,.2],[x,.12,-.18],D,.04);
  rounded(root,[1.95,.18,.24],[0,1.02,-.18],O,.05);
  rounded(root,[.55,.44,.08],[0,.72,.02],B,.04);
  rounded(root,[.42,.28,.04],[0,.73,.08],P,.03);
  rounded(root,[.68,.82,.55],[1.42,.42,-.22],G,.07);
  rounded(root,[.5,.32,.08],[1.42,.55,.1],B,.04);
  rounded(root,[.38,.18,.04],[1.42,.56,.16],O,.025);
  rounded(root,[.58,.52,.55],[0,-.12,.08],O,.05);
 }else if(name==="robot-arm"){
  rounded(root,[3.5,.24,1.65],[0,-.88,0],B,.08);
  rounded(root,[.82,.42,.82],[-1.05,-.55,0],G,.08);
  const base=add(root,geoCylinder(.48,.35,20),D,[-1.05,-.16,0]);
  const shoulder=new THREE.Group();shoulder.position.set(-1.05,.08,0);root.add(shoulder);
  rounded(shoulder,[.42,1.22,.42],[0,.55,0],O,.08);
  const elbow=new THREE.Group();elbow.position.set(0,1.12,0);shoulder.add(elbow);
  rounded(elbow,[.34,1.12,.34],[.38,.48,0],L,.08);
  add(elbow,geoCylinder(.27,.2,18),B,[.68,.96,0],[0,0,Math.PI/2]);
  rounded(elbow,[.2,.52,.22],[.86,1.12,0],D,.04);
  motion.push({o:shoulder,t:"robot-shoulder"},{o:elbow,t:"robot-elbow"});
  rounded(root,[.88,.7,.8],[1.25,-.35,.1],O,.07);
  rounded(root,[.92,.08,.84],[1.25,.04,.1],D,.03);
 }else if(name==="laser-cutter"){
  rounded(root,[3.5,.28,2.25],[0,-.9,0],B,.08);
  for(const x of [-1.25,1.25])rounded(root,[.18,2.05,.2],[x,.25,-.65],D,.05);
  rounded(root,[2.85,.22,.3],[0,1.25,-.65],O,.06);
  const gantry=new THREE.Group();gantry.position.set(-.9,1.08,-.48);root.add(gantry);
  rounded(gantry,[.62,.46,.5],[0,0,0],G,.06);
  rounded(gantry,[.18,.62,.18],[0,-.48,.06],B,.04);
  const beam=add(gantry,new THREE.CylinderGeometry(.035,.035,.85,8),O,[0,-.96,.08]);
  beam.rotation.z=Math.PI/2;
  motion.push({o:gantry,t:"laser-head"});
  rounded(root,[2.35,.08,1.38],[0,-.42,.12],P,.03);
  rounded(root,[1.1,.06,.62],[0,-.34,.12],L,.02);
  for(const x of [-.75,.75])add(root,geoCylinder(.12,.12,16),D,[x,-.3,.85],[Math.PI/2,0,0]);
 }else if(name==="owner-earnings"){
  rounded(root,[3.6,.22,1.8],[0,-.92,0],B,.08);
  const bars=[.8,1.35,2.05];
  bars.forEach((h,i)=>rounded(root,[.62,h,.48],[-1.05+i*1.05,-.78+h/2,0],i===2?O:L,.05));
  tube(root,[[-1.45,.15,.35],[-.65,.65,.35],[.25,1.1,.35],[1.25,1.55,.35]],.035,B);
  const coin=add(root,geoCylinder(.3,.12,20),L,[1.35,1.12,.52]);
  const coin2=add(root,geoCylinder(.22,.1,20),O,[1.7,.72,.52]);
  motion.push({o:coin,t:"coin-spin"},{o:coin2,t:"coin-spin"});
 }else if(name==="factory-mini"){
  rounded(root,[2.65,.22,1.8],[0,-.72,0],B,.08);
  for(const x of [-.92,.92])rounded(root,[.16,1.55,.18],[x,.08,-.48],B,.045);
  rounded(root,[2.15,.2,.22],[0,.88,-.48],D,.06);
  rounded(root,[1.72,1.02,1.05],[0,.05,.02],G,.09);
  rounded(root,[1.28,.72,.12],[0,.02,.58],B,.06);
  rounded(root,[.82,.12,.08],[-.12,.36,.67],O,.035);
  rounded(root,[2.15,.14,.72],[0,-.38,.92],B,.06);
  const head=rounded(root,[.34,.32,.34],[.25,.55,-.28],O,.06);motion.push({o:head,t:"mini-head"});
  rounded(root,[.42,.34,.4],[.78,-.12,1.02],L,.055);
 }else if(name==="empty-state-box"){
  rounded(root,[1.85,.2,1.55],[0,-.62,0],B,.08);
  rounded(root,[1.72,.82,.13],[0,-.12,.68],G,.055);
  rounded(root,[1.72,.82,.13],[0,-.12,-.68],G,.055);
  rounded(root,[.13,.82,1.3],[-.8,-.12,0],G,.055);
  rounded(root,[.13,.82,1.3],[.8,-.12,0],G,.055);
  rounded(root,[1.9,.14,1.62],[0,.72,-.72],O,.065).rotation.x=-.48;
  rounded(root,[1.55,.055,1.22],[0,-.48,0],D,.035);
 }else if(name==="final-product"){
  /* Finished, labelled product cartons arranged on a shipping pallet. */
  rounded(root,[3.25,.22,2.35],[0,-.98,0],B,.07);
  for(let row=0;row<2;row++)for(let col=0;col<3;col++){
   const x=(col-1)*.98,z=(row-.5)*.88,y=-.32+(row===1?.82:0);
   rounded(root,[.88,.72,.78],[x,y,z],col===1?O:G,.07);
   rounded(root,[.9,.09,.8],[x,y+.36,z],D,.035);
   rounded(root,[.08,.42,.025],[x,y,z+.402],P,.012);
   rounded(root,[.36,.22,.035],[x,y+.02,z+.42],B,.02);
  }
  for(let i=0;i<4;i++)rounded(root,[.1,.14,2.1],[-1.38+i*.92,-.82,0],D,.02);
 
 }
 addShadow(root);mergeStatic(root,motion);root.userData.motion=motion;root.visible=false;return root;
}
function makeEnvironmentTexture(){
 const canvas=document.createElement("canvas");canvas.width=128;canvas.height=64;const ctx=canvas.getContext("2d");
 const grad=ctx.createLinearGradient(0,0,0,64);grad.addColorStop(0,"#bfc6ce");grad.addColorStop(.48,"#f4f1ec");grad.addColorStop(1,"#45413e");ctx.fillStyle=grad;ctx.fillRect(0,0,128,64);
 ctx.fillStyle="#ffffff";ctx.fillRect(15,10,26,9);ctx.fillStyle="#D97757";ctx.fillRect(77,20,22,7);ctx.fillStyle="#d8d2ca";ctx.fillRect(48,5,12,5);
 const tex=new THREE.CanvasTexture(canvas);tex.mapping=THREE.EquirectangularReflectionMapping;tex.colorSpace=THREE.SRGBColorSpace;tex.needsUpdate=true;return tex;
}
export function mountScene(canvas,initial="hero-machine",options={}){
 const mobile=matchMedia("(max-width:767px)").matches,low=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4,reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 if(!ALL_PRESETS.includes(initial)){console.warn("[ShilpoShare 3D] Unknown preset \""+initial+"\"; using hero-machine.");initial="hero-machine";}
 const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:!mobile&&!low,powerPreference:"low-power"});let ratio=Math.min(devicePixelRatio||1,mobile?1.25:1.5,low?1.15:1.5);
 renderer.setPixelRatio(ratio);renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 const scene=new THREE.Scene(),environment=makeEnvironmentTexture();scene.environment=environment;
 const hemi=new THREE.HemisphereLight(C.paper,C.grey,1.45);scene.add(hemi);
 const key=new THREE.DirectionalLight(C.paper,2.25);key.position.set(-4,7,6);scene.add(key);
 const rim=new THREE.DirectionalLight(C.lightOrange,1.05);rim.position.set(0,5,-6);scene.add(rim);
 const camera=new THREE.OrthographicCamera(-4,4,3,-3,.1,100);camera.position.set(...CONFIG.camera.position);camera.lookAt(...CONFIG.camera.target);
 const groups=new Map();let current=null,currentName="",pendingName=initial,motionUntil=0,raf=0,disposed=false,paused=document.hidden||!document.hasFocus(),transition=null,last=0,lastRender=0,clock=0,tilt={x:0,y:0},target={x:0,y:0},samples=[],tier=0;
 const names=PRESETS;
 function resize(){const r=canvas.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height);if(window.innerWidth<800&&current){current.updateMatrixWorld(true);camera.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(current),min=new THREE.Vector3(Infinity,Infinity,Infinity),max=new THREE.Vector3(-Infinity,-Infinity,-Infinity);for(let i=0;i<8;i++){const p=new THREE.Vector3(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z);camera.worldToLocal(p);min.min(p);max.max(p);}const padX=(max.x-min.x)*.06,padY=(max.y-min.y)*.06,aspect=w/h,cx=(min.x+max.x)/2,cy=(min.y+max.y)/2;let viewWidth=max.x-min.x+2*padX,viewHeight=max.y-min.y+2*padY;if(viewWidth/viewHeight<aspect)viewWidth=viewHeight*aspect;else viewHeight=viewWidth/aspect;camera.left=cx-viewWidth/2;camera.right=cx+viewWidth/2;camera.top=cy+viewHeight/2;camera.bottom=cy-viewHeight/2;}else{const hh=mobile?2.4:3.15,hw=hh*w/h;camera.left=-hw;camera.right=hw;camera.top=hh;camera.bottom=-hh;}camera.updateProjectionMatrix();renderer.setSize(w,h,false);request();}
 function request(){if(!disposed&&!paused&&!document.hidden&&!raf)raf=requestAnimationFrame(frame);}
 function frame(now){raf=0;if(disposed||paused||document.hidden)return;const dt=last?Math.min(.05,(now-last)/1000):0;last=now;clock+=dt;if(mobile&&lastRender&&now-lastRender<1000/30){request();return;}lastRender=now;let moving=false;
  if(transition){const p=Math.min(1,(now-transition.start)/620),e=1-Math.pow(1-p,3);transition.from.scale.setScalar(1-.08*e);transition.to.scale.setScalar(.92+.08*e);moving=p<1;if(!moving){transition.from.visible=false;transition.from.scale.setScalar(1);transition=null;}}
  if(current&&!reduced&&now<motionUntil){const movingParts=current.userData.motion;for(let i=0;i<movingParts.length;i++){const m=movingParts[i];if(m.t==="gear")m.o.rotation.z=clock*CONFIG.speed.gear*(m.rev?-1:1);else if(m.t==="arm")m.o.rotation.z=-.38+Math.sin(clock*.45)*.06;else if(m.t==="carton")m.o.position.x=-2.6+Math.sin(clock*.5)*.16;else if(m.t==="mini-head")m.o.position.x=.25+Math.sin(clock*.45)*.12;else if(m.t==="robot-shoulder")m.o.rotation.z=-.2+Math.sin(clock*.65)*.18;else if(m.t==="robot-elbow")m.o.rotation.z=.35+Math.sin(clock*.65+.8)*.22;else if(m.t==="laser-head")m.o.position.x=-.9+((clock*.55)%1.8);else if(m.t==="coin-spin")m.o.rotation.y=clock*.9;else if(m.t==="sparkle"){m.o.rotation.y=clock*.3;m.o.rotation.z=clock*.2;}}}
  tilt.x+=(target.x-tilt.x)*.09;tilt.y+=(target.y-tilt.y)*.09;if(current){current.rotation.y=tilt.x;current.rotation.x=tilt.y;}moving=moving||now<motionUntil||Math.abs(target.x-tilt.x)>.001||Math.abs(target.y-tilt.y)>.001;
  renderer.render(scene,camera);samples.push(dt*1000);if(samples.length>60)samples.shift();if(samples.length===60){let total=0;for(let i=0;i<60;i++)total+=samples[i];if(total/60>20)degrade();}
  if(moving)request();
 }
 function degrade(){if(tier===0&&ratio>1){tier=1;ratio=Math.max(1,ratio-.2);renderer.setPixelRatio(ratio);resize();}else if(tier===1){tier=2;samples=[];}else if(tier>=2&&options.onSlow)options.onSlow();}
 function buildOne(name){if(groups.has(name))return groups.get(name);const g=build(name,mobile);scene.add(g);groups.set(name,g);return g;}
 const warnedUnknown=new Set();
 function setPreset(name){if(!ALL_PRESETS.includes(name)){if(!warnedUnknown.has(name)){warnedUnknown.add(name);console.warn("[ShilpoShare 3D] Unknown preset \""+name+"\"; using hero-machine.");}name="hero-machine";}if(name===currentName)return;if(!groups.has(name)){pendingName=name;return;}const next=groups.get(name),old=current;current=next;currentName=name;pendingName=name;motionUntil=reduced?0:Infinity;next.visible=true;next.scale.setScalar(1);if(old&&old!==next)old.visible=false;transition=null;resize();request();window.dispatchEvent(new CustomEvent("ss3d:preset",{detail:{name}}));}
 function preload(){if(APP_PRESETS.includes(initial)){const first=buildOne(initial);current=first;currentName=initial;first.visible=true;motionUntil=0;}let i=0;const step=deadline=>{if(disposed)return;let count=0;while(i<names.length&&(deadline?.timeRemaining?.()>5||count===0)){const n=names[i++],g=buildOne(n);if(n===initial){current=g;currentName=n;g.visible=true;motionUntil=reduced?0:Infinity;}count++;}if(i<names.length){if(window.requestIdleCallback)requestIdleCallback(step,{timeout:1000});else setTimeout(()=>step(null),60);}else{if(pendingName!==currentName)setPreset(pendingName);resize();renderer.render(scene,camera);request();window.dispatchEvent(new CustomEvent("ss3d:ready"));}};if(window.requestIdleCallback)requestIdleCallback(step,{timeout:1000});else setTimeout(()=>step(null),80);}
 function themeChange(){const light=document.documentElement.dataset.theme==="light";renderer.toneMappingExposure=light?1.02:1.16;if(outlineMaterial){outlineMaterial.color.setHex(light?0x393633:0x0E0E0E);outlineMaterial.opacity=light?.58:.72;}hemi.intensity=light?1.2:1.55;rim.intensity=light?.82:1.05;for(const [key,m] of MATS){const base=Number(String(key).split(":")[0]);if(Number.isFinite(base)&&m.color)m.color.setHex(light&&base===C.black?0x393633:base);if(m.isMeshStandardMaterial)m.envMapIntensity=light?.58:.82;}request();}
 const themeObs=new MutationObserver(themeChange);themeObs.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});themeChange();
 const resizeObs=new ResizeObserver(resize);resizeObs.observe(canvas);
 function visibility(){paused=document.hidden||!document.hasFocus();if(!paused){last=0;renderer.render(scene,camera);request();}}
 document.addEventListener("visibilitychange",visibility);window.addEventListener("blur",visibility);window.addEventListener("focus",visibility);
 let pointerFrame=0;function pointerMove(e){if(mobile)return;target.x=Math.max(-.12,Math.min(.12,(e.clientX/innerWidth-.5)*.18));target.y=Math.max(-.08,Math.min(.08,(e.clientY/innerHeight-.5)*.12));if(!pointerFrame)pointerFrame=requestAnimationFrame(()=>{pointerFrame=0;request();});}
 /* Static showcase: no pointer-driven model movement. */
 function lost(e){e.preventDefault();paused=true;canvas.dataset.webglLost="true";}function restored(){paused=document.hidden||!document.hasFocus();delete canvas.dataset.webglLost;if(!paused){resize();request();}}
 canvas.addEventListener("webglcontextlost",lost);canvas.addEventListener("webglcontextrestored",restored);
 function dispose(){if(disposed)return;disposed=true;window.removeEventListener("pagehide",dispose);if(raf)cancelAnimationFrame(raf);if(pointerFrame)cancelAnimationFrame(pointerFrame);resizeObs.disconnect();themeObs.disconnect();document.removeEventListener("visibilitychange",visibility);window.removeEventListener("blur",visibility);window.removeEventListener("focus",visibility);canvas.removeEventListener("webglcontextlost",lost);canvas.removeEventListener("webglcontextrestored",restored);scene.clear();for(const g of GEOS.values())g.dispose();for(const m of MATS.values())m.dispose();environment.dispose();shadowTexture?.dispose();GEOS.clear();MATS.clear();renderer.dispose();renderer.forceContextLoss();delete window.__ss3dDebug;}
 window.addEventListener("pagehide",dispose,{once:true});window.__ss3dDebug={renderer,getMetrics:()=>({preset:currentName,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,pixelRatio:ratio,qualityTier:tier}),measurePresets:()=>{const out={};for(const [name,g] of groups){for(const q of groups.values())q.visible=false;g.visible=true;renderer.render(scene,camera);const refs=new Set();g.traverse(o=>{if(o.geometry)refs.add(o.geometry);});out[name]={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:refs.size,gpuGeometriesTotal:renderer.info.memory.geometries};}if(current)current.visible=true;renderer.render(scene,camera);return out;},setPreset};
 preload();return{setPreset,play(){paused=false;motionUntil=0;request();},dispose,get currentPreset(){return currentName;},getMetrics:()=>window.__ss3dDebug?.getMetrics()};
}
