/* Reveal the new factory visual only after its SVG asset has loaded; retain the original hero SVG as fallback. */
document.querySelectorAll(".visual .ss-modular-factory img").forEach((img)=>{
  const host=img.closest(".visual");
  if(!host)return;
  const activate=()=>host.classList.add("has-modular-factory");
  if(img.complete&&img.naturalWidth>0)activate();
  else img.addEventListener("load",activate,{once:true});
});