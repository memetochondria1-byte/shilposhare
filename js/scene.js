/* Keep one static hero machine. No section observer or scroll-driven model switching. */
(async()=>{
  const canvas=document.getElementById("ss3d-canvas");
  if(!canvas)return;
  const mobile=matchMedia("(max-width:767px)").matches;
  const stage=document.createElement("div");
  stage.id="ss3d-stage";
  const label=document.createElement("div");
  label.className="ss3d-label";
  const title=document.createElement("strong");
  const sub=document.createElement("span");
  label.append(title,sub);
  stage.append(canvas,label);

  const hero=document.querySelector(".hero");
  const visual=document.querySelector(".hero .visual");
  const svg=document.querySelector(".visual .machine-svg");
  (mobile&&hero?hero:document.body).append(stage);

  let scene,timer,disposed=false;
  const setLabel=()=>{
    const english=document.documentElement.lang==="en";
    title.textContent=english?"CNC production machine":"CNC উৎপাদন মেশিন";
    sub.textContent=english?"ShilpoShare shared production":"শিল্পশেয়ার শেয়ার্ড উৎপাদন";
  };
  function fallback(){
    document.body.classList.remove("ss3d-ready");
    document.body.classList.add("ss3d-fallback");
    stage.remove();
    if(svg){
      svg.style.opacity="1";
      svg.style.visibility="visible";
      svg.style.display="block";
    }
  }
  const langChange=setLabel;
  document.addEventListener("ss:language",langChange);

  try{
    const idle=new Promise(resolve=>{
      const start=()=>resolve();
      if("requestIdleCallback"in window)requestIdleCallback(start,{timeout:1200});
      else setTimeout(start,220);
    });
    scene=await Promise.race([
      idle.then(()=>import("./scene-lib.js?v=8"))
        .then(module=>module.mountScene(canvas,"hero-machine",{mobile,onSlow:fallback})),
      new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(Error("3D boot timeout")),6000);
      })
    ]);
    clearTimeout(timer);
    if(disposed){scene.dispose();return;}
    document.body.classList.add("ss3d-ready");
    setLabel();
    window.addEventListener("pagehide",()=>{
      disposed=true;
      clearTimeout(timer);
      document.removeEventListener("ss:language",langChange);
      scene?.dispose();
    },{once:true});
  }catch(error){
    clearTimeout(timer);
    console.error("[ShilpoShare 3D]",error);
    fallback();
  }
})();
