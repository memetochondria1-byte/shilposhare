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
  let renderer, scene, camera, raf = 0, disposed = false;
  let resizeObserver, scrollTimeline, raycaster, pointer = { x: 0, y: 0 };
  const groups = {};
  const clockStart = performance.now();

  try {
    const THREE = await import('three');
    if (disposed) return;

    scene = new THREE.Scene();
    camera = new THREE.OrthographicCamera(-8, 8, 8, -8, 0.1, 100);
    camera.position.set(CONFIG.camera.x, CONFIG.camera.y, CONFIG.camera.z);
    camera.zoom = CONFIG.camera.zoom / 100;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();

    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !mobile, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? CONFIG.mobile.maxPixelRatio : 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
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
    const hero = makeGroup('hero', [2.5, 0, 0]);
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

    // Comparison towers
    const comparison=makeGroup('comparison',[0,-.2,0]);
    for(let i=0;i<8;i++) makeCoin(comparison,-1.6,-.15+i*.22,0,mats.grey);
    for(let i=0;i<3;i++) makeCoin(comparison,1.6,-.15+i*.22,0,mats.orange);
    makeBox(comparison,[.35,.35,.35],[-1.6,1.85,0],mats.grey);
    makeBox(comparison,[.35,.35,.35],[1.6,.75,0],mats.orange);

    // Revenue: three receiving boxes
    const revenue=makeGroup('revenue',[0,0,0]);
    for(let i=0;i<3;i++){
      makeBox(revenue,[1.35,.85,1.15],[(i-1)*1.75,-.2,0],i===1?mats.orange:mats.grey);
      makeCoin(revenue,(i-1)*1.75,.55,0,mats.darkOrange);
    }

    // Impact: gear cluster and SDG 9 cube
    const impact=makeGroup('impact',[0,0,0]);
    const gearGroup=new THREE.Group();gearGroup.position.set(-1.2,.1,0);impact.add(gearGroup);
    for(let i=0;i<10;i++){const tooth=makeBox(gearGroup,[.22,.22,.22],[Math.cos(i*Math.PI/5)*.8,Math.sin(i*Math.PI/5)*.8,0],mats.orange);tooth.rotation.z=i*Math.PI/5;}
    const gearCore=new THREE.Mesh(new THREE.TorusGeometry(.62,.16,8,24),mats.darkOrange);gearGroup.add(gearCore);
    const sdg=makeBox(impact,[1.15,1.15,1.15],[1.45,.25,0],mats.orange);
    const nineTextureCanvas=document.createElement('canvas');nineTextureCanvas.width=256;nineTextureCanvas.height=256;
    const ctx=nineTextureCanvas.getContext('2d');ctx.fillStyle='#D97757';ctx.fillRect(0,0,256,256);ctx.fillStyle='#0E0E0E';ctx.font='bold 180px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('9',128,132);
    const nineTexture=new THREE.CanvasTexture(nineTextureCanvas);
    const nineFace=new THREE.Mesh(new THREE.PlaneGeometry(.9,.9),new THREE.MeshBasicMaterial({map:nineTexture}));nineFace.position.set(1.45,.25,.59);impact.add(nineFace);

    // Trust: padlock and shield
    const trust=makeGroup('trust',[0,0,0]);
    makeBox(trust,[1.55,1.2,.4],[0,-.1,0],mats.grey);
    const shackle=new THREE.Mesh(new THREE.TorusGeometry(.48,.12,8,20,Math.PI),mats.orange);shackle.position.y=.65;trust.add(shackle);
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
    storyNames.forEach(name=>{groups[name].visible=name==='hero';});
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

    await new Promise(resolve=>{const deadline=Date.now()+2200;const check=()=>{if((window.gsap&&window.ScrollTrigger)||Date.now()>deadline)resolve();else setTimeout(check,40);};check();});
    const gsap=window.gsap,ScrollTrigger=window.ScrollTrigger;
    if(!reducedMotion&&gsap&&ScrollTrigger){
      gsap.registerPlugin(ScrollTrigger);
      const ids=['top','problem','solution','how','comparison','revenue','impact','faq'];
      const targets=ids.map(id=>document.getElementById(id)).filter(Boolean);
      scrollTimeline=gsap.timeline({scrollTrigger:{trigger:document.querySelector('main'),start:'top top',end:'bottom bottom',scrub:CONFIG.motion.scrollScrub}});
      const poses=[
        {name:'hero',x:2.3,y:0,z:0,zoom:7.6},
        {name:'problem',x:0,y:0,z:0,zoom:6.5},
        {name:'solution',x:0,y:0,z:0,zoom:6.7},
        {name:'how',x:0,y:0,z:0,zoom:5.6},
        {name:'comparison',x:0,y:0,z:0,zoom:6.3},
        {name:'revenue',x:0,y:0,z:0,zoom:6.7},
        {name:'impact',x:0,y:0,z:0,zoom:6.7},
        {name:'trust',x:0,y:0,z:0,zoom:6.7},
        {name:'finale',x:0,y:0,z:0,zoom:7}
      ];
      poses.forEach((pose,i)=>{
        const next=poses[i+1];
        if(i===0)scrollTimeline.set(groups[pose.name],{visible:true});
        if(next){
          scrollTimeline.set(groups[pose.name],{visible:false},i+.96);
          scrollTimeline.set(groups[next.name],{visible:true},i+1);
          scrollTimeline.fromTo(groups[next.name].scale,{x:.88,y:.88,z:.88},{x:1,y:1,z:1,duration:.28},i+1);
          scrollTimeline.to(camera,{zoom:pose.zoom/10,duration:1,onUpdate:()=>camera.updateProjectionMatrix()},i);
        }
      });
      scrollTimeline.to(hero.rotation,{y:Math.PI*.12,duration:1},0);
      scrollTimeline.to(question.rotation,{z:Math.PI*2,duration:1},1);
      scrollTimeline.to(signal.position,{x:1.4,duration:1,ease:'none'},2);
      scrollTimeline.to(product.position,{x:2.8,duration:4,ease:'none'},3);
      scrollTimeline.to(comparison.scale,{y:1.15,duration:1},4);
      scrollTimeline.to(gearGroup.rotation,{z:Math.PI*2,duration:1},6);
    } else {
      groups.hero.visible=true;
    }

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
      const w=window.innerWidth,h=window.innerHeight;
      renderer.setSize(w,h,false);
      const aspect=w/h,frustum=8;
      camera.left=-frustum*aspect/2;camera.right=frustum*aspect/2;camera.top=frustum/2;camera.bottom=-frustum/2;camera.updateProjectionMatrix();
    };
    window.addEventListener('resize',resize,{passive:true});
    resizeObserver=new ResizeObserver(resize);resizeObserver.observe(document.documentElement);

    const render=now=>{
      raf=0;if(disposed||!active)return;
      if(!reducedMotion){
        const t=(now-clockStart)/1000;
        if(!mobile)cursorLight.position.set(pointer.x*4,pointer.y*2.5,3);
        dial.rotation.z=t*CONFIG.motion.gear;
        coins.position.y=-.1+Math.sin(t*CONFIG.motion.float)*.07;
        conveyorBoxes.forEach((box,i)=>{box.position.x+=.012;if(box.position.x>1.25)box.position.x=-1.1;});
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
    document.body.classList.add('ss3d-fallback');
    canvas.remove();
    // Keep the existing SVG illustration visible when WebGL is unavailable.
  }
})();
