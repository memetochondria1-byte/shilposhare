import { DEMO_USERS, makeSeedFactories } from "./seed.js?v=round1-20261203";

const STORES = ["users","factories","machines","photos","bookings","reviews","messages","notifications","waitlist","meta"];
let stores = Object.create(null);
let session = null;
let language = "bn";

function freshState() {
  stores = Object.fromEntries(STORES.map(name => [name, new Map()]));
  DEMO_USERS.forEach(user => stores.users.set(user.id, { ...user, passwordHash: undefined, salt: undefined }));
  for (const seeded of makeSeedFactories()) {
    const { machines, ...factory } = seeded;
    stores.factories.set(factory.id, { ...factory });
    (machines || []).forEach(machine => stores.machines.set(machine.id, { ...machine }));
  }
  const pending = {
    id: "factory-pending-1", ownerId: "user-owner", name: "Dhaka Artisan Works",
    description: "A sample workshop awaiting a demo verification review.",
    descriptionBn: "ডেমো যাচাইয়ের অপেক্ষায় থাকা একটি নমুনা ওয়ার্কশপ।",
    area: "Mirpur", areaBn: "মিরপুর", address: "Mirpur, Dhaka, Bangladesh",
    status: "pending", verified: false, rating: 0, reviewCount: 0,
    coverPhoto: "assets/factories/warehouse-floor.svg", photos: ["assets/factories/warehouse-floor.svg"],
    operatorAvailable: true, createdAt: "2026-12-01T09:00:00.000Z"
  };
  stores.factories.set(pending.id, pending);
  stores.machines.set("machine-pending-1", {
    id: "machine-pending-1", factoryId: pending.id, type: "Packaging Machine",
    typeBn: "প্যাকেজিং মেশিন", model: "SS-PENDING-01",
    specs: "Demo packaging line, 20 units/min", specsBn: "ডেমো প্যাকেজিং লাইন, প্রতি মিনিটে ২০ ইউনিট",
    hourlyRate: 320, dailyRate: 2100, operatorFee: 100, minHours: 2,
    active: true, image: "assets/factories/packaging-line.svg"
  });
  stores.bookings.set("booking-demo-001", {
    id: "booking-demo-001", reference: "SS-DEMO-001", factoryId: "factory-1",
    machineId: "machine-1-1", buyerId: "user-buyer", ownerId: "user-owner",
    factoryName: "Mirpur Stitch & Craft", machineName: "Industrial Sewing Machine",
    startAt: "2026-12-05T09:00:00.000", endAt: "2026-12-05T13:00:00.000",
    durationHours: 4, estimatedTotal: 880, status: "requested",
    createdAt: "2026-12-02T10:00:00.000", demo: true
  });
  session = null;
}
export async function init() { if (!Object.keys(stores).length) freshState(); }
export async function listStore(store) { return [...(stores[store]?.values() || [])]; }
export async function getStore(store, id) { return stores[store]?.get(id) || null; }
export async function saveStore(store, value) {
  if (!stores[store]) stores[store] = new Map();
  stores[store].set(value.id, value);
  return value;
}
export async function deleteStore(store, id) { stores[store]?.delete(id); return true; }
export async function reset() { freshState(); return true; }
export async function setSession(user) { session = user ? { userId: user.id, createdAt: new Date().toISOString() } : null; }
export async function getSession() {
  if (!session) return null;
  const user = await getStore("users", session.userId);
  return user ? { user, createdAt: session.createdAt } : null;
}
export async function clearSession() { session = null; }
export async function getLanguage() { return language; }
export async function setLanguage(value) { language = value === "en" ? "en" : "bn"; return language; }
export const uid = prefix => `${prefix}_${globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2)}`;
export const all = listStore;
export const get = getStore;
export const put = saveStore;
export const del = deleteStore;
