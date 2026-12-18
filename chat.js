// Sardorlar tarmog'i: yozishmalar (chat) oynasi. Sardor sahifasida ham, admin panelda ham ishlatiladi.
import { esc, toast, errText, cascade, showPhone } from './core.js?v=12';
import { TYPES } from './regions.js?v=12';

const PAGE = 40; // bir ochishda yuklanadigan xabarlar soni (bepul tarif limitini tejash uchun)
const hhmm = ms => { const d = new Date(ms), t = new Date(); const same = d.toDateString() === t.toDateString(); return same ? d.toTimeString().slice(0, 5) : d.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short' }); };

export function mountChat(root, api, { me, isAdmin = false, onUnread = () => { } }) {
  root.innerHTML = `
  <div class="chat">
    <div class="chat-side" id="cSide">
      <div class="chat-head"><h2>Suhbatlar</h2>
        <div class="chat-acts"><button type="button" id="cNew">Yangi suhbat</button>${isAdmin ? '<button type="button" class="ghost" id="cGroup">Guruh yaratish</button>' : ''}</div>
      </div>
      <div id="cList" class="chat-list" role="list"></div>
    </div>
    <div class="chat-main" id="cMain" hidden>
      <div class="chat-top"><button type="button" class="ghost sm" id="cBack" aria-label="Orqaga">←</button><div class="c"><b id="cTitle"></b><span class="muted" id="cSub"></span></div><button type="button" class="ghost sm" id="cMembers" hidden>A'zolar</button></div>
      <div class="chat-msgs" id="cMsgs" aria-live="polite"></div>
      <form class="chat-send" id="cForm" autocomplete="off"><textarea id="cText" rows="1" maxlength="1000" placeholder="Xabar yozing..." aria-label="Xabar"></textarea><button id="cSendBtn">Yuborish</button></form>
    </div>
  </div>
  <dialog id="cPick"><div class="in" style="max-width:560px">
    <h3 id="pTitle">Sardorni toping</h3>
    <div id="pGroupBox" hidden><label for="pGName">Guruh nomi</label><input id="pGName" maxlength="80" placeholder="Masalan: Farg'ona Mutolaa sardorlari"><div class="chips" id="pSel" style="margin:10px 0"></div></div>
    <label for="pQ">Ism, familiya yoki telefon</label><input id="pQ" type="search" placeholder="Masalan: Dilnoza yoki 90 123 45 67">
    <div class="row">
      <div><label for="pRegion">Viloyat</label><select id="pRegion"></select></div>
      <div><label for="pDistrictIn">Tuman yoki shahar</label><div id="pDistrict"></div></div>
      <div><label for="pMahallaIn">Mahalla</label><div id="pMahalla"></div></div>
      <div><label for="pType">Yo'nalish</label><select id="pType"><option value="">Hammasi</option>${TYPES.map(t => `<option>${esc(t)}</option>`).join('')}</select></div>
    </div>
    <div id="pRes" class="pick-res"></div>
    <div class="err" id="pErr"></div>
    <div class="act"><button type="button" class="ghost" id="pClose">Yopish</button><button type="button" id="pSave" hidden>Saqlash</button></div>
  </div></dialog>`;
  const $ = id => root.querySelector('#' + id);
  let chats = [], cur = null, unMsg = null, msgs = [], more = false, pickMode = 'dm', sel = new Map(), editId = null;

  // ---- suhbatlar ro'yxati (bitta tinglovchi) ----
  const titleOf = c => c.kind === 'group' ? c.title : (Object.entries(c.names || {}).find(([k]) => k !== me.uid)?.[1] || 'Suhbat');
  const unread = c => c.last && c.last.by !== me.uid && c.last.at > (c.read?.[me.uid] || 0);
  function drawList() {
    $('cList').innerHTML = chats.length ? chats.map(c => `<button type="button" class="chat-item${cur?.id === c.id ? ' on' : ''}" data-c="${esc(c.id)}" role="listitem">
      <div class="av" aria-hidden="true">${c.kind === 'group' ? '#' : esc((titleOf(c).trim()[0] || '?'))}</div>
      <div class="c"><b>${esc(titleOf(c))}${c.kind === 'group' ? ` <span class="muted">· ${c.members.length} a'zo</span>` : ''}</b>
      <span class="muted one">${c.last ? esc((c.last.by === me.uid ? 'Siz: ' : c.kind === 'group' ? c.last.byName.split(' ')[0] + ': ' : '') + c.last.text) : 'Hali xabar yo\'q'}</span></div>
      <div class="meta">${c.last ? `<small class="muted">${hhmm(c.last.at)}</small>` : ''}${unread(c) ? '<span class="dot" aria-label="Yangi xabar"></span>' : ''}</div></button>`).join('')
      : `<div class="card empty">Hali suhbat yo'q. "Yangi suhbat" ni bosib, sardorni viloyat, tuman, mahalla, ism yoki telefon bo'yicha toping.</div>`;
    onUnread(chats.filter(unread).length);
  }
  const unList = api.watchChats(l => { chats = l; if (cur) cur = chats.find(c => c.id === cur.id) || cur; drawList(); if (cur) { drawHead(); if (unread(cur)) api.markRead(cur.id); } });
  $('cList').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) open(b.dataset.c); });

  // ---- bitta suhbat ----
  function drawHead() {
    $('cTitle').textContent = titleOf(cur);
    $('cSub').textContent = cur.kind === 'group' ? `${cur.members.length} a'zo` : '';
    $('cMembers').hidden = !(cur.kind === 'group' && isAdmin);
  }
  function drawMsgs(keepBottom = true) {
    const box = $('cMsgs'), atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    box.innerHTML = (more ? '<button type="button" class="ghost sm older" id="cOlder">Oldingi xabarlar</button>' : '') +
      (msgs.length ? msgs.map(m => `<div class="msg${m.by === me.uid ? ' mine' : ''}">${cur.kind === 'group' && m.by !== me.uid ? `<small class="who">${esc(m.byName)}</small>` : ''}<div class="txt">${esc(m.text)}</div><small class="muted">${hhmm(m.at)}</small></div>`).join('')
        : '<p class="muted empty">Birinchi xabarni yozing.</p>');
    if (keepBottom || atBottom) box.scrollTop = box.scrollHeight;
  }
  function open(cid) {
    const c = chats.find(x => x.id === cid); cur = c || { id: cid, kind: 'dm', names: {}, members: [] };
    if (unMsg) unMsg();
    msgs = []; more = false;
    root.querySelector('.chat').classList.add('in-chat'); $('cMain').hidden = false;
    drawHead(); drawList(); drawMsgs();
    unMsg = api.watchMessages(cid, PAGE, (l, m) => {
      const older = msgs.filter(x => l.length && x.at < l[0].at);
      msgs = older.concat(l); if (!older.length) more = m;
      drawMsgs(false); if (cur && cur.id === cid && unread(cur)) api.markRead(cid);
    });
    $('cText').focus();
  }
  $('cMsgs').addEventListener('click', async e => {
    if (!e.target.closest('#cOlder') || !msgs.length) return;
    const h = $('cMsgs').scrollHeight;
    try { const r = await api.older(cur.id, msgs[0].at, PAGE); msgs = r.list.concat(msgs); more = r.more; drawMsgs(false); $('cMsgs').scrollTop = $('cMsgs').scrollHeight - h; }
    catch (er) { toast(errText(er), true); }
  });
  $('cBack').onclick = () => { if (unMsg) { unMsg(); unMsg = null; } cur = null; root.querySelector('.chat').classList.remove('in-chat'); $('cMain').hidden = true; drawList(); };
  $('cForm').addEventListener('submit', async e => {
    e.preventDefault(); const t = $('cText').value.trim(); if (!t || !cur) return;
    $('cSendBtn').disabled = true;
    try { await api.send(cur.id, t); $('cText').value = ''; } catch (er) { toast(errText(er), true); }
    $('cSendBtn').disabled = false; $('cText').focus();
  });
  $('cText').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('cForm').requestSubmit ? $('cForm').requestSubmit() : $('cForm').dispatchEvent(new Event('submit', { cancelable: true })); } });

  // ---- sardorni topish oynasi (yangi suhbat va guruh a'zolari) ----
  const pc = cascade($('pRegion'), $('pDistrict'), $('pMahalla'), { all: true, allText: 'Hammasi' });
  let pTimer;
  async function runPick() {
    const q = $('pQ').value.trim(), region = $('pRegion').value, type = $('pType').value;
    if (!q && !region && !type) { $('pRes').innerHTML = '<p class="muted">Viloyatni tanlang yoki ism, telefon yozing.</p>'; return; }
    $('pRes').innerHTML = '<p class="muted">Qidirilmoqda...</p>';
    try {
      const list = (await api.search({ region, district: $('pDistrict').value, mahalla: $('pMahalla').value, type, q })).filter(s => s.id !== me.uid).slice(0, 60);
      $('pRes').innerHTML = list.length ? list.map(s => `<div class="person pick"><div class="av" aria-hidden="true">${esc(s.name.trim()[0] || '?')}</div><div class="c"><b>${esc(s.name)}</b><span class="muted">${esc(s.type)} · ${esc(s.district)}, ${esc(s.mahalla)}${s.phone ? ' · ' + esc(showPhone(s.phone)) : ''}</span></div>
        ${pickMode === 'dm' ? `<button type="button" class="sm" data-dm="${esc(s.id)}" data-n="${esc(s.name)}">Yozish</button>` : `<button type="button" class="sm ${sel.has(s.id) ? 'ghost' : ''}" data-add="${esc(s.id)}" data-n="${esc(s.name)}">${sel.has(s.id) ? 'Qo\'shilgan' : "Qo'shish"}</button>`}</div>`).join('')
        : '<p class="muted">Hech kim topilmadi.</p>';
    } catch (er) { $('pRes').innerHTML = `<p class="err">${esc(errText(er))}</p>`; }
  }
  const pickLater = () => { clearTimeout(pTimer); pTimer = setTimeout(runPick, 350); };
  $('pQ').addEventListener('input', pickLater);
  ['pRegion', 'pDistrict', 'pMahalla', 'pType'].forEach(i => $(i).addEventListener('change', runPick));
  const drawSel = () => { $('pSel').innerHTML = [...sel].map(([id, n]) => `<button type="button" class="chip on" data-rm="${esc(id)}" aria-label="${esc(n)} ni olib tashlash">${esc(n)} ✕</button>`).join('') || '<span class="muted">Hali hech kim qo\'shilmagan.</span>'; };
  // Tugmani joyida almashtiramiz: qayta qidirish (va qayta o'qish) shart emas.
  const markBtn = id => { const b = [...$('pRes').querySelectorAll('[data-add]')].find(x => x.dataset.add === id); if (b) { const on = sel.has(id); b.textContent = on ? "Qo'shilgan" : "Qo'shish"; b.classList.toggle('ghost', on); } };
  $('pSel').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { sel.delete(b.dataset.rm); drawSel(); markBtn(b.dataset.rm); } });
  $('pRes').addEventListener('click', async e => {
    const d = e.target.closest('[data-dm]'), a = e.target.closest('[data-add]');
    if (d) { try { const cid = await api.openDM({ id: d.dataset.dm, name: d.dataset.n }); $('cPick').close(); open(cid); } catch (er) { $('pErr').textContent = errText(er); } }
    if (a) { if (sel.has(a.dataset.add)) sel.delete(a.dataset.add); else sel.set(a.dataset.add, a.dataset.n); drawSel(); markBtn(a.dataset.add); }
  });
  function pick(mode, group) {
    pickMode = mode; editId = group?.id || null; $('pErr').textContent = '';
    sel = new Map(group ? Object.entries(group.names).filter(([k]) => k !== me.uid) : []);
    $('pTitle').textContent = mode === 'dm' ? 'Kimga yozasiz?' : group ? "Guruh a'zolari" : 'Yangi guruh';
    $('pGroupBox').hidden = mode === 'dm'; $('pSave').hidden = mode === 'dm';
    $('pGName').value = group?.title || ''; drawSel(); runPick();
    $('cPick').showModal(); $('pQ').focus();
  }
  $('cNew').onclick = () => pick('dm');
  if (isAdmin) $('cGroup').onclick = () => pick('group');
  $('cMembers').onclick = () => pick('group', cur);
  $('pClose').onclick = () => $('cPick').close();
  $('pSave').onclick = async () => {
    const title = $('pGName').value.trim();
    if (title.length < 2) { $('pErr').textContent = 'Guruh nomini yozing.'; return; }
    if (!sel.size) { $('pErr').textContent = "Kamida bitta a'zo qo'shing."; return; }
    if (sel.size > 299) { $('pErr').textContent = "Bitta guruhda 300 tagacha a'zo bo'ladi."; return; }
    const people = [...sel].map(([id, name]) => ({ id, name }));
    try {
      if (editId) { await api.setGroup(editId, { title, people }); toast('Guruh yangilandi.'); $('cPick').close(); }
      else { const cid = await api.createGroup(title, people); toast('Guruh yaratildi.'); $('cPick').close(); open(cid); }
    } catch (er) { $('pErr').textContent = errText(er); }
  };

  return {
    openWith: async person => { try { open(await api.openDM(person)); } catch (er) { toast(errText(er), true); } },
    destroy() { unList(); if (unMsg) unMsg(); }
  };
}
