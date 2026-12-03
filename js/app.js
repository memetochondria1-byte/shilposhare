import "./theme.js";
import * as api from "./data/api.js";
import {initI18n,t,setLanguage,language} from "./i18n.js";
import {route,startRouter,navigate} from "./router.js";
import {renderLogin,renderSignup,renderNavbar,requireUser} from "./auth-ui.js";
import {el,button,toast,factoryImg} from "./ui.js";
import {mountLayout} from "./layout.js";
const appScenes=new Set();let appRouteGeneration=0;
function disposeAppScenes(){appRouteGeneration++;for(const scene of appScenes){try{scene.dispose();}catch{}}appScenes.clear();}
function addAppScene(root,preset="hero-machine",className="app-scene"){
 const wrap=el("div",{class:className});wrap.setAttribute("role","img");wrap.setAttribute("aria-label","Animated illustration of shared factory equipment");const canvas=document.createElement("canvas");canvas.setAttribute("aria-hidden","true");canvas.className="app-scene-canvas";wrap.append(canvas);root.append(wrap);
 const generation=appRouteGeneration;let cancelled=false,timeout=0;
 const load=import("./scene-lib.js?v=8").then(({mountScene})=>{if(cancelled||generation!==appRouteGeneration)return;const instance=mountScene(canvas,preset);if(cancelled||generation!==appRouteGeneration){instance.dispose();return;}appScenes.add(instance);if(matchMedia("(prefers-reduced-motion: reduce)").matches){const play=document.createElement("button");play.type="button";play.className="ss3d-play";play.textContent="▶";play.setAttribute("aria-label","Play 3D animation");play.addEventListener("click",()=>{instance.play();play.remove();});wrap.append(play);}});
 Promise.race([load,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error("3D startup timeout")),6000);})]).catch(error=>{cancelled=true;if(generation!==appRouteGeneration)return;console.warn("[ShilpoShare app 3D]",error);const img=document.createElement("img");img.src="assets/factories/sewing-line.svg";img.alt="Isometric factory machine";wrap.replaceChildren(img);}).finally(()=>clearTimeout(timeout));
 return wrap;
}

async function loadFactoryCards(){
 const rows=await api.factories.list({status:"approved"});
 return Promise.all(rows.map(async row=>await api.factories.get(row.id)||row));
}
function factoryCard(factory){
 const bn=language()==="bn";
 const firstMachine=factory.machines?.[0];
 const image=factory.coverPhoto||factory.photos?.[0]||firstMachine?.image||"assets/factories/sewing-line.svg";
 const photo=factoryImg(image,{bn:factory.name,en:factory.name},{type:firstMachine?.type||factory.area});
 const details=el("div",{class:"factory-card-details"},[
  el("div",{class:"factory-card-top"},[
   el("span",{class:"factory-card-area",text:bn?(factory.areaBn||factory.area||"বাংলাদেশ"):(factory.area||"Bangladesh")}),
   el("span",{class:"factory-card-rating",text:"★ "+Number(factory.rating||4.8).toFixed(1)})
  ]),
  el("h3",{text:factory.name}),
  el("p",{text:factory.descriptionBn&&bn?factory.descriptionBn:(factory.description||(bn?"উদ্যোক্তাদের জন্য উৎপাদনের জায়গা।":"Shared production space for growing brands."))}),
  el("div",{class:"factory-card-bottom"},[
   el("span",{text:(factory.machines?.length||0)+" "+(bn?"টি মেশিন":"machines")}),
   el("a",{href:"#/factory/"+encodeURIComponent(factory.id),text:bn?"বিস্তারিত দেখুন ↗":"View details ↗"})
  ])
 ]);
 return el("article",{class:"factory-card"},[photo,details]);
}
function factorySection(factories,{compact=false}={}){
 const section=el("section",{class:"factory-showcase"},[
  el("div",{class:"factory-showcase-heading"},[
   el("div",{},[
    el("span",{class:"eyebrow",text:language()==="bn"?"ShilpoShare কারখানা নেটওয়ার্ক":"ShilpoShare Factory Network"}),
    el("h2",{text:language()==="bn"?"কারখানা ও মেশিন দেখুন":"Explore factories & machines"}),
    el("p",{text:language()==="bn"?"বাস্তব উৎপাদন সক্ষমতার জন্য তৈরি ডেমো কারখানাগুলো দেখুন।":"Browse demo production spaces with machines ready for your next product."})
   ]),
   el("a",{class:"factory-view-all",href:"#/factories",text:language()==="bn"?"সব কারখানা দেখুন ↗":"View all factories ↗"})
  ]),
  el("div",{class:"factory-card-grid"+(compact?" compact":"")},factories.map(factoryCard))
 ]);
 return section;
}
async function home(root){
 const [factories,stats]=await Promise.all([loadFactoryCards(),api.admin.stats()]);
 const hero=el("section",{class:"hero-panel"},[
  el("div",{class:"eyebrow",text:language()==="bn"?"ShilpoShare · ডেমো":"ShilpoShare · Demo"}),
  el("h1",{text:language()==="bn"?"কারখানা নেই? সমস্যা নেই।":"No factory? No problem."}),
  el("p",{text:language()==="bn"?"অব্যবহৃত মেশিন ও কর্মক্ষেত্র ভাড়া নিয়ে নিজের ব্র্যান্ডের পণ্য তৈরি করুন।":"Rent idle machines and workspace to manufacture products for your own brand."}),
  el("div",{class:"hero-actions"},[
   el("a",{href:"#/factories",class:"btn btn-primary",text:language()==="bn"?"কারখানা খুঁজুন":"Explore factories"}),
   el("a",{href:"#/signup",class:"btn btn-outline",text:language()==="bn"?"ফ্রি অ্যাকাউন্ট খুলুন":"Create free account"})
  ])
 ]);
 const heading=el("div",{class:"page-heading"},[el("span",{class:"eyebrow",text:language()==="bn"?"লাইভ ডেমো ডেটা":"LIVE DEMO DATA"}),el("h2",{text:language()==="bn"?"ডেমো নেটওয়ার্ক":"Demo network"}),el("p",{text:language()==="bn"?"এই browser-এর IndexedDB থেকে live demo data দেখানো হচ্ছে।":"Live demo data stored in this browser's IndexedDB."})]);
 const grid=el("div",{class:"dashboard-grid"},[
  stat(language()==="bn"?"কারখানা":"Factories",factories.length),stat(language()==="bn"?"ব্যবহারকারী":"Users",stats.users),stat(language()==="bn"?"বুকিং":"Bookings",stats.bookings)
 ]);
 const quick=el("div",{class:"inline-links"},[el("a",{href:"#/login",text:language()==="bn"?"ডেমো লগইন":"Demo login"}),el("a",{href:"#/signup",text:language()==="bn"?"অ্যাকাউন্ট খুলুন":"Create account"}),el("a",{href:"#/factories",text:language()==="bn"?"কারখানার তালিকা":"Factory directory"})]);
 root.append(hero,heading,grid);addAppScene(root,"hero-machine","app-scene app-home-scene");
 root.append(factorySection(factories.slice(0,3),{compact:true}),quick);
}
function stat(label,value){return el("div",{class:"stat-card"},[el("strong",{text:String(value)}),el("span",{text:label})]);}
function simplePage(title,description){return root=>root.append(el("div",{class:"page-heading"},[el("span",{class:"eyebrow",text:"SHILPOSHARE"}),el("h1",{text:title}),el("p",{text:description})]),el("div",{class:"content-card"},[el("p",{text:language()==="bn"?"এই পেজটি পরবর্তী ধাপে চালু হবে। ডেমো ডেটা ও লগইন ব্যবস্থা প্রস্তুত।":"This page is coming in a future release. Demo data and sign-in are ready."}),el("a",{href:"#/",text:language()==="bn"?"← হোম":"← Home"})]));}
route("/",home);
route("/login",root=>{addAppScene(root,"hero-machine","app-scene auth-scene");renderLogin(root);});
route("/signup",root=>{addAppScene(root,"hero-machine","app-scene auth-scene");renderSignup(root);});
route("/factories",async root=>{
 const factories=await loadFactoryCards();
 root.append(el("div",{class:"page-heading"},[
  el("span",{class:"eyebrow",text:"SHARED PRODUCTION NETWORK"}),
  el("h1",{text:language()==="bn"?"কারখানা খুঁজুন":"Find a factory"}),
  el("p",{text:language()==="bn"?"আপনার পণ্যের জন্য উপযুক্ত মেশিন ও উৎপাদন স্পেস বেছে নিন।":"Find production spaces and machines for your next product."})
 ]));
 addAppScene(root,factories.length?"factory-mini":"empty-state-box","app-scene factory-scene-strip");
 if(factories.length)root.append(factorySection(factories));
 else root.append(el("div",{class:"content-card"},el("p",{text:language()==="bn"?"এখনো কোনো অনুমোদিত কারখানা নেই।":"No approved factories yet."})));
});
route("/factory/:id",async(root,p)=>{
 const factory=await api.factories.get(p.id);
 if(!factory){root.append(el("h1",{text:language()==="bn"?"কারখানা পাওয়া যায়নি":"Factory not found"}));return;}
 root.append(el("div",{class:"page-heading"},[
  el("span",{class:"eyebrow",text:factory.area||"SHILPOSHARE"}),
  el("h1",{text:factory.name}),
  el("p",{text:factory.descriptionBn&&language()==="bn"?factory.descriptionBn:factory.description||""})
 ]));
 root.append(factoryImg(factory.coverPhoto||factory.photos?.[0]||factory.machines?.[0]?.image,factory.name,{type:factory.machines?.[0]?.type,eager:true}));
 addAppScene(root,"factory-mini","app-scene factory-detail-scene");
 if(factory.machines?.length)root.append(el("div",{class:"factory-card-grid"},factory.machines.map(m=>el("article",{class:"factory-card machine-card"},[
  factoryImg(m.image||"assets/factories/industrial-sewing.svg",m.type,{type:m.type}),
  el("div",{class:"factory-card-details"},[
   el("h3",{text:language()==="bn"?(m.typeBn||m.type):m.type}),
   el("p",{text:language()==="bn"?(m.specsBn||"নিয়মিত রক্ষণাবেক্ষণ করা মেশিন"):(m.specs||"Well-maintained production equipment")}),
   el("strong",{class:"machine-rate",text:"৳"+m.hourlyRate+" / "+(language()==="bn"?"ঘণ্টা":"hour")})
  ])
 ]))));
 root.append(el("a",{class:"btn btn-outline",href:"#/factories",text:language()==="bn"?"← সব কারখানা":"← All factories"}));
});
route("/post-factory",async root=>{const user=await requireUser();if(!user)return;root.append(el("h1",{text:language()==="bn"?"কারখানা তালিকাভুক্ত করুন":"List your factory"}),el("p",{text:language()==="bn"?"কারখানা তালিকাভুক্তির সুবিধা পরবর্তী ধাপে আসছে।":"Factory listing will be available in a future release."}));});
route("/dashboard",async root=>{const user=await requireUser();if(!user)return;const stats=await api.admin.stats();root.append(el("div",{class:"page-heading"},[el("span",{class:"eyebrow",text:language()==="bn"?(user.role==="owner"?"কারখানার মালিক":user.role==="buyer"?"উদ্যোক্তা":"অ্যাডমিন"):user.role.toUpperCase()}),el("h1",{text:(language()==="bn"?"স্বাগতম, ":"Welcome, ")+user.name}),el("p",{text:language()==="bn"?"আপনার ShilpoShare ডেমো ড্যাশবোর্ড।":"Your ShilpoShare demo dashboard."})]),el("div",{class:"dashboard-grid"},[stat(language()==="bn"?"কারখানা":"Factories", (await api.factories.list({ownerId:user.id})).length),stat(language()==="bn"?"মোট বুকিং":"Total bookings",stats.bookings),stat(language()==="bn"?"অ্যাকাউন্ট":"Account",language()==="bn"?(user.role==="owner"?"মালিক":user.role==="buyer"?"উদ্যোক্তা":"অ্যাডমিন"):user.role)]));addAppScene(root,"coin-towers","app-scene earnings-scene");if(user.role==="owner")root.append(el("p",{class:"muted",text:language()==="bn"?"আপনার কারখানা তালিকাভুক্তির সুবিধা পরবর্তী ধাপে আসবে।":"Factory listing will be available in a future release."}));if(user.role==="admin")root.append(el("a",{href:"#/admin",text:language()==="bn"?"অ্যাডমিন পর্যালোচনা তালিকা →":"Admin review queue →"}));});
route("/bookings",async root=>{const user=await requireUser();if(!user)return;const rows=await api.bookings.listMine(user.id);root.append(el("h1",{text:language()==="bn"?"আমার বুকিং":"My bookings"}),el("p",{text:rows.length?language()==="en"?rows.length+" bookings":rows.length+"টি বুকিং":"এখনো কোনো বুকিং নেই।"}));addAppScene(root,rows.length?"booking-ticket":"empty-state-box","app-scene booking-scene");});
route("/profile",async root=>{const user=await requireUser();if(!user)return;root.append(el("h1",{text:language()==="bn"?"প্রোফাইল":"Profile"}),el("div",{class:"content-card"},[el("p",{text:(language()==="bn"?"নাম: ":"Name: ")+user.name}),el("p",{text:(language()==="bn"?"ইমেইল: ":"Email: ")+user.email}),el("p",{text:(language()==="bn"?"ফোন: ":"Phone: ")+user.phone}),el("p",{text:(language()==="bn"?"ভূমিকা: ":"Role: ")+user.role})]));});
route("/admin",async root=>{const user=await requireUser();if(!user)return;if(user.role!=="admin"){toast(language()==="bn"?"শুধু অ্যাডমিন এই পেজ দেখতে পারবেন।":"Only admins can view this page.","error");navigate("/dashboard");return;}const pending=await api.admin.pendingFactories();root.append(el("h1",{text:language()==="bn"?"অ্যাডমিন প্যানেল":"Admin panel"}),el("p",{text:(language()==="bn"?"পর্যালোচনার অপেক্ষায় থাকা কারখানা: ":"Factories awaiting review: ")+pending.length}));});
async function boot(){
 await api.initialize();await initI18n();await mountLayout();await renderNavbar();
 const languageButton=document.querySelector("#languageToggle");
 const paintLanguageToggle=()=>{const bn=language()==="bn";languageButton.innerHTML=bn?'<span class="lang-choice is-active">BN</span><span class="lang-divider">/</span><span class="lang-choice">EN</span>':'<span class="lang-choice">BN</span><span class="lang-divider">/</span><span class="lang-choice is-active">EN</span>';languageButton.setAttribute("aria-label",bn?"Switch to English":"Switch to Bengali");};
 paintLanguageToggle();
 languageButton.addEventListener("click",async()=>{await setLanguage(language()==="bn"?"en":"bn");paintLanguageToggle();window.dispatchEvent(new Event("hashchange"));await renderNavbar();});
 document.querySelector("#resetDemo").addEventListener("click",async()=>{if(!confirm(language()==="bn"?"সব ডেমো ডেটা রিসেট হবে। চালিয়ে যাবেন?":"This will reset all demo data. Continue?"))return;await api.resetDemoData();await renderNavbar();toast(language()==="bn"?"ডেমো ডেটা রিসেট হয়েছে।":"Demo data has been reset.","success");navigate("/");});
 document.addEventListener("ss:language",paintLanguageToggle);
 window.addEventListener("hashchange",disposeAppScenes);window.addEventListener("pagehide",disposeAppScenes,{once:true});
 startRouter();window.addEventListener("hashchange",()=>renderNavbar());
}
boot().catch(err=>{console.error(err);document.querySelector("#appView").textContent="App load failed: "+err.message;});
