/* ShilpoShare 3D story controller */
const STORY=[["hero-machine","top"],["problem-split","problem"],["connected-cable","solution"],["conveyor-stations","how"],["coin-towers","comparison"],["revenue-streams","revenue"],["sdg-gears","impact"],["lock-shield","faq"],["final-product","owners"]];
(async()=>{
 const canvas=document.getElementById("ss3d-canvas");if(!canvas)return;
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches,mobile=matchMedia("(max-width:767px)").matches;
 let scene=null,disposed=false,hintTimer=0,dragged=false;
 const stage=document.createElement("div");stage.id="ss3d-stage";stage.setAttribute("role","img");stage.setAttribute("aria-label","Animated illustration of shared factory equipment");
 const hint=document.createElement("span");hint.className="ss3d-hint";hint.setAttribute("aria-hidden","true");hint.textContent="↔";
 stage.append(canvas,hint);document.body.append(stage);
 const hideHint=()=>{hint.classList.add("is-hidden");clearTimeout(hintTimer);};
 const onDrag=()=>{if(!dragged){dragged=true;hideHint();}};
 canvas.addEventListener("pointerdown",onDrag,{passive:true});if(mobile)hideHint();else hintTimer=setTimeout(hideHint,4000);
 const showFallback=()=>{document.body.classList.remove("ss3d-ready");document.body.classList.add("ss3d-fallback");canvas.remove();const svg=document.querySelector(".visual .machine-svg");if(svg){svg.classList.add("ss-machine-fallback");svg.style.opacity="1";svg.style.visibility="visible";svg.style.display="block";stage.append(svg);}stage.classList.add("is-fallback");hint.remove();};
 const load=async(cancelled)=>{const lib=await import("./scene-lib.js?v=5");if(cancelled())throw new Error("3D load attempt cancelled");return lib.mountScene(canvas,"hero-machine",{mobile});};
 const loadWithTimeout=async()=>{let cancelled=false,timer=0;try{return await Promise.race([load(()=>cancelled),new Promise((_,reject)=>{timer=setTimeout(()=>{cancelled=true;reject(new Error("3D boot timeout"));},6000);})]);}finally{clearTimeout(timer);}};
 try{
  let loaded=false;for(let attempt=0;attempt<2&&!loaded;attempt++){try{scene=await loadWithTimeout();loaded=true;}catch(error){if(attempt===1)throw error;await new Promise(r=>setTimeout(r,250));}}
  if(disposed){scene?.dispose();return;}document.body.classList.add("ss3d-ready");
  if(reduced){const play=document.createElement("button");play.type="button";play.className="ss3d-play";play.textContent="▶";play.setAttribute("aria-label","Play 3D animation");stage.append(play);play.addEventListener("click",()=>{scene.play();play.remove();});}
  const gsap=window.gsap,ScrollTrigger=window.ScrollTrigger;
  if(gsap&&ScrollTrigger){gsap.registerPlugin(ScrollTrigger);STORY.forEach(([preset,id])=>{const trigger=document.getElementById(id);if(!trigger)return;const transition=()=>{scene.setPreset(preset);gsap.fromTo(stage,{scale:.94,opacity:.78},{scale:1,opacity:1,duration:.7,ease:"power2.inOut",overwrite:true});};const progress={value:0};gsap.to(progress,{value:1,duration:1,ease:"power2.inOut",scrollTrigger:{trigger,start:"top 68%",end:"bottom 32%",scrub:1,onEnter:transition,onEnterBack:transition,onUpdate:self=>scene.setProgress(self.progress)}});});}
  else{const observer=new IntersectionObserver(entries=>{const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];if(visible){const item=STORY.find(x=>x[1]===visible.target.id);if(item)scene.setPreset(item[0]);}},{rootMargin:"-35% 0px -40% 0px",threshold:[.05,.25,.5]});STORY.forEach(([,id])=>{const node=document.getElementById(id);if(node)observer.observe(node);});window.addEventListener("pagehide",()=>observer.disconnect(),{once:true});}
  window.addEventListener("pagehide",()=>{disposed=true;clearTimeout(hintTimer);canvas.removeEventListener("pointerdown",onDrag);scene?.dispose();},{once:true});
 }catch(error){console.error("[ShilpoShare 3D] local engine failed:",error);showFallback();}
})();