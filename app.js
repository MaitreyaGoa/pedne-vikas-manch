// Draws the pages. Addresses look like #youth, #youth-sports, #events, #event-abc, #schemes, #me and #about.
// Content comes from the server; when it cannot be reached, the site shows the last copy or content.js.
import { FOUNDER as P, INSIDE, MATERIAL, PHOTOS, PROGRAMMES, SCHEMES, SITE, VIEWS } from "./content.js?v=18";
import { api, esc, icon, pop, popped, sheet, showDate, showTime, showWhen, toast } from "./ui.js?v=18";

const view = document.getElementById("view"), go = icon("arrow-right", "go");
const todayIn = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
const FALLBACK = { events: [], programmes: PROGRAMMES, schemes: SCHEMES, photos: PHOTOS, notices: [] };
let data = null, live = false, me = null;

/* ---------- pieces ---------- */
const catOf = id => { const key = id?.split("-")[0], c = SITE[key]?.categories.find(c => `${key}-${c.id}` === id); return c && { key, ...c, id }; };
const shown = place => data.photos.filter(e => e.show.includes(place));
const cover = place => shown(place).sort((a, b) => a.show.indexOf(place) - b.show.indexOf(place))[0];
const pic = (e, eager) => `<img src="${esc(e.photo)}" alt="" style="object-position:${esc(e.at || "50% 50%")}"${eager ? "" : ' loading="lazy"'}>`;
const topPhotos = key => data.photos.filter(e => (e.top || []).includes(key));

/* Photos that float at the top of a section */
const floats = key => `<div class="floats">${topPhotos(key).slice(0, 4).map(e =>
  `<button data-photo="${esc(e.id)}" data-place="top-${key}" aria-label="${esc(e.name)}, open photo">${pic(e, true)}</button>`).join("")}</div>`;
const credit = `<p class="credit">Photos from <a href="${esc(P.facebook)}" target="_blank" rel="noopener">Dr Sanjay Korgaokar on Facebook</a></p>`;

/* Photos that slide sideways */
const gallery = (place, title) => {
  const list = shown(place);
  return list.length ? `<section class="events"><div class="row"><h2>${title}</h2><div class="arrows">
      <button data-slide="-1" aria-label="Earlier photos">${icon("chevron-left")}</button><button data-slide="1" aria-label="More photos">${icon("chevron-right")}</button></div></div>
    <div class="rail" tabindex="0" role="group" aria-label="${title}">${list.map(e =>
    `<button data-photo="${esc(e.id)}" data-place="${esc(place)}">${pic(e)}<span><strong>${esc(e.name)}</strong>${esc(e.about)}</span></button>`).join("")}</div>${credit}</section>` : "";
};

/* Upcoming events */
const mine = e => me?.regs?.[e.id];
const state = e => e.cancelled ? ["off", "Cancelled"] : mine(e) ? ["yes", "You are registered"] : e.shut ? ["off", e.shut === "All places are taken." ? "Full" : e.open ? "Registration closed" : "Open to all"] : ["open", e.left === null ? "Register now" : `${e.left} ${e.left === 1 ? "place" : "places"} left`];
const eventCard = e => { const [s, t] = state(e); return `<a class="event glass" href="#event-${esc(e.id)}">
  <span class="date"><b>${showDate(e.date, { day: "numeric" })}</b>${showDate(e.date, { month: "short" })}</span>
  <span class="what"><strong>${esc(e.name)}</strong><span>${esc([showTime(e.time), e.place].filter(Boolean).join(", "))}</span><em class="${s}">${t}</em></span>${go}</a>`; };
const eventList = (list, title) => list.length ? `<section class="block"><h2>${title}</h2><div class="cards">${list.map(eventCard).join("")}</div></section>` : "";

/* ---------- home ---------- */
/* Schemes take turns: the day decides which one comes first. */
const dayNumber = () => Math.floor((Date.now() + 330 * 60000) / 86400000);
const turned = list => { const n = list.length ? dayNumber() % list.length : 0; return [...list.slice(n), ...list.slice(0, n)]; };
const slides = () => {
  const s = data.schemes.filter(x => x.home), schemes = turned(s).slice(0, 3).map(x => ({ label: "Government scheme", name: x.name, about: x.about, href: `#scheme-${x.id}`, act: "See who can apply", icon: x.icon }));
  const recent = topPhotos("home").slice(0, 3).map(x => ({ label: "Recent event", name: x.name, about: x.about, photo: x.photo, at: x.at, href: x.show.some(p => p.startsWith("women")) ? "#women" : "#youth", act: "See more" }));
  const first = [
    ...data.notices.slice(0, 2).map(x => ({ label: "Announcement", name: x.name, about: x.about, photo: x.photo, at: x.at, href: x.link, act: x.linkText || "Open", icon: "megaphone" })),
    ...data.events.filter(e => !e.cancelled).slice(0, 4).map(e => ({ label: "Upcoming event", name: e.name, about: `${showWhen(e)}, ${e.place}`, photo: e.photo, at: e.at, href: `#event-${e.id}`, act: e.shut ? "See details" : "Register", icon: catOf(e.cat)?.icon })),
  ];
  const rest = []; for (let i = 0; i < 3; i++) { if (recent[i]) rest.push(recent[i]); if (schemes[i]) rest.push(schemes[i]); }
  return [...first, ...rest].slice(0, Math.max(6, first.length + 2));
};
const slideShow = () => { const list = slides(); return `<section class="show" aria-roledescription="carousel" aria-label="Schemes and events">
  <div class="slides" tabindex="0">${list.map((s, i) => { const out = /^https?:/.test(s.href || ""), T = s.href ? "a" : "div"; return `<${T} class="slide ${s.photo ? "has-photo" : "tone" + i % 3}"${s.href ? ` href="${esc(s.href)}"${out ? ' target="_blank" rel="noopener"' : ""}` : ""} aria-label="${esc(`${s.label}: ${s.name}`)}">
    ${s.photo ? pic(s, i < 3) : icon(s.icon || "landmark", "mark")}<span class="words"><small>${s.label}</small><strong>${esc(s.name)}</strong><span>${esc(s.about)}</span>${s.href ? `<b class="act">${esc(s.act)}${go}</b>` : ""}</span></${T}>`; }).join("")}</div>
  <div class="dots"><button class="hold" aria-label="Pause the slideshow">${icon("pause")}</button>${list.map((s, i) => `<button data-dot="${i}" aria-label="Slide ${i + 1}: ${esc(s.name)}"></button>`).join("")}</div></section>`; };

const door = key => `<a class="tile deep" style="--deep: var(--${key})" href="#${key}">${icon(key === "youth" ? "trophy" : "users")}
  <div class="end"><div><h2>${esc(SITE[key].name)}</h2><p>${esc(SITE[key].intro)}</p></div>${go}</div></a>`;
const home = () => { const today = turned(data.schemes)[0]; return `<h1 class="name" tabindex="-1">Pedne Vikas Manch</h1>${slideShow()}
  <div class="doors">${door("women")}${door("youth")}</div>
  <div class="get glass" data-offer hidden><img src="assets/icon-192.png" alt="" width="52" height="52"><p><strong>Get the app</strong>Opens in one tap.</p><button class="button" data-install>Install</button><button class="close" data-later aria-label="Not now">${icon("x")}</button></div>
  ${eventList(data.events.slice(0, 4), "Coming up")}
  <div class="cover wide-view">${pic({ photo: "assets/pernem.webp", at: "50% 75%" })}<span><strong>Our Pernem</strong>Manohar International Airport, Mopa</span></div>
  <div class="bento pair">${today ? `<a class="tile glass daily" href="#scheme-${esc(today.id)}">${icon(today.icon)}<div><p class="tag">Scheme of the day</p><h2>${esc(today.name)}</h2><p>${esc(today.about)}</p></div></a>` : ""}
    <a class="tile glass daily" href="#schemes">${icon("landmark")}<div class="end"><div><h2>All benefit schemes</h2><p>${data.schemes.length} schemes, with links to the official pages.</p></div>${go}</div></a>
    <a class="tile portrait" href="#about"><img src="${esc(P.photo)}" alt="${esc(P.name)}"><div class="glass end"><div><h2>${esc(P.name)}</h2><p>Founder</p></div>${go}</div></a></div>`; };

/* ---------- sections and categories ---------- */
const tile = (key, c, i) => {
  const n = i % 8, big = n === 0 || n === 6, photo = cover(`${key}-${c.id}`) || VIEWS[`${key}-${c.id}`];
  const size = big ? "big" : n === 1 || n === 7 ? "wide" : "small";
  return `<a class="tile ${size} ${photo ? "photo" : big ? "deep" : "glass"}" href="#${key}-${c.id}">${photo ? pic(photo) : ""}${icon(c.icon)}
    <div><h2>${esc(c.name)}</h2><p>${esc(c.about)}</p></div></a>`;
};
const section = key => `<div class="top"><div class="lead"><h1 tabindex="-1">${esc(SITE[key].name)}</h1><p>${esc(SITE[key].intro)}</p>
    <a class="lede glass" href="#about"><img src="${esc(P.photo)}" alt=""><span><small>Programme run by</small>${esc(P.name)}</span></a></div>
    ${floats(key)}</div>
  ${eventList(data.events.filter(e => e.cat.startsWith(key + "-")).slice(0, 4), "Coming up")}
  <div class="bento section">${SITE[key].categories.map((c, i) => tile(key, c, i)).join("")}</div>
  ${gallery(key, "Recent events")}`;

const web = u => /^(https?:\/\/|material\/)/.test(u || "");
const details = a => {
  const rows = [["When", a.when], ["Where", a.where], ["Contact", a.contact]].filter(r => r[1]);
  return (rows.length ? `<dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl>` : "")
    + (web(a.link) ? `<a class="button" href="${esc(a.link)}" target="_blank" rel="noopener">${esc(a.linkText || "Open")}</a>` : "");
};
const material = () => MATERIAL.length ? `<section class="block"><h2>Study material and tests</h2><div class="cards">${MATERIAL.map(m =>
  `<a class="event glass" href="${esc(m.link)}" target="_blank" rel="noopener"><span class="date">${icon("book-open")}</span><span class="what"><strong>${esc(m.name)}</strong><span>${esc(m.about)}</span></span>${icon("external-link")}</a>`).join("")}</div></section>` : "";
/* Every programme opens its own page, where people say they are interested. */
const row = a => `<li><a href="#programme-${esc(a.id)}"><div><h3>${esc(a.name)}</h3><p>${esc(a.about)}</p>${mine(a) ? `<em class="yes">You are interested</em>` : ""}</div>${go}</a></li>`;
// Without the server nobody can be added, so the "mine" parts stay hidden until it answers.
const programmePage = a => {
  const c = catOf(a.cat), r = mine(a), to = INSIDE[a.id], fits = data.schemes.filter(s => to === "schemes" || "scheme-" + s.id === to);
  const about = details(a), act = r ? `<p class="state yes">${icon("check")}You are on the list. The office has your number.</p>` : me?.who === "admin" ? `<p class="state">Members see the “I'm interested” button here.</p>`
    : `<p class="ask-us">${a.when ? "Leave your details, and the office can tell you more." : "Dates are not fixed yet. Leave your details, and the office can contact you."}</p><button class="button large" data-register="${esc(a.id)}">I'm interested</button>`;
  return `<div class="top plain"><div class="lead"><a class="back" href="#${c ? c.id : "home"}">${icon("arrow-left")}${esc(c ? c.name : "Home")}</a><h1 tabindex="-1">${esc(a.name)}</h1><p>${esc(a.about)}</p></div></div>
  <div class="panel glass ticket${about ? "" : " mine"}">${about}<div class="mine">${act}${r ? `<div class="tools"><button data-register="${esc(a.id)}">${icon("pencil")}Change details</button><button data-cancel="${esc(a.id)}">${icon("x")}Take me off the list</button></div>` : ""}</div></div>
  ${eventList(data.events.filter(e => e.cat === a.cat), "Coming up")}
  ${fits.length ? `<section class="block"><h2>${fits.length === 1 ? "A scheme that can help" : "Schemes you can apply for"}</h2>${schemeCards(fits)}</section>` : ""}`;
};
const category = cat => {
  const { key, id: place } = cat, list = data.programmes.filter(p => p.cat === place), own = cover(place), photo = own || VIEWS[place], count = shown(place).length, events = data.events.filter(e => e.cat === place);
  const dated = events.length || list.some(a => a.when || a.where || a.contact);
  return `<div class="top${photo ? "" : " plain"}"><div class="lead"><a class="back" href="#${key}">${icon("arrow-left")}${esc(SITE[key].name)}</a>
    <h1 tabindex="-1">${esc(cat.name)}</h1><p>${esc(cat.about)}${dated || place === "women-schemes" ? "" : " Dates and venues will be announced here."}</p></div>
    ${photo && !own ? `<div class="cover">${pic(photo, true)}<span><strong>${esc(photo.name)}</strong></span></div>` : photo ? `<button class="cover" data-photo="${esc(photo.id)}" data-place="${place}">${pic(photo, true)}<span><strong>${esc(photo.name)}</strong>${esc(photo.about)}</span></button>` : ""}</div>
  ${eventList(events, "Coming up")}
  ${list.length ? `<div class="panel glass"><ul>${list.map(row).join("")}</ul></div>` : ""}
  ${place === "youth-education" ? material() : ""}
  ${place === "women-schemes" ? `<section class="block"><h2>Schemes you can apply for</h2>${schemeCards()}</section>` : ""}
  ${count > 1 ? gallery(place, "From our events") : count ? credit : ""}
  <nav class="more" aria-label="More in ${esc(SITE[key].name)}">${SITE[key].categories.filter(c => c.id !== place.slice(key.length + 1))
    .map(c => `<a class="glass" href="#${key}-${c.id}">${esc(c.name)}</a>`).join("")}</nav>`;
};

/* ---------- events ---------- */
const events = () => `<div class="lead"><h1 tabindex="-1">Events</h1><p>Matches, classes and programmes in Pernem.</p></div>
  ${data.events.length ? ["women", "youth"].map(k => eventList(data.events.filter(e => e.cat.startsWith(k + "-")), SITE[k].name)).join("")
    : `<div class="panel glass empty">${icon("calendar-days")}<h2>No events are listed yet</h2><p>New matches and programmes will appear here, ready to register.</p></div>`}`;
const eventPage = e => {
  const c = catOf(e.cat), r = mine(e), rows = [["calendar-days", showWhen(e)], ["map-pin", e.place], ["ticket", e.cancelled ? "" : e.shut ? "" : e.left === null ? "Registration is open" : `${e.left} of ${e.places} places left`]].filter(x => x[1]);
  const act = e.cancelled ? `<p class="state off">This event is cancelled.</p>` : r ? `<p class="state yes">${icon("check")}You are registered${r.team ? ` as ${esc(r.team)}` : ""}.</p>`
    : e.shut ? (e.open ? `<p class="state off">${esc(e.shut)}</p>` : "") : me?.who === "admin" ? `<p class="state">Members see the Register button here.</p>` : `<button class="button large" data-register="${esc(e.id)}">Register</button>`;
  return `<div class="top${e.photo ? "" : " plain"}"><div class="lead"><a class="back" href="#${c ? c.id : "events"}">${icon("arrow-left")}${esc(c ? c.name : "Events")}</a><h1 tabindex="-1">${esc(e.name)}</h1></div>
    ${e.photo ? `<div class="cover">${pic(e, true)}</div>` : ""}</div>
  <div class="panel glass ticket"><ul class="facts">${rows.map(x => `<li>${icon(x[0])}${esc(x[1])}</li>`).join("")}</ul>${e.about ? `<p class="long">${esc(e.about)}</p>` : ""}
    ${act}<div class="tools">${r && !e.cancelled ? `${e.shut && e.shut !== "All places are taken." ? "" : `<button data-register="${esc(e.id)}">${icon("pencil")}Change details</button>`}<button data-cancel="${esc(e.id)}">${icon("x")}Cancel registration</button>` : ""}
      ${e.cancelled ? "" : `<a href="${esc(calendar(e))}" target="_blank" rel="noopener">${icon("calendar-plus")}Add to calendar</a>`}<button data-share="${esc(e.id)}">${icon("share-2")}Share</button></div></div>`;
};
const calendar = e => {
  const next = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10).replaceAll("-", ""), d = e.date.replaceAll("-", ""), t = e.time?.replace(":", "");
  const end = t && String(Math.min(2359, +t + 200)).padStart(4, "0");
  return "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: e.name, location: e.place, ctz: "Asia/Kolkata", dates: t && !e.until ? `${d}T${t}00/${d}T${end}00` : `${d}/${next(e.until || e.date, 1)}` });
};

/* ---------- schemes, account, about ---------- */
const schemes = () => `<div class="lead"><h1 tabindex="-1">Benefit schemes</h1><p>Check the official page for the latest amounts, dates and rules.</p></div>
  ${schemeCards()}`;
const schemeCards = (list = data.schemes) => `<div class="bento schemes">${list.map(s => `<article class="tile glass" id="scheme-${esc(s.id)}">${icon(s.icon)}<div><p class="tag">${esc(s.who)}</p><h2>${esc(s.name)}</h2><p>${esc(s.about)}</p>
    ${s.office ? `<p class="office">${esc(s.office)}</p>` : ""}${web(s.link) ? `<a class="button" href="${esc(s.link)}" target="_blank" rel="noopener" aria-label="Official page for ${esc(s.name)}">Official page</a>` : ""}</div></article>`).join("")}</div>`;
const signInLink = to => `/api/auth/google?to=${encodeURIComponent(to)}`;
const account = () => {
  if (!live) return `<div class="lead"><h1 tabindex="-1">My account</h1></div><div class="panel glass empty">${icon("circle-user-round")}<h2>We could not reach your account</h2><p>Check your internet and open this page again.</p></div>`;
  if (me?.who === "admin") return `<div class="lead"><h1 tabindex="-1">Admin</h1></div><div class="panel glass empty">${icon("key-round")}<h2>You are signed in as admin</h2><a class="button" href="/admin.html">Open the admin screens</a></div>`;
  if (!me) return `<div class="lead"><h1 tabindex="-1">Join in</h1><p>Sign in once, then register for any event in a few taps.</p></div>
    <div class="panel glass empty">${icon("circle-user-round")}${new URLSearchParams(location.search).has("problem") ? `<p class="state off">Google sign-in did not finish. Please try again.</p>` : ""}
      <a class="button google" href="${signInLink("me")}">Continue with Google</a><p>We use your name and email for your account only. <a href="/privacy.html">Privacy</a></p></div>`;
  const list = data.events.filter(mine), liked = data.programmes.filter(mine);
  return `<div class="lead"><h1 tabindex="-1">Hello, ${esc(me.name.split(" ")[0])}</h1><p>${esc(me.email)}</p></div>
    ${eventList(list, "My events") || liked.length ? eventList(list, "My events") : `<div class="panel glass empty">${icon("ticket")}<h2>You have no upcoming events</h2><a class="button" href="#events">See events</a></div>`}
    ${liked.length ? `<section class="block"><h2>I'm interested in</h2><div class="panel glass"><ul>${liked.map(row).join("")}</ul></div></section>` : ""}
    <div class="tools on-sky"><button data-out>${icon("log-out")}Sign out</button><button data-forget>${icon("trash-2")}Delete my account</button></div>`;
};
const work = () => P.work.map(w => `<a class="tile glass work" href="${esc(w.link)}" target="_blank" rel="noopener">${icon(w.icon)}
  <div><h2>${esc(w.name)}</h2><p>${esc(w.about)}</p><p class="source">${esc(w.source)}</p></div></a>`).join("");
const about = () => `<div class="space"></div><div class="bento about">
    <div class="tile portrait"><img src="${esc(P.photo)}" alt="${esc(P.name)}"></div>
    <div class="tile glass bio"><h1 tabindex="-1">${esc(P.name)}</h1><p class="role">${esc(P.role)}</p><p>${esc(P.about)}</p>
      <a class="button" href="${esc(P.facebook)}" target="_blank" rel="noopener">Follow on Facebook</a></div>
    ${work()}</div>`;

/* Arrow buttons beside sliding photos, for a mouse */
const arrows = () => view.querySelectorAll(".events").forEach(s => {
  const r = s.querySelector(".rail"), [back, next] = s.querySelectorAll("[data-slide]");
  const set = () => {
    back.parentNode.hidden = r.scrollWidth <= r.clientWidth + 2;
    back.disabled = r.scrollLeft < 4;
    next.disabled = r.scrollLeft > r.scrollWidth - r.clientWidth - 4;
  };
  r.onscroll = set;
  set();
});
addEventListener("resize", arrows);

/* ---------- drawing ---------- */
const draw = moved => {
  const hash = location.hash.slice(1), key = Object.keys(SITE).find(k => hash === k || hash.startsWith(k + "-")), cat = key && catOf(hash);
  const programme = hash.startsWith("programme-") && data.programmes.find(a => "programme-" + a.id === hash), event = hash.startsWith("event-") && data.events.find(e => "event-" + e.id === hash), scheme = hash.startsWith("scheme");
  const page = cat ? [cat.name, category(cat)] : key ? [SITE[key].name, section(key)] : programme ? [programme.name, programmePage(programme)] : event ? [event.name, eventPage(event)] : hash.startsWith("event") ? ["Events", events()]
    : scheme ? ["Benefit schemes", schemes()] : hash === "me" ? ["My account", account()] : hash === "about" ? [P.name, about()] : ["", home()];
  document.documentElement.dataset.mood = key || (event || programme || {}).cat?.split("-")[0] || "home";
  view.innerHTML = page[1];
  view.removeAttribute("aria-busy");
  document.title = (page[0] ? page[0] + " | " : "") + "Pedne Vikas Manch";
  document.querySelector("meta[name=theme-color]").content = getComputedStyle(document.documentElement).getPropertyValue("--s1").trim();
  const nav = key || programme?.cat?.split("-")[0] || (hash.startsWith("event") ? "events" : scheme ? "schemes" : ["me", "about"].includes(hash) ? hash : "home");
  document.querySelectorAll("[data-nav]").forEach(a => a.dataset.nav === nav ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
  arrows();
  play();
  offer();
  if (moved) view.querySelector("h1").focus({ preventScroll: true });
};
/* ---------- installing as an app ---------- */
/* Android and computers give us a prompt to show. iPhones have none, so people get the two steps instead. */
let prompt = null;
const inApp = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const later = () => { try { return Date.now() < +localStorage.pv_later; } catch { return false; } };
const offer = () => {
  const can = !inApp && !!(prompt || iPhone);
  document.querySelectorAll("footer [data-install]").forEach(b => { b.hidden = !can; });
  document.querySelectorAll("[data-offer]").forEach(b => { b.hidden = !can || later(); });
};
const notNow = days => { try { localStorage.pv_later = Date.now() + days * 86400000; } catch {} offer(); };
addEventListener("beforeinstallprompt", e => { e.preventDefault(); prompt = e; offer(); });
addEventListener("appinstalled", () => { prompt = null; offer(); toast("Installed. Look for Vikas Manch on your home screen."); });
document.addEventListener("click", async ev => {
  if (ev.target.closest("[data-later]")) return notNow(30);
  if (!ev.target.closest("[data-install]")) return;
  if (!prompt) return join.open({ title: "Install the app", body: `<ol class="steps"><li>${icon("share")}<span>In Safari, tap <strong>Share</strong>.</span></li><li>${icon("square-plus")}<span>Tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</span></li></ol>`, run: () => {} });
  const p = prompt; prompt = null; // each prompt can be shown once
  p.prompt(); const { outcome } = await p.userChoice;
  if (outcome !== "accepted") notNow(7);
});

const again = () => { const y = scrollY; draw(false); scrollTo(0, y); };

/* The home slideshow. It moves by itself until someone touches it, and stays still for people who prefer that. */
let timer, held = matchMedia("(prefers-reduced-motion: reduce)").matches;
const play = () => {
  clearInterval(timer);
  const s = view.querySelector(".slides"); if (!s) return;
  const dots = [...view.querySelectorAll("[data-dot]")], hold = view.querySelector(".hold");
  const now = () => Math.round(s.scrollLeft / s.clientWidth), to = i => s.scrollTo({ left: i * s.clientWidth, behavior: "smooth" });
  const paint = () => dots.forEach((d, i) => i === now() ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current"));
  const run = () => { clearInterval(timer); hold.innerHTML = icon(held ? "play" : "pause"); hold.setAttribute("aria-label", held ? "Play the slideshow" : "Pause the slideshow"); if (!held) timer = setInterval(() => { if (!document.hidden && !document.querySelector("dialog[open]") && scrollY < 500 && !s.matches(":hover, :focus-within")) to((now() + 1) % dots.length); }, 5500); };
  s.onscroll = paint;
  s.onpointerdown = () => { if (!held) run(); };
  hold.onclick = () => { held = !held; run(); };
  dots.forEach((d, i) => { d.onclick = () => { to(i); run(); }; });
  paint(); run();
};

/* Full-screen photo viewer */
const viewer = document.querySelector(".viewer");
let set = [], at = 0;
const put = i => {
  at = (i + set.length) % set.length;
  const e = set[at], img = viewer.querySelector("img");
  img.src = e.photo;
  img.alt = e.name;
  viewer.querySelector("strong").textContent = e.name;
  viewer.querySelector("span").textContent = e.about;
};
popped(viewer);
viewer.querySelector(".close").innerHTML = icon("x");
viewer.querySelector(".prev").innerHTML = icon("chevron-left");
viewer.querySelector(".next").innerHTML = icon("chevron-right");
viewer.querySelector(".close").onclick = () => viewer.close();
viewer.querySelector(".prev").onclick = () => put(at - 1);
viewer.querySelector(".next").onclick = () => put(at + 1);
viewer.addEventListener("click", ev => ev.target === viewer && viewer.close());
viewer.addEventListener("keydown", ev => ev.key === "ArrowLeft" ? put(at - 1) : ev.key === "ArrowRight" && put(at + 1));
let x0 = 0;
viewer.addEventListener("touchstart", ev => x0 = ev.touches[0].clientX, { passive: true });
viewer.addEventListener("touchend", ev => { const dx = ev.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) put(at + (dx < 0 ? 1 : -1)); });

/* ---------- registering ---------- */
const join = sheet(document.querySelector(".sheet"));
const register = e => {
  const event = data.events.includes(e);
  if (!me) { try { sessionStorage.join = e.id; } catch {} location.href = signInLink((event ? "event-" : "programme-") + e.id); return; }
  const r = mine(e) || {}, v = (n, d = "") => esc(r[n] ?? d), phone = `type="tel" inputmode="tel" pattern="[0-9+ ]{10,16}" title="Enter a mobile number with at least 10 digits."`;
  join.open({
    title: r.name ? "Change details" : event ? "Register" : "I'm interested", sub: e.name, button: r.name ? "Save changes" : event ? "Confirm registration" : "Send to the office",
    body: `${e.team ? `<label>Team name<input name="team" required maxlength="80" value="${v("team")}"></label>` : ""}
      <label>${e.team ? "Captain's name" : "Full name"}<input name="name" autocomplete="name" required maxlength="80" value="${v("name", me.name)}"></label>
      <label>Village<input name="village" required maxlength="60" value="${v("village", me.village)}"></label>
      <label>Mobile number<input name="phone" autocomplete="tel" ${phone} required value="${v("phone", me.phone)}"></label>
      <label class="tick"><input type="checkbox" name="young"${r.adult === false ? " checked" : ""}>I am under 18</label>
      <div class="young"><label>Parent or guardian's name<input name="guardian" maxlength="80" required value="${v("guardian")}"></label>
        <label>Their mobile number<input name="guardianPhone" ${phone} required value="${v("guardianPhone")}"></label></div>
      <p class="note">Only the organisers see these details.</p>`,
    run: async form => {
      const f = Object.fromEntries(new FormData(form)), { reg } = await api("register", { event: e.id, ...f, adult: !f.young });
      me.regs[e.id] = reg; me.phone = reg.phone; me.village = reg.village;
      toast(r.name ? "Your details are saved." : event ? "You are registered. See you there!" : "Thank you. The office has your details.");
      await refresh(true); again();
    },
  });
};

view.addEventListener("click", async ev => {
  const b = ev.target.closest("[data-photo], [data-slide], [data-register], [data-cancel], [data-share], [data-out], [data-forget]");
  if (!b) return;
  const x = b.dataset, e = [...data.events, ...data.programmes].find(e => e.id === (x.register || x.cancel || x.share));
  if (x.slide) { const r = b.closest(".events").querySelector(".rail"); r.scrollBy({ left: x.slide * r.clientWidth * .8, behavior: "smooth" }); }
  else if (x.register) register(e);
  else if (x.cancel && !data.events.includes(e)) sure("Take you off the list?", `The office will no longer see that you are interested in ${e.name}.`, "Take me off", async () => { await api("cancel", { event: e.id }); delete me.regs[e.id]; toast("You are off the list."); again(); });
  else if (x.cancel) sure("Cancel your registration?", `${e.name}. Your place goes to someone else.`, "Cancel registration", async () => { await api("cancel", { event: e.id }); delete me.regs[e.id]; toast("Your registration is cancelled."); await refresh(true); again(); });
  else if (x.share) {
    const url = location.origin + "/#event-" + e.id, text = `${e.name}, ${showWhen(e)}, ${e.place}`;
    if (navigator.share) navigator.share({ title: e.name, text, url }).catch(() => {}); else navigator.clipboard.writeText(`${text}\n${url}`).then(() => toast("Link copied."), () => toast(url));
  }
  else if ("out" in x) { await api("signout", {}).catch(e => toast(e.message)); await who(); again(); }
  else if ("forget" in x) sure("Delete your account?", "Your account and all your registrations will be deleted. This cannot be undone.", "Delete my account", async () => { await api("forget", {}); me = null; toast("Your account is deleted."); again(); });
  else {
    set = x.place.startsWith("top-") ? topPhotos(x.place.slice(4)) : shown(x.place);
    put(set.findIndex(e => e.id === x.photo));
    viewer.classList.toggle("one", set.length < 2);
    pop(viewer);
  }
});
const sure = (title, text, yes, act) => { join.open({ title, body: "", run: () => {} }); join.question(title, text, yes, "Go back", async () => { try { await act(); } catch (e) { toast(e.message); } join.close(); }); join.keep(); };

/* Light that follows the pointer across a tile */
view.addEventListener("pointermove", ev => {
  const t = ev.target.closest("a.tile");
  if (!t || ev.pointerType !== "mouse") return;
  const r = t.getBoundingClientRect();
  t.style.setProperty("--x", `${ev.clientX - r.left}px`);
  t.style.setProperty("--y", `${ev.clientY - r.top}px`);
});

/* Moving between pages. A link opens a page at the top; Back returns to where you were.
   A tile's photo grows into the photo at the top of the page it opens. */
history.scrollRestoration = "manual";
const places = {};
let here = location.hash, byLink = false;
addEventListener("scroll", () => { if (location.hash === here) places[here] = scrollY; }, { passive: true });
document.addEventListener("click", ev => {
  const a = ev.target.closest('a[href^="#"]');
  if (!a) return;
  byLink = a.hash !== location.hash;
  if (!byLink) { ev.preventDefault(); scrollTo({ top: 0, behavior: "smooth" }); }
});
const mark = hash => {
  const img = [...view.querySelectorAll("a.tile > img")].find(i => i.parentNode.hash === hash);
  if (img) img.style.viewTransitionName = "cover";
  return img;
};
addEventListener("hashchange", () => {
  const from = here, top = byLink ? 0 : places[location.hash] || 0;
  byLink = false;
  here = location.hash;
  const show = () => {
    draw(true); scrollTo(0, top);
    const spot = !top && here.startsWith("#scheme-") && document.getElementById(here.slice(1)); if (spot) { spot.scrollIntoView({ block: "center" }); spot.classList.add("found"); }
  };
  if (!document.startViewTransition) return show();
  if (!view.querySelector(".cover")) mark(here);
  let back;
  const move = document.startViewTransition(() => { show(); if (!view.querySelector(".cover")) back = mark(from); });
  move.ready.catch(() => {}); // a quick second tap skips the animation
  move.finished.finally(() => back && (back.style.viewTransitionName = ""));
});

document.querySelectorAll(".tabs a").forEach(a => a.insertAdjacentHTML("afterbegin", icon(a.dataset.icon)));

/* ---------- starting ---------- */
const store = { get: () => { try { return JSON.parse(localStorage.pv_public); } catch { return null; } }, set: v => { try { localStorage.pv_public = JSON.stringify(v); } catch {} } };
let seen = 0;
async function refresh(fresh) {
  const got = await api("public" + (fresh || me?.who === "admin" ? "?fresh=" + Date.now() : ""));
  if (!Array.isArray(got.events)) throw new Error("not the website's server");
  live = true; seen = Date.now(); document.documentElement.classList.add("live"); store.set(got);
  const changed = JSON.stringify(got) !== JSON.stringify(data); data = got; return changed;
}
async function who() { const m = await api("me"); me = m.who ? m : null; }
const start = async () => {
  const kept = store.get();
  if (kept?.events) { data = { ...kept, events: kept.events.filter(e => (e.until || e.date) >= todayIn()) }; draw(false); }
  const slow = setTimeout(() => { if (!data) { data = FALLBACK; draw(false); } }, 4000);
  const ready = await Promise.allSettled([refresh(), who()]);
  clearTimeout(slow);
  if (!live) { data ||= FALLBACK; if (!navigator.onLine) toast("You are offline. This is the last saved copy."); }
  else if (me?.who === "admin") await refresh(true).catch(() => {});
  // Someone reading or typing in a pop-up is not disturbed.
  if (!document.querySelector("dialog[open]") && (ready[0].value || me || view.hasAttribute("aria-busy") || location.hash === "#me")) again();
  let id; try { id = sessionStorage.join; delete sessionStorage.join; } catch {}
  const e = id && me?.who === "member" && [...data.events, ...data.programmes].find(e => e.id === id);
  if (e && !e.shut && !mine(e)) register(e);
};
start();
/* An app stays open for days: it catches up when someone comes back to it, or when the internet returns. */
addEventListener("online", () => { if (data) start(); });
document.addEventListener("visibilitychange", () => {
  if (document.hidden || !live || Date.now() - seen < 600000) return;
  refresh().then(changed => { if (changed && !document.querySelector("dialog[open]")) again(); }).catch(() => {});
});
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {});
