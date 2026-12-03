import * as api from "./data/api.js?v=round1-20261203";
import { t, language } from "./i18n.js?v=round1-20261203";
import { el, toast, button } from "./ui.js";
import { navigate } from "./router.js";

const DEMO_ROLES = [
  ["owner","owner@demo.com","Factory owner"],
  ["buyer","buyer@demo.com","Entrepreneur"],
  ["admin","admin@demo.com","Admin reviewer"]
];
export function renderLogin(root) {
  const form = el("section",{class:"auth-form demo-role-picker"},[
    el("span",{class:"eyebrow",text:"DEMO MODE · NO PASSWORD"}),
    el("h1",{text:language()==="bn"?"একটি ডেমো ভূমিকা বেছে নিন":"Choose a demo role"}),
    el("p",{class:"demo-disclaimer",text:language()==="bn"?"এটি শুধু UI প্রদর্শনের জন্য। কোনো বাস্তব অ্যাকাউন্ট বা পরিচয় যাচাই নেই।":"This is a simulated role switch for the frontend prototype. No real account or identity verification."})
  ]);
  for (const [role,email,label] of DEMO_ROLES) {
    const title = role==="owner" ? t("owner") : role==="buyer" ? t("buyer") : t("admin");
    const item = button(title+" · "+(language()==="bn"?(role==="owner"?"মালিক ড্যাশবোর্ড":role==="buyer"?"ক্রেতা ড্যাশবোর্ড":"যাচাই প্যানেল"):label),"outline");
    item.classList.add("demo-role-button");
    item.addEventListener("click",async()=>{
      item.disabled=true;
      try { await api.auth.signIn(email); toast(language()==="bn"?"ডেমো ভূমিকা চালু হয়েছে।":"Demo role selected.","success"); navigate(role==="admin"?"/admin":"/dashboard"); }
      catch(error) { toast(error.message,"error"); }
      finally { item.disabled=false; }
    });
    form.append(item);
  }
  root.append(form);
}
export function renderSignup(root) {
  const form=el("form",{class:"auth-form"},[
    el("span",{class:"eyebrow",text:"DEMO PROFILE"}),
    el("h1",{text:language()==="bn"?"ডেমো প্রোফাইল তৈরি করুন":"Create a demo profile"}),
    el("p",{class:"demo-disclaimer",text:language()==="bn"?"কোনো পাসওয়ার্ড বা সার্ভার অ্যাকাউন্ট তৈরি হবে না।":"Creates only a temporary in-memory demo persona. No password or server account."})
  ]);
  const name=el("input",{name:"name",required:"",maxlength:"60",placeholder:language()==="bn"?"আপনার নাম":"Your name"});
  const email=el("input",{name:"email",type:"email",required:"",placeholder:"you@example.test"});
  const role=el("select",{name:"role"},[
    el("option",{value:"buyer",text:t("buyer")}),
    el("option",{value:"owner",text:t("owner")})
  ]);
  for(const [label,input] of [[t("name"),name],[t("email"),email],[t("role"),role]]) form.append(el("label",{class:"field"},[el("span",{text:label}),input]));
  const submit=button(language()==="bn"?"ডেমো প্রোফাইল চালু করুন":"Start demo profile","primary");
  submit.type="submit";form.append(submit);
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    await api.auth.signUp({name:name.value,email:email.value,role:role.value});
    toast(language()==="bn"?"অস্থায়ী ডেমো প্রোফাইল চালু হয়েছে।":"Temporary demo profile started.","success");
    navigate("/dashboard");
  });
  root.append(form);
}
export async function renderNavbar() {
  const host=document.querySelector("#accountNav");
  if(!host)return;
  host.replaceChildren();
  const user=await api.auth.getSession();
  if(user) {
    const toggle=button((user.name||user.role)+" ▾","outline");
    toggle.setAttribute("aria-expanded","false");
    const menu=el("div",{class:"account-menu"});menu.hidden=true;
    for(const [label,href] of [[t("dashboard"),"#/dashboard"],[t("bookings"),"#/bookings"],[language()==="bn"?"প্রোফাইল":"Profile","#/profile"]])menu.append(el("a",{href,text:label}));
    const logout=button(language()==="bn"?"ডেমো ভূমিকা ছাড়ুন":"Exit demo role","link");
    logout.addEventListener("click",async()=>{await api.auth.signOut();await renderNavbar();navigate("/");});
    menu.append(logout);
    toggle.addEventListener("click",()=>{menu.hidden=!menu.hidden;toggle.setAttribute("aria-expanded",String(!menu.hidden));});
    host.append(toggle,menu);
  } else {
    host.append(el("a",{href:"#/login",class:"nav-login",text:language()==="bn"?"ডেমো ভূমিকা":"Demo role"}),el("a",{href:"#/signup",class:"btn btn-small",text:language()==="bn"?"প্রোফাইল":"Profile"}));
  }
}
export async function requireUser() {
  const user=await api.auth.getSession();
  if(!user){navigate("/login");return null;}
  return user;
}
