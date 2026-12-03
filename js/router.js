const routes=[];
export function route(pattern,handler){routes.push({pattern,handler});}
export function navigate(path){location.hash=path.startsWith("#")?path:"#"+path;}
function match(path){for(const r of routes){const keys=[];const regex=new RegExp("^"+r.pattern.replace(/:[^/]+/g,m=>{keys.push(m.slice(1));return "([^/]+)";})+"$");const found=path.match(regex);if(found)return {handler:r.handler,params:Object.fromEntries(keys.map((k,i)=>[k,decodeURIComponent(found[i+1])]))};}return null;}
export async function startRouter(){
  let navigationId=0;
  const run=async()=>{
    const current=++navigationId;
    const path=(location.hash.slice(1)||"/").split("?")[0];
    const found=match(path);
    const outlet=document.querySelector("#appView");
    if(!outlet)return;
    if(!found){location.hash="#/";return;}
    outlet.replaceChildren();
    try{
      await found.handler(outlet,found.params);
    }catch(error){
      console.error("[ShilpoShare router]",error);
      const section=document.createElement("section");
      section.className="empty-state app-startup-error";
      const heading=document.createElement("h1");
      heading.textContent="This demo page could not load";
      const detail=document.createElement("p");
      detail.textContent=error?.message||"An unexpected error occurred while opening this page.";
      const retry=document.createElement("button");
      retry.type="button";
      retry.className="btn btn-primary";
      retry.textContent="Try again";
      retry.addEventListener("click",()=>run());
      section.append(heading,detail,retry);
      if(current===navigationId)outlet.replaceChildren(section);
    }
    if(current!==navigationId)return;
    document.querySelectorAll("[data-route]").forEach(a=>a.classList.toggle("active",a.getAttribute("href")==="#"+path));
    window.scrollTo(0,0);
  };
  window.addEventListener("hashchange",run);
  await run();
}
