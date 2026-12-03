const routes=[];
export function route(pattern,handler){routes.push({pattern,handler});}
export function navigate(path){location.hash=path.startsWith("#")?path:"#"+path;}
function match(path){for(const r of routes){const keys=[];const regex=new RegExp("^"+r.pattern.replace(/:[^/]+/g,m=>{keys.push(m.slice(1));return "([^/]+)";})+"$");const found=path.match(regex);if(found)return {handler:r.handler,params:Object.fromEntries(keys.map((k,i)=>[k,decodeURIComponent(found[i+1])]))};}return null;}
export function startRouter(){const run=()=>{const path=(location.hash.slice(1)||"/").split("?")[0];const found=match(path);const outlet=document.querySelector("#appView");if(!found){location.hash="#/";return;}outlet.replaceChildren();found.handler(outlet,found.params);document.querySelectorAll("[data-route]").forEach(a=>a.classList.toggle("active",a.getAttribute("href")==="#"+path));window.scrollTo(0,0);};window.addEventListener("hashchange",run);run();}
