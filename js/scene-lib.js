import * as THREE from "three";
/* ShilpoShare Three.js r160 scene engine. Cached geometry/materials; lazy preset construction. */
export const CONFIG={camera:{zoom:7.2,position:[8,7,9],target:[0,0,0],near:.1,far:100},speed:{gear:.22,conveyor:.32,float:.28,coin:.3},colors:{orange:0xD97757,darkOrange:0xCC785C,lightOrange:0xE8956F,paper:0xF4F1EC,grey:0xD8D2CA,black:0x0E0E0E},quality:{maxPixelRatio:1.5,desktopPixelRatio:1.5,maxActiveCanvases:1,mobileWidth:768},interaction:{maxTilt:8,dragLimit:.18,hoverColor:0xE8956F}};
const C=CONFIG.colors,PRESETS=["hero-machine","problem-split","connected-cable","conveyor-stations","coin-towers","revenue-streams","sdg-gears","lock-shield","final-product"],MATS=new Map(),GEOS=new Map();
const k=a=>a.map(n=>Number(n).toFixed(3)).join(",");
function mat(c){if(!MATS.has(c))MATS.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.72,metalness:.08}));return MATS.get(c);}
function geoBox(s){const id="b"+k(s);if(!GEOS.has(id))GEOS.set(id,new THREE.BoxGeometry(...s));return GEOS.get(id);}
function geoCylinder(r,h,n=24){const id="c"+[r,h,n];if(!GEOS.has(id))GEOS.set(id,new THREE.CylinderGeometry(r,r,h,n));return GEOS.get(id);}
function geoSphere(r){const id="s"+r;if(!GEOS.has(id))GEOS.set(id,new THREE.SphereGeometry(r,18,12));return GEOS.get(id);}
function add(parent,g,c,p=[0,0,0],rot=[0,0,0]){const m=new THREE.Mesh(g,mat(c));m.position.set(...p);m.rotation.set(...rot);parent.add(m);return m;}
function box(parent,s,p,c){return add(parent,geoBox(s),c,p);}
function rounded(parent,s,p,c){const m=box(parent,s,p,c);m.scale.set(.96,.96,.96);return m;}
function tube(parent,pts,r,c){const path=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),g=new THREE.TubeGeometry(path,24,r,8,false);GEOS.set("t"+GEOS.size,g);return add(parent,g,c);}
function inst(parent,g,c,items){const im=new THREE.InstancedMesh(g,mat(c),items.length),d=new THREE.Object3D();items.forEach((p,i)=>{d.position.set(...p.p);d.rotation.set(...(p.r||[0,0,0]));d.scale.set(...(p.s||[1,1,1]));d.updateMatrix();im.setMatrixAt(i,d.matrix);});im.instanceMatrix.needsUpdate=true;parent.add(im);return im;}
function gearGeo(r,teeth=10){const s=new THREE.Shape();for(let i=0;i<teeth*4;i++){const a=i*Math.PI*2/(teeth*4),rr=r*((i%4===1||i%4===2)?1:.82),x=Math.cos(a)*rr,y=Math.sin(a)*rr;if(!i)s.moveTo(x,y);else s.lineTo(x,y);}s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:.16,bevelEnabled:true,bevelSegments:1,bevelSize:.025,bevelThickness:.02});g.translate(0,0,-.08);GEOS.set("gear"+r,g);return g;}
function coinStack(root,x,count,color){const items=Array.from({length:count},(_,i)=>({p:[x,-.52+i*.105,0],s:[.46,.105,.46]}));return inst(root,geoCylinder(.5,.12,24),color,items);}
function build(name){
 const root=new THREE.Group(),O=C.orange,D=C.darkOrange,G=C.grey,B=C.black,P=C.paper,L=C.lightOrange,motion=[];
 if(name==="hero-machine"){
  rounded(root,[3.7,.48,2.35],[0,-.72,0],B);rounded(root,[3.15,1.48,1.9],[0,.12,0],G);rounded(root,[3.35,.2,2.08],[0,.92,0],D);
  rounded(root,[2.45,.16,.9],[0,-.35,1.42],B);
  inst(root,geoCylinder(.13,.78,18),O,Array.from({length:5},(_,i)=>({p:[-1+i*.5,-.22,1.45],r:[Math.PI/2,0,0]})));
  rounded(root,[.18,1.5,.18],[-1.18,1.72,-.7],B);rounded(root,[.18,1.5,.18],[1.18,1.72,-.7],B);rounded(root,[2.55,.2,.2],[0,2.43,-.7],D);
  rounded(root,[.72,.22,.62],[.12,2.2,-.7],O);const arm=rounded(root,[.2,.85,.2],[.28,1.62,-.48],B);arm.rotation.z=-.38;motion.push({o:arm,t:"arm"});
  rounded(root,[.85,.1,.55],[.34,1.12,-.42],P);rounded(root,[.85,.48,.12],[-.72,.18,1],O);const gr=add(root,gearGeo(.43),O,[1.35,.15,0]);motion.push({o:gr,t:"gear"});
 }else if(name==="problem-split"){
  rounded(root,[1.55,.22,1.05],[-1.65,-.62,0],P);rounded(root,[.13,1.05,.13],[-2.2,-1.18,0],B);rounded(root,[.13,1.05,.13],[-1.1,-1.18,0],B);
  rounded(root,[.85,.08,.58],[-1.65,-.42,0],O);rounded(root,[1.8,.8,1.2],[1.65,-.2,0],G);rounded(root,[1.95,.16,1.3],[1.65,.3,0],B);rounded(root,[.65,.12,.55],[1.65,.46,0],D);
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
  const sg=new THREE.ExtrudeGeometry(sh,{depth:.18,bevelEnabled:true,bevelSegments:1,bevelSize:.04,bevelThickness:.04});GEOS.set("shield",sg);add(root,sg,G,[0,.05,-.2]);
  const arc=add(root,new THREE.TorusGeometry(.48,.12,10,28,Math.PI),O,[0,.48,.2]);arc.rotation.z=Math.PI;rounded(root,[1.35,.92,.24],[0,-.28,.22],B);rounded(root,[.16,.38,.12],[0,-.28,.38],O);
 }else if(name==="final-product"){
  rounded(root,[1.85,1.42,1.5],[0,-.05,0],O);rounded(root,[1.9,.16,1.56],[0,.74,0],D);rounded(root,[.12,1.45,1.58],[0,-.05,.02],P);
  const sp=add(root,new THREE.OctahedronGeometry(.24),L,[1.55,1.15,.25]);motion.push({o:sp,t:"sparkle"});
 }
 const shadow=add(root,new THREE.CircleGeometry(2.55,32),0x000000,[0,-1.35,-.08],[-Math.PI/2,0,0]);shadow.material.transparent=true;shadow.material.opacity=.11;shadow.material.depthWrite=false;
 root.userData.motion=motion;root.visible=false;return root;
}
export function mountScene(canvas,initial="hero-machine",options={}){
 const mobile=matchMedia("(max-width:767px)").matches,low=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4,reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:!mobile&&!low,powerPreference:"low-power"});let ratio=Math.min(devicePixelRatio||1,mobile?1.25:1.5,low?1.15:1.5);
 renderer.setPixelRatio(ratio);renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
 const scene=new THREE.Scene();scene.add(new THREE.HemisphereLight(C.paper,C.grey,1.5));
 const key=new THREE.DirectionalLight(C.paper,2.1);key.position.set(-4,7,6);scene.add(key);const fill=new THREE.DirectionalLight(C.orange,.7);fill.position.set(5,2,4);scene.add(fill);const rim=new THREE.DirectionalLight(C.paper,1);rim.position.set(0,5,-6);scene.add(rim);
 const camera=new THREE.OrthographicCamera(-4,4,3,-3,.1,100);camera.position.set(...CONFIG.camera.position);camera.lookAt(...CONFIG.camera.target);
 const groups=new Map();let current=null,currentName="",pendingName=initial,motionUntil=0,raf=0,disposed=false,paused=document.hidden||!document.hasFocus(),transition=null,last=0,lastRender=0,clock=0,tilt={x:0,y:0},target={x:0,y:0},samples=[],tier=0;
 const names=PRESETS;
 function resize(){const r=canvas.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height),hh=mobile?2.4:3.15,hw=hh*w/h;camera.left=-hw;camera.right=hw;camera.top=hh;camera.bottom=-hh;camera.updateProjectionMatrix();renderer.setSize(w,h,false);request();}
 function request(){if(!disposed&&!paused&&!document.hidden&&!raf)raf=requestAnimationFrame(frame);}
 function frame(now){raf=0;if(disposed||paused||document.hidden)return;const dt=last?Math.min(.05,(now-last)/1000):0;last=now;clock+=dt;if(mobile&&lastRender&&now-lastRender<1000/30){request();return;}lastRender=now;let moving=false;
  if(transition){const p=Math.min(1,(now-transition.start)/620),e=1-Math.pow(1-p,3);transition.from.scale.setScalar(1-.08*e);transition.to.scale.setScalar(.92+.08*e);moving=p<1;if(!moving){transition.from.visible=false;transition.from.scale.setScalar(1);transition=null;}}
  if(current&&now<motionUntil)(current.userData.motion||[]).forEach(m=>{if(m.t==="gear")m.o.rotation.z=clock*CONFIG.speed.gear*(m.rev?-1:1);if(m.t==="arm")m.o.rotation.z=-.38+Math.sin(clock*.45)*.06;if(m.t==="carton")m.o.position.x=-2.6+Math.sin(clock*.5)*.16;if(m.t==="sparkle"){m.o.rotation.y=clock*.3;m.o.rotation.z=clock*.2;}});
  tilt.x+=(target.x-tilt.x)*.09;tilt.y+=(target.y-tilt.y)*.09;if(current){current.rotation.y=tilt.x;current.rotation.x=tilt.y;}moving=moving||now<motionUntil||Math.abs(target.x-tilt.x)>.001||Math.abs(target.y-tilt.y)>.001;
  renderer.render(scene,camera);samples.push(dt*1000);if(samples.length>60)samples.shift();if(samples.length===60&&samples.reduce((a,b)=>a+b,0)/60>20)degrade();
  if(moving)request();
 }
 function degrade(){if(tier===0&&ratio>1){tier=1;ratio=Math.max(1,ratio-.2);renderer.setPixelRatio(ratio);resize();}else if(tier===1){tier=2;samples=[];}else if(tier>=2&&options.onSlow)options.onSlow();}
 function buildOne(name){if(groups.has(name))return groups.get(name);const g=build(name);scene.add(g);groups.set(name,g);return g;}
 function setPreset(name){if(!PRESETS.includes(name)||name===currentName)return;if(!groups.has(name)){pendingName=name;return;}const next=groups.get(name),old=current;current=next;currentName=name;pendingName=name;motionUntil=performance.now()+(reduced?0:720);next.visible=true;next.scale.setScalar(.92);if(old&&old!==next&&!reduced)transition={from:old,to:next,start:performance.now()};else{if(old&&old!==next)old.visible=false;next.scale.setScalar(1);}request();window.dispatchEvent(new CustomEvent("ss3d:preset",{detail:{name}}));}
 function preload(){let i=0;const step=deadline=>{if(disposed)return;let count=0;while(i<names.length&&(deadline?.timeRemaining?.()>5||count===0)){const n=names[i++],g=buildOne(n);if(n===initial){current=g;currentName=n;g.visible=true;motionUntil=performance.now()+(reduced?0:850);}count++;}if(i<names.length){if(window.requestIdleCallback)requestIdleCallback(step,{timeout:1000});else setTimeout(()=>step(null),60);}else{if(pendingName!==currentName)setPreset(pendingName);resize();renderer.render(scene,camera);request();window.dispatchEvent(new CustomEvent("ss3d:ready"));}};if(window.requestIdleCallback)requestIdleCallback(step,{timeout:1000});else setTimeout(()=>step(null),80);}
 function themeChange(){const light=document.documentElement.dataset.theme==="light";for(const [color,m] of MATS)m.color.setHex(light&&Number(color)===C.black?0x393633:Number(color));request();}
 const themeObs=new MutationObserver(themeChange);themeObs.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
 const resizeObs=new ResizeObserver(resize);resizeObs.observe(canvas);
 function visibility(){paused=document.hidden||!document.hasFocus();if(!paused){last=0;renderer.render(scene,camera);}}
 document.addEventListener("visibilitychange",visibility);window.addEventListener("blur",visibility);window.addEventListener("focus",visibility);
 let pointerFrame=0;function pointerMove(e){if(mobile)return;target.x=Math.max(-.12,Math.min(.12,(e.clientX/innerWidth-.5)*.18));target.y=Math.max(-.08,Math.min(.08,(e.clientY/innerHeight-.5)*.12));if(!pointerFrame)pointerFrame=requestAnimationFrame(()=>{pointerFrame=0;request();});}
 if(!mobile){canvas.addEventListener("pointermove",pointerMove,{passive:true});canvas.addEventListener("pointerleave",()=>{target.x=0;target.y=0;request();});}
 function lost(e){e.preventDefault();paused=true;canvas.dataset.webglLost="true";}function restored(){paused=false;resize();request();}
 canvas.addEventListener("webglcontextlost",lost);canvas.addEventListener("webglcontextrestored",restored);
 function dispose(){if(disposed)return;disposed=true;if(raf)cancelAnimationFrame(raf);if(pointerFrame)cancelAnimationFrame(pointerFrame);resizeObs.disconnect();themeObs.disconnect();document.removeEventListener("visibilitychange",visibility);window.removeEventListener("blur",visibility);window.removeEventListener("focus",visibility);canvas.removeEventListener("pointermove",pointerMove);canvas.removeEventListener("webglcontextlost",lost);canvas.removeEventListener("webglcontextrestored",restored);scene.clear();for(const g of GEOS.values())g.dispose();for(const m of MATS.values())m.dispose();GEOS.clear();MATS.clear();renderer.dispose();renderer.forceContextLoss();delete window.__ss3dDebug;}
 window.addEventListener("pagehide",dispose,{once:true});window.__ss3dDebug={renderer,getMetrics:()=>({preset:currentName,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,pixelRatio:ratio,qualityTier:tier}),measurePresets:()=>{const out={};for(const [name,g] of groups){for(const q of groups.values())q.visible=false;g.visible=true;renderer.render(scene,camera);out[name]={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries};}if(current)current.visible=true;return out;},setPreset};
 preload();return{setPreset,play(){paused=false;motionUntil=performance.now()+4500;request();},dispose,get currentPreset(){return currentName;},getMetrics:()=>window.__ss3dDebug?.getMetrics()};
}
