// Auto-update from GitHub Releases.
// Looks at the newest release of the repo named in config.json ("update": { "owner", "repo" }),
// downloads the file for this computer, then installs it when the user says so (or when the app quits).
//   Windows : Khmer-Calendar-Setup-Windows.exe  — run silently, it reopens the app when done
//   Mac M1+ : Khmer-Calendar-Mac-AppleChip.zip  — unzip, swap the .app, re-sign locally, reopen
//   Mac Intel: Khmer-Calendar-Mac-Intel.zip
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawn } = require("child_process");

const ASSETS = { win32: "Khmer-Calendar-Setup-Windows.exe", "darwin-arm64": "Khmer-Calendar-Mac-AppleChip.zip", "darwin-x64": "Khmer-Calendar-Mac-Intel.zip" };

// "v3.10.0" > "3.9.2"
function newer(a, b) {
  const p = (v) => String(v || "").replace(/^v/i, "").split("-")[0].split(".").map((n) => parseInt(n, 10) || 0);
  const x = p(a), y = p(b);
  for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); }
  return false;
}
function assetName(platform, arch) { return platform === "darwin" ? ASSETS["darwin-" + (arch === "arm64" ? "arm64" : "x64")] : ASSETS[platform] || null; }
// the release notes may carry "sha256 <file>: <hex>" lines; when present the download must match
function expectedHash(body, name) {
  const m = String(body || "").match(new RegExp("sha256\\s+" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*[:=]\\s*([0-9a-f]{64})", "i"));
  return m ? m[1].toLowerCase() : null;
}

function createUpdater({ app, net, config, log = console, onState }) {
  const cfg = (config && config.update) || {};
  const api = process.env.KH_UPDATE_API || "https://api.github.com";
  const dir = path.join(app.getPath("userData"), "update");
  const st = { status: "idle", version: null, file: null, error: null, progress: 0 };
  const set = (patch) => { Object.assign(st, patch); try { onState && onState({ ...st }); } catch (e) {} };
  const enabled = () => !!(cfg.owner && cfg.repo) && !!assetName(process.platform, process.arch);
  let busy = null;

  async function check(manual) {
    if (!enabled()) { set({ status: "off" }); return { ...st }; }
    if (busy) return busy;
    busy = (async () => {
      try {
        if (st.status === "ready" && st.file && fs.existsSync(st.file)) return { ...st };
        set({ status: "checking", error: null });
        const r = await net.fetch(api + "/repos/" + cfg.owner + "/" + cfg.repo + "/releases/latest", { headers: { Accept: "application/vnd.github+json", "User-Agent": "KhmerCalendar-Updater" } });
        if (r.status === 404) { set({ status: "latest" }); return { ...st }; }
        if (!r.ok) throw new Error("GitHub " + r.status);
        const rel = await r.json();
        const ver = String(rel.tag_name || "").replace(/^v/i, "");
        if (!newer(ver, app.getVersion())) { set({ status: "latest", version: ver }); return { ...st }; }
        const name = assetName(process.platform, process.arch);
        const asset = (rel.assets || []).find((a) => a.name === name);
        if (!asset) { set({ status: "latest", version: ver }); return { ...st }; }
        fs.mkdirSync(dir, { recursive: true });
        const file = path.join(dir, ver + "-" + name);
        // already downloaded earlier and complete
        if (!(fs.existsSync(file) && fs.statSync(file).size === asset.size)) {
          for (const f of fs.readdirSync(dir)) { try { fs.rmSync(path.join(dir, f), { recursive: true, force: true }); } catch (e) {} }
          set({ status: "downloading", version: ver, progress: 0 });
          const d = await net.fetch(asset.browser_download_url, { headers: { "User-Agent": "KhmerCalendar-Updater", Accept: "application/octet-stream" } });
          if (!d.ok || !d.body) throw new Error("download " + d.status);
          const tmp = file + ".part", out = fs.createWriteStream(tmp), hash = crypto.createHash("sha256");
          let got = 0; const reader = d.body.getReader();
          for (;;) {
            const { done, value } = await reader.read(); if (done) break;
            const buf = Buffer.from(value); hash.update(buf); got += buf.length;
            if (!out.write(buf)) await new Promise((res) => out.once("drain", res));
            if (asset.size) set({ progress: Math.min(1, got / asset.size) });
          }
          await new Promise((res, rej) => out.end((e) => (e ? rej(e) : res())));
          if (asset.size && got !== asset.size) { fs.rmSync(tmp, { force: true }); throw new Error("incomplete download"); }
          const want = expectedHash(rel.body, name);
          if (want && hash.digest("hex") !== want) { fs.rmSync(tmp, { force: true }); throw new Error("checksum mismatch"); }
          fs.renameSync(tmp, file);
        }
        set({ status: "ready", version: ver, file, progress: 1 });
        return { ...st };
      } catch (e) {
        log.error("update", e); set({ status: "error", error: String(e && e.message || e) });
        return { ...st };
      } finally { busy = null; }
    })();
    return busy;
  }

  // start the installer and leave; returns false when there is nothing to install
  function install() {
    if (st.status !== "ready" || !st.file || !fs.existsSync(st.file)) return false;
    if (process.platform === "win32") {
      // silent install; the installer closes the old app, then starts the new one
      spawn(st.file, ["/S"], { detached: true, stdio: "ignore", windowsHide: true }).unref();
      return true;
    }
    if (process.platform === "darwin") {
      const exe = app.getPath("exe"); // …/Khmer Calendar.app/Contents/MacOS/Khmer Calendar
      const bundle = exe.slice(0, exe.indexOf(".app/") + 4);
      const work = path.join(dir, "unpacked");
      const q = (s) => "'" + String(s).replace(/'/g, "'\\''") + "'";
      const script = [
        "#!/bin/bash",
        "while kill -0 " + process.pid + " 2>/dev/null; do sleep 0.5; done",
        "rm -rf " + q(work) + " && mkdir -p " + q(work),
        "ditto -x -k " + q(st.file) + " " + q(work) + " || exit 1",
        'NEW="$(find ' + q(work) + ' -maxdepth 3 -name "Khmer Calendar.app" -type d | head -1)"',
        '[ -d "$NEW" ] || exit 1',
        "rm -rf " + q(bundle + ".old") + " && mv " + q(bundle) + " " + q(bundle + ".old") + " || exit 1",
        'if ditto "$NEW" ' + q(bundle) + "; then rm -rf " + q(bundle + ".old") + "; else rm -rf " + q(bundle) + "; mv " + q(bundle + ".old") + " " + q(bundle) + "; fi",
        "xattr -cr " + q(bundle) + " 2>/dev/null",
        "codesign --force --deep -s - " + q(bundle) + " >/dev/null 2>&1",
        "rm -rf " + q(work) + " " + q(st.file),
        "open " + q(bundle),
      ].join("\n");
      const sh = path.join(dir, "install.sh");
      fs.writeFileSync(sh, script, { mode: 0o755 });
      spawn("/bin/bash", [sh], { detached: true, stdio: "ignore" }).unref();
      return true;
    }
    return false;
  }

  return { check, install, state: () => ({ ...st }), enabled };
}

module.exports = { createUpdater, newer, assetName, expectedHash };
