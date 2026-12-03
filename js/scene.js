/* ShilpoShare scroll-linked 3D machine story. */
const STORY=[
 ["factory-mini","top"],
 ["hero-machine","problem"],
 ["problem-split","solution"],
 ["connected-cable","how"],
 ["robot-arm","comparison"],
 ["owner-earnings","revenue"],
 ["laser-cutter","impact"],
 ["lock-shield","faq"],
 ["coin-towers","owners"]
];
const LABELS={
 "factory-mini":["মিনি কারখানা","Mini factory","উৎপাদনের একাধিক ধাপ · এক জায়গায়","Multiple production stages · one place"],
 "hero-machine":["CNC মিলিং মেশিন","CNC milling machine","নির্ভুল কাটিং ও উৎপাদন","Precision cutting and production"],
 "problem-split":["ইন্ডাস্ট্রিয়াল সেলাই মেশিন","Industrial sewing machine","ফ্যাব্রিক ফিড · সেলাই","Fabric feed · stitching"],
 "connected-cable":["ইন্ডাস্ট্রিয়াল 3D প্রিন্টার","Industrial 3D printer","প্রোটোটাইপ · কাস্টম প্রোডাকশন","Prototypes · custom production"],
 "robot-arm":["রোবোটিক আর্ম","Robotic arm","অটোমেটেড প্যাকেজিং","Automated packaging"],
 "owner-earnings":["মালিকের আয়","Owner earnings","মেশিন ব্যবহার · আয়ের সুযোগ","Machine usage · earning opportunity"],
 "laser-cutter":["লেজার কাটার","Laser cutter","ডিজাইন কাটিং · নির্ভুল কাজ","Design cutting · precision work"],
 "lock-shield":["কোয়ালিটি ইন্সপেকশন","Quality inspection","পণ্যের মান যাচাই","Product quality checks"],
 "coin-towers":["হাইড্রোলিক প্রেস","Hydraulic press","ইন্ডাস্ট্রিয়াল প্রেসিং","Industrial pressing"]
};
(async()=>{
 const canvas=document.getElementById("ss3d-canvas");if(!canvas)return;
 const mobile=matchMedia("(max-width:767px)").matches,stage=document.createElement("div");stage.id="ss3d-stage";
 const label=document.createElement("div");label.className="ss3d-label";
 const title=document.createElement("strong"),sub=document.createElement("span");label.append(title,sub);stage.append(canvas,label);
 const hero=document.querySelector(".hero"),svg=document.querySelector(".visual .machine-svg");(mobile&&hero?hero:document.body).append(stage);
 let scene,observer,timer,disposed=false;
 function setLabel(name){const p=LABELS[name]||LABELS["factory-mini"],en=document.documentElement.lang==="en";title.textContent=p[en?1:0];sub.textContent=(p[en?3:2]||"")+(en?" · Rate varies":" · ভাড়া আলোচনা সাপেক্ষ");}
 function fallback(){document.body.classList.remove("ss3d-ready");document.body.classList.add("ss3d-fallback");stage.remove();if(svg){svg.style.opacity="1";svg.style.visibility="visible";svg.style.display="block";}}
 const langChange=()=>setLabel(scene?.currentPreset||"factory-mini");document.addEventListener("ss:language",langChange);
 try{
  const idle=new Promise(resolve=>{const start=()=>resolve();if("requestIdleCallback"in window)requestIdleCallback(start,{timeout:1200});else setTimeout(start,220);});
  scene=await Promise.race([idle.then(()=>import("./scene-lib.js?v=9")).then(m=>m.mountScene(canvas,"factory-mini",{mobile,onSlow:fallback})),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("3D boot timeout")),6000);})]);
  clearTimeout(timer);if(disposed){scene.dispose();return;}document.body.classList.add("ss3d-ready");setLabel("factory-mini");
  observer=new IntersectionObserver(entries=>{
   const hit=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];if(!hit)return;
   const item=STORY.find(x=>x[1]===hit.target.id);if(item){scene.setPreset(item[0]);setLabel(item[0]);}
  },{rootMargin:"-34% 0px -40% 0px",threshold:[.08,.2,.4,.65]});
  STORY.forEach(([,id])=>{const el=document.getElementById(id);if(el)observer.observe(el);});
  window.addEventListener("pagehide",()=>{disposed=true;clearTimeout(timer);observer?.disconnect();document.removeEventListener("ss:language",langChange);scene?.dispose();},{once:true});
 }catch(e){clearTimeout(timer);console.error("[ShilpoShare 3D]",e);fallback();}
})();
