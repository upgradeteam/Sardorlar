// Darslar bo'limi. Yangi dars qo'shish uchun pastdagi LESSONS ro'yxatiga yozing:
//   'Mutolaa': [
//     { title: "1-dars. Kitob tanlash", text: "Dars matni...", video: "https://youtu.be/..." },
//   ],
// video va link ixtiyoriy (faqat https:// manzillar). Bo'sh ro'yxat "Kurslar tez orada yuklanadi" deb ko'rinadi.
import { esc } from './core.js?v=13';
import { TYPES } from './regions.js?v=13';

export const FIELD_ICON = { 'Bosh sardor': '👑', 'Ibrat farzandlari': '🌟', 'Iqtidor': '🎨', 'Mutolaa': '📚', 'Jasorat': '🦁', 'Matbuot va Media': '🎤', 'Yashil makon': '🌳', 'Qizlar akademiyasi': '🌸', 'Ustoz AI': '🤖' };
export const LESSONS = Object.fromEntries(TYPES.map(t => [t, []]));

const okUrl = u => /^https:\/\/[^\s"'<>]+$/.test(u || '');

export function mountLessons(root, { mine = '' } = {}) {
  let field = '', open = -1;
  const draw = () => {
    if (!field) {
      root.innerHTML = `<div class="ls-hero"><h2>Darslar</h2><p>Yo'nalishingizni tanlang va o'z sohangiz bo'yicha bilimingizni oshiring.</p></div>
        <div class="ls-grid">${TYPES.map((t, i) => { const n = LESSONS[t]?.length || 0; return `<button type="button" class="ls-card c${i % 5}" data-f="${esc(t)}">
          <span class="ls-ico">${FIELD_ICON[t] || '📘'}</span><b>${esc(t)}</b><small>${n ? `${n} ta dars` : 'Tez orada'}</small>${t === mine ? '<em>Sizning yo\'nalishingiz</em>' : ''}</button>`; }).join('')}</div>`;
      return;
    }
    const L = LESSONS[field] || [];
    root.innerHTML = `<button type="button" class="ls-back" id="lsBack">‹ Barcha yo'nalishlar</button>
      <div class="ls-hero small"><span class="ls-ico big">${FIELD_ICON[field] || '📘'}</span><h2>${esc(field)}</h2><p>${L.length ? `${L.length} ta dars` : "Yo'nalish bo'yicha kurslar"}</p></div>
      ${L.length ? `<div class="ls-list">${L.map((l, i) => `<div class="ls-item"><button type="button" class="ls-ttl" data-i="${i}" aria-expanded="${open === i}"><span>${i + 1}</span>${esc(l.title || '')}</button>
        ${open === i ? `<div class="ls-body"><p>${esc(l.text || '').replace(/\n/g, '<br>')}</p>${okUrl(l.video) ? `<a class="btn" href="${esc(l.video)}" target="_blank" rel="noopener">Videoni ko'rish</a>` : ''}${okUrl(l.link) ? ` <a class="btn ghost" href="${esc(l.link)}" target="_blank" rel="noopener">Qo'shimcha material</a>` : ''}</div>` : ''}</div>`).join('')}</div>`
        : `<div class="ls-soon"><div class="ls-soon-ico">⏳</div><h3>Kurslar tez orada yuklanadi</h3><p>Bu yo'nalish bo'yicha darslar tayyorlanmoqda. Yuklangach, shu yerda ko'rinadi.</p></div>`}`;
  };
  root.addEventListener('click', e => {
    const f = e.target.closest('[data-f]'); if (f) { field = f.dataset.f; open = -1; draw(); root.scrollIntoView?.({ block: 'start' }); return; }
    if (e.target.closest('#lsBack')) { field = ''; draw(); return; }
    const t = e.target.closest('[data-i]'); if (t) { open = open === +t.dataset.i ? -1 : +t.dataset.i; draw(); }
  });
  draw();
  return { show: f => { field = f || ''; draw(); } };
}
