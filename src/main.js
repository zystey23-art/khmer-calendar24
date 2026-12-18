const { app, BrowserWindow, Tray, Menu, nativeImage, ipcMain, screen, globalShortcut, powerMonitor, Notification, shell, protocol, net } = require("electron");
const path = require("path");
const fs = require("fs");
const http = require("http");
const crypto = require("crypto");
const { pathToFileURL } = require("url");
const { execFile } = require("child_process");

const { createUpdater } = require("./updater");
const CONFIG = (() => { try { return require("./config.json"); } catch (e) { return {}; } })();
const IS_WIN = process.platform === "win32";
const IS_MAC = process.platform === "darwin";
const RENDERER = path.join(__dirname, "renderer");
const PAGE = (mode, extra) => "app://calendar/index.html?mode=" + mode + (extra || "");

app.setName("Khmer Calendar");
if (IS_WIN) app.setAppUserModelId("kh.calendar.wallpaper");
if (!app.requestSingleInstanceLock()) { app.quit(); }

protocol.registerSchemesAsPrivileged([{ scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);

let tray = null, editor = null, quick = null, quitting = false;
let wpTimer = null, rendering = false, pendingRender = false, lastData = null;

/* ---------- small settings file (per computer) ---------- */
const SFILE = () => path.join(app.getPath("userData"), "app-settings.json");
function readSettings() { try { return JSON.parse(fs.readFileSync(SFILE(), "utf8")); } catch (e) { return {}; } }
function writeSettings(s) { try { fs.mkdirSync(path.dirname(SFILE()), { recursive: true }); fs.writeFileSync(SFILE(), JSON.stringify(s, null, 1)); } catch (e) {} }
let S = {};

function run(cmd, args) {
  return new Promise((res) => execFile(cmd, args, { windowsHide: true, timeout: 30000 }, (err, stdout, stderr) => res({ err, stdout: String(stdout || ""), stderr: String(stderr || "") })));
}
const psQuote = (s) => "'" + String(s).replace(/'/g, "''") + "'";
const jsQuote = (s) => JSON.stringify(String(s));

/* ---------- system wallpaper ---------- */
async function getCurrentWallpaper() {
  if (IS_WIN) {
    const r = await run("reg", ["query", "HKCU\\Control Panel\\Desktop", "/v", "Wallpaper"]);
    const m = r.stdout.match(/Wallpaper\s+REG_SZ\s+(.*)/i); return m ? m[1].trim() : null;
  }
  if (IS_MAC) {
    const r = await run("osascript", ["-l", "JavaScript", "-e", 'ObjC.import("AppKit"); var u=$.NSWorkspace.sharedWorkspace.desktopImageURLForScreen($.NSScreen.mainScreen); u ? u.path.js : ""']);
    return r.stdout.trim() || null;
  }
  return null;
}
async function setWallpaper(file) {
  if (IS_WIN) {
    const script = [
      "$ErrorActionPreference='Stop'",
      "Set-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop' -Name WallpaperStyle -Value '10'",
      "Set-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop' -Name TileWallpaper -Value '0'",
      "Add-Type -TypeDefinition 'using System.Runtime.InteropServices; public class KhWp { [DllImport(\"user32.dll\", CharSet=CharSet.Unicode, SetLastError=true)] public static extern int SystemParametersInfo(int a, int b, string c, int d); }'",
      "[void][KhWp]::SystemParametersInfo(20, 0, " + psQuote(file) + ", 3)"
    ].join("; ");
    const r = await run("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", script]);
    return !r.err;
  }
  if (IS_MAC) {
    const js = 'ObjC.import("AppKit"); var url=$.NSURL.fileURLWithPath(' + jsQuote(file) + '); var ws=$.NSWorkspace.sharedWorkspace; var sc=$.NSScreen.screens; for (var i=0;i<sc.count;i++){ ws.setDesktopImageURLForScreenOptionsError(url, sc.objectAtIndex(i), $({}), null); } "ok"';
    const r = await run("osascript", ["-l", "JavaScript", "-e", js]);
    return !r.err;
  }
  return false;
}

/* ---------- render calendar → PNG → wallpaper ---------- */
function wallpaperSize() {
  const d = screen.getPrimaryDisplay();
  const w = Math.round(d.size.width * d.scaleFactor), h = Math.round(d.size.height * d.scaleFactor);
  const k = Math.min(1, 3840 / w); return { width: Math.round(w * k), height: Math.round(h * k) };
}
async function renderWallpaper() {
  if (rendering) { pendingRender = true; return; }
  rendering = true;
  let win = null;
  try {
    const { width, height } = wallpaperSize();
    win = new BrowserWindow({ show: false, width: 800, height: 600, frame: false, enableLargerThanScreen: true, skipTaskbar: true, webPreferences: { offscreen: true, backgroundThrottling: false } });
    win.setContentSize(width, height);
    await win.loadURL(PAGE("wallpaper"));
    let ok = false;
    for (let i = 0; i < 40 && !ok; i++) { ok = await win.webContents.executeJavaScript("window.__khIsReady ? window.__khIsReady() : false").catch(() => false); if (!ok) await new Promise((r) => setTimeout(r, 500)); }
    await new Promise((r) => setTimeout(r, 900));
    try { lastData = JSON.parse(await win.webContents.executeJavaScript("window.__khData()")); } catch (e) {}
    if (!S.autoWallpaper) return;
    const img = await Promise.race([win.webContents.capturePage(), new Promise((_, j) => setTimeout(() => j(new Error("capture timeout")), 20000))]);
    if (img.isEmpty()) throw new Error("empty capture");
    const dir = path.join(app.getPath("userData"), "wallpaper");
    fs.mkdirSync(dir, { recursive: true });
    for (const f of fs.readdirSync(dir)) { try { fs.unlinkSync(path.join(dir, f)); } catch (e) {} }
    const file = path.join(dir, "khmer-calendar-" + Date.now() + ".png");
    fs.writeFileSync(file, img.toPNG());
    await setWallpaper(file);
  } catch (e) { console.error("render failed:", e); }
  finally {
    if (win && !win.isDestroyed()) win.destroy();
    rendering = false;
    if (pendingRender) { pendingRender = false; scheduleRender(500); }
  }
}
function scheduleRender(ms) { clearTimeout(wpTimer); wpTimer = setTimeout(renderWallpaper, ms == null ? 1500 : ms); }
function scheduleMidnight() {
  const now = new Date(), next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 30);
  setTimeout(() => { scheduleRender(0); scheduleMidnight(); }, next - now);
}

/* ---------- reminders ---------- */
const pad = (n) => String(n).padStart(2, "0");
const dkey = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
function notify(title, body) {
  if (!Notification.isSupported()) return;
  const n = new Notification({ title, body }); n.on("click", () => showEditor()); n.show();
}
function checkReminders() {
  if (!lastData || !Array.isArray(lastData.tasks)) return;
  const now = new Date(), today = dkey(now), tmr = dkey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  S.notified = S.notified || {}; let changed = false;
  if (now.getHours() >= 6 && S.notified.day !== today) {
    const t = lastData.tasks.filter((x) => !x.done && x.date === today);
    const m = lastData.tasks.filter((x) => !x.done && x.date === tmr && x.imp);
    if (t.length || m.length) {
      const lines = t.map((x) => "• " + (x.time ? x.time + " " : "") + x.title);
      if (m.length) lines.push("ស្អែក: " + m.map((x) => x.title).join(", "));
      notify("ការងារថ្ងៃនេះ (" + t.length + ")", lines.join("\n"));
    }
    S.notified.day = today; changed = true;
  }
  // each task chooses how early to be reminded (minutes before; -1 = never). Older tasks: 30 minutes.
  for (const x of lastData.tasks) {
    if (x.done || !x.time || !x.date) continue;
    const rem = typeof x.remind === "number" && isFinite(x.remind) ? x.remind : 30;
    if (rem < 0) continue;
    const [h, mi] = x.time.split(":").map(Number), [Y, M, D] = x.date.split("-").map(Number);
    const diff = (new Date(Y, M - 1, D, h, mi) - now) / 60000;
    const key = x.id + "@" + x.date + x.time;
    if (diff <= rem && diff > -5 && !S.notified[key]) {
      const when = x.date === today ? "" : x.date === tmr ? "ស្អែក " : x.date + " ";
      notify("⏰ " + x.title, when + "ម៉ោង " + x.time + (x.place ? " · " + x.place : "") + (x.note ? "\n" + x.note : ""));
      S.notified[key] = 1; changed = true;
    }
  }
  if (Object.keys(S.notified).length > 300) { S.notified = { day: S.notified.day }; changed = true; }
  if (changed) writeSettings(S);
}

/* ---------- Google sign-in (system browser + loopback, PKCE) ---------- */
const b64url = (b) => b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
let authServer = null;
function doneHtml(ok) {
  return '<!doctype html><meta charset="utf-8"><title>Khmer Calendar</title><body style="font-family:system-ui,sans-serif;background:#0b1220;color:#eef2f9;display:flex;align-items:center;justify-content:center;height:100vh;margin:0"><div style="text-align:center"><div style="font-size:64px">' + (ok ? "✅" : "⚠️") + '</div><h2>' + (ok ? "ចូលគណនីរួចរាល់!" : "ចូលមិនបាន") + '</h2><p style="color:#98a5bf">' + (ok ? "អាចបិទផ្ទាំងនេះ ហើយត្រឡប់ទៅកម្មវិធី Khmer Calendar វិញ។" : "សូមត្រឡប់ទៅកម្មវិធី ហើយសាកម្ដងទៀត។") + "</p></div></body>";
}
async function googleSignIn() {
  // Google sign-in in the user's normal browser. The id_token comes back to a tiny
  // server on this computer (http://127.0.0.1:53682), which is registered on the
  // project's web OAuth client. No client secret is needed for this flow.
  const o = CONFIG.oauth || {};
  if (!o.clientId) return { error: "not configured" };
  if (authServer) { try { authServer.close(); } catch (e) {} authServer = null; }
  const port = o.redirectPort || 53682;
  const redirect = "http://127.0.0.1:" + port;
  const st = b64url(crypto.randomBytes(16));
  const nonce = b64url(crypto.randomBytes(16));
  const server = http.createServer(); authServer = server;
  try { await new Promise((res, rej) => { server.once("error", rej); server.listen(port, "127.0.0.1", res); }); }
  catch (e) { authServer = null; return { error: "port " + port + " busy" }; }
  const landing = '<!doctype html><meta charset="utf-8"><title>Khmer Calendar</title><body style="font-family:system-ui,sans-serif;background:#0b1220;color:#eef2f9;display:flex;align-items:center;justify-content:center;height:100vh;margin:0"><div id="m">...</div><script>fetch("/cb",{method:"POST",body:location.hash.slice(1)||location.search.slice(1)}).then(function(r){return r.text()}).then(function(t){document.open();document.write(t);document.close();});</script></body>';
  const tokenP = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), 5 * 60 * 1000);
    server.on("request", (req, res) => {
      const u = new URL(req.url, redirect);
      if (req.method === "GET" && u.pathname === "/") { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); res.end(landing); return; }
      if (req.method === "POST" && u.pathname === "/cb") {
        let body = ""; req.on("data", (d) => { body += d; if (body.length > 20000) req.destroy(); });
        req.on("end", () => {
          const q = new URLSearchParams(body);
          const tok = q.get("id_token"); let ok = false;
          if (tok && q.get("state") === st) {
            try { const pl = JSON.parse(Buffer.from(tok.split(".")[1], "base64").toString("utf8")); ok = pl.nonce === nonce && pl.aud === o.clientId; } catch (e) {}
          }
          res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); res.end(doneHtml(ok));
          clearTimeout(timer);
          if (ok) resolve(tok); else reject(new Error(q.get("error") || "sign-in failed"));
        });
        return;
      }
      res.writeHead(404); res.end();
    });
  });
  const url = "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
    client_id: o.clientId, redirect_uri: redirect, response_type: "id_token", scope: "openid email profile",
    nonce, state: st, prompt: "select_account"
  });
  await shell.openExternal(url);
  try { return { idToken: await tokenP }; }
  catch (e) { return { error: e.message }; }
  finally { try { server.close(); } catch (e) {} if (authServer === server) authServer = null; if (editor && !editor.isDestroyed()) { editor.show(); editor.focus(); } }
}

/* ---------- windows ---------- */
const prefs = () => ({ preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true });
function guard(win) {
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("app://")) e.preventDefault(); });
}
function showEditor(dateKey) {
  if (quick && !quick.isDestroyed()) quick.hide();
  if (editor && !editor.isDestroyed()) {
    if (editor.isMinimized()) editor.restore();
    editor.show(); editor.focus(); if (dateKey) editor.webContents.send("select-date", dateKey); return;
  }
  const wa = screen.getPrimaryDisplay().workAreaSize;
  const w = Math.min(1500, Math.round(wa.width * 0.92)), h = Math.min(980, Math.round(wa.height * 0.92));
  editor = new BrowserWindow({ width: w, height: h, minWidth: 980, minHeight: 680, show: false, title: "ប្រតិទិនខ្មែរ", backgroundColor: "#0b1220", autoHideMenuBar: true, icon: path.join(RENDERER, "icon.png"), webPreferences: prefs() });
  editor.setMenuBarVisibility(false); guard(editor);
  editor.loadURL(PAGE("app"));
  editor.once("ready-to-show", () => { editor.show(); editor.focus(); });
  editor.on("close", (e) => { if (!quitting) { e.preventDefault(); editor.hide(); scheduleRender(300); } });
}
function showQuick() {
  const d = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  const W = 800, H = 470;
  if (!quick || quick.isDestroyed()) {
    quick = new BrowserWindow({ width: W, height: H, show: false, frame: false, transparent: true, resizable: false, alwaysOnTop: true, skipTaskbar: true, fullscreenable: false, minimizable: false, maximizable: false, hasShadow: true, backgroundColor: "#00000000", webPreferences: prefs() });
    guard(quick);
    quick.loadURL(PAGE("quick"));
    quick.on("blur", () => { if (quick && !quick.isDestroyed()) quick.hide(); });
    quick.on("close", (e) => { if (!quitting) { e.preventDefault(); quick.hide(); } });
    quick.once("ready-to-show", () => placeAndShow());
  } else placeAndShow();
  function placeAndShow() {
    const x = Math.round(d.workArea.x + (d.workArea.width - W) / 2), y = Math.round(d.workArea.y + d.workArea.height * 0.22);
    quick.setBounds({ x, y, width: W, height: H });
    quick.show(); quick.focus(); quick.webContents.send("select-date", null);
  }
}

/* ---------- tray ---------- */
function trayIcon() {
  if (IS_MAC) { const i = nativeImage.createFromPath(path.join(__dirname, "trayTemplate.png")); i.setTemplateImage(true); return i; }
  return nativeImage.createFromPath(path.join(__dirname, "tray.png"));
}
const KEY_LABEL = IS_MAC ? "Cmd+Option+K" : "Ctrl+Alt+K";

/* ---------- auto-update (GitHub Releases) ---------- */
let updater = null, updToldFor = null;
function updState() { return updater ? { ...updater.state(), enabled: updater.enabled(), current: app.getVersion() } : { status: "off", current: app.getVersion() }; }
function onUpdState(st) {
  if (editor && !editor.isDestroyed()) editor.webContents.send("khcal:update", updState());
  if (tray) tray.setContextMenu(buildMenu());
  if (st.status === "ready" && updToldFor !== st.version) { updToldFor = st.version; notify("⬆ មានកំណែថ្មី " + st.version, "ចុចប៊ូតុង \"ដំឡើងកំណែថ្មី\" ក្នុងកម្មវិធី ឬក្នុងម៉ឺនុយ tray។"); }
}
function installUpdate() {
  if (!updater || !updater.install()) return false;
  quitting = true; setTimeout(() => app.quit(), 300); return true;
}
function buildMenu() {
  const login = app.getLoginItemSettings().openAtLogin;
  return Menu.buildFromTemplate([
    { label: "＋ បន្ថែមការងាររហ័ស   (" + KEY_LABEL + ")", click: showQuick },
    { label: "📅 បើកប្រតិទិន", click: () => showEditor() },
    ...(updater && updater.state().status === "ready" ? [{ type: "separator" }, { label: "⬆ ដំឡើងកំណែថ្មី " + updater.state().version, click: installUpdate }] : []),
    { type: "separator" },
    { label: "ដាក់ប្រតិទិនជា wallpaper", type: "checkbox", checked: !!S.autoWallpaper, click: async (mi) => {
        S.autoWallpaper = mi.checked; writeSettings(S);
        if (S.autoWallpaper) scheduleRender(0); else if (S.originalWallpaper) await setWallpaper(S.originalWallpaper);
        tray.setContextMenu(buildMenu());
      } },
    { label: "ធ្វើ wallpaper ឡើងវិញ", enabled: !!S.autoWallpaper, click: () => scheduleRender(0) },
    { label: "បើកដោយខ្លួនឯង ពេលបើកកុំព្យូទ័រ", type: "checkbox", checked: login, click: (mi) => { setLogin(mi.checked); tray.setContextMenu(buildMenu()); } },
    { type: "separator" },
    { label: "បិទកម្មវិធី (ដាក់ wallpaper ចាស់វិញ)", click: async () => { if (S.originalWallpaper) await setWallpaper(S.originalWallpaper); S.autoWallpaper = false; writeSettings(S); quitting = true; app.quit(); } },
    { label: "បិទកម្មវិធី", click: () => { quitting = true; app.quit(); } }
  ]);
}
function setLogin(on) {
  try { if (IS_MAC) app.setLoginItemSettings({ openAtLogin: on, openAsHidden: true }); else app.setLoginItemSettings({ openAtLogin: on, args: ["--hidden"] }); } catch (e) {}
}

/* ---------- lifecycle ---------- */
app.on("second-instance", () => showEditor());
app.on("before-quit", () => { quitting = true; });
app.on("window-all-closed", () => { /* keep running in the tray */ });
app.on("activate", () => showEditor());

app.whenReady().then(async () => {
  protocol.handle("app", (req) => {
    const u = new URL(req.url);
    let p = decodeURIComponent(u.pathname); if (!p || p === "/") p = "/index.html";
    const file = path.normalize(path.join(RENDERER, p));
    if (!file.startsWith(RENDERER)) return new Response("forbidden", { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });

  S = readSettings();
  const firstRun = !S.installedAt;
  if (firstRun) {
    S.installedAt = new Date().toISOString(); S.autoWallpaper = true;
    try { S.originalWallpaper = await getCurrentWallpaper(); } catch (e) {}
    writeSettings(S); setLogin(true);
  }
  tray = new Tray(trayIcon());
  tray.setToolTip("ប្រតិទិនខ្មែរ — ចុចដើម្បីបើក");
  tray.setContextMenu(buildMenu());
  tray.on("click", () => { if (!IS_MAC) showEditor(); });
  tray.on("double-click", () => showEditor());

  globalShortcut.register("CommandOrControl+Alt+K", showQuick);
  globalShortcut.register("CommandOrControl+Alt+J", () => showEditor());

  ipcMain.on("khcal:changed", () => scheduleRender(1500));
  ipcMain.on("khcal:closeQuick", () => { if (quick && !quick.isDestroyed()) quick.hide(); });
  ipcMain.handle("khcal:google", () => googleSignIn());
  ipcMain.handle("khcal:info", () => ({ platform: process.platform, key: KEY_LABEL, version: app.getVersion() }));
  ipcMain.handle("khcal:updateState", () => updState());
  ipcMain.handle("khcal:updateCheck", async () => { if (updater) await updater.check(true); return updState(); });
  ipcMain.handle("khcal:updateInstall", () => installUpdate());

  const hidden = process.argv.includes("--hidden") || (IS_MAC && app.getLoginItemSettings().wasOpenedAsHidden);
  if (!hidden) showEditor();

  scheduleRender(firstRun ? 800 : 3000);
  scheduleMidnight();
  setInterval(() => scheduleRender(0), 10 * 60 * 1000);
  setInterval(checkReminders, 60 * 1000);
  updater = createUpdater({ app, net, config: CONFIG, onState: onUpdState });
  setTimeout(() => updater.check(false), 60 * 1000);
  setInterval(() => updater.check(false), 6 * 60 * 60 * 1000);
  setTimeout(checkReminders, 20000);
  if (process.env.KH_SHOT) setTimeout(async () => {
    const out = process.env.KH_SHOT;
    try {
      fs.writeFileSync(path.join(out, "editor.png"), (await editor.webContents.capturePage()).toPNG());
      showQuick(); await new Promise((r) => setTimeout(r, 2500));
      fs.writeFileSync(path.join(out, "quick.png"), (await quick.webContents.capturePage()).toPNG());
    } catch (e) { console.error("shot", e); }
    setTimeout(() => { quitting = true; app.quit(); }, 8000);
  }, 6000);
  powerMonitor.on("resume", () => scheduleRender(3000));
  powerMonitor.on("unlock-screen", () => scheduleRender(2000));
  screen.on("display-metrics-changed", () => scheduleRender(2000));
});
app.on("will-quit", () => globalShortcut.unregisterAll());
