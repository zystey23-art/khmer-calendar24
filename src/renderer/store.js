import CONFIG from "../config.json";
import { initializeApp } from "firebase/app";
import { initializeAuth, indexedDBLocalPersistence, onAuthStateChanged, signInWithCredential, GoogleAuthProvider, signOut as fbSignOut } from "firebase/auth";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, onSnapshot, setDoc, deleteDoc } from "firebase/firestore";

const LKEY = "khmer-calendar-v3";
const BGKEY = "khmer-calendar-bg-v3";
const DEVKEY = "khmer-calendar-device-v3";
const isMac = /Mac/i.test(navigator.platform || "");
// data saved by the older versions (v1/v2) — kept and brought back
const OLDKEY = "khmer-calendar-wallpaper-v1";
const OLDBG = "khmer-calendar-bg-v1";
const OLDDEV = "khmer-calendar-device-v1";
function mergeMissing(list, extra) {
  const ids = new Set(list.map((t) => t.id)), keys = new Set(list.map((t) => t.date + "|" + t.title));
  return extra.filter((t) => t && t.id && t.date && t.title && !ids.has(t.id) && !keys.has(t.date + "|" + t.title));
}

export const DEFAULT_SETTINGS = { theme: "dk-graphite", textSize: 1.15, dim: 0.35, bg: "dusk", font: "Kantumruy Pro", accent: "blue", glass: 0.4, sound: true, volume: 0.6 };

const SKEYS = ["theme", "textSize", "dim", "bg", "usePhoto", "font", "accent", "glass", "sound", "volume"];
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---------------- state ---------------- */
const listeners = new Set();
export const state = {
  cloudAvailable: !!(CONFIG.firebase && CONFIG.firebase.apiKey),
  authChecked: false,
  user: null,
  tasks: [],
  settings: { ...DEFAULT_SETTINGS },
  background: null,
  device: { side: "center" },
  ready: false,
  syncing: false,
};
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit(changedByUser) { listeners.forEach((fn) => { try { fn(state, changedByUser); } catch (e) { console.error(e); } }); }

/* ---------------- device settings (never synced) ---------------- */
try { Object.assign(state.device, JSON.parse(ls.get(DEVKEY) || ls.get(OLDDEV) || "{}")); } catch (e) {}
export function setDevice(patch) { Object.assign(state.device, patch); ls.set(DEVKEY, JSON.stringify(state.device)); emit(true); }

/* ---------------- local mode ---------------- */
function loadLocal() {
  let db = null;
  try { db = JSON.parse(ls.get(LKEY) || "null"); } catch (e) {}
  if (!db) db = { tasks: [], settings: {} };
  state.tasks = Array.isArray(db.tasks) ? db.tasks : [];
  const s = db.settings || {};
  state.settings = { ...DEFAULT_SETTINGS, ...pick(s, SKEYS) };
  state.background = ls.get(BGKEY) || ls.get(OLDBG) || null;
  saveLocal();
}
function saveLocal() { ls.set(LKEY, JSON.stringify({ tasks: state.tasks, settings: state.settings })); }
function pick(o, keys) { const r = {}; keys.forEach((k) => { if (o[k] !== undefined) r[k] = o[k]; }); return r; }

/* ---------------- cloud mode ---------------- */
let app = null, auth = null, fs = null, unsubs = [], cloudMissing = { settings: false, bg: false };
function stopListeners() { unsubs.forEach((u) => { try { u(); } catch (e) {} }); unsubs = []; }

function startCloud(user) {
  stopListeners();
  state.ready = false; state.syncing = true;
  const base = "users/" + user.uid;
  let gotTasks = false, gotSettings = false, gotBg = false;
  cloudMissing = { settings: false, bg: false };
  const check = () => { if (gotTasks && gotSettings && gotBg && !state.ready) {
      state.ready = true;
      moveLocalToCloud(user);
    } emit(false); };
  unsubs.push(onSnapshot(collection(fs, base + "/tasks"), { includeMetadataChanges: true }, (snap) => {
    state.tasks = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
    state.syncing = snap.metadata.hasPendingWrites;
    gotTasks = true; check();
  }, (err) => { console.error(err); gotTasks = true; check(); }));
  unsubs.push(onSnapshot(doc(fs, base), (snap) => {
    if (!snap.metadata.fromCache) cloudMissing.settings = !(snap.exists() && snap.data().settings);
    const s = (snap.exists() && snap.data().settings) || {};
    state.settings = { ...DEFAULT_SETTINGS, ...pick(s, SKEYS) };
    gotSettings = true; check();
  }, (err) => { console.error(err); gotSettings = true; check(); }));
  unsubs.push(onSnapshot(doc(fs, base + "/meta/background"), (snap) => {
    if (!snap.metadata.fromCache) cloudMissing.bg = !(snap.exists() && snap.data().data);
    state.background = (snap.exists() && snap.data().data) || null;
    gotBg = true; check();
  }, (err) => { console.error(err); gotBg = true; check(); }));
}

// v3.3: tasks added while logged out used to disappear at sign-in. Copy them into the
// Google account; drop each one from this computer only after the server has saved it.
let moving = false;
async function moveLocalToCloud(user) {
  if (moving) return; moving = true;
  try {
    let db = null; try { db = JSON.parse(ls.get(LKEY) || "null"); } catch (e) {}
    // settings and background chosen before login: copy them only if the account has none yet
    try {
      if (cloudMissing.settings && db && db.settings && Object.keys(db.settings).length) {
        const st = { ...DEFAULT_SETTINGS, ...pick(db.settings, SKEYS) };
        await setDoc(doc(fs, "users/" + user.uid), { settings: st }, { merge: true });
      }
      const bg = ls.get(BGKEY) || ls.get(OLDBG);
      if (cloudMissing.bg && bg) await setDoc(doc(fs, "users/" + user.uid + "/meta/background"), { data: bg, at: Date.now() });
    } catch (e) { console.error("move settings", e); }
    const local = db && Array.isArray(db.tasks) ? db.tasks.filter((t) => t && t.id && t.date && t.title) : [];
    if (!local.length) return;
    const toAdd = mergeMissing(state.tasks, local);
    const moved = new Set(local.filter((t) => !toAdd.includes(t)).map((t) => t.id));
    for (const t of toAdd) {
      if (!state.user || state.user.uid !== user.uid) break;
      try { await setDoc(doc(fs, "users/" + user.uid + "/tasks/" + t.id), clean(t)); moved.add(t.id); }
      catch (e) { console.error("move task", e); }
    }
    let cur = null; try { cur = JSON.parse(ls.get(LKEY) || "null"); } catch (e) {}
    if (cur && Array.isArray(cur.tasks) && moved.size) { cur.tasks = cur.tasks.filter((t) => !(t && moved.has(t.id))); ls.set(LKEY, JSON.stringify(cur)); }
  } finally { moving = false; }
}

export const REPEATS = ["weekly", "monthly", "yearly"];
function clean(t) {
  const r = { date: t.date, title: String(t.title || "").slice(0, 200), time: t.time || "", place: t.place || "", note: t.note || "", imp: !!t.imp, done: !!t.done, updated: Date.now() };
  if (REPEATS.includes(t.repeat)) r.repeat = t.repeat;
  if (Array.isArray(t.doneDates) && t.doneDates.length) r.doneDates = t.doneDates.filter((k) => typeof k === "string").slice(-400);
  if (typeof t.remind === "number" && isFinite(t.remind)) r.remind = t.remind;
  return r;
}

export function init() {
  loadLocal();
  window.addEventListener("storage", (e) => {
    if (state.user) return;
    if (e.key === LKEY || e.key === BGKEY) { loadLocal(); emit(false); }
    if (e.key === DEVKEY) { try { Object.assign(state.device, JSON.parse(e.newValue || "{}")); } catch (er) {} emit(false); }
  });
  if (!state.cloudAvailable) { state.authChecked = true; state.ready = true; emit(false); return; }
  try {
    app = initializeApp(CONFIG.firebase);
    auth = initializeAuth(app, { persistence: indexedDBLocalPersistence });
    fs = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  } catch (e) {
    console.error("firebase init", e); state.cloudAvailable = false; state.authChecked = true; state.ready = true; emit(false); return;
  }
  onAuthStateChanged(auth, (user) => {
    state.authChecked = true;
    if (user) {
      state.user = { uid: user.uid, email: user.email, name: user.displayName || user.email, photo: user.photoURL };
      startCloud(user);
    } else {
      state.user = null; stopListeners(); loadLocal(); state.ready = true; emit(false);
    }
  });
}

export async function signInWithIdToken(idToken) {
  const cred = GoogleAuthProvider.credential(idToken);
  await signInWithCredential(auth, cred);
}
export async function signOut() { if (auth) await fbSignOut(auth); }

/* ---------------- mutations ---------------- */
export function addTask(t) {
  const task = { id: uid(), done: false, imp: false, time: "", place: "", note: "", ...t };
  if (!task.repeat) delete task.repeat; if (task.remind == null) delete task.remind;
  if (state.user) { setDoc(doc(fs, "users/" + state.user.uid + "/tasks/" + task.id), clean(task)).catch(console.error); }
  state.tasks = state.tasks.concat([task]); if (!state.user) saveLocal();
  emit(true); return task;
}
export function updateTask(id, patch) {
  const t = state.tasks.find((x) => x.id === id); if (!t) return;
  Object.assign(t, patch);
  if (state.user) setDoc(doc(fs, "users/" + state.user.uid + "/tasks/" + id), clean(t)).catch(console.error); else saveLocal();
  emit(true);
}
export function restoreTask(task) {
  if (!task) return;
  if (state.user) setDoc(doc(fs, "users/" + state.user.uid + "/tasks/" + task.id), clean(task)).catch(console.error);
  state.tasks = state.tasks.filter((x) => x.id !== task.id).concat([task]); if (!state.user) saveLocal();
  emit(true);
}
export function deleteTask(id) {
  state.tasks = state.tasks.filter((x) => x.id !== id);
  if (state.user) deleteDoc(doc(fs, "users/" + state.user.uid + "/tasks/" + id)).catch(console.error); else saveLocal();
  emit(true);
}
export function setSettings(patch) {
  state.settings = { ...state.settings, ...patch };
  if (state.user) setDoc(doc(fs, "users/" + state.user.uid), { settings: state.settings }, { merge: true }).catch(console.error); else saveLocal();
  emit(true);
}
export async function setBackground(dataUrl) {
  state.background = dataUrl || null;
  if (state.user) {
    const ref = doc(fs, "users/" + state.user.uid + "/meta/background");
    if (dataUrl) await setDoc(ref, { data: dataUrl, at: Date.now() }); else await deleteDoc(ref);
  } else {
    if (dataUrl) { if (!ls.set(BGKEY, dataUrl)) throw new Error("too big"); } else ls.del(BGKEY);
  }
  emit(true);
}
export function exportData() { return JSON.stringify({ app: "khmer-calendar", version: 2, at: new Date().toISOString(), tasks: state.tasks, settings: state.settings }, null, 1); }
export function importData(json) {
  const d = JSON.parse(json); if (!d || !Array.isArray(d.tasks)) throw new Error("bad");
  d.tasks.forEach((t) => { if (t && t.date && t.title) { const ex = state.tasks.find((x) => x.id === t.id); if (ex) updateTask(t.id, t); else addTask({ ...t, id: t.id || uid() }); } });
  if (d.settings) setSettings(pick(d.settings, SKEYS));
}
