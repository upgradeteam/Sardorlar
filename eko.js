// "Menda muammo bor" va Eko aksiyalar (QR orqali "keldim" belgisi).
import { esc, toast, errText, fmtDate, today, showPhone, PROB_CATS, PROB_STATUS, QR_LIFE } from './core.js?v=13';
import { REGIONS } from './regions.js?v=13';

const short = r => String(r || '').replace(' viloyati', '').replace(' Respublikasi', '');
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const WEEK = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
export const dayText = d => { const [y, m, dd] = d.split('-').map(Number), w = new Date(y, m - 1, dd).getDay(); return `${dd}-${MONTHS[m - 1]}, ${WEEK[w].toLowerCase()}`; };
const mapLink = e => typeof e.lat === 'number' && typeof e.lng === 'number' ? `https://www.openstreetmap.org/?mlat=${e.lat}&mlon=${e.lng}#map=17/${e.lat}/${e.lng}` : '';
const regionOpts = sel => Object.keys(REGIONS).map(r => `<option${r === sel ? ' selected' : ''}>${esc(r)}</option>`).join('');
const districtOpts = (r, sel) => (REGIONS[r] || []).map(d => `<option${d === sel ? ' selected' : ''}>${esc(d)}</option>`).join('');
const PEND = 'sn_eko_pending';

// ======================= MENDA MUAMMO BOR =======================
export function mountProblems(root, api, { profile }) {
  root.innerHTML = `
    <div class="prob-hero card"><span aria-hidden="true">🙋</span><div><h2>Menda muammo bor</h2><p>Mahallangizdagi yoshlar duch kelayotgan muammoni yozing. Murojaatingiz sanasi bilan saqlanadi va adminlar ko'rib chiqadi.</p></div></div>
    <form class="card" id="pbForm" novalidate>
      <p class="muted" style="margin-top:0">📍 ${esc(profile.mahalla)} MFY, ${esc(profile.district)}, ${esc(short(profile.region))}</p>
      <label for="pbCat">Muammo turi</label>
      <select id="pbCat"><option value="">Tanlang</option>${PROB_CATS.map(c => `<option>${esc(c)}</option>`).join('')}</select>
      <label for="pbStreet">Ko'cha yoki joy (ixtiyoriy)</label>
      <input id="pbStreet" maxlength="120" placeholder="Masalan: Navro'z ko'chasi, maktab yonida">
      <label for="pbText">Muammo nimada?</label>
      <textarea id="pbText" maxlength="2000" rows="5" placeholder="Nima bo'lyapti, kimga ta'sir qilyapti va qanday yordam kerak?"></textarea>
      <label for="pbLink">Telegram post havolasi (isbot, ixtiyoriy)</label>
      <input id="pbLink" type="url" inputmode="url" placeholder="https://t.me/kanal_nomi/123">
      <div class="err" id="pbErr"></div>
      <button class="full" id="pbSend">Murojaatni yuborish</button>
    </form>
    <h3>Mening murojaatlarim</h3>
    <div id="pbMine" class="list"></div>`;
  const $ = id => root.querySelector('#' + id);
  async function loadMine() {
    $('pbMine').innerHTML = '<p class="muted">Yuklanmoqda...</p>';
    try {
      const l = await api.myProblems();
      $('pbMine').innerHTML = l.length ? l.map(x => { const st = PROB_STATUS[x.status] || PROB_STATUS.new; return `<article class="card prob"><div class="prob-top"><span class="tag">${esc(x.category)}</span><span class="tag ${st.c}">${esc(st.t)}</span></div>
        <p>${esc(x.text)}</p><div class="muted">${fmtDate(x.at)}${x.street ? ' · ' + esc(x.street) : ''}</div>${x.note ? `<div class="prob-note"><b>Javob:</b> ${esc(x.note)}</div>` : ''}</article>`; }).join('') : '<div class="card empty">Hali murojaat yubormagansiz.</div>';
    } catch (er) { $('pbMine').innerHTML = `<p class="err">${esc(errText(er))}</p>`; }
  }
  $('pbForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = { category: $('pbCat').value, street: $('pbStreet').value, text: $('pbText').value, link: $('pbLink').value.trim() };
    $('pbErr').textContent = '';
    $('pbSend').disabled = true;
    try { await api.addProblem(f); $('pbForm').reset(); toast('Murojaatingiz yuborildi.'); loadMine(); }
    catch (er) { $('pbErr').textContent = errText(er); }
    finally { $('pbSend').disabled = false; }
  });
  loadMine();
  return { load: loadMine };
}

// ======================= ADMIN: MUAMMOLAR KUNDALIGI =======================
export function mountProblemsAdmin(root, api) {
  root.innerHTML = `
    <div class="card">
      <h2 style="margin-top:0">Muammolar kundaligi</h2>
      <p class="muted">Sardorlar "Menda muammo bor" orqali yuborgan murojaatlar, sanasi bilan. Holatini o'zgartiring va javob yozing.</p>
      <div class="row">
        <div><label for="paSt">Holati</label><select id="paSt"><option value="">Hammasi</option>${Object.entries(PROB_STATUS).map(([k, v]) => `<option value="${k}">${v.t}</option>`).join('')}</select></div>
        <div><label for="paReg">Viloyat</label><select id="paReg"><option value="">Hammasi</option>${regionOpts('')}</select></div>
        <div><label for="paCat">Turi</label><select id="paCat"><option value="">Hammasi</option>${PROB_CATS.map(c => `<option>${esc(c)}</option>`).join('')}</select></div>
      </div>
      <div class="act" style="justify-content:flex-start;flex-wrap:wrap"><button type="button" class="ghost" id="paCsv">CSV yuklab olish</button><button type="button" class="ghost" id="paPrint">Chop etish uchun</button></div>
      <p class="muted" id="paCount"></p>
    </div>
    <div id="paList"></div>`;
  const $ = id => root.querySelector('#' + id);
  let all = [];
  const shown = () => all.filter(x => (!$('paSt').value || x.status === $('paSt').value) && (!$('paReg').value || x.region === $('paReg').value) && (!$('paCat').value || x.category === $('paCat').value));
  function draw() {
    const l = shown(), c = { new: 0, work: 0, done: 0 };
    all.forEach(x => c[x.status] = (c[x.status] || 0) + 1);
    $('paCount').textContent = `Jami ${all.length} ta: yangi ${c.new}, ko'rib chiqilmoqda ${c.work}, hal qilingan ${c.done}. Ko'rsatilgan: ${l.length}.`;
    $('paList').innerHTML = l.length ? l.map(x => `<article class="card prob" data-id="${esc(x.id)}">
      <div class="prob-top"><span class="tag">${esc(x.category)}</span><span class="tag ${(PROB_STATUS[x.status] || PROB_STATUS.new).c}">${esc((PROB_STATUS[x.status] || PROB_STATUS.new).t)}</span><span class="muted">${fmtDate(x.at)}</span></div>
      <p>${esc(x.text)}</p>
      <div class="muted"><b>${esc(x.name)}</b>${x.phone ? ' · ' + esc(showPhone(x.phone)) : ''} · ${esc(x.mahalla)} MFY, ${esc(x.district)}, ${esc(short(x.region))}${x.street ? ' · ' + esc(x.street) : ''}</div>
      ${x.link ? `<p><a href="${esc(x.link)}" target="_blank" rel="noopener">Telegram post</a></p>` : ''}
      <div class="row prob-edit"><div><label>Holati</label><select data-st>${Object.entries(PROB_STATUS).map(([k, v]) => `<option value="${k}"${k === x.status ? ' selected' : ''}>${v.t}</option>`).join('')}</select></div>
      <div style="flex:2"><label>Javob yoki izoh (sardor ko'radi)</label><input data-note maxlength="500" value="${esc(x.note || '')}"></div></div>
      <button type="button" class="sm" data-save>Saqlash</button></article>`).join('') : '<div class="card empty">Murojaat yo\'q.</div>';
  }
  async function load() {
    $('paList').innerHTML = '<p class="muted">Yuklanmoqda...</p>';
    try { all = await api.problems(); draw(); } catch (er) { $('paList').innerHTML = `<p class="err">${esc(errText(er))}</p>`; }
  }
  ['paSt', 'paReg', 'paCat'].forEach(i => $(i).addEventListener('change', draw));
  $('paList').addEventListener('click', async e => {
    const b = e.target.closest('[data-save]'); if (!b) return;
    const card = b.closest('[data-id]'), x = all.find(y => y.id === card.dataset.id);
    const st = card.querySelector('[data-st]').value, note = card.querySelector('[data-note]').value.trim();
    b.disabled = true;
    try { await api.setProblem(x.id, st, note); x.status = st; x.note = note; toast('Saqlandi.'); draw(); } catch (er) { toast(errText(er), true); b.disabled = false; }
  });
  const rowsOf = l => l.map(x => [fmtDate(x.at), x.name, x.phone ? (x.phone.includes('*') ? showPhone(x.phone) : '+' + x.phone) : '', x.region, x.district, x.mahalla, x.street, x.category, x.text, x.link, (PROB_STATUS[x.status] || PROB_STATUS.new).t, x.note]);
  const HEAD = ['Sana', 'Sardor', 'Telefon', 'Viloyat', 'Tuman', 'Mahalla', "Ko'cha", 'Turi', 'Muammo', 'Isbot', 'Holati', 'Javob'];
  $('paCsv').onclick = () => {
    const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const csv = '\ufeff' + [HEAD, ...rowsOf(shown())].map(r => r.map(q).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `muammolar-kundaligi-${today()}.csv`; document.body.append(a); a.click(); a.remove();
  };
  $('paPrint').onclick = () => {
    const w = window.open('', '_blank');
    if (!w) { toast("Brauzer yangi oynani to'sdi. Ruxsat berib, qayta bosing.", true); return; }
    const l = shown();
    w.document.write(`<!DOCTYPE html><html lang="uz"><head><meta charset="utf-8"><title>Muammolar kundaligi</title><style>body{font:12px/1.4 system-ui,sans-serif;margin:24px}h1{font-size:18px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:4px 6px;vertical-align:top;text-align:left}th{background:#eee}</style></head><body>
      <h1>Mahalla yoshlari muammolari kundaligi</h1><p>Sardorlar tarmog'i · ${esc(fmtDate(Date.now()))} · ${l.length} ta murojaat</p>
      <table><thead><tr>${HEAD.filter(h => h !== 'Isbot').map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rowsOf(l).map(r => `<tr>${r.filter((_, i) => i !== 9).map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <script>print()<\/script></body></html>`);
    w.document.close();
  };
  load();
  return { load };
}

// ======================= QR KOD =======================
let qrLib = null;
function loadQr() {
  if (window.qrcode) return Promise.resolve(window.qrcode);
  return qrLib ||= new Promise((ok, no) => {
    const urls = ['https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js', 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js'];
    const next = () => {
      const u = urls.shift(); if (!u) { qrLib = null; no(new Error('qr-load')); return; }
      const s = document.createElement('script'); s.src = u; s.async = true;
      s.onload = () => window.qrcode ? ok(window.qrcode) : next(); s.onerror = () => { s.remove(); next(); };
      document.head.append(s);
    };
    next();
  });
}
export async function qrSvg(text) {
  const q = (await loadQr())(0, 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 6, margin: 3, scalable: true });
}
export const checkinUrl = (id, code) => location.origin + location.pathname + '#eko/' + id + '/' + code;

// ======================= EKO AKSIYALAR =======================
// opts: { profile, uid, isAdmin }
export function mountEco(root, api, { profile, uid, isAdmin = false }) {
  const $ = id => root.querySelector('#' + id);
  let qrTimer = null, peopleTimer = null;
  const stop = () => { clearInterval(qrTimer); clearInterval(peopleTimer); qrTimer = peopleTimer = null; };

  async function list() {
    stop();
    root.innerHTML = `
      <div class="eco-hero card"><span aria-hidden="true">🌿</span><div><h2>Eko aksiyalar</h2><p>Plogging, ko'chat ekish, tozalash. Yoziling, belgilangan joyga boring va tashkilotchining QR kodini skanerlang. Har bir tasdiqlangan qatnashuv reytingga qo'shiladi.</p></div></div>
      <div class="eco-me" id="ecMe"></div>
      <div class="act" style="justify-content:flex-start;margin:6px 0 12px"><button type="button" id="ecNew">➕ Aksiya e'lon qilish</button><button type="button" class="ghost" id="ecCode">Kodni qo'lda kiritish</button></div>
      <h3>Yaqin aksiyalar</h3>
      <div class="row"><div><label for="ecReg">Viloyat</label><select id="ecReg"><option value="">Hammasi</option>${regionOpts('')}</select></div></div>
      <div id="ecList" class="list"><p class="muted">Yuklanmoqda...</p></div>
      <div id="ecMineWrap" hidden><h3>Men tashkil qilgan aksiyalar</h3><div id="ecMine" class="list"></div></div>`;
    $('ecNew').onclick = () => { location.hash = 'eko/yangi'; };
    $('ecCode').onclick = () => manualCode();
    api.myEco().then(m => { $('ecMe') && ($('ecMe').innerHTML = `<div class="stat"><b>${m.came}</b><span>qatnashgan aksiya</span></div><div class="stat"><b>${m.organized}</b><span>tashkil qilgan</span></div>`); }).catch(() => { });
    let items = [];
    const card = e => {
      const left = Math.max(0, e.need - e.count), pc = Math.min(100, Math.round(e.count * 100 / e.need));
      return `<a class="card eco-card" href="#eko/${esc(e.id)}"><div class="eco-date"><b>${esc(e.date.slice(8))}</b><span>${esc(MONTHS[+e.date.slice(5, 7) - 1].slice(0, 3))}</span></div>
        <div class="c"><b>${esc(e.title)}</b><div class="muted">🕗 ${esc(e.time)} · 📍 ${esc(e.place)}</div><div class="muted">${esc(e.district)}, ${esc(short(e.region))}</div>
        <div class="spots"><i style="width:${pc}%"></i></div><small>${left ? `${e.count} / ${e.need} volontyor · <b>${left} ta joy bor</b>` : `${e.count} / ${e.need} · joy qolmadi`}</small></div></a>`;
    };
    const draw = () => {
      const r = $('ecReg').value, l = items.filter(e => !r || e.region === r);
      $('ecList').innerHTML = l.length ? l.map(card).join('') : '<div class="card empty">Hozircha yaqin aksiya yo\'q. Birinchi bo\'lib e\'lon qiling!</div>';
    };
    $('ecReg').value = profile?.region || '';
    $('ecReg').onchange = draw;
    try { items = await api.ecoList(); draw(); } catch (er) { $('ecList').innerHTML = `<p class="err">${esc(errText(er))}</p>`; }
    api.ecoMineOrganized().then(m => { if (!m.length || !$('ecMine')) return; $('ecMineWrap').hidden = false; $('ecMine').innerHTML = m.map(card).join(''); }).catch(() => { });
  }

  function form() {
    stop();
    const r0 = profile?.region || Object.keys(REGIONS)[0], d0 = profile?.district || REGIONS[r0][0];
    root.innerHTML = `
      <a href="#eko" class="back">← Aksiyalar</a>
      <form class="card" id="efForm" novalidate>
        <h2 style="margin-top:0">Aksiya e'lon qilish</h2>
        <label for="efTitle">Aksiya nomi</label><input id="efTitle" maxlength="100" placeholder="Masalan: Bog'da plogging">
        <label for="efPlace">Qayerda?</label><input id="efPlace" maxlength="200" placeholder="Masalan: Markaziy bog', asosiy darvoza oldi">
        <button type="button" class="ghost sm" id="efGeo">📍 Joylashuvimni qo'shish</button> <small class="muted" id="efGeoTxt">Ixtiyoriy: hozir turgan joyingiz xaritada belgilanadi.</small>
        <div class="row">
          <div><label for="efReg">Viloyat</label><select id="efReg">${regionOpts(r0)}</select></div>
          <div><label for="efDist">Tuman yoki shahar</label><select id="efDist">${districtOpts(r0, d0)}</select></div>
        </div>
        <div class="row">
          <div><label for="efDate">Sana</label><input id="efDate" type="date" min="${today()}"></div>
          <div><label for="efTime">Vaqt</label><input id="efTime" type="time" value="08:00"></div>
          <div><label for="efNeed">Nechta volontyor kerak?</label><input id="efNeed" type="number" min="1" max="500" inputmode="numeric" value="20"></div>
        </div>
        <label for="efNote">Izoh (ixtiyoriy)</label><textarea id="efNote" maxlength="500" rows="3" placeholder="Nima olib kelish kerak, kimga murojaat qilish"></textarea>
        <div class="err" id="efErr"></div>
        <button class="full" id="efSave">E'lon qilish</button>
      </form>`;
    let lat = null, lng = null;
    $('efReg').onchange = () => { $('efDist').innerHTML = districtOpts($('efReg').value); };
    $('efGeo').onclick = () => {
      if (!navigator.geolocation) { $('efGeoTxt').textContent = "Bu telefon joylashuvni bermaydi."; return; }
      $('efGeoTxt').textContent = 'Aniqlanmoqda...';
      navigator.geolocation.getCurrentPosition(p => { lat = p.coords.latitude; lng = p.coords.longitude; $('efGeoTxt').innerHTML = `✅ Joylashuv qo'shildi (${lat.toFixed(5)}, ${lng.toFixed(5)}). <a href="${mapLink({ lat, lng })}" target="_blank" rel="noopener">Xaritada ko'rish</a>`; },
        () => { $('efGeoTxt').textContent = "Joylashuvga ruxsat berilmadi. Manzilni matn bilan yozsangiz yetarli."; }, { enableHighAccuracy: true, timeout: 15000 });
    };
    $('efForm').addEventListener('submit', async e => {
      e.preventDefault(); $('efErr').textContent = '';
      const f = { title: $('efTitle').value, place: $('efPlace').value, region: $('efReg').value, district: $('efDist').value, date: $('efDate').value, time: $('efTime').value, need: Number($('efNeed').value), note: $('efNote').value, lat, lng };
      $('efSave').disabled = true;
      try { const id = await api.ecoCreate(f); toast("Aksiya e'lon qilindi."); location.hash = 'eko/' + id; }
      catch (er) { $('efErr').textContent = errText(er); $('efSave').disabled = false; }
    });
  }

  async function detail(id) {
    stop();
    root.innerHTML = '<a href="#eko" class="back">← Aksiyalar</a><p class="muted">Yuklanmoqda...</p>';
    let e;
    try { e = await api.ecoGet(id); } catch (er) { root.innerHTML = `<a href="#eko" class="back">← Aksiyalar</a><div class="card empty">${esc(errText(er))}</div>`; return; }
    const own = e.by === uid, boss = own || isAdmin, past = e.date < today(), left = Math.max(0, e.need - e.count), map = mapLink(e);
    root.innerHTML = `<a href="#eko" class="back">← Aksiyalar</a>
      <article class="card eco-detail">
        <h2 style="margin-top:0">${esc(e.title)}</h2>
        <p class="eco-when">📅 ${esc(dayText(e.date))}, soat ${esc(e.time)}</p>
        <p>📍 ${esc(e.place)}<br><span class="muted">${esc(e.district)}, ${esc(e.region)}</span>${map ? `<br><a href="${map}" target="_blank" rel="noopener">Xaritada ochish</a>` : ''}</p>
        ${e.note ? `<p class="prob-note">${esc(e.note)}</p>` : ''}
        <p class="muted">Tashkilotchi: <b>${esc(e.byName)}</b></p>
        <div class="spots big"><i style="width:${Math.min(100, Math.round(e.count * 100 / e.need))}%"></i></div>
        <p><b>${e.count} / ${e.need}</b> volontyor yozildi${left ? ` · ${left} ta joy bor` : ' · joy qolmadi'}${e.came ? ` · <b>${e.came}</b> kishi keldi` : ''}</p>
        <div id="edAct" class="act" style="justify-content:flex-start;flex-wrap:wrap"></div>
        <div id="edQr"></div>
      </article>
      <h3>Yozilganlar</h3><div id="edPeople" class="card"><p class="muted">Yuklanmoqda...</p></div>`;
    const act = $('edAct');
    if (own) {
      act.innerHTML = `${past ? '' : '<button type="button" id="edShowQr">📱 QR kodni ko\'rsatish</button>'}<button type="button" class="ghost danger" id="edDel">Aksiyani o'chirish</button>`;
    } else if (e.checked) {
      act.innerHTML = '<p class="eco-ok">✅ Siz bu aksiyada qatnashganingiz tasdiqlangan. Rahmat!</p>';
    } else if (e.joined) {
      act.innerHTML = `<p class="muted" style="width:100%">Siz yozilgansiz. Aksiya kuni tashkilotchining telefonidagi QR kodni telefoningiz kamerasi bilan skanerlang.</p><button type="button" id="edCode">Kodni qo'lda kiritish</button><button type="button" class="ghost" id="edLeave">Yozilishni bekor qilish</button>`;
    } else if (profile && !past) {
      act.innerHTML = left ? '<button type="button" id="edJoin">Yozilaman</button>' : '<p class="muted">Joy qolmadi.</p>';
    }
    if (isAdmin && !own) act.insertAdjacentHTML('beforeend', '<button type="button" class="ghost danger" id="edDel">Aksiyani o\'chirish (admin)</button>');
    const on = (i, f) => { const b = $(i); if (b) b.onclick = f; };
    on('edJoin', async () => { try { await api.ecoJoin(id); toast('Yozildingiz! Aksiya kuni QR kodni skanerlashni unutmang.'); detail(id); } catch (er) { toast(errText(er), true); } });
    on('edLeave', async () => { try { await api.ecoLeave(id); toast('Yozilish bekor qilindi.'); detail(id); } catch (er) { toast(errText(er), true); } });
    on('edCode', () => manualCode(id));
    on('edDel', async () => { if (!confirm("Aksiyani o'chirasizmi? Yozilganlar ro'yxati ham ko'rinmay qoladi.")) return; try { await api.ecoDelete(id); toast("Aksiya o'chirildi."); location.hash = 'eko'; } catch (er) { toast(errText(er), true); } });
    on('edShowQr', () => showQr(id));
    const people = async () => {
      try {
        const l = await api.ecoPeople(id, boss);
        if (!$('edPeople')) return;
        $('edPeople').innerHTML = l.length ? `<ol class="ppl">${l.map(p => `<li>${esc(p.name)}${p.came === true ? ' <span class="tag ok">keldi</span>' : p.came === false && (past || qrTimer) ? ' <span class="tag">kelmadi</span>' : ''}</li>`).join('')}</ol>` : '<p class="muted">Hali hech kim yozilmagan.</p>';
      } catch (er) { if ($('edPeople')) $('edPeople').innerHTML = `<p class="err">${esc(errText(er))}</p>`; }
    };
    people();
    async function showQr() {
      $('edQr').innerHTML = `<div class="qr-box"><div id="qrImg" class="qr-img"><p class="muted">QR kod tayyorlanmoqda...</p></div><div class="qr-code" id="qrCode"></div>
        <p class="muted">Volontyorlar telefon kamerasini shu kodga qaratadi. Kod har daqiqada almashadi, shuning uchun suratga olib boshqaga yuborib bo'lmaydi. Ekranni yoqiq tuting.</p>
        <button type="button" class="ghost" id="qrStop">QR kodni yopish</button></div>`;
      $('qrStop').onclick = () => { stop(); $('edQr').innerHTML = ''; people(); };
      const tick = async () => {
        try {
          const q = await api.ecoQr(id);
          if (!$('qrImg')) return stop();
          $('qrCode').textContent = q.code.slice(0, 4) + ' ' + q.code.slice(4);
          try { $('qrImg').innerHTML = await qrSvg(checkinUrl(id, q.code)); }
          catch { $('qrImg').innerHTML = '<p class="muted">QR rasmni yuklab bo\'lmadi (internetni tekshiring). Volontyorlar pastdagi kodni "Kodni qo\'lda kiritish" orqali yozsin.</p>'; }
        } catch (er) { toast(errText(er), true); stop(); }
      };
      await tick();
      qrTimer = setInterval(tick, QR_LIFE / 2);
      peopleTimer = setInterval(people, 15000);
      people();
    }
  }

  async function checkin(id, code) {
    stop();
    root.innerHTML = '<a href="#eko" class="back">← Aksiyalar</a><div class="card empty">Tekshirilmoqda...</div>';
    try {
      await api.ecoCheckin(id, code);
      try { sessionStorage.removeItem(PEND); } catch { }
      root.innerHTML = `<a href="#eko" class="back">← Aksiyalar</a><div class="card eco-done"><span aria-hidden="true">🌳</span><h2>Rahmat, qatnashganingiz tasdiqlandi!</h2><p>Bu aksiya reytingingizga va eko kuboklaringizga qo'shildi.</p><a class="btn" href="#eko/${esc(id)}">Aksiyaga qaytish</a> <a class="btn ghost" href="#yutuqlar">Kuboklarim</a></div>`;
    } catch (er) {
      try { sessionStorage.removeItem(PEND); } catch { }
      const joinFirst = er?.code === 'eco-not-joined';
      root.innerHTML = `<a href="#eko" class="back">← Aksiyalar</a><div class="card empty"><p class="err">${esc(errText(er))}</p>${joinFirst ? `<a class="btn" href="#eko/${esc(id)}">Aksiyaga o'tish</a>` : ''}</div>`;
    }
  }

  function manualCode(id) {
    const v = prompt("Tashkilotchining telefonidagi 8 ta belgili kodni yozing:");
    if (!v) return;
    const code = v.replace(/\s+/g, '').toUpperCase();
    if (id) return checkin(id, code);
    // Aksiya tanlanmagan bo'lsa, foydalanuvchi yozilgan aksiyalardan birini tanlashi kerak.
    toast('Avval aksiyani oching, keyin "Kodni qo\'lda kiritish" ni bosing.', true);
  }

  // route: '', 'yangi', '<id>', '<id>/<kod>'
  function go(path) {
    const [a, b] = String(path || '').split('/').filter(Boolean);
    if (!a) return list();
    if (a === 'yangi') return form();
    if (b) return checkin(a, b);
    return detail(a);
  }
  return { go, stop };
}

// QR kod bilan saytga kirilganda (hali kirilmagan bo'lsa) kodni eslab qolish.
export function rememberCheckin(hash) { if (/^eko\/[^/]+\/[A-Z0-9]{6,16}$/i.test(hash)) try { sessionStorage.setItem(PEND, hash); } catch { } }
export function pendingCheckin() { try { return sessionStorage.getItem(PEND); } catch { return null; } }

// ======================= ADMIN: EKO AKSIYALAR =======================
export function mountEcoAdmin(root, api) {
  root.innerHTML = `<div class="card"><h2 style="margin-top:0">Eko aksiyalar</h2><p class="muted">Oxirgi 100 ta aksiya: nechta yozildi, nechta keldi (QR bilan tasdiqlangan).</p><p class="muted" id="eaSum"></p></div><div id="eaList"></div>`;
  const $ = id => root.querySelector('#' + id);
  async function load() {
    $('eaList').innerHTML = '<p class="muted">Yuklanmoqda...</p>';
    try {
      const l = await api.ecoRecent();
      const came = l.reduce((n, e) => n + (e.came || 0), 0), joined = l.reduce((n, e) => n + (e.count || 0), 0);
      $('eaSum').textContent = `${l.length} ta aksiya · ${joined} ta yozilish · ${came} ta tasdiqlangan qatnashuv`;
      $('eaList').innerHTML = l.length ? l.map(e => `<article class="card eco-adm" data-id="${esc(e.id)}"><div><b>${esc(e.title)}</b> <span class="muted">· ${esc(e.date)} ${esc(e.time)}</span><div class="muted">${esc(e.place)} · ${esc(e.district)}, ${esc(short(e.region))} · tashkilotchi: ${esc(e.byName)}</div>
        <div>Yozildi: <b>${e.count}</b> / ${e.need} · Keldi: <b>${e.came}</b></div></div>
        <div class="act" style="justify-content:flex-start"><button type="button" class="sm ghost" data-ppl>Ro'yxat</button><button type="button" class="sm ghost danger" data-del>O'chirish</button></div><div data-out></div></article>`).join('') : '<div class="card empty">Hali aksiya yo\'q.</div>';
    } catch (er) { $('eaList').innerHTML = `<p class="err">${esc(errText(er))}</p>`; }
  }
  $('eaList').addEventListener('click', async ev => {
    const card = ev.target.closest('[data-id]'); if (!card) return;
    const id = card.dataset.id;
    if (ev.target.closest('[data-ppl]')) {
      try { const l = await api.ecoPeople(id, true); card.querySelector('[data-out]').innerHTML = l.length ? `<ol class="ppl">${l.map(p => `<li>${esc(p.name)} ${p.came ? '<span class="tag ok">keldi</span>' : '<span class="tag">kelmadi</span>'}</li>`).join('')}</ol>` : '<p class="muted">Hech kim yozilmagan.</p>'; }
      catch (er) { toast(errText(er), true); }
    }
    if (ev.target.closest('[data-del]')) {
      if (!confirm("Aksiyani o'chirasizmi?")) return;
      try { await api.ecoDelete(id); toast("O'chirildi."); load(); } catch (er) { toast(errText(er), true); }
    }
  });
  load();
  return { load };
}
