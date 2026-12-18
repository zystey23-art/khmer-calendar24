import * as K from "./khmer.js";
import * as store from "./store.js";
import * as snd from "./sound.js";
const { kh, MONTHS, DOW, DOWS, esc, dkey, parseKey, addDays, dayDiff } = K;
const S = store.state;

const MODE = new URLSearchParams(location.search).get("mode") || "app";
document.documentElement.classList.add("mode-" + MODE);
document.body.classList.add("mode-" + MODE);
const bridge = window.khcal || null;
const $ = (id) => document.getElementById(id);
const root = $("root");

/* ---------------- icons (drawn, same on Mac and Windows) ---------------- */
const P = {
  star: '<path d="M12 3.2l2.7 5.5 6 .9-4.35 4.25 1 6-5.35-2.8-5.35 2.8 1-6L3.3 9.6l6-.9z"/>',
  starO: '<path fill="none" d="M12 3.2l2.7 5.5 6 .9-4.35 4.25 1 6-5.35-2.8-5.35 2.8 1-6L3.3 9.6l6-.9z"/>',
  flag: '<path fill="none" d="M5 21V4m0 0h11l-2 4 2 4H5"/>',
  edit: '<path fill="none" d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
  trash: '<path fill="none" d="M4 7h16M9 7V4h6v3m-9 0l1 13h10l1-13"/>',
  pin: '<path fill="none" d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0113 0c0 5-6.5 11-6.5 11z"/><circle fill="none" cx="12" cy="10" r="2.3"/>',
  note: '<path fill="none" d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"/>',
  clock: '<circle fill="none" cx="12" cy="12" r="8.5"/><path fill="none" d="M12 7.5V12l3 2"/>',
  cal: '<rect fill="none" x="3.5" y="5" width="17" height="15.5" rx="3"/><path fill="none" d="M3.5 10h17M8 3v4m8-4v4"/>',
  help: '<circle fill="none" cx="12" cy="12" r="8.5"/><path fill="none" d="M9.6 9.4a2.5 2.5 0 114 2c-1 .7-1.6 1.2-1.6 2.4"/><circle cx="12" cy="16.9" r=".6"/>',
  gear: '<circle fill="none" cx="12" cy="12" r="3"/><path fill="none" d="M12 2.8v2.4m0 13.6v2.4M2.8 12h2.4m13.6 0h2.4M5.5 5.5l1.7 1.7m9.6 9.6l1.7 1.7m0-13l-1.7 1.7m-9.6 9.6l-1.7 1.7"/>',
  user: '<circle fill="none" cx="12" cy="8.5" r="3.8"/><path fill="none" d="M4.5 20.5a7.5 7.5 0 0115 0"/>',
  cloud: '<path fill="none" d="M7 18.5h10.5a4 4 0 00.6-7.95A6 6 0 006.4 9.5 4.5 4.5 0 007 18.5z"/>',
  sync: '<path fill="none" d="M20 12a8 8 0 01-14.3 4.9M4 12a8 8 0 0114.3-4.9M18.5 3v4.2h-4.2M5.5 21v-4.2h4.2"/>',
  check: '<path fill="none" d="M5 12.5l4.5 4.5L19 7.5"/>',
  plus: '<path fill="none" d="M12 5v14M5 12h14"/>',
  text: '<path fill="none" d="M5 19L10 5h1l5 14M7 14h7M17 19l2-6 2 6"/>',
  palette: '<path fill="none" d="M12 3.5a8.5 8.5 0 100 17c1.4 0 1.8-1 1.3-2-.6-1.2.2-2.5 1.6-2.5H17a3.5 3.5 0 003.5-3.5c0-5-3.8-9-8.5-9z"/><circle cx="7.8" cy="11" r="1.2"/><circle cx="10.5" cy="7.3" r="1.2"/><circle cx="15" cy="7.8" r="1.2"/>',
  image: '<rect fill="none" x="3.5" y="4.5" width="17" height="15" rx="3"/><circle fill="none" cx="9" cy="9.5" r="1.8"/><path fill="none" d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/>',
  sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path fill="none" d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/>',
  mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path fill="none" d="M16 9.5l5 5m0-5l-5 5"/>',
  repeat: '<path fill="none" d="M4 11V9a3 3 0 013-3h12m0 0l-3-3m3 3l-3 3M20 13v2a3 3 0 01-3 3H5m0 0l3 3m-3-3l3-3"/>',
  bell: '<path fill="none" d="M6 16.5V11a6 6 0 0112 0v5.5l1.5 1.5h-15zM10 20.5a2 2 0 004 0"/>',
  search: '<circle fill="none" cx="10.5" cy="10.5" r="6"/><path fill="none" d="M15 15l5 5"/>',
  x: '<path fill="none" d="M6 6l12 12M18 6L6 18"/>',
  download: '<path fill="none" d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19.5h14"/>',
  upload: '<path fill="none" d="M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5M5 19.5h14"/>',
  sliders: '<path fill="none" d="M5 7h9m4 0h1M5 17h3m4 0h7"/><circle fill="none" cx="16" cy="7" r="2"/><circle fill="none" cx="10" cy="17" r="2"/>',
  font: '<path fill="none" d="M6 20h4M8 20V4h9M8 12h7"/>',
  drop: '<path fill="none" d="M12 3.5s6 6.4 6 10.5a6 6 0 01-12 0c0-4.1 6-10.5 6-10.5z"/>',
  save: '<path fill="none" d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/>',
  moon: '<path fill="none" d="M19.5 14.5A8 8 0 019.5 4.5a8 8 0 1010 10z"/>',
  sun: '<circle fill="none" cx="12" cy="12" r="4"/><path fill="none" d="M12 2.5v2m0 15v2M2.5 12h2m15 0h2M5.3 5.3l1.4 1.4m10.6 10.6l1.4 1.4m0-13.4l-1.4 1.4M6.7 17.3l-1.4 1.4"/>',
  hand: '<path fill="none" d="M9 11V5.5a1.5 1.5 0 013 0V11m0-1.5a1.5 1.5 0 013 0V12m0-1a1.5 1.5 0 013 0v4a6 6 0 01-6 6h-1a6 6 0 01-5-2.7L4 14.5a1.5 1.5 0 012.4-1.8L9 15"/>',
  enter: '<path fill="none" d="M19 5v6a3 3 0 01-3 3H6m0 0l4-4m-4 4l4 4"/>',
  keyb: '<rect fill="none" x="2.5" y="6" width="19" height="12" rx="2.5"/><path fill="none" d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M8 14.5h8"/>',
};
const ic = (n, cls) => '<svg class="ic' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || "") + "</svg>";
// moon drawn from the lunar day: កើត (waxing) lights up from the right, រោច (waning) goes dark from the right
function moonIcon(l, cls) {
  if (!l) return "";
  const wax = l.moonPhase === 0, f = Math.max(0, Math.min(1, wax ? l.day / 15 : 1 - l.day / 15));
  const rx = (10 * Math.abs(1 - 2 * f)).toFixed(2), sweep = f > 0.5 ? 1 : 0;
  const lit = f <= 0.02 ? "" : f >= 0.98 ? '<circle class="lit" cx="12" cy="12" r="10"/>' : '<path class="lit" d="M12 2A10 10 0 0 1 12 22A' + rx + " 10 0 0 " + sweep + ' 12 2Z"' + (wax ? "" : ' transform="matrix(-1 0 0 1 24 0)"') + "/>";
  return '<svg class="moonic' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true"><circle class="dk" cx="12" cy="12" r="10"/>' + lit + "</svg>";
}

/* ---------------- look ---------------- */
const BGS = [["dusk", "ព្រលឹម"], ["ocean", "សមុទ្រ"], ["forest", "ព្រៃឈើ"], ["angkor", "អង្គរ"], ["lotus", "ផ្កាឈូក"], ["night", "រាត្រី"]];
// one font everywhere: Kantumruy Pro is shipped inside the app, so Mac and Windows look the same
const FONTS = [["Kantumruy Pro", "កន្ទុំរុយ (ណែនាំ)"], ["Battambang", "បាត់ដំបង"], ["Noto Sans Khmer", "Noto"]];
const fontCss = (f) => "'" + f + "'";
const curFont = (f) => FONTS.some((x) => x[0] === f) ? f : "Kantumruy Pro";
const DARKS = [["dk-graphite", "ប្រផេះ", "#16171b", "#ecedf2"], ["dk-nightblue", "ខៀវរាត្រី", "#0c1830", "#e4ecff"], ["dk-navy", "ខៀវដិត", "#121a2b", "#e1e8f5"], ["dk-forest", "បៃតងព្រៃ", "#0f1a16", "#e2eee6"], ["dk-coffee", "កាហ្វេ", "#1b1612", "#f1e6d8"], ["dk-plum", "ស្វាយ", "#17121f", "#ece4f5"]];
const ACCENTS = [["blue", "#0a84ff", "ខៀវ"], ["purple", "#bf5af2", "ស្វាយ"], ["pink", "#ff375f", "ផ្កាឈូក"], ["red", "#ff453a", "ក្រហម"], ["orange", "#ff8a3d", "ទឹកក្រូច"], ["green", "#30d158", "បៃតង"], ["teal", "#40c8e0", "ខៀវខ្ចី"], ["graphite", "#8e8e93", "ប្រផេះ"]];
function applyLook() {
  snd.configure(S.settings.sound, S.settings.volume);
  const k = S.settings.textSize || 1.15;
  document.documentElement.style.setProperty("--k", MODE === "wallpaper" ? Math.min(k, 1.15) : MODE === "quick" ? Math.min(k, 1.15) : k);
  document.body.classList.toggle("light", S.settings.theme === "light");
  DARKS.forEach(d => document.body.classList.remove(d[0]));
  const dk = DARKS.find(d => d[0] === S.settings.theme);
  document.body.classList.toggle("dk", !!dk); if (dk) document.body.classList.add(dk[0]);
  const rs = document.documentElement.style;
  rs.setProperty("--font", fontCss(curFont(S.settings.font)));
  rs.setProperty("--ac", (ACCENTS.find(a => a[0] === S.settings.accent) || ACCENTS[0])[1]);
  rs.setProperty("--g", S.settings.glass == null ? 0.4 : S.settings.glass);
  const ph = $("photo"), dim = $("dim");
  BGS.forEach(([b]) => document.body.classList.remove("bg-" + b));
  document.body.classList.add("bg-" + (BGS.some(([b]) => b === S.settings.bg) ? S.settings.bg : "dusk"));
  const usePhoto = S.background && S.settings.bg !== "nophoto" && S.settings.usePhoto !== false;
  if (usePhoto) { ph.style.backgroundImage = 'url("' + S.background + '")'; ph.classList.add("on"); dim.style.opacity = S.settings.dim; }
  else { ph.classList.remove("on"); ph.style.backgroundImage = ""; dim.style.opacity = S.settings.theme === "light" ? 0.25 : 0; }
}
let tt; function toast(t, actLabel, act) {
  const el = $("toast"); el.innerHTML = ""; el.append(document.createTextNode(t));
  if (actLabel) { const b = document.createElement("button"); b.className = "tact"; b.textContent = actLabel; b.onclick = () => { el.classList.remove("show"); act(); }; el.append(b); }
  el.classList.toggle("act", !!actLabel); el.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("show"), actLabel ? 7000 : 2200);
}

/* ---------------- repeating tasks ---------------- */
const REPEATS = [["", "មិនដដែល"], ["weekly", "រៀងរាល់សប្តាហ៍"], ["monthly", "រៀងរាល់ខែ"], ["yearly", "រៀងរាល់ឆ្នាំ"]];
const REPL = { weekly: "រៀងរាល់សប្តាហ៍", monthly: "រៀងរាល់ខែ", yearly: "រៀងរាល់ឆ្នាំ" };
const REMINDS = [[-1, "មិនរំលឹក"], [0, "ដល់ម៉ោង"], [10, "១០ នាទីមុន"], [30, "៣០ នាទីមុន"], [60, "១ ម៉ោងមុន"], [1440, "១ ថ្ងៃមុន"]];
function occursOn(t, k) {
  if (!t.repeat) return t.date === k;
  if (!t.date || k < t.date) return false;
  const a = parseKey(t.date), b = parseKey(k);
  if (t.repeat === "weekly") return dayDiff(a, b) % 7 === 0;
  const last = new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate(); // the 31st becomes the last day in short months
  if (t.repeat === "monthly") return b.getDate() === Math.min(a.getDate(), last);
  if (t.repeat === "yearly") return b.getMonth() === a.getMonth() && b.getDate() === Math.min(a.getDate(), last);
  return false;
}
const doneOn = (t, k) => t.repeat ? (t.doneDates || []).includes(k) : !!t.done;
const occ = (t, k) => ({ ...t, date: k, done: doneOn(t, k) });
function nextOcc(t, fromKey) {
  if (!t.repeat) return !t.done && t.date >= fromKey ? t.date : null;
  let d = parseKey(fromKey < t.date ? t.date : fromKey);
  for (let i = 0; i < 400; i++) { const k = dkey(d); if (occursOn(t, k) && !doneOn(t, k)) return k; d = addDays(d, 1); }
  return null;
}
// what is still to do: the next time of each task (late one-off tasks included when asked)
function pending(fromKey, withLate) {
  const out = [];
  S.tasks.forEach((t) => {
    if (!t.repeat && !t.done && t.date < fromKey) { if (withLate) out.push(occ(t, t.date)); return; }
    const k = nextOcc(t, fromKey); if (k) out.push(occ(t, k));
  });
  return out.sort((a, b) => (a.date + (a.time || "99")).localeCompare(b.date + (b.time || "99")));
}
const repBadge = (t) => t.repeat ? '<span class="rep" title="' + REPL[t.repeat] + '">' + ic("repeat") + "</span>" : "";
const subOf = (t) => (t.time ? K.khTime(t.time) : "") + (t.place ? (t.time ? " · " : "") + t.place : "") + (t.repeat ? ((t.time || t.place) ? " · " : "") + REPL[t.repeat] : "");

/* ---------------- shared calendar grid ---------------- */
function tasksOn(k) { return S.tasks.filter((t) => occursOn(t, k)).map((t) => occ(t, k)).sort((a, b) => (b.imp - a.imp) || String(a.time || "99").localeCompare(String(b.time || "99"))); }
function gridHTML(view, selKey, maxChips) {
  const y = view.getFullYear(), m = view.getMonth();
  const first = new Date(y, m, 1);
  const weeks = Math.ceil((first.getDay() + new Date(y, m + 1, 0).getDate()) / 7);
  const start = new Date(y, m, 1 - first.getDay());
  const todayK = dkey(new Date());
  let h = "";
  for (let i = 0; i < weeks * 7; i++) {
    const dt = addDays(start, i), Y = dt.getFullYear(), M = dt.getMonth() + 1, D = dt.getDate(), k = K.keyOf(Y, M, D);
    const l = K.lunar(Y, M, D), hol = K.holiday(Y, M, D), sila = K.isSila(Y, M, D);
    const cls = ["cell"];
    if (dt.getMonth() !== m) cls.push("out");
    if (dt.getDay() === 0 || dt.getDay() === 6) cls.push("wk");
    if (hol) cls.push("hol");
    if (k === todayK) cls.push("today");
    if (k === selKey) cls.push("sel");
    const ts = tasksOn(k);
    const impDay = ts.some((t) => t.imp && !t.done);
    if (impDay) cls.push("impday");
    let lu = "";
    if (l) { const m1 = l.day === 1 && l.moonPhase === 0; lu = '<div class="lu' + (m1 ? " m1" : "") + '">' + (sila ? '<span class="moon" title="ថ្ងៃសីល">' + moonIcon(l, "sila") + "</span>" : "") + (m1 ? "ខែ" + l.monthName : K.lunarShort(l)) + "</div>"; }
    let chips = "";
    ts.slice(0, maxChips).forEach((t) => { chips += '<div class="chipt' + (t.imp ? " imp" : "") + (t.done ? " done" : "") + '">' + (t.repeat ? ic("repeat", "ir") : "") + (t.time ? kh(t.time) + " " : "") + esc(t.title) + "</div>"; });
    if (ts.length > maxChips) chips += '<div class="more">+' + kh(ts.length - maxChips) + " ទៀត</div>";
    h += '<div class="' + cls.join(" ") + '" data-k="' + k + '"><div class="top"><div class="n">' + kh(D) + (impDay ? '<span class="star">' + ic("star") + "</span>" : "") + "</div>" + lu + "</div>" + (hol ? '<div class="hl">' + hol.s + "</div>" : "") + '<div class="chips">' + chips + "</div></div>";
  }
  return { html: h, weeks };
}
const legendHTML = () => '<div class="legend"><span><i class="lg-today"></i>ថ្ងៃនេះ</span><span><i class="lg-imp"></i>ការងារសំខាន់</span><span><i class="lg-hol"></i>ថ្ងៃឈប់សម្រាក</span><span>' + moonIcon({ day: 15, moonPhase: 0 }, "sila") + 'ថ្ងៃសីល</span></div>';
const dowsHTML = () => DOWS.map((d, i) => '<div class="' + (i === 0 || i === 6 ? "wk" : "") + '">' + d + "</div>").join("");

function importantItems(n, skip) {
  const now = new Date(), tk = dkey(now);
  const items = pending(tk).filter((t) => t.imp && !(skip && skip.id === t.id && skip.date === t.date)).map((t) => ({ k: "imp", date: t.date, title: t.title, sub: subOf(t) }));
  K.nextHolidays(now, 4).forEach((h) => items.push({ k: "hol", date: dkey(h.start), title: h.s, sub: "ថ្ងៃឈប់សម្រាក " + kh(h.n) + " ថ្ងៃ" }));
  items.sort((a, b) => a.date.localeCompare(b.date));
  return items.slice(0, n).map(ibHTML).join("");
}
function otherItems(n) {
  const now = new Date(), tk = dkey(now);
  const list = pending(tk, true).filter((t) => !t.imp || t.date < tk);
  return list.slice(0, n).map((t) => ibHTML({ k: "task", date: t.date, title: t.title, sub: subOf(t) })).join("");
}
function ibHTML(it) {
  const dt = parseKey(it.date), diff = dayDiff(new Date(), dt);
  const cd = diff < 0 ? ["ហួស", "ថ្ងៃ " + kh(-diff), "late"] : diff === 0 ? ["ថ្ងៃនេះ", "", "hot"] : diff === 1 ? ["ស្អែក", "", "hot"] : [kh(diff), "ថ្ងៃទៀត", diff <= 3 ? "hot" : ""];
  return '<div class="ib k-' + it.k + '" data-k="' + it.date + '"><div class="badge"><b>' + kh(dt.getDate()) + "</b><span>" + MONTHS[dt.getMonth()] + '</span></div><div class="tx"><div>' + (it.k === "imp" ? ic("star", "is") : it.k === "hol" ? ic("flag", "ih") : "") + esc(it.title) + "</div><small>" + esc(it.sub || DOW[dt.getDay()]) + '</small></div><div class="cd ' + cd[2] + '"><b style="' + (cd[1] ? "" : "font-size:calc(15px*var(--k))") + '">' + cd[0] + "</b><span>" + cd[1] + "</span></div></div>";
}
/* ================= QUICK ADD (app + quick popup) ================= */
const TIMES = [["", "គ្មានម៉ោង"], ["07:30", "៧:៣០ ព្រឹក"], ["08:00", "៨:០០ ព្រឹក"], ["10:00", "១០:០០ ព្រឹក"], ["14:00", "២:០០ រសៀល"], ["17:00", "៥:០០ ល្ងាច"]];
const qs = { date: dkey(new Date()), time: "", imp: false, more: false, editId: null };
const selHTML = (id, list, cur) => '<select id="' + id + '" class="inp sel">' + list.map(([v, l]) => '<option value="' + v + '"' + (String(v) === String(cur) ? " selected" : "") + ">" + l + "</option>").join("") + "</select>";
function quickHTML(compact) {
  return '<div class="qhead"><span id="qTitle"></span><span id="qCancel"></span></div>'
    + '<div class="qrow"><input id="qIn" class="qinput" maxlength="200" placeholder="សរសេរការងារ ហើយចុច Enter..." autocomplete="off"><button class="btn pri big" id="qAdd">' + ic("plus") + '<span>បន្ថែម</span></button></div>'
    + '<div class="chiprow" id="qDates"></div>'
    + '<div class="chiprow" id="qTimes"></div>'
    + '<div class="qmore" id="qMore"><input id="qPlace" class="inp" maxlength="120" placeholder="កន្លែង (មិនចាំបាច់)"><input id="qNote" class="inp" maxlength="300" placeholder="កំណត់ចំណាំ (មិនចាំបាច់)">'
    + '<label class="sl">' + ic("repeat") + selHTML("qRep", REPEATS, "") + '</label><label class="sl">' + ic("bell") + selHTML("qRem", REMINDS, 30) + "</label></div>";
}
const moreSet = () => !!($("qRep") && ($("qRep").value || $("qRem").value !== "30" || $("qPlace").value || $("qNote").value));
function renderQuickChips() {
  const today = new Date(), tk = dkey(today), t1 = dkey(addDays(today, 1)), t2 = dkey(addDays(today, 2));
  const isOther = ![tk, t1, t2].includes(qs.date);
  $("qDates").innerHTML = '<span class="lbl">ថ្ងៃ</span>'
    + [[tk, "ថ្ងៃនេះ"], [t1, "ស្អែក"], [t2, "ខានស្អែក"]].map(([k, l]) => '<button class="ch' + (qs.date === k ? " on" : "") + '" data-date="' + k + '">' + l + "</button>").join("")
    + '<button class="ch' + (isOther ? " on" : "") + '" id="qDateBtn">' + ic("cal") + "<span>" + (isOther ? K.kh(parseKey(qs.date).getDate()) + " " + MONTHS[parseKey(qs.date).getMonth()] + " " + K.kh(parseKey(qs.date).getFullYear()) : "ថ្ងៃផ្សេង...") + '</span></button><input type="date" id="qDate" value="' + qs.date + '" style="position:absolute;opacity:0;width:1px;height:1px;pointer-events:none">';
  const isOtherT = !TIMES.some(([v]) => v === qs.time);
  $("qTimes").innerHTML = '<span class="lbl">ម៉ោង</span>'
    + TIMES.map(([v, l]) => '<button class="ch' + (qs.time === v ? " on" : "") + '" data-time="' + v + '">' + l + "</button>").join("")
    + '<button class="ch' + (isOtherT ? " on" : "") + '" id="qTimeBtn">' + ic("clock") + "<span>" + (isOtherT ? K.khTime(qs.time) : "ម៉ោងផ្សេង...") + '</span></button><input type="time" id="qTime" value="' + (isOtherT ? qs.time : "") + '" style="position:absolute;opacity:0;width:1px;height:1px;pointer-events:none">'
    + '<button class="ch star' + (qs.imp ? " on" : "") + '" id="qImp">' + ic("star") + ' សំខាន់</button>'
    + '<button class="ch' + (qs.more ? " on" : "") + '" id="qMoreBtn">' + ic("sliders") + ' ' + (moreSet() ? "បន្ថែមទៀត •" : "បន្ថែមទៀត") + '</button>';
  $("qMore").classList.toggle("show", qs.more);
  const dt = parseKey(qs.date);
  $("qTitle").innerHTML = (qs.editId ? ic("edit") + " កំពុងកែការងារ · " : "នឹងដាក់នៅ ") + '<span class="when">' + K.solarFull(dt) + (qs.time ? " · " + K.khTime(qs.time) : "") + ($("qRep").value ? " · " + REPL[$("qRep").value] : "") + "</span>";
  $("qCancel").innerHTML = qs.editId ? '<button class="btn ghost" id="qCancelBtn">បោះបង់</button>' : "";
  $("qAdd").innerHTML = qs.editId ? ic("check") + "<span>រក្សាទុក</span>" : ic("plus") + "<span>បន្ថែម</span>";
  document.querySelector(".quick, .qpop").classList.toggle("editing", !!qs.editId);
}
function bindQuick(onAfter) {
  const box = document.querySelector(".quick, .qpop");
  box.addEventListener("mousedown", (e) => { if (e.target.closest(".ch, #qAdd, #qCancelBtn") && !e.target.closest("input")) e.preventDefault(); });
  box.addEventListener("click", (e) => {
    const d = e.target.closest("[data-date]"); if (d) { qs.date = d.dataset.date; selKey = qs.date; afterQuickChange(); $("qIn").focus(); return; }
    const t = e.target.closest("[data-time]"); if (t) { qs.time = t.dataset.time; renderQuickChips(); $("qIn").focus(); return; }
    if (e.target.closest("#qDateBtn")) { try { $("qDate").showPicker(); } catch (er) { $("qDate").focus(); } return; }
    if (e.target.closest("#qTimeBtn")) { try { $("qTime").showPicker(); } catch (er) { $("qTime").focus(); } return; }
    if (e.target.closest("#qImp")) { qs.imp = !qs.imp; renderQuickChips(); $("qIn").focus(); return; }
    if (e.target.closest("#qMoreBtn")) { qs.more = !qs.more; renderQuickChips(); if (qs.more) $("qPlace").focus(); return; }
    if (e.target.closest("#qCancelBtn")) { resetQuick(); renderQuickChips(); return; }
    if (e.target.closest("#qAdd")) submitQuick(onAfter);
  });
  box.addEventListener("change", (e) => {
    if (e.target.id === "qDate" && e.target.value) { qs.date = e.target.value; selKey = qs.date; afterQuickChange(); $("qIn").focus(); }
    if (e.target.id === "qRep" || e.target.id === "qRem") { renderQuickChips(); return; }
    if (e.target.id === "qTime") { qs.time = e.target.value; renderQuickChips(); $("qIn").focus(); }
  });
  [$("qIn"), $("qPlace"), $("qNote")].forEach((el) => el.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); submitQuick(onAfter); } }));
}
function afterQuickChange() {
  renderQuickChips();
  if (MODE === "app") { const d = parseKey(qs.date); if (d.getMonth() !== view.getMonth() || d.getFullYear() !== view.getFullYear()) { view = new Date(d.getFullYear(), d.getMonth(), 1); } renderGrid(); renderSide(); }
}
function resetQuick() { qs.editId = null; qs.imp = false; qs.time = ""; qs.more = false; $("qIn").value = ""; $("qPlace").value = ""; $("qNote").value = ""; $("qRep").value = ""; $("qRem").value = "30"; }
function submitQuick(onAfter) {
  const title = $("qIn").value.trim();
  if (!title) { $("qIn").focus(); snd.play("error"); toast("សូមសរសេរការងារជាមុនសិន"); return; }
  const data = { title, date: qs.date, time: qs.time, imp: qs.imp, place: $("qPlace").value.trim(), note: $("qNote").value.trim(), repeat: $("qRep").value, remind: Number($("qRem").value) };
  snd.play("add");
  if (qs.editId) { store.updateTask(qs.editId, data); toast("បានរក្សាទុក"); }
  else { store.addTask(data); toast("បានបន្ថែម · " + K.solarFull(parseKey(qs.date)) + (data.repeat ? " · " + REPL[data.repeat] : "")); }
  resetQuick(); renderQuickChips(); $("qIn").focus();
  if (onAfter) onAfter();
}
function editTask(id) {
  const t = S.tasks.find((x) => x.id === id); if (!t) return;
  qs.editId = id; qs.date = t.date; qs.time = t.time || ""; qs.imp = !!t.imp; qs.more = !!(t.place || t.note || t.repeat || (t.remind != null && t.remind !== 30));
  $("qIn").value = t.title; $("qPlace").value = t.place || ""; $("qNote").value = t.note || "";
  $("qRep").value = t.repeat || ""; $("qRem").value = String(t.remind == null ? 30 : t.remind);
  selKey = t.date; afterQuickChange(); $("qIn").focus(); $("qIn").select();
}

/* ================= APP MODE ================= */
let view = new Date(); view.setDate(1);
let selKey = dkey(new Date());
let lastDay = dkey(new Date());

function buildApp() {
  root.innerHTML = '<div class="app">'
    + '<header class="top card"><div class="brand"><div class="clock" id="clock"></div><div class="txt"><div class="d1" id="d1"></div><div class="d2" id="d2"></div></div></div>'
    + '<div class="nav"><button class="btn icon" id="prev" title="ខែមុន" aria-label="ខែមុន"><svg class="ic" viewBox="0 0 24 24"><path fill="none" d="M14.5 5.5L8 12l6.5 6.5"/></svg></button><div class="mtitle" id="mtitle"></div><button class="btn icon" id="next" title="ខែក្រោយ" aria-label="ខែក្រោយ"><svg class="ic" viewBox="0 0 24 24"><path fill="none" d="M9.5 5.5L16 12l-6.5 6.5"/></svg></button><button class="btn" id="gotoday">ថ្ងៃនេះ</button></div>'
    + '<div class="acct"><span class="syncdot" id="sync"></span><span id="acct"></span><button class="btn pri upd" id="updBtn" hidden>' + ic("download") + '<span id="updTxt"></span></button><button class="btn" id="openHelp" title="របៀបប្រើ">' + ic("help") + 'ជំនួយ</button><button class="btn" id="openSet" title="ការកំណត់">' + ic("gear") + 'ការកំណត់</button></div></header>'
    + '<section class="quick card">' + quickHTML() + "</section>"
    + '<main class="main"><div class="card cal"><div class="dows">' + dowsHTML() + '</div><div class="grid" id="grid"></div>' + legendHTML() + '</div><aside class="card side" id="side"><div class="srch">' + ic("search") + '<input id="sq" maxlength="80" placeholder="ស្វែងរកការងារ..." autocomplete="off"><button class="btn ghost icon" id="sqx" title="សម្អាត">' + ic("x") + '</button></div><div id="sideBody"></div></aside></main>'
    + "</div>"
    + '<div class="ov" id="ovSet"><div class="modal" id="mSet"></div></div>'
    + '<div class="ov" id="ovLogin"><div class="modal login" id="mLogin"></div></div>'
    + '<div class="ov" id="ovHelp"><div class="modal help" id="mHelp"></div></div>'
    + '<div class="menu" id="menu"></div>';
  bindQuick();
  $("prev").onclick = () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); renderGrid(); };
  $("next").onclick = () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); renderGrid(); };
  $("gotoday").onclick = () => { view = new Date(); view.setDate(1); selKey = qs.date = dkey(new Date()); renderGrid(); renderSide(); renderQuickChips(); };
  $("openSet").onclick = openSettings;
  if (bridge && bridge.updateState) {
    bridge.onUpdate((st) => { upd = st; renderUpd(); });
    bridge.updateState().then((st) => { upd = st; renderUpd(); });
    $("updBtn").onclick = installUpd;
  }
  $("openHelp").onclick = openHelp;
  setTimeout(maybeHelp, 1800);
  $("grid").addEventListener("click", (e) => { const c = e.target.closest(".cell"); if (!c) return; selKey = qs.date = c.dataset.k; renderGrid(); renderSide(); renderQuickChips(); $("qIn").focus(); });
  $("grid").addEventListener("wheel", (e) => { snd.play(e.deltaY > 0 ? "page" : "pageBack"); view = new Date(view.getFullYear(), view.getMonth() + (e.deltaY > 0 ? 1 : -1), 1); renderGrid(); }, { passive: true });
  $("side").addEventListener("click", sideClick);
  $("sq").addEventListener("input", () => { searchQ = $("sq").value.trim(); renderSide(); });
  $("sq").addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); $("sq").value = ""; searchQ = ""; renderSide(); } });
  $("sqx").onclick = () => { $("sq").value = ""; searchQ = ""; renderSide(); $("sq").focus(); };
  document.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") { e.preventDefault(); $("sq").focus(); $("sq").select(); } });
  ["ovSet", "ovLogin", "ovHelp"].forEach((id) => $(id).addEventListener("mousedown", (e) => { if (e.target.id === id && id !== "ovLogin") { $(id).classList.remove("show"); snd.play("close"); } }));
  document.addEventListener("mousedown", (e) => { if (!e.target.closest("#menu") && !e.target.closest(".avatar")) $("menu").classList.remove("show"); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { if (document.querySelector(".ov.show:not(#ovLogin), #menu.show")) snd.play("close"); $("ovSet").classList.remove("show"); $("ovHelp").classList.remove("show"); $("menu").classList.remove("show"); if (qs.editId) { resetQuick(); renderQuickChips(); } } });
  if (bridge && bridge.onSelectDate) bridge.onSelectDate((k) => { if (k) { selKey = qs.date = k; afterQuickChange(); } $("qIn").focus(); });
  renderQuickChips(); renderClock(); setInterval(renderClock, 15000);
  setTimeout(() => $("qIn").focus(), 100);
}
function renderClock() {
  const n = new Date(), h = n.getHours(), h12 = h % 12 === 0 ? 12 : h % 12;
  if ($("clock")) {
    $("clock").innerHTML = kh(h12) + ":" + kh(K.pad(n.getMinutes())) + "<small>" + K.partOfDay(h) + "</small>";
    $("d1").textContent = K.solarFull(n);
    const l = K.lunar(n.getFullYear(), n.getMonth() + 1, n.getDate()); $("d2").textContent = l ? K.lunarFull(l) : "";
  }
  if (dkey(n) !== lastDay) { lastDay = dkey(n); renderAll(); }
}
function renderGrid() {
  $("mtitle").textContent = "ខែ" + MONTHS[view.getMonth()] + " " + kh(view.getFullYear());
  const g = gridHTML(view, selKey, 2);
  $("grid").style.gridTemplateRows = "repeat(" + g.weeks + ",minmax(0,1fr))"; $("grid").innerHTML = g.html;
}
let searchQ = "";
function searchHTML(q) {
  const tk = dkey(new Date()), ql = q.toLowerCase();
  const hits = S.tasks.filter((t) => [t.title, t.place, t.note].some((x) => x && String(x).toLowerCase().includes(ql)))
    .map((t) => { const k = t.repeat ? (nextOcc(t, tk) || t.date) : t.date; return occ(t, k); })
    .sort((a, b) => (a.date >= tk) !== (b.date >= tk) ? (a.date >= tk ? -1 : 1) : a.date >= tk ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date));
  return '<div class="h3"><span class="hx">' + ic("search") + "លទ្ធផល</span><span>" + kh(hits.length) + " ការងារ</span></div>"
    + (hits.length ? '<div class="imp-list">' + hits.slice(0, 60).map((t) => ibHTML({ k: t.imp ? "imp" : "task", date: t.date, title: t.title, sub: (t.done ? "✓ ធ្វើរួច · " : "") + (subOf(t) || DOW[parseKey(t.date).getDay()]) })).join("") + "</div>"
      : '<div class="empty">រកមិនឃើញ "' + esc(q) + '"</div>');
}
function renderSide() {
  $("side").classList.toggle("searching", !!searchQ);
  if (searchQ) { $("sideBody").innerHTML = searchHTML(searchQ); return; }
  const dt = parseKey(selKey), Y = dt.getFullYear(), M = dt.getMonth() + 1, D = dt.getDate();
  const l = K.lunar(Y, M, D), hol = K.holiday(Y, M, D), sila = K.isSila(Y, M, D);
  const [lab, c] = K.countdown(dayDiff(new Date(), dt));
  const ts = tasksOn(selKey);
  let h = '<div class="dayhead">' + (l ? '<div class="dmoon" title="' + K.lunarShort(l) + '">' + moonIcon(l, sila ? "sila" : "") + "</div>" : "") + '<div class="h3"><span class="t1">' + K.solarFull(dt) + '</span><span class="pill ' + c + '">' + lab + "</span></div>"
    + (l ? '<div class="t2">' + K.lunarFull(l) + "</div>" : "") + (hol ? '<span class="tag hol">' + ic("flag") + hol.f + "</span>" : "") + (sila ? '<span class="tag sila">' + moonIcon(l, "sila") + "ថ្ងៃសីល</span>" : "") + "</div>";
  h += ts.length ? ts.map((t) => '<div class="task' + (t.imp ? " imp" : "") + (t.done ? " done" : "") + '"><div class="chk' + (t.done ? " on" : "") + '" data-act="toggle" data-id="' + t.id + '" title="ចុចពេលធ្វើរួច">' + (t.done ? ic("check") : "") + '</div><div class="tb"><b>' + (t.imp ? ic("star", "is") : "") + esc(t.title) + repBadge(t) + "</b>"
      + ((t.time || t.place) ? "<small>" + [t.time ? ic("clock") + K.khTime(t.time) : "", t.place ? ic("pin") + esc(t.place) : ""].filter(Boolean).join(" · ") + "</small>" : "") + (t.note ? "<small>" + ic("note") + esc(t.note) + "</small>" : "")
      + '</div><div class="acts"><button class="btn ghost" data-act="imp" data-id="' + t.id + '" title="' + (t.imp ? "ដកចេញពីសំខាន់" : "ដាក់ជាសំខាន់") + '">' + (t.imp ? ic("star", "is") + "សំខាន់" : ic("starO") + "សំខាន់") + '</button><button class="btn ghost" data-act="edit" data-id="' + t.id + '" title="កែ">' + ic("edit") + 'កែ</button><button class="btn ghost danger" data-act="del" data-id="' + t.id + '" title="លុប">' + ic("trash") + 'លុប</button></div></div>').join("")
    : '<div class="empty">មិនទាន់មានការងារនៅថ្ងៃនេះ។<br>សរសេរនៅប្រអប់ខាងលើ រួចចុច <b>Enter</b>។</div>';
  h += '<div class="h3" style="margin-top:4px"><span class="hx">' + ic("star", "is") + 'ថ្ងៃសំខាន់ៗខាងមុខ</span></div><div class="imp-list">' + (importantItems(5) || '<div class="empty">—</div>') + "</div>";
  const oth = otherItems(4);
  if (oth) h += '<div class="h3" style="margin-top:4px">ការងារផ្សេងៗ</div><div class="imp-list">' + oth + "</div>";
  $("sideBody").innerHTML = h;
}
function sideClick(e) {
  const a = e.target.closest("[data-act]");
  if (a) {
    const id = a.dataset.id;
    if (a.dataset.act === "toggle") {
      const t = S.tasks.find((x) => x.id === id); if (!t) return;
      if (t.repeat) { const dd = new Set(t.doneDates || []); if (dd.has(selKey)) dd.delete(selKey); else dd.add(selKey); store.updateTask(id, { doneDates: [...dd].sort() }); }
      else store.updateTask(id, { done: !t.done });
      return;
    }
    if (a.dataset.act === "edit") { editTask(id); return; }
    if (a.dataset.act === "imp") { const t = S.tasks.find((x) => x.id === id); if (t) { store.updateTask(id, { imp: !t.imp }); toast(t.imp ? "ដាក់ជាសំខាន់" : "បានដកចេញពីសំខាន់"); } return; }
    if (a.dataset.act === "del") {
      const t = S.tasks.find((x) => x.id === id); const copy = t ? { ...t } : null;
      store.deleteTask(id); if (qs.editId === id) { resetQuick(); renderQuickChips(); }
      toast("បានលុប \"" + (copy ? copy.title.slice(0, 24) : "") + "\"", "យកមកវិញ", () => { store.restoreTask(copy); toast("បានយកមកវិញ"); });
      return;
    }
  }
  const it = e.target.closest(".ib[data-k], .item[data-k]");
  if (it) { if (searchQ) { searchQ = ""; $("sq").value = ""; } selKey = qs.date = it.dataset.k; const d = parseKey(selKey); view = new Date(d.getFullYear(), d.getMonth(), 1); renderGrid(); renderSide(); renderQuickChips(); }
}
function renderAcct() {
  const el = $("acct"); if (!el) return;
  if (!S.cloudAvailable) { el.innerHTML = ""; $("sync").textContent = ""; return; }
  if (S.user) {
    const ini = esc((S.user.name || "?").trim().charAt(0).toUpperCase());
    el.innerHTML = '<div class="avatar" id="av" title="' + esc(S.user.email || "") + '" style="' + (S.user.photo ? "background-image:url(" + esc(S.user.photo) + ");color:transparent" : "") + '">' + ini + "</div>";
    $("av").onclick = (e) => { const r = e.currentTarget.getBoundingClientRect(); const m = $("menu"); m.innerHTML = '<div class="who">' + esc(S.user.name || "") + '</div><div class="em">' + esc(S.user.email || "") + '</div><div class="note" style="margin-bottom:10px">ការងាររបស់អ្នក sync ទៅគ្រប់កុំព្យូទ័រដែល login គណនីនេះ</div><button class="btn danger" id="logout" style="width:100%">ចាកចេញ (Logout)</button>'; m.style.top = r.bottom + 8 + "px"; m.style.right = window.innerWidth - r.right + "px"; m.classList.add("show"); $("logout").onclick = async () => { m.classList.remove("show"); await store.signOut(); toast("បានចាកចេញ"); }; };
    $("sync").innerHTML = S.syncing ? ic("sync", "spin") + "កំពុង sync..." : ic("cloud") + "បាន sync";
  } else {
    el.innerHTML = '<button class="btn" id="loginBtn">' + ic("user") + 'ចូលគណនី</button>';
    $("loginBtn").onclick = () => openLogin(true);
    $("sync").textContent = "";
  }
}
let loginDismissed = false;
try { loginDismissed = localStorage.getItem("khmer-calendar-login-skip") === "1"; } catch (e) {}
function openLogin(force) {
  if (!S.cloudAvailable || S.user) return;
  if (!force && loginDismissed) return;
  $("mLogin").innerHTML = '<div class="logo"></div><h1>ប្រតិទិនខ្មែរ</h1><p>ចូលគណនី Google ដើម្បីរក្សាទុកការងារ<br>ហើយឃើញវាដូចគ្នាលើគ្រប់កុំព្យូទ័រ</p>'
    + '<button class="gbtn" id="gbtn"><svg width="22" height="22" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg><span id="gtxt">ចូលដោយ Google</span></button>'
    + '<div class="note" id="gnote" style="margin-top:12px"></div>'
    + '<button class="linkbtn" id="skip">ប្រើដោយមិនចូលគណនី</button>';
  $("ovLogin").classList.add("show");
  $("skip").onclick = () => { loginDismissed = true; try { localStorage.setItem("khmer-calendar-login-skip", "1"); } catch (e) {} $("ovLogin").classList.remove("show"); maybeHelp(); };
  $("gbtn").onclick = doGoogle;
}
async function doGoogle() {
  if (!bridge || !bridge.googleSignIn) { toast("Login ប្រើបានតែក្នុងកម្មវិធីប៉ុណ្ណោះ"); return; }
  const b = $("gbtn"); b.disabled = true; $("gtxt").textContent = "កំពុងរង់ចាំ...";
  $("gnote").textContent = "សូមជ្រើសគណនី Google នៅក្នុង browser ដែលទើបបើក។ ក្រោយមកត្រឡប់មកវិញ។";
  try {
    const r = await bridge.googleSignIn();
    if (!r || !r.idToken) throw new Error((r && r.error) || "cancelled");
    await store.signInWithIdToken(r.idToken);
    $("ovLogin").classList.remove("show"); snd.play("login"); toast("បានចូលគណនី"); maybeHelp();
  } catch (e) {
    console.error(e);
    snd.play("error"); $("gnote").textContent = "ចូលមិនបាន (" + (e.message || e) + ")។ សូមសាកម្ដងទៀត។";
  } finally { if ($("gbtn")) { $("gbtn").disabled = false; $("gtxt").textContent = "ចូលដោយ Google"; } }
}

/* ---------------- auto-update ---------------- */
let upd = null;
const khv = (v) => kh(String(v || ""));
function renderUpd() {
  const b = $("updBtn"); if (!b || !upd) return;
  b.hidden = upd.status !== "ready";
  $("updTxt").textContent = "កំណែថ្មី " + khv(upd.version);
  if ($("ovSet").classList.contains("show") && $("updBox")) $("updBox").innerHTML = updBoxHTML();
}
function updBoxHTML() {
  if (!upd) return "";
  const cur = '<div class="note" style="margin-bottom:10px">កំណែបច្ចុប្បន្ន៖ <b>' + khv(upd.current) + "</b></div>";
  const msg = { off: "ការធ្វើបច្ចុប្បន្នភាពដោយខ្លួនឯង មិនទាន់បានរៀបចំ។", idle: "កម្មវិធីពិនិត្យកំណែថ្មីដោយខ្លួនឯង ៦ ម៉ោងម្តង។", checking: "កំពុងពិនិត្យ...", latest: "អ្នកកំពុងប្រើកំណែថ្មីបំផុត។", downloading: "កំពុងទាញយកកំណែ " + khv(upd.version) + " · " + kh(Math.round((upd.progress || 0) * 100)) + "%", ready: "កំណែ " + khv(upd.version) + " ទាញយករួច ហើយរង់ចាំដំឡើង។", error: "ពិនិត្យមិនបាន (" + esc(upd.error || "") + ")។ នឹងសាកម្តងទៀតពេលក្រោយ។" }[upd.status] || "";
  const btn = upd.status === "ready" ? '<button class="btn pri" id="updNow">' + ic("download") + "ដំឡើងឥឡូវ</button>" : upd.status === "off" ? "" : '<button class="btn" id="updChk"' + (upd.status === "checking" || upd.status === "downloading" ? " disabled" : "") + ">" + ic("sync") + "ពិនិត្យកំណែថ្មី</button>";
  return cur + '<div class="updrow"><span class="note" style="margin:0">' + msg + "</span>" + btn + "</div>";
}
async function installUpd() {
  if (!bridge || !bridge.updateInstall) return;
  toast("កំពុងដំឡើងកំណែថ្មី... កម្មវិធីនឹងបិទ ហើយបើកឡើងវិញ");
  setTimeout(async () => { const ok = await bridge.updateInstall(); if (!ok) { snd.play("error"); toast("ដំឡើងមិនបាន សូមសាកម្តងទៀត"); } }, 900);
}

/* ---------------- settings ---------------- */
function openHelp() {
  const step = (n, icn, t, d) => '<div class="hstep"><div class="hn">' + n + '</div><div class="hic">' + ic(icn) + '</div><div><b>' + t + '</b><div class="note" style="margin:2px 0 0">' + d + "</div></div></div>";
  $("mHelp").innerHTML = '<div class="mh"><div class="t1">របៀបប្រើ — ងាយណាស់</div></div>'
    + step("១", "hand", "ចុចលើថ្ងៃណាមួយ ក្នុងប្រតិទិន", "ថ្ងៃនោះនឹងត្រូវបានជ្រើស")
    + step("២", "edit", "សរសេរការងារ ក្នុងប្រអប់ខាងលើ", "ចង់ដាក់ម៉ោង? ចុចប៊ូតុងម៉ោង (ឧ. ៧:៣០ ព្រឹក)")
    + step("៣", "enter", "ចុច Enter ឬ ប៊ូតុង បន្ថែម", "ការងារនឹងបង្ហាញលើប្រតិទិន និងលើ wallpaper")
    + step("៤", "star", "ការងារសំខាន់? ចុច សំខាន់", "ថ្ងៃនោះនឹងមានផ្កាយពណ៌មាស មើលឃើញច្បាស់")
    + step("៥", "check", "ធ្វើរួច? ចុចប្រអប់ការ៉េ ខាងឆ្វេងការងារ", "លុបខុស? ចុច យកមកវិញ ភ្លាមៗ")
    + '<div class="note kbd" style="margin-top:12px">' + ic("keyb") + 'បន្ថែមការងាររហ័ស ពីកន្លែងណាក៏បាន: <b>Ctrl + Alt + K</b> (Mac: <b>Cmd + Option + K</b>)</div>'
    + '<button class="btn pri big" id="xHelp" style="width:100%;margin-top:16px">' + ic("check") + 'យល់ហើយ</button>';
  $("ovHelp").classList.add("show");
  $("xHelp").onclick = () => { $("ovHelp").classList.remove("show"); try { localStorage.setItem("khmer-calendar-help-seen", "1"); } catch (e) {} $("qIn") && $("qIn").focus(); };
}
function maybeHelp() {
  let seen = null; try { seen = localStorage.getItem("khmer-calendar-help-seen"); } catch (e) {}
  if (!seen && MODE === "app" && $("ovHelp") && !$("ovLogin").classList.contains("show")) openHelp();
}
let advOpen = false;
function openSettings() {
  const s = S.settings, k = s.textSize || 1.15;
  const photoOn = !!S.background && s.usePhoto !== false;
  const tile = (attrs, on, pv, nm) => '<button class="tile' + (on ? " on" : "") + '" ' + attrs + '><div class="pv ' + pv[0] + '" style="' + (pv[2] || "") + '">' + (pv[1] || "") + '</div><div class="nm">' + nm + "</div></button>";
  const curF = curFont(s.font);
  let h = '<div class="mh"><div class="t1">ការកំណត់</div><button class="btn pri" id="xSet">' + ic("check") + 'រួចរាល់</button></div>'
    + '<div class="note big">គ្រាន់តែចុចលើរូបណាមួយ — វាប្ដូរភ្លាម និងរក្សាទុកដោយខ្លួនឯង</div>';
  // 1 — the 3 basic choices everyone needs
  h += '<div class="sbox"><h4><span class="ico">' + ic("text") + '</span>១. ទំហំអក្សរ</h4><div class="note">មើលមិនច្បាស់? ជ្រើស "ធំ" ឬ "ធំណាស់"</div><div class="tiles">'
    + [[1, "ធម្មតា", 18], [1.15, "ធំ", 25], [1.3, "ធំណាស់", 32]].map(([v, n, px]) => tile('data-size="' + v + '"', Math.abs(k - v) < .01, ["sz", "ក ខ គ", "font-size:" + px + "px"], n)).join("") + "</div></div>";
  h += '<div class="sbox"><h4><span class="ico">' + ic("palette") + '</span>២. ពណ៌កម្មវិធី</h4><div class="note">ពណ៌ងងឹតខាងដើម ស្រទន់ភ្នែក មិនចាំង — ល្អសម្រាប់ប្រើយូរ ឬពេលយប់</div><div class="tiles">'
    + DARKS.map(([id, n, bg, fg]) => tile('data-theme="' + id + '"', s.theme === id, ["p-dk " + id, '<span class="mini"><i></i><i></i><i></i></span>', "background:" + bg + ";color:" + fg], n)).join("")
    + tile('data-theme="dark"', s.theme === "dark", ["p-dark", '<span class="mini"><i></i><i></i><i></i></span>'], "កញ្ចក់")
    + tile('data-theme="light"', s.theme === "light", ["p-light", '<span class="mini"><i></i><i></i><i></i></span>'], "ភ្លឺ") + "</div></div>";
  h += '<div class="sbox"><h4><span class="ico">' + ic("image") + '</span>៣. ផ្ទៃខាងក្រោយ</h4><div class="note">ជ្រើសពណ៌ដែលអ្នកចូលចិត្ត ឬដាក់រូបរបស់អ្នក</div><div class="tiles">'
    + BGS.map(([b, n]) => tile('data-bg="' + b + '"', !photoOn && s.bg === b, ["p-" + b], n)).join("")
    + tile('data-mine="1"', photoOn, ["p-mine", S.background ? "" : ic("plus"), S.background ? "background-image:url(" + S.background + ")" : ""], S.background ? "រូបរបស់ខ្ញុំ" : "ដាក់រូបខ្ញុំ")
    + '</div><input type="file" id="bgFile" accept="image/*" style="display:none">'
    + (photoOn ? '<div class="slider">' + ic("sun") + '<input type="range" id="dimR" min="0" max="0.85" step="0.05" value="' + s.dim + '">' + ic("moon") + '</div><div class="note" style="margin:6px 0 0">រំកិលទៅស្ដាំ ដើម្បីធ្វើឲ្យរូបងងឹត ហើយអក្សរមើលច្បាស់។ <a href="#" id="chgBg" style="color:inherit">ប្ដូររូប</a></div>' : "")
    + "</div>";
  const vol = s.volume == null ? 0.6 : s.volume, sOn = s.sound !== false;
  h += '<div class="sbox"><h4><span class="ico">' + ic("sound") + '</span>៤. សំឡេង</h4><div class="note">សំឡេងតិចៗ ពេលចុច អូស ឬរំកិល</div><div class="tiles">'
    + tile('data-sound="on"', sOn, ["sz", ic("sound")], "បើកសំឡេង")
    + tile('data-sound="off"', !sOn, ["sz", ic("mute")], "បិទសំឡេង") + "</div>"
    + (sOn ? '<div class="slider">' + ic("mute") + '<input type="range" id="volR" min="0.1" max="1" step="0.05" value="' + vol + '">' + ic("sound") + "</div>" : "") + "</div>";
  // 2 — everything else, folded away so the screen stays simple
  h += '<details class="more-sec adv"' + (advOpen ? " open" : "") + '><summary>' + ic("sliders") + 'កំណត់បន្ថែម (ពណ៌ប៊ូតុង · កញ្ចក់ · ពុម្ពអក្សរ)</summary>';
  h += '<div class="sbox"><h4><span class="ico">' + ic("drop") + '</span>ពណ៌ប៊ូតុង និង ថ្ងៃនេះ</h4><div class="acs">'
    + ACCENTS.map(([id, c, n]) => '<button class="ac' + ((s.accent || "blue") === id ? " on" : "") + '" data-accent="' + id + '" title="' + n + '" style="--c:' + c + '"></button>').join("") + "</div>"
    + '<div class="glrow">ថ្លា<input type="range" id="glR" min="0" max="1" step="0.05" value="' + (s.glass == null ? 0.4 : s.glass) + '">ស្រអាប់</div>'
    + '<div class="note" style="margin:6px 0 0">រំកិលទៅ "ស្រអាប់" បើអក្សរមើលមិនច្បាស់</div></div>';
  h += '<div class="sbox"><h4><span class="ico">' + ic("font") + '</span>ពុម្ពអក្សរ</h4><div class="tiles">'
    + FONTS.map(([f, n]) => tile('data-font="' + f + '"', curF === f, ["ft", "កខគ ១២៣", "font-family:" + fontCss(f).replace(/"/g, "&quot;")], n)).join("") + "</div></div>";
  h += "</details>";
  h += '<div class="sbox"><h4><span class="ico">' + ic("save") + '</span>Backup — រក្សាទុក / យកមកវិញ</h4><div class="note">' + (S.user ? "ការងារ sync ក្នុងគណនី Google រួចហើយ។ Backup ជាឯកសារ ទុកសម្រាប់ការពារបន្ថែម។" : "រក្សាទុកការងារទាំងអស់ជាឯកសារ ដើម្បីយកទៅកុំព្យូទ័រផ្សេង ឬការពារកុំអោយបាត់។") + '</div>'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="bkSave">' + ic("download") + 'រក្សាទុកជាឯកសារ</button><button class="btn" id="bkLoad">' + ic("upload") + 'យកមកវិញពីឯកសារ</button></div><input type="file" id="bkFile" accept=".json,application/json" style="display:none"></div>';
  if (upd) h += '<div class="sbox"><h4><span class="ico">' + ic("download") + '</span>កំណែកម្មវិធី</h4><div id="updBox">' + updBoxHTML() + "</div></div>";
  $("mSet").innerHTML = h;
  $("ovSet").classList.add("show");
  const adv = document.querySelector("#mSet details.adv"); if (adv) adv.addEventListener("toggle", () => { advOpen = adv.open; });
  const m = $("mSet");
  m.onclick = async (e) => {
    if (e.target.id === "chgBg") { e.preventDefault(); $("bgFile").click(); return; }
    const t = e.target.closest("button"); if (!t) return;
    if (t.id === "xSet") { $("ovSet").classList.remove("show"); return; }
    if (t.dataset.bg) { store.setSettings({ bg: t.dataset.bg, usePhoto: false }); openSettings(); return; }
    if (t.dataset.mine) { if (S.background) { store.setSettings({ usePhoto: true }); openSettings(); } else $("bgFile").click(); return; }
    if (t.dataset.size) { store.setSettings({ textSize: Number(t.dataset.size) }); openSettings(); return; }
    if (t.dataset.accent) { store.setSettings({ accent: t.dataset.accent }); openSettings(); return; }
    if (t.dataset.font) { store.setSettings({ font: t.dataset.font }); openSettings(); return; }
    if (t.dataset.sound) { store.setSettings({ sound: t.dataset.sound === "on" }); openSettings(); if (t.dataset.sound === "on") snd.play("done"); return; }
    if (t.dataset.theme) { store.setSettings({ theme: t.dataset.theme }); openSettings(); return; }
    if (t.dataset.side) { store.setDevice({ side: t.dataset.side }); openSettings(); toast("wallpaper នឹងប្ដូរក្នុងពេលបន្តិចទៀត"); return; }
    if (t.id === "bkSave") {
      const blob = new Blob([store.exportData()], { type: "application/json" }), a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "khmer-calendar-backup-" + dkey(new Date()) + ".json"; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast("បានរក្សាទុក " + kh(S.tasks.length) + " ការងារ"); return;
    }
    if (t.id === "updNow") { installUpd(); return; }
    if (t.id === "updChk") { upd = { ...upd, status: "checking" }; renderUpd(); upd = await bridge.updateCheck(); renderUpd(); if (upd.status === "latest") toast("អ្នកកំពុងប្រើកំណែថ្មីបំផុត"); return; }
    if (t.id === "bkLoad") { $("bkFile").click(); return; }
    if (t.id === "cp") { const ta = $("bk"); ta.select(); try { document.execCommand("copy"); toast("បានចម្លង"); } catch (er) {} return; }
    if (t.id === "rs") { try { store.importData($("bk").value); toast("បានយកមកវិញ"); openSettings(); } catch (er) { toast("ទិន្នន័យមិនត្រឹមត្រូវ"); } return; }
  };
  const bf = $("bkFile"); bf.onchange = async () => {
    const file = bf.files && bf.files[0]; if (!file) return;
    try { const before = S.tasks.length; store.importData(await file.text()); snd.play("restore"); toast("បានយកមកវិញ · ថ្មី " + kh(Math.max(0, S.tasks.length - before)) + " ការងារ"); openSettings(); }
    catch (er) { snd.play("error"); toast("ឯកសារនេះមិនមែនជា backup ត្រឹមត្រូវទេ"); }
    bf.value = "";
  };
  const f = $("bgFile"); f.onchange = async () => {
    const file = f.files && f.files[0]; if (!file) return;
    try { toast("កំពុងដាក់រូប..."); const url = await shrinkImage(file); await store.setBackground(url); store.setSettings({ usePhoto: true, dim: S.settings.dim > 0.15 ? S.settings.dim : 0.35 }); openSettings(); toast("បានដាក់រូប"); }
    catch (er) { console.error(er); toast("ដាក់រូបមិនបាន សូមសាករូបផ្សេង"); }
  };
  const g = $("glR"); if (g) { g.oninput = () => document.documentElement.style.setProperty("--g", g.value); g.onchange = () => store.setSettings({ glass: Number(g.value) }); }
  const vr = $("volR"); if (vr) { vr.oninput = () => { snd.configure(true, Number(vr.value)); }; vr.onchange = () => { store.setSettings({ volume: Number(vr.value) }); snd.play("select"); }; }
  const r = $("dimR"); if (r) { r.oninput = () => { $("dim").style.opacity = r.value; }; r.onchange = () => store.setSettings({ dim: Number(r.value) }); }
}
async function shrinkImage(file) {
  const bmp = await createImageBitmap(file);
  let maxW = 1920, maxH = 1200, q = 0.82, out = "";
  for (let i = 0; i < 6; i++) {
    const sc = Math.min(1, maxW / bmp.width, maxH / bmp.height);
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    out = c.toDataURL("image/jpeg", q);
    if (out.length < 880000) return out;
    q -= 0.1; if (q < 0.5) { q = 0.7; maxW *= 0.8; maxH *= 0.8; }
  }
  if (out.length >= 1000000) throw new Error("too big");
  return out;
}

/* ================= QUICK POPUP MODE ================= */
function buildQuickPopup() {
  root.innerHTML = '<div class="qpop card">' + quickHTML(true) + '<div class="note" style="margin-top:auto;text-align:right">Enter = បន្ថែម · Esc = បិទ</div></div>';
  const p = new URLSearchParams(location.search).get("date"); if (p) qs.date = p;
  bindQuick(() => { setTimeout(() => bridge && bridge.closeQuick && bridge.closeQuick(), 700); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") bridge && bridge.closeQuick && bridge.closeQuick(); });
  if (bridge && bridge.onSelectDate) bridge.onSelectDate((k) => { qs.date = k || dkey(new Date()); resetQuick(); renderQuickChips(); $("qIn").focus(); });
  renderQuickChips(); setTimeout(() => $("qIn").focus(), 50);
}

/* ================= WALLPAPER MODE ================= */
function buildWallpaper() {
  const STAGE_W = 1920, STAGE_H = 1080;
  root.innerHTML = '<div id="stage"><div class="wp" id="wp"><div class="head card"><div class="today"><div class="bigday" id="wDay"></div><div><div class="d1" id="wD1"></div><div class="d2" id="wD2"></div></div></div><div class="mtitle" id="wM"></div></div>'
    + '<div class="body"><div class="card cal"><div class="dows">' + dowsHTML() + '</div><div class="grid" id="wGrid"></div>' + legendHTML() + '</div><div class="card side"><div class="h3">ការងារសំខាន់បំផុត</div><div id="wHero"></div><div class="h3"><span class="hx">' + ic("star", "is") + 'ថ្ងៃសំខាន់ៗខាងមុខ</span></div><div class="imp-list" id="wUp"></div><div class="h3" id="wOthH">ការងារផ្សេងៗ</div><div class="imp-list" id="wHol"></div></div></div></div></div>';
  const fit = () => { const st = $("stage"), s = Math.min(innerWidth / STAGE_W, innerHeight / STAGE_H); st.style.transform = "scale(" + s + ")"; st.style.left = (innerWidth - STAGE_W * s) / 2 + "px"; st.style.top = (innerHeight - STAGE_H * s) / 2 + "px"; };
  addEventListener("resize", fit); fit();
}
function renderWallpaper() {
  const n = new Date();
  $("wp").className = "wp center";
  $("wDay").textContent = kh(n.getDate()); $("wD1").textContent = K.solarFull(n);
  const l = K.lunar(n.getFullYear(), n.getMonth() + 1, n.getDate()); $("wD2").textContent = l ? K.lunarFull(l) : "";
  const v = new Date(n.getFullYear(), n.getMonth(), 1);
  $("wM").textContent = "ខែ" + MONTHS[v.getMonth()] + " " + kh(v.getFullYear());
  const g = gridHTML(v, null, 2); $("wGrid").style.gridTemplateRows = "repeat(" + g.weeks + ",minmax(0,1fr))"; $("wGrid").innerHTML = g.html;
  const tk = dkey(n);
  const up = pending(tk);
  const hero = up.find((t) => t.imp) || up[0];
  if (hero) {
    const dt = parseKey(hero.date), diff = dayDiff(n, dt);
    const big = diff === 0 ? "<b>ថ្ងៃនេះ</b>" : diff === 1 ? "<b>ស្អែក</b>" : "<b>" + kh(diff) + "</b><i>ថ្ងៃទៀត</i>";
    $("wHero").innerHTML = '<div class="hero"><div class="lbl">' + (diff > 1 ? "នៅសល់" : "&nbsp;") + '</div><div class="big">' + big + '</div><div class="tt">' + esc(hero.title) + '</div><div class="sub">' + K.solarFull(dt) + (hero.time ? " · " + K.khTime(hero.time) : "") + (hero.place ? "<br>" + ic("pin") + esc(hero.place) : "") + "</div></div>";
  } else $("wHero").innerHTML = '<div class="hero empty"><div class="tt">មិនទាន់មានការងារទេ</div><div class="sub">ចុច Ctrl+Alt+K ដើម្បីបន្ថែមការងារ<br>ចុច សំខាន់ ដើម្បីដាក់ការងារជា "សំខាន់"</div></div>';
  $("wUp").innerHTML = importantItems(4, hero) || '<div class="empty">—</div>';
  const oth = otherItems(3); $("wHol").innerHTML = oth; $("wOthH").style.display = oth ? "" : "none";
}

/* ================= sounds for every click, drag and slide ================= */
function soundFor(el, e) {
  const act = el.closest("[data-act]");
  if (act) {
    const t = S.tasks.find((x) => x.id === act.dataset.id);
    if (act.dataset.act === "toggle") return t && doneOn(t, selKey) ? "undone" : "done";
    if (act.dataset.act === "imp") return t && t.imp ? "unstar" : "star";
    if (act.dataset.act === "del") return "del";
    if (act.dataset.act === "edit") return "pop";
  }
  if (el.closest("#qAdd, [data-sound]")) return null; // these play their own sound
  if (el.closest("#qImp")) return qs.imp ? "unstar" : "star";
  if (el.closest("#prev")) return "pageBack";
  if (el.closest("#next, #gotoday")) return "page";
  if (el.closest("#openSet, #openHelp, #loginBtn, .avatar")) return "open";
  if (el.closest("#updBtn, #updNow")) return "login";
  if (el.closest("#xSet, #xHelp, #skip, #logout, #qCancelBtn, #sqx")) return "close";
  if (el.closest("select, input")) return null;
  if (el.closest(".tact")) return "restore";
  if (el.closest(".cell, .ib, .item, [data-date], [data-time]")) return "select";
  if (el.closest(".tile, .ac, summary, #qDateBtn, #qTimeBtn, #qMoreBtn")) return "pop";
  if (el.closest("button, a, .chk, label")) return "tap";
  return null;
}
function bindSounds() {
  if (MODE === "wallpaper") return;
  document.addEventListener("click", (e) => { const n = soundFor(e.target, e); if (n) snd.play(n); }, true);
  // sliders: a tick that rises as you drag right
  document.addEventListener("input", (e) => { const r = e.target; if (r.type === "range") snd.tick((r.value - r.min) / ((r.max - r.min) || 1)); }, true);
  document.addEventListener("change", (e) => { const r = e.target; if (r.type === "date" || r.type === "time" || r.type === "file" || r.tagName === "SELECT") snd.play("select"); }, true);
  // dragging the mouse across calendar days: soft ticks, one per day
  let lastCell = null;
  document.addEventListener("pointerover", (e) => {
    if (!(e.buttons & 1)) { lastCell = null; return; }
    const c = e.target.closest && e.target.closest(".cell"); if (!c || c === lastCell) return;
    lastCell = c; snd.sweep([...c.parentNode.children].indexOf(c));
  }, true);
  // dragging a window / text selection etc.: start and end cues
  let dragging = false;
  document.addEventListener("pointerdown", () => { dragging = false; }, true);
  document.addEventListener("pointermove", (e) => { if ((e.buttons & 1) && !dragging && (Math.abs(e.movementX) + Math.abs(e.movementY) > 3) && !e.target.closest('input[type="range"]')) { dragging = true; snd.play("tap"); } }, true);
}

/* ================= boot ================= */
function renderAll() {
  applyLook();
  if (MODE === "app") { renderGrid(); renderSide(); renderAcct(); }
  else if (MODE === "wallpaper") renderWallpaper();
}
let notifyTimer = null;
store.subscribe((st, byUser) => {
  renderAll();
  if (MODE === "app" && st.authChecked && !st.user) openLogin(false);
  if (st.ready && bridge && bridge.changed) { clearTimeout(notifyTimer); notifyTimer = setTimeout(() => bridge.changed(), 400); }
});
if (MODE === "app") buildApp(); else if (MODE === "quick") buildQuickPopup(); else buildWallpaper();
bindSounds();
store.init();
window.__khData = () => {
  const n = new Date(), out = [];
  for (let i = -1; i <= 2; i++) { const k = dkey(addDays(n, i)); S.tasks.forEach((t) => { if (occursOn(t, k)) out.push({ id: t.id, title: t.title, date: k, time: t.time || "", place: t.place || "", note: t.note || "", imp: !!t.imp, done: doneOn(t, k), remind: t.remind }); }); }
  return JSON.stringify({ tasks: out, user: S.user && S.user.email });
};
window.__khIsReady = () => document.fonts.ready.then(() => S.ready === true);
