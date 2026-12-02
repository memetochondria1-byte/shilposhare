/* ShilpoShare landing 3D story — local Three.js + local GSAP/ScrollTrigger */
const STORY=[
 ["hero-machine","top"],["problem-split","problem"],["connected-cable","solution"],
 ["conveyor-stations","how"],["coin-towers","comparison"],["revenue-streams","revenue"],
 ["sdg-gears","impact"],["lock-shield","faq"],["final-product","owners"]
];
(async()=>{
 const canvas=document.getElementById("ss3d-canvas");if(!canvas)return;
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const mobile=matchMedia("(max-width:767px)").matches;
 let scene=null,disposed=false;
 const stage=document.createElement("div");stage.id="ss3d-stage";stage.setAttribute("aria-label","Interactive ShilpoShare 3D story");
 const hint=document.createElement("div");hint.className="ss3d-hint";hint.textContent="↔ ঘুরিয়ে দেখুন · Drag to rotate";
 const tooltip=document.createElement("div");tooltip.className="ss3d-stage-label";tooltip.textContent="SHARED FACTORY NETWORK";
 stage.append(canvas,tooltip,hint);document.body.append(stage);
 const showFallback=()=>{
  document.body.classList.remove("ss3d-ready");document.body.classList.add("ss3d-fallback");
  canvas.remove();const svg=document.querySelector(".visual .machine-svg");
  if(svg){svg.classList.add("ss-machine-fallback");svg.style.opacity="1";svg.style.visibility="visible";svg.style.display="block";if(stage)stage.append(svg);}
  if(stage){stage.classList.add("is-fallback");}
 };
 const load=async(cancelled)=>{const lib=await import("./scene-lib.js?v=2");if(cancelled())throw new Error("3D load attempt cancelled");return lib.mountScene(canvas,"hero-machine",{mobile});};
 const loadWithTimeout=async()=>{
  let cancelled=false,timer=0;
  try{return await Promise.race([load(()=>cancelled),new Promise((_,reject)=>{timer=setTimeout(()=>{cancelled=true;reject(new Error("3D boot timeout"));},6000);})]);}
  finally{clearTimeout(timer);}
 };
 try{
  let loaded=false;
  for(let attempt=0;attempt<2&&!loaded;attempt++){
   try{scene=await loadWithTimeout();loaded=true;}
   catch(error){if(attempt===1)throw error;await new Promise(r=>setTimeout(r,250));}
  }
  if(disposed){scene?.dispose();return;}
  document.body.classList.add("ss3d-ready");
  if(reduced){
   const play=document.createElement("button");play.type="button";play.className="ss3d-play";play.textContent="▶ Play 3D";stage.append(play);
   play.addEventListener("click",()=>{scene.play();play.remove();});
  }
  const gsap=window.gsap,ScrollTrigger=window.ScrollTrigger;
  if(gsap&&ScrollTrigger){
   gsap.registerPlugin(ScrollTrigger);
   STORY.forEach(([preset,id],index)=>{
    const trigger=document.getElementById(id);if(!trigger)return;
    const transition=()=>{scene.setPreset(preset);tooltip.textContent=preset.replaceAll("-"," ").toUpperCase();gsap.fromTo(stage,{scale:.94,opacity:.78},{scale:1,opacity:1,duration:.7,ease:"power2.inOut",overwrite:true});};
   const progress={value:0};
   gsap.to(progress,{value:1,duration:1,ease:"power2.inOut",scrollTrigger:{
    trigger,start:"top 68%",end:"bottom 32%",scrub:1,
    onEnter:transition,onEnterBack:transition,
    onUpdate:self=>scene.setProgress(self.progress)
   }});
   });
  }else{
   const observer=new IntersectionObserver(entries=>{
    const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];
    if(visible){const item=STORY.find(x=>x[1]===visible.target.id);if(item)scene.setPreset(item[0]);}
   },{rootMargin:"-35% 0px -40% 0px",threshold:[.05,.25,.5]});
   STORY.forEach(([,id])=>{const node=document.getElementById(id);if(node)observer.observe(node);});
   window.addEventListener("pagehide",()=>observer.disconnect(),{once:true});
  }
  window.addEventListener("pagehide",()=>{disposed=true;scene?.dispose();},{once:true});
 }catch(error){
  console.error("[ShilpoShare 3D] local engine failed:",error);
  showFallback();
 }
})();
