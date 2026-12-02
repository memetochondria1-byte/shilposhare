import * as local from "./local-adapter.js";
const message=(bn,en)=>local.getLanguage().then(lang=>lang==="bn"?bn:en);
// Future migration: change DATA_MODE to "supabase" and provide the same async contract.
export const DATA_MODE="local";
const adapter = DATA_MODE === "supabase" ? await import("./supabase-adapter.js") : local;
export async function initialize(){await adapter.init();}
export const auth={
  async signUp(input){const email=String(input.email||"").trim().toLowerCase();if((await adapter.listStore("users")).some(u=>u.email===email))throw Error(await message("এই ইমেইলে অ্যাকাউন্ট আছে।","An account with this email already exists."));const user={id:crypto.randomUUID(),name:input.name.trim(),email,phone:input.phone,role:input.role,avatar:"",language:"bn",passwordHash:input.passwordHash,salt:input.salt,createdAt:new Date().toISOString()};await adapter.saveStore("users",user);await adapter.setSession(user);const {passwordHash,...publicUser}=user;return publicUser;},
  async signIn(email,password){const user=(await adapter.listStore("users")).find(u=>u.email===String(email).trim().toLowerCase());if(!user||!user.salt)throw Error(await message("ইমেইল বা পাসওয়ার্ড সঠিক নয়।","The email address or password is incorrect."));const bytes=new TextEncoder().encode(user.salt+String(password));const digest=await crypto.subtle.digest("SHA-256",bytes);const hash=[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,"0")).join("");if(hash!==user.passwordHash)throw Error("ইমেইল বা পাসওয়ার্ড সঠিক নয়।");await adapter.setSession(user);const {passwordHash:_,...publicUser}=user;return publicUser;},
  async signOut(){await adapter.clearSession();return true;},
  async getSession(){const session=await adapter.getSession();if(!session)return null;const {passwordHash:_,...user}=session.user;return user;},
  async updateProfile(id,patch){const user=await adapter.getStore("users",id);if(!user)throw Error(await message("ব্যবহারকারী পাওয়া যায়নি।","User not found."));const updated={...user,...patch,id};await adapter.saveStore("users",updated);const {passwordHash:_,...safe}=updated;return safe;},
  async resetPassword(email){return {ok:true,email,message:await message("ডেমোতে পাসওয়ার্ড রিসেট অনুকরণ করা হয়েছে।","Password reset is simulated in this demo.")};}
};
export const factories={
  async list(filters={}){let rows=await adapter.listStore("factories");if(filters.status)rows=rows.filter(x=>x.status===filters.status);if(filters.ownerId)rows=rows.filter(x=>x.ownerId===filters.ownerId);if(filters.area)rows=rows.filter(x=>x.area===filters.area);return rows;},
  async get(id){const f=await adapter.getStore("factories",id);if(!f)return null;f.machines=await machines.listByFactory(id);return f;},
  async create(data){const row={...data,id:data.id||crypto.randomUUID(),status:"pending",verified:false,createdAt:new Date().toISOString()};await adapter.saveStore("factories",row);return row;},
  async update(id,patch){const old=await adapter.getStore("factories",id);if(!old)throw Error(await message("কারখানা পাওয়া যায়নি।","Factory not found."));const row={...old,...patch,id};await adapter.saveStore("factories",row);return row;},
  async remove(id){await adapter.deleteStore("factories",id);return true;},
  async submitForReview(id){return factories.update(id,{status:"pending",verified:false,submittedAt:new Date().toISOString()});}
};
export const machines={
  async listByFactory(factoryId){return (await adapter.listStore("machines")).filter(m=>m.factoryId===factoryId);},
  async create(data){const row={...data,id:data.id||crypto.randomUUID()};await adapter.saveStore("machines",row);return row;},
  async update(id,patch){const old=await adapter.getStore("machines",id);if(!old)throw Error(await message("মেশিন পাওয়া যায়নি।","Machine not found."));const row={...old,...patch,id};await adapter.saveStore("machines",row);return row;},
  async remove(id){await adapter.deleteStore("machines",id);return true;}
};
export const photos={
  async upload(file){if(!file||!file.type.startsWith("image/"))throw Error(await message("শুধু image file আপলোড করুন।","Please upload an image file."));if(file.size>5*1024*1024)throw Error(await message("ছবির সাইজ সর্বোচ্চ ৫MB হতে পারবে।","The image must be 5 MB or smaller."));const bitmap=await createImageBitmap(file);const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement("canvas");canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.8));if(!blob)throw Error(await message("ছবি প্রসেস করা যায়নি।","The image could not be processed."));const row={id:crypto.randomUUID(),blob,type:"image/jpeg",createdAt:new Date().toISOString()};await adapter.saveStore("photos",row);return {...row,url:URL.createObjectURL(blob)};},
  async get(id){return adapter.getStore("photos",id);},
  async remove(id){await adapter.deleteStore("photos",id);return true;}
};
function crud(name){return {
 async list(...args){const rows=await adapter.listStore(name);return args.length?rows.filter(x=>x.bookingId===args[0]||x.userId===args[0]||x.ownerId===args[0]):rows;},
 async create(data){const row={...data,id:data.id||crypto.randomUUID(),createdAt:new Date().toISOString()};await adapter.saveStore(name,row);return row;}
};}
export const bookings={
 async checkAvailability(machineId,start,end){const rows=await adapter.listStore("bookings");return !rows.some(b=>b.machineId===machineId&&!["cancelled","rejected"].includes(b.status)&&new Date(start)<new Date(b.endAt)&&new Date(end)>new Date(b.startAt));},
 async create(data){if(!await bookings.checkAvailability(data.machineId,data.startAt,data.endAt))throw Error(await message("এই সময়ে মেশিনটি বুক করা আছে।","This machine is already booked for that time."));return crud("bookings").create({...data,status:"requested"});},
 async listMine(userId){return (await adapter.listStore("bookings")).filter(b=>b.buyerId===userId||b.ownerId===userId);},
 async accept(id){return changeBooking(id,{status:"accepted"});},async reject(id,reason){return changeBooking(id,{status:"rejected",reason});},async cancel(id){return changeBooking(id,{status:"cancelled"});},async complete(id){return changeBooking(id,{status:"completed"});},async signNDA(id,signature){return changeBooking(id,{nda:{signature,signedAt:new Date().toISOString()}});}
};
async function changeBooking(id,patch){const old=await adapter.getStore("bookings",id);if(!old)throw Error(await message("বুকিং পাওয়া যায়নি।","Booking not found."));const row={...old,...patch};await adapter.saveStore("bookings",row);return row;}
export const reviews={...crud("reviews"),async listByFactory(factoryId){return (await adapter.listStore("reviews")).filter(r=>r.factoryId===factoryId);}};
export const messages={...crud("messages"),async list(bookingId){return (await adapter.listStore("messages")).filter(m=>m.bookingId===bookingId);},async send(data){return crud("messages").create({...data,sentAt:new Date().toISOString()});}};
export const notifications={...crud("notifications"),async list(userId){return (await adapter.listStore("notifications")).filter(n=>n.userId===userId);},async markRead(id){return changeStore("notifications",id,{read:true});}};
async function changeStore(store,id,patch){const old=await adapter.getStore(store,id);if(!old)return null;const row={...old,...patch};await adapter.saveStore(store,row);return row;}
export const admin={async pendingFactories(){return factories.list({status:"pending"});},async approve(id){return factories.update(id,{status:"approved",verified:true,reviewedAt:new Date().toISOString()});},async reject(id,reason){return factories.update(id,{status:"rejected",verified:false,rejectionReason:reason});},async stats(){const [users,fs,bs]=await Promise.all(["users","factories","bookings"].map(s=>adapter.listStore(s)));return {users:users.length,factories:fs.length,bookings:bs.length,revenue:bs.filter(b=>b.status==="completed").reduce((n,b)=>n+(b.platformFee||0),0)};}};
export const waitlist={async add(data){return crud("waitlist").create(data);}};
export async function resetDemoData(){await adapter.reset();}
export async function getLanguage(){return adapter.getLanguage();}
export async function setLanguage(lang){return adapter.setLanguage(lang);}
