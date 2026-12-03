/* ShilpoShare Scene Library — Three.js r160
 * Tune CONFIG to adjust camera, motion, quality and palette.
 */
import * as THREE from "three";
export const CONFIG={
 camera:{zoom:7.2,position:[8,7,9],target:[0,0,0],near:.1,far:100},
 speed:{gear:.55,conveyor:.65,float:.7,coin:.9},
 colors:{orange:0xD97757,darkOrange:0xCC785C,lightOrange:0xE8956F,paper:0xF4F1EC,grey:0xD8D2CA,black:0x0E0E0E},
 quality:{maxPixelRatio:1.25,desktopPixelRatio:1.65,maxActiveCanvases:2,mobileWidth:768},
 interaction:{maxTilt:14,dragLimit:0.24,hoverColor:0xD97757}
};
const activeInstances=new Set();
const mat=(c)=>new THREE.MeshToonMaterial({color:c});
function makeBox(parent,size,pos,color,interactive=false){
 const g=new THREE.BoxGeometry(...size),m=new THREE.Mesh(g,mat(color)),edge=new THREE.LineSegments(new THREE.EdgesGeometry(g),new THREE.LineBasicMaterial({color:CONFIG.colors.black}));
 m.position.set(...pos);m.userData.interactive=interactive;m.userData.baseColor=color;m.userData.baseX=pos[0];parent.add(m);edge.position.copy(m.position);edge.scale.copy(m.scale);parent.add(edge);return m;
}
function makeGear(parent,x,y,z,r=.65,color=CONFIG.colors.orange){
 const group=new THREE.Group();group.position.set(x,y,z);parent.add(group);
 const core=new THREE.Mesh(new THREE.CylinderGeometry(r*.72,r*.72,.18,24),mat(color));core.rotation.x=Math.PI/2;group.add(core);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(r*.76,.09,7,28),mat(CONFIG.colors.darkOrange));group.add(rim);
 for(let i=0;i<12;i++){const tooth=makeBox(group,[.15,.2,.15],[Math.cos(i*Math.PI/6)*r,Math.sin(i*Math.PI/6)*r,0],color);tooth.rotation.z=i*Math.PI/6;}
 group.userData.spin=true;return group;
}
function makeCoin(parent,x,y,z,color=CONFIG.colors.orange){
 const m=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.16,18),mat(color));m.rotation.x=Math.PI/2;m.position.set(x,y,z);m.userData.spin=true;m.userData.interactive=true;m.userData.action="burst";m.userData.baseY=y;parent.add(m);return m;
}
function buildPreset(scene,preset,mobile){
 const root=new THREE.Group();scene.add(root);const orange=CONFIG.colors.orange,grey=CONFIG.colors.grey,black=CONFIG.colors.black,paper=CONFIG.colors.paper,dark=CONFIG.colors.darkOrange;
 const gears=[],boxes=[],coins=[],rotors=[],interactive=[];
 const add=(o)=>{if(o.userData.interactive)interactive.push(o);return o;};
 const addGear=(...args)=>{const g=makeGear(...args);gears.push(g);const core=g.children[0];core.userData.interactive=true;core.userData.action="gear";core.userData.baseColor=args[5]||orange;interactive.push(core);return g;};
 const machine=()=>{
  makeBox(root,[3.5,.55,2.4],[0,-.52,0],black);
  makeBox(root,[2.7,1.5,1.9],[0,.42,0],grey);
  makeBox(root,[2.9,.2,2.05],[0,1.28,0],dark);
  const panel=add(makeBox(root,[1.05,.72,.12],[-.65,.5,1.02],paper,true));panel.userData.action="book";
  makeBox(root,[3.1,.22,.82],[0,-.4,1.68],black);
  for(let i=0;i<4;i++)boxes.push(makeBox(root,[.4,.36,.38],[-1.05+i*.68,-.08,1.68],i%2?dark:orange));
  addGear(root,1.08,.18,-1.1,.52,orange);addGear(root,1.9,.3,-1.12,.32,grey);
  for(let i=0;i<5;i++){const c=makeCoin(root,2.1,-.35+i*.17,-.95,dark);coins.push(c);}
  for(const x of [-1.28,1.28])for(const z of [-.78,.78])makeBox(root,[.28,.52,.28],[x,-.92,z],dark);
  makeBox(root,[.12,.9,.08],[-1.43,.45,.98],black);makeBox(root,[.12,.9,.08],[1.43,.45,.98],black);
  for(let i=0;i<3;i++)makeBox(root,[.16,.12,.12],[-1.38+i*.18,.94,1.01],i===1?orange:grey);
  makeBox(root,[.16,1.45,.16],[-1.35,1.95,-.72],black);makeBox(root,[.16,1.45,.16],[1.35,1.95,-.72],black);
  makeBox(root,[3.05,.2,.22],[0,2.67,-.72],dark);makeBox(root,[1.15,.18,.72],[.12,2.48,-.72],grey);
  const robot=new THREE.Group();robot.position.set(.1,2.36,-.72);root.add(robot);
  const jointA=new THREE.Mesh(new THREE.SphereGeometry(.2,16,12),mat(orange));robot.add(jointA);
  const armA=makeBox(robot,[.24,.92,.24],[.24,-.4,0],dark);armA.rotation.z=-.42;
  const jointB=new THREE.Mesh(new THREE.SphereGeometry(.15,14,10),mat(paper));jointB.position.set(.43,-.78,0);robot.add(jointB);
  const armB=makeBox(robot,[.18,.7,.18],[.56,-1.08,0],black);armB.rotation.z=.3;
  makeBox(robot,[.58,.12,.16],[.72,-1.44,0],orange);
  makeBox(robot,[.1,.32,.1],[.5,-1.58,.04],grey);makeBox(robot,[.1,.32,.1],[.92,-1.58,.04],grey);
  for(let i=0;i<6;i++){
   const roller=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.78,16),mat(i%2?grey:dark));
   roller.rotation.x=Math.PI/2;roller.position.set(-1.22+i*.49,-.12,1.62);root.add(roller);rotors.push(roller);
   const cap=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,.08,12),mat(orange));
   cap.rotation.x=Math.PI/2;cap.position.set(-1.22+i*.49,-.12,2.03);root.add(cap);
  }
  const motor=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.68,18),mat(dark));motor.rotation.z=Math.PI/2;motor.position.set(-1.48,.12,-1.08);root.add(motor);
  const motorCap=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.08,18),mat(orange));motorCap.rotation.z=Math.PI/2;motorCap.position.set(-1.86,.12,-1.08);root.add(motorCap);
  for(let i=0;i<2;i++){
   const piston=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.8,12),mat(i?grey:paper));
   piston.position.set(-.98+i*.48,1.8,-.93);piston.rotation.z=.16;root.add(piston);
   const pistonCap=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,.14,12),mat(orange));pistonCap.position.set(-.98+i*.48,1.42,-.93);pistonCap.rotation.z=.16;root.add(pistonCap);
  }
  const pipePath=new THREE.CatmullRomCurve3([new THREE.Vector3(-1.25,1.25,-1.03),new THREE.Vector3(-1.55,1.52,-1.03),new THREE.Vector3(-1.55,2.15,-1.03),new THREE.Vector3(-1.2,2.4,-1.03)]);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(pipePath,32,.045,8,false),mat(orange)));
  const gauge=new THREE.Mesh(new THREE.TorusGeometry(.2,.045,8,24),mat(black));gauge.position.set(-1.2,.72,1.08);root.add(gauge);
  const gaugeFace=new THREE.Mesh(new THREE.CircleGeometry(.16,24),mat(paper));gaugeFace.position.set(-1.2,.72,1.085);root.add(gaugeFace);
  for(let i=0;i<3;i++){const lamp=new THREE.Mesh(new THREE.SphereGeometry(.065,10,10),mat(i===1?orange:grey));lamp.position.set(.98,.88,1.04-i*.18);root.add(lamp);}
 };
 if(preset==="hero-machine"||preset==="factory-mini"){machine();}
 else if(preset==="problem-split"){
  makeBox(root,[2.2,.6,2],[-1.65,-.3,0],grey);makeBox(root,[2.2,.6,2],[1.65,-.3,0],black);
  makeBox(root,[.9,.15,.9],[-1.65,.12,0],orange);makeBox(root,[.9,.15,.9],[1.65,.12,0],dark);
  const q=new THREE.Mesh(new THREE.TorusGeometry(.42,.12,8,18),mat(orange));q.position.set(0,.55,0);root.add(q);
 }else if(preset==="connected-cable"){
  makeBox(root,[2.2,.55,1.8],[-1.55,-.3,0],grey);makeBox(root,[2.2,.55,1.8],[1.55,-.3,0],black);
  const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-1.5,.2,.4),new THREE.Vector3(-.9,1.3,.3),new THREE.Vector3(.8,1.3,.3),new THREE.Vector3(1.5,.2,.4)]);
  const cable=new THREE.Mesh(new THREE.TubeGeometry(curve,48,.055,8,false),mat(orange));root.add(cable);
  const node=new THREE.Mesh(new THREE.SphereGeometry(.13,12,12),mat(paper));root.add(node);node.userData.path=curve;
 }else if(preset==="conveyor-stations"){
  makeBox(root,[7,.18,1.1],[0,-.5,0],black);
  for(let i=0;i<5;i++){const s=new THREE.Group();s.position.x=(i-2)*1.42;root.add(s);makeBox(s,[.92,.7,.92],[0,.15,0],i===0?orange:grey);makeBox(s,[.48,.2,.5],[0,.62,0],black);const light=new THREE.Mesh(new THREE.SphereGeometry(.09,10,10),mat(orange));light.position.set(0,1,.5);s.add(light);s.userData.station=i;boxes.push(s);}
  const carton=add(makeBox(root,[.42,.4,.42],[-2.8,-.08,.7],orange,true));carton.userData.action="book";
 }else if(preset==="coin-towers"||preset==="revenue-streams"){
  if(preset==="coin-towers"){
   for(let i=0;i<9;i++)coins.push(makeCoin(root,-1.45,-.2+i*.22,0,grey));
   for(let i=0;i<3;i++)coins.push(makeCoin(root,1.45,-.2+i*.22,0,orange));
  }else{
   for(let i=0;i<3;i++){makeBox(root,[1.25,.85,1.1],[(i-1)*1.7,-.25,0],i===1?orange:grey);for(let j=0;j<3;j++)coins.push(makeCoin(root,(i-1)*1.7+(j-1)*.17,.5+j*.1,0,dark));}
  }
 }else if(preset==="sdg-gears"){
  addGear(root,-1,.15,0,.8,orange);addGear(root,.25,-.35,.1,.48,grey);
  const cube=add(makeBox(root,[1.35,1.35,1.35],[1.65,.3,0],orange,true));cube.userData.action="burst";

 }else if(preset==="lock-shield"){
  makeBox(root,[1.5,1.15,.35],[0,-.25,0],grey);
  const arc=new THREE.Mesh(new THREE.TorusGeometry(.48,.13,8,24,Math.PI),mat(orange));arc.position.set(0,.45,0);root.add(arc);
  makeBox(root,[.52,.75,.1],[1.35,.05,.2],orange);
  const doc=add(makeBox(root,[.72,.95,.08],[-1.45,-.05,.1],paper,true));doc.userData.action="verify";
 }else if(preset==="final-product"){
  const finished=add(makeBox(root,[1.55,1.2,1.55],[0,.05,0],orange,true));finished.userData.action="burst";
  const halo=new THREE.Mesh(new THREE.TorusGeometry(1.25,.045,8,48),mat(CONFIG.colors.lightOrange));halo.position.y=.9;halo.rotation.x=Math.PI/2;root.add(halo);
  for(let i=0;i<8;i++){const p=makeCoin(root,Math.cos(i*Math.PI/4)*1.7,.45+Math.sin(i*Math.PI/4)*.5,Math.sin(i*Math.PI/4)*1.7,dark);coins.push(p);}
 }else if(preset==="booking-ticket"){
  const ticket=add(makeBox(root,[2.5,1.4,.12],[0,.1,0],paper,true));ticket.userData.action="book";
  makeBox(root,[2.1,.12,.06],[0,.58,.1],orange);makeBox(root,[.65,.5,.06],[.7,-.22,.1],dark);
  for(let i=0;i<5;i++)makeBox(root,[.08,.4,.06],[-.8+i*.18,-.25,.1],black);
 }else if(preset==="empty-state-box"){
  makeBox(root,[1.8,1.1,1.5],[0,-.15,0],grey);const lid=add(makeBox(root,[1.9,.18,1.6],[0,.48,0],orange,true));lid.userData.action="burst";
  const question=new THREE.Mesh(new THREE.TorusGeometry(.3,.08,8,20),mat(dark));question.position.set(0,1.15,0);root.add(question);
 }
 if(preset==="hero-machine"||preset==="factory-mini")root.scale.setScalar(mobile?.84:1);
 coins.forEach(coin=>{if(!interactive.includes(coin))interactive.push(coin);});
 return {root,gears,boxes,coins,rotors,interactive};
}
export function mountScene(canvas,preset="hero-machine",options={}){
 if(!canvas)throw new Error("mountScene requires a canvas");
 const mobile=matchMedia("(max-width:767px)").matches,reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 if(activeInstances.size>=CONFIG.quality.maxActiveCanvases){canvas.dataset.sceneQueued="true";return {build(){},update(){},setProgress(){},dispose(){},setPreset(){},play(){}};}
 const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:!mobile,powerPreference:"low-power"});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobile?CONFIG.quality.maxPixelRatio:CONFIG.quality.desktopPixelRatio));
 renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
 const scene=new THREE.Scene();scene.add(new THREE.HemisphereLight(CONFIG.colors.paper,CONFIG.colors.grey,2));
 const key=new THREE.DirectionalLight(CONFIG.colors.paper,2.1);key.position.set(-4,8,7);scene.add(key);
 const camera=new THREE.OrthographicCamera(-4.7,4.7,4.7,-4.7,.1,100);camera.position.set(...CONFIG.camera.position);camera.zoom=CONFIG.camera.zoom/7.2;camera.lookAt(...CONFIG.camera.target);camera.updateProjectionMatrix();
 let current=null,raf=0,disposed=false,active=false,playing=!reduced,progress=0,clock=0,hover=null,dragging=false,last={x:0,y:0},tilt={x:0,y:0},targetTilt={x:0,y:0},pointer=new THREE.Vector2(),tapTimer=0;
 const raycaster=new THREE.Raycaster();
 const draw=(name)=>{if(hover){hover.material.color.setHex(hover.userData.baseColor);hover=null;canvas.style.cursor="grab";}if(current){scene.remove(current.root);current.root.traverse(o=>{o.geometry?.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}});}current=buildPreset(scene,name,mobile);preset=name;if(!reduced){current.root.userData.introStart=clock;current.root.children.forEach((part,i)=>{part.userData.introY=part.position.y;part.userData.introOffset=1.25+(i%5)*.08;part.position.y+=part.userData.introOffset;});}};
 const build=()=>draw(preset);build();
 const resize=()=>{const r=canvas.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height),a=w/h;camera.left=-4.7*a/1.3;camera.right=4.7*a/1.3;camera.top=4.7;camera.bottom=-4.7;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};
 const setProgress=p=>{progress=Math.max(0,Math.min(1,p));if(current)current.root.scale.setScalar(.88+.12*progress);};
 const update=t=>{clock=t??clock+.016;if(!current||!playing)return;if(current.root.userData.introStart!==undefined){const elapsed=clock-current.root.userData.introStart;current.root.children.forEach(part=>{if(part.userData.introY!==undefined){const p=Math.max(0,Math.min(1,(elapsed-.04*(part.id%5))/.85));part.position.y=part.userData.introY+(1-p)*part.userData.introOffset;}});if(elapsed>1.2)delete current.root.userData.introStart;}current.gears.forEach((g,i)=>{const boost=clock<(g.userData.boostUntil||0)?2.8:1;g.rotation.z=clock*CONFIG.speed.gear*boost*(i%2?-1:1);});current.coins.forEach((c,i)=>{c.rotation.y=clock*CONFIG.speed.coin+i*.15;c.position.y=c.userData.baseY+Math.sin(clock*CONFIG.speed.float+i)*.055;});current.rotors.forEach((r,i)=>{r.rotation.z=clock*1.7*(i%2?-1:1);});current.boxes.forEach((b,i)=>{if(b.isMesh){b.position.x=b.userData.baseX+Math.sin(clock*CONFIG.speed.conveyor+i)*.12;}else if(b.userData.station!==undefined)b.children.forEach(c=>{if(c.isMesh)c.material.color.setHex(b.userData.station===Math.floor(progress*4.99)?CONFIG.colors.orange:CONFIG.colors.grey);});});if(current.root.userData.signal)current.root.userData.signal.position.x=Math.sin(clock)*1.2;tilt.x+=(targetTilt.x-tilt.x)*.09;tilt.y+=(targetTilt.y-tilt.y)*.09;current.root.rotation.x=tilt.y;current.root.rotation.y=tilt.x;};
 const render=()=>{raf=0;if(disposed||!active||document.hidden)return;update();renderer.render(scene,camera);raf=requestAnimationFrame(render);};
 const start=()=>{if(disposed||active)return;active=true;resize();raf=requestAnimationFrame(render);};
 const pause=()=>{active=false;if(raf)cancelAnimationFrame(raf);raf=0;};
 const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))start();else pause();},{threshold:.01});observer.observe(canvas);
 const onVisibility=()=>document.hidden?pause():start();document.addEventListener("visibilitychange",onVisibility);
 const pos=e=>{const r=canvas.getBoundingClientRect();pointer.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);};
 const down=e=>{dragging=true;last={x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId);canvas.classList.add("is-dragging");};
 const move=e=>{pos(e);if(dragging){const dx=(e.clientX-last.x)/Math.max(1,canvas.clientWidth),dy=(e.clientY-last.y)/Math.max(1,canvas.clientHeight);targetTilt.x=Math.max(-CONFIG.interaction.dragLimit,Math.min(CONFIG.interaction.dragLimit,targetTilt.x+dx*3));targetTilt.y=Math.max(-CONFIG.interaction.dragLimit,Math.min(CONFIG.interaction.dragLimit,targetTilt.y+dy*3));last={x:e.clientX,y:e.clientY};}else{targetTilt.x=Math.max(-.24,Math.min(.24,pointer.x*.24));targetTilt.y=Math.max(-.2,Math.min(.2,-pointer.y*.2));raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(current?.interactive||[],false)[0];if(hover&&hover!==hit?.object)hover.material.color.setHex(hover.userData.baseColor);hover=hit?.object||null;if(hover){hover.material.color.setHex(CONFIG.interaction.hoverColor);canvas.style.cursor="pointer";}else{canvas.style.cursor="grab";}}};
 const up=()=>{dragging=false;canvas.classList.remove("is-dragging");};
 const click=()=>{};
 canvas.addEventListener("pointerdown",down);canvas.addEventListener("pointermove",move);canvas.addEventListener("pointerup",up);canvas.addEventListener("pointercancel",up);canvas.addEventListener("click",click);
 resize();window.addEventListener("resize",resize,{passive:true});activeInstances.add(canvas);
 const setPreset=name=>{if(!name||name===preset)return;const old=current?.root;draw(name);if(old){current.root.scale.setScalar(.72);const begin=performance.now();const intro=()=>{if(disposed)return;const p=Math.min(1,(performance.now()-begin)/520);current.root.scale.setScalar(.72+.28*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(intro);};requestAnimationFrame(intro);}};
 const play=()=>{reduced?start():null;};
 return {build,update,setProgress,setPreset,play(){playing=true;start();},dispose(){if(disposed)return;disposed=true;pause();observer.disconnect();document.removeEventListener("visibilitychange",onVisibility);window.removeEventListener("resize",resize);canvas.removeEventListener("pointerdown",down);canvas.removeEventListener("pointermove",move);canvas.removeEventListener("pointerup",up);canvas.removeEventListener("pointercancel",up);canvas.removeEventListener("click",click);scene.traverse(o=>{o.geometry?.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}});renderer.dispose();activeInstances.delete(canvas);}};
}
