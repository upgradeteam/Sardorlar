// Sardorlar tarmog'i: ma'lumot qatlami (Firebase yoki demo) va umumiy yordamchilar.
import { FIREBASE, EMULATOR } from './config.js?v=16';
import { REGIONS, OTHER, TYPES, STATUS } from './regions.js?v=16';
export { REGIONS, OTHER, TYPES, STATUS };

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = id => document.getElementById(id);
export const normPhone = v => {
  let d = String(v || '').replace(/\D/g, '');
  if (d.length === 9) d = '998' + d;
  return /^998\d{9}$/.test(d) ? d : '';
};
// Qidiruv matni telefon raqamiga o'xshasa (kamida 9 raqam), to'liq raqamga aylantiriladi.
export const phoneQuery = q => { const d = String(q || '').replace(/[\s+()-]/g, ''); return /^\d{9,12}$/.test(d) ? normPhone(d) : ''; };
// Test (demo) sardorning raqami qanday saqlangan bo'lmasin, hech qachon to'liq ko'rinmaydi.
export const maskDemo = s => s && s.demo === true && typeof s.phone === 'string' && /^\d{12}$/.test(s.phone) ? { ...s, phone: s.phone.slice(0, 5) + '*****' + s.phone.slice(-2) } : s;
export const showPhone = p => !p ? '' : p.includes('*') ? `+${p.slice(0, 5)} *** ** ${p.slice(-2)}` : `+${p.slice(0, 3)} ${p.slice(3, 5)} ${p.slice(5, 8)} ${p.slice(8, 10)} ${p.slice(10)}`;
// Qo'ng'iroq qilsa bo'ladigan to'liq raqammi (yulduzchali raqam emas).
export const callable = p => /^998\d{9}$/.test(p || '');
export const tgLink = t => { const u = String(t || '').replace(/^@/, '').replace(/^https?:\/\/t\.me\//, ''); return /^[A-Za-z0-9_]{3,40}$/.test(u) ? 'https://t.me/' + u : ''; };
export const validProof = p => p === '' || /^https:\/\/t\.me\/[^\s]{2,280}$/.test(p);
export const fmtDate = ms => { if (!ms) return ''; const d = new Date(ms); return d.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short', year: 'numeric' }); };
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const forMe = (t, p) => p && (t.region === 'all' || t.region === p.region) && (t.type === 'all' || t.type === p.type);

export function toast(msg, bad) {
  let t = $('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = msg; t.className = 'show' + (bad ? ' bad' : '');
  clearTimeout(toast.h); toast.h = setTimeout(() => t.className = '', 3600);
}

export function errText(e) {
  const c = String(e?.code || e?.message || e);
  const map = {
    'auth/invalid-email': "Email noto'g'ri yozilgan.",
    'auth/email-already-in-use': "Bu email bilan akkaunt bor. \"Kirish\" ni bosing.",
    'auth/weak-password': "Parol kamida 6 belgidan iborat bo'lsin.",
    'auth/invalid-credential': "Email yoki parol noto'g'ri.",
    'auth/wrong-password': "Email yoki parol noto'g'ri.",
    'auth/user-not-found': "Bunday akkaunt topilmadi.",
    'auth/too-many-requests': "Juda ko'p urinish. Birozdan keyin qayta urining.",
    'auth/popup-closed-by-user': "Oyna yopildi. Qayta urining.",
    'auth/network-request-failed': "Internet aloqasi yo'q.",
    'permission-denied': "Ruxsat yo'q.",
    'phone-taken': "Bu telefon raqami boshqa sardor nomida ro'yxatdan o'tgan.",
    'not-found': "Topilmadi.",
    'demo-account': "Bu sinov (demo) hisob. Unga admin berib bo'lmaydi.",
    'eco-full': "Bu aksiyada bo'sh joy qolmadi.",
    'eco-own': "O'zingiz tashkil qilgan aksiyaga yozilish shart emas.",
    'eco-came': "Kelganingiz belgilangan, endi yozilishni bekor qilib bo'lmaydi.",
    'eco-already': 'Siz bu aksiyada allaqachon belgilangansiz.',
    'eco-not-joined': "Avval aksiyaga yoziling, keyin QR kodni skanerlang.",
    'eco-bad-code': "Kod noto'g'ri yoki eskirgan. Tashkilotchining telefonidagi yangi QR kodni skanerlang.",
    'self-chat': "O'zingizga yozib bo'lmaydi.",
    'bad-news': "Sarlavha (3-120 belgi) va matn (2000 belgigacha) yozing. Havola https:// bilan boshlansin."
  };
  for (const k in map) if (c.includes(k)) return map[k];
  const msg = e?.message && e.message !== c ? ' ' + String(e.message).slice(0, 400) : '';
  return "Xatolik: " + c + msg;
}

// Qidiruvli tanlov (yozib qidiriladi, ro'yxatdan tanlanadi)
const fold = t => (t || '').toLowerCase().replace(/[‘’ʻʼ`´']/g, '').replace(/\s+/g, ' ').trim();
let comboSeq = 0;
export function combo(box, { placeholder = '', all = false, allText = 'Hammasi', allowOther = false, otherText = OTHER } = {}) {
  const id = 'cb' + (++comboSeq);
  box.classList.add('combo');
  box.innerHTML = `<input type="text" role="combobox" autocomplete="off" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}"><ul role="listbox" id="${id}" hidden></ul>`;
  const inp = box.querySelector('input'), ul = box.querySelector('ul');
  if (box.id) inp.id = box.id + 'In';
  let opts = [], val = '', act = -1, shown = [];
  const label = v => v || (all ? allText : '');
  const emit = () => box.dispatchEvent(new Event('change', { bubbles: true }));
  const close = () => { ul.hidden = true; inp.setAttribute('aria-expanded', 'false'); act = -1; };
  const choose = v => { const ch = v !== val; val = v; inp.value = label(v); close(); if (ch) emit(); };
  function render() {
    const q = fold(inp.value === label(val) ? '' : inp.value);
    const hit = q ? opts.filter(o => fold(o).includes(q)) : opts;
    shown = [];
    if (all && (!q || fold(allText).includes(q))) shown.push({ v: '', t: allText });
    hit.slice(0, 80).forEach(o => shown.push({ v: o, t: o }));
    const exact = q && opts.some(o => fold(o) === q);
    if (allowOther && q && !exact) shown.push({ v: inp.value.trim(), t: `${otherText}: «${inp.value.trim()}» deb yozish`, other: true });
    ul.innerHTML = shown.map((o, i) => `<li role="option" id="${id}-${i}" data-i="${i}" class="${o.other ? 'other' : ''}${o.v === val && !o.other ? ' sel' : ''}">${esc(o.t)}</li>`).join('') +
      (hit.length > 80 ? `<li class="more" aria-disabled="true">Yana ${hit.length - 80} ta. Aniqroq yozing.</li>` : '') +
      (!shown.length ? `<li class="more" aria-disabled="true">${opts.length ? 'Topilmadi' : "Ro'yxat bo'sh"}</li>` : '');
    act = -1; ul.hidden = false; inp.setAttribute('aria-expanded', 'true');
  }
  const mark = () => { [...ul.children].forEach((li, i) => li.classList.toggle('act', i === act)); const li = ul.children[act]; if (li) { li.scrollIntoView({ block: 'nearest' }); inp.setAttribute('aria-activedescendant', li.id); } };
  inp.addEventListener('focus', () => { inp.select(); render(); });
  inp.addEventListener('input', render);
  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (ul.hidden) render(); act = Math.min(act + 1, shown.length - 1); mark(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); act = Math.max(act - 1, 0); mark(); }
    else if (e.key === 'Enter') { if (!ul.hidden) { e.preventDefault(); const o = shown[act >= 0 ? act : 0]; if (o) choose(o.v); } }
    else if (e.key === 'Escape') { inp.value = label(val); close(); }
  });
  ul.addEventListener('mousedown', e => e.preventDefault());
  ul.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) choose(shown[+li.dataset.i].v); });
  inp.addEventListener('blur', () => {
    const q = fold(inp.value);
    if (!q) { choose(''); return; }
    const m = opts.find(o => fold(o) === q);
    if (m) choose(m); else if (allowOther) choose(inp.value.trim()); else { inp.value = label(val); close(); }
  });
  const api = {
    get value() { return val; },
    set value(v) { val = v || ''; inp.value = label(val); },
    setOptions(list, keep = false) { opts = list || []; if (!keep || (val && !allowOther && !opts.includes(val))) { val = ''; } inp.value = label(val); },
    set disabled(d) { inp.disabled = d; inp.placeholder = d ? (box.dataset.off || '') : placeholder; },
    get disabled() { return inp.disabled; },
    input: inp
  };
  Object.defineProperty(box, 'value', { get: () => val, configurable: true });
  api.disabled = false;
  return api;
}

// Oddiy <select> ni shisha (liquid glass) ro'yxatli tanlovga aylantiradi. Asl select joyida qoladi
// (yashirin), shuning uchun .value va "change" hodisasi avvalgidek ishlaydi.
let protoPatched = false;
function patchSelectProto() {
  if (protoPatched) return; protoPatched = true;
  const P = HTMLSelectElement.prototype;
  for (const k of ['value', 'selectedIndex']) {
    const d = Object.getOwnPropertyDescriptor(P, k);
    if (!d || !d.set) continue;
    Object.defineProperty(P, k, { configurable: true, enumerable: d.enumerable, get: d.get, set(v) { d.set.call(this, v); this._gsync?.(); } });
  }
}
export function glassSelect(sel) {
  if (!sel || sel.dataset.glass) return;
  sel.dataset.glass = '1';
  const box = document.createElement('div'); box.className = 'combo gsel';
  const id = 'gs' + (++comboSeq);
  box.innerHTML = `<button type="button" class="gsel-btn" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2"/></svg></button><ul role="listbox" id="${id}" hidden></ul>`;
  sel.after(box); sel.classList.add('gsel-native'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
  const btn = box.firstElementChild, txt = btn.firstElementChild, ul = box.lastElementChild;
  if (sel.id) { btn.id = sel.id + 'Btn'; const lb = document.querySelector(`label[for="${sel.id}"]`); if (lb) lb.htmlFor = btn.id; }
  let act = -1;
  const sync = () => { const o = sel.options[sel.selectedIndex]; txt.textContent = o ? o.textContent : ''; btn.disabled = sel.disabled; };
  const close = () => { ul.hidden = true; btn.setAttribute('aria-expanded', 'false'); act = -1; };
  const open = () => {
    ul.innerHTML = [...sel.options].map((o, i) => `<li role="option" data-i="${i}" id="${id}-${i}" class="${i === sel.selectedIndex ? 'sel' : ''}" aria-selected="${i === sel.selectedIndex}">${esc(o.textContent)}</li>`).join('');
    ul.hidden = false; btn.setAttribute('aria-expanded', 'true'); act = sel.selectedIndex; mark();
  };
  const mark = () => { [...ul.children].forEach((li, i) => li.classList.toggle('act', i === act)); const li = ul.children[act]; if (li) { li.scrollIntoView?.({ block: 'nearest' }); btn.setAttribute('aria-activedescendant', li.id); } };
  const choose = i => { const ch = i !== sel.selectedIndex; sel.selectedIndex = i; sync(); close(); btn.focus(); if (ch) sel.dispatchEvent(new Event('change', { bubbles: true })); };
  btn.addEventListener('click', () => ul.hidden ? open() : close());
  btn.addEventListener('keydown', e => {
    const n = sel.options.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (ul.hidden) open(); act = Math.max(0, Math.min(n - 1, act + (e.key === 'ArrowDown' ? 1 : -1))); mark(); }
    else if ((e.key === 'Enter' || e.key === ' ') && !ul.hidden) { e.preventDefault(); if (act >= 0) choose(act); }
    else if (e.key === 'Escape') close();
  });
  ul.addEventListener('mousedown', e => e.preventDefault());
  ul.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) choose(+li.dataset.i); });
  btn.addEventListener('blur', () => setTimeout(() => { if (!box.contains(document.activeElement)) close(); }, 120));
  // Kod select.value ni o'zgartirsa yoki variantlarni almashtirsa, yozuv ham yangilanadi.
  patchSelectProto(); sel._gsync = sync;
  new MutationObserver(sync).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
  sel.addEventListener('change', sync);
  sync();
}
export const glassAll = root => (root || document).querySelectorAll('select').forEach(glassSelect);

// Kunduzgi / tungi rejim: telefon sozlamasiga ergashadi, tanlov eslab qolinadi.
const THEME_KEY = 'sn_theme';
// Kunduzgi / tungi rejim: 'auto' (telefon bo'yicha), 'light', 'dark'. Tanlov eslab qolinadi.
export function initTheme(seg) {
  const root = document.documentElement;
  let mode = 'auto';
  try { const t = localStorage.getItem(THEME_KEY); if (t === 'light' || t === 'dark') mode = t; } catch { }
  const apply = () => {
    if (mode === 'auto') delete root.dataset.theme; else root.dataset.theme = mode;
    seg?.querySelectorAll('[data-theme]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.theme === mode)));
  };
  const set = m => { mode = m; try { m === 'auto' ? localStorage.removeItem(THEME_KEY) : localStorage.setItem(THEME_KEY, m); } catch { } apply(); };
  seg?.addEventListener('click', e => { const b = e.target.closest('[data-theme]'); if (b) set(b.dataset.theme); });
  apply();
  return { get mode() { return mode; }, set };
}

// Ism-familiyadan bosh harflar (profil tugmasi uchun)
export function initials(name) {
  const p = String(name || '').trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] || '') + (p[1]?.[0] || '')).toUpperCase() || '?';
}

// Yangilik matnini tekshirish (ikkala rejimda ham)
const validLink = l => !l || (/^https:\/\/\S+$/.test(l) && l.length <= 300);
function newsOk(n) {
  const t = String(n.title || '').trim(), x = String(n.text || '').trim(), l = String(n.link || '').trim();
  if (t.length < 3 || t.length > 120 || x.length < 1 || x.length > 2000 || !validLink(l)) { const e = new Error('bad-news'); e.code = 'bad-news'; throw e; }
  return { title: t, text: x, link: l };
}

let mahallaData = null;
export async function mahallas(region, district) {
  if (!mahallaData) mahallaData = import('./mahallas.js?v=16').then(m => m.MAHALLAS).catch(() => ({}));
  return (await mahallaData)[region + '|' + district] || [];
}

// Viloyat -> tuman/shahar -> mahalla kaskadi
export function cascade(regionSel, districtBox, mahallaBox, { all = false, allText = 'Hammasi' } = {}) {
  regionSel.innerHTML = (all ? `<option value="">${allText}</option>` : '<option value="">Viloyatni tanlang</option>') +
    Object.keys(REGIONS).map(r => `<option>${esc(r)}</option>`).join('');
  districtBox.dataset.off = 'Avval viloyatni tanlang';
  const dc = combo(districtBox, { placeholder: 'Yozing yoki tanlang', all, allText, allowOther: !all });
  let mc = null;
  if (mahallaBox) { mahallaBox.dataset.off = 'Avval tumanni tanlang'; mc = combo(mahallaBox, { placeholder: 'Mahalla nomini yozing', all, allText, allowOther: !all }); }
  let seq = 0;
  async function fillM(keep) {
    if (!mc) return;
    const my = ++seq, r = regionSel.value, d = dc.value;
    if (!d) { mc.setOptions([], false); mc.disabled = true; return; }
    mc.disabled = false;
    const list = await mahallas(r, d);
    if (my !== seq) return;
    mc.setOptions(list, keep);
  }
  function fillD(keep) {
    const list = REGIONS[regionSel.value] || [];
    dc.setOptions(list, keep); dc.disabled = !list.length;
    return fillM(keep);
  }
  regionSel.addEventListener('change', () => fillD(false));
  districtBox.addEventListener('change', () => fillM(false));
  fillD(false);
  return {
    async set(r, d, m) { regionSel.value = r || ''; dc.setOptions(REGIONS[regionSel.value] || []); dc.disabled = !(REGIONS[regionSel.value] || []).length; dc.value = d || ''; await fillM(false); if (mc) mc.value = m || ''; },
    district() { return dc.value.trim(); },
    mahalla() { return mc ? mc.value.trim() : ''; },
    d: dc, m: mc
  };
}

// ================= NAMUNA (DEMO) HISOBLAR =================
// Sinov uchun to'qima sardorlar. Har birida demo: true, ID si demo_0001 ko'rinishida.
// Raqam faqat yulduzchali saqlanadi: +99890 *** ** 56. To'liq raqam umuman yozilmaydi,
// shuning uchun begona odamning raqami chiqib qolmaydi. Hech kim ular nomidan kira olmaydi.
export const DEMO_TOTAL = 203;
const FIRST_M = ['Abdulla', 'Akmal', 'Alisher', 'Anvar', 'Asadbek', 'Aziz', 'Bahodir', 'Bekzod', 'Bobur', 'Doniyor', 'Elyor', 'Farrux', 'Firdavs', 'Islom', 'Ibrohim', 'Jahongir', 'Jasur', 'Javohir', 'Kamron', 'Mirjalol', 'Muhammadali', 'Nodir', 'Otabek', 'Ozodbek', 'Rustam', 'Sanjar', 'Sardor', 'Sherzod', 'Shohruh', 'Sirojiddin', 'Temur', 'Umid', 'Xurshid', 'Yusuf', 'Zafar', 'Diyorbek', 'Ulug\'bek', 'Abbos', 'Behruz', 'Ilhom'];
const FIRST_F = ['Aziza', 'Barno', 'Charos', 'Dilnoza', 'Dildora', 'Durdona', 'Feruza', 'Gulnoza', 'Gulruh', 'Hilola', 'Iroda', 'Kamola', 'Lobar', 'Madina', 'Malika', 'Mohinur', 'Munisa', 'Nargiza', 'Nigora', 'Nilufar', 'Robiya', 'Sabina', 'Sevara', 'Shahzoda', 'Shahnoza', 'Sitora', 'Umida', 'Xadicha', 'Yulduz', 'Zarina', 'Zilola', 'Mohira', 'Ruxshona', 'Oydin', 'Marjona', 'Asal', 'Sarvinoz', 'Mubina', 'Gulasal', 'Fotima'];
const LAST = ['Abdullayev', 'Aliyev', 'Azimov', 'Boboyev', 'Ergashev', 'Hamidov', 'Ismoilov', 'Jo\'rayev', 'Karimov', 'Mahmudov', 'Mirzayev', 'Mo\'minov', 'Nazarov', 'Nurmatov', 'Olimov', 'Qodirov', 'Rahimov', 'Rasulov', 'Sadikov', 'Salimov', 'Sharipov', 'Sobirov', 'Sultonov', 'Tursunov', 'Usmonov', 'Valiyev', 'Xolmatov', 'Yo\'ldoshev', 'Yusupov', 'Zokirov', 'Hasanov', 'To\'xtayev', 'Qosimov', 'Raximov', 'Tojiboyev', 'Umarov', 'Xasanov', 'Ahmedov', 'Bakirov', 'Davronov'];
// Taxminiy aholi ulushi bo'yicha viloyatlarga taqsimlash.
const HOME_REGION = "Farg'ona viloyati";
const REGION_WEIGHT = { "Andijon viloyati": 34, "Buxoro viloyati": 20, "Farg'ona viloyati": 40, "Jizzax viloyati": 15, "Namangan viloyati": 30, "Navoiy viloyati": 11, "Qashqadaryo viloyati": 36, "Qoraqalpog'iston Respublikasi": 20, "Samarqand viloyati": 42, "Sirdaryo viloyati": 9, "Surxondaryo viloyati": 29, "Toshkent viloyati": 30, "Toshkent shahri": 30, "Xorazm viloyati": 19 };
export const demoId = i => 'demo_' + String(i).padStart(4, '0');
const DEMO_PREFIX = ['90', '91', '93', '94'];
export async function genSamples(from = 1, to = DEMO_TOTAL) {
  let seed = 20261217;
  const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = a => a[Math.floor(rnd() * a.length)];
  // Har 9-tasi boshqa viloyatlardan (har viloyatda kamida bittadan), qolgani Farg'ona viloyatidan.
  const regions = Object.keys(REGIONS).filter(r => r !== HOME_REGION), wsum = regions.reduce((n, r) => n + (REGION_WEIGHT[r] || 20), 0);
  const pickOther = () => { let x = rnd() * wsum; for (const r of regions) { x -= REGION_WEIGHT[r] || 20; if (x < 0) return r; } return regions[0]; };
  // Har bir viloyatda kamida bitta sardor bo'lsin: avval hammasidan bittadan, keyin vazniga qarab.
  let others = 0;
  const pickRegion = i => i % 9 === 0 ? (others < regions.length ? regions[others++] : pickOther()) : HOME_REGION;
  const now = Date.now(), out = [];
  const phone = () => '998' + pick(DEMO_PREFIX) + '*****' + String(Math.floor(rnd() * 100)).padStart(2, '0');
  for (let i = 1; i <= to; i++) {
    const region = pickRegion(i);
    let district, list = [];
    for (let k = 0; k < 6 && !list.length; k++) { district = pick(REGIONS[region]); list = await mahallas(region, district); }
    const female = rnd() < 0.5, last = pick(LAST);
    const name = (female ? pick(FIRST_F) : pick(FIRST_M)) + ' ' + (female ? last + 'a' : last);
    const type = rnd() < 0.08 ? TYPES[0] : pick(TYPES.slice(1));
    const mahalla = list.length ? pick(list) : '';
    const at = now - Math.floor(rnd() * 120) * 864e5 - Math.floor(rnd() * 864e5);
    const ph = phone();
    // Topshiriqlarga javoblar soni: ko'pchilik faol, ba'zilar hali javob bermagan.
    // Test sardorning reyting ko'rsatkichlari kichik: bajarilgan topshiriq ham, eko aksiya ham ko'pi bilan 2 ta.
    const answered = rnd() < 0.15 ? 0 : 1 + Math.floor(rnd() * 3), done = Math.min(2, Math.round(answered * (0.35 + rnd() * 0.65)));
    // Eko aksiyalarda qatnashgani (QR bilan belgilangan) soni.
    const eco = rnd() < 0.45 ? 0 : 1 + Math.floor(rnd() * rnd() * 2);
    if (i < from || !mahalla) continue;
    out.push({ id: demoId(i), name, nameLower: name.toLowerCase(), phone: ph, telegram: '', region, district, mahalla, type, gender: female ? 'f' : 'm', done, answered, eco, at, updated: at, demo: true });
  }
  return out;
}

// ================= MUAMMOLAR VA EKO AKSIYALAR (umumiy) =================
export const PROB_CATS = ["Ta'lim", "Sog'liq", 'Bandlik', "Bo'sh vaqt va sport", 'Ijtimoiy yordam', 'Xavfsizlik', 'Ekologiya', 'Boshqa'];
export const PROB_STATUS = { new: { t: 'Yangi', c: 'need' }, work: { t: "Ko'rib chiqilmoqda", c: 'no' }, done: { t: 'Hal qilindi', c: 'ok' } };
export function checkProblem(f) {
  if (!PROB_CATS.includes(f.category)) return 'Muammo turini tanlang.';
  if (String(f.text || '').trim().length < 10) return "Muammoni kamida 10 ta harf bilan yozing.";
  if (String(f.text).length > 2000) return 'Matn juda uzun (2000 belgigacha).';
  if (String(f.street || '').length > 120) return "Ko'cha nomi juda uzun.";
  if (f.link && !validProof(f.link)) return "Havola https://t.me/ bilan boshlanishi kerak.";
  return '';
}
export function checkEco(f) {
  if (String(f.title || '').trim().length < 3) return 'Aksiya nomini yozing.';
  if (String(f.place || '').trim().length < 3) return "Qayerda bo'lishini yozing.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date || '')) return 'Sanani tanlang.';
  if (f.date < today()) return "O'tib ketgan sana tanlangan.";
  if (!/^[0-2]\d:[0-5]\d$/.test(f.time || '')) return 'Vaqtni tanlang.';
  if (!(Number.isInteger(f.need) && f.need >= 1 && f.need <= 500)) return 'Nechta volontyor kerakligini yozing (1 dan 500 gacha).';
  if (!f.region || !f.district) return 'Viloyat va tumanni tanlang.';
  if (String(f.note || '').length > 500) return 'Izoh juda uzun.';
  return '';
}
// QR kod: 8 ta belgi, adashtiradigan harflarsiz. Har daqiqada yangilanadi, 2 daqiqa amal qiladi.
export function newCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(8));
  return [...b].map(x => A[x % A.length]).join('');
}
export const QR_LIFE = 120000;
const ecoClean = f => ({ title: f.title.trim(), place: f.place.trim(), note: (f.note || '').trim(), lat: typeof f.lat === 'number' ? Math.round(f.lat * 1e5) / 1e5 : null, lng: typeof f.lng === 'number' ? Math.round(f.lng * 1e5) / 1e5 : null, region: f.region, district: f.district, date: f.date, time: f.time, need: f.need });
const ecoSort = (a, b) => (a.date + a.time).localeCompare(b.date + b.time);

// Profildan katalogda ko'rinadigan qism. Yashirilgan raqam/Telegram bo'sh qoladi
// (haqiqiysi faqat egasi va adminlar ko'radigan sardorPrivate da saqlanadi).
function publicSardor(p) {
  const hidePhone = !!p.hidePhone, hideTg = !!p.hideTg;
  return { name: p.name, nameLower: p.name.toLowerCase(), phone: hidePhone ? '' : p.phone, telegram: hideTg ? '' : p.telegram, region: p.region, district: p.district, mahalla: p.mahalla, type: p.type, gender: p.gender, hidePhone, hideTg };
}
async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) await fn(items[i++]); })); }
// Demo rejimi uchun: statistikani xotiradagi ro'yxatdan hisoblash (haqiqiy saytdagi bilan bir xil shakl).
// Toshkent vaqti bo'yicha bugungi sana, YYYY-MM-DD. Statistika har kuni 00:00 dan keyin yangilanadi.
// Yutuqlar uchun kun raqami (Toshkent vaqti, UTC+5). Qoidalardagi dayNo() bilan bir xil.
export const achDay = (ms = Date.now()) => Math.floor((ms + 18000000) / 86400000);
// Kirish kunlari: kuniga bir marta yangilanadi.
export function nextActivity(old, day) {
  if (old && old.day >= day) return null;
  if (!old) return { day, days: 1, streak: 1, best: 1 };
  const streak = old.day === day - 1 ? old.streak + 1 : 1;
  return { day, days: old.days + 1, streak, best: Math.max(old.best, streak) };
}
// Tavsiyanoma nomzodi bo'ladigan qiyin kuboklar (qoidalar bilan tekshiriladigan ma'lumotdan).
export function hardTrophies({ done = 0, best = 0, sprints = 0, champ = false, eco = 0 }) {
  const t = [];
  if (done >= 100) t.push("Yuzlik (100 ta bajarilgan topshiriq)"); else if (done >= 50) t.push("Ellik (50 ta bajarilgan topshiriq)");
  if (best >= 100) t.push("Temir iroda (100 kun ketma-ket)"); else if (best >= 30) t.push("Oylik olov (30 kun ketma-ket)");
  if (sprints >= 5) t.push(`Sprinter (${sprints} marta birinchi 10 talikda)`);
  if (champ) t.push('Bosh chempion (respublika reytingida 1-o\'rin)');
  if (eco >= 20) t.push(`Tabiat himoyachisi (${eco} ta eko aksiya)`);
  return t;
}
export function tashkentDay(ms = Date.now()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tashkent', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
}
// eco: { uid: QR bilan tasdiqlangan aksiyalar soni } (ecoStats dan); demo hisoblarda s.eco.
export function buildStats(list, eco = {}, ecoEvents = 0) {
  const st = { at: Date.now(), total: list.length, gender: { m: 0, f: 0 }, regions: {}, districts: {}, types: {}, mahallas: [], top: [], ecoTop: [], ecoTotal: 0, ecoEvents };
  const ecoOf = s => s.demo ? (s.eco || 0) : (eco[s.id] || 0);
  const add = (o, k, s) => { const a = o[k] ||= { n: 0, done: 0, ans: 0, eco: 0 }; a.n++; a.done += s.done || 0; a.ans += s.answered || 0; a.eco += ecoOf(s); };
  const mh = {};
  for (const s of list) {
    if (s.gender in st.gender) st.gender[s.gender]++;
    add(st.regions, s.region, s); add(st.districts, s.region + '|' + s.district, s); add(st.types, s.type, s);
    add(mh, s.region + '|' + s.district + '|' + s.mahalla, s);
  }
  st.mahallas = Object.entries(mh).filter(([, a]) => a.done).map(([k, a]) => { const [r, d, m] = k.split('|'); return { r, d, m, ...a }; }).sort((a, b) => b.done - a.done || b.n - a.n).slice(0, 30);
  st.ecoTotal = list.reduce((n, s) => n + ecoOf(s), 0);
  st.ecoTop = list.filter(s => ecoOf(s)).sort((a, b) => ecoOf(b) - ecoOf(a)).slice(0, 20).map(s => ({ id: s.id, name: s.name, region: s.region, district: s.district, mahalla: s.mahalla, gender: s.gender || '', eco: ecoOf(s) }));
  st.top = list.filter(s => s.done).sort((a, b) => b.done - a.done).slice(0, 20).map(s => ({ id: s.id, name: s.name, region: s.region, district: s.district, mahalla: s.mahalla, type: s.type, gender: s.gender || '', done: s.done || 0, ans: s.answered || 0 }));
  return st;
}

// Shrift o'lchami: s / m / l / xl (qurilmada eslab qolinadi)
const FONT_KEY = 'sn_font';
export function initFont(seg) {
  const root = document.documentElement;
  let f = 'm'; try { const t = localStorage.getItem(FONT_KEY); if (['s', 'l', 'xl'].includes(t)) f = t; } catch { }
  const apply = () => { if (f === 'm') delete root.dataset.font; else root.dataset.font = f; seg?.querySelectorAll('[data-font]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.font === f))); };
  seg?.addEventListener('click', e => { const b = e.target.closest('[data-font]'); if (!b) return; f = b.dataset.font; try { f === 'm' ? localStorage.removeItem(FONT_KEY) : localStorage.setItem(FONT_KEY, f); } catch { } apply(); });
  apply();
}

// ======================= DEMO REJIMI =======================
const DEMO_KEY = 'sn_demo_v7';
export const DEMO_SUPER = 'super@demo.uz';
function demoSeed() {
  const now = Date.now(), day = 864e5;
  const F9 = [1, 3, 5, 7, 9];
  const s = (i, name, region, district, mahalla, type, tg) => ({ id: 'seed' + i, name, nameLower: name.toLowerCase(), phone: '', telegram: '', demo: true, region, district, mahalla, type, gender: F9.includes(i) ? 'f' : 'm', at: now - (20 - i) * day });
  const sardors = [
    s(1, 'Dilnoza Karimova', "Farg'ona viloyati", 'Oltiariq tumani', "Bug'doychi", 'Mutolaa', 'dilnoza_k'),
    s(2, 'Jasur Toshpulatov', "Farg'ona viloyati", "Marg'ilon shahri", "Ipak yo'li", 'Jasorat', ''),
    s(3, 'Madina Rasulova', 'Toshkent shahri', 'Chilonzor tumani', 'Gavhar', 'Qizlar akademiyasi', 'madina_r'),
    s(4, 'Bekzod Aliyev', 'Samarqand viloyati', 'Urgut tumani', 'Gulobod', 'Yashil makon', ''),
    s(5, 'Shahzoda Ergasheva', 'Andijon viloyati', 'Asaka tumani', 'Mexnatobod', 'Iqtidor', 'shahzoda_e'),
    s(6, 'Otabek Nurmatov', 'Namangan viloyati', 'Chust tumani', 'Quyi Karnon', 'Matbuot va Media', 'otabek_media'),
    s(7, 'Sevara Yusupova', 'Buxoro viloyati', "G'ijduvon tumani", 'Qassabon', 'Ibrat farzandlari', ''),
    s(8, 'Sardor Qodirov', "Qoraqalpog'iston Respublikasi", 'Nukus shahri', "Shayirlar ao'ili", 'Ustoz AI', 'sardor_ai'),
    s(9, 'Nilufar Hamidova', "Farg'ona viloyati", 'Oltiariq tumani', 'Yangichek', 'Bosh sardor', 'nilufar_h')
  ];
  const tasks = [
    { id: 't1', title: "Mahallada kitobxonlik kechasi o'tkazing", body: "Mahalla yoshlari bilan bir soatlik kitob muhokamasi tashkil qiling. Kamida 10 kishi qatnashsin. Natijani Telegram kanalingizga joylang.", deadline: '', region: 'all', type: 'Mutolaa', at: now - 3 * day, by: 'demo', byName: 'Respublika bosh sardori' },
    { id: 't2', title: "Hovli va ko'chaga 5 tup ko'chat eking", body: "Mahalla faollari bilan kelishib, ko'chat ekish kuni belgilang.", deadline: '', region: 'all', type: 'all', at: now - day, by: 'demo', byName: 'Respublika bosh sardori' }
  ];
  const r = (t, sd, status, comment, proof) => ({ task: t, uid: sd.id, name: sd.name, phone: sd.phone, region: sd.region, district: sd.district, type: sd.type, status, comment, proof, at: now - day / 2 });
  const reports = [
    r('t1', sardors[0], 'done', "14 kishi qatnashdi, \"O'tkan kunlar\" muhokama qilindi.", 'https://t.me/s/namuna_kanal/12'),
    r('t2', sardors[0], 'no_resources', "Ko'chat topilmadi, mahalla 5 tup so'rayapti.", ''),
    r('t2', sardors[3], 'done', "7 tup o'rik ekildi.", 'https://t.me/s/namuna_kanal/15'),
    r('t2', sardors[6], 'not_done', "Ob-havo sabab keyingi haftaga qoldi.", ''),
    r('t2', sardors[8], 'no_resources', "Belkurak va suv shlangi kerak.", '')
  ];
  const news = [
    { id: 'n1', title: 'Sardorlar tarmog\'iga xush kelibsiz!', text: "Bu yerda Respublika bosh sardori va adminlar yangiliklarni e'lon qiladi. Topshiriqlar, tadbirlar va tanlovlar haqida birinchi bo'lib shu yerdan bilasiz.", link: '', by: 'super', byName: 'Respublika bosh sardori', at: now - 2 * day, edited: null },
    { id: 'n2', title: "Dekabr oyi tadbirlari rejasi", text: "Har bir mahallada oyiga kamida bitta kitobxonlik kechasi va bitta ekologik aksiya o'tkazamiz. Natijalarni topshiriqlarga javob sifatida yuboring.", link: '', by: 'super', byName: 'Respublika bosh sardori', at: now - day / 3, edited: null }
  ];
  return { users: [{ id: 'super', email: DEMO_SUPER, pw: '' }], session: null, sardors, priv: {}, admins: [], tasks, reports, phones: {}, news };
}
async function fullSeed() {
  const d = demoSeed(), gen = await genSamples(1), n = d.sardors.length;
  // Qo'lda yozilgan namunalar ham generator bergan raqam va ID ni oladi.
  const ids = {};
  d.sardors.forEach((s, k) => { s.phone = gen[k].phone; s.done = gen[k].done; s.answered = gen[k].answered; s.eco = gen[k].eco; ids[s.id] = s.id = gen[k].id; s.updated = s.at; });
  d.reports.forEach(r => { r.uid = ids[r.uid]; r.phone = d.sardors.find(s => s.id === r.uid).phone; });
  d.sardors.push(...gen.slice(n));
  // Namuna eko aksiyalar va muammolar (demo sahifa bo'sh ko'rinmasligi uchun).
  const day = 864e5, iso = ms => new Date(ms).toISOString().slice(0, 10), sd = k => d.sardors[k];
  const ev = (k, title, place, lat, lng, inDays, time, need, count, note) => ({ id: 'eko' + k, title, place, note, lat, lng, region: sd(k).region, district: sd(k).district, date: iso(Date.now() + inDays * day), time, need, count, came: 0, by: sd(k).id, byName: sd(k).name, at: Date.now() - day, people: {}, checkins: {}, secret: null });
  d.eco = [
    ev(0, "Oltiariq bog'ida plogging", "Oltiariq markaziy bog'i, asosiy darvoza oldi", null, null, 2, '08:00', 25, 14, "Qo'lqop va qoplar beriladi. Qulay kiyim va suv olib keling."),
    ev(3, "Daryo bo'yini tozalaymiz", "Urgut, Gulobod mahallasi, ko'prik yonida", null, null, 5, '09:30', 15, 6, ''),
    ev(1, "Maktab hovlisiga ko'chat ekish", "Marg'ilon, 12-maktab hovlisi", null, null, 9, '10:00', 30, 3, "Ko'chatlarni hokimiyat beradi, belkurak olib keling.")
  ];
  for (const e of d.eco) for (let j = 0; j < e.count; j++) { const x = d.sardors[20 + j * 7 + e.need]; e.people[x.id] = { name: x.name, at: Date.now() - day / 2 }; }
  d.problems = [
    { k: 0, street: "Navro'z ko'chasi", category: "Bo'sh vaqt va sport", text: "Mahallamizda yoshlar uchun sport maydonchasi yo'q. Bolalar yo'lda futbol o'ynashadi, bu xavfli.", status: 'work', note: "Hokimiyat bilan uchrashuv belgilandi." },
    { k: 2, street: 'Gavhar 3-tor', category: "Ta'lim", text: "Mahalla kutubxonasida zamonaviy kitoblar kam, o'smirlar uchun ingliz tili to'garagi kerak.", status: 'new', note: '' }
  ].map((x, j) => { const p = sd(x.k), at = Date.now() - (j + 1) * day; return { id: 'pr' + j, uid: p.id, name: p.name, phone: p.phone, region: p.region, district: p.district, mahalla: p.mahalla, street: x.street, category: x.category, text: x.text, link: '', status: x.status, note: x.note, at, updated: at }; });
  // Demo sahifa ochilishi bilan bugungi statistika tayyor turadi (namunaviy sardorlar ham hisoblanadi).
  const st = { ...buildStats(d.sardors, {}, d.eco.length), day: tashkentDay() };
  d.stats = st; d.daily = { [st.day]: st };
  return d;
}
async function demoBackend() {
  let db;
  try { db = JSON.parse(localStorage.getItem(DEMO_KEY)); } catch { }
  if (!db || !db.sardors) { db = await fullSeed(); try { localStorage.setItem(DEMO_KEY, JSON.stringify(db)); } catch { } }
  const save = () => { try { localStorage.setItem(DEMO_KEY, JSON.stringify(db)); } catch { } };
  let listeners = [];
  const me = () => db.users.find(u => u.id === db.session) || null;
  const emit = () => { const u = me(); listeners.forEach(f => f(u ? { uid: u.id, email: u.email } : null)); };
  const fail = code => { const e = new Error(code); e.code = code; throw e; };
  db.chats ||= []; db.msgs ||= {}; db.news ||= []; db.activity ||= {}; db.problems ||= []; db.eco ||= []; db.ecoStats ||= {};
  const ecoOut = e => { const { people, checkins, secret, ...rest } = e; return { ...rest }; };
  const chatL = new Set(), msgL = new Map();
  const myChats = () => db.chats.filter(c => c.members.includes(db.session)).map(c => ({ ...c })).sort((a, b) => b.updated - a.updated);
  function chatEmit() { chatL.forEach(f => f()); msgL.forEach((cid, f) => f()); }
  const needSardorOrAdmin = async () => { const r = await api.role(); if (!(r === 'super' || r === 'admin' || db.sardors.some(s => s.id === db.session))) fail('permission-denied'); };
  const needAdmin = async () => { const r = await api.role(); if (r !== 'super' && r !== 'admin') fail('permission-denied'); };
  const sig = async (email, pw, create) => {
    email = String(email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail('auth/invalid-email');
    let u = db.users.find(x => x.email === email);
    if (create) { if (u) fail('auth/email-already-in-use'); if (String(pw).length < 6) fail('auth/weak-password'); u = { id: 'u' + Date.now().toString(36), email, pw }; db.users.push(u); }
    else if (!u || (u.email !== DEMO_SUPER && u.pw !== pw)) fail('auth/invalid-credential');
    db.session = u.id; save(); emit();
  };
  const api = {
    mode: 'demo',
    onAuth(cb) { listeners.push(cb); setTimeout(emit, 0); },
    signUp: (e, p) => sig(e, p, true),
    signIn: (e, p) => sig(e, p, false),
    async google() { const email = 'google.demo@gmail.com'; if (!db.users.some(u => u.email === email)) db.users.push({ id: 'g1', email, pw: '' }); db.session = db.users.find(u => u.email === email).id; save(); emit(); },
    async reset() { },
    async signOut() { db.session = null; save(); emit(); },
    async role() { const u = me(); if (!u) return 'none'; if (u.email === DEMO_SUPER) return 'super'; if (db.admins.some(a => a.uid === u.id)) return 'admin'; return 'user'; },
    async profile() { const s = db.sardors.find(x => x.id === db.session); if (!s) return null; const pv = db.priv[s.id] || {}; return { ...s, house: pv.house || '', phone: s.phone || pv.phone || '', telegram: s.telegram || pv.telegram || '' }; },
    async saveProfile(p) {
      const id = db.session; if (!id) fail('permission-denied');
      const owner = db.phones[p.phone]; if (owner && owner !== id) fail('phone-taken');
      const old = db.sardors.find(x => x.id === id), oldPhone = old ? (old.phone || db.priv[id]?.phone) : '';
      if (oldPhone && oldPhone !== p.phone) delete db.phones[oldPhone];
      db.phones[p.phone] = id;
      const rec = { id, ...publicSardor(p), at: old?.at || Date.now(), updated: Date.now() };
      if (old) for (const k of ['done', 'answered', 'lastTask', 'countAt']) if (k in old) rec[k] = old[k];
      db.sardors = db.sardors.filter(x => x.id !== id).concat(rec);
      db.priv[id] = { house: p.house, email: me().email, phone: p.phone, telegram: p.telegram };
      save();
    },
    async tasks() { await needSardorOrAdmin(); return [...db.tasks].sort((a, b) => b.at - a.at).slice(0, 100); },
    watchTasks(cb) { api.tasks().then(cb, () => { }); return () => { }; },
    async myReport(tid) { return db.reports.find(r => r.task === tid && r.uid === db.session) || null; },
    async saveReport(tid, rep) {
      const p = await api.profile(); if (!p) fail('permission-denied');
      const t = db.tasks.find(x => x.id === tid); if (!t || !forMe(t, p)) fail('permission-denied');
      const before = db.reports.find(r => r.task === tid && r.uid === p.id), s = db.sardors.find(x => x.id === p.id);
      s.done = (s.done || 0) - (before?.status === 'done' ? 1 : 0) + (rep.status === 'done' ? 1 : 0);
      s.answered = (s.answered || 0) + (before ? 0 : 1);
      db.reports = db.reports.filter(r => r !== before).concat({ task: tid, uid: p.id, name: s.name, phone: s.phone, region: s.region, district: s.district, type: s.type, ...rep, at: Date.now() });
      // Birinchi 10 ta "bajarildi" javobi (Chaqqon kubogi).
      if (rep.status === 'done') { t.fast ||= []; if (t.fast.length < 10 && !t.fast.includes(p.id)) t.fast.push(p.id); }
      save();
    },
    async activity() { const p = await api.profile(); return p ? db.activity[p.id] || null : null; },
    async touchActivity() {
      const p = await api.profile(); if (!p || p.demo) return null;
      const n = nextActivity(db.activity[p.id], achDay(Date.now()));
      if (n) { db.activity[p.id] = n; save(); }
      return db.activity[p.id];
    },
    async candidates() {
      await needAdmin();
      const top = db.stats?.top?.[0]?.id, sp = {};
      db.tasks.forEach(t => (t.fast || []).forEach(u => sp[u] = (sp[u] || 0) + 1));
      return db.sardors.filter(s => !s.demo).map(s => ({ id: s.id, name: s.name, region: s.region, district: s.district, phone: s.phone,
        trophies: hardTrophies({ done: s.done || 0, best: db.activity[s.id]?.best || 0, sprints: sp[s.id] || 0, champ: top === s.id, eco: db.ecoStats[s.id]?.came || 0 }) }))
        .filter(c => c.trophies.length).sort((a, b) => b.trophies.length - a.trophies.length);
    },
    async search({ region, district, mahalla, type, q }) {
      await needSardorOrAdmin();
      q = (q || '').trim().toLowerCase();
      const ph = phoneQuery(q); if (ph) return db.sardors.filter(s => s.phone === ph);
      return db.sardors.filter(s => (!region || s.region === region) && (!district || s.district === district) && (!mahalla || s.mahalla === mahalla) && (!type || s.type === type) && (!q || s.nameLower.includes(q))).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 200);
    },
    // ---- admin ----
    async createTask(t) { await needAdmin(); const p = await api.profile(); db.tasks.push({ ...t, id: 't' + Date.now().toString(36), at: Date.now(), by: db.session, byName: p?.name || me().email }); save(); },
    async deleteTask(id) { await needAdmin(); db.tasks = db.tasks.filter(t => t.id !== id); db.reports = db.reports.filter(r => r.task !== id); save(); },
    async count(f = {}) { await needAdmin(); return db.sardors.filter(s => Object.entries(f).every(([k, v]) => s[k] === v)).length; },
    async taskCounts(id, f = {}) { await needAdmin(); const rs = db.reports.filter(r => r.task === id && Object.entries(f).every(([k, v]) => r[k] === v)); const c = { total: rs.length }; for (const k in STATUS) c[k] = rs.filter(r => r.status === k).length; return c; },
    async reports(id, status) { await needAdmin(); return db.reports.filter(r => r.task === id && (!status || r.status === status)).sort((a, b) => b.at - a.at); },
    async priv(uid) { await needAdmin(); return db.priv[uid] || {}; },
    async stats() { await needSardorOrAdmin(); return db.stats || null; },
    async refreshStats() {
      await needAdmin();
      const eco = Object.fromEntries(Object.entries(db.ecoStats).map(([k, v]) => [k, v.came || 0]));
      const st = { ...buildStats(db.sardors, eco, db.eco.length), day: tashkentDay() };
      db.stats = st; (db.daily ||= {})[st.day] = st; save(); return st;
    },
    // Kuniga bir marta: admin panel ochilganda bugungi statistika hali yo'q bo'lsa hisoblanadi.
    async autoStats() { await needAdmin(); if (db.stats?.day === tashkentDay()) return null; return api.refreshStats(); },
    async history(n = 8) { await needSardorOrAdmin(); return Object.values(db.daily || {}).sort((a, b) => b.day.localeCompare(a.day)).slice(0, n); },
    async byPhone(phone) { await needAdmin(); const id = db.phones[phone]; return id ? db.sardors.find(s => s.id === id) || null : null; },
    async admins() { await needAdmin(); return db.admins; },
    async grant(s, phone) { if (await api.role() !== 'super') fail('permission-denied'); if (s.demo) fail('demo-account'); if (!db.admins.some(a => a.uid === s.id)) db.admins.push({ uid: s.id, name: s.name, phone: s.phone || phone || '', at: Date.now() }); save(); },
    async revoke(uid) { if (await api.role() !== 'super') fail('permission-denied'); db.admins = db.admins.filter(a => a.uid !== uid); save(); },
    async demoCount() { await needAdmin(); return db.sardors.filter(s => s.demo).length; },
    async loadDemo() { if (await api.role() !== 'super') fail('permission-denied'); const have = new Set(db.sardors.map(s => s.id)); db.sardors = db.sardors.filter(s => !s.demo); db.sardors.push(...await genSamples()); save(); await api.refreshStats(); },
    async deleteDemo() { if (await api.role() !== 'super') fail('permission-denied'); const gone = new Set(db.sardors.filter(s => s.demo).map(s => s.id)); db.sardors = db.sardors.filter(s => !s.demo); db.reports = db.reports.filter(r => !gone.has(r.uid)); db.admins = db.admins.filter(a => !gone.has(a.uid)); save(); await api.refreshStats(); return gone.size; },
    async resetDemo() { db = await fullSeed(); save(); emit(); chatEmit(); },
    // ---- muammolar (demo) ----
    async addProblem(f) {
      const p = await api.profile(); if (!p || p.demo) fail('permission-denied');
      const e = checkProblem(f); if (e) fail(e);
      const at = Date.now();
      db.problems.unshift({ id: 'p' + at.toString(36), uid: p.id, name: p.name, phone: db.priv[p.id]?.phone || p.phone, region: p.region, district: p.district, mahalla: p.mahalla, street: (f.street || '').trim(), category: f.category, text: f.text.trim(), link: f.link || '', status: 'new', note: '', at, updated: at });
      save();
    },
    async myProblems() { return db.problems.filter(x => x.uid === db.session).map(x => ({ ...x })); },
    async problems() { await needAdmin(); return db.problems.map(x => ({ ...x })).sort((a, b) => b.at - a.at); },
    async setProblem(id, status, note = '') { await needAdmin(); const x = db.problems.find(y => y.id === id); if (!x || !PROB_STATUS[status]) fail('not-found'); x.status = status; x.note = String(note).slice(0, 500); x.updated = Date.now(); save(); },
    // ---- eko aksiyalar (demo) ----
    async ecoList() { await needSardorOrAdmin(); const t = today(); return db.eco.filter(e => e.date >= t).map(ecoOut).sort(ecoSort).slice(0, 60); },
    async ecoRecent() { await needAdmin(); return db.eco.map(ecoOut).sort((a, b) => ecoSort(b, a)).slice(0, 100); },
    async ecoMineOrganized() { return db.eco.filter(e => e.by === db.session).map(ecoOut).sort((a, b) => ecoSort(b, a)); },
    async ecoGet(id) { await needSardorOrAdmin(); const e = db.eco.find(x => x.id === id); if (!e) fail('not-found'); return { ...ecoOut(e), joined: !!e.people[db.session], checked: !!e.checkins[db.session] }; },
    async ecoCreate(f) {
      const p = await api.profile(), r = await api.role();
      if ((!p || p.demo) && r !== 'super' && r !== 'admin') fail('permission-denied');
      const e = checkEco(f); if (e) fail(e);
      const id = 'e' + Date.now().toString(36);
      db.eco.push({ id, ...ecoClean(f), count: 0, came: 0, by: db.session, byName: p?.name || 'Admin', at: Date.now(), people: {}, checkins: {}, secret: null });
      save(); return id;
    },
    async ecoDelete(id) { const e = db.eco.find(x => x.id === id); const r = await api.role(); if (!e || (e.by !== db.session && r !== 'super' && r !== 'admin')) fail('permission-denied'); db.eco = db.eco.filter(x => x !== e); save(); },
    async ecoJoin(id) {
      const p = await api.profile(); if (!p || p.demo) fail('permission-denied');
      const e = db.eco.find(x => x.id === id); if (!e) fail('not-found');
      if (e.by === p.id) fail('eco-own'); if (e.people[p.id]) return; if (e.count >= e.need) fail('eco-full');
      e.people[p.id] = { name: p.name, at: Date.now() }; e.count++; save();
    },
    async ecoLeave(id) { const e = db.eco.find(x => x.id === id); if (!e || !e.people[db.session]) return; if (e.checkins[db.session]) fail('eco-came'); delete e.people[db.session]; e.count--; save(); },
    async ecoPeople(id) {
      const e = db.eco.find(x => x.id === id); if (!e) fail('not-found');
      const r = await api.role(), boss = e.by === db.session || r === 'super' || r === 'admin';
      return Object.entries(e.people).map(([uid, v]) => ({ id: uid, name: v.name, at: v.at, came: boss ? !!e.checkins[uid] : null })).sort((a, b) => a.at - b.at);
    },
    async ecoQr(id) {
      const e = db.eco.find(x => x.id === id); if (!e || e.by !== db.session) fail('permission-denied');
      e.secret = { code: newCode(), exp: Date.now() + QR_LIFE }; save(); return { ...e.secret };
    },
    async ecoCheckin(id, code) {
      const p = await api.profile(); if (!p || p.demo) fail('permission-denied');
      const e = db.eco.find(x => x.id === id); if (!e) fail('not-found');
      if (e.checkins[p.id]) fail('eco-already');
      if (!e.people[p.id]) fail('eco-not-joined');
      if (!e.secret || String(code).toUpperCase() !== e.secret.code || Date.now() > e.secret.exp) fail('eco-bad-code');
      e.checkins[p.id] = { name: p.name, at: Date.now() }; e.came++;
      const s = db.ecoStats[p.id] ||= { came: 0 }; s.came++; s.last = id; s.at = Date.now(); save();
    },
    async myEco() {
      const p = await api.profile(); if (!p) return { came: 0, organized: 0 };
      return { came: p.demo ? p.eco || 0 : db.ecoStats[p.id]?.came || 0, organized: db.eco.filter(e => e.by === p.id).length };
    },
    // ---- yangiliklar (demo) ----
    async news(n = 20, beforeAt = Infinity) {
      await needSardorOrAdmin();
      const all = db.news.filter(x => x.at < beforeAt).sort((a, b) => b.at - a.at);
      return { list: all.slice(0, n).map(x => ({ ...x })), more: all.length > n };
    },
    async postNews(n) { await needAdmin(); const v = newsOk(n); const at = Date.now(); const x = { id: 'n' + at.toString(36), ...v, by: db.session, byName: await api.myName(), at, edited: null }; db.news.push(x); save(); return x.id; },
    async editNews(id, n) { await needAdmin(); const x = db.news.find(y => y.id === id); if (!x || x.by !== db.session) fail('permission-denied'); Object.assign(x, newsOk(n), { edited: Date.now() }); save(); },
    async deleteNews(id) { const r = await api.role(); const x = db.news.find(y => y.id === id); if (!x || !(r === 'super' || (r === 'admin' && x.by === db.session))) fail('permission-denied'); db.news = db.news.filter(y => y.id !== id); save(); },
    // ---- chat (demo) ----
    async myName() { const p = await api.profile(); if (p?.name) return p.name; return (await api.role()) === 'super' ? 'Respublika bosh sardori' : (me()?.email || ''); },
    watchChats(cb) { const f = () => cb(myChats()); chatL.add(f); f(); return () => chatL.delete(f); },
    async openDM(o) {
      const id = db.session; if (!id) fail('permission-denied'); if (o.id === id) fail('self-chat');
      const m = [id, o.id].sort(), cid = m.join('_');
      if (!db.chats.some(c => c.id === cid)) { const nm = await api.myName(); db.chats.push({ id: cid, kind: 'dm', members: m, names: { [id]: nm, [o.id]: o.name }, title: '', by: id, at: Date.now(), updated: Date.now(), last: null, read: {} }); save(); chatEmit(); }
      return cid;
    },
    async createGroup(title, people) {
      await needAdmin(); const id = db.session, nm = await api.myName();
      const names = { [id]: nm }; people.forEach(p => names[p.id] = p.name);
      const cid = 'g' + Date.now().toString(36); db.chats.push({ id: cid, kind: 'group', members: Object.keys(names), names, title, by: id, at: Date.now(), updated: Date.now(), last: null, read: {} }); save(); chatEmit(); return cid;
    },
    async setGroup(cid, { title, people }) {
      await needAdmin(); const c = db.chats.find(x => x.id === cid); if (!c || c.kind !== 'group' || !c.members.includes(db.session)) fail('permission-denied');
      const names = { [db.session]: c.names[db.session] }; people.forEach(p => names[p.id] = p.name);
      Object.assign(c, { title, members: Object.keys(names), names, updated: Date.now() }); save(); chatEmit();
    },
    watchMessages(cid, n, cb) { const f = () => { const all = db.msgs[cid] || []; cb(all.slice(-n), all.length > n); }; msgL.set(f, cid); f(); return () => msgL.delete(f); },
    async older(cid, beforeAt, n) { const all = (db.msgs[cid] || []).filter(m => m.at < beforeAt); return { list: all.slice(-n), more: all.length > n }; },
    async send(cid, text) {
      const c = db.chats.find(x => x.id === cid); if (!c || !c.members.includes(db.session)) fail('permission-denied');
      if (!db.sardors.some(s => s.id === db.session && !s.demo) && !['super', 'admin'].includes(await api.role())) fail('permission-denied');
      text = String(text || '').trim().slice(0, 1000); if (!text) return;
      const nm = await api.myName(), at = Date.now();
      (db.msgs[cid] ||= []).push({ id: 'm' + at.toString(36) + Math.random().toString(36).slice(2, 6), by: db.session, byName: nm, text, at });
      c.last = { text: text.slice(0, 120), at, by: db.session, byName: nm }; c.updated = at; c.read[db.session] = at; save(); chatEmit();
    },
    async markRead(cid) { const c = db.chats.find(x => x.id === cid); if (c && c.members.includes(db.session)) { c.read[db.session] = Date.now(); save(); chatL.forEach(f => f()); } }
  };
  return api;
}

// ======================= FIREBASE =======================
async function firebaseBackend() {
  const V = 'https://www.gstatic.com/firebasejs/10.14.1/';
  const [{ initializeApp }, A, F] = await Promise.all([import(V + 'firebase-app.js'), import(V + 'firebase-auth.js'), import(V + 'firebase-firestore.js')]);
  const app = initializeApp(FIREBASE);
  const auth = A.getAuth(app), db = F.getFirestore(app);
  if (EMULATOR) { A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(db, '127.0.0.1', 8080); }
  const { doc, getDoc, getDocs, setDoc, deleteDoc, addDoc, collection, query, where, orderBy, limit, writeBatch, getCountFromServer, onSnapshot, getAggregateFromServer, count, sum, documentId, startAfter, runTransaction } = F;
  const uid = () => auth.currentUser?.uid;
  const fail = code => { const e = new Error(code); e.code = code; throw e; };
  const rows = snap => snap.docs.map(d => maskDemo({ id: d.id, ...d.data() }));
  const api = {
    mode: 'live',
    onAuth(cb) { A.onAuthStateChanged(auth, u => cb(u ? { uid: u.uid, email: u.email } : null)); },
    signUp: (e, p) => A.createUserWithEmailAndPassword(auth, e.trim(), p),
    signIn: (e, p) => A.signInWithEmailAndPassword(auth, e.trim(), p),
    google: () => A.signInWithPopup(auth, new A.GoogleAuthProvider()),
    reset: e => A.sendPasswordResetEmail(auth, e.trim()),
    signOut: () => A.signOut(auth),
    async role() {
      if (!uid()) return 'none';
      try { await F.getDocFromServer(doc(db, 'meta', 'super')); return 'super'; } catch { }
      try { if ((await getDoc(doc(db, 'admins', uid()))).exists()) return 'admin'; }
      catch (e) { if (e?.code === 'permission-denied') return 'norules'; }
      return 'user';
    },
    async profile() {
      const s = await getDoc(doc(db, 'sardors', uid()));
      if (!s.exists()) return null;
      const p = await getDoc(doc(db, 'sardorPrivate', uid())).catch(() => null), pv = p?.exists() ? p.data() : {};
      const d = s.data();
      return { id: s.id, ...d, house: pv.house || '', phone: d.phone || pv.phone || '', telegram: d.telegram || pv.telegram || '' };
    },
    async saveProfile(p) {
      const id = uid();
      const ph = await getDoc(doc(db, 'phones', p.phone));
      if (ph.exists() && ph.data().uid !== id) fail('phone-taken');
      const old = await getDoc(doc(db, 'sardors', id));
      const oldPriv = old.exists() ? await getDoc(doc(db, 'sardorPrivate', id)).catch(() => null) : null;
      const oldPhone = old.exists() ? (old.data().phone || (oldPriv?.exists() ? oldPriv.data().phone : '') || '') : '';
      const b = writeBatch(db);
      if (oldPhone && oldPhone !== p.phone) b.delete(doc(db, 'phones', oldPhone));
      if (!ph.exists()) b.set(doc(db, 'phones', p.phone), { uid: id, at: Date.now() });
      const rec = { ...publicSardor(p), at: old.exists() ? old.data().at : Date.now(), updated: Date.now() };
      if (old.exists()) for (const k of ['done', 'answered', 'lastTask', 'countAt']) if (k in old.data()) rec[k] = old.data()[k];
      b.set(doc(db, 'sardors', id), rec);
      b.set(doc(db, 'sardorPrivate', id), { house: p.house, email: auth.currentUser.email || '', phone: p.phone, telegram: p.telegram });
      await b.commit();
    },
    async tasks() { return rows(await getDocs(query(collection(db, 'tasks'), orderBy('at', 'desc'), limit(100)))); },
    watchTasks(cb) { return onSnapshot(query(collection(db, 'tasks'), orderBy('at', 'desc'), limit(100)), s => cb(rows(s)), () => { }); },
    async myReport(tid) { const r = await getDoc(doc(db, 'tasks', tid, 'reports', uid())); return r.exists() ? r.data() : null; },
    async saveReport(tid, rep) {
      const sref = doc(db, 'sardors', uid()), sd = await getDoc(sref); if (!sd.exists()) fail('permission-denied');
      const s = sd.data(), rref = doc(db, 'tasks', tid, 'reports', uid()), before = await getDoc(rref);
      const was = before.exists() ? before.data().status : '';
      let at = Date.now(); if (at === s.countAt) at++;
      // Javob va sardorning hisoblagichi (reyting uchun) bitta paketda yoziladi; qoidalar ikkalasini tekshiradi.
      const b = writeBatch(db);
      b.set(rref, { name: s.name, phone: s.phone, region: s.region, district: s.district, type: s.type, status: rep.status, comment: rep.comment, proof: rep.proof, at });
      b.update(sref, { done: (s.done || 0) - (was === 'done' ? 1 : 0) + (rep.status === 'done' ? 1 : 0), answered: (s.answered || 0) + (before.exists() ? 0 : 1), lastTask: tid, countAt: at });
      await b.commit();
      // Birinchi 10 ta "bajarildi" javobi (Chaqqon kubogi). Alohida yoziladi: o'xshamasa javob baribir saqlangan.
      if (rep.status === 'done') {
        try {
          const tref = doc(db, 'tasks', tid), t = (await getDoc(tref)).data() || {}, fast = t.fast || [];
          if (fast.length < 10 && !fast.includes(uid())) await F.updateDoc(tref, { fast: F.arrayUnion(uid()) });
        } catch { }
      }
    },
    async activity() { const d = await getDoc(doc(db, 'activity', uid())); return d.exists() ? d.data() : null; },
    // Kuniga bir marta: kirish kunlari va ketma-ketlik. Bir kunda qayta yozilmaydi (bepul limit uchun).
    async touchActivity() {
      const ref = doc(db, 'activity', uid()), d = await getDoc(ref), old = d.exists() ? d.data() : null;
      const n = nextActivity(old, achDay(Date.now()));
      if (!n) return old;
      try { await setDoc(ref, n); return n; } catch { return old; }
    },
    // Tavsiyanoma nomzodlari: qiyin kubok egalari (demo hisoblar kirmaydi).
    async candidates() {
      const [hi, act, tl, st, ec] = await Promise.all([
        getDocs(query(collection(db, 'sardors'), where('done', '>=', 50), limit(300))).then(rows),
        getDocs(query(collection(db, 'activity'), where('best', '>=', 30), limit(300))).then(rows),
        api.tasks(), api.stats().catch(() => null),
        getDocs(query(collection(db, 'ecoStats'), where('came', '>=', 20), limit(300))).then(rows).catch(() => [])]);
      const eco = {}; ec.forEach(e => eco[e.id] = e.came);
      const sp = {}; tl.forEach(t => (t.fast || []).forEach(u => sp[u] = (sp[u] || 0) + 1));
      const best = {}; act.forEach(a => best[a.id] = a.best);
      const champ = st?.top?.[0]?.id;
      const ids = new Set([...hi.map(s => s.id), ...Object.keys(best), ...Object.keys(eco), ...Object.keys(sp).filter(u => sp[u] >= 5), ...(champ ? [champ] : [])]);
      const byId = Object.fromEntries(hi.map(s => [s.id, s]));
      await Promise.all([...ids].filter(id => !byId[id]).map(async id => { const d = await getDoc(doc(db, 'sardors', id)).catch(() => null); if (d?.exists()) byId[id] = maskDemo({ id, ...d.data() }); }));
      return Object.values(byId).filter(s => !s.demo).map(s => ({ id: s.id, name: s.name, region: s.region, district: s.district, phone: s.phone,
        trophies: hardTrophies({ done: s.done || 0, best: best[s.id] || 0, sprints: sp[s.id] || 0, champ: champ === s.id, eco: eco[s.id] || 0 }) }))
        .filter(c => c.trophies.length).sort((a, b) => b.trophies.length - a.trophies.length);
    },
    async search({ region, district, mahalla, type, q }) {
      const c = collection(db, 'sardors'); q = (q || '').trim().toLowerCase();
      let list;
      const ph = phoneQuery(q);
      if (ph) return rows(await getDocs(query(c, where('phone', '==', ph), limit(5))));
      if (region || type) {
        const w = [];
        if (region) w.push(where('region', '==', region));
        if (district) w.push(where('district', '==', district));
        if (mahalla) w.push(where('mahalla', '==', mahalla));
        if (type) w.push(where('type', '==', type));
        list = rows(await getDocs(query(c, ...w, limit(300))));
        if (q) list = list.filter(s => s.nameLower.includes(q));
      } else if (q.length >= 2) {
        list = rows(await getDocs(query(c, where('nameLower', '>=', q), where('nameLower', '<=', q + '\uf8ff'), limit(60))));
      } else {
        list = rows(await getDocs(query(c, orderBy('at', 'desc'), limit(30))));
      }
      return list.sort((a, b) => a.name.localeCompare(b.name));
    },
    // ---- admin ----
    async createTask(t) { const p = await api.profile().catch(() => null); await addDoc(collection(db, 'tasks'), { ...t, at: Date.now(), by: uid(), byName: (p?.name || auth.currentUser.email || '').slice(0, 80) }); },
    deleteTask: id => deleteDoc(doc(db, 'tasks', id)),
    async count(f = {}) { const w = Object.entries(f).map(([k, v]) => where(k, '==', v)); return (await getCountFromServer(query(collection(db, 'sardors'), ...w))).data().count; },
    async taskCounts(id, f = {}) {
      const c = collection(db, 'tasks', id, 'reports'), base = Object.entries(f).map(([k, v]) => where(k, '==', v));
      const n = async (...w) => (await getCountFromServer(query(c, ...base, ...w))).data().count;
      const out = { total: await n() };
      await Promise.all(Object.keys(STATUS).map(async k => out[k] = await n(where('status', '==', k))));
      return out;
    },
    async reports(id, status) {
      const c = collection(db, 'tasks', id, 'reports');
      const list = rows(await getDocs(status ? query(c, where('status', '==', status), limit(500)) : query(c, orderBy('at', 'desc'), limit(500))));
      return list.map(r => ({ ...r, uid: r.id, task: id })).sort((a, b) => b.at - a.at);
    },
    async priv(id) { const p = await getDoc(doc(db, 'sardorPrivate', id)); return p.exists() ? p.data() : {}; },
    async byPhone(phone) {
      const m = await getDoc(doc(db, 'phones', phone)); if (!m.exists()) return null;
      const s = await getDoc(doc(db, 'sardors', m.data().uid)); return s.exists() ? { id: s.id, ...s.data() } : null;
    },
    async admins() { return rows(await getDocs(collection(db, 'admins'))).map(a => ({ ...a, uid: a.id })); },
    grant: (s, phone) => s.demo ? fail('demo-account') : setDoc(doc(db, 'admins', s.id), { name: s.name, phone: s.phone || phone || '', at: Date.now(), by: uid() }),
    async stats() { const d = await getDoc(doc(db, 'stats', 'current')); return d.exists() ? d.data() : null; },
    // Statistikani yangilash (adminlar). Sardorlar ro'yxati 1000 tadan sahifalab bir marta o'qiladi
    // va hammasi brauzerda sanaladi. Bu usul Firestore'da qo'shimcha indeks talab qilmaydi.
    // Narxi: har bir sardor = 1 o'qish (1,563 sardor ~ 1,600 o'qish; bepul tarif kuniga 50,000).
    async refreshStats(onStep) {
      const c = collection(db, 'sardors'), all = [];
      let last = null;
      for (;;) {
        const q = last ? query(c, orderBy(documentId()), startAfter(last), limit(1000)) : query(c, orderBy(documentId()), limit(1000));
        const snap = await getDocs(q);
        snap.docs.forEach(d => all.push({ id: d.id, ...d.data() }));
        onStep?.(all.length);
        if (snap.size < 1000) break;
        last = snap.docs[snap.docs.length - 1];
      }
      // Eko aksiyalarda qatnashganlar (QR bilan tasdiqlangan) va aksiyalar soni.
      const eco = {};
      let el = null;
      for (;;) {
        const ec = collection(db, 'ecoStats');
        const snap = await getDocs(el ? query(ec, orderBy(documentId()), startAfter(el), limit(1000)) : query(ec, orderBy(documentId()), limit(1000))).catch(() => null);
        if (!snap) break;
        snap.docs.forEach(d => { eco[d.id] = d.data().came || 0; });
        if (snap.size < 1000) break;
        el = snap.docs[snap.docs.length - 1];
      }
      const events = await getCountFromServer(collection(db, 'eco')).then(r => r.data().count).catch(() => 0);
      const st = { ...buildStats(all, eco, events), day: tashkentDay() };
      const b = writeBatch(db);
      b.set(doc(db, 'stats', 'current'), st); b.set(doc(db, 'statsDaily', st.day), st);
      await b.commit();
      return st;
    },
    // Kuniga bir marta (Toshkent vaqti 00:00 dan keyin), admin panel ochilganda o'zi hisoblanadi.
    // Ikki admin bir vaqtda ochsa, "qulf" hujjati bittasigagina ruxsat beradi.
    async autoStats(onStep) {
      const today = tashkentDay();
      const cur = await getDoc(doc(db, 'stats', 'current'));
      if (cur.exists() && cur.data().day === today) return null;
      const lockRef = doc(db, 'statsLock', 'run');
      const got = await runTransaction(db, async t => {
        const l = await t.get(lockRef), d = l.exists() ? l.data() : null;
        if (d && d.day === today && d.by !== uid() && Date.now() - d.at < 10 * 60 * 1000) return false;
        t.set(lockRef, { by: uid(), at: Date.now(), day: today }); return true;
      });
      if (!got) return null;
      return api.refreshStats(onStep);
    },
    async history(n = 8) { return rows(await getDocs(query(collection(db, 'statsDaily'), orderBy('day', 'desc'), limit(n)))); },
    revoke: id => deleteDoc(doc(db, 'admins', id)),
    // ---- yangiliklar ----
    async news(n = 20, beforeAt = null) {
      const c = [orderBy('at', 'desc'), limit(n + 1)]; if (beforeAt) c.unshift(where('at', '<', beforeAt));
      const l = rows(await getDocs(query(collection(db, 'news'), ...c)));
      return { list: l.slice(0, n), more: l.length > n };
    },
    async postNews(n) { const v = newsOk(n); const r = await addDoc(collection(db, 'news'), { ...v, by: uid(), byName: (await api.myName()) || '?', at: Date.now(), edited: null }); return r.id; },
    editNews: (id, n) => F.updateDoc(doc(db, 'news', id), { ...newsOk(n), edited: Date.now() }),
    deleteNews: id => deleteDoc(doc(db, 'news', id)),
    // ---- chat ----
    async myName() { const p = await api.profile().catch(() => null); if (p?.name) return p.name.slice(0, 80); return (await api.role()) === 'super' ? 'Respublika bosh sardori' : (auth.currentUser?.email || '').slice(0, 80); },
    watchChats(cb) {
      // Bitta tinglovchi: faqat men a'zo bo'lgan suhbatlar (eng ko'pi 100 ta).
      return onSnapshot(query(collection(db, 'chats'), where('members', 'array-contains', uid()), limit(100)),
        s => cb(rows(s).sort((a, b) => b.updated - a.updated)), () => cb([]));
    },
    async openDM(o) {
      const id = uid(); if (o.id === id) fail('self-chat');
      const m = [id, o.id].sort(), cid = m.join('_');
      try { if ((await getDoc(doc(db, 'chats', cid))).exists()) return cid; } catch { }
      const nm = await api.myName();
      await setDoc(doc(db, 'chats', cid), { kind: 'dm', members: m, names: { [id]: nm, [o.id]: o.name }, title: '', by: id, at: Date.now(), updated: Date.now(), last: null, read: {} });
      return cid;
    },
    async createGroup(title, people) {
      const id = uid(), names = { [id]: await api.myName() }; people.forEach(p => names[p.id] = p.name);
      const r = await addDoc(collection(db, 'chats'), { kind: 'group', members: Object.keys(names), names, title, by: id, at: Date.now(), updated: Date.now(), last: null, read: {} });
      return r.id;
    },
    async setGroup(cid, { title, people }) {
      const c = await getDoc(doc(db, 'chats', cid)); const names = { [uid()]: c.data().names[uid()] || await api.myName() };
      people.forEach(p => names[p.id] = p.name);
      await F.updateDoc(doc(db, 'chats', cid), { title, members: Object.keys(names), names, updated: Date.now() });
    },
    watchMessages(cid, n, cb) {
      return onSnapshot(query(collection(db, 'chats', cid, 'messages'), orderBy('at', 'desc'), limit(n + 1)),
        s => { const l = rows(s); cb(l.slice(0, n).reverse(), l.length > n); }, () => cb([], false));
    },
    async older(cid, beforeAt, n) {
      const l = rows(await getDocs(query(collection(db, 'chats', cid, 'messages'), where('at', '<', beforeAt), orderBy('at', 'desc'), limit(n + 1))));
      return { list: l.slice(0, n).reverse(), more: l.length > n };
    },
    async send(cid, text) {
      text = String(text || '').trim().slice(0, 1000); if (!text) return;
      const nm = await api.myName(), at = Date.now(), b = writeBatch(db);
      b.set(doc(collection(db, 'chats', cid, 'messages')), { by: uid(), byName: nm || '?', text, at });
      b.update(doc(db, 'chats', cid), { last: { text: text.slice(0, 120), at, by: uid(), byName: nm }, updated: at, ['read.' + uid()]: at });
      await b.commit();
    },
    markRead: cid => F.updateDoc(doc(db, 'chats', cid), { ['read.' + uid()]: Date.now() }).catch(() => { }),
    // ---- muammolar ----
    async addProblem(f) {
      const e = checkProblem(f); if (e) fail(e);
      const p = await api.profile(); if (!p) fail('permission-denied');
      const pv = await getDoc(doc(db, 'sardorPrivate', uid())), at = Date.now();
      await setDoc(doc(collection(db, 'problems')), { uid: uid(), name: p.name, phone: pv.exists() ? pv.data().phone || '' : '', region: p.region, district: p.district, mahalla: p.mahalla, street: (f.street || '').trim(), category: f.category, text: f.text.trim(), link: f.link || '', status: 'new', note: '', at, updated: at });
    },
    async myProblems() { return rows(await getDocs(query(collection(db, 'problems'), where('uid', '==', uid()), limit(50)))).sort((a, b) => b.at - a.at); },
    async problems() { return rows(await getDocs(query(collection(db, 'problems'), orderBy('at', 'desc'), limit(300)))); },
    setProblem: (id, status, note = '') => F.updateDoc(doc(db, 'problems', id), { status, note: String(note).slice(0, 500), updated: Date.now() }),
    // ---- eko aksiyalar ----
    async ecoList() { return rows(await getDocs(query(collection(db, 'eco'), where('date', '>=', today()), orderBy('date'), limit(60)))).sort(ecoSort); },
    async ecoRecent() { return rows(await getDocs(query(collection(db, 'eco'), orderBy('date', 'desc'), limit(100)))).sort((a, b) => ecoSort(b, a)); },
    async ecoMineOrganized() { return rows(await getDocs(query(collection(db, 'eco'), where('by', '==', uid()), limit(50)))).sort((a, b) => ecoSort(b, a)); },
    async ecoGet(id) {
      const [e, pp, ck] = await Promise.all([getDoc(doc(db, 'eco', id)), getDoc(doc(db, 'eco', id, 'people', uid())), getDoc(doc(db, 'eco', id, 'checkins', uid())).catch(() => null)]);
      if (!e.exists()) fail('not-found');
      return { id, ...e.data(), joined: pp.exists(), checked: !!ck?.exists() };
    },
    async ecoCreate(f) {
      const e = checkEco(f); if (e) fail(e);
      const p = await api.profile().catch(() => null);
      const ref = doc(collection(db, 'eco'));
      await setDoc(ref, { ...ecoClean(f), count: 0, came: 0, by: uid(), byName: p?.name || 'Admin', at: Date.now() });
      return ref.id;
    },
    ecoDelete: id => deleteDoc(doc(db, 'eco', id)),
    async ecoJoin(id) {
      const p = await api.profile(); if (!p) fail('permission-denied');
      const e = await getDoc(doc(db, 'eco', id)); if (!e.exists()) fail('not-found');
      if (e.data().by === uid()) fail('eco-own'); if (e.data().count >= e.data().need) fail('eco-full');
      const b = writeBatch(db);
      b.set(doc(db, 'eco', id, 'people', uid()), { name: p.name, at: Date.now() });
      b.update(doc(db, 'eco', id), { count: F.increment(1) });
      await b.commit();
    },
    async ecoLeave(id) {
      if ((await getDoc(doc(db, 'eco', id, 'checkins', uid())).catch(() => null))?.exists()) fail('eco-came');
      const b = writeBatch(db);
      b.delete(doc(db, 'eco', id, 'people', uid()));
      b.update(doc(db, 'eco', id), { count: F.increment(-1) });
      await b.commit();
    },
    async ecoPeople(id, boss) {
      const ppl = rows(await getDocs(query(collection(db, 'eco', id, 'people'), limit(500))));
      let came = null;
      if (boss) came = new Set((await getDocs(query(collection(db, 'eco', id, 'checkins'), limit(500)))).docs.map(d => d.id));
      return ppl.map(x => ({ id: x.id, name: x.name, at: x.at, came: came ? came.has(x.id) : null })).sort((a, b) => a.at - b.at);
    },
    async ecoQr(id) { const q = { code: newCode(), exp: Date.now() + QR_LIFE }; await setDoc(doc(db, 'eco', id, 'secret', 'qr'), q); return q; },
    async ecoCheckin(id, code) {
      const p = await api.profile(); if (!p) fail('permission-denied');
      const [pp, ck] = await Promise.all([getDoc(doc(db, 'eco', id, 'people', uid())), getDoc(doc(db, 'eco', id, 'checkins', uid()))]);
      if (ck.exists()) fail('eco-already');
      if (!pp.exists()) fail('eco-not-joined');
      const at = Date.now(), b = writeBatch(db);
      b.set(doc(db, 'eco', id, 'checkins', uid()), { code: String(code).toUpperCase().trim(), name: p.name, at });
      b.update(doc(db, 'eco', id), { came: F.increment(1) });
      b.set(doc(db, 'ecoStats', uid()), { came: F.increment(1), last: id, at }, { merge: true });
      try { await b.commit(); } catch (er) { if (er?.code === 'permission-denied') fail('eco-bad-code'); throw er; }
    },
    async myEco() {
      const [s, n] = await Promise.all([getDoc(doc(db, 'ecoStats', uid())).catch(() => null), getCountFromServer(query(collection(db, 'eco'), where('by', '==', uid()))).catch(() => null)]);
      return { came: s?.exists() ? s.data().came || 0 : 0, organized: n ? n.data().count : 0 };
    },
    // ---- namuna (demo) hisoblar: faqat super admin ----
    async demoCount() { return (await getCountFromServer(query(collection(db, 'sardors'), where('demo', '==', true)))).data().count; },
    async loadDemo(onStep) {
      // Avval eski demo hisoblar (masalan, oldingi 1563 tasi) o'chiriladi, keyin yangi 203 tasi yoziladi.
      await api.deleteDemo(n => onStep?.(-n, 0), true);
      const list = await genSamples();
      for (let i = 0; i < list.length; i += 400) {
        const b = writeBatch(db);
        list.slice(i, i + 400).forEach(({ id, ...d }) => b.set(doc(db, 'sardors', id), d));
        await b.commit(); onStep?.(Math.min(i + 400, list.length), list.length);
      }
      await api.refreshStats();
    },
    async deleteDemo(onStep, noStats) {
      let n = 0;
      for (;;) {
        const snap = await getDocs(query(collection(db, 'sardors'), where('demo', '==', true), limit(400)));
        if (snap.empty) { if (!noStats) await api.refreshStats(); return n; }
        const b = writeBatch(db); snap.docs.forEach(d => b.delete(d.ref)); await b.commit();
        n += snap.size; onStep?.(n);
      }
    }
  };
  return api;
}

export async function connect() {
  if (!FIREBASE) return demoBackend();
  return firebaseBackend();
}
