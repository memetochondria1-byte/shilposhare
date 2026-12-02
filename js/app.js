import "./theme.js";
import * as api from "./data/api.js";
import {initI18n,t,setLanguage,language} from "./i18n.js";
import {route,startRouter,navigate} from "./router.js";
import {renderLogin,renderSignup,renderNavbar,requireUser} from "./auth-ui.js";
import {el,button,toast} from "./ui.js";
import {mountLayout} from "./layout.js";
async function home(root){
 const [factories,stats]=await Promise.all([api.factories.list({status:"approved"}),api.admin.stats()]);
 const hero=el("section",{class:"hero-panel"},[
  el("div",{class:"eyebrow",text:"SHARED FACTORY NETWORK · DEMO"}),
  el("h1",{text:language()==="bn"?"কারখানা নেই? সমস্যা নেই।":"No factory? No problem."}),
  el("p",{text:language()==="bn"?"অব্যবহৃত মেশিন ও কর্মক্ষেত্র ভাড়া নিয়ে নিজের ব্র্যান্ডের পণ্য তৈরি করুন।":"Rent idle machines and workspace to manufacture products for your own brand."}),
  el("div",{class:"hero-actions"},[
   el("a",{href:"#/factories",class:"btn btn-primary",text:language()==="bn"?"কারখানা খুঁজুন":"Explore factories"}),
   el("a",{href:"#/signup",class:"btn btn-outline",text:language()==="bn"?"ফ্রি অ্যাকাউন্ট খুলুন":"Create free account"})
  ])
 ]);
 const heading=el("div",{class:"page-heading"},[el("span",{class:"eyebrow",text:"LIVE DEMO DATA"}),el("h2",{text:language()==="bn"?"ডেমো নেটওয়ার্ক":"Demo network"}),el("p",{text:language()==="bn"?"এই browser-এর IndexedDB থেকে live demo data দেখানো হচ্ছে।":"Live demo data stored in this browser's IndexedDB."})]);
 const grid=el("div",{class:"dashboard-grid"},[
  stat("কারখানা",factories.length),stat("ব্যবহারকারী",stats.users),stat("বুকিং",stats.bookings)
 ]);
 const quick=el("div",{class:"inline-links"},[el("a",{href:"#/login",text:"Demo login"}),el("a",{href:"#/signup",text:"Create account"}),el("a",{href:"#/factories",text:"Factory directory"})]);
 root.append(hero,heading,grid,quick);
}
function stat(label,value){return el("div",{class:"stat-card"},[el("strong",{text:String(value)}),el("span",{text:label})]);}
function simplePage(title,description){return root=>root.append(el("div",{class:"page-heading"},[el("span",{class:"eyebrow",text:"SHILPOSHARE"}),el("h1",{text:title}),el("p",{text:description})]),el("div",{class:"content-card"},[el("p",{text:"এই পেজটি পরবর্তী phase-এ চালু হবে। Demo data ও authentication foundation প্রস্তুত।"}),el("a",{href:"#/",text:"← Home"})]));}
route("/",home);
route("/login",renderLogin);
route("/signup",renderSignup);
route("/factories",simplePage("কারখানা খুঁজুন","Phase 3-এ search, filters এবং factory details যোগ হবে।"));
route("/factory/:id",(root,p)=>root.append(el("h1",{text:"Factory "+p.id}),el("p",{text:"Factory detail page Phase 3-এ আসছে।"})));
route("/post-factory",async root=>{const user=await requireUser();if(!user)return;root.append(el("h1",{text:"কারখানা তালিকাভুক্ত করুন"}),el("p",{text:"Factory wizard Phase 2-এ আসছে।"}));});
route("/dashboard",async root=>{const user=await requireUser();if(!user)return;const stats=await api.admin.stats();root.append(el("div",{class:"page-heading"},[el("span",{class:"eyebrow",text:user.role.toUpperCase()}),el("h1",{text:"স্বাগতম, "+user.name}),el("p",{text:"আপনার ShilpoShare ডেমো ড্যাশবোর্ড।"})]),el("div",{class:"dashboard-grid"},[stat("কারখানা", (await api.factories.list({ownerId:user.id})).length),stat("মোট বুকিং",stats.bookings),stat("অ্যাকাউন্ট",user.role)]));if(user.role==="owner")root.append(el("p",{class:"muted",text:"আপনার কারখানা পোস্ট করার wizard Phase 2-এ যুক্ত হবে।"}));if(user.role==="admin")root.append(el("a",{href:"#/admin",text:"Admin review queue →"}));});
route("/bookings",async root=>{const user=await requireUser();if(!user)return;const rows=await api.bookings.listMine(user.id);root.append(el("h1",{text:"আমার বুকিং"}),el("p",{text:rows.length?rows.length+"টি বুকিং":"এখনো কোনো বুকিং নেই।"}));});
route("/profile",async root=>{const user=await requireUser();if(!user)return;root.append(el("h1",{text:"প্রোফাইল"}),el("div",{class:"content-card"},[el("p",{text:"নাম: "+user.name}),el("p",{text:"ইমেইল: "+user.email}),el("p",{text:"ফোন: "+user.phone}),el("p",{text:"Role: "+user.role})]));});
route("/admin",async root=>{const user=await requireUser();if(!user)return;if(user.role!=="admin"){toast("শুধু admin এই পেজ দেখতে পারবেন।","error");navigate("/dashboard");return;}const pending=await api.admin.pendingFactories();root.append(el("h1",{text:"Admin panel"}),el("p",{text:"Pending factory review: "+pending.length}));});
async function boot(){
 await api.initialize();await initI18n();await mountLayout();await renderNavbar();
 document.querySelector("#languageToggle").addEventListener("click",async()=>{await setLanguage(language()==="bn"?"en":"bn");document.querySelector("#languageToggle").textContent=language()==="bn"?"EN":"বাংলা";window.dispatchEvent(new Event("hashchange"));await renderNavbar();});
 document.querySelector("#resetDemo").addEventListener("click",async()=>{if(!confirm("সব local demo data reset হবে। চালিয়ে যাবেন?"))return;await api.resetDemoData();await renderNavbar();toast("ডেমো ডেটা রিসেট হয়েছে।","success");navigate("/");});
 document.addEventListener("ss:language",()=>{document.querySelector("#languageToggle").textContent=language()==="bn"?"EN":"বাংলা";});
 startRouter();window.addEventListener("hashchange",()=>renderNavbar());
}
boot().catch(err=>{console.error(err);document.querySelector("#appView").textContent="App load failed: "+err.message;});
