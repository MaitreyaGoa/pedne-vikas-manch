/* Draws the pages from content.js. Addresses look like #youth, #youth-sports and #about. */
{
  const view = document.getElementById("view");
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const icon = (name, cls = "") => `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;
  const go = icon("arrow-right", "go");
  const P = FOUNDER;

  const src = e => `assets/events/${e.photo}.jpg`;
  const shown = place => EVENTS.filter(e => e.show.includes(place));
  const cover = place => shown(place).sort((a, b) => a.show.indexOf(place) - b.show.indexOf(place))[0];
  const pic = (e, eager) => `<img src="${src(e)}" alt="" style="object-position:${esc(e.at || "50% 50%")}"${eager ? "" : ' loading="lazy"'}>`;

  /* Photos that float at the top of a section */
  const floats = key => `<div class="floats">${EVENTS.filter(e => (e.float || []).includes(key)).slice(0, 4).map(e =>
    `<button data-photo="${esc(e.photo)}" data-place="${key}" aria-label="${esc(e.name)}, open photo">${pic(e, true)}</button>`).join("")}</div>`;

  /* Photos that slide sideways */
  const events = (place, title) => {
    const list = shown(place);
    return list.length ? `<section class="events"><h2>${title}</h2><div class="rail" tabindex="0" aria-label="${title}">${list.map(e =>
      `<button data-photo="${esc(e.photo)}" data-place="${esc(place)}">${pic(e)}<span><strong>${esc(e.name)}</strong>${esc(e.about)}</span></button>`).join("")}</div>
      <p class="credit">Photos from <a href="${esc(P.facebook)}" target="_blank" rel="noopener">Dr Sanjay Korgaokar on Facebook</a></p></section>` : "";
  };

  const work = () => P.work.map(w => `<a class="tile glass work" href="${esc(w.link)}" target="_blank" rel="noopener">${icon(w.icon)}
    <div><h2>${esc(w.name)}</h2><p>${esc(w.about)}</p><p class="source">${esc(w.source)}</p></div></a>`).join("");

  const door = key => `<a class="tile deep" style="--deep: var(--${key})" href="#${key}">${icon(key === "youth" ? "trophy" : "users")}
    <div class="end"><div><h2>${esc(SITE[key].name)}</h2><p>${esc(SITE[key].intro)}</p></div>${go}</div></a>`;

  const home = () => `<div class="lead"><h1 tabindex="-1">Pedne Vikas Manch</h1>
      <p>Programmes for the youth and women of Pernem, Goa.</p></div>
    <div class="bento home">${door("youth")}${door("women")}
      <a class="tile portrait" href="#about"><img src="${esc(P.photo)}" alt="${esc(P.name)}">
        <div class="glass end"><div><h2>${esc(P.name)}</h2><p>Founder</p></div>${go}</div></a>
      ${work()}</div>`;

  const tile = (key, c, i) => {
    const n = i % 8, big = n === 0 || n === 6, photo = cover(`${key}-${c.id}`);
    const size = big ? "big" : n === 1 || n === 7 ? "wide" : "small";
    return `<a class="tile ${size} ${photo ? "photo" : big ? "deep" : "glass"}" href="#${key}-${c.id}">${photo ? pic(photo) : ""}${icon(c.icon)}
      <div><h2>${esc(c.name)}</h2><p>${esc(c.about)}</p></div></a>`;
  };

  const section = key => `<div class="top"><div class="lead"><h1 tabindex="-1">${esc(SITE[key].name)}</h1><p>${esc(SITE[key].intro)}</p>
      <a class="lede glass" href="#about"><img src="${esc(P.photo)}" alt=""><span><small>Programme run by</small>${esc(P.name)}</span></a></div>
      ${floats(key)}</div>
    <div class="bento section">${SITE[key].categories.map((c, i) => tile(key, c, i)).join("")}</div>
    ${events(key, "Recent events")}`;

  const details = a => {
    const rows = [["When", a.when], ["Where", a.where], ["Contact", a.contact]].filter(r => r[1]);
    return (rows.length ? `<dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl>` : "")
      + (/^https?:\/\//.test(a.link || "") ? `<a class="button" href="${esc(a.link)}" target="_blank" rel="noopener">${esc(a.linkText || "Register")}</a>` : "");
  };

  const category = (key, cat) => {
    const dated = cat.activities.some(a => a.when || a.where || a.contact);
    return `<div class="lead"><a class="back" href="#${key}">${icon("arrow-left")}${esc(SITE[key].name)}</a>
      <h1 tabindex="-1">${esc(cat.name)}</h1><p>${esc(cat.about)}${dated ? "" : " Dates and venues will be announced here."}</p></div>
    <div class="panel glass"><ul>${cat.activities.map(a => `<li><h3>${esc(a.name)}</h3><p>${esc(a.about)}</p>${details(a)}</li>`).join("")}</ul></div>
    ${events(`${key}-${cat.id}`, "From our events")}
    <nav class="more" aria-label="More in ${esc(SITE[key].name)}">${SITE[key].categories.filter(c => c !== cat)
      .map(c => `<a class="glass" href="#${key}-${c.id}">${esc(c.name)}</a>`).join("")}</nav>`;
  };

  const about = () => `<div class="space"></div><div class="bento about">
      <div class="tile portrait"><img src="${esc(P.photo)}" alt="${esc(P.name)}"></div>
      <div class="tile glass bio"><h1 tabindex="-1">${esc(P.name)}</h1><p class="role">${esc(P.role)}</p><p>${esc(P.about)}</p>
        <a class="button" href="${esc(P.facebook)}" target="_blank" rel="noopener">Follow on Facebook</a></div>
      ${work()}</div>`;

  const draw = moved => {
    const hash = location.hash.slice(1);
    const key = Object.keys(SITE).find(k => hash === k || hash.startsWith(k + "-"));
    const cat = key && SITE[key].categories.find(c => hash === `${key}-${c.id}`);
    const isAbout = hash === "about";
    document.documentElement.dataset.mood = key || "home";
    view.innerHTML = cat ? category(key, cat) : key ? section(key) : isAbout ? about() : home();
    document.title = (cat ? cat.name + " | " : key ? SITE[key].name + " | " : isAbout ? P.name + " | " : "") + "Pedne Vikas Manch";
    document.querySelector("meta[name=theme-color]").content = getComputedStyle(document.documentElement).getPropertyValue("--s1").trim();
    document.querySelectorAll("[data-nav]").forEach(a =>
      a.dataset.nav === (key || (isAbout ? "about" : "home")) ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
    if (moved) { scrollTo(0, 0); view.querySelector("h1").focus({ preventScroll: true }); }
  };
  /* Full-screen photo viewer */
  const viewer = document.querySelector(".viewer");
  let set = [], at = 0;
  const put = i => {
    at = (i + set.length) % set.length;
    viewer.querySelector("img").src = src(set[at]);
    viewer.querySelector("img").alt = set[at].name;
    viewer.querySelector("strong").textContent = set[at].name;
    viewer.querySelector("span").textContent = set[at].about;
  };
  view.addEventListener("click", ev => {
    const b = ev.target.closest("[data-photo]");
    if (!b) return;
    set = shown(b.dataset.place);
    put(set.findIndex(e => e.photo === b.dataset.photo));
    viewer.showModal();
  });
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

  document.querySelectorAll(".tabs a").forEach(a => a.insertAdjacentHTML("afterbegin", icon(a.dataset.icon)));
  addEventListener("hashchange", () => document.startViewTransition ? document.startViewTransition(() => draw(true)) : draw(true));
  draw(false);
}
