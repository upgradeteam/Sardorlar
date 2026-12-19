// Reyting va ulush (statistika) bo'limi: sardor sahifasi va admin panelda bir xil.
import { esc, fmtDate, toast, errText, tashkentDay } from './core.js?v=16';
import { REGIONS, TYPES } from './regions.js?v=16';

const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
const short = r => r.replace(' viloyati', '').replace(' Respublikasi', '');

const fmtN = n => Number(n || 0).toLocaleString('ru-RU');
const dayLabel = d => { const [, m, dd] = d.split('-'); return `${+dd}.${m}`; };
const sumDone = s => Object.values(s.regions || {}).reduce((a, r) => a + (r.done || 0), 0);
const sumAns = s => Object.values(s.regions || {}).reduce((a, r) => a + (r.ans || 0), 0);

// Halqa diagramma (o'g'il / qiz).
function donut(parts) {
  const tot = parts.reduce((a, p) => a + p.v, 0) || 1, R = 42, C = 2 * Math.PI * R; let off = 0;
  const arcs = parts.map(p => { const len = C * p.v / tot; const a = `<circle cx="60" cy="60" r="${R}" fill="none" stroke-width="18" class="${p.cls}" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 60 60)"/>`; off += len; return a; }).join('');
  return `<svg viewBox="0 0 120 120" class="donut" role="img" aria-label="${parts.map(p => `${p.label} ${pct(p.v, tot)}%`).join(', ')}"><circle cx="60" cy="60" r="${R}" fill="none" stroke-width="18" class="ring"/>${arcs}<text x="60" y="58" text-anchor="middle" class="d-big">${fmtN(tot)}</text><text x="60" y="74" text-anchor="middle" class="d-sm">sardor</text></svg>`;
}
// Kunlik chiziqli grafik (eski kundan yangisiga).
function line(days, key, label) {
  const vals = days.map(key), W = 300, H = 120, P = 22, max = Math.max(1, ...vals), min = Math.min(...vals);
  const lo = min === max ? 0 : Math.max(0, min - (max - min) * 0.2), span = Math.max(1, max - lo);
  const x = i => days.length === 1 ? W / 2 : P + i * (W - 2 * P) / (days.length - 1), y = v => H - P - (v - lo) * (H - 2 * P) / span;
  const pts = vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" class="lchart" role="img" aria-label="${esc(label)}: ${days.map((d, i) => `${dayLabel(d.day)} ${vals[i]}`).join(', ')}">
    <polyline points="${pts}" fill="none" class="l-line" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${vals.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3.5" class="l-dot"/><text x="${x(i).toFixed(1)}" y="${H - 5}" text-anchor="middle" class="l-ax">${dayLabel(days[i].day)}</text>`).join('')}
    <text x="${x(vals.length - 1).toFixed(1)}" y="${(y(vals[vals.length - 1]) - 8).toFixed(1)}" text-anchor="middle" class="l-val">${fmtN(vals[vals.length - 1])}</text></svg>`;
}

export function mountStats(root, api, { canRefresh = false, canAuto = false } = {}) {
  let st = null, hist = [], tab = 'rating', cat = 'sardor', more = false, region = '';
  root.innerHTML = `
    <div class="st-head">
      <h2 style="margin:0">Reyting va statistika</h2>
      <div class="seg3 seg2" id="stTabs" role="group" aria-label="Bo'lim">
        <button type="button" data-t="rating" aria-pressed="true">Reyting</button>
        <button type="button" data-t="share" aria-pressed="false">Ulush</button>
      </div>
    </div>
    <p class="muted" id="stWhen"></p>
    ${canRefresh ? `<button type="button" class="ghost" id="stRefresh" style="width:100%;margin-bottom:12px">Statistikani yangilash</button>` : ''}
    <div id="stBody"><p class="empty">Yuklanmoqda...</p></div>`;
  const $ = id => root.querySelector('#' + id);

  const bar = (label, val, max, sub = '') => `<div class="bar-row"><div class="bar-top"><span class="bar-l">${label}</span><b>${esc(String(val))}</b></div>
    <div class="bar"><i style="width:${max ? Math.max(2, Math.round(val * 100 / max)) : 0}%"></i></div>${sub ? `<small class="muted">${sub}</small>` : ''}</div>`;
  const groupRows = (list, label) => {
    const max = Math.max(1, ...list.map(x => x.done));
    return list.map((x, i) => bar(`<span class="rank">${i + 1}</span>${label(x)}`, x.done, max,
      `${pct(x.done, x.ans)}% bajarilgan · ${x.n} sardor · ${x.ans} ta javob`)).join('');
  };

  function rating() {
    const cats = [['sardor', 'Sardor'], ['mahalla', 'Mahalla'], ['district', 'Tuman/shahar'], ['region', 'Hudud'], ['type', "Yo'nalish"], ['eko', 'Eko']];
    let list = [], html = '';
    if (cat === 'eko') {
      list = (st.ecoTop || []).filter(x => x.eco > 0);
      const max = Math.max(1, ...list.map(x => x.eco));
      html = list.slice(0, more ? 20 : 10).map((x, i) => bar(`<span class="rank">${i + 1}</span>${esc(x.name)}`, x.eco, max, `${esc(x.district)}, ${esc(x.mahalla)}`)).join('');
    } else if (cat === 'sardor') {
      const max = Math.max(1, ...st.top.map(x => x.done));
      html = st.top.length ? st.top.slice(0, more ? 20 : 10).map((x, i) => bar(`<span class="rank">${i + 1}</span>${esc(x.name)}`, x.done, max,
        `${pct(x.done, x.ans)}% bajarilgan · ${esc(x.type)} · ${esc(x.district)}, ${esc(x.mahalla)}`)).join('') : '';
      list = st.top;
    } else {
      if (cat === 'mahalla') list = st.mahallas.map(m => ({ ...m, key: `${esc(m.m)} <span class="muted">· ${esc(m.d)}</span>` }));
      if (cat === 'district') list = Object.entries(st.districts).map(([k, a]) => { const [r, d] = k.split('|'); return { ...a, key: `${esc(d)} <span class="muted">· ${esc(short(r))}</span>` }; });
      if (cat === 'region') list = Object.entries(st.regions).map(([k, a]) => ({ ...a, key: esc(k) }));
      if (cat === 'type') list = Object.entries(st.types).map(([k, a]) => ({ ...a, key: esc(k) }));
      list = list.filter(x => x.n).sort((a, b) => b.done - a.done || pct(b.done, b.ans) - pct(a.done, a.ans));
      html = groupRows(list.slice(0, more ? 50 : 10), x => cat === 'mahalla' ? x.key : x.key);
    }
    const best = cat === 'sardor' ? st.top[0] : list[0];
    const bestLine = b => cat === 'eko' ? `${b.eco} ta eko aksiyada qatnashgan` : `${b.done} ta bajarilgan topshiriq · ${pct(b.done, b.ans)}%`;
    return `<div class="chips" id="stCats" role="group" aria-label="Reyting turi" style="margin-bottom:12px">${cats.map(([k, l]) => `<button type="button" class="chip" data-c="${k}" aria-pressed="${k === cat}">${l}</button>`).join('')}</div>
      ${best ? `<div class="card best"><small>Eng yaxshi ${cats.find(c => c[0] === cat)[1].toLowerCase()}</small><b>${cat === 'sardor' || cat === 'eko' ? esc(best.name) : best.key}</b><span>${bestLine(best)}</span></div>` : ''}
      <div class="card">${html || (cat === 'eko' ? '<p class="empty">Hali QR bilan tasdiqlangan eko aksiya yo\'q.</p>' : '<p class="empty">Hali bajarilgan topshiriq yo\'q.</p>')}
      ${list.length > 10 ? `<button type="button" class="plain" id="stMore">${more ? 'Kamroq' : 'Hammasini ko\'rish'}</button>` : ''}</div>
      ${cat === 'eko' ? `<p class="muted" style="font-size:13px">Eko reyting asosi: eko aksiyada QR kod bilan tasdiqlangan qatnashuvlar soni.${st.ecoEvents ? ` Jami ${st.ecoEvents} ta aksiya, ${st.ecoTotal || 0} ta qatnashuv.` : ''}</p>` : `<p class="muted" style="font-size:13px">Reyting asosi: "Bajarildi" deb javob berilgan topshiriqlar soni. Yonida bajarish foizi: bajarildi / javob berilgan topshiriqlar.${cat === 'mahalla' ? ' Mahallalardan eng yaxshi 30 tasi ko\'rsatiladi.' : ''}</p>`}`;
  }

  function share() {
    const m = st.gender.m || 0, f = st.gender.f || 0, g = m + f;
    const types = TYPES.map(t => [t, st.types[t]?.n || 0]).sort((a, b) => b[1] - a[1]);
    const regs = Object.keys(REGIONS).map(r => [r, st.regions[r]?.n || 0]).sort((a, b) => b[1] - a[1]);
    const maxT = Math.max(1, ...types.map(x => x[1])), maxR = Math.max(1, ...regs.map(x => x[1]));
    const dists = region ? (REGIONS[region] || []).map(d => [d, st.districts[region + '|' + d]?.n || 0]).filter(x => x[1]).sort((a, b) => b[1] - a[1]) : [];
    const maxD = Math.max(1, ...dists.map(x => x[1]));
    return `<div class="stat-cols"><div class="card"><small class="muted">Jami sardorlar</small><b class="big">${st.total.toLocaleString('ru-RU')}</b></div></div>
      ${trend()}
      <div class="card"><h3>O'g'il va qizlar</h3>
        <div class="donut-wrap">${donut([{ v: m, cls: 'gm', label: "O'g'il" }, { v: f, cls: 'gf', label: 'Qiz' }])}</div>
        <div class="gbar" role="img" aria-label="O'g'il ${pct(m, g)}%, qiz ${pct(f, g)}%"><i class="gm" style="width:${pct(m, g)}%"></i><i class="gf" style="width:${g ? 100 - pct(m, g) : 0}%"></i></div>
        <div class="glegend"><span><i class="gm"></i>O'g'il bolalar: <b>${m}</b> (${pct(m, g)}%)</span><span><i class="gf"></i>Qizlar: <b>${f}</b> (${g ? 100 - pct(m, g) : 0}%)</span></div>
        ${st.total > g ? `<small class="muted">${st.total - g} sardor jinsini hali ko'rsatmagan.</small>` : ''}</div>
      <div class="card"><h3>Yo'nalishlar bo'yicha</h3>${types.map(([t, n]) => bar(esc(t), n, maxT, `${pct(n, st.total)}%`)).join('')}</div>
      <div class="card"><h3>Hududlar bo'yicha</h3><p class="muted" style="font-size:13px">Hududni bossangiz, tuman va shaharlari chiqadi.</p>
        ${regs.map(([r, n]) => `<button type="button" class="bar-btn" data-r="${esc(r)}" aria-pressed="${r === region}">${bar(esc(r), n, maxR, `${pct(n, st.total)}%`)}</button>`).join('')}</div>
      ${region ? `<div class="card" id="stDist"><h3>${esc(region)}: tuman va shaharlar</h3>${dists.length ? dists.map(([d, n]) => bar(esc(d), n, maxD, `${pct(n, st.regions[region]?.n || 0)}%`)).join('') : '<p class="empty">Bu hududda hali sardor yo\'q.</p>'}</div>` : ''}`;
  }

  function trend() {
    const days = hist.slice().sort((a, b) => a.day.localeCompare(b.day));
    if (days.length < 2) return `<div class="card"><h3>Kunlik o'zgarish</h3><p class="muted" style="margin:0">Statistika har kuni o'zi yangilanadi. Bugun va kechani solishtirish ertaga birinchi marta chiqadi.</p></div>`;
    const a = days[days.length - 1], b = days[days.length - 2];
    const d = (x, y) => { const v = x - y; return `<span class="${v > 0 ? 'up' : v < 0 ? 'down' : 'muted'}">${v > 0 ? '+' : ''}${fmtN(v)}</span>`; };
    return `<div class="card"><h3>Kunlik o'zgarish</h3>
      <div class="trend-grid">
        <div><small class="muted">Sardorlar</small><b>${fmtN(a.total)}</b>${d(a.total, b.total)}</div>
        <div><small class="muted">Bajarilgan</small><b>${fmtN(sumDone(a))}</b>${d(sumDone(a), sumDone(b))}</div>
        <div><small class="muted">Javoblar</small><b>${fmtN(sumAns(a))}</b>${d(sumAns(a), sumAns(b))}</div>
      </div>
      <small class="muted">${dayLabel(a.day)} bilan ${dayLabel(b.day)} solishtirildi.</small>
      <h4 style="margin:14px 0 4px">Bajarilgan topshiriqlar, oxirgi ${days.length} kun</h4>${line(days, s => sumDone(s), "Bajarilgan topshiriqlar")}
      <h4 style="margin:10px 0 4px">Sardorlar soni</h4>${line(days, s => s.total || 0, 'Sardorlar soni')}</div>`;
  }

  function draw() {
    root.querySelectorAll('#stTabs [data-t]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === tab)));
    if (!st) { $('stBody').innerHTML = `<p class="empty">Statistika hali hisoblanmagan. U har kuni admin panel ochilganda o'zi hisoblanadi${canRefresh ? ', yoki "Statistikani yangilash" tugmasini bosing' : ''}.</p>`; $('stWhen').textContent = ''; return; }
    $('stWhen').textContent = `Holat: ${fmtDate(st.at)} · har kuni o'zi yangilanadi`;
    $('stBody').innerHTML = tab === 'rating' ? rating() : share();
    if (tab === 'share' && region) root.querySelector('#stDist')?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }

  root.addEventListener('click', async e => {
    const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; more = false; draw(); return; }
    const c = e.target.closest('[data-c]'); if (c) { cat = c.dataset.c; more = false; draw(); return; }
    if (e.target.closest('#stMore')) { more = !more; draw(); return; }
    const r = e.target.closest('[data-r]'); if (r) { region = region === r.dataset.r ? '' : r.dataset.r; draw(); return; }
    if (e.target.closest('#stRefresh')) {
      const btn = $('stRefresh'); btn.disabled = true;
      try { st = await api.refreshStats(n => { btn.textContent = `Hisoblanmoqda... (${n})`; }); hist = await api.history(8).catch(() => hist); toast('Statistika yangilandi.'); draw(); }
      catch (er) { toast(errText(er), true); }
      btn.disabled = false; btn.textContent = 'Statistikani yangilash';
    }
  });

  return {
    async load() {
      try { st = await api.stats(); } catch (er) { st = null; }
      if (canAuto && (!st || st.day !== tashkentDay())) {
        $('stBody').innerHTML = '<p class="empty">Bugungi statistika hisoblanmoqda...</p>';
        try { const n = await api.autoStats(); if (n) st = n; } catch (er) { if (canRefresh) toast(errText(er), true); }
      }
      try { hist = await api.history(8); } catch { hist = []; }
      draw();
    },
    get data() { return st; }
  };
}
