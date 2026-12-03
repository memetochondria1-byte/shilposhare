import * as api from "./data/api.js?v=round1-20261203";
export const messages={
 bn:{brand:"ShilpoShare",home:"হোম",factories:"কারখানা খুঁজুন",login:"লগইন",signup:"অ্যাকাউন্ট খুলুন",dashboard:"ড্যাশবোর্ড",bookings:"আমার বুকিং",profile:"প্রোফাইল",logout:"লগআউট",welcome:"ShilpoShare-এ স্বাগতম",tagline:"কারখানার সক্ষমতা, সবার জন্য।",demo:"ডেমো অ্যাকাউন্ট দিয়ে দেখুন",owner:"কারখানার মালিক",buyer:"উদ্যোক্তা",admin:"অ্যাডমিন",email:"ইমেইল",password:"পাসওয়ার্ড",name:"আপনার নাম",phone:"ফোন নম্বর",signIn:"লগইন করুন",createAccount:"অ্যাকাউন্ট তৈরি করুন",noAccount:"অ্যাকাউন্ট নেই?",hasAccount:"আগে থেকেই অ্যাকাউন্ট আছে?",forgot:"পাসওয়ার্ড ভুলে গেছেন?",reset:"রিসেট লিংক পাঠান",demoMode:"DEMO MODE",resetDemo:"ডেমো ডেটা রিসেট",role:"আপনি কী হিসেবে যোগ দিচ্ছেন?",loading:"লোড হচ্ছে…",error:"কিছু একটা সমস্যা হয়েছে।"},
 en:{brand:"ShilpoShare",home:"Home",factories:"Find factories",login:"Login",signup:"Sign up",dashboard:"Dashboard",bookings:"My bookings",profile:"Profile",logout:"Logout",welcome:"Welcome to ShilpoShare",tagline:"Factory capacity, within everyone's reach.",demo:"Explore with a demo account",owner:"Factory owner",buyer:"Entrepreneur",admin:"Admin",email:"Email",password:"Password",name:"Your name",phone:"Phone number",signIn:"Sign in",createAccount:"Create account",noAccount:"New here?",hasAccount:"Already have an account?",forgot:"Forgot password?",reset:"Send reset link",role:"How would you like to join?",demoMode:"DEMO MODE",resetDemo:"Reset demo data",loading:"Loading…",error:"Something went wrong."}
};
let current="bn";
export function language(){return current;}
export function t(key){return messages[current]?.[key]??key;}
export async function setLanguage(next){current=await api.setLanguage(next);document.documentElement.lang=current;document.dispatchEvent(new CustomEvent("ss:language",{detail:current}));return current;}
export async function initI18n(){current=await api.getLanguage();document.documentElement.lang=current;return current;}
