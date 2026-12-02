const KEY="shilposhare-theme";
function apply(theme){
 const next=theme==="light"?"light":"dark",bn=document.documentElement.lang==="bn";
 document.documentElement.dataset.theme=next;
 try{localStorage.setItem(KEY,next)}catch{}
 document.querySelectorAll("[data-theme-toggle]").forEach(button=>{
  button.textContent=next==="dark"?(bn?"☀ লাইট":"☀ Light"):(bn?"☾ ডার্ক":"☾ Dark");
  button.setAttribute("aria-label",next==="dark"?(bn?"লাইট থিমে পরিবর্তন করুন":"Switch to light mode"):(bn?"ডার্ক থিমে পরিবর্তন করুন":"Switch to dark mode"));
  button.setAttribute("aria-pressed",String(next==="light"));
 });
}
const saved=(()=>{try{return localStorage.getItem(KEY)}catch{return null}})();
apply(saved==="light"?"light":"dark");
document.addEventListener("click",event=>{
 const button=event.target.closest("[data-theme-toggle]");
 if(button)apply(document.documentElement.dataset.theme==="light"?"dark":"light");
});
document.addEventListener("ss:language",()=>apply(document.documentElement.dataset.theme));
