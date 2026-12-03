import * as THREE from "three";
/* ShilpoShare Three.js r160 scene engine — visual layer. No external addons/build step. */
export const CONFIG={camera:{zoom:7.2,position:[8,7,9],target:[0,0,0],near:.1,far:100},speed:{gear:.22,conveyor:.32,float:.28,coin:.3},colors:{orange:0xD97757,darkOrange:0xCC785C,lightOrange:0xE8956F,paper:0xF4F1EC,grey:0xD8D2CA,black:0x0E0E0E},quality:{maxPixelRatio:1.5,desktopPixelRatio:1.5,maxActiveCanvases:1,mobileWidth:768},interaction:{maxTilt:8,dragLimit:.18,hoverColor:0xE8957F}};
const C=CONFIG.colors,PRESETS=["hero-machine","problem-split","connected-cable","conveyor-stations","coin-towers","revenue-streams","sdg-gears","lock-shield","final-product"],APP_PRESETS=["factory-mini","empty-state-box"],ALL_PRESETS=[...PRESETS,...APP_PRESETS],MATS=new Map(),GEOS=new Map();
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
  rounded(root,[1.55,.22,1.05],[-1.65,-.62,0],P);rounded(root,[.85,.08,.58],[-1.65,-.42,0],O);
  rounded(root,[1.8,.8,1.2],[1.65,-.2,0],G);rounded(root,[1.95,.16,1.3],[1.65,.3,0],B);rounded(root,[.65,.12,.55],[1.65,.46,0],D);
  tube(root,[[-.55,-.1,0],[-.2,.25,0],[.2,.25,0],[.55,-.1,0]],.035,O);
 }else if(name==="connected-cable"){
  rounded(root,[1.65,1.25,1.2],[-1.55,-.1,0],G);rounded(root,[1.65,1.25,1.2],[1.55,-.1,0],B);rounded(root,[.9,.16,.72],[-1.55,.62,0],O);rounded(root,[.9,.16,.72],[1.55,.62,0],D);
  tube(root,[[-.72,.3,0],[-.38,1.05,0],[.38,1.05,0],[.72,.3,0]],.075,O);add(root,geoSphere(.16),P,[0,1.05,0]);
 }else if(name==="conveyor-stations"){
  rounded(root,[7,.2,1.05],[0,-.68,0],B);for(let i=0;i<5;i++){const x=(i-2)*1.38;rounded(root,[.78,.82,.78],[x,-.08,0],i===0?O:G);rounded(root,[.62,.14,.62],[x,.4,0],i===4?D:B);}
  const carton=rounded(root,[.48,.46,.48],[-2.6,-.03,.72],O);motion.push({o:carton,t:"carton"});
 }else if(name==="coin-towers"){coinStack(root,-1.45,10,G);coinStack(root,1.45,3,O);rounded(root,[1.35,.1,.9],[-1.45,-.58,0],B);rounded(root,[1.35,.1,.9],[1.45,-.58,0],B);
 }else if(name==="revenue-streams"){
  [-2,0,2].forEach((x,i)=>{rounded(root,[1.1,.7,.92],[x,-.28,0],i===1?O:G);rounded(root,[.9,.12,.72],[x,.15,0],D);});
  tube(root,[[-2,.25,0],[-1.2,.7,0],[-.4,.25,0]],.055,O);tube(root,[[0,.25,0],[.8,.7,0],[1.6,.25,0]],.055,O);
 }else if(name==="sdg-gears"){
  const a=add(root,gearGeo(.9),O,[-1.05,0,0]),b=add(root,gearGeo(.58),G,[.55,-.38,.1]);motion.push({o:a,t:"gear"},{o:b,t:"gear",rev:true});rounded(root,[1.15,1.15,.7],[2,-.1,0],D);
 }else if(name==="lock-shield"){
  const sh=new THREE.Shape();sh.moveTo(0,1.5);sh.lineTo(1.18,1);sh.lineTo(1.05,-.3);sh.lineTo(0,-1.1);sh.lineTo(-1.05,-.3);sh.lineTo(-1.18,1);sh.closePath();
  const sg=new THREE.ExtrudeGeometry(sh,{depth:.18,bevelEnabled:true,bevelSegments:3,bevelSize:.04,bevelThickness:.04});GEOS.set("shield",sg);add(root,sg,G,[0,.05,-.2]);
  const arc=add(root,new THREE.TorusGeometry(.48,.12,8,24,Math.PI),O,[0,.48,.2]);arc.rotation.z=Math.PI;rounded(root,[1.35,.92,.24],[0,-.28,.22],B);rounded(root,[.16,.38,.12],[0,-.28,.38],O);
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
  rounded(root,[1.85,1.42,1.5],[0,-.05,0],O);rounded(root,[1.9,.16,1.56],[0,.74,0],D);rounded(root,[.12,1.45,1.58],[0,-.05,.02],P);
  const sp=add(root,new THREE.OctahedronGeometry(.24),L,[1.55,1.15,.25]);motion.push({o:sp,t:"sparkle"});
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
  if(current&&now<motionUntil){const movingParts=current.userData.motion;for(let i=0;i<movingParts.length;i++){const m=movingParts[i];if(m.t==="gear")m.o.rotation.z=clock*CONFIG.speed.gear*(m.rev?-1:1);else if(m.t==="arm")m.o.rotation.z=-.38+Math.sin(clock*.45)*.06;else if(m.t==="carton")m.o.position.x=-2.6+Math.sin(clock*.5)*.16;else if(m.t==="mini-head")m.o.position.x=.25+Math.sin(clock*.45)*.12;else if(m.t==="sparkle"){m.o.rotation.y=clock*.3;m.o.rotation.z=clock*.2;}}}
  tilt.x+=(target.x-tilt.x)*.09;tilt.y+=(target.y-tilt.y)*.09;if(current){current.rotation.y=tilt.x;current.rotation.x=tilt.y;}moving=moving||now<motionUntil||Math.abs(target.x-tilt.x)>.001||Math.abs(target.y-tilt.y)>.001;
  renderer.render(scene,camera);samples.push(dt*1000);if(samples.length>60)samples.shift();if(samples.length===60){let total=0;for(let i=0;i<60;i++)total+=samples[i];if(total/60>20)degrade();}
  if(moving)request();
 }
 function degrade(){if(tier===0&&ratio>1){tier=1;ratio=Math.max(1,ratio-.2);renderer.setPixelRatio(ratio);resize();}else if(tier===1){tier=2;samples=[];}else if(tier>=2&&options.onSlow)options.onSlow();}
 function buildOne(name){if(groups.has(name))return groups.get(name);const g=build(name,mobile);scene.add(g);groups.set(name,g);return g;}
 const warnedUnknown=new Set();
 function setPreset(name){if(!ALL_PRESETS.includes(name)){if(!warnedUnknown.has(name)){warnedUnknown.add(name);console.warn("[ShilpoShare 3D] Unknown preset \""+name+"\"; using hero-machine.");}name="hero-machine";}if(name===currentName)return;if(!groups.has(name)){pendingName=name;return;}const next=groups.get(name),old=current;current=next;currentName=name;pendingName=name;motionUntil=performance.now()+(reduced?0:720);next.visible=true;next.scale.setScalar(.92);if(old&&old!==next&&!reduced)transition={from:old,to:next,start:performance.now()};else{if(old&&old!==next)old.visible=false;next.scale.setScalar(1);}resize();request();window.dispatchEvent(new CustomEvent("ss3d:preset",{detail:{name}}));}
 function preload(){if(APP_PRESETS.includes(initial)){const first=buildOne(initial);current=first;currentName=initial;first.visible=true;motionUntil=performance.now()+(reduced?0:850);}let i=0;const step=deadline=>{if(disposed)return;let count=0;while(i<names.length&&(deadline?.timeRemaining?.()>5||count===0)){const n=names[i++],g=buildOne(n);if(n===initial){current=g;currentName=n;g.visible=true;motionUntil=performance.now()+(reduced?0:850);}count++;}if(i<names.length){if(window.requestIdleCallback)requestIdleCallback(step,{timeout:1000});else setTimeout(()=>step(null),60);}else{if(pendingName!==currentName)setPreset(pendingName);resize();renderer.render(scene,camera);request();window.dispatchEvent(new CustomEvent("ss3d:ready"));}};if(window.requestIdleCallback)requestIdleCallback(step,{timeout:1000});else setTimeout(()=>step(null),80);}
 function themeChange(){const light=document.documentElement.dataset.theme==="light";renderer.toneMappingExposure=light?1.02:1.16;if(outlineMaterial){outlineMaterial.color.setHex(light?0x393633:0x0E0E0E);outlineMaterial.opacity=light?.58:.72;}hemi.intensity=light?1.2:1.55;rim.intensity=light?.82:1.05;for(const [key,m] of MATS){const base=Number(String(key).split(":")[0]);if(Number.isFinite(base)&&m.color)m.color.setHex(light&&base===C.black?0x393633:base);if(m.isMeshStandardMaterial)m.envMapIntensity=light?.58:.82;}request();}
 const themeObs=new MutationObserver(themeChange);themeObs.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});themeChange();
 const resizeObs=new ResizeObserver(resize);resizeObs.observe(canvas);
 function visibility(){paused=document.hidden||!document.hasFocus();if(!paused){last=0;renderer.render(scene,camera);request();}}
 document.addEventListener("visibilitychange",visibility);window.addEventListener("blur",visibility);window.addEventListener("focus",visibility);
 let pointerFrame=0;function pointerMove(e){if(mobile)return;target.x=Math.max(-.12,Math.min(.12,(e.clientX/innerWidth-.5)*.18));target.y=Math.max(-.08,Math.min(.08,(e.clientY/innerHeight-.5)*.12));if(!pointerFrame)pointerFrame=requestAnimationFrame(()=>{pointerFrame=0;request();});}
 if(!mobile){canvas.addEventListener("pointermove",pointerMove,{passive:true});canvas.addEventListener("pointerleave",()=>{target.x=0;target.y=0;request();});}
 function lost(e){e.preventDefault();paused=true;canvas.dataset.webglLost="true";}function restored(){paused=document.hidden||!document.hasFocus();delete canvas.dataset.webglLost;if(!paused){resize();request();}}
 canvas.addEventListener("webglcontextlost",lost);canvas.addEventListener("webglcontextrestored",restored);
 function dispose(){if(disposed)return;disposed=true;window.removeEventListener("pagehide",dispose);if(raf)cancelAnimationFrame(raf);if(pointerFrame)cancelAnimationFrame(pointerFrame);resizeObs.disconnect();themeObs.disconnect();document.removeEventListener("visibilitychange",visibility);window.removeEventListener("blur",visibility);window.removeEventListener("focus",visibility);canvas.removeEventListener("pointermove",pointerMove);canvas.removeEventListener("webglcontextlost",lost);canvas.removeEventListener("webglcontextrestored",restored);scene.clear();for(const g of GEOS.values())g.dispose();for(const m of MATS.values())m.dispose();environment.dispose();shadowTexture?.dispose();GEOS.clear();MATS.clear();renderer.dispose();renderer.forceContextLoss();delete window.__ss3dDebug;}
 window.addEventListener("pagehide",dispose,{once:true});window.__ss3dDebug={renderer,getMetrics:()=>({preset:currentName,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,pixelRatio:ratio,qualityTier:tier}),measurePresets:()=>{const out={};for(const [name,g] of groups){for(const q of groups.values())q.visible=false;g.visible=true;renderer.render(scene,camera);const refs=new Set();g.traverse(o=>{if(o.geometry)refs.add(o.geometry);});out[name]={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:refs.size,gpuGeometriesTotal:renderer.info.memory.geometries};}if(current)current.visible=true;renderer.render(scene,camera);return out;},setPreset};
 preload();return{setPreset,play(){paused=false;motionUntil=performance.now()+4500;request();},dispose,get currentPreset(){return currentName;},getMetrics:()=>window.__ss3dDebug?.getMetrics()};
}
