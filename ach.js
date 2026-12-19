// Yutuqlar (kuboklar) va Tumanlar reytingi.
import { esc, today } from './core.js?v=16';
import { REGIONS } from './regions.js?v=16';

const short = r => String(r || '').replace(' viloyati', '').replace(' Respublikasi', '');
const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
const fmtN = n => Number(n || 0).toLocaleString('ru-RU');
const kun = n => `Yana ${n} kun kiring`;
const ket = n => `Yana ${n} kun ketma-ket kiring`;
const top = n => `Yana ${n} ta topshiriqni bajaring`;

// tier: bronze, silver, gold, legend. v = hozirgi qiymat, goal = kerakli qiymat, p = ko'rsatiladigan jarayon.
export const TROPHIES = [
  { id: 'start', e: '🎒', n: 'Ilk qadam', tier: 'bronze', goal: 1, v: c => c.reg ? 1 : 0, d: "Sardorlar tarmog'iga ro'yxatdan o'tdingiz.", how: "Ro'yxatdan o'ting." },
  { id: 'pioneer', e: '🚩', n: 'Kashshof', tier: 'silver', goal: 1, v: c => c.reg && c.at && c.at < Date.UTC(2027, 2, 1) ? 1 : 0, d: "Tarmoqqa birinchilardan bo'lib qo'shilgan sardor.", how: "2027-yil 1-martgacha ro'yxatdan o'ting.", left: () => "Bu kubok faqat 1-martgacha ro'yxatdan o'tganlarga beriladi" },
  { id: 'd3', e: '👋', n: 'Qaytib keldi', tier: 'bronze', goal: 3, v: c => c.days, d: "Saytga 3 xil kunda kirdingiz.", how: "Saytga 3 xil kunda kiring.", left: kun },
  { id: 'd7', e: '📅', n: 'Haftalik mehmon', tier: 'bronze', goal: 7, v: c => c.days, d: "Saytga 7 xil kunda kirdingiz.", how: "Saytga 7 xil kunda kiring.", left: kun },
  { id: 'd30', e: '🏡', n: 'Sodiq sardor', tier: 'silver', goal: 30, v: c => c.days, d: "Saytga 30 xil kunda kirdingiz.", how: "Saytga 30 xil kunda kiring.", left: kun },
  { id: 'd100', e: '🎖️', n: "Faxriy a'zo", tier: 'gold', goal: 100, v: c => c.days, d: "Saytga 100 xil kunda kirdingiz.", how: "Saytga 100 xil kunda kiring.", left: kun },
  { id: 'd365', e: '🌍', n: 'Bir yil birga', tier: 'legend', goal: 365, v: c => c.days, d: "Saytga 365 xil kunda kirdingiz.", how: "Saytga 365 xil kunda kiring.", left: kun },
  { id: 's3', e: '✨', n: 'Uchqun', tier: 'bronze', goal: 3, v: c => c.best, p: c => c.streak, d: "3 kun ketma-ket kirdingiz.", how: "Saytga 3 kun uzluksiz kiring.", left: ket },
  { id: 's7', e: '🔥', n: 'Olov', tier: 'silver', goal: 7, v: c => c.best, p: c => c.streak, d: "7 kun ketma-ket kirdingiz.", how: "Saytga 7 kun uzluksiz kiring.", left: ket },
  { id: 's30', e: '🌋', n: 'Oylik olov', tier: 'gold', goal: 30, v: c => c.best, p: c => c.streak, d: "30 kun ketma-ket kirdingiz.", how: "Saytga 30 kun uzluksiz kiring.", left: ket },
  { id: 's100', e: '🛡️', n: 'Temir iroda', tier: 'legend', goal: 100, v: c => c.best, p: c => c.streak, d: "100 kun ketma-ket kirdingiz.", how: "Saytga 100 kun uzluksiz kiring.", left: ket },
  { id: 't1', e: '✅', n: 'Birinchi topshiriq', tier: 'bronze', goal: 1, v: c => c.done, d: "Birinchi topshiriqni bajardingiz.", how: "Bitta topshiriqni bajaring va \"Bajarildi\" deb javob bering.", left: top },
  { id: 't3', e: '🥉', n: 'Uchlik', tier: 'bronze', goal: 3, v: c => c.done, d: "3 ta topshiriqni bajardingiz.", how: "3 ta topshiriqni bajaring.", left: top },
  { id: 't10', e: '⭐', n: "O'nlik", tier: 'silver', goal: 10, v: c => c.done, d: "10 ta topshiriqni bajardingiz.", how: "10 ta topshiriqni bajaring.", left: top },
  { id: 't50', e: '🌟', n: 'Ellik', tier: 'gold', goal: 50, v: c => c.done, d: "50 ta topshiriqni bajardingiz.", how: "50 ta topshiriqni bajaring.", left: top },
  { id: 't100', e: '💯', n: 'Yuzlik', tier: 'legend', goal: 100, v: c => c.done, d: "100 ta topshiriqni bajardingiz.", how: "100 ta topshiriqni bajaring.", left: top },
  { id: 'a5', e: '💬', n: 'Faol javob', tier: 'bronze', goal: 5, v: c => c.answered, d: "5 ta topshiriqqa javob berdingiz.", how: "5 ta topshiriqqa javob bering (har qanday holat).", left: n => `Yana ${n} ta topshiriqqa javob bering` },
  { id: 'noskip', e: '🎯', n: "Hech o'tkazmadi", tier: 'silver', goal: 5, v: c => c.noskip, d: "Ro'yxatdan o'tganingizdan beri birorta topshiriqni o'tkazib yubormadingiz.", how: "Muddati o'tgan har bir topshiriqqa javob bering, kamida 5 ta.", left: (n, c) => c.skipped ? "Bitta topshiriq javobsiz qolgan, bu kubokni endi olib bo'lmaydi" : `Yana ${n} ta topshiriqqa o'z vaqtida javob bering` },
  { id: 'perfect', e: '💎', n: 'Mukammal ijro', tier: 'gold', goal: 20, v: c => c.done >= 20 && c.done === c.answered ? 20 : Math.min(c.done === c.answered ? c.done : 0, 19), d: "20 ta topshiriqning hammasini bajardingiz.", how: "Ketma-ket 20 ta topshiriqni \"Bajarildi\" bilan yakunlang.", left: (n, c) => c.done !== c.answered ? "Barcha javoblar \"Bajarildi\" bo'lishi kerak" : top(n) },
  { id: 'sp1', e: '🏃', n: 'Chaqqon', tier: 'silver', goal: 1, v: c => c.sprints, d: "Topshiriqni birinchi 10 sardor qatorida bajardingiz.", how: "Yangi topshiriqni birinchi 10 kishi ichida bajaring.", left: () => "Keyingi topshiriqni birinchilardan bo'lib bajaring" },
  { id: 'sp5', e: '⚡', n: 'Sprinter', tier: 'gold', goal: 5, v: c => c.sprints, d: "5 marta birinchi 10 sardor qatorida bo'ldingiz.", how: "5 ta topshiriqni birinchi 10 kishi ichida bajaring.", left: n => `Yana ${n} marta birinchi 10 talikka kiring` },
  { id: 'first', e: '🥇', n: 'Chaqmoq', tier: 'gold', goal: 1, v: c => c.firsts, d: "Topshiriqni hammadan birinchi bo'lib bajardingiz.", how: "Yangi topshiriqni hammadan oldin bajaring.", left: () => "Keyingi topshiriqni birinchi bo'lib bajaring" },
  { id: 'top20', e: '🏆', n: 'Respublika yulduzi', tier: 'gold', goal: 1, v: c => c.rank && c.rank <= 20 ? 1 : 0, d: "Respublika reytingining eng yaxshi 20 sardori qatoridasiz.", how: "Reytingda birinchi 20 talikka kiring.", left: () => "Reytingda birinchi 20 talikka kiring" },
  { id: 'eco1', e: '🌱', n: 'Yashil qadam', tier: 'bronze', goal: 1, v: c => c.eco, d: "Birinchi eko aksiyada qatnashdingiz.", how: "Eko aksiyaga yoziling va joyida QR kodni skanerlang.", left: () => "Eko aksiyaga yoziling va borib QR kodni skanerlang" },
  { id: 'eco5', e: '🌿', n: 'Eco-friendly sardor', tier: 'silver', goal: 5, v: c => c.eco, d: "5 ta eko aksiyada qatnashdingiz.", how: "5 ta eko aksiyada qatnashing (QR bilan tasdiqlangan).", left: n => `Yana ${n} ta eko aksiyada qatnashing` },
  { id: 'eco20', e: '🌳', n: 'Tabiat himoyachisi', tier: 'gold', goal: 20, v: c => c.eco, d: "20 ta eko aksiyada qatnashdingiz.", how: "20 ta eko aksiyada qatnashing.", left: n => `Yana ${n} ta eko aksiyada qatnashing` },
  { id: 'org1', e: '📣', n: 'Tashabbuskor', tier: 'silver', goal: 1, v: c => c.org, d: "Birinchi eko aksiyani o'zingiz tashkil qildingiz.", how: "Eko aksiyalar bo'limida aksiya e'lon qiling.", left: () => "Eko aksiya e'lon qiling" },
  { id: 'org5', e: '🌍', n: 'Yashil yetakchi', tier: 'gold', goal: 5, v: c => c.org, d: "5 ta eko aksiyani tashkil qildingiz.", how: "5 ta eko aksiya tashkil qiling.", left: n => `Yana ${n} ta aksiya tashkil qiling` },
  { id: 'champ', e: '👑', n: 'Bosh chempion', tier: 'legend', goal: 1, v: c => c.rank === 1 ? 1 : 0, d: "Respublika reytingida 1-o'rindasiz.", how: "Respublika reytingida 1-o'ringa chiqing.", left: () => "Respublika reytingida 1-o'ringa chiqing" }
];
export const TIER = { bronze: 'Bronza', silver: 'Kumush', gold: 'Oltin', legend: 'Afsonaviy' };
// Tavsiyanomaga olib boradigan qiyin kuboklar.
export const HARD = ['t50', 't100', 's30', 's100', 'sp5', 'champ', 'd365', 'eco20'];

// ctx: { profile, activity, tasks (menga tegishli), mine (tid -> javob), stats }
export function achContext({ profile, activity, tasks = [], mine = {}, stats = null, eco = null }) {
  const id = profile?.id, t0 = profile?.at || 0, now = today();
  let sprints = 0, firsts = 0, skipped = 0, onTime = 0;
  for (const t of tasks) {
    const f = t.fast || [];
    if (f.includes(id)) sprints++;
    if (f[0] === id) firsts++;
    if ((t.at || 0) < t0) continue;
    const closed = t.deadline ? t.deadline < now : (Date.now() - (t.at || 0)) > 7 * 864e5;
    if (mine[t.id]) onTime++; else if (closed) skipped++;
  }
  const ri = (stats?.top || []).findIndex(s => s.id === id);
  return {
    reg: !!profile, at: t0, days: activity?.days || 0, streak: activity?.streak || 0, best: activity?.best || 0,
    done: profile?.done || 0, answered: profile?.answered || 0, sprints, firsts, skipped,
    noskip: skipped ? 0 : onTime, rank: ri >= 0 ? ri + 1 : 0, eco: eco?.came || 0, org: eco?.organized || 0
  };
}
export function evalTrophies(c) {
  return TROPHIES.map(t => {
    const v = t.v(c), got = v >= t.goal, p = Math.max(0, Math.min(t.p ? t.p(c) : v, t.goal));
    return { ...t, got, cur: p, need: t.goal - p };
  });
}

export function mountAch(root, getCtx) {
  root.innerHTML = `<div class="ach-head"><h2 style="margin:0">Yutuqlarim</h2><span class="ach-count" id="achCount"></span></div>
    <div class="ach-bar"><span id="achFill"></span></div>
    <div class="ach-stats" id="achStats"></div>
    <div class="ach-grid" id="achGrid" role="list"></div>
    <dialog id="achDlg" class="sheet"><form method="dialog"><div id="achBody"></div><button class="btn wide">Yopish</button></form></dialog>`;
  let list = [];
  const grid = root.querySelector('#achGrid'), dlg = root.querySelector('#achDlg');
  grid.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const t = list.find(x => x.id === b.dataset.a);
    root.querySelector('#achBody').innerHTML = `<div class="trophy big ${t.got ? 'on' : 'off'} ${t.tier}"><span>${t.e}</span></div>
      <h3 class="ach-name">${esc(t.n)}</h3><div class="ach-tier ${t.tier}">${TIER[t.tier]}</div>
      <p>${esc(t.got ? t.d : t.how)}</p>
      ${t.got ? `<p class="ach-ok">Qo'lga kiritildi ✓</p>` : `<div class="ach-prog"><div class="ach-bar"><span style="width:${pct(t.cur, t.goal)}%"></span></div><b>${t.cur} / ${t.goal}</b></div><p class="ach-left">${esc(t.left ? t.left(t.need, ctx) : '')}</p>`}
      ${HARD.includes(t.id) ? `<p class="hint">Bu qiyin kubok. Uni olgan sardorlar tashkilot rahbariyatiga tavsiyanoma uchun ko'rsatiladi.</p>` : ''}`;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  });
  let ctx = {};
  async function render() {
    ctx = await getCtx(); list = evalTrophies(ctx);
    const got = list.filter(t => t.got).length;
    root.querySelector('#achCount').textContent = `${got} / ${list.length}`;
    root.querySelector('#achFill').style.width = pct(got, list.length) + '%';
    root.querySelector('#achStats').innerHTML = [['🔥', ctx.streak, 'kun ketma-ket'], ['📅', ctx.days, 'kirgan kun'], ['✅', ctx.done, 'bajarilgan'], ['⚡', ctx.sprints, 'birinchi 10 talik']]
      .map(([e, n, l]) => `<div><span>${e}</span><b>${n}</b><small>${l}</small></div>`).join('');
    grid.innerHTML = list.map(t => `<button type="button" role="listitem" class="trophy ${t.got ? 'on' : 'off'} ${t.tier}" data-a="${t.id}" aria-label="${esc(t.n)}, ${t.got ? 'olingan' : 'hali olinmagan'}">
      <span>${t.e}</span><b>${esc(t.n)}</b>${t.got ? '' : `<i style="width:${pct(t.cur, t.goal)}%"></i>`}</button>`).join('');
  }
  render();
  return { render };
}

// Tumanlar reytingi: kunlik statistika hujjatidan, qo'shimcha o'qishsiz.
export function mountDistricts(root, api, { me = null } = {}) {
  let st = null, region = '', sort = 'done';
  root.innerHTML = `<div class="st-head"><h2 style="margin:0">Tumanlar bellashuvi</h2></div>
    <p class="hint">Har bir tuman yoki shaharning jamoaviy bali: sardorlari bajargan topshiriqlar soni. Kichik tumanlar adolatli solishtirilishi uchun bir sardorga o'rtacha ham ko'rsatiladi.</p>
    <div class="row2"><select id="dsReg" aria-label="Hudud"><option value="">Butun respublika</option>${Object.keys(REGIONS).map(r => `<option>${esc(r)}</option>`).join('')}</select>
    <div class="seg3 seg2" id="dsSort" role="group" aria-label="Saralash"><button type="button" data-s="done" aria-pressed="true">Jami ball</button><button type="button" data-s="avg" aria-pressed="false">O'rtacha</button></div></div>
    <div id="dsMine"></div><div id="dsList" class="ds-list"></div><p class="hint" id="dsAt"></p>`;
  const $ = s => root.querySelector(s);
  $('#dsReg').addEventListener('change', e => { region = e.target.value; draw(); });
  $('#dsSort').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; sort = b.dataset.s; $('#dsSort').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  function rowsOf() {
    let r = Object.entries(st.districts || {}).map(([k, a]) => { const [reg, d] = k.split('|'); return { reg, d, n: a.n, done: a.done, ans: a.ans, avg: a.n ? a.done / a.n : 0 }; });
    if (region) r = r.filter(x => x.reg === region);
    if (sort === 'avg') r = r.filter(x => x.n >= 5).sort((a, b) => b.avg - a.avg || b.done - a.done);
    else r.sort((a, b) => b.done - a.done || b.n - a.n);
    return r;
  }
  function draw() {
    if (!st || !Object.keys(st.districts || {}).length) { $('#dsList').innerHTML = `<div class="empty">Statistika hali hisoblanmagan. Admin panel ochilganda kuniga bir marta o'zi yangilanadi.</div>`; $('#dsMine').innerHTML = ''; return; }
    const r = rowsOf(), max = Math.max(1, ...r.map(x => sort === 'avg' ? x.avg : x.done));
    const mi = me ? r.findIndex(x => x.reg === me.region && x.d === me.district) : -1;
    $('#dsMine').innerHTML = mi >= 0 ? `<div class="ds-mine">Sizning tumaningiz: <b>${esc(me.district)}</b>, ${mi + 1}-o'rin (${r.length} tadan)</div>` : '';
    $('#dsList').innerHTML = r.length ? r.slice(0, 60).map((x, i) => {
      const v = sort === 'avg' ? x.avg : x.done;
      return `<div class="ds-row${i === mi ? ' mine' : ''}"><span class="ds-rank">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span>
        <div class="ds-main"><b>${esc(x.d)}</b><small>${esc(short(x.reg))} · ${fmtN(x.n)} sardor · ${pct(x.done, x.ans)}% bajarilgan</small>
        <div class="ds-bar"><span style="width:${Math.max(2, v * 100 / max)}%"></span></div></div>
        <div class="ds-val"><b>${sort === 'avg' ? x.avg.toFixed(1) : fmtN(x.done)}</b><small>${sort === 'avg' ? "o'rtacha" : 'ball'}</small></div></div>`;
    }).join('') : `<div class="empty">${sort === 'avg' ? "Bu hududda kamida 5 sardori bor tuman hali yo'q." : "Bu hududda hali ma'lumot yo'q."}</div>`;
    $('#dsAt').textContent = st.day ? `Ma'lumot: ${st.day} holatiga` : '';
  }
  async function load() { try { st = await api.stats(); } catch { st = null; } draw(); }
  load();
  return { load };
}
