import "./theme.js";
import * as api from "./data/api.js?v=30";
import { initI18n, t, setLanguage, language } from "./i18n.js?v=30";
import { route, startRouter, navigate } from "./router.js?v=30";
import { renderLogin, renderSignup, renderNavbar, requireUser } from "./auth-ui.js?v=30";
import { el, toast, factoryImg } from "./ui.js?v=30";
import { mountLayout } from "./layout.js?v=30";

const $ = (selector, root=document) => root.querySelector(selector);
function n(tag, attrs={}, children=[]) {
  const node=document.createElement(tag);
  for (const [key,value] of Object.entries(attrs)) {
    if (value === undefined || value === null) continue;
    if (key === "class") node.className=value;
    else if (key === "text") node.textContent=String(value);
    else if (key === "html") node.textContent=String(value);
    else if (key === "value") node.value=value;
    else if (key === "checked") node.checked=Boolean(value);
    else if (key === "disabled") node.disabled=Boolean(value);
    else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2).toLowerCase(),value);
    else node.setAttribute(key,String(value));
  }
  const appendChild = child => {
    if (child === null || child === undefined) return;
    if (Array.isArray(child)) { child.forEach(appendChild); return; }
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  };
  appendChild(children);
  return node;
}
const bn = () => language()==="bn";
const tr = (b,e) => bn()?b:e;
const money = value => "৳"+Number(value||0).toLocaleString("en-BD");
const link = (label,href,cls="btn btn-outline") => n("a",{href:"#"+href,class:cls,text:label});
const btn = (label,action,cls="btn btn-primary") => n("button",{type:"button",class:cls,text:label,onclick:action});
const pageHead = (eyebrow,title,desc) => n("header",{class:"page-heading"},[
  n("span",{class:"eyebrow",text:eyebrow}),n("h1",{text:title}),n("p",{text:desc})
]);
const demoNote = (message=tr("সব তথ্য synthetic demo data। কোনো বাস্তব বুকিং বা তথ্য আদান-প্রদান হয় না।","Synthetic demo data only. No real booking or data is transmitted.")) =>
  n("p",{class:"demo-disclaimer",text:"DEMO ONLY · "+message});
const field = (label,control,hint="") => n("label",{class:"demo-field"},[
  n("span",{class:"field-label",text:label}),control,hint?n("small",{class:"field-hint",text:hint}):null
]);
const select = (name,items,value) => { const control=n("select",{name},items.map(item=>n("option",{value:item[0],text:item[1]}))); control.value=value; return control; };
const input = (name,type="text",attrs={}) => n("input",{name,type,...attrs});
const statusLabel = status => {
  const labels={requested:tr("অপেক্ষমাণ","Pending"),accepted:tr("গৃহীত","Accepted"),rejected:tr("প্রত্যাখ্যাত","Rejected"),completed:tr("সম্পন্ন","Completed"),cancelled:tr("বাতিল","Cancelled"),approved:tr("ডেমো অনুমোদিত","Demo approved"),pending:tr("যাচাই বাকি","Review pending"),unavailable:tr("এখন অনুপলভ্য","Unavailable")};
  return n("span",{class:"status-pill status-"+status,text:labels[status]||status});
};
const emptyState = (title,desc,cta=null) => n("section",{class:"empty-state"},[
  n("div",{class:"empty-state-mark",text:"—"}),n("h3",{text:title}),n("p",{text:desc}),cta
]);
const appError = (root,error) => {
  console.error("[ShilpoShare demo]",error);
  root.append(emptyState(tr("এই অংশটি লোড করা যায়নি","This section could not be loaded"),error?.message||tr("আবার চেষ্টা করুন।","Please try again."),link(tr("ড্যাশবোর্ডে ফিরুন","Back to dashboard"),"/dashboard")));
};
async function allApproved() {
  const rows=await api.factories.list({status:"approved"});
  return Promise.all(rows.map(row=>api.factories.get(row.id)));
}
function factoryCard(factory) {
  const first=(factory.machines||[])[0];
  const activeMachines=(factory.machines||[]).filter(m=>m.active!==false);
  const hourlyFrom=activeMachines.length?money(Math.min(...activeMachines.map(m=>Number(m.hourlyRate)||Infinity))):tr("—","—");
  const dailyFrom=activeMachines.length?money(Math.min(...activeMachines.map(m=>Number(m.dailyRate||m.hourlyRate*7)||Infinity))):tr("—","—");
  return n("article",{class:"factory-card"},[
    factoryImg(factory.coverPhoto||factory.photos?.[0]||first?.image||"assets/factories/sewing-line.svg",factory.name,{type:first?.type||factory.area}),
    n("div",{class:"factory-card-details"},[
      n("div",{class:"factory-card-top"},[n("span",{class:"factory-card-area",text:factory.area||"Bangladesh"}),statusLabel("approved")]),
      n("h3",{text:factory.name}),
      n("p",{text:factory.description||tr("উদ্যোক্তাদের জন্য উৎপাদন স্পেস।","Production space for growing businesses.")}),
      n("div",{class:"factory-card-rates"},[
        n("strong",{text:hourlyFrom+" / "+tr("ঘণ্টা থেকে","hr from")}),
        n("span",{text:dailyFrom+" / "+tr("দিন থেকে","day from")})
      ]),
      n("div",{class:"factory-card-bottom"},[
        n("span",{text:(factory.machines||[]).filter(m=>m.active!==false).length+" "+tr("টি available মেশিন","available machines")}),
        link(tr("বিস্তারিত দেখুন ↗","View details ↗"),"/factory/"+encodeURIComponent(factory.id),"text-link")
      ])
    ])
  ]);
}
function machineCard(factory,machine,ownerView=false) {
  return n("article",{class:"machine-card"},[
    factoryImg(machine.image||"assets/factories/industrial-sewing.svg",machine.type,{type:machine.type}),
    n("div",{class:"machine-card-copy"},[
      n("div",{class:"factory-card-top"},[n("span",{class:"factory-card-area",text:machine.model||machine.type}),statusLabel(machine.active===false?"unavailable":"approved")]),
      n("h3",{text:bn()?(machine.name||machine.typeBn||machine.type):(machine.name||machine.type)}),
      n("p",{text:bn()?(machine.specsBn||machine.specs||"নিয়মিত রক্ষণাবেক্ষণ করা মেশিন"):(machine.specs||"Maintained production equipment")}),
      n("div",{class:"machine-price"},[
        n("strong",{text:money(machine.hourlyRate)+" / "+tr("ঘণ্টা","hour")}),
        n("span",{text:money(machine.dailyRate||machine.hourlyRate*7)+" / "+tr("দিন","day")})
      ]),
      ownerView
        ? link(tr("মেশিন সম্পাদনা","Edit machine"),"/edit-machine/"+encodeURIComponent(factory.id)+"/"+encodeURIComponent(machine.id),"btn btn-outline")
        : factory.status==="approved"&&machine.active!==false
          ? link(tr("মেশিনের বিস্তারিত ↗","View machine details ↗"),"/machine/"+encodeURIComponent(factory.id)+"/"+encodeURIComponent(machine.id),"btn btn-primary")
          : n("span",{class:"demo-disclaimer",text:tr("এই মেশিনটি এখন বুকিংয়ের জন্য উপলভ্য নয়","This machine is not currently available for booking")})
    ])
  ]);
}
async function home(root) {
  const [factories,stats]=await Promise.all([allApproved(),api.admin.stats()]);
  root.append(
    n("section",{class:"hero-panel"},[
      n("span",{class:"eyebrow",text:"SHILPOSHARE · ROUND 1 DEMO"}),
      n("h1",{text:tr("কারখানা নেই? সমস্যা নেই।","No factory? No problem.")}),
      n("p",{text:tr("অব্যবহৃত মেশিন ও কর্মক্ষেত্র সময়ভিত্তিক ভাড়া নিয়ে নিজের ব্র্যান্ডের পণ্য তৈরি করুন।","Rent idle industrial machines and workspace by the hour or day. Make products for your own brand.")}),
      n("div",{class:"hero-actions"},[
        link(tr("কারখানা খুঁজুন ↗","Explore factories ↗"),"/factories","btn btn-primary"),
        link(tr("কারখানা মালিকের ড্যাশবোর্ড","Factory owner demo"),"/login","btn btn-outline")
      ]),
      demoNote()
    ]),
    n("div",{class:"dashboard-grid overview-stats"},[
      stat(tr("নমুনা কারখানা","Sample factories"),factories.length),
      stat(tr("নমুনা মেশিন","Sample machines"),factories.reduce((sum,f)=>sum+(f.machines||[]).length,0)),
      stat(tr("ডেমো বুকিং","Demo bookings"),stats.bookings)
    ]),
    pageHead("FACTORY NETWORK",tr("উৎপাদনের সক্ষমতা খুঁজুন","Find production capacity"),tr("মিরপুর, গাজীপুর ও নারায়ণগঞ্জের synthetic sample listing ঘুরে দেখুন।","Explore synthetic sample listings across Mirpur, Gazipur and Narayanganj.")),
    n("div",{class:"factory-card-grid"},factories.slice(0,3).map(factoryCard)),
    pageHead("MACHINERY CATALOGUE",tr("সব মেশিন এক জায়গায়","Explore all available machines"),tr("প্রতিটি তালিকাভুক্ত মেশিনের ছবি, specification, hourly ও daily rate এবং booking link দেখুন।","Browse every listed machine with its image, specifications, hourly and daily rates, and booking link.")),
    n("div",{class:"machine-card-grid"},factories.flatMap(factory=>(factory.machines||[]).map(machine=>machineCard(factory,machine,false)))),
    n("div",{class:"section-actions"},[link(tr("সব কারখানা দেখুন","Browse all factories"),"/factories","btn btn-primary"),link(tr("ডেমো বুকিং দেখুন","View demo bookings"),"/bookings","text-link")])
  );
}
function stat(label,value){return n("div",{class:"stat-card"},[n("strong",{text:String(value)}),n("span",{text:label})]);}

async function factoriesPage(root) {
  const factories=await allApproved();
  const params=new URLSearchParams(location.hash.split("?")[1]||"");
  root.append(pageHead("DISCOVER",tr("কারখানা ও মেশিন খুঁজুন","Find factories & machines"),tr("এলাকা, মেশিনের ধরন ও ভাড়ার সময় দিয়ে নমুনা তালিকা filter করুন।","Filter sample listings by location, machine type and rental duration.")));
  const search=input("q","search",{placeholder:tr("কারখানার নাম লিখুন","Search factory name"),value:params.get("q")||""});
  const area=select("area",[["all",tr("সব এলাকা","All locations")],["Mirpur","Mirpur"],["Gazipur","Gazipur"],["Narayanganj","Narayanganj"]],params.get("area")||"all");
  const category=select("category",[["all",tr("সব মেশিন","All machine types")],["sewing", "Sewing"],["printing","Printing"],["packaging","Packaging"],["CNC","CNC"],["embroidery","Embroidery"],["laser","Laser"],["leather","Leather"]],(params.get("machine")||"all").toLowerCase());
  const duration=select("duration",[["2","2 "+tr("ঘণ্টা","hours")],["4","4 "+tr("ঘণ্টা","hours")],["8","8 "+tr("ঘণ্টা","hours")],["24","1 "+tr("দিন","day")]],params.get("duration")==="day"?"24":params.get("duration")||"4");
  const priceUnit=select("priceUnit",[["hourly",tr("ঘণ্টাপ্রতি","Hourly")],["daily",tr("দৈনিক","Daily")]],"hourly");
  const maxPrice=select("maxPrice",[["all",tr("যেকোনো মূল্য","Any price")],["300","৳300"],["500","৳500"],["700","৳700"],["1000","৳1,000"],["2000","৳2,000"],["3000","৳3,000"],["5000","৳5,000"]],"all");
  const form=n("form",{class:"filter-panel"},[
    field(tr("কারখানার নাম","Factory name"),search),field(tr("এলাকা","Location"),area),
    field(tr("মেশিনের ধরন","Machine category"),category),field(tr("ভাড়ার সময়","Rental duration"),duration),
    field(tr("মূল্যের ধরন","Price unit"),priceUnit),field(tr("সর্বোচ্চ মূল্য","Maximum price"),maxPrice),
    n("div",{class:"filter-actions"},[
      n("button",{type:"submit",class:"btn btn-primary",text:tr("মেশিন খুঁজুন ↗","Search machines ↗")}),
      n("button",{type:"reset",class:"btn btn-outline",text:tr("সব মুছুন","Clear all")})
    ])
  ]);
  const result=n("div",{class:"factory-card-grid"}),count=n("p",{class:"result-count"});
  const draw=()=>{
    const q=search.value.trim().toLowerCase(),neededHours=Number(duration.value);
    const rows=factories.filter(factory=>{
      const machines=factory.machines||[];
      const nameMatch=!q||factory.name.toLowerCase().includes(q);
      const areaMatch=area.value==="all"||factory.area===area.value;
      const machineMatch=machines.some(m=>
        (category.value==="all"||m.type.toLowerCase().includes(category.value.toLowerCase())) &&
        (Number(m.minHours||1)<=neededHours) &&
        (maxPrice.value==="all"||Number(priceUnit.value==="daily"?(m.dailyRate||m.hourlyRate*7):m.hourlyRate)<=Number(maxPrice.value))
      );
      return nameMatch&&areaMatch&&machineMatch;
    });
    result.replaceChildren(...rows.map(factoryCard));
    count.textContent=tr("পাওয়া গেছে ","Found ")+rows.length+tr("টি কারখানা"," factories");
    if(!rows.length)result.append(emptyState(tr("কোনো ফলাফল নেই","No matching factories"),tr("Search বা filter পরিবর্তন করে আবার চেষ্টা করুন।","Try changing your search or filters.")));
  };
  form.addEventListener("submit",event=>{event.preventDefault();draw();});
  form.addEventListener("reset",()=>setTimeout(draw,0));
  [area,category,duration,priceUnit,maxPrice].forEach(control=>control.addEventListener("change",draw));
  search.addEventListener("input",draw);
  root.append(form,count,result);draw();
}

async function factoryDetail(root,params) {
  const user=await api.auth.getSession();
  const factory=await api.factories.get(params.id);
  if(!factory){root.append(emptyState(tr("কারখানা পাওয়া যায়নি","Factory not found"),tr("এই demo listing আর উপলভ্য নেই।","This demo listing is unavailable."),link(tr("কারখানা তালিকায় ফিরুন","Back to factories"),"/factories")));return;}
  root.append(pageHead(factory.area||"FACTORY",factory.name,factory.description||""));
  root.append(n("div",{class:"detail-meta"},[
    statusLabel(factory.status),n("span",{text:factory.address||factory.area}),n("span",{text:(factory.machines||[]).length+" "+tr("টি মেশিন","machines")})
  ]));
  root.append(factoryImg(factory.coverPhoto||factory.photos?.[0]||"assets/factories/sewing-line.svg",factory.name,{eager:true}));
  root.append(pageHead("AVAILABLE MACHINES",tr("মেশিন বেছে নিন","Choose a machine"),tr("প্রতিটি মেশিনের specification ও estimated rate দেখে booking শুরু করুন।","Review machine specifications and estimated rates before booking.")));
  const listedMachines=factory.machines||[];
  if(listedMachines.length)root.append(n("div",{class:"machine-card-grid"},listedMachines.map(m=>machineCard(factory,m,user?.role==="owner"&&factory.ownerId===user.id))));
  else root.append(emptyState(tr("কোনো machine তালিকাভুক্ত নেই","No machines listed"),tr("এই factory-তে এখনো কোনো machine তালিকাভুক্ত করা হয়নি।","This factory has not listed any machines yet.")));
  if(user?.role==="owner"&&factory.ownerId===user.id)root.append(n("div",{class:"section-actions"},[
    link(tr("কারখানা সম্পাদনা","Edit factory"),"/edit-factory/"+factory.id,"btn btn-outline"),
    link(tr("মেশিন যোগ করুন","+ Add machine"),"/post-machine/"+factory.id,"btn btn-primary")
  ]));
  root.append(link(tr("← সব কারখানা","← All factories"),"/factories"));
}

async function machineDetail(root,params) {
  const factory=await api.factories.get(params.factoryId);
  const machine=(factory?.machines||[]).find(item=>item.id===params.machineId);
  if(!factory||factory.status!=="approved"||!machine||machine.active===false){
    root.append(emptyState(tr("মেশিনটি পাওয়া যায়নি","Machine not found"),tr("এই demo machine এখন booking-এর জন্য available নয়।","This demo machine is not currently available for booking."),link(tr("কারখানা খুঁজুন","Browse factories"),"/factories")));return;
  }
  root.append(pageHead("MACHINE DETAIL",machine.name||machine.type,factory.name+" · "+(factory.area||"Bangladesh")));
  root.append(factoryImg(machine.image||factory.coverPhoto,machine.name||machine.type,{eager:true,type:machine.type}));
  if((factory.photos||[]).length>1)root.append(n("div",{class:"machine-photo-gallery"},factory.photos.slice(1).map((photo,index)=>factoryImg(photo,factory.name+" · "+tr("অতিরিক্ত ছবি ","Additional photo ")+(index+1),{type:machine.type}))));
  root.append(n("section",{class:"content-card machine-detail-panel"},[
    n("div",{class:"detail-meta"},[statusLabel("approved"),n("span",{text:factory.address||factory.area}),n("span",{text:machine.model||machine.type}),n("span",{text:tr("উপলভ্যতা: Available (sample)","Availability: Available (sample)")})]),
    n("h2",{text:tr("মেশিনের specification","Machine specifications")}),
    n("p",{text:bn()?(machine.specsBn||machine.specs||"নমুনা মেশিনের বিবরণ"):(machine.specs||"Sample machine specifications")}),
    n("div",{class:"booking-summary-grid"},[
      summary(tr("প্রতি ঘণ্টা","Hourly rate"),money(machine.hourlyRate)),
      summary(tr("প্রতি দিন","Daily rate"),money(machine.dailyRate||machine.hourlyRate*7)),
      summary(tr("অপারেটর ফি","Operator fee"),money(machine.operatorFee||0)),
      summary(tr("ন্যূনতম সময়","Minimum duration"),String(machine.minHours||2)+" "+tr("ঘণ্টা","hours"))
    ]),
    demoNote(tr("এটি synthetic machine data; rate ও availability বাস্তব নয়।","Synthetic machine data; rates and availability are not real.")),
    link(tr("এই মেশিন বুক করুন ↗","Request this machine ↗"),"/book/"+encodeURIComponent(factory.id)+"/"+encodeURIComponent(machine.id),"btn btn-primary")
  ]));
  root.append(link(tr("← কারখানার machine list","← Back to factory machine list"),"/factory/"+encodeURIComponent(factory.id),"text-link"));
}

function localDateValue(date=new Date()){const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,"0"),d=String(date.getDate()).padStart(2,"0");return `${y}-${m}-${d}`;}
async function bookingPage(root,params) {
  const factory=await api.factories.get(params.factoryId);
  const machine=(factory?.machines||[]).find(item=>item.id===params.machineId);
  if(!factory||!machine||machine.active===false){
    root.append(emptyState(tr("মেশিন বুকিংয়ের জন্য উপলভ্য নয়","Machine is not available for booking"),tr("নমুনা তালিকা থেকে একটি available machine বেছে নিন।","Choose an available machine from the sample catalogue."),link(tr("কারখানা খুঁজুন","Browse factories"),"/factories")));return;
  }
  const today=localDateValue();
  const startDate=input("date","date",{required:"",min:today,value:today});
  const startTime=select("time",[["09:00","09:00"],["10:00","10:00"],["13:00","13:00"],["14:00","14:00"],["16:00","16:00"]],"09:00");
  const unit=select("unit",[["hourly",tr("ঘণ্টাভিত্তিক","Hourly")],["daily",tr("দিনভিত্তিক","Daily")]],"hourly");
  const duration=select("duration",[["2","2"],["4","4"],["6","6"],["8","8"]],"4");
  const durationLabel=n("span",{text:tr("ঘণ্টা","hours")});
  const productDetails=n("textarea",{name:"productDetails",rows:"3",required:"",maxlength:"500",placeholder:tr("পণ্য, পরিমাণ ও project note লিখুন","Add your product, quantity and project note")});
  const total=n("strong",{class:"estimate-total",text:money(machine.hourlyRate*4)});
  const breakdown=n("div",{class:"price-breakdown"},[
    n("div",{},[n("span",{text:tr("মেশিন ভাড়া","Machine rental")}),n("strong",{text:money(machine.hourlyRate)+" × 4h"})]),
    n("div",{},[n("span",{text:tr("অপারেটর ফি (একবার)","Operator fee (one-time)")}),n("strong",{text:money(machine.operatorFee||0)})]),
    n("div",{class:"price-total"},[n("span",{text:tr("আনুমানিক মোট","Estimated total")}),total])
  ]);
  const currentRate=()=>Number(unit.value==="daily"?(machine.dailyRate||machine.hourlyRate*7):machine.hourlyRate);
  const rentalHours=()=>Number(duration.value)*(unit.value==="daily"?24:1);
  const updateEstimate=()=>{
    const rate=currentRate(),operator=Number(machine.operatorFee||0),amount=Number(duration.value);
    const subtotal=rate*amount;
    breakdown.children[0].lastChild.textContent=money(rate)+" × "+amount+(unit.value==="daily"?tr(" দিন"," days"):"h");
    breakdown.children[1].lastChild.textContent=money(operator);
    total.textContent=money(subtotal+operator);
    return {amount,hours:rentalHours(),rate,operator,total:subtotal+operator};
  };
  const setDurationOptions=()=>{
    const previous=duration.value;
    const options=unit.value==="daily"?[["1","1"],["2","2"],["3","3"],["7","7"]]:[["2","2"],["4","4"],["6","6"],["8","8"]];
    duration.replaceChildren(...options.map(([value,label])=>n("option",{value,text:label})));
    duration.value=options.some(([value])=>value===previous)?previous:(unit.value==="daily"?"1":"4");
    durationLabel.textContent=unit.value==="daily"?tr("দিন","days"):tr("ঘণ্টা","hours");
    updateEstimate();
  };
  unit.addEventListener("change",setDurationOptions);
  duration.addEventListener("change",updateEstimate);
  const form=n("form",{class:"booking-form"},[
    field(tr("শুরুর তারিখ","Rental date"),startDate),
    field(tr("শুরুর সময়","Start time"),startTime),
    field(tr("ভাড়ার ধরন","Rental unit"),unit),
    field(tr("সময়কাল","Duration"),n("div",{class:"duration-control"},[duration,durationLabel])),
    field(tr("পণ্যের বিবরণ ও project note","Product details & project note"),productDetails),
    n("aside",{class:"price-card"},[
      n("span",{class:"eyebrow",text:"PRICE ESTIMATE · DEMO"}),
      breakdown,
      n("small",{text:tr("সব মূল্য synthetic sample; কোনো real payment হবে না।","All rates are synthetic samples; no real payment is taken.")})
    ]),
    n("button",{type:"submit",class:"btn btn-primary",text:tr("বুকিং রিভিউ করুন ↗","Review booking ↗")}),
    link(tr("← মেশিনের বিবরণে ফিরুন","← Back to machine details"),"/machine/"+encodeURIComponent(factory.id)+"/"+encodeURIComponent(machine.id),"text-link")
  ]);
  form.addEventListener("submit",event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    if(startDate.value<today){toast(tr("অতীতের তারিখ বেছে নেওয়া যাবে না।","Rental date cannot be in the past."),"error");return;}
    const estimate=updateEstimate(),startAt=startDate.value+"T"+startTime.value+":00";
    const end=new Date(startAt);end.setHours(end.getHours()+estimate.hours);
    pendingBookingDraft={
      factoryId:factory.id,machineId:machine.id,factoryName:factory.name,machineName:machine.name||machine.type,
      productDetails:productDetails.value.trim(),startAt,endAt:localDateValue(end)+"T"+String(end.getHours()).padStart(2,"0")+":"+String(end.getMinutes()).padStart(2,"0"),
      durationHours:estimate.hours,durationCount:estimate.amount,durationUnit:unit.value,
      appliedRate:estimate.rate,rateUnit:unit.value,operatorFee:estimate.operator,estimatedTotal:estimate.total,
      demo:true
    };
    navigate("/review-booking");
  });
  root.append(pageHead("BOOK A MACHINE",tr("ভাড়ার তথ্য দিন","Rental details"),factory.name+" · "+(machine.name||machine.type)),demoNote(tr("Prototype preview, no real data is saved.","Prototype preview, no real data is saved.")),form);
  updateEstimate();
}
let pendingBookingDraft=null;
let completedBooking=null;
async function reviewBookingPage(root) {
  const draft=pendingBookingDraft;
  if(!draft){root.append(emptyState(tr("Review তথ্য নেই","No booking review found"),tr("আগে একটি machine ও rental slot বেছে নিন।","Choose a machine and rental slot first."),link(tr("কারখানা খুঁজুন","Browse factories"),"/factories")));return;}
  root.append(n("section",{class:"confirmation-panel"},[
    n("span",{class:"eyebrow",text:"FINAL REVIEW · DEMO ONLY"}),
    n("h1",{text:tr("বুকিং তথ্য যাচাই করুন","Review your booking")}),
    n("p",{text:tr("এটি শুধু সাময়িক screen state; কোনো তথ্য server বা persistent storage-এ পাঠানো হয় না।","This is temporary screen state only; nothing is sent to a server or persistent storage.")}),
    n("div",{class:"booking-summary-grid"},[
      summary(tr("কারখানা","Factory"),draft.factoryName),summary(tr("মেশিন","Machine"),draft.machineName),
      summary(tr("পণ্যের বিবরণ","Product details"),draft.productDetails),summary(tr("শুরু","Starts"),draft.startAt),
      summary(tr("শেষ","Ends"),draft.endAt),summary(tr("সময়কাল","Duration"),draft.durationCount+" "+(draft.durationUnit==="daily"?tr("দিন","days"):tr("ঘণ্টা","hours"))),
      summary(tr("প্রযোজ্য rate","Applied rate"),money(draft.appliedRate)+" / "+(draft.rateUnit==="daily"?tr("দিন","day"):tr("ঘণ্টা","hour"))),
      summary(tr("অপারেটর ফি","Operator fee"),money(draft.operatorFee)),summary(tr("আনুমানিক মোট","Estimated total"),money(draft.estimatedTotal))
    ]),
    btn(tr("ডেমো বুকিং নিশ্চিত করুন","Confirm demo booking"),()=>{
      completedBooking={...pendingBookingDraft,reference:"SS-PREVIEW-01",status:"Preview only"};
      pendingBookingDraft=null;navigate("/confirmation/demo");
    },"btn btn-primary"),
    link(tr("তথ্য পরিবর্তন করুন","Edit details"),"/book/"+encodeURIComponent(draft.factoryId)+"/"+encodeURIComponent(draft.machineId),"text-link"),
    link(tr("← Search-এ ফিরুন","← Back to search"),"/factories","text-link")
  ]));
}
async function confirmationPage(root) {
  const booking=completedBooking;
  if(!booking){root.append(emptyState(tr("এই confirmation শুধু বর্তমান demo flow-তে দেখা যায়","This confirmation is available only in the current demo flow"),tr("Demo refresh করলে temporary state reset হয়।","Refreshing the demo resets temporary state."),link(tr("কারখানা খুঁজুন","Browse factories"),"/factories")));return;}
  root.append(n("section",{class:"confirmation-panel"},[
    n("span",{class:"confirmation-icon",text:"✓"}),n("span",{class:"eyebrow",text:"PROTOTYPE PREVIEW"}),
    n("h1",{text:tr("ডেমো বুকিং নিশ্চিত হয়েছে","Demo booking confirmed")}),
    n("p",{text:tr("এটি frontend-only preview। কোনো request পাঠানো, payment নেওয়া বা data save করা হয়নি।","Frontend-only preview. No request was sent, no payment was taken and no data was saved.")}),
    n("div",{class:"booking-reference"},[n("small",{text:"PREVIEW REFERENCE"}),n("strong",{text:booking.reference})]),
    n("div",{class:"booking-summary-grid"},[
      summary(tr("কারখানা","Factory"),booking.factoryName),summary(tr("মেশিন","Machine"),booking.machineName),
      summary(tr("পণ্যের বিবরণ","Product details"),booking.productDetails),summary(tr("সময়কাল","Duration"),booking.durationCount+" "+(booking.durationUnit==="daily"?tr("দিন","days"):tr("ঘণ্টা","hours"))),
      summary(tr("শুরু","Starts"),new Date(booking.startAt).toLocaleString()),summary(tr("আনুমানিক মূল্য","Estimated price"),money(booking.estimatedTotal)),
      summary(tr("স্ট্যাটাস","Status"),tr("শুধু Preview","Preview only"))
    ]),
    link(tr("আবার মেশিন খুঁজুন","Find another machine"),"/factories","btn btn-primary"),
    link(tr("কারখানা মালিক হিসেবে listing দিন","List a machine as an owner"),"/owner-listing","text-link")
  ]));
}
function summary(label,value){return n("div",{class:"summary-item"},[n("span",{text:label}),n("strong",{text:String(value)})]);}

async function ownerDashboard(root,user) {
  const [factoryRows,allBookings]=await Promise.all([api.factories.list({ownerId:user.id}),api.bookings.listAll()]);
  const factories=await Promise.all(factoryRows.map(row=>api.factories.get(row.id)));
  const mine=allBookings.filter(item=>item.ownerId===user.id);
  root.append(pageHead("OWNER WORKSPACE",tr("কারখানা মালিক ড্যাশবোর্ড","Factory owner dashboard"),tr("আপনার listing, machine এবং incoming demo requests পরিচালনা করুন।","Manage your listings, machines and incoming demo requests.")),demoNote());
  root.append(n("div",{class:"dashboard-grid"},[
    stat(tr("আমার কারখানা","My factories"),factories.length),
    stat(tr("বুকিং অনুরোধ","Booking requests"),mine.filter(b=>b.status==="requested").length),
    stat(tr("গৃহীত বুকিং","Accepted bookings"),mine.filter(b=>b.status==="accepted").length)
  ]));
  root.append(n("div",{class:"section-actions"},[link(tr("+ নতুন কারখানা যোগ করুন","+ Add a factory"),"/post-factory","btn btn-primary"),link(tr("সব বুকিং","All bookings"),"/bookings","btn btn-outline")]));
  root.append(n("h2",{class:"subsection-title",text:tr("আমার কারখানা","My factories")}));
  if(factories.length)root.append(n("div",{class:"owner-list"},factories.map(factory=>{
    const machineRows=(factory.machines||[]).map(machine=>n("div",{class:"owner-machine-row"},[
      n("div",{},[n("strong",{text:machine.name||machine.type}),n("small",{text:(machine.active!==false?tr("Available","Available"):tr("Unavailable","Unavailable"))+" · "+money(machine.hourlyRate)+"/hr · "+money(machine.dailyRate||machine.hourlyRate*7)+"/day"})]),
      n("div",{class:"owner-card-actions"},[
        link(tr("Edit","Edit"),"/edit-machine/"+factory.id+"/"+machine.id,"text-link"),
        btn(tr("Remove demo","Remove demo"),async()=>{if(!confirm(tr("এই demo machine মুছে ফেলবেন?","Remove this demo machine?")))return;try{await api.machines.remove(machine.id);toast(tr("মেশিন মুছে ফেলা হয়েছে।","Demo machine removed."),"success");window.dispatchEvent(new Event("hashchange"));}catch(error){toast(error.message,"error");}},"btn btn-outline")
      ])
    ]));
    return n("article",{class:"owner-list-card owner-factory-card"},[
      n("div",{},[n("h3",{text:factory.name}),n("p",{text:factory.area+" · "+(factory.machines?.length||0)+" "+tr("টি মেশিন","machines")})]),
      statusLabel(factory.status),
      n("div",{class:"owner-card-actions"},[
        link(tr("Preview ↗","Preview ↗"),"/factory/"+factory.id,"text-link"),
        link(tr("Edit factory","Edit factory"),"/edit-factory/"+factory.id,"text-link"),
        link(tr("+ মেশিন যোগ করুন","+ Add machine"),"/post-machine/"+factory.id,"text-link"),
        btn(tr("Remove factory","Remove factory"),async()=>{if(!confirm(tr("এই demo factory ও এর machines মুছে ফেলবেন?","Remove this demo factory and its machines?")))return;try{await api.factories.remove(factory.id);toast(tr("Demo factory removed.","Demo factory removed."),"success");window.dispatchEvent(new Event("hashchange"));}catch(error){toast(error.message,"error");}},"btn btn-outline")
      ]),
      n("div",{class:"owner-machine-list"},machineRows)
    ]);
  })));
  else root.append(emptyState(tr("এখনো কারখানা যোগ করেননি","No factories yet"),tr("প্রথম factory listing তৈরি করুন।","Create your first factory listing."),link(tr("কারখানা যোগ করুন","Add a factory"),"/post-factory","btn btn-primary")));
  root.append(n("h2",{class:"subsection-title",text:tr("Incoming demo booking requests","Incoming demo booking requests")}));
  if(mine.length)root.append(n("div",{class:"booking-list"},mine.map(booking=>bookingCard(booking,true))));
  else root.append(emptyState(tr("কোনো booking request নেই","No booking requests"),tr("নতুন demo request এলে এখানে দেখা যাবে।","New demo requests will appear here.")));
}
function bookingCard(booking,ownerActions=false) {
  const card=n("article",{class:"booking-card"},[
    n("div",{class:"booking-card-head"},[n("strong",{text:booking.reference||booking.id}),statusLabel(booking.status)]),
    n("h3",{text:booking.factoryName||"Demo factory"}),
    n("p",{text:booking.machineName||"Demo machine"}),
    n("div",{class:"booking-card-meta"},[
      summary(tr("তারিখ","Date"),new Date(booking.startAt).toLocaleString()),
      summary(tr("সময়কাল","Duration"),booking.durationHours+"h"),
      summary(tr("আনুমানিক মূল্য","Estimate"),money(booking.estimatedTotal))
    ]),
    link(tr("বিস্তারিত","Details"),"/booking/"+booking.id,"text-link")
  ]);
  if(ownerActions)card.prepend(n("p",{class:"booking-buyer",text:tr("ক্রেতা: ","Buyer: ")+(booking.buyerName||"Demo Entrepreneur")+(booking.buyerEmail?" · "+booking.buyerEmail:"")}));
  if(ownerActions&&booking.status==="requested") {
    const actions=n("div",{class:"booking-actions"},[
      btn(tr("Accept demo","Accept demo"),async()=>{await api.bookings.accept(booking.id);toast(tr("ডেমো request accepted","Demo request accepted"),"success");window.dispatchEvent(new Event("hashchange"));},"btn btn-primary"),
      btn(tr("Reject","Reject"),async()=>{const reason=prompt(tr("প্রত্যাখ্যানের কারণ (ডেমো)","Rejection reason (demo)"));if(reason===null||!reason.trim()){toast(tr("প্রত্যাখ্যানের কারণ লিখুন।","Enter a rejection reason."),"error");return;}await api.bookings.reject(booking.id,reason.trim());toast(tr("ডেমো request rejected","Demo request rejected"),"success");window.dispatchEvent(new Event("hashchange"));},"btn btn-outline")
    ]);
    card.append(actions);
  } else if(ownerActions&&booking.status==="accepted") {
    card.append(n("div",{class:"booking-actions"},[
      btn(tr("Mark completed (demo)","Mark completed (demo)"),async()=>{await api.bookings.complete(booking.id);toast(tr("Demo booking completed","Demo booking completed"),"success");window.dispatchEvent(new Event("hashchange"));},"btn btn-primary")
    ]));
  }
  return card;
}



async function editFactoryPage(root,params,user) {
  const factory=await api.factories.get(params.id);
  if(!factory||factory.ownerId!==user.id){root.append(emptyState(tr("কারখানা পাওয়া যায়নি","Factory not found"),tr("শুধু নিজের demo factory সম্পাদনা করা যাবে।","You can edit only your own demo factory."),link(tr("ড্যাশবোর্ড","Dashboard"),"/dashboard")));return;}
  const name=input("name","text",{required:"",maxlength:"80",value:factory.name});
  const area=select("area",[["Mirpur","Mirpur"],["Gazipur","Gazipur"],["Narayanganj","Narayanganj"]],factory.area);
  const address=input("address","text",{required:"",value:factory.address||""});
  const description=n("textarea",{name:"description",required:"",maxlength:"300"},factory.description||"");
  const form=n("form",{class:"owner-form"},[field(tr("কারখানার নাম","Factory name"),name),field(tr("এলাকা","Location"),area),field(tr("ঠিকানা","Address"),address),field(tr("বিবরণ","Description"),description),demoNote(),n("button",{type:"submit",class:"btn btn-primary",text:tr("পরিবর্তন সংরক্ষণ করুন","Save changes")})]);
  form.addEventListener("submit",async event=>{event.preventDefault();if(!form.reportValidity())return;await api.factories.update(factory.id,{name:name.value.trim(),area:area.value,address:address.value.trim(),description:description.value.trim()});toast(tr("Factory demo তথ্য আপডেট হয়েছে।","Demo factory updated."),"success");navigate("/factory/"+factory.id);});
  root.append(pageHead("OWNER · EDIT FACTORY",tr("কারখানার তথ্য সম্পাদনা","Edit factory information"),factory.name),form);
}
async function editMachinePage(root,params,user) {
  const factory=await api.factories.get(params.factoryId);
  const machine=(factory?.machines||[]).find(m=>m.id===params.machineId);
  if(!factory||factory.ownerId!==user.id||!machine){root.append(emptyState(tr("মেশিন পাওয়া যায়নি","Machine not found"),tr("শুধু নিজের কারখানার মেশিন সম্পাদনা করা যাবে।","You can edit machines belonging to your factory."),link(tr("ড্যাশবোর্ড","Dashboard"),"/dashboard")));return;}
  const name=input("name","text",{value:machine.name||machine.type,required:""});
  const type=select("type",[["Industrial Sewing Machine","Sewing"],["Digital Printing Machine","Printing"],["Packaging Machine","Packaging"],["CNC Cutting Machine","CNC"],["Embroidery Machine","Embroidery"],["Laser Engraver","Laser"]],machine.type);
  const specs=n("textarea",{name:"specs",required:""},machine.specs||"");
  const hourly=input("hourly","number",{required:"",min:"1",value:String(machine.hourlyRate)});
  const daily=input("daily","number",{required:"",min:"1",value:String(machine.dailyRate||machine.hourlyRate*7)});
  const operator=input("operator","number",{required:"",min:"0",value:String(machine.operatorFee||0)});
  const availability=select("availability",[["yes",tr("Available","Available")],["no",tr("Unavailable","Unavailable")]],machine.active===false?"no":"yes");
  const form=n("form",{class:"owner-form"},[field(tr("মেশিনের নাম","Machine name"),name),field(tr("ক্যাটাগরি","Category"),type),field(tr("Specifications","Specifications"),specs),n("div",{class:"form-grid-two"},[field(tr("Hourly rate (৳)","Hourly rate (BDT)"),hourly),field(tr("Daily rate (৳)","Daily rate (BDT)"),daily)]),field(tr("Operator fee (৳)","Operator fee (BDT)"),operator),field(tr("Availability","Availability"),availability),demoNote(),n("button",{type:"submit",class:"btn btn-primary",text:tr("মেশিন আপডেট করুন","Update machine")})]);
  form.addEventListener("submit",async event=>{event.preventDefault();if(!form.reportValidity())return;await api.machines.update(machine.id,{name:name.value.trim(),type:type.value,typeBn:type.options[type.selectedIndex].text,specs:specs.value.trim(),hourlyRate:Number(hourly.value),dailyRate:Number(daily.value),operatorFee:Number(operator.value),active:availability.value==="yes"});toast(tr("মেশিন demo তথ্য আপডেট হয়েছে।","Demo machine updated."),"success");navigate("/factory/"+factory.id);});
  root.append(pageHead("OWNER · EDIT MACHINE",tr("মেশিন সম্পাদনা","Edit machine"),factory.name),form);
}
function ownerListingPage(root) {
  const factoryName=input("factoryName","text",{required:"",maxlength:"80",placeholder:"Mirpur Creative Works"});
  const area=select("area",[["Mirpur","Mirpur"],["Gazipur","Gazipur"],["Narayanganj","Narayanganj"]],"Mirpur");
  const machineName=input("machineName","text",{required:"",placeholder:"Industrial Sewing Machine"});
  const category=select("category",[["Industrial Sewing Machine","Sewing"],["Digital Printing Machine","Printing"],["Packaging Machine","Packaging"],["CNC Cutting Machine","CNC"],["Embroidery Machine","Embroidery"],["Laser Engraver","Laser"]],"Industrial Sewing Machine");
  const specs=n("textarea",{name:"specs",required:"",maxlength:"400",placeholder:tr("মেশিনের ক্ষমতা, মডেল ও condition","Machine capacity, model and condition")});
  const hourly=input("hourly","number",{required:"",min:"1",value:"250"});
  const daily=input("daily","number",{required:"",min:"1",value:"1500"});
  const form=n("form",{class:"owner-form"},[
    n("h2",{text:tr("কারখানার তথ্য","Factory details")}),
    field(tr("কারখানার নাম","Factory name"),factoryName),field(tr("এলাকা","Location"),area),
    n("hr"),n("h2",{text:tr("মেশিনের তথ্য","Machine details")}),
    field(tr("মেশিনের নাম","Machine name"),machineName),field(tr("ক্যাটাগরি","Category"),category),
    field(tr("Specifications","Specifications"),specs),
    n("div",{class:"form-grid-two"},[field(tr("ঘণ্টাপ্রতি মূল্য (৳)","Hourly rate (BDT)"),hourly),field(tr("দৈনিক মূল্য (৳)","Daily rate (BDT)"),daily)]),
    demoNote(tr("Prototype preview, no real data is saved. ফর্মের তথ্য কোথাও পাঠানো বা সংরক্ষণ করা হয় না।","Prototype preview, no real data is saved. Form values are not sent or stored.")),
    n("button",{type:"submit",class:"btn btn-primary",text:tr("কারখানা যুক্ত করুন ↗","List your machine ↗")})
  ]);
  form.addEventListener("submit",event=>{
    event.preventDefault();if(!form.reportValidity())return;
    const success=n("section",{class:"confirmation-panel owner-success"},[
      n("span",{class:"confirmation-icon",text:"✓"}),
      n("span",{class:"eyebrow",text:"OWNER LISTING · PREVIEW ONLY"}),
      n("h1",{text:tr("Listing preview তৈরি হয়েছে","Listing preview created")}),
      n("p",{text:tr("ধন্যবাদ। এটি শুধু একটি visual success state—আপনার তথ্য কোথাও পাঠানো বা সংরক্ষণ করা হয়নি।","Thanks. This is a visual success state only—your details were not sent or saved anywhere.")}),
      summary(tr("কারখানা","Factory"),factoryName.value.trim()),
      summary(tr("এলাকা","Location"),area.value),
      summary(tr("মেশিন","Machine"),machineName.value.trim()),
      summary(tr("ক্যাটাগরি","Category"),category.value),
      summary(tr("ঘণ্টাপ্রতি মূল্য","Hourly rate"),money(hourly.value)),
      summary(tr("দৈনিক মূল্য","Daily rate"),money(daily.value)),
      link(tr("আবার listing দিন","Create another preview"),"/owner-listing","btn btn-primary"),
      link(tr("মেশিন খুঁজুন","Find machines"),"/factories","text-link")
    ]);
    form.replaceWith(success);
  });
  root.append(pageHead("FACTORY OWNER · STATIC PREVIEW",tr("কারখানা ও মেশিন তালিকাভুক্ত করুন","List your factory and machine"),tr("একটি ছোট owner-side form পূরণ করে preview দেখুন।","Complete a short owner-side form and preview the result.")),demoNote(tr("Prototype preview, no real data is saved.","Prototype preview, no real data is saved.")),form);
}
async function postFactoryPage(root,user) {
  const factoryName=input("factoryName","text",{required:"",maxlength:"80",placeholder:"Mirpur Creative Works"});
  const area=select("area",[["Mirpur","Mirpur"],["Gazipur","Gazipur"],["Narayanganj","Narayanganj"]],"Mirpur");
  const address=input("address","text",{required:"",placeholder:"Mirpur, Dhaka"});
  const description=n("textarea",{name:"description",required:"",maxlength:"300",placeholder:tr("কারখানার সংক্ষিপ্ত বিবরণ","Short factory description")});
  const machineName=input("machineName","text",{required:"",placeholder:"Industrial Sewing Machine"});
  const category=select("category",[["Industrial Sewing Machine","Sewing"],["Digital Printing Machine","Printing"],["Packaging Machine","Packaging"],["CNC Cutting Machine","CNC"],["Embroidery Machine","Embroidery"],["Laser Engraver","Laser"]],"Industrial Sewing Machine");
  const specs=n("textarea",{name:"specs",required:"",placeholder:tr("ক্ষমতা, মডেল, condition ইত্যাদি","Capacity, model, condition, etc.")});
  const hourly=input("hourly","number",{required:"",min:"1",max:"100000",value:"250"});
  const daily=input("daily","number",{required:"",min:"1",max:"1000000",value:"1500"});
  const availability=select("availability",[["yes",tr("Available","Available")],["no",tr("Currently unavailable","Currently unavailable")]],"yes");
  const form=n("form",{class:"owner-form"},[
    n("h2",{text:tr("১. কারখানার তথ্য","1. Factory information")}),
    field(tr("কারখানার নাম","Factory name"),factoryName),
    field(tr("এলাকা","Location"),area),
    field(tr("ঠিকানা","Address"),address),
    field(tr("বিবরণ","Description"),description),
    n("hr"),
    n("h2",{text:tr("২. প্রথম মেশিন যোগ করুন","2. Add your first machine")}),
    field(tr("মেশিনের নাম","Machine name"),machineName),
    field(tr("ক্যাটাগরি","Category"),category),
    field(tr("Specifications","Specifications"),specs),
    n("div",{class:"form-grid-two"},[
      field(tr("ঘণ্টাপ্রতি মূল্য (৳)","Hourly rate (BDT)"),hourly),
      field(tr("দৈনিক মূল্য (৳)","Daily rate (BDT)"),daily)
    ]),
    field(tr("Availability","Availability"),availability),
    demoNote(tr("এই listing শুধু এই page session-এর memory-তে থাকবে; Admin demo review-এর জন্য pending হবে।","This listing exists only in this page session's memory and starts as pending for demo admin review.")),
    n("button",{type:"submit",class:"btn btn-primary",text:tr("ডেমো listing তৈরি করুন ↗","Create demo listing ↗")})
  ]);
  form.addEventListener("submit",async event=>{
    event.preventDefault();if(!form.reportValidity())return;
    const factory=await api.factories.create({
      ownerId:user.id,name:factoryName.value.trim(),area:area.value,address:address.value.trim(),
      description:description.value.trim(),status:"pending",verified:false,
      coverPhoto:"assets/factories/warehouse-floor.svg",photos:["assets/factories/warehouse-floor.svg"]
    });
    await api.machines.create({
      factoryId:factory.id,name:machineName.value.trim(),type:category.value,typeBn:category.options[category.selectedIndex].text,
      model:"SS-DEMO-"+String(Date.now()).slice(-5),specs:specs.value.trim(),hourlyRate:Number(hourly.value),
      dailyRate:Number(daily.value),operatorFee:0,minHours:1,active:availability.value==="yes",
      image:"assets/factories/industrial-sewing.svg"
    });
    toast(tr("ডেমো listing তৈরি হয়েছে।","Demo listing created."),"success");
    navigate("/factory/"+factory.id);
  });
  root.append(pageHead("OWNER · ADD LISTING",tr("কারখানা ও মেশিন যোগ করুন","Add factory & machine"),tr("একটি sample listing তৈরি করুন; এটি admin demo review-তে যাবে।","Create a sample listing; it will appear in the admin demo review queue.")),form);
}

async function postMachinePage(root,params,user) {
  const factory=await api.factories.get(params.factoryId);
  if(!factory||factory.ownerId!==user.id){root.append(emptyState(tr("কারখানা পাওয়া যায়নি","Factory not found"),tr("শুধু নিজের demo factory-তে মেশিন যোগ করা যাবে।","You can add machines only to your own demo factory."),link(tr("ড্যাশবোর্ড","Dashboard"),"/dashboard")));return;}
  const name=input("machineName","text",{required:"",placeholder:"Industrial Sewing Machine"});
  const category=select("category",[["Industrial Sewing Machine","Sewing"],["Digital Printing Machine","Printing"],["Packaging Machine","Packaging"],["CNC Cutting Machine","CNC"],["Embroidery Machine","Embroidery"],["Laser Engraver","Laser"]],"Industrial Sewing Machine");
  const specs=n("textarea",{name:"specs",required:"",placeholder:tr("মডেল, ক্ষমতা, condition","Model, capacity and condition")});
  const hourly=input("hourly","number",{required:"",min:"1",value:"250"});
  const daily=input("daily","number",{required:"",min:"1",value:"1500"});
  const availability=select("availability",[["yes",tr("Available","Available")],["no",tr("Unavailable","Unavailable")]],"yes");
  const form=n("form",{class:"owner-form"},[
    n("h2",{text:factory.name}),
    field(tr("মেশিনের নাম","Machine name"),name),
    field(tr("ক্যাটাগরি","Category"),category),
    field(tr("Specifications","Specifications"),specs),
    n("div",{class:"form-grid-two"},[
      field(tr("ঘণ্টাপ্রতি মূল্য (৳)","Hourly rate (BDT)"),hourly),
      field(tr("দৈনিক মূল্য (৳)","Daily rate (BDT)"),daily)
    ]),
    field(tr("Availability","Availability"),availability),
    demoNote(),
    n("button",{type:"submit",class:"btn btn-primary",text:tr("ডেমো মেশিন যোগ করুন","Add demo machine")})
  ]);
  form.addEventListener("submit",async event=>{
    event.preventDefault();if(!form.reportValidity())return;
    await api.machines.create({
      factoryId:factory.id,type:category.value,typeBn:category.options[category.selectedIndex].text,
      model:"SS-DEMO-"+String(Date.now()).slice(-5),name:name.value.trim(),specs:specs.value.trim(),
      hourlyRate:Number(hourly.value),dailyRate:Number(daily.value),operatorFee:0,minHours:1,
      active:availability.value==="yes",image:"assets/factories/industrial-sewing.svg"
    });
    toast(tr("মেশিন যোগ হয়েছে।","Demo machine added."),"success");
    navigate("/factory/"+factory.id);
  });
  root.append(pageHead("OWNER · ADD MACHINE",tr("কারখানায় মেশিন যোগ করুন","Add a machine to your factory"),tr("এই মেশিনটি আপনার demo factory listing-এ যুক্ত হবে।","This machine will be added to your demo factory listing.")),form);
}

async function bookingsPage(root,user) {
  const rows=await api.bookings.listAll();
  const visible=user.role==="admin"?rows:rows.filter(b=>user.role==="owner"?b.ownerId===user.id:b.buyerId===user.id);
  root.append(pageHead("BOOKING MANAGEMENT",tr("বুকিং ব্যবস্থাপনা","Booking management"),tr("সব status, rental date, machine ও estimated price এক জায়গায় দেখুন।","Review booking status, rental dates, machines and estimated prices.")),demoNote());
  const filters=select("status",[
    ["all",tr("সব স্ট্যাটাস","All statuses")],["requested",tr("Pending","Pending")],["accepted",tr("Accepted","Accepted")],["rejected",tr("Rejected","Rejected")],["completed",tr("Completed","Completed")],["cancelled",tr("Cancelled","Cancelled")]
  ],"all");
  const list=n("div",{class:"booking-list"});
  const draw=()=> {
    const subset=visible.filter(b=>filters.value==="all"||b.status===filters.value);
    list.replaceChildren(...subset.map(b=>bookingCard(b,user.role==="owner")));
    if(!subset.length)list.append(emptyState(tr("এই filter-এ বুকিং নেই","No bookings in this filter"),tr("অন্য status বেছে দেখুন।","Try another status.")));
  };
  filters.addEventListener("change",draw);
  root.append(field(tr("স্ট্যাটাস অনুযায়ী filter","Filter by status"),filters),list);draw();
}
async function bookingDetailPage(root,params) {
  const user=await api.auth.getSession();
  const booking=await api.bookings.get(params.id);
  if(!booking||!user||(user.role==="owner"?booking.ownerId!==user.id:user.role==="buyer"?booking.buyerId!==user.id:user.role!=="admin")){
    root.append(emptyState(tr("বুকিং পাওয়া যায়নি","Booking not found"),tr("এই demo booking আপনার role-এর জন্য উপলভ্য নয়।","This demo booking is not available to your selected role."),link(tr("বুকিং তালিকা","Booking history"),"/bookings")));return;
  }
  const buyer=booking.buyerName?null:await api.auth.getUser(booking.buyerId);
  const buyerName=booking.buyerName||buyer?.name||"Demo Entrepreneur";
  const buyerEmail=booking.buyerEmail||buyer?.email||"buyer@demo.com";
  root.append(pageHead("BOOKING DETAIL",booking.reference||booking.id,tr("শুধু demo booking record।","Demo booking record only.")),demoNote(),n("section",{class:"content-card booking-detail"},[
    statusLabel(booking.status),summary(tr("Booking reference","Booking reference"),booking.reference||booking.id),
    summary(tr("কারখানা","Factory"),booking.factoryName),summary(tr("মেশিন","Machine"),booking.machineName),
    summary(tr("শুরুর তারিখ ও সময়","Rental start"),booking.startAt),summary(tr("শেষ","Rental end"),booking.endAt),
    summary(tr("সময়কাল","Duration"),(booking.durationCount||booking.durationHours)+" "+(booking.durationUnit==="daily"?tr("দিন","days"):tr("ঘণ্টা","hours"))),
    summary(tr("প্রযোজ্য rate","Applied rate"),money(booking.appliedRate||booking.hourlyRate)+" / "+(booking.rateUnit==="daily"?tr("দিন","day"):tr("ঘণ্টা","hour"))),
    summary(tr("অপারেটর ফি","Operator fee"),money(booking.operatorFee)),summary(tr("আনুমানিক মূল্য","Estimated price"),money(booking.estimatedTotal)),
    user.role==="owner"?summary(tr("ক্রেতা","Buyer"),buyerName):null,
    user.role==="owner"?summary(tr("ক্রেতার ইমেইল","Buyer email"),buyerEmail):null,
    user.role==="owner"?summary(tr("ক্রেতার ফোন","Buyer phone"),booking.buyerPhone||buyer?.phone||"—"):null,
    booking.reason?n("p",{text:tr("প্রত্যাখ্যানের কারণ: ","Rejection reason: ")+booking.reason}):null
  ]),link(tr("← বুকিং তালিকা","← Booking history"),"/bookings"));
}
async function adminPage(root,user) {
  const [pending,allFactories]=await Promise.all([api.admin.pendingFactories(),api.factories.list()]);
  const reviewed=allFactories.filter(factory=>["approved","rejected"].includes(factory.status));
  root.append(pageHead("ADMIN · DEMO REVIEW",tr("Factory review console","Factory review console"),tr("শুধু synthetic sample listing review করুন। কোনো বাস্তব factory verification হয় না।","Review synthetic sample listings only. No real-world factory verification occurs.")),demoNote());
  root.append(n("div",{class:"dashboard-grid"},[
    stat(tr("Pending review","Pending review"),pending.length),
    stat(tr("Approved demo","Approved demo"),reviewed.filter(f=>f.status==="approved").length),
    stat(tr("Rejected demo","Rejected demo"),reviewed.filter(f=>f.status==="rejected").length)
  ]));
  root.append(n("h2",{class:"subsection-title",text:tr("Pending factory queue","Pending factory queue")}));
  if(!pending.length)root.append(emptyState(tr("Pending listing নেই","No pending listings"),tr("সব demo factory review করা হয়েছে।","All demo factories have been reviewed.")));
  for(const factory of pending) {
    const details=await api.factories.get(factory.id),owner=await api.auth.getUser(factory.ownerId);
    const reason=input("reason-"+factory.id,"text",{placeholder:tr("প্রত্যাখ্যানের কারণ","Rejection reason")});
    root.append(n("article",{class:"admin-review-card"},[
      n("div",{class:"booking-card-head"},[n("h3",{text:factory.name}),statusLabel(factory.status)]),
      n("p",{text:(owner?.name||tr("Owner information unavailable","Owner information unavailable"))+" · "+(owner?.email||"")}),
      n("p",{text:factory.address||factory.area}),n("p",{text:factory.description||""}),
      n("p",{text:(details.machines||[]).length+" "+tr("টি মেশিন","machines")}),
      (details.machines||[]).map(machine=>n("div",{class:"admin-machine-row"},[
        n("strong",{text:machine.name||machine.type}),
        n("span",{text:money(machine.hourlyRate)+" / hr · "+money(machine.dailyRate||machine.hourlyRate*7)+" / day"}),
        n("small",{text:(machine.model||"")+" · "+(machine.specs||"")+" · "+(machine.active!==false?tr("Available","Available"):tr("Unavailable","Unavailable"))})
      ])),
      field(tr("প্রত্যাখ্যানের কারণ","Rejection reason"),reason),
      n("div",{class:"booking-actions"},[
        btn(tr("Approve demo listing","Approve demo listing"),async()=>{await api.admin.approve(factory.id);toast(tr("Demo listing approved","Demo listing approved"),"success");window.dispatchEvent(new Event("hashchange"));},"btn btn-primary"),
        btn(tr("Reject demo listing","Reject demo listing"),async()=>{if(!reason.value.trim()){toast(tr("প্রত্যাখ্যানের কারণ লিখুন।","Enter a rejection reason."),"error");reason.focus();return;}await api.admin.reject(factory.id,reason.value.trim());toast(tr("Demo listing rejected","Demo listing rejected"),"success");window.dispatchEvent(new Event("hashchange"));},"btn btn-outline")
      ])
    ]));
  }
  root.append(n("h2",{class:"subsection-title",text:tr("Reviewed demo listings","Reviewed demo listings")}));
  if(!reviewed.length)root.append(emptyState(tr("এখনো কোনো listing review হয়নি","No reviewed listings yet"),tr("Pending listing approve বা reject করলে এখানে দেখা যাবে।","Approved or rejected demo listings will appear here.")));
  for(const factory of reviewed) {
    const owner=await api.auth.getUser(factory.ownerId);
    root.append(n("article",{class:"owner-list-card admin-history-card"},[
      n("div",{},[n("h3",{text:factory.name}),n("p",{text:(factory.area||"")+" · "+(owner?.name||"Demo owner")+" · "+(owner?.email||"")}),factory.rejectionReason?n("p",{text:tr("কারণ: ","Reason: ")+factory.rejectionReason}):null]),
      statusLabel(factory.status),demoNote(tr("এই status শুধু demo simulation।","This status is only a demo simulation."))
    ]));
  }
}
async function dashboard(root,user) {
  if(user.role==="owner"){await ownerDashboard(root,user);return;}
  if(user.role==="admin"){await adminPage(root,user);return;}
  const rows=await api.bookings.listMine(user.id);
  root.append(pageHead("BUYER WORKSPACE",tr("উদ্যোক্তা ড্যাশবোর্ড","Entrepreneur dashboard"),tr("আপনার machine rental demo bookings ও factory discovery এখান থেকে পরিচালনা করুন।","Manage your machine rental demo bookings and factory discovery here.")),demoNote());
  root.append(n("div",{class:"dashboard-grid"},[
    stat(tr("আমার বুকিং","My bookings"),rows.length),
    stat(tr("Pending","Pending"),rows.filter(b=>b.status==="requested").length),
    stat(tr("Accepted","Accepted"),rows.filter(b=>b.status==="accepted").length)
  ]));
  root.append(n("div",{class:"section-actions"},[link(tr("মেশিন খুঁজুন","Find a machine"),"/factories","btn btn-primary"),link(tr("বুকিং ম্যানেজ করুন","Manage bookings"),"/bookings","btn btn-outline")]));
  if(rows.length)root.append(n("div",{class:"booking-list"},rows.map(b=>bookingCard(b))));
}
async function profilePage(root,user) {
  root.append(pageHead("DEMO PROFILE",user.name,tr("এই পরিচয় শুধু বর্তমান browser session-এর জন্য।","This identity exists only for the current browser session.")),n("section",{class:"content-card"},[
    summary(tr("ভূমিকা","Role"),user.role),summary(tr("ডেমো ইমেইল","Demo email"),user.email),
    demoNote()
  ]));
}

function safeRoute(path,handler) {
  route(path,async(root,params)=>{try{await handler(root,params||{});}catch(error){appError(root,error);}});
}
safeRoute("/",home);
safeRoute("/login",root=>renderLogin(root));
safeRoute("/signup",root=>renderLogin(root));
safeRoute("/factories",factoriesPage);
safeRoute("/owner-listing",ownerListingPage);
safeRoute("/factory/:id",factoryDetail);
safeRoute("/machine/:factoryId/:machineId",machineDetail);
safeRoute("/book/:factoryId/:machineId",bookingPage);
safeRoute("/review-booking",reviewBookingPage);
safeRoute("/confirmation/:id",confirmationPage);
safeRoute("/edit-factory/:id",async(root,params)=>{const user=await requireUser();if(user)await editFactoryPage(root,params,user);});
safeRoute("/edit-machine/:factoryId/:machineId",async(root,params)=>{const user=await requireUser();if(user)await editMachinePage(root,params,user);});
safeRoute("/post-factory",async root=>{const user=await requireUser();if(!user)return;if(user.role!=="owner"){toast(tr("Owner demo role বেছে নিন।","Select the owner demo role first."),"error");navigate("/login");return;}await postFactoryPage(root,user);});
safeRoute("/post-machine/:factoryId",async(root,params)=>{const user=await requireUser();if(!user)return;if(user.role!=="owner"){toast(tr("Owner demo role বেছে নিন।","Select the owner demo role first."),"error");navigate("/login");return;}await postMachinePage(root,params,user);});
safeRoute("/dashboard",async root=>{const user=await requireUser();if(user)await dashboard(root,user);});
safeRoute("/owner",async root=>{const user=await requireUser();if(user){if(user.role!=="owner"){toast(tr("Owner demo role বেছে নিন।","Select the owner demo role first."),"error");navigate("/login");return;}await ownerDashboard(root,user);}});
safeRoute("/bookings",async root=>{const user=await requireUser();if(user)await bookingsPage(root,user);});
safeRoute("/booking/:id",bookingDetailPage);
safeRoute("/admin",async root=>{const user=await requireUser();if(user){if(user.role!=="admin"){toast(tr("Admin demo role প্রয়োজন।","Select the admin demo role first."),"error");navigate("/login");return;}await adminPage(root,user);}});
safeRoute("/profile",async root=>{const user=await requireUser();if(user)await profilePage(root,user);});

async function boot() {
  await api.initialize();
  await initI18n();
  await mountLayout();
  await renderNavbar();
  const languageButton=$("#languageToggle");
  const paintLanguage=()=>{
    if(!languageButton)return;
    const isBn=bn();
    languageButton.innerHTML=isBn?'<span class="lang-choice is-active">বাংলা</span><span class="lang-divider">/</span><span class="lang-choice">EN</span>':'<span class="lang-choice">বাংলা</span><span class="lang-divider">/</span><span class="lang-choice is-active">EN</span>';
    languageButton.setAttribute("aria-label",isBn?"Switch to English":"Switch to Bengali");
  };
  paintLanguage();
  languageButton?.addEventListener("click",async()=>{await setLanguage(bn()?"en":"bn");paintLanguage();window.dispatchEvent(new Event("hashchange"));await renderNavbar();});
  $("#resetDemo")?.addEventListener("click",async()=>{
    if(!confirm(tr("ডেমো ডেটা reset হবে। চালিয়ে যাবেন?","Demo data will reset. Continue?")))return;
    await api.resetDemoData();await renderNavbar();toast(tr("Demo data reset হয়েছে।","Demo data reset."),"success");navigate("/");
  });
  document.addEventListener("ss:language",paintLanguage);
  window.addEventListener("hashchange",()=>renderNavbar());
  await startRouter();
  document.documentElement.dataset.appReady = "true";
}
boot().catch(error=>{console.error(error);const outlet=$("#appView");if(outlet)appError(outlet,error);});
