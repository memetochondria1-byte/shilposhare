import { DEMO_USERS, makeSeedFactories, SEED_VERSION } from "./seed.js";
const DB_NAME="shilposhare-demo", DB_VERSION=1;
const STORES=["users","factories","machines","photos","bookings","reviews","messages","notifications","waitlist","meta"];
const SESSION_KEY="ss_demo_session", LANG_KEY="ss_language";
let dbPromise;
function openDB(){
  if(dbPromise)return dbPromise;
  dbPromise=new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB_NAME,DB_VERSION);
    req.onupgradeneeded=()=>{const db=req.result;for(const name of STORES)if(!db.objectStoreNames.contains(name))db.createObjectStore(name,{keyPath:"id"});};
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });return dbPromise;
}
async function request(store,mode,action){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(store,mode),req=action(tx.objectStore(store));req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);tx.onabort=()=>reject(tx.error);});}
const all=store=>request(store,"readonly",s=>s.getAll());
const get=(store,id)=>request(store,"readonly",s=>s.get(id));
const put=(store,value)=>request(store,"readwrite",s=>s.put(value));
const del=(store,id)=>request(store,"readwrite",s=>s.delete(id));
const uid=prefix=>`${prefix}_${crypto.randomUUID()}`;
const safeSession=()=>{try{return JSON.parse(localStorage.getItem(SESSION_KEY)||"null");}catch{return null;}};
export async function init(){
  await openDB();
  const marker=await get("meta","seed-version");
  if(!marker || marker.value!==SEED_VERSION){
    for(const u of DEMO_USERS){const old=(await all("users")).find(x=>x.email===u.email);if(!old||!old.passwordHash)await put("users",u);}
    const existing=await all("factories");
    const seeded=makeSeedFactories();
    if(!existing.length){
      for(const f of seeded){const {machines,...factory}=f;await put("factories",factory);for(const m of machines)await put("machines",m);}
    }else if(marker?.value===2){
      // Refresh only the bundled demo records; leave user-created factories untouched.
      for(const f of seeded){
        const old=existing.find(row=>row.id===f.id&&row.ownerId==="user-owner");
        if(!old)continue;
        const {machines,...factory}=f;
        await put("factories",{...old,photos:factory.photos,coverPhoto:factory.coverPhoto});
        for(const machine of machines){
          const previous=await get("machines",machine.id);
          if(previous)await put("machines",{...previous,image:machine.image});
        }
      }
    }
    await put("meta",{id:"seed-version",value:SEED_VERSION});
  }
}
export async function listStore(store){return all(store);}
export async function getStore(store,id){return get(store,id);}
export async function saveStore(store,value){return put(store,value);}
export async function deleteStore(store,id){return del(store,id);}
export async function reset(){
  const db=await openDB();await new Promise((resolve,reject)=>{const tx=db.transaction(STORES,"readwrite");STORES.forEach(s=>tx.objectStore(s).clear());tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
  localStorage.removeItem(SESSION_KEY);await init();
}
export async function setSession(user){localStorage.setItem(SESSION_KEY,JSON.stringify({userId:user.id,createdAt:new Date().toISOString()}));}
export async function getSession(){const session=safeSession();if(!session)return null;const user=await get("users",session.userId);return user?{user,createdAt:session.createdAt}:null;}
export async function clearSession(){localStorage.removeItem(SESSION_KEY);}
export async function getLanguage(){return localStorage.getItem(LANG_KEY)||"bn";}
export async function setLanguage(value){localStorage.setItem(LANG_KEY,value==="en"?"en":"bn");return getLanguage();}
export {all,get,put,del,uid};
