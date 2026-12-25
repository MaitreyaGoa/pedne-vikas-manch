// Small pieces shared by the website and the admin screens.
import { ICONS } from './icons.js?v=16';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;

export async function api(path, body) {
  let r;
  try { r = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}); } catch { throw new Error('No connection. Check your internet and try again.'); }
  const data = await r.json().catch(() => null);
  if (!r.ok || !data) throw Object.assign(new Error(data?.error || 'Something went wrong. Please try again.'), { status: r.status });
  return data;
}

/* Dates are plain YYYY-MM-DD text; noon keeps them on the right day everywhere. */
const day = d => new Date(d + 'T12:00:00');
export const showDate = (d, o = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) => day(d).toLocaleDateString('en-IN', o);
export const showTime = t => t ? new Date('2000-01-01T' + t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '';
export const showWhen = e => showDate(e.date) + (e.until && e.until !== e.date ? ' to ' + showDate(e.until) : '') + (e.time ? ', ' + showTime(e.time) : '');

let toastTimer;
export function toast(text) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = text; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 3200);
}

/* Pop-ups. The phone's back button closes the pop-up instead of leaving the page. */
const open = new Map();
export function pop(d, leave = () => d.close()) {
  open.set(d, leave);
  d.showModal();
  history.pushState({ pop: true }, '');
}
export const popped = d => d.addEventListener('close', () => { open.delete(d); if (history.state?.pop) history.back(); });
addEventListener('popstate', () => {
  for (const [d, leave] of open) if (d.open) { leave(true); if (d.open) history.pushState({ pop: true }, ''); }
});

/* A form in a pop-up. It asks before typed details are lost. */
export function sheet(d) {
  let before = '', submit, busy = false;
  d.innerHTML = `<form novalidate></form><div class="ask" hidden><h2></h2><p></p><button type="button" class="button keep">Keep editing</button><button type="button" class="plain go-on"></button></div>`;
  const form = d.querySelector('form'), ask = d.querySelector('.ask'), snap = () => JSON.stringify([...new FormData(form)].map(([k, v]) => [k, String(v)]));
  const show = on => { ask.hidden = !on; form.hidden = on; if (on) ask.querySelector('.keep').focus(); };
  const question = (title, text, yes, no, act) => {
    ask.querySelector('h2').textContent = title; ask.querySelector('p').textContent = text;
    ask.querySelector('.go-on').textContent = yes; ask.querySelector('.keep').textContent = no; ask.querySelector('.go-on').onclick = act; show(true);
  };
  const dirty = () => d.open && snap() !== before;
  const leave = () => busy ? 0 : dirty() ? question('Discard your changes?', 'What you typed will be lost.', 'Discard', 'Keep editing', () => { before = snap(); d.close(); }) : d.close();
  popped(d);
  ask.querySelector('.keep').onclick = () => show(false);
  d.addEventListener('cancel', e => { if (busy || dirty()) { e.preventDefault(); leave(); } });
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('.close')) leave(); });
  addEventListener('beforeunload', e => { if (dirty()) e.preventDefault(); });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const bad = [...form.elements].find(x => x.willValidate && !x.checkValidity() && x.offsetParent), out = form.querySelector('.error');
    if (bad) { out.textContent = bad.title || `Please fill in "${bad.closest('label')?.firstChild.textContent.trim()}".`; bad.focus(); return; }
    out.textContent = ''; busy = true; form.classList.add('busy');
    try { await submit(form); before = snap(); d.close(); } catch (x) { out.textContent = x.message; } finally { busy = false; form.classList.remove('busy'); }
  });
  return {
    form, question,
    /* For a plain question: going back closes the pop-up instead of showing an empty form. */
    keep() { const k = ask.querySelector('.keep'), old = k.onclick; k.onclick = () => { k.onclick = old; before = snap(); d.close(); }; d.addEventListener('close', () => { k.onclick = old; }, { once: true }); },
    open({ title, sub = '', body, button, extra = '', run }) {
      form.innerHTML = `<div class="head"><h2>${esc(title)}</h2><button type="button" class="close" aria-label="Close">${icon('x')}</button></div>
        ${sub ? `<p class="for">${esc(sub)}</p>` : ''}${body}<p class="error" role="alert"></p>${button ? `<button class="button">${esc(button)}</button>` : ''}${extra}`;
      submit = run; show(false); before = snap();
      if (!d.open) pop(d, leave);
      d.scrollTop = 0;
    },
    close() { before = snap(); d.close(); },
  };
}
