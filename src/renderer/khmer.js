import momentkh from "@thyrith/momentkh";

const KD = "០១២៣៤៥៦៧៨៩";
export const kh = (n) => String(n).replace(/\d/g, (d) => KD[d]);
export const MONTHS = ["មករា","កុម្ភៈ","មីនា","មេសា","ឧសភា","មិថុនា","កក្កដា","សីហា","កញ្ញា","តុលា","វិច្ឆិកា","ធ្នូ"];
export const DOW = ["អាទិត្យ","ច័ន្ទ","អង្គារ","ពុធ","ព្រហស្បតិ៍","សុក្រ","សៅរ៍"];
export const DOWS = ["អាទិត្យ","ច័ន្ទ","អង្គារ","ពុធ","ព្រហ.","សុក្រ","សៅរ៍"];
export const pad = (n) => String(n).padStart(2, "0");
export const keyOf = (y, m, d) => y + "-" + pad(m) + "-" + pad(d);
export const parseKey = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
export const dkey = (dt) => keyOf(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
export const addDays = (dt, n) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + n);
export const dayDiff = (a, b) => Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
export const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const lunarCache = {};
export function lunar(y, m, d) {
  const k = keyOf(y, m, d);
  if (k in lunarCache) return lunarCache[k];
  let r = null;
  try { r = momentkh.fromGregorian(y, m, d).khmer; } catch (e) { r = null; }
  return (lunarCache[k] = r);
}
function isLastLunarDay(y, m, d) {
  const nx = new Date(y, m - 1, d + 1);
  const l = lunar(nx.getFullYear(), nx.getMonth() + 1, nx.getDate());
  return !!(l && l.day === 1 && l.moonPhase === 0);
}
export function isSila(y, m, d) {
  const l = lunar(y, m, d); if (!l) return false;
  if (l.moonPhase === 0) return l.day === 8 || l.day === 15;
  return l.day === 8 || ((l.day === 14 || l.day === 15) && isLastLunarDay(y, m, d));
}

/* Public holidays — rules match the 2027 sub-decree (22 days). */
const FIXED = {
  "01-01": ["ចូលឆ្នាំសកល", "ទិវាចូលឆ្នាំសកល"],
  "01-07": ["ទិវា ៧ មករា", "ទិវាជ័យជម្នះលើរបបប្រល័យពូជសាសន៍"],
  "03-08": ["ទិវានារី", "ទិវានារីអន្តរជាតិ"],
  "05-01": ["ទិវាពលកម្ម", "ទិវាពលកម្មអន្តរជាតិ"],
  "05-14": ["ព្រះជន្មព្រះមហាក្សត្រ", "ព្រះរាជពិធីបុណ្យចម្រើនព្រះជន្ម ព្រះករុណាព្រះមហាក្សត្រ"],
  "06-18": ["ព្រះជន្មព្រះវររាជមាតា", "ព្រះរាជពិធីបុណ្យចម្រើនព្រះជន្ម សម្ដេចព្រះវររាជមាតាជាតិខ្មែរ"],
  "09-24": ["ទិវារដ្ឋធម្មនុញ្ញ", "ទិវាប្រកាសរដ្ឋធម្មនុញ្ញ"],
  "10-15": ["ទិវាគោរពព្រះវិញ្ញាណក្ខន្ធ", "ទិវាប្រារព្ធពិធីគោរពព្រះវិញ្ញាណក្ខន្ធ ព្រះបរមរតនកោដ្ឋ"],
  "10-29": ["ទិវាគ្រងរាជ្យ", "ព្រះរាជពិធីគ្រងព្រះបរមរាជសម្បត្តិ ព្រះមហាក្សត្រ"],
  "11-09": ["បុណ្យឯករាជ្យជាតិ", "ពិធីបុណ្យឯករាជ្យជាតិ"],
  "12-29": ["ទិវាសន្តិភាព", "ទិវាសន្តិភាពនៅកម្ពុជា"],
};
const nyCache = {};
function newYear(y) { if (y in nyCache) return nyCache[y]; let r = null; try { r = momentkh.getNewYear(y); } catch (e) {} return (nyCache[y] = r); }
export function holiday(y, m, d) {
  const f = FIXED[pad(m) + "-" + pad(d)]; if (f) return { s: f[0], f: f[1] };
  const ny = newYear(y);
  if (ny && ny.month === m && d >= ny.day && d <= ny.day + 2) return { s: "ចូលឆ្នាំខ្មែរ", f: "ពិធីបុណ្យចូលឆ្នាំថ្មី ប្រពៃណីជាតិ" };
  const l = lunar(y, m, d); if (!l) return null;
  const w = l.moonPhase === 0, mi = l.monthIndex, dd = l.day;
  if (mi === 5 && w && dd === 15) return { s: "វិសាខបូជា", f: "ពិធីបុណ្យវិសាខបូជា" };
  if (mi === 5 && !w && dd === 4) return { s: "ច្រត់ព្រះនង្គ័ល", f: "ព្រះរាជពិធីច្រត់ព្រះនង្គ័ល" };
  if ((mi === 9 && !w && (dd === 14 || dd === 15)) || (mi === 10 && w && dd === 1)) return { s: "ភ្ជុំបិណ្ឌ", f: "ពិធីបុណ្យភ្ជុំបិណ្ឌ" };
  if (mi === 11 && ((w && (dd === 14 || dd === 15)) || (!w && dd === 1))) return { s: "បុណ្យអុំទូក", f: "ព្រះរាជពិធីបុណ្យអុំទូក បណ្ដែតប្រទីប សំពះព្រះខែ និងអកអំបុក" };
  return null;
}
export const lunarShort = (l) => kh(l.day) + l.moonPhaseName;
export const lunarFull = (l) => "ថ្ងៃ" + kh(l.day) + l.moonPhaseName + " ខែ" + l.monthName + " ឆ្នាំ" + l.animalYearName + " " + l.sakName + " ព.ស. " + kh(l.beYear);

export function partOfDay(h) { return h < 12 ? "ព្រឹក" : h < 17 ? "រសៀល" : h < 19 ? "ល្ងាច" : "យប់"; }
export function khTime(t) {
  if (!t) return "";
  const [h, mi] = t.split(":").map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return kh(h12) + ":" + kh(pad(mi)) + " " + partOfDay(h);
}
export function solarFull(dt) { return "ថ្ងៃ" + DOW[dt.getDay()] + " ទី" + kh(dt.getDate()) + " ខែ" + MONTHS[dt.getMonth()] + " ឆ្នាំ" + kh(dt.getFullYear()); }
export function countdown(diff) {
  if (diff < 0) return ["ហួស " + kh(-diff) + " ថ្ងៃ", "late"];
  if (diff === 0) return ["ថ្ងៃនេះ", "hot"];
  if (diff === 1) return ["ស្អែក", "hot"];
  return ["នៅសល់ " + kh(diff) + " ថ្ងៃ", diff <= 3 ? "hot" : ""];
}
export function nextHolidays(from, n) {
  const out = []; let last = null; let dt = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  for (let i = 0; i < 400 && out.length < n; i++) {
    const h = holiday(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
    if (h) {
      if (last && last.s === h.s && dayDiff(last.end, dt) === 1) { last.end = new Date(dt); last.n++; }
      else { last = { s: h.s, f: h.f, start: new Date(dt), end: new Date(dt), n: 1 }; out.push(last); }
    }
    dt = addDays(dt, 1);
  }
  return out;
}
