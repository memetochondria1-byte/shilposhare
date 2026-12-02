/* ShilpoShare isometric scene
 * Tune these values to adjust the camera, palette and motion.
 */
const CONFIG = {
  colors: { orange: 0xd97757, darkOrange: 0xcc785c, black: 0x0e0e0e, paper: 0xf4f1ec, grey: 0xd8d2ca },
  camera: { zoom: 76, x: 8, y: 7, z: 9 },
  motion: { gear: 0.22, float: 0.65, parallax: 0.16, scrollScrub: 1 },
  mobile: { maxPixelRatio: 1.25, simplified: true }
};

(async () => {
  const canvas = document.getElementById('ss3d-canvas');
  if (!canvas) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = window.matchMedia('(max-width: 767px)').matches;
  const sideRail = window.matchMedia('(min-width: 1100px)').matches;
  if (sideRail) {
    canvas.classList.add('ss-scene-floating');
    const main = document.querySelector('main');
    if (main) main.append(canvas);
  }
  let renderer, scene, camera, raf = 0, disposed = false;
  let resizeObserver, scrollTimeline, raycaster, pointer = { x: 0, y: 0 };
  const groups = {};
  const clockStart = performance.now();

  try {
    const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
    if (disposed) return;

    scene = new THREE.Scene();
    camera = new THREE.OrthographicCamera(-8, 8, 8, -8, 0.1, 100);
    camera.position.set(CONFIG.camera.x, CONFIG.camera.y, CONFIG.camera.z);
    camera.zoom = CONFIG.camera.zoom / 100;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();

    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      document.body.classList.remove('ss3d-ready');
      document.body.classList.add('ss3d-fallback');
      canvas.remove();
      const fallback = document.querySelector('.hero .machine-svg');
      if (fallback) {
        fallback.classList.add('ss-machine-fallback');
        fallback.style.opacity = '1'; fallback.style.visibility = 'visible'; fallback.style.display = 'block';
        if (sideRail) { const main = document.querySelector('main'); if (main) main.append(fallback); }
      }
    }, { once: true });
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !mobile, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? CONFIG.mobile.maxPixelRatio : 1.75));
    const stageRect=canvas.getBoundingClientRect();
    renderer.setSize(Math.max(1,stageRect.width),Math.max(1,stageRect.height),false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;

    const ambient = new THREE.AmbientLight(CONFIG.colors.paper, 1.55);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(CONFIG.colors.paper, 1.1);
    keyLight.position.set(-5, 9, 7);
    scene.add(keyLight);
    const cursorLight = new THREE.PointLight(CONFIG.colors.orange, mobile ? 0 : 0.7, 8);
    cursorLight.position.set(0, 2, 3);
    if (!mobile) scene.add(cursorLight);

    const mat = (color, extra = {}) => new THREE.MeshToonMaterial({ color, ...extra });
    const mats = {
      orange: mat(CONFIG.colors.orange), darkOrange: mat(CONFIG.colors.darkOrange),
      black: mat(CONFIG.colors.black), paper: mat(CONFIG.colors.paper),
      grey: mat(CONFIG.colors.grey)
    };
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const cylinderGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.18, 12);
    const torusGeo = new THREE.TorusGeometry(0.5, 0.09, 6, 18);
    const makeBox = (parent, size, position, material, edge = true) => {
      const mesh = new THREE.Mesh(boxGeo, material);
      mesh.scale.set(...size); mesh.position.set(...position); parent.add(mesh);
      if (edge && !mobile) {
        const outline = new THREE.LineSegments(new THREE.EdgesGeometry(boxGeo), new THREE.LineBasicMaterial({ color: CONFIG.colors.black }));
        outline.scale.copy(mesh.scale); outline.position.copy(mesh.position); parent.add(outline);
      }
      return mesh;
    };
    const makeGroup = (name, position = [0,0,0]) => {
      const group = new THREE.Group(); group.name = name; group.position.set(...position); scene.add(group); groups[name] = group; return group;
    };
    const makeCoin = (parent, x, y, z, material = mats.darkOrange) => {
      const coin = new THREE.Mesh(cylinderGeo, material); coin.position.set(x,y,z); coin.rotation.x = Math.PI/2; parent.add(coin); return coin;
    };
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: CONFIG.colors.black, transparent: true, opacity: 0.001 }));
    floor.rotation.x = -Math.PI/2; floor.position.y = -1.1; scene.add(floor);
    const grid = new THREE.GridHelper(24, 24, CONFIG.colors.orange, CONFIG.colors.orange);
    grid.position.y = -1.08;
    grid.material.transparent = true; grid.material.opacity = 0.06; scene.add(grid);

    // Hero machine assembly
    const hero = makeGroup('hero', [sideRail ? -1.25 : 2.5, 0, 0]);
    makeBox(hero,[3.5,.55,2.5],[0,-.55,0],mats.black);
    makeBox(hero,[2.65,1.55,1.9],[0,.45,0],mats.grey);
    makeBox(hero,[2.85,.22,2.1],[0,1.35,0],mats.darkOrange);
    makeBox(hero,[.5,.7,.2],[0,.48,1.02],mats.black);
    const dial = new THREE.Group(); dial.position.set(.7,1.62,.45); hero.add(dial);
    const dialRing = new THREE.Mesh(torusGeo,mats.orange); dial.add(dialRing);
    const dialFace = new THREE.Mesh(new THREE.CircleGeometry(.39,20),mats.paper); dialFace.position.z=.03; dial.add(dialFace);
    for(let i=0;i<8;i++){const tooth=makeBox(dial,[.12,.12,.12],[Math.cos(i*Math.PI/4)*.55,Math.sin(i*Math.PI/4)*.55,0],mats.black,false);tooth.rotation.z=i*Math.PI/4;}
    const tablet = new THREE.Group(); tablet.position.set(-1.15,1.05,1.05); tablet.rotation.x=-.2; tablet.rotation.y=-.16; hero.add(tablet);
    makeBox(tablet,[1.25,.82,.1],[0,0,0],mats.black);
    makeBox(tablet,[1.08,.64,.025],[0,0,.065],mats.paper,false);
    const tabletCanvas=document.createElement('canvas');tabletCanvas.width=512;tabletCanvas.height=300;
    const tabletContext=tabletCanvas.getContext('2d');
    const tabletTexture=new THREE.CanvasTexture(tabletCanvas);
    const drawTablet=booked=>{
      tabletContext.fillStyle='#F4F1EC';tabletContext.fillRect(0,0,512,300);
      tabletContext.fillStyle='#0E0E0E';tabletContext.font='bold 30px Arial';tabletContext.fillText(booked?'Booked ✓':'Booking Confirmed',28,85);
      tabletContext.fillStyle='#D97757';tabletContext.fillRect(28,125,260,70);
      tabletContext.fillStyle='#0E0E0E';tabletContext.font='bold 25px Arial';tabletContext.fillText(booked?'CONFIRMED':'BOOK NOW',48,170);
      tabletTexture.needsUpdate=true;
    };
    drawTablet(false);
    const tabletScreen=new THREE.Mesh(new THREE.PlaneGeometry(1.02,.59),new THREE.MeshBasicMaterial({map:tabletTexture}));
    tabletScreen.position.set(0,0,.091);tablet.add(tabletScreen);
    // Conveyor and product cartons
    makeBox(hero,[3.1,.25,.85],[0,-.42,1.72],mats.black);
    const conveyorBoxes=[];
    for(let i=0;i<4;i++) conveyorBoxes.push(makeBox(hero,[.42,.38,.42],[-1.1+i*.72,-.08,1.72],i%2?mats.darkOrange:mats.orange));
    // Coin stack and chart
    const coins = new THREE.Group(); coins.position.set(1.9,-.1,-1.1); hero.add(coins);
    for(let i=0;i<5;i++) makeCoin(coins,0,i*.19,0);
    const chart=makeGroup('chart',[4.35,.1,-.7]);
    const chartBars=[];
    [0.7,1.2,1.7].forEach((h,i)=>chartBars.push(makeBox(chart,[.34,h,.42],[i*.48,h/2-.3,0],i===2?mats.orange:mats.grey)));
    // Cable pulse
    const cableCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.6,.25,1.8),new THREE.Vector3(-2.2,.8,1.2),new THREE.Vector3(-1.8,1.5,.4),new THREE.Vector3(-.8,1.6,-.1)]);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve,32,.035,6,false),mats.black); hero.add(cable);
    const led = new THREE.Mesh(new THREE.SphereGeometry(.09,8,8),mats.orange); led.position.set(1.2,.9,1.03); hero.add(led);
    const paperRoll = new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,.7,12),mats.paper); paperRoll.rotation.z=Math.PI/2; paperRoll.position.set(0,-.55,1.2); hero.add(paperRoll);

    // Precision drive train: paired gears, motor housing and illuminated control nodes.
    const driveTrain = new THREE.Group(); driveTrain.position.set(1.15,.15,-1.18); hero.add(driveTrain);
    const makeGear = (parent, radius, teeth, material, x, y, z) => {
      const gear = new THREE.Group(); gear.position.set(x,y,z); parent.add(gear);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(radius*.72,radius*.72,.16,24),material);
      core.rotation.x=Math.PI/2; gear.add(core);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(radius*.76,.075,8,32),mats.darkOrange);
      gear.add(rim);
      for(let i=0;i<teeth;i++){
        const tooth=makeBox(gear,[.13,.19,.13],[Math.cos(i*Math.PI*2/teeth)*radius,Math.sin(i*Math.PI*2/teeth)*radius,0],material,false);
        tooth.rotation.z=i*Math.PI*2/teeth;
      }
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.2,16),mats.black);hub.rotation.x=Math.PI/2;gear.add(hub);
      return gear;
    };
    const gearA=makeGear(driveTrain,.52,12,mats.orange,-.38,0,0);
    const gearB=makeGear(driveTrain,.34,10,mats.grey,.48,.1,.03);
    const motor=makeBox(driveTrain,[.72,.65,.72],[.85,-.68,-.05],mats.black);
    makeBox(driveTrain,[.76,.12,.76],[.85,-.32,-.05],mats.darkOrange);
    const motorLed=new THREE.Mesh(new THREE.SphereGeometry(.075,12,12),mats.orange);
    motorLed.position.set(.85,-.68,.33);driveTrain.add(motorLed);

    // Conveyor rollers turn under the moving product boxes.
    const rollers=[];
    for(let i=0;i<7;i++){
      const roller=new THREE.Mesh(new THREE.CylinderGeometry(.095,.095,.82,12),i%2?mats.grey:mats.darkOrange);
      roller.rotation.z=Math.PI/2;roller.position.set(-1.28+i*.43,-.24,2.12);hero.add(roller);rollers.push(roller);
    }
    // Compact robotic pick-and-place arm with two articulated joints.
    const robotBase=new THREE.Group();robotBase.position.set(-1.65,.02,-.88);hero.add(robotBase);
    const baseCylinder=new THREE.Mesh(new THREE.CylinderGeometry(.34,.4,.22,16),mats.black);baseCylinder.position.y=-.12;robotBase.add(baseCylinder);
    const shoulder=new THREE.Group();shoulder.position.y=.12;robotBase.add(shoulder);
    makeBox(shoulder,[.22,.95,.22],[0,.42,0],mats.orange);
    const elbow=new THREE.Group();elbow.position.set(0,.88,0);shoulder.add(elbow);
    const upperArm=makeBox(elbow,[.18,.78,.2],[.28,.28,0],mats.darkOrange);upperArm.rotation.z=-.62;
    const wrist=new THREE.Group();wrist.position.set(.55,.55,0);elbow.add(wrist);
    makeBox(wrist,[.15,.48,.16],[.08,-.17,0],mats.black);
    makeBox(wrist,[.58,.1,.16],[.28,-.43,0],mats.orange);
    const clawA=makeBox(wrist,[.1,.32,.12],[.55,-.59,.02],mats.darkOrange);
    const clawB=makeBox(wrist,[.1,.32,.12],[.55,-.59,-.15],mats.darkOrange);
    // Fine status lights and a soft floating work indicator.
    const statusLights=[];
    for(let i=0;i<4;i++){
      const light=new THREE.Mesh(new THREE.SphereGeometry(.055,10,10),i===0?mats.orange:mats.paper);
      light.position.set(-.95+i*.18,.78,1.04);hero.add(light);statusLights.push(light);
    }

    // Problem: two separated industrial platforms
    const problem=makeGroup('problem',[0,-.2,0]);
    makeBox(problem,[2.3,.55,2],[ -1.8,-.2,0],mats.grey);
    makeBox(problem,[2.3,.55,2],[ 1.8,-.2,0],mats.black);
    makeBox(problem,[.9,.12,.9],[-1.8,.18,0],mats.orange);
    makeBox(problem,[.9,.12,.9],[1.8,.18,0],mats.darkOrange);
    const question=new THREE.Mesh(new THREE.TorusGeometry(.28,.08,6,12),mats.orange);question.position.set(0,.6,0);problem.add(question);

    // Solution: bridge and animated signal cable
    const solution=makeGroup('solution',[0,0,0]);
    makeBox(solution,[2.1,.45,1.8],[-1.45,-.2,0],mats.grey);
    makeBox(solution,[2.1,.45,1.8],[1.45,-.2,0],mats.black);
    const bridgeCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(-1.5,.5,0),new THREE.Vector3(-.7,1,0),new THREE.Vector3(.7,1,0),new THREE.Vector3(1.5,.5,0)]);
    const bridge=new THREE.Mesh(new THREE.TubeGeometry(bridgeCurve,36,.055,8,false),mats.orange);solution.add(bridge);
    const signal=new THREE.Mesh(new THREE.SphereGeometry(.12,10,10),mats.paper);solution.add(signal);

    const solutionPulse=new THREE.Mesh(new THREE.SphereGeometry(.09,12,12),mats.orange);solution.add(solutionPulse);
    const solutionNodes=[new THREE.Vector3(-1.5,.5,.04),new THREE.Vector3(-.7,1,.04),new THREE.Vector3(.7,1,.04),new THREE.Vector3(1.5,.5,.04)];
    const solutionNodeMeshes=solutionNodes.map((p,i)=>{const node=new THREE.Mesh(new THREE.SphereGeometry(.13,12,12),i%2?mats.paper:mats.orange);node.position.copy(p);solution.add(node);return node;});

    // How it works: five stations
    const how=makeGroup('how',[0,-.1,0]);
    const stationNames=['Listing','Booking','NDA','Production','Payment'];
    stationNames.forEach((name,i)=>{
      const station=new THREE.Group();station.position.set((i-2)*1.45,0,0);how.add(station);
      makeBox(station,[.92,.65,.9],[0,0,0],i===0?mats.orange:mats.grey);
      makeBox(station,[.5,.18,.5],[0,.43,0],mats.black);
    });
    makeBox(how,[7,.16,1.15],[0,-.45,0],mats.black);
    const product=makeBox(how,[.42,.38,.42],[-2.8,-.08,.15],mats.orange);

    const stationLights=[];
    for(let i=0;i<5;i++){
      const light=new THREE.Mesh(new THREE.SphereGeometry(.075,10,10),mats.orange);
      light.position.set((i-2)*1.45,.62,.48);how.add(light);stationLights.push(light);
    }
    const processTrack=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-3,-.32,.65),new THREE.Vector3(3,-.32,.65)]),24,.025,6,false),mats.darkOrange);
    how.add(processTrack);

    // Comparison towers
    const comparison=makeGroup('comparison',[0,-.2,0]);
    const comparisonCoins=[];
    for(let i=0;i<8;i++) comparisonCoins.push(makeCoin(comparison,-1.6,-.15+i*.22,0,mats.grey));
    for(let i=0;i<3;i++) comparisonCoins.push(makeCoin(comparison,1.6,-.15+i*.22,0,mats.orange));
    makeBox(comparison,[.35,.35,.35],[-1.6,1.85,0],mats.grey);
    makeBox(comparison,[.35,.35,.35],[1.6,.75,0],mats.orange);

    // Revenue: three receiving boxes
    const revenue=makeGroup('revenue',[0,0,0]);
    const revenueCoins=[];
    for(let i=0;i<3;i++){
      makeBox(revenue,[1.35,.85,1.15],[(i-1)*1.75,-.2,0],i===1?mats.orange:mats.grey);
      revenueCoins.push(makeCoin(revenue,(i-1)*1.75,.55,0,mats.darkOrange));
    }

    // Impact: gear cluster and SDG 9 cube
    const impact=makeGroup('impact',[0,0,0]);
    const gearGroup=new THREE.Group();gearGroup.position.set(-1.2,.1,0);impact.add(gearGroup);
    for(let i=0;i<10;i++){const tooth=makeBox(gearGroup,[.22,.22,.22],[Math.cos(i*Math.PI/5)*.8,Math.sin(i*Math.PI/5)*.8,0],mats.orange);tooth.rotation.z=i*Math.PI/5;}
    const gearCore=new THREE.Mesh(new THREE.TorusGeometry(.62,.16,8,24),mats.darkOrange);gearGroup.add(gearCore);

    const impactGearB=new THREE.Group();impactGearB.position.set(.25,-.35,.1);impact.add(impactGearB);
    const impactGearRing=new THREE.Mesh(new THREE.TorusGeometry(.38,.11,8,20),mats.grey);impactGearB.add(impactGearRing);
    for(let i=0;i<8;i++)makeBox(impactGearB,[.13,.18,.16],[Math.cos(i*Math.PI/4)*.48,Math.sin(i*Math.PI/4)*.48,0],mats.grey,false);
    const sdg=makeBox(impact,[1.15,1.15,1.15],[1.45,.25,0],mats.orange);
    const nineTextureCanvas=document.createElement('canvas');nineTextureCanvas.width=256;nineTextureCanvas.height=256;
    const ctx=nineTextureCanvas.getContext('2d');ctx.fillStyle='#D97757';ctx.fillRect(0,0,256,256);ctx.fillStyle='#0E0E0E';ctx.font='bold 180px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('9',128,132);
    const nineTexture=new THREE.CanvasTexture(nineTextureCanvas);
    const nineFace=new THREE.Mesh(new THREE.PlaneGeometry(.9,.9),new THREE.MeshBasicMaterial({map:nineTexture}));nineFace.position.set(1.45,.25,.59);impact.add(nineFace);

    // Trust: padlock and shield
    const trust=makeGroup('trust',[0,0,0]);
    makeBox(trust,[1.55,1.2,.4],[0,-.1,0],mats.grey);
    const shacklePivot=new THREE.Group();shacklePivot.position.set(0,.65,0);trust.add(shacklePivot);
    const shackle=new THREE.Mesh(new THREE.TorusGeometry(.48,.12,8,20,Math.PI),mats.orange);shackle.position.y=.08;shacklePivot.add(shackle);
    const keyhole=new THREE.Mesh(new THREE.CircleGeometry(.12,12),mats.black);keyhole.position.set(0,-.12,.22);trust.add(keyhole);
    makeBox(trust,[.48,.75,.08],[1.35,.05,.25],mats.orange);

    // Final CTA: finished product and small coin particles
    const finale=makeGroup('finale',[0,0,0]);
    const finished=makeBox(finale,[1.25,.95,1.25],[0,0,0],mats.orange);
    const particles=[];
    for(let i=0;i<(mobile?8:18);i++){
      const p=new THREE.Mesh(cylinderGeo,mats.darkOrange);p.position.set((Math.random()-.5)*4,Math.random()*2,(Math.random()-.5)*2);finale.add(p);particles.push(p);
    }

    const storyNames=['hero','problem','solution','how','comparison','revenue','impact','trust','finale'];
    let currentScene='hero';
    const setScene = name => {
      if(!name||!groups[name]||currentScene===name)return;
      storyNames.forEach(key => { groups[key].visible = key === name; });
      currentScene=name;
      const activeGroup=groups[name];
      if(!reducedMotion&&window.gsap){
        activeGroup.scale.setScalar(.88);
        window.gsap.to(activeGroup.scale,{x:1,y:1,z:1,duration:.65,ease:'back.out(1.35)',overwrite:true});
        window.gsap.fromTo(activeGroup.rotation,{y:-.22},{y:0,duration:.7,ease:'power2.out',overwrite:true});
      }
      if (sideRail && name === 'hero') chart.visible = false;
      if (sideRail && name === 'how') groups.how.scale.setScalar(.86);
    };
    storyNames.forEach(name=>{groups[name].visible=name==='hero';});
    if (sideRail) {
      setScene('hero');
      const sectionScenes = new Map([
        ['problem','problem'],['solution','solution'],['how','how'],
        ['comparison','comparison'],['revenue','revenue'],['impact','impact'],
        ['faq','trust'],['owners','finale']
      ]);
      const sceneObserver = new IntersectionObserver(entries => {
        const visible = entries.filter(entry => entry.isIntersecting)
          .sort((a,b) => b.intersectionRatio-a.intersectionRatio)[0];
        if (visible) setScene(sectionScenes.get(visible.target.id));
      }, {rootMargin:'-36% 0px -42% 0px',threshold:[0,.15,.35,.6]});
      sectionScenes.forEach((sceneName,id) => {
        const section = document.getElementById(id);
        if (section) sceneObserver.observe(section);
      });
      window.addEventListener('pagehide',()=>sceneObserver.disconnect(),{once:true});
    }
    if(mobile){chart.visible=false;coins.visible=false;particles.splice(8);}

    raycaster=new THREE.Raycaster();
    const interactive=[dialRing,sdg,finished];
    const hoverable=new Set(interactive);
    const originalMaterials=new Map(interactive.map(object=>[object,object.material]));
    const mouseMove=e=>{
      pointer.x=(e.clientX/window.innerWidth)*2-1;
      pointer.y=-(e.clientY/window.innerHeight)*2+1;
      cursorLight.position.set(pointer.x*4,pointer.y*3,3);
    };
    window.addEventListener('pointermove',mouseMove,{passive:true});

    // Assemble the hero from a compact initial pose.
    if(!reducedMotion&&window.gsap){
      const parts=hero.children.filter(child=>child.isMesh||child.isGroup);
      parts.forEach((part,i)=>{part.position.y+=1.5;window.gsap.to(part.position,{y:part.position.y-1.5,duration:.65,delay:i*.045,ease:'bounce.out'});});
    }

    let active=true, hoveredObject=null;
    const visibilityObserver=new IntersectionObserver(entries=>{
      active=entries.some(entry=>entry.isIntersecting)&&!document.hidden;
      if(active&&!raf)raf=requestAnimationFrame(render);
    });
    visibilityObserver.observe(canvas);
    const onVisibility=()=>{active=!document.hidden&&canvas.getBoundingClientRect().bottom>0&&canvas.getBoundingClientRect().top<window.innerHeight;if(active&&!raf)raf=requestAnimationFrame(render);};
    document.addEventListener('visibilitychange',onVisibility);
    const resize=()=>{
      const rect=canvas.getBoundingClientRect();
      const w=Math.max(1,rect.width),h=Math.max(1,rect.height);
      renderer.setSize(w,h,false);
      const aspect=w/h,frustum=sideRail?Math.max(8,8/aspect*.86):8;
      camera.left=-frustum*aspect/2;camera.right=frustum*aspect/2;camera.top=frustum/2;camera.bottom=-frustum/2;camera.updateProjectionMatrix();
    };
    window.addEventListener('resize',resize,{passive:true});
    resizeObserver=new ResizeObserver(resize);resizeObserver.observe(canvas);

    const render=now=>{
      raf=0;if(disposed||!active)return;
      if(!reducedMotion){
        const t=(now-clockStart)/1000;
        if(!mobile)cursorLight.position.set(pointer.x*4,pointer.y*2.5,3);
        dial.rotation.z=t*CONFIG.motion.gear;
        gearA.rotation.z=t*.62;
        gearB.rotation.z=-t*.78;
        robotBase.rotation.y=Math.sin(t*.65)*.18;
        shoulder.rotation.z=Math.sin(t*1.1)*.12;
        elbow.rotation.z=-.18+Math.sin(t*.85)*.2;
        wrist.rotation.z=Math.sin(t*1.25)*.13;
        rollers.forEach((roller,i)=>{roller.rotation.x=Math.PI/2;roller.rotation.y=t*1.5+(i%2)*Math.PI;});
        motorLed.scale.setScalar(.8+.25*(.5+.5*Math.sin(t*5)));
        statusLights.forEach((light,i)=>{light.material=(Math.floor(t*2+i)%4===0)?mats.orange:mats.paper;});
        coins.position.y=-.1+Math.sin(t*CONFIG.motion.float)*.07;
        conveyorBoxes.forEach((box,i)=>{box.position.x+=.012;if(box.position.x>1.25)box.position.x=-1.1;});
        solutionPulse.position.copy(solutionNodes[(Math.floor(t*1.3)%solutionNodes.length)]);
        solutionNodeMeshes.forEach((node,i)=>node.scale.setScalar(.85+.2*(.5+.5*Math.sin(t*3-i))));
        stationLights.forEach((light,i)=>light.scale.setScalar(.8+.35*(.5+.5*Math.sin(t*2.4-i*.7))));
        impactGearB.rotation.z=-t*.55;
        gearGroup.rotation.z=t*.38;
        comparisonCoins.forEach((coin,i)=>{coin.rotation.y=t*.55+i*.12;});
        revenueCoins.forEach((coin,i)=>{coin.rotation.y=t*.8+i*.7;coin.position.y=.55+.09*Math.sin(t*2+i);});
        shacklePivot.rotation.z=Math.sin(t*.8)*.09;
        chartBars.forEach((bar,i)=>{const h=[.7,1.2,1.7][i]*(.72+.28*(.5+.5*Math.sin(t*1.2+i)));bar.scale.y=h/[.7,1.2,1.7][i];bar.position.y=-.3+h/2;});
        led.material=mats.orange;led.scale.setScalar(.85+Math.sin(t*4)*.2);
        particles.forEach((p,i)=>{p.position.y=.5+Math.sin(t*1.4+i)*.55;p.rotation.y=t*.25+i;});
        if(!mobile){hero.rotation.y+=(pointer.x*CONFIG.motion.parallax-hero.rotation.y)*.025;hero.rotation.x+=(-pointer.y*CONFIG.motion.parallax-hero.rotation.x)*.025;}
        raycaster.setFromCamera(pointer,camera);
        const hit=raycaster.intersectObjects(interactive,false)[0];
        const nextHover=hit&&hoverable.has(hit.object)?hit.object:null;
        if(hoveredObject!==nextHover){
          if(hoveredObject)hoveredObject.material=originalMaterials.get(hoveredObject);
          hoveredObject=nextHover;
          if(hoveredObject)hoveredObject.material=mats.orange;
        }
      }
      renderer.render(scene,camera);
      if(!document.hidden&&active)raf=requestAnimationFrame(render);
    };
    document.body.classList.add('ss3d-ready');
    document.addEventListener('click',()=>{
      if(!hoveredObject)return;
      if(!reducedMotion&&window.gsap){window.gsap.fromTo(hero.scale,{x:1,y:1,z:1},{x:1.035,y:1.035,z:1.035,duration:.18,yoyo:true,repeat:1});}
      drawTablet(true);
      window.setTimeout(()=>drawTablet(false),1100);
    });
    if(!reducedMotion)raf=requestAnimationFrame(render);else renderer.render(scene,camera);

    // Release GPU resources if the page is replaced by a client-side navigation.
    window.addEventListener('pagehide',()=>{
      disposed=true;if(raf)cancelAnimationFrame(raf);
      if(scrollTimeline)scrollTimeline.kill();
      if(resizeObserver)resizeObserver.disconnect();
      visibilityObserver.disconnect();renderer.dispose();
      scene.traverse(object=>{if(object.geometry)object.geometry.dispose();if(object.material){const materials=Array.isArray(object.material)?object.material:[object.material];materials.forEach(material=>material.dispose());}});
      window.removeEventListener('pointermove',mouseMove);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',onVisibility);
    },{once:true});
  }catch(error){
    console.error('[ShilpoShare 3D] Scene could not start:', error);
    document.body.classList.remove('ss3d-ready');
    document.body.classList.add('ss3d-fallback');
    canvas.remove();
    const fallback=document.querySelector('.hero .machine-svg');
    if(fallback){
      fallback.classList.add('ss-machine-fallback');
      fallback.style.opacity='1';
      fallback.style.visibility='visible';
      fallback.style.display='block';
      if(sideRail){const main=document.querySelector('main');if(main)main.append(fallback);}
    }
  }
})();
