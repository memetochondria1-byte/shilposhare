import * as local from "./local-adapter.js?v=round1-20261203";
const message = (bn, en) => local.getLanguage().then(lang => lang === "bn" ? bn : en);
export const DATA_MODE = "memory";
const adapter = local;
export async function initialize() { await adapter.init(); }

export const auth = {
  async signUp(input) {
    const email = String(input.email || "guest@demo.local").trim().toLowerCase();
    const user = { id: adapter.uid("demo-user"), name: String(input.name || "Demo user").trim(), email, phone: input.phone || "", role: input.role === "owner" ? "owner" : "buyer", avatar: "", language: await adapter.getLanguage(), demo: true };
    await adapter.saveStore("users", user);
    await adapter.setSession(user);
    return user;
  },
  async signIn(email) {
    const user = (await adapter.listStore("users")).find(item => item.email === String(email).trim().toLowerCase());
    if (!user) throw Error(await message("ডেমো প্রোফাইল পাওয়া যায়নি।","Demo profile not found."));
    await adapter.setSession(user);
    return user;
  },
  async signOut() { await adapter.clearSession(); return true; },
  async getSession() { const session = await adapter.getSession(); return session?.user || null; },
  async getUser(id) { return adapter.getStore("users", id); },
  async updateProfile(id, patch) {
    const old = await adapter.getStore("users", id);
    if (!old) throw Error(await message("ব্যবহারকারী পাওয়া যায়নি।","Demo user not found."));
    const updated = { ...old, ...patch, id, demo: true };
    await adapter.saveStore("users", updated);
    return updated;
  },
  async resetPassword() { return { ok: true, message: "Password reset is not part of this frontend demo." }; }
};

export const factories = {
  async list(filters = {}) {
    let rows = await adapter.listStore("factories");
    if (filters.status) rows = rows.filter(x => x.status === filters.status);
    if (filters.ownerId) rows = rows.filter(x => x.ownerId === filters.ownerId);
    if (filters.area) rows = rows.filter(x => x.area === filters.area);
    return rows;
  },
  async get(id) {
    const factory = await adapter.getStore("factories", id);
    if (!factory) return null;
    factory.machines = await machines.listByFactory(id);
    return factory;
  },
  async create(data) {
    const row = { ...data, id: data.id || adapter.uid("factory"), status: "pending", verified: false, demo: true, createdAt: new Date().toISOString() };
    await adapter.saveStore("factories", row);
    return row;
  },
  async update(id, patch) {
    const old = await adapter.getStore("factories", id);
    if (!old) throw Error(await message("কারখানা পাওয়া যায়নি।","Factory not found."));
    const row = { ...old, ...patch, id };
    await adapter.saveStore("factories", row);
    return row;
  },
  async remove(id) {
    const machineRows=await machines.listByFactory(id);
    const activeIds=machineRows.map(m=>m.id);
    const bookings=await adapter.listStore("bookings");
    if(bookings.some(b=>activeIds.includes(b.machineId)&&["requested","accepted"].includes(b.status))) throw Error(await message("চলমান বুকিং থাকা কারখানা মুছবেন না।","Cannot remove a factory with pending or accepted bookings."));
    for(const machine of machineRows) await adapter.deleteStore("machines",machine.id);
    await adapter.deleteStore("factories", id);
    return true;
  },
  async submitForReview(id) { return factories.update(id, { status: "pending", verified: false, submittedAt: new Date().toISOString() }); }
};
export const machines = {
  async listByFactory(factoryId) { return (await adapter.listStore("machines")).filter(machine => machine.factoryId === factoryId); },
  async create(data) { const row = { ...data, id: data.id || adapter.uid("machine"), demo: true }; await adapter.saveStore("machines", row); return row; },
  async update(id, patch) { const old = await adapter.getStore("machines", id); if (!old) throw Error("Machine not found."); const row = { ...old, ...patch, id }; await adapter.saveStore("machines", row); return row; },
  async remove(id) {
    const bookings=await adapter.listStore("bookings");
    if(bookings.some(b=>b.machineId===id&&["requested","accepted"].includes(b.status))) throw Error(await message("চলমান বুকিং থাকা মেশিন মুছবেন না।","Cannot remove a machine with pending or accepted bookings."));
    await adapter.deleteStore("machines", id);
    return true;
  }
};
export const photos = {
  async upload(file) {
    if (!file || !file.type.startsWith("image/")) throw Error(await message("শুধু image file দিন।","Choose an image file."));
    if (file.size > 5 * 1024 * 1024) throw Error(await message("ছবির সাইজ ৫MB-এর কম হতে হবে।","Image must be under 5 MB."));
    const url = URL.createObjectURL(file);
    const row = { id: adapter.uid("photo"), blob: file, type: file.type, url, demo: true };
    await adapter.saveStore("photos", row);
    return row;
  },
  async get(id) { return adapter.getStore("photos", id); },
  async remove(id) { const row = await adapter.getStore("photos", id); if (row?.url) URL.revokeObjectURL(row.url); return adapter.deleteStore("photos", id); }
};
function collection(name) {
  return {
    async list() { return adapter.listStore(name); },
    async create(data) { const row = { ...data, id: data.id || adapter.uid(name), createdAt: new Date().toISOString(), demo: true }; await adapter.saveStore(name, row); return row; }
  };
}
export const bookings = {
  async checkAvailability(machineId, start, end) {
    const rows = await adapter.listStore("bookings");
    return !rows.some(b => b.machineId === machineId && !["cancelled","rejected"].includes(b.status) && new Date(start) < new Date(b.endAt) && new Date(end) > new Date(b.startAt));
  },
  async create(data) {
    if (!await bookings.checkAvailability(data.machineId, data.startAt, data.endAt)) throw Error(await message("এই সময়ে মেশিনটি বুক করা আছে।","This machine is already booked for that time."));
    const row = { ...data, id: adapter.uid("booking"), reference: "SS-DEMO-" + adapter.uid("ref").replace(/[^a-z0-9]/gi,"").slice(-8).toUpperCase(), status: "requested", createdAt: new Date().toISOString(), demo: true };
    await adapter.saveStore("bookings", row);
    return row;
  },
  async listMine(userId) { return (await adapter.listStore("bookings")).filter(b => b.buyerId === userId); },
  async listForOwner(ownerId) { return (await adapter.listStore("bookings")).filter(b => b.ownerId === ownerId); },
  async listAll() { return adapter.listStore("bookings"); },
  async get(id) { return adapter.getStore("bookings", id); },
  async accept(id) { return changeBooking(id, { status: "accepted" }); },
  async reject(id, reason) { return changeBooking(id, { status: "rejected", reason: reason || "Declined in demo" }); },
  async cancel(id) { return changeBooking(id, { status: "cancelled" }); },
  async complete(id) { return changeBooking(id, { status: "completed" }); }
};
async function changeBooking(id, patch) {
  const old = await adapter.getStore("bookings", id);
  if (!old) throw Error(await message("বুকিং পাওয়া যায়নি।","Booking not found."));
  const row = { ...old, ...patch, updatedAt: new Date().toISOString() };
  await adapter.saveStore("bookings", row);
  return row;
}
export const reviews = { ...collection("reviews"), async listByFactory(factoryId) { return (await adapter.listStore("reviews")).filter(r => r.factoryId === factoryId); } };
export const messages = { ...collection("messages"), async list(bookingId) { return (await adapter.listStore("messages")).filter(m => m.bookingId === bookingId); }, async send(data) { return collection("messages").create(data); } };
export const notifications = { ...collection("notifications"), async list(userId) { return (await adapter.listStore("notifications")).filter(n => n.userId === userId); }, async markRead(id) { const row = await adapter.getStore("notifications", id); return row ? adapter.saveStore("notifications", { ...row, read: true }) : null; } };
export const admin = {
  async pendingFactories() { return factories.list({ status: "pending" }); },
  async approve(id) { return factories.update(id, { status: "approved", verified: true, reviewedAt: new Date().toISOString() }); },
  async reject(id, reason) { return factories.update(id, { status: "rejected", verified: false, rejectionReason: reason || "Not approved in demo" }); },
  async stats() {
    const [users, fs, bs] = await Promise.all(["users","factories","bookings"].map(name => adapter.listStore(name)));
    return { users: users.length, factories: fs.length, bookings: bs.length, revenue: bs.filter(b => b.status === "completed").reduce((sum,b) => sum + (b.platformFee || 0), 0) };
  }
};
export const waitlist = collection("waitlist");
export async function resetDemoData() { await adapter.reset(); }
export async function getLanguage() { return adapter.getLanguage(); }
export async function setLanguage(lang) { return adapter.setLanguage(lang); }
