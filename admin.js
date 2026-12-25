// The admin screens: sign in, then add, change and delete what the website shows. The server checks everything again.
import { CATS, SITE } from './content.js?v=16';
import { api, esc, icon, sheet, showDate, showWhen, toast } from './ui.js?v=16';

const app = document.getElementById('app'), form = sheet(document.querySelector('.sheet'));
let me, data, tab = 'event', find = '';
const KINDS = {
  event: { tab: 'Events', icon: 'calendar-days', one: 'event', add: 'New event', empty: 'Announce a match, class or programme. Members can register for it at once.' },
  photo: { tab: 'Photos', icon: 'image', one: 'photo', add: 'Add photos', empty: 'Add photos from your events.' },
  programme: { tab: 'Programmes', icon: 'trophy', one: 'programme', add: 'New programme', empty: 'Add what each category offers all year round.' },
  scheme: { tab: 'Schemes', icon: 'landmark', one: 'scheme', add: 'New scheme', empty: 'Add government schemes that people can benefit from.' },
  notice: { tab: 'News', icon: 'megaphone', one: 'announcement', add: 'New announcement', empty: 'An announcement is the first thing people see on the home page.' },
};
const catName = id => CATS.find(c => c.id === id)?.name || '', placeName = id => SITE[id] ? `${SITE[id].name} page` : catName(id);

/* ---------- form pieces ---------- */
const field = (label, name, v, o = {}) => `<label>${label}<input name="${name}" value="${esc(v || '')}" type="${o.type || 'text'}" ${o.need ? 'required' : ''} maxlength="${o.max || 120}" ${o.type === 'number' ? 'min="1" max="99999" inputmode="numeric"' : ''} placeholder="${esc(o.hint || '')}"></label>`;
const area = (label, name, v, max, need) => `<label>${label}<textarea name="${name}" maxlength="${max}" ${need ? 'required' : ''}>${esc(v || '')}</textarea></label>`;
const tick = (label, name, on) => `<label class="tick"><input type="checkbox" name="${name}" ${on ? 'checked' : ''}>${label}</label>`;
const cats = v => `<label>Category<select name="cat" required><option value="">Choose</option>${Object.keys(SITE).map(k => `<optgroup label="${esc(SITE[k].name)}">${CATS.filter(c => c.section === k).map(c => `<option value="${c.id}" ${c.id === v ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
const photoField = (d, many) => `<div class="photo-field" ${many ? 'data-many' : ''}><input type="hidden" name="photo" value="${esc(d.photo || '')}"><input type="hidden" name="at" value="${esc(d.at || '50% 50%')}">
  <div class="shots"></div><label class="pick">${icon('camera')}<span>${many ? 'Choose photos' : 'Choose a photo'}</span><input type="file" accept="image/*" ${many ? 'multiple' : ''}></label><p class="note focus" hidden>Tap the most important part of the photo. It stays visible on every screen.</p></div>`;
const more = (open, body) => `<details ${open ? 'open' : ''}><summary>More options</summary><div>${body}</div></details>`;
const chips = (name, list, on) => list.map(([id, label]) => `<label class="chip"><input type="checkbox" name="${name}" value="${id}" ${on?.includes(id) ? 'checked' : ''}>${esc(label)}</label>`).join('');

const BODY = {
  event: d => field('Name of the event', 'name', d.name, { need: 1, max: 100, hint: 'For example, Football tournament' }) + cats(d.cat)
    + `<div class="two">${field('Date', 'date', d.date, { need: 1, type: 'date' })}${field('Start time', 'time', d.time, { type: 'time' })}</div>` + field('Place', 'place', d.place, { need: 1 })
    + area('Details', 'about', d.about, 1500) + photoField(d) + tick('Members can register on the website', 'open', d.id ? d.open : true)
    + more(d.places || d.team || d.until || d.close || d.cancelled || d.hidden, `<div class="two">${field('Places available', 'places', d.places, { type: 'number', hint: 'No limit' })}${field('Last day to register', 'close', d.close, { type: 'date' })}</div>${field('Last day of the event, if longer than one day', 'until', d.until, { type: 'date' })}
      ${tick('Teams register, not single people', 'team', d.team)}${tick('Hide from the website for now', 'hidden', d.hidden)}${d.id ? tick('This event is cancelled', 'cancelled', d.cancelled) : ''}`),
  photo: d => photoField(d, !d.id) + field('Title', 'name', d.name, { need: 1, max: 100 }) + field('One line about it', 'about', d.about, { max: 160 })
    + `<fieldset><legend>Show it on</legend>${chips('show', [...Object.keys(SITE).map(k => [k, placeName(k)]), ...CATS.map(c => [c.id, c.name])], d.show)}</fieldset><fieldset><legend>Feature it at the top of</legend>${chips('top', [['home', 'Home slideshow'], ...Object.keys(SITE).map(k => [k, SITE[k].name])], d.top)}</fieldset>`,
  programme: d => field('Name of the programme', 'name', d.name, { need: 1, max: 100 }) + cats(d.cat) + area('What it offers', 'about', d.about, 300)
    + field('When', 'when', d.when, { max: 100, hint: 'For example, every Sunday at 9 AM' }) + field('Where', 'where', d.where) + field('Contact', 'contact', d.contact, { max: 100 })
    + more(d.link, field('Web address', 'link', d.link, { type: 'url', max: 500, hint: 'https://' }) + field('Words on the button', 'linkText', d.linkText, { max: 40, hint: 'Open' })),
  scheme: d => field('Name of the scheme', 'name', d.name, { need: 1, max: 100 }) + field('Who can apply', 'who', d.who, { max: 100 }) + area('What it gives', 'about', d.about, 600, 1)
    + field('Office to visit', 'office', d.office) + field('Official web address', 'link', d.link, { need: 1, type: 'url', max: 500, hint: 'https://' }) + tick('Show in the home page slideshow', 'home', d.id ? d.home : true),
  notice: d => field('Heading', 'name', d.name, { need: 1, max: 80 }) + area('Message', 'about', d.about, 200) + photoField(d) + field('Take it down after', 'until', d.until, { type: 'date' })
    + more(d.link, field('Web address', 'link', d.link, { type: 'url', max: 500, hint: 'https://' }) + field('Words on the button', 'linkText', d.linkText, { max: 30, hint: 'Open' })),
};
const read = f => {
  const out = {};
  for (const x of f.elements) if (x.name) x.type === 'checkbox' ? ['show', 'top'].includes(x.name) ? (out[x.name] ||= [], x.checked && out[x.name].push(x.value)) : out[x.name] = x.checked : out[x.name] = x.value;
  return out;
};

function edit(kind, d = {}) {
  const K = KINDS[kind];
  form.open({
    title: d.id ? `Change ${K.one}` : K.add, body: BODY[kind](d), button: d.id ? 'Save changes' : kind === 'photo' ? 'Add to the website' : 'Publish',
    extra: d.id ? `<button type="button" class="plain" data-delete>Delete this ${K.one}</button>` : '',
    run: async f => {
      if (f.querySelector('.photo-field.loading')) throw new Error('The photo is still uploading. Try again in a moment.');
      const v = read(f), photos = kind === 'photo' && !d.id ? v.photo.split(' ').filter(Boolean) : [v.photo];
      if (!photos.length) throw new Error('Choose a photo first.');
      let done = 0;
      try { for (const photo of photos) { await api('save', { kind, id: d.id, rev: d.rev, fields: { ...v, photo } }); done++; } }
      catch (e) { if (done) { await load(); f.elements.photo.value = photos.slice(done).join(' '); shots(f); throw new Error(`${done} of ${photos.length} photos were added. ${e.message}`); } throw e; }
      await load();
      toast(v.hidden ? 'Saved. It stays hidden for now.' : 'Saved. Visitors see it within about two minutes.');
    },
  });
  const f = form.form; shots(f);
  f.querySelector('[data-delete]')?.addEventListener('click', () => form.question(`Delete this ${K.one}?`, `“${d.name}” will be removed from the website${d.taken ? `, along with ${kind === 'programme' ? 'the list of interested people' : `${d.taken} ${d.taken === 1 ? 'registration' : 'registrations'}`}` : ''}. This cannot be undone.`, 'Delete', 'Go back', async () => {
    try { await api('remove', { kind, id: d.id }); form.close(); await load(); toast('Deleted.'); } catch (e) { toast(e.message); }
  }));
}

/* Photos are made smaller on this device before they are sent, so uploads are quick on a phone connection. */
async function shrink(file) {
  let img;
  try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new Error('This photo could not be opened. Try a JPG or PNG photo.'); }
  for (let max = 1600; ; max *= .75) {
    const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    const b = c.toDataURL('image/jpeg', .82).split(',')[1];
    if (b.length < 1_800_000 || max < 500) return b;
  }
}
function shots(f) {
  const box = f.querySelector('.photo-field'); if (!box) return;
  const list = f.elements.photo.value.split(' ').filter(Boolean), [x, y] = f.elements.at.value.split(' ');
  box.querySelector('.shots').innerHTML = list.map((p, i) => `<div class="shot"><img src="${esc(p)}" alt="Chosen photo ${i + 1}">${list.length === 1 ? `<i style="left:${esc(x)};top:${esc(y)}"></i>` : ''}<button type="button" data-drop="${i}" aria-label="Remove this photo">${icon('x')}</button></div>`).join('');
  box.classList.toggle('single', list.length === 1);
  box.querySelector('.focus').hidden = list.length !== 1;
  box.querySelector('.pick span').textContent = 'many' in box.dataset ? list.length ? 'Add more photos' : 'Choose photos' : list.length ? 'Change photo' : 'Choose a photo';
}
document.querySelector('.sheet').addEventListener('change', async ev => {
  if (ev.target.type !== 'file') return;
  const f = form.form, input = ev.target, box = input.closest('.photo-field'), files = [...input.files], many = 'many' in box.dataset, out = f.querySelector('.error'), label = box.querySelector('.pick span');
  input.value = ''; out.textContent = ''; box.classList.add('loading');
  try {
    for (const [i, file] of files.entries()) {
      label.textContent = files.length > 1 ? `Uploading ${i + 1} of ${files.length}` : 'Uploading';
      const { photo } = await api('photo', { data: await shrink(file) });
      if (!box.isConnected) return;
      f.elements.photo.value = many ? `${f.elements.photo.value} ${photo}`.trim() : photo; f.elements.at.value = '50% 50%';
    }
  } catch (e) { out.textContent = e.message; }
  box.classList.remove('loading'); shots(f);
});
document.querySelector('.sheet').addEventListener('click', ev => {
  const f = form.form, drop = ev.target.closest('[data-drop]'), img = ev.target.closest('.single .shot img');
  if (drop) { f.elements.photo.value = f.elements.photo.value.split(' ').filter((_, i) => i !== +drop.dataset.drop).join(' '); shots(f); }
  else if (img) { const r = img.getBoundingClientRect(), pc = (a, b) => Math.round(Math.min(1, Math.max(0, a / b)) * 100) + '%'; f.elements.at.value = `${pc(ev.clientX - r.left, r.width)} ${pc(ev.clientY - r.top, r.height)}`; shots(f); }
});

/* ---------- registrations ---------- */
async function people(e) {
  let { regs } = await api('regs?event=' + e.id);
  const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return `"${v.replaceAll('"', '""')}"`; }; // a name can never run as a formula in Excel
  const draw = () => {
    form.open({
      title: e.date ? 'Registrations' : 'Interested people', sub: `${e.name}: ${regs.length}${e.places ? ` of ${e.places}` : ''}`,
      body: regs.length ? `<button type="button" class="button" data-csv>${icon('download')}Download for Excel</button><ul class="people">${regs.map((r, i) => `<li><div><strong>${esc(r.team || r.name)}</strong><span>${esc([r.team && r.name, r.village].filter(Boolean).join(', '))}</span>
        <a href="tel:${esc(r.phone)}">${icon('phone')}${esc(r.phone)}</a>${r.adult ? '' : `<span>Under 18. Guardian: ${esc(r.guardian)}, <a href="tel:${esc(r.guardianPhone)}">${esc(r.guardianPhone)}</a></span>`}</div><button type="button" class="round" data-off="${i}" aria-label="Remove ${esc(r.name)}">${icon('trash-2')}</button></li>`).join('')}</ul>` : '<p>Nobody is on the list yet.</p>',
      run: () => {},
    });
    const f = form.form;
    f.querySelector('[data-csv]')?.addEventListener('click', () => {
      const rows = [['Team', 'Name', 'Village', 'Mobile', 'Under 18', 'Guardian', 'Guardian mobile', 'Registered'], ...regs.map(r => [r.team, r.name, r.village, r.phone, r.adult ? 'No' : 'Yes', r.guardian, r.guardianPhone, r.made])];
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = `${e.name.replace(/[^\p{L}\p{N}]+/gu, '-')}-${e.date ? 'registrations' : 'interested'}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    });
    f.querySelectorAll('[data-off]').forEach(b => b.onclick = () => { const r = regs[b.dataset.off]; form.question(e.date ? 'Remove this registration?' : 'Remove this person?', `${r.team || r.name} will ${e.date ? 'lose their place' : 'be taken off the list'}.`, 'Remove', 'Go back', async () => { try { await api('unregister', { event: e.id, member: r.member }); regs = regs.filter(x => x !== r); draw(); load(); } catch (x) { toast(x.message); } }); });
  };
  draw();
}

/* ---------- lists ---------- */
const badge = (t, c = '') => `<em class="badge ${c}">${esc(t)}</em>`;
const thumb = (d, name) => d.photo ? `<img src="${esc(d.photo)}" alt="" loading="lazy" style="object-position:${esc(d.at || '50% 50%')}">` : `<span class="blank">${icon(name)}</span>`;
const card = (kind, d) => {
  const past = kind === 'event' && (d.until || d.date) < data.today, off = kind === 'notice' && d.until && d.until < data.today;
  const line = kind === 'event' ? `${showWhen(d)}, ${d.place}` : kind === 'photo' ? [...new Set([...d.show, ...d.top.filter(x => x !== 'home')].map(placeName))].join(', ') : kind === 'programme' ? catName(d.cat) : kind === 'scheme' ? d.who : d.until ? `Until ${showDate(d.until)}` : 'Stays until you delete it';
  const marks = kind === 'event' ? badge(...(d.cancelled ? ['Cancelled', 'bad'] : past ? ['Finished', 'grey'] : d.hidden ? ['Hidden', 'grey'] : ['On the website', 'good'])) + badge(catName(d.cat)) : kind === 'photo' && d.top.includes('home') ? badge('Home slideshow', 'good') : kind === 'scheme' && d.home ? badge('Home slideshow', 'good') : kind === 'notice' ? badge(off ? 'Finished' : 'On the website', off ? 'grey' : 'good') : '';
  return `<li class="item k-${kind}"><button class="open" data-edit="${esc(d.id)}">${thumb(d, KINDS[kind].icon)}<span><strong>${esc(d.name)}</strong><span>${esc(line)}</span><span class="marks">${marks}</span></span>${icon('pencil', 'pen')}</button>
    ${kind === 'event' && (d.open || d.taken) ? `<button class="count" data-people="${esc(d.id)}">${icon('users')}${d.taken}${d.places ? ` of ${d.places}` : ''} registered</button>` : kind === 'programme' && d.taken ? `<button class="count" data-people="${esc(d.id)}">${icon('users')}${d.taken} interested</button>` : ''}</li>`;
};
function draw() {
  const K = KINDS[tab], all = data.items[tab], q = find.toLowerCase();
  let list = all.filter(d => !q || `${d.name} ${d.about} ${catName(d.cat)}`.toLowerCase().includes(q));
  if (tab === 'event') { const old = d => (d.until || d.date) < data.today; list = [...list.filter(d => !old(d)).sort((a, b) => a.date.localeCompare(b.date)), ...list.filter(old).sort((a, b) => b.date.localeCompare(a.date))]; }
  if (tab === 'programme') list = [...list].sort((a, b) => b.taken - a.taken || CATS.findIndex(c => c.id === a.cat) - CATS.findIndex(c => c.id === b.cat));
  const full = tab === 'photo' && all.length >= data.limit;
  app.innerHTML = `<header class="abar"><a href="./" class="who"><img src="assets/pedne-vikas-manch.webp" alt=""><span><strong>Website admin</strong>Pedne Vikas Manch</span></a>
      <div><a class="round" href="./" target="_blank" aria-label="Open the website">${icon('external-link')}</a>${me.google ? '' : `<button class="round" data-key aria-label="Change password">${icon('key-round')}</button>`}<button class="round" data-out aria-label="Sign out">${icon('log-out')}</button></div></header>
    <nav class="kinds" aria-label="What to manage">${Object.entries(KINDS).map(([k, v]) => `<button data-tab="${k}" ${k === tab ? 'aria-current="true"' : ''}>${icon(v.icon)}<span>${v.tab}</span></button>`).join('')}</nav>
    <main><div class="title"><div><h1>${tab === 'notice' ? 'Announcements' : K.tab}</h1><p>${tab === 'photo' ? `${all.length} of ${data.limit} photos` : tab === 'event' ? `${all.filter(d => !d.hidden && !d.cancelled && (d.until || d.date) >= data.today).length} upcoming` : tab === 'programme' && all.some(d => d.taken) ? `${all.length} on the website. The most wanted come first.` : `${all.length} on the website`}</p></div>
      <button class="button add" data-add aria-label="${K.add}" ${full ? 'disabled' : ''}>${icon("plus")}<span>${K.add.split(" ")[0]}<i> ${K.add.split(" ").slice(1).join(" ")}</i></span></button></div>
    ${full ? '<p class="full">The gallery is full. Delete an old photo to add a new one.</p>' : ''}
    ${all.length > 8 ? `<label class="search"><span class="hide">Search</span><input type="search" placeholder="Search" value="${esc(find)}"></label>` : ''}
    <ul class="items k-${tab}">${list.map(d => card(tab, d)).join('')}</ul>${list.length ? '' : `<div class="nothing">${icon(K.icon)}<h2>${q ? 'Nothing matches' : `No ${K.one}s yet`}</h2><p>${q ? 'Try another word.' : K.empty}</p></div>`}</main>`;
}
async function load() { data = await api('manage'); draw(); }

app.addEventListener('input', ev => { if (ev.target.type === 'search') { find = ev.target.value; const at = ev.target.selectionStart; draw(); const s = app.querySelector('[type=search]'); if (s) { s.focus(); s.setSelectionRange(at, at); } } });
app.addEventListener('click', async ev => {
  const b = ev.target.closest('button'); if (!b || !data) return;
  const x = b.dataset, item = id => data.items[tab].find(d => d.id === id);
  try {
    if (x.tab) { tab = x.tab; find = ''; draw(); scrollTo(0, 0); }
    else if ('add' in x) edit(tab);
    else if (x.edit) edit(tab, item(x.edit));
    else if (x.people) await people(item(x.people));
    else if ('out' in x) { await api('signout', {}); start(); }
    else if ('key' in x) form.open({ title: 'Change password', button: 'Save password', body: pass('Current password', 'current', 'current-password') + newPass, run: async f => { await setPass(f); toast('Your password is changed.'); } });
  } catch (e) { if (e.status === 401) start(); else toast(e.message); }
});

/* ---------- signing in ---------- */
const pass = (label, name, auto) => `<label>${label}<input type="password" name="${name}" required autocomplete="${auto}"></label>`;
const newPass = pass('New password, at least 10 characters', 'next', 'new-password') + pass('New password again', 'again', 'new-password');
const setPass = async f => { if (f.elements.next.value !== f.elements.again.value) throw new Error('The two new passwords are not the same.'); await api('password', { current: f.elements.current?.value, next: f.elements.next.value }); };
function gate(title, text, body, button, run, after = '') {
  data = null;
  app.innerHTML = `<main class="gate"><form class="glass"><img src="assets/pedne-vikas-manch.webp" alt=""><h1>${title}</h1><p>${text}</p>${body}<p class="error" role="alert"></p>${button ? `<button class="button">${button}</button>` : ''}${after}</form></main>`;
  app.querySelector('form').onsubmit = async e => {
    e.preventDefault(); const f = e.target, b = f.querySelector('.button'); b.disabled = true; f.querySelector('.error').textContent = '';
    try { await run(f); await start(); } catch (x) { f.querySelector('.error').textContent = x.message; b.disabled = false; }
  };
}
async function start() {
  const key = location.hash.startsWith('#reset=') && location.hash.slice(7);
  if (key) return gate('Choose a new password', 'You will be signed in straight after.', newPass, 'Save and open admin', async f => {
    if (f.elements.next.value !== f.elements.again.value) throw new Error('The two new passwords are not the same.');
    const { name } = await api('reset', { key, next: f.elements.next.value });
    history.replaceState(null, '', location.pathname); toast(`Saved. Your username is ${name}.`);
  });
  try { me = await api('me'); } catch (e) { gate('Admin', esc(e.message), '', 'Try again', () => {}); return; }
  if (me.who !== 'admin') return gate('Admin', 'For the office team.', `<label>Username<input name="name" required autocomplete="username" autocapitalize="none"></label>${pass('Password', 'password', 'current-password')}`, 'Sign in',
    f => api('login', { name: f.elements.name.value, password: f.elements.password.value }), '<a class="plain" href="/api/auth/google?to=admin">Continue with Google</a>');
  if (me.mustSet) return gate('Choose your password', 'The first password works only once. Choose your own now.', newPass, 'Save and continue', setPass);
  await load().catch(e => gate('Admin', esc(e.message), '', 'Try again', () => {}));
}
addEventListener('hashchange', () => { if (location.hash.startsWith('#reset=')) location.reload(); });
start();
