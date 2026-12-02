export const SEED_VERSION = 1;
const image = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;
const places = [
  ["Mirpur","ঢাকা, মিরপুর"],["Gazipur","গাজীপুর"],["Narayanganj","নারায়ণগঞ্জ"]
];
const machineTypes = [
  ["Industrial Sewing Machine","ইন্ডাস্ট্রিয়াল সেলাই মেশিন",220],
  ["Digital Printing Machine","ডিজিটাল প্রিন্টিং মেশিন",420],
  ["Packaging Machine","প্যাকেজিং মেশিন",350],
  ["CNC Cutting Machine","CNC কাটিং মেশিন",680],
  ["Embroidery Machine","এমব্রয়ডারি মেশিন",500],
  ["Laser Engraver","লেজার এনগ্রেভার",600]
];
const photos = [
  image("photo-1581091226825-a6a2a5aee158"),
  image("photo-1567789884554-0b844b597180"),
  image("photo-1581092160562-40aa08e78837")
];
export const DEMO_USERS = [
  {id:"user-owner",name:"Demo Factory Owner",email:"owner@demo.com",phone:"01700000001",role:"owner",avatar:"",language:"bn"},
  {id:"user-buyer",name:"Demo Entrepreneur",email:"buyer@demo.com",phone:"01700000002",role:"buyer",avatar:"",language:"bn"},
  {id:"user-admin",name:"Demo Administrator",email:"admin@demo.com",phone:"01700000003",role:"admin",avatar:"",language:"bn"}
];
export function makeSeedFactories() {
  return Array.from({length:12},(_,i)=>{
    const [area,areaBn]=places[i%3], count=2+(i%3);
    const machines=Array.from({length:count},(_,j)=>{
      const m=machineTypes[(i+j)%machineTypes.length];
      return {id:`machine-${i+1}-${j+1}`,factoryId:`factory-${i+1}`,type:m[0],typeBn:m[1],model:`SS-${100+i*10+j}`,specs:"Industrial grade · Maintained equipment",hourlyRate:m[2]+(i%4)*25,dailyRate:(m[2]+(i%4)*25)*7,weeklyRate:(m[2]+(i%4)*25)*30,operatorFee:100,minHours:2,active:true};
    });
    return {id:`factory-${i+1}`,ownerId:"user-owner",name:[ "Mirpur Stitch & Craft","Gazipur Manufacturing Hub","Narayanganj Production House","Metro Textile Works","Greenfield Engineering","Riverbank Packaging","Precision Works BD","Urban Print Factory","Meghna Machine Studio","Northstar Apparel","SmartPack Industries","Delta CNC Workshop"][i],description:"A well-maintained shared production space for growing brands and small businesses.",descriptionBn:"উদ্যোক্তা ও ছোট ব্যবসার জন্য পরিচ্ছন্ন, রক্ষণাবেক্ষণ করা উৎপাদন স্পেস।",area,address:`${area}, Bangladesh`,latitude:23.8+(i%3)*.04,longitude:90.35+(i%3)*.05,operatorAvailable:i%2===0,status:"approved",verified:true,rating:4.2+(i%8)*.1,reviewCount:8+i,photos:[photos[i%3],photos[(i+1)%3]],coverPhoto:photos[i%3],machines,availability:{},createdAt:new Date(Date.now()-i*86400000).toISOString()};
  });
}
